import {createDefaultLibrary} from '../src/simulation/content';
import {defaultMechanic} from '../src/simulation/mechanics';
export function batch1Library(){
 const library=createDefaultLibrary();library.name='Batch 1 designer example';
 library.stats=[{id:'aim',name:'Aim',min:0,max:20}];
 library.factions=[{id:'azure',name:'Azure',color:'#35d8ff'},{id:'ember',name:'Ember',color:'#ff7755'}];
 const check=defaultMechanic();check.id='aim-check';check.name='Aim test';check.bindings=[{source:'actor',statId:'aim',applyTo:'modifier',multiplier:1}];
 library.equipment=[{id:'carbine',name:'Carbine',kind:'weapon',slot:'hand',slotCost:1,cost:5,requiredTags:['trained'],statModifiers:{aim:1},notes:'Example definition',tags:['ranged'],weapon:{check,rangeBands:[{name:'Near',min:0,max:6,modifier:1},{name:'Far',min:6,max:18,modifier:-1}],damage:2,penetration:1,ammunition:6,targetShape:'single',areaSize:0}}];
 const shared={stats:{aim:3},silhouette:1.5,tags:['trained'],slots:{hand:1},loadout:[{equipmentId:'carbine',quantity:1}],facing:0};
 library.profiles=[{...shared,id:'scout',name:'Scout',factionId:'azure',baseShape:'circle',baseDiameter:1,color:'#ffffff',baseCost:10},{...shared,id:'crawler',name:'Crawler',factionId:'ember',baseShape:'rectangle',baseDiameter:4,baseDepth:2,color:'#ffffff',baseCost:20}];
 library.teams=[{id:'blue',name:'Blue team',factionId:'azure',pointLimit:40,squads:[{id:'patrol',name:'Patrol',coherency:1.5}],units:[{profileId:'scout',quantity:2,squadId:'patrol'}]},{id:'red',name:'Red team',factionId:'ember',pointLimit:30,units:[{profileId:'crawler',quantity:1}]}];
 return library;
}
