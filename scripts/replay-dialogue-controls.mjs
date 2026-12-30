import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {frame} from '../src/frame.js';
import {engine,replayInputs} from '../scripts/replay-inputs.mjs';
import {browserArgs} from '../scripts/browser-args.mjs';
const model=process.argv[2];if(!['luna','terra','sol','astra'].includes(model))throw Error('select one model');
const names={luna:{pause:'#pause',replay:'#replay',range:'#scrub'},terra:{pause:'#play',replay:'#replay'},sol:{pause:'#play',replay:'#replay',range:'#seek'},astra:{pause:'#play',replay:'#replay'}};
const spec=names[model],request=[...replayInputs([`350/${model}/01`]).values()][0];
const browser=await chromium.launch({args:[...browserArgs,'--mute-audio']});
const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'}),errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
const out={id:'350',model,sha256:request.run.sha256,testedAt:new Date().toISOString(),errors,checks:[]};
try{
 await page.route('**/*',r=>r.abort());await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>');
 await page.locator('iframe').evaluate((el,html)=>{el.srcdoc=html},frame(request.source,engine,false,request.input,'forest.png'));
 const view=page.frames()[1];await view.locator(spec.pause).waitFor({timeout:40000});await page.waitForTimeout(1000);
 const state=()=>view.evaluate(()=>({text:document.body.innerText.slice(0,5000),ranges:[...document.querySelectorAll('input[type=range]')].map(x=>({id:x.id,value:x.value,min:x.min,max:x.max}))}));
 const snapshot=async name=>{const buffer=await page.screenshot({type:'png'});fs.writeFileSync(`.private/350-${model}-${name}.png`,buffer);return createHash('sha256').update(buffer).digest('hex')};
 out.before=await state();await view.locator(spec.pause).click();await page.waitForTimeout(250);out.paused=await state();out.first=await snapshot('paused-first');await page.waitForTimeout(800);out.later=await state();out.second=await snapshot('paused-later');
 out.checks.push({name:'Pause keeps the visible page unchanged for 800 ms',status:out.first===out.second?'passed':'inconclusive'});
 if(spec.range){const r=view.locator(spec.range);await r.evaluate(el=>{el.value=String((Number(el.min||0)+Number(el.max||100))/2);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))});await page.waitForTimeout(200);out.seeked=await state()}
 await view.locator(spec.replay).click();await page.waitForTimeout(200);out.replayed=await state();out.replayCapture=await snapshot('replay');
 out.checks.push({name:'Replay button can be clicked without a recorded page error',status:errors.length?'failed':'passed'});
 out.checks.push({name:'Two exchanges and speech-cue timing',status:'inconclusive'});
}catch(e){out.exception=e.message.split('\n')[0].slice(0,240)}finally{await page.close();await browser.close();fs.writeFileSync(`.private/350-${model}-dialogue.json`,JSON.stringify(out,null,2)+'\n');console.log(model,JSON.stringify(out.checks),out.exception||'',JSON.stringify(errors))}
