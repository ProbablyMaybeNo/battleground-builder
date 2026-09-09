import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import type {IncomingMessage,ServerResponse} from 'node:http';
import type {Plugin} from 'vite';
const bridge=resolve(process.cwd(),'simulation/bridge.py');
function middleware(req:IncomingMessage,res:ServerResponse,next:()=>void){
 if(!req.url?.startsWith('/api/simulation/')){next();return;}
 const send=(status:number,data:unknown)=>{if(!res.writableEnded){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));}};
 if(req.method!=='POST'){send(405,{error:'Use POST for simulation requests.'});return;}
 const operation=req.url.slice('/api/simulation/'.length);
 if(!['check','validate-board','experiment','distribution'].includes(operation)){send(404,{error:'Unknown simulation operation.'});return;}
 let input='';req.on('data',chunk=>{input+=chunk;if(Buffer.byteLength(input)>6_000_000){send(413,{error:'Board exceeds the simulation input limit.'});req.destroy();}});
 req.on('end',()=>{
  if(res.writableEnded)return;
  let body;try{body=JSON.parse(input);}catch{send(400,{error:'Invalid request JSON.'});return;}
  const command=process.env.NEXUS_PYTHON??(process.platform==='win32'?'py':'python3');
  const args=process.env.NEXUS_PYTHON?[]:process.platform==='win32'?['-3.13']:[];
  const child=spawn(command,[...args,bridge],{stdio:['pipe','pipe','pipe'],windowsHide:true});
  let output='';const timer=setTimeout(()=>{child.kill();send(504,{error:'The check timed out.'});},15000);
  child.stdout.on('data',chunk=>{output+=chunk;if(output.length>6_000_000){child.kill();send(500,{error:'Simulation output exceeded the limit.'});}});
  child.stderr.on('data',()=>{});child.stdin.on('error',()=>{});
  child.on('error',()=>{clearTimeout(timer);send(503,{error:'Python simulation runtime unavailable. Install Python 3.13 or set NEXUS_PYTHON.'});});
  child.on('close',code=>{clearTimeout(timer);if(res.writableEnded)return;try{const result=JSON.parse(output);send(result.ok?200:400,result.ok?result.data:{error:result.error});}catch{send(500,{error:code?'The simulation runtime stopped unexpectedly.':'Invalid simulation response.'});}});
  res.on('close',()=>{if(!res.writableEnded)child.kill();});
  child.stdin.end(JSON.stringify({operation,body}));
 });
}
export function simulationBridge():Plugin{
 return {name:'nexus-simulation-bridge',configureServer(server){server.middlewares.use(middleware);},configurePreviewServer(server){server.middlewares.use(middleware);}};
}
