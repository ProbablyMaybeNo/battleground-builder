import { createDefaultLibrary, validateContentDocument, type ContentDocument, type EquipmentDefinition } from './content';
import { type Board, kinds, makeStructure, markerColors, markerNames, snapElement, placementError } from '../domain/model';

/** Explicit, repeatable examples; never installed automatically into a user's library. */
export function testLibrary(): ContentDocument {
  const library = createDefaultLibrary();
  library.stats = ['Health', 'Armor', 'Move'].map(name => ({id:`example.stat.${name.toLowerCase()}`,name,min:0,max:20}));
  library.factions = [{id:'example.alpha',name:'Alpha',color:'#82baff'},{id:'example.bravo',name:'Bravo',color:'#ff9867'}];
  library.equipment = [
    {id:'example.rifle',name:'Training rifle',kind:'weapon',slot:'hand',slotCost:1,cost:5,requiredTags:[],statModifiers:{},notes:'Sample loadout item. Configure combat actions in Battle.'},
    {id:'example.armor',name:'Light armor',kind:'armor',slot:'body',slotCost:1,cost:5,requiredTags:[],statModifiers:{'example.stat.armor':1},notes:''},
    {id:'example.kit',name:'Field kit',kind:'equipment',slot:'utility',slotCost:1,cost:5,requiredTags:[],statModifiers:{},notes:'Sample utility item; no automatic healing effect.'},
  ] satisfies EquipmentDefinition[];
  library.profiles = library.factions.flatMap(faction => ['Leader','Trooper','Scout'].map((role,index) => ({
    id:`${faction.id}.${role.toLowerCase()}`,name:`${faction.name} ${role}`,factionId:faction.id,color:faction.color,
    stats:{'example.stat.health':index===0?4:3,'example.stat.armor':0,'example.stat.move':index===2?8:6},
    baseDiameter:1,silhouette:1.5,baseCost:index===0?20:10,tags:['infantry'],slots:{hand:2,body:1,utility:1},
    loadout:[{equipmentId:'example.rifle',quantity:1},{equipmentId:index===2?'example.kit':'example.armor',quantity:1}],
  })));
  library.teams = library.factions.map(faction => ({id:`${faction.id}.team`,name:`Team ${faction.name}`,factionId:faction.id,pointLimit:100,
    units:['leader','trooper','scout'].map(role=>({profileId:`${faction.id}.${role}`,quantity:role==='trooper'?2:1})),
  }));
  return validateContentDocument(library);
}

export function addTestLibrary(current: ContentDocument): ContentDocument {
  const sample = testLibrary();
  const append = <T extends {id:string}>(existing:T[], additions:T[]) => [...existing,...additions.filter(item=>!existing.some(old=>old.id===item.id))];
  const stats = append(current.stats,sample.stats);
  return validateContentDocument({...current,stats,
    factions:append(current.factions??[],sample.factions??[]),equipment:append(current.equipment??[],sample.equipment??[]),
    profiles:append(current.profiles,sample.profiles).map(profile=>({...profile,stats:Object.fromEntries(stats.map(stat=>[stat.id,profile.stats[stat.id]??stat.min]))})),
    teams:append(current.teams,sample.teams),
  });
}

/** Add board examples through the normal undoable editor commit. */
export function addTestBoard(current: Board): Board {
  const board = structuredClone(current);
  if (!board.structures.length) {
    const building=makeStructure(board,'building',{x:0,y:0,w:Math.min(3,board.width),d:Math.min(3,board.depth)});
    building.name='Training shelter';board.structures.push(building);
    board.elements.push(snapElement(building,1,0,'doorway'));
  }
  for (const type of kinds) {
    if (board.structures.some(structure=>structure.type===type)) continue;
    let placed=false;
    for(let y=1;y+2<=board.depth-1&&!placed;y+=3) {
      for(let x=1;x+2<=board.width-1&&!placed;x+=3) {
        const structure=makeStructure(board,type,{x,y,w:2,d:2});
        if(placementError(board,[structure]))continue;
        structure.id=`example.structure.${type}`;structure.name=`Test ${board.types[type].name}`;
        board.structures.push(structure);placed=true;
      }
    }
  }
  const types = Object.keys(markerNames) as (keyof typeof markerNames)[];
  types.forEach((type,index)=>{
    if(board.markers.some(marker=>marker.type===type))return;
    const size=type==='objective'||type==='deployment'?3:1;
    const w=Math.min(size,board.width),d=Math.min(size,board.depth);
    board.markers.push({id:`example.marker.${type}`,name:`Test ${markerNames[type]}`,type,x:Math.min(index*4,board.width-w),y:board.depth-d,w,d,color:markerColors[type],notes:'UI test example'});
  });
  return board;
}
