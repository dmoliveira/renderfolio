import test from 'node:test';import assert from 'node:assert/strict';import {collision1D} from './collision-reference.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
test('Unequal masses exchange momentum and conserve energy when elastic',()=>{
 const r=collision1D({m1:2,m2:3,u1:4,u2:-1,e:1});assert.equal(r.applied,true);close(r.after.v1,-2);close(r.after.v2,3);close(r.before.momentum,5);close(r.after.momentum,5);close(r.before.energy,17.5);close(r.after.energy,17.5);close(r.centerVelocity,1);
});
test('Perfectly inelastic impact sticks at center velocity',()=>{
 const r=collision1D({m1:2,m2:3,u1:4,u2:-1,e:0});close(r.after.v1,1);close(r.after.v2,1);close(r.after.momentum,5);close(r.after.energy,2.5);close(r.energyLost,15);close(r.centerFrame.after[0],0);close(r.centerFrame.after[1],0);
});
test('Partial restitution gives the expected rebound and energy loss',()=>{
 const r=collision1D({m1:1,m2:1,u1:3,u2:-2,e:.5});close(r.after.v1,-.75);close(r.after.v2,1.75);close(r.after.v2-r.after.v1,2.5);close(r.before.momentum,r.after.momentum);close(r.energyLost,4.6875);
});
test('Separating or co-moving bodies do not receive an impulse',()=>{
 for(const [u1,u2] of [[-1,2],[2,2]]){const r=collision1D({m1:1,m2:2,u1,u2,e:.5});assert.equal(r.applied,false);close(r.after.v1,u1);close(r.after.v2,u2);close(r.energyLost,0)}
});
test('Rejects invalid or overflowing input',()=>{
 for(const value of [{m1:0,m2:1,u1:1,u2:0,e:1},{m1:1,m2:1,u1:1,u2:0,e:1.1},{m1:1,m2:1,u1:Infinity,u2:0,e:1},{m1:1e308,m2:1e308,u1:1,u2:0,e:1}])assert.throws(()=>collision1D(value),RangeError);
});

test('Very small positive mass does not silently eliminate the collision',()=>{
 const r=collision1D({m1:Number.MIN_VALUE,m2:1,u1:1,u2:0,e:1});assert.equal(r.applied,true);close(r.after.v1,-1);assert.ok(r.impulse>0);
});

test('Conservation and restitution hold across deterministic unequal-mass cases',()=>{
 let seed=0x74a92b1d;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
 const near=(a,b)=>assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b)),`${a} != ${b}`);
 for(let i=0;i<250;i++){
  const m1=.1+random()*20,m2=.1+random()*20,u2=-20+random()*40,u1=u2+.1+random()*30,e=random(),shift=-10+random()*20;
  const r=collision1D({m1,m2,u1,u2,e}), shifted=collision1D({m1,m2,u1:u1+shift,u2:u2+shift,e});
  const mu=m1*m2/(m1+m2),expectedLoss=.5*mu*(1-e*e)*(u1-u2)**2;
  assert.equal(r.applied,true);near(r.after.momentum,r.before.momentum);near(r.after.v2-r.after.v1,e*(u1-u2));near(r.energyLost,expectedLoss);near(shifted.after.v1,r.after.v1+shift);near(shifted.after.v2,r.after.v2+shift);
 }
});
