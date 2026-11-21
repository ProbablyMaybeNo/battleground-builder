import { Plane, Vector3, type Ray } from 'three';
import { rects, type Board } from '../domain/model';
import { onSpan, spanHeight, terrainSpans, type TerrainSpan } from '../domain/terrainSurface';

export function placementSurfaces(board: Board, includeRoads = false) {
  return board.structures.flatMap(s => {
    if (s.type === 'platform') return rects(s).map(p => ({...p,axis:'x',kind:'surface',startHeight:s.height,endHeight:s.height} as TerrainSpan));
    return includeRoads && s.type === 'road' ? terrainSpans(board,s).filter(p => p.startHeight || p.endHeight) : [];
  });
}

export function pickTerrain(ray: Ray, surfaces: TerrainSpan[]) {
  const plane = new Plane(new Vector3(0,1,0),0);
  let point = ray.intersectPlane(plane,new Vector3()), surface: TerrainSpan | undefined;
  let distance = point ? ray.origin.distanceTo(point) : Infinity;
  for (const span of surfaces) {
    const slope = (span.endHeight-span.startHeight)/(span.axis==='x'?span.w:span.d);
    plane.normal.set(span.axis==='x'?-slope:0,1,span.axis==='y'?-slope:0).normalize();
    plane.setFromNormalAndCoplanarPoint(plane.normal,new Vector3(span.x,span.startHeight,span.y));
    const hit = ray.intersectPlane(plane,new Vector3());
    if (hit && onSpan(span,hit.x,hit.z) && ray.origin.distanceTo(hit)<distance) {
      point=hit; surface=span; distance=ray.origin.distanceTo(hit);
    }
  }
  return {point,surface};
}

export function snappedHeight(surface: TerrainSpan | undefined,x: number,y: number) {
  return surface && onSpan(surface,x,y) ? spanHeight(surface,x,y) : 0;
}
