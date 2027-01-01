// Independently check captured wheel speeds against declared turning geometry.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {replayInputs} from './replay-inputs.mjs';
// Values come from each archived submission's stated model notes. The source
// hashes are checked before applying them, so different versions cannot be mixed.
const models={luna:{speed:6,tire:0.32,unit:'rpm'},terra:{speed:8,tire:null,unit:'m/s'},sol:{speed:3,tire:0.33,unit:'rpm'},astra:{speed:2,tire:0.32,unit:'rpm'}};
const rows=fs.readFileSync('docs/observations/401-differential-replay.jsonl','utf8').trim().split('\n').map(JSON.parse);
const runs=replayInputs(['401']);assert.equal(runs.size,4);assert.equal(rows.length,12);
for(const [id,{run}] of runs){
 const model=id.split('/')[1],cfg=models[model],group=rows.filter(r=>r.id===id);assert(cfg);assert.equal(group.length,3);
 assert.equal(new Set(group.map(r=>r.radius)).size,3);
 const base=cfg.tire===null?cfg.speed:cfg.speed*60/(2*Math.PI*cfg.tire);
 for(const row of group){
  assert.equal(row.sha256,run.sha256);assert.equal(row.unit,cfg.unit);assert.deepEqual(row.errors,[]);
  assert(Number.isFinite(row.radius)&&row.radius>0.8);
  const expectedInner=base*(1-0.8/row.radius),expectedOuter=base*(1+0.8/row.radius);
  const innerError=Math.abs(row.inner-expectedInner),outerError=Math.abs(row.outer-expectedOuter);
  // Displayed wheel speeds have one decimal in rpm or two decimals in m/s.
  const tolerance=cfg.unit==='rpm'?0.051:0.0051;
  assert(innerError<=tolerance&&outerError<=tolerance,`${id}: wheel speed differs from geometry`);
  console.log(JSON.stringify({id,sha256:run.sha256,radius:row.radius,track:1.6,vehicleSpeed:cfg.speed,tireRadius:cfg.tire,unit:cfg.unit,inner:row.inner,outer:row.outer,expectedInner,expectedOuter,innerError,outerError,tolerance}));
 }
}
