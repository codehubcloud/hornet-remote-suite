import {it,expect,vi} from 'vitest';
import {EventEmitter} from 'node:events';
import type {ClientRequest,ClientRequestConstructorOptions} from 'electron';
import {createUpdateFetch} from '../../apps/desktop/main/update-fetch';
function fixture(reply:(request:EventEmitter,incoming:EventEmitter)=>void,limit?:number){
 const incoming=Object.assign(new EventEmitter(),{statusCode:200,headers:{'content-type':'text/plain'}});
 const request=Object.assign(new EventEmitter(),{setHeader:vi.fn(),abort:vi.fn(()=>request.emit('abort')),end:vi.fn(()=>queueMicrotask(()=>reply(request,incoming)))});
 const factory=vi.fn<(options:ClientRequestConstructorOptions)=>ClientRequest>(()=>request as unknown as ClientRequest);return {incoming,request,factory,fetch:createUpdateFetch(factory,limit)};
}
it('validates response status inside the callback without throwing an uncaught exception',async()=>{
 for(const status of [0,100,199,600,700,NaN]){
  const f=fixture((request,incoming)=>{Object.assign(incoming,{statusCode:status});expect(()=>request.emit('response',incoming)).not.toThrow();});
  await expect(f.fetch('https://example.test/')).rejects.toThrow('Invalid network response status');expect(f.request.abort).toHaveBeenCalledOnce();
 }
});
it('preserves headers, redirect policy and streaming bytes, including bodyless responses',async()=>{
 const f=fixture((request,incoming)=>{request.emit('response',incoming);incoming.emit('data',Buffer.from('hello'));incoming.emit('data',Buffer.from(' world'));incoming.emit('end');request.emit('close');});
 const response=await f.fetch('https://example.test/',{headers:{Accept:'application/json'},redirect:'error'});expect(await response.text()).toBe('hello world');expect(response.status).toBe(200);expect(response.headers.get('content-type')).toBe('text/plain');expect(f.factory.mock.calls[0][0]).toMatchObject({redirect:'error'});expect(f.request.setHeader).toHaveBeenCalledWith('accept','application/json');
 for(const status of [204,205,304]){const empty=fixture((request,incoming)=>{Object.assign(incoming,{statusCode:status});request.emit('response',incoming);incoming.emit('end');});expect((await empty.fetch('https://example.test/')).body).toBeNull();}
});
it('rejects malformed headers and connection errors as ordinary request failures',async()=>{
 const malformed=fixture((request,incoming)=>{Object.assign(incoming,{headers:{'bad\nname':'value'}});expect(()=>request.emit('response',incoming)).not.toThrow();});await expect(malformed.fetch('https://example.test/')).rejects.toThrow();
 const disconnected=fixture(request=>request.emit('error',Error('offline')));await expect(disconnected.fetch('https://example.test/')).rejects.toThrow('offline');
});
it('does not abort a response when Chromium reports request close before response delivery',async()=>{
 const f=fixture((request,incoming)=>{request.emit('close');request.emit('response',incoming);incoming.emit('data',Buffer.from('complete'));incoming.emit('end');});expect(await (await f.fetch('https://example.test/')).text()).toBe('complete');expect(f.request.abort).not.toHaveBeenCalled();
});
it('cancels before or during a request, and propagates truncated response failures',async()=>{
 const controller=new AbortController();controller.abort(Error('cancelled'));const before=fixture(()=>{});await expect(before.fetch('https://example.test/',{signal:controller.signal})).rejects.toThrow('cancelled');expect(before.factory).not.toHaveBeenCalled();
 const ongoing=new AbortController(),during=fixture((request,incoming)=>request.emit('response',incoming));const response=await during.fetch('https://example.test/',{signal:ongoing.signal});ongoing.abort(Error('stopped'));await expect(response.text()).rejects.toThrow('stopped');expect(during.request.abort).toHaveBeenCalledOnce();
 const partial=fixture((request,incoming)=>{request.emit('response',incoming);incoming.emit('data',Buffer.from('partial'));incoming.emit('error',Error('truncated'));});await expect((await partial.fetch('https://example.test/')).text()).rejects.toThrow('truncated');
});
it('bounds unread download buffers and stops an abandoned response',async()=>{
 const f=fixture((request,incoming)=>{request.emit('response',incoming);incoming.emit('data',Buffer.alloc(16));incoming.emit('data',Buffer.alloc(16));},16);await expect((await f.fetch('https://example.test/')).text()).rejects.toThrow('buffer exceeded');expect(f.request.abort).toHaveBeenCalledOnce();
 const abandoned=fixture((request,incoming)=>request.emit('response',incoming));await (await abandoned.fetch('https://example.test/')).body!.cancel();expect(abandoned.request.abort).toHaveBeenCalledOnce();
});
