import test from 'node:test';
import assert from 'node:assert/strict';
import {intersectionArea, sourcePanel} from './panel-reference.mjs';
test('Finds the specified panel of each four by three sheet', () => {
  const expected = {329:[0,0],354:[724,724],355:[0,362],356:[0,0],357:[362,0],358:[1086,0],359:[1086,724],360:[362,362],361:[724,0],362:[1086,0],363:[362,362],364:[1086,0],365:[362,362],366:[362,0],367:[0,362],368:[724,724],369:[362,724],370:[1086,724],371:[0,724],372:[724,362],373:[1086,362]};
  for (const [id,[x,y]] of Object.entries(expected)) assert.deepEqual(sourcePanel(id,1448,1086),{x,y,w:362,h:362});
  assert.throws(()=>sourcePanel('354',1447,1086));
  assert.throws(()=>sourcePanel('000',1448,1086));
});
test('Measures a read intersecting a panel without treating adjacency as overlap', () => {
  const p=sourcePanel('354',1448,1086);
  assert.equal(intersectionArea(p,p),362*362);
  assert.equal(intersectionArea(p,{x:0,y:0,w:1448,h:1086}),362*362);
  assert.equal(intersectionArea(p,{x:0,y:724,w:724,h:362}),0);
  assert.equal(intersectionArea(p,{x:700,y:700,w:50,h:50}),26*26);
});
