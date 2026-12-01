import {Readable} from 'node:stream';
import type {SFTPWrapper} from 'ssh2';
import {AppError} from '../../packages/core/errors';

type Reader=Pick<SFTPWrapper,'open'|'read'|'close'>;
interface Options {size:number;start?:number;end?:number;signal?:AbortSignal;concurrency?:number;idleTimeoutMs?:number}
interface Block {buffer:Buffer;length:number;filled:number;ready:boolean}
// Keep a bounded SFTP request window, emit in file order, and honour the
// Readable backpressure. Only this reader's handle is closed on cancellation.
class SftpRead extends Readable {
 private handle?:Buffer;private opening=false;private demand=false;private draining=false;private pending=0;
 private blocks=new Map<number,Block>();private position:number;private next:number;private limit:number;
 private timer?:ReturnType<typeof setTimeout>;private readonly concurrency:number;
 private readonly cancel=()=>this.destroy(new AppError('IPC006','任务已停止。'));
 constructor(private sftp:Reader,private path:string,private options:Options){
  super({highWaterMark:512*1024});this.position=this.next=options.start??0;this.limit=Math.min(options.size,options.end===undefined?options.size:options.end+1);this.concurrency=options.concurrency??16;
  if(!Number.isSafeInteger(options.size)||options.size<0||!Number.isSafeInteger(this.position)||this.position<0||!Number.isSafeInteger(this.limit)||this.limit<0||!Number.isInteger(this.concurrency)||this.concurrency<1||this.concurrency>32)throw new AppError('IPC002','文件读取范围无效。');
  options.signal?.addEventListener('abort',this.cancel,{once:true});
 }
 private touch(){clearTimeout(this.timer);this.timer=setTimeout(()=>this.destroy(new AppError('SSH004','文件读取长时间没有收到数据，请检查连接后恢复任务。')),this.options.idleTimeoutMs??60000);}
 _read(){
  this.demand=true;if(this.options.signal?.aborted){this.cancel();return;}
  if(this.position>=this.limit){this.push(null);return;}
  if(this.handle){this.pump();return;}if(this.opening)return;this.opening=true;this.touch();
  this.sftp.open(this.path,'r',(error,handle)=>{this.opening=false;if(this.destroyed){if(handle)this.closeHandle(handle);return;}if(error){this.destroy(error);return;}this.handle=handle;this.touch();this.pump();});
 }
 private pump(){
  if(this.draining||this.destroyed||!this.handle)return;this.draining=true;
  try{
   while(this.demand&&!this.destroyed){const block=this.blocks.get(this.position);if(!block?.ready)break;this.blocks.delete(this.position);this.position+=block.length;this.demand=this.push(block.buffer);}
   while(this.demand&&!this.destroyed&&this.blocks.size<this.concurrency&&this.next<this.limit){const position=this.next,length=Math.min(32768,this.limit-position),block:Block={buffer:Buffer.allocUnsafe(length),length,filled:0,ready:false};this.next+=length;this.blocks.set(position,block);this.readBlock(position,block);}
   if(this.position>=this.limit&&this.blocks.size===0)this.push(null);
  }finally{this.draining=false;if(this.pending===0&&!this.opening)clearTimeout(this.timer);if(this.demand&&!this.destroyed&&this.blocks.get(this.position)?.ready)queueMicrotask(()=>this.pump());}
 }
 private readBlock(position:number,block:Block){
  if(this.destroyed||!this.handle)return;
  this.pending++;this.touch();
  this.sftp.read(this.handle,block.buffer,block.filled,block.length-block.filled,position+block.filled,(error,bytes)=>{
   this.pending--;if(this.destroyed)return;if(error){this.destroy(error);return;}
   if(!Number.isInteger(bytes)||bytes<=0||bytes>block.length-block.filled){this.destroy(new AppError('FILE_CONFLICT','源文件在读取期间缩短或返回了无效数据。'));return;}
   this.touch();block.filled+=bytes;if(block.filled<block.length){this.readBlock(position,block);return;}block.ready=true;this.pump();
  });
 }
 private closeHandle(handle:Buffer){try{this.sftp.close(handle,()=>{});}catch{/* Connection has already gone away. */}}
 _destroy(error:Error|null,callback:(error:Error|null)=>void){
  clearTimeout(this.timer);this.options.signal?.removeEventListener('abort',this.cancel);this.blocks.clear();
  const handle=this.handle;this.handle=undefined;
  if(!handle){callback(error);return;}
  if(error){this.closeHandle(handle);callback(error);return;}
  let done=false;const finish=(failure?:Error|null)=>{if(done)return;done=true;clearTimeout(timer);callback(failure??null);};
  const timer=setTimeout(()=>finish(new AppError('SSH004','关闭文件读取句柄超时。')),5000);
  try{this.sftp.close(handle,finish);}catch(failure){finish(failure as Error);}
 }
}
export function sftpRead(sftp:Reader,path:string,options:Options):Readable{return new SftpRead(sftp,path,options);}
