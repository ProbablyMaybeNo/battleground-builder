import type { UnitPosition } from './deployment';
import type { RulesCard } from './rulesPacks';

export interface BattleDevice {
  id: string;
  ownerId: string;
  operatorId: string;
  teamId: string;
  position: UnitPosition;
  state: 'active' | 'offline' | 'down' | 'destroyed' | 'disarmed';
  facing: number;
  wounds: number;
  armour: number;
  launchedRound: number;
  usedMove: boolean;
  usedCore: boolean;
  repaired: boolean;
  flight: boolean;
  concealed: boolean;
  armed: boolean;
}

export const DEVICE_PLACEMENT:Record<string,number> = {'V2-212':3,'V2-213':2,'V2-551':6};
export const DEVICE_PASSIVE = new Set(['V2-213','V2-550']);
export const DEVICE_GUIDED = new Set([...DEVICE_PASSIVE,'V2-212','V2-551','V2-544','V2-546','V2-547','V2-548']);
export const isAerial = (card:RulesCard) => card.profile.device_type === 'Aerial drone';
export const isDrone = (card:RulesCard) => ['Aerial drone','Ground drone'].includes(String(card.profile.device_type));

export function createDevice(card: RulesCard, position: UnitPosition, id: string, operatorId: string, teamId: string, facing: number, round: number): BattleDevice {
  return { id, ownerId:card.id, operatorId, teamId, position, state:'active', facing,
    wounds:Number(card.profile.wounds??0), armour:Number(card.profile.armour??0), launchedRound:round,
    usedMove:false,usedCore:false,repaired:false,flight:isAerial(card),concealed:card.id==='V2-212'||card.id==='V2-551',armed:false };
}
