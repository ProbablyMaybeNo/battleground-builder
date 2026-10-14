import type {MechanicModifier,ModifierEffect} from './advancedTypes';

export type ModifierStarterId='roll_bonus'|'roll_penalty'|'target_adjustment'|'extra_die'|'reroll'|'exploding_die';
export const modifierStarters:{id:ModifierStarterId;name:string;description:string}[]=[
 {id:'roll_bonus',name:'Roll bonus',description:'Add to the roll total'},
 {id:'roll_penalty',name:'Roll penalty',description:'Subtract from the roll total'},
 {id:'target_adjustment',name:'Target adjustment',description:'Change the number needed'},
 {id:'extra_die',name:'Extra die',description:'Add one die to the pool'},
 {id:'reroll',name:'Reroll',description:'Reroll a matching face'},
 {id:'exploding_die',name:'Exploding die',description:'A matching face adds another die'},
];

export function createModifierStarter(id:ModifierStarterId,sides:number):MechanicModifier{
 const highest=Math.max(2,Math.floor(sides));
 const effect:Record<ModifierStarterId,ModifierEffect>={
  roll_bonus:{type:'roll_add',amount:1},
  roll_penalty:{type:'roll_subtract',amount:1},
  target_adjustment:{type:'target_number',amount:1},
  extra_die:{type:'dice_count',amount:1},
  reroll:{type:'reroll',op:'==',value:1,limit:1},
  exploding_die:{type:'explode',op:'==',value:highest,limit:1},
 };
 return {id:crypto.randomUUID(),name:modifierStarters.find(starter=>starter.id===id)?.name??'New modifier',enabled:true,conditions:[],effects:[effect[id]]};
}
