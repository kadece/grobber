'use strict';
// Uruchom w Node.js za pomocą node tests/check.cjs
const assert=require('node:assert/strict');
const {Level,maps,towers,refund}=require('../engine.js');
const {songs,render,rate}=require('../music.js');
const advance=g=>{
  let frames=0;
  while(g.status==='active'&&frames++<60*130)g.step(1/60);
  assert.notEqual(g.status,'active');
};
const sites=[[3,5,7,9,1,2,6,8,4,0,10,11],[2,7,5,9,10,0,6,4,1,3,8,11,12],[2,8,6,11,5,0,10,3,7,4,9,12,1,13]];
for(let index=0;index<maps.length;index++){
  const g=new Level(index),ids=[2,1,0,3,2,5,4,3].filter(id=>id<g.unlocked);
  assert.equal(g.unlocked,(index+1)*2);
  assert.equal(g.build(0,g.unlocked),false);
  let i=0;
  while(g.status==='ready'){
    while(i<sites[index].length&&g.build(sites[index][i],ids[i%ids.length]))i++;
    const wave=g.wave;g.start();g.start();
    assert.equal(g.wave,wave+1);advance(g);
    assert.ok(g.cash>=0);
  }
  assert.equal(g.status,'won');
  assert.equal(g.kills,g.map.waves.join('').length);
  assert.equal(g.life,5);
  const a=new Level(index);a.start();advance(a);assert.equal(a.status,'lost');
  const song=songs[index],pcm=render(index);
  assert.equal(song.bass.length,song.bars);
  assert.equal(song.lead.reduce((v,n)=>v+(n[1]||8),0),8*song.bars);
  assert.equal(pcm.length,Math.round(song.bars*song.passes*60/(song.bpm*1.5)*rate));
  assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<1)&&pcm.some(x=>x>.1));
  console.log(g.map.name,g.wave,'fal,',g.kills,'babć,',song.bpm*1.5,'BPM');
}
const l=new Level(0);
assert.ok(l.build(0,0));assert.equal(l.build(0,1),false);
assert.ok(l.upgrade(0));assert.ok(l.upgrade(0));assert.equal(l.upgrade(0),false);
const price=refund(l.sites[0]);assert.ok(l.sell(0));
assert.equal(l.cash,10+price);assert.equal(l.sell(0),false);
l.start();assert.equal(l.repel(),false);
for(let f=0;f<120;f++)l.step(1/60);
const d=l.enemies[0].d;assert.ok(l.repel());assert.ok(l.enemies[0].d<d);
assert.equal(l.repel(),false);
assert.equal(towers.length,6);
console.log('OK');
