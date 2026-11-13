import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { localDirectory } from '../../services/terminal/local-directory';
const mocks=vi.hoisted(()=>({readlink:vi.fn(),execFile:vi.fn()}));
vi.mock('node:fs/promises',()=>({readlink:mocks.readlink}));
vi.mock('node:child_process',()=>({execFile:mocks.execFile}));
const platform=Object.getOwnPropertyDescriptor(process,'platform')!;
beforeEach(()=>{mocks.readlink.mockReset();mocks.execFile.mockReset();});
afterEach(()=>Object.defineProperty(process,'platform',platform));
const config=(shell:'cmd'|'powershell'|'bash'|'wsl')=>({shell,cols:80,rows:24});
it('reads the Linux shell PID without writing commands into its terminal',async()=>{
 Object.defineProperty(process,'platform',{...platform,value:'linux'});mocks.readlink.mockResolvedValue('/work/中文 空格');
 const tracker=localDirectory(config('bash'),'/home/user',{},'');
 expect(await tracker.cwd(1234)).toEqual({path:'/work/中文 空格'});expect(mocks.readlink).toHaveBeenCalledWith('/proc/1234/cwd');expect(mocks.execFile).not.toHaveBeenCalled();
});
it('reads macOS cwd without guessing it from prompt text',async()=>{
 Object.defineProperty(process,'platform',{...platform,value:'darwin'});
 mocks.execFile.mockImplementation((_file,_args,_opts,done)=>done(null,'p3456\nn/Users/test/中文 空格\n'));
 expect(await localDirectory(config('bash'),'/Users/test',{},'').cwd(3456)).toEqual({path:'/Users/test/中文 空格'});
 expect(mocks.execFile.mock.calls[0].slice(0,2)).toEqual(['/usr/sbin/lsof',['-a','-p','3456','-d','cwd','-Fn']]);
});
it('decodes macOS lsof paths with escaped UTF-8 bytes and literal backslashes',async()=>{
 Object.defineProperty(process,'platform',{...platform,value:'darwin'});
 mocks.execFile.mockImplementation((_file,_args,_opts,done)=>done(null,String.raw`p3456
n/Users/test/\xe4\xb8\xad\xe6\x96\x87 空格\\literal
`));
 expect(await localDirectory(config('bash'),'/Users/test',{},'').cwd(3456)).toEqual({path:'/Users/test/中文 空格\\literal'});
});
it.each(['powershell','cmd'] as const)('tracks %s prompt reports across split PTY chunks and ignores foreign markers',async shell=>{
 Object.defineProperty(process,'platform',{...platform,value:'win32'});
 const env:NodeJS.ProcessEnv={},tracker=localDirectory(config(shell),'C:\\initial',env,'');
 const script=shell==='cmd'?env.PROMPT!:Buffer.from(tracker.args.at(-1)!,'base64').toString('utf16le');
 const token=/hornet-cwd;([0-9a-f-]+);/.exec(script)![1];
 const encode=(path:string)=>shell==='powershell'?'b64:'+Buffer.from(path,'utf8').toString('base64'):path;
 const report='\x1b]777;hornet-cwd;'+token+';'+encode('D:\\中文 空格')+(shell==='cmd'?'\x1b\\':'\x07');
 if(shell==='powershell')expect([...report].every(character=>character.charCodeAt(0)<128)).toBe(true);
 for(const character of report)tracker.observe(character);
 expect(await tracker.cwd(4)).toEqual({path:'D:\\中文 空格'});
 tracker.observe('\x1b]777;hornet-cwd;foreign;C:\\wrong\x07');expect(await tracker.cwd(4)).toEqual({path:'D:\\中文 空格'});
 tracker.observe('\x1b]777;hornet-cwd;'+token+';'+encode('C:\\next')+'\x07');expect(await tracker.cwd(4)).toEqual({path:'C:\\next'});
});
it('maps the authenticated WSL shell PID to its distribution UNC directory',async()=>{
 Object.defineProperty(process,'platform',{...platform,value:'win32'});
 const tracker=localDirectory(config('wsl'),'~',{},'wsl.exe'),token=/hornet-cwd;([0-9a-f-]+);/.exec(tracker.args.at(-1)!)![1];
 expect(await tracker.cwd(50)).toEqual({path:null});
 tracker.observe('\x1b]777;hornet-cwd;'+token+';Ubuntu-24.04;123\x07');
 mocks.execFile.mockImplementation((_file,_args,_opts,done)=>done(null,'/home/test/中文 空格\n'));
 expect(await tracker.cwd(50)).toEqual({path:'\\\\wsl.localhost\\Ubuntu-24.04\\home\\test\\中文 空格'});
 expect(mocks.execFile.mock.calls[0].slice(0,2)).toEqual(['wsl.exe',['--distribution','Ubuntu-24.04','--exec','readlink','--','/proc/123/cwd']]);
});
it('reports unavailable cwd instead of silently reusing the initial directory',async()=>{
 Object.defineProperty(process,'platform',{...platform,value:'linux'});mocks.readlink.mockRejectedValue(new Error('process exited'));
 expect(await localDirectory(config('bash'),'/initial',{},'').cwd(123)).toMatchObject({path:null,reason:expect.any(String)});
});
