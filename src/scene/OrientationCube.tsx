import {useEffect, useRef} from 'react';
import {Matrix4, OrthographicCamera, Quaternion, Vector3} from 'three';
import {useEditor} from '../state/editor';
import type {NavigationBridge} from './CameraNavigation';

// Real cube geometry projected through the inverse camera rotation. SVG keeps
// this small HUD independent of bloom, scene raycasting and another GL context.
const faces=[
  {name:'Right',n:[1,0,0],u:[0,0,-1],v:[0,1,0]},
  {name:'Left',n:[-1,0,0],u:[0,0,1],v:[0,1,0]},
  {name:'Top',n:[0,1,0],u:[1,0,0],v:[0,0,-1]},
  {name:'Bottom',n:[0,-1,0],u:[1,0,0],v:[0,0,1]},
  {name:'Front',n:[0,0,1],u:[1,0,0],v:[0,1,0]},
  {name:'Back',n:[0,0,-1],u:[-1,0,0],v:[0,1,0]},
].map(f=>({...f,n:new Vector3(...f.n),u:new Vector3(...f.u),v:new Vector3(...f.v)}));
const cuts=[-1,-.6,.6,1];
const tiles=faces.flatMap((face,f)=>Array.from({length:9},(_,i)=>{
  const col=i%3,row=Math.floor(i/3),direction=face.n.clone().addScaledVector(face.u,col-1).addScaledVector(face.v,row-1);
  return {f,i,direction,points:[[col,row],[col+1,row],[col+1,row+1],[col,row+1]].map(([x,y])=>face.n.clone().addScaledVector(face.u,cuts[x]).addScaledVector(face.v,cuts[y]))};
}));
const directionName=(v:Vector3)=>[v.y>0?'Top':v.y<0?'Bottom':'',v.z>0?'Front':v.z<0?'Back':'',v.x>0?'Right':v.x<0?'Left':''].filter(Boolean).join(' ');

const snapViews = [...new Map(tiles.map(({direction}) => [directionName(direction), direction])).entries()]
  .sort(([a], [b]) => a.localeCompare(b));

export default function OrientationCube({bridge}:{bridge:NavigationBridge}) {
  const svg=useRef<SVGSVGElement>(null);
  const gesture=useRef<{id:number;x:number;y:number;lastX:number;lastY:number;direction:Vector3|null;moved:boolean}|null>(null);
  useEffect(()=>{
    const inverse=new Quaternion(),matrix=new Matrix4(),point=new Vector3();
    const groups=faces.map((_,f)=>svg.current?.querySelector<SVGGElement>(`[data-face="${f}"]`));
    const polygons=groups.map(group=>Array.from(group?.querySelectorAll('polygon')??[]));
    const labels=groups.map(group=>group?.querySelector('text'));
    let previous='';
    const draw=(camera:OrthographicCamera)=>{
      const key=camera.quaternion.toArray().join(',');if(key===previous)return;previous=key;
      inverse.copy(camera.quaternion).invert();matrix.makeRotationFromQuaternion(inverse);
      const project=(p:Vector3)=>{point.copy(p).applyMatrix4(matrix);return `${70+point.x*32},${67-point.y*32}`;};
      faces.forEach((face,f)=>{
        const group=groups[f];if(!group)return;
        const normal=face.n.clone().applyQuaternion(inverse);
        group.style.display=normal.z>0.000001?'':'none';
        if(normal.z<=0.000001)return;
        group.style.setProperty('--face-light',String(.55+.4*normal.z));
        tiles.filter(t=>t.f===f).forEach(t=>polygons[f][t.i]?.setAttribute('points',t.points.map(project).join(' ')));
        // Affine face basis keeps lettering attached to the rotating solid.
        const c=face.n.clone().applyQuaternion(inverse),u=face.u.clone().applyQuaternion(inverse),v=face.v.clone().applyQuaternion(inverse);
        // Lettering is attached to the solid, so a tilted face shrinks it. Grow the font until the glyphs render at 13px,
        // as far as the word still fits its face (and never below 13px at the svg's own scale).
        const scale=(svg.current?.getBoundingClientRect().width||140)/140,across=Math.max(Math.min(Math.hypot(u.x,u.y),Math.hypot(v.x,v.y)),.2);
        labels[f]?.style.setProperty('font-size',`${Math.max(13/scale,Math.min(13/(scale*across),104/face.name.length))}px`);
        labels[f]?.setAttribute('transform',`matrix(${u.x},${-u.y},${-v.x},${v.y},${70+c.x*32},${67-c.y*32})`);
      });
    };
    bridge.draw=draw;
    return()=>{delete bridge.draw;};
  },[bridge]);
  const stop=()=>{gesture.current=null;};
  useEffect(()=>{window.addEventListener('blur',stop);return()=>window.removeEventListener('blur',stop);},[]);
  return <div className="orientation-cube" role="group" aria-label="Orientation cube" onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()} onContextMenu={e=>e.preventDefault()} onKeyDown={e=>e.stopPropagation()}>
    <svg ref={svg} viewBox="0 0 140 136" role="application" aria-label="Drag orientation cube to orbit; arrow keys rotate" tabIndex={0}
      onKeyDown={e=>{const step=Math.PI/12,delta:Record<string,[number,number]>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};if(delta[e.key]){e.preventDefault();bridge.orbit?.(...delta[e.key]);}if(e.key==='Home'){e.preventDefault();useEditor.getState().resetCamera();}}}
      onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.focus();const target=(e.target as Element).closest('[data-direction]');const direction=target?.getAttribute('data-direction')?.split(',').map(Number);gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,direction:direction?new Vector3(...direction):null,moved:false};e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={e=>{const g=gesture.current;if(!g||g.id!==e.pointerId)return;g.moved ||= Math.hypot(e.clientX-g.x,e.clientY-g.y)>4;if(g.moved)bridge.orbit?.((e.clientX-g.lastX)*.012,(e.clientY-g.lastY)*.012);g.lastX=e.clientX;g.lastY=e.clientY;}}
      onPointerUp={e=>{const g=gesture.current;stop();if(g?.id===e.pointerId&&!g.moved&&g.direction)bridge.snap?.(g.direction);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}
      onPointerCancel={stop} onLostPointerCapture={stop}>
      <title>Click a face, edge or corner to snap. Drag to orbit.</title>
      {faces.map((face,f)=><g key={face.name} data-face={f}>{tiles.filter(t=>t.f===f).map(t=><polygon key={t.i} data-tile={t.i} data-direction={t.direction.toArray().join(',')} aria-label={`View ${directionName(t.direction)}`} className={t.i===4?'cube-face':'cube-snap'}><title>{directionName(t.direction)}</title></polygon>)}<text textAnchor="middle" dominantBaseline="central">{face.name.toUpperCase()}</text></g>)}
    </svg>
    <div className="cube-actions">
      <button type="button" aria-label="Home isometric view" onClick={()=>useEditor.getState().resetCamera()}>Home</button>
      <select className="cube-snap-picker" aria-label="Snap camera view" value="" onChange={event => {
        const view = snapViews.find(([name]) => name === event.target.value);
        if (view) bridge.snap?.(view[1]);
      }}>
        <option value="" disabled>Snap view</option>
        {snapViews.map(([name]) => <option value={name} key={name}>{name}</option>)}
      </select>
    </div>
  </div>;
}
