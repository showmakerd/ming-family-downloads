
/* 视图选择不进存档，重绘不掷骰、不推进日期。 */
globalThis.Embassy=((M,D)=>{
  const views=new WeakMap();
  function view(g){
    if(!views.has(g))views.set(g,{page:'list',id:'r1'});
    return views.get(g);
  }
  function open(g,page,id){
    const v=view(g);
    v.page=page;
    if(id)v.id=id;
    if(page==='plots'&&id)World.cameraState(g).rival=id;
  }
  function tea(g){
    const t=g.diplomacy.tea;
    if(!t)return D.canTea(g)?'春茶已备，待推进日程收取姑苏来信。':'买一间茶庄，或经营清溪商号满一季，即可收到春茶订单。';
    if(t.state==='declined')return '旧年春茶未成约，两家各自经营。';
    const name=id=>M.byId(g,id).name;
    return name(t.signer)+'与'+t.partner+'于'+D.when(g,t.start)+'立契。'+
      (t.decider?name(t.decider)+'决定'+t.decision+'。':'')+
      (D.ongoing(t)?'公账已出 '+t.paid+' 两，'+D.when(g,t.due)+'交割，余 '+(t.due-M.stamp(g))+' 天。':
      D.when(g,t.end)+'，'+name(t.settler)+'收 '+t.received+' 两，'+(t.net>=0?'净得 ':'净损 ')+Math.abs(t.net)+' 两。'+
      (t.reply?name(t.reply.who)+'回信「'+t.reply.text+'」。':'契书封存，将交下任家主。'));
  }
  function records(g,list){
    return list.length?`<ol class="env-chronicle">${list.map(e=>`<li><time>${D.when(g,e.day)}</time><span>${e.line}</span></li>`).join('')}</ol>`:'<p>往来簿尚空，可先遣人登门拜访。</p>';
  }
  function status(g,r){
    if(r.status==='annexed')return '已吞并';
    if(r.status==='puppet')return '归附';
    if(!D.active(r))return '摄政';
    const z=D.bond(g,r.id);
    return z.ally>M.stamp(g)?'盟友':z.peace>M.stamp(g)?'停战':z.affinity<0?'交恶':r.status==='independent'?'自立':D.defs[r.id][0];
  }
  function list(g,btn){
    return `<div class="env-lead"><span>五府名帖</span><small>择一家查阅亲谱、签约或议亲</small></div>
      <div class="env-cards">${g.world.rivals.map(r=>{
        const z=D.bond(g,r.id);
        return btn('env:detail:'+r.id,`<i class="env-chop">${r.surname}</i>
          <span class="env-name"><b>${r.title}</b><small>${r.headName} · 兵 ${r.troops} · 家声 ${r.fame}</small></span>
          <span class="env-tags">${status(g,r)} ›</span>
          <span class="env-stat"><b>好感 ${M.sign(z.affinity)}</b>　信誉 ${z.credit}　库银 ${r.cash} 两</span>
          <span class="env-aim">${D.active(r)?r.intent:'暂无独立行动'}</span>`,'env-card','style="--seal:'+r.color+'"');
      }).join('')}</div>`;
  }
  function relatives(g,r,{btn,portrait}){
    const name=l=>{
      const p=M.byId(g,l.personId),mate=p&&M.spouse(g,p),age=p?M.age(g,p):l.age??Math.floor((g.t-l.bornT)/4);
      const label=l.death!=null?'已故':l.id===r.headKey?(l.regency?'族老摄政':'家主'):mate?'配 '+mate.name:p?'已入谱':l.id===r.heirKey?'候嗣':l.regency?'摄政':l.independent?'自立':l.ascended?'亲政':l.bornT!=null?'暗脉':l.seduced?'有私约':l.eligible?'可议亲':l.role;
      const face=p||{sex:l.sex,id:0,rank:[0,0],born:g.t-age*4,bornDay:0,face:l.face,visage:l.visage};
      const body=portrait(face)+`<span>${l.name}<small>${age} 岁 · ${label}</small></span>`;
      return p?btn('details:'+p.id,body,'env-person'):`<div class="env-person">${body}</div>`;
    };
    const root=D.member(r,r.headKey);
    const kin=[...r.ladies,...r.bastards].filter(l=>l!==root);
    const kids=kin.filter(l=>l.parentKey===r.headKey),others=kin.filter(l=>!kids.includes(l));
    return `<div class="env-tree">${name(root)}${kids.length?'<div class="env-kin">'+kids.map(name).join('')+'</div>':''}</div>
      ${others.length?'<details><summary>同府亲眷与暗脉 · '+others.length+' 人</summary><div class="env-kin">'+others.map(name).join('')+'</div></details>':''}`;
  }
  function candidates(g,r,btn){
    const locals=M.alive(g).filter(p=>p.kin&&!M.spouse(g,p)&&M.age(g,p)>=18);
    const options=r.ladies.filter(l=>l.eligible&&l.death==null&&!l.personId);
    const rows=[];
    for(const p of locals)for(const l of options)if(l.sex!==p.sex){
      const why=D.reason(g,'marry',r,p,l);
      rows.push({why,html:btn('env:marry:'+r.id+':'+p.id+':'+l.id,`<b>${p.name} ${M.age(g,p)} 岁　与　${l.name} ${l.age} 岁</b>
        <small>${why||'两情相愿 · 查看婚书 ›'}</small>`,'env-action',why?'disabled':'')});
    }
    return rows.sort((a,b)=>!!a.why-!!b.why).map(row=>row.html).join('')||'<p>暂缺成年、未婚的本族人选。</p>';
  }
  function detail(g,r,ctx){
    const {btn}=ctx,id=r.id,z=D.bond(g,id),now=M.stamp(g),d=g.diplomacy,loan=d.loan;
    const action=(cmd,title,hint)=>{
      const why=D.reason(g,cmd,r);
      return btn('env:'+cmd+':'+id,`<b>${title}</b><small>${why||hint}</small>`,'env-action '+(cmd==='break'?'env-warn':''),why?'disabled':'');
    };
    const terms=[];
    if(z.ally>now)terms.push('盟约余 '+(z.ally-now)+' 天 · '+(z.aided?'已请援':'可请援一次'));
    if(z.peace>now)terms.push('停战余 '+(z.peace-now)+' 天');
    if(z.trade)terms.push('商契余 '+(z.trade-now)+' 天 · 交割收 42 两');
    if(id==='r2'&&loan)terms.push('尚欠 '+loan.amount+' 两 · '+(loan.due-now)+' 天后自动偿还');
    if(id==='r5'&&d.cover)terms.push('已预付下一航次护航银');
    const service=D.services[id]+(id==='r1'?' · 胜算 '+D.odds(g)+'%':id==='r3'&&D.student(g)?' · '+D.student(g).name:'');
    return `<div class="env-top">${btn('env:list','‹ 五府','plainLink')}<strong>${r.title} · ${status(g,r)}</strong>${btn('env:plots:'+id,'暗谋 ›','plainLink')}</div>
      <div class="env-metrics"><span>好感<b>${M.sign(z.affinity)}</b></span><span>信誉<b>${z.credit}</b></span><span>敌意<b>${r.hostility}</b></span></div>
      <p>${D.defs[id][1]}${D.active(r)?r.intent:''}</p>
      ${terms.length?'<div class="env-terms">'+terms.join('<br>')+'</div>':''}
      ${id==='r1'?`<div class="env-letter"><b>一纸茶约</b><p>${tea(g)}</p></div>`:''}
      <div class="env-columns"><section><h3>两府交涉</h3>
      <div class="env-actions">
      ${action('visit','拜访 · 8 两','每季一次，好感 +4')}
      ${action('trade','通商 · 30 两','90 天收 42 两，好感 +6')}
      ${action('ally','结盟 · 四季','互不争地，可请援一次')}
      ${action('aid','请援 · 40 两','盟友拨银入公账')}
      ${action('peace','和谈 · 24 两','停争两季，敌意 −25')}
      ${action('break','毁约','查看清算与失信代价')}
      ${id==='r2'&&loan?action('repay','提前还款 · '+loan.amount+' 两','一次还清本息'):''}
      </div>${action('service',D.defs[id][2],service)}</section>
      <section><h3>亲属小谱</h3><small>候嗣 · ${r.heirName}</small>${relatives(g,r,ctx)}
      <details class="env-match"><summary>联姻 · 好感满 30 可议亲</summary>${candidates(g,r,btn)}</details></section></div>
      <h3>两家往来簿</h3>${records(g,z.history)}`;
  }
  function panel(g,ctx){
    const v=view(g),{btn}=ctx;
    const tabs=[['list','五府名帖'],['news','世家动向'],['plots','世家暗谋']];
    const nav=`<div class="env-nav">${tabs.map(([page,title])=>btn('env:'+page,title,v.page===page||v.page==='detail'&&page==='list'?'is-here':'')).join('')}</div>`;
    if(v.page==='plots')return nav+World.intriguePanel(g,ctx);
    const t=g.diplomacy.tea;
    return `<div class="env-wrap"><div class="env-hero"><div><small>${g.house}氏 · 世家往来</small><b>世家风云</b></div>
      <div><small>公账 · ${g.money.toLocaleString('zh-CN')} 两</small>${btn('env:detail:r1',D.ongoing(t)?'春茶交割余 '+(t.due-M.stamp(g))+' 天 ›':'一纸茶约 ›','env-seal')}</div></div>
      ${nav}${v.page==='news'?records(g,g.diplomacy.news):v.page==='detail'?detail(g,D.house(g,v.id),ctx):list(g,btn)}</div>`;
  }
  return {panel,open,tea};
})(Ming,Diplomacy);
