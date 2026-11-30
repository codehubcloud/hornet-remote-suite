import { createHash } from 'node:crypto';
import type { Readable } from 'node:stream';
import { AppError } from '../../packages/core/errors';
export async function hashFile(stream:Readable,timeoutMs=120000){
 const timer=setTimeout(()=>stream.destroy(new AppError('FILE_LIMIT','文件比较长时间没有进度，请检查连接后重试。')),timeoutMs);
 try{const hash=createHash('sha256');for await(const chunk of stream){timer.refresh();hash.update(chunk);}return hash.digest('hex');}
 finally{clearTimeout(timer);stream.destroy();}
}
