import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { posix } from 'node:path';
import { runInNewContext } from 'node:vm';
import { patchPtyHelperPaths } from '../../tools/prepare-native.mjs';

test('resolves the actual PTY helper from virtual, unpacked and ordinary macOS module paths',async()=>{
 const original=await readFile(new URL('../../node_modules/node-pty/lib/unixTerminal.js',import.meta.url),'utf8'),patched=patchPtyHelperPaths(original);
 assert.equal(patchPtyHelperPaths(patched),patched);
 const initialization=patched.slice(patched.indexOf('var helperPath ='),patched.indexOf('var DEFAULT_FILE ='));
 for(const [directory,expected]of [
  ['/App/Resources/app.asar/node_modules/node-pty/lib','/App/Resources/app.asar.unpacked/node_modules/node-pty/prebuilds/darwin-arm64/spawn-helper'],
  ['/App/Resources/app.asar.unpacked/node_modules/node-pty/lib','/App/Resources/app.asar.unpacked/node_modules/node-pty/prebuilds/darwin-arm64/spawn-helper'],
  ['/workspace/node_modules/node-pty/lib','/workspace/node_modules/node-pty/prebuilds/darwin-arm64/spawn-helper'],
  ['/Users/app.asar-profile/node_modules/node-pty/lib','/Users/app.asar-profile/node_modules/node-pty/prebuilds/darwin-arm64/spawn-helper']
 ])assert.equal(runInNewContext(initialization+';helperPath',{native:{dir:'../prebuilds/darwin-arm64'},path:posix,__dirname:directory}),expected);
 assert.throws(()=>patchPtyHelperPaths('unknown dependency version'),/Unexpected node-pty/);
});
