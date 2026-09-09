import {create} from 'zustand';
import {persist} from 'zustand/middleware';
interface Display { view:'solid'|'xray'; glow:number; texture:boolean; clean:boolean; guides:boolean; set:(patch:Partial<Omit<Display,'set'>>)=>void }
export const useDisplay=create<Display>()(persist(set=>({view:'solid',glow:1,texture:true,clean:false,guides:false,set:patch=>set(patch)}),{name:'nexus.display.v1',partialize:({view,glow,texture,clean,guides})=>({view,glow,texture,clean,guides})}));
