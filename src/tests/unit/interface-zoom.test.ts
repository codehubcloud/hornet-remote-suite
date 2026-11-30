import { expect,it,vi } from 'vitest';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { InterfaceZoom,zoomShortcut } from '../../apps/desktop/main/interface-zoom';
const key={type:'keyDown',key:'=',code:'Equal',control:true,meta:false,alt:false};
it('accepts Ctrl plus/equal, minus and zero including numpad, without intercepting AltGr or text composition',()=>{
 expect(zoomShortcut(key)).toBe('in');expect(zoomShortcut({...key,key:'+'})).toBe('in');expect(zoomShortcut({...key,key:'Add',code:'NumpadAdd'})).toBe('in');
 expect(zoomShortcut({...key,key:'-'})).toBe('out');expect(zoomShortcut({...key,key:'0'})).toBe('reset');
 for(const override of [{alt:true},{control:false},{isComposing:true},{type:'keyUp'}])expect(zoomShortcut({...key,...override},'win32')).toBeUndefined();
 expect(zoomShortcut({...key,control:false,meta:true},'darwin')).toBe('in');expect(zoomShortcut({...key,control:false,meta:true},'win32')).toBeUndefined();
});
it('bounds and persists zoom, resets to default, and ignores corrupt preferences',()=>{
 const root=mkdtempSync(join(tmpdir(),'hornet-zoom-')),file=join(root,'zoom.json'),apply=vi.fn();
 try{
  const zoom=new InterfaceZoom(file,apply);expect(zoom.level).toBe(0);
  zoom.change('in');expect(new InterfaceZoom(file,apply).level).toBe(0.5);
  for(let i=0;i<30;i++)zoom.change('in');expect(zoom.level).toBe(4);
  for(let i=0;i<40;i++)zoom.change('out');expect(zoom.level).toBe(-3);
  zoom.change('reset');expect(zoom.level).toBe(0);expect(apply).toHaveBeenLastCalledWith(0);
  for(const content of ['invalid','null','{"level":1.1}','{"level":100}']){writeFileSync(file,content);expect(new InterfaceZoom(file,apply).level).toBe(0);}
  expect(()=>new InterfaceZoom(join(root,'missing','zoom'),apply).change('in')).not.toThrow();
 }finally{rmSync(root,{recursive:true,force:true});}
});
