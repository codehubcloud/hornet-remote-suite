import { LocalFileBrowser } from './LocalFileBrowser';
import { ConnectionSidebar } from './ConnectionSidebar';
import { TerminalPasteDialog } from './TerminalPasteDialog';
import { TransferConflictHost } from './TransferConflictDialog';
import { DirectoryTransferHost } from './DirectoryTransferHost';
import type { ManagedKey } from '../../../packages/contracts/identities';
import { useWorkspacePreferences } from './workspace-preferences';
import { ProfileDialog } from './ProfileDialog';
import { CurrentSessionProperties } from './CurrentSessionProperties';
import { QuickCommandHost } from './QuickCommandWorkspace';
import { AutoReconnect } from './AutoReconnect';
import { t as tr } from './i18n';
import { challengeCopy } from './challenge-copy';
import { useAppearance } from './appearance';
import { useEffect,useRef,useState } from 'react';
import type { Profile,HornetEvent } from '../../../packages/contracts';
import type { UpdateInfo } from '../../../packages/contracts/help';
import { useStore,refreshProfiles,openView,closeTerminalView,isTerminalClosed,type View } from './store';
import { ConnectionTree,GroupDialog,groupPath,groupPaths,readGroups } from './ConnectionTree';
import { SessionCommands } from './SessionCommands';
import { SessionsDialog } from './SessionsDialog';
import { showStartupSessions } from './session-dialog-preferences';
import { UserGuideDialog } from './UserGuideDialog';
import { UserTour } from './UserTour';
import { acknowledgeUserGuide,showFirstRunGuide } from './user-guide-preferences';
import { TaskCenter } from './TaskCenter';
import { TerminalTitleMenu,showTerminalMenu } from './TerminalTitleMenu';
import { TerminalWorkspace } from './TerminalWorkspace';
import { layoutRects } from './terminal-layout';
import { WorkspaceGrid } from './WorkspaceGrid';
import { tabGroup } from './terminal-tabs';
import { TabStrip } from './TabStrip';
import { CredentialAccessDialog } from './CredentialAccessDialog';
import { ensureCredentialAccess } from './credential-access';
import { StartPage,SuiteWorkspace,suiteTools,type SuiteTool } from './SuiteWorkspace';
import { VncView } from './VncView';
import { FileWorkspace } from './FileWorkspace';
import { EditorView } from './FileView';
const fresh=():Profile=>({profileId:crypto.randomUUID(),name:'',host:'',port:22,username:'',group:'默认分组',authType:'password',revision:0});
export function App(){
 const workspacePreferences=useWorkspacePreferences(s=>s.value);
 useAppearance(s=>s.value.language);
 const [collapsed,setCollapsed]=useState(()=>{try{return localStorage.getItem('hornet.chrome.collapsed')==='true';}catch{return false;}});
 function toggleChrome(){setCollapsed(value=>{try{localStorage.setItem('hornet.chrome.collapsed',String(!value));}catch{}return !value;});}
 const [toolTabs,setToolTabs]=useState<SuiteTool[]>([]);
 function openTool(tool:SuiteTool){setToolTabs(tabs=>tabs.includes(tool)?tabs:[...tabs,tool]);useStore.getState().setActive(tool);}
 function closeTool(tool:SuiteTool){setToolTabs(tabs=>tabs.filter(t=>t!==tool));const state=useStore.getState();if(state.active===tool)state.setActive(state.workbenchOpen?'home':state.views.at(-1)?.id??state.blankTabs.at(-1)??toolTabs.find(id=>id!==tool)??'');}
 const [sessionsOpen,setSessionsOpen]=useState(showStartupSessions),[profilesLoading,setProfilesLoading]=useState(true);
 const [guide,setGuide]=useState<'startup'|'manual'|null>(()=>showFirstRunGuide()?'startup':null);
 const [autoUpdate,setAutoUpdate]=useState<UpdateInfo|null>(null),startupUpdateChecked=useRef(false);
 function closeGuide(){acknowledgeUserGuide();setGuide(null);}
 const [tourOpen,setTourOpen]=useState(false);
 function startTour(){acknowledgeUserGuide();setGuide(null);setTourOpen(true);}
 const [connectOnSave,setConnectOnSave]=useState(false);
 const [revealGroup,setRevealGroup]=useState('');
 const [extraGroups,setExtraGroups]=useState(readGroups),[groupParent,setGroupParent]=useState<string|null>(null);
 const [hostsHidden,setHostsHidden]=useState(false);
 const s=useStore();const [form,setForm]=useState<Profile|null>(null),[query,setQuery]=useState(''),[pending,setPending]=useState(false),[recent,setRecent]=useState<string[]>([]);
 useEffect(()=>{
  const stop=window.hornet.onEvent(event=>useStore.getState().event(event));
  void Promise.all([refreshProfiles().finally(()=>setProfilesLoading(false)),window.hornet.terminalLogs.list().then(s.setLogs),window.hornet.task.list().then(s.setTasks),window.hornet.capabilities().then(s.setCapabilities),window.hornet.layout.load().then(v=>setRecent(v.profileIds))]).catch(s.fail);
  void window.hornet.workbench.initial().then(initial=>{if(initial.secondary){setGuide(null);setSessionsOpen(false);}if(initial.view){const value=initial.view;useStore.getState().addView({...value.view,restored:{snapshot:value.snapshot,inputSeq:value.inputSeq}});}}).catch(s.fail);
  return stop;
 },[]);
 useEffect(()=>window.hornet.workbench.onClose(()=>{void (async()=>{for(const view of [...useStore.getState().views])if(!await close(view))return;await window.hornet.workbench.close();})().catch(s.fail);}),[]);
 useEffect(()=>{
  if(startupUpdateChecked.current||profilesLoading||guide||tourOpen||sessionsOpen||form||groupParent!==null||s.challenges.length)return;
  let live=true;
  const timer=window.setTimeout(()=>{
   void (async()=>{
    try{
     const key='hornet.update.last-check',now=Date.now();
     // Check on every launch so a recently checked older version cannot hide
     // a newly published release from the user.
     const update=await window.hornet.help.checkUpdates();
     if(!live)return;
     startupUpdateChecked.current=true;
     localStorage.setItem(key,String(now));
     if(!update.available)return;
     const notified='hornet.update.last-notified';
     // A deferred installer is still ready on the next application launch.
     if(!update.downloaded&&localStorage.getItem(notified)===update.latest)return;
     localStorage.setItem(notified,update.latest);setAutoUpdate(update);
    }catch{/* Automatic update checks stay quiet when offline. */}
   })();
  },1500);
  return()=>{live=false;window.clearTimeout(timer);};
 },[profilesLoading,guide,tourOpen,sessionsOpen,form,groupParent,s.challenges.length]);
 async function connect(p:Profile,kind:'terminal'|'files'){
  setPending(true);
  try{
   if(p.protocol==='rdp'){
    const status=await window.hornet.profiles.credentialStatus(p.profileId);
    if(status.saved){const {password}=await window.hornet.profiles.revealPassword(p.profileId,p.revision);await window.hornet.rdp.open({host:p.host,port:p.port,username:p.username,domain:p.session?.rdpDomain??'',password});openTool('tool:desktop');}
    else{openTool('tool:desktop');window.setTimeout(()=>window.dispatchEvent(new CustomEvent('hornet:rdp-prefill',{detail:{host:p.host,port:p.port,username:p.username,domain:p.session?.rdpDomain??''}})),0);}
    setRecent(ids=>[p.profileId,...ids.filter(id=>id!==p.profileId)].slice(0,20));return;
   }
   await openView(p,kind);setRecent(ids=>[p.profileId,...ids.filter(id=>id!==p.profileId)].slice(0,20));
  }catch(e){s.fail(e);}finally{setPending(false);}
 }
 async function close(v:View):Promise<boolean>{
  if(v.kind==='terminal'){try{return await closeTerminalView(v.id);}catch(e){s.fail(e);return false;}}
  if(v.desktop){try{await window.hornet.vnc.close(v.desktop.desktopId);s.removeView(v.id);return true;}catch(e){s.fail(e);return false;}}
  if(v.kind==='editor'&&!window.confirm(tr("关闭编辑器？请先保存未提交的更改。")))return false;
  try{for(const id of v.terminalIds??(v.terminalId?[v.terminalId]:[]))await window.hornet.terminal.close(id);if(v.leaseId)await window.hornet.connection.release(v.leaseId);s.removeView(v.id);
   await window.hornet.layout.save({profileIds:[...new Set(useStore.getState().views.filter(v=>!v.source).map(v=>v.profile.profileId))]});return true;
  }catch(e){s.fail(e);return false;}
 }
 async function remove(p:Profile){if(!window.confirm(tr("删除连接配置 ")+p.name+'？'))return;try{await window.hornet.profiles.delete(p.profileId,p.revision);await refreshProfiles();}catch(e){s.fail(e);}}
 async function deleteGroup(path:string){
  const belongs=(value:string)=>value===path||value.startsWith(path+'/');
  const members=s.profiles.filter(p=>belongs(groupPath(p.group)));
  if(!window.confirm(tr("删除分组“")+path+tr("”及其全部子分组？")+(members.length?tr("其中 ")+members.length+tr(" 个连接配置也将一并删除，无法撤销。"):tr("分组中没有连接。"))))return;
  try{
   await window.hornet.profiles.removeGroup(path,members.map(p=>({profileId:p.profileId,revision:p.revision})));
   const next=extraGroups.filter(p=>!belongs(p));
   // Keep ancestors even when their last child is removed.
   const parts=path.split('/');for(let i=1;i<parts.length;i++)next.push(parts.slice(0,i).join('/'));
   const remaining=[...new Set(next)];localStorage.setItem('hornet.connection.groups',JSON.stringify(remaining));setExtraGroups(remaining);setRevealGroup('');
   await refreshProfiles();
  }catch(e){s.fail(e);await refreshProfiles().catch(s.fail);}
 }
 const groups=groupPaths(s.profiles,extraGroups);
 const active=s.views.find(v=>v.id===s.active);

 const splitPanes=s.terminalLayout?layoutRects(s.terminalLayout).panes:null;
 const gridActive=s.terminalLayout?.kind==='grid'&&!!active&&!!splitPanes?.has(active.id);
 const hostsVisible=!hostsHidden;
 const splitActive=gridActive||(active?.kind==='terminal'&&!!splitPanes?.has(active.id)&&splitPanes.size>1);
 const firstGridPane=gridActive?splitPanes?.keys().next().value:undefined;
 // In split mode the same session tabs belong to their panes. Common workspace
 // tabs sit above the file browser, or in the first pane when it is hidden.
 function renderTabs(paneId?:string,common=true){return <TabStrip reorder={s.reorderView}>
  {common&&s.workbenchOpen&&<div className={s.active==='home'?'tab active':'tab'} data-workbench-tab="true"><button onClick={()=>s.setActive('home')}>{tr("◈ 工作台")}</button><button aria-label={tr("关闭 ")+tr("工作台")} onClick={()=>s.closeWorkbench(toolTabs.at(-1))}>×</button></div>}
  {s.views.filter(v=>paneId===undefined||gridActive&&v.id===paneId||!gridActive&&(v.kind==='terminal'?v.id===paneId||s.views.some(p=>p.id===paneId&&tabGroup(p)===tabGroup(v))||common&&!s.views.some(p=>splitPanes?.has(p.id)&&tabGroup(p)===tabGroup(v)):common)).map(v=><div className={s.active===v.id?'tab active':'tab'} key={v.id} data-tab-view-id={v.id} style={v.tabColor?{borderTopColor:v.tabColor,boxShadow:`inset 0 2px ${v.tabColor}`}:{}} onPointerDown={e=>{if(e.button===2&&v.kind==='terminal')showTerminalMenu(e,v.id);}} onContextMenu={e=>{if(v.kind==='terminal')showTerminalMenu(e,v.id);}}><button draggable aria-label={(v.kind==='terminal'?'>_':(v.kind==='files'||v.kind==='localFiles')?'▰':'▤')+' '+(v.title??v.profile.name)+' · '+(v.kind==='terminal'?tr("终端"):(v.kind==='files'||v.kind==='localFiles')?tr("文件"):v.kind==='vnc'?'VNC':v.path?.split('/').pop())} onClick={()=>s.setActive(v.id)}>{v.kind==='terminal'&&s.tabDisplay.status&&<span className={'tab-state-icon'+(isTerminalClosed(v,s)?' disconnected':'')} aria-hidden="true">{v.connectionAttempt?.state==='connecting'?'○ ':'● '}</span>}{v.kind==='terminal'&&s.tabDisplay.numbers&&<span className="tab-number" aria-hidden="true">{s.views.filter(p=>p.kind==='terminal').findIndex(p=>p.id===v.id)+1} </span>}{v.kind==='terminal'?'>_':v.kind==='files'?'▰':'▤'} {s.tabDisplay.title&&v.kind==='terminal'&&v.terminalTitle?v.terminalTitle:v.title??v.profile.name} · {v.kind==='terminal'?tr("终端"):v.kind==='files'?tr("文件"):v.kind==='vnc'?'VNC':v.path?.split('/').pop()}{v.kind==='terminal'&&isTerminalClosed(v,s)&&<span className="terminal-tab-disconnected"> · {tr('已断开')}</span>}</button><button aria-label={tr("关闭 ")+(v.title??v.profile.name)} disabled={!!v.locked} title={v.locked?tr("标签已锁定，请先解锁。"):undefined} onClick={()=>void close(v)}>{v.locked?'🔒':'×'}</button></div>)}
  {common&&s.blankTabs.map(id=><div key={id} className={'tab'+(s.active===id?' active':'')}><button onClick={()=>s.setActive(id)}>{tr('新选项卡')}</button><button aria-label={tr('关闭当前标签')} onClick={()=>s.closeBlankTab(id)}>×</button></div>)}
  {common&&toolTabs.map(tool=><div className={s.active===tool?'tab active':'tab'} key={tool}><button onClick={()=>s.setActive(tool)}>{tr(suiteTools.find(t=>t.id===tool)!.name)}</button><button aria-label={tr("关闭 ")+tr(suiteTools.find(t=>t.id===tool)!.name)} onClick={()=>closeTool(tool)}>×</button></div>)}
  {common&&<button aria-label={tr('新选项卡')} onClick={s.newTab}>＋</button>}
  {common&&<button className="chrome-toggle" onClick={toggleChrome} aria-expanded={!collapsed} title={collapsed?tr("展开工具栏"):tr("折叠工具栏")} aria-label={collapsed?tr("展开工具栏"):tr("折叠工具栏")}>{collapsed?'⌄':'⌃'}</button>}
 </TabStrip>;}
 return <div className={collapsed?"app-shell chrome-collapsed":"app-shell"}>
  <SessionCommands recent={recent} autoUpdate={autoUpdate} edit={p=>{setConnectOnSave(false);setForm(p);}} hostsVisible={hostsVisible} toggleHosts={()=>setHostsHidden(hidden=>!hidden)} openTool={openTool} toolTabs={toolTabs} closeTool={closeTool} create={fields=>{setConnectOnSave(Boolean(fields));setForm({...fresh(),...fields});}} connect={p=>void connect(p,'terminal')} close={close} hosts={()=>setSessionsOpen(true)} userGuide={()=>setGuide('manual')} userTour={startTour} toggleChrome={toggleChrome} collapsed={collapsed} pending={pending}/>
  <div className="app-body"><ConnectionSidebar visible={hostsVisible}>
   <div className="section-heading sidebar-heading"><span className="sidebar-heading-title">{tr("连接管理")}</span><button title={tr("新建分组")} aria-label={tr("新建分组")} onClick={()=>setGroupParent('')}>⊞</button><button title={tr("新建连接")} aria-label={tr("新建连接")} onClick={()=>setForm(fresh())}>＋</button></div>
   <input className="search" aria-label={tr("搜索主机")} placeholder={tr("搜索名称、主机或分组…")} value={query} onChange={e=>setQuery(e.target.value)}/>
   <ConnectionTree currentProfileId={active?.profile.profileId} revealGroup={revealGroup} profiles={s.profiles} groups={groups} query={query} pending={pending} onCreate={group=>setForm({...fresh(),group})} onGroup={setGroupParent} onDeleteGroup={path=>void deleteGroup(path)} onEdit={setForm} onClone={p=>setForm({...p,profileId:crypto.randomUUID(),revision:0,name:p.name+tr(" 副本")})} onRemove={p=>void remove(p)} onConnect={(p,kind)=>void connect(p,kind)}/>
   <div className="sidebar-bottom"><button onClick={()=>void window.hornet.profiles.import().then(refreshProfiles).catch(s.fail)}>{tr("导入配置")}</button><button onClick={()=>void window.hornet.profiles.export().catch(s.fail)}>{tr("导出配置")}</button></div>
  </ConnectionSidebar>
  <main className="workspace">
   {!splitActive&&renderTabs()}
   {s.error&&<div className="error-banner" role="alert"><span>{s.error}</span><button onClick={s.clearError}>{tr("关闭")}</button></div>}
   <div className={'content'+(gridActive?' workspace-grid-active':'')}>
    {(s.active==='home'||s.blankTabs.includes(s.active))&&<StartPage recent={recent} pending={pending} create={fields=>{setConnectOnSave(Boolean(fields));setForm({...fresh(),...fields});}} connect={(p,kind)=>void connect(p,kind)} openTool={openTool}/>}
    {toolTabs.map(tool=><div key={tool} className="tool-view" hidden={s.active!==tool}><SuiteWorkspace tool={tool}/></div>)}
    <section className="view terminal-session-workspace" data-view-id={active?.kind==='terminal'?active.id:undefined} style={{display:active?.kind==='terminal'||gridActive?'flex':'none'}}><TerminalWorkspace splitActive={splitActive} renderTabs={renderTabs}/></section>
    {s.views.filter(v=>v.kind!=='terminal').map(v=><section key={v.id} className={'view'+(gridActive?' grid-file-cell':'')} data-view-id={v.id} data-grid-index={gridActive&&s.terminalLayout?.kind==='grid'?s.terminalLayout.cells.indexOf(v.id):undefined} style={gridActive&&splitPanes?.has(v.id)?{display:'flex',left:splitPanes.get(v.id)!.x+'%',top:splitPanes.get(v.id)!.y+'%',width:splitPanes.get(v.id)!.width+'%',height:splitPanes.get(v.id)!.height+'%'}:{display:s.active===v.id?'flex':'none'}} onPointerDown={event=>{if(gridActive&&!(event.target as Element).closest('.tabs'))s.setActive(v.id);}} onFocusCapture={event=>{if(gridActive&&!(event.target as Element).closest('.tabs'))s.setActive(v.id);}}>{gridActive&&renderTabs(v.id,v.id===firstGridPane)}{v.kind!=='terminal'&&v.kind!=='localFiles'&&<div className="view-meta"><span>{v.profile.name} / {v.profile.host}</span><span>{s.connectionStates[v.connectionId]==='closed'?tr("已断开"):v.profile.session?.s3?'AWS S3 · HTTPS':v.profile.protocol==='ftp'?(v.profile.ftpSecurity==='none'?tr("FTP · 明文"):tr("FTPS · TLS 加密连接")):tr("SSH · 加密连接")}</span><button hidden={v.profile.protocol==='ftp'||!!v.profile.session?.s3} disabled={pending} onClick={()=>void connect(v.profile,v.kind==='files'?'terminal':'files')}>{v.kind==='files'?tr("打开终端"):tr("打开文件")}</button></div>}{v.kind==='localFiles'?<LocalFileBrowser view={v}/>:v.kind==='vnc'?<VncView view={v}/>:v.kind==='files'?<FileWorkspace view={v}/>:<EditorView view={v}/>}</section>)}
    {gridActive&&<WorkspaceGrid/>}
   </div>
   <TaskCenter activeId={s.active} quiet={!active}/>
  </main></div>
  <footer hidden={!workspacePreferences.statusBar} className={'statusbar'+(active?.kind==='terminal'?' has-session-properties':'')}><span className="workspace-status"><i className="status-dot"/>{tr("本地工作区")}</span>{active?.kind==='terminal'?<CurrentSessionProperties edit={p=>{setConnectOnSave(false);setForm(p);}}/>:<><span>{active?(active.profile.username?active.profile.username+'@':'')+active.profile.host:tr("核心功能不依赖云账号")}</span><span>SSH / SFTP / FTP / FTPS / Telnet · Windows</span></>}</footer>
  <TerminalTitleMenu/>
  <TransferConflictHost/>
  <DirectoryTransferHost/>
  {guide&&<UserGuideDialog firstRun={guide==='startup'} close={closeGuide} tour={startTour}/>}
  {tourOpen&&<UserTour close={()=>setTourOpen(false)} manual={()=>{setTourOpen(false);setGuide('manual');}}/>}
  <QuickCommandHost/><AutoReconnect/><CredentialAccessDialog/><TerminalPasteDialog/>
  {sessionsOpen&&!guide&&!tourOpen&&<SessionsDialog profiles={s.profiles} groups={groups} pending={pending} loading={profilesLoading} suspended={Boolean(form)||groupParent!==null||Boolean(s.challenges[0])} error={s.error} close={()=>setSessionsOpen(false)} create={group=>{setConnectOnSave(false);setForm({...fresh(),group});}} edit={p=>{setConnectOnSave(false);setForm(p);}} clone={p=>{setConnectOnSave(false);setForm({...p,profileId:crypto.randomUUID(),revision:0,name:p.name+tr(' 副本')});}} remove={p=>void remove(p)} connect={p=>{setSessionsOpen(false);void connect(p,'terminal');}} newGroup={setGroupParent} refresh={()=>refreshProfiles().catch(s.fail)}/>}
  {form&&<ProfileDialog groups={groups} profile={form} connectOnSave={connectOnSave} saved={(p,shouldConnect)=>{if(shouldConnect)void connect(p,'terminal');}} close={()=>{setForm(null);setConnectOnSave(false);}}/>}
  {groupParent!==null&&<GroupDialog parent={groupParent} groups={groups} close={()=>setGroupParent(null)} save={path=>{const next=[...extraGroups,path];try{localStorage.setItem('hornet.connection.groups',JSON.stringify(next));setExtraGroups(next);setRevealGroup(path);setGroupParent(null);setQuery('');}catch(e){s.fail(e);}}}/>}
  {s.challenges[0]&&<ChallengeDialog key={s.challenges[0].challengeId} challenge={s.challenges[0]}/>}
 </div>;
}
function ChallengeDialog({challenge:c}:{challenge:Extract<HornetEvent,{type:'challenge'}>}){
 const copy=challengeCopy(c);
 const [keys,setKeys]=useState<ManagedKey[]>([]),[keyId,setKeyId]=useState('');
 useEffect(()=>{if(c.kind==='privateKey')void window.hornet.keys.list().then(setKeys).catch(useStore.getState().fail);},[c.challengeId]);
 const [secret,setSecret]=useState(''),[remember,setRemember]=useState(false),[busy,setBusy]=useState(false);
 async function respond(value:string){setBusy(true);try{if(c.kind==='trust')await window.hornet.auth.trust(c.challengeId,value==='accept'?'accept':'reject');else{if(remember&&c.kind==='password')await ensureCredentialAccess();await window.hornet.auth.respond(c.challengeId,value,remember);}setSecret('');}catch(e){useStore.getState().fail(e);}finally{setBusy(false);}}
 return <div className="modal-backdrop"><form className="modal" onSubmit={e=>{e.preventDefault();void respond(secret);}}><div className="modal-heading"><h2>{copy.title}</h2><button type="button" aria-label={tr("取消认证")} onClick={()=>void window.hornet.auth.cancel(c.challengeId).catch(useStore.getState().fail)}>×</button></div><pre className="challenge-info">{copy.message}</pre>
  {c.kind==='trust'?<div className="modal-actions"><button type="button" disabled={busy} onClick={()=>void respond('reject')}>{tr("拒绝连接")}</button><button type="button" className="primary" disabled={busy} onClick={()=>void respond('accept')}>{tr("已核对，信任此主机")}</button></div>:c.kind==='privateKey'?<><label>{tr('用户密钥')}<select value={keyId} onChange={e=>setKeyId(e.target.value)}><option value="">—</option>{keys.map(key=><option key={key.id} value={key.id}>{key.name}</option>)}</select></label><button type="button" disabled={!keyId||busy} onClick={()=>{setBusy(true);void window.hornet.keys.use(c.challengeId,keyId).catch(useStore.getState().fail).finally(()=>setBusy(false));}}>{tr('使用所选密钥')}</button><button type="button" className="primary" onClick={()=>void window.hornet.auth.chooseKey(c.challengeId).catch(useStore.getState().fail)}>{tr("选择本地私钥文件")}</button></>:<>
   <label>{c.kind==='passphrase'?tr("口令（可留空）"):tr("认证信息")}<input aria-label={tr("认证信息")} autoFocus type={c.echo?'text':'password'} value={secret} onChange={e=>setSecret(e.target.value)} autoComplete="off"/></label>
   {c.kind==='password'&&<label className="checkbox"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/>{tr("认证成功后保存到系统保护的凭据库")}</label>}
   <div className="modal-actions"><button className="primary" disabled={busy}>{tr("继续连接")}</button></div>
  </>}
 </form></div>;
}
