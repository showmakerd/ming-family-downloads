/* 在制作目录运行 node check-stability.cjs。无需浏览器，不接触本机玩家存档。 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const M=require('./engine.js'),Legacy=require('./legacy.js');
const {pack,unpack}=require('./build.cjs');
const copy=g=>JSON.parse(JSON.stringify(g));

function expecting(day=0){
  const g=M.create(3421);
  g.money=5000;g.fame=200;g.day=day;
  const h=M.current(g);
  h.s.fill(100);Legacy.init(g);
  assert(M.advance(g,'love',0,true));
  M.spouse(g,h).s.fill(100);
  assert(M.advance(g,'love',0,true));
  assert(M.advance(g,'study',0,true));
  assert.equal(g.expect[0].t,4);
  return g;
}
{
  const g=expecting();
  g.people[0].life=19;g.focus=2;g.unit=360;
  const end=M.stamp(g)+g.unit;
  assert(M.advance(g,'study'));
  assert.equal(g.head,3);assert.equal(g.focus,2);
  assert.equal(g.event.kind,'宗族');assert.equal(g.resume.left,270);
  assert(M.validCalendar(g)&&M.validExtras(g));
  const old=copy(g);
  old.focus=old.head;
  assert(!M.validCalendar(old));
  M.migrate(old);assert.deepEqual(old,g);
  while(g.event){
    assert(M.resolve(g,1));assert(M.resolve(old,1));
    assert.deepEqual(old,g);
  }
  assert.equal(M.stamp(g),end);assert.equal(g.focus,2);
  assert(!g.resume&&M.validCalendar(g));
}
{
  const g=expecting();
  assert(M.advance(g,'rest'));assert(g.event);
  const broken=copy(g);broken.money=0;
  for(const opt of broken.event.opts)opt.money=-1;
  assert(!M.validExtras(broken));
  const extra=copy(g);extra.event.opts[0].attr=Array(7).fill(1);
  assert(!M.validExtras(extra));
  const task=copy(g);
  task.resume={id:g.focus,key:'love',act:'bond',option:0,once:true,left:11,label:'陪伴家人',first:false,automatic:false};
  assert(!M.validCalendar(task));
}
{
  const g=M.create(12),p=M.current(g);
  p.traits=['善贾','勤勉'];p.s[2]=1;p.part=[0,0,45,0,0,0];
  M.addStat(p,2,-1);assert.equal(M.stat(p,2),0.5);
  assert(M.advance(g,'study'));assert.equal(p.death,null);
  M.addStat(p,2,-1);assert.equal(M.stat(p,2),0);
  assert(M.advance(g,'study'));assert.equal(p.death,2);
  assert.notEqual(g.head,p.id);assert(M.validCalendar(g));
}
{
  const g=M.create(35);g.money=1;
  assert(!M.advance(g,'study'));
  assert(M.advance(g,'study',0,false,1));assert.equal(g.day,1);
  assert.equal(g.money*90+g.dust,82);
}
{
  // 子女在季中入谱，已领的家藏当日发放，之后新领的家藏不能追溯。
  const g=expecting(21);
  Legacy.handle(g,'claim',0);assert.equal(g.logs[0].day,21);
  assert(M.advance(g,'rest',0,true));
  const child=g.people[2],records=()=>g.logs.filter(l=>l.headline===child.name+'承家藏');
  assert.equal(records().length,1);
  assert.equal(records()[0].day,21);assert.equal(records()[0].body,'智慧 +2。');
  Legacy.handle(g,'claim',1);
  assert(M.advance(g,'rest',0,true));assert.equal(records().length,1);
  assert(M.validCalendar(g));
}
console.log('跨季继承与旧档续行、异常事件、健康余数、日程费用、出生当日家藏通过');

// 覆盖所有余位长度，并与独立手机版发布目录的原始 WebP 对比。
for(let n=0;n<=260;n++){
  const b=Buffer.from(Array.from({length:n},(_,i)=>(i*197+n)&255));
  const text=pack(b);
  assert(!text.includes('<'));assert(b.equals(unpack(text,n)));
}
for(const name of ['大明世家','大明世家手机版']){
  const html=fs.readFileSync('../'+name+'.html','utf8');
  const images=[...html.matchAll(/data-art="([a-z]+)" data-size="(\d+)">([^<]+)<\/script>/g)];
  assert.equal(images.length,15);
  assert(images.some(m=>m[1]==='manors'));
  assert(Buffer.byteLength(html)<=15000000);
  assert.equal(new Set(images.map(m=>m[1])).size,15);
  for(const [,key,len,data] of images){
    const img=fs.readFileSync('../手机版/dist/'+key+'.webp');
    assert.equal(data.length,Math.ceil(img.length*8/13)*2);
    assert(img.equals(unpack(data,+len)),key);
  }
  console.log(name,'15 张 WebP 回读一致');
}
