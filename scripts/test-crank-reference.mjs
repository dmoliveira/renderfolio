import test from 'node:test';
import assert from 'node:assert/strict';
import {crankReference} from './crank-reference.mjs';
const sample={radius:40,rod:160,rpm:120};
test('dead centers give full stroke and zero velocity',()=>{
 const a=crankReference({...sample,angleDegrees:0}),b=crankReference({...sample,angleDegrees:180});
 assert.ok(Math.abs(a.position)<1e-10);assert.ok(Math.abs(a.velocity)<1e-10);
 assert.ok(Math.abs(b.position-80)<1e-10);assert.ok(Math.abs(b.velocity)<1e-10);assert.equal(b.stroke,80);
});
test('velocity agrees with position change over time',()=>{
 for(const degrees of [5,40,90,135,220,310]){
  const h=1e-4,a=crankReference({...sample,angleDegrees:degrees-h}),b=crankReference({...sample,angleDegrees:degrees+h});
  const omega=sample.rpm*2*Math.PI/60,finite=(b.position-a.position)/(2*h*Math.PI/180)*omega;
  assert.ok(Math.abs(finite-crankReference({...sample,angleDegrees:degrees}).velocity)<1e-5);
 }
});
test('rejects invalid lengths, speed and non-finite values',()=>{
 for(const change of [{radius:0},{rod:40},{rpm:-1},{angleDegrees:Infinity}])
  assert.throws(()=>crankReference({...sample,angleDegrees:30,...change}),RangeError);
});
