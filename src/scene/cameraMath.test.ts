import {describe,it,expect} from 'vitest';
import {OrthographicCamera,Vector3} from 'three';
import {orientation,resizeProjection,viewDirections} from './cameraMath';

describe('orthographic navigation',()=>{
  it('preserves pixels per world unit and screen-space pan through aspect changes',()=>{
    const camera=new OrthographicCamera(-400,400,300,-300,.1,600);
    camera.zoom=12;camera.position.set(45,30,50);camera.lookAt(18,0,18);camera.updateMatrixWorld();
    camera.setViewOffset(800,600,-73,41,800,600);
    const project=(p:Vector3,w:number,h:number)=>{const v=p.clone().project(camera);return [(v.x+1)*w/2-w/2,(1-v.y)*h/2-h/2];};
    const before=project(new Vector3(5,9,8),800,600),position=camera.position.toArray(),rotation=camera.quaternion.toArray();
    for(const [w,h] of [[1440,900],[768,450],[1920,1080]]){resizeProjection(camera,w,h);const after=project(new Vector3(5,9,8),w,h);expect(after[0]).toBeCloseTo(before[0],8);expect(after[1]).toBeCloseTo(before[1],8);expect(camera.position.toArray()).toEqual(position);expect(camera.quaternion.toArray()).toEqual(rotation);expect(camera.zoom).toBe(12);}
  });
  it('derives orientation from the pose and distinguishes free orbit',()=>{
    for(const view of ['top','bottom','front','back','left','right'] as const)expect(orientation(new Vector3(...viewDirections[view]))).toBe(view);
    expect(orientation(new Vector3(.34,.78,-.92))).toBe('custom');
  });
  it('camera orbit and inverse whole-scene rotation give the same foreshortening',()=>{
    const camera=new OrthographicCamera(-30,30,30,-30,.1,600);camera.position.set(45,35,45);camera.lookAt(0,0,0);camera.updateMatrixWorld();
    const fixed=new OrthographicCamera(-30,30,30,-30,.1,600);fixed.position.set(0,0,camera.position.length());fixed.updateMatrixWorld();
    const points=[new Vector3(-18,0,-18),new Vector3(18,0,-18),new Vector3(18,0,18)];
    for(const p of points){const orbit=p.clone().project(camera),turntable=p.clone().applyQuaternion(camera.quaternion.clone().invert()).project(fixed);expect(orbit.distanceTo(turntable)).toBeLessThan(1e-12);}
    const [a,b,c]=points.map(p=>p.project(camera));expect(b.clone().sub(a).dot(c.clone().sub(b))).not.toBeCloseTo(0,3);
  });
});
