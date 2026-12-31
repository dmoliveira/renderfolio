import {chromium} from 'playwright';import fs from 'node:fs';import {PNG} from 'pngjs';import {createHash} from 'node:crypto';
import {frame} from '../src/frame.js';import {engine,replayInputs} from '../scripts/replay-inputs.mjs';import {browserArgs} from '../scripts/browser-args.mjs';
const m=process.argv[2],ids={luna:'pixelCanvas',terra:'pixel',sol:'art',astra:'art'};if(!ids[m])throw Error('select model');
const req=[...replayInputs([`363/${m}/01`]).values()][0],browser=await chromium.launch({args:[...browserArgs,'--mute-audio']}),page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
const out={id:'363',model:m,sha256:req.run.sha256,testedAt:new Date().toISOString(),errors,checks:[]};
try{
 await page.route('**/*',r=>r.abort());await page.setContent('<style>*{margin:0;border:0}</style><iframe sandbox="allow-scripts" width="960" height="540"></iframe>');await page.locator('iframe').evaluate((el,html)=>{el.srcdoc=html},frame(req.source,engine,false,req.input,'sheet-1.png'));
 const v=page.frames()[1];await v.locator('#'+ids[m]).waitFor({state:'attached',timeout:40000});await page.waitForTimeout(1800);
 const data=await v.locator('#'+ids[m]).evaluate(el=>({width:el.width,height:el.height,url:el.toDataURL('image/png')}));if(!data.url.startsWith('data:image/png;base64,'))throw Error('Missing PNG');
 const bytes=Buffer.from(data.url.split(',')[1],'base64'),im=PNG.sync.read(bytes);if(im.width!==data.width||im.height!==data.height)throw Error('Canvas size mismatch');
 const colors=new Set(),alphas=new Set();let visible=0;for(let i=0;i<im.data.length;i+=4){alphas.add(im.data[i+3]);if(im.data[i+3]){visible++;colors.add((im.data[i]<<16)|(im.data[i+1]<<8)|im.data[i+2])}}
 out.canvas={id:ids[m],width:im.width,height:im.height,visiblePixels:visible,distinctRGB:colors.size,alphaValues:[...alphas].sort((a,b)=>a-b),pngSha256:createHash('sha256').update(bytes).digest('hex')};fs.writeFileSync(`.private/363-${m}-pixel-native.png`,bytes);await page.screenshot({path:`.private/363-${m}-pixel-view.png`});
 out.checks.push({name:'Result canvas is 32 × 32 pixels',status:im.width===32&&im.height===32?'passed':'failed'});
 out.checks.push({name:'Visible result uses at most 12 RGB colors',status:visible>0?(colors.size<=12?'passed':'failed'):'inconclusive'});
 out.checks.push({name:'Hair silhouette and eye placement match the source',status:'inconclusive'});
}catch(e){out.exception=e.message.split('\n')[0].slice(0,240)}finally{await page.close();await browser.close();fs.writeFileSync(`.private/363-${m}-pixel.json`,JSON.stringify(out,null,2)+'\n');console.log(m,JSON.stringify(out.canvas),JSON.stringify(out.checks),out.exception||'',JSON.stringify(errors))}
