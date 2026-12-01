import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
const types:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
// Read packaged assets through Electron's ASAR-aware fs, without passing file:
// responses (which can have status 0) to Electron's fetch Response constructor.
export async function assetResponse(directory:string,request:Pick<Request,'url'|'method'>):Promise<Response>{
 try{
  const url=new URL(request.url),root=resolve(directory),path=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  if(url.protocol!=='app:'||url.hostname!=='hornet'||url.port||url.username||url.password||path.includes('\0')||path.split(/[\\/]/).includes('..'))return new Response('Forbidden',{status:403});
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
  const file=resolve(root,'.'+path);if(!file.startsWith(root+sep))return new Response('Forbidden',{status:403});
  const data=await readFile(file);if(data.length>16*1024*1024)return new Response('Asset too large',{status:413});
  return new Response(request.method==='HEAD'?null:data,{status:200,headers:{'content-type':types[extname(file).toLowerCase()]??'application/octet-stream','content-length':String(data.length),'x-content-type-options':'nosniff'}});
 }catch(error){const code=(error as NodeJS.ErrnoException).code;return new Response(code==='ENOENT'||code==='ENOTDIR'||code==='EISDIR'?'Not found':'Unable to read asset',{status:code==='ENOENT'||code==='ENOTDIR'||code==='EISDIR'?404:error instanceof URIError?400:500});}
}
