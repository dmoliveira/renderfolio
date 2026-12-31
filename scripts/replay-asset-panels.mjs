// Inspect direct reads of a pinned panel. A broad read is not a failure to use it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';
import {frame} from '../src/frame.js';
import {engine,replayInputs} from '../scripts/replay-inputs.mjs';
import {browserArgs} from '../scripts/browser-args.mjs';
import {observeSheet} from './observe-sheet.mjs';
import {sourcePanel,intersectionArea} from './panel-reference.mjs';
const ids=process.argv.slice(2);
assert(ids.length && ids.every(id=>/^(?:329|35[4-9]|36[0-9]|37[0-1])(?:\/(?:luna|terra|sol|astra)\/01)?$/.test(id)),'Pass an explicit 329 or 354–371 prompt or run ID');
const browser=await chromium.launch({args:[...browserArgs,'--mute-audio']});
try {
 for(const {run,source,task,input} of replayInputs(ids).values()) {
  const bytes=fs.readFileSync('public/'+task.asset),w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
  const cell=sourcePanel(task.id,w,h);
  const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  try {
   await page.route('**/*',r=>r.abort());
   await page.addInitScript(observeSheet,{sheetWidth:w,sheetHeight:h});
   await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>');
   await page.locator('iframe').evaluate((el,doc)=>{el.srcdoc=doc},frame(source,engine,false,input,path.basename(task.asset)));
   const view=page.frames()[1];
   await view.waitForFunction(()=>document.URL==='about:srcdoc' && document.readyState==='complete' && typeof window.__sheetSample==='function',null,{timeout:60000});
   await page.waitForTimeout(2500);
   const raw=await view.evaluate(()=>window.__sheetSample());
   assert.deepEqual(errors,[]);
   const exact=raw.sources.length===1 && raw.sources[0]===input;
   const intersect=r=>intersectionArea(r,cell);
   const relevant=exact?raw.rectangles.filter(r=>intersect(r)>0).map(r=>({...r,cellIntersection:intersect(r)})):[];
   console.log(JSON.stringify({id:run.id,sha256:run.sha256,assetHash:task.assetHash,dimensions:{w,h},cell,sheetConfirmed:exact,truncated:raw.truncated,relevant,rectangles:raw.rectangles,errors}));
  } catch(error) {console.error(run.id,error.message.split('\n')[0]);process.exitCode=1} finally {await page.close()}
 }
} finally {await browser.close()}
