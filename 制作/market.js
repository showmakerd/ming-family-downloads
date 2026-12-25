/* 百业兴隆 · 仓单、市集、契书与季账。挑选中的数量和页签不写入存档。 */
globalThis.Market=((M,E)=>{
  'use strict';
  const {goods,keys,places,when,qty}=E,{sign,stamp}=M;
  const state=new WeakMap(),fmt=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:2});
  const money=n=>fmt(n/90),signed=n=>(n>0?'+':'')+fmt(n);
  const row=(key,v)=>`<div class="em-line"><span>${key}</span><strong>${v}</strong></div>`;
  const title=(a,b='')=>`<div class="em-heading"><h3>${a}</h3><small>${b}</small></div>`;
  const group=items=>`<div class="em-pairs">${items.join('')}</div>`;
  const card=(a,b,html)=>`<section class="em-card">${title(a,b)}${html}</section>`;
  const tag=t=>`<span class="em-seal">${t}</span>`;
  const showReason=s=>s?`<small class="em-why">${s}</small>`:'';
  const select=(name,n,max,label='箱')=>`<select data-store="${name}" aria-label="选择数量">${Array.from({length:max},(_,j)=>`<option value="${j+1}" ${n===j+1?'selected':''}>${j+1} ${label}</option>`).join('')}</select>`;
  const action=(btn,cmd,t,why='',cls='solid')=>btn('biz:'+cmd,t,cls,why?'disabled aria-label="'+t+'，'+why+'"':'')+showReason(why);
  function view(g){
    if(!state.has(g))state.set(g,{r:0,k:'tea',n:6,tea:5,silk:5,last:0});
    return state.get(g);
  }
  function attach(g,render){
    document.querySelectorAll('[data-store]').forEach(el=>el.addEventListener('change',()=>{
      const name=el.dataset.store,n=Number(el.value);
      if(name.startsWith('plan'))E.plan(g,+name.slice(-1),n-1);
      else view(g)[name]=n;
      render();
    }));
  }
  function land(g,i){
    const e=g.economy,b=M.businesses[i],n=g.property[i],next=e.plan[i],own=e.active[i];
    if(!n)return '';
    const expected=i===2?'基础织造 '+own*8+' 箱／季':(i?'毛茶':'稻谷')+'预计 '+own*E.harvest(g.t,i,g)+' 箱入仓';
    return `<div class="em-land"><label>下季自营<select data-store="plan${i}" aria-label="${b.name}下季自营数量">
      ${Array.from({length:n+1},(_,j)=>`<option value="${j+1}" ${next===j?'selected':''}>${j?j+' '+b.unit:'全部收租'}</option>`).join('')}</select></label>
      <small>本季收租 ${n-own} · 自营 ${own}${own?'，'+expected:''}。${next!==own?'下季起收租 '+(n-next)+'，自营 '+next+'。':''}${i===2?'到仓库用生丝织造。':'整季自营后收成。'}</small></div>`;
  }
  function hero(g,page){
    const e=g.economy,items={store:['仓廪','货分批入库，旧货先出','存'],market:['三地行市','每季开市，季内同价','市'],orders:['商号契书','见货交割，照期兑银','契'],book:['四季总账','这一季的钱去了哪里','账']};
    const [h,t,z]=items[page];
    return `<div class="em-head"><div><small>${M.date(g).slice(0,2).join('')} · 第 ${g.day+1} 日</small><h2>${h}</h2><span>${t}</span></div><b>${z}</b></div>
    <div class="em-stats"><span>公账余银<b>${fmt(M.cash(g))}</b></span><span>仓位使用<b>${e.cap-E.space(g)} / ${e.cap}</b></span><span>在途货本<b>${fmt(E.travelling(g))}</b></span></div>`;
  }
  function storage(g,btn){
    const e=g.economy,v=view(g),h=E.hands(g);
    const lots=keys.map(k=>{
      const a=[E.count(g,k),E.held(g,k),E.working(g,k),E.transit(g,k),e.lost[k]];
      return `<div class="em-stock${a.some(Boolean)?' has':''}"><b>${goods[k]}</b>${a.map(n=>'<span>'+(n||'·')+'</span>').join('')}</div>`;
    }).join('');
    const history=e.lots.concat(e.orders.flatMap(o=>o.hold.map(l=>({...l,src:'单'+o.id+'预留 · '+l.src})))).sort((a,b)=>a.id-b.id);
    const jobs=e.jobs.map(j=>row(goods[j.k]+' × '+j.n,when(g,j.due)+' 完工')).join('');
    const table=card('货栈清册','单位为箱 · 损耗为历季累计',`<div class="em-stock head"><b>货物</b><span>可用</span><span>预留</span><span>加工</span><span>在途</span><span>损耗</span></div>${lots}
      <details><summary>验看批次 · 仓内货本 ${E.stock(g)} 两</summary>
      ${history.map(l=>`<p>仓${l.id} · ${goods[l.k]} × ${l.n} · 每箱 ${l.unit} 两<small>${l.src} · ${when(g,l.day)}</small></p>`).join('')||'暂无货物，先去采买或安排自营。'}</details>
      ${jobs}<div class="em-actions">${btn('shopSub:market','去采买','solid')}${action(btn,'expand','扩 40 格 · 50 两',e.cap>=1220?'仓容已满级':g.money<50?'公账不足 50 两':'','light')}</div>`);
    const crafts=Object.entries(E.recipes).map(([k,f])=>{
      const n=v[k],limit=E.capacity(g,k),raw=E.count(g,f.raw),pay=n*f.fee;
      const reason=!e.active[f.shop]?'须先在田庄商铺安排'+M.businesses[f.shop].name+'自营，下季生效':limit<n?'本季加工额度仅余 '+limit+' 箱':raw<n?'还缺 '+(n-raw)+' 箱'+goods[f.raw]:g.money<pay?'公账不足':'';
      return card(k==='tea'?'焙茶坊':'湖丝织房',f.days+' 天完工',
        `<div class="em-flow"><span>${goods[f.raw]}<b>${raw} 箱</b></span><i>→</i><span>工钱<b>${f.fee} 两／箱</b></span><i>→</i><span>${goods[k]}<b>${E.count(g,k)} 箱</b></span></div>
         <p>本季还可做 ${limit} 箱 · ${when(g,stamp(g)+f.days)} 入库</p>
         ${k==='silk'?'<small>每铺基础 8 箱，掌柜加 '+h.bonus+'，苏广港口或姑苏商路加 '+Number(h.road)+'。</small>':''}
         <div class="em-actions">${select(k,n,Math.max(10,Math.min(40,limit)))}${action(btn,'craft:'+k,'开工 · '+pay+' 两',reason)}</div>
         ${raw<n?btn('biz:source:'+f.raw,'采购'+goods[f.raw]+' ›','plainLink'):''}`);
    });
    const short=E.count(g,'rice')<5?'可用稻谷不足 5 箱':'';
    return table+group(crafts)+card('义仓与军需','每项每季一次',`<p>赈济用稻谷 5 箱，家声 +4，登基后民心 +1。供军用 5 箱，军粮 +8，亦惠及在外官军。分房签闽地粮约也可用 5 箱抵备粮款。</p>
      <div class="em-actions">${action(btn,'give','开仓赈济',e.charity===g.t?'本季已赈济':short)}
      ${action(btn,'supply','军前供粮',!g.court?'称帝后可供军':e.supply===g.t?'本季已供军':g.council.army.grain===100&&(g.council.army.active?.grain??100)===100?'军粮已满':short,'light')}</div>`);
  }
  function bazaar(g,btn){
    const {r,k,n}=view(g),m=g.economy.market[r],q=E.quote(g,k,r),stock=E.count(g,k);
    const a=n*q.buy,b=n*q.sell,whyBuy=n>q.left?'本地货源还剩 '+q.left+' 箱':n>E.space(g)?'仓位不足，先卖货或扩仓':g.money<a?'尚缺 '+(a-g.money)+' 两':'';
    const whySell=n>stock?'可售仅 '+stock+' 箱':'';
    const pricing=`<div class="em-nav">${places.map((p,i)=>btn('biz:place:'+i,p,i===r?'active':'')).join('')}</div>
      <p>当地关系对进价影响 ${sign(-m.friend)}% · ${m.war?'边关用兵，军需看涨':'商路通行'} · ${m.famine?'灾年粮贵':'年景平稳'}</p>
      <div class="em-choices">${keys.map(id=>{
        const p=E.quote(g,id,r);
        return btn('biz:goods:'+id,`<b>${goods[id]}</b><span>买 ${p.buy} · 卖 ${p.sell}</span>`,k===id?'active':'');
      }).join('')}</div>`;
    return card('择地看价','每箱银两 · 买入／卖出',pricing)+
      card(places[r]+' · '+goods[k],q.discount?'掌控江西，进价减 '+q.discount+' 两':'季内余货 '+q.left+' 箱',`<div class="em-heading"><span>可售 ${stock} · 预留 ${E.held(g,k)}</span>${select('n',n,40)}</div>
      <div class="em-split"><div>${action(btn,'buy','买入 · '+a+' 两',whyBuy)}</div><div>${action(btn,'sell','卖出 · '+b+' 两',whySell,'light')}</div></div>
      <small>每地每货季供 40 箱。现货当日交割，预留货不能售出。海船可另向码头补货。</small>`)+
      card('三地比价 · '+goods[k],'当季锁价',places.map((s,j)=>{const p=E.quote(g,k,j);return row(s,'买入 '+p.buy+'　卖出 '+p.sell);}).join(''));
  }
  function contracts(g,btn){
    const e=g.economy,h=E.hands(g);
    const deliveries=e.bills.map(b=>row(b.ref+' · '+goods[b.k]+' × '+b.n,when(g,b.due)+' 应收 '+b.expected+' 两'+(b.risk?' · 折半风险 '+b.risk+'%':''))).join('');
    const orders=e.orders.map(o=>{
      const t=E.terms(g,o),ready=qty(o.hold),open=o.state==='待签',live=o.state==='已签',id=o.id;
      const n=Math.min(ready,view(g)['ship'+id]||ready);
      const buttons=open?action(btn,'accept:'+id,'押 '+o.n+' 两 · 签约预留',g.money<o.n?'押银不足':'','redBtn'):
        live?`<div class="em-actions">${n?select('ship'+id,n,ready):''}${action(btn,'send:'+id,'交货 · 运费 '+n*t.fee+' 两',!n?'尚未备货':n*t.fee>g.money?'运费不足':'')}</div>
        <div class="em-actions">${ready<t.n?action(btn,'reserve:'+id,'追加预留',!E.count(g,o.k)?'可用库存为零':'','light'):''}${btn('biz:cancel:'+id,'解约 · 扣押银 '+o.deposit+' 两','plainLink')}</div>`:
        o.agent?btn('biz:receipt:单'+id,'验看单据 ›','plainLink'):'';
      const heading=`<div class="em-heading"><h3>${tag(['稳','急','洋'][o.i])}${E.names[o.i]}</h3><small>单${o.id} · ${o.state}</small></div>`;
      const detail=!open&&!live?`<p>${goods[o.k]} · 已交 ${o.sent} / ${o.n} 箱</p>`:
        `<p>${t.agent.name}经手 · ${when(g,o.due)} 前交货</p>
        <div class="em-meter"><i style="width:${100*o.sent/o.n}%"></i><i style="width:${100*(live?ready:o.n-t.missing)/o.n}%"></i></div>
        ${row(goods[o.k]+' · 共 '+o.n+' 箱',live?'已交 '+o.sent+' · 预留 '+ready:'已备 '+(o.n-t.missing)+' · 缺 '+t.missing)}
        ${row('单价 '+t.price+' 两','运费 '+t.fee+' 两／箱')}
        ${row('剩余预计净利',signed(t.net)+' 两')}
        <small>按现有货本、江南补价及风险估算。${o.delay} 天回款，${t.risk?t.risk+'% 概率折半':'保价全收'}${t.escort?'，含镖局护送':''}。${t.bonus?'掌柜加价每箱 '+t.bonus+' 两。':''}交一箱退押一两，逾期或解约扣未交押银。</small>
        ${t.missing?btn('biz:source:'+o.k+':'+t.missing,'补购 '+t.missing+' 箱 · 江南 '+E.quote(g,o.k).buy*t.missing+' 两 ›','plainLink'):''}`;
      return `<section class="em-card" data-order="${id}">${heading}${detail}${buttons}</section>`;
    }).join('');
    return (deliveries?card('在途交单','到期自动收银',deliveries):'')+
      `<div class="em-orders">${orders}</div>`+card('三房协力','管事交印或故去，解封余货并退押',
      `<p>${h.manager?'掌柜 '+h.manager.name+' 在任，接单加价。':'未设掌柜时由家主签约。'}镖局主将在府时，风险订单每箱多付一两，风险降至约三分之一。书院收徒可习簿记，学成后任掌柜可再加价一两。</p>
      <small>习得簿记 · ${e.learned.map(id=>M.byId(g,id).name).join('、')||'暂无'}</small>${btn('house:open:0','查看分房与管事 ›','plainLink')}`);
  }
  function ledger(g,btn){
    const e=g.economy,prev=e.last&&view(g).last,b=E.report(g,prev?e.last:e.book);
    const loan=g.diplomacy.loan;
    const tabs=`<div class="em-nav two">${btn('biz:period:0','本季',!prev?'active':'')}${btn('biz:period:1',e.last?'上一季':'暂无上季',prev?'active':'',e.last?'':'disabled')}</div>`;
    const details=b.rows.map(x=>`<div class="em-entry"><div>${x.ref?btn('biz:receipt:'+x.ref,x.ref+' ›','plainLink'):''}<b>${x.kind}</b> · ${x.label}<small>${when(g,x.day)}${x.room?' · 房银 '+sign(x.room):''}${x.profit?' · 已实现 '+sign(x.profit):''}</small></div><strong>${signed(x.cash)}</strong></div>`).join('');
    return tabs+card(M.date(g,b.t).slice(0,2).join('')+' · 总览','单位为两',
      row('公账期初 → 期末',money(b.start.public)+' → '+money(b.end.public))+row('公账现金变化',money(b.change))+
      row('三房银变化',signed(b.room))+row('合并现金变化',money(b.combined))+
      row('仓内货本',b.start.stock+' → '+b.end.stock)+row('在途货本',b.start.away+' → '+b.end.away)+
      row('已实现商利',signed(b.profit))+
      '<small>现金按公账与三房合计，互拨抵消。仓内含预留和加工，按实际银本计。商利在交割时扣货本、运保和修缮，另计弃约、支粮与利息。造船及置业单列。</small>')+
      group([card('公账分项','含按日折算',Object.entries(b.totals).map(([k,n])=>row(k,money(n))).join('')+row('其他往来与事件',money(b.rest))),
      card('票号借据','当前',loan?row('未还本金','60 两')+row('应付利息',loan.amount-60+' 两')+row(loan.late?'逾期再扣':'到期自动扣款',when(g,loan.due)):'<p>暂无借款</p>')])+
      (g.opening?.debt?card('广船行借据','隆庆开海',row('到期本息',Scenarios.debtText(g))+row('还款办法','先收返港货款，再扣本息。')):'')+
      (g.opening?.grace?card('晋中票号保书','未用','首笔到期不足的借款自动展期 90 天，免加息一次。'):'')+
      card('逐笔往来','最近 96 笔 · 点击单号或航号查账',details||'<p>本季未另记收付。日常租金、俸禄和开销见公账分项。</p>');
  }
  function panel(g,page,btn){
    return '<div class="em-wrap">'+hero(g,page)+({store:storage,market:bazaar,orders:contracts,book:ledger})[page](g,btn)+'</div>';
  }
  function click(g,parts,ctx){
    const [,cmd,arg,x]=parts,{btn,dialog,persist,closeDialog,confirmDialog,toast,change}=ctx;
    const v=view(g),id=Number(arg),e=g.economy;
    if(cmd==='receipt'){
      const text=e.receipts.find(x=>x.ref===arg)?.text;
      dialog('验看凭据 · '+arg,text?text.split('｜').map(s=>'<p>'+s+'</p>').join(''):'<p>旧凭据已封存，请查阅当季收付。</p>','receipt');return;
    }
    if(cmd==='source'){v.k=arg;v.r=0;v.n=+x||5;change('market');return;}
    if(cmd==='cancel')return confirmDialog('解约退货','未交押银不退。余货解除预留，已寄出的批次仍会到期回款。','biz:break:'+arg,'确认解约','close');
    if(cmd==='break')closeDialog();
    if(['period','place','goods'].includes(cmd)){
      if(cmd==='place')v.r=id;else if(cmd==='period')v.last=id;else v.k=arg;
      ctx.render();return;
    }
    const op={
      expand:()=>E.expand(g),give:()=>E.donate(g),supply:()=>E.donate(g,true),buy:()=>E.buy(g,v.k,v.n,v.r),
      sell:()=>E.sell(g,v.k,v.n,v.r),craft:()=>E.craft(g,arg,v[arg]),accept:()=>E.accept(g,id),reserve:()=>E.reserve(g,id),
      break:()=>E.cancel(g,id),send:()=>{
        const o=E.order(g,id);return !!o&&E.send(g,id,Math.min(qty(o.hold),v['ship'+id]||o.n));
      }
    };
    const now=Date.now(),fingerprint=parts.join(':');
    if(v.sent===fingerprint&&now-v.at<370)return;
    if(!op[cmd]?.())return toast('货物或银两不足，单据未改动。');
    v.sent=fingerprint;v.at=now;
    persist();
    toast(({buy:goods[v.k]+' '+v.n+' 箱入仓',sell:'已收银 '+E.quote(g,v.k,v.r).sell*v.n+' 两',
      send:'交货成功，回款日见在途交单',reserve:'已按批次追加预留',accept:'已签约，现货优先预留',craft:'作坊已接单，完工后自动入库',
      expand:'仓位增至 '+e.cap,break:'已解约，余货可用',give:'开仓赈济，家声 +4',supply:'粮草已送达'})[cmd]);
  }
  function manifest(g,v,est,ship,btn){
    const l=est.load,route=Sea.ROUTES.find(r=>r.id===v.route),due=stamp(g)+route.turns*90;
    const gain=est.profit+(g.diplomacy.cover?16:0),risk=100-Math.min(99,est.safeOdds+(g.diplomacy.cover?6:0));
    const net=gain-est.cost-est.freight-(g.diplomacy.cover?8:0);
    return `<div class="em-wrap"><div class="em-nav two">${btn('sea:source:stock','库存优先',!v.direct?'active':'')}${btn('sea:source:buy','全部采购',v.direct?'active':'')}</div>
      ${card(goods[v.cargo]+' · '+est.boxes+' 箱','预计 '+when(g,due)+' 返港',
        `<p>${route.desc}</p>${row('出库 '+l.used+' 箱 · 补购 '+l.extra+' 箱','补货 '+l.paid+' 两')}
        ${row('货本 '+est.cost+' 两','运费 '+est.freight+' 两')}
        ${row('预计回款 '+gain,'顺利净利 '+sign(net))}
        <small>补价每箱 ${l.price} 两。${['琉球锁价，顺利返航全额收款','长崎偏好湖丝，售价浮动 ±14%','吕宋偏好青花瓷，售价浮动 ±48%','满剌加售价浮动 ±66%'][Sea.ROUTES.indexOf(route)]}。途中遇险率 ${risk}%，可弃货、修缮或求援。${est.riskAdd?'朝廷风险 +'+est.riskAdd+'。':''}${est.ctrlPort?'母港收益 +20%。':''}${g.diplomacy.cover?'含联船保费 8 两与分险。':''}</small>
        ${btn('sea:go:'+ship.id,'确认出航 · 今日付 '+est.pay+' 两','redBtn block',g.money<est.pay?'disabled':'')}${showReason(g.money<est.pay?'还差 '+(est.pay-g.money)+' 两':'')}`)}
      </div>`;
  }
  return {land,panel,attach,click,manifest};
})(Ming,Economy);
