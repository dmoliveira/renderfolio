// Compare displayed crank motion against an independently calculated reference.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {frame} from '../src/frame.js';
import {engine,replayInputs} from './replay-inputs.mjs';
import {browserArgs} from './browser-args.mjs';
import {crankReference} from './crank-reference.mjs';
const configs={
 luna:{pause:'#toggle',status:'#statusText',angle:'#angle',rod:'#rod',speed:'#speed',position:'#disp',velocity:'#vel',stroke:'#stroke',velocityScale:1000,velocityRounding:5.1},
 terra:{pause:'#play',status:'#status',angle:'#angle',rod:'#rod',speed:'#speed',position:'#position',velocity:'#velocity',stroke:'#stroke',velocityScale:1,velocityRounding:0.11},
 sol:{pause:'#toggle',status:'#status',angle:'#angle',rod:'#length',speed:'#speed',position:'#position',velocity:'#velocity',stroke:'#measured',velocityScale:1,velocityRounding:0.11,reverse:true},
 astra:{pause:'#play',status:'#status',angle:'#degrees',rod:'#length',speed:'#rpm',position:'#position',velocity:'#velocity',stroke:'#comparison',velocityScale:1,velocityRounding:0.11},
};
const number=text=>{const x=text.match(/-?\d+(?:\.\d+)?/);assert(x,`Expected numeric display: ${text}`);return Number(x[0])};
const distance=(x,lo,hi)=>Math.max(lo-x,0,x-hi);
const runs=replayInputs(['395']);assert.equal(runs.size,4,'Expected four published results');
const browser=await chromium.launch({args:[...browserArgs,'--mute-audio']});
try{
 for(const {run,source} of runs.values()){
  const name=run.id.split('/')[1],cfg=configs[name];assert(cfg);
  const page=await browser.newPage({viewport:{width:1280,height:800},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  try{
   await page.route('**/*',r=>r.abort());
   await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="1280" height="800"></iframe>');
   await page.locator('iframe').evaluate((el,doc)=>{el.srcdoc=doc},frame(source,engine,false,undefined,undefined,false));
   const view=page.frames()[1];await view.waitForSelector(cfg.pause,{timeout:60000});
   await page.waitForTimeout(700);await view.locator(cfg.pause).click();
   assert.match(await view.locator(cfg.status).innerText(),/paused/i);
   const slider=view.locator('#radius'),bounds=await slider.evaluate(e=>({min:Number(e.min),max:Number(e.max)}));
   for(const requested of [bounds.min,(bounds.min+bounds.max)/2,bounds.max]){
    const radius=await slider.evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return Number(e.value)},requested);
    await page.waitForTimeout(150);
    const rod=Number(await view.locator(cfg.rod).inputValue()),rpm=Number(await view.locator(cfg.speed).inputValue());
    const angleText=await view.locator(cfg.angle).innerText(),angle=number(angleText);
    const angleDigits=(angleText.match(/-?\d+\.(\d+)/)?.[1]??'').length;
    const halfStep=0.5*10**(-angleDigits);
    const position=number(await view.locator(cfg.position).innerText());
    const velocity=number(await view.locator(cfg.velocity).innerText())*cfg.velocityScale;
    const stroke=number(await view.locator(cfg.stroke).innerText());
    const samples=Array.from({length:101},(_,i)=>{
      const v=crankReference({radius,rod,rpm,angleDegrees:angle-halfStep+2*halfStep*i/100});
      return cfg.reverse?{position:2*radius-v.position,velocity:-v.velocity}:v;
    });
    const positions=samples.map(x=>x.position),velocities=samples.map(x=>x.velocity);
    const positionRange=[Math.min(...positions),Math.max(...positions)],velocityRange=[Math.min(...velocities),Math.max(...velocities)];
    const positionError=distance(position,...positionRange),velocityError=distance(velocity,...velocityRange),strokeError=Math.abs(stroke-2*radius);
    assert(positionError<=0.11,`${run.id}: position differs by ${positionError} mm`);
    assert(velocityError<=cfg.velocityRounding,`${run.id}: velocity differs by ${velocityError} mm/s`);
    assert(strokeError<=0.11,`${run.id}: stroke differs by ${strokeError} mm`);assert.deepEqual(errors,[]);
    console.log(JSON.stringify({id:run.id,sha256:run.sha256,radius,rod,rpm,angle,angleHalfStep:halfStep,position,velocity,stroke,positionRange,velocityRange,positionError,velocityError,strokeError,positionTolerance:0.11,velocityTolerance:cfg.velocityRounding,strokeTolerance:0.11,positionConvention:cfg.reverse?'from inner dead center':'from top dead center',units:{radius:'mm',rod:'mm',angle:'degrees',position:'mm',velocity:'mm/s',stroke:'mm'},errors}));
   }
  }finally{await page.close()}
 }
}finally{await browser.close()}
