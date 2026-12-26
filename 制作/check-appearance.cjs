/* node check-appearance.cjs。小像层的固定种子、存读与年龄测试。 */
'use strict';
const A=require('node:assert/strict');
const M=require('./engine.js');
require('./legacy.js');require('./seasons.js');
const W=require('./world.js');
for(const lib of ['sea','exam','events','houses','diplomacy','campaign','court','economy','scenarios','chronicle'])require('./'+lib+'.js');
const F=require('./appearance.js');
const clone=g=>JSON.parse(JSON.stringify(g));
const start=(seed=54,sex=0)=>M.create(seed,sex,'欧阳','normal','景明','hongzhi',false);
const reload=g=>{
  const h=clone(g),seed=h.seed;
  M.migrate(h);
  A.equal(h.seed,seed);A(F.valid(h));A(M.validCalendar(h));
  const before=clone(h);M.migrate(h);A.deepEqual(clone(h),before);
  return h;
};
{
  const g=start(),p=g.people[0],q=M.proposal(g,p)[0].q;
  const visitor=clone(q.visage);
  M.wed(g,p,q);A.deepEqual(q.visage,visitor);
  const child=(mother,adopt=false)=>{
    const b=M.makePerson(g,1,g.house,2,adopt?6:0,[p.id,mother.id],false,adopt);
    g.people.push(b);return b;
  };
  const a=child(q),b=child(q);
  A.notEqual(p.visage[0],q.visage[0]);A.notEqual(p.visage[1],q.visage[1]);
  for(const x of [a,b]){
    A.deepEqual(x.visage.slice(0,2),[p.visage[0],q.visage[1]]);
    A.notEqual(x.visage,p.visage);A.notEqual(x.visage,q.visage);
  }
  A.notDeepEqual(a.visage,b.visage);
  const adopted=child(q,true),orphan=clone(adopted);
  delete orphan.visage;orphan.parents=[];
  A.deepEqual(F.ensure(g,orphan),adopted.visage);
  const before=clone(a.visage),stats=clone(a.s);
  a.locks=[5,0,2,1,2,5];
  const dates=[0,8,18,66];
  for(const [stage,age] of dates.entries()){
    const c={...a,born:g.t-age*4};
    A.equal(F.layers(g,c)[1],stage);
    A.deepEqual(F.layers(g,c).slice(2,8),a.locks);
    A.deepEqual(F.layers(g,{...c,locks:null}).slice(2,4),before.slice(0,2));
  }
  A(M.rename(g,a,'司马','霁月').ok);
  A(!M.rename(g,b,'司马','霁月').ok);
  A.deepEqual(a.s,stats);A.deepEqual(a.visage,before);
  const saved=reload(g);
  A.deepEqual(M.byId(saved,a.id).locks,a.locks);
  A.deepEqual(M.byId(saved,a.id).visage,before);
  q.death=g.t;
  const other=M.proposal(g,p)[1].q;M.wed(g,p,other);
  const sib=child(other);
  A.deepEqual(sib.parents,[p.id,other.id]);A.deepEqual(a.parents,[p.id,q.id]);
  A.deepEqual(a.visage,before);
  A.equal(M.spouses(g,p).length,2);
  const {surname,given}=M.splitName(q,g.house);
  A(M.rename(g,sib,surname,given).ok);
  A.deepEqual(a.visage,before);
}
{
  // 不让调衣饰的锁定值参与新生儿的底稿。
  const g=start(),p=g.people[0],q=M.proposal(g,p)[0].q;M.wed(g,p,q);
  const h=clone(g);h.people[0].locks=[4,5,0,0,3,5];h.people[1].locks=[4,5,1,2,3,4];
  const baby=g=>M.makePerson(g,0,g.house,2,0,[1,2]);
  A.deepEqual(baby(g),baby(h));A.equal(g.seed,h.seed);
  const counts={ab:0,ba:0,mutation:0};
  for(let id=3;id<=514;id++){
    const [x,y]=F.ensure(g,{id,face:3,sex:0,born:0,life:70,parents:[1,2]});
    if(x===p.visage[0]&&y===q.visage[1])counts.ab++;
    else if(x===q.visage[0]&&y===p.visage[1])counts.ba++;
    else counts.mutation++;
  }
  A(counts.ab>180&&counts.ba>180&&counts.mutation>0&&counts.mutation<100);
}
for(const sex of [0,1]){
  const g=start(1,sex);g.money=9000;
  const r=g.world.rivals[0],l=r.ladies.find(q=>q.sex!==sex);
  l.seduced=true;l.loverId=1;
  for(let i=0;i<8&&!l.pregnant;i++)W.handle(g,'tryst',r.id,l.id);
  A(l.pregnant);
  for(let i=0;i<3;i++){
    A(M.advance(g,'rest',0,false,90));
    for(let j=0;g.event;j++){A(j<30);A(M.resolve(g,0));}
  }
  const b=r.bastards[0],before=clone(b.visage);
  A.equal(before.length,6);A(F.valid(g));
  W.handle(g,'claim',r.id,b.id);A(b.personId);
  const child=M.byId(g,b.personId);A.deepEqual(child.visage,before);
  A(M.rename(g,child,'上官','星河').ok);
  A.deepEqual(M.byId(reload(g),child.id).visage,before);
}
{
  const g=start(),p=g.people[0],original=p.face;
  p.outfit=7;p.outfitStage=3;delete p.visage;
  const old=reload(g),q=old.people[0];
  A.equal(q.face,original);A.equal(q.outfit,7);
  A(F.setStyle('layered'));
  A.match(F.portrait(old,q),/data-tile="faces:2"/);
  A.match(F.portrait(old,{...q,born:-280}),/likeness/);
  A.match(F.portrait(old,{...q,outfit:null,visage:[0]}),/portrait classic/);
  A(F.setStyle('classic'));
  const bad=clone(old);
  bad.people[0].visage[2]=6;A(!F.valid(bad));A(!M.validCalendar(bad));
  for(const locks of [[-2,1,1,1,1,1],[],[0,0,0,0,0,6],[0,0,0,0,0,'0'],null]){
    const h=clone(old);h.people[0].locks=locks;A(!F.valid(h));
  }
}
{
  const g=start(),p=g.people[0];
  g.court={ruler:p.id};p.born=-12;
  A.equal(F.layers(g,p)[1],0);A.equal(F.layers(g,p)[7],8);
  const kid=F.svg(g,p);
  const royalHat=F.svg(g,{...p,locks:[-1,-1,3,-1,-1,-1]});
  A.match(royalHat,/#25353b/);A.match(royalHat,/#ffdf6d/);
  const styles=[1,8,25,73].map(a=>F.layers(g,{...p,born:-a*4})[4]);
  A.equal(new Set(styles).size,4);
  p.born=-128;A.notEqual(F.svg(g,p),kid);
  g.court.ruler=2;p.retired=true;p.born=-284;A.equal(F.layers(g,p)[7],9);
  p.locks=[-1,-1,-1,-1,-1,0];A.equal(F.layers(g,p)[7],0);
  const before=clone(g);
  for(const sex of [0,1])for(const age of [2,11,25,76]){
    const portraits=new Set();
    for(let hair=0;hair<6;hair++){
      const q={...p,sex,born:-4*age,locks:[1,0,hair,1,1,2]};
      const ink=F.svg(g,q),lite=F.svg(g,q,'lite');
      A.doesNotMatch(ink,/NaN|undefined|<script|<image|href=|onload|file:/i);
      A(ink.includes('data-portrait="E"')&&lite.includes('data-portrait="E"'));A(ink.length>lite.length);A.equal(ink,F.svg(g,q,'reduced'));
      portraits.add(ink);
    }
    A.equal(portraits.size,6);
  }
  A.deepEqual(clone(g),before);
}
{
  // 六项都与先天底稿不同。创建子女前反复看两位家长，完整比较其余游戏进度。
  const g=start(313),p=g.people[0],q=M.proposal(g,p)[0].q;M.wed(g,p,q);
  const h=clone(g),limits=[6,8,6,4,4,6];
  for(const v of h.people)v.locks=v.visage.map((n,i)=>(n+1)%limits[i]);
  for(const mode of ['standard','lite','reduced'])for(const v of h.people)F.svg(h,v,mode);
  for(const game of [g,h])for(let i=0;i<12;i++)
    game.people.push(M.makePerson(game,i%2,game.house,2,0,[p.id,q.id]));
  for(const v of h.people)delete v.locks;
  A.deepEqual(clone(h),clone(g));
  const v=clone(p);v.locks=[0,0,2,-1,-1,0];
  for(const [rank,role] of [[[3,0],6],[[0,5],7]]){
    v.rank=rank;v.locks[5]=1;A.equal(F.layers(g,v)[7],1);
    v.locks[5]=-1;A.deepEqual([F.layers(g,v)[4],F.layers(g,v)[7]],[2,role]);
  }
  const original=clone(v);
  for(const [i,n] of [2,6,16,38,60].entries()){
    v.outfit=1;v.outfitStage=i;v.born=g.t-4*(n-1);
    A.equal(F.legacy(g,v),i>=2);
    const beforeTile=F.classicTile(g,v);
    v.born-=4;A(!F.legacy(g,v));
    if(n===2||n===6)A.notDeepEqual(F.classicTile(g,v),beforeTile);
    A.equal(F.layers(g,v)[1],n<6?0:n<16?1:n<60?2:3);
    A.deepEqual(v.visage,original.visage);A.deepEqual(v.locks,original.locks);
  }
  for(const sex of [0,1])for(const years of [3,12,26,39,65])for(const [i,n] of limits.entries()){
    const pictures=new Set();
    for(let j=0;j<n;j++){
      const locks=[0,0,0,0,1,0];locks[i]=j;
      pictures.add(F.svg(g,{...p,sex,born:g.t-years*4,locks}));
    }
    A.equal(pictures.size,n,'重复部件 '+[sex,years,i]);
  }
}
console.log('分层小像通过 · 512 组遗传、双亲全换装、六项逐件、收养、再婚、暗脉、改姓、幼主、退位、官服解锁、旧画跨龄');
{
  // 改轮廓时保留眉眼位置，改发式时保留整张脸。下巴上的短须可随轮廓移动。
  const g=start(),base=g.people[0];
  let count=0;
  for(const mode of ['standard','lite'])for(const sex of [0,1])for(const age of [4,12,27,42,68]){
    for(let eye=0;eye<8;eye++){
      let referenceEyes;
      for(let jaw=0;jaw<6;jaw++){
        let face;
        for(let hair=0;hair<6;hair++){
          const svg=F.svg(g,{...base,sex,born:g.t-age*4,locks:[jaw,eye,hair,-1,1,0]},mode);
          A.match(svg,/data-view="front"/);
          const parts=svg.split(/<g data-layer="\w+">/);
          A.equal(parts.length,7);
          const [, , ,shape,eyes,features]=parts;
          referenceEyes??=eyes;face??=shape+eyes+features;
          A.equal(eyes,referenceEyes,'换轮廓后眉眼不动');
          A.equal(shape+eyes+features,face,'换发式后脸不动');
          count++;
        }
      }
    }
  }
  console.log('正面小像通过 ·',count,'组轮廓、眉眼、发式与年龄搭配');
}
{
  const g=start(),p=g.people[0],snapshot=clone(g),seen=new Set();
  const key=q=>{const {sheet,x}=F.classicTile(g,q);A(x>=0&&x<8);return sheet+':'+x;};
  A.equal(F.style,'classic');A(!F.setStyle('bogus'));
  for(const sex of [0,1])for(const age of [1,2,5,6,15,16,37,38,59,60,76]){
    for(let face=0;face<9;face++){
      const q={...p,sex,born:g.t-age*4,face};
      const tile=key(q);seen.add(tile);
      for(const mode of ['standard','lite','reduced']){
        A(F.portrait(g,{...q,locks:[5,4,3,2,1,0]},'',mode).includes('data-tile="'+tile+'"'));
      }
      const custom=clone(q);F.applyOutfit(g,custom,0);
      A.deepEqual(custom.visage,q.visage);
      A.equal(F.legacy(g,custom),age>=6);
      if(age>=6)A.equal(key(custom),key({...q,face:0}));
      F.applyOutfit(g,custom,-1);A.deepEqual(custom,clone(q));
      if(age>=38||age>=6&&age<16)A.equal(key({...q,outfit:8,outfitStage:age<16?2:age<60?4:5}),tile);
    }
    for(const [rank,retired] of [[[5,0],false],[[0,0],true]]){
      seen.add(key({...p,sex,born:g.t-age*4,rank,retired}));
    }
  }
  A.equal(seen.size,48);
  const q={...p,born:g.t-39*4,face:1,locks:[5,4,3,2,1,0]};
  A.equal(key(q),'mature:0');
  A(F.setStyle('layered'));A.match(F.portrait(g,q),/likeness/);
  A(F.setStyle('classic'));A.match(F.portrait(g,q),/mature:0/);
  A.deepEqual(clone(g),snapshot);
  console.log('传承立绘 B 与古风小像 E 通过 · 48 幅、年龄和身份、跨模式保留底稿与锁定、异常画格回退');
}
