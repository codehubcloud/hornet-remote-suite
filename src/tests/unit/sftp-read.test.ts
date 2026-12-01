import {it,expect,vi} from 'vitest';
import type {SFTPWrapper} from 'ssh2';
import {randomBytes} from 'node:crypto';
import {sftpRead} from '../../services/file/sftp-read';
function fixture(data:Buffer,{partial=32768,delay=2,stalled=false}={}){
 let active=0,maximum=0,reads=0,handles=0;const closed:Buffer[]=[];
 const sftp={
  open:vi.fn((_path:string,_flags:string,callback:Function)=>queueMicrotask(()=>callback(undefined,Buffer.from(String(++handles))))),
  read:vi.fn((_handle:Buffer,buffer:Buffer,offset:number,length:number,position:number,callback:Function)=>{reads++;active++;maximum=Math.max(maximum,active);if(stalled)return;setTimeout(()=>{active--;const count=Math.max(0,Math.min(length,partial,data.length-position));data.copy(buffer,offset,position,position+count);callback(undefined,count,buffer,position);},delay+(Math.floor(position/32768)%3));}),
  close:vi.fn((handle:Buffer,callback:Function)=>{closed.push(handle);queueMicrotask(()=>callback());})
 };
 return {sftp:sftp as unknown as SFTPWrapper,closed,get maximum(){return maximum;},get reads(){return reads;}};
}
async function collect(stream:ReturnType<typeof sftpRead>){const chunks:Buffer[]=[];for await(const chunk of stream)chunks.push(chunk);return Buffer.concat(chunks);}
it('emits reordered and short SFTP reads in exact file order, including resume ranges',async()=>{
 const source=randomBytes(1024*1024),f=fixture(source,{partial:4093});
 expect(await collect(sftpRead(f.sftp,'/file',{size:source.length,start:123,end:source.length-19}))).toEqual(source.subarray(123,-18));
 expect(f.maximum).toBeGreaterThan(1);expect(f.maximum).toBeLessThanOrEqual(16);expect(f.closed).toHaveLength(1);
});
it('bounds outstanding requests and buffered data when the consumer stops reading',async()=>{
 const f=fixture(Buffer.alloc(4*1024*1024));const stream=sftpRead(f.sftp,'/file',{size:4*1024*1024});stream.read(0);
 await new Promise(resolve=>setTimeout(resolve,60));expect(f.maximum).toBeLessThanOrEqual(16);expect(f.reads).toBeLessThanOrEqual(32);expect(stream.readableLength).toBeLessThanOrEqual(512*1024);stream.destroy();
 await new Promise(resolve=>setTimeout(resolve,10));expect(f.closed).toHaveLength(1);
});
it('cancels one handle without interrupting another reader on the same SFTP channel',async()=>{
 const source=randomBytes(256*1024),f=fixture(source,{delay:4}),controller=new AbortController();
 const first=sftpRead(f.sftp,'/one',{size:source.length,signal:controller.signal}),second=collect(sftpRead(f.sftp,'/two',{size:source.length}));
 const iterator=first[Symbol.asyncIterator]();await iterator.next();controller.abort();await expect(iterator.next()).rejects.toThrow();expect(await second).toEqual(source);expect(f.closed).toHaveLength(2);
});
it('rejects premature EOF and inactive reads, and does not open empty files',async()=>{
 const short=fixture(Buffer.alloc(3));await expect(collect(sftpRead(short.sftp,'/short',{size:10}))).rejects.toThrow('缩短');expect(short.closed).toHaveLength(1);
 const blocked=fixture(Buffer.alloc(10),{stalled:true});await expect(collect(sftpRead(blocked.sftp,'/blocked',{size:10,idleTimeoutMs:15}))).rejects.toThrow('长时间');expect(blocked.closed).toHaveLength(1);
 const empty=fixture(Buffer.alloc(0));expect(await collect(sftpRead(empty.sftp,'/empty',{size:0}))).toHaveLength(0);expect(empty.sftp.open).not.toHaveBeenCalled();
});
it('closes a handle returned after cancellation without reading from it',async()=>{
 const f=fixture(Buffer.alloc(10)),controller=new AbortController();let opened:Function|undefined;
 vi.mocked(f.sftp.open).mockImplementation(((_path:string,_flags:string,callback:Function)=>{opened=callback;}) as never);
 const result=collect(sftpRead(f.sftp,'/late',{size:10,signal:controller.signal}));controller.abort();
 await expect(result).rejects.toThrow('任务已停止');opened!(undefined,Buffer.from('late'));
 expect(f.closed).toEqual([Buffer.from('late')]);expect(f.sftp.read).not.toHaveBeenCalled();
});
it('does not time out while backpressure leaves no network requests pending',async()=>{
 const f=fixture(Buffer.alloc(1024*1024)),stream=sftpRead(f.sftp,'/paused-consumer',{size:1024*1024,idleTimeoutMs:30});stream.read(0);
 await new Promise(resolve=>setTimeout(resolve,100));expect(stream.destroyed).toBe(false);
 expect(await collect(stream)).toHaveLength(1024*1024);
});
