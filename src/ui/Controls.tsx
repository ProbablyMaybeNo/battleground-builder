import { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
export function NumberField({ label, value, onChange, min = 0, max = 120, step = 1, suffix, live = false }: { label: string; value: number; onChange: (v:number)=>void; min?:number; max?:number; step?:number; suffix?:string; live?:boolean }) {
  const [draft,setDraft] = useState(String(value)); useEffect(()=>setDraft(String(value)),[value]);
    // Show what the board accepted, not what was typed. An edit the board rejects
  // (an out-of-bounds position, say) leaves `value` unchanged, so the effect
  // above does not fire and the field would otherwise keep displaying a number
  // that was never applied.
  const commit = () => { const n = Number(draft); if (!draft || !Number.isFinite(n)) { setDraft(String(value)); return; } const snapped = Math.max(min,Math.min(max,Math.round(n/step)*step)); const v = Number(snapped.toPrecision(12)); if (v !== value) onChange(v); setDraft(String(value)); };
  return <label className="field"><span>{label}</span><div className="number-wrap"><input aria-label={label} type="number" min={min} max={max} step={step} value={draft} onChange={e=>{const raw=e.target.value;setDraft(raw);const n=Number(raw);if(live&&raw!==''&&Number.isFinite(n)&&n>=min&&n<=max)onChange(Number((Math.round(n/step)*step).toPrecision(12)));}} onBlur={commit} onKeyDown={e=>{ if(e.key==='Enter') e.currentTarget.blur(); }} />{suffix && <small>{suffix}</small>}</div></label>;
}
// `live` commits each keystroke. Library search uses it. Editors keep the default and commit on blur or Enter.
export function TextField({label,value,onChange,live=false}:{label:string;value:string;onChange:(v:string)=>void;live?:boolean}) {
  const [v,setV]=useState(value);const area=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>setV(value),[value]);
  useLayoutEffect(()=>{if(area.current){area.current.style.height='auto';area.current.style.height=`${area.current.scrollHeight+2}px`;}},[v]);
  useLayoutEffect(()=>{
    const element=area.current;if(!element)return;
    let width=-1;
    const observer=new ResizeObserver(()=>{if(element.clientWidth===width)return;width=element.clientWidth;element.style.height='auto';element.style.height=`${element.scrollHeight+2}px`;});
    observer.observe(element);return()=>observer.disconnect();
  },[]);
  const props={ 'aria-label':label,value:v,maxLength:200,onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>{const next=e.target.value.replace(/[\r\n]+/g,' ');setV(next);if(live&&next!==value)onChange(next);},onBlur:()=>{if(v!==value)onChange(v);},onKeyDown:(e:React.KeyboardEvent<HTMLInputElement|HTMLTextAreaElement>)=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}} };
  return <label className="field"><span>{label}</span>{/name$/i.test(label)?<textarea ref={area} className="name-field" rows={1} {...props}/>:<input {...props}/>}</label>;
}
export function PanelHeader({eyebrow,title,hotkey,onClose}:{eyebrow:string;title:string;hotkey?:number;onClose:()=>void}) { return <div className="panel-header">{hotkey!==undefined&&<span className="ui-hotkey" aria-hidden="true">{hotkey}</span>}<div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label={`Close ${title}`}><X size={17}/></button></div>; }
export function Toggle({label,checked,onChange,detail,disabled=false}:{label:string;checked:boolean;onChange:()=>void;detail?:string;disabled?:boolean}) { return <button className="toggle-row" onClick={onChange} role="switch" aria-checked={checked} disabled={disabled}><div>{label}{detail&&<small>{detail}</small>}</div><span className={`toggle ${checked?'on':''}`}><i/></span></button>; }
// Action semantics are shared across editors; an explicit tone overrides the label default.
function actionText(children:ReactNode):string {
  return Children.toArray(children).map(child=>typeof child==='string'||typeof child==='number'?String(child):isValidElement<{children?:ReactNode}>(child)?actionText(child.props.children):'').join(' ').trim();
}
export function Action({children,onClick,disabled=false,title,className='',tone,ariaLabel}:{children:ReactNode;onClick:()=>void;disabled?:boolean;title?:string;className?:string;tone?:'positive'|'negative'|'neutral';ariaLabel?:string}){
  const label=actionText(children);
  const intent=tone??(/\bdanger\b/.test(className)||/^(remove|delete|clear|discard)\b/i.test(label)?'negative':/^(save|complete|check|confirm|apply|accept|finish|start|begin|resume|run|test|roll|resolve|end|create)\b/i.test(label)?'positive':'neutral');
  return <button data-tone={intent} className={`action ${className}`} onClick={onClick} disabled={disabled} title={title} aria-label={ariaLabel}>{children}</button>;
}
