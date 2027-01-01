// Replay published differential pages and independently check displayed averages.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {frame} from '../src/frame.js';
import {engine,replayInputs} from './replay-inputs.mjs';
import {browserArgs} from './browser-args.mjs';

const selectors={
 luna:{pause:'#pause',read:['#rpmL','#rpmR','#rpmMean'],unit:'rpm',tolerance:0.11},
 terra:{pause:'#toggle',read:['#mean','#speeds'],unit:'m/s',tolerance:0.015},
 sol:{pause:'#play',read:['#left','#right','#carrier'],unit:'rpm',tolerance:0.11},
 astra:{pause:'#play',read:['#rpm0','#rpm1','#mean'],unit:'rpm',tolerance:0.11},
};
const runs=replayInputs(['401']);
assert.equal(runs.size,4,'Expected all four published results');
const browser=await chromium.launch({args:[...browserArgs,'--mute-audio']});
try{
 for(const {run,source} of runs.values()){
  const name=run.id.split('/')[1],cfg=selectors[name];assert(cfg);
  const page=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  try{
   await page.route('**/*',r=>r.abort());
   await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="1280" height="800"></iframe>');
   await page.locator('iframe').evaluate((el,doc)=>{el.srcdoc=doc},frame(source,engine,false,undefined,undefined,false));
   const view=page.frames()[1];await view.waitForSelector(cfg.pause,{timeout:60000});
   await page.waitForTimeout(700);await view.locator(cfg.pause).click();
   const slider=view.locator('#radius'),bounds=await slider.evaluate(e=>({min:Number(e.min),max:Number(e.max)}));
   for(const radius of [bounds.min,(bounds.min+bounds.max)/2,bounds.max]){
    const actual=await slider.evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return Number(e.value);},radius);
    await page.waitForTimeout(150);
    const values=[];for(const selector of cfg.read)values.push(await view.locator(selector).innerText());
    let inner,outer,reference;
    if(name==='terra'){
     const numbers=values[1].match(/-?\d+(?:\.\d+)?/g);assert.equal(numbers?.length,2);[inner,outer]=numbers.map(Number);reference=Number(values[0]);
    }else [inner,outer,reference]=values.map(Number);
    assert([inner,outer,reference].every(Number.isFinite));
    const average=(inner+outer)/2,delta=Math.abs(average-reference);
    assert(delta<=cfg.tolerance,`${run.id}: displayed average differs by ${delta}`);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({id:run.id,sha256:run.sha256,radius:actual,inner,outer,reference,referenceKind:name==='sol'?'displayed carrier speed':name==='terra'?'displayed mean linear wheel speed':'displayed mean rotational wheel speed',unit:cfg.unit,average,delta,tolerance:cfg.tolerance,errors}));
   }
  } finally {await page.close()}
 }
}finally{await browser.close()}
