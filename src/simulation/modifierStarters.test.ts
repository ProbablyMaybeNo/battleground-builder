import {describe,expect,it} from 'vitest';
import {createModifierStarter,modifierStarters} from './modifierStarters';

describe('modifier starters',()=>{
 it('provides every generic starting point as an independent editable bundle',()=>{
  expect(modifierStarters.map(item=>item.id)).toEqual(['roll_bonus','roll_penalty','target_adjustment','extra_die','reroll','exploding_die']);
  const first=createModifierStarter('roll_bonus',20);
  const second=createModifierStarter('roll_bonus',20);
  expect(first).toMatchObject({enabled:true,conditions:[],effects:[{type:'roll_add',amount:1}]});
  expect(second.id).not.toBe(first.id);
 });
 it('sets exploding dice to the current die maximum',()=>{
  expect(createModifierStarter('exploding_die',20).effects).toEqual([{type:'explode',op:'==',value:20,limit:1}]);
  expect(createModifierStarter('roll_penalty',6).effects).toEqual([{type:'roll_subtract',amount:1}]);
 });
});
