import type {BattleSetup,UnitPosition} from './deployment';
import type {Mechanic,CheckRun} from './mechanics';
import type {MilestoneConfiguration} from './milestoneDefinitions';
import type {MilestoneBattleState} from './milestoneRuntime';
import type {SequenceOutcomeKind} from './resolutionSequences';
import type {ResourceActor,ResourceEffect} from './sharedResources';
import type {Phase2Configuration,Phase2RuntimeState} from './phase2Completion';

type BattleResourceEffect=Exclude<ResourceEffect,{type:'transfer'}>|(Omit<Extract<ResourceEffect,{type:'transfer'}>,'actor'>&{actor?:ResourceActor});

export interface BattleRules {
 healthStatId:string; armorStatId:string|null; movementStatId:string|null;
 actionsPerUnit:number; moveAllowance:number; rangedRange:number; meleeRange:number; interactionRange:number;
 actionStatId?:string|null;
 actionCosts?:Partial<Record<'move'|'ranged'|'melee'|'hack'|'interact'|'capture'|'demolish',number>>;
 resourceCosts?:Partial<Record<'move'|'ranged'|'melee'|'hack'|'interact'|'capture'|'demolish'|'react',Array<{statId:string;amount:number}>>>;
 resourceRecovery?:Array<{statId:string;amount:number;cap:number}>;
 attack:Mechanic; hacking:Mechanic; damage:number; penetration:number; dangerousDamage?:number;
 objectiveId:string|null; objectivePoints:number; roundLimit:number;
 turnMode?:'team'|'alternating-unit'|'alternating-squad'|'initiative-unit';
 initiativeStatId?:string|null;
 initiativeDirection?:'highest'|'lowest';
 reactions?:{afterMove:boolean;afterAttack:boolean;perUnitPerRound:number};
 milestone?:MilestoneConfiguration;
 /** Optional linked terrain/scenario/objective package. Older battles omit it. */
 phase2?:Phase2Configuration;
}
export type BattleAction =
 | {type:'decisionCheck';actorId:string;kind:'morale'|'rally'|'sequence';mechanicId:string}
 | {type:'retreatMove';actorId:string;distance:number}
 | {type:'move';actorId:string;destination:UnitPosition}
 | {type:'attack';actorId:string;targetId:string;mode:'ranged'|'melee';weaponId?:string;manualRolls?:number[]}
 | {type:'hack';actorId:string;terrainId:string;manualRolls?:number[]}
 | {type:'interact';actorId:string;terrainId:string;operation:'open'|'close'|'unlock'|'lock'|'use'}
 | {type:'capture';actorId:string}
 | {type:'demolish';actorId:string;terrainId:string}
 | {type:'activate';actorId:string}
 | {type:'react';actorId:string;weaponId?:string;manualRolls?:number[]}
 | {type:'passReaction';actorId:string}
 | {type:'authored';actorId:string;actionId:string;targetId?:string;terrainId?:string;manualRolls?:number[]}
 | {type:'advancedMove';actorId:string;ruleId:string;destination:UnitPosition;manualRolls?:number[]}
 | {type:'equipmentUse';actorId:string;instanceId:string;targetId?:string}
 | {type:'equipmentReload';actorId:string;instanceId:string}
 | {type:'equipmentSwitch';actorId:string;instanceId:string}
 | {type:'interruptChoice';actorId:string;choice:'react'|'pass';manualRolls?:number[]}
 | {type:'continueArea';actorId:string;manualRolls?:number[]}
 | {type:'sequenceStart';actorId:string;sequenceId:string;targetId?:string}
 | {type:'sequenceDice';actorId:string;rolls:number[]}
 | {type:'sequenceResolve';actorId:string;outcome:SequenceOutcomeKind;score:number;margin:number;successes?:number;damage?:number}
 | {type:'morale';actorId:string;operation:'trigger-casualty'|'trigger-damage'|'trigger-status'|'success'|'failure'|'critical'|'rally-success'|'rally-failure'|'retreat'}
 | {type:'resourceEffect';actorId:string;effect:BattleResourceEffect}
 | {type:'recover';actorId:string}
 | {type:'forcedMove';actorId:string;targetId:string;ruleId:string}
 | {type:'reserveDeploy';actorId?:string;unitId:string;zoneId:string;position?:UnitPosition}
 | {type:'objectiveInteract';actorId:string;objectiveId:string;operation:'capture'|'pickup'|'drop'|'deliver'|'hold'|'contest';manualRolls?:number[];resolveCheck?:boolean}
 | {type:'scenarioReset';actorId?:string}
 | {type:'endBattle'}
 | {type:'endTurn'};
export interface BattleEvent {
 seq:number;round:number;teamId:string;action:BattleAction|string;summary:string;
 details:string[];check?:CheckRun;
}
export interface BattleRuntime {
 automation?: import('./automationTypes').AutomationState;
 schema:'nexus.battle';version:1;id:string;setup:BattleSetup;rules:BattleRules;
 seed:number;checkIndex:number;round:number;teamOrder:string[];turnIndex:number;
 actions:Record<string,number>;scores:Record<string,number>;eliminated:string[];
 actionLimits?:Record<string,number>;
 ammunition:Record<string,number>;objectiveOwner:string|null;capturedThisTurn:boolean;
 status:'playing'|'paused'|'finished';winner:string|null;events:BattleEvent[];
 statuses?:Record<string,Record<string,{value:number;remaining:number|null}>>;
 activation?:{unitIds:string[];completed:string[]};
 initiative?:{order:string[];scores:Record<string,number>;arrivals?:string[]};
 reaction?:{triggerActorId:string;trigger:'move'|'attack';eligible:string[];index:number};
 reactionsUsed?:Record<string,number>;
 milestone?:MilestoneBattleState;
 phase2?:Phase2RuntimeState;
}
export interface BattleCheckRequest {
 mechanic:Mechanic;setup:BattleSetup;statuses?:BattleRuntime['statuses'];actorId:string;targetId?:string;seed:number;manualRolls?:number[];
}
export type BattleCheckResolver=(request:BattleCheckRequest)=>Promise<CheckRun>;
