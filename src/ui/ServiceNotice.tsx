import {useEffect,useState} from 'react';
import {AlertTriangle,RefreshCw,WifiOff} from 'lucide-react';
import {compareBuild,fetchServerBuild,type BuildState} from '../simulation/buildCheck';

/**
 * Conditions the user needs to know about but that must never interrupt them:
 * a deploy happened under an open tab, simulations are switched off, or the
 * connection dropped. Nothing here reloads or discards work on its own.
 */
export default function ServiceNotice(){
 const [build,setBuild]=useState<BuildState>({status:'unknown'});
 const [offline,setOffline]=useState(typeof navigator!=='undefined'&&navigator.onLine===false);
 const [dismissed,setDismissed]=useState(false);

 useEffect(()=>{
  const controller=new AbortController();
  let timer:ReturnType<typeof setTimeout>;
  const check=async()=>{
   setBuild(compareBuild(await fetchServerBuild(controller.signal)));
   // Fifteen minutes: often enough to notice a deploy, rare enough to be free.
   timer=setTimeout(()=>void check(),900_000);
  };
  const onFocus=()=>void check();
  const goOffline=()=>setOffline(true);
  const goOnline=()=>{setOffline(false);void check();};
  void check();
  window.addEventListener('focus',onFocus);
  window.addEventListener('offline',goOffline);
  window.addEventListener('online',goOnline);
  return()=>{controller.abort();clearTimeout(timer);window.removeEventListener('focus',onFocus);window.removeEventListener('offline',goOffline);window.removeEventListener('online',goOnline);};
 },[]);

 if(offline)return <div className="service-notice offline" role="status"><WifiOff size={15}/><div><b>You are offline.</b> Editing, saving and exporting still work. Checks and simulations need a connection.</div></div>;
 if(dismissed)return null;
 if(build.status==='stale')return <div className="service-notice" role="status">
  <RefreshCw size={15}/>
  <div><b>A newer version is available.</b> This tab is still running the older one. Save or export your work, then reload — reloading now would discard unsaved changes.</div>
  <button className="action" onClick={()=>location.reload()}>Reload</button>
  <button className="icon-button" aria-label="Dismiss update notice" onClick={()=>setDismissed(true)}>×</button>
 </div>;
 if(build.status==='simulations-off')return <div className="service-notice" role="status">
  <AlertTriangle size={15}/>
  <div><b>Simulations are switched off.</b> The board editor, game library, saving and exporting all still work.</div>
  <button className="icon-button" aria-label="Dismiss service notice" onClick={()=>setDismissed(true)}>×</button>
 </div>;
 return null;
}
