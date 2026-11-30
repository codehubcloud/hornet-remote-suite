import { it,expect } from 'vitest';
import { mkdtemp,mkdir,writeFile,rm,symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { LocalFiles } from '../../services/file/local-files';
import { PathGrants } from '../../packages/security/path-grants';
import { TreeTransfers } from '../../services/file/tree-transfers';
import { scanTree } from '../../services/file/tree';
import type { FileTree,TreeEntry } from '../../packages/contracts/file-tree';

const entry=(path:string,kind:TreeEntry['kind']='file'):TreeEntry=>({path,kind,size:1,modified:1000});
it('rejects unsafe directory listings and scans more than 5000 entries',async()=>{
 await expect(scanTree('/',async()=>({entries:[],truncated:true}))).rejects.toThrow('完整');
 await expect(scanTree('/',async()=>({entries:[entry('../escape')],truncated:false}))).rejects.toThrow('文件名');
 await expect(scanTree('/',async()=>({entries:[entry('same'),entry('same')],truncated:false}))).rejects.toThrow('重复');
 await expect(scanTree('/',async()=>({entries:[entry('nested','directory')],truncated:false}))).rejects.toThrow('32');
 expect((await scanTree('/',async()=>({entries:Array.from({length:12001},(_,i)=>entry(String(i))),truncated:false}))).entries).toHaveLength(12001);
});
it('only descends into selected folders, retaining sibling names for conflict detection',async()=>{
 const visited:string[]=[];
 const tree=await scanTree('/',async path=>{visited.push(path);return {truncated:false,entries:path?[entry('child')]:[entry('selected','directory'),entry('unrelated','directory'),entry('selected (local)','directory')]};},['selected']);
 expect(visited).toEqual(['','selected']);expect(tree.entries.map(e=>e.path)).toContain('selected/child');expect(tree.entries.some(e=>e.path==='unrelated/child')).toBe(false);expect(tree.entries.some(e=>e.path==='selected (local)')).toBe(true);
});
it('lists local directories with more than 5000 files without truncation',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-many-files-')),local=new LocalFiles(new PathGrants());
 try{
  for(let offset=0;offset<5101;offset+=100)await Promise.all(Array.from({length:Math.min(100,5101-offset)},(_,i)=>writeFile(join(root,'file-'+(offset+i)),'')));
  const directory=await local.choose('a',root);expect(directory.truncated).toBe(false);expect(directory.entries).toHaveLength(5101);
 }finally{await rm(root,{recursive:true,force:true});}
},60000);
it('previews links without following junctions, rejects stale plans and enforces plan ownership',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-tree-')),grants=new PathGrants(),local=new LocalFiles(grants);
 const tree:FileTree={root:'/',entries:[]};
 const service=new TreeTransfers(local,grants,{async call<T>(){return structuredClone(tree) as T;}});
 try{
  await mkdir(join(root,'allowed'));await mkdir(join(root,'outside'));await writeFile(join(root,'outside','secret'),'secret');
  await symlink(join(root,'outside'),join(root,'allowed','escape'),'junction');
  await writeFile(join(root,'allowed','ok.txt'),'before');const chosen=await local.choose('a',join(root,'allowed'));
  const preview=await service.preview('a',{connectionId:randomUUID(),rootId:chosen.rootId,localPath:'',remotePath:'/',direction:'upload'});
  expect(preview.files).toBe(1);expect(preview.conflicts).toBe(1);expect(preview.actions.some(a=>a.path.includes('secret'))).toBe(false);
  expect(()=>service.execute('b',preview.planId)).toThrow('失效');service.discard('b',preview.planId);
  await writeFile(join(root,'allowed','ok.txt'),'after-change');
  const result=await service.execute('a',preview.planId);expect(result.taskIds).toEqual([]);expect(result.error).toContain('发生变化');
  expect(await service.execute('a',preview.planId)).toEqual(result);
  service.discard('a',preview.planId);expect(()=>service.execute('a',preview.planId)).toThrow('失效');
 }finally{await rm(root,{recursive:true,force:true});}
});
it('blocks colliding Windows names and descendants of conflicting directories',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-tree-conflict-')),grants=new PathGrants(),local=new LocalFiles(grants);
 const entries=[entry('block','directory'),entry('block/child'),entry('new','directory'),entry('new/file'),entry('Case'),entry('case'),entry('NUL.txt')].sort((a,b)=>a.path<b.path?-1:1);
 const service=new TreeTransfers(local,grants,{async call<T>(){return {root:'/',entries} as T;}});
 try{
  await writeFile(join(root,'block'),'keep');const chosen=await local.choose('a',root);
  const preview=await service.preview('a',{connectionId:randomUUID(),rootId:chosen.rootId,localPath:'',remotePath:'/',direction:'download'});
  expect(preview.actions.find(a=>a.path==='block')?.action).toBe('conflict');expect(preview.actions.find(a=>a.path==='block/child')?.action).toBe('conflict');
  expect(preview.actions.find(a=>a.path==='new')?.action).toBe('mkdir');expect(preview.actions.find(a=>a.path==='new/file')?.action).toBe('copy');
  if(process.platform==='win32')for(const name of ['Case','case','NUL.txt'])expect(preview.actions.find(a=>a.path===name)?.action).toBe('conflict');
 }finally{await rm(root,{recursive:true,force:true});}
});
