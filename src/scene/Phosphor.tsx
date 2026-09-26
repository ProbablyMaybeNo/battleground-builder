import {useDisplay} from '../state/display';
import {useEffect,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Vector2} from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';

export function Phosphor(){
 const {gl,scene,camera,size,viewport,invalidate}=useThree();
 const clean=useDisplay(s=>s.clean),glow=useDisplay(s=>s.glow);
 const bloomRef=useRef<UnrealBloomPass|null>(null);
 const composer=useRef<EffectComposer|null>(null);
 useEffect(()=>{
  const pipeline=new EffectComposer(gl);
  pipeline.renderTarget1.samples=4;pipeline.renderTarget2.samples=4;
  const render=new RenderPass(scene,camera),bloom=new UnrealBloomPass(new Vector2(1,1),0.31122,.55,.48),output=new OutputPass();
  bloomRef.current=bloom;
  pipeline.addPass(render);pipeline.addPass(bloom);pipeline.addPass(output);
  pipeline.setPixelRatio(Math.min(gl.getPixelRatio(),1.5));
  const viewport=gl.getSize(new Vector2());pipeline.setSize(viewport.x,viewport.y);composer.current=pipeline;
  return()=>{composer.current=null;render.dispose();bloom.dispose();output.dispose();pipeline.dispose();};
 },[gl,scene,camera]);
 useEffect(()=>{composer.current?.setPixelRatio(Math.min(viewport.dpr,1.5));composer.current?.setSize(size.width,size.height);invalidate();},[size.width,size.height,viewport.dpr,invalidate]);
 useEffect(()=>{invalidate();},[clean,glow,invalidate]);
 useFrame((_state,delta)=>{const d=useDisplay.getState();if(bloomRef.current)bloomRef.current.strength=0.31122*d.glow;if(composer.current&&!d.clean&&d.glow>0)composer.current.render(delta);else gl.render(scene,camera);},1);
 return null;
}
