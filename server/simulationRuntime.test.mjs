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

/**
 * `node:test`'s `mock.property` exists only from Node 22.20, but this package
 * allows Node 22.12. `process.platform` is a configurable data property, so
 * replace it and put the original descriptor back.
 * @param {NodeJS.Platform} platform
 * @param {() => void} run
 */
function withPlatform(platform, run) {
  const previous = Object.getOwnPropertyDescriptor(process, 'platform');
  Object.defineProperty(process, 'platform', {configurable: true, enumerable: true, writable: false, value: platform});
  try {
    run();
  } finally {
    if (previous) Object.defineProperty(process, 'platform', previous);
  }
}

describe('python interpreter resolution', () => {
  it('uses py -3.13 on Windows when NEXUS_PYTHON is unset', () => {
    withPlatform('win32', () => {
      assert.deepEqual(pythonCommand({}), {command: 'py', args: ['-3.13']});
    });
  });

  it('uses python3 on Linux when NEXUS_PYTHON is unset', () => {
    withPlatform('linux', () => {
      assert.deepEqual(pythonCommand({}), {command: 'python3', args: []});
    });
  });

  it('lets NEXUS_PYTHON override the Windows launcher', () => {
    withPlatform('win32', () => {
      assert.deepEqual(pythonCommand({NEXUS_PYTHON: 'custom-python'}), {command: 'custom-python', args: []});
    });
  });

  it('lets NEXUS_PYTHON override python3', () => {
    withPlatform('linux', () => {
      assert.deepEqual(pythonCommand({NEXUS_PYTHON: '/usr/bin/python3.13'}), {command: '/usr/bin/python3.13', args: []});
    });
  });

  it('puts process.platform back even when the body throws', () => {
    const host = process.platform;
    assert.throws(() => withPlatform(host === 'win32' ? 'linux' : 'win32', () => {
      throw new Error('stop');
    }), /stop/);
    assert.equal(process.platform, host);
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
