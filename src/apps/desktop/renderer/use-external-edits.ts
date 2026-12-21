import { useEffect,useRef } from 'react';
import { create } from 'zustand';
import type { ExternalEdit,FileEntry } from '../../../packages/contracts';
import type { View } from './store';
import { t as tr } from './i18n';
import { queueTransfer } from './transfer-queue';

// The file pane and terminal sidebar can share the same editing session.
type Session=ExternalEdit&{name:string;path:string;owners:string[];pending?:boolean;saving?:boolean};
const useSessions=create<Session[]>(()=>[]);
function patch(id:string,value:Partial<Session>){
 useSessions.setState(all=>all.map(s=>s.id===id?{...s,...value}:s),true);
}

export function useExternalEdits(view:View,setBatch:(value:boolean)=>void,fail:(error:unknown)=>void){
 const alive=useRef(true);
 const external=useSessions().filter(s=>s.owners.includes(view.id));
 async function openExternal(file:FileEntry,applicationId?:string){
  try{
   setBatch(true);
   const next=await window.hornet.file.openExternal(view.connectionId,file.path,applicationId);
   if(!next)return;
   const previous=useSessions.getState().find(s=>s.id===next.id);
   if(!alive.current){if(!previous)await window.hornet.file.externalClose(next.id);return;}
   const owners=[view.id,...(previous?.owners??[]).filter(id=>id!==view.id)];
   const session={...previous,...next,name:file.name,path:file.path,owners};
   useSessions.setState(all=>[...all.filter(s=>s.id!==next.id),session],true);
  }catch(e){if(alive.current)fail(e);}finally{if(alive.current)setBatch(false);}
 }
 function finishExternal(id:string){
  const session=useSessions.getState().find(s=>s.id===id);
  if(!session)return;
  const owners=session.owners.filter(owner=>owner!==view.id);
  if(owners.length){patch(id,{owners});return;}
  useSessions.setState(all=>all.filter(s=>s.id!==id),true);
  void window.hornet.file.externalClose(id).catch(fail);
 }
 async function saveExternal({id,direct,saving}:Session){
  if(saving)return;
  patch(id,{saving:true,pending:false});
  try{
   if(direct)await window.hornet.file.externalSave(id);
   else await queueTransfer({...await window.hornet.file.externalUpload(id),direction:'upload'});
  }catch(e){patch(id,{pending:true});fail(e);}finally{patch(id,{saving:false});}
 }
 useEffect(()=>{
  alive.current=true;
  const unsubscribe=window.hornet.onEvent(event=>{
   if(event.type!=='file.externalChanged')return;
   const session=useSessions.getState().find(s=>s.id===event.id);
   if(!session||session.owners[0]!==view.id)return;
   patch(session.id,{pending:true});
   if(window.confirm(tr('检测到本地编辑器已保存，是否将修改写回远端？')+'\n'+view.profile.name+' · '+session.path))void saveExternal(session);
  });
  return()=>{
   alive.current=false;unsubscribe();
   for(const session of useSessions.getState())if(session.owners.includes(view.id))finishExternal(session.id);
  };
 },[view.id]);
 return {external,openExternal,saveExternal,finishExternal};
}
