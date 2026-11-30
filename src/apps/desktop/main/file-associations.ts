import {spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,posix,resolve,dirname,basename} from 'node:path';
import {randomUUID} from 'node:crypto';
import {treeName} from '../../../services/file/tree';
import {AppError} from '../../../packages/core/errors';
export interface AssociatedApplication {id:string;name:string}
export class FileAssociations {
 private bindings=new Map<string,{owner:number;key:string;application:string}>();
 private pending=new Map<string,symbol>();
 constructor(private run:(operation:'list'|'open',path:string,application?:string)=>Promise<{apps?:AssociatedApplication[];completed?:boolean}>=runAssociatedApps){}
 async list(owner:number,key:string,name:string){
  name=posix.basename(name);treeName(name,process.platform==='win32');
  const query=owner+'|'+key,token=Symbol();this.pending.set(query,token);
  const directory=await mkdtemp(join(tmpdir(),'hornet-associations-'));
  try{const path=join(directory,name);await writeFile(path,'',{mode:0o600});const result=await this.run('list',path);
   if(this.pending.get(query)!==token)return [];
   for(const [id,b]of this.bindings)if(b.owner===owner&&b.key===key)this.bindings.delete(id);
   const seen=new Set<string>();return (result.apps??[]).filter(app=>typeof app.id==='string'&&typeof app.name==='string'&&app.id.length>0&&app.name.length>0&&app.id.length<=4096&&app.name.length<=512&&!seen.has(app.id)&&!!seen.add(app.id)).slice(0,256).map(app=>{const id=randomUUID();this.bindings.set(id,{owner,key,application:app.id});return {id,name:app.name};});
  }finally{if(this.pending.get(query)===token)this.pending.delete(query);if(dirname(resolve(directory))===resolve(tmpdir())&&basename(directory).startsWith('hornet-associations-'))await rm(directory,{recursive:true,force:true});}
 }
 validate(owner:number,key:string,id:string){const b=this.bindings.get(id);if(!b||b.owner!==owner||b.key!==key)throw new AppError('OPEN_WITH','应用关联已变化，请重新打开菜单。');return id;}
 async launch(id:string,path:string){const b=this.bindings.get(id);if(!b)throw new AppError('OPEN_WITH','应用关联已变化，请重新打开菜单。');const result=await this.run('open',path,b.application);if(!result.completed)throw new AppError('OPEN_WITH','无法使用所选应用打开文件。');}
 closeOwner(owner:number){for(const[id,b]of this.bindings)if(b.owner===owner)this.bindings.delete(id);for(const key of this.pending.keys())if(key.startsWith(owner+'|'))this.pending.delete(key);}
}
export async function runAssociatedApps(operation:'list'|'open',path:string,application?:string):Promise<{apps?:AssociatedApplication[];completed?:boolean}>{
 const directory=__dirname.replace(/app\.asar(?=[\\/])/,'app.asar.unpacked');
 return new Promise((resolve,reject)=>{
  const windows=process.platform==='win32',child=spawn(join(directory,windows?'NativeHost.exe':'AssociatedApps'),windows?[]:[operation,path,...(application?[application]:[])],{stdio:['pipe','pipe','pipe'],windowsHide:true,shell:false});
  let output='',error='';const timer=setTimeout(()=>{child.kill();reject(new AppError('OPEN_WITH','系统关联应用查询或打开超时。'));},30000);
  child.stdout.on('data',data=>{output+=data;if(output.length>1_000_000)child.kill();});child.stderr.on('data',data=>{if(error.length<4096)error+=data;});
  child.once('error',()=>{clearTimeout(timer);reject(new AppError('OPEN_WITH','无法读取系统关联应用。'));});
  child.once('close',code=>{clearTimeout(timer);try{if(code!==0)throw Error(error);resolve(JSON.parse(output));}catch{reject(new AppError('OPEN_WITH','无法读取或启动系统关联应用。'));}});
  child.stdin.on('error',()=>{});child.stdin.end(windows?JSON.stringify({op:operation==='list'?'associatedApps':'associatedOpen',path,application})+'\n':undefined);
 });
}
