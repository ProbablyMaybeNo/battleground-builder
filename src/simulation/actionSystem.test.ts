import {describe,expect,it} from 'vitest';
import {evaluateActionAvailability,freezeActionSnapshot,preflightActionDefinition,type ActionDefinition,type ActionSubject,type ActionTarget,type SystemReference} from './actionSystem';

const ref=(collection:SystemReference['collection'],id:string,version=1):SystemReference=>({collection,id,version});
const actor:ActionSubject={id:'unit.a',teamId:'blue',tags:['medic'],statusRefs:[ref('status','ready')],ap:2,resources:{focus:3}};
const ally:ActionTarget={id:'unit.b',kind:'unit',teamId:'blue',tags:['infantry'],statusRefs:[ref('status','wounded')]};

function action(overrides:Partial<ActionDefinition>={}):ActionDefinition {
 return {schema:'nexus.action',version:1,id:'action.aid',definitionVersion:2,name:'Aid',description:'Help an ally.',tags:['support'],assignments:[{kind:'game-system'}],eligibility:{targets:['ally'],maxRange:3,requiresSight:true,actorTags:['medic'],targetStatuses:[ref('status','wounded')],useLimit:{scope:'round',maximum:1}},cost:{ap:1,resources:[{statRef:ref('stat','focus'),amount:2}]},checkRef:null,effects:[{effectRef:ref('status','ready'),when:'always',target:'target'}],...overrides};
}

describe('reusable action definitions',()=>{
 it('makes a no-roll support action available through the common contract',()=>{
  expect(evaluateActionAvailability(action(),{actor,target:ally,distance:2,hasSight:true,uses:{round:0}})).toEqual({available:true,reasons:[]});
 });

 it('reports every relevant eligibility and affordability failure without spending state',()=>{
  const original=structuredClone(actor);
  const result=evaluateActionAvailability(action(),{actor:{...actor,ap:0,resources:{focus:1},tags:[]},target:{...ally,statusRefs:[]},distance:4,hasSight:false,uses:{round:1}});
  expect(result.available).toBe(false);
  expect(result.reasons.map(reason=>reason.code)).toEqual(['out-of-range','sight-required','missing-actor-tag','missing-target-status','use-limit','insufficient-ap','insufficient-resource']);
  expect(actor).toEqual(original);
 });

 it('routes attack, hack, interact, capture and move templates through an adapter',()=>{
  const routed:string[]=[];
  for(const template of ['attack','hack','interact','capture','move'] as const){
   const candidate=action({template,eligibility:{targets:['enemy']},cost:{ap:0,resources:[]}});
   const enemy:ActionTarget={id:'unit.enemy',kind:'unit',teamId:'red',tags:[],statusRefs:[]};
   const result=evaluateActionAvailability(candidate,{actor,target:enemy},route=>{routed.push(route.template);return {available:true,reasons:[]};});
   expect(result.available).toBe(true);
  }
  expect(routed).toEqual(['attack','hack','interact','capture','move']);
 });

 it('combines template-specific reasons with shared availability',()=>{
  const result=evaluateActionAvailability(action({template:'hack'}),{actor,target:ally,distance:2,hasSight:true,uses:{round:0}},()=>[{code:'template-unavailable',message:'Terminal is already locked.'}]);
  expect(result).toEqual({available:false,reasons:[{code:'template-unavailable',message:'Terminal is already locked.'}]});
 });

 it('preflights stable check, resource, effect, assignment, and status references',()=>{
  const checked=action({assignments:[{kind:'equipment',ref:ref('content','medkit')}],checkRef:ref('mechanic','medicine'),template:'hack'});
  const issues=preflightActionDefinition(checked,{references:[ref('content','medkit'),ref('stat','focus'),ref('status','ready'),ref('status','wounded')],supportedTemplates:['move']});
  expect(issues.map(issue=>issue.code)).toEqual(['missing-reference','unsupported-operation']);
  expect(issues[0].message).toContain('mechanic:medicine@1');
 });

 it('freezes an independent action snapshot',()=>{
  const source=action(),snapshot=freezeActionSnapshot(source);
  source.name='Changed';
  expect(snapshot.name).toBe('Aid');
  expect(Object.isFrozen(snapshot)).toBe(true);
  expect(Object.isFrozen(snapshot.eligibility)).toBe(true);
 });
});
