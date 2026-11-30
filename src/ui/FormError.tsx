import {useEffect,useRef} from 'react';

/** Keep failed saves visible, focusable and announced inside long authoring forms. */
export default function FormError({message,attempt=0,id}:{message:string;attempt?:number;id?:string}) {
  const ref=useRef<HTMLParagraphElement>(null);
  useEffect(()=>{if(message){ref.current?.focus({preventScroll:true});ref.current?.scrollIntoView({block:'nearest'});}},[message,attempt]);
  return message?<p id={id} ref={ref} className="hazard-note" role="alert" tabIndex={-1}>{message}</p>:null;
}
