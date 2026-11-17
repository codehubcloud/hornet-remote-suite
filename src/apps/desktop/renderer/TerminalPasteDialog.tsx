import { useEffect,useLayoutEffect,useRef,useState } from 'react';
import { finishTerminalPaste,useTerminalPaste,type TerminalPasteRequest } from './terminal-paste';
import { isTerminalClosed,useStore } from './store';
import { t as tr } from './i18n';

export function TerminalPasteDialog(){
 const request=useTerminalPaste(state=>state.request);
 return request?<PasteEditor key={request.token} request={request}/>:null;
}
function PasteEditor({request}:{request:TerminalPasteRequest}){
 const [text,setText]=useState(request.text),input=useRef<HTMLTextAreaElement>(null);
 const available=useStore(state=>{const view=state.views.find(v=>v.id===request.viewId);return state.active===request.viewId&&!!view&&view.terminalId===request.terminalId&&view.generation===request.generation&&!isTerminalClosed(view,state)&&!state.binaryTerminals[request.terminalId];});
 useLayoutEffect(()=>{input.current?.focus();},[]);
 useEffect(()=>{if(!available)finishTerminalPaste(request,null);},[available,request]);
 const cancel=()=>finishTerminalPaste(request,null),paste=()=>finishTerminalPaste(request,available?text:null);
 return <div className="modal-backdrop terminal-paste-backdrop"><form className="modal terminal-paste-dialog" role="dialog" aria-modal="true" aria-label={tr('多行粘贴')} onSubmit={event=>{event.preventDefault();paste();}} onKeyDown={event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel();}
  if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();event.stopPropagation();paste();}
  if(event.key==='Tab'){
   const controls=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('textarea,button:not([disabled])')),first=controls[0],last=controls.at(-1);
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
 }}>
  <div className="modal-heading"><h2>{tr('多行粘贴')}</h2><button type="button" aria-label={tr('关闭')} onClick={cancel}>×</button></div>
  <p className="terminal-paste-target">{tr('目标终端：{name}',{name:request.name})}</p>
  <p className="muted">{tr('编辑后确认粘贴。换行可能执行命令。')}</p>
  <textarea ref={input} aria-label={tr('粘贴内容')} value={text} onChange={event=>setText(event.target.value)} spellCheck={false} wrap="off"/>
  <div className="modal-actions"><span className="muted">{tr('Ctrl+Enter 粘贴，Esc 取消')}</span><button type="button" onClick={cancel}>{tr('取消')}</button><button className="primary" disabled={!available||!text}>{tr('粘贴')}</button></div>
 </form></div>;
}
