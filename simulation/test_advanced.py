import copy
import hashlib
import random
import unittest
from pathlib import Path
from unittest.mock import patch

from advanced_resolution import resolve_advanced
from bridge import advanced_hash, handle
from sim_core.resolution import resolve


def numeric(mode="sum", count=1, sides=6, target=1):
    return {"dice": {"mode": mode, "count": count, "sides": sides},
            "modifier": 0, "target": {"op": ">=", "value": target},
            "effects": {"reroll_ones": False, "explode_max": False}}


def input_snapshot():
    board = {'schema': 'nexus.board', 'version': 1, 'id': 'b', 'name': 'Board',
             'width': 10, 'depth': 10, 'structures': [], 'elements': [], 'markers': []}
    scene = {'schema': 'wargame.scene', 'version': 1, 'unit_system': 'inches',
             'handedness': 'right', 'up_axis': 'z',
             'dimensions': {'width': 10, 'depth': 10, 'height': 12},
             'terrain': [], 'units': [], 'spawn_zones': [], 'objectives': []}
    return {'schema': 'nexus.simulation_input', 'version': 1, 'board': board, 'scene': scene}


class AdvancedResolutionTests(unittest.TestCase):
    def test_natural_faces_override_even_when_advanced_rules_are_enabled(self):
        spec = numeric(count=1, sides=20, target=15)
        spec['dice']['mode'] = 'single'
        spec['natural'] = {'fail': 1, 'success': 20}
        spec['advanced'] = {'critical': {'basis': 'total', 'op': '>=', 'value': 100}}
        failed = handle('check', {'input': input_snapshot(), 'spec': spec, 'seed': 1, 'manualRolls': [1]})['result']
        passed = handle('check', {'input': input_snapshot(), 'spec': spec, 'seed': 1, 'manualRolls': [20]})['result']
        self.assertFalse(failed['success'])
        self.assertTrue(passed['success'])
        self.assertEqual(failed['audit']['advanced']['naturalOverride'], 'automatic failure')
        self.assertEqual(passed['audit']['advanced']['naturalOverride'], 'automatic success')

    def test_custom_modifier_bundle_applies_before_roll_and_is_audited(self):
        spec = numeric(count=1, sides=6, target=5)
        spec["advanced"] = {"faces": [2, 2], "modifiers": [{
            "id": "steady-aim", "name": "Steady aim", "enabled": True,
            "conditions": [{"source": "actor", "key": "aim", "op": ">=", "value": 3}],
            "effects": [{"type": "roll_modifier", "amount": 2},
                        {"type": "target_number", "amount": -1},
                        {"type": "dice_count", "amount": 1}],
        }]}
        result = resolve_advanced(spec, rng=random.Random(4), sandbox_state={"actor": {"aim": 3}, "target": {}})
        audit = result["audit"]["advanced"]
        self.assertEqual(result["rolls"], [2, 2])
        self.assertEqual(result["score"], 6)
        self.assertTrue(result["success"])
        self.assertEqual(result["audit"]["target"]["value"], 4)
        self.assertEqual(audit["modifierResults"], [{"name": "Steady aim", "applied": True, "reason": "conditions met"}])

    def test_named_modifier_can_explicitly_subtract_from_roll_total(self):
        spec = numeric(target=3)
        spec["advanced"] = {"faces": [4, 4], "modifiers": [{"id": "cover", "name": "Cover", "enabled": True,
            "conditions": [], "effects": [{"type": "roll_subtract", "amount": 2}]}]}
        result = resolve_advanced(spec, rng=random.Random(4), sandbox_state={"actor": {}, "target": {}})
        self.assertEqual(result["score"], 2)
        self.assertFalse(result["success"])

    def test_stat_condition_can_skip_modifier_bundle(self):
        spec = numeric(target=3)
        spec["advanced"] = {"faces": [2, 2], "modifiers": [{
            "id": "situational", "name": "Situational bonus", "enabled": True,
            "conditions": [{"source": "target", "key": "cover", "op": "==", "value": 0}],
            "effects": [{"type": "roll_modifier", "amount": 2}],
        }]}
        result = resolve_advanced(spec, rng=random.Random(4), sandbox_state={"actor": {}, "target": {"cover": 1}})
        self.assertEqual(result["score"], 2)
        self.assertEqual(result["audit"]["advanced"]["modifierResults"][0]["reason"], "target cover condition not met")

    def test_modifier_reroll_and_explosion_use_the_existing_face_pipeline(self):
        reroll = numeric()
        reroll["advanced"] = {"faces": [1, 2], "modifiers": [{"id": "reroll-ones", "name": "Reroll ones", "enabled": True,
            "conditions": [], "effects": [{"type": "reroll", "op": "==", "value": 1, "limit": 1}]}]}
        with patch("advanced_resolution._draw", side_effect=[1, 4]):
            result = resolve_advanced(reroll, rng=random.Random(4), sandbox_state={"actor": {}, "target": {}})
        self.assertEqual(result["rolls"], [4])
        self.assertEqual(result["audit"]["advanced"]["rerolls"], [[1, 4]])

        explode = numeric()
        explode["advanced"] = {"faces": [1, 6], "modifiers": [{"id": "exploding-sixes", "name": "Exploding sixes", "enabled": True,
            "conditions": [], "effects": [{"type": "explode", "op": "==", "value": 6, "limit": 1}]}]}
        with patch("advanced_resolution._draw", side_effect=[6, 1]):
            result = resolve_advanced(explode, rng=random.Random(4), sandbox_state={"actor": {}, "target": {}})
        self.assertEqual(result["score"], 7)
        self.assertEqual(result["audit"]["advanced"]["explosions"], [[1]])

    def test_target_adjusts_required_success_count_and_conflicts_are_explicit(self):
        pool = numeric("count_successes", count=2, sides=6, target=1)
        pool["success_pool"] = {"threshold": 4, "required": 1}
        pool["advanced"] = {"faces": [5, 5], "modifiers": [{"id": "need-two", "name": "Need two", "enabled": True,
            "conditions": [], "effects": [{"type": "target_number", "amount": 1}]}]}
        result = resolve_advanced(pool, rng=random.Random(4), sandbox_state={"actor": {}, "target": {}})
        self.assertTrue(result["success"])
        self.assertEqual(result["audit"]["target"]["value"], 2)
        pool["advanced"]["modifiers"][0]["effects"] = [{"type": "reroll", "op": "==", "value": 1, "limit": 1}]
        pool["effects"]["reroll_ones"] = True
        with self.assertRaisesRegex(ValueError, "Only one reroll effect"):
            resolve_advanced(pool, rng=random.Random(4), sandbox_state={"actor": {}, "target": {}})

    def test_selection_limit_matches_authoring_contract(self):
        spec = numeric(count=2)
        spec["advanced"] = {"faces": [1, 1], "selection": {"mode": "keep_highest", "count": 200}}
        self.assertEqual(resolve_advanced(spec, rng=random.Random(1))["score"], 2)
        spec["advanced"]["selection"]["count"] = 201
        with self.assertRaisesRegex(ValueError, "selection count"):
            resolve_advanced(spec, rng=random.Random(1))
        spec["advanced"] = {"defender": {"mode": "sum", "faces": [2, 2], "selection": {"mode": "keep_highest", "count": 200}}}
        spec["opposed"] = {"ties": "defender", "defender": numeric()}
        self.assertEqual(resolve_advanced(spec, rng=random.Random(1))["audit"]["defender"]["score"], 2)

    def test_custom_faces_are_seeded_and_signed(self):
        spec = numeric(count=3)
        spec["advanced"] = {"faces": [-2, 0, 3]}
        first = resolve_advanced(spec, rng=random.Random(17), sandbox_state={"actor": {}, "target": {}})
        second = resolve_advanced(spec, rng=random.Random(17), sandbox_state={"actor": {}, "target": {}})
        self.assertEqual(first, second)
        self.assertTrue(all(value in {-2, 0, 3} for value in first["rolls"]))

    def test_each_dice_family_selection_and_pool_cancellation(self):
        spec = numeric("keep_highest", count=2)
        spec["advanced"] = {"faces": [1, 4], "selection": {"mode": "keep_lowest", "count": 1}}
        result = resolve_advanced(spec, rng=random.Random(2), sandbox_state={"actor": {}, "target": {}})
        self.assertEqual(len(result["kept"]), 1)
        pool = numeric("count_successes", count=3, target=2)
        pool["success_pool"] = {"threshold": 0, "required": 2}
        pool["advanced"] = {"faces": [1, 1], "cancellation": {"face": 1, "count": 2}}
        result = resolve_advanced(pool, rng=random.Random(3), sandbox_state={"actor": {}, "target": {}})
        self.assertEqual(result["score"], 1)
        self.assertEqual(result["audit"]["advanced"]["canceled"], 2)

    def test_reroll_and_explosion_limits_fail_explicitly(self):
        spec = numeric()
        spec["advanced"] = {"faces": [1, 2], "reroll": {"op": "==", "value": 1, "limit": 0}}
        with self.assertRaisesRegex(ValueError, "reroll limit"):
            resolve_advanced(spec, rng=random.Random(1), sandbox_state={"actor": {}, "target": {}})
        spec["advanced"] = {"faces": [6, 7], "explode": {"op": ">=", "value": 6, "limit": 1}}
        with self.assertRaisesRegex(ValueError, "explosion limit"):
            resolve_advanced(spec, rng=random.Random(1), sandbox_state={"actor": {}, "target": {}})

    def test_critical_and_cancellation_audit(self):
        spec = numeric("count_successes", count=2, target=1)
        spec["success_pool"] = {"threshold": 0, "required": 1}
        spec["advanced"] = {"faces": [1, 1], "cancellation": {"face": 1, "count": 1},
                             "critical": {"basis": "natural", "op": "==", "value": 1}}
        result = resolve_advanced(spec, rng=random.Random(1), sandbox_state={"actor": {}, "target": {}})
        self.assertTrue(result["audit"]["advanced"]["critical"])
        self.assertEqual(result["score"], 1)

    def test_advanced_opposed_tie_and_defender_override(self):
        spec = numeric()
        spec["opposed"] = {"ties": "attacker", "defender": numeric()}
        spec["advanced"] = {"faces": [1, 2], "defender": {"mode": "sum", "faces": [1, 2]}}
        result = resolve_advanced(spec, rng=random.Random(1), sandbox_state={"actor": {}, "target": {}})
        self.assertTrue(result["audit"]["advanced"]["tie"])
        self.assertTrue(result["success"])

    def test_costs_are_atomic_and_statuses_expire(self):
        spec = numeric()
        spec["advanced"] = {"faces": [1, 2], "rules": [{
            "id": "cost", "name": "too expensive", "trigger": "always", "priority": 1, "stacking": "stack",
            "conditions": [], "costs": [{"target": "actor", "key": "ap", "amount": 3},
                                          {"target": "actor", "key": "ap", "amount": 3}],
            "effects": [{"target": "actor", "operation": "add", "key": "power", "value": 4, "duration": None}],
        }, {
            "id": "status", "name": "buff", "trigger": "always", "priority": 2, "stacking": "stack",
            "conditions": [], "costs": [],
            "effects": [{"target": "actor", "operation": "status", "key": "buff", "value": 2, "duration": 2}],
        }]}
        result = resolve_advanced(spec, rng=random.Random(1), sandbox_state={"actor": {"ap": 5, "power": 0}, "target": {}}, elapsed_ticks=2)
        audit = result["audit"]["advanced"]
        self.assertEqual(audit["stateAfter"]["actor"], {"ap": 5, "power": 0})
        self.assertEqual(audit["ruleResults"][0]["reason"], "insufficient state for costs")
        self.assertEqual(audit["statuses"]["actor"], {})

    def test_ordered_duplicate_numeric_effects_each_apply_once(self):
        spec = numeric()
        spec["advanced"] = {"faces": [1, 2], "rules": [{
            "id": "add", "name": "two additions", "trigger": "always", "priority": 1, "stacking": "stack",
            "conditions": [], "costs": [],
            "effects": [{"target": "actor", "operation": "add", "key": "power", "value": 2, "duration": None},
                         {"target": "actor", "operation": "add", "key": "power", "value": 3, "duration": None}],
        }]}
        result = resolve_advanced(spec, rng=random.Random(1), sandbox_state={"actor": {"power": 0}, "target": {}})
        self.assertEqual(result["audit"]["advanced"]["stateAfter"]["actor"]["power"], 5)

    def test_distribution_engine_hash_alias_matches_the_check_fingerprint(self):
        spec = numeric()
        check = handle('check', {'input': input_snapshot(), 'spec': spec, 'seed': 3})
        distribution = handle('distribution', {'input': input_snapshot(), 'spec': spec, 'seed': 3, 'trials': 4})
        expected = hashlib.sha256((Path(__file__).parent / 'vendor/sim_core/resolution.py').read_bytes()).hexdigest()
        self.assertEqual(check['engine']['source_hash'], expected)
        self.assertEqual(distribution['engineHash'], expected)
        self.assertEqual(distribution['enginehash'], distribution['engineHash'])

    def test_advanced_distribution_alias_matches_the_advanced_fingerprint(self):
        spec = numeric()
        spec['advanced'] = {'faces': [4, 4]}
        distribution = handle('distribution', {'input': input_snapshot(), 'spec': spec, 'seed': 3, 'trials': 2})
        self.assertEqual(distribution['engineHash'], advanced_hash())
        self.assertEqual(distribution['enginehash'], distribution['engineHash'])

    def test_legacy_hash_and_result_repeat_unchanged(self):
        spec = numeric()
        seed = 19
        expected = resolve(spec, seed=seed)
        # bridge is intentionally tested with a minimal valid board snapshot.
        scene = {"schema": "wargame.scene", "version": 1, "unit_system": "inches", "handedness": "right", "up_axis": "z",
                 "dimensions": {"width": 10, "depth": 10, "height": 10}, "terrain": [], "units": [], "spawn_zones": [], "objectives": []}
        input_value = {"schema": "nexus.simulation_input", "version": 1,
                       "board": {"version": 1, "width": 10, "depth": 10, "structures": [], "elements": [], "markers": []}, "scene": scene}
        run = handle("check", {"input": input_value, "spec": spec, "seed": seed})
        self.assertEqual(run["result"]["rolls"], expected.rolls)
        self.assertEqual(run["engine"]["source_hash"], hashlib.sha256((Path(__file__).parent / "vendor/sim_core/resolution.py").read_bytes()).hexdigest())
        repeated = handle("check", {"input": input_value, "spec": copy.deepcopy(spec), "seed": seed, "expectedEngineHash": run["engine"]["source_hash"]})
        self.assertEqual(run["result"], repeated["result"])


if __name__ == "__main__":
    unittest.main()
