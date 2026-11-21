import { spanHeight, type TerrainSpan } from '../domain/terrainSurface';
import * as THREE from 'three';
import { footprintTiles, type Rect } from '../domain/model';
export const RULER_INTERVAL = 6;
export function footprintGeometry(parts: Rect[], height: number, includeTop = true) {
  const vertices: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const p of footprintTiles(parts)) {
    const x = p.x, z = p.y, r = x + p.w, t = z + p.d, h = height;
    if (includeTop) quad([x,h,z], [x,h,t], [r,h,t], [r,h,z]);
    quad([x,0,z], [r,0,z], [r,0,t], [x,0,t]);
    if (p.n) quad([x,0,z], [x,h,z], [r,h,z], [r,0,z]);
    if (p.s) quad([x,0,t], [r,0,t], [r,h,t], [x,h,t]);
    if (p.west) quad([x,0,z], [x,0,t], [x,h,t], [x,h,z]);
    if (p.e) quad([r,0,z], [r,h,z], [r,h,t], [r,0,t]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.computeVertexNormals(); return g;
}
/** Keep slab thickness constant along the grade, including the underside of bridges. */
export function terrainGeometry(spans: TerrainSpan[], originX: number, originY: number, thickness: number) {
  const vertices: number[] = [];
  for (const span of spans) {
    const slab = footprintGeometry([span], thickness);
    const positions = slab.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getZ(i);
      vertices.push(x-originX, positions.getY(i)+spanHeight(span,x,y), y-originY);
    }
    slab.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  return geometry;
}

export function gridGeometry(width: number, depth: number, major = false) {
  const vs: number[] = []; for (let x = 0; x <= width; x++) if ((x % 6 === 0) === major) vs.push(x, 0.015, 0, x, 0.015, depth);
  for (let y = 0; y <= depth; y++) if ((y % 6 === 0) === major) vs.push(0, 0.015, y, width, 0.015, y);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); return g;
}

export function rulerGeometry(width:number,depth:number){
 const points:number[]=[];
 for(let x=0;x<=width;x++){const length=x%RULER_INTERVAL===0?.5:.2;points.push(x,.035,depth,x,.035,depth+length);}
 for(let z=0;z<=depth;z++){const length=z%RULER_INTERVAL===0?.5:.2;points.push(0,.035,z,-length,.035,z);}
 return new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points,3));
}
