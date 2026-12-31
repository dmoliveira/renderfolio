import test from 'node:test';import assert from 'node:assert/strict';
import {linear,okLab,cieLab,distance} from './color-metrics.mjs';
const close=(x,y,e=1e-4)=>assert.ok(Math.abs(x-y)<e,`${x} differs from ${y}`);
test('sRGB reference points',()=>{close(linear(0),0);close(linear(255),1);close(linear(128),.2158605,1e-6)});
test('D65 CIELAB primaries and identity',()=>{let w=cieLab(255,255,255),k=cieLab(0,0,0),r=cieLab(255,0,0);close(w[0],100,.002);close(w[1],0,.02);close(w[2],0,.02);close(distance(k,w),100,.002);close(r[0],53.2408,.01);close(r[1],80.0925,.01);close(r[2],67.2032,.01);close(distance(r,r),0)});
test('OKLab neutral references and symmetry',()=>{let w=okLab(255,255,255),k=okLab(0,0,0),r=okLab(255,0,0);close(w[0],1,.0001);close(w[1],0,.0001);close(w[2],0,.0001);close(r[0],.627955,.0001);close(distance(w,k),distance(k,w));close(distance(r,r),0)});
