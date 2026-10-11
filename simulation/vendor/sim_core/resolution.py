"""Validated, deterministic dice resolution with an auditable result shape."""
from __future__ import annotations

from dataclasses import dataclass
import math
import random
from collections import Counter
from typing import Any

OPS = {">", ">=", "<", "<=", "==", "!="}
MODES = {"single", "sum", "keep_highest", "keep_lowest", "count_successes"}


@dataclass(frozen=True)
class ResolutionResult:
    rolls: tuple[float, ...]
    kept: tuple[float, ...]
    score: float
    success: bool
    margin: float
    audit: dict[str, Any]


@dataclass(frozen=True)
class BatchSummary:
    count: int
    seed: int | None
    successes: int
    observed_probability: float
    histogram: dict[str, int]
    mean: float
    status: str


def _number(value, label):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{label} must be a finite number")
    return value


def _spec(spec):
    if not isinstance(spec, dict):
        raise ValueError("spec must be an object")
    allowed = {"dice", "target", "modifier", "natural", "reroll_failed", "success_pool", "opposed", "effects"}
    if set(spec) - allowed:
        raise ValueError("unknown spec keys")
    dice = spec.get("dice", {})
    if not isinstance(dice, dict) or dice.get("mode", "single") not in MODES:
        raise ValueError("unsupported dice mode")
    mode = dice.get("mode", "single")
    count = dice.get("count", 1)
    if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= 20:
        raise ValueError("dice count must be an integer from 1 to 20")
    if "faces" in dice:
        if set(dice) - {"mode", "count", "faces"}:
            raise ValueError("unknown dice keys")
        faces = dice["faces"]
        if not isinstance(faces, list) or not 1 <= len(faces) <= 1000:
            raise ValueError("faces must be non-empty")
        values, weights = [], []
        for item in faces:
            if not isinstance(item, dict):
                raise ValueError("weighted faces must be objects")
            values.append(_number(item.get("value"), "face value"))
            weight = item.get("weight", 1)
            if isinstance(weight, bool) or not isinstance(weight, int) or weight < 1:
                raise ValueError("face weight must be a positive integer")
            weights.append(weight)
        sides = None
    else:
        if set(dice) - {"mode", "count", "sides"}:
            raise ValueError("unknown dice keys")
        sides = dice.get("sides", 6)
        if isinstance(sides, bool) or not isinstance(sides, int) or not 1 <= sides <= 1000000:
            raise ValueError("sides must be a positive integer")
        values, weights = None, None
    if mode == "single" and count != 1:
        raise ValueError("single mode requires count=1")
    if mode == "count_successes" and "success_pool" not in spec:
        raise ValueError("count_successes requires success_pool")
    target = spec.get("target", {"op": ">=", "value": 1})
    if not isinstance(target, dict) or target.get("op", ">=") not in OPS:
        raise ValueError("target op unsupported")
    _number(target.get("value"), "target value")
    modifier = _number(spec.get("modifier", 0), "modifier")
    natural = spec.get("natural")
    if natural is not None:
        if mode != "single" or count != 1 or values is not None:
            raise ValueError("natural overrides require one standard die")
        if not isinstance(natural, dict):
            raise ValueError("natural must be an object")
        for key in ("fail", "success"):
            if key in natural and (isinstance(natural[key], bool) or not isinstance(natural[key], int)):
                raise ValueError("natural faces must be integers")
            if key in natural and not 1 <= natural[key] <= sides:
                raise ValueError("natural face out of range")
        if natural.get("fail") == natural.get("success"):
            raise ValueError("natural fail and success must differ")
    reroll = spec.get("reroll_failed", False)
    if not isinstance(reroll, bool):
        raise ValueError("reroll_failed must be boolean")
    pool = spec.get("success_pool")
    if pool is not None:
        if not isinstance(pool, dict) or mode != "count_successes" or set(pool) - {"threshold", "required"}:
            raise ValueError("success_pool requires count_successes")
        _number(pool.get("threshold"), "success_pool threshold")
        req = pool.get("required", 1)
        if isinstance(req, bool) or not isinstance(req, int) or not 1 <= req <= count:
            raise ValueError("success_pool required must be 1..count")
        if "target" in spec and (target.get("op", ">=") != ">=" or target.get("value") != req):
            raise ValueError("success_pool target must match required")
        if modifier != 0:
            raise ValueError("modifier is unsupported for success pools")
    effects = spec.get("effects", {})
    if not isinstance(effects, dict) or set(effects)-{"reroll_ones", "explode_max", "armour", "ap"}:
        raise ValueError("Unsupported effects")
    for flag in ("reroll_ones", "explode_max"):
        if type(effects.get(flag, False)) is not bool:
            raise ValueError(flag+" must be boolean")
    for field in ("armour", "ap"):
        value = effects.get(field, 0)
        if type(value) is not int or not 0 <= value <= 1000:
            raise ValueError(field+" must be an integer from 0 to 1000")
    if values is not None and (effects.get("reroll_ones") or effects.get("explode_max")):
        raise ValueError("Face effects require standard dice")
    if reroll and effects.get("reroll_ones"):
        raise ValueError("Choose reroll ones OR reroll failed checks")
    if mode == "count_successes" and (effects.get("armour",0) or effects.get("ap",0)):
        raise ValueError("Armour/AP apply to numeric score checks, not success pools")
    opposed = spec.get("opposed")
    if opposed is not None and (not isinstance(opposed, dict) or set(opposed) - {"defender", "ties", "direction"}):
        raise ValueError("opposed must be an object")
    if opposed is not None:
        if "defender" not in opposed or not isinstance(opposed["defender"], dict):
            raise ValueError("opposed defender required")
        if opposed.get("ties", "defender") not in ("attacker", "defender"):
            raise ValueError("opposed ties must be attacker or defender")
        if opposed.get("direction", "higher") not in ("higher", "lower"):
            raise ValueError("opposed direction must be higher or lower")
        if opposed["defender"].get("opposed") is not None:
            raise ValueError("nested opposed checks unsupported")
        if natural or reroll:
            raise ValueError("natural/reroll opposed combinations unsupported")
    if pool is not None and "required" not in pool:
        pool = dict(pool, required=1)
    return dict(dice=dice, mode=mode, count=count, sides=sides, values=values,
                weights=weights, target=target, modifier=modifier, natural=natural,
                pool=pool, opposed=opposed, effects=effects)


def _draw(cfg, rng):
    if cfg["values"] is not None:
        return rng.choices(cfg["values"], weights=cfg["weights"], k=1)[0]
    return rng.randint(1, cfg["sides"])


def _compare(score, target):
    op, value = target.get("op", ">="), target["value"]
    return {">": score > value, ">=": score >= value, "<": score < value,
            "<=": score <= value, "==": score == value, "!=": score != value}[op]


def _one(spec, rng, seed=None):
    cfg = _spec(spec)
    effects = cfg["effects"]
    original = tuple(_draw(cfg, rng) for _ in range(cfg["count"]))
    base = tuple(_draw(cfg, rng) if effects.get("reroll_ones") and x == 1 else x for x in original)
    bonuses = tuple(_draw(cfg, rng) if effects.get("explode_max") and x == cfg["sides"] else 0 for x in base)
    # One bonus die per maximum; bonus dice never reroll or explode again.
    rolls = tuple(x+b for x,b in zip(base,bonuses)) if cfg["mode"] != "count_successes" else base+tuple(b for b in bonuses if b)

    mode = cfg["mode"]
    if mode == "single": kept = rolls
    elif mode == "sum": kept = rolls
    elif mode == "keep_highest": kept = (max(rolls),)
    elif mode == "keep_lowest": kept = (min(rolls),)
    else: kept = tuple(x for x in rolls if _compare(x, {"op": ">=", "value": cfg["pool"]["threshold"]}))
    score = (len(kept) if mode == "count_successes" else sum(kept)) + (0 if mode == "count_successes" else cfg["modifier"])
    effective_armour = max(0, effects.get("armour", 0)-effects.get("ap", 0))
    score -= effective_armour
    target = {"op": ">=", "value": cfg["pool"]["required"]} if mode == "count_successes" else cfg["target"]
    success = _compare(score, target)
    natural = cfg["natural"]
    if natural and original[0] == natural.get("fail"):
        success = False
    if natural and original[0] == natural.get("success"):
        success = True
    if not success and spec.get("reroll_failed", False):
        retry = dict(spec)
        retry["reroll_failed"] = False
        first = ResolutionResult(rolls, kept, score, False, score - cfg["target"]["value"], {"rerolled": True})
        second = _one(retry, rng, seed)
        return ResolutionResult(first.rolls + second.rolls, second.kept, second.score, second.success,
                                second.margin, {"rerolled": True, "first": {"rolls": first.rolls, "score": first.score},
                                                "second": second.audit, "first_effects": {"original": original, "base": base, "bonuses": bonuses}})
    margin = score - target["value"]
    if target["op"] in ("<", "<="):
        margin = target["value"] - score
    return ResolutionResult(rolls, kept, score, success, margin,
                            {"seed": seed, "mode": mode, "target": target, "natural": natural,
                             "rolls": rolls, "kept": kept, "score": score, "effects": effects,
                             "original": original, "after_face_rerolls": base, "explosion_bonus": bonuses, "effective_armour": effective_armour})


def resolve(spec, *, rng=None, seed=None):
    if rng is not None and seed is not None:
        raise ValueError("provide rng or seed, not both")
    if seed is not None and (isinstance(seed, bool) or not isinstance(seed, int)):
        raise ValueError("seed must be an integer")
    local = rng or random.Random(seed)
    cfg = _spec(spec)
    if cfg["opposed"]:
        defender_cfg = cfg["opposed"]["defender"]
        defender = _spec(defender_cfg)
        if defender["natural"] is not None or defender_cfg.get("reroll_failed", False):
            raise ValueError("natural/reroll opposed defender combinations unsupported")
    result = _one(spec, local, seed)
    opposed = cfg["opposed"]
    if opposed:
        defender = resolve(opposed["defender"], rng=local)
        attacker_wins = result.score > defender.score if opposed.get("direction", "higher") == "higher" else result.score < defender.score
        ties = opposed.get("ties", "defender")
        success = attacker_wins if result.score != defender.score else ties == "attacker"
        return ResolutionResult(result.rolls, result.kept, result.score, success,
                                result.score - defender.score,
                                {"attacker": result.audit, "defender": defender.audit, "ties": ties})
    return result


def batch(spec, count, *, seed=None):
    if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= 100000:
        raise ValueError("batch count must be 1..100000")
    if seed is not None and (isinstance(seed, bool) or not isinstance(seed, int)):
        raise ValueError("seed must be an integer")
    _spec(spec)
    rng = random.Random(seed)
    hist, successes, total = Counter(), 0, 0.0
    for _ in range(count):
        result = resolve(spec, rng=rng)
        successes += int(result.success)
        total += result.score
        hist[str(result.score)] += 1
    return BatchSummary(count, seed, successes, successes / count,
                        dict(sorted(hist.items())), total / count, "ok")


_PRESETS = {
    "d20": {"dice": {"mode": "single", "sides": 20}, "target": {"op": ">=", "value": 10}},
    "d10": {"dice": {"mode": "single", "sides": 10}, "target": {"op": ">=", "value": 7}},
    "2d6": {"dice": {"mode": "sum", "count": 2, "sides": 6}, "target": {"op": ">=", "value": 7}},
    "percentile_roll_under": {"dice": {"mode": "single", "sides": 100}, "target": {"op": "<=", "value": 50}},
    "d6pool": {"dice": {"mode": "count_successes", "count": 5, "sides": 6}, "success_pool": {"threshold": 5, "required": 2}, "target": {"op": ">=", "value": 2}},
    "advantage": {"dice": {"mode": "keep_highest", "count": 2, "sides": 20}, "target": {"op": ">=", "value": 10}},
}


def preset(name):
    if name not in _PRESETS:
        raise KeyError(name)
    import copy
    return copy.deepcopy(_PRESETS[name])


def register_preset(name, spec):
    if not isinstance(name, str) or not name or name in _PRESETS:
        raise ValueError("preset name unavailable")
    _spec(spec)
    _PRESETS[name] = dict(spec)
