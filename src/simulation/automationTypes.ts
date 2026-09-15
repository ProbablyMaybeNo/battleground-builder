import type {BattleAction, BattleRuntime} from './battleRuntimeTypes';

export interface PlayerPolicy {
  version: 1;
  objectives: number;
  aggression: number;
  caution: number;
  target: 'nearest' | 'weakest';
  movement: 'advance' | 'hold';
  checks?: {morale?:string;rally?:string;sequences?:Record<string,string>;retreatDistance?:number};
  priorities?:Record<string,number>;
  reactions: 'take' | 'pass';
}
export interface AutomatedDecision {
  step: number;
  teamId: string;
  policy: PlayerPolicy;
  action: BattleAction | null;
  reason: string;
  seed: number;
  checkIndex: number;
  rejected: Array<{action: BattleAction; reason: string}>;
}
export interface AutomationState {
  version: 1;
  teams: Record<string, PlayerPolicy | null>;
  status: 'paused' | 'running' | 'waiting' | 'finished' | 'stalled' | 'capped' | 'unsupported' | 'failed';
  delayMs: number;
  maxSteps: number;
  maxRounds: number;
  steps: number;
  history: AutomatedDecision[];
  message: string;
  repetition?: {key:string;count:number};
}
export const defaultPlayerPolicy = (): PlayerPolicy => ({version:1, objectives:10, aggression:5, caution:2, target:'weakest', movement:'advance', reactions:'take'});
function validPolicy(policy:PlayerPolicy):boolean {
  if(policy?.checks&&(typeof policy.checks!=='object'||Array.isArray(policy.checks)))return false;
  if(policy?.checks?.sequences&&(typeof policy.checks.sequences!=='object'||Array.isArray(policy.checks.sequences)))return false;
  if(policy?.priorities&&(typeof policy.priorities!=='object'||Array.isArray(policy.priorities)))return false;
  if(policy?.priorities&&Object.values(policy.priorities).some(n=>!Number.isFinite(n)||n < -1000||n > 1000))return false;
  if(policy?.checks){const c=policy.checks;if([c.morale,c.rally,...Object.values(c.sequences??{})].some(id=>id!==undefined&&(typeof id!=='string'||!id)))return false;if(c.retreatDistance!==undefined&&(!Number.isFinite(c.retreatDistance)||c.retreatDistance<=0||c.retreatDistance>24))return false;}
  return !!policy && policy.version===1 && ['nearest','weakest'].includes(policy.target) && ['advance','hold'].includes(policy.movement) && ['take','pass'].includes(policy.reactions) && [policy.objectives,policy.aggression,policy.caution].every(n=>Number.isFinite(n)&&n>=0&&n<=20);
}
export function createAutomation(runtime: BattleRuntime): AutomationState {
  return {version:1, teams:Object.fromEntries(runtime.teamOrder.map(id=>[id,null])), status:'paused', delayMs:500, maxSteps:500, maxRounds:50, steps:0, history:[], message:'Choose which teams to automate.'};
}
export function validateAutomation(runtime: BattleRuntime): void {
  const state=runtime.automation;
  if (!state) return;
  if (state.version!==1 || !state.teams || Object.keys(state.teams).length!==runtime.teamOrder.length || runtime.teamOrder.some(id=>!(id in state.teams))) throw Error('Invalid automated team configuration.');
  for (const policy of Object.values(state.teams)) {
    if (policy===null) continue;
    if (!validPolicy(policy)) throw Error('Invalid automated player policy.');
  }
  if (!['paused','running','waiting','finished','stalled','capped','unsupported','failed'].includes(state.status) || !Number.isInteger(state.delayMs) || state.delayMs<50 || state.delayMs>5000 || !Number.isInteger(state.maxSteps) || state.maxSteps<1 || state.maxSteps>10000 || !Number.isInteger(state.maxRounds) || state.maxRounds<1 || state.maxRounds>1000 || !Number.isInteger(state.steps) || state.steps<0 || state.steps>state.maxSteps || !Array.isArray(state.history) || state.history.length>50 || typeof state.message!=='string') throw Error('Invalid automation limits or state.');
  if(state.repetition&&(typeof state.repetition.key!=='string'||!Number.isInteger(state.repetition.count)||state.repetition.count<1))throw Error('Invalid automation repetition state.');
  for (const record of state.history) if (!record || !Number.isInteger(record.step) || record.step<0 || record.step>=state.steps || !runtime.teamOrder.includes(record.teamId) || !validPolicy(record.policy) || !Number.isFinite(record.seed) || !Number.isInteger(record.checkIndex) || record.checkIndex<0 || typeof record.reason!=='string' || (record.action!==null&&(!record.action||typeof record.action.type!=='string')) || !Array.isArray(record.rejected) || record.rejected.length>20 || record.rejected.some(item=>!item||!item.action||typeof item.action.type!=='string'||typeof item.reason!=='string')) throw Error('Invalid automated decision history.');
}
