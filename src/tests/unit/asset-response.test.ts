import {it,expect} from 'vitest';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assetResponse} from '../../apps/desktop/main/asset-response';
it('serves local and Unicode assets with explicit status and MIME, including HEAD',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-assets-'));
 try{await writeFile(join(root,'index.html'),'<main>ready</main>');await writeFile(join(root,'中文.js'),'export default 1;');
  const html=await assetResponse(root,{url:'app://hornet/',method:'GET'});expect(html.status).toBe(200);expect(html.headers.get('content-type')).toBe('text/html; charset=utf-8');expect(await html.text()).toBe('<main>ready</main>');
  const js=await assetResponse(root,{url:'app://hornet/'+encodeURIComponent('中文.js'),method:'HEAD'});expect(js.status).toBe(200);expect(js.headers.get('content-type')).toContain('javascript');expect(js.body).toBeNull();expect(js.headers.get('content-length')).toBe('17');
 }finally{await rm(root,{recursive:true,force:true});}
});
it('returns valid errors for missing files, malformed paths, traversal and unsupported methods',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-assets-'));
 try{for(const [url,status]of [['app://hornet/missing.js',404],['app://evil/index.html',403],['app://hornet/%2e%2e%5csecret',403],['app://hornet/%ZZ',400],['app://hornet/%00',403]] as const){expect((await assetResponse(root,{url,method:'GET'})).status).toBe(status);}
  expect((await assetResponse(root,{url:'app://hornet/',method:'POST'})).status).toBe(405);
 }finally{await rm(root,{recursive:true,force:true});}
});
