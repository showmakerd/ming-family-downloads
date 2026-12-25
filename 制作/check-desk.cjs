/* 掌家有方。node check-desk.cjs [--sample tea.json | --eve last.json | --family family.json | --debt debt.json] */
'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),M=require('./engine.js');
for(const file of ['legacy','seasons','world','sea','exam','events','houses','diplomacy','campaign','court','economy','scenarios','appearance','chronicle'])
  require('./'+file+'.js');
const D=require('./desk.js'),E=Economy,copy=x=>JSON.parse(JSON.stringify(x));
const ui={btn:(a,label)=>a+' '+label,esc:String,short:String};
const fresh=(id='hongzhi',level='normal',seed=310,story=false)=>M.create(seed,0,'欧阳',level,'景明',id,story);
const plan=g=>M.plan(g,M.current(g),'rest',null),review=g=>D.review(g,plan(g));
const of=(g,s)=>D.list(g).filter(r=>r.source===s);
function verify(g){
  for(const f of [M.validCalendar,M.validExtras,Sea.valid,Houses.valid,Council.valid,Diplomacy.valid,Scenarios.valid,E.valid,Appearance.valid,Chronicle.valid])A(f(g),f.name);
}
function clear(g){
  let steps=64;
  while(g.event){A(--steps);A(M.resolve(g,g.event.scenario?Scenarios.auto(g):0));}
}
function inspect(g){
  const raw=JSON.stringify(g);
  for(let i=0;i<20;i++){
    const state={range:['today','season','year'][i%3],filter:['decide','wait','all'][i%3]};
    const rows=D.visible(g,state),x=review(g);
    D.home(g,x,ui);D.sheet(g,rows,state,ui);D.warning(g,x,ui);D.balances(g,x,ui);
  }
  A.equal(JSON.stringify(g),raw,'反复预览与筛选不得改变任何进度或随机状态');
}
function tea(level='normal'){
  const g=fresh('hongzhi',level);
  while(M.stamp(g)<28)A(M.advance(g,'rest',0,false,M.isReal(g)?1:28));
  A(E.buy(g,'tea',4));A(E.accept(g,2));A(E.send(g,2,4));A(E.buy(g,'tea',2));verify(g);
  return g;
}
const demo=tea(),eve=copy(demo);
{
  const g=copy(demo),r=of(g,'order')[0];inspect(g);
  A.deepEqual([r.last,r.due,r.day],[29,30,1]);A.equal(r.target,2);
  A.equal(D.visible(g,{range:'today',filter:'decide'}).length,1);
  A.equal(D.visible(g,{range:'today',filter:'wait'}).length,0);
  A.match(D.warning(g,review(g),ui),/再过 2 天截单，今天或明天可交/);
  const before=g.money;
  A(E.reserve(g,2));A(E.send(g,2,2));A.equal(g.money,before-4+2);
  A.equal(review(g).urgent.length,0);A.equal(of(g,'bill').length,2);
  A.deepEqual(review(g).entries.map(b=>[b.due,b.amount]),[[31,80],[31,40]]);
  A.equal(M.stamp(g),28);A.equal(g.unit,90);inspect(g);verify(g);
  A(M.advance(g,'rest',0,false,3));A.equal(of(g,'bill').length,0);verify(g);
  A(M.advance(eve,'rest',0,false,1));verify(eve);
  A.match(D.warning(eve,review(eve),ui),/明天截单/);
  const skip=copy(eve);A(M.advance(skip,'rest',0,false,1));A.equal(skip.economy.orders[1].state,'违约');
  A.equal(skip.economy.orders[1].deposit,0);A.equal(of(skip,'order').length,0);A(!E.send(skip,2,1));verify(skip);
  const auto=copy(eve);A(M.bot(auto,'civil',1));A.equal(M.stamp(auto),30);A.equal(auto.economy.orders[1].state,'违约');
  const real=tea('real');A.equal(review(real).urgent.length,0);A.equal(of(real,'bill').length,0);
  A(!M.bot(real));A(!M.setUnit(real,7));A(!M.advance(real,'rest',0,false,2));
  A(M.advance(real,'rest'));A.equal(review(real).urgent.length,1);
  A(M.advance(real,'rest'));A.equal(real.economy.orders[1].state,'违约');verify(real);
}
console.log('最后可交日、预留退押、分批货款、逾期、托管与现实逐日通过');
function debt(g){
  A.equal(M.stamp(g),45);A.equal(D.list(g)[0].source,'event');inspect(g);
  A(!M.advance(g,'rest'));A.equal(g.event.scenario,'turn');
  const fixed=copy(g);fixed.money=20;fixed.dust=0;
  const x=D.forecast(fixed,D.list(fixed),45,()=>0);
  A.deepEqual(x.entries.map(r=>r.source),['voyage','debt']);A.equal(x.short,15);
  A.match(D.balances(fixed,x,ui),/需备 15 两/);
  fixed.event=Scenarios.pull(fixed);A(M.resolve(fixed,0));clear(fixed);
  A.equal(fixed.opening.debt.paid,90);A.equal(fixed.sea.completed,1);
  A.equal(of(fixed,'debt').length,0);verify(fixed);
  const extended=copy(g);A(M.resolve(extended,1));clear(extended);
  A.deepEqual(of(extended,'debt').map(r=>[r.due,r.amount]),[[180,-39]]);verify(extended);
}
{
  const g=fresh('longqing','normal',250,true);A(M.resolve(g,0));A(M.advance(g,'rest'));debt(g);
  let storm=null;
  for(let seed=1;seed<=200&&!storm;seed++){
    const h=fresh('longqing','normal',seed,true);A(M.resolve(h,0));A(M.advance(h,'rest'));
    if(h.event?.commerce)storm=h;
  }
  A(storm);A.equal(of(storm,'voyage')[0].due,90);A(M.resolve(storm,1));
  A.equal(of(storm,'voyage')[0].due,120);A.equal(storm.event.scenario,'turn');inspect(storm);
}
console.log('广船行先收后还、改契、单日风险缺口、修船延后归期通过');
{
  // 仅对纯查询构造同日边界，不保存为玩家进度。
  const g=fresh('longqing');
  g.council.army.active={start:0,general:'e10',stage:'road',grain:73,paid:120000};
  g.council.build={k:10,due:90};g.diplomacy.loan={amount:66,due:90};
  g.housebook.pledge={i:0,signer:1,outcome:-1,due:2,reply:false};
  g.economy.jobs.push({k:'tea',n:4,due:10});
  g.expect.push({parents:[1],t:4,day:5});
  g.diplomacy.tea={state:'delay',due:120,signer:1,paid:30};
  Diplomacy.bond(g,'r3').trade=90;
  A.equal(of(g,'supply')[0].last,30);A.equal(of(g,'report')[0].due,90);
  A.equal(of(g,'report')[0].account,'国库');A.equal(of(g,'build')[0].account,'国库');
  A.equal(of(g,'pledge')[0].due,180);A.equal(of(g,'job')[0].due,10);A.equal(of(g,'tea')[0].amount,48);
  const rows=D.list(g,0,365),bird=rows.find(r=>r.source==='birth');
  A.equal(bird.day,365);A.equal(bird.last,365);A.match(D.sheet(g,[bird],{range:'year',filter:'all'},ui),/隆庆二年/);
  const bill={source:'bill',seq:50,amount:100,account:'公账',due:90};
  const x=D.forecast({...g,money:20,dust:0},[bill,...rows],90,()=>0);
  A.deepEqual(x.entries.map(r=>r.source),['trade','loan','bill','debt']);A.equal(x.short,4);A.equal(x.total,61);
}
console.log('同日军报、工程、商契与两份借据顺序、家书、添丁、茶约、跨年通过');
{
  const g=copy(demo),plain=copy(g);
  for(let year=1;year<=150;year++){
    for(const run of [g,plain]){
      while(M.stamp(run)<360*year){
        const before=M.stamp(run);
        if(run===g){D.list(run);review(run);}
        A(M.bot(run,'wealth',360*year-before));
        if(run.end?.type==='win')A(Council.continueGame(run));
        A(!run.end&&M.stamp(run)>before);
      }
    }
    verify(g);A.deepEqual(g,plain);
  }
  console.log('案头开启与未开启对照 150 年，末档完全相同',Buffer.byteLength(JSON.stringify(g)),'字节');
}
const [, ,cmd,file]=process.argv;
if(cmd){
  A(file&&file.endsWith('.json'));
  if(cmd==='--sample'||cmd==='--eve')fs.writeFileSync(file,JSON.stringify(cmd==='--sample'?demo:eve),{flag:'wx'});
  else{
    const g=JSON.parse(fs.readFileSync(file,'utf8'));
    M.migrate(g);verify(g);
    if(cmd==='--debt')debt(g);
    else if(cmd==='--family'){
      A.equal(M.stamp(g),121);A.deepEqual(of(g,'voyage').map(r=>r.day),[60,150]);inspect(g);
    }else throw Error('未知参数');
    console.log('样档通过',cmd);
  }
}
