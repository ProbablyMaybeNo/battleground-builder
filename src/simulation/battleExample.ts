import {emptyBoard,makeStructure,type Board} from '../domain/model';
import {createDefaultLibrary} from './content';
import {setupFromTeams} from './deployment';
import {defaultSpatialConfig} from './spatialGeometry';

/** A portable demonstration built entirely from the existing board/content models. */
export function battleExample(){
 const board:Board=emptyBoard(18,18);board.name='Relay skirmish';
 const hab=makeStructure(board,'building',{x:11,y:11,w:4,d:4});hab.name='Relay shelter';board.structures.push(hab);
 board.elements.push({id:'demo-door',name:'Shelter door',type:'doorway',parentId:hab.id,x:2,y:0,side:'north',floor:1,width:2});
 board.markers.push({id:'demo-objective',name:'Relay objective',type:'objective',x:7.5,y:7.5,w:3,d:3,color:'#ff9867',notes:''});
 board.markers.push({id:'demo-terminal',name:'Relay terminal',type:'terminal',x:6,y:7,w:1,d:1,color:'#61ddd9',notes:''});
 const content=createDefaultLibrary();
 content.stats=[{id:'health',name:'Health',min:0,max:20},{id:'armor',name:'Armor',min:0,max:10},{id:'move',name:'Move',min:0,max:20}];
 content.profiles=[{id:'relay-scout',name:'Scout',stats:{health:3,armor:0,move:6},baseDiameter:1,silhouette:1.2,color:'#68e8ee'}];
 content.profiles.push({...structuredClone(content.profiles[0]),id:'amber-scout',color:'#f1d873'});
 content.teams=[{id:'cyan',name:'Cyan',units:[{profileId:'relay-scout',quantity:2}]},{id:'amber',name:'Amber',units:[{profileId:'amber-scout',quantity:2}]}];
 const setup=setupFromTeams(board,content,['cyan','amber']);
 const positions=[{x:5,y:7,z:0},{x:5,y:9,z:0},{x:11,y:7,z:0},{x:11,y:9,z:0}];
 setup.units.forEach((u,i)=>{u.position=positions[i];});
 setup.spatial=defaultSpatialConfig(board);
 return setup;
}
