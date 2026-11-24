import type { RulesCard } from './rulesPacks';
import { DEVICE_GUIDED } from './settlementsDevices';
import { GUIDED_TERRAIN } from './settlementsTerrain';

const GUIDED_SKILLS = new Set(['V2-311','V2-313','V2-314','V2-315','V2-316','V2-317','V2-318','V2-323','V2-325','V2-326','V2-329','V2-330','V2-331','V2-332','V2-336','V2-337','V2-338','V2-339','V2-340','V2-341','V2-343','V2-344','V2-346','V2-309','V2-510','V2-516','V2-517','V2-519','V2-522','V2-527','V2-528','V2-532','V2-533','V2-534','V2-535','V2-538','V2-539','V2-540','V2-541','V2-554']);
const GUIDED_KIT = new Set(['V2-256','V2-257','V2-258','V2-259','V2-260','V2-261','V2-264','V2-265','V2-269','V2-499','V2-500','V2-501','V2-502','V2-503','V2-504','V2-505','V2-506','V2-507','V2-508','V2-509']);
const GUIDED_KEYWORDS = new Set(['V2-231','V2-234','V2-236','V2-237','V2-238','V2-239','V2-240','V2-241','V2-242','V2-243','V2-244','V2-246','V2-247','V2-456','V2-512','V2-513','V2-514','V2-515','V2-543','V2-567','V2-568','V2-572','V2-573','V2-580','V2-581','V2-582','V2-583','V2-584','V2-585','V2-586']);

export function settlementsCardReadiness(card: RulesCard) {
  switch(card.kind){
    case 'Skill':return card.id==='V2-308'?'Guided hold, movement, release and escape. Shot interception uses a table ruling.':
      card.id==='V2-310'?'Guided fighter throws on clear ground. Structures and hazardous landings use a table ruling.':
      GUIDED_SKILLS.has(card.id)?'Guided effects in supported contexts':'Table resolution';
    case 'Equipment':return GUIDED_KIT.has(card.id)?'Guided use in supported contexts':'Table resolution';
    case 'Deployable':return DEVICE_GUIDED.has(card.id)?'Guided deployment and selected operations':'Guided deployment, table operations';
    case 'Interactive terrain':return GUIDED_TERRAIN.has(card.id)?'Guided with a compatible board object':'Board profile and table resolution';
    case 'Weapon keyword':return GUIDED_KEYWORDS.has(card.id)?'Guided in supported contexts':'Table resolution';
    case 'Weapon':return Array.isArray(card.profile.keywords)&&card.profile.keywords.every(entry=>typeof entry.id==='string'&&GUIDED_KEYWORDS.has(entry.id))?'Guided attacks in supported contexts':'Table resolution for one or more weapon modes';
    case 'Armour':case 'Training grade':case 'Stat':return 'Crew builder and guided battle';
    case 'Experience deed':return 'Campaign reference';
    default:return 'Rule reference';
  }
}
