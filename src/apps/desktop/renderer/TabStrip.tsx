import { useEffect,useRef,useState,type DragEvent,type ReactNode } from 'react';
import { t as tr } from './i18n';

type Placement='before'|'after';
interface Target {id:string;placement:Placement;left:number}
export function TabStrip({children,reorder}:{children:ReactNode;reorder:(id:string,target:string,placement:Placement)=>void}){
 const strip=useRef<HTMLElement>(null),source=useRef<string|null>(null),pointer=useRef<{x:number;y:number}|null>(null);
 const [dragging,setDragging]=useState(false),[target,setTarget]=useState<Target|null>(null);
 function destination(x:number):Target|null{
  const root=strip.current;if(!root)return null;
  const tabs=Array.from(root.querySelectorAll<HTMLElement>('[data-tab-view-id]'));
  const tab=tabs.find(tab=>x<tab.getBoundingClientRect().right)??tabs.at(-1);if(!tab)return null;
  const box=tab.getBoundingClientRect(),placement=x<box.left+box.width/2?'before':'after';
  return {id:tab.dataset.tabViewId!,placement,left:(placement==='before'?box.left:box.right)-root.getBoundingClientRect().left+root.scrollLeft};
 }
 function indicate(x:number){const next=destination(x);setTarget(current=>next?.id===source.current?null:current?.id===next?.id&&current?.placement===next?.placement&&current?.left===next?.left?current:next);}
 function finish(){source.current=null;pointer.current=null;setDragging(false);setTarget(null);}
 useEffect(()=>{
  if(!dragging)return;
  let frame:number;
  const scroll=()=>{
   const root=strip.current,point=pointer.current;
   if(root&&point){
    const box=root.getBoundingClientRect();
    if(point.y>=box.top&&point.y<=box.bottom){
     const edge=Math.min(40,box.width/4),distance=point.x<box.left+edge?point.x-box.left-edge:point.x>box.right-edge?point.x-box.right+edge:0;
     const before=root.scrollLeft;root.scrollLeft+=Math.max(-16,Math.min(16,distance/3));
     if(root.scrollLeft!==before)indicate(point.x);
    }
   }
   frame=requestAnimationFrame(scroll);
  };
  frame=requestAnimationFrame(scroll);return()=>cancelAnimationFrame(frame);
 },[dragging]);
 function start(event:DragEvent<HTMLElement>){
  const handle=event.target instanceof Element?event.target.closest('button[draggable="true"]'):null;
  const tab=handle?.closest<HTMLElement>('[data-tab-view-id]');if(!tab)return;
  source.current=tab.dataset.tabViewId!;setDragging(true);event.stopPropagation();
  event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('application/x-hornet-workspace-tab',source.current);
 }
 return <nav ref={strip} className={'tabs'+(dragging?' tabs-dragging':'')} aria-label={tr('选项卡')}
  onDragStart={start}
  onDragOver={event=>{if(!source.current)return;event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='move';pointer.current={x:event.clientX,y:event.clientY};indicate(event.clientX);}}
  onDragLeave={event=>{if(event.relatedTarget instanceof Node&&event.currentTarget.contains(event.relatedTarget))return;pointer.current=null;setTarget(null);}}
  onDrop={event=>{if(!source.current)return;event.preventDefault();event.stopPropagation();const id=source.current,next=destination(event.clientX);finish();if(next&&next.id!==id)reorder(id,next.id,next.placement);}}
  onDragEnd={finish}>
  {children}
  {target&&<span className="tab-drop-marker" style={{left:target.left}} aria-hidden="true"/>}
 </nav>;
}
