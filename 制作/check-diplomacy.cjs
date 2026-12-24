/* 直接加载发布用模块。可选 --sample <文件名> 导出一份隔代春茶测试档。 */
'use strict';
const A=require('node:assert/strict');
const M=require('./engine.js'),L=require('./legacy.js'),W=require('./world.js'),S=require('./sea.js'),X=require('./exam.js'),E=require('./events.js'),H=require('./houses.js');const D=require('./diplomacy.js');

const clone=g=>JSON.parse(JSON.stringify(g));
function check(g){
  A(M.validExtras(g));A(M.validCalendar(g));A(S.valid(g));A(H.valid(g));A(D.valid(g));
  const w=g.world;
  A.equal(new Set(g.people.map(p=>p.id)).size,g.people.length);
  for(const r of w.regions){
    A(r.player>=0&&r.rivalCtrl>=0&&100-r.player-r.rivalCtrl>=0);
    A(Number.isInteger(r.player)&&Number.isInteger(r.rivalCtrl));
  }
  A.equal(w.regions.reduce((n,r)=>n+r.garrison,0)+g.sea.voyages.reduce((n,v)=>n+v.escort,0)+W.freeSoldiers(g),w.soldiers);
  A(g.housebook.rooms.every(r=>!r||r.capital>=0));
  A(Object.values(g.diplomacy.links).every(z=>z.history.length<=8));
}
function reload(g){
  const a=clone(g),seed=a.seed;
  M.migrate(a);check(a);A.equal(a.seed,seed);
  const b=clone(a);M.migrate(b);A.deepEqual(clone(b),clone(a));
  return a;
}
function run(g,days,unit=90,answer=()=>0){
  const end=M.stamp(g)+days;
  let n=days+1000;
  while(g.event||M.stamp(g)<end){
    A(--n>0&&!g.end);
    if(g.event){
      const i=answer(g.event,g);
      A(M.resolve(g,i),g.event?.title);
    }else A(M.advance(g,'rest',0,false,Math.min(unit,end-M.stamp(g))));
  }
  A.equal(M.stamp(g),end);check(g);
}
function family(seed=33){
  const g=M.create(seed,0,'沈','easy','清河');
  g.money=9000;g.kinAuto=false;M.current(g).born=-168;
  g.people.push(M.makePerson(g,1,g.house,2,22,[1]));
  H.init(g);L.init(g);
  return g;
}
function shadow(g,i=0){
  const r=g.world.rivals[i],o=r.ladies.find(l=>l.sex!==g.people[0].sex);
  o.seduced=true;o.loverId=1;
  for(let j=0;j<8&&!o.pregnant;j++)W.handle(g,'tryst',r.id,o.id);
  A(o.pregnant);
}
{
  const g=M.create(33,0,'沈'),r=g.world.regions.find(r=>r.id==='liaodong');
  r.player=50;r.rivalCtrl=50;r.garrison=g.world.soldiers=135;g.t=1;
  W.afterSeason(g);A.deepEqual([r.player,r.rivalCtrl],[53,47]);
  const old=clone(g);old.world.regions.find(q=>q.id===r.id).rivalCtrl=48;
  const h=reload(old);A.equal(h.logs.filter(l=>l.headline==='重核省镇份额').length,1);
  A.equal(h.world.regions.find(q=>q.id===r.id).rivalCtrl,47);
  for(let i=0;i<100;i++){g.t++;W.afterSeason(g);check(g);}
  W.applyEvent(g,g.people[0],{regionId:r.id,regionDelta:-40});
  W.share(r,'rivalCtrl',38);W.applyEvent(g,g.people[0],{regionId:r.id,regionDelta:27});
  check(g);A.equal(r.player,87);A.equal(r.rivalCtrl,13);
  const a=M.create(33,0,'沈'),b=clone(a);
  for(const game of [a,b])game.world.regions.find(r=>r.id==='liaodong').garrison=game.world.soldiers=135;
  b.world.rivals.reverse();b.t=a.t=1;
  W.afterSeason(a);W.afterSeason(b);A.deepEqual(a.diplomacy,b.diplomacy);
  A(a.diplomacy.news.some(v=>/通商/.test(v.line)));
  A(a.diplomacy.news.some(v=>/争夺/.test(v.line)));
  A(a.diplomacy.news.some(v=>/争端/.test(v.line)));
  A.equal(D.bond(a,'r1','r3'),D.bond(a,'r3','r1'));
  a.world.rivals[0].cash=0;W.handle(a,'expand','liaodong');a.t++;W.afterSeason(a);
  A.match(a.world.rivals[0].intent,/休整/);A.match(a.world.rivals[3].intent,/守土/);
  const seen=clone(a.diplomacy);D.afterSeason(a);A.deepEqual(a.diplomacy,seen);
}
function step(unit,mode='easy'){
  const g=M.create(33,0,'欧阳',mode,'怀远'),received=[];
  g.money=50000;g.property[1]=1;
  if(mode==='real'){A(!M.bot(g));A(!M.setUnit(g,7));A(!M.advance(g,'rest',0,false,7));}
  else A(M.setUnit(g,unit));
  run(g,1080,unit,(e,g)=>{
    if(e.envoy){
      received.push([e.envoy,M.stamp(g)]);
      const h=reload(g);A.deepEqual(h.event,e);
    }
    return e.envoy==='rain'?1:0;
  });
  const visits=received.filter(([id])=>/^r\d/.test(id));
  A(visits.length>0);A.equal(visits.length,new Set(visits.map(x=>Math.floor(x[1]/90))).size);
  return clone({received,seed:g.seed,world:g.world,d:g.diplomacy,money:M.cash(g),fame:g.fame});
}
const daily=step(1);
for(const u of [7,30,90,360])A.deepEqual(step(u),daily);
step(1,'real');
console.log('省镇 53/47、百季驻防、五档日历、现实单日、互市争端、邀约顺序通过');
{
  let g=family();const r=g.world.rivals[0],z=D.bond(g,r.id),old=g.money;
  D.handle(g,'visit',r.id);D.handle(g,'visit',r.id);
  A.equal(g.money,old-8);A.equal(z.affinity,4);
  D.handle(g,'trade',r.id);A(!z.trade);z.affinity=50;
  const before=r.cash;D.handle(g,'trade',r.id);A.equal(r.cash,before-30);
  D.handle(g,'ally',r.id);A(D.truce(g,r.id));D.handle(g,'aid',r.id);
  const after=g.money;D.handle(g,'aid',r.id);A.equal(g.money,after);
  A.match(W.handle(g,'expand',r.region),/有约/);
  let reg=g.world.regions.find(t=>t.id===r.region);reg.player=50;reg.rivalCtrl=50;reg.garrison=g.world.soldiers=90;
  run(g,89);g=reload(g);A.equal(D.bond(g,r.id).trade,90);
  run(g,1);A.equal(D.bond(g,r.id).trade,0);A.equal(D.bond(g,r.id).affinity,56);
  reg=g.world.regions.find(t=>t.id===r.region);A.equal(reg.player,50);A.equal(reg.rivalCtrl,50);
  D.handle(g,'trade',r.id);
  D.handle(g,'break',r.id);A(D.truce(g,r.id));
  D.handle(g,'break',r.id,null,null,true);A(!D.truce(g,r.id));
  A.equal(D.bond(g,r.id).trade,0);A.equal(D.bond(g,r.id).affinity,26);A.equal(D.bond(g,r.id).credit,43);
  D.bond(g,r.id).affinity=-40;D.handle(g,'peace',r.id);
  run(g,179);A(D.truce(g,r.id));run(g,1);A(!D.truce(g,r.id));
  D.handle(g,'service','r2');A.equal(g.diplomacy.loan.amount,66);
  run(g,180);A.equal(g.diplomacy.loan,null);
  D.handle(g,'service','r2');g.diplomacy.loan.due=M.stamp(g);g.money=0;D.settle(g);
  A.equal(g.diplomacy.loan.amount,72);g.money=1000;D.handle(g,'repay','r2');A.equal(g.money,928);
  const p=D.student(g),s=p.s[0];D.handle(g,'service','r3');A.equal(p.s[0],s+4);
  W.handle(g,'station',r.region,-90);D.handle(g,'service','r4');A.equal(W.freeSoldiers(g),70);
  D.handle(g,'service','r5');
  S.handle(g,'build','shachuan');S.handle(g,'route','manila');S.handle(g,'escort','30');S.handle(g,'go','1');
  A(g.sea.voyages[0].convoy);A(!g.diplomacy.cover);A.equal(W.freeSoldiers(g),40);
  g=reload(g);run(g,360);A.equal(g.sea.completed,1);A.equal(W.freeSoldiers(g),70);
}

for(const sex of [0,1]){
  const g=M.create(42,sex,'赵');g.money=5000;g.kinAuto=false;
  const p=M.current(g),r=g.world.rivals[0],z=D.bond(g,r.id);
  A.equal(r.surname,'钱');A.equal(r.ladies.filter(l=>l.name===r.heirName).length,1);
  const l=r.ladies.find(t=>t.eligible&&t.sex!==sex);z.affinity=30;
  p.mind.trust=25;A.match(D.refusal(g,r,p,l),/信任/);
  p.mind.trust=70;A.equal(D.refusal(g,r,p,l),'');
  D.handle(g,'marry',r.id,p.id,l.id);
  const q=M.spouse(g,p);A.equal(q.id,l.personId);A.equal(q.origin.key,l.id);
  D.handle(g,'marry',r.id,p.id,l.id);A.equal(g.people.length,2);
  A(M.rename(g,q,'欧阳','竹心').ok);A.equal(l.name,'欧阳竹心');
  const child=M.makePerson(g,sex,g.house,2,18,[1,2]);g.people.push(child);
  A.match(D.refusal(g,r,child,r.ladies.find(t=>t.eligible&&!t.personId&&t.sex!==sex)),/血缘/);
  q.life=M.age(g,q);run(g,90);A.equal(l.death,g.t);A(!M.spouse(g,p));
  const rr=g.world.rivals[2],ll=rr.ladies.find(t=>t.eligible&&t.sex!==sex);
  D.bond(g,rr.id).affinity=50;A.match(D.refusal(g,rr,p,ll),/守丧/);
  run(g,360);p.mind.trust=80;D.handle(g,'marry',rr.id,p.id,ll.id);
  A.equal(M.spouses(g,p).length,2);A.equal(M.spouse(g,p).id,ll.personId);reload(g);
}
{
  let g=family(1);shadow(g);run(g,270);const r=g.world.rivals[0],b=r.bastards[0];
  for(let j=0;j<30&&!b.regency;j++){b.clout=100;W.handle(g,'usurp',r.id,b.id);}
  A(b.regency);A(!D.active(r));A.equal(r.headKey,b.id);
  g.t+=72;
  const h=reload(g);W.handle(h,'release',r.id,b.id);A.equal(h.world.rivals[0].status,'independent');
  A(D.active(h.world.rivals[0]));reload(h);
  W.handle(g,'usurp',r.id,b.id);A(b.ascended);
  W.handle(g,'claim',r.id,b.id);W.handle(g,'claim',r.id,b.id);
  const kid=M.byId(g,b.personId);
  A.equal(g.people.length,3);A(M.rename(g,kid,'陈','若水').ok);A.equal(r.headName,kid.name);
  W.handle(g,'annex',r.id);A.equal(r.status,'annexed');
  const before=r.actionAt,cash=g.money;D.handle(g,'visit',r.id);A.equal(g.money,cash);
  g.t++;W.afterSeason(g);A.equal(r.actionAt,before);reload(g);
}
console.log('盟约与毁约、拆借、书院、驻军护航、双向婚配、改姓、避亲、再婚、亲政与吞并通过');

{
  // 第四季的最后一天，守约方的驻军仍不能侵占对方份额。
  const g=family(),r=g.world.regions.find(q=>q.id==='liaodong');
  r.player=r.rivalCtrl=50;g.world.soldiers=r.garrison=135;
  D.bond(g,'r4').affinity=50;D.handle(g,'ally','r4');run(g,360,360);
  A.deepEqual([r.player,r.rivalCtrl],[50,50]);A(!D.truce(g,'r4'));
  run(g,90);A.deepEqual([r.player,r.rivalCtrl],[53,47]);
}
{
  const g=family();g.property[1]=1;run(g,1);
  const paid=g.money;
  D.handle(g,'break','r1',null,null,true);A.equal(g.money,paid);A.equal(g.diplomacy.tea.net,-30);
  run(g,100);A.equal(g.diplomacy.tea.received,0);
  const r=g.world.rivals[2];D.member(r,r.headKey).death=g.t;
  A(!D.active(r));W.syncKin(g);A(D.active(r));reload(g);
}
function sample(){
  const g=family();g.property[1]=1;
  A(M.advance(g,'rest',0,false,1));A.equal(g.event.envoy,'tea');
  const start=g.money;
  A(M.resolve(g,0));A.equal(start-g.money,30);
  A(M.succession(g,2));
  const r=g.world.rivals[0];D.member(r,r.headKey).age=78;
  A(M.advance(g,'rest',0,false,45));A.equal(g.event.envoy,'rain');
  return reload(g);
}
for(const i of [0,1,2]){
  let g=sample(),t=g.diplomacy.tea;
  const start=t.start;
  A.equal(M.stamp(g)-start,45);
  const invalid=clone(g);invalid.event.opts[2].money=5000;A(!M.validExtras(invalid));
  A(M.resolve(g,i));
  if(i!==2){
    const due=t.due;
    run(g,due-M.stamp(g)-1);g=reload(g);
    A.notEqual(g.world.rivals[0].headName,g.diplomacy.tea.partner);
    A(M.advance(g,'rest',0,false,1));
  }
  A.equal(g.event.envoy,'letter');A.equal(g.event.id,2);
  g=reload(g);A(M.resolve(g,0));t=g.diplomacy.tea;
  A.equal(t.signer,1);A.equal(t.decider,2);A.equal(t.settler,2);A.equal(t.reply.who,2);
  A.equal(t.net,[18,18,20][i]);A.equal(t.end-start,[90,120,45][i]);
  A.equal(t.received,[60,48,50][i]);A.equal(t.paid,[42,30,30][i]);
  A.equal(D.bond(g,'r1').affinity,[22,15,-15][i]);
  const before=clone(t);run(g,360);A.deepEqual(t,before);
  console.log(t.decision,'第',t.end-start,'天，项目净得',t.net,'两');
}
{
  const g=family();g.property[1]=1;g.day=44;g.people[0].life=42;
  A(M.advance(g,'rest',0,false,1));A(M.resolve(g,0));
  A(M.advance(g,'rest',0,false,45));A.equal(g.head,2);A.equal(g.event.envoy,'rain');
  A(M.resolve(g,1));run(g,75);A.equal(g.diplomacy.tea.reply.who,2);
  const h=family();h.property[1]=1;
  run(h,130,90);A(!h.diplomacy.tea.reply);A(M.succession(h,2));
  A.equal(h.event.envoy,'letter');A(M.resolve(h,1));reload(h);
  const a=family();a.property[1]=1;run(a,360,360,()=>1);A.equal(a.diplomacy.tea.state,'declined');
}
{
  // 构造 v2.1 的实际字段布局，四种旧业务共存，升级不消耗主随机数。
  delete globalThis.Diplomacy;
  let g=family();
  shadow(g,3);H.handle(g,'appoint',0,2);
  A(M.advance(g,'rest',0,false,360));while(g.event)A(M.resolve(g,0));
  H.handle(g,'sign',0);g.world.soldiers=50;
  S.handle(g,'build','shachuan');S.handle(g,'route','malacca');S.handle(g,'escort','30');S.handle(g,'go','1');
  g.people[1].mind.trust=29;g.event=H.petition(g);A(g.event);
  A(!g.diplomacy);globalThis.Diplomacy=D;
  g=reload(g);A.equal(g.world.rivals[3].bastards.length,1);A.equal(g.sea.voyages.length,1);
  A(M.resolve(g,1));run(g,360,360);
  A.equal(g.sea.completed,1);A.equal(g.housebook.pledge.outcome,0);A.equal(g.diplomacy.tea.net,18);
  A(M.succession(g,2));run(g,360);
  A(g.housebook.pledge.reply);A.equal(g.diplomacy.tea.reply.who,2);
  A.equal(g.logs.filter(l=>l.headline.includes('旧约新章')).length,1);
  A.equal(g.logs.filter(l=>l.body.includes('验茶付清')).length,1);
  A.equal(g.sea.completed,1);reload(g);
  const bad=clone(g);bad.diplomacy.links.home_r1.credit=118;A(!D.valid(bad));
}
for(const [i,mode] of ['civil','military','family','wealth'].entries()){
  let g=M.create(225+i,i%2,'沈');g.money=50000;L.init(g);
  for(let j=0;j<150;j++){
    A(M.bot(g,mode,360));
    if(g.end?.type==='win'){g.end=null;g.endless=true;D.resume(g);}
    A(!g.end);check(g);
    if(j%10===0)g=reload(g);
  }
  A(g.transfers>0);
  A(g.world.rivals.every(r=>r.ladies.length<20));A(JSON.stringify(g).length<1500000);
  console.log(mode,'托管 150 年，传家',g.transfers,'次，存档',Buffer.byteLength(JSON.stringify(g)),'字节');
}
if(process.argv[2]==='--sample')require('node:fs').writeFileSync(process.argv[3],JSON.stringify(sample()),{flag:'wx'});
console.log('两代茶约、签约人故去、旧档并发与长期托管通过');
