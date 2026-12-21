import { useEffect, useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { LocalDirectory } from '../../../packages/contracts/local-files';
import { ContextMenu, type MenuItem } from './MenuBar';
import { useFileClipboard } from './file-clipboard';
import { useStore } from './store';

type Entry=LocalDirectory['entries'][number];
export function useLocalFileMenu({directory,busy,selected,select,open,rename,remove,mkdir,refresh,paste,upload}:{
 directory:LocalDirectory|null;busy:boolean;selected:string[];select:(paths:string[])=>void;
 open:(file:Entry)=>void;rename:(file:Entry)=>void;remove:(file:Entry)=>void;
 mkdir:()=>void;refresh:()=>void;paste?:(destination:string)=>void;upload?:(paths:string[])=>void;
}){
 const [menu,setMenu]=useState<{file?:Entry;paths:string[];x:number;y:number;anchor:HTMLElement}|null>(null);
 const [applications,setApplications]=useState<{id:string;name:string}[]|null>(null),[applicationError,setApplicationError]=useState(false);
 useEffect(()=>{let active=true;setApplications(null);setApplicationError(false);if(directory&&menu?.file?.kind==='file')void window.hornet.localFiles.associatedApps(directory.rootId,menu.file.path).then(value=>{if(active)setApplications(value);}).catch(()=>{if(active){setApplications([]);setApplicationError(true);}});return()=>{active=false;};},[directory?.rootId,menu?.file?.path]);
 useEffect(()=>setMenu(null),[directory?.rootId,directory?.path]);
 function show(event:MouseEvent<HTMLElement>|KeyboardEvent<HTMLElement>,file?:Entry){
  event.preventDefault();event.stopPropagation();if(!directory)return;
  const paths=file?(selected.includes(file.path)?selected:[file.path]):[];
  select(paths);
  const rect=event.currentTarget.getBoundingClientRect();
  setMenu({file,paths,x:'clientX' in event?event.clientX:rect.left+40,y:'clientY' in event?event.clientY:rect.bottom,anchor:event.currentTarget});
 }
 const file=menu?.file,ordinary=file?.kind==='file'||file?.kind==='directory';
 const items:MenuItem[]=[];
 if(file?.kind==='directory')items.push({label:'打开',disabled:busy,action:()=>open(file)});
 if(file&&upload)items.push({label:'上传',disabled:busy||!ordinary,action:()=>upload(menu!.paths)});
 if(file?.kind==='file')items.push({label:'打开方式',disabled:busy,children:applications?.length?applications.map(application=>({label:application.name,literal:true,action:()=>void window.hornet.localFiles.openWith(directory!.rootId,file.path,application.id).catch(useStore.getState().fail)})):[{label:applications===null?'正在读取…':applicationError?'无法读取系统关联应用':'未找到关联应用',disabled:true}]});
 if(file)items.push(
  {label:'复制',disabled:busy||!ordinary,action:()=>useFileClipboard.getState().set({source:'local',rootId:directory!.rootId,paths:menu!.paths})},
  {label:'重命名',disabled:busy||!ordinary,action:()=>rename(file)},
  {label:'删除',disabled:busy||!ordinary,action:()=>remove(file)}
 );
 items.push(
  {label:'粘贴',disabled:busy||!paste,action:()=>paste?.(file?.kind==='directory'?file.path:directory!.path),separator:!!file},
  {label:'新建目录',disabled:busy,action:mkdir},
  {label:'刷新',disabled:busy,action:refresh}
 );
 return {
  handlers:(file?:Entry)=>({
   onContextMenu:(event:MouseEvent<HTMLElement>)=>show(event,file),
   onKeyDown:(event:KeyboardEvent<HTMLElement>)=>{if(event.key==='ContextMenu'||event.shiftKey&&event.key==='F10')show(event,file);}
  }),
  contextMenu:menu&&<ContextMenu label="文件操作" items={items} x={menu.x} y={menu.y} anchor={menu.anchor} dismiss={()=>setMenu(null)}/>
 };
}
