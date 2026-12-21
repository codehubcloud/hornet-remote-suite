import { queueTransfer,type TransferBatch } from './transfer-queue';
import { queueDirectoryTransfer } from './DirectoryTransferHost';
import type { LocalDirectory } from '../../../packages/contracts/local-files';
import type { FileClipboard } from './file-clipboard';
import { t as tr } from './i18n';
// A clipboard selection comes from one listing, so a mixed selection can
// share one directory preview and one conflict policy.
function selectedTree({files}:Extract<FileClipboard,{source:'remote'}>){
 if(!files.some(file=>file.kind==='directory'))return;
 const path=files[0].path;
 return {parent:path.slice(0,path.lastIndexOf('/'))||'/',names:files.map(file=>file.name)};
}
export async function pasteToLocal(clipboard:FileClipboard,directory:Pick<LocalDirectory,'rootId'|'path'>){
 if(clipboard.source==='local'){for(const path of clipboard.paths)await window.hornet.localFiles.copy(clipboard.rootId,path,directory.rootId,directory.path);return;}
 const tree=selectedTree(clipboard);
 if(tree){
  await queueDirectoryTransfer({connectionId:clipboard.connectionId,rootId:directory.rootId,localPath:directory.path,remotePath:tree.parent,direction:'download',names:tree.names,policy:'skip'});
  return;
 }
 const batch:TransferBatch={};
 for(const file of clipboard.files){
  if(batch.cancelled)break;
  const grant=await window.hornet.localFiles.grant(directory.rootId,directory.path,'download',file.name,true);
  await queueTransfer({connectionId:clipboard.connectionId,direction:'download',pathGrantId:grant.pathGrantId,remotePath:file.path},batch);
 }
}
export async function pasteToRemote(clipboard:FileClipboard,connectionId:string,destination:string,folders=true){
 const target=(name:string)=>(destination==='/'?'':destination)+'/'+name;
 if(clipboard.source==='remote'){
  const sourceConnectionId=clipboard.connectionId,tree=selectedTree(clipboard);
  if(tree){
   if(!folders)throw new Error(tr('请选择普通文件。'));
   await queueDirectoryTransfer({sourceConnectionId,sourcePath:tree.parent,connectionId,remotePath:destination,direction:'upload',names:tree.names,policy:'skip'});
   return;
  }
  const batch:TransferBatch={};
  for(const file of clipboard.files){
   if(batch.cancelled)break;
   await queueTransfer({sourceConnectionId,sourcePath:file.path,connectionId,direction:'upload',remotePath:target(file.name)},batch);
  }
  return;
 }
 if(!clipboard.paths.length)return;
 const parent=clipboard.paths[0].split(/[\\/]/).slice(0,-1).join('/');
 const page=await window.hornet.localFiles.list(clipboard.rootId,parent);
 const entries=new Map(page.entries.map(entry=>[entry.path,entry]));
 const selected=clipboard.paths.map(path=>{
  const entry=entries.get(path);
  if(!entry)throw new Error(tr('源文件已不存在。'));
  if(entry.kind!=='file'&&!(folders&&entry.kind==='directory'))throw new Error(tr('请选择普通文件。'));
  return entry;
 });
 if(selected.some(entry=>entry.kind==='directory')){
  await queueDirectoryTransfer({connectionId,rootId:clipboard.rootId,localPath:parent,remotePath:destination,direction:'upload',names:selected.map(entry=>entry.name),policy:'skip'});
  return;
 }
 const batch:TransferBatch={};
 for(const entry of selected){
  if(batch.cancelled)break;
  const grant=await window.hornet.localFiles.grant(clipboard.rootId,entry.path,'upload');
  await queueTransfer({connectionId,direction:'upload',pathGrantId:grant.pathGrantId,remotePath:target(entry.name)},batch);
 }
}
