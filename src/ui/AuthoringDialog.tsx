import {useEffect,useRef,type ReactNode} from 'react';
import {X} from 'lucide-react';

/** Native modal keeps board input/focus outside the authoring workflow. */
export default function AuthoringDialog({title,onClose,children,compact=false}:{title:string;onClose:()=>void;children:ReactNode;compact?:boolean}){
 const previous=useRef(document.activeElement as HTMLElement|null);
 const ref=useRef<HTMLDialogElement>(null),close=useRef(onClose);close.current=onClose;
 useEffect(()=>{const dialog=ref.current!;dialog.showModal();return()=>{dialog.close();queueMicrotask(()=>previous.current?.focus());};},[]);
 return <dialog ref={ref} className={`authoring-dialog${compact ? " compact-dialog" : ""}`} aria-label={title} onCancel={e=>{e.preventDefault();(document.activeElement as HTMLElement|null)?.blur();requestAnimationFrame(()=>close.current());}} onKeyDown={e=>{e.stopPropagation();if(e.key==='Tab'){const items=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex="0"]')).filter(node=>node.checkVisibility() && node.getClientRects().length>0);const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}} onPointerDown={e=>e.stopPropagation()}>
  <header className="authoring-header"><div><span className="eyebrow">AUTHORING WORKSPACE</span><h2>{title}</h2></div><button className="icon-button" aria-label={`Close ${title}`} onClick={onClose}><X size={22}/></button></header>
  <div className="authoring-body">{children}</div>
 </dialog>;
}
