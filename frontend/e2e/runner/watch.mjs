import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
const target = { root:resolve('../..'), name:'assertion' };
const skip = new Set(['node_modules','dist','build','coverage','test-results','playwright-report','vendor','out']);
function snapshot(dir, entries=[]) {
  for (const item of readdirSync(dir,{withFileTypes:true})) {
    const path = join(dir,item.name);
    if(item.name.startsWith('.') || skip.has(item.name)) continue;
    if(item.isDirectory()) snapshot(path,entries);
    else if(item.isFile() && /\.(?:[cm]?[jt]sx?|vue|svelte|astro|html?|css|scss|json|py|rb|php|go|sql|java|mdx?)$/i.test(path))
      entries.push([path,statSync(path).mtimeMs]);
  }
  return entries;
}
const roots = [target.root];
if (target.name === 'assertion') {
  roots.push(resolve(target.root,'../backend/src'),resolve(target.root,'../backend/drizzle'));
}
const state = () => JSON.stringify(roots.map(dir=>snapshot(dir)));
let child;
let previous=state(), running=false, pending=false;
function run(){
  if(running){pending=true;return}
  running=true; pending=false;
  console.log('テスト開始',target.name,new Date().toLocaleTimeString());
  child=spawn(process.execPath,['node_modules/playwright/cli.js','test',...process.argv.slice(2)],{stdio:'inherit'}).on('exit',()=>{
    running=false;
    if(pending) run()
  });
}
run();
setInterval(()=>{
  try {
    const next=state();
    if(next!==previous){previous=next;run()}
  } catch(e){console.error(e.message)}
},1000);
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>{
  child?.kill('SIGTERM');
  process.exit(0);
});
