import {useEffect, useLayoutEffect} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {OrthographicCamera, Vector3} from 'three';
import type {OrbitControls} from 'three-stdlib';
import type {RefObject} from 'react';
import {useEditor} from '../state/editor';
import {elevation} from '../domain/model';
import {orientation, orbitDirection, resizeProjection, viewDirections} from './cameraMath';

export interface NavigationBridge {
  snap?: (direction: Vector3) => void;
  orbit?: (dx: number, dy: number) => void;
  draw?: (camera: OrthographicCamera) => void;
}

export function CameraNavigation({controls,bridge}:{controls:RefObject<OrbitControls|null>;bridge:NavigationBridge}) {
  const {camera:baseCamera,size,invalidate}=useThree();
  const camera=baseCamera as OrthographicCamera;
  const width=useEditor(s=>s.board.width),depth=useEditor(s=>s.board.depth);
  const view=useEditor(s=>s.cameraView),request=useEditor(s=>s.cameraReset),fit=useEditor(s=>s.cameraFit);
  useLayoutEffect(()=>{resizeProjection(camera,size.width,size.height);invalidate();},[camera,size.width,size.height,invalidate]);
  useLayoutEffect(()=>{
    const orbit=controls.current;if(!orbit)return;
    const snap=(direction:Vector3)=>{
      const radius=camera.position.distanceTo(orbit.target);
      camera.position.copy(orbit.target).add(direction.clone().normalize().multiplyScalar(radius));
      camera.up.set(0,1,0);camera.lookAt(orbit.target);orbit.update();invalidate();
    };
    bridge.snap=snap;
    bridge.orbit=(dx,dy)=>snap(orbitDirection(camera.position.clone().sub(orbit.target),dx,dy));
    return()=>{delete bridge.snap;delete bridge.orbit;};
  },[camera,controls,bridge,invalidate]);
  useEffect(()=>{bridge.snap?.(new Vector3(...viewDirections[view]));},[bridge,view,request]);
  useLayoutEffect(()=>{
    const orbit=controls.current;if(!orbit)return;
    const board=useEditor.getState().board,max=Math.max(width,depth);
    const tallest=Math.max(0,...board.structures.map(s=>s.height+elevation(board,s)));
    const extraHeight=Math.max(0,tallest-max*.4);
    orbit.target.set(width/2,0,depth/2);
    camera.position.copy(orbit.target).add(new Vector3(1,1,1).normalize().multiplyScalar(max*1.6));
    // Fitting is intentional only for Home or a change to board dimensions.
    camera.zoom=Math.max(.1,Math.min(size.width/(max*1.58),size.height/(max*1.25+extraHeight*2.4)));
    camera.clearViewOffset();camera.updateProjectionMatrix();camera.lookAt(orbit.target);orbit.update();invalidate();
    // Viewport size is sampled for an explicit fit, never a fit trigger.
  },[camera,controls,width,depth,fit,invalidate]);
  useFrame(()=>{
    const orbit=controls.current;if(!orbit)return;
    const next=orientation(camera.position.clone().sub(orbit.target));
    if(useEditor.getState().cameraOrientation!==next)useEditor.setState({cameraOrientation:next});
    bridge.draw?.(camera);
  });
  return null;
}
