import type { KeyboardEvent } from 'react';
import type { LocalDirectory } from '../../../packages/contracts/local-files';
import { t as tr } from './i18n';

export function selectionCount(count:number){
 return count>1?`${count} ${tr('个条目')}`:undefined;
}

// Bound only to a file list. Never consume Delete in a path/filter input or a modal.
export function isFileDelete(event:KeyboardEvent<HTMLElement>){
 if(event.key!=='Delete'||event.defaultPrevented||event.repeat||event.nativeEvent.isComposing||
    event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return false;
 const target=event.target as HTMLElement;
 if(target.closest('input:not([type=checkbox]), textarea, [contenteditable], button')||document.querySelector('.modal-backdrop'))return false;
 event.preventDefault();
 event.stopPropagation();
 return true;
}

export function confirmRemoval(location:string,paths:string[]){
 if(!paths.length)return false;
 const preview=paths.slice(0,10).join('\n')+(paths.length>10?'\n…':'');
 const target=selectionCount(paths.length)??preview;
 return window.confirm(tr('从 ')+location+tr(' 删除 ')+target+tr('？此操作不能撤销，目录仅允许为空。')+(paths.length>1?'\n\n'+preview:''));
}

// Keep a single operation in flight per connection and refresh once, even on partial failure.
export async function runFileBatch(paths:string[],apply:(path:string)=>Promise<void>,refresh:()=>Promise<void>){
 let failed=0;
 const errors:string[]=[];
 for(const path of paths){
  try{await apply(path);}
  catch(error){
   failed++;
   if(errors.length<3)errors.push(`${path}: ${error instanceof Error?error.message:String(error)}`);
  }
 }
 await refresh();
 if(failed)throw new Error(`${tr('失败')} ${failed}/${paths.length} · ${errors.join(' · ')}${failed>errors.length?' …':''}`);
}

export function removeLocalFiles(directory:LocalDirectory,paths:string[],refresh:()=>Promise<void>){
 if(!confirmRemoval(directory.rootPath,paths))return Promise.resolve();
 return runFileBatch(paths,path=>window.hornet.localFiles.remove(directory.rootId,path),refresh);
}
