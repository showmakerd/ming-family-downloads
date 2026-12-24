/* 山河家谱 · 舆图的历日、海路与人物引用。独立运行 node check-atlas.cjs。 */
'use strict';
const assert=require('node:assert/strict'),M=require('./engine.js');
for(const f of ['legacy','seasons','world','sea','exam','events','houses','diplomacy','campaign','court','economy','scenarios'])require('./'+f+'.js');
const A=require('./atlas.js');
function start(s='longqing',choice=0){
  const g=M.create(250,0,'欧阳','normal','景明',s,true);
  M.resolve(g,choice);
  return g;
}
const g=start(),v=g.sea.voyages[0],r=Sea.ROUTES[0];
assert.equal(v.route,r.id);
const before=JSON.stringify(g),at=n=>A.point(r,v,n);
assert.deepEqual(at(0),at(90));
assert.deepEqual(at(23),at(67));
assert.notDeepEqual(at(0),at(1));
assert.deepEqual(at(45),[r.x,r.y]);
assert.equal(A.entries(g).find(x=>x.layer==='sail').remaining,90);
assert.equal(JSON.stringify(g),before);


// 视图状态与物资、种子、日历、外交记录完全独立。
function frame(g){
  return World.mapPanel(g,{btn:(act,label)=>'<button>'+label+'</button>',icon:()=>''});
}
const view=World.cameraState(g);
assert.match(frame(g),/归潮号/);
assert.equal((frame(g).match(/class="wm-prov"/g)||[]).length,15);
view.layers.sail=false;
assert.doesNotMatch(frame(g),/at-ship/);
view.layers.sail=true;
view.query='"><script>';
assert.doesNotMatch(frame(g),/<script>/);
assert.equal(JSON.stringify(g),before);

const first=(g,key)=>A.entries(g).find(i=>i.key===key);
function advance(g,days){
  const end=M.stamp(g)+days;
  let limit=200;
  while(g.event||M.stamp(g)<end){
    assert(--limit>0);
    if(g.event)assert(M.resolve(g,g.event.scenario?Scenarios.auto(g):0));
    else assert(M.advance(g,'rest',0,false,Math.min(end-M.stamp(g),90)));
  }
  assert.equal(M.stamp(g),end);
}

{
  const h=start('jiajing');
  assert.match(first(h,'watch').body,/20 人/);
  advance(h,90);
  assert(!first(h,'watch'));
  const w=start('wanli',1);
  assert.match(first(w,'grain').body,/4 箱/);
  advance(w,90);
  assert(!first(w,'grain'));
  const d=start('chongzhen');
  assert(!first(d,'famine'));
  advance(d,90);
  assert.equal(first(d,'famine').short,'余 90 天');
  assert.equal(first(d,'famine').region,'shanxi');
  advance(d,90);
  assert(!first(d,'famine'));
  d.mods.push({id:'famine',name:'江淮岁饥',until:5,desc:'田庄产业暂减 25%'});
  assert.equal(first(d,'famine').region,'yingtian');
}
{
  const z=Diplomacy.bond(g,'r1');
  z.ally=360;
  assert.equal(first(g,'r1').tag,'盟友');
  const peer=Diplomacy.bond(g,'r1','r4');
  peer.ally=270;
  assert.equal(first(g,'r1').allies[0].id,'r4');
  assert.equal(first(g,'r4').allies[0].days,270);
  assert.equal((frame(g).match(/stroke-dasharray="10 3 2 3"/g)||[]).length,1);
  peer.ally=0;
  assert.match(first(g,'r1').short,/360 天/);
  z.ally=0;z.peace=180;
  assert.equal(first(g,'r1').tag,'停战');
  z.peace=0;z.affinity=-20;
  assert.equal(first(g,'r1').tag,'交恶');
  assert.equal(A.search(A.entries(g),'姑苏')[0].key,'r1');
  assert.equal(A.search(A.entries(g),'归潮')[0].key,'ship1');
}
{
  g.money=20000;
  g.world.soldiers=90;
  g.people.push(M.makePerson(g,1,g.house,2,22,[1]));
  Houses.init(g);
  Houses.handle(g,'appoint',1,2);
  Houses.handle(g,'mode',1,1);
  assert.equal(Houses.escort(g)?.id,2);
  Sea.handle(g,'build','fuchuan');
  const id=g.sea.ships.at(-1).id;
  Sea.dispatch(g,id,'nagasaki','silk',20);
  const ships=h=>A.entries(h).filter(i=>i.layer==='sail');
  assert.equal(ships(g).length,2);
  const id2='ship'+id;
  g.people[1].name='欧阳改名';
  assert.match(first(g,id2).body,/主将 欧阳改名/);
  assert.equal(A.search(ships(g),'湖丝')[0].key,id2);
  advance(g,30);
  const read=JSON.parse(JSON.stringify(g));M.migrate(read);
  assert.equal(first(read,id2).x,first(g,id2).x);
  assert.equal(first(read,id2).remaining,60);
  const untouched=JSON.stringify(read);
  frame(read);frame(read);
  assert.equal(JSON.stringify(read),untouched);
  advance(read,30);
  assert.equal(first(read,id2).way,'返航');
  advance(read,30);
  assert.equal(ships(read).length,0);
}
{
  const h=M.create(230,0,'欧阳','easy','景明','hongzhi',false);
  h.money=5000;h.fame=222;
  const p=M.current(h);
  p.born=-168;p.rank[1]=5;p.s=[190,190,170,170,180,150];
  assert(M.advance(h,'office',1,false,1));
  assert(Council.continueGame(h));
  assert(Campaign.launch(h,0));
  const before=JSON.stringify(h);
  assert.match(first(h,'battle').body,/主将/);
  assert.equal(first(h,'battle').remaining,90);
  assert.match(frame(h),/固守关隘/);
  assert.equal(JSON.stringify(h),before);
  advance(h,30);
  assert.equal(first(h,'battle').remaining,60);
  advance(h,60);
  assert(!first(h,'battle'));
  assert(first(h,'report'));
}
{
  const h=start('jiajing');
  h.world.soldiers=World.maxSoldiers(h)-7;
  h.money=8;
  assert.match(frame(h),/招募 7 私兵<small>8 两/);
  World.handle(h,'recruit',30);
  assert.equal(h.world.soldiers,World.maxSoldiers(h));
  assert.equal(h.money,0);
  assert.match(frame(h),/兵额已满/);
}
console.log('山河舆图通过。五层图签、双船往返、主将改名、盟约、海防、军粮、夏旱与辽东军报均按日程显示，反复查看不改变存档。');
