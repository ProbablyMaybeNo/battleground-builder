import {describe,it,expect} from 'vitest';
import {defaultMechanic} from './mechanics';
import {resolveStatBindings,type CheckContext} from './statBindings';
const context:CheckContext={actor:{id:'a',name:'Scout',stats:{aim:3},bonuses:{aim:2},statNames:{aim:'Accuracy'}},target:{id:'b',name:'Guard',stats:{def:1},bonuses:{},statNames:{def:'Defense'}}};
describe('stat-bound checks',()=>{
 it('resolves equipment and positive/negative stats without changing templates',()=>{
  const m=defaultMechanic();m.modifier=-1;m.bindings=[{source:'actor',statId:'aim',applyTo:'modifier',multiplier:1},{source:'target',statId:'def',applyTo:'modifier',multiplier:-1}];
  const result=resolveStatBindings(m,context);expect(result.mechanic.modifier).toBe(3);expect(m.modifier).toBe(-1);
  expect(result.contributions.map(c=>c.amount)).toEqual([5,-1]);expect(result.contributions[0].statName).toBe('Accuracy');
  context.actor!.statNames.aim='Aim';expect(resolveStatBindings(m,context).mechanic.modifier).toBe(3);
 });
 it('accepts zero and rejects missing bindings or invalid resolved dice counts',()=>{
  const m=defaultMechanic();m.bindings=[{source:'target',statId:'def',applyTo:'count',multiplier:-1}];
  expect(()=>resolveStatBindings(m,context)).toThrow('dice count');m.bindings[0].applyTo='modifier';
  expect(()=>resolveStatBindings(m,{})).toThrow('Choose a target');m.bindings[0].statId='deleted';expect(()=>resolveStatBindings(m,context)).toThrow('missing');
 });
 it('does not silently ignore pool or opposed bindings',()=>{
  const m=defaultMechanic();m.mode='count_successes';m.target=1;m.bindings=[{source:'actor',statId:'aim',applyTo:'modifier',multiplier:1}];
  expect(()=>resolveStatBindings(m,context)).toThrow('Success pools');m.mode='sum';m.goal='opposed';m.bindings[0].applyTo='target';expect(()=>resolveStatBindings(m,context)).toThrow('compare scores');
 });
});
