import { _electron as electron,expect as baseExpect } from '@playwright/test';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { mkdtemp,mkdir,readFile,rm,stat } from 'node:fs/promises';
import { join,resolve,sep } from 'node:path';
import { tmpdir } from 'node:os';
import { dismissStartupSessions } from './session-dialog-helper.mjs';

if(process.platform!=='linux'||process.getuid?.()===0)throw new Error('Run this test as an ordinary Linux user, without sudo.');
const expect=baseExpect.configure({timeout:20000});
await mkdir('test-results',{recursive:true});
await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/linux-master-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/linux-master-fixture.cjs')).sshFixture();
const directory=await mkdtemp(join(tmpdir(),'hornet-master-password-')),master='Master-'+randomUUID();
const env={...process.env,HORNET_USER_DATA:directory,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const executable=process.env.HORNET_PACKAGED_EXECUTABLE;
let app,page;
async function launch(initial=false){
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:['--no-sandbox','--password-store=basic',...(!executable?['.']:[])],env,timeout:60000});page=await app.firstWindow();page.setDefaultTimeout(20000);
 await app.evaluate(({BrowserWindow,safeStorage})=>{
  if(process.getuid()===0)throw Error('The application is running as root');
  if(safeStorage.getSelectedStorageBackend()!=='basic_text')throw Error('Expected the real no-keyring backend');
  for(const window of BrowserWindow.getAllWindows()){window.webContents.setBackgroundThrottling(false);window.showInactive();}
 });
 if(initial)await dismissStartupSessions(page);else await expect(page.getByRole('region',{name:'快速开始',exact:true})).toBeVisible();
}
const quick=async(name='Master password fixture')=>{await page.getByLabel('快速连接地址',{exact:true}).fill(name);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();};
const unlockDialog=()=>page.getByRole('dialog',{name:'解锁凭据库',exact:true});
try{
 await launch(true);
 await page.getByRole('button',{name:'新建连接',exact:true}).click();const profileDialog=page.getByRole('dialog',{name:'新建连接',exact:true});
 await profileDialog.getByLabel('名称',{exact:true}).fill('Master password fixture');await profileDialog.getByLabel('主机',{exact:true}).fill('127.0.0.1');await profileDialog.getByLabel('端口',{exact:true}).fill(String(server.port));await profileDialog.getByLabel('用户名',{exact:true}).fill('tester');await profileDialog.getByLabel('连接密码',{exact:true}).fill('test-password');
 await profileDialog.getByRole('button',{name:'保存配置',exact:true}).click();let setup=page.getByRole('dialog',{name:'设置主密码',exact:true});await expect(setup).toBeVisible();
 await setup.getByRole('button',{name:'取消',exact:true}).click();await expect(setup).toBeHidden();await expect(profileDialog.getByRole('alert')).toContainText('取消');expect(await page.evaluate(()=>window.hornet.profiles.list())).toEqual([]);
 await profileDialog.getByRole('button',{name:'保存配置',exact:true}).click();setup=page.getByRole('dialog',{name:'设置主密码',exact:true});
 await setup.getByLabel('主密码',{exact:true}).fill(master);await setup.getByLabel('确认主密码',{exact:true}).fill(master+'different');await setup.getByRole('button',{name:'设置并继续',exact:true}).click();await expect(setup.getByRole('alert')).toContainText('不一致');
 await setup.getByLabel('确认主密码',{exact:true}).fill(master);await setup.getByRole('button',{name:'设置并继续',exact:true}).click();await expect(profileDialog).toBeHidden();
 const profile=(await page.evaluate(()=>window.hornet.profiles.list()))[0];expect(await page.evaluate(id=>window.hornet.profiles.credentialStatus(id),profile.profileId)).toEqual({saved:true});
 const vaultPath=join(directory,'credentials','vault.json'),keyPath=join(directory,'credentials','master-key.json');
 const vault=await readFile(vaultPath,'utf8'),keyFile=await readFile(keyPath,'utf8');expect(vault).toContain('master-v1:');expect(vault).not.toContain('test-password');expect(keyFile).not.toContain(master);expect((await stat(keyPath)).mode&0o777).toBe(0o600);expect((await stat(vaultPath)).mode&0o777).toBe(0o600);
 await quick();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();await expect(page.locator('.terminal-cell.selected')).toContainText('fixture ready');expect(server.authCount).toBe(1);await expect(page.getByLabel('认证信息',{exact:true})).toHaveCount(0);
 await app.evaluate(({app})=>app.exit(0));app=undefined;await launch();
 expect(await page.evaluate(()=>window.hornet.credentialStore.status())).toMatchObject({mode:'master-password',unlocked:false});await quick();let unlock=unlockDialog();await expect(unlock).toBeVisible();
 await unlock.getByLabel('主密码',{exact:true}).fill('wrong master password');await unlock.getByRole('button',{name:'解锁',exact:true}).click();await expect(unlock.getByRole('alert')).toContainText('主密码不正确');expect(server.authCount).toBe(1);
 await unlock.getByLabel('主密码',{exact:true}).fill(master);await unlock.getByRole('button',{name:'解锁',exact:true}).click();await expect(unlock).toBeHidden();await expect(page.locator('.terminal-cell.selected')).toContainText('fixture ready');await expect.poll(()=>server.authCount).toBe(2);await expect(page.getByLabel('认证信息',{exact:true})).toHaveCount(0);
 // The second connection in the same process uses the already unlocked key.
 await quick();await expect.poll(()=>server.shellCount).toBe(3);await expect(unlockDialog()).toBeHidden();
 await page.evaluate(()=>window.hornet.auth.lock());await quick();unlock=unlockDialog();await expect(unlock).toBeVisible();await unlock.getByRole('button',{name:'取消',exact:true}).click();await expect(page.locator('.error-banner')).toContainText('取消');expect(server.authCount).toBe(2);
 await quick();unlock=unlockDialog();await unlock.getByLabel('主密码',{exact:true}).fill(master);await unlock.getByRole('button',{name:'解锁',exact:true}).click();await expect.poll(()=>server.shellCount).toBe(4);await expect(page.getByLabel('认证信息',{exact:true})).toHaveCount(0);
 expect(await readFile(keyPath,'utf8')).toBe(keyFile);expect(await page.evaluate(async()=>{const [profile]=await window.hornet.profiles.list();return (await window.hornet.profiles.revealPassword(profile.profileId,profile.revision)).password==='test-password';})).toBe(true);
 await page.evaluate(()=>window.hornet.auth.lock());
 await page.getByRole('button',{name:'新建会话',exact:true}).click();const manual=page.getByRole('dialog',{name:'新建连接',exact:true});
 await manual.getByLabel('名称',{exact:true}).fill('Unsaved password fixture');await manual.getByLabel('主机',{exact:true}).fill('127.0.0.1');await manual.getByLabel('端口',{exact:true}).fill(String(server.port));await manual.getByLabel('用户名',{exact:true}).fill('tester');
 await manual.getByRole('checkbox',{name:'保存密码',exact:true}).uncheck();await manual.getByRole('button',{name:'保存配置',exact:true}).click();await expect(manual).toBeHidden();
 await quick('Unsaved password fixture');await expect(page.getByLabel('认证信息',{exact:true})).toBeVisible();await expect(unlockDialog()).toBeHidden();
 await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await expect(page.locator('.terminal-cell.selected')).toContainText('fixture ready');
 expect((await page.evaluate(()=>window.hornet.credentialStore.status())).unlocked).toBe(false);expect(await readFile(vaultPath,'utf8')).not.toContain('test-password');
 await page.screenshot({path:'test-results/linux-master-password.png'});
 console.log('Ordinary-user Linux master-password storage passed: real basic_text backend, encrypted persistence, cancellation rollback, restart unlock, wrong password, one unlock per process, SSH auto-login and relocking.');
}catch(error){if(app)await page.screenshot({path:'test-results/linux-master-password-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await server.close();if(!resolve(directory).startsWith(resolve(tmpdir())+sep))throw Error('Unexpected test directory');await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
