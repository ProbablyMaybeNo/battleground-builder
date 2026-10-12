"""Batch 2 numeric resolution and rule sandbox.

The vendored resolution module is deliberately left untouched.  This module is
the opt-in path used when a request contains ``spec.advanced``.
"""
from __future__ import annotations

import copy
import math
import random
import sys
from pathlib import Path
from collections import Counter
from typing import Any

OPS = {">", ">=", "<", "<=", "==", "!="}
ADVANCED_KEYS = {"faces", "reroll", "explode", "selection", "cancellation", "critical", "rules", "defender", "modifiers"}
RULE_KEYS = {"id", "name", "trigger", "priority", "stacking", "conditions", "costs", "effects"}
MAX_DICE = 200


def _finite(value: Any, label: str) -> float | int:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{label} must be a finite number")
    return value


def _integer(value: Any, label: str, low: int, high: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"{label} must be an integer from {low} to {high}")
    return value


def _op(value: Any, label: str = "comparison op") -> str:
    if value not in OPS:
        raise ValueError(f"{label} unsupported")
    return value


def compare(left: float | int, op: str, right: float | int) -> bool:
    return {">": left > right, ">=": left >= right, "<": left < right,
            "<=": left <= right, "==": left == right, "!=": left != right}[op]


def _legacy_without_advanced(spec: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in spec.items() if key != "advanced"}


def _validate_face_effect(effect: Any, label: str) -> dict[str, Any]:
    if not isinstance(effect, dict) or set(effect) != {"op", "value", "limit"}:
        raise ValueError(f"{label} must contain op, value and limit")
    return {"op": _op(effect["op"], f"{label} op"),
            "value": _finite(effect["value"], f"{label} value"),
            "limit": _integer(effect["limit"], f"{label} limit", 0, 10)}


def _validate_state(state: Any) -> dict[str, dict[str, float | int]]:
    if state is None:
        state = {}
    if not isinstance(state, dict) or set(state) - {"actor", "target"}:
        raise ValueError("sandboxState must contain actor and target state objects")
    out: dict[str, dict[str, float | int]] = {}
    total = 0
    for owner in ("actor", "target"):
        values = state.get(owner, {})
        if not isinstance(values, dict):
            raise ValueError(f"sandboxState.{owner} must be an object")
        if len(values) > 100:
            raise ValueError("sandboxState allows at most 100 keys")
        result: dict[str, float | int] = {}
        for key, value in values.items():
            if not isinstance(key, str) or not key:
                raise ValueError("sandbox state keys must be non-empty strings")
            result[key] = _finite(value, f"sandboxState.{owner}.{key}")
        total += len(result)
        out[owner] = result
    if total > 100:
        raise ValueError("sandboxState allows at most 100 keys")
    return out


def _validate_advanced(spec: dict[str, Any], state: dict[str, dict[str, float | int]]) -> dict[str, Any]:
    if not isinstance(spec, dict):
        raise ValueError("spec must be an object")
    advanced = spec.get("advanced")
    if not isinstance(advanced, dict):
        raise ValueError("advanced must be an object")
    unknown = set(advanced) - ADVANCED_KEYS
    if unknown:
        raise ValueError(f"unknown advanced keys: {', '.join(sorted(unknown))}")
    out = copy.deepcopy(advanced)
    if "defender" in out:
        if "opposed" not in spec:
            raise ValueError("advanced defender config requires an opposed check")
        defender = out["defender"]
        if not isinstance(defender, dict):
            raise ValueError("advanced defender must be an object")
        allowed_defender = {"mode", "faces", "poolThreshold", "reroll", "explode", "selection", "cancellation"}
        if set(defender) - allowed_defender:
            raise ValueError("unknown advanced defender keys")
        if defender.get("mode") not in {"sum", "keep_highest", "keep_lowest", "count_successes"}:
            raise ValueError("advanced defender mode unsupported")
        if "faces" in defender:
            faces = defender["faces"]
            if not isinstance(faces, list) or not 2 <= len(faces) <= 100:
                raise ValueError("advanced defender faces must contain 2 to 100 values")
            defender["faces"] = [_finite(face, "advanced defender face") for face in faces]
        for name in ("reroll", "explode"):
            if name in defender:
                defender[name] = _validate_face_effect(defender[name], f"advanced defender {name}")
        if "selection" in defender:
            selection = defender["selection"]
            if not isinstance(selection, dict) or set(selection) != {"mode", "count"} or selection["mode"] not in {"keep_highest", "keep_lowest", "drop_highest", "drop_lowest"}:
                raise ValueError("advanced defender selection unsupported")
            defender["selection"] = {"mode": selection["mode"], "count": _integer(selection["count"], "defender selection count", 0, MAX_DICE)}
        if "cancellation" in defender:
            cancellation = defender["cancellation"]
            if not isinstance(cancellation, dict) or set(cancellation) != {"face", "count"}:
                raise ValueError("advanced defender cancellation unsupported")
            defender["cancellation"] = {"face": _finite(cancellation["face"], "defender cancellation face"),
                                          "count": _integer(cancellation["count"], "defender cancellation count", 1, 20)}
        if "poolThreshold" in defender:
            defender["poolThreshold"] = _finite(defender["poolThreshold"], "advanced defender poolThreshold")
    if "faces" in out:
        faces = out["faces"]
        if not isinstance(faces, list) or not 2 <= len(faces) <= 100:
            raise ValueError("advanced faces must contain 2 to 100 values")
        out["faces"] = [_finite(face, "advanced face") for face in faces]
    for name in ("reroll", "explode"):
        if name in out:
            out[name] = _validate_face_effect(out[name], f"advanced {name}")
    if "selection" in out:
        selection = out["selection"]
        if not isinstance(selection, dict) or set(selection) != {"mode", "count"}:
            raise ValueError("advanced selection must contain mode and count")
        if selection["mode"] not in {"keep_highest", "keep_lowest", "drop_highest", "drop_lowest"}:
            raise ValueError("advanced selection mode unsupported")
        out["selection"] = {"mode": selection["mode"], "count": _integer(selection["count"], "selection count", 0, MAX_DICE)}
    if "cancellation" in out:
        cancellation = out["cancellation"]
        if not isinstance(cancellation, dict) or set(cancellation) != {"face", "count"}:
            raise ValueError("advanced cancellation must contain face and count")
        out["cancellation"] = {"face": _finite(cancellation["face"], "cancellation face"),
            "count": _integer(cancellation["count"], "cancellation count", 1, 20)}
    if "critical" in out:
        critical = out["critical"]
        if not isinstance(critical, dict) or set(critical) != {"basis", "op", "value"}:
            raise ValueError("advanced critical must contain basis, op and value")
        if critical["basis"] not in {"natural", "total", "margin"}:
            raise ValueError("critical basis unsupported")
        out["critical"] = {"basis": critical["basis"], "op": _op(critical["op"], "critical op"),
                            "value": _finite(critical["value"], "critical value")}
    known_states = {owner: set(values) for owner, values in state.items()}
    modifiers = out.get("modifiers", [])
    if not isinstance(modifiers, list) or len(modifiers) > 16:
        raise ValueError("advanced modifiers must contain at most 16 entries")
    normalized_modifiers = []
    modifier_ids: set[str] = set()
    for index, modifier in enumerate(modifiers):
        if not isinstance(modifier, dict) or set(modifier) != {"id", "name", "enabled", "conditions", "effects"}:
            raise ValueError("modifier requires id, name, enabled, conditions and effects")
        if not isinstance(modifier["id"], str) or not modifier["id"] or not isinstance(modifier["name"], str) or not modifier["name"].strip():
            raise ValueError("modifier id and name must be non-empty strings")
        if modifier["id"] in modifier_ids:
            raise ValueError("modifier IDs must be unique")
        modifier_ids.add(modifier["id"])
        if not isinstance(modifier["enabled"], bool):
            raise ValueError("modifier enabled must be a boolean")
        conditions, effects = modifier["conditions"], modifier["effects"]
        if not isinstance(conditions, list) or len(conditions) > 8:
            raise ValueError("modifier conditions must contain at most 8 entries")
        if not isinstance(effects, list) or not 1 <= len(effects) <= 8:
            raise ValueError("modifier effects must contain 1 to 8 entries")
        normalized_conditions = []
        for condition in conditions:
            if not isinstance(condition, dict) or set(condition) != {"source", "key", "op", "value"}:
                raise ValueError("modifier condition requires source, key, op and value")
            if condition["source"] not in {"actor", "target"} or not isinstance(condition["key"], str) or condition["key"] not in known_states[condition["source"]]:
                raise ValueError("modifier condition references an unknown actor or target stat")
            normalized_conditions.append({"source": condition["source"], "key": condition["key"],
                                          "op": _op(condition["op"], "modifier condition op"),
                                          "value": _finite(condition["value"], "modifier condition value")})
        normalized_effects = []
        for effect in effects:
            if not isinstance(effect, dict) or effect.get("type") not in {"roll_modifier", "roll_add", "roll_subtract", "target_number", "dice_count", "reroll", "explode"}:
                raise ValueError("modifier effect type unsupported")
            kind = effect["type"]
            if kind in {"roll_modifier", "roll_add", "roll_subtract", "target_number", "dice_count"}:
                if set(effect) != {"type", "amount"}:
                    raise ValueError("numeric modifier effect requires type and amount")
                amount = _finite(effect["amount"], "modifier effect amount")
                if kind == "dice_count" and not isinstance(amount, int):
                    raise ValueError("dice count adjustment must be a whole number")
                if kind in {"roll_add", "roll_subtract"} and amount < 0:
                    raise ValueError("roll add/subtract amount must be nonnegative")
                normalized_effects.append({"type": kind, "amount": amount})
            else:
                if set(effect) != {"type", "op", "value", "limit"}:
                    raise ValueError("face modifier effect requires type, op, value and limit")
                normalized_effects.append({"type": kind, "op": _op(effect["op"], "modifier face op"),
                    "value": _finite(effect["value"], "modifier face value"),
                    "limit": _integer(effect["limit"], "modifier face limit", 0, 10)})
        normalized_modifiers.append({"id": modifier["id"], "name": modifier["name"].strip(),
                                     "enabled": modifier["enabled"], "conditions": normalized_conditions,
                                     "effects": normalized_effects})
    if "modifiers" in out:
        out["modifiers"] = normalized_modifiers
    rules = out.get("rules", [])
    if not isinstance(rules, list) or len(rules) > 32:
        raise ValueError("advanced rules must contain at most 32 rules")
    normalized_rules = []
    for index, rule in enumerate(rules):
        if not isinstance(rule, dict) or set(rule) - RULE_KEYS:
            raise ValueError("unknown outcome rule keys")
        required = {"id", "name", "trigger", "priority", "stacking", "conditions", "costs", "effects"}
        if set(rule) != required:
            raise ValueError("outcome rule requires id, name, trigger, priority, stacking, conditions, costs and effects")
        if not isinstance(rule["id"], str) or not isinstance(rule["name"], str):
            raise ValueError("outcome rule id and name must be strings")
        if rule["trigger"] not in {"always", "success", "failure", "critical", "tie"}:
            raise ValueError("outcome trigger unsupported")
        priority = _finite(rule["priority"], "outcome priority")
        if rule["stacking"] not in {"stack", "once"}:
            raise ValueError("outcome stacking unsupported")
        conditions = rule["conditions"]
        costs = rule["costs"]
        effects = rule["effects"]
        if not isinstance(conditions, list) or not isinstance(costs, list) or not isinstance(effects, list):
            raise ValueError("outcome conditions, costs and effects must be arrays")
        normalized_conditions = []
        for condition in conditions:
            if not isinstance(condition, dict) or set(condition) != {"source", "key", "op", "value"}:
                raise ValueError("invalid outcome condition")
            source = condition["source"]
            if source not in {"score", "margin", "actor", "target"}:
                raise ValueError("outcome condition source unsupported")
            if not isinstance(condition["key"], str):
                raise ValueError("outcome condition key must be a string")
            if source in {"actor", "target"} and condition["key"] not in known_states[source]:
                raise ValueError(f"outcome condition references missing {source} key {condition['key']}")
            normalized_conditions.append({"source": source, "key": condition["key"], "op": _op(condition["op"], "condition op"),
                                         "value": _finite(condition["value"], "condition value")})
        normalized_costs = []
        for cost in costs:
            if not isinstance(cost, dict) or set(cost) != {"target", "key", "amount"}:
                raise ValueError("invalid outcome cost")
            if cost["target"] not in {"actor", "target"} or not isinstance(cost["key"], str):
                raise ValueError("outcome cost target or key unsupported")
            if cost["key"] not in known_states[cost["target"]]:
                raise ValueError(f"outcome cost references missing {cost['target']} key {cost['key']}")
            amount = _finite(cost["amount"], "outcome cost amount")
            if amount < 0:
                raise ValueError("outcome cost amount must be nonnegative")
            normalized_costs.append({"target": cost["target"], "key": cost["key"], "amount": amount})
        normalized_effects = []
        for effect in effects:
            if not isinstance(effect, dict) or set(effect) != {"target", "operation", "key", "value", "duration"}:
                raise ValueError("invalid outcome effect")
            target = effect["target"]
            operation = effect["operation"]
            if target not in {"actor", "target"} or operation not in {"add", "set", "status"}:
                raise ValueError("outcome effect target or operation unsupported")
            if not isinstance(effect["key"], str) or not effect["key"]:
                raise ValueError("outcome effect key must be a non-empty string")
            value = _finite(effect["value"], "outcome effect value")
            duration = effect["duration"]
            if duration is not None:
                duration = _integer(duration, "outcome status duration", 1, 2**31 - 1)
            if operation in {"add", "set"} and effect["key"] not in known_states[target]:
                raise ValueError(f"outcome effect references missing {target} key {effect['key']}")
            if operation == "status" and value < 0:
                raise ValueError("outcome status stacks must be nonnegative")
            normalized_effects.append({"target": target, "operation": operation, "key": effect["key"],
                                      "value": value, "duration": duration})
        normalized_rules.append({"id": rule["id"], "name": rule["name"], "trigger": rule["trigger"],
                                 "priority": priority, "stacking": rule["stacking"],
                                 "conditions": normalized_conditions, "costs": normalized_costs,
                                 "effects": normalized_effects, "_index": index})
    normalized_rules.sort(key=lambda rule: (rule["priority"], rule["_index"]))
    out["rules"] = normalized_rules
    return out


def _apply_modifiers(spec: dict[str, Any], advanced: dict[str, Any],
                     state: dict[str, dict[str, float | int]]) -> tuple[dict[str, Any], dict[str, Any], list[dict[str, Any]]]:
    """Apply eligible, pre-roll modifier bundles to an isolated copy of the check."""
    effective = copy.deepcopy(_legacy_without_advanced(spec))
    effective_advanced = {key: copy.deepcopy(value) for key, value in advanced.items() if key != "modifiers"}
    results: list[dict[str, Any]] = []
    for modifier in advanced.get("modifiers", []):
        if not modifier["enabled"]:
            results.append({"name": modifier["name"], "applied": False, "reason": "disabled"})
            continue
        failed = next((condition for condition in modifier["conditions"]
                       if not compare(state[condition["source"]].get(condition["key"], float("nan")),
                                      condition["op"], condition["value"])), None)
        if failed is not None:
            results.append({"name": modifier["name"], "applied": False,
                            "reason": f"{failed['source']} {failed['key']} condition not met"})
            continue
        for effect in modifier["effects"]:
            kind = effect["type"]
            if kind in {"roll_modifier", "roll_add", "roll_subtract"}:
                if effective.get("dice", {}).get("mode") == "count_successes":
                    raise ValueError("Roll modifiers do not apply to success-counting pools; adjust the success target instead.")
                delta = -effect["amount"] if kind == "roll_subtract" else effect["amount"]
                effective["modifier"] = effective.get("modifier", 0) + delta
            elif kind == "target_number":
                if "opposed" in effective:
                    raise ValueError("Target-number modifiers do not apply to opposed checks.")
                if effective.get("dice", {}).get("mode") == "count_successes" and not isinstance(effect["amount"], int):
                    raise ValueError("Required-success adjustments must be whole numbers.")
                effective["target"]["value"] += effect["amount"]
                if "success_pool" in effective:
                    effective["success_pool"]["required"] = effective["target"]["value"]
            elif kind == "dice_count":
                count = effective["dice"]["count"] + effect["amount"]
                if not 1 <= count <= MAX_DICE:
                    raise ValueError(f"Modifier {modifier['name']} makes dice count fall outside 1 to {MAX_DICE}.")
                effective["dice"]["count"] = count
                if "success_pool" in effective and effective["success_pool"]["required"] > count:
                    raise ValueError("Dice-count modifier leaves fewer dice than the required successes.")
            else:
                if kind in effective_advanced or (kind == "reroll" and effective.get("effects", {}).get("reroll_ones")) or (kind == "explode" and effective.get("effects", {}).get("explode_max")):
                    raise ValueError(f"Only one {kind} effect can be active; remove the duplicate from the base mechanic or modifier list.")
                effective_advanced[kind] = {key: value for key, value in effect.items() if key != "type"}
        results.append({"name": modifier["name"], "applied": True, "reason": "conditions met"})
    return effective, effective_advanced, results


def _draw(rng: random.Random, faces: list[float | int] | None, sides: int) -> float | int:
    return rng.choice(faces) if faces is not None else rng.randint(1, sides)


def _apply_selection(values: list[float | int], selection: dict[str, Any] | None) -> list[float | int]:
    if not selection:
        return list(values)
    mode, count = selection["mode"], selection["count"]
    if count == 0 and mode.startswith("drop"):
        return list(values)
    if mode.startswith("keep"):
        if count > len(values):
            return list(values)
        ordered = sorted(range(len(values)), key=lambda i: values[i], reverse=mode == "keep_highest")
        keep = set(ordered[:count])
        return [value for i, value in enumerate(values) if i in keep]
    if count >= len(values):
        raise ValueError("selection would remove every die")
    ordered = sorted(range(len(values)), key=lambda i: values[i], reverse=mode == "drop_highest")
    drop = set(ordered[:count])
    return [value for i, value in enumerate(values) if i not in drop]


def _state_snapshot(state: dict[str, dict[str, float | int]]) -> dict[str, dict[str, float | int]]:
    return {owner: dict(values) for owner, values in state.items()}


def _advanced_defender_result(base_defender: dict[str, Any], config: dict[str, Any], rng: random.Random) -> dict[str, Any]:
    """Resolve the optional advanced defender override with the base die count/sides/modifier."""
    base = copy.deepcopy(base_defender)
    base_dice = dict(base.get("dice", {}))
    mode = config["mode"]
    base_dice["mode"] = mode
    if mode == "count_successes":
        threshold = config.get("poolThreshold", 1)
        count = base_dice.get("count", 1)
        base["success_pool"] = {"threshold": threshold, "required": 1}
        base["target"] = {"op": ">=", "value": 1}
        base["modifier"] = 0
        # _spec validates success-pool required against the retained base count.
        if count < 1:
            raise ValueError("advanced defender count must be at least 1")
    base["dice"] = base_dice
    advanced = {key: copy.deepcopy(value) for key, value in config.items()
                if key in {"faces", "reroll", "explode", "selection", "cancellation"}}
    # Defender's custom mode is expressed in its legacy dice object; no rule or
    # critical processing is permitted for the defender override.
    temp = dict(base, advanced=advanced)
    return resolve_advanced(temp, rng=rng, sandbox_state={"actor": {}, "target": {}}, elapsed_ticks=0)


def _resolve_rules(advanced: dict[str, Any], state: dict[str, dict[str, float | int]], score: float | int,
                   margin: float | int, success: bool, critical: bool, tie: bool) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    statuses: dict[str, dict[str, dict[str, Any]]] = {"actor": {}, "target": {}}
    # Keep the sandbox state isolated from caller input and make status handling explicit.
    rules_out: list[dict[str, Any]] = []
    for rule in advanced.get("rules", []):
        trigger = rule["trigger"]
        trigger_ok = {"always": True, "success": success, "failure": not success,
                      "critical": critical, "tie": tie}[trigger]
        reason = "eligible"
        if not trigger_ok:
            rules_out.append({"name": rule["name"], "applied": False, "reason": f"trigger {trigger} not met"})
            continue
        eligible = True
        for condition in rule["conditions"]:
            source = condition["source"]
            if source == "score":
                actual = score
            elif source == "margin":
                actual = margin
            else:
                actual = state[source].get(condition["key"])
            if actual is None or not compare(actual, condition["op"], condition["value"]):
                eligible = False
                reason = f"condition {condition['key']} failed"
                break
        if not eligible:
            rules_out.append({"name": rule["name"], "applied": False, "reason": reason})
            continue
        # Costs are checked as a single transaction, including duplicate entries.
        required: dict[tuple[str, str], float | int] = {}
        for cost in rule["costs"]:
            key = (cost["target"], cost["key"])
            required[key] = required.get(key, 0) + cost["amount"]
        if any(state[owner][key] < amount for (owner, key), amount in required.items()):
            rules_out.append({"name": rule["name"], "applied": False, "reason": "insufficient state for costs"})
            continue
        for (owner, key), amount in required.items():
            state[owner][key] -= amount
        for effect in rule["effects"]:
            owner, operation, key = effect["target"], effect["operation"], effect["key"]
            if operation in {"add", "set"}:
                if operation == "add":
                    state[owner][key] += effect["value"]
                else:
                    state[owner][key] = effect["value"]
                continue
            current = statuses[owner].get(key)
            if rule["stacking"] == "once" and current is not None:
                continue
            duration = effect["duration"]
            if current is None:
                statuses[owner][key] = {"stacks": effect["value"], "remaining": duration}
            else:
                current["stacks"] += effect["value"]
                if current["remaining"] is None or duration is None:
                    current["remaining"] = None
                else:
                    current["remaining"] = max(current["remaining"], duration)
        rules_out.append({"name": rule["name"], "applied": True, "reason": "applied"})
    return rules_out, statuses


def resolve_advanced(spec: dict[str, Any], *, rng: random.Random, sandbox_state: Any = None,
                     elapsed_ticks: int = 0) -> dict[str, Any]:
    """Resolve one advanced check.  Validation happens before consuming random state."""
    try:
        from sim_core.resolution import _spec
    except ModuleNotFoundError:  # direct module use in the Python test suite
        sys.path.insert(0, str(Path(__file__).parent / "vendor"))
        from sim_core.resolution import _spec

    state = _validate_state(sandbox_state)
    advanced = _validate_advanced(spec, state)
    effective_spec, advanced, modifier_results = _apply_modifiers(spec, advanced, state)
    numeric = _spec(effective_spec)
    count = numeric["count"]
    faces = advanced.get("faces")
    sides = numeric["sides"]
    if faces is not None:
        # The advanced face list intentionally overrides legacy die sides.
        sides = None
    generated = 0
    original: list[float | int] = []
    final_values: list[float | int] = []
    reroll_audit: list[list[float | int]] = []
    explosion_audit: list[list[float | int]] = []

    def draw() -> float | int:
        nonlocal generated
        generated += 1
        if generated > MAX_DICE:
            raise ValueError("advanced resolution limit reached: total dice exceeded 200")
        return _draw(rng, faces, sides or 1)

    reroll = advanced.get("reroll")
    explode = advanced.get("explode")
    legacy_reroll = reroll is None and faces is None and bool(numeric["effects"].get("reroll_ones"))
    legacy_explode = explode is None and faces is None and bool(numeric["effects"].get("explode_max"))

    def one(depth: int = 0, initial: float | int | None = None) -> None:
        value = draw() if initial is None else initial
        start_value = value
        rerolls: list[float | int] = []
        if reroll:
            attempts = 0
            while compare(value, reroll["op"], reroll["value"]):
                if attempts >= reroll["limit"]:
                    raise ValueError("advanced reroll limit reached while condition still matched")
                value = draw()
                rerolls.append(value)
                attempts += 1
        elif legacy_reroll and value == 1:
            value = draw()
            rerolls.append(value)
        reroll_audit.append([start_value, *rerolls])
        final_values.append(value)
        if explode and compare(value, explode["op"], explode["value"]):
            if depth >= explode["limit"]:
                raise ValueError("advanced explosion limit reached while condition still matched")
            child: list[float | int] = []
            before = len(final_values)
            one(depth + 1)
            child.extend(final_values[before:])
            explosion_audit.append(child)
        elif legacy_explode and value == sides:
            # The legacy flag is deliberately one bonus die, with no recursive
            # effects, matching the frozen vendor resolver.
            bonus = draw()
            if numeric["mode"] == "count_successes":
                final_values.append(bonus)
            else:
                final_values[-1] += bonus
            explosion_audit.append([bonus])

    for _ in range(count):
        initial = draw()
        original.append(initial)
        one(0, initial)

    selection = advanced.get("selection")
    if selection is None and numeric["mode"] in {"keep_highest", "keep_lowest"}:
        # Preserve the legacy mode's one-die keep semantics when no advanced
        # selection was authored.  An explicit advanced selection replaces it.
        selection = {"mode": numeric["mode"], "count": 1}
    selected = _apply_selection(final_values, selection)
    if not selected:
        raise ValueError("advanced selection must retain at least one die")
    cancellation = advanced.get("cancellation")
    canceled = 0
    if cancellation and numeric["mode"] == "count_successes":
        canceled = min(cancellation["count"], sum(value == cancellation["face"] for value in selected))
    if numeric["mode"] == "count_successes":
        threshold = numeric["pool"]["threshold"]
        successes = max(0, sum(value >= threshold for value in selected) - canceled)
        score = successes
    else:
        successes = 0
        score = sum(selected) + numeric["modifier"]
    target = numeric["target"]
    opposed = numeric.get("opposed")
    defender_result = None
    tie = False
    if opposed:
        if "defender" in advanced:
            defender_result = _advanced_defender_result(opposed["defender"], advanced["defender"], rng)
        else:
            from sim_core.resolution import resolve
            defender_result = resolve(opposed["defender"], rng=rng)
        defender_score = defender_result["score"] if isinstance(defender_result, dict) else defender_result.score
        tie = score == defender_score
        success = (score > defender_score) if not tie else opposed.get("ties", "defender") == "attacker"
        margin = score - defender_score
    else:
        success = compare(score, target["op"], target["value"])
        margin = target["value"] - score if target["op"] in {"<", "<="} else score - target["value"]
    natural = numeric.get("natural")
    natural_override = None
    if natural and original[0] == natural.get("fail"):
        success = False
        natural_override = "automatic failure"
    elif natural and original[0] == natural.get("success"):
        success = True
        natural_override = "automatic success"
    critical_spec = advanced.get("critical")
    critical = False
    if critical_spec:
        basis = critical_spec["basis"]
        if basis == "natural":
            critical = any(compare(value, critical_spec["op"], critical_spec["value"]) for value in original)
        elif basis == "total":
            critical = compare(score, critical_spec["op"], critical_spec["value"])
        else:
            critical = compare(margin, critical_spec["op"], critical_spec["value"])
    state_before = _state_snapshot(state)
    rule_results, statuses = _resolve_rules(advanced, state, score, margin, success, critical, tie)
    if not isinstance(elapsed_ticks, int) or isinstance(elapsed_ticks, bool) or not 0 <= elapsed_ticks <= 1000:
        raise ValueError("elapsedTicks must be an integer from 0 to 1000")
    expired_statuses: list[str] = []
    for owner in ("actor", "target"):
        for key in list(statuses[owner]):
            remaining = statuses[owner][key]["remaining"]
            if remaining is not None:
                remaining -= elapsed_ticks
                if remaining <= 0:
                    expired_statuses.append(f"{owner}.{key}")
                    del statuses[owner][key]
                else:
                    statuses[owner][key]["remaining"] = remaining
    steps = [f"original rolls: {original}", f"rerolls: {reroll_audit}",
             f"explosions: {explosion_audit}", f"selection kept: {selected}",
             f"pool cancellation: {canceled}",
             f"comparison: score {score}, margin {margin}, success {bool(success)}",
             f"critical: {critical}",
             f"rules: {sum(1 for item in rule_results if item['applied'])} applied"]
    steps.extend(f"modifier {item['name']}: {item['reason']}" for item in modifier_results)
    if expired_statuses:
        steps.append(f"expired statuses: {expired_statuses}")
    audit_advanced = {"steps": steps,
                      "critical": critical, "tie": tie, "stateBefore": state_before, "stateAfter": _state_snapshot(state),
                      "statuses": statuses, "ruleResults": rule_results,
                      "modifierResults": modifier_results,
                      "original": original, "afterFaceEffects": final_values, "selected": selected,
                      "rerolls": reroll_audit, "explosions": explosion_audit, "canceled": canceled,
                      "generatedDice": generated, "expiredStatuses": expired_statuses,
                      "naturalOverride": natural_override}
    audit: dict[str, Any] = {"mode": numeric["mode"], "target": target, "original": original,
                             "after_face_rerolls": final_values, "kept": selected, "score": score,
                             "advanced": audit_advanced}
    if defender_result is not None:
        if isinstance(defender_result, dict):
            audit["defender"] = defender_result
        else:
            audit["defender"] = {"rolls": list(defender_result.rolls), "kept": list(defender_result.kept),
                                 "score": defender_result.score, "success": defender_result.success, "margin": defender_result.margin,
                                 "audit": defender_result.audit}
    return {"rolls": list(final_values), "kept": list(selected), "score": score, "success": bool(success),
            "margin": margin, "audit": audit}


def distribution(spec: dict[str, Any], seed: int, trials: int, sandbox_state: Any = None,
                 elapsed_ticks: int = 0) -> dict[str, Any]:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= 2**31 - 1:
        raise ValueError("Seed must be a whole number from 0 to 2147483647.")
    _integer(trials, "trials", 1, 2000)
    hist: Counter[str] = Counter(); successes = 0; critical_count = 0; total = 0.0
    for offset in range(trials):
        result = resolve_advanced(spec, rng=random.Random(seed + offset), sandbox_state=sandbox_state, elapsed_ticks=elapsed_ticks)
        successes += int(result["success"]); total += result["score"]
        if result["audit"]["advanced"]["critical"]: critical_count += 1
        hist[str(result["score"])] += 1
    return {"trials": trials, "successes": successes, "criticalCount": critical_count,
            "meanScore": total / trials, "histogram": dict(sorted(hist.items())),
            "successRate": successes / trials}
