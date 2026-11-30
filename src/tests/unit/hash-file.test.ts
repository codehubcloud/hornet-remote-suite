import { it,expect,vi,afterEach } from 'vitest';
import { PassThrough } from 'node:stream';
import { createHash } from 'node:crypto';
import { hashFile } from '../../services/file/hash-file';
afterEach(()=>vi.useRealTimers());
it('allows a long comparison while data keeps arriving',async()=>{
 vi.useFakeTimers();const stream=new PassThrough(),result=hashFile(stream,1000);
 for(let i=0;i<5;i++){stream.write('data');await vi.advanceTimersByTimeAsync(750);}
 stream.end();expect(await result).toBe(createHash('sha256').update('data'.repeat(5)).digest('hex'));
 expect(vi.getTimerCount()).toBe(0);
});
it('stops a stalled comparison and releases the stream and timer',async()=>{
 vi.useFakeTimers();const stream=new PassThrough(),result=expect(hashFile(stream,1000)).rejects.toThrow('没有进度');
 await vi.advanceTimersByTimeAsync(1000);await result;expect(stream.destroyed).toBe(true);expect(vi.getTimerCount()).toBe(0);
});
