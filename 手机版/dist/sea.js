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
    {id:'silk',name:'江南湖丝',cost:36,mult:1.25,propIdx:2,desc:'拥有绸缎铺时进价减免且利润大增。'},
    {id:'tea',name:'武夷名茶',cost:28,mult:1.12,propIdx:1,desc:'拥有茶庄时货源充沛、利润更高。'},
    {id:'porcelain',name:'景德青花瓷',cost:46,mult:1.42,propIdx:-1,desc:'掌控江西或销往吕宋西洋时身价倍增。'}
  ];

  const ROUTES=[
    {id:'ryukyu',name:'琉球 · 那霸港',turns:1,baseProfit:68,danger:14,riskBan:4,port:'fujian',x:836,y:472,desc:'近海朝贡商路，1 季往返，换取硫磺苏木，风险最低。'},
    {id:'nagasaki',name:'东洋 · 长崎平户',turns:1,baseProfit:108,danger:30,riskBan:7,port:'suzhou',x:882,y:362,desc:'湖丝换日本石见银山白银，1 季暴利，须防倭寇截船。'},
    {id:'manila',name:'吕宋 · 马尼拉',turns:2,baseProfit:215,danger:34,riskBan:8,port:'fujian',x:796,y:612,desc:'月港直航西班牙大帆船，换美洲佛头银！2 季往返，掌控福建利润 +20%。'},
    {id:'malacca',name:'西洋 · 满剌加',turns:2,baseProfit:260,danger:42,riskBan:9,port:'guangdong',x:642,y:626,desc:'重走郑和航路！带回南洋香料与红夷奇珍，2 季往返，掌控广东利润 +20%。'}
  ];

  const uiState=new WeakMap();
  function viewOf(g){
    let v=uiState.get(g);
    if(!v){v={shipId:0,route:'ryukyu',cargo:'silk',escort:0};uiState.set(g,v);}
    return v;
  }

  function init(g){
    const s=g.sea;
    if(s&&Array.isArray(s.ships)&&Array.isArray(s.voyages))return s;
    g.sea={ships:[],voyages:[],completed:0,totalProfit:0,nextId:1};
    return g.sea;
  }

  function policy(g){
    const y=date(g)[2];
    if(y>=1567||g.court){
      return {open:true,label:g.court?'天朝开海 · 皇商宝船':'隆庆开关 · 领引下洋',mult:1.15,riskScale:0.15,desc:'朝廷已开月港海禁，领引出海合法安全，几乎不惹朝廷猜忌。'};
    }
    return {open:false,label:'严海禁期 · 私贩通番',mult:1.35,riskScale:1,desc:'隆庆开关（1567年）前出海属私贩通番，利润高达 1.35 倍，但会增加朝廷风险度（掌控福建/广东/苏州港口可减半风险）。'};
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

  function estimateVoyage(g,ship,routeId,cargoId,escort){
    const sDef=shipDef(ship.type),cDef=cargoDef(cargoId),rDef=routeDef(routeId),pol=policy(g);
    const w=typeof World!=='undefined'?World.init(g):null;
    const ctrlPort=w&&w.regions.some(r=>r.id===rDef.port&&r.player>=50);
    const ctrlJX=w&&w.regions.some(r=>r.id==='jiangxi'&&r.player>=50);
    const ownedProp=cDef.propIdx>=0?(g.property[cDef.propIdx]||0):0;
    const propMult=1+Math.min(0.4,ownedProp*0.08)+(cargoId==='porcelain'&&ctrlJX?0.25:0)+(ctrlPort?0.2:0);
    const profit=Math.round(rDef.baseProfit*sDef.cargo*cDef.mult*pol.mult*propMult);
    const defense=sDef.guard+Math.round(escort*0.75)+(w?Math.floor(w.training*0.2):0);
    const safeOdds=clamp(Math.round(100-Math.max(4,rDef.danger-defense*0.45)),42,97);
    const riskAdd=g.court?0:Math.round(rDef.riskBan*pol.riskScale*(ctrlPort?0.5:1));
    return {cost:cargoCost(g,cargoId),profit,safeOdds,riskAdd,ctrlPort};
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
    const guard=Math.min(Math.max(0,escort||0),free);
    const est=estimateVoyage(g,ship,routeId,cargoId,guard);
    if(g.money<est.cost)return '采买货本不足，需 '+est.cost+' 两。';
    g.money-=est.cost;
    if(w&&est.riskAdd){w.risk=clamp(w.risk+est.riskAdd,0,100);}
    s.voyages.push({
      id:s.nextId++,shipId:ship.id,shipName:ship.name,shipType:ship.type,
      route:routeId,cargo:cargoId,escort:guard,
      startT:g.t,dueT:g.t+rDef.turns,
      expected:est.profit,safeOdds:est.safeOdds,eventDone:false
    });
    log(g,'家业','扬帆出海 · '+rDef.name,ship.name+'满载'+cDef.name+'（本银 '+est.cost+' 两'+(guard?'，私兵 '+guard+' 人护航':'')+'）启程前往'+rDef.name+'，预计 '+rDef.turns+' 季返港。'+(est.riskAdd?'海禁风险 +'+est.riskAdd+'。':''));
    return ship.name+'已启航前往'+rDef.name+'！'+(est.riskAdd?'（海禁风险 +'+est.riskAdd+'）':'');
  }

  function afterSeason(g){
    const s=init(g);
    const done=s.voyages.filter(v=>g.t>=v.dueT);
    s.voyages=s.voyages.filter(v=>g.t<v.dueT);
    for(const v of done){
      const ship=s.ships.find(x=>x.id===v.shipId);
      const rDef=routeDef(v.route);
      const ok=random(g,1,100)<=v.safeOdds;
      if(ok){
        const bonus=random(g,92,118)/100;
        const gain=Math.round(v.expected*bonus);
        g.money+=gain;
        const rep=rDef.turns>=2?5:3;
        g.fame+=rep;
        s.completed++;s.totalProfit+=gain;
        if(ship)ship.trips++;
        let extra='';
        if(v.route==='malacca'&&typeof World!=='undefined'&&random(g,1,100)<=45){
          const w=World.init(g);w.training=clamp(w.training+6,0,100);
          extra=' 顺带购回西洋火器，私兵操练 +6！';
        }
        log(g,'家业','海舶凯旋 · '+rDef.name,v.shipName+'平安返港，售货净回银 '+gain+' 两，家声 +'+rep+'。'+extra);
      }else{
        const salvage=Math.round(v.expected*0.35);
        g.money+=salvage;
        if(ship)ship.trips++;
        log(g,'家业','海上风浪 · '+rDef.name,v.shipName+'返航途中遭台风与海盗骚扰，勉强保住部分货银 '+salvage+' 两脱险归港。');
      }
    }
  }

  // 航行中途偶发海上奇遇（海盗截船 / 佛郎机黑市交易）
  function voyageEvent(g){
    const s=init(g);
    const v=s.voyages.find(x=>!x.eventDone&&x.dueT>g.t);
    if(!v||random(g,1,100)>32)return null;
    v.eventDone=true;
    const p=byId(g,g.head),rDef=routeDef(v.route);
    if(v.route==='nagasaki'||v.route==='manila'){
      const hasGuard=v.escort>=30;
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
    const est=selShip?estimateVoyage(g,selShip,v.route,v.cargo,Math.min(v.escort,freeArmy)):null;

    const statusBar=`<div class="sea-banner ${pol.open?'is-open':''}">
      <div><b>${pol.label}</b><p>${pol.desc}</p></div>
      <div class="sea-kpi"><span>船队 <b>${s.ships.length}/5</b></span><span>航行中 <b>${s.voyages.length}</b></span><span>累计海利 <b>${s.totalProfit} 两</b></span></div>
    </div>`;

    const buildSection=`<h3 class="divider">船厂造舶（不耗回合）</h3>
      <div class="cards">${SHIPS.map(sh=>`<article class="biz sea-ship-card">
        <div><h3>${sh.name}</h3><strong>载货 ×${sh.cargo} · 护航 ${sh.guard}</strong></div>
        <p>${sh.desc}</p>
        ${btn('sea:build:'+sh.id,s.ships.length>=5?'船队已满':'建造 '+sh.cost+' 两','solid',s.ships.length>=5||g.money<sh.cost?'disabled':'')}
      </article>`).join('')}</div>`;

    const dispatchSection=s.ships.length?`<h3 class="divider">配货出航</h3>
      <div class="sea-dispatch">
        <div class="sea-row">
          <label>选择待命海船<select id="sea-ship">${idleShips.length?idleShips.map(sh=>`<option value="${sh.id}" ${sh.id===v.shipId?'selected':''}>${sh.name}（载货×${shipDef(sh.type).cargo} · 远航${sh.trips}次）</option>`).join(''):'<option value="0">所有海船均在航行中</option>'}</select></label>
          <label>随船私兵护航（机动可用 ${freeArmy} 人）<select id="sea-escort">${[0,30,60].map(n=>`<option value="${n}" ${n===v.escort?'selected':''} ${n>freeArmy?'disabled':''}>${n?n+' 名私兵护航（大幅提升平安率）':'不派私兵'}</option>`).join('')}</select></label>
        </div>
        <div class="sea-pick-grid">
          <div><small class="sea-lbl">选择出洋货品</small><div class="sea-pills">${CARGOS.map(c=>btn('sea:cargo:'+c.id,`<b>${c.name}</b><small>本银 ${cargoCost(g,c.id)} 两</small>`,v.cargo===c.id?'on':'')).join('')}</div></div>
          <div><small class="sea-lbl">选择明代航线</small><div class="sea-pills routes">${ROUTES.map(r=>btn('sea:route:'+r.id,`<b>${r.name}</b><small>${r.turns}季 · ${r.baseProfit}基利</small>`,v.route===r.id?'on':'')).join('')}</div></div>
        </div>
        ${est?`<div class="sea-summary">
          <div><span><b>${routeDef(v.route).name}</b>：${routeDef(v.route).desc}</span>
          <small>货本 <b>${est.cost} 两</b> · 预计返银 <b>${est.profit} 两</b> · 平安率 <b>${est.safeOdds}%</b>${est.riskAdd?' · 海禁风险 <b>+'+est.riskAdd+'</b>':' · 合法无风险'}${est.ctrlPort?' · 已控母港收益+20%':''}</small></div>
          ${btn('sea:go:'+selShip.id,'扬帆出海（'+est.cost+'两）','redBtn',g.money<est.cost?'disabled':'')}
        </div>`:'<p class="muted">当前船队均在海上航行，请推进季度等待回港结算。</p>'}
      </div>`:`<div class="hint">${icon('world')}<span>尚未拥有海船。先在下方船厂造一艘江南沙船或福船，即可满载丝茶瓷器下西洋，并在「舆图 → 海贸商路」中实时查看船队航迹！</span></div>`;

    const activeSection=s.voyages.length?`<h3 class="divider">在航船队（推进季度自动返港）</h3>
      <div class="sea-voyages">${s.voyages.map(vo=>{
        const r=routeDef(vo.route),c=cargoDef(vo.cargo);
        return `<div class="sea-v-row"><div><strong>${vo.shipName} → ${r.name}</strong><small>载货：${c.name}${vo.escort?' · 私兵护航 '+vo.escort+' 人':''} · 预计返银 ${vo.expected} 两 · 平安率 ${vo.safeOdds}%</small></div><span class="wm-pill is-mine">余 ${Math.max(1,vo.dueT-g.t)} 季返港</span></div>`;
      }).join('')}</div>`:'';

    return `<div class="sea-panel">${statusBar}${activeSection}${dispatchSection}${buildSection}</div>`;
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
      case 'go':return dispatch(g,Number(arg),v.route,v.cargo,v.escort);
      default:return '';
    }
  }

  return {SHIPS,CARGOS,ROUTES,init,policy,activeVoyages,afterSeason,voyageEvent,panel,handle};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Sea;
