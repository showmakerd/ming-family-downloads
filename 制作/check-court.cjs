/* 江山与家业 · 同时加载双端共用的全部玩法模块。 */
'use strict';
const A=require('node:assert/strict');
const M=require('./engine.js'),L=require('./legacy.js'),W=require('./world.js'),S=require('./sea.js'),X=require('./exam.js'),E=require('./events.js'),H=require('./houses.js');const D=require('./diplomacy.js');const B=require('./campaign.js'),C=require('./court.js');
function win(route=1,seed=230,mode='easy'){
 const g=M.create(seed,0,'欧阳',mode,'景明');g.money=3500;g.fame=222;const p=M.current(g);p.born=-168;p.rank[route]=5;p.s=[190,190,170,170,180,150];L.init(g);
 if(!M.advance(g,'office',route,false,1)||g.end?.type!=='win')throw Error('promotion');
 return g;
}
function household(route=1,seed=230){
 const g=win(route,seed);
 for(const [j,years] of [22,17,23,24].entries()){const q=M.makePerson(g,j%2,g.house,2,years,[1]);q.s[0]=99;q.s[1]=108;g.people.push(q);}
 H.init(g);g.kinAuto=false;g.world.soldiers=120;D.bond(g,'r4').ally=360;
 return g;
}

const copy=g=>JSON.parse(JSON.stringify(g));
function verify(g){
  A(M.validExtras(g),'事件');A(M.validCalendar(g),'日历');A(S.valid(g),'船队');A(H.valid(g),'分房');A(D.valid(g),'世家');A(C.valid(g),'朝政');
  const s=g.council;
  A.equal(g.people.filter(p=>p.rank[1]===6).length,g.court?1:0);
  A.equal(M.alive(g).filter(p=>p.rank[0]===6).length,s.chief?1:0);
  if(g.court){
    const b=s.book;
    A.equal(b.opening+b.taxes+b.extra-b.publicCost-b.grant-b.out,g.court.treasury*90+g.court.remainder);
    A.equal(M.ruler(g).death,null);
  }
  const sum=g.world.regions.reduce((n,r)=>n+r.garrison,0)+g.sea.voyages.reduce((n,v)=>n+v.escort,0);
  A.equal(W.freeSoldiers(g)+sum+B.guard(g),g.world.soldiers);
  A(g.world.regions.every(r=>r.player+r.rivalCtrl<=100));
  A.equal(B.free(g)+(s.army.active?.men||0),s.army.total);
  A(g.housebook.rooms.every(r=>!r||r.capital>=0));
}
function reload(g){
  const h=copy(g),seed=h.seed;
  A(M.validExtras(h));M.migrate(h);verify(h);A.equal(seed,h.seed);
  const a=copy(h);M.migrate(h);A.deepEqual(copy(h),a);
  return h;
}
function clear(g,select=()=>0){
  let n=40;
  while(g.event){
    A(n-->0);verify(g);
    const k=select(g.event,g);
    A(M.resolve(g,k),g.event?.title);
  }
}
function run(g,days,unit=90,select=()=>0){
  const end=M.stamp(g)+days;
  clear(g,select);
  while(M.stamp(g)<end){
    A(M.advance(g,'rest',0,false,Math.min(unit,end-M.stamp(g))));
    clear(g,select);
  }
  A.equal(M.stamp(g),end);verify(g);
}
for(const route of [0,1]){
  const a=win(route);
  verify(a);A.equal(C.successionList(a).length,0);A(!C.continueGame(a,'pass',555));
  A(a.end);A(C.continueGame(a));A(a.endless&&!a.end);
  const g=household(route);g.people[1].branch=true;
  A(!C.continueGame(g,'pass',3));A(g.end);
  A(C.continueGame(g,'pass',2));A.equal(g.head,2);A.equal(g.endless,true);
  A.equal(g.court?.ruler,route?1:undefined);A.equal(C.chief(g)?.id,route?undefined:1);reload(g);
  const b=household(route),kid=b.people[2];
  kid.born=-71;kid.bornDay=10;
  A(C.continueGame(b,'guide',kid.id,1));A.equal(b.head,1);
  run(b,98);A(M.advance(b,'rest',0,false,1));A.equal(b.event.dispatch,'adult');
  const h=reload(b);clear(h);A.equal(h.head,1);A(h.council.guide.notified);
  run(h,90);A(C.continueGame(h,'pass',3));A.equal(h.head,3);A(!h.council.guide);
  const c=household(route);A(C.continueGame(c,'guide',3,0));c.people[2].life=17;run(c,89);
  A(!c.council.guide);A(!C.successionList(c).includes(c.people[2]));reload(c);
}
{
  const g=household(0);
  C.continueGame(g);
  A(!C.order(g,2));A(!C.appoint(g,0,'p5'));
  A(C.propose(g,4));A(!C.propose(g,5));A(!C.passSeal(g,2));
  const h=reload(g),money=h.money;
  A(C.approve(h));A(!C.approve(h));A.equal(h.money,money);A(!h.court);
  run(h,89);A(h.council.review);A.equal(h.council.case,null);
  A(C.passSeal(h,2));A.equal(h.head,1);A.equal(h.council.chief,2);A.equal(h.council.seals[0].until,M.stamp(h));reload(h);
}
{
  const g=household();C.continueGame(g);
  g.people[1].rank[0]=6;C.sync(g);const c=g.court;
  const money=c.treasury;
  A(C.propose(g,4));A(!M.decree(g,1));A(!B.launch(g,0));A(!C.appoint(g,1,'p4'));
  A(C.approve(g));A.equal(c.treasury,money-100000);A(!C.approve(g));
  run(g,89);A(C.passSeal(g,4));A.equal(c.ruler,1);
  A(C.appoint(g,1,'p5'));A(!C.appoint(g,0,'p5'));A(!B.generals(g).includes('p5'));
  H.handle(g,'appoint',1,5);A(!g.housebook.rooms[1]);run(g,90);
  A(!C.appoint(g,0,'p5'));A(C.appoint(g,1,''));A(g.council.changes.length>0);reload(g);
  run(g,90);A(C.propose(g,C.motion(g).options[0]));A(C.approve(g,false));A.equal(g.council.case.phase,'denied');
}
for(let k=0;k<C.laws.length;k++){
  let g=household();C.continueGame(g);const before=g.court.treasury,publicCash=g.money;
  A(C.order(g,k));A.equal(g.court.treasury,before-C.laws[k][1]);A.equal(g.money,publicCash);
  A(!C.order(g,k));A(!M.decree(g,1));g=reload(g);
  run(g,90);
  if(k>=10)A.equal(g.council[k===10?'wall':'port'],1);
  if(k===2||k===3)A.equal(C.rates(g).tax,k===2?60000:-90000);
}
for(const i of [0,1,2]){
  const g=win();C.continueGame(g);
  const amount=g.court.treasury;A(M.decree(g,i));A(!C.order(g,2));A.equal(g.court.treasury,amount-M.edicts[i].cost);reload(g);
}
console.log('双线传承、五类人选、内阁交印及批复、六部任免、十二项政务和原三诏通过');
{
  let g=household();C.continueGame(g);
  H.handle(g,'appoint',0,4);A.equal(g.housebook.rooms[0].lead,4);
  const ally=D.bond(g,'r4').ally;
  A(M.royal(g,'heir',2));A(M.royal(g,'abdicate',2));A.equal(g.head,1);
  A(M.royal(g,'heir',3));g.people[1].life=22;
  g.people[2].born=-71;g.people[2].bornDay=34;
  run(g,89);A.equal(g.court.ruler,3);A(g.council.regent);A.equal(g.housebook.rooms[0].lead,4);A.equal(D.bond(g,'r4').ally,ally);
  g=reload(g);const regent=g.council.regent;A.equal(regent,'p5');g.people[4].s[2]=15;C.sync(g);A.notEqual(g.council.regent,regent);
  A(C.order(g,4));run(g,33);
  A(M.advance(g,'rest',0,false,1));A.equal(g.event.dispatch,'return');g=reload(g);
  clear(g);A.equal(g.council.regent,'');
  A(M.royal(g,'heir',4));A(M.royal(g,'abdicate',4));A.equal(g.court.history.length,4);
  for(let i=1;i<4;i++)A.equal(g.court.history[i].since,g.court.history[i-1].until);
  A.equal(g.head,1);A.equal(g.court.ruler,4);verify(g);
}
console.log('连续三次换帝、摄政替换、还政、分房与盟约承继通过');

for(let k=0;k<4;k++){
  let g=win(1,1);C.continueGame(g);
  if(k===3)C.edit(g,0);
  const saved=g.court.treasury,begin=g.council.book.out,men=g.council.army.total;
  const area=g.world.regions.find(r=>r.id==='liaodong');area.player=28;
  if(k===3)A(!B.launch(g,0));
  A(B.launch(g,k));A(!B.launch(g,k));A(!M.decree(g,2));
  A.equal(g.court.treasury,saved-B.plans[k].cost);
  g=reload(g);A.equal(B.free(g),men-B.plans[k].men);
  if(k!==3){
    if(k!==2){
      run(g,29);g=reload(g);A(M.advance(g,'rest',0,false,1));A.equal(g.event.dispatch,'supply');
      g=reload(g);A(!B.march(g,3));clear(g);
    }else run(g,30);
    g=reload(g);run(g,59);g=reload(g);run(g,1);
  }else{
    A.equal(g.world.regions.find(r=>r.id==='liaodong').player,20);
    const family=g.money;A(M.advance(g,'rest',0,false,1));A.equal(g.event.dispatch,'fund');const h=reload(g);clear(h);
    A(h.court.treasury>0);A(!h.end);A(h.money-family<1000);
  }
  const a=g.council.army.last;
  if(k===1){A.equal(a.loss,240);A.equal(a.back,2760);}
  A.equal(B.free(g),men-a.loss);A.equal(a.loss+a.back,a.men);
  A.equal(g.council.book.out,begin+a.paid*90);verify(g);
  console.log(B.plans[k].name,'预付',a.paid,'损失',a.loss,'归队',a.back);
}
{
  let g=household();C.continueGame(g);g.money=15000;
  W.handle(g,'station','liaodong',40);
  S.handle(g,'build','shachuan');S.handle(g,'route','malacca');S.handle(g,'escort','30');S.handle(g,'go','1');
  A.equal(W.freeSoldiers(g),50);A(B.launch(g,1,'p2',30));A.equal(W.freeSoldiers(g),20);
  A(!C.staff(g).includes('p2'));A(!M.royal(g,'heir',2));A(!M.succession(g,2));
  H.handle(g,'appoint',1,2);A(!g.housebook.rooms[1]);
  W.handle(g,'station','liaodong',30);A.equal(W.freeSoldiers(g),0);g=reload(g);
  A(M.royal(g,'heir',5));A(M.royal(g,'abdicate',5));A.equal(g.council.army.active.emperor,5);
  D.handle(g,'break','r4',null,null,true);B.sync(g);A(!g.council.army.active.support);
  g.people[1].life=22;run(g,89);A.equal(g.council.army.active.general,'e10');
  g=reload(g);run(g,1);A.equal(W.freeSoldiers(g),30);A.equal(g.sea.voyages.length,1);
  run(g,90);A.equal(W.freeSoldiers(g),60);A.equal(g.sea.completed,1);
}
{
  const g=household();C.continueGame(g);A(B.launch(g,1,'p2'));
  A(M.advance(g,'rest',0,false,30));A.equal(g.event.dispatch,'supply');
  const test=copy(g);test.event.opts[1].money=99;A(!M.validExtras(test));
  const low=copy(g);low.council.army.active.men=1;A(!C.valid(low));
  const poor=copy(g);poor.council.book.extra=1;A(!C.valid(poor));
  // 固定战报种子，触发一次轻装遇伏，副将接管后继续原行程。
  for(let seed=1;seed<1000;seed++){
    const rng={seed};M.random(rng,1,100);
    if(M.random(rng,1,100)<=6){g.seed=seed;break;}
  }
  A(M.resolve(g,1));A.equal(g.people[1].death,g.t);A.equal(g.council.army.active.general,'e10');
  run(reload(g),60);
}
function calendar(unit){
  let g=win(1,1);C.continueGame(g);g.money=80000;g.property[1]=1;
  const events=[];A(B.launch(g,1));A(M.setUnit(g,unit));
  run(g,360,unit,e=>{events.push([e.title,M.stamp(g)]);return e.envoy==='rain'?1:0;});
  A.equal(events.filter(e=>e[0].includes('粮道分歧')).length,1);
  A.equal(g.diplomacy.tea.net,18);reload(g);
  return copy([events,g.seed,g.council.army,g.court,g.council.book,M.cash(g)]);
}
const one=calendar(1);
for(const n of [7,30,90,360])A.deepEqual(calendar(n),one);
{
  const g=win(1,1,'real');C.continueGame(g);A(!M.bot(g));A(!M.advance(g,'rest',0,false,7));A(B.launch(g,1));
  run(g,29,1);A(M.advance(g,'rest'));A.equal(g.event.dispatch,'supply');A(!g.resume);
  A(!M.advance(g,'rest'));A(!M.bot(g));const h=reload(g);A(M.resolve(h,1));run(h,60,1);
  A(h.council.army.last);verify(h);
}
{
  const g=win();C.continueGame(g);
  // 单日只把内帑净额计入公账，演武与官军动用的国库支出均不扣家银。
  const family=g.money*90+g.dust,before=g.court.treasury*90+g.court.remainder;
  const b=M.budget(g),balance=M.balance(g),expense=M.plan(g,M.current(g),'rest').cost;
  A(B.launch(g,1));run(g,1);
  A.equal(g.money*90+g.dust,family+balance.net-expense);
  A.equal(g.court.treasury*90+g.court.remainder,before+b.taxes-b.publicCost-b.grant-240000*90);
  A.equal(balance.grant-balance.palace,b.grant-b.palace);
}
{
  // 无朝政模块的旧格式。粮约、在航船、雨损与跨季续行同时存在。
  delete globalThis.Council;
  const g=win();g.end=null;g.endless=true;g.money=9000;
  H.handle(g,'appoint',0,1);g.world.soldiers=50;
  A(M.advance(g,'rest',0,false,89));while(g.event)A(M.resolve(g,0));
  S.handle(g,'build','shachuan');S.handle(g,'route','malacca');S.handle(g,'escort','30');S.handle(g,'go','1');
  A(M.advance(g,'rest',0,false,90));while(g.event)A(M.resolve(g,0));
  H.handle(g,'sign',0);A(g.housebook.pledge);A(M.advance(g,'rest',0,false,90));A.equal(g.event.envoy,'rain');
  A(!g.council);globalThis.Council=C;
  const h=reload(g);A.equal(h.sea.voyages.length,1);A.equal(h.event.envoy,'rain');
  clear(h);run(h,180);A.equal(h.sea.completed,1);A.equal(h.housebook.pledge.outcome,0);
  A.equal(h.diplomacy.tea.net,18);
  A.equal(h.logs.filter(l=>l.body.includes('验茶付清')).length,1);
}
console.log('中途换帝、断盟、阵亡、押运、私兵互斥、五档日历、现实单日及旧档回读通过');

{
  // 金库与战场同日急报只排队一次，换代后仍可导出在途订单。
  let g=household(1,1);C.continueGame(g);A(B.launch(g,1));
  run(g,29);C.edit(g,0);A(M.advance(g,'rest',0,false,1));A.equal(g.event.dispatch,'supply');
  g=reload(g);A(M.resolve(g,0));A.equal(g.event.dispatch,'fund');g=reload(g);A(M.resolve(g,1));
  A.equal(g.council.queue.length,0);run(g,60);A.equal(D.bond(g,'r4').affinity,6);
  A.equal(g.council.army.last.back+g.council.army.last.loss,3000);
}
for(const [i,mode] of ['civil','military','family','wealth'].entries()){
  let g=M.create(423+i,i%2,'沈');g.money=80000;L.init(g);
  for(let j=0;j<150;j++){
    A(M.bot(g,mode,360));
    if(g.end?.type==='win')A(C.continueGame(g));
    A(!g.end);verify(g);
    if(j%10===0)g=reload(g);
  }
  A(g.council.news.length<=48);A(g.council.changes.length<=36);A(g.transfers>0);
  const bytes=Buffer.byteLength(JSON.stringify(g));A(bytes<1500000);
  console.log(mode,'托管 150 年，传家',g.transfers,'次，存档',bytes,'字节');
}
if(process.argv[2]==='--sample'){
  const g=household(1,1);C.continueGame(g,'guide',3,0);H.handle(g,'appoint',0,4);
  A(B.launch(g,1,'p2',30));A(M.advance(g,'rest',0,false,90));
  A.equal(g.event.dispatch,'supply');
  require('node:fs').writeFileSync(process.argv[3],JSON.stringify(reload(g)),{flag:'wx'});
}
console.log('朝政与军务专项回归通过');
