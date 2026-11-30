import {it,expect,vi} from 'vitest';
import {access,readFile} from 'node:fs/promises';
import {FileAssociations} from '../../apps/desktop/main/file-associations';
it('returns opaque, file- and window-bound app choices without reading file contents or launching an app',async()=>{
 let probe='';const run=vi.fn(async(operation:string,path:string)=>{expect(operation).toBe('list');probe=path;expect(await readFile(path,'utf8')).toBe('');return {apps:[{id:'/system/Editor',name:'Editor'},{id:'/system/Editor',name:'Duplicate'}]};});
 const associations=new FileAssociations(run),apps=await associations.list(7,'remote|file','/remote/private.txt');
 expect(apps).toHaveLength(1);expect(apps[0].name).toBe('Editor');expect(apps[0].id).not.toBe('/system/Editor');expect(run).toHaveBeenCalledOnce();await expect(access(probe)).rejects.toThrow();
 expect(()=>associations.validate(8,'remote|file',apps[0].id)).toThrow();expect(()=>associations.validate(7,'different-file',apps[0].id)).toThrow();expect(()=>associations.validate(7,'remote|file','/bin/arbitrary')).toThrow();
 expect(associations.validate(7,'remote|file',apps[0].id)).toBe(apps[0].id);associations.closeOwner(7);await expect(associations.launch(apps[0].id,'/cache/private.txt')).rejects.toThrow();
});
it('launches only the selected provider ID and expires old menu choices on refresh',async()=>{
 const run=vi.fn(async(operation:string,_path:string,_application?:string)=>operation==='list'?{apps:[{id:'org.editor.desktop',name:'Editor'}]}:{completed:true});
 const associations=new FileAssociations(run),first=await associations.list(1,'file','file.txt');
 await associations.launch(associations.validate(1,'file',first[0].id),'/authorized/cache/file.txt');expect(run).toHaveBeenLastCalledWith('open','/authorized/cache/file.txt','org.editor.desktop');
 await associations.list(1,'file','file.txt');expect(()=>associations.validate(1,'file',first[0].id)).toThrow();
});
