import type { TerminalDisconnect } from '../../../packages/contracts/terminal-disconnect';
import { localTerminalSchema,serialTerminalSchema,type DeviceTerminal, type LocalTerminalConfig, type SerialTerminalConfig } from '../../../packages/contracts/device-terminal';
import { tileTerminals,gridTerminals,placeGridTerminal,type SplitTree } from './terminal-layout';
import { tabGroup,selectTab,removeTab,createTabGroup,moveTab,reorderTabs } from './terminal-tabs';
import type { TerminalLog } from '../../../packages/contracts/terminal-log';
import { create } from 'zustand';
import { useBroadcast } from './broadcast';
import { t as tr } from './i18n';
import { unlockSavedCredentials } from './credential-access';
import type { HornetApi,Profile,TaskSnapshot,Capability,HornetEvent } from '../../../packages/contracts';
declare global {interface Window {hornet:HornetApi}}
export interface View {
 followTerminalId?:string;
 restored?:{snapshot:string;inputSeq:number};
 connectionAttempt?:{state:'connecting'|'failed';error?:string};
 autoReconnectPaused?:boolean;
 tabGroupId?:string;locked?:boolean;tabColor?:string;terminalTitle?:string;
 source?:'local'|'serial'|'mosh';
 title?:string;id:string;kind:'terminal'|'files'|'localFiles'|'editor'|'vnc';profile:Profile;connectionId:string;leaseId?:string;
 desktop?: { desktopId: string; url: string; token: string };
 terminalIds?:string[];terminalId?:string;generation:number;path?:string;content?:string;hash?:string;
}
interface State {
 workbenchOpen:boolean;closeWorkbench(fallback?:string):void;
 binaryTerminals:Record<string,boolean>;
 blankTabs:string[];blankGroups:Record<string,string>;newTab():void;closeBlankTab(id:string):void;
 tabDisplay:{numbers:boolean;title:boolean;status:boolean};setTabDisplay(key:'numbers'|'title'|'status',value:boolean):void;
 updateTerminal(id:string,patch:Pick<View,'locked'|'tabColor'|'terminalTitle'>):void;
 createTabGroup(id:string,axis:'horizontal'|'vertical'):void;moveTab(id:string,groupId:string):void;
 reorderView(id:string,targetId:string,placement:'before'|'after'):void;
 terminalDisconnects:Record<string,TerminalDisconnect>;connectionDisconnects:Record<string,TerminalDisconnect & {generation:number}>;
 closedTerminals:Record<string,boolean>;reconnecting:Record<string,boolean>;
 replaceView(id:string,view:View):void;setReconnecting(id:string,value:boolean):void;
 logs:TerminalLog[];setLogs(logs:TerminalLog[]):void;
 terminalLayout:SplitTree|null;terminalMenu:{viewId:string;x:number;y:number;anchor?:HTMLElement}|null;
 setTerminalLayout(layout:SplitTree|null):void;tileTerminals(axis:'horizontal'|'vertical'|'grid'):void;placeGridTerminal(id:string,index:number):void;renameTerminal(id:string,title:string):void;setTerminalMenu(menu:{viewId:string;x:number;y:number;anchor?:HTMLElement}|null):void;
 profiles:Profile[];tasks:TaskSnapshot[];capabilities:Capability[];views:View[];active:string;
 error:string;challenges:Extract<HornetEvent,{type:'challenge'}>[];connectionStates:Record<string,string>;
 setProfiles(profiles:Profile[]):void;setTasks(tasks:TaskSnapshot[]):void;setCapabilities(capabilities:Capability[]):void;
 setTerminalIds(id:string,ids:string[]):void;addView(view:View):void;removeView(id:string):void;setActive(id:string):void;fail(e:unknown):void;
 event(event:HornetEvent):void;clearError():void;
}
export const useStore=create<State>((set)=>({
 workbenchOpen:true,closeWorkbench:fallback=>set(s=>{const active=s.active==='home'?(s.views.at(-1)?.id??s.blankTabs.at(-1)??fallback??''):s.active;return {workbenchOpen:false,active,terminalLayout:selectTab(s.views,s.terminalLayout,active)};}),
 binaryTerminals:{},
 blankTabs:[],blankGroups:{},newTab:()=>set(s=>{const id='blank-'+crypto.randomUUID(),view=s.views.find(v=>v.id===s.active&&v.kind==='terminal');return {blankTabs:[...s.blankTabs,id],blankGroups:{...s.blankGroups,[id]:view?tabGroup(view):s.blankGroups[s.active]??'main'},active:id};}),closeBlankTab:id=>set(s=>{const blankGroups={...s.blankGroups},blankTabs=s.blankTabs.filter(tab=>tab!==id);delete blankGroups[id];return {blankTabs,blankGroups,active:s.active===id?(s.workbenchOpen?'home':s.views.at(-1)?.id??blankTabs.at(-1)??''):s.active};}),
 tabDisplay:readTabDisplay(),setTabDisplay:(key,value)=>set(s=>{const tabDisplay={...s.tabDisplay,[key]:value};try{localStorage.setItem('hornet.tabs.display',JSON.stringify(tabDisplay));}catch{}return {tabDisplay};}),
 updateTerminal:(id,patch)=>set(s=>({views:s.views.map(v=>v.id===id?{...v,...patch}:v)})),
 createTabGroup:(id,axis)=>set(s=>createTabGroup(s.views,s.terminalLayout,id,axis)),moveTab:(id,groupId)=>set(s=>({...moveTab(s.views,s.terminalLayout,id,groupId),active:id})),
 reorderView:(id,targetId,placement)=>set(s=>({views:reorderTabs(s.views,id,targetId,placement)})),
 terminalDisconnects:{},connectionDisconnects:{},closedTerminals:{},reconnecting:{},
 replaceView:(id,view)=>set(s=>({views:s.views.map(v=>v.id===id?view:v)})),
 setReconnecting:(id,value)=>set(s=>({reconnecting:{...s.reconnecting,[id]:value}})),
 logs:[],setLogs:logs=>set({logs}),terminalLayout:null,terminalMenu:null,
 setTerminalLayout:terminalLayout=>set(s=>({terminalLayout,...(!terminalLayout?{views:s.views.map(v=>({...v,tabGroupId:undefined}))}:{})})),
 tileTerminals:axis=>set(s=>{const ids=s.views.filter(v=>axis==='grid'||v.kind==='terminal').map(v=>v.id);return {views:s.views.map(v=>v.kind==='terminal'?{...v,tabGroupId:v.id}:v),terminalLayout:axis==='grid'?gridTerminals(ids):tileTerminals(ids,axis)};}),
 placeGridTerminal:(id,index)=>set(s=>s.terminalLayout?.kind==='grid'&&s.terminalLayout.cells.includes(id)?{terminalLayout:placeGridTerminal(s.terminalLayout,id,index),active:id}:{}),
 renameTerminal:(id,title)=>set(s=>({views:s.views.map(v=>v.id===id&&v.kind==='terminal'?{...v,title}:v)})),
 setTerminalMenu:terminalMenu=>set({terminalMenu}),
 profiles:[],tasks:[],capabilities:[],views:[],active:'home',error:'',challenges:[],connectionStates:{},
 setProfiles:profiles=>set(s=>({profiles,views:s.views.map(v=>{const p=profiles.find(p=>p.profileId===v.profile.profileId);return p?{...v,profile:{...v.profile,name:p.name,description:p.description,session:p.session,revision:p.revision,remoteSystem:p.remoteSystem}}:v;})})),setTasks:tasks=>set({tasks}),setCapabilities:capabilities=>set({capabilities}),
 setTerminalIds:(id,ids)=>set(s=>({views:s.views.map(v=>v.id===id?{...v,terminalIds:ids}:v)})),
 addView:view=>set(s=>{const current=s.views.find(v=>v.id===s.active&&v.kind==='terminal'),grid=s.terminalLayout?.kind==='grid'?s.terminalLayout:null,next={...view,tabGroupId:grid&&view.kind==='terminal'?view.id:view.tabGroupId??current?.tabGroupId??s.blankGroups[s.active]};const views=[...s.views,next],blankGroups={...s.blankGroups};delete blankGroups[s.active];return {views,blankGroups,blankTabs:s.blankTabs.filter(id=>id!==s.active),terminalLayout:grid?gridTerminals([...grid.cells.filter((id):id is string=>id!==null),view.id],grid):selectTab(views,s.terminalLayout,next.id),active:view.id};}),
 removeView:id=>set(s=>{const view=s.views.find(v=>v.id===id),remaining=s.views.filter(v=>v.id!==id),next=view&&remaining.find(v=>v.kind==='terminal'&&tabGroup(v)===tabGroup(view));return {views:remaining,terminalLayout:removeTab(s.views,s.terminalLayout,id),active:s.active===id?(next?.id??(s.terminalLayout?.kind==='grid'?remaining[0]?.id:remaining.find(v=>v.kind==='terminal')?.id)??(s.workbenchOpen?'home':remaining.at(-1)?.id??s.blankTabs.at(-1)??'')):s.active};}),
 setActive:active=>set(s=>({active,...(active==='home'?{workbenchOpen:true}:{}),terminalLayout:selectTab(s.views,s.terminalLayout,active)})),fail:e=>set({error:e instanceof Error?e.message:String(e)}),clearError:()=>set({error:''}),
 event:event=>set(s=>{
  if(event.type==='profile.system')return {profiles:s.profiles.map(p=>p.profileId===event.profileId?{...p,remoteSystem:event.system}:p),views:s.views.map(v=>v.profile.profileId===event.profileId?{...v,profile:{...v.profile,remoteSystem:event.system}}:v)};
  if(event.type==='terminal.binary')return {binaryTerminals:{...s.binaryTerminals,[event.terminalId]:event.active}};
  if(event.type==='terminal.closed'){
   const view=s.views.find(v=>v.terminalId===event.terminalId);
   if(view&&event.generation!==undefined&&view.generation!==event.generation)return {};
   useBroadcast.getState().remove(event.terminalId);
   const connection=view?s.connectionDisconnects[view.connectionId]:undefined;
   const disconnect=s.terminalDisconnects[event.terminalId]??event.disconnect??(connection?.generation===view?.generation?connection:undefined)??{reason:view?.autoReconnectPaused?'user':'exit',at:Date.now()};
   return {closedTerminals:{...s.closedTerminals,[event.terminalId]:true},terminalDisconnects:{...s.terminalDisconnects,[event.terminalId]:disconnect}};
  }
  if(event.type==='challenge')return {challenges:[...s.challenges,event]};
  if(event.type==='challenge.closed')return {challenges:s.challenges.filter(c=>c.challengeId!==event.challengeId)};
  if(event.type==='terminal.log')return {logs:[event.log,...s.logs.filter(l=>l.id!==event.log.id)],error:event.log.state==='failed'?(event.log.error??'终端日志写入失败。'):s.error};
  if(event.type==='task.removed')return {tasks:s.tasks.filter(task=>!event.taskIds.includes(task.taskId))};
  if(event.type==='task.state'){const existing=s.tasks.find(task=>task.taskId===event.task.taskId);if(existing&&existing.revision>event.task.revision)return {};return {tasks:existing?s.tasks.map(task=>task.taskId===event.task.taskId?event.task:task):[event.task,...s.tasks]};}
  if(event.type==='connection.state'){
   const closedTerminals={...s.closedTerminals},terminalDisconnects={...s.terminalDisconnects},connectionDisconnects={...s.connectionDisconnects};
   if(event.state==='closed'||event.state==='failed')connectionDisconnects[event.connectionId]??={...event.disconnect??{reason:event.error?'error':'remote',at:Date.now(),error:event.error},generation:event.generation};
   if(event.state==='closed'||event.state==='failed')for(const view of s.views)if(view.connectionId===event.connectionId&&view.generation===event.generation&&view.terminalId){closedTerminals[view.terminalId]=true;terminalDisconnects[view.terminalId]??=connectionDisconnects[event.connectionId];useBroadcast.getState().remove(view.terminalId);}
   return {connectionStates:{...s.connectionStates,[event.connectionId]:event.state},closedTerminals,terminalDisconnects,connectionDisconnects};
  }
  if(event.type==='service.error')return {error:event.message};
  return {};
 })
}));
function readTabDisplay(){try{const value=JSON.parse(localStorage.getItem('hornet.tabs.display')??'{}');return {numbers:value.numbers!==false,title:value.title===true,status:value.status!==false};}catch{return {numbers:true,title:false,status:true};}}
export async function refreshProfiles(){useStore.getState().setProfiles(await window.hornet.profiles.list());}
export function isTerminalClosed(view:View,state:Pick<State,'closedTerminals'|'connectionStates'>){return view.connectionAttempt?.state==='failed'||!!state.closedTerminals[view.terminalId??'']||['closed','failed'].includes(state.connectionStates[view.connectionId]);}
export async function openView(profile:Profile,kind:'terminal'|'files',source?:View){
 if(profile.protocol==='ftp')kind='files';
 if(profile.session?.s3)kind='files';
 if(profile.protocol==='telnet'||profile.protocol==='rlogin'||profile.session?.mosh)kind='terminal';
 if(kind==='terminal'){
  const id=crypto.randomUUID();
  useStore.getState().addView({id,kind,profile,connectionId:id,generation:0,connectionAttempt:{state:'connecting'}});
  await connectTerminalView(id,profile);
 }else{
  // A file tab owns its own lease, but follows only the shell that opened it.
  const terminal=source?.kind==='terminal'&&source.terminalId&&source.profile.profileId===profile.profileId&&
   hasRemoteFiles(source)&&!isTerminalClosed(source,useStore.getState())?source:undefined;
  const view=await createRemoteView(profile,kind,{connectionId:terminal?.connectionId});
  useStore.getState().addView({...view,followTerminalId:terminal?.terminalId});
 }
 await window.hornet.layout.save({profileIds:[...new Set(useStore.getState().views.filter(v=>!v.source).map(v=>v.profile.profileId))],activeProfileId:profile.profileId}).catch(useStore.getState().fail);
}
async function connectTerminalView(id:string,profile:Profile){
 const state=useStore.getState(),old=state.views.find(v=>v.id===id);if(!old)return;
 state.clearError();
 state.setReconnecting(id,true);state.replaceView(id,{...old,profile,connectionAttempt:{state:'connecting'}});
 try{
  const next=await createRemoteView(profile,'terminal');
  const current=useStore.getState().views.find(v=>v.id===id);
  if(!current){await releaseTerminalView(next);return;}
  useStore.getState().replaceView(id,{...next,id,title:current.title,tabGroupId:current.tabGroupId,locked:current.locked,tabColor:current.tabColor});
 }catch(error){
  const current=useStore.getState().views.find(v=>v.id===id);
  if(!current)return;
  useStore.getState().replaceView(id,{...current,connectionAttempt:{state:'failed',error:error instanceof Error?error.message:String(error)}});
  throw error;
 }finally{useStore.getState().setReconnecting(id,false);}
}
async function createRemoteView(profile:Profile,kind:'terminal'|'files',options:{fresh?:boolean;connectionId?:string}={}):Promise<View>{
 const api=window.hornet;if(api.credentialStore&&!['local','serial'].includes(profile.protocol??''))await unlockSavedCredentials(profile);
 if(profile.session?.mosh){
  if(kind!=='terminal')throw new Error('Mosh sessions do not provide remote files.');
  const device=await api.mosh.open(profile.profileId,profile.session?.terminal?.cols??120,profile.session?.terminal?.rows??36);
  return {id:crypto.randomUUID(),kind,profile,...device,terminalIds:[device.terminalId]};
 }
 if(profile.protocol==='local'){
  if(kind!=='terminal')throw new Error('LOCAL does not provide remote files.');
  const config=localTerminalSchema.parse(profile.session?.device&&'shell' in profile.session.device?profile.session.device:await defaultLocalConfig());
  const device=await api.localTerminal.open(config);return {id:crypto.randomUUID(),kind,profile,...device,terminalIds:[device.terminalId]};
 }
 if(profile.protocol==='serial'){
  if(kind!=='terminal')throw new Error('SERIAL does not provide remote files.');
  const config=serialTerminalSchema.parse({...profile.session?.device&&'path' in profile.session.device?profile.session.device:{path:profile.host,baudRate:115200,dataBits:8,stopBits:1,parity:'none',flowControl:'none',newline:'cr',localEcho:false,cols:120,rows:36},encoding:profile.encoding});
  const device=await api.serialTerminal.open(config);return {id:crypto.randomUUID(),kind,profile,...device,terminalIds:[device.terminalId]};
 }
 if(profile.protocol==='telnet'){
  if(kind!=='terminal')throw new Error('Telnet 不支持文件传输，请使用 SSH 配置。');
  const session=await api.telnet.open(profile.profileId,profile.session?.terminal?.cols??120,profile.session?.terminal?.rows??36);
  return {id:crypto.randomUUID(),kind,profile,...session,terminalIds:[session.terminalId]};
 }
 if(profile.protocol==='rlogin'){
  if(kind!=='terminal')throw new Error('RLOGIN 不支持文件传输，只能打开终端。');
  const session=await api.rlogin.open(profile.profileId,profile.session?.terminal?.cols??120,profile.session?.terminal?.rows??36);
  return {id:crypto.randomUUID(),kind,profile,...session,terminalIds:[session.terminalId]};
 }
 const lease=options.connectionId?await api.connection.retain(options.connectionId):await api.connection.open(profile.profileId,kind,options.fresh);
 try{
  if(kind==='terminal'){
   const terminal=await api.terminal.create(lease.connectionId,profile.session?.terminal?.cols??120,profile.session?.terminal?.rows??36,true);
   // Keep the view lease for its SFTP sidebar, independent of the shell lease.
   return {id:crypto.randomUUID(),kind,profile,...lease,...terminal,terminalIds:[terminal.terminalId],generation:lease.generation};
  }else return {id:crypto.randomUUID(),kind,profile,...lease};
 }catch(e){await api.connection.release(lease.leaseId);throw e;}
}

async function releaseTerminalView(view:View){
 for(const id of view.terminalIds??(view.terminalId?[view.terminalId]:[]))await window.hornet.terminal.close(id);
 if(view.leaseId)await window.hornet.connection.release(view.leaseId);
}
function confirmTerminalAction(view:View,close:boolean){
 if(!view.terminalId||view.connectionAttempt||isTerminalClosed(view,useStore.getState()))return true;
 const host=view.profile.host.replace(/[\x00-\x1f\x7f]/g,''),address=view.source==='local'?view.profile.name:view.profile.port>0?(host.includes(':')?'['+host+']':host)+':'+view.profile.port:host;
 return window.confirm(tr(close?'您已连接到 {address}。\n您要断开并关闭这个标签吗？':'您已连接到 {address}。\n您要断开这个会话吗？',{address}));
}
export async function closeTerminalView(id:string):Promise<boolean>{
 const view=useStore.getState().views.find(v=>v.id===id&&v.kind==='terminal');if(!view||view.locked)return true;
 if(!confirmTerminalAction(view,true))return false;
 await releaseTerminalView(view);useStore.getState().removeView(id);
 await window.hornet.layout.save({profileIds:[...new Set(useStore.getState().views.filter(v=>!v.source).map(v=>v.profile.profileId))]});
 return true;
}
export async function closeTerminalTabs(ids:string[]){for(const id of ids)if(!await closeTerminalView(id))return false;return true;}
export async function duplicateTerminal(id:string,channel=false){
 const s=useStore.getState(),view=s.views.find(v=>v.id===id&&v.kind==='terminal');if(!view)return;
 if(view.source==='local'){const config=view.profile.session?.device&&'shell' in view.profile.session.device?view.profile.session.device:{...await defaultLocalConfig(),cwd:view.profile.host};addDeviceView(await window.hornet.localTerminal.open(config),tabGroup(view));return;}
 if(view.source)return;
 if(channel&&(view.profile.protocol&&view.profile.protocol!=='ssh'||isTerminalClosed(view,s)))return;
 const next=await createRemoteView(view.profile,'terminal',channel?{connectionId:view.connectionId}:{fresh:true});
 useStore.getState().addView({...next,tabGroupId:tabGroup(view)});
}
export async function newTerminalGroup(id:string,axis:'horizontal'|'vertical'){
 const s=useStore.getState(),view=s.views.find(v=>v.id===id&&v.kind==='terminal');if(!view)return;
 if(s.views.some(v=>v.kind==='terminal'&&v.id!==id&&tabGroup(v)===tabGroup(view))){s.createTabGroup(id,axis);return;}
 const session=await window.hornet.localTerminal.open(await defaultLocalConfig());
 addDeviceView(session,tabGroup(view));const next=useStore.getState().views.find(v=>v.terminalId===session.terminalId);
 if(next)useStore.getState().createTabGroup(next.id,axis);
}
export async function reconnectView(id:string){
 const initial=useStore.getState(),old=initial.views.find(v=>v.id===id);
 if(!old||old.kind!=='terminal'||old.source||initial.reconnecting[id])return;
 if(old.connectionAttempt){await connectTerminalView(id,initial.profiles.find(p=>p.profileId===old.profile.profileId)??old.profile);return;}
 initial.setReconnecting(id,true);
 let next:View|undefined;
 try{
  const profile=initial.profiles.find(p=>p.profileId===old.profile.profileId)??old.profile;
  next=await createRemoteView(profile,'terminal');
  // The user may close the tab while authentication is pending.
  if(useStore.getState().views.find(v=>v.id===id)?.terminalId!==old.terminalId){await releaseTerminalView(next);next=undefined;return;}
  await releaseTerminalView(old);
  useStore.getState().replaceView(id,{...next,id,title:old.title,tabGroupId:old.tabGroupId,locked:old.locked,tabColor:old.tabColor});next=undefined;
 }finally{if(next)await releaseTerminalView(next).catch(useStore.getState().fail);useStore.getState().setReconnecting(id,false);}
}

export async function disconnectView(id:string){
 const s=useStore.getState(),view=s.views.find(v=>v.id===id);if(!view?.terminalId)return;
 if(!confirmTerminalAction(view,false))return;
 s.replaceView(id,{...view,autoReconnectPaused:true});
 try{await window.hornet.terminal.close(view.terminalId);}catch(error){const current=useStore.getState().views.find(v=>v.id===id);if(current?.terminalId===view.terminalId)useStore.getState().replaceView(id,{...current,autoReconnectPaused:view.autoReconnectPaused});throw error;}
}

export const hasRemoteFiles=(view:View)=>!view.connectionAttempt&&!view.source&&!view.profile.session?.mosh&&((view.profile.protocol??'ssh')==='ssh'||view.profile.protocol==='ftp');
async function defaultLocalConfig():Promise<LocalTerminalConfig>{
 const [shell]=await window.hornet.localTerminal.shells();
 if(!shell)throw new Error(tr('未找到可用的本地 Shell。'));
 return {shell:shell.id,cols:120,rows:36};
}
export function addDeviceView(session:DeviceTerminal,tabGroupId?:string){
 const profile:Profile={profileId:session.connectionId,name:session.name,host:session.address,port:0,username:'',group:'',authType:'password',revision:0,...(session.localConfig?{session:{device:session.localConfig}}:{})};
 useStore.getState().addView({id:crypto.randomUUID(),kind:'terminal',profile,...session,tabGroupId,terminalIds:[session.terminalId]});
}
