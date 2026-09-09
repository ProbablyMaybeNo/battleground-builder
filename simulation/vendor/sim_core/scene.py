"""Versioned, engine-agnostic scene data and replay export."""
from __future__ import annotations

from dataclasses import dataclass, field
import json
import math
from pathlib import Path
from typing import Any, Mapping

SCHEMA = "wargame.scene"
VERSION = 1


class SceneValidationError(ValueError):
    pass


def _finite(value: Any, label: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise SceneValidationError(f"{label} must be a finite number")
    return float(value)


def _vec(value: Mapping[str, Any], label: str, positive: bool = False) -> dict[str, float]:
    if not isinstance(value, Mapping) or set(value) != {"x", "y", "z"}:
        raise SceneValidationError(f"{label} must contain exactly x, y, z")
    result = {axis: _finite(value[axis], f"{label}.{axis}") for axis in "xyz"}
    if positive and any(v <= 0 for v in result.values()):
        raise SceneValidationError(f"{label} must be positive")
    return result


def _dimensions(value: Mapping[str, Any]) -> dict[str, float]:
    if not isinstance(value, Mapping) or set(value) != {"width", "depth", "height"}:
        raise SceneValidationError("dimensions must contain exactly width, depth, height")
    result = {axis: _finite(value[axis], f"dimensions.{axis}") for axis in ("width", "depth", "height")}
    if any(v <= 0 for v in result.values()):
        raise SceneValidationError("dimensions must be positive")
    return result


def _entity(raw: Mapping[str, Any], label: str, require_extents: bool = True) -> dict[str, Any]:
    if not isinstance(raw, Mapping):
        raise SceneValidationError(f"{label} must be an object")
    ident = raw.get("id")
    if not isinstance(ident, str) or not ident.strip():
        raise SceneValidationError(f"{label}.id must be a non-empty string")
    out = dict(raw)
    out["id"] = ident
    out["position"] = _vec(raw.get("position"), f"{label}.position")
    if require_extents or "extents" in raw:
        out["extents"] = _vec(raw.get("extents"), f"{label}.extents", positive=True)
    tags = raw.get("tags", [])
    if not isinstance(tags, list) or any(not isinstance(t, str) or not t for t in tags):
        raise SceneValidationError(f"{label}.tags must be a list of non-empty strings")
    metadata = raw.get("metadata", {})
    if not isinstance(metadata, Mapping):
        raise SceneValidationError(f"{label}.metadata must be an object")
    out["tags"], out["metadata"] = list(tags), dict(metadata)
    return out


@dataclass
class Scene:
    dimensions: dict[str, float]
    terrain: list[dict[str, Any]] = field(default_factory=list)
    units: list[dict[str, Any]] = field(default_factory=list)
    spawn_zones: list[dict[str, Any]] = field(default_factory=list)
    objectives: list[dict[str, Any]] = field(default_factory=list)
    bounds: dict[str, dict[str, float]] | None = None
    unit_system: str = "inches"

    def __post_init__(self) -> None:
        self.validate()

    def to_dict(self) -> dict[str, Any]:
        result = {"schema": SCHEMA, "version": VERSION, "unit_system": self.unit_system,
                  "handedness": "right", "up_axis": "z", "dimensions": self.dimensions,
                  "terrain": self.terrain,
                  "spawn_zones": self.spawn_zones, "objectives": self.objectives}
        result["units"] = self.units
        if self.bounds is not None:
            result["bounds"] = self.bounds
        return result

    @classmethod
    def from_dict(cls, raw: Mapping[str, Any]) -> "Scene":
        if (not isinstance(raw, Mapping) or raw.get("schema") != SCHEMA
                or type(raw.get("version")) is not int or raw.get("version") != VERSION):
            raise SceneValidationError("unsupported or missing scene schema/version")
        if raw.get("unit_system", "inches") not in ("inches", "metres") or raw.get("handedness") != "right" or raw.get("up_axis") != "z":
            raise SceneValidationError("scene coordinate contract is inches/metres, right-handed, z-up")
        for name in ("terrain", "units", "spawn_zones", "objectives"):
            if not isinstance(raw.get(name, []), list):
                raise SceneValidationError(f"{name} must be a list")
        return cls(raw.get("dimensions"), list(raw.get("terrain", [])),
                   list(raw.get("units", [])), list(raw.get("spawn_zones", [])),
                   list(raw.get("objectives", [])), raw.get("bounds"), raw.get("unit_system", "inches"))

    def validate(self) -> None:
        self.dimensions = _dimensions(self.dimensions)
        if self.unit_system not in ("inches", "metres"):
            raise SceneValidationError("unit_system must be inches or metres")
        if self.bounds is not None:
            if not isinstance(self.bounds, Mapping) or set(self.bounds) != {"min", "max"}:
                raise SceneValidationError("bounds must contain min and max")
            self.bounds = {k: _vec(self.bounds[k], f"bounds.{k}") for k in ("min", "max")}
            for axis in "xyz":
                if self.bounds["min"][axis] > self.bounds["max"][axis]:
                    raise SceneValidationError("bounds min exceeds max")
        collections = (("terrain", self.terrain), ("units", self.units),
                       ("spawn_zones", self.spawn_zones), ("objectives", self.objectives))
        for name, items in collections:
            if not isinstance(items, list):
                raise SceneValidationError(f"{name} must be a list")
        all_entities: list[dict[str, Any]] = []
        normalized = {}
        for name, items in collections:
            normalized[name] = [_entity(x, f"{name} item", require_extents=name != "objectives") for x in items]
            all_entities += normalized[name]
        self.terrain, self.units = normalized["terrain"], normalized["units"]
        self.spawn_zones, self.objectives = normalized["spawn_zones"], normalized["objectives"]
        ids = [x["id"] for x in all_entities]
        if len(ids) != len(set(ids)):
            raise SceneValidationError("entity IDs must be globally unique")
        limits = self.bounds or {"min": {"x": 0.0, "y": 0.0, "z": 0.0},
                                 "max": {"x": self.dimensions["width"], "y": self.dimensions["depth"], "z": self.dimensions["height"]}}
        for item in all_entities:
            ext = item.get("extents")
            if ext:
                for axis in "xyz":
                    lo = item["position"][axis] - ext[axis] / 2
                    hi = item["position"][axis] + ext[axis] / 2
                    if lo < limits["min"][axis] or hi > limits["max"][axis]:
                        raise SceneValidationError(f"{item['id']} exceeds scene bounds")
        try:
            json.dumps(self.to_dict(), allow_nan=False)
        except (TypeError, ValueError) as exc:
            raise SceneValidationError("scene contains non-finite or non-JSON metadata") from exc


def scene_from_replay(replay: Mapping[str, Any]) -> Scene:
    """Export static geometry and initial entities; never infer movement paths."""
    terrain = []
    for index, item in enumerate(replay.get("terrain", [])):
        x1, y1, x2, y2 = (_finite(item.get(k), f"terrain[{index}].{k}") for k in ("x1", "y1", "x2", "y2"))
        h = _finite(item.get("height", 0), f"terrain[{index}].height")
        ident = str(item.get("name") or f"terrain-{index}")
        tags = ["terrain"] + (["blocks_los"] if item.get("blocks") else [])
        if ident.startswith("hardware:"):
            continue
        terrain.append({"id": ident, "position": {"x": (x1+x2)/2, "y": (y1+y2)/2, "z": h/2},
                        "extents": {"x": abs(x2-x1), "y": abs(y2-y1), "z": max(h, 0.01)},
                        "tags": tags, "metadata": {k: item[k] for k in ("cover", "blocks", "height", "name") if k in item}})
    first_frame = (replay.get("frames") or [{}])[0]
    for feature in first_frame.get("features", []):
        name = feature.get("terrain_name")
        if name:
            for item in terrain:
                if item["id"] == name:
                    item["metadata"]["blocks"] = not bool(feature.get("active", False))
                    item["tags"] = [t for t in item["tags"] if t != "blocks_los"]
                    if item["metadata"]["blocks"]: item["tags"].append("blocks_los")
    initial = first_frame.get("units", [])
    units = [{"id": u["tag"], "position": {"x": u["x"], "y": u["y"], "z": u.get("z", 0) + 1},
              "extents": {"x": 1.0, "y": 1.0, "z": 2.0}, "tags": ["unit", f"side:{u.get('side')}"],
              "metadata": {"source": "replay", "dimensions_assumed": True}}
             for u in initial if isinstance(u.get("tag"), str)]
    objectives = list(replay.get("objectives", []))
    spawn_zones = list(replay.get("spawn_zones", replay.get("spawnzones", [])))
    return Scene(dimensions={"width": 36.0, "depth": 36.0, "height": 36.0},
                 terrain=terrain, units=units, objectives=objectives, spawn_zones=spawn_zones,
                 bounds={"min": {"x": 0, "y": 0, "z": 0}, "max": {"x": 36, "y": 36, "z": 36}})


def snapshot_events_from_replay(replay: Mapping[str, Any]) -> list[dict[str, Any]]:
    from .events import make_event
    game_id = str(replay.get("game_id") or f"{replay.get('system','sim')}-{replay.get('seed','unknown')}")
    return [make_event(i, frame.get("round", i), game_id, "round.snapshot", None,
                       {"coordinate_system": {"units": "inches", "handedness": "right", "up_axis": "z"},
                        "frame": frame, "features": frame.get("features", []),
                        "terminals": frame.get("terminals", []),
                        "hardware": frame.get("hardware", frame.get("turrets", []))})
            for i, frame in enumerate(replay.get("frames", []), 1)]
