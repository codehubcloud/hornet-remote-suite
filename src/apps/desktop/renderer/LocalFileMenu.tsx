import { useEffect, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { LocalDirectory } from '../../../packages/contracts/local-files';
import { ContextMenu, type MenuItem } from './MenuBar';
import { useFileClipboard } from './file-clipboard';
import { isFileDelete,selectionCount } from './file-batch';
import { useStore } from './store';

type Entry=LocalDirectory['entries'][number];
export function useLocalFileMenu({directory,busy,selected,select,open,rename,remove,mkdir,refresh,paste,upload}:{
 directory:LocalDirectory|null;busy:boolean;selected:string[];select:(paths:string[])=>void;
 open:(file:Entry)=>void;rename:(file:Entry)=>void;remove:(paths:string[])=>void;
 mkdir:()=>void;refresh:()=>void;paste?:(destination:string)=>void;upload?:(paths:string[])=>void;
}){
 const [menu,setMenu]=useState<{file?:Entry;x:number;y:number;anchor:HTMLElement}|null>(null);
 const [applications,setApplications]=useState<{id:string;name:string}[]|null>(null),[applicationError,setApplicationError]=useState(false);
 const multiple=selected.length>1,count=selectionCount(selected.length);
 useEffect(()=>{let active=true;setApplications(null);setApplicationError(false);if(!multiple&&directory&&menu?.file?.kind==='file')void window.hornet.localFiles.associatedApps(directory.rootId,menu.file.path).then(value=>{if(active)setApplications(value);}).catch(()=>{if(active){setApplications([]);setApplicationError(true);}});return()=>{active=false;};},[directory?.rootId,menu?.file?.path,multiple]);
 useEffect(()=>setMenu(null),[directory?.rootId,directory?.path]);
 function show(event:MouseEvent<HTMLElement>|KeyboardEvent<HTMLElement>,file?:Entry){
  event.preventDefault();event.stopPropagation();if(!directory)return;
  if(file&&!selected.includes(file.path))select([file.path]);
  const rect=event.currentTarget.getBoundingClientRect();
  setMenu({file,x:'clientX' in event?event.clientX:rect.left+40,y:'clientY' in event?event.clientY:rect.bottom,anchor:event.currentTarget});
 }
 const file=menu?.file;
 const selectedPaths=new Set(selected);
 const ordinary=!!directory&&selected.length>0&&directory.entries.filter(entry=>selectedPaths.has(entry.path)&&(entry.kind==='file'||entry.kind==='directory')).length===selected.length;
 const canRemove=ordinary&&!busy;
 const items:MenuItem[]=[];
 if(file?.kind==='directory')items.push({label:'打开',disabled:busy||multiple,action:()=>open(file)});
 if((file||multiple)&&upload)items.push({label:'上传',shortcut:count,disabled:busy||!ordinary,action:()=>upload(selected)});
 if(file?.kind==='file')items.push({label:'打开方式',disabled:busy||multiple,children:applications?.length?applications.map(application=>({label:application.name,literal:true,action:()=>void window.hornet.localFiles.openWith(directory!.rootId,file.path,application.id).catch(useStore.getState().fail)})):[{label:applications===null?'正在读取…':applicationError?'无法读取系统关联应用':'未找到关联应用',disabled:true}]});
 if(file||multiple)items.push({label:'复制',shortcut:count,disabled:busy||!ordinary,action:()=>useFileClipboard.getState().set({source:'local',rootId:directory!.rootId,paths:selected})});
 if(file)items.push({label:'重命名',disabled:busy||multiple||!ordinary,action:()=>rename(file)});
 if(file||multiple)items.push({label:'删除',shortcut:count,disabled:!canRemove,action:()=>remove(selected)});
 items.push(
  {label:'粘贴',disabled:busy||!paste,action:()=>paste?.(file?.kind==='directory'?file.path:directory!.path),separator:!!file},
  {label:'新建目录',disabled:busy,action:mkdir},
  {label:'刷新',disabled:busy,action:refresh}
 );
 return {
  canRemove,
  handlers:(file?:Entry)=>({
   onContextMenu:(event:MouseEvent<HTMLElement>)=>show(event,file),
   onKeyDown:(event:KeyboardEvent<HTMLElement>)=>{
    if(!file&&canRemove&&isFileDelete(event))remove(selected);
    else if(event.key==='ContextMenu'||event.shiftKey&&event.key==='F10')show(event,file);
   }
  }),
  contextMenu:menu&&(!file||selectedPaths.has(file.path))&&<ContextMenu label="文件操作" items={items} x={menu.x} y={menu.y} anchor={menu.anchor} dismiss={()=>setMenu(null)}/>
 };
}
