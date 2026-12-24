const ok=require('node:assert/strict');
const M=require('./engine.js'),L=require('./legacy.js'),W=require('./world.js');
const S=require('./sea.js'),X=require('./exam.js'),E=require('./events.js'),H=require('./houses.js');
const clone=g=>JSON.parse(JSON.stringify(g));
function reload(g){
  const h=clone(g);
  ok(M.validExtras(h));ok(S.valid(h));M.migrate(h);
  ok(M.validCalendar(h));ok(H.valid(h));
  return h;
}
function family(difficulty='easy'){
  const g=M.create(211,0,'沈',difficulty,'清河');g.money=2000;
  const p=M.current(g);p.born=-42*4;
  const q=M.makePerson(g,1,'周',1,40,[],true);
  q.id=g.next++;q.mate=1;p.mate=2;g.people.push(q);
  for(const [sex,n] of [[1,22],[0,19],[0,14],[1,7],[1,6]])g.people.push(M.makePerson(g,sex,g.house,2,n,[1,2]));
  H.init(g);return g;
}
function open(g){
  [3,4,1].forEach((id,i)=>H.handle(g,'appoint',i,id));
  ok.equal(g.money,1880);ok.deepEqual(H.families(g).map(f=>f.length),[1,1,5]);
}
function pass(g,n=90,pick=0){
  ok(M.advance(g,'study',0,false,n));
  let limit=20;
  while(g.event){
    ok(limit--);ok(H.valid(g));ok(M.resolve(g,g.event.opts[0].houseVote!=null?pick:g.event.opts.findIndex(o=>o.money+g.money>=0)));
  }
}
{
  const g=family(),seed=g.seed;
  delete g.housebook;g.people.forEach(p=>delete p.mind);
  const a=reload(g),b=reload(g);
  ok.deepEqual(a,b);ok.equal(a.seed,seed);ok.deepEqual(a,reload(a));
  const p=a.people[0],m=p.mind,kind=m.kind;
  M.rename(a,p,'沈','小舟');ok.equal(m.kind,kind);
  H.handle(a,'talk',1);H.handle(a,'talk',1);ok.equal(a.money,1996);
  const c=clone(a),d=clone(a);
  c.people[0].mind.wish=0;d.people[0].mind.wish=0;
  pass(c);for(let i=0;i<90;i++)pass(d,1);
  ok.deepEqual(c.people[0].mind,d.people[0].mind);
  ok.equal(c.people[0].mind.met,1);ok(c.people[0].mind.trust>m.trust);
  const bad=clone(a);bad.people[0].mind.trust=201;ok(!H.valid(bad));
}
{
  let g=family();open(g);
  const [shop,guard,school]=g.housebook.rooms;
  H.handle(g,'appoint',1,3);ok.equal(guard.lead,4);
  H.handle(g,'fund',0);H.handle(g,'draw',0);ok.equal(shop.capital,30);ok.equal(g.money,1880);
  H.handle(g,'mode',2,1);H.handle(g,'pupil',2,7);ok.equal(H.schoolCost(g,g.people[0]),8);
  const old=g.people[6].s[0];
  pass(g);ok(g.people[6].s[0]>old);ok(shop.sent>0);ok.equal(shop.capital+shop.sent,50+shop.last.net);
  H.handle(g,'mode',1,1);g.world.soldiers=20;
  S.handle(g,'build','shachuan');S.handle(g,'route','manila');S.handle(g,'escort','20');S.handle(g,'go','1');
  ok.equal(W.freeSoldiers(g),0);ok.equal(g.sea.voyages[0].officer,4);
  H.handle(g,'appoint',1,2);ok.equal(guard.lead,4);
  pass(g);ok.equal(guard.last,null);g=reload(g);pass(g);ok.equal(W.freeSoldiers(g),20);
  ok.equal(H.escort(g).id,4);
  const bad=clone(g);bad.housebook.rooms[1].lead=3;ok(!H.valid(bad));
}
for(const pick of [0,1,2]){
  let g=family();open(g);pass(g);g.world.soldiers=30;
  H.handle(g,'sign',0);H.handle(g,'sign',1);ok.equal(g.housebook.pledge.signer,3);
  g=reload(g);pass(g,360,pick);ok.equal(g.housebook.pledge.outcome,pick);
  if(pick===2)ok.equal(g.world.soldiers,0);
  ok(M.succession(g,3));pass(g,1);g=reload(g);
  ok.equal(g.housebook.pledge.reader,3);ok.equal(g.housebook.pledge.reply,true);
  pass(g,90);ok.equal(g.logs.filter(l=>l.headline.includes('旧约新章')).length,1);
}
{
  let g=family();g.t=4;
  const p=g.people[2];p.mind.trust=28;g.event=H.petition(g);
  ok.equal(g.event.id,p.id);g=reload(g);ok(M.resolve(g,1));
  ok.equal(g.people[2].mind.trust,34);ok(!H.petition(g));
}
for(const mode of ['easy','real']){
  const g=family(mode);H.handle(g,'appoint',0,1);g.people[0].life=42;
  if(mode==='real'){
    ok(!M.setUnit(g,90));ok(!M.bot(g));ok(!M.advance(g,'study',0,false,7));
    for(let i=0;i<90;i++)pass(g,1);
    ok.equal(g.unit,1);ok.equal(g.housebook.rooms[0].lead,0);
  }else{
    pass(g);ok([3,4].includes(g.housebook.rooms[0].lead));
  }
  reload(g);
}
// 三代以上，家主、管事、生死、血亲和旧约均可读回。
for(let seed=1;seed<=6;seed++){
  let g=M.create(seed,seed%2,'沈',['easy','normal','hard'][seed%3]);
  g.money=50000;L.init(g);H.handle(g,'appoint',0,1);
  for(let y=0;y<100;y++){
    ok(M.bot(g,['civil','military','family'][seed%3],360));
    if(g.end?.type==='win'){g.end=null;g.endless=true;}
    ok(!g.end);
    if(y===1)H.handle(g,'sign',0);
    if(y%5===0)g=reload(g);
  }
  ok(g.transfers>=1);ok(g.housebook.pledge.reply);
}
console.log('分房回归通过 · 心志迁移、单日累计、任职互斥、收徒、随船、三种粮约、隔代回信、现实模式及六组百年传承');
