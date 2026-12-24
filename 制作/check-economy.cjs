/* 百业兴隆。固定种子对照游戏日历、仓货、合同与往来。 */
'use strict';
const A=require('node:assert/strict'),M=require('./engine.js'),L=require('./legacy.js'),W=require('./world.js'),S=require('./sea.js');
require('./exam.js');require('./events.js');
const H=require('./houses.js'),D=require('./diplomacy.js'),B=require('./campaign.js'),C=require('./court.js'),E=require('./economy.js');
const copy=x=>JSON.parse(JSON.stringify(x));
function game(seed=240,mode='easy'){
 const g=M.create(seed,0,'欧阳',mode,'景明');L.init(g);g.money=8000;g.property=[2,2,2];g.kinAuto=false;
 return g;
}
function verify(g){
 A(M.validExtras(g),'事件');A(M.validCalendar(g));A(H.valid(g));A(S.valid(g));A(D.valid(g));A(C.valid(g));A(E.valid(g),'货账');
}
function reload(g){
 const h=copy(g),seed=h.seed;A(M.validExtras(h));M.migrate(h);verify(h);A.equal(h.seed,seed);
 const first=copy(h);M.migrate(h);A.deepEqual(copy(h),first);return h;
}
function clear(g,pick=()=>0){
 let n=50;
 while(g.event){A(n--);verify(g);A(M.resolve(g,pick(g.event,g)),g.event?.title);}
}
function go(g,days,unit=90,pick=()=>0){
 const end=M.stamp(g)+days;clear(g,pick);
 while(M.stamp(g)<end){A(M.advance(g,'rest',0,false,Math.min(unit,end-M.stamp(g))));clear(g,pick);}
 A.equal(M.stamp(g),end);verify(g);
}
{
 const g=game(),before=M.balance(g);delete g.economy;
 const h=reload(g);A.deepEqual(M.balance(h),before);
 A(E.plan(h,1,1));A.deepEqual(M.balance(h),before);
 go(h,90);A.equal(E.count(h,'leaf'),0);A.equal(h.economy.active[1],1);
 A.equal(M.balance(h).land,[2,1,2].reduce((a,n,i)=>a+n*M.yieldOf(h,i),0));
 go(h,90);A.equal(E.count(h,'leaf'),5);
}
{
 const g=game(),id=g.economy.orders[1].id;
 A(E.buy(g,'tea',10,0));A(E.accept(g,id));A(!E.accept(g,id));A.equal(E.count(g,'tea'),4);
 A(!E.sell(g,'tea',5,0));A(E.sell(g,'tea',4,0));A(E.cancel(g,id));A(!E.cancel(g,id));
 A.equal(E.count(g,'tea'),6);reload(g);
}
A.equal(E.net(210,120,15,10),65);

// 分仓拆批及退押。已交付部分待回款，先前货物不再记一次支出。
{
 let g=game(),o=g.economy.orders[1],a=E.quote(g,'tea',0),b=E.quote(g,'tea',1);
 A(E.buy(g,'tea',3));A(E.buy(g,'tea',7,1));const start=g.money;
 A(E.accept(g,o.id));A.equal(E.cost(o.hold),3*a.buy+3*b.buy);
 A(E.send(g,o.id,2));A.equal(g.money,start-6-4+2);A.equal(E.held(g,'tea'),4);
 A(E.cancel(g,o.id));A.equal(E.count(g,'tea'),8);
 A.equal(g.economy.lots[0].unit,a.buy);A.equal(g.economy.lots[0].n,1);
 g=reload(g);go(g,2);A.equal(g.economy.bills.length,1);go(g,1);
 const r=g.economy.book.rows.find(x=>x.kind==='订单回款');
 A.equal(r.day,3);A.equal(r.profit,r.cash-2*a.buy-4);A.equal(g.economy.bills.length,0);
 const h=reload(g);A(!E.send(h,o.id,2));A(!E.accept(h,o.id));
}
{
 const g=game();A(E.buy(g,'tea',10));A(E.accept(g,2));go(g,30);
 A.equal(E.count(g,'tea'),10);A.equal(g.economy.orders[1].state,'违约');A.equal(g.economy.book.profit,-6);
}
function sail(g,route='ryukyu',cargo='tea'){
 S.handle(g,'build','shachuan');const id=g.sea.ships.at(-1).id;
 S.handle(g,'cargo',cargo);S.handle(g,'route',route);S.handle(g,'go',id);
 const v=g.sea.voyages.find(v=>v.shipId===id);A(v);return v;
}
{
 let g=game();A(E.buy(g,'tea',10));let start=g.money;const v=sail(g);
 A.equal(g.money,start-85-15);A.equal(E.transit(g,'tea'),10);
 S.handle(g,'go',v.shipId);A.equal(g.money,start-100);
 v.safeOdds=0;
 A(M.advance(g,'rest',0,false,90));while(g.event&&!g.event.commerce)A(M.resolve(g,g.event.envoy==='rain'?1:0));A.equal(M.stamp(g),45);A(g.event.commerce);
 g=reload(g);A(M.resolve(g,1));clear(g);A.equal(M.stamp(g),90);A.equal(g.sea.voyages[0].dueDay,120);
 g=reload(g);go(g,30);const bill=g.sea.ledger[0];A.equal(bill.day,120);
 A.equal(bill.net,bill.gain-v.cost-15-bill.repair);A.equal(g.sea.completed,1);A.equal(E.transit(g,'tea'),0);
}
{
 const g=game();E.buy(g,'tea',10);E.accept(g,2);const v=sail(g);
 A.equal(E.held(g,'tea'),6);A.equal(v.manifest.at(-1).n,6);
 v.safeOdds=0;go(g,90);A.equal(g.sea.ledger[0].loss,6);A.equal(g.economy.lost.tea,6);
}
function calendar(unit,mode='easy'){
 let g=game(243,mode);A(M.setUnit(g,unit));
 E.plan(g,0,2);E.plan(g,1,2);E.plan(g,2,2);A(E.buy(g,'silk',6));A(E.accept(g,3));A(E.send(g,3,6));
 const v=sail(g,'malacca');v.safeOdds=0;
 const events=[],pick=ev=>{events.push([M.stamp(g),ev.title]);return ev.commerce&&ev.commerce!=='满仓'?2:ev.envoy==='rain'?1:0;};
 go(g,90,unit,pick);g=reload(g);A(E.buy(g,'thread',5));A(E.craft(g,'silk',5));
 go(g,90,unit,pick);A(E.craft(g,'tea',6));go(g,180,unit,pick);
 return copy([events,g.economy,g.sea,M.cash(g),g.seed]);
}
const daily=calendar(1);
for(const u of [7,30,90,360])A.deepEqual(calendar(u),daily);
calendar(1,'real');
for(const pick of [0,1,2]){
 let g=game();E.plan(g,0,2);go(g,90);E.buy(g,'tea',40);E.buy(g,'tea',20,1);
 A(M.advance(g,'rest',0,false,90));while(g.event&&!g.event.commerce)A(M.resolve(g,0));
 A.equal(g.event?.commerce,'满仓');g=reload(g);A(M.resolve(g,pick));clear(g);
 A.equal(g.economy.cap,pick===1?100:60);A.equal(E.count(g,'rice'),pick===1?8:0);A.equal(g.economy.lost.rice,pick===2?8:0);
}
console.log('货账与日历通过');

// 同一进度发出远洋订单并派船，一整年之内不手动换单。
function fullYear(unit){
 const g=game(706);A(M.setUnit(g,unit));A(E.plan(g,0,2));A(E.plan(g,1,1));A(E.plan(g,2,1));
 A(E.buy(g,'silk',6));A(E.accept(g,3));A(E.send(g,3,6));
 const ship=sail(g,'manila','porcelain');ship.safeOdds=0;
 const choices=[];go(g,360,unit,e=>{choices.push([M.stamp(g),e.title]);return e.commerce?1:0;});
 A.equal(g.sea.ledger[0].day,210);A.equal(g.economy.bills.length,0);
 return copy([g.economy,g.sea,g.seed,choices,M.cash(g)]);
}
const byDay=fullYear(1);for(const unit of [7,30,90,360])A.deepEqual(fullYear(unit),byDay);
{
 const g=game(1),p=M.current(g);g.property=[2,0,0];g.fame=222;p.born=-168;p.rank[1]=5;p.s=[190,190,170,170,180,150];
 A(M.advance(g,'office',1,false,1));A.equal(g.end.type,'win');A(C.continueGame(g));A(B.launch(g,1));
 const cash=g.court.treasury;A(E.buy(g,'rice',10));const grain=g.council.army.active.grain;
 A(E.donate(g,true));A(!E.donate(g,true));A.equal(g.council.army.active.grain,grain+8);
 A.equal(g.court.treasury,cash);A.equal(E.count(g,'rice'),5);reload(g);
}
// 每条航线同样的 600 个家庭，三种货轮流，普通难度沙船、无护卫、遇险修缮，计入延期。
function sample(route){
 let profit=0,loss=0,days=0,damage=0;
 const n=600;
 for(let j=0;j<n;j++){
   const g=game(26000+j,'normal');g.property=[1,0,0];
   const v=sail(g,route,['tea','silk','porcelain'][j%3]);
   const pick=ev=>ev.commerce?1:0;
   go(g,v.dueDay,90,pick);
   if(g.sea.voyages.length)go(g,30,30,pick);
   const b=g.sea.ledger[0];
   A.equal(b.net,b.gain-b.cost-b.freight-b.repair);
   days+=b.day;profit+=b.net;loss+=Number(b.net<0);damage+=Number(b.repair>0);
 }
 return [route,Math.round(profit/n*100)/100,(loss/n*100).toFixed(2)+'%',(profit*90/days).toFixed(2),damage];
}
console.log('航线　平均净利　亏损率　每90天净利　遇险次数');
for(const r of S.ROUTES)console.log(...sample(r.id));

// 三房内拨合并抵消。换掌柜和掌柜故去，保留交付记录并释放余货。
{
 let g=game();M.current(g).born=-168;
 for(const [i,n] of [23,20,17,22].entries())g.people.push(M.makePerson(g,i%2,g.house,2,n,[1]));
 H.init(g);H.handle(g,'appoint',0,2);H.handle(g,'appoint',1,3);H.handle(g,'appoint',2,1);H.handle(g,'mode',2,1);
 const opening=E.report(g).combined;
 H.handle(g,'fund',0);A.equal(E.report(g).combined,opening);H.handle(g,'draw',0);A.equal(E.report(g).combined,opening);
 A(E.buy(g,'tea',10));A(E.accept(g,2));A.equal(g.economy.orders[1].agent,2);
 A.equal(E.terms(g,g.economy.orders[1]).risk,1);A(E.send(g,2,1));H.handle(g,'appoint',0,5);
 A.equal(E.count(g,'tea'),9);A.equal(g.economy.orders[1].state,'交印解约');
 A(E.buy(g,'rice',10));A(E.accept(g,1));A(!E.donate(g));A.equal(E.held(g,'rice'),8);
 const newAgent=M.byId(g,5);M.recordDeath(g,newAgent);A.equal(E.held(g,'rice'),0);
 A(E.donate(g));A(!E.donate(g));go(g,90);g=reload(g);
 A(E.mentor(g,M.byId(g,4)));A.equal(g.economy.bills.length,0);
 const silver=g.housebook.rooms[1].capital;H.handle(g,'grain',1);
 A(g.housebook.pledge);A.equal(g.housebook.rooms[1].capital,silver);A.equal(E.count(g,'rice'),0);
}
{
 const g=game();D.handle(g,'service','r2');A.equal(g.diplomacy.loan.amount,66);
 D.handle(g,'repay','r2');A.equal(g.economy.book.totals['利息'],-540);
 A.equal(g.economy.book.totals['借款']+g.economy.book.totals['还本'],0);
 const b=E.quote(g,'porcelain').buy,jiangxi=g.world.regions.find(r=>r.id==='jiangxi');
 W.share(jiangxi,'player',60);A.equal(E.quote(g,'porcelain').buy,b-2);
 const m=copy(g.economy.market);g.mods.push({id:'famine',val:30,until:3});A.deepEqual(g.economy.market,m);
 for(const k of E.keys)for(let r=0;r<3;r++){const q=E.quote(g,k,r);A(q.buy>q.sell);}
}
{
 // 有货先变现，预留到最后才解约。加工品、在途货不能当现金花。
 let g=game();g.property=[0,0,0];E.buy(g,'tea',6);A(E.accept(g,2));g.money=0;
 go(g,1,1);A(!g.end);A.equal(g.economy.orders[1].state,'抵债解约');A.equal(E.count(g,'tea'),5);
 g=game();g.property=[0,0,0];sail(g);g.money=0;A(M.advance(g,'rest',0,false,1));A.equal(g.end.type,'loss');
}
{
 // 跨年派三船同日遇险，依次重载、弃货、修缮、求援。船货不可二次结清。
 let g=game();go(g,330);const cash=g.money;const fleet=[sail(g),sail(g),sail(g)];
 for(const v of fleet)v.safeOdds=0;
 const hits=[];
 A(M.advance(g,'rest',0,false,120));
 while(g.event){
   g=reload(g);
   let k=0;
   if(g.event.commerce){k=hits.length;hits.push(g.event.commerce);}
   A(M.resolve(g,k));
 }
 A.equal(M.stamp(g),450);A.equal(new Set(hits).size,3);A.equal(g.sea.completed,3);
 A.equal(g.sea.repairs,g.sea.ledger.reduce((s,r)=>s+r.repair,0));A.equal(g.sea.voyages.length,0);
 S.arrive(g);A.equal(g.sea.completed,3);A.notEqual(g.money,cash);reload(g);
}
{
 // 一航手算：十箱旧茶，买入 120、运 15、回 210、修 10。只在到港收 210。
 const g=game();g.economy.market[0].prices[2]={buy:12,sell:10,left:40};
 A(E.buy(g,'tea',10));const before=g.money,v=sail(g);A.equal(g.money,before-85-15);
 v.expected=210;v.checked=true;v.repair=10;v.action='修缮';v.dueDay+=30;g.money-=10;
 const a=g.money;g.t=1;g.day=30;S.arrive(g);
 A.equal(g.sea.ledger[0].net,65);A.equal(g.money-a,210);S.arrive(g);A.equal(g.money-a,210);
}
{
 const g=game();A(E.plan(g,1,2));go(g,90);
 A(M.deal(g,1,true));A.equal(g.economy.active[1],1);A.equal(g.economy.plan[1],1);
 A(E.buy(g,'leaf',3,1));A(E.buy(g,'leaf',7,0));A(E.craft(g,'tea',5));
 const input=g.economy.jobs[0].input;A.equal(input[0].n,3);A.equal(input[1].n,2);A.equal(E.space(g),50);
 go(g,10);A.equal(g.economy.lots.find(l=>l.k==='tea').unit,input[0].unit+2);A.equal(E.space(g),50);
 const bad=copy(g);bad.economy.lots[0].n=-1;A(!E.valid(bad));bad.economy.lots[0].n=999;A(!E.valid(bad));
}
console.log('经营者交接、三房、票号、军粮、产业转让、批次、同日遇险及破产清算通过');

// 连续经营一百五十年。主动签单和航运，不依赖托管恰好选择经营。
for(const [i,mode] of ['civil','military','family','wealth'].entries()){
 let g=M.create(724+i,i%2,'欧阳');L.init(g);g.money=80000;g.property=[3,2,2];E.plan(g,0,1);E.plan(g,1,1);E.plan(g,2,1);
 S.handle(g,'build','shachuan');
 for(let y=0;y<150;y++){
   if(E.capacity(g,'tea')>=5&&E.count(g,'leaf')>=5)A(E.craft(g,'tea',5));
   for(const k of ['leaf','rice'])if(E.count(g,k)>30)A(E.sell(g,k,25));
   const o=g.economy.orders[0];if(o.state==='待签'&&E.count(g,'rice')>=8){A(E.accept(g,o.id));A(E.send(g,o.id,8));}
   if(!g.sea.voyages.length){S.handle(g,'route',S.ROUTES[y%4].id);S.handle(g,'cargo','tea');S.handle(g,'go',1);}
   const target=(y+1)*360;
   while(M.stamp(g)<target){
     const start=M.stamp(g);A(M.bot(g,mode,target-start));
     if(g.end?.type==='win')A(C.continueGame(g));A(!g.end);clear(g);A(M.stamp(g)>start);
   }
   A.equal(M.stamp(g),target);
   verify(g);A.equal(new Set(g.people.map(p=>p.id)).size,g.people.length);
   A(g.people.every(p=>p.parents.every(id=>M.byId(g,id))));A(E.space(g)>=0);A.equal(g.sea.completed+g.sea.voyages.length,y+1);
   if(y%10===0)g=reload(g);
 }
 const size=Buffer.byteLength(JSON.stringify(g));A(size<1500000);A(g.transfers>0);
 console.log(mode,'150 年、150 航、传家',g.transfers,'次，存档',size,'字节');
}
function demo(){
 // 可复用的合成家业，靠真实结算取得原料，指定种子重现风浪。
 for(let seed=240;seed<=300;seed++){
  const g=game(seed);g.money=1360;delete g.economy;E.init(g);
  E.plan(g,0,2);E.plan(g,1,2);E.plan(g,2,1);go(g,180);
  A(E.craft(g,'tea',10));A(E.buy(g,'thread',6));A(E.craft(g,'silk',6));go(g,15);
  const id=g.economy.orders[1].id;
  A(E.accept(g,id));A(E.send(g,id,6));
  sail(g,'nagasaki');
  A(M.advance(g,'rest',0,false,90));
  while(g.event&&!g.event.commerce)A(M.resolve(g,0));
  if(g.event?.commerce&&g.resume.left===45)return reload(g);
 }
 throw Error('风浪种子缺失');
}
const example=demo();
for(const i of [0,1,2]){
 const g=reload(example);A(M.resolve(g,i));clear(g);if(i===1)go(g,30);
 A.equal(g.sea.completed,1);A.equal(g.sea.ledger[0].action,['弃货','修缮','求援'][i]);reload(g);
}
if(process.argv[2]==='--sample')require('node:fs').writeFileSync(process.argv[3],JSON.stringify(example),{flag:'wx'});
console.log('百业兴隆专项回归通过');
