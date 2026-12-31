import test from 'node:test';import assert from 'node:assert/strict';import {components} from './stencil-components.mjs';
test('Separates diagonal contact under four- and eight-neighbor rules',()=>{const a=Uint8Array.from([1,0,0,1]);assert.equal(components(a,2,2,4).count,2);assert.equal(components(a,2,2,8).count,1)});
test('Counts border and enclosed components independently',()=>{const a=Uint8Array.from([1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1]);assert.deepEqual(components(a,5,5,4),{count:3,boundary:2,enclosed:1,largestPixels:1})});
