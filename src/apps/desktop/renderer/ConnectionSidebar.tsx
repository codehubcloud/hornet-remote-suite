import { useEffect,useId,useRef,useState,type ReactNode } from 'react';
import { t as tr } from './i18n';

const storageKey='hornet.connectionSidebar.width',defaultWidth=248;
export function ConnectionSidebar({visible,children}:{visible:boolean;children:ReactNode}){
 const sidebar=useRef<HTMLElement>(null);
 const contentId=useId();
 const [collapsed,setCollapsed]=useState(()=>{try{return localStorage.getItem('hornet.connectionSidebar.collapsed')==='true';}catch{return false;}});
 const [preferred,setPreferred]=useState(()=>{try{const value=Number(localStorage.getItem(storageKey));return Number.isFinite(value)&&value>=180&&value<=600?value:defaultWidth;}catch{return defaultWidth;}});
 const [available,setAvailable]=useState(window.innerWidth);
 const [dragging,setDragging]=useState(false);
 const drag=useRef<{pointer:number;x:number;width:number}|null>(null);
 useEffect(()=>{const parent=sidebar.current?.parentElement;if(!parent)return;const observer=new ResizeObserver(()=>setAvailable(parent.clientWidth));setAvailable(parent.clientWidth);observer.observe(parent);return()=>observer.disconnect();},[]);
 useEffect(()=>{if(!visible||collapsed){drag.current=null;setDragging(false);}},[visible,collapsed]);
 const maximum=Math.max(180,Math.min(600,available-326)),width=Math.min(preferred,maximum);
 function resize(value:number){const next=Math.round(Math.max(180,Math.min(maximum,value)));setPreferred(next);try{localStorage.setItem(storageKey,String(next));}catch{}}
 function finish(){drag.current=null;setDragging(false);}
 function toggle(){const next=!collapsed;setCollapsed(next);try{localStorage.setItem('hornet.connectionSidebar.collapsed',String(next));}catch{}}
 return <>
  <aside ref={sidebar} className={'sidebar'+(collapsed?' sidebar-collapsed':'')} style={{display:visible?'flex':'none',width:collapsed?28:width}}>
   <div className="sidebar-content" id={contentId} hidden={collapsed}>{children}</div>
   <button className="sidebar-collapse-toggle" aria-label={tr(collapsed?'展开连接管理器':'收起连接管理器')} title={tr(collapsed?'展开连接管理器':'收起连接管理器')} aria-expanded={!collapsed} aria-controls={contentId} onClick={toggle}>{collapsed?'›':'‹'}</button>
  </aside>
  {visible&&!collapsed&&<div className={'connection-sidebar-splitter'+(dragging?' dragging':'')} role="separator" aria-label={tr('调整连接管理栏宽度')} aria-orientation="vertical" aria-valuemin={180} aria-valuemax={maximum} aria-valuenow={width} tabIndex={0}
   onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);drag.current={pointer:event.pointerId,x:event.clientX,width};setDragging(true);}}
   onPointerMove={event=>{const start=drag.current;if(start?.pointer===event.pointerId)resize(start.width+event.clientX-start.x);}}
   onPointerUp={event=>{if(drag.current?.pointer!==event.pointerId)return;finish();if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}}
   onPointerCancel={finish} onLostPointerCapture={finish}
   onDoubleClick={()=>resize(defaultWidth)}
   onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();resize(width+(event.key==='ArrowLeft'?-20:20));}else if(event.key==='Home'||event.key==='End'){event.preventDefault();resize(event.key==='Home'?180:maximum);}}}/>}
 </>;
}
