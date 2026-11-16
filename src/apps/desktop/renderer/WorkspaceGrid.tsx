import { useEffect,useRef,useState } from 'react';
import { useStore } from './store';
import { gridCellRect,resizeGridBoundary } from './terminal-layout';
import { t as tr } from './i18n';

export function WorkspaceGrid(){
 const root=useRef<HTMLDivElement>(null),source=useRef<string|null>(null),[hover,setHover]=useState<number|null>(null);
 const tree=useStore(s=>s.terminalLayout);
 useEffect(()=>{
  const content=root.current?.parentElement;if(!content)return;
  const clear=()=>{source.current=null;setHover(null);};
  const start=(event:DragEvent)=>{const tab=event.target instanceof Element?event.target.closest<HTMLElement>('[data-tab-view-id]'):null;source.current=tab?.dataset.tabViewId??null;};
  function destination(event:DragEvent){const grid=useStore.getState().terminalLayout;if(grid?.kind!=='grid'||!source.current||!grid.cells.includes(source.current))return null;if(event.target instanceof Element&&event.target.closest('.tabs'))return null;const box=content!.getBoundingClientRect(),x=(event.clientX-box.left)/box.width*100,y=(event.clientY-box.top)/box.height*100;return grid.cells.findIndex((_,index)=>{const cell=gridCellRect(grid,index);return x>=cell.x&&x<cell.x+cell.width&&y>=cell.y&&y<cell.y+cell.height;});}
  const over=(event:DragEvent)=>{const index=destination(event);if(index===null||index<0){setHover(null);return;}event.preventDefault();event.stopPropagation();if(event.dataTransfer)event.dataTransfer.dropEffect='move';setHover(index);};
  const drop=(event:DragEvent)=>{const index=destination(event),id=source.current;if(index===null||index<0||!id)return;event.preventDefault();event.stopPropagation();useStore.getState().placeGridTerminal(id,index);clear();};
  const leave=(event:DragEvent)=>{if(!(event.relatedTarget instanceof Node&&content.contains(event.relatedTarget)))setHover(null);};
  window.addEventListener('dragstart',start,true);content.addEventListener('dragover',over,true);content.addEventListener('drop',drop,true);content.addEventListener('dragleave',leave,true);window.addEventListener('dragend',clear,true);
  return()=>{window.removeEventListener('dragstart',start,true);content.removeEventListener('dragover',over,true);content.removeEventListener('drop',drop,true);content.removeEventListener('dragleave',leave,true);window.removeEventListener('dragend',clear,true);};
 },[]);
 if(tree?.kind!=='grid')return null;
 const rows=Math.ceil(tree.cells.length/tree.columns);
 const position=(index:number)=>{const rect=gridCellRect(tree,index);return {left:rect.x+'%',top:rect.y+'%',width:rect.width+'%',height:rect.height+'%'};};
 function resize(axis:'column'|'row',index:number,value:number){const state=useStore.getState();state.setTerminalLayout(resizeGridBoundary(state.terminalLayout,axis,index,value));}
 return <div className="workspace-grid-controls" ref={root}>
  {tree.cells.map((id,index)=>id?null:<div key={index} className="grid-empty-cell" data-grid-index={index} style={position(index)}>{tr('拖动页签到此格子')}</div>)}
  {hover!==null&&<div className="grid-drop-preview" style={position(hover)}/>}
  {(['column','row'] as const).flatMap(axis=>Array.from({length:(axis==='column'?tree.columns:rows)-1},(_,index)=>{
   const next=gridCellRect(tree,axis==='column'?index+1:(index+1)*tree.columns),value=axis==='column'?next.x:next.y;
   return <div key={axis+index} className={'workspace-grid-divider '+axis} role="separator" aria-label={tr(axis==='column'?'调整网格列宽':'调整网格行高')} aria-orientation={axis==='column'?'vertical':'horizontal'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} tabIndex={0} style={axis==='column'?{left:value+'%'}:{top:value+'%'}}
    onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);}}
    onPointerMove={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId))return;const box=root.current!.getBoundingClientRect();resize(axis,index,axis==='column'?(event.clientX-box.left)/box.width*100:(event.clientY-box.top)/box.height*100);}}
    onPointerUp={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}}
    onDoubleClick={()=>resize(axis,index,100*(index+1)/(axis==='column'?tree.columns:rows))}
    onKeyDown={event=>{if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(event.key)){event.preventDefault();resize(axis,index,value+(['ArrowLeft','ArrowUp'].includes(event.key)?-2:2));}}}/>;
  }))}
 </div>;
}
