/* 百业兴隆。货权从批次转至作坊、契单或航次，移库不再扣一次货本。 */
globalThis.Economy=(M=>{
  'use strict';
  const {stamp,byId,log,clamp,sign,choice}=M;
  const goods={rice:'稻谷',leaf:'毛茶',tea:'成茶',thread:'生丝',silk:'湖丝',porcelain:'青花瓷'};
  const keys=Object.keys(goods),base=[4,6,12,9,21,18],places=['江南','辽东','广东'];
  const names=['义仓粮单','驿递急茶','南洋丝契'];
  const recipes={tea:{raw:'leaf',fee:2,days:10,shop:1},silk:{raw:'thread',fee:3,days:15,shop:2}};
  const qty=a=>a.reduce((n,l)=>n+l.n,0),cost=a=>a.reduce((n,l)=>n+l.n*l.unit,0);
  const count=(g,k)=>qty(g.economy.lots.filter(l=>l.k===k));
  const held=(g,k)=>qty(g.economy.orders.filter(o=>o.k===k).flatMap(o=>o.hold));
  const working=(g,k)=>g.economy.jobs.reduce((n,j)=>n+(j.k===k?j.n:0),0);
  const transit=(g,k)=>g.sea.voyages.reduce((n,v)=>n+(v.cargo===k?(v.boxes||0)-(v.loss||0):0),0)+
    g.economy.bills.reduce((n,b)=>n+(b.k===k?b.n:0),0);
  const space=g=>g.economy.cap-keys.reduce((n,k)=>n+count(g,k)+held(g,k)+working(g,k),0);
  const stock=g=>cost(g.economy.lots)+cost(g.economy.orders.flatMap(o=>o.hold))+g.economy.jobs.reduce((n,j)=>n+cost(j.input)+j.fee,0);
  const travelling=g=>g.economy.bills.reduce((n,b)=>n+b.cost,0)+g.sea.voyages.reduce((n,v)=>n+v.cost-(v.damage||0),0);
  const net=(gain,principal,freight,repair)=>gain-principal-freight-repair;
  const when=(g,d)=>M.date(g,Math.floor(d/90)).slice(0,2).join('')+'第'+(d%90+1)+'日';
  const integer=Number.isSafeInteger,positive=n=>integer(n)&&n>0;
  const enabled=g=>!g.event&&!g.end;
  const boss=(g,i)=>Houses.inOffice(g,i)?Houses.leader(g,i):null;
  const local=(g,r)=>g.world.regions.find(x=>x.id===r)?.player||0;
  const mentor=(g,p)=>g.economy.learned.includes(p?.id);
  function hands(g){
    const p=boss(g,0);
    return {manager:p,escort:!!boss(g,1),bonus:p?1+Number(Houses.fit(g,p,0)>=6)+Number(mentor(g,p)):0,
      road:!!(local(g,'suzhou')>=50||local(g,'guangdong')>=50||Diplomacy.bond(g,'r1').trade>stamp(g))};
  }
  function learn(g,pupils){
    const e=g.economy;
    for(const p of pupils)if(!mentor(g,p))e.learned.push(p.id);
  }
  // 银钱用原日历的九十分之一两记账，房银拨转只记往来，合并时相抵。
  const cash90=g=>g.money*90+(g.dust||0);
  const rooms=g=>g.housebook.rooms.reduce((n,r)=>n+(r?.capital||0),0);
  const position=g=>({public:cash90(g),room:rooms(g),stock:stock(g),away:travelling(g)});
  const open=g=>({t:g.t,start:position(g),totals:{},profit:0,rows:[]});
  function post(g,kind,cash,label,profit=0,ref='',room=0){
    const b=g.economy.book;
    b.totals[kind]=(b.totals[kind]||0)+cash*90;
    b.profit+=profit;
    const row={day:stamp(g),kind,cash,room,label,profit,ref};
    b.rows.unshift(row);
    if(b.rows.length>96)b.rows.pop();
  }
  function accrue(g,rate,action,days){
    const a=g.economy.book.totals;
    for(const [k,v] of Object.entries({'田租铺收':rate.land,'俸禄营生':rate.salary+rate.work,'属地贡银':rate.territory,
      '内帑拨入':rate.grant,'家用军饷':-rate.living-rate.army-rate.palace,'日程':-action})){
      if(v)a[k]=(a[k]||0)+v*days;
    }
  }
  function report(g,b=g.economy.book){
    const end=b.end||position(g),change=end.public-b.start.public,room=end.room-b.start.room;
    const rest=change-Object.values(b.totals).reduce((a,n)=>a+n,0);
    return {...b,end,change,room,combined:change+room*90,rest};
  }
  function summary(g,ref,text){
    const e=g.economy;
    e.receipts=e.receipts.filter(x=>x.ref!==ref);
    e.receipts.unshift({ref,text});
    e.receipts.length=Math.min(80,e.receipts.length);
  }
  function spend(g,kind,value,label,ref=''){
    g.money-=value;post(g,kind,-value,label,0,ref);
  }
  function init(g){
    if(g.economy!=null)return g.economy;
    const e=g.economy={version:1,key:g.seed>>>0,cap:60,next:1,active:[0,0,0],plan:[0,0,0],used:[0,0,0],
      lots:[],jobs:[],orders:[],bills:[],overflow:[],lost:Object.fromEntries(keys.map(k=>[k,0])),
      receipts:[],learned:[],charity:-1,supply:-1,last:null};
    if(g.opening&&g.scenarioId==='chongzhen')put(g,'rice',12,0,'祖仓陈粮');
    e.book=open(g);market(g);
    return e;
  }
  // 行情使用独立的确定性散列。开局、读档以及查看行情都不消耗剧情随机数。
  function noise(g,i){
    let x=(g.economy.key^Math.imul(g.t+1,0x45d9f3b)^Math.imul(i+1,0x9e3779b1))>>>0;
    x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
    return (x^(x>>>16))>>>0;
  }
  function market(g){
    const e=g.economy;
    if(e.t===g.t)return;
    e.t=g.t;
    const famine=g.mods.some(m=>m.id==='famine'),war=!!g.council?.army.active;
    e.market=places.map((name,r)=>{
      const reg=['suzhou','liaodong','guangdong'][r],z=Diplomacy.bond(g,['r1','r4','r5'][r]);
      const friend=clamp(Math.floor(z.affinity/15)+Math.floor(local(g,reg)/12),-6,12);
      const prices=keys.map((k,i)=>{
        const season=(k==='rice'&&g.t%4===2||['leaf','tea'].includes(k)&&g.t%4===0)?-12:0;
        const percent=100+[[0,-5,-4,0,-6,2],[18,4,12,6,12,10],[1,8,6,-6,13,-6]][r][i]+season+
          (famine&&i===0?42:0)+(war&&r===1?i===0?28:10:0)+(noise(g,r*6+i)%23)-11-friend;
        const buy=clamp(Math.round(base[i]*percent/100),Math.ceil(base[i]*.6)+1,Math.floor(base[i]*1.8));
        return {buy,sell:clamp(Math.floor(buy*(.82+friend/400)),Math.ceil(base[i]*.6),buy-1),left:40};
      });
      return {name,friend,war:war&&r===1,famine,prices};
    });
    e.orders=names.map((name,i)=>{
      const k=['rice','tea','silk'][i],n=[8,6,6][i],price=quote(g,k,i).buy+[2,6,15][i]+noise(g,20+i)%3;
      const due=g.t*90+[75,30,85][i];
      return {id:g.t*3+i+1,i,k,n,price,due,fee:[1,2,4][i],delay:[7,3,90][i],risk:[0,5,30][i],
        state:due<=stamp(g)?'过期':'待签',hold:[],sent:0,payer:0,agent:0,bonus:0,deposit:0};
    });
  }
  function quote(g,k,r=0){
    const q=g.economy.market[r]?.prices[keys.indexOf(k)];
    if(!q)return null;
    const discount=k==='porcelain'&&local(g,'jiangxi')>=50?2:0;
    const buy=Math.max(Math.ceil(base[keys.indexOf(k)]*.6)+1,q.buy-discount);
    return {buy,sell:Math.min(buy-1,q.sell),left:q.left,discount:q.buy-buy};
  }
  function put(g,k,n,unit,src,day=stamp(g)){
    const e=g.economy,prev=e.lots.at(-1);
    if(prev&&prev.day===day&&prev.src===src&&prev.unit===unit&&prev.k===k)prev.n+=n;
    else e.lots.push({id:e.next++,day,k,n,unit,src});
  }
  // 对预留、出库和预览用同一套拆批规则。成本随批次转移，释放时恢复原入库顺序。
  function take(list,k,n,commit=true){
    const out=[];
    for(const l of list){
      if(l.k!==k||!n)continue;
      const m=Math.min(l.n,n);out.push({...l,n:m});n-=m;
      if(commit)l.n-=m;
    }
    if(commit)for(let i=list.length-1;i>=0;i--)if(!list[i].n)list.splice(i,1);
    return out;
  }
  function release(g,o){
    const a=g.economy.lots;
    for(const l of o.hold){
      const same=a.find(x=>x.id===l.id);
      if(same)same.n+=l.n;else a.push(l);
    }
    a.sort((a,b)=>a.id-b.id);o.hold=[];
  }
  function buy(g,k,n,r=0){
    const e=g.economy,q=quote(g,k,r);
    if(!enabled(g)||!q||!positive(n)||n>space(g)||n>q.left||g.money<n*q.buy)return false;
    e.market[r].prices[keys.indexOf(k)].left-=n;
    put(g,k,n,q.buy,places[r]+'采买');
    spend(g,'采购',n*q.buy,places[r]+' · '+goods[k]+' × '+n);return true;
  }
  function sell(g,k,n,r=0,forced=false){
    const q=quote(g,k,r);
    if(!q||!enabled(g)&&!forced||!positive(n)||count(g,k)<n)return false;
    const out=take(g.economy.lots,k,n),gain=n*q.sell;
    g.money+=gain;post(g,'现卖',gain,(forced?'抵债 · ':'')+places[r]+goods[k]+' × '+n,gain-cost(out));return true;
  }
  function plan(g,i,n){
    if(!enabled(g)||!integer(i)||!integer(n)||!(i>=0&&i<3&&n>=0&&n<=g.property[i]))return false;
    g.economy.plan[i]=n;return true;
  }
  function sync(g){
    const e=g.economy;
    for(let i=0;i<3;i++){
      e.plan[i]=Math.min(e.plan[i],g.property[i]);e.active[i]=Math.min(e.active[i],g.property[i]);
    }
    for(const o of e.orders)if(o.state==='已签'&&(byId(g,o.agent)?.death!=null||o.payer&&g.housebook.rooms[0]?.lead!==o.agent)){
      close(g,o,'交印解约',true);
    }
    e.learned=e.learned.filter(id=>byId(g,id)?.death==null);
  }
  const rent=(g,i)=>g.property[i]-(g.economy?(g.t===g.economy.t?g.economy.active:g.economy.plan)[i]:0);
  const harvest=(t,i,g)=>i===0?(g?.opening&&g.scenarioId==='chongzhen'&&t===1?2:t%4===2?7:4):i===1?(t%4===0?8:5):8;
  function capacity(g,k){
    const f=recipes[k],e=g.economy;
    if(!f)return 0;
    const h=hands(g);
    return Math.max(0,e.active[f.shop]*(k==='tea'?8:8+h.bonus+Number(h.road))-e.used[f.shop]);
  }
  function craft(g,k,n){
    const f=recipes[k],e=g.economy;
    if(!enabled(g)||!f||!positive(n)||capacity(g,k)<n||count(g,f.raw)<n||g.money<n*f.fee)return false;
    e.used[f.shop]+=n;
    const input=take(e.lots,f.raw,n),fee=f.fee*n;
    e.jobs.push({k,n,fee,input,due:stamp(g)+f.days});
    spend(g,'加工',fee,goods[f.raw]+' → '+goods[k]+' × '+n);
    return true;
  }
  function expand(g,n=1,forced=false){
    const e=g.economy;
    if(!forced&&!enabled(g)||!positive(n)||e.cap+40*n>1220||g.money<50*n)return false;
    e.cap+=40*n;spend(g,'扩仓',n*50,'增设 '+n*40+' 个仓位');return true;
  }
  function donate(g,army=false){
    const e=g.economy,key=army?'supply':'charity',w=g.council.army;
    if(!enabled(g)||count(g,'rice')<5||e[key]===g.t||army&&(!g.court||w.grain>=100&&(!w.active||w.active.grain>=100)))return false;
    e[key]=g.t;
    const rice=take(e.lots,'rice',5);
    if(army){w.grain=clamp(w.grain+8);if(w.active)w.active.grain=clamp(w.active.grain+8);}
    else {g.fame+=4;if(g.court)g.court.trust=clamp(g.court.trust+1);}
    post(g,'支粮',0,army?'拨军粮 5 箱':'开仓赈济 5 箱',-cost(rice));return true;
  }
  function pledge(g,n=5,where='闽地粮约'){
    if(count(g,'rice')<n)return false;
    const lots=take(g.economy.lots,'rice',n);post(g,'支粮',0,where+'用粮 '+n+' 箱',-cost(lots));return true;
  }
  function produce(g){
    const e=g.economy;
    for(const [i,k] of ['rice','leaf'].entries()){
      const all=e.active[i]*harvest(g.t-1,i,g),n=Math.min(space(g),all);
      if(n)put(g,k,n,0,M.businesses[i].name+'自营');
      if(n<all)e.overflow.push({k,n:all-n});
      if(all)log(g,'家业','自营收成',goods[k]+'收成 '+all+' 箱，入仓 '+n+' 箱。'+(all>n?'余货等候处置。':''));
    }
    e.active=e.plan.slice();e.used=[0,0,0];market(g);
  }
  const order=(g,id)=>g.economy.orders.find(o=>o.id===id);
  const orderRef=o=>'单'+o.id;
  function terms(g,o){
    const h=hands(g),agent=o.agent?byId(g,o.agent):h.manager||byId(g,g.head);
    const bonus=o.agent?o.bonus:h.manager?1+Number(mentor(g,agent)):0;
    const fee=o.fee+Number(h.escort&&o.risk>0),risk=h.escort?Math.floor(o.risk/3):o.risk;
    const n=o.n-o.sent,need=n-qty(o.hold),lots=take(g.economy.lots,o.k,need,false);
    const missing=need-qty(lots),value=cost(o.hold)+cost(lots)+missing*quote(g,o.k).buy;
    const price=o.price+bonus,net=Math.round(n*price*(1-risk*.005))-value-fee*n;
    return {agent,bonus,fee,risk,price,net,missing,value,n,escort:!!(h.escort&&o.risk)};
  }
  function trace(g,o){
    const ref=orderRef(o),old=g.economy.receipts.find(x=>x.ref===ref);
    const label=names[o.i]+' · '+goods[o.k]+' '+o.sent+' / '+o.n+' 箱 · '+o.state+
      ' · 经手 '+(byId(g,o.agent)?.name||'待定')+' · 收货期限 '+when(g,o.due);
    summary(g,ref,label+(old?.text.includes('｜')?'｜'+old.text.split('｜').slice(1).join('｜'):''));
  }
  function addReceipt(g,ref,line){
    const receipt=g.economy.receipts.find(x=>x.ref===ref);
    summary(g,ref,(receipt?.text||ref)+'｜'+line);
  }
  function reserve(g,id){
    const o=order(g,id);
    if(!enabled(g)||o?.state!=='已签')return false;
    const a=take(g.economy.lots,o.k,o.n-o.sent-qty(o.hold));
    o.hold.push(...a);o.hold.sort((a,b)=>a.id-b.id);return a.length>0;
  }
  function accept(g,id){
    const o=order(g,id);
    if(!enabled(g)||o?.state!=='待签'||stamp(g)>=o.due||g.money<o.n)return false;
    const t=terms(g,o);
    o.state='已签';o.agent=t.agent.id;o.payer=Number(!!boss(g,0));o.bonus=t.bonus;o.deposit=o.n;
    spend(g,'押银',o.deposit,names[o.i]+' · 每箱押一两',orderRef(o));
    reserve(g,id);trace(g,o);return true;
  }
  function close(g,o,state,refund=false){
    if(o?.state!=='已签')return false;
    const n=o.deposit,ref=orderRef(o);
    release(g,o);o.state=state;o.deposit=0;
    if(refund)g.money+=n;
    post(g,'押银',refund?n:0,names[o.i]+' · '+state+(refund?' 退押':' 没收押银 '+n+' 两'),refund?0:-n,ref);
    trace(g,o);log(g,'家业',ref+' · '+state,'已寄出的货仍按期收款，余货解封。'+(refund?'退回':'扣除')+'押银 '+n+' 两。');
    return true;
  }
  const cancel=(g,id)=>enabled(g)&&close(g,order(g,id),'解约');
  function send(g,id,n){
    const o=order(g,id);
    if(!enabled(g)||o?.state!=='已签'||!positive(n)||qty(o.hold)<n||stamp(g)>=o.due)return false;
    const t=terms(g,o),fee=t.fee*n,ref=orderRef(o);
    if(g.money<fee||t.agent.death!=null||o.payer&&g.housebook.rooms[0]?.lead!==o.agent)return false;
    const input=take(o.hold,o.k,n),due=stamp(g)+o.delay;
    const b={ref,k:o.k,n,due,fee,cost:cost(input),expected:n*t.price,risk:t.risk,agent:o.agent};
    g.economy.bills.push(b);spend(g,'运输',fee,names[o.i]+'寄出 '+n+' 箱',ref);
    o.sent+=n;o.deposit-=n;g.money+=n;post(g,'押银',n,'按交付数量退押',0,ref);
    if(o.sent===o.n)o.state='交齐';
    trace(g,o);addReceipt(g,ref,n+' 箱，'+input.map(l=>l.src+' '+l.n+' × '+l.unit).join('、')+'，本 '+b.cost+'、运 '+fee+'，'+when(g,due)+' 收款');
    return true;
  }
  function paid(g,b){
    const bad=b.risk&&M.random(g,1,100)<=b.risk,gain=bad?Math.floor(b.expected/2):b.expected;
    if(bad)g.economy.lost[b.k]+=Math.ceil(b.n/2);
    const profit=gain-b.fee-b.cost;
    g.money+=gain;post(g,'订单回款',gain,goods[b.k]+(bad?'途中受损，回款折半':'如约交割'),profit,b.ref);
    const line=when(g,stamp(g))+' 收 '+gain+'，净利 '+sign(profit)+' 两';
    addReceipt(g,b.ref,line);log(g,'家业',b.ref+' · '+(bad?'折价回款':'如期入账'),line);
  }
  // 船货清单。直购从码头装船，不占仓位；部分备货时只补缺口。
  function load(g,k,n,direct=false,commit=false){
    const e=g.economy,list=direct?[]:take(e.lots,k,n,commit),used=qty(list),q=quote(g,k);
    const extra=n-used;
    if(extra)list.push({k,n:extra,day:stamp(g),unit:q.buy,src:'码头补购',id:0});
    return {list,used,extra,price:q.buy,paid:q.buy*extra,cost:cost(list)};
  }
  const shipRef=v=>'航'+v.id;
  function boarded(g,v,load){
    const ref=shipRef(v);
    if(load.paid)spend(g,'采购',load.paid,'码头补购 '+load.extra+' 箱',ref);
    spend(g,'运输',v.freight,'起航 · '+v.shipName,ref);
    summary(g,ref,v.shipName+' · '+goods[v.cargo]+' '+v.boxes+' 箱 · 货本 '+v.cost+
      ' 两，运费 '+v.freight+' 两。'+load.list.map(l=>l.src+' '+l.n+' × '+l.unit+' 两').join('，')+'。'+when(g,v.dueDay)+' 预计返港');
  }
  function dock(g,v,b){
    const ref=shipRef(v);
    if(!v.boxes&&b.repair)post(g,'维修',-b.repair,v.shipName+'旧航次修缮',0,ref);
    post(g,'海贸回款',b.gain,v.shipName+' · '+b.port,b.net,ref);
    if(!v.boxes)summary(g,ref,v.shipName+' · 旧航次，沿用已付货本 '+v.cost);
    addReceipt(g,ref,when(g,b.day)+' · '+b.port+' 回款 '+b.gain+'，净利 '+sign(b.net)+' 两');
  }
  function nextStop(g,n){
    const e=g.economy;
    for(const x of [...e.jobs,...e.bills,...e.orders.filter(o=>o.state==='已签')]){
      const left=x.due-stamp(g);if(left>0)n=Math.min(n,left);
    }
    return n;
  }
  function settle(g,seasonEnd){
    const e=g.economy,now=stamp(g);
    sync(g);
    for(const j of e.jobs)if(j.due<=now){
      for(const l of j.input)put(g,j.k,l.n,l.unit+recipes[j.k].fee,j.k==='tea'?'焙茶 · '+l.src:'织造 · '+l.src);
      log(g,'家业','作坊交货',goods[j.k]+' '+j.n+' 箱入库，货本含工钱 '+(cost(j.input)+j.fee)+' 两。');
    }
    e.jobs=e.jobs.filter(j=>j.due>now);
    for(const o of e.orders)if(o.due<=now){
      if(o.state==='已签')close(g,o,'违约');else if(o.state==='待签')o.state='过期';
    }
    for(const b of e.bills)if(b.due<=now)paid(g,b);
    e.bills=e.bills.filter(b=>b.due>now);
    if(seasonEnd)produce(g);
  }
  function rollover(g){
    const e=g.economy;e.book.end=position(g);e.last=e.book;e.book=open(g);
  }
  function liquidate(g){
    const e=g.economy;
    // 先卖可用库存，再解约；在途及加工中的货物不能提前兑现。
    const sellLoose=()=>{
      for(const k of keys){
        if(g.money>=0)return;
        const n=Math.min(count(g,k),Math.ceil(-g.money/quote(g,k).sell));
        if(n)sell(g,k,n,0,true);
      }
    };
    sellLoose();
    for(const o of e.orders)if(g.money<0&&o.hold.length){close(g,o,'抵债解约');sellLoose();}
    for(const l of e.overflow)if(g.money<0){
      const price=quote(g,l.k).sell,n=Math.min(l.n,Math.ceil(-g.money/price));
      l.n-=n;g.money+=price*n;post(g,'现卖',price*n,'待入仓收成抵债',price*n);
    }
    e.overflow=e.overflow.filter(l=>l.n);
  }
  const storm=g=>g.sea.voyages.find(v=>v.storm);
  const pending=g=>!!(storm(g)||g.economy.overflow.length);
  const rescue=v=>Math.ceil(v.cost*.23)+8;
  const repair=v=>Math.ceil(v.cost*.09)+4;
  const toLose=v=>Math.ceil(v.boxes*.55);
  const lotsValue=(g,l)=>quote(g,l.k).sell*l.n;
  function pull(g){
    const v=storm(g),e=g.economy,id=g.head;
    if(v){
      const date=when(g,v.dueDay),port=when(g,v.dueDay+30);
      return {kind:'大事',id,commerce:shipRef(v),era:'海上急信',title:v.shipName+' · 风浪入舱',
        story:shipRef(v)+'正驶往'+Sea.ROUTES.find(r=>r.id===v.route).name+'。'+v.boxes+' 箱'+goods[v.cargo]+'，原定 '+date+' 返港。弃货将按剩余箱数收款，另两策保全货物。'+(v.convoy?'联船按约分担货损。':''),
        opts:[choice('弃货保船 · 舍 '+toLose(v)+' 箱，按期回港'),choice('靠港修缮 · 延至 '+port,[],-repair(v)),choice('付费求援 · 如期返港',[],-rescue(v))]};
    }
    if(!e.overflow.length)return null;
    const n=qty(e.overflow),value=e.overflow.reduce((s,l)=>s+lotsValue(g,l),0),units=Math.ceil(n/40);
    const opts=[choice('现卖余货 · 按江南收价',[],value)];
    if(e.cap+40*units<=1220)opts.push(choice('扩仓 '+units*40+' 格 · 收下全部余货',[],-50*units));
    opts.push(choice('减产 · 放弃余货，这些庄田下季改收租'));
    return {kind:'大事',id,commerce:'满仓',era:'收成报单',title:'仓廪已满 · 余货待定',
      story:'尚有'+e.overflow.map(l=>goods[l.k]+' '+l.n+' 箱').join('、')+'未入仓。加工和预留的货已占仓位。若减产，将记损耗 '+n+' 箱。'+(opts.length===2?'仓容已达上限。':''),opts};
  }
  function validEvent(g,ev){
    if(!g.economy)return false;
    const x=pull(g);
    return x&&x.commerce===ev.commerce&&x.id===ev.id&&Array.isArray(ev.opts)&&x.opts.length===ev.opts.length&&
      JSON.stringify(x.opts)===JSON.stringify(ev.opts);
  }
  // 选项银钱由 Ming.resolve 一次入账。
  function answer(g,ev,i){
    const e=g.economy,v=storm(g),money=ev.opts[i].money;
    if(v){
      v.storm=false;v.action=['弃货','修缮','求援'][i];
      if(i===0){
        v.loss=toLose(v);e.lost[v.cargo]+=v.loss;
        v.damage=cost(take(v.manifest,v.cargo,v.loss,false));
      }else{
        v.repair=-money;if(i===1)v.dueDay+=30;
      }
      const line=v.action+(i===0?'损失 '+v.loss+' 箱':'支 '+v.repair+' 两')+'，'+when(g,v.dueDay)+' 返港';
      post(g,i===2?'求援':i===1?'维修':'海损',money,line,0,shipRef(v));
      addReceipt(g,shipRef(v),line);return;
    }
    if(!i)post(g,'现卖',money,'满仓现卖 '+qty(e.overflow)+' 箱',money);
    else if(money<0){
      e.cap+=-money/50*40;post(g,'扩仓',money,'收成满仓，增设仓位');
      for(const l of e.overflow)put(g,l.k,l.n,0,'自营扩仓');
    }else for(const l of e.overflow){
      e.lost[l.k]+=l.n;e.plan[l.k==='rice'?0:1]=0;
      post(g,'减产',0,goods[l.k]+'放弃 '+l.n+' 箱');
    }
    e.overflow=[];
  }
  function resume(g){
    if(g.end||g.event||!pending(g))return;
    g.event=pull(g);
  }
  function valid(g){
    try{
      const e=g.economy,n=(x,a=0,b=1e9)=>integer(x)&&x>=a&&x<=b,now=stamp(g);
      const list=(xs,num,fn)=>Array.isArray(xs)&&xs.length<=num&&xs.every(fn);
      const triple=(xs,f)=>Array.isArray(xs)&&xs.length===3&&xs.every(f);
      const str=x=>typeof x==='string',ref=x=>str(x)&&/^([航单][1-9]\d*)?$/.test(x);
      const good=k=>keys.includes(k),batch=l=>good(l.k)&&n(l.n,1,1220)&&n(l.unit,0,200)&&str(l.src)&&n(l.day,0,now);
      const lot=l=>batch(l)&&n(l.id,1,e.next-1);
      if(e.version!==1||!n(e.key,0,4294967295)||e.t!==g.t||!n(e.cap,60,1220)||(e.cap-60)%40||!positive(e.next)||
        !triple(e.plan,(x,i)=>n(x,0,g.property[i]))||!triple(e.active,(x,i)=>n(x,0,g.property[i]))||!triple(e.used,x=>n(x,0,240))||
        !list(e.lots,e.cap,lot)||!keys.every(k=>n(e.lost[k]))||!n(e.charity,-1,g.t)||!n(e.supply,-1,g.t)||
        !list(e.learned,g.people.length,x=>integer(x)&&byId(g,x))||new Set(e.learned).size!==e.learned.length)return false;
      if(new Set(e.lots.map(l=>l.id)).size!==e.lots.length||e.lots.some((l,i)=>i&&l.id<=e.lots[i-1].id))return false;
      if(!triple(e.market,(m,i)=>m.name===places[i]&&n(m.friend,-6,12)&&Array.isArray(m.prices)&&m.prices.length===6&&
        m.prices.every((q,j)=>n(q.buy,1,Math.floor(base[j]*1.8))&&n(q.sell,Math.ceil(base[j]*.6),q.buy-1)&&n(q.left,0,40))))return false;
      if(!list(e.jobs,400,j=>Object.hasOwn(recipes,j.k)&&n(j.n,1,240)&&list(j.input,e.cap,lot)&&j.input.every(l=>l.k===recipes[j.k].raw)&&
        qty(j.input)===j.n&&j.fee===j.n*recipes[j.k].fee&&n(j.due,now+1,now+recipes[j.k].days)))return false;
      if(!triple(e.orders,(o,i)=>o.i===i&&o.id===g.t*3+i+1&&o.n===[8,6,6][i]&&o.k===['rice','tea','silk'][i]&&
        o.due===g.t*90+[75,30,85][i]&&o.delay===[7,3,90][i]&&o.risk===[0,5,30][i]&&o.fee===[1,2,4][i]&&
        n(o.price,1,60)&&n(o.bonus,0,2)&&n(o.payer,0,1)&&n(o.sent,0,o.n)&&list(o.hold,o.n,l=>lot(l)&&l.k===o.k)&&
        qty(o.hold)+o.sent<=o.n&&['待签','已签','解约','交齐','违约','过期','抵债解约','交印解约'].includes(o.state)&&
        (o.state==='已签'?o.deposit===o.n-o.sent&&o.deposit>0&&o.due>now&&byId(g,o.agent)?.death===null:o.deposit===0&&!o.hold.length)&&
        (o.state!=='交齐'||o.sent===o.n)&&(['待签','过期'].includes(o.state)?o.agent===0&&o.sent===0:integer(o.agent)&&byId(g,o.agent))))return false;
      if(!list(e.bills,40,b=>ref(b.ref)&&b.ref.startsWith('单')&&n(b.n,1,8)&&good(b.k)&&n(b.due,now+1,now+90)&&
        n(b.fee,0,48)&&n(b.cost,0,2000)&&n(b.expected,1,500)&&n(b.risk,0,30)&&byId(g,b.agent))||space(g)<0||
        !list(e.overflow,2,l=>['rice','leaf'].includes(l.k)&&n(l.n,1,160)))return false;
      const live=new Set(g.sea.voyages.map(v=>v.id));
      if(live.size!==g.sea.voyages.length)return false;
      if(!g.sea.voyages.every(v=>{
        if(v.boxes==null)return v.manifest==null&&!v.storm;
        const days=Sea.ROUTES.find(r=>r.id===v.route).turns*90;
        return positive(v.id)&&v.boxes===Math.round(Sea.SHIPS.find(sh=>sh.id===v.shipType).cargo*10)&&
          list(v.manifest,v.boxes,l=>batch(l)&&l.k===v.cargo)&&qty(v.manifest)===v.boxes&&cost(v.manifest)===v.cost&&
          v.insurance===(v.convoy?8:0)&&typeof v.checked==='boolean'&&typeof v.storm==='boolean'&&
          v.freight===Math.ceil(v.boxes*[1.5,2,3,4][Sea.ROUTES.findIndex(r=>r.id===v.route)])&&
          v.repair===(v.action==='修缮'?repair(v):v.action==='求援'?rescue(v):0)&&v.loss===(v.action==='弃货'?toLose(v):0)&&n(v.loss,0,v.boxes)&&v.damage===cost(take(v.manifest,v.cargo,v.loss,false))&&
          v.dueDay===v.startDay+days+(v.action==='修缮'?30:0)&&v.check===v.startDay+days/2&&
          (v.checked?v.check<=now:v.check>now)&&(!v.storm||v.checked&&v.check===now&&!v.action)&&
          (v.action===''||['修缮','求援','弃货'].includes(v.action)&&v.checked)&&n(v.expected,1,5000);
      }))return false;
      const pos=p=>[p.public,p.room,p.stock,p.away].every(integer);
      const book=b=>pos(b.start)&&integer(b.profit)&&Object.values(b.totals).every(integer)&&
        list(b.rows,96,r=>str(r.kind)&&str(r.label)&&ref(r.ref)&&[r.room,r.cash,r.profit].every(integer)&&n(r.day,0,now));
      if(!book(e.book)||e.book.t!==g.t||e.last&&(!book(e.last)||e.last.t!==g.t-1||!pos(e.last.end))||
        !list(e.receipts,80,r=>ref(r.ref)&&str(r.text)))return false;
      if(g.event?.commerce&&!validEvent(g,g.event))return false;
      return !pending(g)||!!g.end||!!(g.event?.commerce||g.inbox?.queue.includes('economy')||g.event);
    }catch{return false;}
  }
  return {goods,keys,places,recipes,names,init,valid,validEvent,when,hands,learn,mentor,qty,cost,space,stock,travelling,net,
    count,held,working,transit,quote,post,report,accrue,summary,plan,sync,rent,harvest,capacity,expand,craft,donate,pledge,
    buy,sell,terms,order,accept,reserve,cancel,send,load,boarded,dock,nextStop,settle,rollover,liquidate,pending,pull,answer,resume};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Economy;
