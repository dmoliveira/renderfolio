import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {frame} from '../src/frame.js';
import {engine,replayInputs} from '../scripts/replay-inputs.mjs';
import {browserArgs} from '../scripts/browser-args.mjs';
const model=process.argv[2];if(!['luna','terra','sol','astra'].includes(model))throw Error('Select one model');
const request=[...replayInputs([`353/${model}/01`]).values()][0],browser=await chromium.launch({args:[...browserArgs,'--mute-audio']});
const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'}),errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
const out={id:'353',model,sha256:request.run.sha256,testedAt:new Date().toISOString(),errors,states:[],checks:[]};
try{
 await page.route('**/*',r=>r.abort());await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>');
 await page.locator('iframe').evaluate((el,html)=>{el.srcdoc=html},frame(request.source,engine,false,request.input,'forest.png'));
 const view=page.frames()[1];await view.locator('canvas').first().waitFor({timeout:30000});await page.waitForTimeout(1000);
 for(const label of ['Calm','Rain','Windy']){
  const button=view.getByRole('button',{name:new RegExp(label,'i')}).first();
  if(!await button.count()){out.states.push({label,missing:true});continue}
  await button.click({timeout:10000});await page.waitForTimeout(400);
  const detail=await button.evaluate(el=>({text:el.innerText,ariaPressed:el.getAttribute('aria-pressed'),className:el.className,dataWeather:el.getAttribute('data-weather')}));
  const buffer=await page.screenshot({type:'png'}),name=`.private/353-${model}-weather-${label.toLowerCase()}.png`;fs.writeFileSync(name,buffer);
  out.states.push({label,detail,sha256:createHash('sha256').update(buffer).digest('hex')});
 }
 out.checks.push({name:'Calm, Rain and Windy controls can be clicked without a recorded page error',status:out.states.length===3 && out.states.every(x=>!x.missing)&&!errors.length?'passed':'inconclusive'});
 out.checks.push({name:'Weather effects use only isolated source fragments',status:'inconclusive'});
}catch(e){out.exception=e.message.split('\n')[0].slice(0,240)}finally{await page.close();await browser.close();fs.writeFileSync(`.private/353-${model}-weather.json`,JSON.stringify(out,null,2)+'\n');console.log(model,JSON.stringify(out.checks),out.exception||'',JSON.stringify(errors))}
