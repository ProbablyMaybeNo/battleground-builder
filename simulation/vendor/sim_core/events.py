"""Append-only JSONL event journal for future live simulation consumers."""
from __future__ import annotations

import json
import math
from pathlib import Path
from threading import Lock
from typing import Any

SCHEMA = "wargame.event"
VERSION = 1


def _json_safe(value: Any) -> None:
    try:
        encoded = json.dumps(value, allow_nan=False)
        json.loads(encoded)
    except (TypeError, ValueError) as exc:
        raise ValueError("event payload must be finite JSON") from exc


def make_event(seq: int, simulation_tick: int, game_id: str, event_type: str,
               entity_id: str | None, payload: Any) -> dict[str, Any]:
    if type(seq) is not int or seq < 1 or type(simulation_tick) is not int or simulation_tick < 0:
        raise ValueError("seq must be positive and simulation_tick must be non-negative integers")
    if type(game_id) is not str or not game_id or type(event_type) is not str or not event_type:
        raise ValueError("game_id and type must be non-empty strings")
    if entity_id is not None and (type(entity_id) is not str or not entity_id):
        raise ValueError("entity_id must be a non-empty string or null")
    event = {"schema": SCHEMA, "version": VERSION, "seq": seq,
             "simulation_tick": simulation_tick, "game_id": game_id,
             "type": event_type, "entity_id": entity_id, "payload": payload}
    _json_safe(event)
    return event


class EventJournal:
    def __init__(self, path: str | Path, game_id: str):
        self.path = Path(path)
        self.game_id = game_id
        self._lock = Lock()
        self._next = self._scan()

    def _scan(self) -> int:
        if not self.path.exists(): return 1
        last = 0
        with self.path.open("r", encoding="utf-8") as stream:
            for number, line in enumerate(stream, 1):
                if not line.endswith("\n"):
                    raise ValueError(f"truncated event line {number}")
                try: event = json.loads(line)
                except json.JSONDecodeError as exc: raise ValueError(f"invalid event line {number}") from exc
                self._validate(event, last + 1)
                last = event["seq"]
        return last + 1

    def _validate(self, event: Any, expected_seq: int | None = None) -> None:
        if (not isinstance(event, dict) or event.get("schema") != SCHEMA
                or type(event.get("version")) is not int or event.get("version") != VERSION):
            raise ValueError("invalid event schema/version")
        if event.get("game_id") != self.game_id: raise ValueError("event game_id mismatch")
        if expected_seq is not None and event.get("seq") != expected_seq: raise ValueError("event sequence gap")
        make_event(event.get("seq"), event.get("simulation_tick"), event.get("game_id"),
                   event.get("type"), event.get("entity_id"), event.get("payload"))

    def append(self, simulation_tick: int, event_type: str, payload: Any, entity_id: str | None = None) -> dict[str, Any]:
        with self._lock:
            event = make_event(self._next, simulation_tick, self.game_id, event_type, entity_id, payload)
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with self.path.open("a", encoding="utf-8", newline="\n") as stream:
                stream.write(json.dumps(event, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n")
                stream.flush()
            self._next += 1
            return event

    def read_after(self, cursor: int = 0, limit: int | None = None) -> tuple[list[dict[str, Any]], int]:
        if type(cursor) is not int or cursor < 0 or (limit is not None and (type(limit) is not int or limit < 1)):
            raise ValueError("cursor must be non-negative and limit must be positive")
        events: list[dict[str, Any]] = []
        if not self.path.exists(): return events, cursor
        with self.path.open("r", encoding="utf-8") as stream:
            expected_seq = 1
            for number, line in enumerate(stream, 1):
                if not line.endswith("\n"): raise ValueError(f"truncated event line {number}")
                try: event = json.loads(line)
                except json.JSONDecodeError as exc: raise ValueError(f"invalid event line {number}") from exc
                self._validate(event, expected_seq)
                expected_seq += 1
                if event["seq"] > cursor:
                    events.append(event)
                    if limit is not None and len(events) >= limit: break
        return events, (events[-1]["seq"] if events else cursor)


def read_journal(path: str | Path, game_id: str, cursor: int = 0,
                 limit: int | None = None, allow_partial_tail: bool = True) -> tuple[list[dict[str, Any]], int]:
    """Read a live journal without constructing an append writer.

    A partial final line is normal while another process is flushing. Only that
    final unterminated line is tolerated; malformed complete lines still fail.
    """
    if type(cursor) is not int or cursor < 0 or (limit is not None and (type(limit) is not int or limit < 1)):
        raise ValueError("cursor must be non-negative and limit must be positive")
    p = Path(path)
    if not p.exists(): return [], cursor
    events, expected = [], 1
    with p.open("r", encoding="utf-8") as stream:
        lines = stream.readlines()
        for number, line in enumerate(lines, 1):
            if not line.endswith("\n"):
                if allow_partial_tail and number == len(lines):
                    break
                raise ValueError(f"truncated event line {number}")
            try: event = json.loads(line)
            except json.JSONDecodeError as exc: raise ValueError(f"invalid event line {number}") from exc
            if (not isinstance(event, dict) or event.get("schema") != SCHEMA
                    or type(event.get("version")) is not int or event.get("version") != VERSION
                    or event.get("game_id") != game_id or event.get("seq") != expected):
                raise ValueError(f"invalid event line {number}")
            make_event(event.get("seq"), event.get("simulation_tick"), event.get("game_id"),
                       event.get("type"), event.get("entity_id"), event.get("payload"))
            expected += 1
            if event["seq"] > cursor:
                events.append(event)
                if limit is not None and len(events) >= limit: break
    return events, (events[-1]["seq"] if events else cursor)
