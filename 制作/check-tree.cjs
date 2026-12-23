/* node check-tree.cjs 验证分房、连线与自主婚育的边界条件。 */
const assert=require('node:assert/strict'), M=require('./engine.js'),Tree=require('./pedigree.js');
const copy=x=>JSON.parse(JSON.stringify(x));
const go=(g,key='study')=>{assert(M.advance(g,key,0,true));assert(M.validCalendar(g));assert(!g.end);};
function twoChildren(seed){
  const g=M.create(seed,0,'顾');g.money=100000;g.fame=100;g.unit=360;
  M.current(g).s.fill(100);go(g,'love');
  M.spouse(g,M.current(g)).s.fill(100);
  go(g,'love');go(g);go(g,'love');
  assert.equal(g.people.length,4);
  return g;
}
function checkLayout(g){
  const f=Tree.family(g),plan=Tree.layout(f,{scope:'all',target:g.head,folded:new Set()});
  const ids=plan.nodes.flatMap(a=>a.members.map(p=>p.id));
  assert.equal(ids.length,g.people.length);assert.equal(new Set(ids).size,g.people.length);
  const rowRight=new Map();
  for(const a of [...plan.nodes].sort((a,b)=>a.x-b.x)){
    assert(a.x-a.width/2>=(rowRight.get(a.gen)||0));
    rowRight.set(a.gen,a.x+a.width/2);
    assert(a.x+a.width/2<=plan.width);
  }
  for(const p of g.people){
    if(p.mate)assert.equal(f.of.get(p.mate),f.of.get(p.id));
    if(p.parents.length){
      const edge=plan.lines.find(l=>l.child.anchor.id===p.id);
      assert(edge,p.name);assert.deepEqual(edge.child.couple,p.parents);
      assert.equal(edge.adopt,!!p.adopt);
      for(const id of p.parents)assert.equal(edge.a,f.of.get(id));
      assert(!edge.d.includes('NaN'));
    }
  }
  const selected=Tree.layout(f,{scope:'near',target:g.head,folded:new Set()});
  assert(selected.nodes.includes(f.of.get(g.head)));
  const top=f.roots[0],collapsed=Tree.layout(f,{scope:'all',target:g.head,folded:new Set([top.id])});
  assert(!collapsed.nodes.some(a=>a.parent===top));
}
for(const seed of [42,777,1357]){
  const base=twoChildren(seed),automatic=copy(base),off=copy(base),focused=copy(base),held=copy(base);
  off.kinAuto=false;focused.focus=3;held.people[2].holdFamily=true;
  for(let year=0;year<35;year++){
    for(const g of [automatic,off,focused,held])go(g);
  }
  assert.equal(off.people.length,4);
  assert.equal(focused.people[2].mate,0);assert.equal(held.people[2].mate,0);
  assert(M.children(held,held.people[3]).length);
  for(const p of automatic.people.slice(2,4)){
    const mate=M.spouse(automatic,p);
    assert(mate&&!mate.kin);assert.equal(mate.mate,p.id);
    assert.notEqual(mate.name[0],automatic.house);
    for(const spouse of [p,mate])assert(spouse.wedAt-spouse.born*90-spouse.bornDay>=18*360);
    assert(M.children(automatic,p).length>0);
  }
  assert(M.balance(automatic).independent>0);
  assert.equal(M.balance(off).living,M.balance(automatic).living+12);
  assert.equal(M.children(automatic,automatic.people[0]).length,2);
  checkLayout(automatic);
  const branch=Tree.layout(Tree.family(automatic),{scope:'branch',target:4,folded:new Set()});
  assert(!branch.nodes.some(a=>a.members.some(p=>p.id===3)));
}
console.log('两名晚辈可在不托管时分别自主婚育，家主、焦点人物、全族和单人开关有效');
{
 const g=twoChildren(777);g.unit=90;
 while(!g.expect.length&&g.t<150)go(g);
 assert(g.expect[0].independent);g.kinAuto=false;
 const before=g.people.length,e=copy(g.expect[0]),loaded=copy(g);
 while(g.expect.length){go(g);go(loaded);}
 assert.deepEqual(g,loaded);assert.equal(g.people.length,before+1);
 assert.deepEqual(g.people.at(-1).parents,e.parents);
 assert.equal(g.people.at(-1).born,e.t);
 checkLayout(g);
}
{
 // 比对日、月、季、年，防止多按按钮影响分房机会。
 const start=twoChildren(42);start.kinAuto=false;
 for(let i=0;i<19;i++)go(start);
 start.kinAuto=true;
 let reference;
 for(const unit of [360,90,30,7,1]){
   const g=copy(start),until=M.stamp(g)+360*5;
   while(M.stamp(g)<until){g.unit=M.stamp(g)+unit<=until?unit:1;go(g);}
   const state=[g.people.map(p=>[p.name,p.born,p.mate,p.parents,p.wedAt]),g.expect,g.seed];
   if(reference)assert.deepEqual(state,reference);else reference=state;
 }
}
console.log('自主身孕与旧进度可恢复，各时间单位的婚育顺序一致');
{
 const g=twoChildren(42),h=g.people[0],late=g.people[1];
 g.kinAuto=false;late.life=M.age(g,late);go(g);go(g);
 go(g,'love');const q=M.spouse(g,h);assert(q&&late!==q);q.s.fill(100);
 go(g,'love');const baby=g.people.at(-1);
 assert.deepEqual(baby.parents,[h.id,q.id]);checkLayout(g);
 const graph=Tree.layout(Tree.family(g),{scope:'all',target:1,folded:new Set()});
 assert.notEqual(graph.lines.find(l=>l.child.anchor.id===3).x,graph.lines.find(l=>l.child.anchor.id===baby.id).x);
}
{
 const g=M.create(100);g.money=8000;g.fame=500;g.unit=360;
 const p=M.current(g);p.s.fill(100);p.born-=160;
 go(g,'love');go(g,'love');assert(g.people.at(-1).adopt);checkLayout(g);
}
console.log('再婚家庭各自的婚配连线、养亲标记、分支收展通过');
{
 let g=M.create(23242225);
 for(let year=0;year<300;year++){
   assert(M.bot(g,'family',360));
   if(g.end){assert.equal(g.end.type,'win');g.end=null;g.endless=true;}
   if(year%25===0){g=copy(g);checkLayout(g);assert(M.validCalendar(g));}
 }
 checkLayout(g);
 assert.equal(new Set(M.alive(g).map(p=>p.name)).size,M.alive(g).length);
 console.log('300 年',g.people.length,'人，每人仅有一个位置，同代无重叠，所有子女与双亲对应');
}
