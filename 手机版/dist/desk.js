/* 掌家案头。只读当前已知的契约与承诺，绝不预跑 nextStop、init 或事件队列。 */
globalThis.Desk=(M=>{
  'use strict';
  const {stamp,byId,round,sign}=M;
  const cash='公账',crown='国库',wait='等回执',decide='要我决定';
  const when=(g,d)=>Economy.when(g,d);
  const left=n=>n===0?'今天':n===1?'明天':'余 '+n+' 天';
  const final=(a,b)=>a.due-b.due||a.seq-b.seq;
  const priority=r=>r.source==='event'?0:r.decision?1:2;

  function list(g,from=stamp(g),to=from+360){
    const now=stamp(g),rows=[],name=(id=g.head)=>byId(g,id)?.name||'家主';
    if(M.isReal(g))to=Math.min(to,now+1);
    function add(source,id,due,title,page,params={}){
      const last=params.last??due;
      if(last<now||last<from||last>to)return;
      rows.push({source,id,due,last,day:last-now,title,page,target:id,account:cash,amount:0,seq:0,
        nature:'如约',info:'无另付银',decision:false,risk:false,who:name(),...params});
    }
    if(g.event){
      const e=g.event;
      add('event',e.id,now,e.title,'event',{decision:true,who:name(e.id),account:e.dispatch?crown:'家事',
        nature:'待答',info:'先答复，再安排日程'});
    }
    const e=g.economy;
    for(const o of e?.orders||[]){
      if(o.state!=='已签')continue;
      const n=o.n-o.sent;
      if(!n)continue;
      const held=Economy.qty(o.hold),fee=(o.fee+Number(o.risk>0&&Houses.inOffice(g,1)))*n;
      add('order',o.id,o.due,Economy.names[o.i]+' · 单'+o.id,'orders',{last:o.due-1,decision:true,
        who:name(o.agent),nature:'待交',info:'余 '+n+' 箱，已留 '+held+' 箱。全交付运费 '+fee+' 两，退押 '+o.deposit+' 两，逾期扣余押。'});
    }
    (e?.jobs||[]).forEach((j,i)=>add('job',i,j.due,Economy.goods[j.k]+'完工','store',
      {who:'作坊',account:'仓库',info:j.n+' 箱入库，工钱已付'}));
    (e?.bills||[]).forEach((b,i)=>add('bill',b.ref,b.due,b.ref+' · '+Economy.goods[b.k]+'在途','receipt',
      {batch:i,seq:50,who:name(b.agent),amount:b.expected,risk:!!b.risk,nature:b.risk?'可能折半':'保价',
       info:b.n+' 箱，发货时已退押'+(b.risk?'，折半风险 '+b.risk+'%':'')}));
    (g.sea?.voyages||[]).forEach((v,i)=>{
      const estimate=v.boxes?Math.round(v.expected*(v.boxes-v.loss)/v.boxes):v.expected;
      add('voyage',v.id,v.dueDay,v.shipName+' · 返港','sea',{seq:10,target:i,who:v.officer?name(v.officer):'船队',
        nature:'预计',amount:estimate,risk:true,info:(v.boxes?'余货 '+(v.boxes-v.loss)+' 箱':'旧航次')+(v.action?' · '+v.action:'')+'，以靠岸实收为准'});
    });
    const d=g.diplomacy,t=d?.tea;
    if(d){
      for(const r of g.world.rivals){
        const trade=Diplomacy.bond(g,r.id)?.trade;
        if(trade)add('trade',r.id,trade,r.title+' · 商契交割','env',{seq:20,amount:42,info:'守约收回货银'});
      }
      if(Diplomacy.ongoing(t)){
        const signed=t.state==='signed';
        add('tea','r1',t.due,'一纸茶约 · 交割','env',{seq:21,who:name(t.signer),amount:signed?0:t.state==='delay'?48:60,
          nature:signed?'待定':'如约',risk:signed,info:'已付 '+t.paid+' 两'+(signed?'，交期和回款可能变动':'，履约收讫')});
      }
      if(d.loan)add('loan','r2',d.loan.due,'晋中票号 · '+(d.loan.late?'展期':'到期')+'扣款','env',
        {seq:22,amount:-d.loan.amount,nature:'应还',info:g.opening?.grace?'不足可凭保书免息展期一次':'到期从公账扣银'});
    }
    for(const x of g.expect||[])add('birth',x.parents[0],x.t*90+(x.day||0),'静候添丁','person',
      {account:'家事',who:x.parents.map(id=>name(id)).join('、'),nature:'预计',info:'安心调养'});
    const p=g.housebook?.pledge;
    if(p&&!p.reply&&p.outcome<0&&!g.event?.opts.some(x=>x.houseVote!=null))
      add('pledge',p.i,p.due*90,'闽地粮约 · 交割','houses',{decision:true,who:name(p.signer),
        account:'分房',nature:'待议',info:'到期决定粮船去向'});
    const c=g.council,a=c?.army?.active;
    if(a){
      const entry={seq:30,who:Council.member(g,a.general)?.name||'主将',account:crown};
      if(a.stage==='road'&&g.event?.dispatch!=='supply')
        add('supply',a.start,a.start+30,'辽东 · 粮道抉择','war',{...entry,decision:true,nature:'待议',info:'军粮 '+a.grain+'，到日定夺'});
      add('report',a.start,a.start+90,'辽东 · 军报','war',{...entry,nature:'待报',info:'已拨 '+a.paid+' 两，战况待报'});
    }
    if(c?.build)add('build',c.build.k,c.build.due,Council.laws[c.build.k][0]+' · 交验','ministries',
      {seq:31,who:'工部',account:crown,info:'工程款已拨，竣工后计养护费'});
    const o=g.opening;
    if(o){
      const s=g.scenarioId,b=o.debt;
      const note=(id,day,label,amount,info)=>add('opening',id,day,label,'opening',{seq:60,amount,info});
      if(o.stage===1||o.stage===2){
        const mid=o.stage===1;
        if(!g.event?.scenario)add('letter',o.stage,mid?Scenarios.get(s).mid:330,mid?'下封家书':'年末回信','opening',
          {decision:true,account:'家事',nature:'待拆',info:'收信后再作决定'});
      }
      if(s==='hongzhi'&&o.path===0&&o.stage===1&&!o.refunded)note('refund',75,'启封盘缠',18,'取回原封盘缠');
      if(s==='jiajing'){
        for(let k=o.settled+1;k<=2;k++)note('pay'+k,90*k,'海防补饷',3,'卫所拨入公账');
        if(o.guard)note('guard',90,'海防交班',o.path?6:o.guard+4,o.guard+' 人归队');
      }
      if(s==='wanli'&&o.story&&o.path!==2&&o.turn===0&&o.settled===0)
        note('army',90,'边镇交割',o.path===0?88:44,'含退回押银');
      const levy=Scenarios.levy(o.level);
      if(levy&&!o.settled)note('levy',90,'春末差徭',-levy,'立户约定');
      if(b&&!b.paid)add('debt','ship',b.due,'广船行 · '+(b.renewed?'续契':b.extended?'改契':'原契')+'扣款','opening',
        {seq:61,amount:-Scenarios.owed(g),nature:'应还',info:'到期先收当日船款，再从公账扣银'});
    }
    return rows.sort((a,b)=>priority(a)-priority(b)||a.last-b.last||final(a,b));
  }
  // 与 run 的业务顺序相同，同日的票号扣款早于订单收银，船行扣款晚于订单。
  // 两条余额轨迹都从公账开始。收银只在到期日计入，缺口取逐笔最低值。
  function forecast(g,rows,days,routine){
    const now=stamp(g),initial=M.cash(g),end=now+days;
    const due=rows.filter(r=>r.account===cash&&r.amount&&r.due>=now&&r.due<=end).sort(final);
    const dates=new Set([end,...due.map(x=>x.due)]);
    for(let d=(g.t+1)*90;d<end;d+=90)dates.add(d);
    let total=initial,safe=initial,short=0,needDay=now,prev=0,i=0;
    const entries=[];
    function apply(d,value,risk=false){
      total=round(total+value);safe=round(safe+(risk?0:value));
      if(-safe>short){short=-safe;needDay=d;}
    }
    for(const d of [...dates].sort((a,b)=>a-b)){
      const net=routine(d-now);apply(d,net-prev);prev=net;
      while(due[i]?.due===d){
        const row=due[i++];apply(d,row.amount,row.risk);
        entries.push({...row,total,safe});
      }
    }
    return {initial,total,safe,short,needDay,entries,rows,days};
  }
  function review(g,action){
    const days=M.isReal(g)?1:g.unit,now=stamp(g),rows=list(g,now,now+days);
    const urgent=rows.filter(r=>r.source==='order'&&r.last<now+days);
    const estimate=M.estimate(g,action,days);
    const outlook=forecast(g,rows,days,n=>n===days?estimate.total:M.estimate(g,action,n).total);
    return {...outlook,urgent,estimate};
  }

  const actionName=r=>({orders:'去交货',receipt:'验看凭据',opening:'查阅家书',person:'看家人',env:'看契书',
    sea:'看船队',war:'看军报',ministries:'看工程',store:'去仓库',houses:'看分房',event:'去答复'})[r.page];
  const money=r=>r.amount?' · '+sign(r.amount)+' 两':'';
  const gap=x=>x.short?'需备 '+x.short+' 两':'暂足';
  function home(g,x,{btn,esc,short}){
    const rows=list(g),today=rows.filter(r=>r.decision&&(r.last===stamp(g)||r.source==='order'));
    const first=rows.slice().sort((a,b)=>a.last-b.last)[0];
    const next=first?left(first.day)+(first.source==='order'?'交货':''):'暂无期限';
    const summary='今日待办 '+today.length+' · 最近期限 '+next+' · 本程可能短缺 '+x.short+' 两';
    const titles=rows.slice(0,3).map(r=>r.title+' · '+left(r.day));
    return btn('desk:open','<b>案头</b><span>待办 '+today.length+' · '+next+'</span><strong>'+
      (x.short?'需备 '+short(x.short)+' 两':'钱粮暂足')+' ›</strong>','desk-home'+(x.urgent.length||x.short?' desk-caution':''),
      'aria-label="'+esc('案头 · '+summary)+'" title="'+esc([summary,...titles].join('｜'))+'"');
  }
  function sheet(g,rows,state,{btn,esc}){
    const options=(group,selected,options)=>'<div class="desk-tabs">'+options.map(([k,label])=>
      btn('desk:'+group+':'+k,label,selected===k?'desk-picked':'','aria-pressed="'+(selected===k)+'"')).join('')+'</div>';
    const tabs=M.isReal(g)?'<p class="muted">现实模式 · 仅看今天和明天，每次只安排一天。</p>':
      options('range',state.range,[['today','今天'],['season','本季'],['year','未来 360 天']]);
    const filters=options('filter',state.filter,[['all','全部'],['decide',decide],['wait',wait]]);
    const cards=rows.map((r,i)=>{
      const order=r.source==='order';
      const time=order?'最晚 '+when(g,r.last)+' 可交':when(g,r.due);
      return '<section class="desk-card'+(order?' desk-order':'')+'"><div><b>'+esc(r.title)+'</b><strong>'+
        left(r.day)+'</strong></div><small>'+time+' · '+r.nature+money(r)+'</small><p>'+esc(r.info)+'</p><div><small>'+
        esc(r.who)+' · '+r.account+'</small>'+btn('desk:go:'+i,actionName(r)+' ›','plainLink')+'</div></section>';
    }).join('');
    return '<div class="desk-sheet">'+tabs+filters+(cards||'<p class="desk-empty">这里暂无待办。可去产业看看新单，或返回安排今日行程。</p>'+
      btn('desk:orders','去接单 ›','plainLink'))+'<p class="muted">已办与过期事项请查原账簿。公账可用 '+M.cash(g)+' 两。</p>'+
      btn('desk:preview','查看日程收支','solid block')+'</div>';
  }
  function visible(g,state){
    const now=stamp(g),real=M.isReal(g);
    const end=real?now+1:state.range==='today'?now:state.range==='season'?(g.t+1)*90:now+360;
    // 已签订单今天就能交，不能因最后可办日在以后而从今天消失。
    return list(g,now,!real&&end===now?now+90:end).filter(r=>
      (r.last<=end||r.source==='order')&&(state.filter==='all'||r.decision===(state.filter==='decide')));
  }
  function warning(g,x,{btn,esc}){
    return x.urgent.map(r=>{
      const n=r.due-stamp(g),text=n===1?'明天截单，仅今天可交':n===2?'再过 2 天截单，今天或明天可交':
        '再过 '+n+' 天截单，最晚 '+when(g,r.last)+' 可交';
      return '<section class="desk-alert"><b>'+esc(r.title)+'</b><p>'+text+'。'+esc(r.info)+'</p>'+
        btn('desk:order:'+r.id,'先去办理 · 去交货 ›','plainLink')+'</section>';
    }).join('');
  }
  function balances(g,x,{btn,esc}){
    const line=r=>'<section class="desk-post"><small>'+when(g,r.due)+' · '+(r.risk?'可能到账':'已知单笔')+
      '</small><div><b>'+esc(r.title)+'</b><b>'+sign(r.amount)+' 两</b></div><small>估余 '+r.total+' 两 · '+
      (r.safe<0?'需备 '+(-r.safe)+' 两':'稳计余 '+r.safe+' 两')+'</small></section>';
    const undecided=x.rows.filter(r=>r.risk&&!r.amount&&r.due<=stamp(g)+x.days).map(r=>'<p class="muted">'+esc(r.title)+' · '+r.info+'，暂未计入。</p>');
    return '<div class="desk-posts"><h4>已知单笔与可能到账</h4>'+
      (x.entries.map(line).join('')||'<small>本程没有已定金额的单笔收付。</small>')+undecided.join('')+
      '<div class="desk-final"><b>按现状估余 '+x.total+' 两</b><span>不计风险回款，期末余 '+x.safe+' 两</span>'+
      (x.short?'<strong>'+when(g,x.needDay)+' 前最多'+gap(x)+'</strong>':'<span>本程公账暂未见缺口</span>')+'</div>'+
      '<small>逐笔按到期顺序估算。稳计不含船款和可能折损的回款。房银、国库与在途货本另记，临时事件和分红按实际结算。</small></div>';
  }
  return {list,forecast,review,visible,home,sheet,warning,balances};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Desk;
