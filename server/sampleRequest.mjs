// @ts-check
/**
 * Valid request payloads for contract tests, health probes and load tests.
 *
 * Built here rather than captured from the browser so the fixtures stay in step
 * with `validate_input` in simulation/bridge.py.
 */

/**
 * A board snapshot the Python validator accepts. `structures` count is
 * adjustable so a load test can vary payload size and validation work.
 * @param {{structures?:number, width?:number, depth?:number}} [options]
 */
export function sampleInput({structures = 0, width = 48, depth = 48} = {}) {
  const items = Array.from({length: structures}, (_, index) => ({
    id: `structure-${index}`,
    position: {x: (index % 20) + 2, y: 1, z: Math.floor(index / 20) + 2},
    extents: {x: 2, y: 2, z: 2},
    tags: ['terrain'],
  }));
  const board = {
    version: 1,
    name: 'Load fixture',
    width,
    depth,
    structures: items.map(item => ({...item})),
    elements: [],
    markers: [],
    grid: {visible: true, snap: true},
  };
  const scene = {
    schema: 'wargame.scene',
    version: 1,
    unit_system: 'inches',
    handedness: 'right',
    up_axis: 'z',
    dimensions: {width, depth, height: 12},
    // Every scene entity must carry its editor original in metadata.source.
    terrain: board.structures.map(source => ({
      id: source.id,
      position: source.position,
      extents: source.extents,
      tags: source.tags,
      metadata: {source},
    })),
    units: [],
    spawn_zones: [],
    objectives: [],
  };
  return {schema: 'nexus.simulation_input', version: 1, board, scene};
}

/**
 * A deterministic 2d6 >= 8 check: the cheapest useful unit of real work.
 * @param {{structures?:number, width?:number, depth?:number}} [options]
 */
export function sampleCheck(options) {
  return {
    input: sampleInput(options),
    seed: 12345,
    spec: {
      dice: {mode: 'sum', count: 2, sides: 6},
      modifier: 0,
      target: {op: '>=', value: 8},
      effects: {reroll_ones: false, explode_max: false},
    },
  };
}

/** @param {number} trials */
export function sampleDistribution(trials = 200) {
  return {
    input: sampleInput(),
    seed: 7,
    trials,
    spec: {
      dice: {mode: 'sum', count: 2, sides: 6},
      modifier: 0,
      target: {op: '>=', value: 8},
      effects: {reroll_ones: false, explode_max: false},
    },
  };
}
