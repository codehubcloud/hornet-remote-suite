import type {ClientRequest,ClientRequestConstructorOptions,IncomingMessage} from 'electron';
type RequestFactory=(options:ClientRequestConstructorOptions)=>ClientRequest;
// Keep Chromium's system proxy handling, but validate status before creating a
// WHATWG Response. Electron's net.fetch can throw outside its promise for an
// invalid status, turning a failed update request into a main-process exception.
export function createUpdateFetch(factory:RequestFactory,bufferLimit=16*1024*1024):typeof fetch{
 return async(input,init)=>{
  const spec=new Request(input,init);if(!['http:','https:'].includes(new URL(spec.url).protocol)||!['GET','HEAD'].includes(spec.method))throw Error('Unsupported update request.');
  if(spec.signal.aborted)throw spec.signal.reason??new Error('Update request cancelled.');
  return new Promise<Response>((resolve,reject)=>{
   let request:ClientRequest|undefined,controller:ReadableStreamDefaultController<Uint8Array>|undefined,settled=false,finished=false;
   const cleanup=()=>spec.signal.removeEventListener('abort',abort);
   const fail=(reason:unknown)=>{if(finished)return;finished=true;cleanup();const error=reason instanceof Error?reason:new Error(String(reason));if(!settled)reject(error);else try{controller?.error(error);}catch{}try{request?.abort();}catch{}};
   const abort=()=>fail(spec.signal.reason??new Error('Update request cancelled.'));
   const response=(incoming:IncomingMessage)=>{
    incoming.on('error',fail);incoming.on('aborted',()=>fail(new Error('Update response aborted.')));
    try{
     const status=incoming.statusCode;if(!Number.isInteger(status)||status<200||status>599)throw Error('Invalid network response status: '+status);
     const headers=new Headers();for(const [name,value]of Object.entries(incoming.headers))for(const item of Array.isArray(value)?value:[value])headers.append(name,item);
     const empty=spec.method==='HEAD'||[204,205,304].includes(status);
     const body=empty?null:new ReadableStream<Uint8Array>({start(value){controller=value;},cancel(){if(!finished){finished=true;cleanup();request?.abort();}}},new ByteLengthQueuingStrategy({highWaterMark:bufferLimit}));
     const result=new Response(body,{status,headers});
     incoming.on('end',()=>{if(finished)return;finished=true;cleanup();try{controller?.close();}catch{}});
     incoming.on('data',chunk=>{if(finished||empty)return;try{if((controller?.desiredSize??0)<chunk.length)throw Error('Update download buffer exceeded; retry the download.');controller!.enqueue(new Uint8Array(chunk));}catch(error){fail(error);}});
     settled=true;resolve(result);
    }catch(error){fail(error);}
   };
   try{
    // Use response end/error for completion; ClientRequest close can arrive
    // before response delivery in Chromium. The caller's abort signal bounds it.
    request=factory({url:spec.url,method:spec.method,redirect:spec.redirect});request.on('error',fail);request.on('abort',()=>fail(new Error('Update request aborted.')));request.on('response',response);
    spec.headers.forEach((value,name)=>request!.setHeader(name,value));spec.signal.addEventListener('abort',abort,{once:true});if(spec.signal.aborted){abort();return;}request.end();
   }catch(error){fail(error);}
  });
 };
}
