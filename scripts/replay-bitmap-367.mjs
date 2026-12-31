import {chromium} from 'playwright';import fs from 'node:fs';import {frame} from '../src/frame.js';import {engine,replayInputs} from '../scripts/replay-inputs.mjs';import {browserArgs} from '../scripts/browser-args.mjs';
const req=[...replayInputs(['367/luna/01']).values()][0],browser=await chromium.launch({args:[...browserArgs,'--mute-audio']}),page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'}),errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
const out={id:req.run.id,sha256:req.run.sha256,assetHash:req.task.assetHash,testedAt:new Date().toISOString(),errors};
try{
 await page.route('**/*',r=>r.abort());
 await page.addInitScript(({base64})=>{
  if(window===window.top)return;const marked=new WeakSet(),reads=[],originalCreate=window.createImageBitmap,draw=CanvasRenderingContext2D.prototype.drawImage;
  window.__bitmapAudit={matched:0,reads};
  if(originalCreate)window.createImageBitmap=async function(input,...rest){let exact=false;if(input instanceof Blob){const bytes=new Uint8Array(await input.arrayBuffer()),decoded=atob(base64);exact=bytes.length===decoded.length;if(exact)for(let i=0;i<bytes.length;i++)if(bytes[i]!==decoded.charCodeAt(i)){exact=false;break}}const bitmap=await originalCreate.call(this,input,...rest);if(exact){marked.add(bitmap);window.__bitmapAudit.matched++}return bitmap};
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){if(marked.has(image)&&args.length===8)reads.push({x:args[0],y:args[1],w:args[2],h:args[3]});return draw.call(this,image,...args)};
 },{base64:req.input.split(',')[1]});
 await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>');await page.locator('iframe').evaluate((el,html)=>{el.srcdoc=html},frame(req.source,engine,false,req.input,'sheet-4.png'));
 const v=page.frames()[1];await v.locator('canvas').first().waitFor({timeout:40000});await page.waitForTimeout(2000);out.observed=await v.evaluate(()=>window.__bitmapAudit);out.checks=[{name:'Embedded input bytes decoded into ImageBitmap and expected panel read',status:out.observed?.matched>0&&out.observed.reads.some(r=>r.x===0&&r.y===362&&r.w===362&&r.h===362)?'passed':'inconclusive'}];
}catch(e){out.exception=e.message.split('\n')[0].slice(0,240)}finally{await page.close();await browser.close();fs.writeFileSync('.private/367-luna-bitmap.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out))}
