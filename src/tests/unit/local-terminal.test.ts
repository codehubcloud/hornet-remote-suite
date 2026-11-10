import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { join } from 'node:path';
import { localShells,openLocal } from '../../services/terminal/local';
import { DeviceTerminals } from '../../services/terminal/devices';

const mocks=vi.hoisted(()=>({executable:new Set<string>(),files:new Set<string>(),release:vi.fn(()=> '10.0.19045'),spawn:vi.fn()}));
vi.mock('node:fs',()=>({constants:{X_OK:1},existsSync:(path:string)=>mocks.files.has(path),accessSync:(path:string)=>{if(!mocks.executable.has(path))throw new Error('EACCES');},statSync:(path:string)=>({isFile:()=>mocks.files.has(path)})}));
vi.mock('node:fs/promises',()=>({stat:async(path:string)=>({isDirectory:()=>path==='/work'})}));
vi.mock('node:os',()=>({homedir:()=>'/work',release:mocks.release}));
vi.mock('node-pty',()=>({spawn:mocks.spawn}));
const platform=Object.getOwnPropertyDescriptor(process,'platform')!;
function setPlatform(value:string){Object.defineProperty(process,'platform',{...platform,value});}
function executable(path:string){mocks.executable.add(path);mocks.files.add(path);return path;}
beforeEach(()=>{mocks.executable.clear();mocks.files.clear();mocks.spawn.mockReset();mocks.release.mockReturnValue('10.0.19045');vi.stubEnv('SHELL','');setPlatform('linux');});
afterEach(()=>{Object.defineProperty(process,'platform',platform);vi.unstubAllEnvs();});

it('discovers installed Unix shells, prioritizes the user shell and rejects non-executable paths',()=>{
 const bash=executable(join('/bin','bash')),zsh=executable('/custom/bin/zsh');executable(join('/usr/bin','sh'));
 mocks.files.add(join('/bin','fish'));mocks.executable.add(join('/bin','zsh')); // A directory is not a shell.
 vi.stubEnv('SHELL',zsh);
 expect(localShells()).toEqual([{id:'zsh',name:'Zsh',path:zsh},{id:'bash',name:'Bash',path:bash},{id:'sh',name:'POSIX sh',path:join('/usr/bin','sh')}]);
 vi.stubEnv('SHELL',executable('/custom/unknown'));
 expect(localShells().map(shell=>shell.id)).toEqual(['bash','sh']);
});

it('keeps Windows shell detection and the ConPTY build requirement',()=>{
 setPlatform('win32');vi.stubEnv('SystemRoot','C:\\Windows');
 const cmd=join('C:\\Windows','System32','cmd.exe');mocks.files.add(cmd);
 expect(localShells()).toEqual([{id:'cmd',name:'命令提示符 CMD',path:cmd}]);
 mocks.release.mockReturnValue('10.0.17763');expect(localShells()).toEqual([]);
});

it('starts an interactive Unix PTY, cleans the environment and preserves the selected config',async()=>{
 const path=executable(join('/bin','bash')),dispose=vi.fn(),exitHandlers:((event:{exitCode:number})=>void)[]=[];
 const child={onData:vi.fn(()=>({dispose})),onExit:vi.fn(handler=>{exitHandlers.push(handler);return {dispose};}),pause:vi.fn(),resume:vi.fn(),write:vi.fn(),resize:vi.fn(),kill:vi.fn(()=>exitHandlers.forEach(handler=>handler({exitCode:0})))};
 mocks.spawn.mockReturnValue(child);vi.stubEnv('ELECTRON_RUN_AS_NODE','1');vi.stubEnv('NODE_OPTIONS','--inspect');vi.stubEnv('HORNET_SMOKE','1');
 const terminals=new DeviceTerminals(()=>{});
 try{
  const session=await openLocal(terminals,'owner',{shell:'bash',cols:80,rows:24});
  expect(session.localConfig).toEqual({shell:'bash',cwd:'/work',cols:80,rows:24});
  const [executablePath,args,options]=mocks.spawn.mock.calls[0];expect(executablePath).toBe(path);expect(args).toEqual(['-i']);
  expect(options).toMatchObject({cols:80,rows:24,cwd:'/work',env:{TERM:'xterm-256color',COLORTERM:'truecolor'}});
  expect(options).not.toHaveProperty('useConpty');expect(options.env).not.toHaveProperty('ELECTRON_RUN_AS_NODE');expect(options.env).not.toHaveProperty('NODE_OPTIONS');expect(options.env).not.toHaveProperty('HORNET_SMOKE');
  terminals.attach('owner',session.terminalId);terminals.write('owner',session.terminalId,1,1,'echo hello_world\r');terminals.resize('owner',session.terminalId,1,101,35);
  expect(child.write).toHaveBeenCalledWith('echo hello_world\r');expect(child.resize).toHaveBeenCalledWith(101,35);
  await terminals.close('owner',session.terminalId);expect(child.kill).toHaveBeenCalledOnce();expect(dispose).toHaveBeenCalledTimes(2);
  await expect(openLocal(terminals,'owner',{shell:'bash',cwd:'/missing',cols:80,rows:24})).rejects.toThrow('绝对目录');
  await expect(openLocal(terminals,'owner',{shell:'powershell',cols:80,rows:24})).rejects.toThrow('Shell 不可用');
 }finally{await terminals.stop();}
});
