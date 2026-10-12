import type {Comparison} from './mechanics';
export interface FaceEffect {op:Comparison;value:number;limit:number}
export interface OutcomeRule {
 id:string;name:string;trigger:'always'|'success'|'failure'|'critical'|'tie';priority:number;stacking:'stack'|'once';
 conditions:{source:'score'|'margin'|'actor'|'target';key:string;op:Comparison;value:number}[];
 costs:{target:'actor'|'target';key:string;amount:number}[];
 effects:{target:'actor'|'target';operation:'add'|'set'|'status';key:string;value:number;duration:number|null}[];
}
export type ModifierCondition = {source:'actor'|'target';key:string;op:Comparison;value:number};
export type ModifierEffect =
 | {type:'roll_modifier';amount:number}
 | {type:'roll_add'|'roll_subtract';amount:number}
 | {type:'target_number';amount:number}
 | {type:'dice_count';amount:number}
 | {type:'reroll'|'explode';op:Comparison;value:number;limit:number};
export interface MechanicModifier {
 id:string;name:string;enabled:boolean;conditions:ModifierCondition[];effects:ModifierEffect[];
}
export interface AdvancedCheck {
 faces?:number[];
 reroll?:FaceEffect;
 explode?:FaceEffect;
 selection?:{mode:'keep_highest'|'keep_lowest'|'drop_highest'|'drop_lowest';count:number};
 cancellation?:{face:number;count:number};
 critical?:{basis:'natural'|'total'|'margin';op:Comparison;value:number};
 modifiers?:MechanicModifier[];
 rules?:OutcomeRule[];
 defender?:{
  mode:'sum'|'keep_highest'|'keep_lowest'|'count_successes';
  faces?:number[];
  poolThreshold?:number;
  reroll?:FaceEffect;
  explode?:FaceEffect;
  selection?:{mode:'keep_highest'|'keep_lowest'|'drop_highest'|'drop_lowest';count:number};
  cancellation?:{face:number;count:number};
 };
}
export interface SandboxState {actor:Record<string,number>;target:Record<string,number>}
