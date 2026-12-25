const fs=require('fs'),A=require('assert/strict'),M=require('./engine.js');
for(const f of ['legacy','seasons','world','sea','exam','events','houses','diplomacy','campaign','court','economy','scenarios'])require('./'+f+'.js');
const F=require('./appearance.js'),C=require('./chronicle.js'),clone=g=>JSON.parse(JSON.stringify(g));
function family(big=false){
  const g=M.create(30307,0,'欧阳','normal','如海','hongzhi',false);
  g.money=2468;g.kinAuto=false;g.fame=82;
  const elder=g.people[0];elder.born=-264;elder.life=82;
  function add(a,name,sex,gen,parents){
    const p=M.makePerson(g,sex,g.house,gen,a,parents);p.name=g.house+name;
    g.people.push(p);return p;
  }
  const father=add(39,'景明',0,2,[1]),mother=M.makePerson(g,1,'沈',2,37,[],true);
  mother.name='沈清荷';mother.marriageFrom=0;M.wed(g,father,mother);
  const daughter=add(15,'知微',1,3,[2,3]),son=add(5,'知远',0,3,[2,3]);
  if(big){
    // 多个平行分支仅作排版和性能测试。
    for(let k=0;k<12;k++){
      const a=M.makePerson(g,k%2,g.house,2,38,[1]);a.side=a.id;g.people.push(a);
      const b=M.makePerson(g,1-a.sex,'方',2,40,[],true);M.wed(g,a,b);
      for(let j=0;j<23;j++){const p=M.makePerson(g,j%2,g.house,3,3+j%15,[a.id,b.id]);p.side=a.id;g.people.push(p);}
    }
  }
  Legacy.init(g);Houses.init(g);World.syncKin(g);
  for(const [i,id] of [3,2,1].entries())Houses.handle(g,'appoint',i,id);
  A(g.housebook.rooms.every(Boolean));A(M.deal(g,1));
  const go=d=>{A(M.advance(g,'rest',0,false,d));let n=32;while(g.event&&n--)A(M.resolve(g,0));A(n>0);};
  go(1);A.equal(g.diplomacy.tea.signer,1);
  A(M.succession(g,2));go(90);A(g.diplomacy.tea.reply);
  Sea.handle(g,'build','shachuan');Sea.handle(g,'build','fuchuan');
  Sea.dispatch(g,1,'nagasaki','silk',0);Sea.dispatch(g,2,'manila','tea',0);go(30);
  A.equal(g.sea.voyages.length,2);g.focus=2;
  Legacy.init(g);World.syncKin(g);Houses.init(g);Economy.init(g);
  for(const check of [M.validExtras,M.validCalendar,Sea.valid,Houses.valid,Diplomacy.valid,Council.valid,Economy.valid])A(check(g),check.name);
  return g;
}
function reload(g){
  const h=clone(g);M.migrate(h);A.equal(g.seed,h.seed);A(M.validCalendar(h));
  A(C.valid(h));A(F.valid(h));M.migrate(h);A.deepEqual(clone(h),clone(g));
  return h;
}
async function check(){
  const g=family(),p=M.current(g),h=clone(g);
  const contract=M.create(305,0,'沈','normal','云','hongzhi',false);
  contract.property[1]=1;contract.money=2000;
  A(M.advance(contract,'rest',0,false,1));A(M.resolve(contract,0));
  A(M.advance(contract,'rest',0,false,45));A(M.resolve(contract,0));
  Diplomacy.handle(contract,'break','r1',null,null,true);
  const canceled=C.tea(contract);
  A.equal(canceled[1].title,'雨损裁决');A.match(canceled[1].body,/补货/);
  A.equal(canceled[2].title,'茶约中止');A.match(canceled[2].body,/净损 42/);
  const sample=family(true);A.equal(sample.people.length,305);reload(sample);
  A.equal(sample.housebook.rooms.filter(Boolean).length,3);
  A.equal(C.rows(g).find(x=>x.key==='tea').steps.length,4);
  const steps=C.tea(g);A.deepEqual(steps.map(x=>x.id),[1,2,2,2]);
  A.match(steps[2].body,/净得 18/);A.match(steps[3].body,/另收 24/);
  for(let i=0;i<400;i++)M.log(g,'日常','试');
  A.equal(g.logs.length,360);A.deepEqual(C.tea(g),steps);
  A(M.rename(g,p,'上官','平安').ok);A.match(C.tea(g)[1].body,/上官平安/);
  A.equal(C.filter(g,C.rows(g),2,1488).some(x=>x.key==='tea'),true);
  A(!C.filter(g,C.rows(g),4,1488).some(x=>x.key==='tea'));
  A(!C.filter(g,C.rows(g),2,1489).length);reload(g);
  const fields=['locks','visage'];
  for(const name of fields){const b=clone(g);b.people[0][name]=[11];A(!M.validCalendar(b));}
  for(const patch of [{ids:[0]},{day:-1},{no:100},{kind:'<bad>'},{body:'<tag>'}]){
    const b=clone(g);Object.assign(b.scrollBook.entries[0],patch);A(!M.validCalendar(b));
  }
  const old=clone(h);delete old.scrollBook;
  for(const q of old.people)delete q.visage;
  old.people[0].outfit=1;old.people[0].outfitStage=5;
  const seed=old.seed;M.migrate(old);A.equal(old.seed,seed);reload(old);
  A.equal(old.people[0].outfit,1);A.deepEqual(C.tea(old),steps);
  const r=clone(h);r.money=40;A.equal(C.estate(r),0);
  r.money=500;r.housebook.rooms=[null,null,null];A.equal(C.estate(r),1);
  r.money=1250;A.equal(C.estate(r),2);r.people[1].rank[0]=4;A.equal(C.estate(r),3);
  r.court={ruler:2};A.equal(C.estate(r),4);r.court.ruler=4;r.people[1].retired=true;A.equal(C.estate(r),2);
  const e=g.scrollBook.entries[0];e.body='案 <script>alert(1)</script> & "新" C:\\Users\\test\\save.json';
  const html=await C.souvenir(g,new Set(['n1']),[e.ids[0],5]);
  A.match(html,/&lt;script&gt;/);A.doesNotMatch(html,/file:|Users|<script|editRef|scrollBook|visage|一纸茶约|海船|欧阳知远/i);
  A.equal((html.match(/<figure>/g)||[]).length,1);
  A(!(await C.souvenir(h,new Set(['tea']),[])).includes('<figure>'));
  const dressed=clone(h),who=dressed.people[1];
  who.locks=[3,5,3,0,1,0];
  const exact=JSON.stringify(dressed);
  A(F.setStyle('layered'));
  for(const mode of ['standard','lite','reduced']){
    const screen=await C.souvenir(dressed,new Set(['tea']),[2],q=>F.exportPortrait(dressed,q,mode));
    A(screen.includes(F.svg(dressed,who,mode)));
    A.equal((screen.match(/<svg /g)||[]).length,1);
    A.doesNotMatch(screen,/<image|data:image|blob:|file:|<script|scrollBook|visage|locks|欧阳知远/);
    A.equal(JSON.stringify(dressed),exact);
  }
  A(F.setStyle('classic'));
  const play=(mode,d)=>{
    const a=clone(h);
    for(let i=0;M.stamp(a)<481&&i<880;i++){
      const before=JSON.stringify(a);
      for(const q of a.people)F.svg(a,q,mode);
      C.rows(a);C.estate(a);A.equal(JSON.stringify(a),before);
      if(a.event)A(M.resolve(a,0));else A(M.advance(a,'rest',0,false,Math.min(d,481-M.stamp(a))));
    }
    A.equal(M.stamp(a),481);return a;
  };
  const standard=play('standard',90);
  const ports=C.rows(standard).filter(x=>x.label==='海贸');
  A.equal(ports.length,2);A(ports.every(x=>x.ids.includes(2)&&x.body.includes('往返')));
  const voyage=h.sea.voyages[0];
  C.landfall(standard,voyage,Sea.ROUTES[1],Sea.CARGOS[0],55);
  A.equal(C.rows(standard).filter(x=>x.label==='海贸').length,2);
  A.deepEqual(standard,play('lite',90));A.deepEqual(standard,play('reduced',90));
  console.log('双亲手足、履约和回信、宅院、独立导出、旧谱迁移、三种显示下相同日程结算通过');
  for(const mode of ['civil','military','family','wealth']){
    const t=M.create(117,0,'林','normal','明','hongzhi',true);Legacy.init(t);
    for(let y=1;y<=150;y++){
      while(M.stamp(t)<360*y){
        const d=M.stamp(t);A(M.bot(t,mode,y*360-d));
        if(t.end?.type==='win')A(Council.continueGame(t));
        A(!t.end&&M.stamp(t)>d);
      }
      A(M.validCalendar(t));A(C.valid(t));A(Economy.valid(t));A(Sea.valid(t));
      if(y%50===0)reload(t);
    }
    A.equal(t.scrollBook.entries.filter(e=>e.kind==='head').length,t.transfers);
    const len=Buffer.byteLength(JSON.stringify(t));A(len<1200000);
    console.log(mode,'150年',t.people.length,'人',C.rows(t).length,'记',len,'字节');
  }
  if(['--sample','--large'].includes(process.argv[2])){
    const file=process.argv[3];A(file&&file.endsWith('.json'));
    fs.writeFileSync(file,JSON.stringify(process.argv[2]==='--large'?sample:h),{flag:'wx'});
  }
}
check().catch(e=>{console.error(e);process.exitCode=1;});
