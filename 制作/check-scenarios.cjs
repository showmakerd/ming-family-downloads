/* 风云开局。node check-scenarios.cjs，另可加 --sample 未占用的文件名.json */
'use strict';
const A=require('node:assert/strict'),M=require('./engine.js'),L=require('./legacy.js');
const W=require('./world.js'),S=require('./sea.js'),X=require('./exam.js'),F=require('./events.js');
const H=require('./houses.js'),D=require('./diplomacy.js');
require('./campaign.js');
const C=require('./court.js'),E=require('./economy.js'),T=require('./scenarios.js');
const play=(id,level='normal',seed=250,story=true)=>{
  const g=M.create(seed,0,'欧阳',level,'景明',id,story);L.init(g);return g;
};
const copy=g=>JSON.parse(JSON.stringify(g));
function verify(g){
  const tag=[g.scenarioId,M.stamp(g),g.event?.title].join('/');
  for(const check of [M.validExtras,M.validCalendar,S.valid,H.valid,D.valid,C.valid,E.valid,T.valid])A(check(g),tag+' '+check.name);
}
function reload(g){
  const h=copy(g),seed=h.seed;A(M.validExtras(h));M.migrate(h);verify(h);A.equal(h.seed,seed);
  const one=copy(h);M.migrate(h);A.deepEqual(copy(h),one);return h;
}
function choose(g,i){
  verify(g);const ev=g.event,save=reload(g);A(M.resolve(g,i),ev.title);
  A(M.resolve(save,i));A.deepEqual(copy(save),copy(g));verify(g);
}
const safe=g=>g.event.scenario?T.auto(g):g.event.opts.findIndex(o=>g.money+o.money>=0);
function clear(g,pick=safe){
  let tries=50;
  while(g.event){A(tries--);choose(g,pick(g));}
}
function to(g,end,unit=90,pick=safe,key='rest'){
  clear(g,pick);
  while(M.stamp(g)<end){
    const was=M.stamp(g);A(M.advance(g,key,0,false,Math.min(unit,end-was)));clear(g,pick);
    A(M.stamp(g)>was&&!g.end);
  }
  A.equal(M.stamp(g),end);verify(g);
}
const scenarios=[['hongzhi',1488,0],['jiajing',1552,5],['longqing',1567,6],['wanli',1592,8],['chongzhen',1632,11]];
for(const [id,y,before] of scenarios)for(const level of Object.keys(M.difficulties)){
  const g=play(id,level),p=M.current(g);
  A.equal(M.stamp(g),0);A.equal(g.startYear,y);A.equal(g.scenarioId,id);
  A.equal(M.date(g)[2],y);A.equal(M.age(g,p),18);A.equal(p.born,-72);
  A.equal(F.history(g).before.length,before);A.equal(S.policy(g).open,y>=1567);
  A.equal(X.isGrandYear(g,1),(y-1480)%3===0);
  A.equal(g.event.scenario,'start');
  if(level==='real'){A(!M.bot(g));A(!M.setUnit(g,7));}
  clear(g);
  if(level==='real')A(!M.advance(g,'rest',0,false,7));
  to(g,360,level==='real'?1:360);
  A.equal(M.age(g,p),19);A.equal(M.date(g)[2],y+1);
  A.equal(g.opening.stage,3);A(!g.editRef);A(!g.resume);A(!g.end);A(g.money>=0);
  A(!g.opening.debt||g.opening.debt.paid);
  console.log(id,level,M.date(g)[0],M.cash(g),'两');
}

// 低风险行商路线，优先选不押注的答复。拓展 20 种组合，每种各 16 个种子。
let checks=0;
for(const s of T.list)for(const lvl of ['easy','normal','hard','real']){
 let points=0;
 for(let seed=1;seed<=16;seed++){
  const g=play(s.id,lvl,seed);
  while(M.stamp(g)<360||g.event){
    const e=g.event;
    if(g.end)throw Error(s.id+lvl+seed);
    if(e){
      const noRisk=e.opts.findIndex(c=>c.money===0&&c.odds===100);
      const fallback=e.opts.findIndex(c=>c.money>=0&&c.odds===100);
      const i=e.scenario==='start'?({hongzhi:0,jiajing:1,longqing:2,wanli:2,chongzhen:1})[s.id]:e.scenario==='turn'?Number(s.id!=='longqing'):e.scenario==='end'?1:e.scenario?T.auto(g):noRisk>=0?noRisk:fallback>=0?fallback:safe(g);
      A(M.resolve(g,i));A(!g.editRef);
    }else A(M.advance(g,'trade',0,false,lvl==='real'?1:Math.min(90,360-M.stamp(g))));
    points++;
    if(points>18000)throw Error('loop');
  }
  A.equal(M.stamp(g),360);A(!g.end&&!g.opening.rescued);verify(g);checks++;
 }
 A(points>0);
}
A.equal(checks,320);console.log(checks,'组首年行商路线，未用修改器及族亲急援');
// 步长不改回款、占用、随机状态与剧情。同一日选择相同，避开按操作条数滚动的日志。
for(const [id] of scenarios){
  const slices=[];
  for(const step of [1,7,30,90,360]){
    const g=play(id);to(g,360,step);
    const p=M.current(g);
    slices.push(copy([g.t,g.day,g.money,g.dust,g.fame,g.seed,p.s,p.part,p.mind,g.opening,g.sea,g.seenHist,
      g.economy.lots,g.economy.market,g.economy.last.totals,g.world.regions,g.diplomacy.links]));
  }
  for(const a of slices)A.deepEqual(a,slices[0],id);
  const skip=play(id,'hard',251,false);A(!skip.event);to(skip,360,360);
  A.equal(skip.opening.path,-1);A.equal(skip.opening.end,-1);
  if(id==='longqing'){A.equal(skip.opening.debt.paid,90);A.equal(skip.sea.completed,0);}
}
console.log('五剧本步长一致，可跳过家书，立户条款保持有效');
{
  const g=play('hongzhi','real');choose(g,1);
  A.equal(g.housebook.rooms[0].lead,1);A.equal(g.money,68);
  to(g,360,1);A(g.housebook.rooms[0].terms>0);
}
{
  const g=play('jiajing');choose(g,1);A.equal(W.freeSoldiers(g),0);
  W.station(g,'fujian',20);A.equal(g.world.regions.find(r=>r.id==='fujian').garrison,0);
  to(g,45,45,h=>h.event.scenario?1:safe(h));A.equal(W.freeSoldiers(g),10);
  to(g,90);A.equal(W.freeSoldiers(g),20);
  to(g,180);A.equal(g.opening.notes.filter(x=>x.title==='卫所补饷').length,2);
}
{
  const g=play('wanli'),r=D.house(g,'r4'),before=r.cash;choose(g,1);A.equal(r.cash,before-4);A(E.buy(g,'rice',7));
  A(E.accept(g,g.economy.orders[0].id));A.equal(E.count(g,'rice'),0);
  const q=E.quote(g,'rice',1).left;to(g,60);
  A.equal(r.cash,before-4-4*(1+E.quote(g,'rice',1).buy));A.equal(E.quote(g,'rice',1).left,q-4);A.equal(E.held(g,'rice'),7);
  to(g,90);A.equal(g.opening.notes.filter(x=>x.title==='辽东回执').length,1);
  const reject=play('wanli');choose(reject,2);to(reject,360);
  A(!reject.opening.notes.some(x=>x.title==='辽东回执'));
  const lost=play('wanli');choose(lost,0);to(lost,90,90,h=>h.event.scenario?1:safe(h));
  A(!lost.opening.notes.some(x=>x.title==='辽东回执'));
}
{
  let g=play('chongzhen');A.equal(E.count(g,'rice'),12);choose(g,2);
  A.equal(g.diplomacy.loan.amount,66);A(E.plan(g,0,1));
  to(g,90,90,h=>h.event.scenario?1:safe(h));A(g.economy.market[0].famine);
  A.equal(g.mods.find(x=>x.id==='famine').val,50);
  g.money=30;g=reload(g);to(g,180);
  A.equal(E.count(g,'rice'),14);A(!g.economy.market[0].famine);
  A(!g.opening.grace);A.equal(g.diplomacy.loan.amount,66);A.equal(g.diplomacy.loan.due,270);
  g.money=30;to(g,270);A.equal(g.diplomacy.loan.amount,72);
  A.equal(g.opening.notes.filter(x=>x.title==='保书兑现').length,1);
}
// 船款到账才有能力还清的边界。旧季账按原始入账顺序倒排，重新加载不再扣一次。
function letter(){
  const g=play('longqing');choose(g,0);A.equal(g.sea.voyages[0].route,'ryukyu');
  A(M.advance(g,'rest',0,false,90));A.equal(M.stamp(g),45);A.equal(g.event.scenario,'turn');
  A.equal(g.resume.left,45);return reload(g);
}
{
  const g=letter();g.money=20;g.event=T.pull(g);
  choose(g,0);clear(g);A.equal(g.opening.debt.paid,90);A(!g.opening.debt.late);
  A.equal(g.sea.completed,1);A.equal(g.property[0],1);
  const rows=g.economy.last.rows;
  A(rows.findIndex(x=>x.kind==='海贸回款')>rows.findIndex(x=>x.label.includes('扣银结清')));
  const h=reload(g),money=h.money;T.settle(h);A.equal(h.money,money);A(!M.resolve(h,0));
  A.equal(h.seenHist.filter(x=>x==='longqing_open').length,1);
}
{
  const g=play('longqing','hard');choose(g,1);
  to(g,45,45,h=>h.event.scenario?1:safe(h));A.equal(g.opening.debt.due,180);
  to(g,180);A.equal(g.opening.debt.paid,180);
  A.equal(g.economy.last.rows.filter(x=>x.cash===-41).length,1);
}
{
  const g=play('longqing','real',170,false);
  to(g,89,1);g.money=5;A(M.advance(g,'rest',0,false,1));
  A.equal(g.event.scenario,'due');A.equal(g.event.opts.length,2);A(g.money>=39);
  choose(g,0);A.equal(g.opening.debt.paid,90);A(g.opening.debt.late);
}
function defaulted(mode='normal'){
  const g=play('longqing',mode);choose(g,2);to(g,45);
  g.money=12;A(M.advance(g,'rest',0,false,45));A.equal(g.event.scenario,'due');
  A.equal(g.opening.debt.late,true);A.match(T.debtText(g),/39 两/);return reload(g);
}
{
  const g=defaulted(),h=copy(g);T.settle(h);A.deepEqual(copy(h),copy(g));
  const loan=copy(g);choose(loan,1);A.equal(loan.opening.debt.method,'转借');A.equal(loan.diplomacy.loan.amount,66);
  choose(g,0);A.equal(g.opening.debt.due,180);A(M.advance(g,'rest',0,false,90));clear(g,h=>{
    if(h.event.scenario==='due'){A(!M.resolve(h,0));return 2;}return safe(h);
  });
  A.equal(g.opening.debt.method,'抵工');A.equal(g.opening.debt.paid,180);
  const easy=defaulted('easy'),f=easy.fame;choose(easy,0);A(easy.opening.rescued);A.equal(easy.fame,f-8);
  const broken=copy(g);broken.opening.debt.paid=0;A(!T.valid(broken));
  const forged=defaulted();forged.event.opts[1].money=888;A(!M.validExtras(forged));
  const loss=play('hongzhi','easy',252,false);loss.money=0;loss.property[0]=0;
  A(M.advance(loss,'rest',0,false,1));A(loss.opening.rescued);loss.money=0;loss.dust=0;
  A(M.advance(loss,'rest',0,false,1));A.equal(loss.end.type,'loss');
}
// 同日风浪与改契必须先后各出现一次，续行与读档不重复抽签。
{
  let storm;
  for(let seed=1;seed<400;seed++){
    const g=play('longqing','normal',seed);A(M.resolve(g,0));A(M.advance(g,'rest',0,false,90));
    if(g.event.commerce){storm=g;break;}
  }
  A(storm);choose(storm,1);A.equal(storm.event.scenario,'turn');choose(storm,1);clear(storm);
  A.equal(M.stamp(storm),90);A.equal(storm.sea.voyages[0].dueDay,120);
  to(storm,180);A.equal(storm.sea.completed,1);A.equal(storm.opening.debt.paid,180);
}
console.log('分房、家丁、粮权、免息保书、回港顺序、风浪改契、逾期催收与补救通过');

for(const h of F.HISTORICAL){
  for(const [year,season,day,expected] of [[h.minYear-1,3,89,false],[h.minYear,0,0,true],[h.maxYear,3,89,true],[h.maxYear+1,0,0,false]]){
    const g=play('hongzhi','normal',1,false);
    g.t=(year-1488)*4+season;g.day=day;g.seed=1;
    A.equal(F.history(g).available.some(x=>x.id===h.id),expected,h.id);
    const event=F.roll(g,M.current(g),'rest');A.equal(event?.histId===h.id,expected,h.id);
  }
}
{
  const g=play('jiajing','easy',230,false),p=M.current(g);
  g.t=(1567-1552)*4-1;g.day=89;A(!S.policy(g).open);g.day=0;g.t++;A(S.policy(g).open);
  A.equal(M.date(g)[0],'隆庆元年');g.t++;g.seed=1;
  A.equal(F.roll(g,p,'rest').histId,'longqing_open');
  const h=play('longqing');choose(h,2);h.t=4;h.seed=1;
  A.notEqual(F.roll(h,M.current(h),'rest')?.histId,'longqing_open');
  A.equal(F.history(h).live.length,1);
}
{
  const g=play('chongzhen','easy',240,false),p=M.current(g);
  p.born=-168;p.rank[1]=5;p.s=[190,190,170,170,180,150];g.fame=220;g.money=8000;
  A(M.advance(g,'office',1,false,1));A.equal(g.end.type,'win');A.equal(g.reign,1633);
  A.equal(M.date(g,4)[0],'承平元年');A(C.continueGame(g));to(g,180);
  if(!g.seenHist?.includes('chongzhen_storm')){
    g.lastEvent=0;g.seed=1;g.event=F.roll(g,p,'rest');A.equal(g.event.title,'北地旱灾');choose(g,0);
  }
  A.deepEqual(g.seenHist,['chongzhen_storm']);A.equal(F.history(g).changed.length,1);
  A.equal(F.history(g).live.length,0);g.seed=1;A(!F.roll(g,p,'rest')?.histId);
  to(g,360);A.equal(M.date(g)[0],'承平元年');
}
{
  const g=play('hongzhi','normal',20,false);to(g,113);
  delete g.opening;delete g.startYear;delete g.scenarioId;
  const a=copy(g);M.migrate(g);A.deepEqual(copy(g),{...a,startYear:1488,scenarioId:'hongzhi'});
  A.deepEqual(M.date(g),M.date(a));A.equal(M.age(g,M.current(g)),M.age(a,M.current(a)));
  g.startYear=1632;A(!T.valid(g));
}
console.log('史事窗口起止、政策、改元、旧日历、史册去重通过');
for(const [id] of scenarios){
  for(const mode of ['civil','military','family','wealth']){
    const g=play(id,'normal',117);
    for(let year=1;year<=150;year++){
      while(M.stamp(g)<360*year){
        const t=M.stamp(g);A(M.bot(g,mode,360*year-t));
        if(g.end?.type==='win')A(C.continueGame(g));clear(g);A(!g.end);A(M.stamp(g)>t);
      }
      verify(g);
      A.equal(new Set(g.people.map(x=>x.id)).size,g.people.length);
      A(g.people.every(x=>x.parents.every(id=>M.byId(g,id))));
      A.equal(g.seenHist?.length||0,new Set(g.seenHist).size);
      A.equal(g.opening.stage,3);
      if(year%50===0)reload(g);
    }
    console.log(id,mode,'150 年',g.transfers,'次交接',Buffer.byteLength(JSON.stringify(g)),'字节');
  }
}
if(process.argv[2]==='--sample'){
  const fs=require('node:fs'),file=process.argv[3];A(file&&file.endsWith('.json'));
  fs.writeFileSync(file,JSON.stringify(letter()),{flag:'wx'});
}
console.log('风云开局专项回归通过');
