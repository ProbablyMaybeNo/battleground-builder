import type { Marker } from '../domain/model';
import type { BattleRuntime } from './battleRuntimeTypes';
import type { DeployedUnit, UnitPosition } from './deployment';
import { footprintDistance } from './footprint';
import type { ObjectiveDefinition, Phase2RuntimeState } from './phase2Completion';

export type ObjectiveOperation = 'capture' | 'hold' | 'contest' | 'pickup' | 'drop' | 'deliver';

export function objectiveOperations(definition: ObjectiveDefinition): ObjectiveOperation[] {
  if (definition.kind === 'capture' || definition.kind === 'hold' || definition.kind === 'contest') return [definition.kind];
  return definition.deliveryMarkerId ? ['pickup', 'drop', 'deliver'] : ['pickup', 'drop'];
}

export function withinReach(unit: DeployedUnit, range: number, marker?: Marker, position?: UnitPosition): boolean {
  if (!unit.position || (!marker && !position)) return false;
  const target = position ?? { x: marker!.x + marker!.w / 2, y: marker!.y + marker!.d / 2, z: 0 };
  const distance = footprintDistance(
    { shape: unit.baseShape, width: unit.baseDiameter, depth: unit.baseDepth, facing: unit.facing }, unit.position.x, unit.position.y,
    { shape: marker?.type === 'objective' ? 'circle' : 'rectangle', width: position ? 0 : marker!.w, depth: position ? 0 : marker!.d }, target.x, target.y,
  );
  return Math.hypot(distance, unit.position.z - target.z) <= range + 0.00001;
}

function isLiving(runtime: BattleRuntime, unit: DeployedUnit): boolean {
  return !!unit.position && !runtime.eliminated.includes(unit.id) && (unit.stats[runtime.rules.healthStatId] ?? 0) > 0;
}

function isContested(runtime: BattleRuntime, teamId: string, marker: Marker, position?: UnitPosition): boolean {
  return runtime.setup.units.some(unit => {
    if (unit.teamId === teamId || !isLiving(runtime, unit) || runtime.milestone?.injuries[unit.id]?.condition === 'incapacitated') return false;
    if (position) return withinReach(unit, 0, undefined, position);
    // Preserve the existing centre-in-zone contest rule; boundary scoring is a separate policy.
    return unit.position!.z === 0 && unit.position!.x >= marker.x && unit.position!.x <= marker.x + marker.w && unit.position!.y >= marker.y && unit.position!.y <= marker.y + marker.d;
  });
}

export function objectiveInteractionError(runtime: BattleRuntime, state: Phase2RuntimeState, unitId: string, objectiveId: string, operation: ObjectiveOperation): string | null {
  const unit = runtime.setup.units.find(candidate => candidate.id === unitId);
  const definition = state.configuration.objectives.find(candidate => candidate.id === objectiveId);
  const objective = state.objectives[objectiveId];
  if (!unit || !definition || !objective) return 'Objective or unit reference is missing.';
  if (runtime.status !== 'playing') return 'Resume a playing battle before interacting.';
  if (!isLiving(runtime, unit)) return 'A living deployed unit is required.';
  if (unit.teamId !== runtime.teamOrder[runtime.turnIndex]) return 'Select a unit from the active team.';
  if ((runtime.rules.turnMode ?? 'team') !== 'team' && !runtime.activation?.unitIds.includes(unitId)) return 'Activate this unit before interacting.';
  const milestone = runtime.milestone;
  if (runtime.reaction || milestone?.pendingInterrupt || milestone?.pendingMove || milestone?.pendingAction || milestone?.pendingArea || milestone?.sequence?.status === 'pending') return 'Resolve the pending action or reaction before interacting.';
  if (milestone?.injuries[unitId]?.condition === 'incapacitated') return 'An incapacitated unit cannot interact.';
  if (!objectiveOperations(definition).includes(operation)) return `This objective does not support ${operation}.`;
  if (objective.delivered) return 'This objective has already been delivered.';
  if (definition.eligibleTeamIds && !definition.eligibleTeamIds.includes(unit.teamId)) return 'That team is not eligible for this objective.';
  if (operation === 'pickup' && definition.carrierTags?.some(tag => !(unit.profileSnapshot.tags ?? []).includes(tag))) return 'This unit does not have the required carrier tags.';
  if (operation === 'pickup' && objective.carrierId) return 'This objective is already carried.';
  if ((operation === 'drop' || operation === 'deliver') && objective.carrierId !== unitId) return 'Only the current carrier can drop or deliver this objective.';
  // Dropping releases an item at the carrier, even when a later check is required to acquire it.
  if (operation === 'drop') return null;
  if((runtime.actions[unitId]??0)<(definition.apCost??0))return 'Not enough AP for this objective.';
  for(const cost of definition.resourceCosts??[])if((unit.stats[cost.statId]??0)-cost.amount<Math.max(0,runtime.setup.content.stats.find(stat=>stat.id===cost.statId)?.min??0))return `Not enough ${cost.statId} for this objective.`;
  const marker = runtime.setup.board.markers.find(candidate => candidate.id === (operation === 'deliver' ? definition.deliveryMarkerId : definition.markerId));
  const position = operation === 'pickup' ? objective.droppedPosition : undefined;
  if (!marker) return 'The objective interaction marker is missing.';
  if (!withinReach(unit, definition.interactionRange, position ? undefined : marker, position)) return operation === 'deliver' ? 'Move within range of the delivery destination.' : 'Move within range of the objective.';
  const opposing = isContested(runtime, unit.teamId, marker, position);
  if (opposing && definition.contestedBlocksScore && operation !== 'contest') return 'Objective is contested.';
  return null;
}

export function updateObjectiveState(runtime: BattleRuntime, stateInput: Phase2RuntimeState, unitId: string, objectiveId: string, operation: ObjectiveOperation, eventKey: string): {state: Phase2RuntimeState; points: number; teamId: string; details: string[]} {
  const error = objectiveInteractionError(runtime, stateInput, unitId, objectiveId, operation);
  if (error) throw new Error(error);
  const state = structuredClone(stateInput);
  const unit = runtime.setup.units.find(candidate => candidate.id === unitId)!;
  const definition = state.configuration.objectives.find(candidate => candidate.id === objectiveId)!;
  const objective = state.objectives[objectiveId];
  const teamId = unit.teamId;
  const marker = runtime.setup.board.markers.find(candidate => candidate.id === (operation === 'deliver' ? definition.deliveryMarkerId : definition.markerId))!;
  const droppedPosition = objective.droppedPosition;
  objective.contested = operation !== 'drop' && isContested(runtime, teamId, marker, droppedPosition);
  if (operation === 'capture' || operation === 'hold') { objective.ownerId = teamId; objective.heldBy = teamId; }
  if (operation === 'pickup') { objective.carrierId = unitId; delete objective.droppedPosition; }
  if (operation === 'drop') { objective.carrierId = null; objective.droppedPosition = { ...unit.position! }; }
  if (operation === 'deliver') { objective.deliveredBy=teamId; objective.delivered = true; objective.carrierId = null; delete objective.droppedPosition; }
  const portable = ['pickup', 'carry', 'deliver'].includes(definition.kind);
  const scores = operation !== 'drop' && operation !== 'contest' && !(operation === 'pickup' && definition.deliveryMarkerId);
  const alreadyScored = state.scoringHistory.some(item => item.eventKey === eventKey || (item.objectiveId === objectiveId && (portable || item.teamId===teamId && item.eventKey.startsWith(`round:${runtime.round}:`))));
  const points = scores && !alreadyScored && definition.scoreBoundary === 'interaction' ? definition.points : 0;
  if (points > 0) {
    state.score[teamId] = (state.score[teamId] ?? 0) + points;
    state.scoringHistory.push({ objectiveId, teamId, points, eventKey });
  }
  const details = [`${definition.name}: ${operation} by ${unit.profileSnapshot.name}.`];
  if (operation === 'drop') details.push(`Dropped at ${unit.position!.x}, ${unit.position!.y}, height ${unit.position!.z}.`);
  if (operation === 'deliver') details.push(`Delivered to ${marker.name}.`);
  details.push(points > 0 ? `${teamId} scores ${points} point(s).` : 'No points awarded.');
  state.events.push({ seq: state.events.length, round: runtime.round, type: 'objective', summary: `${definition.name} updated.`, details });
  return { state, points, teamId, details };
}
