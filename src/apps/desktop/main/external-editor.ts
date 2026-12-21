import { createHash,randomUUID } from 'node:crypto';
import { watch,type FSWatcher } from 'node:fs';
import { mkdir,realpath,lstat,open,writeFile,unlink,rmdir } from 'node:fs/promises';
import { basename,dirname,join,posix } from 'node:path';
import { treeName } from '../../../services/file/tree';
import { checkEditorSize,editorText } from '../../../services/file/editor-text';
import { AppError } from '../../../packages/core/errors';
import { remoteTextLimit,type ExternalEdit,type TaskSnapshot } from '../../../packages/contracts';
import type { PathGrants } from '../../../packages/security/path-grants';
import type { TransferContext } from '../../../services/file/tree-transfers';
interface Backend {call<T>(method:string,payload?:unknown,context?:TransferContext):Promise<T>}
interface Session {
 owner:number;connectionId:string;leaseId:string;remotePath:string;localPath:string;
 hash?:string;notified?:string;watcher?:FSWatcher;timer?:NodeJS.Timeout;saving?:Promise<void>;
}
async function snapshot(path:string){
 const before=await lstat(path);
 if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||await realpath(path)!==path)throw new AppError('FILE_CONFLICT','编辑文件已被替换或不再是普通文件。');
 checkEditorSize(before.size);
 const handle=await open(path,'r');
 try{
  const stat=await handle.stat();
  if(!stat.isFile()||stat.dev!==before.dev||stat.ino!==before.ino||stat.size!==before.size)throw new AppError('FILE_CONFLICT','编辑文件正在变化，请稍后重试。');
  const data=Buffer.alloc(stat.size);
  let offset=0;
  while(offset<data.length){
   const {bytesRead}=await handle.read(data,offset,data.length-offset,offset);
   if(!bytesRead)break;
   offset+=bytesRead;
  }
  const after=await handle.stat();
  if(offset!==data.length||after.size!==stat.size||after.mtimeMs!==stat.mtimeMs)throw new AppError('FILE_CONFLICT','编辑文件正在变化，请稍后重试。');
  return {data,hash:createHash('sha256').update(data).digest('hex')};
 }finally{await handle.close();}
}
export class ExternalEditor {
 private sessions=new Map<string,Session>();
 constructor(private directory:string,private backend:Backend,private grants:PathGrants,private tasks:Map<string,TaskSnapshot>,private choose:(owner:number)=>Promise<string|undefined>,private launch:(editor:string,file:string)=>Promise<void>,private alive:(owner:number)=>boolean=()=>true,private changed?:(owner:number,id:string)=>void){}
 // Watch the directory: many editors save by renaming a new file over the old one.
 private monitor(id:string,session:Session){
  if(!this.changed)return;
  const name=basename(session.localPath);
  const schedule=()=>{
   clearTimeout(session.timer);
   session.timer=setTimeout(async()=>{
    if(this.sessions.get(id)!==session||!this.alive(session.owner))return;
    if(session.saving){schedule();return;}
    try{
     const info=await lstat(session.localPath);
     if(!info.isFile()||info.isSymbolicLink())return;
     const version=session.hash&&info.size<=remoteTextLimit?(await snapshot(session.localPath)).hash:`${info.size}:${info.mtimeMs}`;
     if(this.sessions.get(id)!==session||version===session.notified)return;
     session.notified=version;
     if(version!==session.hash)this.changed?.(session.owner,id);
    }catch{/* Save-as or a locked file: the manual save action remains available. */}
   },600);
   session.timer.unref();
  };
  session.watcher=watch(dirname(session.localPath),{persistent:false},(_,file)=>{if(!file||file===name)schedule();});
  session.watcher.on('error',()=>session.watcher?.close());
  schedule();
 }
 async open(owner:number,connectionId:string,remotePath:string,application?:string):Promise<ExternalEdit|null>{
  const editor=application??await this.choose(owner);if(!editor||!this.alive(owner))return null;
  const cached=[...this.sessions].find(([,session])=>session.owner===owner&&session.connectionId===connectionId&&session.remotePath===remotePath);
  if(cached){
   let missing=false;try{const info=await lstat(cached[1].localPath);if(!info.isFile()||info.isSymbolicLink())throw new Error('Local edit copy is no longer a regular file.');}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')missing=true;else throw error;}
   if(!missing){await this.launch(editor,cached[1].localPath);return {id:cached[0],localPath:cached[1].localPath,direct:!!cached[1].hash};}
   await this.close(owner,cached[0]);
  }
  const name=posix.basename(remotePath);treeName(name,process.platform==='win32');
  const id=cached?.[0]??randomUUID(),directory=join(this.directory,id);
  await mkdir(directory,{recursive:true,mode:0o700});
  const parent=await realpath(directory),localPath=join(parent,name);
  const lease=await this.backend.call<{connectionId:string;leaseId:string}>('connection.retain',{connectionId});
  const session:Session={owner,connectionId,leaseId:lease.leaseId,remotePath,localPath};
  try{
   try{
    const text=await this.backend.call<{content:string;hash:string}>('file.read',{connectionId,path:remotePath});
    await writeFile(localPath,text.content,{flag:'wx',mode:0o600});
    session.hash=session.notified=text.hash;
   }catch(error){
    // Only an explicit external application may request a non-text working copy.
    if(!(error instanceof AppError)||!['FILE_BINARY','FILE_ENCODING','FILE_LIMIT','CAPABILITY_UNAVAILABLE'].includes(error.code))throw error;
    const grant=await this.grants.create('local-user',localPath,'download');
    const task=await this.backend.call<TaskSnapshot>('transfer.start',{connectionId,direction:'download',pathGrantId:grant.id,remotePath,idempotencyKey:randomUUID()},{localPath,localParent:parent});
    for(;;){if(!this.alive(owner))throw new Error('Window closed.');const state=this.tasks.get(task.taskId)??task;if(state.state==='succeeded')break;if(['failed','conflict','cancelled','paused'].includes(state.state))throw new Error(state.error??'File download did not complete.');await new Promise(resolve=>setTimeout(resolve,100));}
   }
   if(!this.alive(owner))throw new Error('Window closed.');
   if(!session.hash){
    const info=await lstat(localPath);
    session.notified=`${info.size}:${info.mtimeMs}`;
   }
   await this.launch(editor,localPath);
   if(!this.alive(owner))throw new Error('Window closed.');
   // A slow native menu can outlive the first save. Check the baseline on return.
   this.monitor(id,session);
   this.sessions.set(id,session);
   return {id,localPath,direct:!!session.hash};
  }catch(error){await this.dispose(session).catch(()=>{});throw error;}
 }
 async save(owner:number,id:string){
  const session=this.sessions.get(id);
  if(!session||session.owner!==owner||!session.hash)throw new AppError('IPC005','外部编辑会话已失效。');
  const {connectionId,remotePath:path,hash:expectedHash}=session;
  if(session.saving)throw new AppError('FILE_CONFLICT','正在保存，请稍后重试。');
  session.saving=(async()=>{
   const {data,hash}=await snapshot(session.localPath);
   if(hash===expectedHash)return;
   const content=editorText(data);
   if(this.sessions.get(id)!==session||!this.alive(owner))throw new AppError('IPC005','外部编辑会话已失效。');
   const saved=await this.backend.call<{hash:string}>('file.save',{connectionId,path,content,expectedHash});
   session.hash=session.notified=saved.hash;
  })();
  try{await session.saving;return {connectionId,path};}finally{session.saving=undefined;}
 }
 async upload(owner:number,id:string){const session=this.sessions.get(id);if(!session||session.owner!==owner||session.hash)throw new Error('External edit session expired.');const grant=await this.grants.create('local-user',session.localPath,'upload');return {connectionId:session.connectionId,remotePath:session.remotePath,pathGrantId:grant.id};}
 async close(owner:number,id:string){
  const session=this.sessions.get(id);if(!session||session.owner!==owner)return;
  this.sessions.delete(id);
  await this.dispose(session);
 }
 private async dispose(session:Session){
  clearTimeout(session.timer);session.watcher?.close();
  await session.saving?.catch(()=>{});
  // Keep unsaved or locked working copies for recovery.
  try{
   if(session.hash&&(await snapshot(session.localPath)).hash===session.hash)await unlink(session.localPath);
   await rmdir(dirname(session.localPath));
  }catch{/* Never remove other files an editor may have created. */}
  await this.backend.call('connection.release',{leaseId:session.leaseId});
 }
 async closeOwner(owner:number){await Promise.allSettled([...this.sessions].filter(([,session])=>session.owner===owner).map(([id])=>this.close(owner,id)));}
}
