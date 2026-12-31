import {chromium} from 'playwright';import fs from 'node:fs';
import {frame} from '../src/frame.js';import {engine,replayInputs} from '../scripts/replay-inputs.mjs';import {browserArgs} from '../scripts/browser-args.mjs';
const model=process.argv[2],spec={luna:['view','error',null],terra:['result','errorValue','source'],sol:['proof','error','source'],astra:['print','error','original']}[model];if(!spec)throw Error('select model');
const req=[...replayInputs([`359/${model}/01`]).values()][0],browser=await chromium.launch({args:[...browserArgs,'--mute-audio']}),page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
const out={id:'359',model,sha256:req.run.sha256,testedAt:new Date().toISOString(),errors,states:{}};
try{
 await page.route('**/*',r=>r.abort());await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>');await page.locator('iframe').evaluate((el,html)=>{el.srcdoc=html},frame(req.source,engine,false,req.input,'sheet-3.png'));
 const v=page.frames()[1];await v.locator('#dither').waitFor({state:'attached',timeout:40000});await page.waitForTimeout(1500);
 if(model==='luna'||model==='astra'){await v.locator('[data-mode=print]').click();await page.waitForTimeout(250)}
 const box=v.locator('#dither');const set=async want=>{if(await box.isChecked()!==want){if(model==='terra')await v.locator('label.switch').click();else await box.setChecked(want)}if(await box.isChecked()!==want)throw Error('Unexpected dither state')};
 const save=async id=>{let vdata=await v.locator('#'+id).evaluate(el=>({width:el.width,height:el.height,url:el.toDataURL('image/png')}));if(vdata.width!==362||vdata.height!==362||!vdata.url.startsWith('data:image/png;base64,'))throw Error('Unexpected canvas');return Buffer.from(vdata.url.split(',')[1],'base64')};
 for(const [name,want] of [['off',false],['on',true]]){await set(want);await page.waitForTimeout(1000);const bytes=await save(spec[0]);fs.writeFileSync(`.private/359-${model}-metric-${name}.png`,bytes);out.states[name]={reported:(await v.locator('#'+spec[1]).innerText()).trim(),bytes:bytes.length};}
 if(spec[2]){const bytes=await save(spec[2]);fs.writeFileSync(`.private/359-${model}-metric-source.png`,bytes);out.sourceBytes=bytes.length}
}catch(e){out.exception=e.message.split('\n')[0].slice(0,240)}finally{await page.close();await browser.close();fs.writeFileSync(`.private/359-${model}-metric.json`,JSON.stringify(out,null,2)+'\n');console.log(model,JSON.stringify(out.states),out.exception||'',JSON.stringify(errors))}
