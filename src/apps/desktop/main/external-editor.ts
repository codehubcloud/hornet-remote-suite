import { randomUUID } from 'node:crypto';
import { mkdir,realpath,lstat } from 'node:fs/promises';
import { join,posix } from 'node:path';
import { treeName } from '../../../services/file/tree';
import type { TaskSnapshot } from '../../../packages/contracts';
import type { PathGrants } from '../../../packages/security/path-grants';
import type { TransferContext } from '../../../services/file/tree-transfers';
interface Backend {call<T>(method:string,payload?:unknown,context?:TransferContext):Promise<T>}
export class ExternalEditor {
 private sessions=new Map<string,{owner:number;connectionId:string;leaseId:string;remotePath:string;localPath:string}>();
 constructor(private directory:string,private backend:Backend,private grants:PathGrants,private tasks:Map<string,TaskSnapshot>,private choose:(owner:number)=>Promise<string|undefined>,private launch:(editor:string,file:string)=>Promise<void>,private alive:(owner:number)=>boolean=()=>true){}
 async open(owner:number,connectionId:string,remotePath:string,application?:string){
  const editor=application??await this.choose(owner);if(!editor||!this.alive(owner))return null;
  const cached=[...this.sessions].find(([,session])=>session.owner===owner&&session.connectionId===connectionId&&session.remotePath===remotePath);
  if(cached){
   let missing=false;try{const info=await lstat(cached[1].localPath);if(!info.isFile()||info.isSymbolicLink())throw new Error('Local edit copy is no longer a regular file.');}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')missing=true;else throw error;}
   if(!missing){await this.launch(editor,cached[1].localPath);return {id:cached[0],localPath:cached[1].localPath};}
   await this.close(owner,cached[0]);
  }
  const name=posix.basename(remotePath);treeName(name,process.platform==='win32');
  const id=cached?.[0]??randomUUID(),directory=join(this.directory,id);
  await mkdir(directory,{recursive:true,mode:0o700});
  const parent=await realpath(directory),localPath=join(parent,name);
  const lease=await this.backend.call<{connectionId:string;leaseId:string}>('connection.retain',{connectionId});
  try{
   const grant=await this.grants.create('local-user',localPath,'download');
   const task=await this.backend.call<TaskSnapshot>('transfer.start',{connectionId,direction:'download',pathGrantId:grant.id,remotePath,idempotencyKey:randomUUID()},{localPath,localParent:parent});
   for(;;){if(!this.alive(owner))throw new Error('Window closed.');const state=this.tasks.get(task.taskId)??task;if(state.state==='succeeded')break;if(['failed','conflict','cancelled','paused'].includes(state.state))throw new Error(state.error??'File download did not complete.');await new Promise(resolve=>setTimeout(resolve,100));}
   await this.launch(editor,localPath);
   if(!this.alive(owner))throw new Error('Window closed.');
   this.sessions.set(id,{owner,connectionId,leaseId:lease.leaseId,remotePath,localPath});return {id,localPath};
  }catch(error){await this.backend.call('connection.release',{leaseId:lease.leaseId}).catch(()=>{});throw error;}
 }
 async upload(owner:number,id:string){const session=this.sessions.get(id);if(!session||session.owner!==owner)throw new Error('External edit session expired.');const grant=await this.grants.create('local-user',session.localPath,'upload');return {connectionId:session.connectionId,remotePath:session.remotePath,pathGrantId:grant.id};}
 async close(owner:number,id:string){const session=this.sessions.get(id);if(!session||session.owner!==owner)return;this.sessions.delete(id);await this.backend.call('connection.release',{leaseId:session.leaseId});}
 async closeOwner(owner:number){await Promise.allSettled([...this.sessions].filter(([,session])=>session.owner===owner).map(([id])=>this.close(owner,id)));}
}
