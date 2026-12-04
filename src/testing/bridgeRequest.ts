import {expect} from 'vitest';
import {spawnSync} from 'node:child_process';
import {pythonCommand} from '../../server/simulationRuntime.mjs';

/**
 * Run one operation through simulation/bridge.py and return its parsed reply.
 * The interpreter is chosen by the same rule the dev and production servers use:
 * NEXUS_PYTHON if set, else `py -3.13` on Windows and `python3` elsewhere.
 */
export function bridgeRequest(operation:string,body:unknown){
 const {command,args}=pythonCommand();
 const run=spawnSync(command,[...args,'simulation/bridge.py'],{input:JSON.stringify({operation,body}),encoding:'utf8'});
 expect(run.status,run.error?.message??run.stderr).toBe(0);
 return JSON.parse(run.stdout);
}
