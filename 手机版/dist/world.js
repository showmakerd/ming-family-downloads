/* 大明两京十三省舆图、势力范围、私兵风险与世家暗谋（暗谋界面归入族谱中心）。 */
globalThis.World = (Ming => {
  'use strict';
  const {clamp,random,pick,byId,alive,age,chinese,log,geneTier,geneInfo,inheritGenes,applyGeneBorn,makePerson,sign}=Ming;

  // 大明两京十三布政使司核心 15 省镇（按真实明代万历版图绘制邻接多边形）
  const REGIONS=[
    {id:'liaodong',prov:'辽东都司',name:'广宁卫',alias:'关外铁骑',x:778,y:160,income:26,bonus:'train',bonusText:'习武武力 +1 · 私兵上限 +220',cap:220,rival:'r4',
      poly:'M704,148 L728,118 L788,108 L840,126 L846,162 L816,188 L786,192 L762,226 L746,216 L750,188 L722,184 L704,166 Z'},
    {id:'beizhili',prov:'北直隶',name:'顺天府',alias:'京师重地',x:636,y:198,income:46,bonus:'study',bonusText:'研读智慧 +2 · 朝野威望大增',cap:180,rival:'',
      poly:'M586,166 L640,148 L704,148 L704,166 L686,198 L688,236 L632,248 L596,266 L576,246 L576,194 Z'},
    {id:'shanxi',prov:'山西',name:'太原府',alias:'晋商九边',x:528,y:236,income:34,bonus:'trade',bonusText:'行商多赚 12 两 · 边塞甲兵',cap:140,rival:'r2',
      poly:'M478,194 L538,176 L586,166 L576,194 L576,246 L562,286 L496,296 L474,284 L476,232 Z'},
    {id:'shandong',prov:'山东',name:'济南府',alias:'齐鲁漕运',x:688,y:268,income:32,bonus:'study',bonusText:'研读智慧 +1 · 漕粮盐税',cap:120,rival:'',
      poly:'M632,248 L688,236 L732,244 L768,248 L758,278 L718,298 L674,310 L626,304 L608,284 L596,266 Z'},
    {id:'shaanxi',prov:'陕西',name:'西安府',alias:'关中形胜',x:388,y:276,income:28,bonus:'train',bonusText:'习武武力 +1 · 私兵上限 +160',cap:160,rival:'',
      poly:'M152,216 L246,204 L336,218 L412,190 L478,194 L476,232 L474,284 L496,296 L476,348 L410,350 L344,334 L256,306 L192,262 Z'},
    {id:'henan',prov:'河南',name:'开封府',alias:'中原腹地',x:564,y:314,income:30,bonus:'tour',bonusText:'游历人缘 +1 · 中原粮仓',cap:120,rival:'',
      poly:'M496,296 L562,286 L576,246 L596,266 L608,284 L626,304 L624,334 L596,362 L520,364 L476,348 Z'},
    {id:'yingtian',prov:'南直隶',name:'应天府',alias:'金陵留都',x:660,y:352,income:32,bonus:'study',bonusText:'研读智慧 +1 · 留都文脉',cap:140,rival:'',
      poly:'M626,304 L674,310 L718,298 L732,334 L702,354 L696,396 L644,398 L602,382 L596,362 L624,334 Z'},
    {id:'suzhou',prov:'南直隶',name:'苏州府',alias:'姑苏织造',x:734,y:370,income:48,bonus:'trade',bonusText:'行商多赚 15 两 · 江南财赋第一',cap:110,rival:'r1',
      poly:'M702,354 L732,334 L762,368 L760,394 L736,404 L696,396 Z'},
    {id:'zhejiang',prov:'浙江',name:'杭州府',alias:'钱塘文脉',x:724,y:424,income:42,bonus:'tour',bonusText:'游历人缘 +1 · 茶丝名都',cap:100,rival:'r3',
      poly:'M696,396 L736,404 L764,412 L766,446 L744,468 L690,464 L680,432 L688,402 Z'},
    {id:'sichuan',prov:'四川',name:'成都府',alias:'天府之国',x:344,y:406,income:34,bonus:'trade',bonusText:'行商多赚 10 两 · 蜀锦盐井',cap:120,rival:'',
      poly:'M226,348 L256,306 L344,334 L410,350 L452,368 L442,438 L398,468 L314,474 L244,452 L218,404 Z'},
    {id:'huguang',prov:'湖广',name:'武昌府',alias:'九省通衢',x:526,y:422,income:36,bonus:'study',bonusText:'研读智慧 +1 · 湖广熟天下足',cap:140,rival:'',
      poly:'M452,368 L476,348 L520,364 L596,362 L602,382 L598,438 L586,496 L494,502 L442,482 L442,438 Z'},
    {id:'jiangxi',prov:'江西',name:'南昌府',alias:'景德瓷乡',x:638,y:448,income:32,bonus:'trade',bonusText:'行商多赚 10 两 · 瓷窑理学',cap:100,rival:'',
      poly:'M602,382 L644,398 L688,402 L680,432 L690,464 L668,510 L612,516 L586,496 L598,438 Z'},
    {id:'fujian',prov:'福建',name:'福州府',alias:'月港市舶',x:706,y:494,income:38,bonus:'trade',bonusText:'行商多赚 12 两 · 东南海贸',cap:110,rival:'',
      poly:'M690,464 L744,468 L730,506 L690,538 L664,528 L668,510 Z'},
    {id:'yunnan',prov:'云南',name:'昆明府',alias:'西南茶马',x:304,y:524,income:26,bonus:'train',bonusText:'习武武力 +1 · 滇铜矿脉',cap:130,rival:'',
      poly:'M186,474 L244,452 L314,474 L398,468 L442,482 L438,548 L368,576 L278,592 L214,562 L182,522 Z'},
    {id:'guangdong',prov:'广东',name:'广州府',alias:'南海十三行',x:574,y:534,income:44,bonus:'trade',bonusText:'行商多赚 14 两 · 岭南洋货',cap:130,rival:'r5',
      poly:'M442,482 L494,502 L586,496 L612,516 L668,510 L664,528 L690,538 L636,568 L576,576 L538,598 L516,586 L494,568 L438,548 Z'}
  ];

  const RIVAL_TEMPLATES=[
    {id:'r1',prefSurname:'赵',altSurname:'钱',place:'姑苏',region:'suzhou',color:'#b03b2a',power:74,
      headGiven:'承业',heirGiven:'明德',
      ladies:[
        {role:'家主夫人',surname:'谢',given:'明珠',age:27,face:2,stats:[56,22,84,74,88,68],gene:'beauty'},
        {role:'长房少夫人',surname:'柳',given:'含烟',age:21,face:5,stats:[64,20,82,78,84,62],gene:'genius'}
      ],
      lord:{role:'世子公子',given:'明德',age:24,face:1,stats:[58,44,82,76,78,66],gene:'fortune'}
    },
    {id:'r2',prefSurname:'严',altSurname:'吴',place:'晋中',region:'shanxi',color:'#9b6220',power:78,
      headGiven:'世藩',heirGiven:'绍文',
      ladies:[
        {role:'票号主母',surname:'苏',given:'晚晴',age:29,face:6,stats:[62,20,80,72,82,74],gene:'fortune'},
        {role:'掌家贵妾',surname:'江',given:'昭华',age:22,face:3,stats:[48,25,86,80,90,64],gene:'beauty'}
      ],
      lord:{role:'晋商少主',given:'绍文',age:25,face:4,stats:[62,38,80,74,76,72],gene:'genius'}
    },
    {id:'r3',prefSurname:'秦',altSurname:'郑',place:'钱塘',region:'zhejiang',color:'#5d477a',power:68,
      headGiven:'文渊',heirGiven:'伯清',
      ladies:[
        {role:'诗社主母',surname:'周',given:'清婉',age:26,face:1,stats:[72,18,82,76,84,70],gene:'genius'},
        {role:'宗族表妹',surname:'陈',given:'若兰',age:20,face:7,stats:[58,24,88,82,86,66],gene:'vital'}
      ],
      lord:{role:'钱塘才子',given:'伯清',age:23,face:2,stats:[70,32,82,78,80,68],gene:'genius'}
    },
    {id:'r4',prefSurname:'魏',altSurname:'曹',place:'辽东',region:'liaodong',color:'#385670',power:82,
      headGiven:'镇海',heirGiven:'定远',
      ladies:[
        {role:'将门夫人',surname:'徐',given:'映雪',age:28,face:4,stats:[52,58,88,74,80,64],gene:'martial'},
        {role:'边镇侧室',surname:'林',given:'如玉',age:21,face:8,stats:[46,36,86,78,88,60],gene:'vital'}
      ],
      lord:{role:'辽东少将',given:'定远',age:25,face:3,stats:[46,74,88,76,74,60],gene:'martial'}
    },
    {id:'r5',prefSurname:'霍',altSurname:'梁',place:'岭南',region:'guangdong',color:'#8a4b63',power:76,
      headGiven:'宗海',heirGiven:'耀祖',
      ladies:[
        {role:'海商夫人',surname:'叶',given:'采薇',age:25,face:0,stats:[60,26,84,78,87,72],gene:'fortune'},
        {role:'珠江佳人',surname:'沈',given:'月白',age:20,face:3,stats:[54,22,86,80,91,68],gene:'beauty'}
      ],
      lord:{role:'十三行少东',given:'耀祖',age:24,face:2,stats:[64,34,82,75,78,74],gene:'fortune'}
    }
  ];

  const bastardGiven=[
    ['怀安','承宗','景明','知行','玉衡','仲卿','云舟','书白','彦博','清和'],
    ['清歌','芷宁','晚棠','明月','令仪','书瑶','素心','含章','静姝','昭华']
  ];

  const uiState=new WeakMap();
  function viewOf(g){
    let v=uiState.get(g);
    if(!v){v={region:g.opening?Scenarios.get(g.scenarioId).region:'yingtian',rival:'r1',agent:0,lens:'realm',zoom:1,cam:'all'};uiState.set(g,v);}
    return v;
  }

  function makeRivalFromTemplate(g,tpl,idx,rSeed){
    const sn=tpl.prefSurname===g.house?tpl.altSurname:tpl.prefSurname;
    const ladies=tpl.ladies.map((L,j)=>{
      const lsn=L.surname===g.house?(sn==='赵'?'钱':'周'):L.surname;
      const gTier=random(rSeed,1,100)<=24?2:1;
      return {
        id:tpl.id+'_l'+(j+1),sex:1,name:lsn+L.given,role:L.role,age:L.age,face:L.face,
        s:L.stats.slice(),genes:[{id:L.gene,tier:gTier,chain:1}],
        affection:0,seduced:false,seduceAt:-1,loverId:0,pregnant:null
      };
    });
    const lord={
      id:tpl.id+'_m1',sex:0,name:sn+tpl.lord.given,role:tpl.lord.role,age:tpl.lord.age,face:tpl.lord.face,
      s:tpl.lord.stats.slice(),genes:[{id:tpl.lord.gene,tier:1,chain:1}],
      affection:0,seduced:false,seduceAt:-1,loverId:0,pregnant:null
    };
    return {
      id:tpl.id,surname:sn,title:tpl.place+sn+'氏',region:tpl.region,color:tpl.color,
      headName:sn+tpl.headGiven,heirName:sn+tpl.heirGiven,
      heirStrength:70+idx*3,hostility:28+idx*4,power:tpl.power,
      status:'active',tribute:0,puppetName:'',ladies:[...ladies,lord],bastards:[]
    };
  }

  function makeRivals(g){
    const rSeed={seed:((g.seed||1337)^0x9e3779b9)>>>0};
    return RIVAL_TEMPLATES.map((tpl,idx)=>makeRivalFromTemplate(g,tpl,idx,rSeed));
  }

  function freshRegions(){
    return REGIONS.map(def=>({
      id:def.id,
      player:def.id==='yingtian'?34:def.id==='shandong'||def.id==='jiangxi'?8:0,
      rivalId:def.rival||'',
      rivalCtrl:def.rival?66:0,
      garrison:0,
      actAt:-1
    }));
  }

  function init(g){
    const w=g.world;
    if(w&&w.mapVer===2&&Array.isArray(w.regions)&&w.regions.length===REGIONS.length&&Array.isArray(w.rivals)){
      w.soldiers=clamp(Math.floor(w.soldiers||0),0,2000);
      w.training=clamp(Math.floor(w.training??20),0,100);
      w.risk=clamp(Math.floor(w.risk||0),0,100);
      w.bribeAt??=-1;w.drillAt??=-1;w.donateAt??=-1;w.riskEventAt??=-4;w.nextBastard??=1;
      for(const reg of w.regions){
        reg.player=clamp(Math.floor(reg.player||0),0,100);
        reg.rivalCtrl=clamp(Math.floor(reg.rivalCtrl||0),0,100);
        reg.garrison=clamp(Math.floor(reg.garrison||0),0,w.soldiers);
        reg.actAt??=-1;
      }
      return w;
    }
    // 兼容旧版 9 府存档平滑升级至大明 15 省镇
    const oldRegs=new Map((w?.regions||[]).map(r=>[r.id,r]));
    const oldRivals=new Map((w?.rivals||[]).map(r=>[r.id,r]));
    const rSeed={seed:((g.seed||1337)^0x9e3779b9)>>>0};
    const rivals=RIVAL_TEMPLATES.map((tpl,idx)=>{
      const prev=oldRivals.get(tpl.id);
      if(prev){
        prev.region=tpl.region;
        prev.title=tpl.place+prev.surname+'氏';
        return prev;
      }
      return makeRivalFromTemplate(g,tpl,idx,rSeed);
    });
    const regions=freshRegions();
    const mapOld={yingtian:'yingtian',suzhou:'suzhou',hangzhou:'zhejiang',fengyang:'liaodong',yangzhou:'shanxi'};
    for(const [oldId,newId] of Object.entries(mapOld)){
      const prev=oldRegs.get(oldId),cur=regions.find(r=>r.id===newId);
      if(prev&&cur){cur.player=prev.player;cur.rivalCtrl=prev.rivalCtrl;}
    }
    g.world={
      mapVer:2,
      soldiers:clamp(Math.floor(w?.soldiers||0),0,2000),
      training:clamp(Math.floor(w?.training??20),0,100),
      risk:clamp(Math.floor(w?.risk||0),0,100),
      bribeAt:w?.bribeAt??-1,drillAt:w?.drillAt??-1,donateAt:w?.donateAt??-1,riskEventAt:w?.riskEventAt??-4,
      regions,rivals,nextBastard:w?.nextBastard??1
    };
    return g.world;
  }

  const regionDef=id=>REGIONS.find(r=>r.id===id);
  const regionName=id=>{const d=regionDef(id);return d?d.prov+'·'+d.name:'';};
  const regionOf=(g,id)=>init(g).regions.find(r=>r.id===id);
  const rivalOf=(g,id)=>init(g).rivals.find(r=>r.id===id);
  const controlledRegions=g=>init(g).regions.filter(r=>r.player>=50);
  const puppets=g=>init(g).rivals.filter(r=>r.status==='puppet');

  function maxRankOf(g,route=-1){
    let best=0;
    for(const p of alive(g)){
      if(route===0)best=Math.max(best,p.rank[0]);
      else if(route===1)best=Math.max(best,p.rank[1]);
      else best=Math.max(best,p.rank[0],p.rank[1]);
    }
    return best;
  }

  function maxSoldiers(g){
    const regCap=controlledRegions(g).reduce((s,r)=>s+(regionDef(r.id)?.cap||0),0);
    const puppetCap=puppets(g).length*120;
    const rankCap=maxRankOf(g)*140;
    return clamp(150+rankCap+regCap+puppetCap+(g.court?1000:0),150,2000);
  }

  function safeSoldiers(g){
    if(g.court)return 9999;
    return 30+maxRankOf(g,1)*50+maxRankOf(g,0)*25;
  }

  const patrol=g=>g.opening?.guard||0;
  const expedition=g=>(typeof Campaign!=='undefined'?Campaign.guard(g):0)+patrol(g);
  const escorts=g=>(g.sea?.voyages||[]).reduce((n,v)=>n+v.escort,0);
  function freeSoldiers(g){
    const w=init(g);
    const stationed=w.regions.reduce((s,r)=>s+(r.garrison||0),0);
    return Math.max(0,w.soldiers-stationed-escorts(g)-expedition(g));
  }

  function upkeep(g){
    const w=init(g);
    return w.soldiers?Math.round(w.soldiers*0.16):0;
  }

  function income(g){
    const w=init(g);
    const regInc=controlledRegions(g).reduce((s,r)=>s+(regionDef(r.id)?.income||0),0);
    const tribInc=w.rivals.reduce((s,rv)=>s+(rv.status==='puppet'?rv.tribute:0),0);
    return regInc+tribInc;
  }

  function regionBonus(g){
    const b={study:0,train:0,trade:0,tour:0};
    for(const r of controlledRegions(g)){
      const def=regionDef(r.id);
      if(!def)continue;
      if(def.bonus==='study')b.study+=def.id==='beizhili'?2:1;
      if(def.bonus==='train')b.train+=1;
      if(def.bonus==='trade')b.trade+=def.id==='suzhou'?15:def.id==='guangdong'?14:11;
      if(def.bonus==='tour')b.tour+=1;
    }
    return b;
  }

  function officeBonus(g,route){
    const w=init(g);
    if(route!==1||w.soldiers<30)return 0;
    return Math.min(12,Math.floor(w.soldiers/60)+Math.floor(w.training/30));
  }

  function riskDelta(g){
    const w=init(g);
    if(g.court)return -15;
    const safe=safeSoldiers(g);
    if(w.soldiers<=safe)return w.risk>0?-3:0;
    const excess=w.soldiers-safe;
    const hostile=w.rivals.some(rv=>rv.status==='active'&&rv.hostility>=75)?1:0;
    return Math.max(1,Math.round(excess/35)+(w.training>=70?1:0)+hostile);
  }

  function riskStage(risk){
    if(risk>=85)return {label:'谋逆重嫌',cls:'danger',desc:'锦衣卫与御史已拟弹章，随时可能遭查抄问罪！'};
    if(risk>=60)return {label:'言官弹劾',cls:'warn',desc:'朝中已有风声，私兵过多易引锦衣暗访或弹劾。'};
    if(risk>=30)return {label:'锦衣侧目',cls:'caution',desc:'厂卫略有耳闻，建议提升官阶或适时打点。'};
    return {label:'安稳无虞',cls:'safe',desc:'家丁规模在朝廷容忍之内，暂无猜忌之忧。'};
  }

  function mapAlerts(g){
    const w=init(g);
    return (w.risk>=60&&!g.court)?1:0;
  }

  function intrigueAlerts(g){
    const w=init(g);
    let n=0;
    for(const rv of w.rivals){
      if(rv.status==='active'&&rv.bastards.some(b=>canRule(g,b)))n++;
    }
    return n;
  }

  function alerts(g){return mapAlerts(g)+intrigueAlerts(g);}

  function expecting(g,p){
    return !!p?.sex&&init(g).rivals.some(rv=>rv.ladies.some(L=>L.pregnant?.parentId===p.id));
  }
  const grown=(g,b)=>g.t-b.bornT>=72;
  const canRule=(g,b)=>b.death==null&&!b.ascended&&grown(g,b)&&(b.regency||b.clout>=50);
  function syncKin(g){
    for(const rv of init(g).rivals)for(const b of rv.bastards){
      const p=byId(g,b.personId),parent=byId(g,b.parentId);
      b.motherName=parent.sex?parent.name:b.otherName;
      b.fatherName=parent.sex?b.otherName:parent.name;
      if(p){
        Object.assign(b,{name:p.name,s:p.s,face:p.face,genes:p.genes,death:p.death,life:p.life});
        p.foreignKin={key:b.id,house:rv.title,name:b.otherName,sex:1-parent.sex};
      }
      if(b.ascended&&rv.status==='puppet')rv.puppetName=rv.headName=b.name;
    }
    if(typeof Diplomacy!=='undefined'&&g.diplomacy)Diplomacy.sync(g);
  }
  // 所有省镇共用同一分配规则。先用空余份额，必要时才挤占另一方。
  function share(reg,side,delta,peace=false){
    const other=side==='player'?'rivalCtrl':'player',prev=reg[side];
    reg[side]=clamp(prev+delta,0,peace?100-reg[other]:100);
    reg[other]=clamp(reg[other],0,100-reg[side]);
    return reg[side]-prev;
  }
  const protectedZone=(g,reg,closing=false)=>!!reg.rivalId&&typeof Diplomacy!=='undefined'&&Diplomacy.truce(g,reg.rivalId,closing);
  function shift(g,reg,delta){
    return share(reg,'player',delta,protectedZone(g,reg));
  }
  function migrate(g){
    const w=init(g);
    rebalanceGarrisons(g);
    const fixed=w.regions.filter(r=>r.player+r.rivalCtrl>100);
    for(const reg of fixed)share(reg,'player',0);
    if(fixed.length)log(g,'家业','重核省镇份额',fixed.map(r=>regionName(r.id)).join('、')+'的重叠份额已扣除，本族原有影响不变。');
    const linked=new Set();
    for(const rv of w.rivals){
      for(const L of rv.ladies)if(L.pregnant){
        L.pregnant.parentId??=L.pregnant.fatherId;
        delete L.pregnant.fatherId;
      }
      for(const b of rv.bastards){
        b.parentId??=b.fatherId;b.otherId??=b.motherId;b.otherName??=b.motherName;
        delete b.fatherId;delete b.motherId;
        b.life??=76;
        if(b.claimed&&!b.personId){
          // 老存档未保存认亲编号，按血亲、出生季和性别对应，避免重复入谱。
          const p=g.people.find(q=>q.bastard&&!linked.has(q.id)&&q.sex===b.sex&&q.born===b.bornT&&q.parents.includes(b.parentId));
          if(p){b.personId=p.id;p.bornDay=0;}
        }
        if(b.personId)linked.add(b.personId);
        if(b.ascended&&rv.status==='puppet'&&!grown(g,b)){
          b.ascended=false;b.regency=true;rv.status='active';rv.tribute=0;rv.headName='族老摄政';
        }
      }
    }
    syncKin(g);
  }
  function afterSeason(g){
    const w=init(g);
    const rd=riskDelta(g);
    w.risk=clamp(w.risk+rd,0,100);
    if(w.soldiers>0&&rd>0&&w.risk>=60&&w.risk-rd<60){
      log(g,'仕途','私兵惹疑','府中私兵已达 '+w.soldiers+' 人，朝廷猜忌风险升至 '+w.risk+'，须防言官弹劾。');
    }
    for(const reg of w.regions){
      if(reg.garrison>0){
        const push=Math.min(4,Math.max(1,Math.floor(reg.garrison/45)));
        share(reg,'player',push,protectedZone(g,reg,true));
      }
      if(typeof Diplomacy==='undefined'&&reg.rivalId){
        const rv=rivalOf(g,reg.rivalId);
        if(rv&&rv.status==='active'&&reg.rivalCtrl<70&&reg.garrison<50&&random(g,1,100)<=28)share(reg,'rivalCtrl',2);
      }
    }
    for(const rv of w.rivals){
      for(const L of rv.ladies){
        if(L.death!=null||L.personId)continue;
        if(g.t%4===0)L.age++;
        if(L.age>=78&&!L.pregnant&&typeof Diplomacy==='undefined'){
          const seq=(L.seq||0)+1;
          Object.assign(L,{id:L.id.split('-')[0]+'-'+seq,seq,age:23,role:L.sex?'族女':'族子',
            name:rv.surname+pick(g,bastardGiven[L.sex]),face:random(g,0,8),
            affection:0,loverId:0,seduced:false,seduceAt:-1});
        }
        if(!L.pregnant)continue;
        const parent=byId(g,L.pregnant.parentId);
        if(!parent||parent.sex&&parent.death!=null){L.pregnant=null;continue;}
        if(g.t<L.pregnant.dueT)continue;
        const sex=random(g,0,1),name=rv.surname+pick(g,bastardGiven[sex]);
        const baby=makePerson(g,sex,rv.surname,parent.gen+1,0,[parent.id],true,false,[parent,{...L,traits:parent.traits}]);
        const b={id:'b'+(w.nextBastard++),name,sex,bornT:g.t,parentId:parent.id,
          otherId:L.id,otherName:L.name,face:baby.face,s:baby.s,genes:baby.genes,life:baby.life,
          traits:baby.traits,apt:baby.apt,clout:L.role.includes('夫人')||L.role.includes('主母')?34:24,
          actAt:-1,claimed:false,ascended:false};
        if(parent.sex)parent.familyAt=Ming.stamp(g)+180;
        rv.bastards.push(b);
        L.pregnant=null;
        const mother=parent.sex?parent:L,father=parent.sex?L:parent;
        log(g,'宗族','暗脉诞子 · '+name,mother.name+'诞下一名'+(sex?'女':'男')+'婴，生父为'+father.name+'，由'+rv.title+'抚养。');
        for(const u of baby._geneUpgrades||[]){
          g.fame+=4;log(g,'宗族','暗脉升阶 · '+u.toName,name+'承袭双亲血脉，家声 +4。');
        }
      }
      for(const b of rv.bastards){
        if(b.personId)b.death=byId(g,b.personId).death;
        else if(b.death==null){
          const years=Math.floor((g.t-b.bornT)/4);
          if(years>=b.life)b.death=g.t;
          else if(years<=18&&(g.t-b.bornT)%4===0&&years>0){
            for(const i of [0,1,5])Ming.addStat(b,i,2);
          }
        }
        if(b.death!=null&&(b.ascended||b.regency||b.independent)&&rv.status!=='annexed'){
          b.ascended=false;b.regency=false;b.independent=false;
          rv.status='active';rv.tribute=0;rv.puppetName='';rv.headName=rv.heirName;
          log(g,'宗族',b.name+'辞世',rv.title+'另立家主，贡银中止。');
        }
        if(b.regency&&g.t-b.bornT===72)log(g,'宗族',b.name+'成年','可在世家暗谋中结束摄政，选择亲政或放归。');
      }
      if(rv.status==='puppet'&&g.t%4===0&&random(g,1,100)<=40)g.fame+=1;
    }
    syncKin(g);
    if(typeof Diplomacy!=='undefined')Diplomacy.afterSeason(g);
    const ctrl=controlledRegions(g);
    if(ctrl.length>=2&&g.t%4===0)g.fame+=Math.min(3,Math.floor(ctrl.length/2));
  }

  function riskEvent(g){
    const w=init(g);
    if(g.court||w.risk<60||g.t-w.riskEventAt<3)return null;
    const high=w.risk>=85;
    if(random(g,1,100)>(high?68:42))return null;
    w.riskEventAt=g.t;
    const h=byId(g,g.head);
    if(high){
      const bribe=Math.min(160,Math.max(40,Math.floor(g.money*0.6)));
      const canBribe=g.money>=bribe;
      const cut=Math.min(w.soldiers,Math.max(60,Math.floor(w.soldiers*0.4)));
      const forceOdds=freeSoldiers(g)>=300?clamp(38+Math.floor(h.s[1]*0.28+w.training*0.32),42,92):clamp(28+Math.floor(h.s[0]*0.3+h.s[5]*0.25),25,80);
      const opt1=canBribe
        ?{...Ming.choice('厚贿裁兵以避诏狱',[0,0,0,-8],-bribe,-4),world:{soldiers:-cut,risk:-35}}
        :{...Ming.choice('尽数裁撤私兵谢罪',[0,0,0,-10],0,-6),world:{soldiers:-Math.min(w.soldiers,Math.max(80,Math.floor(w.soldiers*0.65))),risk:-38}};
      const opt2=freeSoldiers(g)>=300
        ?{...Ming.choice('密陈精兵震慑言官',[0,2,0,4,0,2],0,8,forceOdds,'言官死谏不止，朝廷震怒，削职降阶。'),world:{risk:-18,failDemote:true}}
        :{...Ming.choice('上疏申辩称系乡勇',[2,0,0,-4],0,2,forceOdds,'辩词未获采信，朝廷下旨申斥贬官。'),world:{risk:-16,failDemote:true}};
      return {
        id:h.id,kind:'奇遇',title:'诏狱风波 · 私蓄家兵',
        story:'府中私兵多达 '+w.soldiers+' 人，朝廷猜忌风险高达 '+w.risk+'！都察院与锦衣卫联名密奏，指你'+g.house+'氏图谋不轨。眼下钦差已出京门，须立刻决断！',
        opts:[opt1,opt2]
      };
    }
    const bribe=60;
    const cut=Math.min(w.soldiers,Math.max(30,Math.floor(w.soldiers*0.25)));
    const opt1=g.money>=bribe
      ?{...Ming.choice('密赠冰敬打点厂卫',[0,0,0,-3],-bribe,0),world:{risk:-20}}
      :{...Ming.choice('主动裁减家丁应卯',[0,0,0,-5],0,-2),world:{soldiers:-cut,risk:-22}};
    const opt2={...Ming.choice('编入团练交出部分兵丁',[0,0,0,-2],0,3),world:{soldiers:-cut,risk:-18}};
    return {
      id:h.id,kind:'奇遇',title:'锦衣暗访 · 风声渐紧',
      story:'锦衣卫百户密报上峰，称'+g.house+'氏庄中器械齐备、家丁逾制（当前私兵 '+w.soldiers+' 人，风险 '+w.risk+'）。差役已在门外候见。',
      opts:[opt1,opt2]
    };
  }

  function applyEvent(g,p,payload){
    const w=init(g),parts=[];
    if(payload.soldiers){
      const old=w.soldiers;
      w.soldiers=clamp(w.soldiers+payload.soldiers,expedition(g),2000);
      rebalanceGarrisons(g);
      parts.push('私兵 '+sign(w.soldiers-old)+' 人');
    }
    if(payload.training){
      const old=w.training;
      w.training=clamp(w.training+payload.training,0,100);
      if(w.training!==old)parts.push('操练 '+sign(w.training-old));
    }
    if(payload.risk){
      const old=w.risk;
      w.risk=clamp(w.risk+payload.risk,0,100);
      parts.push('风险 '+sign(w.risk-old));
    }
    if(payload.regionId&&payload.regionDelta){
      const reg=regionOf(g,payload.regionId);
      if(reg){
        const old=reg.player;
        shift(g,reg,payload.regionDelta);
        parts.push(regionName(reg.id)+'势力 '+sign(reg.player-old)+'%');
      }
    }
    if(payload.allBastardsClout){
      let hit=0;
      for(const rv of w.rivals)for(const b of rv.bastards){
        if(!b.ascended){b.clout=clamp(b.clout+payload.allBastardsClout,0,100);hit++;}
      }
      if(hit)parts.push(hit+' 名暗脉私生子支持度 '+sign(payload.allBastardsClout));
    }
    if(payload.allLadiesAffection){
      let hit=0;
      for(const rv of w.rivals)if(rv.status==='active')for(const L of rv.ladies){
        if(availableTarget(rv,L)&&!L.seduced&&L.sex===1){
          L.affection=clamp(L.affection+payload.allLadiesAffection,0,100);
          if(L.affection>=100){L.seduced=true;L.loverId=p.id;}
          hit++;
        }
      }
      if(hit)parts.push('敌族女眷倾心度 '+sign(payload.allLadiesAffection));
    }
    if(payload.rivalHit){
      const rv=w.rivals.filter(r=>r.status==='active'&&(typeof Diplomacy==='undefined'||!Diplomacy.truce(g,r.id))).sort((a,b)=>b.heirStrength-a.heirStrength)[0];
      if(rv){
        rv.heirStrength=clamp(rv.heirStrength-24,0,100);
        const reg=regionOf(g,rv.region);
        if(reg&&!protectedZone(g,reg))share(reg,'rivalCtrl',-14);
        parts.push('重创'+rv.title+'嫡嗣稳固度 -24');
      }
    }
    if(payload.demote){
      const r=p.rank[1]>=p.rank[0]?1:0;
      if(p.rank[r]>0&&p.id!==g.court?.ruler){p.rank[r]--;parts.push('官阶降一级');}
    }
    return parts.join('，');
  }

  function rebalanceGarrisons(g){
    const w=init(g);
    let total=w.regions.reduce((s,r)=>s+r.garrison,0);
    const remaining=Math.max(0,w.soldiers-expedition(g));
    if(typeof Sea!=='undefined'&&escorts(g)>remaining)Sea.limitEscorts(g,remaining);
    let over=total+escorts(g)-remaining;
    if(over<=0)return;
    for(const reg of w.regions){
      if(!over)break;
      const take=Math.min(reg.garrison,over);
      reg.garrison-=take;over-=take;
    }
  }

  // ===== 玩家操作接口 =====
  function recruit(g,count){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g),cap=maxSoldiers(g),room=cap-w.soldiers;
    const n=Math.min(count,room);
    if(n<=0)return '私兵已达当前上限（'+cap+' 人），提升官阶或掌控更多省镇可扩编。';
    const cost=Math.round(n*1.2);
    if(g.money<cost)return '家银不足，招募 '+n+' 名私兵需 '+cost+' 两。';
    g.money-=cost;
    w.training=Math.round((w.training*w.soldiers+18*n)/(w.soldiers+n));
    w.soldiers+=n;
    const addRisk=g.court?0:Math.max(1,Math.round(n/18)+(w.soldiers>safeSoldiers(g)?2:0));
    w.risk=clamp(w.risk+addRisk,0,100);
    log(g,'家业','招募私兵','耗银 '+cost+' 两招募家丁私兵 '+n+' 人，现有 '+w.soldiers+' 人。'+(addRisk?'朝廷猜忌风险 +'+addRisk+'。':''));
    return '已招募 '+n+' 名私兵，耗银 '+cost+' 两'+(addRisk?'，风险 +'+addRisk:'')+'。';
  }

  function dismiss(g,count){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g),n=Math.min(count,freeSoldiers(g));
    if(n<=0)return '只能遣散机动私兵，请先撤防或等待护航归队。';
    w.soldiers-=n;
    rebalanceGarrisons(g);
    const drop=Math.max(2,Math.round(n/10));
    w.risk=clamp(w.risk-drop,0,100);
    log(g,'家业','裁撤私兵','遣散私兵 '+n+' 人，剩余 '+w.soldiers+' 人，朝廷猜忌风险 -'+drop+'。');
    return '已遣散 '+n+' 名私兵，风险 -'+drop+'。';
  }

  function drill(g){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g);
    if(freeSoldiers(g)<20)return '至少需有 20 名私兵方可开营操练。';
    if(w.drillAt===g.t)return '本季已操练过私兵，来季再行演武。';
    const cost=24;
    if(g.money<cost)return '家银不足，操练需 '+cost+' 两。';
    const p=Ming.current(g);
    const hasLD=regionOf(g,'liaodong')?.player>=50?5:0;
    const gain=clamp(10+Math.floor(p.s[1]/14)+geneTier(p,'martial')*4+hasLD,10,28);
    g.money-=cost;w.drillAt=g.t;
    w.training=clamp(w.training+gain,0,100);
    const addRisk=g.court?0:3;
    w.risk=clamp(w.risk+addRisk,0,100);
    log(g,'家业','校场练兵',p.name+'督练私兵，战力操练 +'+gain+'（现 '+w.training+'），耗银 '+cost+' 两'+(addRisk?'，风险 +'+addRisk:'')+'。');
    return '私兵操练度 +'+gain+(addRisk?'，风险 +'+addRisk:'')+'。';
  }

  function appease(g){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g);
    if(w.risk<=0)return '当前风险度为 0，无需打点。';
    if(w.bribeAt===g.t)return '本季已疏通过关窍，来季再行打点。';
    const cost=30+Math.floor(w.risk*0.75);
    if(g.money<cost)return '家银不足，上下打点需 '+cost+' 两。';
    const h=byId(g,g.head);
    const drop=clamp(14+Math.floor(h.s[5]/16),14,24);
    g.money-=cost;w.bribeAt=g.t;
    w.risk=clamp(w.risk-drop,0,100);
    log(g,'仕途','疏通厂卫','支银 '+cost+' 两打点朝中关窍，猜忌风险 -'+drop+'（现 '+w.risk+'）。');
    return '打点成功，风险度 -'+drop+'。';
  }

  function donate(g){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g);
    if(w.donateAt===g.t)return '本季已报效过朝廷。';
    if(freeSoldiers(g)>=50){
      w.soldiers-=50;rebalanceGarrisons(g);w.donateAt=g.t;
      w.risk=clamp(w.risk-24,0,100);g.fame+=6;
      log(g,'仕途','献兵报效','将 50 名私兵编入边军卫所，朝廷嘉许，家声 +6，风险度 -24。');
      return '献兵 50 名编入官军，家声 +6，风险 -24。';
    }
    if(g.money<70)return '需至少 50 名私兵或 70 两家银方可报效朝廷。';
    g.money-=70;w.donateAt=g.t;w.risk=clamp(w.risk-16,0,100);g.fame+=4;
    log(g,'仕途','捐饷报效','义捐边饷 70 两，家声 +4，猜忌风险 -16。');
    return '捐饷 70 两，家声 +4，风险 -16。';
  }

  function station(g,regionId,delta){
    if(g.end||g.event)return '请先处理当前事件。';
    const reg=regionOf(g,regionId);
    if(!reg)return '未找到该省镇。';
    if(delta>0){
      const take=Math.min(delta,freeSoldiers(g));
      if(take<=0)return '暂无可调动的机动私兵，请先招募或从他省撤防。';
      reg.garrison+=take;
      return '已向'+regionName(regionId)+'派驻私兵 '+take+' 人。';
    }
    const back=Math.min(-delta,reg.garrison);
    if(back<=0)return '该省目前无驻军。';
    reg.garrison-=back;
    return '已从'+regionName(regionId)+'调回私兵 '+back+' 人。';
  }

  function expand(g,regionId,byForce=false){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g),reg=regionOf(g,regionId),def=regionDef(regionId);
    if(!reg||!def)return '未找到该省镇。';
    if(protectedZone(g,reg))return '两家有约，暂不争地。可在世家往来查看期限。';
    if(reg.actAt===g.t)return def.prov+'·'+def.name+'本季已开展过经略行动。';
    if(reg.player>=100)return def.prov+'已完全归属本族掌控。';
    const p=Ming.current(g);
    const rv=reg.rivalId?rivalOf(g,reg.rivalId):null;
    const insider=rv&&rv.ladies.some(L=>L.seduced)?1:0;
    if(byForce){
      if(freeSoldiers(g)<50)return '派兵震慑至少需有机动兵力 50 名私兵。';
      const cost=28;
      if(g.money<cost)return '军费不足，需 '+cost+' 两。';
      g.money-=cost;reg.actAt=g.t;
      let gain=clamp(14+Math.floor(freeSoldiers(g)/45)+Math.floor(w.training/14)+Math.floor(p.s[1]/25)+(insider?6:0),14,32);
      const wasCtrl=reg.player>=50;
      gain=shift(g,reg,gain);
      if(rv&&typeof Diplomacy!=='undefined')Diplomacy.contest(g,rv,true);
      const addRisk=g.court?0:5;
      w.risk=clamp(w.risk+addRisk,0,100);
      if(rv&&rv.status==='active')rv.hostility=clamp(rv.hostility+10,0,100);
      if(!wasCtrl&&reg.player>=50){
        g.fame+=6;
        log(g,'家业','掌控'+def.prov,'私兵威慑奏效，'+g.house+'氏掌控'+def.prov+'·'+def.name+'（'+reg.player+'%）！家声 +6，每季增收 '+def.income+' 两。');
        return '已掌控'+def.prov+'·'+def.name+'！势力 +'+gain+'%，家声 +6'+(addRisk?'，风险 +'+addRisk:'')+'。';
      }
      log(g,'家业','威慑'+def.prov,'调遣私兵在'+def.prov+'·'+def.name+'立威，本族势力 +'+gain+'%（现 '+reg.player+'%）'+(addRisk?'，风险 +'+addRisk:'')+'。');
      return def.prov+'势力 +'+gain+'%'+(addRisk?'，风险 +'+addRisk:'')+'。';
    }
    const cost=32+Math.floor(reg.player*0.35);
    if(g.money<cost)return '家银不足，商脉经略需 '+cost+' 两。';
    g.money-=cost;reg.actAt=g.t;
    let gain=clamp(10+Math.floor((p.s[0]+p.s[5])/28)+(insider?6:0),10,24);
    const wasCtrl=reg.player>=50;
    gain=shift(g,reg,gain);
    if(rv&&typeof Diplomacy!=='undefined')Diplomacy.contest(g,rv,false);
    if(!wasCtrl&&reg.player>=50){
      g.fame+=6;
      log(g,'家业','掌控'+def.prov,p.name+'广布人脉商行，'+g.house+'氏正式掌控'+def.prov+'·'+def.name+'（'+reg.player+'%）！家声 +6，每季增收 '+def.income+' 两。');
      return '已掌控'+def.prov+'·'+def.name+'！势力 +'+gain+'%，家声 +6。';
    }
    log(g,'家业','经略'+def.prov,p.name+'支银 '+cost+' 两联络'+def.prov+'·'+def.name+'乡绅商贾，本族势力 +'+gain+'%（现 '+reg.player+'%）。');
    return def.prov+'势力 +'+gain+'%。';
  }

  // ===== 世家暗谋：勾引与私生子上位 =====
  function pickAgent(g,agentId){
    const adults=alive(g).filter(p=>age(g,p)>=18&&!(typeof Council!=='undefined'&&Council.away(g,p.id)));
    if(!adults.length)return null;
    const exact=adults.find(p=>p.id===agentId);
    if(exact)return exact;
    const cur=Ming.current(g);
    if(adults.includes(cur))return cur;
    return adults.find(p=>p.id===g.head)||adults[0];
  }

  function availableTarget(rv,L){
    return L.death==null&&!L.personId&&L.id!==rv.headKey;
  }
  function seduceOdds(g,rv,L,agent){
    if(!agent)return 0;
    const beauty=[0,6,14,22][geneTier(agent,'beauty')];
    const aff=agent.traits.includes('亲和')?6:0;
    return clamp(Math.floor(40+agent.s[4]*0.32+agent.s[5]*0.24+agent.s[0]*0.12+beauty+aff-rv.hostility*0.18),22,96);
  }

  function seduce(g,rivalId,ladyId,agentId){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g),rv=rivalOf(g,rivalId);
    if(!rv||rv.status!=='active')return '该敌族已无需勾引。';
    const L=rv.ladies.find(x=>x.id===ladyId);
    if(!L||!availableTarget(rv,L))return '此人已不能往来。';
    if(!L||L.age<18)return '未找到成年目标人物。';
    if(L.seduced)return L.name+'早已暗中归心。';
    if(L.seduceAt===g.t)return '本季已密会过'+L.name+'，切忌操之过急以免露馅。';
    const agent=pickAgent(g,agentId);
    if(!agent)return '族中暂无成年族人可执行此事。';
    if(agent.sex===L.sex)return '请派遣异性成年族人前往勾引（上方可切换执行族人）。';
    const cost=18;
    if(g.money<cost)return '家银不足，赠礼买通下人需 '+cost+' 两。';
    g.money-=cost;L.seduceAt=g.t;
    const odds=seduceOdds(g,rv,L,agent);
    if(random(g,1,100)<=odds){
      const inc=clamp(24+Math.floor(agent.s[4]/10)+[0,4,8,14][geneTier(agent,'beauty')],24,52);
      L.affection=clamp(L.affection+inc,0,100);
      L.loverId=agent.id;
      if(L.affection>=100){
        L.seduced=true;
        rv.heirStrength=clamp(rv.heirStrength-10,0,100);
        log(g,'宗族','暗通款曲 · 勾引得手',agent.name+'以诗画重礼打动'+rv.title+'的'+L.role+L.name+'。'+L.name+'芳心暗许，愿作内应，可进一步谋划「暗结珠胎」！');
        return L.name+'已彻底倾心！成为内应，可进行「暗结珠胎」。';
      }
      log(g,'宗族','暗送秋波',agent.name+'于茶会灯市密会'+rv.title+'的'+L.name+'，倾心度 +'+inc+'（现 '+L.affection+'/100）。');
      return '勾引得手！'+L.name+'倾心度 +'+inc+'（现 '+L.affection+'/100）。';
    }
    rv.hostility=clamp(rv.hostility+7,0,100);
    w.risk=clamp(w.risk+(g.court?0:3),0,100);
    log(g,'宗族','密会险露',agent.name+'试探'+rv.title+'的'+L.name+'未果，险被门房察觉，'+rv.title+'敌意 +7。');
    return '未能得手，反引起对方警觉（敌意 +7）。';
  }

  function tryst(g,rivalId,ladyId,agentId){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g),rv=rivalOf(g,rivalId);
    if(!rv||rv.status!=='active')return '该族已归附。';
    const L=rv.ladies.find(x=>x.id===ladyId);
    if(!L||!availableTarget(rv,L))return '此人已不能往来。';
    if(!L||!L.seduced)return '需先将对方勾引到手（倾心度满 100）。';
    if(L.pregnant)return '对方已有身孕，预计 '+(L.pregnant.dueT-g.t)+' 季后暗中诞子。';
    if(rv.bastards.length>=2)return rv.title+'府中已有两位暗脉私生子，不宜再冒险。';
    const agent=pickAgent(g,agentId||L.loverId);
    if(!agent||agent.id!==L.loverId||agent.sex===L.sex||L.age<18)return '请由原先结缘的成年族人赴约。';
    if((agent.sex?age(g,agent):L.age)>45)return '女方已过生育年龄。';
    if(agent.sex&&(expecting(g,agent)||g.expect.some(e=>e.parents.includes(agent.id))))return '本人已有身孕。';
    if(rv.ladies.filter(l=>l.pregnant).length+rv.bastards.length>=2)return '本府已有两位在册或待产子女。';
    const cost=22;
    if(g.money<cost)return '买通心腹稳婆需 '+cost+' 两。';
    g.money-=cost;L.seduceAt=g.t;
    const odds=clamp(68+Math.floor((agent.s[2]+L.s[2])*0.12)+(geneTier(agent,'vital')===3?15:0),60,96);
    if(random(g,1,100)<=odds){
      L.pregnant={dueT:g.t+3,parentId:agent.id};
      log(g,'宗族','暗结珠胎',agent.name+'与'+rv.title+'的'+L.name+'暗度陈仓，已怀上'+g.house+'氏骨血，预计三季后诞子！');
      return '暗结珠胎成功！三季后将在'+rv.title+'府中诞下私生子。';
    }
    w.risk=clamp(w.risk+(g.court?0:2),0,100);
    return '此番幽会暂未有喜，来季可再相约。';
  }

  function boostBastard(g,rivalId,bastardId,sabotage=false){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g),rv=rivalOf(g,rivalId);
    if(!rv||rv.status!=='active')return '该族已完成易主。';
    const b=rv.bastards.find(x=>x.id===bastardId);
    if(!b||b.ascended||b.death!=null)return '未找到该私生子。';
    if(b.actAt===g.t)return '本季已为'+b.name+'运作过，须防打草惊蛇。';
    const cost=sabotage?45:32;
    if(g.money<cost)return '家银不足，需 '+cost+' 两。';
    const h=byId(g,g.head);
    g.money-=cost;b.actAt=g.t;
    if(sabotage){
      const hit=clamp(18+Math.floor(h.s[0]/12)+Math.floor(freeSoldiers(g)/120),18,36);
      rv.heirStrength=clamp(rv.heirStrength-hit,0,100);
      b.clout=clamp(b.clout+10,0,100);
      rv.hostility=clamp(rv.hostility+6,0,100);
      const addRisk=g.court?0:4;
      w.risk=clamp(w.risk+addRisk,0,100);
      log(g,'宗族','离间敌族嫡嗣','暗中散播'+rv.title+'原嫡嗣'+rv.heirName+'失德流言，嫡嗣稳固度 -'+hit+'，私生子'+b.name+'声望 +10。');
      return '离间奏效！敌族原嫡嗣稳固度 -'+hit+'，'+b.name+'声望 +10'+(addRisk?'，风险 +'+addRisk:'')+'。';
    }
    const motherSeduced=rv.ladies.some(L=>L.id===b.otherId&&L.seduced);
    const inc=clamp(18+Math.floor(h.s[5]/14)+(motherSeduced?8:0),18,34);
    b.clout=clamp(b.clout+inc,0,100);
    rv.heirStrength=clamp(rv.heirStrength-8,0,100);
    log(g,'宗族','暗捧私生子','密遣名师与商客在'+rv.title+'内外替'+b.name+'扬名，支持度 +'+inc+'（现 '+b.clout+'/100）。');
    return '暗中造势成功！'+b.name+'支持度 +'+inc+'（现 '+b.clout+'/100）。';
  }

  function usurpOdds(g,rv,b,useArmy=false){
    const w=init(g),h=byId(g,g.head);
    const motherSeduced=rv.ladies.some(L=>L.id===b.otherId&&L.seduced);
    const armyBonus=useArmy&&freeSoldiers(g)>=120?Math.min(28,16+Math.floor(w.training/8)):0;
    return clamp(Math.floor(22+b.clout*0.55+(100-rv.heirStrength)*0.35+(motherSeduced?12:0)+h.s[0]*0.12-rv.hostility*0.14+armyBonus),15,98);
  }

  function usurp(g,rivalId,bastardId,useArmy=false){
    if(g.end||g.event)return '请先处理当前事件。';
    const w=init(g),rv=rivalOf(g,rivalId);
    if(!rv||rv.status!=='active')return '该族早已在掌控之中。';
    if(protectedZone(g,regionOf(g,rv.region)))return '两家有约，请先前往世家往来解约。';
    const b=rv.bastards.find(x=>x.id===bastardId);
    if(!b||b.ascended||b.death!=null)return '未找到可推上位的私生子。';
    if(rv.bastards.some(q=>q!==b&&q.regency))return '府中已有摄政继承人。';
    if(b.regency){
      if(!grown(g,b))return '族老摄政至年满十八。';
      return install(g,rv,b);
    }
    if(b.clout<50)return b.name+'在敌族中支持度不足 50，请先「暗中造势」或「离间嫡嗣」。';
    if(useArmy&&freeSoldiers(g)<120)return '私兵护驾夺位至少需有机动兵力 120 名私兵。';
    const cost=75;
    if(g.money<cost)return '买通族老与安排夺位需 '+cost+' 两。';
    g.money-=cost;
    const odds=usurpOdds(g,rv,b,useArmy);
    if(useArmy&&!g.court)w.risk=clamp(w.risk+10,0,100);
    if(random(g,1,100)<=odds){
      if(!grown(g,b)){
        b.regency=true;rv.headName='族老摄政';rv.tribute=0;syncKin(g);
        log(g,'宗族',b.name+'受拥立','未满十八，由族老摄政，成年前无贡银。');
        return '拥立成功，族老摄政至十八岁，暂不进贡。';
      }
      return install(g,rv,b);
    }
    b.clout=clamp(b.clout-20,10,100);
    rv.hostility=clamp(rv.hostility+16,0,100);
    if(!g.court)w.risk=clamp(w.risk+8,0,100);
    g.fame=Math.max(0,g.fame-4);
    log(g,'宗族','夺位受挫','扶持'+b.name+'掌权'+rv.title+'失手，遭原嫡嗣反扑，支持度 -20，敌意 +16，家声 -4。');
    return '夺位失手，风波暂起（支持度 -20，敌意 +16），重整旗鼓后可再谋。';
  }

  function install(g,rv,b){
    b.regency=false;b.ascended=true;
    rv.status='puppet';rv.headName=rv.puppetName=b.name;
    rv.hostility=0;rv.tribute=26+Math.round(rv.power*.35);syncKin(g);
    const reg=regionOf(g,rv.region);
    if(reg)share(reg,'player',Math.max(0,72-reg.player));
    g.fame+=16;
    log(g,'宗族',b.name+'亲政',rv.title+'归附，每季贡银 '+rv.tribute+' 两，家声 +16。');
    return b.name+'亲政，每季贡银 '+rv.tribute+' 两。';
  }
  function releaseRegent(g,id,kid){
    const rv=rivalOf(g,id),b=rv?.bastards.find(q=>q.id===kid);
    if(g.event||g.end||!b?.regency||!grown(g,b))return '尚未成年。';
    b.regency=false;b.independent=true;rv.status='independent';rv.headName=b.name;g.fame+=20;syncKin(g);
    log(g,'宗族',b.name+'自立门户','两家平等往来，不收贡银，家声 +20。');
    return '尊其自立，家声 +20。';
  }
  function claimBastard(g,rivalId,bastardId){
    if(g.end||g.event)return '请先处理当前事件。';
    const rv=rivalOf(g,rivalId);
    if(!rv)return '未找到该家族。';
    const b=rv.bastards.find(x=>x.id===bastardId);
    if(!b)return '未找到该私生子。';
    if(b.claimed)return b.name+'已认祖归宗入谱。';
    if(b.death!=null)return '此人已故。';
    const parent=byId(g,b.parentId);
    if(!parent)return '找不到本族血亲。';
    const givenPart=b.name.slice(rv.surname.length);
    const p={id:g.next++,name:b.name,kin:true,sex:b.sex,parents:[parent.id],gen:parent.gen+1,
      born:b.bornT,bornDay:0,surnameLen:rv.surname.length,life:b.life,death:null,rank:[0,0],fails:[0,0],
      mate:0,pref:b.s[0]>=b.s[1]?0:1,adopt:false,traits:b.traits||parent.traits.slice(),apt:b.apt||parent.apt.slice()};
    if(parent.side)p.side=parent.side;
    let full=g.house+givenPart;
    if(!alive(g).some(q=>q.name===full)){p.name=full;p.surnameLen=g.house.length;}
    p.born=b.bornT;p.face=b.face;
    p.s=b.s.slice();
    p.genes=b.genes.map(x=>({...x}));
    p.bastard=true;
    delete p._geneUpgrades;
    g.people.push(p);
    if(typeof Houses!=='undefined')Houses.initPerson(g,p);
    b.claimed=true;b.personId=p.id;
    if(b.regency){b.regency=false;b.clout=0;rv.headName=rv.heirName;}
    syncKin(g);
    log(g,'宗族','私生子认祖归宗',rv.title+'暗脉所出之子'+b.name+'改回'+g.house+'姓，更名'+p.name+'正式录入'+g.house+'氏族谱！');
    return p.name+'已认祖归宗，可切换至「宗族世系」查看圆形头像并亲自培养！';
  }

  function annexRival(g,rivalId){
    if(g.end||g.event)return '请先处理当前事件。';
    const rv=rivalOf(g,rivalId);
    if(!rv||rv.status!=='puppet')return '需先推私生子上位掌控该族。';
    const cost=g.court?0:100;
    if(g.money<cost)return '整合该族产业需 '+cost+' 两。';
    g.money-=cost;
    const windfall=180+rv.power*2;
    g.money+=windfall;
    g.fame+=12;
    rv.status='annexed';rv.tribute=0;
    const reg=regionOf(g,rv.region);
    if(reg)share(reg,'player',100);
    log(g,'家业','吞并'+rv.title,'在暗脉家主'+rv.puppetName+'配合下，彻底并吞'+rv.title+'田产商号，净得家银 '+(windfall-cost)+' 两，家声 +12，'+regionName(rv.region)+'全境归心！');
    return '已彻底吞并'+rv.title+'！净获 '+(windfall-cost)+' 两，家声 +12！';
  }

  const COAST_PORTS=new Set(['suzhou','zhejiang','fujian','guangdong','shandong']);

  // ===== 《大明两京十三省舆图》精细古风中国明朝版图 + 地标 + 三图层视角 + 缩放交互 =====
  function renderSvgMap(g,selectedId){
    const w=init(g),v=viewOf(g),lens=v.lens||'realm';
    const rMap=new Map(w.regions.map(r=>[r.id,r]));
    const polygons=[],markers=[];

    for(const def of REGIONS){
      const reg=rMap.get(def.id);
      const rv=reg.rivalId?rivalOf(g,reg.rivalId):null;
      const isPlayer=reg.player>=50;
      const isPuppet=rv&&rv.status==='puppet';
      const isRival=!isPlayer&&rv&&rv.status==='active'&&reg.rivalCtrl>=50;
      const sel=def.id===selectedId;
      const isPort=COAST_PORTS.has(def.id);

      // 按当前图层（势力版图 / 海贸商路 / 军防风险）动态着色
      let fill='#efe4c6',fillOp=0.84,stroke='#9b845b',sw=1.15;
      if(lens==='trade'){
        if(isPort){fill=isPlayer?'#215d55':'#c2852d';fillOp=isPlayer?0.36:0.28;stroke=isPlayer?'#1a4f47':'#9b6318';sw=1.8;}
        else if(def.id==='jiangxi'||def.id==='yingtian'){fill='#4c7d6e';fillOp=0.2;stroke='#6e8b7e';sw=1.2;}
        else{fill='#efe4c6';fillOp=0.72;stroke='#b5a07a';sw=1;}
      }else if(lens==='military'){
        if(reg.garrison>0){fill='#215d55';fillOp=0.35;stroke='#1a4f47';sw=2;}
        else if(isRival){fill='#a93828';fillOp=0.32;stroke='#992b1c';sw=1.8;}
        else if(['liaodong','beizhili','shanxi','shaanxi'].includes(def.id)){fill='#c79f68';fillOp=0.28;stroke='#8e6432';sw=1.4;}
        else{fill='#efe4c6';fillOp=0.74;stroke='#b09a72';sw=1;}
      }else{
        if(isPlayer){
          fill=isPuppet?'#2c6f5e':'#215d55';
          fillOp=0.26+0.34*(reg.player/100);
          stroke=isPuppet?'#c08726':'#1a5048';sw=1.75;
        }else if(isRival){
          fill=rv.color;fillOp=0.24+0.2*(reg.rivalCtrl/100);
          stroke=rv.color;sw=1.45;
        }else if(reg.player>0){
          fill='#4a8274';fillOp=0.14+0.15*(reg.player/50);
          stroke='#6c8c7f';sw=1.2;
        }
      }
      if(sel){stroke='#a83728';sw=2.7;}

      const ownerTxt=isPuppet?'暗脉傀儡('+rv.title+')':isPlayer?g.house+'氏掌控':isRival?rv.title+'盘踞':'朝廷管辖';
      const tipData=`${def.prov}·${def.name}|${ownerTxt}|本族 ${reg.player}%${rv?' · '+rv.surname+'氏 '+reg.rivalCtrl+'%':''}|每季 +${def.income} 两${reg.garrison?' · 驻兵 '+reg.garrison+' 人':''}${isPort?' · 市舶海港':''}`;
      polygons.push(`<path class="wm-prov${sel?' is-sel':''}" data-region="${def.id}" data-tip="${tipData}" d="${def.poly}" fill="${fill}" fill-opacity="${fillOp.toFixed(2)}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`);

      // 城印节点
      const badgeColor=isPlayer?(isPuppet?'#b57e22':'#1e5a51'):isRival?rv.color:'#88724e';
      const badgeTxt=isPlayer?g.house.slice(0,2):isRival?rv.surname:'官';
      const crestSize=badgeTxt.length>1?9.2:11.5;
      const subText=lens==='trade'&&isPort?'市舶港':lens==='military'&&reg.garrison?'驻兵'+reg.garrison:isPuppet?'暗控'+reg.player+'%':isPlayer?'本族'+reg.player+'%':isRival?rv.surname+'氏'+reg.rivalCtrl+'%':reg.player?reg.player+'%':'官府';
      markers.push(`<g class="wm-node${sel?' is-sel':''}" data-region="${def.id}" data-tip="${tipData}" role="button" tabindex="0" aria-label="${def.prov}${def.name}，本族掌控 ${reg.player}%">
        ${sel?`<circle cx="${def.x}" cy="${def.y}" r="18.5" class="wm-sel-ring"/>`:''}
        <circle cx="${def.x}" cy="${def.y}" r="13" fill="#fffdf3" stroke="${badgeColor}" stroke-width="${sel?2.6:1.8}"/>
        <circle cx="${def.x}" cy="${def.y}" r="9.6" fill="${badgeColor}"/>
        <text x="${def.x}" y="${def.y+3.6}" text-anchor="middle" class="wm-crest" style="font-size:${crestSize}px">${badgeTxt}</text>
        <rect x="${def.x-30}" y="${def.y+13.5}" width="60" height="16.5" rx="3" fill="#fcf6e7f0" stroke="${sel?'#a83728':'#c8b38a'}" stroke-width="0.9"/>
        <text x="${def.x}" y="${def.y+25}" text-anchor="middle" class="wm-label">${def.prov==='南直隶'||def.prov==='北直隶'?def.name:def.prov}</text>
        <text x="${def.x}" y="${def.y+37.5}" text-anchor="middle" class="wm-sub">${subText}</text>
        ${reg.garrison>0?`<g transform="translate(${def.x+10},${def.y-18})"><rect x="0" y="0" width="33" height="14" rx="7" fill="#a83728" stroke="#f7e1b5" stroke-width="0.9"/><text x="16.5" y="10.2" text-anchor="middle" class="wm-gar">兵${reg.garrison}</text></g>`:''}
      </g>`);
    }

    // 海贸航线与在航明代福船叠加层
    const voyages=typeof Sea!=='undefined'?Sea.activeVoyages(g):[];
    const seaOpacity=lens==='trade'?0.95:0.46;
    const portXY={fujian:[732,494],suzhou:[760,378],guangdong:[606,568]};
    const seaRoutesSvg=typeof Sea!=='undefined'?Sea.ROUTES.map(r=>{
      const [sx,sy]=portXY[r.port]||[732,494];
      const mx=Math.round((sx+r.x)/2+26),my=Math.round((sy+r.y)/2-14);
      const fleet=voyages.filter(vo=>vo.route===r.id),hasFleet=fleet.length>0;
      const left=hasFleet?Math.min(...fleet.map(vo=>vo.dueDay-Ming.stamp(g))):0;
      return `<g class="wm-searoute" opacity="${hasFleet?1:seaOpacity}">
        <path d="M${sx},${sy} Q${mx},${my} ${r.x},${r.y}" fill="none" stroke="${hasFleet?'#b63726':'#2d6c6d'}" stroke-width="${hasFleet?2.6:1.4}" stroke-dasharray="5 4"/>
        <circle cx="${r.x}" cy="${r.y}" r="${hasFleet?4.5:3.2}" fill="${hasFleet?'#b63726':'#2d6c6d'}" stroke="#fff8e3" stroke-width="1"/>
        <text x="${r.x}" y="${r.y+13}" text-anchor="middle" class="wm-port-lbl">${r.name.split(' · ')[0]}${hasFleet?' · '+left+'天':''}</text>
        ${hasFleet?`<g transform="translate(${mx-11},${my-13})"><path d="M2,11 L20,11 L17,15 L5,15 Z" fill="#7c4724"/><path d="M11,1 L11,11 M11,2 L19,8 L11,9 Z M10,4 L4,9 L10,10 Z" fill="#fff3d2" stroke="#8a4b22" stroke-width="0.9"/></g>`:''}
      </g>`;
    }).join(''):'';

    const ctrlN=controlledRegions(g).length;
    const zoom=clamp(v.zoom||1,1,3);
    const camStyle=`width:${Math.round(zoom*100)}%`;

    return `<div class="wm-wrap">
      <div class="wm-toolbar">
        <select id="wm-select" aria-label="按名称选择省镇">${REGIONS.map(d=>`<option value="${d.id}" ${d.id===selectedId?'selected':''}>${d.prov} · ${d.name}</option>`).join('')}</select>
        <div class="wm-lenses" role="group" aria-label="舆图图层">
          ${[['realm','势力版图'],['trade','海贸商路'],['military','军防风险']].map(([k,lbl])=>`<button type="button" data-act="world:lens:${k}" class="${lens===k?'on':''}">${lbl}</button>`).join('')}
        </div>
        <div class="wm-cam">
          <button type="button" data-act="world:cam:all" class="${zoom===1?'on':''}">全景</button>
          <button type="button" data-act="world:cam:jiangnan">江南</button>
          <button type="button" data-act="world:cam:north">京畿</button>
          <button type="button" data-act="world:cam:sea">海疆</button>
          <span class="wm-zoom-grp">
            <button type="button" data-act="world:zoom:-" aria-label="缩小地图"${zoom<=1?' disabled':''}>−</button>
            <b>${Math.round(zoom*100)}%</b>
            <button type="button" data-act="world:zoom:+" aria-label="放大地图"${zoom>=3?' disabled':''}>＋</button>
          </span>
        </div>
      </div>
      <div class="wm-viewport" id="wm-viewport">
       <div class="wm-stage" style="${camStyle}">
        <svg class="wm-svg" viewBox="0 0 960 660" role="img" aria-label="大明两京十三省势力范围舆图">
          <defs>
            <linearGradient id="mingPaper" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f7efda"/><stop offset="55%" stop-color="#eee2c3"/><stop offset="100%" stop-color="#e3d2ab"/>
            </linearGradient>
            <linearGradient id="mingSea" x1="0" y1="0" x2="1" y2="0.6">
              <stop offset="0%" stop-color="#cde0d9" stop-opacity="0.52"/><stop offset="100%" stop-color="#90b4ad" stop-opacity="0.78"/>
            </linearGradient>
            <pattern id="seaWaves" width="34" height="16" patternUnits="userSpaceOnUse">
              <path d="M0,11 Q8.5,5 17,11 T34,11" fill="none" stroke="#5d8c87" stroke-width="0.75" stroke-opacity="0.34"/>
            </pattern>
            <filter id="landShadow" x="-4%" y="-4%" width="108%" height="108%">
              <feDropShadow dx="2" dy="3" stdDeviation="3" flood-color="#5d4822" flood-opacity="0.22"/>
            </filter>
          </defs>

          <!-- 古宣纸底与四海波涛 -->
          <rect x="0" y="0" width="960" height="660" fill="url(#mingPaper)"/>
          <!-- 四海海域 -->
          <path d="M846,162 C832,176 822,184 816,188 L786,192 L762,226 L746,216 L750,188 L722,184 L704,166 L686,198 L688,236 L732,244 L768,248 L758,278 L718,298 L732,334 L762,368 L760,394 L736,404 L764,412 L766,446 L744,468 L730,506 L690,538 L636,568 L576,576 L538,598 L516,586 L494,568 L442,586 L442,660 L960,660 L960,120 L846,162 Z" fill="url(#mingSea)"/>
          <path d="M846,162 C832,176 822,184 816,188 L786,192 L762,226 L746,216 L750,188 L722,184 L704,166 L686,198 L688,236 L732,244 L768,248 L758,278 L718,298 L732,334 L762,368 L760,394 L736,404 L764,412 L766,446 L744,468 L730,506 L690,538 L636,568 L576,576 L538,598 L516,586 L494,568 L442,586 L442,660 L960,660 L960,120 L846,162 Z" fill="url(#seaWaves)"/>
          <!-- 航海罗盘方位线（古海图质感） -->
          <g stroke="#4f7e7b" stroke-opacity="0.16" stroke-width="0.9" stroke-dasharray="3 5">
            <line x1="762" y1="374" x2="950" y2="335"/><line x1="762" y1="374" x2="940" y2="510"/>
            <line x1="732" y1="494" x2="935" y2="480"/><line x1="606" y1="568" x2="720" y2="655"/>
          </g>

          <!-- 琼州（海南岛）与东番（台湾岛）及舟山/澎湖列岛点缀 -->
          <path d="M510,612 Q528,607 544,612 Q555,624 540,643 Q524,648 510,641 Q498,628 510,612 Z" fill="#ebe0c2" stroke="#8a744e" stroke-width="1.25"/>
          <text x="526" y="631" text-anchor="middle" class="wm-island">琼州</text>
          <path d="M768,494 Q783,505 777,542 Q766,558 758,554 Q748,532 756,506 Z" fill="#ebe0c2" stroke="#8a744e" stroke-width="1.25"/>
          <text x="767" y="528" text-anchor="middle" class="wm-island">东番</text>
          <circle cx="774" cy="404" r="2.2" fill="#d9cca8" stroke="#8a744e" stroke-width="0.7"/>
          <circle cx="745" cy="524" r="1.8" fill="#d9cca8" stroke="#8a744e" stroke-width="0.7"/>

          <!-- 域外地理与水墨山峦 -->
          <g fill="#c5b898" fill-opacity="0.34" stroke="#9e8c6a" stroke-opacity="0.46" stroke-width="1">
            <path d="M56,274 Q84,228 112,262 Q144,218 176,266 Q196,242 216,274 Z"/>
            <path d="M48,448 Q82,396 116,436 Q152,394 188,448 Z"/>
            <path d="M236,112 Q272,72 308,104 Q346,68 386,108 Q414,88 438,112 Z"/>
            <path d="M848,74 Q874,48 902,72 Q924,54 944,78 Z"/>
          </g>
          <g class="wm-outside">
            <text x="278" y="138">漠北 · 鞑靼</text>
            <text x="98" y="176">瓦剌 · 西域</text>
            <text x="858" y="96">建州女真</text>
            <text x="886" y="218">朝鲜</text>
            <text x="88" y="384">吐蕃 · 乌思藏</text>
            <text x="394" y="622">安 南</text>
            <text x="712" y="217" class="wm-water">渤海</text>
            <text x="826" y="308" class="wm-water">黄 海</text>
            <text x="854" y="426" class="wm-water">东 海</text>
            <text x="698" y="622" class="wm-water">南 海</text>
          </g>

          <!-- 明代两京十三省版图多边形层（带宣纸阴影） -->
          <g class="wm-provinces" filter="url(#landShadow)">${polygons.join('')}</g>

          <!-- 境内青绿水墨山脉皴法（泰山、太行、秦岭、峨眉、武夷、南岭、横断山） -->
          <g fill="#a39879" fill-opacity="0.22" stroke="#7d6e50" stroke-opacity="0.52" stroke-width="1.15" stroke-linejoin="round">
            <!-- 秦岭 -->
            <path d="M294,322 Q320,300 346,320 Q374,296 404,318 Q432,300 462,322"/>
            <!-- 太行山 -->
            <path d="M578,194 Q564,212 576,228 Q562,246 572,266"/>
            <!-- 泰山 -->
            <path d="M668,266 L678,252 L688,266 M680,266 L692,248 L704,266"/>
            <!-- 蜀山峨眉 -->
            <path d="M236,392 L252,368 L268,392 M258,426 L276,400 L294,426 M378,364 L394,346 L410,364"/>
            <!-- 横断雪山（云南） -->
            <path d="M204,516 L222,486 L240,516 M226,538 L244,508 L262,538 M342,542 L358,522 L374,542"/>
            <!-- 武夷山 -->
            <path d="M668,466 Q680,482 666,498 Q678,512 666,526"/>
            <!-- 南岭 -->
            <path d="M466,506 Q498,492 530,506 Q562,492 594,506"/>
          </g>

          <!-- 六大水系与支流（黄河+渭水汾水、长江+汉水湘江赣江岷江、大运河、珠江） -->
          <g fill="none" stroke-linecap="round">
            <!-- 黄河干流及支流 -->
            <path d="M168,256 C228,264 282,254 316,226 C348,196 382,174 428,176 C462,178 482,196 480,236 C478,274 476,294 494,302 C538,312 588,298 634,306 C672,312 702,324 726,334" stroke="#9e8249" stroke-width="6" stroke-opacity="0.3"/>
            <path d="M168,256 C228,264 282,254 316,226 C348,196 382,174 428,176 C462,178 482,196 480,236 C478,274 476,294 494,302 C538,312 588,298 634,306 C672,312 702,324 726,334" stroke="#8a692d" stroke-width="2.1" stroke-opacity="0.8"/>
            <path d="M312,286 Q396,294 476,292 M524,204 Q518,248 484,288" stroke="#8a692d" stroke-width="1.2" stroke-opacity="0.52"/>
            <!-- 长江干流及支流 -->
            <path d="M198,426 C256,438 308,442 362,418 C416,396 456,398 506,416 C552,428 594,406 640,382 C682,362 720,362 762,374" stroke="#5d9398" stroke-width="7.5" stroke-opacity="0.3"/>
            <path d="M198,426 C256,438 308,442 362,418 C416,396 456,398 506,416 C552,428 594,406 640,382 C682,362 720,362 762,374" stroke="#36717a" stroke-width="2.4" stroke-opacity="0.82"/>
            <path d="M314,362 Q334,394 358,416 M452,362 Q498,382 528,412 M508,488 Q514,462 518,438 M624,498 Q628,462 630,428" stroke="#457f86" stroke-width="1.2" stroke-opacity="0.55"/>
            <!-- 京杭大运河 -->
            <path d="M642,198 C652,232 658,262 664,296 C676,332 702,354 728,378 C734,398 730,416 722,430" stroke="#3c7c76" stroke-width="2.2" stroke-dasharray="6 3" stroke-opacity="0.78"/>
            <!-- 珠江 -->
            <path d="M446,536 C504,548 564,544 624,558 M562,506 Q576,530 590,548" stroke="#468086" stroke-width="2" stroke-opacity="0.7"/>
          </g>

          <!-- 三大湖泊 + 洱海 -->
          <ellipse cx="516" cy="436" rx="14" ry="9" fill="#7aaab0" fill-opacity="0.6" stroke="#487c82" stroke-width="1"/>
          <ellipse cx="628" cy="422" rx="10.5" ry="14" fill="#7aaab0" fill-opacity="0.6" stroke="#487c82" stroke-width="1"/>
          <circle cx="722" cy="390" r="7.5" fill="#7aaab0" fill-opacity="0.62" stroke="#487c82" stroke-width="1"/>
          <ellipse cx="268" cy="522" rx="4.5" ry="8" fill="#7aaab0" fill-opacity="0.58" stroke="#487c82" stroke-width="0.9"/>

          <!-- 大明万里长城与九边关隘烽火台 -->
          <path d="M158,216 C228,206 286,214 344,214 C394,196 446,188 498,182 C546,170 594,158 646,148 C682,146 704,148 726,120 C768,112 812,118 842,130" fill="none" stroke="#6c3926" stroke-width="${lens==='military'?4.5:3.4}" stroke-dasharray="7 3" stroke-linecap="round" stroke-opacity="0.82"/>
          <path d="M158,216 C228,206 286,214 344,214 C394,196 446,188 498,182 C546,170 594,158 646,148 C682,146 704,148 726,120 C768,112 812,118 842,130" fill="none" stroke="#dfbe83" stroke-width="1.1" stroke-dasharray="3 7"/>
          <!-- 嘉峪关 / 大同 / 山海关 微缩关楼 -->
          <g fill="#7c3e26" stroke="#f7e3ba" stroke-width="0.7">
            <rect x="158" y="207" width="8" height="8" rx="1"/><rect x="556" y="160" width="8" height="8" rx="1"/><rect x="698" y="139" width="9" height="9" rx="1"/>
          </g>
          <text x="438" y="156" class="wm-wall-lbl">明 长 城 · 九 边 防 线</text>

          <!-- 各省微缩古风地标（紫禁城阙、孝陵松阁、雷峰塔、黄鹤楼、蜀道关隘） -->
          <g class="wm-landmarks" opacity="0.86" pointer-events="none">
            <!-- 京师紫禁城金顶重檐 -->
            <g transform="translate(651,173)">
              <rect x="2" y="10" width="16" height="8" fill="#a63628"/>
              <path d="M0,10 L10,4 L20,10 Z M3,6 L10,1 L17,6 Z" fill="#d9a541" stroke="#7d4a18" stroke-width="0.6"/>
            </g>
            <!-- 应天明孝陵城楼 -->
            <g transform="translate(675,326)">
              <rect x="2" y="9" width="14" height="7" fill="#9a3a2c"/>
              <path d="M0,9 L9,3 L18,9 Z" fill="#2b6b5d" stroke="#18433a" stroke-width="0.6"/>
            </g>
            <!-- 杭州西湖宝塔 -->
            <g transform="translate(743,408)">
              <path d="M5,16 L5,4 M2,14 L8,14 M2.5,10.5 L7.5,10.5 M3,7 L7,7" stroke="#78522b" stroke-width="1.5" stroke-linecap="round"/>
              <path d="M5,1 L7,5 L3,5 Z" fill="#b68336"/>
            </g>
            <!-- 湖广黄鹤楼 -->
            <g transform="translate(543,400)">
              <rect x="3" y="9" width="10" height="7" fill="#a4692c"/>
              <path d="M1,9 L8,4 L15,9 Z M3,5 L8,1 L13,5 Z" fill="#d3a048"/>
            </g>
            <!-- 福建月港/广东帆影 -->
            <g transform="translate(722,472)" opacity="0.85">
              <path d="M1,10 L13,10 L11,13 L3,13 Z" fill="#7c4724"/>
              <path d="M7,2 L7,10 M7,2 L12,8 L7,9 Z" fill="#fff3d2" stroke="#7c4724" stroke-width="0.7"/>
            </g>
          </g>

          <!-- 明代海贸航线与在航福船 -->
          <g>${seaRoutesSvg}</g>

          <!-- 省镇城印与驻兵节点 -->
          <g>${markers.join('')}</g>

          <!-- 古地图外回纹画框 -->
          <rect x="4" y="4" width="952" height="652" rx="4" fill="none" stroke="#a68a58" stroke-width="2" pointer-events="none"/>
          <rect x="9" y="9" width="942" height="642" rx="2" fill="none" stroke="#c9b182" stroke-width="0.9" stroke-dasharray="10 4" pointer-events="none"/>

          <!-- 古地图图题与大明朱印 -->
          <g transform="translate(20,18)">
            <rect x="0" y="0" width="242" height="58" rx="5" fill="#fbf5e4f4" stroke="#bfa474" stroke-width="1.3"/>
            <rect x="4" y="4" width="234" height="50" rx="3" fill="none" stroke="#d5c095" stroke-width="0.8"/>
            <text x="14" y="25" class="wm-title">大明两京十三省舆图</text>
            <text x="14" y="45" class="wm-subtitle">${g.house}氏疆域 · 已控 ${ctrlN}/${REGIONS.length} 省镇</text>
            <rect x="208" y="10" width="22" height="38" rx="2" fill="#a83728"/>
            <text x="219" y="26" text-anchor="middle" class="wm-seal">大</text>
            <text x="219" y="42" text-anchor="middle" class="wm-seal">明</text>
          </g>

          <!-- 坤舆方位标 -->
          <g transform="translate(914,48)" opacity="0.86">
            <circle cx="0" cy="0" r="20" fill="#fbf5e4e0" stroke="#b39869" stroke-width="1.1"/>
            <circle cx="0" cy="0" r="15" fill="none" stroke="#ccb78e" stroke-width="0.7" stroke-dasharray="2 2"/>
            <path d="M0,-15 L4.5,0 L0,15 L-4.5,0 Z" fill="#215d55"/>
            <path d="M0,-15 L4.5,0 L-4.5,0 Z" fill="#a83728"/>
            <text x="0" y="-23" text-anchor="middle" class="wm-compass">北</text>
          </g>
        </svg>
       </div>
       <div class="wm-hover-tip" id="wm-hover-tip" hidden></div>
      </div>
      <div class="wm-legend">
        <span><i style="background:#215d55"></i>${g.house}氏掌控</span>
        <span><i style="background:#b57e22"></i>暗脉傀儡</span>
        <span><i style="background:#b03b2a"></i>敌对世家</span>
        <span><i style="background:#9e8860"></i>官府直辖</span>
        <span><i class="wm-leg-wall"></i>明长城九边</span>
        <span class="wm-tip-inline">${zoom>1?'可拖拽平移查看各省地标，点击版图经略':'悬停查看详情 · 点击省镇经略 · 支持缩放与图层切换'}</span>
      </div>
    </div>`;
  }

  // ===== 舆图纯板块：大明疆域 + 私兵与朝廷风险 =====
  function mapPanel(g,ctx){
    const w=init(g),v=viewOf(g);
    const {btn,icon}=ctx;
    const risk=riskStage(w.risk),rd=riskDelta(g),cap=maxSoldiers(g),safe=safeSoldiers(g),free=freeSoldiers(g);
    const reg=regionOf(g,v.region)||w.regions[6];
    const def=regionDef(reg.id);
    const rv=reg.rivalId?rivalOf(g,reg.rivalId):null;
    const expandCost=32+Math.floor(reg.player*0.35);
    const isCtrl=reg.player>=50;
    const ctrlCount=controlledRegions(g).length;

    const summary=`<div class="wm-kpi">
      <div><span>掌控省镇</span><b>${ctrlCount} / ${REGIONS.length} 省镇</b><small>每季地盘贡银 +${income(g)} 两</small></div>
      <div><span>家族私兵</span><b>${w.soldiers} / ${cap} 人</b><small>机动 ${free} · 护航 ${escorts(g)} · 辽东随军 ${expedition(g)-patrol(g)}${patrol(g)?' · 海防 '+patrol(g):''} · 操练 ${w.training} · 军饷 −${upkeep(g)} 两/季</small></div>
      <div class="wm-risk-${risk.cls}"><span>朝廷风险度</span><b>${w.risk} / 100 · ${risk.label}</b><small>${g.court?'皇室禁军无猜忌':'每季变化 '+sign(rd)+' · 容忍 '+safe+' 人'}</small></div>
      <div><span>大明声势</span><b>${puppets(g).length} 傀儡 / ${w.rivals.filter(r=>r.status==='annexed').length} 吞并</b><small>${btn('clanSub:intrigue','前往「族谱·世家往来」 →','plainLink wm-jump-link')}</small></div>
    </div>`;

    const regionCard=`<section class="wm-card wm-region-box${v.drawer?' wm-drawer':''}">
      ${v.drawer?btn('world:fold','收起省镇 ×','wm-fold'):''}
      <div class="wm-card-head">
        <div><h3>${def.prov} · ${def.name} <small>${def.alias}</small></h3>
          <span class="wm-pill ${isCtrl?'is-mine':rv&&rv.status==='active'?'is-enemy':''}">${rv&&rv.status==='puppet'?'暗脉掌控 · '+rv.title:isCtrl?g.house+'氏掌控':rv&&rv.status==='active'?rv.title+'盘踞':'朝廷管辖'}</span>
        </div>
        <div class="wm-head-links">
          ${g.economy&&reg.id==='jiangxi'?btn('biz:source:porcelain',(isCtrl?'青花进价已减':'掌控可降青花进价')+' · 查看行市 →','plainLink'):''}
          ${COAST_PORTS.has(reg.id)?btn('shopSub:sea','出海贸易 →','plainLink'):''}
          ${rv&&rv.status==='active'?btn('world:jumpRival:'+rv.id,'去「族谱·暗谋」策反'+rv.title+' →','plainLink'):''}
        </div>
      </div>
      ${g.economy&&['suzhou','fujian','guangdong'].includes(reg.id)?'<p>本地影响过半（含 50%），'+({suzhou:'长崎',fujian:'琉球与吕宋',guangdong:'满剌加'})[reg.id]+'航线回款提高 20%，海禁风险减半。</p>':''}
      <div class="wm-bars">
        <div><span>${g.house}氏影响力 <b>${reg.player}%</b></span><i class="wm-bar"><b style="width:${reg.player}%;background:#215d55"></b></i></div>
        ${rv?`<div><span>${rv.title}影响力 <b>${reg.rivalCtrl}%</b></span><i class="wm-bar"><b style="width:${reg.rivalCtrl}%;background:${rv.color}"></b></i></div>`:''}
      </div>
      <p class="wm-perk">未归属 ${100-reg.player-reg.rivalCtrl}%${protectedZone(g,reg)?' · 两家有约，暂不争地。':''}</p>
      <p class="wm-perk"><b>掌控收益${isCtrl?'':'（还差 '+(50-reg.player)+'%）'}</b>：每季地盘进账 +${def.income} 两 · ${def.bonusText}${isCtrl?' <strong class="wm-active-tag">已生效</strong>':'（未掌控）'}</p>
      <div class="wm-actions">
        ${btn('world:expand:'+reg.id,'商脉经略（'+expandCost+'两）','solid',protectedZone(g,reg)||reg.actAt===g.t||reg.player>=100||g.money<expandCost?'disabled':'')}
        ${btn('world:force:'+reg.id,'私兵震慑（28两 · 风险+5）','redBtn',protectedZone(g,reg)||reg.actAt===g.t||reg.player>=100||freeSoldiers(g)<50||g.money<28?'disabled':'')}
      </div>
      <div class="wm-garrison">
        <span>当地驻防私兵：<b>${reg.garrison} 人</b>（机动可用 ${free} 人，驻兵每季自动稳固势力）</span>
        <div class="wm-mini-btns">
          ${btn('world:station:'+reg.id+':50','增派 50','light',free<=0?'disabled':'')}
          ${btn('world:station:'+reg.id+':-50','撤回 50','light',reg.garrison<=0?'disabled':'')}
        </div>
      </div>
    </section>`;

    const bribeCost=30+Math.floor(w.risk*0.75);
    const armyCard=`<section class="wm-card wm-army-box">
      <div class="wm-card-head"><h3>${icon('shield',20)}私兵与风险管控</h3><span class="wm-pill wm-pill-${risk.cls}">${risk.label} · 风险 ${w.risk}</span></div>
      <div class="wm-risk-meter">
        <div class="wm-risk-track"><i style="width:${w.risk}%"></i><span style="left:30%">30</span><span style="left:60%">60</span><span style="left:85%">85</span></div>
        <small>${risk.desc}</small>
      </div>
      <div class="wm-army-grid">
        ${btn('world:recruit:30','招募 30 私兵<small>36 两 · 涨风险</small>','solid',w.soldiers>=cap||g.money<36?'disabled':'')}
        ${btn('world:recruit:100','招募 100 私兵<small>120 两 · 大涨风险</small>','solid',w.soldiers>=cap||g.money<120?'disabled':'')}
        ${btn('world:dismiss:30','遣散 30 私兵<small>降风险 −3</small>','light',free<=0?'disabled':'')}
        ${btn('world:dismiss:100','遣散 100 私兵<small>降风险 −10</small>','light',free<=0?'disabled':'')}
        ${btn('world:drill:0','督练私兵<small>24 两 · 操练提升</small>','light',freeSoldiers(g)<20||w.drillAt===g.t||g.money<24?'disabled':'')}
        ${btn('world:appease:0','打点厂卫<small>'+bribeCost+' 两 · 降风险</small>','light',w.risk<=0||w.bribeAt===g.t||g.money<bribeCost?'disabled':'')}
        ${btn('world:donate:0',freeSoldiers(g)>=50?'献兵 50 报效<small>家声+6 · 风险−24</small>':'捐饷 70 两报效<small>家声+4 · 风险−16</small>','light',w.donateAt===g.t||(freeSoldiers(g)<50&&g.money<70)?'disabled':'')}
      </div>
      <p class="muted wm-army-note">私兵每季耗银 0.16 两/人，可助武试晋升（至多 +12%）、震慑夺地、协助私生子夺位。超过朝廷容忍上限（当前 ${safe} 人）将按季累积风险，达 60 以上易触发锦衣暗访与诏狱风波。</p>
    </section>`;

    return `<div class="wm-panel">${summary}${renderSvgMap(g,reg.id)}<div class="wm-two-col">${regionCard}${armyCard}</div></div>`;
  }

  // ===== 世家暗谋板块（归入「族谱 → 世家暗谋」） =====
  function intriguePanel(g,ctx){
    const w=init(g),v=viewOf(g);
    const {btn,portrait}=ctx;
    const adults=alive(g).filter(p=>age(g,p)>=18);
    const agent=pickAgent(g,v.agent);
    if(agent)v.agent=agent.id;
    const rv=rivalOf(g,v.rival)||w.rivals[0];
    const regDef=regionDef(rv.region);

    const rivalPicker=`<div class="wm-rival-tabs">${w.rivals.map(r=>{
      const d=regionDef(r.region);
      const tag=r.status==='puppet'?'暗脉傀儡':r.status==='annexed'?'已吞并':'敌意 '+r.hostility;
      const ready=r.status==='active'&&r.bastards.some(b=>canRule(g,b));
      return btn('world:rival:'+r.id,`<b>${r.title}${ready?' <em class="wm-dot"></em>':''}</b><small>${d?d.prov:''} · ${tag}</small>`,r.id===rv.id?'on':'');
    }).join('')}</div>`;

    const agentPicker=adults.length?`<div class="wm-agent-bar">
      <div class="wm-agent-who">${portrait(agent)}<div><b>执行暗谋族人</b><small>长相 ${agent.s[4]} · 人缘 ${agent.s[5]} · 智慧 ${agent.s[0]}${geneTier(agent,'beauty')?' · '+geneInfo(agent.genes.find(x=>x.id==='beauty')).name:''}</small></div></div>
      <label>切换族人<select id="wm-agent-select" aria-label="选择执行勾引的成年族人">${adults.map(p=>`<option value="${p.id}" ${p.id===agent.id?'selected':''}>${p.name}（${p.sex?'女':'男'} · ${age(g,p)}岁 · 容${p.s[4]}/缘${p.s[5]}）</option>`).join('')}</select></label>
    </div>`:`<div class="hint">当前暂无成年族人，需满十八岁方可开展世家暗谋。</div>`;

    const statusDesc=rv.status==='independent'?'<p class="wm-victory-note">'+rv.headName+'自立门户，两家互不纳贡。</p>':rv.status==='annexed'
      ?`<p class="wm-victory-note">该族已被我族彻底吞并，${regDef.prov}·${regDef.name}尽入版图。</p>`
      :rv.status==='puppet'
      ?`<div class="wm-puppet-box"><p><b>暗脉执掌</b>：私生子 <strong>${rv.puppetName}</strong> 已登上${rv.title}家主之位！每季秘密进贡 <b>${rv.tribute} 两</b>。</p>
        ${btn('world:annex:'+rv.id,'彻底吞并'+rv.title+'（'+(g.court?'免费':'100两')+' · 获产业银）','redBtn',!g.court&&g.money<100?'disabled':'')}</div>`
      :`<div class="wm-rival-meta">
          <span>现任家主：<b>${rv.headName}</b></span>
          <span>原定嫡嗣：<b>${rv.heirName}</b>（稳固度 <b>${rv.heirStrength}%</b>）</span>
          <span>敌对戒心：<b>${rv.hostility}/100</b></span>
          <span>盘踞省镇：<b>${regDef.prov} · ${regDef.name}</b></span>
        </div>`;

    const targets=rv.ladies.filter(L=>availableTarget(rv,L)).sort((a,b)=>{
      if(!agent)return 0;
      return (a.sex!==agent.sex?0:1)-(b.sex!==agent.sex?0:1);
    });

    const ladyCards=rv.status==='active'?`<h4 class="wm-subhead">敌族女眷与内应勾引 <small>倾心度达 100 即勾引到手，随后可「暗结珠胎」诞下携带双亲血脉的私生子</small></h4>
      <div class="wm-ladies">${targets.map(L=>{
        const fakeP={sex:L.sex,face:L.face,born:g.t-L.age*4,bornDay:0,rank:[0,0],id:0};
        const genesHtml=(L.genes||[]).map(x=>{const gi=geneInfo(x);return `<span class="gene-tag tier-${gi.tier}" title="${gi.desc}">${gi.name}</span>`;}).join('');
        const sameSex=agent&&agent.sex===L.sex;
        const odds=agent?seduceOdds(g,rv,L,agent):0;
        const actBtn=L.pregnant
          ?`<span class="wm-preg-tag">两府待产 · 余 ${Math.max(1,L.pregnant.dueT-g.t)} 季诞子</span>`
          :L.seduced
          ?btn('world:tryst:'+rv.id+':'+L.id,'暗结珠胎（22两）','redBtn',!agent||sameSex||g.money<22||rv.bastards.length>=2?'disabled':'')
          :btn('world:seduce:'+rv.id+':'+L.id,'勾引暗会（18两 · '+odds+'%）','solid',!agent||sameSex||L.seduceAt===g.t||g.money<18?'disabled':'');
        return `<article class="wm-lady${L.seduced?' is-seduced':''}">
          <div class="wm-lady-top">${portrait(fakeP)}
            <div class="flex">
              <div class="wm-lady-name"><strong>${L.name}</strong><span class="mark">${L.role}</span>${L.seduced?'<span class="wm-sed-pill">已到手</span>':''}</div>
              <small>${L.age} 岁 · 容貌 ${L.s[4]} · 智慧 ${L.s[0]}</small>
              ${genesHtml?`<div class="wm-genes">${genesHtml}</div>`:''}
            </div>
          </div>
          <div class="wm-aff"><span>倾心度 <b>${L.affection}/100</b></span><i class="wm-bar"><b style="width:${L.affection}%;background:#b84b58"></b></i></div>
          <div class="wm-lady-act">${sameSex?'<small class="muted">请切换异性成年族人执行</small>':actBtn}</div>
        </article>`;
      }).join('')}</div>`:'';

    const bastardCards=`<h4 class="wm-subhead">暗脉私生子与推上位谋划 <small>支持度满 50 可拥立，未满十八由族老摄政，不收贡银。归宗可结束摄政。</small></h4>
      ${rv.bastards.length?`<div class="wm-bastards">${rv.bastards.map(b=>{
        const bAge=Math.max(0,Math.floor((g.t-b.bornT)/4));
        const parent=byId(g,b.parentId),adult=grown(g,b);
        const genesHtml=(b.genes||[]).map(x=>{const gi=geneInfo(x);return `<span class="gene-tag tier-${gi.tier}" title="${gi.desc}">${gi.name}（${chinese(gi.chain)}代）</span>`;}).join('');
        const uOdds=usurpOdds(g,rv,b,false),fOdds=usurpOdds(g,rv,b,true);
        return `<article class="wm-bastard${b.ascended?' is-ascended':''}">
          <div class="wm-b-head">
            <div><strong>${b.name}</strong> <span class="mark">${b.death!=null?'已故':b.independent?'自立':b.ascended?'已登家主位':b.regency?'族老摄政':b.claimed?'本族抚养':'潜伏敌府'}</span>${b.claimed?' <span class="mark">已入本谱</span>':''}</div>
            <small>${bAge} 岁 · 生母 ${b.motherName} · 生父 ${b.fatherName} · 本族血亲 ${parent?.name||'先人'}</small>
          </div>
          ${genesHtml?`<div class="wm-genes">${genesHtml}</div>`:'<small class="muted">无显性血脉特质</small>'}
          ${b.death!=null?'':b.regency?`<div class="wm-b-actions">${adult?btn('world:usurp:'+rv.id+':'+b.id,'亲政收贡','solid')+btn('world:release:'+rv.id+':'+b.id,'尊其自立 · 家声 +20','light'):'成年后方可亲政'}${!b.claimed?btn('world:claim:'+rv.id+':'+b.id,'归宗并放弃摄政','light'):''}</div>`:!b.ascended&&rv.status==='active'?`
          <div class="wm-aff"><span>敌族支持度 <b>${b.clout}/100</b>（原嫡嗣稳固 ${rv.heirStrength}%）</span><i class="wm-bar"><b style="width:${b.clout}%;background:#215d55"></b></i></div>
          <div class="wm-b-actions">
            ${btn('world:boost:'+rv.id+':'+b.id,'暗中造势（32两）','light',b.actAt===g.t||g.money<32?'disabled':'')}
            ${btn('world:sabotage:'+rv.id+':'+b.id,'离间嫡嗣（45两 · 风险+4）','light',b.actAt===g.t||g.money<45?'disabled':'')}
            ${btn('world:usurp:'+rv.id+':'+b.id,(adult?'推上位':'拥立摄政')+'（75两 · '+uOdds+'%）','solid',b.clout<50||g.money<75?'disabled':'')}
            ${btn('world:usurpForce:'+rv.id+':'+b.id,'私兵助威上位（'+fOdds+'% · 风险+10）','redBtn',b.clout<50||freeSoldiers(g)<120||g.money<75?'disabled':'')}
            ${!b.claimed?btn('world:claim:'+rv.id+':'+b.id,'认祖归宗入谱','light'):''}
          </div>`:`<div class="wm-b-actions">${!b.claimed?btn('world:claim:'+rv.id+':'+b.id,'同步录入本族族谱','light'):''}</div>`}
        </article>`;
      }).join('')}</div>`:'<p class="muted wm-empty">尚未在'+rv.title+'埋下暗脉子嗣。先将敌族女眷勾引到手，再行「暗结珠胎」即可诞下私生子！</p>'}`;

    return `<div class="wm-panel">${rivalPicker}${agentPicker}
      <section class="wm-card wm-rival-detail">
        <div class="wm-card-head"><h3>${rv.title} · 权谋暗战</h3>${btn('world:jumpMap:'+rv.region,'查看'+regDef.prov+'地图 →','plainLink')}</div>
        ${statusDesc}${ladyCards}${bastardCards}
      </section>
    </div>`;
  }

  function cameraState(g){return viewOf(g);}

  function handle(g,cmd,a,b){
    init(g);
    const v=viewOf(g);
    switch(cmd){
      case 'region':v.region=a;v.drawer=true;return '';
      case 'fold':v.drawer=false;return '';
      case 'lens':v.lens=['realm','trade','military'].includes(a)?a:'realm';return '';
      case 'zoom':v.zoom=clamp(Math.round(((v.zoom||1)+(a==='+'?0.4:-0.4))*10)/10,1,3);v.cam='';return '';
      case 'cam':
        v.position=null;
        if(a==='all'){v.zoom=1;v.cam='all';}
        else{v.zoom=1.7;v.cam=a;}
        return '';
      case 'rival':v.rival=a;return '';
      case 'agent':v.agent=Number(a)||0;return '';
      case 'jumpRival':v.rival=a;return '__GOTO_CLAN_INTRIGUE__';
      case 'jumpMap':v.region=a;return '__GOTO_WORLD_MAP__';
      case 'recruit':return recruit(g,Number(a));
      case 'dismiss':return dismiss(g,Number(a));
      case 'drill':return drill(g);
      case 'appease':return appease(g);
      case 'donate':return donate(g);
      case 'station':return station(g,a,Number(b));
      case 'expand':return expand(g,a,false);
      case 'force':return expand(g,a,true);
      case 'seduce':return seduce(g,a,b,v.agent);
      case 'tryst':return tryst(g,a,b,v.agent);
      case 'boost':return boostBastard(g,a,b,false);
      case 'sabotage':return boostBastard(g,a,b,true);
      case 'usurp':return usurp(g,a,b,false);
      case 'usurpForce':return usurp(g,a,b,true);
      case 'release':return releaseRegent(g,a,b);
      case 'claim':return claimBastard(g,a,b);
      case 'annex':return annexRival(g,a);
      default:return '';
    }
  }

  return {REGIONS,regionName,init,maxSoldiers,safeSoldiers,freeSoldiers,upkeep,income,regionBonus,officeBonus,riskDelta,riskStage,
    share,station,migrate,expecting,syncKin,rebalanceGarrisons,alerts,mapAlerts,intrigueAlerts,afterSeason,riskEvent,applyEvent,mapPanel,intriguePanel,handle,controlledRegions,puppets,cameraState};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.World;
