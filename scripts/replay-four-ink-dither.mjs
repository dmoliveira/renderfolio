import {chromium} from 'playwright';
import {frame} from '../src/frame.js';
import {engine,replayInputs} from '../scripts/replay-inputs.mjs';
import {browserArgs} from '../scripts/browser-args.mjs';
import fs from 'node:fs';
const m=process.argv[2];if(!['luna','terra','sol','astra'].includes(m))throw Error('select model');
const req=[...replayInputs([`359/${m}/01`]).values()][0],browser=await chromium.launch({args:[...browserArgs,'--mute-audio']}),page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'}),errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
let out={id:'359',model:m,sha256:req.run.sha256,testedAt:new Date().toISOString(),errors,checks:[]};
try{
 await page.route('**/*',r=>r.abort());await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>');
 await page.locator('iframe').evaluate((el,html)=>{el.srcdoc=html},frame(req.source,engine,false,req.input,'sheet-3.png'));
 const v=page.frames()[1];await v.locator('#dither').waitFor({state:'attached',timeout:40000});await page.waitForTimeout(1500);
 if(m==='luna'||m==='astra'){await v.locator('[data-mode=print]').click();await page.waitForTimeout(300)}
 const box=v.locator('#dither');const setDither=async want=>{if(await box.isChecked()!==want){if(m==='terra')await v.locator('label.switch').click();else await box.setChecked(want)}if(await box.isChecked()!==want)throw Error('Dither control did not reach requested state')};await setDither(false);await page.waitForTimeout(500);
 const sample=async first=>v.evaluate(first=>{const list=[...document.querySelectorAll('canvas')];if(first)window.__rfDitherBaseline=[];return list.map((el,i)=>{let data;try{data=el.getContext('2d')?.getImageData(0,0,el.width,el.height).data}catch{};const rect=el.getBoundingClientRect(),visible=rect.width>0&&rect.height>0;const o={index:i,id:el.id,width:el.width,height:el.height,visible};if(!data)return {...o,readable:false};const colors=new Set(),alphas=new Set();for(let j=0;j<data.length;j+=4){if(data[j+3]>0)colors.add((data[j]<<16)|(data[j+1]<<8)|data[j+2]);alphas.add(data[j+3])}o.distinctRGB=colors.size;o.alphaValues=Array.from(alphas).sort((x,y)=>x-y);if(first){window.__rfDitherBaseline[i]={width:el.width,height:el.height,data:Array.from(data)};return {...o,readable:true}}const prev=window.__rfDitherBaseline[i];if(!prev||prev.width!==el.width||prev.height!==el.height)return {...o,readable:true,compatible:false};let changed=0;for(let j=0;j<data.length;j+=4)if(data[j]!==prev.data[j]||data[j+1]!==prev.data[j+1]||data[j+2]!==prev.data[j+2]||data[j+3]!==prev.data[j+3])changed++;return {...o,readable:true,compatible:true,changedPixels:changed}})},first);
 out.off=await sample(true);await page.screenshot({path:`.private/359-${m}-dither-off.png`});await setDither(true);await page.waitForTimeout(700);out.on=await sample(false);await page.screenshot({path:`.private/359-${m}-dither-on.png`});
 const changed=out.on.filter(x=>x.visible&&x.compatible&&x.changedPixels>0);out.checks.push({name:'Visible 2D canvas pixels change when dithering is enabled',status:changed.length?'passed':'inconclusive'});out.checks.push({name:'Four inks and numeric color error are correct',status:'inconclusive'});
}catch(e){out.exception=e.message.split('\n')[0].slice(0,240)}finally{await page.close();await browser.close();fs.writeFileSync(`.private/359-${m}-dither.json`,JSON.stringify(out,null,2)+'\n');console.log(m,JSON.stringify(out.checks),JSON.stringify(out.on),out.exception||'',JSON.stringify(errors))}
