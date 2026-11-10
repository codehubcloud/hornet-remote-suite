import { access,chmod,stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname,join } from 'node:path';

// node-pty 1.1.0 publishes its macOS spawn-helper with mode 0644. Repair the
// build dependency before tests and packaging so installed apps need no chmod.
if(process.platform==='darwin'){
 const require=createRequire(import.meta.url),root=dirname(require.resolve('node-pty/package.json'));
 let found=false;
 for(const directory of ['build/Release','build/Debug',`prebuilds/darwin-${process.arch}`]){
  if(!(await stat(join(root,directory,'pty.node')).catch(()=>null))?.isFile())continue;
  const helper=join(root,directory,'spawn-helper'),info=await stat(helper);
  if(!info.isFile())throw new Error('Invalid PTY spawn helper: '+helper);
  await chmod(helper,(info.mode&0o777)|0o111);await access(helper,constants.X_OK);found=true;
 }
 if(!found)throw new Error('No native macOS PTY adapter was found for '+process.arch);
 console.log('Prepared executable macOS PTY spawn helper for '+process.arch+'.');
}
