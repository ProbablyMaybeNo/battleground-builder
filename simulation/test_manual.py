import unittest
from bridge import handle


def input_snapshot():
    board = {'schema': 'nexus.board', 'version': 1, 'id': 'b', 'name': 'Board',
             'width': 10, 'depth': 10, 'structures': [], 'elements': [], 'markers': []}
    scene = {'schema': 'wargame.scene', 'version': 1, 'unit_system': 'inches',
             'handedness': 'right', 'up_axis': 'z',
             'dimensions': {'width': 10, 'depth': 10, 'height': 12},
             'terrain': [], 'units': [], 'spawn_zones': [], 'objectives': []}
    return {'schema': 'nexus.simulation_input', 'version': 1, 'board': board, 'scene': scene}


class ManualRollIntegrationTests(unittest.TestCase):
    def run_check(self, spec, rolls):
        response = handle('check', {'input': input_snapshot(), 'spec': spec, 'seed': 42,
                                    'manualRolls': rolls})
        return response

    def test_manual_rolls_drive_legacy_and_are_audited(self):
        spec = {'dice': {'mode': 'sum', 'count': 2, 'sides': 6},
                'target': {'op': '>=', 'value': 7}, 'modifier': 0,
                'effects': {'reroll_ones': False, 'explode_max': False}}
        result = self.run_check(spec, [2, 5])
        self.assertEqual(result['result']['score'], 7)
        self.assertEqual(result['manual'], [2, 5])
        self.assertEqual(result['result']['audit']['manualRolls'], [2, 5])

    def test_natural_lowest_and_highest_faces_override_the_target(self):
        spec = {'dice': {'mode': 'single', 'count': 1, 'sides': 20},
                'target': {'op': '>=', 'value': 15}, 'modifier': 0,
                'natural': {'fail': 1, 'success': 20},
                'effects': {'reroll_ones': False, 'explode_max': False}}
        failed = self.run_check(spec, [1])
        passed = self.run_check(spec, [20])
        self.assertFalse(failed['result']['success'])
        self.assertTrue(passed['result']['success'])

    def test_manual_rolls_cover_advanced_effects_and_defender_in_order(self):
        spec = {'dice': {'mode': 'sum', 'count': 1, 'sides': 6},
                'target': {'op': '>=', 'value': 0}, 'modifier': 0,
                'effects': {'reroll_ones': False, 'explode_max': False},
                'opposed': {'ties': 'attacker', 'defender':
                    {'dice': {'mode': 'sum', 'count': 1, 'sides': 6},
                     'target': {'op': '>=', 'value': 0}, 'modifier': 0,
                     'effects': {'reroll_ones': False, 'explode_max': False}}},
                'advanced': {'faces': [1, 6], 'explode': {'op': '==', 'value': 6, 'limit': 1},
                             'defender': {'mode': 'sum', 'faces': [2, 4]}}}
        result = self.run_check(spec, [6, 1, 4])
        self.assertEqual(result['manual'], [6, 1, 4])
        self.assertEqual(result['result']['audit']['manualRolls'], [6, 1, 4])

    def test_manual_rolls_reject_too_few_extra_and_out_of_bounds(self):
        spec = {'dice': {'mode': 'sum', 'count': 2, 'sides': 6},
                'target': {'op': '>=', 'value': 1}, 'modifier': 0,
                'effects': {'reroll_ones': False, 'explode_max': False}}
        for rolls, message in [([1], 'too few'), ([1, 2, 3], 'extra'), ([0, 2], 'outside')]:
            with self.subTest(message=message):
                with self.assertRaisesRegex(ValueError, message): self.run_check(spec, rolls)
        with self.assertRaisesRegex(ValueError, 'manualRolls must be an array'):
            handle('check', {'input': input_snapshot(), 'spec': spec, 'seed': 42, 'manualRolls': None})

    def test_legacy_engine_version_error_wins_over_manual_roll_errors(self):
        spec = {'dice': {'mode': 'sum', 'count': 2, 'sides': 6},
                'target': {'op': '>=', 'value': 1}, 'modifier': 0,
                'effects': {'reroll_ones': False, 'explode_max': False}}
        for rolls in ([1], [0, 2], [1, 2, 3]):
            with self.subTest(rolls=rolls):
                with self.assertRaisesRegex(ValueError, 'different engine version'):
                    handle('check', {'input': input_snapshot(), 'spec': spec, 'seed': 42,
                                     'manualRolls': rolls, 'expectedEngineHash': 'not-this-engine'})


if __name__ == '__main__':
    unittest.main()
