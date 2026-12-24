// 联合加载网页中的模块，核对跨模块的进度与事件。
const A=require('node:assert/strict');
const M=require('./engine.js'),L=require('./legacy.js'),Seasons=require('./seasons.js');
const W=require('./world.js'),S=require('./sea.js'),X=require('./exam.js'),E=require('./events.js'),H=require('./houses.js');
function reload(g){
  const h=JSON.parse(JSON.stringify(g));
  A(M.validExtras(h),'事件或世交异常 '+h.event?.title);
  A(S.valid(h),'舰队存档异常');
  M.migrate(h);A(H.valid(h));A(M.validCalendar(h),'日历异常');
  return h;
}
function settle(g){
  let n=0;
  while(g.event){
    A(++n<32);
    A(M.resolve(g,g.event.opts.findIndex(o=>g.money+o.money>=0)),g.event?.title);
  }
}
{
  const g=M.create(15),p=M.current(g);
  p.rank[0]=2;A(M.openOffice(g,0,2));M.resolve(g,1);
  W.applyEvent(g,p,{demote:true});
  const h=reload(g);
  A.equal(h.people[0].rank[0],1);A.equal(h.connections[0].bond,2);
  A(M.advance(h,'study'));h.connections.push(h.connections[0]);A(!M.validExtras(h));
}
{
  let g=M.create(56);g.t=5;g.hooks=[{id:'ningwang_loyal',dueT:6},{id:'foreign_debt',dueT:6}];
  g.people[0].rank[0]=2;
  A(M.advance(g,'study'));A.equal(g.event.title,'鹿鸣宴后');A.equal(g.hooks.length,2);
  g=reload(g);A(M.resolve(g,1));A.match(g.event.title,/王阳明/);
  A.equal(g.hooks.length,1);g=reload(g);A(M.resolve(g,0));A(g.event);
  settle(g);A.equal(g.hooks.length,0);A(!g.inbox);
  // 同一年度日程中出生、海上事件、朝廷、世交与伏笔按序结算，中途存读档。
  g=M.create(17);g.money=10000;
  while(!M.spouse(g,M.current(g))){M.advance(g,'love',0,true);}
  g.expect=[{parents:[1,2],t:g.t+1,day:0}];g.people[0].rank[0]=2;
  g.hooks=[{id:'ningwang_loyal',dueT:g.t+1}];
  const sea=S.voyageEvent,risk=W.riskEvent;
  const dummy=title=>({title,id:1,kind:'大事',story:title,opts:[M.choice('甲'),M.choice('乙')]});
  S.voyageEvent=()=>dummy('出海');W.riskEvent=()=>dummy('查访');
  M.advance(g,'study',0,false,360);
  for(const title of ['一份传家礼','出海','查访','鹿鸣宴后','王阳明']){
    A(g.event.title.includes(title),g.event.title);
    if(title==='查访'){W.riskEvent=risk;S.voyageEvent=sea;}
    g=reload(g);A(M.resolve(g,0));
  }
  settle(g);A(!g.resume);A(!g.inbox);
}
{
  const g=M.create(6);g.money=5000;W.handle(g,'recruit','30');
  for(let i=0;i<2;i++)S.handle(g,'build','shachuan');
  S.handle(g,'escort','30');S.handle(g,'route','malacca');
  S.handle(g,'go','1');S.handle(g,'go','2');W.handle(g,'station','yingtian',50);
  A.equal(g.sea.voyages.length,1);A.equal(W.freeSoldiers(g),0);
  A.equal(g.world.regions.reduce((a,r)=>a+r.garrison,0),0);
  W.handle(g,'dismiss','30');A.equal(g.world.soldiers,30);
  const odds=g.sea.voyages[0].safeOdds;
  W.applyEvent(g,M.current(g),{soldiers:-30});
  A.equal(g.sea.voyages[0].escort,0);A(g.sea.voyages[0].safeOdds<odds);reload(g);
  const old=structuredClone(g);delete old.sea.ledger;
  Object.assign(old.sea.voyages[0],{startT:0,dueT:2,escort:30});
  const h=reload(old);A.equal(h.sea.voyages[0].dueDay,180);A.equal(h.sea.voyages[0].escort,0);
}
for(const n of [1,7,30,90,360]){
  for(const day of [0,89]){
    const g=M.create(22);M.setUnit(g,n);g.money=4000;g.day=day;g.world.soldiers=30;
    S.handle(g,'build','shachuan');S.handle(g,'escort','30');S.handle(g,'go',1);
    const v=g.sea.voyages[0];A.equal(v.dueDay,day+90);v.safeOdds=0;
    while(g.sea.voyages.length){A(M.advance(g,'study'));settle(g);}
    const bill=g.sea.ledger[0];A.equal(bill.day,day+90);A(bill.net<0);
    A.equal(g.sea.totalProfit,bill.gain-bill.cost-bill.repair);A.equal(W.freeSoldiers(g),30);reload(g);
  }
  const g=M.create(51,0,'李',n===1?'real':'easy');M.setUnit(g,n);
  g.money=1000;M.current(g).s[0]=130;g.fame=100;
  const h=structuredClone(g);A(M.advance(h,'office',0));settle(h);
  const s=X.start(g,M.current(g));A(s);A(X.pickStyle(g,'bagu'));
  A(X.answerClassic(s.classic.ans));A(X.answerEssay(g,0));settle(g);
  A.equal(M.stamp(g),n);A.equal(M.stamp(h),n);A.equal(g.money,h.money);
  A.equal(g.people[0].examAt,h.people[0].examAt);reload(g);
}
{
  const p=M.create(1).people[0];p.genes=[{id:'beauty',tier:2},{id:'vital',tier:2}];
  const before=p.s[4],life=p.life;M.awaken(p);A.equal(p.s[4],before+10);A.equal(p.life,life);
  M.awaken(p);A.equal(p.s[4],before+10);A.equal(p.life,life+8);
}
for(const sex of [0,1]){
  const g=M.create(1,sex,'陈');g.money=9000;
  const rv=g.world.rivals[0],other=rv.ladies.find(q=>q.sex!==sex);
  other.seduced=true;other.loverId=1;
  for(let i=0;i<8&&!other.pregnant;i++)W.handle(g,'tryst',rv.id,other.id);
  A(other.pregnant);
  for(let i=0;i<3;i++){g.t++;W.afterSeason(g);}
  const b=rv.bastards[0],p=g.people[0];
  A.equal(b.motherName,sex?p.name:other.name);A.equal(b.fatherName,sex?other.name:p.name);
  for(let i=0;i<30&&!b.regency;i++){b.clout=100;W.handle(g,'usurp',rv.id,b.id);}
  A(b.regency);A.equal(rv.tribute,0);A(!b.ascended);
  g.t+=72;W.handle(g,'usurp',rv.id,b.id);A(b.ascended);A(rv.tribute>0);
  W.handle(g,'claim',rv.id,b.id);W.handle(g,'claim',rv.id,b.id);
  A.equal(g.people.length,2);A.equal(M.age(g,g.people[1]),18);
  A(M.rename(g,g.people[1],'陈','若水').ok);A.equal(rv.headName,'陈若水');reload(g);
  g.people[1].death=g.t;W.afterSeason(g);A.equal(rv.tribute,0);
}
{
  const g=M.create(1701);L.init(g);g.money=5000;
  for(let i=0;!g.end&&i<90;i++)A(M.bot(g,'military'));
  A(g.court);g.end=null;g.endless=true;
  for(const [year,name] of [[1509,'南巡之议'],[1567,'市舶新政']]){
    g.t=(year-1488)*4;g.lastEvent=0;g.hooks=[];g.seed=1;
    const e=E.roll(g,M.current(g),'study');
    A.equal(e.title,name);A.equal(e.id,g.court.ruler);
  }
}
console.log('联合回归通过 · 降官读档、并发剧情、护航、五档日历与应试、血脉、两府血亲及摄政、新朝史事');
