import { it,expect,vi } from 'vitest';
import { Files } from '../../services/file/files';
import type { Connections } from '../../services/ssh/connections';
it('reads every SFTP listing batch beyond 10000 entries and closes the handle',async()=>{
 const attrs={size:0,mtime:0,mode:0o644,isDirectory:()=>false,isSymbolicLink:()=>false,isFile:()=>true};
 const entries=Array.from({length:12001},(_,i)=>({filename:'file-'+i,attrs}));let offset=0;
 const sftp={realpath:(_path:string,cb:Function)=>cb(null,'/'),opendir:(_path:string,cb:Function)=>cb(null,Buffer.alloc(1)),
  readdir:(_handle:Buffer,cb:Function)=>{const page=entries.slice(offset,offset+4000);offset+=page.length;cb(null,page.length?page:false);},close:vi.fn((_handle:Buffer,cb:Function)=>cb())};
 const files=new Files({sftp:async()=>sftp} as unknown as Connections),page=await files.list('owner','connection','/');
 expect(page.truncated).toBe(false);expect(page.entries).toHaveLength(12001);expect(page.entries.some(file=>file.name==='file-12000')).toBe(true);expect(sftp.close).toHaveBeenCalledOnce();
});
