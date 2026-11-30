// @ts-check
/**
 * Launcher contract shared by the server and the Vitest bridge tests.
 *
 * Windows must keep `py -3.13`. Other platforms use `python3`. NEXUS_PYTHON
 * overrides both, so Linux runs do not need a `py` shim.
 */
import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {pythonCommand} from './simulationRuntime.mjs';

describe('python interpreter resolution', () => {
  it('uses py -3.13 on Windows when NEXUS_PYTHON is unset', (t) => {
    t.mock.property(process, 'platform', 'win32');
    assert.deepEqual(pythonCommand({}), {command: 'py', args: ['-3.13']});
  });

  it('uses python3 on Linux when NEXUS_PYTHON is unset', (t) => {
    t.mock.property(process, 'platform', 'linux');
    assert.deepEqual(pythonCommand({}), {command: 'python3', args: []});
  });

  it('lets NEXUS_PYTHON override the Windows launcher', (t) => {
    t.mock.property(process, 'platform', 'win32');
    assert.deepEqual(pythonCommand({NEXUS_PYTHON: 'custom-python'}), {command: 'custom-python', args: []});
  });

  it('lets NEXUS_PYTHON override python3', (t) => {
    t.mock.property(process, 'platform', 'linux');
    assert.deepEqual(pythonCommand({NEXUS_PYTHON: '/usr/bin/python3.13'}), {command: '/usr/bin/python3.13', args: []});
  });

  it('reads the real environment and platform when called with no arguments', () => {
    const previous = process.env.NEXUS_PYTHON;
    delete process.env.NEXUS_PYTHON;
    try {
      const expected = process.platform === 'win32'
        ? {command: 'py', args: ['-3.13']}
        : {command: 'python3', args: []};
      assert.deepEqual(pythonCommand(), expected);
    } finally {
      if (previous === undefined) delete process.env.NEXUS_PYTHON;
      else process.env.NEXUS_PYTHON = previous;
    }
  });
});
