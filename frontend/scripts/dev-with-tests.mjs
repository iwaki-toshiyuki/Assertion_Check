import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { stripVTControlCharacters } from 'node:util';
import { createRequire } from 'node:module';

const kit = process.env.PLAYWRIGHT_KIT || join(import.meta.dirname,'../e2e/runner');
const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
const server = spawn(process.execPath,[next,'dev',...process.argv.slice(2)],{stdio:['inherit','pipe','inherit']});
let watcher;
let output='';
server.stdout.on('data',chunk=>{
  process.stdout.write(chunk);
  if(watcher) return;
  output=(output+stripVTControlCharacters(chunk.toString())).slice(-8192);
  const port=output.match(/Local:\s+https?:\/\/[^\s/]+?:(\d+)\s/)?.[1];
  if(!port || !/Ready in/i.test(output)) return;
  if(!existsSync(join(kit,'watch.mjs')) || !existsSync(join(kit,'node_modules/playwright/cli.js'))){
    console.warn('テスト準備には frontend で npm ci --prefix e2e/runner と npm run browser --prefix e2e/runner を実行してください。');
    output='';
    return;
  }
  watcher=spawn(process.execPath,['watch.mjs'],{cwd:kit,stdio:'inherit',
    env:{...process.env,APP:'assertion',PLAYWRIGHT_BROWSERS_PATH:'0',TEST_LOGIN_URL:'http://localhost:'+port+'/login'}});
  watcher.on('exit',()=>console.log('Playwright 監視終了'));
});
for(const sig of ['SIGINT','SIGTERM']) process.once(sig,()=>{watcher?.kill();server.kill(sig)});
server.on('exit',code=>{watcher?.kill();process.exitCode=code??0});
