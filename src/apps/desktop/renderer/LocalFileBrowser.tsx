import { startFileDrag,endFileDrag,useFileDrop } from './file-drag';
import { pasteToLocal } from './paste-files';
import { useEffect,useRef,useState } from 'react';
import { t as tr,formatDate } from './i18n';
import type { LocalDirectory } from '../../../packages/contracts/local-files';
import { useStore,isTerminalClosed,type View } from './store';
import { useWorkspaceCommands } from './workspace-commands';
import { useFileClipboard } from './file-clipboard';
import { useWorkspacePreferences } from './workspace-preferences';
import { DirectoryTree } from './DirectoryTree';
import { formatBytes } from './FileView';
import { useLocalFileMenu } from './LocalFileMenu';
import { removeLocalFiles } from './file-batch';
type Entry=LocalDirectory['entries'][number];
export function newLocalFileTab(){const id=crypto.randomUUID();useStore.getState().addView({id,kind:'localFiles',source:'local',profile:{profileId:crypto.randomUUID(),protocol:'local',name:tr('本地文件'),host:'localhost',port:1,username:'',authType:'password',group:'',revision:0},connectionId:'',generation:1});}
export function LocalFileBrowser({view,compact=false,followTarget}:{view:View;compact?:boolean;followTarget?:{terminalId:string;path:string}}){
 const [directory,setDirectory]=useState<LocalDirectory|null>(null),[path,setPath]=useState(''),[filter,setFilter]=useState(''),[selected,setSelected]=useState<string[]>([]),[busy,setBusy]=useState(false);
 const [operation,setOperation]=useState<{kind:'mkdir'|'rename';file?:Entry}|null>(null),[name,setName]=useState('');
 const prefs=useWorkspacePreferences(s=>s.value),clipboard=useFileClipboard(s=>s.value),input=useRef<HTMLInputElement>(null),current=useRef(directory);current.current=directory;
 const request=useRef(0),alive=useRef(true),working=useRef(false);
 const followed=useRef<typeof followTarget>(undefined);
 const retained=useRef(new Set<string>());
 async function releaseRoot(rootId:string){const value=useFileClipboard.getState().value;if(value?.source==='local'&&value.rootId===rootId)retained.current.add(rootId);else await window.hornet.localFiles.release(rootId);}
 useEffect(()=>{for(const rootId of retained.current)if(clipboard?.source!=='local'||clipboard.rootId!==rootId){retained.current.delete(rootId);void window.hornet.localFiles.release(rootId).catch(()=>{});}},[clipboard]);
 const drop=useFileDrop(!!directory&&!busy,()=>true,async value=>{const destination=current.current;if(destination)await run(async()=>{await pasteToLocal(value,destination);await load(destination.path);});},undefined,useStore.getState().fail);
 async function run(fn:()=>Promise<unknown>){if(working.current)return;request.current++;working.current=true;setBusy(true);try{await fn();}catch(error){useStore.getState().fail(error);}finally{working.current=false;if(alive.current)setBusy(false);}}
 async function load(value:string){const directory=current.current;if(!directory)return;const serial=++request.current;const next=await window.hornet.localFiles.list(directory.rootId,value);if(alive.current&&serial===request.current){current.current=next;setDirectory(next);setPath(next.path);const remaining=new Set(next.entries.map(entry=>entry.path));setSelected(old=>directory.path===next.path?old.filter(path=>remaining.has(path)):[]);}}
 async function choose(){await run(async()=>{const next=await window.hornet.localFiles.choose();if(!next)return;if(!alive.current){await window.hornet.localFiles.release(next.rootId);return;}request.current++;const previous=current.current;current.current=next;setDirectory(next);setPath(next.path);setSelected([]);if(previous)await releaseRoot(previous.rootId);});}
 async function paste(destination?:string){const directory=current.current;if(!directory||!clipboard)return;await pasteToLocal(clipboard,{rootId:directory.rootId,path:destination??directory.path});await load(directory.path);}
 function mkdir(){setOperation({kind:'mkdir'});setName('');}
 function rename(file:Entry){setOperation({kind:'rename',file});setName(file.name);}
 function remove(paths:string[]){
  if(!directory||busy)return;
  void run(()=>removeLocalFiles(directory,paths,async()=>{
   if(alive.current&&current.current?.rootId===directory.rootId&&current.current.path===directory.path)await load(directory.path);
  }));
 }
 const menu=useLocalFileMenu({directory,busy,selected,select:setSelected,
  open:file=>void run(()=>load(file.path)),rename,remove,mkdir,
  refresh:()=>{if(directory)void run(()=>load(directory.path));},paste:clipboard?path=>void run(()=>paste(path)):undefined
 });
 useEffect(()=>window.hornet.onEvent(event=>{if(event.type==='task.state'&&event.task.state==='succeeded'&&current.current)void load(current.current.path).catch(useStore.getState().fail);}),[]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;request.current++;if(!compact)useWorkspaceCommands.getState().remove(view.id);if(current.current)void window.hornet.localFiles.release(current.current.rootId).catch(()=>{});for(const rootId of retained.current)void window.hornet.localFiles.release(rootId).catch(()=>{});retained.current.clear();};},[view.id,compact]);
 useEffect(()=>{
  if(!compact)return;
  let cancelled=false;setBusy(true);
  const initial=view.terminalId?window.hornet.localFiles.follow(view.terminalId).catch(()=>window.hornet.localFiles.home()):window.hornet.localFiles.home();
  void initial.then(async next=>{
   if(cancelled){await window.hornet.localFiles.release(next.rootId);return;}
   current.current=next;setDirectory(next);setPath(next.path);
  }).catch(error=>{if(!cancelled)useStore.getState().fail(error);}).finally(()=>{if(!cancelled)setBusy(false);});
  return()=>{cancelled=true;};
 },[view.id,compact]);
 useEffect(()=>{
  if(!followTarget){followed.current=undefined;return;}
  if(followed.current===followTarget||!directory||busy||operation)return;
  let cancelled=false;const serial=++request.current;
  void window.hornet.localFiles.follow(followTarget.terminalId).then(async next=>{
   if(cancelled||!alive.current||serial!==request.current){await window.hornet.localFiles.release(next.rootId);return;}
   followed.current=followTarget;
   const previous=current.current;current.current=next;setDirectory(next);setPath(next.path);setSelected([]);
   if(previous)await releaseRoot(previous.rootId);
  }).catch(error=>{const state=useStore.getState();if(!cancelled&&serial===request.current&&state.views.some(v=>v.id===view.id&&!isTerminalClosed(v,state)))state.fail(error);});
  return()=>{cancelled=true;};
 },[followTarget,!!directory,busy,operation]);
 useEffect(()=>{
  if(compact)return;
  const one=selected.length===1?directory?.entries.find(entry=>entry.path===selected[0]):undefined;
  useWorkspaceCommands.getState().publish(view.id,{
   choose:()=>void choose(),refresh:directory&&!busy?()=>void run(()=>load(directory.path)):undefined,up:directory?.path&&!busy?()=>void run(()=>load(directory.path.split(/[\\/]/).slice(0,-1).join('/'))):undefined,
   copy:directory&&selected.length&&!busy?()=>useFileClipboard.getState().set({source:'local',rootId:directory.rootId,paths:[...selected]}):undefined,
   paste:directory&&clipboard&&!busy?()=>void run(paste):undefined,
   selectAll:directory&&!busy?()=>setSelected(entries.filter(entry=>entry.kind==='file'||entry.kind==='directory').map(entry=>entry.path)):undefined,search:()=>input.current?.focus(),
   mkdir:directory&&!busy?mkdir:undefined,rename:one&&!busy?()=>rename(one):undefined,remove:menu.canRemove?()=>remove(selected):undefined
  });
 });
 const entries=directory?.entries.filter(entry=>entry.name.toLocaleLowerCase().includes(filter.toLocaleLowerCase()))??[];
 return <section className={'files local-file-browser'+(compact?' files-compact local-files-compact':'')+drop.className} {...drop.handlers} data-file-display={compact?'details':prefs.fileDisplay} aria-label={tr('本地文件')}>
  <div className="filebar"><button onClick={()=>void choose()} disabled={busy}>{tr('选择本地目录')}</button><strong title={directory?.rootPath}>{directory?.rootPath??tr('本地文件')}</strong></div>
  {directory&&<>
   {!compact&&prefs.folderTree&&<DirectoryTree root="" load={path=>window.hornet.localFiles.list(directory.rootId,path)} navigate={path=>void run(()=>load(path))}/>}
   <form className="filebar" onSubmit={event=>{event.preventDefault();void run(()=>load(path));}}>
    <input aria-label={tr('本地相对路径')} value={path} onChange={event=>setPath(event.target.value)}/><button disabled={busy}>{tr('转到')}</button>
    <button type="button" disabled={busy||!directory.path} onClick={()=>void run(()=>load(directory.path.split(/[\\/]/).slice(0,-1).join('/')))}>{tr('↑ 上级')}</button>
    <button type="button" disabled={busy} onClick={()=>void run(()=>load(directory.path))}>{tr('刷新')}</button>
    <button type="button" disabled={busy} onClick={mkdir}>{tr('新建目录')}</button>
   </form>
   <input ref={input} className="file-filter" aria-label={tr('筛选本地文件')} value={filter} onChange={event=>{setFilter(event.target.value);setSelected([]);}}/>
   <div className="table-scroll" tabIndex={0} {...menu.handlers()}><table><thead><tr><th/><th>{tr('名称')}</th><th>{tr('大小')}</th><th>{tr('修改时间')}</th></tr></thead><tbody>
    {entries.map(entry=><tr key={entry.path} tabIndex={0} aria-selected={selected.includes(entry.path)} {...menu.handlers(entry)}
     onClick={event=>{if(!busy&&!(event.target as HTMLElement).closest('input,button'))setSelected(old=>event.ctrlKey||event.metaKey?old.includes(entry.path)?old.filter(path=>path!==entry.path):[...old,entry.path]:[entry.path]);}}
     draggable={!busy&&(entry.kind==='file'||entry.kind==='directory')} onDragStart={event=>{if((event.target as HTMLElement).closest('input')){event.preventDefault();return;}startFileDrag(event,{source:'local',rootId:directory.rootId,paths:selected.includes(entry.path)?selected:[entry.path]});}} onDragEnd={endFileDrag} onDoubleClick={()=>{if(entry.kind==='directory')void run(()=>load(entry.path));}}>
     <td>{(entry.kind==='file'||entry.kind==='directory')&&<input type="checkbox" disabled={busy} aria-label={entry.name} checked={selected.includes(entry.path)} onChange={event=>setSelected(old=>event.target.checked?[...old,entry.path]:old.filter(path=>path!==entry.path))}/>}</td>
     <td>{entry.kind==='directory'?<button disabled={busy} onClick={()=>void run(()=>load(entry.path))}>▰ {entry.name}</button>:<span>▤ {entry.name}</span>}</td><td>{entry.kind==='file'?formatBytes(entry.size):'—'}</td><td>{formatDate(entry.modified)}</td>
    </tr>)}
   </tbody></table>{!entries.length&&<p className="empty">{tr('此目录没有匹配文件')}</p>}</div>
  </>}
  {menu.contextMenu}
  {operation&&directory&&<div className="modal-backdrop"><form className="modal" role="dialog" aria-modal="true" aria-label={tr(operation.kind==='mkdir'?'新建目录':'重命名')} onSubmit={event=>{event.preventDefault();void run(async()=>{if(operation.kind==='mkdir')await window.hornet.localFiles.mkdir(directory.rootId,directory.path,name);else await window.hornet.localFiles.rename(directory.rootId,operation.file!.path,name);setOperation(null);await load(directory.path);});}}>
   <h2>{tr(operation.kind==='mkdir'?'新建目录':'重命名')}</h2><input autoFocus aria-label={tr('名称')} required value={name} onChange={event=>setName(event.target.value)}/><div className="modal-actions"><button type="button" onClick={()=>setOperation(null)}>{tr('取消')}</button><button disabled={busy}>{tr('保存')}</button></div>
  </form></div>}
 </section>;
}
