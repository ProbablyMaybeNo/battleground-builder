import {OrthographicCamera, Spherical, Vector3} from 'three';
import type {CameraView} from '../state/editor';

export const viewDirections: Record<CameraView, [number, number, number]> = {
  iso:[1,1,1], top:[0,1,0], bottom:[0,-1,0], front:[0,0,1], back:[0,0,-1], left:[-1,0,0], right:[1,0,0],
  'corner-ne':[1,1,-1], 'corner-nw':[-1,1,-1], 'corner-se':[1,1,1], 'corner-sw':[-1,1,1], low:[.85,.42,.85],
};

export function orientation(direction: Vector3): CameraView | 'custom' {
  const unit=direction.clone().normalize();
  for(const [view,xyz] of Object.entries(viewDirections)) {
    if(unit.distanceTo(new Vector3(...xyz).normalize())<0.0001) return view as CameraView;
  }
  return 'custom';
}

// A pixel translation of an orthographic frustum keeps the board-centred orbit
// pivot independent of pan. Refresh both dimensions together on every resize.
export function resizeProjection(camera: OrthographicCamera, width: number, height: number) {
  const x=camera.view?.enabled?camera.view.offsetX:0, y=camera.view?.enabled?camera.view.offsetY:0;
  camera.left=-width/2; camera.right=width/2; camera.top=height/2; camera.bottom=-height/2;
  camera.setViewOffset(width,height,x,y,width,height);
}

export function orbitDirection(direction: Vector3, dx: number, dy: number) {
  const spherical=new Spherical().setFromVector3(direction);
  spherical.theta-=dx; spherical.phi=Math.max(0.000001,Math.min(Math.PI-0.000001,spherical.phi-dy));
  return new Vector3().setFromSpherical(spherical);
}
