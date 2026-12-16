// ソースの追加・変更・削除を検知し、Playwrightを自動で再実行する。
import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
const target = { root:resolve('../..'), name:'assertion' };
// テスト自身が生成するファイルを除外して、実行が繰り返されるのを防ぐ。
const skip = new Set(['node_modules','dist','build','coverage','test-results','playwright-report','vendor','out']);
// 監視対象のパスと更新時刻を集め、前回の一覧との差を検出できるようにする。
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
// 画面のほかにAPIの実装とDBマイグレーションも監視する。
const roots = [target.root];
if (target.name === 'assertion') {
  roots.push(resolve(target.root,'../backend/src'),resolve(target.root,'../backend/drizzle'));
}
const state = () => JSON.stringify(roots.map(dir=>snapshot(dir)));
let child;
let previous=state(), running=false, pending=false;
// 実行中に複数回保存されても、終了後にまとめて1回だけ再実行する。
function run(){
  if(running){pending=true;return}
  running=true; pending=false;
  console.log('テスト開始',target.name,new Date().toLocaleTimeString());
  child=spawn(process.execPath,['node_modules/playwright/cli.js','test',...process.argv.slice(2)],{stdio:'inherit'}).on('exit',()=>{
    running=false;
    if(pending) run()
  });
}
// 起動時に一度実行し、その後は1秒ごとに変更を調べる。
run();
setInterval(()=>{
  try {
    const next=state();
    if(next!==previous){previous=next;run()}
  } catch(e){console.error(e.message)}
},1000);
// 監視を停止するときは実行中のテストにも終了を通知する。
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>{
  child?.kill('SIGTERM');
  process.exit(0);
});
