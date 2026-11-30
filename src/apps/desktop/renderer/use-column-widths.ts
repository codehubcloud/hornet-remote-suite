import {useEffect,useRef,useState,type PointerEvent,type KeyboardEvent} from 'react';
export const minColumnWidth=24,maxColumnWidth=8192;
function readWidths(key:string,count:number):number[]|undefined{
 try{const value=JSON.parse(localStorage.getItem(key)??'null');return Array.isArray(value)&&value.length===count&&value.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=minColumnWidth&&n<=maxColumnWidth)?value:undefined;}catch{return undefined;}
}
const clamp=(value:number)=>Math.max(minColumnWidth,Math.min(maxColumnWidth,Math.round(value)));
export function useColumnWidths(key:string,count:number){
 const [widths,setWidths]=useState(()=>readWidths(key,count));
 const gesture=useRef<{pointer:number;index:number;x:number;before:number[]|undefined;initial:number[];latest:number[]}|null>(null);
 function cancel(){const current=gesture.current;if(current){gesture.current=null;setWidths(current.before);}}
 useEffect(()=>{
  const escape=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'&&gesture.current){event.preventDefault();event.stopPropagation();cancel();}};
  const sync=(event:StorageEvent)=>{if(event.key===key&&!gesture.current)setWidths(readWidths(key,count));};
  window.addEventListener('keydown',escape,true);window.addEventListener('blur',cancel);window.addEventListener('storage',sync);
  return()=>{window.removeEventListener('keydown',escape,true);window.removeEventListener('blur',cancel);window.removeEventListener('storage',sync);};
 },[key,count]);
 function measure(target:HTMLElement){return Array.from(target.closest('table')!.querySelectorAll('thead th'),cell=>cell.getBoundingClientRect().width);}
 function save(next:number[]){setWidths(next);try{localStorage.setItem(key,JSON.stringify(next));}catch{}}
 return {widths,handle:(index:number)=>({
  onPointerDown:(event:PointerEvent<HTMLElement>)=>{if(event.button!==0||gesture.current)return;event.preventDefault();event.stopPropagation();const initial=measure(event.currentTarget);gesture.current={pointer:event.pointerId,index,x:event.clientX,before:widths,initial,latest:initial};setWidths(initial);event.currentTarget.setPointerCapture(event.pointerId);},
  onPointerMove:(event:PointerEvent<HTMLElement>)=>{const current=gesture.current;if(!current||event.pointerId!==current.pointer)return;const next=[...current.initial];next[current.index]=clamp(next[current.index]+event.clientX-current.x);current.latest=next;setWidths(next);},
  onPointerUp:(event:PointerEvent<HTMLElement>)=>{const current=gesture.current;if(!current||event.pointerId!==current.pointer)return;gesture.current=null;save(current.latest);},
  onPointerCancel:cancel,
  onLostPointerCapture:cancel,
  onKeyDown:(event:KeyboardEvent<HTMLElement>)=>{if(!['ArrowLeft','ArrowRight'].includes(event.key)||gesture.current)return;event.preventDefault();event.stopPropagation();const next=measure(event.currentTarget);next[index]=clamp(next[index]+(event.key==='ArrowRight'?16:-16));save(next);}
 })};
}
