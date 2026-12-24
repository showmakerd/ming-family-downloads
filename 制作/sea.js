/* 大明远洋海贸模块：海禁私贩→隆庆开关领引、建造福船/沙船/广船、关联田庄商铺配货、私兵护航与四大明代航线。 */
globalThis.Sea = (Ming => {
  'use strict';
  const {clamp,random,date,log,byId,choice,sign}=Ming;

  const SHIPS=[
    {id:'shachuan',name:'江南沙船',cost:85,cargo:1.0,guard:15,desc:'平底吃水浅、造价亲民，宜往返琉球与东洋近海。'},
    {id:'fuchuan',name:'福建福船',cost:165,cargo:1.4,guard:46,desc:'尖底高舷抗风浪，配备火器矢石，抗倭护航主力。'},
    {id:'guangchuan',name:'广式巨舰',cost:290,cargo:2.0,guard:62,desc:'铁力木远洋巨舶，载货极丰，驰骋吕宋与满剌加。'}
  ];

  const CARGOS=[
    {id:'silk',name:'江南湖丝',cost:36,mult:1.25,propIdx:2,desc:'绸缎铺织造或行市购入，长崎偏好湖丝。'},
    {id:'tea',name:'武夷名茶',cost:28,mult:1.12,propIdx:1,desc:'自营茶庄焙制或向码头采购。'},
    {id:'porcelain',name:'景德青花瓷',cost:46,mult:1.42,propIdx:-1,desc:'掌控江西可降低进价，吕宋偏好青花。'}
  ];

  const ROUTES=[
    {id:'ryukyu',name:'琉球 · 那霸港',turns:1,baseProfit:68,danger:14,riskBan:4,port:'fujian',x:836,y:472,desc:'近海朝贡商路，1 季往返，换取硫磺苏木，风险最低。'},
    {id:'nagasaki',name:'东洋 · 长崎平户',turns:1,baseProfit:108,danger:30,riskBan:7,port:'suzhou',x:882,y:362,desc:'湖丝换日本石见银山白银，湖丝溢价高，须防倭寇截船。'},
    {id:'manila',name:'吕宋 · 马尼拉',turns:2,baseProfit:215,danger:34,riskBan:8,port:'fujian',x:796,y:612,desc:'月港直航西班牙大帆船，换美洲佛头银！2 季往返，掌控福建利润 +20%。'},
    {id:'malacca',name:'西洋 · 满剌加',turns:2,baseProfit:260,danger:42,riskBan:9,port:'guangdong',x:642,y:626,desc:'重走郑和航路！带回南洋香料与红夷奇珍，2 季往返，掌控广东利润 +20%。'}
  ];

  const uiState=new WeakMap();
  function viewOf(g){
    let v=uiState.get(g);
    if(!v){v={shipId:0,route:'ryukyu',cargo:'silk',escort:0,direct:false};uiState.set(g,v);}
    return v;
  }

  function init(g){
    if(!g.sea)g.sea={ships:[],voyages:[],completed:0,nextId:1};
    const s=g.sea;
    if(s.ledger==null){
      // 老版只记录顺利返港的总回款，不能将其当作净利。保留旧预计到港日。
      s.legacyGross=s.totalProfit||0;
      s.ledger=[];s.gross=0;s.totalProfit=0;s.repairs=0;
      for(const v of s.voyages){
        v.startDay=v.startT*90;v.dueDay=v.dueT*90;
        v.cost=cargoCost(g,v.cargo);v.estimatedCost=true;
      }
    }
    return s;
  }
  function valid(g){
    if(!g.sea)return true;
    const s=g.sea,n=Number.isSafeInteger;
    if(!Array.isArray(s.ships)||!Array.isArray(s.voyages)||s.ships.length>5||!n(s.nextId))return false;
    if(!s.ships.every(sh=>sh&&shipDef(sh.type)&&n(sh.id)&&typeof sh.name==='string'&&n(sh.trips))||
      new Set(s.ships.map(sh=>sh.id)).size!==s.ships.length)return false;
    if(s.ledger!=null&&(!Array.isArray(s.ledger)||s.ledger.length>8||!s.ledger.every(e=>e&&['name','port'].every(k=>typeof e[k]==='string')&&[e.day,e.gain,e.net,e.cost,e.repair].every(n))||
      ![s.totalProfit,s.gross,s.repairs].every(n)))return false;
    return new Set(s.voyages.map(v=>v.shipId)).size===s.voyages.length&&s.voyages.every(v=>
      v&&s.ships.some(sh=>sh.id===v.shipId&&sh.type===v.shipType)&&routeDef(v.route)&&cargoDef(v.cargo)&&
      [v.escort,v.expected,v.safeOdds].every(n)&&v.escort>=0&&v.escort<=60&&v.safeOdds>=0&&v.safeOdds<=100&&
      (s.ledger==null?n(v.startT)&&n(v.dueT)&&v.dueT>g.t:
        [v.startDay,v.dueDay,v.cost].every(n)&&v.startDay<=Ming.stamp(g)&&v.dueDay>Ming.stamp(g)&&v.cost>=0));
  }
  function nextStop(g,days){
    return Math.min(days,...init(g).voyages.map(v=>(v.boxes&&!v.checked?v.check:v.dueDay)-Ming.stamp(g)).filter(n=>n>0));
  }
  function returnDate(g,d){
    const [year,season]=date(g,Math.floor(d/90));
    return year+season+'第'+(d%90+1)+'日';
  }

  function policy(g){
    const y=date(g)[2];
    if(y>=1567||g.court){
      return {open:true,label:g.court?'天朝开海 · 皇商宝船':'隆庆开关 · 领引下洋',mult:1.15,riskScale:0.15,desc:'朝廷已开月港海禁，领引出海的航线溢价为 1.15 倍，几乎不惹朝廷猜忌。'};
    }
    return {open:false,label:'严海禁期 · 私贩通番',mult:1.35,riskScale:1,desc:'隆庆开关（1567年）前出海属私贩通番，航线溢价为 1.35 倍，但会增加朝廷风险度（掌控福建/广东/苏州港口可减半风险）。'};
  }

  const shipDef=id=>SHIPS.find(x=>x.id===id);
  const cargoDef=id=>CARGOS.find(x=>x.id===id);
  const routeDef=id=>ROUTES.find(x=>x.id===id);

  function buildShip(g,typeId){
    if(g.end||g.event)return '请先处理当前事件。';
    const s=init(g),def=shipDef(typeId);
    if(!def)return '未找到船型。';
    if(s.ships.length>=5)return '船队已达上限（5 艘），可先派出现有海船远航。';
    if(g.money<def.cost)return '家银不足，建造'+def.name+'需 '+def.cost+' 两。';
    g.money-=def.cost;
    if(g.economy)Economy.post(g,'造船',-def.cost,def.name+' · 固定投入');
    const ship={id:s.nextId++,type:def.id,name:def.name+chineseNum(s.ships.length+1)+'号',hp:100,trips:0};
    s.ships.push(ship);
    log(g,'家业','造船下水','耗银 '+def.cost+' 两建成「'+ship.name+'」，停泊江南海港待命出航。');
    return '已建成「'+ship.name+'」！';
  }

  function chineseNum(n){return ['','一','二','三','四','五','六','七','八','九','十'][n]||String(n);}

  function isBusy(s,shipId){return s.voyages.some(v=>v.shipId===shipId);}

  function cargoCost(g,cargoId){
    const c=cargoDef(cargoId);
    const owned=c.propIdx>=0?(g.property[c.propIdx]||0):0;
    return Math.max(12,Math.round(c.cost*(1-Math.min(0.35,owned*0.05))));
  }

  const commander=g=>typeof Houses!=='undefined'?Houses.escort(g):null;
  const guardOptions=g=>commander(g)?[0,20,30,60]:[0,30,60];
  function estimateVoyage(g,ship,routeId,cargoId,escort,officer=escort===20?commander(g):null){
    const sDef=shipDef(ship.type),cDef=cargoDef(cargoId),rDef=routeDef(routeId),pol=policy(g);
    const w=typeof World!=='undefined'?World.init(g):null;
    const ctrlPort=w&&w.regions.some(r=>r.id===rDef.port&&r.player>=50);
    const ctrlJX=w&&w.regions.some(r=>r.id==='jiangxi'&&r.player>=50);
    const ownedProp=cDef.propIdx>=0?(g.property[cDef.propIdx]||0):0;
    const propMult=1+Math.min(0.4,ownedProp*0.08)+(cargoId==='porcelain'&&ctrlJX?0.25:0)+(ctrlPort?0.2:0);
    const profit=Math.round(rDef.baseProfit*sDef.cargo*cDef.mult*pol.mult*propMult);
    const defense=sDef.guard+Math.round((escort+(officer&&officer.death==null&&escort>=20?10+Math.floor(Houses.fit(g,officer,1)/2):0))*0.75)+(w?Math.floor(w.training*0.2):0);
    const safeOdds=clamp(Math.round(100-Math.max(4,rDef.danger-defense*0.45)),42,97);
    const riskAdd=g.court?0:Math.round(rDef.riskBan*pol.riskScale*(ctrlPort?0.5:1));
    if(!g.economy)return {cost:cargoCost(g,cargoId),profit,safeOdds,riskAdd,ctrlPort};
    const boxes=Math.round(10*sDef.cargo),load=Economy.load(g,cargoId,boxes,viewOf(g).direct);
    const freight=Math.ceil(boxes*[1.5,2,3,4][ROUTES.indexOf(rDef)]);
    const premium=[4,cargoId==='silk'?10:5,cargoId==='porcelain'?16:13,19][ROUTES.indexOf(rDef)];
    const unit={tea:12,silk:21,porcelain:18}[cargoId];
    const offer=(routeId==='ryukyu'?load.price:unit)+Math.round(premium*pol.mult);
    const gross=Math.round(offer*boxes*(ctrlPort?1.2:1));
    // 琉球签好保价，长崎偏好生丝织成的湖丝。南洋行情留待到港才揭晓。
    return {cost:load.cost,profit:gross,safeOdds,riskAdd,ctrlPort,boxes,freight,load,pay:load.paid+freight};
  }

  function dispatch(g,shipId,routeId,cargoId,escort){
    if(g.end||g.event)return '请先处理当前事件。';
    const s=init(g),ship=s.ships.find(x=>x.id===shipId);
    if(!ship)return '请先建造并选择一艘待命海船。';
    if(isBusy(s,ship.id))return ship.name+'正在海上航行。';
    const rDef=routeDef(routeId),cDef=cargoDef(cargoId);
    if(!rDef||!cDef)return '请选择航线与货物。';
    const w=typeof World!=='undefined'?World.init(g):null;
    const free=w?World.freeSoldiers(g):0;
    if(!guardOptions(g).includes(escort)||escort>free)return '机动私兵不足，请重新选择护航人数。';
    const guard=escort;
    const est=estimateVoyage(g,ship,routeId,cargoId,guard);
    const pay=est.pay??est.cost;
    if(g.money<pay)return '家银不足，尚需 '+(pay-g.money)+' 两。';
    if(!g.economy)g.money-=est.cost;
    if(w&&est.riskAdd){w.risk=clamp(w.risk+est.riskAdd,0,100);}
    s.voyages.push({
      id:s.nextId++,shipId:ship.id,shipName:ship.name,shipType:ship.type,
      route:routeId,cargo:cargoId,escort:guard,officer:guard===20?commander(g).id:0,
      startDay:Ming.stamp(g),dueDay:Ming.stamp(g)+rDef.turns*90,cost:est.cost,
      expected:est.profit,safeOdds:est.safeOdds,eventDone:false
    });
    const voyage=s.voyages.at(-1);
    if(g.economy){
      const load=Economy.load(g,cargoId,est.boxes,viewOf(g).direct,true);
      Object.assign(voyage,{boxes:est.boxes,freight:est.freight,manifest:load.list,insurance:g.diplomacy.cover?8:0,
        check:voyage.startDay+rDef.turns*45,checked:false,action:'',loss:0,damage:0,repair:0,storm:false});
      Economy.boarded(g,voyage,load);
    }
    if(typeof Diplomacy!=='undefined')Diplomacy.sail(g,voyage);
    log(g,'家业','扬帆出海 · '+rDef.name,(g.economy?'航'+voyage.id+' · ':'')+ship.name+'满载'+cDef.name+'（货本 '+est.cost+' 两'+(g.economy?'，本日付 '+pay+' 两':'')+(guard?'，私兵 '+guard+' 人护航':'')+'）启程前往'+rDef.name+'，预计 '+rDef.turns+' 季返港。'+(est.riskAdd?'海禁风险 +'+est.riskAdd+'。':''));
    return ship.name+'已启航前往'+rDef.name+'！'+(est.riskAdd?'（海禁风险 +'+est.riskAdd+'）':'');
  }

  // 强制裁军时按出航先后保留护航，不能靠裁军后再招募追补在途护卫。
  function limitEscorts(g,available){
    for(const v of init(g).voyages){
      if(v.escort>available){
        v.escort=available;
        const ship=g.sea.ships.find(sh=>sh.id===v.shipId);
        v.safeOdds=Math.min(v.safeOdds,estimateVoyage(g,ship,v.route,v.cargo,v.escort,byId(g,v.officer)||null).safeOdds);
      }
      available-=v.escort;
    }
  }
  function arrive(g){
    const s=init(g),now=Ming.stamp(g);
    for(const v of s.voyages)if(v.officer&&byId(g,v.officer)?.death!=null){
      v.officer=0;
      const sh=s.ships.find(x=>x.id===v.shipId);
      v.safeOdds=Math.min(v.safeOdds,estimateVoyage(g,sh,v.route,v.cargo,v.escort,null).safeOdds);
    }
    for(const v of s.voyages)if(v.boxes&&!v.checked&&now>=v.check){
      v.checked=true;v.storm=random(g,1,100)>Math.min(99,v.safeOdds+(v.convoy?6:0));
    }
    const done=s.voyages.filter(v=>now>=v.dueDay);
    if(!done.length)return;
    s.voyages=s.voyages.filter(v=>now<v.dueDay);
    for(const v of done){
      const ship=s.ships.find(x=>x.id===v.shipId),r=routeDef(v.route);
      const ok=v.boxes?!v.loss:random(g,1,100)<=Math.min(99,v.safeOdds+(v.convoy?6:0));
      // 失事残货按投入货本折价，不能按远洋售价获利。困难、现实追加修缮费。
      const salvage=g.difficulty==='easy'?.85:.45;
      const repair=v.boxes?v.repair:!ok&&['hard','real'].includes(g.difficulty)?Math.round(shipDef(v.shipType).cost*.15):0;
      const freight=(v.freight||0)+(v.insurance||0);
      const spread=[0,14,48,66][ROUTES.indexOf(r)];
      let gain=v.boxes?Math.round(v.expected*(v.boxes-v.loss)/v.boxes*(spread?random(g,100-spread,100+spread):100)/100):
        Math.round(ok?v.expected*random(g,92,118)/100:v.cost*salvage);
      if(v.convoy&&typeof Diplomacy!=='undefined')gain+=Diplomacy.dock(g,v,ok,gain);
      const rep=ok?(r.turns>=2?5:3):0,net=g.economy?Economy.net(gain,v.cost,freight,repair):gain-v.cost-repair;
      g.money+=gain-(v.boxes?0:repair);g.fame+=rep;
      if(ship)ship.trips++;
      s.completed++;s.gross+=gain;s.repairs+=repair;s.totalProfit+=net;
      s.ledger.unshift({id:v.id,day:now,name:v.shipName,port:r.name,cost:v.cost,gain,freight,repair,net,ok,
        cargo:v.cargo,boxes:v.boxes||0,loss:v.loss||0,action:v.action||'',estimated:!!v.estimatedCost});
      if(g.economy)Economy.dock(g,v,s.ledger[0]);
      if(typeof Chronicle!=='undefined')Chronicle.landfall(g,v,r,cargoDef(v.cargo),net);
      s.ledger.length=Math.min(8,s.ledger.length);
      let extra='';
      if(ok&&v.route==='malacca'&&typeof World!=='undefined'&&random(g,1,100)<=45){
        const w=World.init(g);w.training=clamp(w.training+6,0,100);
        extra=' 购回西洋火器，私兵操练 +6。';
      }
      log(g,'家业',(ok?'海舶凯旋':'海上风浪')+' · '+r.name,
        v.shipName+(ok?'平安返港，家声 +'+rep:'遇险保住残货')+'。货本 '+v.cost+' 两，运保 '+freight+' 两，回款 '+gain+' 两，修缮或求援 '+repair+' 两，净利 '+sign(net)+' 两。'+extra);
    }
  }

  // 航行中途偶发海上奇遇（海盗截船 / 佛郎机黑市交易）
  function voyageEvent(g){
    const s=init(g);
    const v=s.voyages.find(x=>!x.boxes&&!x.eventDone&&x.dueDay>Ming.stamp(g)&&Ming.stamp(g)-x.startDay>=45);
    if(!v||random(g,1,100)>32)return null;
    v.eventDone=true;
    const p=byId(g,g.head),rDef=routeDef(v.route);
    if(v.route==='nagasaki'||v.route==='manila'){
      const hasGuard=v.escort>=30||v.escort>=20&&v.officer&&byId(g,v.officer)?.death==null;
      return {
        id:p.id,kind:'大事',era:'海疆风云',
        title:'黑潮截船 · 倭寇快艇现身！',
        story:'驶往'+rDef.name+'的「'+v.shipName+'」在东海黑潮突遇三艘倭寇浪人快船包抄！'+(hasGuard?'幸好船上随行 '+v.escort+' 名家族私兵早已架起佛郎机炮严阵以待！':'船上仅有水手火枪防身，须速决进退！'),
        opts:[
          ...(hasGuard?[{...choice('命护航私兵迎头痛击反夺海盗银箱',[0,6,0,10,0,6],115,12),tag:'【私兵护航】',world:{training:8,risk:-6}}]:[]),
          {...choice('张满风帆借季风强行冲出重围',[2,3,0,4],25,4,70,'船舷受损丢弃部分货物。')},
          {...choice('掷出数箱茶叶诱敌脱身保住主舱',[1,0,0,2],-18,0)}
        ]
      };
    }
    return {
      id:p.id,kind:'大事',era:'南洋奇遇',
      title:'海上番船密市 · 红夷奇货',
      story:'「'+v.shipName+'」在'+rDef.name+'航道偶遇一艘满载胡椒、丁香与红夷望远镜的葡萄牙商船，船长愿以优惠价私下换货。',
      opts:[
        {...choice('以船上丝瓷加码互换南洋香料大赚一笔',[2,0,0,8,0,4],95,6),mod:{id:'silk_boom',name:'番货大畅',desc:'产业 +22% · 行商 +16 两',val:22,turns:3}},
        {...choice('换取红夷星图与火铳图纸',[6,4,0,6],0,8),world:{training:12},aptBoost:[0,10]},
        {...choice('互赠美酒打探各国商情后继续前行',[3,0,0,6,0,6],20,4)}
      ]
    };
  }

  function activeVoyages(g){
    const s=init(g);
    return s.voyages.map(v=>({...v,routeDef:routeDef(v.route)}));
  }

  function panel(g,ctx){
    const s=init(g),v=viewOf(g),pol=policy(g);
    const {btn,icon}=ctx;
    const idleShips=s.ships.filter(sh=>!isBusy(s,sh.id));
    if(!idleShips.some(sh=>sh.id===v.shipId))v.shipId=idleShips[0]?.id||0;
    const selShip=idleShips.find(sh=>sh.id===v.shipId);
    const freeArmy=typeof World!=='undefined'?World.freeSoldiers(g):0;
    if(v.escort>freeArmy||!guardOptions(g).includes(v.escort))v.escort=0;
    const est=selShip?estimateVoyage(g,selShip,v.route,v.cargo,Math.min(v.escort,freeArmy)):null;

    const statusBar=`<div class="sea-banner ${pol.open?'is-open':''}">
      <div><b>${pol.label}</b><p>${pol.desc}</p></div>
      <div class="sea-kpi"><span>船队 <b>${s.ships.length}/5</b></span><span>航行中 <b>${s.voyages.length}</b></span><span>回款 <b>${s.gross} 两</b></span><span>航次净利 <b>${sign(s.totalProfit)} 两</b></span></div>
    </div>`;

    const buildSection=`<h3 class="divider">船厂造舶（不耗回合）</h3>
      <div class="cards">${SHIPS.map(sh=>`<article class="biz sea-ship-card">
        <div><h3>${sh.name}</h3><strong>载货 ×${sh.cargo} · 护航 ${sh.guard}</strong></div>
        <p>${sh.desc}${g.money<sh.cost?' 还缺 '+(sh.cost-g.money)+' 两。':''}</p>
        ${btn('sea:build:'+sh.id,s.ships.length>=5?'船队已满':'建造 '+sh.cost+' 两','solid',s.ships.length>=5||g.money<sh.cost?'disabled':'')}
      </article>`).join('')}</div>`;

    const dispatchSection=s.ships.length?`<h3 class="divider">配货出航</h3>
      <div class="sea-dispatch">
        <div class="sea-row">
          <label>选择待命海船<select id="sea-ship">${idleShips.length?idleShips.map(sh=>`<option value="${sh.id}" ${sh.id===v.shipId?'selected':''}>${sh.name}（载货×${shipDef(sh.type).cargo} · 远航${sh.trips}次）</option>`).join(''):'<option value="0">所有海船均在航行中</option>'}</select></label>
          <label>随船私兵护航（机动可用 ${freeArmy} 人）<select id="sea-escort">${guardOptions(g).map(n=>`<option value="${n}" ${n===v.escort?'selected':''} ${n>freeArmy?'disabled':''}>${n===20?'主将'+commander(g).name+'带队 · 20 人抵 30 人':n?n+' 名私兵护航':'不派私兵'}</option>`).join('')}</select></label>
        </div>
        <div class="sea-pick-grid">
          <div><small class="sea-lbl">选择出洋货品</small><div class="sea-pills">${CARGOS.map(c=>btn('sea:cargo:'+c.id,`<b>${c.name}</b><small>现货 ${Economy.count(g,c.id)} 箱</small>`,v.cargo===c.id?'on':'')).join('')}</div></div>
          <div><small class="sea-lbl">选择明代航线</small><div class="sea-pills routes">${ROUTES.map(r=>btn('sea:route:'+r.id,`<b>${r.name}</b><small>${r.turns*90} 天 · ${({ryukyu:"保价",nagasaki:"湖丝",manila:"青花",malacca:"高波动"})[r.id]}</small>`,v.route===r.id?'on':'')).join('')}</div></div>
        </div>
        ${est?Market.manifest(g,v,est,selShip,btn):'<p class="muted">当前船队均在海上航行，请推进日程等待回港结算。</p>'}
      </div>`:`<div class="hint">${icon('world')}<span>尚未拥有海船。先在下方船厂造一艘江南沙船或福船，即可满载丝茶瓷器下西洋，并在「舆图 → 海贸商路」中实时查看船队航迹！</span></div>`;

    const activeSection=s.voyages.length?`<h3 class="divider">在航船队（到期当日返港）</h3>
      <div class="sea-voyages">${s.voyages.map(vo=>{
        const r=routeDef(vo.route),c=cargoDef(vo.cargo);
        return `<div class="sea-v-row"><div><strong>${vo.id?'航'+vo.id+' · ':''}${vo.shipName} → ${r.name}</strong><small>载货：${c.name}${vo.boxes?' '+(vo.boxes-vo.loss)+' 箱 '+vo.action:' · 旧航次'}${vo.escort?' · 私兵护航 '+vo.escort+' 人':''}${vo.officer?' · 主将 '+byId(g,vo.officer).name:''} · 预计返银 ${Math.round(vo.expected*(vo.loss?1-vo.loss/vo.boxes:1))+(vo.convoy&&!vo.loss?16:0)} 两 · ${vo.checked?'已过风浪段':'平安率 '+(vo.convoy?Math.min(99,vo.safeOdds+6):vo.safeOdds)+'%'}${vo.convoy?' · 联船分险':''}</small></div><span class="wm-pill is-mine">${returnDate(g,vo.dueDay)} · 余 ${vo.dueDay-Ming.stamp(g)} 天</span></div>`;
      }).join('')}</div>`:'';

    const receipts=`<details class="voyage-book" ${s.ledger.length?'open':''}><summary>海贸账簿 · 最近八航</summary>
      <p>航次净利扣除货本、运费、联船保费与修缮或求援。造船及军饷另记，旧航次沿用原约定。${s.legacyGross?'旧账记载回款 '+s.legacyGross+' 两，不并入新账。':''}</p>
      ${s.ledger.map(e=>`<div><b>${e.id?'航'+e.id+' · ':''}${e.name} · ${e.port} · 净利 ${sign(e.net)} 两</b><small>${returnDate(g,e.day)}　${e.action||(e.ok?'平安':'遇险')}${e.loss?'损失 '+e.loss+' 箱':''} · 货本${e.estimated?'约':''} ${e.cost} · 回款 ${e.gain} · 运保 ${e.freight||0} · 修缮或求援 ${e.repair}</small></div>`).join('')}</details>`;
    return `<div class="sea-panel">${statusBar}${activeSection}${dispatchSection}${receipts}${buildSection}</div>`;
  }

  function handle(g,cmd,arg){
    init(g);
    const v=viewOf(g);
    switch(cmd){
      case 'build':return buildShip(g,arg);
      case 'ship':v.shipId=Number(arg)||0;return '';
      case 'cargo':v.cargo=arg;return '';
      case 'route':v.route=arg;return '';
      case 'escort':v.escort=Number(arg)||0;return '';
      case 'source':v.direct=arg==='buy';return '';
      case 'go':return dispatch(g,Number(arg),v.route,v.cargo,v.escort);
      default:return '';
    }
  }

  return {SHIPS,CARGOS,ROUTES,dispatch,init,policy,activeVoyages,valid,nextStop,estimateVoyage,limitEscorts,arrive,afterSeason:arrive,voyageEvent,panel,handle};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Sea;
