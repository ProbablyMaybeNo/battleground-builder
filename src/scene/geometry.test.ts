import {expect,it} from 'vitest';
import {footprintGeometry} from './geometry';

it('keeps a building roof but leaves ruins open at the top',()=>{
 const footprint=[{x:0,y:0,w:4,d:4}];
 const building=footprintGeometry(footprint,3);
 const ruins=footprintGeometry(footprint,3,false);
 expect(building.getAttribute('position').count).toBe(36);
 expect(ruins.getAttribute('position').count).toBe(30);
 building.dispose();ruins.dispose();
});
