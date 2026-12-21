import {useEffect,useRef,useState} from 'react';
import type {FileEntry} from '../../../packages/contracts';
import type {TreePreview,TreeRequest,SyncPolicy} from '../../../packages/contracts/file-tree';
import {TreeTransferDialog} from './TreeTransferDialog';
export function useFolderDownload(connectionId:string,remotePath:string,fail:(error:unknown)=>void){
 const [preview,setPreview]=useState<TreePreview|null>(null),[busy,setBusy]=useState(false);
 const state=useRef<{request:Extract<TreeRequest,{rootId:string}>;plan?:TreePreview}|null>(null),generation=useRef(0),working=useRef(false);
 async function close(){generation.current++;const value=state.current;state.current=null;setPreview(null);if(value){if(value.plan)await window.hornet.treeTransfer.discard(value.plan.planId).catch(()=>{});await window.hornet.localFiles.release(value.request.rootId).catch(()=>{});}}
 useEffect(()=>()=>{generation.current++;const value=state.current;state.current=null;if(value){if(value.plan)void window.hornet.treeTransfer.discard(value.plan.planId).catch(()=>{});void window.hornet.localFiles.release(value.request.rootId).catch(()=>{});}},[connectionId]);
 async function compare(policy?:SyncPolicy){const value=state.current;if(!value)return;const current=generation.current;const next=await window.hornet.treeTransfer.preview({...value.request,...(policy?{policy}:{})});if(current!==generation.current){await window.hornet.treeTransfer.discard(next.planId);return;}if(value.plan)await window.hornet.treeTransfer.discard(value.plan.planId);value.plan=next;setPreview(next);}
 async function download(files:FileEntry[]){if(working.current)return;working.current=true;setBusy(true);const current=generation.current;try{const local=await window.hornet.localFiles.choose();if(!local)return;if(current!==generation.current){await window.hornet.localFiles.release(local.rootId);return;}state.current={request:{connectionId,rootId:local.rootId,localPath:local.path,remotePath,direction:'download',names:files.map(file=>file.name),policy:'skip'}};await compare();}catch(error){await close();fail(error);}finally{working.current=false;setBusy(false);}}
 async function run(action:()=>Promise<void>){if(working.current)return;working.current=true;setBusy(true);try{await action();}catch(error){fail(error);}finally{working.current=false;setBusy(false);}}
 return {download,dialog:preview&&<TreeTransferDialog preview={preview} busy={busy} close={()=>{if(!busy)void close();}} recompare={policy=>void run(()=>compare(policy))} execute={()=>void run(async()=>{const value=state.current;if(!value?.plan)return;const result=await window.hornet.treeTransfer.execute(value.plan.planId);await close();if(result.error)throw Error(result.error);})}/>};
}
