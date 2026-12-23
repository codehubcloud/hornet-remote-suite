import {useFolderDownload} from './use-folder-download';
import { queueTransfer,type TransferBatch } from './transfer-queue';
import { ContextMenu,type MenuItem } from './MenuBar';
import { startFileDrag,endFileDrag,useFileDrop } from './file-drag';
import { FileDragButton } from './FileDragButton';
import { DeleteSelectionButton,FileToolButton } from './FileToolbar';
import { pasteToRemote } from './paste-files';
import { useFileClipboard } from './file-clipboard';
import { confirmRemoval,isFileDelete,runFileBatch,selectionCount } from './file-batch';
import { DirectoryTree } from './DirectoryTree';
import { useWorkspacePreferences,useFileJournal } from './workspace-preferences';
import { t as tr,formatDate } from './i18n';
import { useWorkspaceCommands } from './workspace-commands';
import { useEffect,useEffectEvent,useRef,useState } from 'react';
import type { FileEntry,FilePage } from '../../../packages/contracts';
import { useExternalEdits } from './use-external-edits';
import { isTerminalClosed,useStore,type View } from './store';
const emptyJournal:{at:number;message:string;failed?:boolean}[]=[];
export function FileView({view,compact=false,heading,followTarget,onDirectory,uploadSelected,downloadTo,downloadSelection,refreshKey=0}:{view:View;compact?:boolean;heading?:string;followTarget?:{terminalId:string;path:string};onDirectory?:(path:string|null)=>void;uploadSelected?:()=>Promise<void>;downloadTo?:(file:FileEntry,batch?:TransferBatch)=>Promise<void>;downloadSelection?:(files:FileEntry[])=>Promise<void>;refreshKey?:number}){
 const alive=useRef(true),opening=useRef(new Set<string>());
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const clipboard=useFileClipboard(state=>state.value);
 const preferences=useWorkspacePreferences(s=>s.value),journal=useFileJournal(s=>s.entries[view.id]??emptyJournal);
 const record=(message:string,failed=false)=>useFileJournal.getState().record(view.id,message,failed);
 const ftp=view.profile.protocol==='ftp',s3=!!view.profile.session?.s3;
 const [selected,setSelected]=useState<string[]>([]),[batch,setBatch]=useState(false);
 const [menu,setMenu]=useState<{file?:FileEntry;x:number;y:number;anchor:HTMLElement}|null>(null);
 const [applications,setApplications]=useState<{id:string;name:string}[]|null>(null),[applicationError,setApplicationError]=useState(false);
 const multiple=selected.length>1,count=selectionCount(selected.length);
 useEffect(()=>{let active=true;setApplications(null);setApplicationError(false);if(!multiple&&menu?.file?.kind==='file')void window.hornet.file.associatedApps(view.connectionId,menu.file.path).then(value=>{if(active)setApplications(value);}).catch(()=>{if(active){setApplications([]);setApplicationError(true);}});return()=>{active=false;};},[menu?.file?.path,view.connectionId,multiple]);
 const request=useRef(0),wasFollowing=useRef(false),location=useRef('.'),listedPath=useRef('.'),loaded=useRef(false);
 const lastCwd=useRef<string|null>(null),triedFallback=useRef(false);
 const sourceId=useStore(s=>{
  if(!view.followTerminalId)return;
  const shell=s.views.find(v=>v.kind==='terminal'&&v.terminalId===view.followTerminalId&&v.connectionId===view.connectionId);
  return shell&&!isTerminalClosed(shell,s)?shell.terminalId:undefined;
 });
 const visible=useStore(s=>!!sourceId&&(s.active===view.id||s.terminalLayout?.kind==='grid'&&s.terminalLayout.cells.includes(view.id)));
 const [followError,setFollowError]=useState('');
 const [filter,setFilter]=useState(''),filterInput=useRef<HTMLInputElement>(null);
 const [filterOpen,setFilterOpen]=useState(false),toolbar=!!heading&&!compact;
 useEffect(()=>{if(filterOpen)filterInput.current?.focus();},[filterOpen]);
 const [page,setPage]=useState<FilePage>({path:'.',entries:[],truncated:false});
 const [path,setPath]=useState('.'),[busy,setBusy]=useState(false);
 const [operation,setOperation]=useState<{kind:'mkdir'}|{kind:'rename';file:FileEntry}|{kind:'chmod';paths:string[]}|null>(null),[name,setName]=useState('');
 const fail=useStore(s=>s.fail);
 const {external,openExternal,saveExternal,finishExternal}=useExternalEdits(view,setBatch,fail);
 const drop=useFileDrop(!busy||loaded.current&&location.current===page.path,value=>value.source==='local',async value=>{await pasteToRemote(value,view.connectionId,page.path);},async files=>{const destination=page.path;const grants=await window.hornet.fileDrag.dropped(files),batch:TransferBatch={};for(const grant of grants){if(batch.cancelled)break;await queueTransfer({connectionId:view.connectionId,direction:'upload',pathGrantId:grant.pathGrantId,remotePath:(destination==='/'?'':destination)+'/'+grant.name},batch);}},fail);
 const folders=!ftp&&!s3;
 const folderDownload=useFolderDownload(view.connectionId,page.path,fail);
 const selectable=(file:FileEntry)=>file.kind==='file'||(folders&&file.kind==='directory');
 const entries=filter?page.entries.filter(file=>file.name.toLocaleLowerCase().includes(filter.toLocaleLowerCase())):page.entries;
 const selection=new Set(selected),items=entries.filter(file=>selection.has(file.path));
 const chosen=items.length===1?items[0]:undefined;
 const identity=(s3?'AWS S3':ftp?(view.profile.ftpSecurity==='none'?'FTP':'FTPS'):'SFTP')+' · '+(s3?view.profile.host:view.profile.username+'@'+view.profile.host);
 const item=menu?.file,locked=busy||batch||!loaded.current;
 const ready=!locked&&items.length>0&&items.length===selected.length;
 const transferable=ready&&items.every(selectable);
 const canChmod=ready&&folders&&items.every(file=>file.kind==='file'||file.kind==='directory');
 const copy=!transferable?undefined:()=>{
  useFileClipboard.getState().set({source:'remote',connectionId:view.connectionId,files:items});
 };
 const paste=locked||!clipboard?undefined:async(destination=page.path)=>{
  setBatch(true);
  try{
   await pasteToRemote(clipboard,view.connectionId,destination,folders);
   if(alive.current&&location.current===page.path)await load(page.path);
  }catch(error){fail(error);}finally{setBatch(false);}
 };
 const menuItems:MenuItem[]=[];
 if(multiple)menuItems.push({label:'下载',shortcut:count,disabled:!transferable||!downloadTo,action:()=>void downloadBatch()});
 else if(item)menuItems.push(
  {label:item.kind==='directory'?'打开':'下载',disabled:!ready||!['file','directory'].includes(item.kind),action:()=>{if(item.kind==='directory')void load(item.path);else void download(item);}},
  ...(item.kind==='directory'&&folders?[{label:'下载目录',disabled:!ready,action:()=>void download(item)}]:[])
 );
 if(item)menuItems.push(
  {label:'编辑',disabled:!ready||multiple||item.kind!=='file'||ftp,action:()=>void edit(item)},
  {label:'打开方式',disabled:!ready||multiple||item.kind!=='file'||ftp,children:[
   ...(applications?.length?applications.map(application=>({label:application.name,literal:true,action:()=>void openExternal(item,application.id)})):[{label:applications===null?'正在读取…':applicationError?'无法读取系统关联应用':'未找到关联应用',disabled:true}]),
   {label:'用本地编辑器打开',separator:true,action:()=>void openExternal(item)}
  ]}
 );
 if(item||multiple)menuItems.push({label:'复制',shortcut:count,disabled:!copy,action:copy,separator:true});
 menuItems.push({label:'粘贴',disabled:!paste,action:()=>void paste?.(item?.kind==='directory'?item.path:page.path)});
 if(item)menuItems.push({label:'重命名',disabled:!ready||multiple||s3&&item.kind!=='file',action:()=>{setName(item.name);setOperation({kind:'rename',file:item});}});
 if(item||multiple)menuItems.push(
  {label:'权限',shortcut:count,disabled:!canChmod,action:()=>permissions(items)},
  {label:'删除',shortcut:count,disabled:!ready,action:()=>void remove(selected)}
 );
 if(!item)menuItems.push({label:'新建目录',separator:multiple,disabled:locked,action:()=>{setName('');setOperation({kind:'mkdir'});}},{label:'刷新',disabled:busy,action:()=>void load(page.path)});
 // A same-directory refresh keeps its resolved transfer destination. Only
 // navigation invalidates it while the next directory is being listed.
 async function load(path:string,quiet=false,valid=()=>true){
  const current=++request.current;
  location.current=path;if(path!==listedPath.current)onDirectory?.(null);setBusy(true);
  try{
   const p=await window.hornet.file.list(view.connectionId,path);
   if(current!==request.current||!valid())return;
   record('LIST '+p.path);
   const same=p.path===listedPath.current;
   loaded.current=true;location.current=listedPath.current=p.path;setPage(p);setPath(p.path);
   setSelected(old=>same?old.filter(path=>p.entries.some(entry=>entry.path===path)):[]);
   onDirectory?.(p.path);setFollowError('');
  }catch(e){
   if(current!==request.current||!valid())return;
   if(quiet)setFollowError(e instanceof Error?e.message:tr("无法跟随目录"));
   else {record(String(e),true);fail(e);}
  }finally{
   if(current===request.current){
    if(loaded.current&&location.current!==listedPath.current){location.current=listedPath.current;onDirectory?.(listedPath.current);}
    setBusy(false);
   }
  }
 }
 const initialDirectory=view.profile.session?.remoteDirectory??'.';
 useEffect(()=>{
  loaded.current=false;lastCwd.current=null;triedFallback.current=false;onDirectory?.(null);setSelected([]);listedPath.current='.';
  if(!view.followTerminalId)void load(initialDirectory);
  return()=>{request.current++;};
 },[view.connectionId]);
 // Only a change in the originating shell's cwd should override manual browsing.
 const canFollow=useEffectEvent(()=>!busy&&!batch&&!operation&&!menu&&!followTarget);
 const followCwd=useEffectEvent(async (cwd:string|null,valid:()=>boolean)=>{
  if(cwd&&cwd!==lastCwd.current){
   if(!loaded.current||cwd!==listedPath.current)await load(cwd,true,valid);
   if(!valid())return;
   lastCwd.current=cwd;
  }
  if(!loaded.current&&!triedFallback.current){
   triedFallback.current=true;
   await load(initialDirectory);
  }
 });
 useEffect(()=>{
  if(!view.followTerminalId)return;
  if(!sourceId){
   setFollowError('');
   if(!loaded.current)void load(initialDirectory);
   return;
  }
  if(!visible)return;
  let cancelled=false,timer:ReturnType<typeof setTimeout>;
  const poll=async()=>{
   try{
    if(!canFollow())return;
    const serial=request.current;
    const result=await window.hornet.terminal.cwd(sourceId).catch(()=>null);
    if(cancelled||serial!==request.current||!canFollow())return;
    await followCwd(result?.path??null,()=>!cancelled);
    if(!result?.path&&lastCwd.current===null)delay=Math.min(delay*2,15000);
    else delay=800;
   }finally{if(!cancelled)timer=setTimeout(poll,delay);}
  };
  let delay=800;
  void poll();
  return()=>{cancelled=true;clearTimeout(timer);};
 },[view.connectionId,view.followTerminalId,sourceId,visible]);
 useEffect(()=>{if(followTarget)void load(followTarget.path,true);else if(wasFollowing.current){request.current++;location.current=page.path;setPath(page.path);setBusy(false);setFollowError('');onDirectory?.(page.path);}wasFollowing.current=Boolean(followTarget);},[followTarget?.path,followTarget?.terminalId]);
 useEffect(()=>window.hornet.onEvent(event=>{if(event.type==='task.state'&&event.task.profileId===view.profile.profileId&&['succeeded','failed','conflict','cancelled','paused'].includes(event.task.state)){record(event.task.direction.toUpperCase()+' '+event.task.name+' · '+event.task.state+(event.task.error?' · '+event.task.error:''),event.task.state==='failed'||event.task.state==='conflict');if(event.task.direction==='upload'&&event.task.state==='succeeded'&&compact)void load(location.current);}}),[view.profile.profileId,view.id,compact]);
 useEffect(()=>{if(refreshKey)void load(location.current);},[refreshKey]);
 useEffect(()=>window.hornet.onEvent(event=>{
  if(event.type!=='file.saved'||event.connectionId!==view.connectionId)return;
  const parent=event.path.slice(0,event.path.lastIndexOf('/'))||'/';
  if(loaded.current&&location.current===parent&&listedPath.current===parent)void load(parent,true);
 }),[view.connectionId]);
 useEffect(()=>{setMenu(null);setOperation(null);},[page.path,view.connectionId]);
 async function downloadBatch(){
  if(!transferable||!downloadTo)return;
  setBatch(true);
  try{
   if(items.some(file=>file.kind==='directory'))await (downloadSelection??folderDownload.download)(items);
   else{
    const transferBatch:TransferBatch={};
    for(const file of items){if(transferBatch.cancelled)break;await downloadTo(file,transferBatch);}
   }
   setSelected([]);
  }catch(e){fail(e);}finally{setBatch(false);}
 }
 async function upload(){
  if(uploadSelected){await uploadSelected();return;}
  try{const grant=await window.hornet.file.choose('upload');if(!grant)return;
   const remote=(page.path==='/'?'':page.path)+'/'+grant.name;
   await queueTransfer({connectionId:view.connectionId,direction:'upload',pathGrantId:grant.pathGrantId,remotePath:remote});
  }catch(e){fail(e);}
 }
 async function download(file:FileEntry){try{if(file.kind==='directory'&&!downloadTo){if(folders)await folderDownload.download([file]);return;}if(downloadTo){await downloadTo(file);return;}const grant=await window.hornet.file.choose('download',file.name,true);if(grant)await queueTransfer({connectionId:view.connectionId,direction:'download',pathGrantId:grant.pathGrantId,remotePath:file.path});}catch(e){fail(e);}}
 function permissions(files:FileEntry[]){
  setName(files.length===1?(files[0].mode&0o777).toString(8).padStart(3,'0'):'');
  setOperation({kind:'chmod',paths:files.map(file=>file.path)});
 }
 async function applyBatch(paths:string[],apply:(path:string)=>Promise<void>){
  setBatch(true);
  try{
   await runFileBatch(paths,apply,async()=>{
    if(alive.current&&location.current===page.path)await load(page.path);
   });
  }catch(e){fail(e);}finally{setBatch(false);}
 }
 async function mutate(){
  if(batch)return;
  if(operation?.kind==='chmod'){
   if(!/^[0-7]{3}$/.test(name)){fail(new Error(tr("请输入三位八进制权限，例如 644。")));return;}
   setOperation(null);
   await applyBatch(operation.paths,async path=>{
    await window.hornet.file.chmod(view.connectionId,path,parseInt(name,8));
    record('CHMOD '+path+' '+name);
   });
   return;
  }
  if(!operation||!name||name==='.'||name==='..'||name.includes('/')||name.includes('\\')){fail(new Error(tr("请输入不包含目录分隔符的名称。")));return;}
  try{const target=(page.path==='/'?'':page.path)+'/'+name;
   if(operation.kind==='mkdir')await window.hornet.file.mkdir(view.connectionId,target);
   else await window.hornet.file.rename(view.connectionId,operation.file!.path,target);
   record(operation.kind.toUpperCase()+' '+target);setOperation(null);await load(page.path);
  }catch(e){fail(e);}
 }
 async function remove(paths:string[]){
  if(locked||!confirmRemoval(view.profile.name,paths))return;
  await applyBatch(paths,async path=>{
   await window.hornet.file.remove(view.connectionId,path);
   record('DELETE '+path);
  });
 }
 async function edit(file:FileEntry){
  if(ftp){fail(new Error(tr('FTP 不支持直接编辑，请使用“下载”。')));return;}
  const activateExisting=()=>{
   const state=useStore.getState(),existing=state.views.find(v=>v.kind==='editor'&&v.connectionId===view.connectionId&&v.path===file.path);
   if(existing)state.setActive(existing.id);
   return !!existing;
  };
  if(opening.current.has(file.path)||activateExisting())return;
  opening.current.add(file.path);
  let lease:Awaited<ReturnType<typeof window.hornet.connection.retain>>|undefined;
  try{
   lease=await window.hornet.connection.retain(view.connectionId);
   const data=await window.hornet.file.read(lease.connectionId,file.path);
   if(!alive.current||activateExisting())return;
   useStore.getState().addView({id:crypto.randomUUID(),kind:'editor',profile:view.profile,...lease,path:file.path,...data});
   lease=undefined;
  }catch(e){if(alive.current)fail(e);}finally{
   opening.current.delete(file.path);
   if(lease)await window.hornet.connection.release(lease.leaseId).catch(fail);
  }
 }
 useEffect(()=>{
  if(compact)return;
  useWorkspaceCommands.getState().publish(view.id,{
   copy,paste:paste?()=>void paste():undefined,
   refresh:busy?undefined:()=>void load(page.path),up:busy?undefined:()=>void load(page.path+'/..'),
   mkdir:busy?undefined:()=>{setName('');setOperation({kind:'mkdir'});},
   upload:locked?undefined:()=>void upload(),download:transferable&&downloadTo?()=>void downloadBatch():undefined,
   selectAll:locked?undefined:()=>setSelected(entries.filter(selectable).map(f=>f.path)),
   search:()=>{setFilterOpen(true);filterInput.current?.focus();},
   rename:!ready||!chosen?undefined:()=>{setName(chosen.name);setOperation({kind:'rename',file:chosen});},
   remove:ready?()=>void remove(selected):undefined,
   chmod:canChmod?()=>permissions(items):undefined
  });
 });
 useEffect(()=>()=>{if(!compact)useWorkspaceCommands.getState().remove(view.id);useFileJournal.getState().clear(view.id);},[view.id,compact]);
 return <div className={(compact?"files files-compact":"files")+drop.className} {...drop.handlers} onPointerDownCapture={()=>{if(!compact)useWorkspaceCommands.getState().focus(view.id,'remote');}} data-file-display={compact?'details':preferences.fileDisplay}>
  {external.map(session=><div className="filebar" key={session.id}><span title={session.localPath}>{session.name}{session.pending?' ●':''}</span><button disabled={session.saving} onClick={()=>void saveExternal(session)}>{session.direct?tr('保存到远端'):tr('上传编辑内容')}</button><button disabled={session.saving} onClick={()=>finishExternal(session.id)}>{tr('结束编辑')}</button></div>)}
  {toolbar&&<div className="file-panel-heading"><strong title={heading+' · '+identity}>{heading}</strong><span className="file-pane-meta" title={identity}>{busy?tr('正在读取…'):page.entries.length+tr(' 个条目')}{page.truncated?tr(' · 仅显示前10000项'):''}</span><div className="file-pane-actions">
   <FileToolButton icon="mkdir" label={tr('新建目录')} disabled={busy} onClick={()=>{setName('');setOperation({kind:'mkdir'});}}/>
   <FileToolButton icon="upload" label={tr('↑ 上传文件')} disabled={busy} onClick={()=>void upload()}/>
   {downloadTo&&<FileToolButton icon="download" label={tr('← 下载所选（')+selected.length+'）'} count={selected.length} className="primary" disabled={!transferable} onClick={()=>void downloadBatch()}/>}
   <DeleteSelectionButton count={selected.length} disabled={!ready} onClick={()=>void remove(selected)}/>
   {chosen?.kind==='file'&&<FileDragButton connectionId={view.connectionId} file={chosen} compact/>}
   <FileToolButton icon="filter" label={tr('筛选当前目录')} aria-expanded={filterOpen} aria-pressed={filterOpen} onClick={()=>{setFilterOpen(value=>!value);if(filterOpen)setFilter('');}}/>
  </div></div>}
  {!compact&&preferences.folderTree&&<DirectoryTree load={path=>window.hornet.file.list(view.connectionId,path)} navigate={path=>void load(path)} root={view.profile.session?.remoteDirectory??'/'}/>}
  {followError&&<div className="follow-status" role="alert">{followError}</div>}
  <p className="file-drag-hint">{tr(compact?'可拖入本地文件上传；下载到桌面请先点击“准备拖出”。':'可拖入本地文件上传；将远端文件拖到左侧下载。')}</p>
  <form className="filebar" onSubmit={e=>{e.preventDefault();void load(path);}}>
   {toolbar?<FileToolButton icon="up" label={tr('↑ 上级')} disabled={busy} onClick={()=>void load(page.path+'/..')}/>:<button type="button" onClick={()=>void load(page.path+'/..')}>{tr("↑ 上级")}</button>}
   <input aria-label={tr("远端路径")} value={path} onChange={e=>setPath(e.target.value)}/>
   {toolbar?<><FileToolButton icon="go" label={tr('转到')} type="submit" disabled={busy}/><FileToolButton icon="refresh" label={tr('刷新')} disabled={busy} onClick={()=>void load(page.path)}/></>:<><button disabled={busy}>{tr("转到")}</button><button type="button" onClick={()=>void load(page.path)}>{tr("刷新")}</button>
   <button type="button" onClick={()=>{setName('');setOperation({kind:'mkdir'});}}>{tr("新建目录")}</button>
   <button type="button" className="primary" onClick={()=>void upload()}>{tr("↑ 上传文件")}</button></>}
  </form>
  {!toolbar&&downloadTo&&<div className="file-batch"><button disabled={!transferable} onClick={()=>void downloadBatch()}>{tr("← 下载所选（")}{selected.length}）</button>{chosen?.kind==='file'&&<FileDragButton connectionId={view.connectionId} file={chosen}/>}</div>}
  {!toolbar&&<div className="file-summary"><span>{identity}</span><span>{busy?tr("正在读取…"):page.entries.length+tr(" 个条目")}{page.truncated?tr(" · 仅显示前10000项"):''}</span></div>}
  {(!toolbar||filterOpen)&&<input ref={filterInput} className="file-filter" aria-label={tr("筛选当前目录")} placeholder={tr("筛选当前目录…")} value={filter} onChange={e=>{setFilter(e.target.value);setSelected([]);}} onKeyDown={event=>{if(toolbar&&event.key==='Escape'){event.stopPropagation();setFilter('');setFilterOpen(false);}}}/>}
  <div className="table-scroll" tabIndex={0} onContextMenu={event=>{
   if(event.defaultPrevented)return;
   event.preventDefault();setMenu({x:event.clientX,y:event.clientY,anchor:event.currentTarget});
  }} onKeyDown={event=>{
   if(!compact&&ready&&isFileDelete(event)){void remove(selected);return;}
   if(event.defaultPrevented||!(event.key==='ContextMenu'||event.shiftKey&&event.key==='F10'))return;
   event.preventDefault();const rect=event.currentTarget.getBoundingClientRect();setMenu({x:rect.left+40,y:rect.top+40,anchor:event.currentTarget});
  }}><table><thead><tr>{downloadTo&&<th><input type="checkbox" disabled={locked} aria-label={tr("选择全部远端文件")} checked={entries.some(selectable)&&entries.filter(selectable).every(f=>selection.has(f.path))} onChange={e=>setSelected(e.target.checked?entries.filter(selectable).map(f=>f.path):[])}/></th>}<th>{tr("名称")}</th><th>{tr("大小")}</th><th>{tr("修改时间")}</th><th>{tr("权限")}</th><th>{tr("操作")}</th></tr></thead><tbody>
   {entries.map(file=><tr key={file.path} aria-selected={selection.has(file.path)} tabIndex={0} onClick={event=>{if(!compact&&!locked&&!(event.target as HTMLElement).closest('button,input'))setSelected(old=>event.ctrlKey||event.metaKey?old.includes(file.path)?old.filter(path=>path!==file.path):[...old,file.path]:[file.path]);}} onContextMenu={event=>{event.preventDefault();if(!selection.has(file.path))setSelected([file.path]);setMenu({file,x:event.clientX,y:event.clientY,anchor:event.currentTarget});}} onKeyDown={event=>{if(event.key==='ContextMenu'||event.shiftKey&&event.key==='F10'){event.preventDefault();if(!selection.has(file.path))setSelected([file.path]);const rect=event.currentTarget.getBoundingClientRect();setMenu({file,x:rect.left+40,y:rect.bottom,anchor:event.currentTarget});}}} draggable={selectable(file)} onDragStart={event=>{if((event.target as HTMLElement).closest('button,input')){event.preventDefault();return;}const files=selection.has(file.path)?items.filter(selectable):[file];startFileDrag(event,{source:'remote',connectionId:view.connectionId,files});}} onDragEnd={endFileDrag} onDoubleClick={event=>{
    if(busy||batch||(event.target as HTMLElement).closest('button,input'))return;
    if(file.kind==='directory')void load(file.path);
    else if(file.kind==='file')void edit(file);
   }}>
    {downloadTo&&<td>{selectable(file)&&<input type="checkbox" disabled={locked} aria-label={tr("选择远端文件 ")+file.name} checked={selection.has(file.path)} onChange={e=>setSelected(old=>e.target.checked?[...old,file.path]:old.filter(p=>p!==file.path))}/>}</td>}
    <td><span className={file.kind==='directory'?'folder-icon':'file-icon'}>{file.kind==='directory'?'▰':file.kind==='link'?'↗':'▤'}</span>{file.name}</td>
    <td>{file.kind==='directory'?'—':formatBytes(file.size)}</td><td>{file.modified?formatDate(file.modified):'—'}</td><td className="mono">{file.mode?(file.mode&0o777).toString(8):'—'}</td>
    <td className="file-row-actions">{!compact&&<button className="file-more-button" disabled={locked} aria-label={tr('文件操作')+' '+file.name} onClick={event=>{const rect=event.currentTarget.getBoundingClientRect();if(!selection.has(file.path))setSelected([file.path]);setMenu({file,x:rect.left,y:rect.bottom,anchor:event.currentTarget});}}>⋯</button>}{file.kind==='directory'?<><button onClick={()=>void load(file.path)}>{tr("打开")}</button>{folders&&<button onClick={()=>void download(file)}>{tr("下载目录")}</button>}</>:file.kind==='file'?<><button onClick={()=>void download(file)}>{tr("下载")}</button><FileDragButton connectionId={view.connectionId} file={file}/>{!ftp&&<button onClick={()=>void edit(file)}>{tr("编辑")}</button>}</>:<span className="muted">{file.kind==='link'?tr("符号链接"):tr("特殊文件")}</span>}{(!s3||file.kind==='file')&&<button onClick={()=>{setName(file.name);setOperation({kind:'rename',file});}}>{tr("重命名")}</button>}
     <button disabled={locked} onClick={()=>void remove(selection.has(file.path)?selected:[file.path])}>{tr("删除")}</button>
     {folders&&file.kind!=='link'&&<button disabled={locked||selection.has(file.path)&&!canChmod} onClick={()=>permissions(selection.has(file.path)?items:[file])}>{tr("权限")}</button>}
    </td>
   </tr>)}
  </tbody></table>{!busy&&!page.entries.length&&<div className="empty">{tr("此目录为空")}</div>}</div>
  <p className="footnote">{toolbar&&<span className="file-connection-identity">{identity}</span>}{ftp?tr("FTP 传输使用新文件名并校验内容；暂停后从头重传。服务器不保证并发重命名不覆盖，请勿并发修改同一目标。") : tr("双击文本文件直接编辑，按 Ctrl+S 保存到远端。右键可下载或选择打开方式。")}</p>
  {!compact&&preferences.fileLog&&<section className="file-operation-log" aria-label={tr('会话日志')}><h3>{tr('会话日志')}</h3><ol>{journal.map((entry,index)=><li key={index} className={entry.failed?'error':''}>{formatDate(entry.at)} · {entry.message}</li>)}</ol><button onClick={()=>useFileJournal.getState().clear(view.id)}>{tr('清空日志')}</button></section>}
  {folderDownload.dialog}
  {menu&&(!item||selection.has(item.path))&&<ContextMenu label="文件操作" items={menuItems} x={menu.x} y={menu.y} anchor={menu.anchor} dismiss={()=>setMenu(null)}/>}
  {operation&&<div className="modal-backdrop"><form className="modal" onSubmit={e=>{e.preventDefault();void mutate();}}><h2>{operation.kind==='chmod'?tr("修改权限"):operation.kind==='mkdir'?tr("新建远端目录"):tr("重命名")}</h2>
   {operation.kind==='chmod'&&<>
    {operation.paths.length>1&&<strong>{selectionCount(operation.paths.length)}</strong>}
    <p>{tr("三位八进制权限（000–777），会清除特殊权限位。路径在服务器端并发变化时无法保证原子性。")}</p>
   </>}
   <label>{operation.kind==='chmod'?tr("八进制权限"):tr("名称")}<input autoFocus required value={name} onChange={e=>setName(e.target.value)}/></label><div className="modal-actions"><button type="button" onClick={()=>setOperation(null)}>{tr("取消")}</button><button className="primary">{tr("确认")}</button></div></form></div>}
 </div>;
}
export function formatBytes(n:number){if(n<1024)return n+' B';if(n<1048576)return(n/1024).toFixed(1)+' KiB';if(n<1073741824)return(n/1048576).toFixed(1)+' MiB';return(n/1073741824).toFixed(2)+' GiB';}
export function EditorView({view}:{view:View}){
 const [crlf]=useState(()=>!!view.content?.includes('\r\n')&&!/(?<!\r)\n/.test(view.content));
 const [content,setContent]=useState(()=>(view.content??'').replace(/\r\n/g,'\n')),[hash,setHash]=useState(view.hash??''),[saved,setSaved]=useState(content),[busy,setBusy]=useState(false);
 const save=async()=>{
  if(busy||content===saved)return;
  setBusy(true);
  try{
   const result=await window.hornet.file.save(view.connectionId,view.path!,crlf?content.replace(/\n/g,'\r\n'):content,hash);
   setHash(result.hash);setSaved(content);
  }catch(e){useStore.getState().fail(e);}finally{setBusy(false);}
 };
 useEffect(()=>{const listener=(e:BeforeUnloadEvent)=>{if(content!==saved){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',listener);return()=>window.removeEventListener('beforeunload',listener);},[content,saved]);
 return <div className="editor"><div className="filebar"><span className="mono">{view.path}{content!==saved?' ●':''}</span><button className="primary" disabled={busy||content===saved} onClick={()=>void save()}>{tr("保存到远端")}</button></div>
 <textarea autoFocus aria-label={tr("远程文件编辑器")} spellCheck={false} value={content} onChange={e=>setContent(e.target.value)} onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();void save();}}}/>
 <p className="footnote">{tr("保存前检查内容版本；只在服务端支持原子替换时提交。与外部写入者之间仍可能存在竞争，请勿用于并发编辑同一文件。")}</p></div>;
}
