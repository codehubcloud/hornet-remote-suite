import type { FileTree,TreeEntry } from '../../packages/contracts/file-tree';
import { AppError } from '../../packages/core/errors';
import {mapConcurrent} from '../../packages/core/concurrent';

export function treeName(name:string,windows=false){
 if(!name||name==='.'||name==='..'||name.length>255||/[\/\\\x00-\x1f\x7f]/.test(name)||
  (windows&&(/[<>:"|?*]/.test(name)||/[. ]$/.test(name)||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(name))))
  throw new AppError('FILE_CONFLICT','不支持的文件名：'+name);
}

// All paths returned by a directory reader are rebuilt from validated basenames.
// Links are visible in the preview but never traversed.
export async function scanTree(root:string,read:(path:string)=>Promise<{entries:TreeEntry[];truncated:boolean}>,names?:string[]):Promise<FileTree>{
 const entries:TreeEntry[]=[],selected=names?.length?new Set(names):undefined;
 for(const name of selected??[])treeName(name);
 async function visit(path:string,depth:number){
  if(depth>32)throw new AppError('FILE_LIMIT','目录层级超过 32 层。');
  const page=await read(path);
  if(page.truncated)throw new AppError('FILE_LIMIT','目录条目过多，无法生成完整预览。');
  const seen=new Set<string>(),children:{path:string;depth:number}[]=[];
  for(const item of page.entries){
   treeName(item.path);
   if(seen.has(item.path))throw new AppError('FILE_CONFLICT','目录返回了重复名称。');
   seen.add(item.path);
   const relative=path?path+'/'+item.path:item.path;
   if(relative.length>4096)throw new AppError('FILE_LIMIT','文件路径超过 4096 个字符。');
   if(!Number.isSafeInteger(item.size)||item.size<0||!Number.isFinite(item.modified))throw new AppError('FILE_CONFLICT','文件元数据无效。');
   entries.push({...item,path:relative});
   if(item.kind==='directory'&&(path||!selected||selected.has(item.path)))children.push({path:relative,depth:depth+1});
  }
  return children;
 }
 let pending=[{path:'',depth:0}];
 while(pending.length){const children=await mapConcurrent(pending,4,item=>visit(item.path,item.depth));pending=children.flat();}
 entries.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 return {root,entries};
}
