/* 大明世家 · 纯数据回合引擎。所有随机数随存档保存。 */
const Ming = (() => {
  'use strict';
  const attrs = ['智慧','武力','健康','心情','长相','人缘'];
  const CAP=200;
  const specials=['悟性','根骨','财运','福缘'];
  const difficulties={
    easy:  {name:'简单',start:320,base:5,adult:6,child:3,loss:0,margin:100,gate:0,fee:100,pressure:0},
    normal:{name:'普通',start:240,base:6,adult:7,child:4,loss:1,margin:93,gate:30,fee:115,pressure:8},
    hard:  {name:'困难',start:160,base:7,adult:8,child:5,loss:2,margin:84,gate:60,fee:135,pressure:17},
    real:  {name:'现实',start:108,base:8,adult:9,child:5,loss:3,margin:76,gate:85,fee:155,pressure:25}
  };
  const rule=g=>difficulties[g.difficulty]||difficulties.easy;
  const isReal=g=>g.difficulty==='real';
  function setDifficulty(g,key){
    if(!Object.hasOwn(difficulties,key)||g.event||g.end||g.resume)return false;
    if(key===g.difficulty)return true;
    if(key==='real'){g.lastUnit=g.unit;g.unit=1;}
    else if(isReal(g)){g.unit=g.lastUnit||90;delete g.lastUnit;}
    g.difficulty=key;
    log(g,'家业','难度变更','本局改为「'+rule(g).name+'」。现有家业和人物数值保留。');
    return true;
  }
  function setUnit(g,n){
    if(g.end||g.event||!Number.isInteger(n)||!Object.hasOwn(units,n)||isReal(g)&&n!==1)return false;
    g.unit=n;return true;
  }
  // 旧档补齐资质时不消耗剧情随机序列，亲生子女会继承双亲部分资质。
  function seedSpecials(g,p){
    const genes=p.adopt?[]:p.parents.map(id=>byId(g,id)).filter(q=>q?.apt);
    const r={seed:(Math.imul(p.id||p.name.charCodeAt(0),2654435761)^Math.imul(p.born,7919)^p.name.charCodeAt(1))>>>0};
    return specials.map((_,i)=>{
      const base=random(r,27,82);
      if(!genes.length)return base;
      const avg=genes.reduce((s,q)=>s+q.apt[i],0)/genes.length;
      return Math.min(CAP,Math.round((avg+base)/2));
    });
  }
  const tier=(p,i)=>Math.floor((p.apt?.[i]||0)/40);
  const talent=(p,i)=>round(Math.min(CAP,(p.apt?.[i]||0)+(p.aptPart?.[i]||0)/90));
  function addStat(p,i,delta){
    const next=p.s[i]+delta;
    p.s[i]=clamp(next,0,CAP);
    // 1.5 减 1 后仍有 0.5，只有越过下限或达到上限时才清零余数。
    if(p.part&&(next>=CAP||next<0))p.part[i]=0;
  }
  const seasons = ['春','夏','秋','冬'];
  const surnames = [...'沈顾陆苏林徐许谢江叶周柳陈宋程'];
  const given = [
    '知远 砚舟 怀瑾 明轩 云深 景行 修文 望舒 子谦 知行 清和 行简 逸之 书衡 允之 霁川 长安 南星 怀安 砚秋 仲景 谨言 鹤年 安澜 远山 书白 惟宁 玉衡 临风 柏舟'.split(' '),
    '清婉 若兰 明珠 映雪 令仪 云岫 采薇 书瑶 含章 晚晴 念棠 昭华 佩兰 素心 知微 疏桐 听澜 如玉 静姝 玉笙 惜春 锦书 芷宁 语棠 月白 予安 念慈 柔嘉 清歌 映秋'.split(' ')
  ];
  const traits = {
    聪颖:'研读时额外增加 2 点智慧。',骁勇:'练武时额外增加 2 点武力。',善贾:'行商收益额外增加 12 两。',
    豁达:'每季自然恢复 2 点心情。',健朗:'每季自然恢复 1 点健康。',亲和:'游历时额外增加 2 点人缘，结亲机会提高 8%。',
    俊秀:'初始长相提高 10 点，游历时额外增加 2 点家声。',勤勉:'读书、练武时额外增加 1 点主属性。'
  };
  const geneDefs = {
    genius:{
      family:'天资',
      tiers:[
        {name:'早慧',desc:'研读智慧 +2，悟性成长 +50%，文试成功率 +4%。'},
        {name:'奇才',desc:'研读智慧 +4，悟性成长 +100%，文试成功率 +8%，生来智慧 +6。'},
        {name:'绝世天才',desc:'研读智慧 +6，悟性成长 +150%，文试成功率 +14%，生来智慧 +12。'}
      ]
    },
    martial:{
      family:'武骨',
      tiers:[
        {name:'虎骨',desc:'习武武力 +2，根骨成长 +50%，武试成功率 +4%，私兵战力加成。'},
        {name:'将星',desc:'习武武力 +4、健康 +2，根骨成长 +100%，武试成功率 +8%，生来武力 +6。'},
        {name:'天煞武神',desc:'习武武力 +6、健康 +4，根骨成长 +150%，武试成功率 +14%，生来武力 +12。'}
      ]
    },
    beauty:{
      family:'容颜',
      tiers:[
        {name:'清丽',desc:'生来长相 +10，游历家声 +2，说亲与勾引成功率 +6%。'},
        {name:'倾城',desc:'生来长相 +18，游历家声 +4，说亲与勾引成功率 +14%。'},
        {name:'绝代风华',desc:'生来长相 +28、人缘 +8，游历家声 +6，说亲与勾引成功率 +22%。'}
      ]
    },
    vital:{
      family:'体魄',
      tiers:[
        {name:'康健',desc:'寿元 +6，每季健康 +2，休养健康 +4。'},
        {name:'长生相',desc:'寿元 +12，每季健康 +3，休养健康 +8，年老衰减减半。'},
        {name:'龟鹤延年',desc:'寿元 +20，每季健康 +4，休养健康 +12，求子成功率 +15%。'}
      ]
    },
    fortune:{
      family:'商脉',
      tiers:[
        {name:'通商',desc:'行商多赚 12 两，财运成长 +50%，奇遇率 +3%。'},
        {name:'陶朱之才',desc:'行商多赚 26 两，财运成长 +100%，奇遇率 +6%。'},
        {name:'点石成金',desc:'行商多赚 45 两，财运成长 +150%，奇遇率 +10%，全族产业分红 +5%。'}
      ]
    }
  };
  const geneKeys = Object.keys(geneDefs);
  const geneTier = (p,id) => (p?.genes||[]).find(x=>x.id===id)?.tier||0;
  function geneInfo(gene){
    const def=geneDefs[gene?.id];
    if(!def)return null;
    const t=clamp(gene.tier||1,1,3);
    const info=def.tiers[t-1];
    return {id:gene.id,family:def.family,tier:t,chain:gene.chain||1,name:info.name,desc:info.desc};
  }
  function rollGene(g,tierMax=1){
    const id=pick(g,geneKeys);
    const tier=tierMax>=2&&random(g,1,100)<=16?2:1;
    return {id,tier,chain:1};
  }
  function inheritGenes(g,parentObjs,adopt=false){
    const pa=(parentObjs||[]).filter(Boolean);
    const result=[],upgrades=[];
    if(adopt||!pa.length){
      if(random(g,1,100)<=18)result.push(rollGene(g,1));
      return {genes:result,upgrades};
    }
    const families=[...new Set(pa.flatMap(q=>(q.genes||[]).map(x=>x.id)))];
    for(const id of families){
      if(!geneDefs[id])continue;
      const matches=pa.map(q=>(q.genes||[]).find(x=>x.id===id)).filter(Boolean);
      if(matches.length>=2){
        if(random(g,1,100)>88)continue;
        const maxT=Math.max(matches[0].tier,matches[1].tier);
        const minT=Math.min(matches[0].tier,matches[1].tier);
        let tier=maxT===minT?maxT:(random(g,1,100)<=68?maxT:minT);
        const chain=Math.max(matches[0].chain||1,matches[1].chain||1)+1;
        const upOdds=tier<3?Math.min(78,36+(chain-1)*12):0;
        if(upOdds&&random(g,1,100)<=upOdds){
          const fromTier=tier;tier++;
          upgrades.push({id,fromTier,toTier:tier,fromName:geneDefs[id].tiers[fromTier-1].name,toName:geneDefs[id].tiers[tier-1].name,chain});
        }
        result.push({id,tier,chain});
      }else{
        const src=matches[0],srcChain=src.chain||1;
        const odds=Math.min(82,54+(srcChain-1)*8);
        if(random(g,1,100)>odds)continue;
        const chain=srcChain+1;
        let tier=src.tier;
        if(tier>1&&srcChain<2&&random(g,1,100)<=12)tier--;
        const upOdds=tier<3&&chain>=2?Math.min(58,16+(chain-2)*14):0;
        if(upOdds&&random(g,1,100)<=upOdds){
          const fromTier=tier;tier++;
          upgrades.push({id,fromTier,toTier:tier,fromName:geneDefs[id].tiers[fromTier-1].name,toName:geneDefs[id].tiers[tier-1].name,chain});
        }
        result.push({id,tier,chain});
      }
    }
    if(!result.length&&random(g,1,100)<=9)result.push(rollGene(g,1));
    result.sort((a,b)=>b.tier-a.tier||b.chain-a.chain);
    const trimmed=result.slice(0,2);
    const keptIds=new Set(trimmed.map(x=>x.id));
    return {genes:trimmed,upgrades:upgrades.filter(u=>keptIds.has(u.id))};
  }
  function applyGeneBorn(p,previous=[]){
    const gain=(key,levels)=>levels[geneTier(p,key)]-levels[geneTier({genes:previous},key)];
    addStat(p,0,gain('genius',[0,0,6,12]));
    addStat(p,1,gain('martial',[0,0,6,12]));
    addStat(p,4,gain('beauty',[0,10,18,28]));
    addStat(p,5,gain('beauty',[0,0,0,8]));
    p.life=Math.min(200,(p.life??76)+gain('vital',[0,6,12,20]));
  }
  // 升阶只补两阶之间的差额，另一条血脉保持原状。
  function awaken(p,id,tier=1){
    const before=p.genes.map(x=>({...x}));
    const up=p.genes.find(x=>x.tier<3);
    if(up)up.tier++;
    else if(p.genes.length<2&&!p.genes.some(x=>x.id===id))p.genes.push({id,tier,chain:1});
    else return false;
    applyGeneBorn(p,before);
    return true;
  }
  const extraSurnames=['赵','钱','孙','李','王','张','吴','郑','冯','褚','卫','蒋','韩','杨','朱','秦','尤','何','吕','施','张','孔','曹','严','华','魏','陶','姜','欧阳','上官','司马','诸葛','慕容','长孙','公孙'];
  const validSurname=s=>typeof s==='string'&&/^[一-龥]{1,2}$/.test(s);
  const validGiven=s=>typeof s==='string'&&/^[一-龥]{1,3}$/.test(s);
  function splitName(p,house=''){
    const name=p?.name||'';
    const len=p?.surnameLen===2&&name.length>2?2:(!p?.surnameLen&&house.length===2&&name.startsWith(house)&&name.length>2?2:1);
    return {surname:name.slice(0,len),given:name.slice(len)};
  }
  function randomSurname(g){
    const pool=[...surnames,...extraSurnames];
    return pick(g,pool);
  }
  function randomGiven(g,sex=0){
    return pick(g,given[sex?1:0]);
  }
  function rename(g,p,newSurname,newGiven,syncHouse=false){
    const sn=String(newSurname||'').trim(),gn=String(newGiven||'').trim();
    if(!validSurname(sn)||!validGiven(gn))return {ok:false,error:'姓氏需 1 至 2 个汉字，名字需 1 至 3 个汉字。'};
    const full=sn+gn;
    if(alive(g).some(q=>q!==p&&q.name===full))return {ok:false,error:'与在世族人重名，请另择佳名。'};
    const changedName=p.name!==full;
    if(changedName){
      log(g,'宗族','更名改姓',p.name+'更名为'+full+'。');
      memorial(g,'rename',[p.id],'更名入谱',p.name+'更名为'+full+'。');
      p.name=full;
      if(typeof World!=='undefined')World.syncKin(g);
    }
    p.surnameLen=sn.length;
    if(syncHouse&&sn!==g.house){
      const oldHouse=g.house;
      g.house=sn;
      log(g,'宗族','易姓立堂','家族堂号由「'+oldHouse+'氏」改立为「'+sn+'氏」。');
    }
    return {ok:true};
  }
  const offices = [
    [
      ['院试','秀才',46,0,8,6,3,4],
      ['乡试','举人',56,0,15,10,7,6],
      ['会试殿试','进士',66,40,24,15,13,8],
      ['入翰林院','翰林学士',75,49,36,20,36,10],
      ['执掌六部','六部尚书',83,60,54,30,95,12],
      ['入阁拜相','内阁首辅',92,72,76,40,240,25]
    ],[
      ['武科比试','百户',44,0,8,6,4,4],
      ['边塞立功','千户',54,0,16,12,8,6],
      ['出镇一方','指挥使',65,40,27,18,18,9],
      ['统领三军','大都督',76,52,42,35,110,12],
      ['封王开府','郡王',85,62,62,85,650,16],
      ['受禅登基','皇帝',95,75,88,200,0,40]
    ]
  ];
  const businesses = [
    {name:'水田',unit:'庄',cost:86,income:9,desc:'整庄出租，田租按季折算。每逢秋收，每庄另有 4 两进项。'},
    {name:'茶庄',unit:'间',cost:210,income:24,desc:'春采新茶，四季迎客。每到春季，每间多收 8 两。'},
    {name:'绸缎铺',unit:'间',cost:420,income:49,desc:'江南织造，货通南北。家声每满 20，每间多收 2 两，至多 20 两。'}
  ];
  const passive = {0:'习文',1:'习武',2:'营生',3:'休养'};
  const keys = ['study','train','trade','tour','love','rest'];
  const clamp = (n,a=0,b=100) => Math.max(a, Math.min(b,n));
  const pick = (g,ls) => ls[random(g,0,ls.length-1)];
  function random(g,a,b) {
    g.seed = (Math.imul(g.seed,1664525)+1013904223)>>>0;
    return a+Math.floor(g.seed/4294967296*(b-a+1));
  }
  const chinese = n => n===0?'零':n>99?String(n): (n>=20?'零一二三四五六七八九'[Math.floor(n/10)]:'')+(n>=10?'十':'')+(n%10?'零一二三四五六七八九'[n%10]:'');
  function date(g,t=g.t) {
    const year = (g.startYear??1488)+Math.floor(t/4);
    let [base,era] = [[1645,'续明'],[1628,'崇祯'],[1621,'天启'],[1620,'泰昌'],[1573,'万历'],[1567,'隆庆'],[1522,'嘉靖'],[1506,'正德'],[1488,'弘治']].find(x=>year>=x[0]);
    if(g.reign!=null && year>=g.reign){ base=g.reign; era='承平'; }
    return [era+(year===base?'元':chinese(year-base+1))+'年',seasons[t%4],year];
  }
  const byId = (g,id) => !id?undefined:g.people[id-1]?.id===id?g.people[id-1]:g.people.find(p=>p.id===id);
  const alive = g => g.people.filter(p=>p.death==null);
  const current = g => byId(g,g.focus);
  const units={1:'一天',7:'一周',30:'一个月',90:'一季',360:'一年'};
  const stamp=(g)=>90*g.t+(g.day||0);
  const birthday=p=>90*p.born+(p.bornDay||0);
  const age = (g,p) => Math.floor(((p.death==null?stamp(g):p.death*90)-birthday(p))/360);
  const spouse = (g,p) => {const q=byId(g,p.mate);return p.death==null&&q&&q.death==null&&q.mate===p.id?q:null;};
  const children = (g,p) => g.people.filter(q=>q.parents.includes(p.id));
  const ruler=g=>g.court?byId(g,g.court.ruler):null;
  const title = (g,p) => p.id===g.court?.ruler?'皇帝':p.retired?(p.death==null?'太上皇':'先帝'):p.id===g.court?.heir?'皇储':p.formerChief?'致仕首辅':p.rank[0]+p.rank[1]===0?(age(g,p)<6?'稚子':age(g,p)<18?'学童':'布衣'):offices[+(p.rank[1]>=p.rank[0])][Math.max(...p.rank)-1][1];
  const has = (p,trait) => +p.traits.includes(trait);
  const income = (g,p) => p.death!=null||p.id===g.court?.ruler||p.retired||p.formerChief?0:Math.max(...p.rank.map((lv,i)=>lv?offices[i][lv-1][6]:0));
  function memorial(g,kind,ids,title,body=''){
    if(typeof Chronicle!=='undefined')Chronicle.add(g,kind,ids,title,body);
  }
  function upgradeArt(g){
    if(typeof Appearance!=='undefined')Appearance.init(g);
    if(typeof Chronicle!=='undefined')Chronicle.init(g);
  }
  function log(g,kind,headline,body='',t=g.t) {
    g.logs.unshift({kind,headline,body,t,day:t===g.t?g.day||0:0});
    if(g.logs.length>360)g.logs.length=360;
  }
  function makePerson(g,sex,surname,gen,years,parents=[],visitor=false,adopt=false,extraParentObjs=null){
    let name=surname+pick(g,given[sex]);
    const taken=new Set(alive(g).map(x=>x.name));
    for(let n=0;n<25 && taken.has(name);n++)name=surname+pick(g,given[sex]);
    if(taken.has(name)){
      const free=given[sex].map(s=>surname+s).find(s=>!taken.has(s));
      if(free)name=free;
      else outer:for(const zi of '承启文世元怀德永昭彦守廷维'){
        for(const tail of given[sex])if(!taken.has(surname+zi+tail)){name=surname+zi+tail;break outer;}
      }
    }
    const tr=[pick(g,Object.keys(traits).slice(0,4)),pick(g,Object.keys(traits).slice(4))];
    const s=[random(g,32,45),random(g,30,44),random(g,77,95),random(g,72,90),random(g,60,85),random(g,34,50)];
    const p={id:visitor?0:g.next++,name,surnameLen:surname.length,sex,gen,born:g.t-years*4,life:random(g,68,84),parents,mate:0,rank:[0,0],fails:[0,0],s,traits:tr,genes:[],pref:s[0]>=s[1]?0:1,death:null,kin:!visitor};
    p.bornDay=g.day||0;
    p.face=(g.seed>>>8)%9;
    const parentObjs=extraParentObjs||(adopt?[]:parents.map(id=>byId(g,id)).filter(Boolean));
    if(years<18){
      const lineage=adopt?[]:parents;
      for(const i of [0,1,4,5]){
        const avg=parentObjs.length?parentObjs.reduce((r,q)=>r+q.s[i],0)/parentObjs.length:s[i];
        s[i]=Math.round((i===4?36:6)+avg*(i===4?.5:.17)+years*1.35+random(g,-3,4));
      }
      if(parentObjs.length) {
        const i=random(g,0,1);
        const parent=pick(g,parentObjs);
        // 修改器允许调整特质顺序，沿袭时不能让同一特质占据两格。
        if(parent.traits&&parent.traits[i]!==tr[1-i])tr[i]=parent.traits[i];
        if(g.seed%4!==0)p.face=parent.face??0;
      }
      const inherited=inheritGenes(g,parentObjs,adopt);
      p.genes=inherited.genes;
      p._geneUpgrades=inherited.upgrades;
    }else if(visitor){
      if(random(g,1,100)<=34)p.genes=[rollGene(g,2)];
    }else if(gen>1){
      if(random(g,1,100)<=28)p.genes=[rollGene(g,1)];
    }
    s[4]=clamp(s[4]+has(p,'俊秀')*10,0,CAP);
    applyGeneBorn(p);
    p.adopt=adopt;
    if(!visitor&&typeof Appearance!=='undefined')Appearance.ensure(g,p);
    p.apt=seedSpecials(g,p);
    if(typeof Houses!=='undefined')Houses.initPerson(g,p);
    return p;
  }
  function create(seed=Date.now(),sex=0,surname='',difficulty='easy',customGiven='',scenarioId='hongzhi',story=true) {
    const g={version:1,calendar:2,kinAuto:true,day:0,unit:90,dust:0,renown:0,court:null,seed:seed>>>0,t:0,money:320,fame:12,property:[1,0,0],people:[],next:1,focus:1,head:1,house:'',route:0,connections:[],mods:[],hooks:[],
      logs:[],expect:[],wins:[],end:null,event:null,endless:false,reign:null,result:'',transfers:0};
    g.difficulty=Object.hasOwn(difficulties,difficulty)?difficulty:'easy';
    const era=typeof Scenarios!=='undefined'?Scenarios.get(scenarioId):null;
    g.scenarioId=era?.id||'hongzhi';g.startYear=era?.year||1488;
    g.money=rule(g).start;
    if(isReal(g))g.unit=1;
    g.house=validSurname(surname)?surname:pick(g,surnames);
    const p=makePerson(g,sex,g.house,1,18);
    if(validGiven(customGiven)){p.name=g.house+customGiven;p.surnameLen=g.house.length;}
    p.s[0]=random(g,39,44);p.s[1]=random(g,33,40);p.pref=0;
    // 开局家主自带一项血脉遗传特质，方便玩家体验代际遗传与升阶。
    p.genes=[rollGene(g,2)];
    applyGeneBorn(p);
    g.people.push(p);
    if(typeof Chronicle!=='undefined')Chronicle.init(g,true);
    const gInfo=geneInfo(p.genes[0]);
    log(g,'家业','祖业入账','祖传一座田庄，家银 '+g.money+' 两。开局难度为「'+rule(g).name+'」。');
    log(g,'宗族',p.name+'接掌家业','年届十八，立户于'+(era?.place||'应天府')+'。天生「'+gInfo.name+'」血脉，自此'+g.house+'氏一脉由你执掌。');
    if(typeof World!=='undefined')World.init(g);
    if(typeof Sea!=='undefined')Sea.init(g);
    if(typeof Houses!=='undefined')Houses.init(g);
    if(typeof Diplomacy!=='undefined')Diplomacy.init(g);
    if(typeof Council!=='undefined')Council.init(g);
    if(era)Scenarios.setup(g,story);
    if(typeof Economy!=='undefined')Economy.init(g);
    if(era)Scenarios.begin(g);
    return g;
  }
  // 以谱中父母、婚配的实际连线认亲。再婚后，过去的婚配仍可追溯。
  function spouses(g,p){
    return g.people.filter(q=>q.id!==p.id&&(q.mate===p.id||q.id===p.mate));
  }
  const shared=(a,b)=>a.parents.filter(id=>b.parents.includes(id)).length;
  const older=(a,b)=>birthday(a)<birthday(b)||birthday(a)===birthday(b)&&a.id<b.id;
  function relation(g,p,h=byId(g,g.head),links=true){
    if(p.id===h.id)return h.id===g.head?'家主':'本人';
    if(p.mate===h.id||h.mate===p.id)return p.death==null?(p.sex?'妻子':'丈夫'):(p.sex?'亡妻':'亡夫');
    if(h.parents.includes(p.id))return (h.adopt?'养':'')+(p.sex?'母亲':'父亲');
    if(p.parents.includes(h.id))return p.adopt?(p.sex?'养女':'养子'):(p.sex?'女儿':'儿子');
    if(shared(h,p)){
      const half=shared(h,p)===1&&!h.adopt&&!p.adopt;
      const sib=older(p,h)?(p.sex?'姐姐':'哥哥'):(p.sex?'妹妹':'弟弟');
      return half?(byId(g,h.parents.find(id=>p.parents.includes(id))).sex?'同母':'同父')+sib:sib;
    }
    const up=h.parents.map(id=>byId(g,id)),down=p.parents.map(id=>byId(g,id));
    for(const a of up){
      if(a.parents.includes(p.id))return (a.sex?'外':'')+(p.sex?'祖母':'祖父');
      if(spouse(g,a)?.id===p.id)return p.sex?'继母':'继父';
      if(shared(a,p))return a.sex?(p.sex?'姨母':'舅父'):(p.sex?'姑母':older(p,a)?'伯父':'叔父');
      for(const b of down)if(shared(a,b))return (a.sex||b.sex?'表':'堂')+(older(p,h)?p.sex?'姐':'兄':p.sex?'妹':'弟');
    }
    for(const a of down){
      if(a.parents.includes(h.id))return (a.sex?'外':'')+(p.sex?'孙女':'孙子');
      if(spouse(g,a)?.id===h.id)return p.sex?'继女':'继子';
      if(shared(a,h))return a.sex?(p.sex?'外甥女':'外甥'):(p.sex?'侄女':'侄子');
    }
    const partner=spouse(g,h);
    if(partner?.parents.includes(p.id))return partner.sex?(p.sex?'岳母':'岳父'):(p.sex?'婆母':'公公');
    if(partner&&shared(partner,p))return '姻亲';
    if(links){
      const q=spouse(g,p)||byId(g,p.mate);
      if(q){
        if(q.parents.includes(h.id))return p.sex?'儿媳':'女婿';
        if(shared(q,h))return q.sex?(older(q,h)?'姐夫':'妹夫'):(older(q,h)?'嫂嫂':'弟媳');
        for(const a of up)if(shared(a,q))return a.sex?(q.sex?'姨父':'舅母'):(q.sex?'姑父':older(q,a)?'伯母':'婶母');
      }
    }
    if(p.branch||h.branch)return '旁支';
    const asc=(a,b)=>{
      let layer=a.parents,depth=1;
      while(layer.length&&depth<=g.people.length){
        if(layer.includes(b.id))return depth;
        layer=[...new Set(layer.flatMap(id=>byId(g,id).parents))];depth++;
      }
      return 0;
    };
    const above=asc(h,p),below=asc(p,h);
    if(above)return (above===3?'曾':above===4?'高':'')+(p.sex?'祖母':'祖父');
    if(below)return below>4?'后裔':(below===3?'曾孙':'玄孙')+(p.sex?'女':'');
    return !p.kin?'姻亲':p.gen<h.gen?'族亲长辈':p.gen>h.gen?'族亲晚辈':'同辈族亲';
  }

  // 皇位以唯一的在位者为准。家主可以交出家业而继续在位。
  function successors(g,h=ruler(g)){
    if(!h)return [];
    const list=alive(g).filter(q=>q.id!==h.id&&q.kin&&!q.retired);
    const depths=new Map([[h.id,0]]);
    for(const p of g.people){
      const parent=p.parents.find(id=>depths.has(id));
      if(parent!=null)depths.set(p.id,depths.get(parent)+1);
    }
    const order=p=>depths.get(p.id)??(shared(p,h)?1000:1001+Math.abs(h.gen-p.gen));
    return list.sort((a,b)=>order(a)-order(b)||birthday(a)-birthday(b)||a.id-b.id);
  }
  function cadet(g,h){
    const next=makePerson(g,random(g,0,1),g.house,h.gen+1,18);
    next.branch=true;g.people.push(next);
    memorial(g,'kin',[next.id],'旁支承嗣','族老推举'+next.name+'入府，延续香火。');
    log(g,'宗族','旁支承嗣','族老推举旁支子弟'+next.name+'入府，延续香火。');
    return next;
  }
  function enthrone(g,q,reason,silent=false){
    const c=g.court??={ruler:0,heir:0,treasury:1800000,trust:70,works:0,decree:-1,history:[],remainder:0};
    const h=ruler(g);
    if(h){
      h.retired=true;h.rank[1]=Math.min(h.rank[1],5);
      const last=c.history.at(-1);
      if(last)last.until=stamp(g);
    }
    c.ruler=q.id;c.heir=0;
    q.rank[0]=Math.min(q.rank[0],5);q.rank[1]=6;
    delete q.retired;delete q.formerChief;
    c.history.push({id:q.id,since:stamp(g),reason});
    if(g.reign==null)g.reign=date(g)[2]+1;
    if(!silent&&typeof Council!=='undefined')Council.sync(g);
    if(!silent)log(g,'仕途',q.name+'登基',(h&&h.death==null?h.name+'退居太上皇。':'')+reason+'，'+(age(g,q)<18?'年幼，由内阁辅政至十八岁。':'即日起执掌朝政。'));
  }
  function royal(g,cmd,id){
    if(!g.court||g.end||g.event)return false;
    const c=g.court,p=byId(g,id);
    if(!p||!successors(g).includes(p))return false;
    if(cmd==='heir'){
      if(typeof Council!=='undefined'&&(Council.away(g,id)||Council.occupied(g,id)))return false;
      c.heir=id;
      log(g,'仕途','册立皇储',ruler(g).name+'立'+p.name+'为储君。');
    }else if(cmd==='abdicate'&&c.heir===id&&age(g,p)>=18&&age(g,ruler(g))>=18){
      enthrone(g,p,'受禅继位');
    }else return false;
    return true;
  }
  function inheritCrown(g){
    if(!g.court)return;
    const c=g.court,h=ruler(g),line=successors(g);
    if(!line.some(p=>p.id===c.heir))c.heir=0;
    if(h.death==null)return;
    const next=byId(g,c.heir)||line[0]||cadet(g,h);
    enthrone(g,next,c.heir?'奉诏继位':next.branch?'旁支入继':'宗室承统');
  }
  // 游戏中的财税模型。国库、内廷开支与可支配家银各自记账。
  function budget(g){
    const c=g.court;
    if(!c)return null;
    const change=typeof Council!=='undefined'&&g.council?Council.rates(g):{tax:0,upkeep:0};
    const taxes=change.tax+1150000+c.trust*5000+c.works*65000+Math.min(200,g.assessedFame??g.fame)*500;
    const publicCost=change.upkeep+1260000+c.works*24000;
    const grant=Math.round(taxes*.02),palace=Math.round(grant*.6);
    return {taxes,publicCost,grant,palace,surplus:taxes-publicCost-grant};
  }
  const edicts=[
    {name:'修渠兴田',cost:480000,desc:'水利 +1，每季增收 6.5 万两，养护需 2.4 万两。'},
    {name:'开仓赈济',cost:220000,desc:'民心 +10，家声 +6。民心越高，田赋越稳。'},
    {name:'清查亏空',cost:-150000,desc:'追回库银 15 万两，民心 −5。'}
  ];
  function decree(g,i){
    const c=g.court,d=edicts[i];
    if(!c||!d||g.event||g.end||c.decree===g.t||c.treasury<d.cost||(!i&&c.works>=12)||(i===2&&c.trust<5))return false;
    c.decree=g.t;c.treasury-=d.cost;
    if(i===0)c.works++;
    if(i===1){c.trust=clamp(c.trust+10);g.fame+=6;}
    if(i===2)c.trust-=5;
    if(typeof Council!=='undefined')Council.edict(g,i);
    else log(g,'仕途',d.name,'国库 '+sign(-d.cost)+' 两。'+d.desc);
    return true;
  }
  function migrate(g){
    // 老档只补历元，不补发第一年的财物或剧情。
    if(g.scenarioId===undefined&&g.startYear===undefined){
      g.scenarioId='hongzhi';g.startYear=1488;
    }
    g.difficulty??='easy';
    if(isReal(g)){
      g.unit=1;
      // 现实模式在读档后也不允许由跨日任务自动补走时间。
      delete g.resume;
    }else if(g.event&&g.resume&&g.focus===g.head&&g.transfers>0){
      // 旧版自动继承会抢走进行中的日程，令存档无法通过校验。
      const actor=byId(g,g.resume.id);
      if(actor&&actor.death==null)g.focus=actor.id;
    }
    for(const p of g.people){
      p.apt??=seedSpecials(g,p);
      p.genes??=[];
      if(p.surnameLen==null)p.surnameLen=(g.house.length===2&&p.name.startsWith(g.house)&&p.name.length>2)?2:1;
    }
    g.kinAuto??=true;
    g.mods??=[];
    g.hooks??=[];
    if(typeof World!=='undefined')World.init(g);
    if(typeof Sea!=='undefined')Sea.init(g);
    if(typeof World!=='undefined')World.migrate(g);
    if(typeof Houses!=='undefined')Houses.init(g);
    if(typeof Diplomacy!=='undefined')Diplomacy.init(g);
    if(g.calendar===2){
      if(typeof Council!=='undefined')Council.init(g);
      if(typeof Economy!=='undefined')Economy.init(g);
      upgradeArt(g);
      return g;
    }
    Object.assign(g,{calendar:2,unit:isReal(g)?1:90,day:0,dust:0,renown:0,court:null});
    for(const p of g.people){
      p.face=p.face==null?(p.id*11+g.seed)%9:p.face+1;
      p.bornDay=0;
    }
    const monarchs=g.people.filter(p=>p.rank[1]===6);
    if(monarchs.length){
      const start=p=>(g.wins.find(w=>w.route===1&&w.gen===p.gen&&w.name===p.name)?.t??Math.max(0,p.born+72))*90;
      monarchs.sort((a,b)=>start(a)-start(b)||a.gen-b.gen||a.id-b.id);
      // 不让已故者重新即位。末位君主已故时，按谱续立，不复辟已退位的长辈。
      for(const q of monarchs){
        const old=stamp(g);
        const prev=g.court?.history.at(-1);
        enthrone(g,q,'旧谱载入',true);
        const record=g.court.history.at(-1);
        record.since=Math.min(old,Math.max(prev?.since||0,start(q)));
        if(prev)prev.until=Math.min(record.since,(byId(g,prev.id).death??g.t)*90);
      }
      inheritCrown(g);
      log(g,'仕途','重修帝系',ruler(g).name+'在位。已按旧谱整理历任君主，自今起分列国库与家银。');
    }
    const chiefs=alive(g).filter(p=>p.rank[0]===6);
    for(const p of chiefs.slice(0,-1)){p.rank[0]=5;p.formerChief=true;}
    if(typeof Council!=='undefined')Council.init(g);
    if(typeof Economy!=='undefined')Economy.init(g);
    upgradeArt(g);
    return g;
  }
  function validCalendar(g){
    if(typeof Appearance!=='undefined'&&!Appearance.valid(g))return false;
    if(typeof Chronicle!=='undefined'&&!Chronicle.valid(g))return false;
    if(typeof Scenarios!=='undefined'&&!Scenarios.valid(g))return false;
    const int=Number.isSafeInteger,part=n=>int(n)&&n>=0&&n<90;
    if(typeof g.difficulty!=='string'||!Object.hasOwn(difficulties,g.difficulty)||isReal(g)&&(g.unit!==1||g.resume))return false;
    if(g.lastUnit!=null&&(!int(g.lastUnit)||!Object.hasOwn(units,g.lastUnit)))return false;
    if(g.editRef!=null&&(typeof g.editRef!=='string'||!/^[0-9-]{1,55}$/.test(g.editRef)))return false;
    if(typeof (g.kinAuto??true)!=='boolean')return false;
    if(!int(g.unit)||!Object.hasOwn(units,g.unit)||!part(g.dust)||!part(g.day)||!part(g.renown)||!int(g.assessedFame??0))return false;
    const ids=new Set(),capped=(arr,n)=>Array.isArray(arr)&&arr.length===n&&arr.every(v=>int(v)&&v>=0&&v<=CAP);
    for(const p of g.people){
      if(!capped(p.s,6)||!capped(p.apt,4))return false;
      if(p.aptPart!=null&&(!Array.isArray(p.aptPart)||p.aptPart.length!==4||!p.aptPart.every(part)))return false;
      if(p.base!=null&&(!int(p.base.t)||!capped(p.base.s,6)||p.base.apt!=null&&!capped(p.base.apt,4)))return false;
      if(typeof (p.holdFamily??false)!=='boolean'||p.side!=null&&(!int(p.side)||!byId(g,p.side))||p.wedAt!=null&&!int(p.wedAt))return false;
      if(ids.has(p.id)||p.id<1||p.id>=g.next||!part(p.bornDay??0)||p.parents.length>2||p.parents.some(id=>!ids.has(id)))return false;
      if(p.gen<1||p.gen>g.people.length||!int(p.gen))return false;
      if(p.part!=null&&(!Array.isArray(p.part)||p.part.length!==6||!p.part.every(part)))return false;
      if(p.activeDays!=null&&(!int(p.activeDays)||p.activeDays<0||p.activeDays>g.day))return false;
      if(p.marriageFrom!=null&&![0,1,2].includes(p.marriageFrom))return false;
      if(p.outfitStage!=null&&![2,3,4,5].includes(p.outfitStage))return false;
      if(p.surnameLen!=null&&![1,2].includes(p.surnameLen))return false;
      if(p.genes!=null&&(!Array.isArray(p.genes)||p.genes.length>2||!p.genes.every(x=>x&&Object.hasOwn(geneDefs,x.id)&&int(x.tier)&&x.tier>=1&&x.tier<=3&&int(x.chain||1)&&(x.chain||1)>=1)))return false;
      if(p.bastard!=null&&typeof p.bastard!=='boolean')return false;
      if(p.honors!=null&&(!Array.isArray(p.honors)||p.honors.length>12||!p.honors.every(h=>typeof h==='string')))return false;
      if(![p.examAt??0,p.familyAt??0].every(int))return false;
      if(p.mate===p.id||p.death==null&&byId(g,p.mate)?.death===null&&!spouse(g,p))return false;
      ids.add(p.id);
    }
    if(g.expect.some(e=>!part(e.day??0)||e.t*90+(e.day||0)<=stamp(g)||typeof(e.independent??false)!=='boolean'))return false;
    const task=g.resume;
    if(task){
      if(!g.event||task.id!==g.focus||!int(task.left)||task.left<1||task.left>360||task.first!==false||task.automatic!==false||typeof task.label!=='string')return false;
      if(task.key!=='office'&&!keys.includes(task.key)||!int(task.option)||task.option<0||task.option>2)return false;
      if(task.key==='love'?!['bond','marry','baby','adopt'].includes(task.act):task.act!=='')return false;
      if(task.once!==(task.key==='office'||task.key==='love'&&task.act!=='bond'))return false;
    }
    const c=g.court,kings=g.people.filter(p=>p.rank[1]===6);
    if(c==null)return !kings.length;
    if(kings.length!==1||kings[0].id!==c.ruler||kings[0].death!=null||kings[0].retired)return false;
    if(![c.trust,c.works,c.decree,c.treasury,c.heir].every(int)||!part(c.remainder)||c.trust<0||c.trust>100||c.works<0||c.works>12)return false;
    if(c.heir&&!successors(g).some(p=>p.id===c.heir))return false;
    const inPast=n=>int(n)&&n>=0&&n<=stamp(g);
    return Array.isArray(c.history)&&c.history.at(-1)?.id===c.ruler&&c.history.every(h=>ids.has(h.id)&&inPast(h.since)&&(h.until==null||inPast(h.until))&&typeof h.reason==='string');
  }
  const price = (g,i,sell=false) => Math.floor(businesses[i].cost*(1+0.1*(g.property[i]-(sell?1:0)))*(sell?.72:1));
  const yieldOf = (g,i) => businesses[i].income+([g.t%4===2?4:0,g.t%4===0?8:0,Math.min(20,Math.floor((g.assessedFame??g.fame)/20)*2)][i])+(i===0&&connected(g,8)?4:0);
  function balance(g){
    const rules=rule(g);
    let salary=0,living=rules.base,work=0,independent=0;
    const main=byId(g,g.head).side;
    for(const p of alive(g)){
      salary+=income(g,p);
      if(p.side&&p.side!==main){
        independent+=age(g,p)>=18?rules.adult:rules.child;
        continue;
      }
      living+=age(g,p)>=18?rules.adult:rules.child;
      if(p.id!==g.focus && p.id!==g.court?.ruler && !p.retired && p.pref===2 && age(g,p)>=18)work+=8+Math.floor((p.s[0]+p.s[5])/18);
    }
    const hasMidas=alive(g).some(p=>geneTier(p,'fortune')===3);
    const modVal=(id)=>((g.mods||[]).find(m=>m.id===id)?.val)||0;
    const baseLand=g.property.reduce((a,n,i)=>a+(g.economy?Economy.rent(g,i):n)*yieldOf(g,i),0);
    let land=hasMidas?Math.round(baseLand*1.05):baseLand;
    if(modVal('silk_boom'))land=Math.round(land*(1+modVal('silk_boom')/100));
    if(modVal('famine'))land=Math.max(0,Math.round(land*(1-modVal('famine')/100)));
    if(modVal('bumper'))living=Math.max(2,Math.round(living*(1-modVal('bumper')/100)));
    const {grant=0,palace=0}=budget(g)||{};
    const territory=typeof World!=='undefined'?World.income(g):0;
    const army=typeof World!=='undefined'?World.upkeep(g):0;
    return {land,salary,living,work,grant,palace,independent,territory,army,net:land+salary+work+grant+territory-palace-living-army};
  }
  function deal(g,i,sell=false,forced=false){
    if((g.end||g.event)&&!forced)return false;
    const cost=price(g,i,sell);
    if(sell?g.property[i]===0:g.money<cost||g.property[i]>=20)return false;
    g.property[i]+=sell?-1:1;
    g.money+=(sell?1:-1)*cost;
    if(g.economy){
      Economy.sync(g);
      Economy.post(g,'置业',sell?cost:-cost,(forced?'抵债':sell?'卖出':'购入')+businesses[i].name);
    }
    log(g,'家业',(forced?'抵债变卖':sell?'售出':'购入')+businesses[i].name+'一'+businesses[i].unit,(sell?'收银 ':'支银 ')+cost+' 两。');
    return true;
  }
  function succession(g,id,forced=false) {
    const q=byId(g,id),h=byId(g,g.head);
    if(!q||q.id===g.head||q.death!=null||(!forced&&(!q.kin||age(g,q)<18||q.gen<=h.gen||g.end||g.event)))return false;
    // 家主辞世时，其他在世族人仍要完成玩家为其安排的跨季日程。
    if(!forced&&typeof Council!=='undefined'&&Council.away(g,id))return false;
    if(!forced||current(g).death!=null)g.focus=id;
    g.transfers++;g.head=id;
    memorial(g,'head',[id,h.id],q.name+'继任家主',h.name+(forced?'身后，':'交出家印，')+'第'+chinese(q.gen)+'代'+q.name+'接掌家业。');
    if(typeof Council!=='undefined')Council.sync(g);
    if(!forced&&typeof Diplomacy!=='undefined')Diplomacy.resume(g);
    log(g,'宗族',q.name+'继任家主','第'+chinese(q.gen)+'代执掌门户，家银、产业与家声悉数承继。');
    return true;
  }
  function proposal(g,p) {
    const r={...g,seed:(Math.imul(g.t+1,15973)+p.id*81731+g.seed)>>>0};
    return [0,1,2].map((i)=>{
      const q=makePerson(r,1-p.sex,pick(r,surnames.filter(x=>x!==g.house&&x!==p.name[0])),p.gen,clamp(age(g,p)+random(r,-5,4),18,78),[],true);
      q.face=age(g,q)<38?(i*3+g.t+p.id)%9:[0,7,6][(i+g.t+p.id)%3];
      q.marriageFrom=i;
      if(typeof Appearance!=='undefined')Appearance.ensure(g,q);
      q.life=Math.max(q.life,age(g,q)+5);
      q.pref=i===0?0:i===1?2:1;
      if(i===0)q.s[0]+=14;
      if(i===1)q.s[5]+=18;
      if(i===2)q.s[1]+=18;
      const odds=clamp(Math.floor(36+p.s[4]*.4+p.s[5]*.48+p.s[3]*.12+g.fame*.2+has(p,'亲和')*8+[0,6,14,22][geneTier(p,'beauty')]-i*6+tier(p,3)*2-rule(g).pressure*.5),35,100);
      return {q,odds,cost:[32,48,40][i],from:['书香门第','商贾之家','将门之后'][i]};
    });
  }
  function familyPlan(g,p) {
    const q=spouse(g,p), due=g.expect.find(e=>e.parents.includes(p.id));
    if(age(g,p)<18)return {act:'bond',label:'亲子相伴',desc:'人缘 +6 · 心情 +8',cost:2};
    if(due)return {act:'bond',label:'静候佳音',desc:(due.t*90+(due.day||0)-stamp(g))+' 天后添丁',cost:2};
    const wait=Math.max(p.familyAt||0,q?.familyAt||0)-stamp(g);
    if(wait>0)return {act:'bond',label:'陪伴家人',desc:'再等 '+wait+' 天',cost:2};
    if(!q)return {act:'marry',label:'寻觅良缘',desc:'说媒 · 缔结姻亲',cost:32};
    if(children(g,p).filter(x=>x.death==null).length>=3||children(g,q).filter(x=>x.death==null).length>=3)return {act:'bond',label:'天伦之乐',desc:'人缘 +6 · 心情 +8',cost:2};
    if(typeof World!=='undefined'&&World.expecting(g,p.sex?p:q))return {act:'bond',label:'静候佳音',desc:'已有身孕，安心调养',cost:2};
    if(age(g,p.sex?p:q)>45)return {act:'adopt',label:'收养子女',desc:'迎养幼子 · 30 两',cost:30};
    const vitalBonus=(geneTier(p,'vital')===3||geneTier(q,'vital')===3)?15:0;
    const odds=clamp(Math.floor(40+(p.s[2]+q.s[2])*.2+(p.s[3]+q.s[3])*.12+vitalBonus),55,100);
    return {act:'baby',label:'绵延子嗣',desc:'求子 · '+odds+'% 成功',odds,cost:12};
  }

  function wed(g,p,q,independent=false){
    q.id=g.next++;q.mate=p.id;p.mate=q.id;
    if(typeof Appearance!=='undefined')Appearance.ensure(g,q);
    if(typeof Houses!=='undefined')Houses.initPerson(g,q);
    p.wedAt=q.wedAt=stamp(g);
    q.familyAt=p.familyAt=stamp(g)+90;
    if(independent)p.side=p.id;
    if(p.side)q.side=p.side;
    g.people.push(q);
    const origin=q.origin?g.world?.rivals.find(r=>r.id===q.origin.rival)?.title:['书香门第','商贾之家','将门之后'][q.marriageFrom];
    memorial(g,'wed',[p.id,q.id],'两姓结亲',p.name+'与'+q.name+'成婚。'+(origin?'姻亲出自'+origin+'。':''));
    mod(p,[0,0,0,16,0,5]);g.fame+=independent?2:5;
  }
  function familyOptions(g,p,size){
    const skip=text=>({text});
    if(p.death!=null)return skip('已故');
    const partner=spouse(g,p);
    const due=g.expect.find(e=>e.parents.includes(p.id));
    if(due)return skip('待产 · 还有 '+(due.t*90+(due.day||0)-stamp(g))+' 天');
    if(g.kinAuto===false)return skip('全族已暂停自主婚育');
    const pair=partner?[p,partner]:[p];
    if(pair.some(q=>q.holdFamily))return skip('婚育由你安排');
    if(pair.some(q=>q.id===g.head||q.id===g.focus))return skip('家主或当前人物由你安排');
    if(!p.kin&&!partner?.kin)return skip('姻亲不自行另立门户');
    if(pair.some(q=>age(g,q)<18))return skip('成年后可自主成家');
    if(pair.some(q=>q.familyAt>stamp(g)))return skip('休养或守丧中');
    if(pair.some(q=>q.s[2]<35||q.s[3]<25))return skip('先调养身心');
    if(!partner)return age(g,p)<=50?{action:'marry',text:'可自主择偶'}:skip('婚事请亲自安排');
    if(age(g,p.sex?p:partner)>45||age(g,p.sex?partner:p)>55)return skip('子嗣请亲自安排');
    if(stamp(g)-(p.wedAt??-360)<360)return skip('新婚未满一年');
    // 小家庭更容易分房。大族优先让各支延续，亲自安排仍可养育三名子女。
    const kin=p.kin?p:partner;
    const kids=children(g,kin).filter(k=>k.death==null);
    if(kids.length>=(size<24?2:1))return skip('本房已有子嗣，可手动安排');
    if(kids.some(k=>age(g,k)<2))return skip('家中幼儿尚未满两岁');
    const a=familyPlan(g,kin);
    if(a.act!=='baby')return skip('暂不再添丁');
    return {text:'夫妻可自主育儿',action:'baby',odds:Math.floor(a.odds*(kids.length ? .11 : .29))};
  }
  const familyStatus=(g,p)=>familyOptions(g,p,alive(g).length+g.expect.length).text;
  // 在季界逐户处理，只对本族一方判定一次，另一方始终来自族外。
  function relativesAct(g){
    if(g.kinAuto===false||g.end||g.money<0)return;
    const living=alive(g);
    let size=living.length+g.expect.length;
    for(const p of living){
      if(!p.kin||age(g,p)<18||p.id===g.head||p.id===g.focus||p.holdFamily)continue;
      const partner=spouse(g,p);
      const options=familyOptions(g,p,size);
      if(!partner){
        if(options.action!=='marry')continue;
        const years=age(g,p);
        const chance=clamp(Math.floor((years-18)*4+p.s[5]*.16+p.s[4]*.1+has(p,'亲和')*5),10,55);
        if(random(g,1,100)>chance)continue;
        const matches=proposal(g,p);
        const choice=matches[random(g,0,2)];
        if(random(g,1,100)>choice.odds)continue;
        wed(g,p,choice.q,true);
        log(g,'宗族',p.name+'另立门户',p.name+'与'+choice.from+'的'+choice.q.name+'自主成婚，婚资与日常家用由这一房自理。');
        size++;
        continue;
      }
      if(options.action!=='baby'||partner.kin&&partner.id<p.id)continue;
      if(random(g,1,100)>options.odds)continue;
      g.expect.push({parents:[p.id,partner.id],t:g.t+3,day:0,independent:true});
      log(g,'宗族',p.name+'一房有喜',p.name+'与'+partner.name+'传来喜讯，预计三季后添丁。');
      size++;
    }
  }

  // 同一门路全族只择一次。存档仅保存来源与选择编号，数值和文案由引擎解释。
  const networks=[
    {route:0,level:2,title:'鹿鸣宴后',story:'江南贡院放榜，几位新举人想在秦淮河畔合租小楼，轮流讲学。散席时，金陵书坊的掌柜又带来一沓未校的时文，愿付润笔。眼下只接得下一桩。',
      options:[
        ['青溪讲会','族人读书时，智慧额外 +2。','出资办讲会',[0,0,0,0,0,3],-24,3],
        ['金陵书坊','族人行商时，多得 12 两。','连夜校书',[1,0,0,-6],16,0]
      ]},
    {route:0,level:4,title:'翰林一纸书',story:'馆阁前辈寄来两封荐函。一封邀你入直史馆，日夜核对旧档；另一封请你为应天府的同乡筹建会馆，让远道赴京的书生有落脚之处。',
      options:[
        ['史馆同僚','文职晋升成功率提高 8 个百分点。','赴史馆修书',[3,0,0,-7],0,1],
        ['应天会馆','族人游历时，人缘额外 +3。','捐建会馆',[0,0,0,0,0,3],-35,5]
      ]},
    {route:1,level:2,title:'城南夜哨',story:'聚宝门外的校场年久失修，老教头想请你搭把手。另一边，龙江关的船户也在等你领队巡夜，护送最后一批粮船。',
      options:[
        ['城南校场','族人习武时，武力额外 +2。','重修校场',[0,0,0,0,0,3],-24,3],
        ['龙江船帮','族人游历时，家声额外 +3。','随船巡夜',[0,1,0,-6],16,0]
      ]},
    {route:1,level:4,title:'漕粮与屯田',story:'淮河水浅，粮船滞在清江浦。漕帮愿垫付一部分转运费，换你出银添船；屯军则盼你留下几日，带人修好圩堤，免得来年再误农时。',
      options:[
        ['漕运粮行','武职晋升所需家银打七折，零头取整。','添置浅底船',[0,0,0,0,0,3],-36,4],
        ['江北屯户','水田每庄每季多收 4 两。','督修圩堤',[2,0,0,-6],0,1]
      ]}
  ];
  const networkIndex=bond=>Math.floor((bond-1)/2);
  const networkChoice=bond=>networks[networkIndex(bond)].options[(bond-1)%2];
  const connected=(g,bond)=>!!g.connections?.some(item=>item.bond===bond);
  function traditions(g){
    return (g.connections||[]).map(({bond,id})=>{
      const {route,level}=networks[networkIndex(bond)], [name,desc]=networkChoice(bond);
      return {name,desc,founder:byId(g,id).name,route,level};
    });
  }
  function pendingOffice(g) {
    const todo=[];
    networks.forEach(({route,level},i)=>{
      if(g.connections?.some(c=>networkIndex(c.bond)===i))return;
      const p=g.people.find(p=>p.rank[route]>=level);
      if(p)todo.push({route,level,founder:p.name,id:p.id});
    });
    return todo;
  }
  function choice(label,attr=[],money=0,fame=0,odds=100,fail=''){
    return {label,attr,money,fame,odds,fail};
  }
  function openOffice(g,route,level) {
    if(g.event||g.end)return false;
    const item=pendingOffice(g).find(c=>c.route===route&&c.level===level);
    if(!item)return false;
    const i=networks.findIndex(c=>c.route===route&&c.level===level);
    const {title,story,options}=networks[i], founder=byId(g,item.id);
    const id=founder.death==null?founder.id:g.head;
    const lead=id===founder.id?'':founder.name+'旧日的同僚登门，想与族中后辈续上这段交情。';
    const opts=options.map(([,,label,attr,money,fame],n)=>({...choice(label,attr,money,fame),bond:i*2+n+1}));
    g.event={id,kind:'仕途',route,level,source:item.id,title,story:lead+story+' 此番结交，全族后人都能受益。',opts};
    return true;
  }
  // 助力取决于配偶当下的志向；孩子可随擅长诗书或武艺的长辈学艺。
  function helpers(g,p) {
    const partner=spouse(g,p);
    if(partner&&partner.s[2]>=25)return [partner];
    if(age(g,p)>=18)return [];
    return p.parents.map(id=>byId(g,id)).filter(q=>q.death==null&&q.s[2]>=25&&q.pref<=1&&q.s[q.pref]>=45);
  }
  function support(g,p) {
    const effects=['读书时智慧 +2','习武时武力 +2','行商时多得 10 两','休养时健康与心情各 +5'];
    const names=new Set();
    return helpers(g,p).filter(q=>{
      if(names.has(q.pref))return false;
      names.add(q.pref);return true;
    }).map(q=>q.name+'相助，'+effects[q.pref]+'。').join('');
  }
  function eventExtra(g,c) {
    const out=[];
    if(c.state)out.push('国库 '+sign(c.state[0]/10000)+' 万两，民心 '+sign(c.state[1]));
    if(c.world){
      if(c.world.soldiers)out.push('私兵 '+sign(c.world.soldiers)+' 人');
      if(c.world.training)out.push('操练 '+sign(c.world.training));
      if(c.world.risk)out.push('朝廷风险 '+sign(c.world.risk));
      if(c.world.regionId&&c.world.regionDelta&&typeof World!=='undefined'){
        const rName=World.regionName(c.world.regionId);
        if(rName)out.push(rName+'势力 '+sign(c.world.regionDelta)+'%');
      }
      if(c.world.allBastardsClout)out.push('暗脉私生子支持度 '+sign(c.world.allBastardsClout));
      if(c.world.allLadiesAffection)out.push('敌族女眷倾心 '+sign(c.world.allLadiesAffection));
      if(c.world.rivalHit&&typeof World!=='undefined')out.push('重创敌族嫡嗣');
      if(c.world.demote)out.push('贬官一级');
    }
    if(c.geneAwaken)out.push('血脉觉醒/有概率升阶');
    if(c.aptBoost)out.push(specials[c.aptBoost[0]]+' '+sign(c.aptBoost[1]));
    if(c.mod)out.push('时局「'+c.mod.name+'」（持续 '+c.mod.turns+' 季）');
    if(c.followup)out.push('展开后续剧情');
    if(c.hook)out.push('埋下日后伏笔');
    if(c.bond){
      const [name,desc]=networkChoice(c.bond);
      out.push(name+' · '+desc);
    }
    if(c.setPref)out.push('日常志向改为'+passive[c.course]+'，日后可调整');
    if(c.assist){
      const {id,stat,value}=c.assist;
      out.push(byId(g,id).name+'的'+attrs[stat]+' '+sign(value));
    }
    return out.join('，');
  }
  function validExtras(g){
    if(g.recentEvents!=null&&(!Array.isArray(g.recentEvents)||g.recentEvents.length>6||!g.recentEvents.every(s=>typeof s==='string')))return false;
    if(g.seenHist!=null&&(!Array.isArray(g.seenHist)||!g.seenHist.every(s=>typeof s==='string')))return false;
    if(g.seenSpec!=null&&(!Array.isArray(g.seenSpec)||!g.seenSpec.every(s=>typeof s==='string')))return false;
    if(g.mods!=null&&(!Array.isArray(g.mods)||g.mods.length>8||!g.mods.every(m=>m&&typeof m.id==='string'&&typeof m.name==='string'&&Number.isSafeInteger(m.until))))return false;
    if(g.hooks!=null&&(!Array.isArray(g.hooks)||g.hooks.length>16||!g.hooks.every(h=>h&&typeof h.id==='string'&&Number.isSafeInteger(h.dueT))))return false;
    const records=g.connections??[];
    if(!Array.isArray(records)||records.length>networks.length)return false;
    // 官阶只限制初次结交。因案降职不抹去已经结成的世交。
    const unique=new Set();
    for(const c of records){
      if(!c||!Number.isInteger(c.bond)||!Number.isInteger(c.id))return false;
      const i=networkIndex(c.bond),def=networks[i],p=byId(g,c.id);
      if(!def||!p||unique.has(i))return false;
      unique.add(i);
    }
    const e=g.event;
    if(g.inbox&&(!e||!byId(g,g.inbox.actor)||!Array.isArray(g.inbox.queue)||g.inbox.queue.length>g.people.length+10||
      !g.inbox.queue.every(t=>['scenario','sea','risk','office','hooks','letter','petition','diplomacy','council','economy'].includes(t)||typeof t==='string'&&/^gift:\d+$/.test(t)&&byId(g,Number(t.slice(5))))))return false;
    if(!e)return true;
    if(e.scenario&&(typeof Scenarios==='undefined'||!Scenarios.validEvent(g,e)))return false;
    if(e.commerce&&(typeof Economy==='undefined'||!Economy.validEvent(g,e)))return false;
    if(e.dispatch&&(typeof Council==='undefined'||!Council.validEvent(g,e)))return false;
    if(e.envoy&&(typeof Diplomacy==='undefined'||!Diplomacy.validEvent(g,e)))return false;
    if(g.end||!byId(g,e.id)||typeof e.title!=='string'||typeof e.story!=='string'||!Array.isArray(e.opts)||e.opts.length<2||e.opts.length>4||e.kind&&!['奇遇','宗族','仕途','大事'].includes(e.kind))return false;
    // 强制抉择必须至少有一项可支付，否则读档后会困在不能关闭的弹窗里。
    if(!e.opts.some(c=>c&&g.money+c.money>=0))return false;
    if(e.kind==='仕途'){
      const i=networks.findIndex(n=>n.route===e.route&&n.level===e.level);
      if(i<0||!pendingOffice(g).some(a=>a.route===e.route&&a.level===e.level&&a.id===e.source))return false;
      if(!e.opts.every((c,j)=>c&&c.bond===i*2+1+j))return false;
    }
    return e.opts.every(c=>{
      if(!c||typeof c.label!=='string'||c.bond!=null&&e.kind!=='仕途')return false;
      if(![c.odds,c.fame,c.money].every(Number.isSafeInteger)||c.odds<0||c.odds>100||!Array.isArray(c.attr)||c.attr.length>attrs.length||!c.attr.every(Number.isSafeInteger))return false;
      if(c.state&&(!g.court||e.id!==g.court.ruler||!Array.isArray(c.state)||c.state.length!==2||!c.state.every(Number.isSafeInteger)||Math.abs(c.state[0])>300000||Math.abs(c.state[1])>20))return false;
      if(c.world&&(typeof c.world!=='object'||Array.isArray(c.world)||
        c.world.risk!=null&&(!Number.isSafeInteger(c.world.risk)||Math.abs(c.world.risk)>100)||
        c.world.soldiers!=null&&(!Number.isSafeInteger(c.world.soldiers)||Math.abs(c.world.soldiers)>2000)||
        c.world.training!=null&&(!Number.isSafeInteger(c.world.training)||Math.abs(c.world.training)>100)||
        c.world.regionDelta!=null&&(!Number.isSafeInteger(c.world.regionDelta)||Math.abs(c.world.regionDelta)>100)))return false;
      if(c.aptBoost&&(!Array.isArray(c.aptBoost)||c.aptBoost.length!==2||!Number.isInteger(c.aptBoost[0])||c.aptBoost[0]<0||c.aptBoost[0]>3||!Number.isSafeInteger(c.aptBoost[1])||Math.abs(c.aptBoost[1])>60))return false;
      if((c.child||c.setPref)&&(!byId(g,c.child)||![0,1].includes(c.course)))return false;
      if(!c.assist)return true;
      const {id,stat,value}=c.assist;
      return !!byId(g,id)&&Number.isInteger(stat)&&stat>=0&&stat<6&&Number.isInteger(value)&&Math.abs(value)<=20;
    });
  }
  function nextRank(g,p,r) {
    if(p.id===g.court?.ruler||p.retired||p.formerChief||typeof Council!=='undefined'&&Council.away(g,p.id))return null;
    const lv=p.rank[r],row=offices[r][lv];
    if(!row)return null;
    const [exam,name,mainReq,friendReq,repReq,base,salary,rep]=row;
    const rules=rule(g),bar=rules.gate*[.09,.22,.38,.58,.8,1][lv];
    const major=mainReq+Math.round(bar),social=friendReq?friendReq+Math.round(bar*.72):0;
    const fame=repReq+Math.round(bar*.85);
    const cost=Math.round(base*rules.fee*(r===1&&connected(g,7)?70:100)/10000);
    const req=[[attrs[r],p.s[r],major],['人缘',p.s[5],social],['家声',g.fame,fame],['家银',g.money,cost],['年龄',age(g,p),18],['健康',p.s[2],25]].filter(x=>x[2]);
    if(p.examAt>stamp(g))req.push(['间隔天数',90+stamp(g)-p.examAt,90]);
    if(r===1&&lv===5&&g.court)req.push(['皇位已有在位者',0,1]);
    const lack=req.filter(x=>x[1]<x[2]);
    const geneExam=r===0?[0,4,8,14][geneTier(p,'genius')]:[0,4,8,14][geneTier(p,'martial')];
    const worldExam=typeof World!=='undefined'?World.officeBonus(g,r):0;
    const honorExam=r===0&&p.honors?.length?Math.min(12,p.honors.length*4+(p.honors.includes('状元')?6:0)):0;
    const modExam=r===0?((g.mods||[]).find(m=>m.id==='scholar_boom')?.val||0):0;
    const teaching=r===0&&typeof Houses!=='undefined'?Houses.schoolCost(g,p):0;
    const odds=clamp(Math.floor(72-rules.pressure-teaching+(p.s[r]-major)*1.8+(p.s[3]-60)*.35+(p.s[2]-60)*.18+p.fails[r]*16+(r===0&&connected(g,3)?8:0)+tier(p,r)*2+geneExam+worldExam+honorExam+modExam),20,100);
    return {lv,exam,name,major,social,fame,cost,salary,rep,req,lack,odds,ready:!lack.length};
  }
  function plan(g,p,key,option=0,days=g.unit){
    const years=age(g,p),young=years<16,small=years<6;
    const rules=rule(g),base=p.base?.t===g.t&&p.base.apt?p.base:p;
    const skill=keys.indexOf(key);
    const a={key,label:'',desc:'',cost:0,rep:0,inc:[0,0,0,0,0,0],why:'',option};
    const s=p.base?.t===g.t?p.base.s:p.s, low=+(s[3]<35 || s[2]<35)*3;
    const aids=new Set(helpers(g,p).map(q=>q.pref));
    const gGenius=geneTier(p,'genius'),gMartial=geneTier(p,'martial'),gBeauty=geneTier(p,'beauty'),gVital=geneTier(p,'vital'),gFortune=geneTier(p,'fortune');
    const regB=typeof World!=='undefined'?World.regionBonus(g):{study:0,train:0,trade:0,tour:0};
    const modStudy=((g.mods||[]).find(m=>m.id==='scholar_boom')?3:0);
    const modTrade=((g.mods||[]).find(m=>m.id==='silk_boom')?16:0);
    const modTrain=((g.mods||[]).find(m=>m.id==='martial_tide')?3:0);
    switch(key){
      case 'study':
        a.label=small?'听讲故事':'研读经史';a.inc[0]=7+2*has(p,'聪颖')+has(p,'勤勉')-low+2*connected(g,1)+2*aids.has(0)+tier(base,0)+[0,2,4,6][gGenius]+regB.study+modStudy-rules.loss;
        a.cost=6+rules.loss;a.inc[3]=-3;a.desc='智慧 +'+a.inc[0]+' · 花费 '+a.cost+' 两';break;
      case 'train':
        a.label=small?'舒展筋骨':'习武强身';a.inc[1]=7+2*has(p,'骁勇')+has(p,'勤勉')-low+2*connected(g,5)+2*aids.has(1)+tier(base,1)+[0,2,4,6][gMartial]+regB.train+modTrain-rules.loss;
        a.cost=4+rules.loss;a.inc[2]=4+tier(base,1)+[0,0,2,4][gMartial];a.inc[3]=-2;a.desc='武力 +'+a.inc[1]+' · 健康 +'+a.inc[2];break;
      case 'trade':
        a.label=small?'辨物识色':young?'珠算启蒙':'行商赚银';a.inc[0]=young?4:1;a.inc[5]=young?3:2;
        if(young){a.desc='智慧 +4 · 人缘 +3';break;}
        a.cost=-(Math.round((26+Math.floor(s[0]*.24+s[5]*.22+s[4]*.07)-low*3)*rules.margin/100)+has(p,'善贾')*12+12*connected(g,2)+10*aids.has(2)+5*tier(base,2)+[0,12,26,45][gFortune]+regB.trade+modTrade);
        a.inc[2]=-4;a.inc[3]=-3;a.desc='家银 +'+(-a.cost)+' 两';break;
      case 'tour':
        a.label=small?'踏青赏花':'游历四方';a.inc[5]=8+has(p,'亲和')*2+3*connected(g,4)+regB.tour-rules.loss;a.inc[3]=6;
        a.rep=5+Math.floor(s[4]/35)+has(p,'俊秀')*2+3*connected(g,6)+[0,2,4,6][gBeauty];
        a.cost=8;a.inc[2]=-2;a.desc='人缘 +'+a.inc[5]+' · 家声 +'+a.rep;break;
      case 'love':
        Object.assign(a,familyPlan(g,p));
        // 日程预览只需最低聘礼。打开庚帖或真正说亲时才生成候选人。
        if(a.act==='marry'&&option!==null){
          const match=proposal(g,p)[option];
          if(!match)return null;
          Object.assign(a,match);
        }else if(a.act==='bond'){a.inc[5]=6;a.inc[3]=8;}
        break;
      case 'rest':
        a.label='休养生息';a.inc[2]=18+5*aids.has(3)+[0,4,8,12][gVital];a.inc[3]=15+5*aids.has(3);a.inc[4]=2;
        a.desc='健康 +'+a.inc[2]+' · 心情 +'+a.inc[3];break;
      case 'office':{
        const info=nextRank(g,p,option);
        if(!info)return null;
        Object.assign(a,info);a.label=info.exam;a.desc='晋为'+a.name;
        if(!info.ready)a.why='尚缺'+info.lack.map(x=>x[0]).join('、');
        break;
      }
      default:return null;
    }
    if(g.court?.ruler===p.id&&years>=18){
      a.label=({study:'御览奏疏',train:'校阅禁军',trade:'清查皇庄',tour:'巡幸州府',rest:'静养宫中'})[key]||a.label;
      if(key==='trade'){
        a.cost=-(1200+g.court.works*120+10*s[0]+5*s[5]+100*tier(base,2));a.desc='家银 +'+(-a.cost)+' 两';
      }
      if(key==='tour'){a.cost=1600;a.rep+=3;a.desc='人缘 +'+a.inc[5]+' · 家声 +'+a.rep;}
    }
    if(skill>=0&&skill<4)a.special=skill;
    a.once=key==='office'||key==='love'&&a.act!=='bond';
    if(typeof Houses!=='undefined')Houses.adapt(g,p,a);
    if(typeof Council!=='undefined'&&Council.away(g,p.id))a.why='正在辽东领军，请安排其他族人';
    const missing=a.cost*(a.once?90:Math.min(days,90))-(g.money*90+g.dust);
    if(missing>0)a.why='家银不足，还差 '+round(missing/90)+' 两';
    return a;
  }
  function mod(p,values){values.forEach((v,i)=>addStat(p,i,v));}
  const round=n=>Math.round(n*100)/100;
  const sign=n=>n>0?'+'+round(n):String(round(n));
  function diffs(prev,p,money,fame){
    const changes=prev.map((x,i)=>x!==p.s[i]?attrs[i]+' '+sign(p.s[i]-x):'').filter(Boolean);
    if(money)changes.push('家银 '+sign(money)+' 两');
    if(fame)changes.push('家声 '+sign(fame));
    return changes;
  }
  function birth(g,parents,adopt=false,independent=false) {
    const a=byId(g,parents[0]),b=byId(g,parents[1]);
    const baby=makePerson(g,random(g,0,1),g.house,a.gen+1,adopt?6:0,parents,false,adopt);
    const mother=a.sex?a:b;
    if(!adopt)mother.familyAt=stamp(g)+180;
    if(independent&&!a.side&&!b.side)a.side=b.side=a.kin?a.id:b.id;
    if(a.side||b.side)baby.side=a.side||b.side;
    g.people.push(baby);
    memorial(g,'kin',[baby.id,...parents],adopt?'收养入谱':'新丁入谱',a.name+'与'+b.name+(adopt?'收养了':'的孩子')+baby.name+'，列第'+chinese(baby.gen)+'代。');
    g.fame+=3;
    for(const p of [a,b])if(p.death==null)mod(p,[0,0,0,12]);
    const names=[a,b].map(p=>(p.death!=null?'已故的':'')+p.name).join('与');
    const upgrades=baby._geneUpgrades||[];
    delete baby._geneUpgrades;
    const geneText=baby.genes.length?' 继承血脉「'+baby.genes.map(x=>geneInfo(x).name).join('、')+'」。':'';
    log(g,'宗族',independent?a.name+'一房添丁':adopt?'新添养子女':baby.sex?'弄瓦之喜':'弄璋之喜',names+(adopt?'收养了':a.death!=null||b.death!=null?'的遗腹':'喜得一')+(baby.sex?'女':'子')+'，取名'+baby.name+'。家声 +3。'+geneText);
    for(const u of upgrades){
      g.fame+=4;
      log(g,'宗族','血脉升阶 · '+u.toName,baby.name+'承袭第'+chinese(u.chain)+'代血脉，特质由「'+u.fromName+'」升阶为「'+u.toName+'」！家声 +4。');
    }
    if(typeof Legacy!=='undefined')Legacy.welcome(g);
    return baby;
  }
  function keepsake(g,baby) {
    const elder=baby.parents.map(id=>byId(g,id)).find(p=>p.death==null)||byId(g,g.head);
    const story=baby.name+(baby.adopt?'入了族谱':'刚刚降生')+'，族中送来一箱旧物。先生留下的朱批蒙书和老镖师的小木弓，哪一样该由这孩子接过？';
    const gift=(label,course)=>({...choice(label,[0,0,0,4]),child:baby.id,course,setPref:true});
    return {id:elder.id,kind:'宗族',title:'一份传家礼',story,opts:[gift('留一册蒙书',0),gift('留一张木弓',1)]};
  }
  /* 每项际遇都由当事人和季节筛选。选项内的数据也供界面显示预期结果。 */
  function encounter(g,p,key) {
    const s=p.s, health=stat(p,2), season=(g.t+3)%4, adult=age(g,p)>=18;
    const pool=[];
    function add(ok,title,story,...opts){
      if(ok&&opts.every(c=>health+(c.attr[2]||0)>0)&&opts.some(c=>c.money+g.money>=0))
        pool.push({id:p.id,kind:'奇遇',title,story,opts});
    }
    function draw(){
      const fresh=pool.filter(e=>!(g.recentEvents||[]).includes(e.title));
      return pick(g,fresh.length?fresh:pool);
    }
    if(age(g,p)<6){
      add(true,'小小抓周','长辈在案上铺开彩缎，放着毛笔、木马和一双虎头鞋。孩子伸出手来，正等你递过去。',choice('递上毛笔',[5,0,0,3]),choice('送上木马',[0,5,2,3]));
      add(true,'糖画摊前','老艺人以糖作画，转眼就勾出一只水灵灵的小兔子。孩子看得入了迷。',choice('买只糖兔',[0,0,0,10,0,3],-2),choice('学着画兔',[4,0,0,4]));
      add(true,'摇篮小调','院中竹影摇晃，窗外忽然响起一阵鸟鸣。孩子睁开眼，静静听着。',choice('学几声鸟鸣',[2,0,0,4,0,4]),choice('轻哼小曲',[0,0,8,6]));
      return draw();
    }
    if(g.court?.ruler===p.id){
      const act=(label,attr,treasury,trust,fame=2)=>({...choice(label,attr,0,fame),state:[treasury,trust]});
      const aid=g.court.treasury>=240000;
      add(true,'江淮水患','洪水冲毁堤坝，户部与工部各上了一道折子。是先拨银给灾民，还是调集军民连夜堵住决口？',
        aid?act('拨银赈灾',[0,0,0,4],-180000,8):act('开常平仓放粮',[1,0,0,-3],0,3),
        act('亲督修堤',[0,2,-4],0,s[1]>=80?6:3));
      add(true,'漕运积弊','运粮的船队迟迟不到，账册上却写着早已入仓。言官请查历年旧账，漕督主张另筹银两改换航道。',
        act('核清旧账',[2,0,0,-4],s[0]>=80?160000:80000,-2),
        aid?act('疏浚运河',[0,0,0,3],-120000,6):act('征调民船',[0,0,0,2],0,-1));
      add(true,'御前讲学','翰林院呈上新编的讲义。先生希望你在文华殿主持讲会，边关送来的舆图也正等着御批。',
        act('与众臣讲学',[3,0,0,0,0,2],0,2),act('研判边防',[1,3,0,-2],40000,1));
      add(g.court.trust>=60,'丰年请旨','今年稻谷丰登，百姓盼着早些修缮乡学。户部担心来年遭灾，主张先充盈粮仓。',
        aid?act('兴办乡学',[1,0,0,4],-90000,5):act('派翰林巡学',[0,0,0,2],0,2),
        act('充实官仓',[0,0,0,1],90000,1));
      return draw();
    }
    const partner=spouse(g,p);
    const kids=children(g,p).filter(q=>q.death==null&&age(g,q)<16);
    const kid=kids.length?pick(g,kids):null;
    const share=(c,q,stat,value)=>({...c,assist:{id:q.id,stat,value}});
    if(partner){
      add(true,'雨夜对弈',partner.name+'在灯下摆好棋盘，一边是旧日残局，一边是刚剥好的莲子。',share(choice('与之对弈',[4,0,0,6]),partner,0,4),share(choice('闲话家常',[0,0,5,8,0,3]),partner,3,10));
      add(adult,'一灯两卷',partner.name+'近来替家里操持账目，常常点灯熬到三更。恰逢当季的账册送来，今晚该如何安排？',
        share(choice('我来核账',[3,0,-2,-4],14),partner,2,10),
        share(choice('雇人誊写',[0,0,0,8],-8),partner,3,12));
    }
    if(kid&&age(g,kid)>=6){
      add(true,'绕远的书童','放学后，'+kid.name+'总爱绕道城门看军士演练。先生递了张字条，让你替孩子想想该如何用功。',
        share(choice('一同访教头',[0,2,0,-3],-6),kid,1,8),
        share(choice('陪读兵书',[2,0,0,-3]),kid,0,6));
    }
    if(!adult){
      const elder=p.parents.map(id=>byId(g,id)).find(q=>q.death==null);
      if(elder)add(true,'长辈的行囊',elder.name+'收拾出门的行囊时，翻出一页泛黄的舆图，邀你一同走走。',
        share(choice('循图访古',[5,0,-2,4],-4),elder,3,8),
        share(choice('整理旧物',[0,0,0,3,0,4],6),elder,0,3));
    }
    add(kid,'家塾开蒙','族学先生问起'+kid?.name+'的课业，愿替你指点孩子一门功课。',{...choice('随先生读书',[0,0,0,5],-8,2),child:kid?.id,course:0},{...choice('教孩子习武',[0,1,0,3]),child:kid?.id,course:1});
    add(adult&&p.rank[0]>=2,'春闱阅卷','旧友托人送来一份乡试习作，文章立意大胆，却有几处用典不妥。',choice('逐句批注',[5,0,0,-2],0,5),choice('相邀面谈',[0,0,0,2,0,6],0,3));
    add(adult&&p.rank[1]>=2,'边营校场','新兵阵脚不稳，副将建议你亲临校场，或为营中添置弓马。',choice('亲自演练',[0,5,-3,0,0,3],0,4),choice('添置弓马',[0,0,0,3],-18,8));
    add(adult&&g.property[1]>0,'茶庄听书','城中说书人想在自家茶庄开讲，掌柜请你定个主意。',choice('请他说书',[0,0,0,5,0,2],24,2),choice('开设义讲',[2,0,0,0,0,5],0,5));
    add(s[2]<48,'杏林春暖','城南郎中为你把脉，说近日劳累，宜静养几日。他带来一副调养的方子。',choice('依方抓药',[0,0,24,4],-12),choice('早睡早起',[0,0,10,-2]));
    add(s[3]<50,'故人来信','远方故友夹来一枚枫叶，字里行间都是旧日趣事。',choice('铺纸回信',[0,0,0,12,0,4]),choice('备一份回礼',[0,0,0,18,0,6],-10,2));
    add(s[0]>=44,'曲水流觞','文会之上，席间传来一副上联，众人纷纷望向你。',choice('即席应对',[3,0,0,5],10,6,clamp(s[0]+27),'一时语塞，幸有座中前辈解围。'),choice('听先生讲解',[5,0,0,2]));
    add(s[1]>=45 && adult,'镖局借将','远途货船明日启程，掌柜见你身手不凡，出重金相邀护送。',choice('随船护送',[0,4,-5],48,4,clamp(s[1]+28),'途中风浪太大，船队只得折返。'),choice('引荐同门',[0,0,0,3,0,5],6,2));
    add(s[4]>=72,'丹青留影','湖边画师称赞你眉目如画，想借你片刻，绘一幅小像。',choice('欣然入画',[0,0,0,6,2],0,4),choice('请教画法',[4,0,0,0,0,3]));
    add(s[5]>=54 && adult,'故交牵线','同乡商人得了一批湖丝，邀你合伙贩往金陵。',choice('合伙贩丝',[0,0,-2,0,0,3],56,2,clamp(s[5]+22),'梅雨连绵，湖丝受潮，只能原价转手。'),choice('引见买主',[0,0,0,2,0,4],16,1));
    add(adult&&g.money>=38,'义仓募粮','邻县遭了水患，里正挨家筹粮。门外的车队正待启程。',choice('捐米十石',[0,0,0,8,0,4],-24,10),choice('帮忙搬运',[0,3,-3,0,0,2],0,3));
    add(season===0,'春风纸鸢','城外柳树刚发新芽，河岸一群孩子正为挂在树梢的纸鸢发愁。',choice('取下纸鸢',[0,3,0,6,0,2]),choice('另糊一只',[3,0,0,5],-2,2));
    add(season===1,'端午竞渡','秦淮河鼓声阵阵，龙舟争先，岸边彩旗蔽日。',choice('下场助阵',[0,4,-2,6],0,3),choice('饮茶消暑',[0,0,8,7]));
    add(season===2,'桂香满院','中秋月圆，院里的金桂落了满地，厨娘说正好做糕。',choice('分赠四邻',[0,0,0,4,0,4],-3,4),choice('阖家赏月',[0,0,5,12]));
    add(season===3,'围炉夜话','一夜清雪，老管家从箱底翻出了先人留下的手札。',choice('细读手札',[5,0,0,3]),choice('请教家事',[0,0,0,5,0,5],8));
    add(key==='study','书肆奇遇','旧书铺中，一卷失传许久的经义批注正压在书堆底下。',choice('购下研习',[8,0,0,2],-15),choice('借阅一刻',[3,0,0,3]));
    add(key==='train','竹林论剑','竹林深处，一位白发老者停下剑招，示意你上前一试。',choice('切磋几招',[0,7,-4,3],0,2),choice('讨教吐纳',[0,2,9]));
    add(adult&&key==='trade','古玩摊前','街角小摊上，有人拿着一方旧砚迟疑不决。你认得砚上的落款。',choice('代为掌眼',[2,0,0,0,0,2],32,2,clamp(s[0]+38),'原来是仿品，摊主收摊离开。'),choice('请教行家',[4,0,0,2],5));
    add(key==='tour','湖心琴音','泛舟至湖心，远处传来一曲清越的琴声，竟有人邀你对歌。',choice('以歌相和',[0,0,0,6,0,6],0,3),choice('静听一曲',[0,0,9,10]));
    add(adult&&g.property[0]>0&&season===1,'梅雨涨水','城外的沟渠满了，佃户连夜送来消息。一边是自家秋粮，一边是下游几户人家的菜畦。',
      choice('雇工共修水渠',[0,0,0,0,0,5],-22,9),
      choice('带头清淤',[0,4,-6,-3],0,4));
    add(adult&&g.property[2]>0,'织机初停','连日赶工，绸缎铺的织工都累坏了。再有两日便要交货，掌柜不敢擅作主张。',
      choice('给工人放假',[0,0,0,6,0,4],-18,7),
      choice('亲自接班',[2,0,-5,-5],38,1));
    add(adult&&key==='trade','夜泊瓜洲','瓜洲渡口，北上的粮船愿出高价带走你最后一船货。可本地的铺子还等着你明早交货。',
      choice('多跑一趟夜船',[0,1,-6,-4],54,0,clamp(s[2]+17,55,100),'风大浪急，船家只好停航。'),
      choice('如约交给老客',[0,0,0,0,0,4],10,4));
    add(adult&&connected(g,1),'讲会缺席','清早，青溪讲会的书童捧来一摞新卷子。主讲先生病了，数十名学生还在学舍候着。',
      choice('替先生讲一日',[4,0,0,-5,0,3],0,5),choice('请人代讲',[0,0,0,4],-10,3));
    add(adult&&connected(g,6),'船帮急信','龙江船帮派来一个浑身湿透的伙计。新来的船夫困在江心，听说你能找来帮手。',
      choice('随队出船',[0,5,-5,-3],0,6),choice('雇渔船接应',[0,0,0,0,0,4],-12,6));
    return draw();
  }
  function ensureChoice(g){
    const ev=g.event;
    if(ev&&!ev.opts.some(o=>g.money+o.money>=0)){
      ev.opts=ev.opts.slice(0,3);
      ev.opts.push(choice('家资不足，婉辞此事',[0,0,0,-2]));
    }
  }
  function deliver(g){
    const box=g.inbox;
    if(!box)return;
    const actor=byId(g,box.actor);
    while(box.queue.length&&!g.event){
      const type=box.queue.shift();
      if(type.startsWith('gift:'))g.event=keepsake(g,byId(g,Number(type.slice(5))));
      if(type==='scenario'&&g.opening)g.event=Scenarios.pull(g);
      if(type==='economy'&&g.economy)g.event=Economy.pull(g);
      if(type==='council'&&typeof Council!=='undefined'){
        g.event=Council.pull(g);
        if(g.event&&Council.pending(g))box.queue.unshift(type);
      }
      if(type==='diplomacy'&&typeof Diplomacy!=='undefined'){
        g.event=Diplomacy.pull(g);
        if(g.event&&Diplomacy.pending(g))box.queue.unshift(type);
      }
      if(type==='petition'&&typeof Houses!=='undefined')g.event=Houses.petition(g);
      if(type==='letter'&&typeof Houses!=='undefined')g.event=Houses.letter(g);
      if(type==='sea'&&typeof Sea!=='undefined')g.event=Sea.voyageEvent(g);
      if(type==='risk'&&typeof World!=='undefined')g.event=World.riskEvent(g);
      if(type==='office'){
        const pending=pendingOffice(g),next=pending.find(o=>o.route===g.route)||pending[0];
        if(next)openOffice(g,next.route,next.level);
      }
      if(type==='hooks'&&typeof SpecialEvents!=='undefined'){
        g.event=SpecialEvents.takeDue(g,actor.death==null?actor:byId(g,g.head));
        if(g.event&&g.hooks.some(h=>h.dueT<=g.t))box.queue.unshift('hooks');
      }
    }
    if(!box.queue.length)delete g.inbox;
    ensureChoice(g);
  }
  function resolve(g,i){
    const ev=g.event;
    if(!ev||![0,1,2,3].includes(i)||!ev.opts[i]||!validExtras(g))return false;
    const p=byId(g,ev.id),c=ev.opts[i],prev=p.s.slice();
    if(g.money+c.money<0||ev.scenario&&c.block)return false;
    const ok=random(g,1,100)<=c.odds;
    if(ok){mod(p,c.attr);g.money+=c.money;g.fame+=c.fame;}
    else mod(p,[0,0,0,-2]);
    let msg=ok?diffs(prev,p,c.money,c.fame).join('，'):c.fail+'心情 -2';
    if(ev.specId?.startsWith('mystery_')){
      const truth=ev.opts.find(o=>o.odds===100);
      msg=(c===truth?'断案得当。':'判断有误。')+'真相是'+(truth?.label||'线索所指之人')+' '+msg;
    }
    if(ok&&ev.scenario){
      // 交给原有的开房、借贷、出航入口处理。已经校验过的本封来信不再占用它们。
      g.event=null;
      const detail=Scenarios.answer(g,ev,i);
      msg=[msg,detail].filter(Boolean).join('，');
    }
    if(ok&&ev.commerce)Economy.answer(g,ev,i);
    if(ok&&ev.dispatch)Council.answer(g,ev,i);
    if(ok&&ev.envoy)Diplomacy.answer(g,ev,i);
    if(ok&&c.petition!=null&&typeof Houses!=='undefined')Houses.reply(g,p,c.petition);
    if(ok&&c.houseVote!=null&&typeof Houses!=='undefined')Houses.decide(g,c.houseVote);
    if(ok&&c.state){
      const court=g.court,old=court.trust;
      if(typeof Council!=='undefined')Council.post(g,c.state[0]);
      court.treasury+=c.state[0];court.trust=clamp(old+c.state[1]);
      msg+=(msg?'，':'')+'国库 '+sign(c.state[0]/10000)+' 万两，民心 '+sign(court.trust-old);
    }
    if(ok&&c.world&&typeof World!=='undefined'){
      const wMsg=World.applyEvent(g,p,c.world);
      if(wMsg)msg+=(msg?'，':'')+wMsg;
    }else if(!ok&&c.world?.failDemote&&typeof World!=='undefined'){
      const wMsg=World.applyEvent(g,p,{demote:true,risk:-12});
      if(wMsg)msg+=(msg?'，':'')+wMsg;
    }
    if(ok&&c.aptBoost){
      const [idx,val]=c.aptBoost,old=p.apt[idx];
      p.apt[idx]=clamp(old+val,0,CAP);
      if(p.apt[idx]!==old)msg+=(msg?'，':'')+specials[idx]+' '+sign(p.apt[idx]-old);
    }
    if(ok&&c.geneAwaken){
      const target=c.geneTarget?byId(g,c.geneTarget)||p:p;
      target.genes??=[];
      const upgradable=target.genes.find(x=>x.tier<3);
      if(upgradable){
        const oldName=geneInfo(upgradable).name;
        awaken(target);
        const newName=geneInfo(upgradable).name;
        msg+=(msg?'，':'')+target.name+'血脉升阶「'+oldName+'→'+newName+'」';
      }else if(target.genes.length<2){
        const pool=geneKeys.filter(k=>!target.genes.some(x=>x.id===k));
        const gNew={id:pick(g,pool.length?pool:geneKeys),tier:1,chain:1};
        awaken(target,gNew.id);
        msg+=(msg?'，':'')+target.name+'觉醒血脉「'+geneInfo(gNew).name+'」';
      }else{
        addStat(target,0,6);addStat(target,1,6);
        msg+=(msg?'，':'')+target.name+'双脉圆满，智慧与武力各 +6';
      }
    }
    if(ok&&c.mod){
      g.mods=(g.mods||[]).filter(m=>m.id!==c.mod.id);
      g.mods.push({id:c.mod.id,name:c.mod.name,desc:c.mod.desc||'',val:c.mod.val||0,until:g.t+(c.mod.turns||4)});
      msg+=(msg?'，':'')+'时局「'+c.mod.name+'」生效 '+c.mod.turns+' 季';
    }
    if(ok&&c.hook){
      g.hooks=(g.hooks||[]).filter(h=>h.id!==c.hook.id);
      g.hooks.push({id:c.hook.id,dueT:g.t+(c.hook.delay||3),data:c.hook.data||''});
    }
    if(ok&&c.child){
      const kid=byId(g,c.child),before=kid.s[c.course];
      addStat(kid,c.course,6);
      msg+=(msg?'，':'')+kid.name+attrs[c.course]+' +'+(kid.s[c.course]-before);
      if(c.setPref){kid.pref=c.course;msg+='，日常志向为'+passive[c.course];}
    }
    if(ok&&c.assist){
      const {id,stat,value}=c.assist,q=byId(g,id),old=q.s[stat];
      addStat(q,stat,value);
      msg+=(msg?'，':'')+q.name+attrs[stat]+' '+sign(q.s[stat]-old);
    }
    if(ok&&c.bond){
      (g.connections||=[]).push({bond:c.bond,id:ev.source});
      msg+='。结交'+eventExtra(g,c);
    }
    if(!ev.kind||ev.kind==='奇遇')g.recentEvents=[ev.title,...(g.recentEvents||[])].slice(0,4);
    if(ev.histId)SpecialEvents.remember(g,ev.histId,ev.title,c.label,!!c.state,p.id);
    if(ev.specId){g.seenSpec=[ev.specId,...(g.seenSpec||[]).filter(x=>x!==ev.specId)].slice(0,6);}
    const report=p.name+'选择「'+c.label+'」。'+(msg||'风平浪静。');
    if(ok&&c.state&&typeof Council!=='undefined')Council.note(g,ev.title,report);
    else if(!ev.dispatch)log(g,ev.kind||'奇遇',ev.title,report);
    g.result=msg || (ev.dispatch?c.label:'一切如常。');g.event=null;
    if(typeof Council!=='undefined'&&(g.court||g.council?.guide))Council.sync(g);
    // 支持即时多幕续集剧情（例如开古匣第二幕、夜拍加价续幕）
    if(ok&&c.followup&&typeof SpecialEvents!=='undefined'){
      const nextEv=SpecialEvents.followup(g,p,c.followup);
      if(nextEv){g.event=nextEv;ensureChoice(g);return true;}
    }
    deliver(g);
    if(typeof Diplomacy!=='undefined')Diplomacy.resume(g);
    if(typeof Council!=='undefined')Council.resume(g);
    if(g.economy)Economy.resume(g);
    if(g.opening)Scenarios.resume(g);
    if(g.event)return true;
    if(g.resume&&!isReal(g)){
      const task=g.resume;delete g.resume;
      run(g,task);
    }
    return true;
  }
  function recordDeath(g,p,reason=''){
    if(p.death!=null)return;
    const a=age(g,p);
    const partner=spouse(g,p);
    p.death=g.t;
    memorial(g,'death',[p.id],p.name+(reason||'辞世'),'享年'+a+'岁，生前'+title(g,p)+'。');
    if(g.economy){Economy.sync(g);Houses.onDeath(g,p);}
    if(partner){mod(partner,[0,0,0,-14]);partner.familyAt=Math.max(partner.familyAt||0,stamp(g)+360);}
    for(const q of children(g,p))if(q.death==null)mod(q,[0,0,0,-8]);
    if(p.sex)g.expect=g.expect.filter(e=>!e.parents.includes(p.id));
    log(g,'宗族',p.name+(reason||(p.id===g.court?.ruler?'驾崩':'辞世')),'享年'+a+'岁，生前'+title(g,p)+'，事迹收入族谱。'+(partner?partner.name+'守丧一年。':''));
  }
  function ageAll(g) {
    for(const p of alive(g)){
      const a=age(g,p);
      if(typeof Houses!=='undefined')Houses.seasonMind(g,p);
      const free=Math.max(0,90-(p.activeDays||0));p.activeDays=0;delete p.base;
      if(free){
        const n=p.pref;
        if(n<=1 && (a<18?g.t%2===0:g.t%4===0))gain(p,n?[0,1]:[1],free);
        if(a<18&&g.t%4===0)gain(p,[1,1,0,0,0,1],free);
        if(n===3)gain(p,[0,0,5,6],free);
        else if(g.t%2===0)gain(p,[0,0,1,1],free);
      }
      mod(p,[0,0,has(p,'健朗')+[0,2,3,4][geneTier(p,'vital')],2*has(p,'豁达')]);
      if(a>Math.floor((stamp(g)-90-birthday(p))/360)){
        if(a===18){log(g,'宗族',p.name+'成年','已满十八岁，可成婚、入仕，亦可承继家业。');if(p.pref===2)p.pref=0;}
        if(a>=50){
          const slow=geneTier(p,'vital')>=2;
          mod(p,[0,slow?0:-1,-(a>=65?(slow?3:5):(slow?1:2)),0,slow?0:-1]);
        }
      }
      if(stat(p,2)<=0||a>=p.life){
        recordDeath(g,p);
      }
    }
    inheritCrown(g);
    if(byId(g,g.head).death!=null){
      const oldHead=byId(g,g.head),line=successors(g,oldHead);
      const next=line.find(p=>age(g,p)>=18)||line[0]||ruler(g)||cadet(g,oldHead);
      succession(g,next.id,true);
    }
    if(current(g).death!=null)g.focus=g.head;
  }

  // 一季 90 天。分子以 1/90 为单位保留，频繁切换步长也不丢零头。
  function addRate(obj,key,rem,amount){
    const total=(obj[rem]||0)+amount,whole=Math.floor(total/90);
    obj[key]+=whole;obj[rem]=total-whole*90;
  }
  const cash=g=>round(g.money+(g.dust||0)/90);
  const stat=(p,i)=>round(clamp(p.s[i]+(p.part?.[i]||0)/90,0,CAP));
  function gain(p,values,days){
    p.part??=Array(6).fill(0);
    values.forEach((v,i)=>{
      if(!v)return;
      const units=clamp(Math.min(CAP*90,p.s[i]*90+p.part[i])+v*days,0,CAP*90);
      p.s[i]=Math.floor(units/90);p.part[i]=units%90;
    });
  }
  function develop(p,i,days){
    p.aptPart??=Array(4).fill(0);
    const geneKey=['genius','martial','fortune',''][i];
    const mult=geneKey?2+geneTier(p,geneKey):2;
    const n=Math.min(CAP*90,p.apt[i]*90+p.aptPart[i]+mult*days);
    p.apt[i]=Math.floor(n/90);p.aptPart[i]=n%90;
  }
  function estimate(g,a,days=g.unit){
    const b={land:0,salary:0,living:0,work:0,grant:0,palace:0,territory:0,army:0,net:0};
    // 包括换季造成的田铺收益变化；事件、升迁、婚育等只在发生后入账。
    for(let t=g.t,d=g.day,left=days;left>0;t++,d=0){
      const rate=balance({...g,t,day:d,assessedFame:t===g.t?g.assessedFame:g.fame}),n=Math.min(90-d,left);
      for(const key of Object.keys(b))b[key]+=rate[key]*n;
      left-=n;
    }
    for(const key of Object.keys(b))b[key]=round(b[key]/90);
    const cost=a.once?a.cost:round(a.cost*days/90);
    return {...b,cost,total:round(b.net-cost)};
  }
  function settle(g){
    if(g.money<0&&g.economy)Economy.liquidate(g);
    while(g.money<0&&g.property.some(n=>n>0))deal(g,g.property.findIndex(n=>n>0),true,true);
    if(g.money<0){
      log(g,'家业','家道中落','变卖全部产业后，仍负债 '+(-cash(g))+' 两。');
      g.end={type:'loss',t:g.t};
    }
  }
  function advance(g,key,option=0,automatic=false,days=g.unit){
    if(isReal(g)&&(automatic||days!==1||g.unit!==1))return false;
    if(g.end||g.event||!Number.isInteger(days)||days<1||days>360)return false;
    if(!Number.isInteger(option)||option<0||option>(key==='office'?1:2))return false;
    const p=current(g),a=plan(g,p,key,option,days);
    if(!a||a.why)return false;
    const task={key,option,id:p.id,left:days,once:a.once,first:true,automatic,act:a.act||'',label:a.label};
    return run(g,task,a);
  }
  // 贡院亲答与快捷放榜共用一次性扣款、冷却、晋升和日程结算。
  function sitExam(g,session,odds,award){
    const p=current(g),a=plan(g,p,'office',0);
    if(g.end||g.event||!a||a.why||p.id!==session.personId||a.lv!==session.lv||a.lv>2)return false;
    a.odds=odds;
    a.cost+=session.style.cost;
    if(g.money<a.cost)return false;
    return run(g,{key:'office',option:0,id:p.id,left:g.unit,once:true,first:true,automatic:false,act:'',label:a.label},a,award);
  }
  function run(g,task,initial,award){
    const {key,option,id,automatic}=task,p=byId(g,id);
    const start=cash(g),oldFame=g.fame,prior=p.s.map((_,i)=>stat(p,i)),startDay=stamp(g);
    const skill=keys.indexOf(key),trained=skill>=0&&skill<4,initialApt=trained?talent(p,skill):0;
    let summary=p.name+' · '+task.label;
    g.lastKey=key;
    while(task.left&&!g.end&&p.death==null){
      const a=initial||(!task.once?plan(g,p,key,option):null);
      initial=null;
      // 选中陪伴家人后，即使中途迎来孩子或冷却结束，也不会自动说亲或求子。
      if(task.act==='bond'&&a.act!=='bond')Object.assign(a,{act:'bond',cost:2,rep:0,inc:[0,0,0,8,0,6]});
      const newborns=[];
      let win=null,newborn=null,tale='',kind='日常';
      const prev=p.s.map((_,i)=>stat(p,i)),money=cash(g),rep=g.fame;
      const prevApt=trained?talent(p,skill):0;
      const isOnce=task.once&&task.first;
      if(isOnce){g.money-=a.cost;g.fame+=a.rep;}
      if(isOnce&&a.act==='marry'){
        kind='宗族';p.familyAt=stamp(g)+90;
        if(random(g,1,100)<=a.odds){
          const q=a.q;wed(g,p,q);
          summary='喜结良缘';tale=p.name+'与'+q.name+'成婚，亲友满堂。';
        }else{
          g.money+=a.cost-4;summary='姻缘未至';tale='两家未能议定，只付媒人 4 两。';mod(p,[0,0,0,-2]);
        }
      }else if(isOnce&&(a.act==='baby'||a.act==='adopt')){
        kind='宗族';
        const parents=[p.id,p.mate];
        p.familyAt=byId(g,p.mate).familyAt=stamp(g)+90;
        if(a.act==='adopt'){newborn=birth(g,parents,true);tale=newborn.name+'入了族谱。';}
        else if(random(g,1,100)<=a.odds){
          g.expect.push({parents,t:g.t+3,day:g.day});summary='府中有喜';tale=p.name+'一家传来喜讯，三季后将添新丁。';mod(p,[0,0,0,10]);
        }else{summary='尚无喜讯';tale='郎中劝二人养好身子，来季再试。';mod(p,[0,0,4,3]);}
      }else if(isOnce&&key==='office'){
        kind='仕途';g.route=option;p.examAt=stamp(g)+90;
        const passed=random(g,1,100)<=a.odds;
        if(passed){
          p.rank[option]++;p.fails[option]=0;
          summary=p.name+'晋为'+a.name;tale=a.exam+'告捷。';
          if(option===0||p.rank[1]<6)memorial(g,'office',[p.id],summary,tale);
          mod(p,[0,0,0,9,0,3]);
          if(p.rank[option]===6){
            win={type:'win',route:option,name:p.name,t:g.t,day:g.day,gen:p.gen};
            g.wins.push(win);
            if(option===1)enthrone(g,p,'受禅开国');
            else for(const q of alive(g)){
              if(q!==p&&q.rank[0]===6){q.rank[0]=5;q.formerChief=true;log(g,'仕途',q.name+'致仕','首辅一职交由'+p.name+'接任。');}
            }
            if(typeof Council!=='undefined')Council.sync(g);
          }
        }else{
          g.fame-=a.rep;p.fails[option]++;
          summary=p.name+'未能晋升';tale='此次失利，下次成功率提高 16 个百分点。';
          addStat(p,option,3);mod(p,[0,0,0,-3]);
        }
        if(award)award(passed);
      }
      // 家声对税赋和绸缎铺的影响按季核定，避免拆成逐日操作多领收入。
      g.assessedFame??=g.fame;
      let until=Math.min(90-g.day,task.left,...g.expect.map(e=>e.t*90+(e.day||0)-stamp(g)).filter(n=>n>0));
      for(const q of alive(g)){
        const entering=birthday(q)+18*360-stamp(g);
        if(entering>0)until=Math.min(until,entering);
      }
      if(g.opening)until=Scenarios.nextStop(g,until);
      if(g.economy)until=Economy.nextStop(g,until);
      if(typeof Sea!=='undefined')until=Sea.nextStop(g,until);
      if(typeof Diplomacy!=='undefined')until=Diplomacy.nextStop(g,until);
      const trading=birthday(p)+16*360-stamp(g);
      if(trading>0)until=Math.min(until,trading);
      if(typeof Council!=='undefined')until=Council.nextStop(g,until);
      const ledger=balance(g),fisc=budget(g);
      if(!task.once){
        if(!p.base||p.base.t!==g.t)p.base={t:g.t,s:p.s.slice(),apt:p.apt.slice()};
        if(a.special!=null)develop(p,a.special,until);
        gain(p,a.inc,until);addRate(g,'fame','renown',a.rep*until);
      }
      if(typeof Houses!=='undefined')Houses.record(g,p,key,until);
      p.activeDays=(p.activeDays||0)+until;
      if(g.economy)Economy.accrue(g,ledger,task.once?0:a.cost,until);
      addRate(g,'money','dust',(ledger.net-(task.once?0:a.cost))*until);
      if(fisc&&typeof Council!=='undefined')Council.accrue(g,fisc,until);
      if(fisc)addRate(g.court,'treasury','remainder',fisc.surplus*until);
      const delta=prev.map((v,i)=>round(stat(p,i)-v));
      const changes=delta.map((v,i)=>v?attrs[i]+' '+sign(v):'').filter(Boolean);
      if(trained&&prevApt!==talent(p,skill))changes.push(specials[skill]+' '+sign(round(talent(p,skill)-prevApt)));
      if(money!==cash(g))changes.push('家银 '+sign(cash(g)-money)+' 两');
      if(rep!==g.fame)changes.push('家声 '+sign(g.fame-rep));
      if(!task.once||task.first)log(g,kind,summary,tale+(changes.length?changes.join('，')+'。':'家中诸事平顺。'));
      task.first=false;
      task.left-=until;g.day+=until;
      const seasonEnd=g.day===90;
      if(seasonEnd){g.day=0;g.t++;}
      const due=g.expect.filter(e=>e.t*90+(e.day||0)<=stamp(g));
      g.expect=g.expect.filter(e=>e.t*90+(e.day||0)>stamp(g));
      if(newborn)newborns.push(newborn.id);
      for(const e of due){
        const child=birth(g,e.parents,false,e.independent);
        if(!e.independent)newborns.push(child.id);
      }
      if(seasonEnd){
        delete g.assessedFame;
        if(g.mods?.length)g.mods=g.mods.filter(m=>m.until>g.t);
        ageAll(g);
        relativesAct(g);
        if(typeof Houses!=='undefined')Houses.afterSeason(g);
        if(g.court&&g.t%4===0)g.court.trust=clamp(g.court.trust-2);
        if(typeof World!=='undefined')World.afterSeason(g);
        if(g.opening)Scenarios.season(g);
      }
      if(typeof Sea!=='undefined')Sea.arrive(g);
      if(typeof Diplomacy!=='undefined')Diplomacy.settle(g);
      if(typeof Council!=='undefined')Council.settle(g,seasonEnd);
      if(g.economy)Economy.settle(g,seasonEnd);
      if(g.opening)Scenarios.settle(g);
      settle(g);
      if(seasonEnd&&g.economy)Economy.rollover(g);
      if(!g.end&&win&&!g.endless)g.end=win;
      if(seasonEnd&&typeof Legacy!=='undefined')Legacy.afterTurn(g);
      if(!g.end&&(!win||g.endless)){
        // 保存待判定的类型和人物，轮到展示时才掷骰、登记冷却、消费伏笔。
        const queue=newborns.map(id=>'gift:'+id);
        if(g.economy&&Economy.pending(g))queue.push('economy');
        if(g.opening&&Scenarios.pending(g))queue.push('scenario');
        if(seasonEnd)queue.push('sea','risk');
        if(seasonEnd||isOnce)queue.push('office');
        if(seasonEnd&&typeof SpecialEvents!=='undefined')queue.push('hooks');
        if(g.housebook?.pledge&&!g.housebook.pledge.reply&&g.t>=g.housebook.pledge.due)queue.push('letter');
        if(seasonEnd&&typeof Houses!=='undefined')queue.push('petition');
        if(typeof Diplomacy!=='undefined'&&Diplomacy.pending(g))queue.push('diplomacy');
        if(typeof Council!=='undefined'&&Council.pending(g))queue.push('council');
        if(queue.length){
          g.inbox={actor:p.id,queue};
          deliver(g);
        }
        if(!g.event&&seasonEnd&&p.death==null){
          if(typeof SpecialEvents!=='undefined')g.event=SpecialEvents.roll(g,p,key);
          if(!g.event&&!['office','love'].includes(key)&&g.t>1&&g.t-(g.lastEvent||0)>=3&&random(g,1,100)<=43+tier(p,3)*3+[0,3,6,10][geneTier(p,'fortune')]){
            g.event=encounter(g,p,key);
          }
          ensureChoice(g);
        }
        if(g.event){
          g.lastEvent=g.t;
          if(automatic)autoEvent(g);
          else{
            if(task.left&&p.death==null)g.resume=task;
            break;
          }
        }
      }
    }
    const stats=prior.map((v,i)=>round(stat(p,i)-v));
    const net=round(cash(g)-start);
    const changes=stats.map((v,i)=>v?attrs[i]+' '+sign(v):'').filter(Boolean);
    if(trained&&initialApt!==talent(p,skill))changes.push(specials[skill]+' '+sign(round(talent(p,skill)-initialApt)));
    if(net)changes.push('家银 '+sign(net)+' 两');
    if(g.fame!==oldFame)changes.push('家声 '+sign(g.fame-oldFame));
    g.result=summary+' · '+(stamp(g)-startDay)+' 天　'+changes.join(' · ');
    return true;
  }
  function autoEvent(g) {
    while(g.event)if(!autoChoice(g))return false;
    return true;
  }
  function autoChoice(g){
    const options=g.event.opts;
    if(g.event.scenario)return resolve(g,Scenarios.auto(g));
    if(g.event.commerce)return resolve(g,g.event.commerce==='满仓'?0:g.money+options[1].money>=0?1:0);
    if(g.event.dispatch)return resolve(g,0);
    if(g.event.envoy)return Diplomacy.auto(g);
    const p=byId(g,g.event.id);
    const scores=options.map(c=>{
      if(c.money+g.money<0)return -Infinity;
      if(c.state)return c.state[0]/50000+c.state[1]*(g.court.trust<80?2:.5);
      if(c.bond){
        const enough=g.money+c.money>=65;
        const preferred=g.route===0?[1,3,6,8]:[2,4,5,7];
        return Number(enough)*2+Number(preferred.includes(c.bond));
      }
      if(c.world){
        return -(c.world.risk||0)*4-(c.world.demote?120:0)+(c.world.regionDelta||0)*2+(c.world.soldiers||0)*.2+(c.money<0?c.money*.1:0);
      }
      let value=c.attr.reduce((sum,n,i)=>sum+(clamp(p.s[i]+n,0,CAP)-p.s[i])*(i===g.route?2:i===2&&p.s[i]<50?3:1),0);
      if(c.geneAwaken)value+=35;
      if(c.aptBoost)value+=c.aptBoost[1]*1.5;
      if(c.child)value+=c.course===g.route?12:6;
      if(c.assist)value+=c.assist.value*.7;
      return (value+c.money*(g.money<100?1:.2)+c.fame*2)*c.odds;
    });
    let best=0;
    for(let idx=1;idx<scores.length;idx++)if(scores[idx]>scores[best])best=idx;
    return resolve(g,best);
  }
  function bot(g,mode='civil',days=g.unit){
    if(isReal(g)||g.end||!Number.isInteger(days)||days<1||days>360)return false;
    if(g.event)autoEvent(g);
    const target=stamp(g)+days;
    while(!g.end&&stamp(g)<target)if(!botStep(g,mode,Math.min(90-g.day,target-stamp(g))))return false;
    return true;
  }
  function botStep(g,mode,days){
    if(g.end)return false;
    if(g.event)autoEvent(g);
    const h=byId(g,g.head),line=successors(g,h);
    const next=line.find(p=>p.parents.includes(h.id)&&age(g,p)>=18)||
      (age(g,h)>=55&&!line.some(p=>p.parents.includes(h.id))&&line.find(p=>p.gen>h.gen&&age(g,p)>=18));
    if(g.court){
      const emperor=ruler(g),chosen=byId(g,g.court.heir)||successors(g)[0];
      if(chosen&&!g.court.heir&&age(g,emperor)>=45)royal(g,'heir',chosen.id);
      if(chosen&&age(g,emperor)>=60&&age(g,chosen)>=18)royal(g,'abdicate',chosen.id);
      if(g.court.decree!==g.t&&g.court.treasury>1200000){
        if(g.court.trust<76)decree(g,1);
        else if(g.t%4===0&&g.court.works<12)decree(g,0);
      }
    }
    if(next && (age(g,h)>=55 || mode==='family' || (g.endless&&Math.max(...h.rank)===6))) succession(g,next.id);
    if(g.event&&!autoEvent(g))return false;
    g.focus=g.head;
    const p=current(g),a=age(g,p), q=spouse(g,p);
    const r=mode==='military'?1:mode==='civil'?0:g.route;
    g.route=r;
    const go=(key,option=0)=>advance(g,key,option,true,days)||advance(g,'rest',0,true,days);
    if(g.money>=190 && g.property[0]===1)deal(g,0);
    if(g.money>=250 && g.property[0]===0)deal(g,0);
    if(g.money>=475 && !g.property[1])deal(g,1);
    if(g.money>=880 && !g.property[2])deal(g,2);
    if(mode==='wealth'&&g.money>price(g,2)+350 && g.property[2]<10)deal(g,2);
    if(p.s[2]<45||p.s[3]<38)return go('rest');
    if(a<18)return go(g.t%3===0?'tour':r?'train':'study');
    if(g.money<65)return go('trade');
    const heirs=children(g,p).filter(x=>x.death==null),pending=g.expect.some(e=>e.parents.includes(p.id));
    if(!q && !heirs.length && !pending)return go('love',0);
    const wantsSibling=g.kinAuto!==false&&alive(g).length<12&&heirs.length===1&&age(g,heirs[0])>=2&&a<=42;
    if(q&&!pending&&(heirs.length<(mode==='family'?2:1)||wantsSibling)&&familyPlan(g,p).act!=='bond')return go('love');
    if(mode==='wealth')return go('trade');
    let path=r;
    if(p.rank[r]===6 && g.endless)path=1-r;
    const step=nextRank(g,p,path);
    if(step && mode!=='family'&&!(path===1&&g.court&&p.rank[1]===5)){
      if(step.ready)return go('office',path);
      if(g.money<step.cost+10)return go('trade');
      if(p.s[path]<step.major)return go(path?'train':'study');
      return go('tour');
    }
    if(mode==='family'||g.court){
      const youngster=heirs.filter(x=>age(g,x)<18).sort((x,y)=>x.born-y.born)[0];
      if(youngster && g.t%4!==0)g.focus=youngster.id;
    }
    const who=current(g);
    if(who.s[3]<48||who.s[2]<48)return go('rest');
    return go(['trade','study','train','tour'][g.t%4]);
  }
  return {CAP,specials,talent,tier,addStat,difficulties,rule,isReal,setDifficulty,setUnit,
    attrs,seasons,surnames,traits,geneDefs,geneKeys,geneTier,geneInfo,rollGene,inheritGenes,applyGeneBorn,awaken,sitExam,
    validSurname,validGiven,splitName,randomSurname,randomGiven,rename,makePerson,random,pick,clamp,choice,
    offices,businesses,passive,keys,chinese,date,log,byId,alive,current,age,spouse,children,
    title,income,create,price,yieldOf,balance,deal,succession,proposal,familyPlan,nextRank,plan,advance,resolve,bot,sign,
    traditions,pendingOffice,openOffice,eventExtra,support,validExtras,units,stamp,cash,stat,round,estimate,
    recordDeath,wed,relation,spouses,successors,ruler,royal,budget,edicts,decree,migrate,validCalendar,familyStatus};
})();
if(typeof module!=='undefined')module.exports=Ming;
