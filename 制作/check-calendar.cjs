/* node check-calendar.cjs 验证各时间步长、帝位唯一性、收支与亲缘。 */
const M=require('./engine.js'),assert=require('node:assert/strict');
const copy=g=>JSON.parse(JSON.stringify(g));
function check(g){
  assert(M.validCalendar(g),'日历与家谱损坏');
  assert(M.validExtras(g));
  assert.equal(M.alive(g).filter(p=>M.title(g,p)==='皇帝').length,g.court?1:0);
  if(g.court){
    const c=g.court;
    assert.equal(g.people.filter(p=>p.rank[1]===6).length,1);
    assert.equal(M.income(g,M.ruler(g)),0);
    assert.equal(c.history.filter(r=>r.until==null).length,1);
    for(let i=1;i<c.history.length;i++)assert(c.history[i].since>=c.history[i-1].until);
    assert(!c.heir||M.successors(g).some(p=>p.id===c.heir));
    assert(M.balance(g).grant>20000);
  }
  for(const p of M.alive(g)){
    const sp=M.spouse(g,p);
    assert(!sp||M.spouse(g,sp)===p);
    assert(!sp||!p.parents.includes(sp.id)&&!sp.parents.includes(p.id));
    assert(p.s.every(v=>Number.isInteger(v)&&v>=0&&v<=M.CAP));
  }
}
function go(g,key,index=0){
  const target=M.stamp(g)+g.unit;
  assert(M.advance(g,key,index),key);
  while(g.event){
    check(g);
    let x=copy(g);
    assert(M.resolve(g,1));assert(M.resolve(x,1));
    assert.deepEqual(x,g);
  }
  if(!g.end)assert.equal(M.stamp(g),target);
  check(g);
}
for(const action of ['study','train','tour','trade','rest']){
 const copies=[];
 for(const step of [1,7,30,90,360]){
   const g=M.create(1552);
   while(M.stamp(g)<360){
     g.unit=M.stamp(g)+step<=360?step:1;
     go(g,action);
   }
   const p=M.current(g);
   copies.push([g.t,g.day,g.money,g.dust,g.fame,g.renown,p.s,p.part,g.seed]);
 }
 for(const x of copies)assert.deepEqual(x,copies[0],action);
}
console.log('五档日程跨季折算相同，事件与读档进度一致');
{
 const g=M.create(44312),p=M.current(g);
 p.s.fill(100);g.fame=200;
 g.unit=7;go(g,'love');
 const q=M.spouse(g,p);assert(q);q.s.fill(100);
 assert.equal(M.familyPlan(g,q).act,'bond');
 g.unit=90;go(g,'study');
 g.unit=1;const when=M.stamp(g);go(g,'love');
 assert(g.expect[0]);
 g.unit=90;go(g,'rest');go(g,'rest');
 g.unit=30;go(g,'study');go(g,'study');
 g.unit=7;for(let i=0;i<4;i++)go(g,'rest');
 assert.equal(M.stamp(g),when+269);assert(!g.people[2]);
 g.unit=1;go(g,'study');
 const child=g.people[2];
 assert.equal(M.age(g,child),0);
 assert.equal(M.familyPlan(g,p).act,'bond');
 assert.equal(M.relation(g,p,child),'父亲');
 assert.equal(M.relation(g,q,child),'母亲');
 assert.equal(M.relation(g,child,p),child.sex?'女儿':'儿子');
 g.unit=360;go(g,'study');assert.equal(M.age(g,child),1);
}
{
 const g=M.create(54);g.unit=1;g.money=5000;g.fame=150;M.current(g).s.fill(100);
 go(g,'office',0);assert.equal(M.nextRank(g,M.current(g),0).ready,false);
 assert(!M.advance(g,'office',0));assert.equal(M.stamp(g),1);
}
{
 const g=M.create(3456);g.unit=360;g.money=6000;g.fame=200;
 M.current(g).s.fill(100);go(g,'love');assert.equal(g.people.length,2);
 M.spouse(g,M.current(g)).s.fill(100);
 go(g,'love');assert.equal(g.people.length,3);
 assert.equal(g.expect.length,0);
 go(g,'office',1);assert.equal(M.current(g).rank[1],1);
}
console.log('婚育跨步长、产后休养、晋升间隔与年度单次行动通过');
{
 const base=M.create(56789);
 while(!base.end)assert(M.bot(base,'military'));
 base.end=null;base.endless=true;base.property[2]=5;base.fame=137;
 let reference;
 for(const unit of [1,7,30,90,360]){
   const g=copy(base),deadline=M.stamp(g)+360;
   while(M.stamp(g)<deadline){
     g.unit=deadline-M.stamp(g)>=unit?unit:1;
     assert(M.advance(g,'tour',0,true));
   }
   const state=[g.money,g.dust,g.court.treasury,g.court.remainder,g.fame,g.renown,g.seed];
   if(reference)assert.deepEqual(state,reference);else reference=state;
 }
 console.log('巡幸一年，五档时间下的内帑、国库、商铺与家声一致');
}
{
 const g=M.create(3421),p=M.current(g);
 p.s.fill(100);g.fame=200;g.money=5000;
 go(g,'love');const wife=M.spouse(g,p);wife.s.fill(100);
 go(g,'love');go(g,'rest');go(g,'rest');const first=g.people[2];
 wife.life=M.age(g,wife);go(g,'study');
 assert.equal(M.spouse(g,p),null);assert.equal(M.relation(g,wife,p),'亡妻');
 assert.equal(M.familyPlan(g,p).act,'bond');
 for(let i=0;i<4;i++)go(g,'rest');
 go(g,'love');const next=M.spouse(g,p);
 assert(next&&next!==wife);assert.equal(M.spouse(g,wife),null);
 assert.equal(M.relation(g,next,first),'继母');
 next.s.fill(100);go(g,'love');go(g,'rest');go(g,'rest');
 const second=g.people.at(-1);
 assert(M.relation(g,first,second).startsWith('同父'));
 assert.equal(M.relation(g,first,next),first.sex?'继女':'继子');
 console.log('守丧、再婚、继亲、同父异母手足关系通过');
}
for(const step of [1,7,30,90,360]){
 const g=M.create(444777);g.unit=step;
 let pauses=0;
 while(!g.end&&g.t<80){assert(M.bot(g,'military'));check(g);if(g.event)pauses++;}
 assert.equal(pauses,0);assert.equal(g.end?.route,1);
 g.endless=true;g.end=null;
 const c=g.court,first=M.ruler(g),b=M.budget(g);
 assert.equal(b.taxes-b.publicCost-b.grant,b.surplus);
 assert(b.taxes*4>=5000000);
 assert(M.decree(g,0));assert(!M.decree(g,1));assert(M.budget(g).taxes>b.taxes);
 const t=M.stamp(g),initial=g.money;
 for(let i=0;i<80;i++){assert(M.bot(g,'military',360));check(g);}
 assert.equal(M.stamp(g),t+80*360);assert(g.money-initial>3000000);
 assert(first.retired&&c.history.length>=2);
 console.log('托管步长',step,'天，80 年后帝系',c.history.length,'任');
}
{
 // 构造含三代在世皇帝的早期存档，再用原字段恢复。
 const old=M.create(87);old.t=176;old.money=20000;old.fame=260;old.endless=true;
 for(const key of ['day','calendar','unit','court','dust','renown'])delete old[key];
 const base=old.people[0];
 for(let i=0;i<4;i++){
   const q=i?copy(base):base;
   Object.assign(q,{id:i+1,born:-72+i*76,name:'沈'+['清和','砚舟','景行','云深'][i],gen:i+1,parents:i?[i]:[],rank:[0,i===3?0:6],life:85,face:3});
   if(i)old.people.push(q);
   if(i<3)old.wins.push({type:'win',route:1,t:i*76+14,name:q.name,gen:i+1});
 }
 old.next=5;old.head=old.focus=3;
 const g=M.migrate(old);check(g);const [a,b,h,kid]=g.people;
 assert.equal(M.ruler(g),h);assert.equal(M.title(g,a),'太上皇');assert.equal(M.title(g,b),'太上皇');
 assert.equal(M.relation(g,a,kid),'曾祖父');assert.equal(M.relation(g,kid,b),'孙子');
 assert.equal(M.nextRank(g,b,1),null);
 assert(!M.royal(g,'heir',1));
 assert(M.royal(g,'heir',4));assert(!M.royal(g,'abdicate',4));
 const regency=copy(g);M.ruler(regency).life=M.age(g,h);
 go(regency,'rest');assert.equal(M.ruler(regency).id,4);assert.equal(M.title(regency,regency.people[2]),'先帝');
 g.unit=360;while(M.age(g,kid)<18)go(g,'rest');
 assert(M.succession(g,4));assert.equal(M.ruler(g),h);
 const treasury=g.court.treasury;
 assert(M.royal(g,'abdicate',4));assert.equal(M.ruler(g),kid);assert.equal(M.title(g,h),'太上皇');
 assert.equal(g.court.treasury,treasury);assert(!M.royal(g,'abdicate',3));
 assert.equal(g.court.history.length,4);check(g);
 const saved=copy(g);assert.deepEqual(M.migrate(saved),g);
 console.log('三帝旧谱修复、幼主、传家、禅位、国库承继通过');
}
