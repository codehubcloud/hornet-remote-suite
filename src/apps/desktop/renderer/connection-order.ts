export const connectionOrderKey='hornet.connection.order';
export type ConnectionOrder=Record<string,string[]>;
export function readConnectionOrder():ConnectionOrder{
 try{const value=JSON.parse(localStorage.getItem(connectionOrderKey)??'{}');
  if(!value||typeof value!=='object'||Array.isArray(value))return {};
  return Object.fromEntries(Object.entries(value).filter((entry):entry is [string,string[]]=>Array.isArray(entry[1])&&entry[1].every(id=>typeof id==='string')));
 }catch{return {};}
}
export function orderedConnections<T extends {profileId:string}>(profiles:T[],order:string[]=[]):T[]{
 const ranks=new Map((Array.isArray(order)?order:[]).map((id,index)=>[id,index]));
 return [...profiles].sort((a,b)=>(ranks.get(a.profileId)??Infinity)-(ranks.get(b.profileId)??Infinity));
}
export function moveConnection(ids:string[],source:string,target:string,after:boolean):string[]{
 if(source===target||!ids.includes(source)||!ids.includes(target))return ids;
 const next=ids.filter(id=>id!==source);next.splice(next.indexOf(target)+(after?1:0),0,source);return next;
}
