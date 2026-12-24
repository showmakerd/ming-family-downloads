/* 宗族世系专项。用同名、改姓、再婚与三百年实盘检查布局和可视窗口。 */
const assert=require('node:assert/strict'),M=require('./engine.js'),Tree=require('./pedigree.js');
{
 const g=M.create(10255,0,'欧阳'),father=g.people[0];
 const mother=M.proposal(g,father)[2].q;
 M.wed(g,father,mother);
 const add=(sex,gen,parents)=>{
   const p=M.makePerson(g,sex,g.house,gen,18,parents);g.people.push(p);return p;
 };
 const child=add(1,2,[1,2]),sib=add(0,2,[1,2]);
 sib.name=child.name='叶明月';sib.side=sib.id;
 const mate=M.proposal(g,sib)[0].q;mate.origin={rival:'r3'};g.world={rivals:[{id:'r3',title:'江左叶氏'}]};
 M.wed(g,sib,mate,true);const nephew=add(1,3,[sib.id,mate.id]);nephew.side=sib.id;
 const ward=add(0,3,[child.id]);ward.adopt=true;
 g.head=child.id;g.scrollBook={version:1,entries:[{kind:'head',ids:[child.id,father.id],day:0}]};
 g.court={heir:ward.id};g.diplomacy={tea:{signer:father.id,state:'kept',reply:{who:child.id}}};
 g.housebook={rooms:[],pledge:{head:father.id,reader:child.id,signer:sib.id}};
 const f=Tree.family(g),query=(k,q='')=>Tree.filter(f,k,q).map(p=>p.id);
 assert.deepEqual(query(1),[1,3,7]);assert.deepEqual(query(2),[4,6]);assert.deepEqual(query(3),[2,5]);
 assert.deepEqual(query(0,'叶明'),[3,4]);assert.deepEqual(query(2,'叶明月'),[4]);
 const marks=p=>Tree.badges(g,f,p,M);
 assert.equal(marks(father).role,'前任');assert.equal(marks(ward).role,'皇储');
 assert.deepEqual(marks(child).pacts,['茶约','粮约']);assert(marks(child).same&&!marks(sib).same);
 assert.equal(marks(mother).origin,'将门之后');assert.equal(marks(mate).origin,'江左叶氏');
 delete mother.marriageFrom;assert.equal(marks(mother).origin,'旧谱未载');
 const opts={scope:'all',target:child.id,folded:new Set()};
 for(const [k,q] of [[0,'叶明'],[2,'叶明月'],[1,''],[3,''],[0,'无此人']]){
   const matches=new Set(query(k,q)),plan=Tree.layout(f,{...opts,matches});
   for(const id of matches)assert(plan.nodes.includes(f.of.get(id)));
   assert(plan.nodes.every(a=>a.visible.length||a.members.some(p=>matches.has(p.id))));
   assert(plan.lines.every(l=>!l.d.includes('NaN')));
 }
 assert(Tree.layout(f,opts).lines.some(l=>l.adopt&&l.child.anchor===ward));
 sib.name='顾新';assert.deepEqual(query(2,'顾新'),[4]);assert.deepEqual(query(0,'叶明月'),[3]);
 console.log('亲缘、婚配与分房签，家主传承、粮约、茶约、养亲、同名按谱号区分通过');
}
{
 const g=M.create(23242225);
 for(let year=0;year<300;year++){
   assert(M.bot(g,'family',360));
   if(g.end){assert.equal(g.end.type,'win');g.end=null;g.endless=true;}
 }
 assert(g.people.length>=300);
 const before=JSON.stringify(g),f=Tree.family(g),opts={scope:'all',target:g.head,folded:new Set()};
 const plan=Tree.layout(f,opts);
 for(const w of [280,350,1180]){
   let count=0;
   for(const a of plan.nodes){
     const bounds=Tree.clip(plan,a.x-w/2,a.y,w,520);
     count=Math.max(count,bounds.nodes.reduce((s,node)=>s+node.members.length,0));
     assert(bounds.nodes.includes(a));assert(bounds.left<bounds.right&&bounds.top<bounds.bottom);
   }
   assert(count<g.people.length/2);
   console.log(g.people.length+' 人，谱窗宽 '+w+' 像素，含预绘最多 '+count+' 人');
 }
 for(const l of plan.lines){
   assert(Tree.clip(plan,l.x-80,l.y,160,120).lines.includes(l));
   assert(Tree.clip(plan,l.dest-80,l.top-100,160,100).lines.includes(l));
 }
 const anchor=f.roots.find(a=>a.kids.length);
 assert(anchor);
 const folded=Tree.layout(f,{...opts,folded:new Set([anchor.id])});
 assert(!folded.nodes.some(a=>a.parent===anchor));
 assert.equal(Tree.layout(f,opts).width,plan.width);
 assert.equal(JSON.stringify(g),before);
}
