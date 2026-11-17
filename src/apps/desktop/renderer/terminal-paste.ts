import { create } from 'zustand';

export interface TerminalPasteRequest {viewId:string;terminalId:string;generation:number;name:string;text:string;token:number}
export const useTerminalPaste=create<{request:TerminalPasteRequest|null}>(()=>({request:null}));
let sequence=0,pending:{request:TerminalPasteRequest;resolve:(text:string|null)=>void}|undefined;
export const needsPasteReview=(text:string)=>/[\r\n]/.test(text);
export function reviewTerminalPaste(value:Omit<TerminalPasteRequest,'token'>):Promise<string|null>{
 if(pending)return Promise.resolve(null);
 const request={...value,token:++sequence};
 return new Promise(resolve=>{pending={request,resolve};useTerminalPaste.setState({request});});
}
export function finishTerminalPaste(request:TerminalPasteRequest,text:string|null){
 if(pending?.request!==request)return;
 const current=pending;pending=undefined;useTerminalPaste.setState({request:null});current.resolve(text);
}
export function cancelTerminalPaste(terminalId:string,generation:number){
 const request=pending?.request;if(request?.terminalId===terminalId&&request.generation===generation)finishTerminalPaste(request,null);
}
