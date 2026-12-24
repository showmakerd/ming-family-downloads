/* 御前与内阁共用的界面。选中的页签、官署和主将不进存档。 */
globalThis.Palace=((M,C,B)=>{
  'use strict';

  const {age,byId,alive,stamp,sign}=M;
  const ui=new WeakMap();
  function view(g){
    if(!ui.has(g))ui.set(g,{page:'',office:0,general:'e10',escort:0});
    return ui.get(g);
  }
  const fmt=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:2});
  const coin=n=>n===0?'无支出':(n<0?'入库 ':'支出 ')+fmt(Math.abs(n)/10000)+' 万两';
  const date=(g,d)=>Diplomacy.when(g,d);
  const metric=rows=>`<div class="pc-numbers">${rows.map(([label,n])=>`<div><small>${label}</small><b>${n}</b></div>`).join('')}</div>`;
  const heading=(title,extra='')=>`<div class="pc-row"><h3>${title}</h3><span>${extra}</span></div>`;
  const line=(a,b)=>`<div class="pc-line"><span>${a}</span><strong>${b}</strong></div>`;
  const lawText=a=>coin(a[1])+' · 民心 '+sign(a[3])+' · 官声 '+sign(a[4])+'。'+a[5]+'，'+C.sides[a[2]]+'支持 +6，另两派各 −2。';
  function heritage(g,{btn,portrait}){
    const h=C.head(g),s=g.council,d=g.diplomacy,t=s.guide;
    const people=C.successionList(g),grown=people.filter(p=>age(g,p)>=18),kids=people.filter(p=>age(g,p)<18);
    const contracts=[];
    if(g.economy){
      for(const o of g.economy.orders)if(o.state==='已签')contracts.push('单'+o.id+' · '+Economy.goods[o.k]+'未交 '+(o.n-o.sent)+' 箱，余 '+(o.due-stamp(g))+' 天');
      for(const b of g.economy.bills)contracts.push(b.ref+' · '+b.n+' 箱待回款，余 '+(b.due-stamp(g))+' 天');
      for(const v of g.sea.voyages)contracts.push('航'+v.id+' · '+v.shipName+'返港余 '+(v.dueDay-stamp(g))+' 天');
    }
    if(d.loan)contracts.push('票号借款 '+d.loan.amount+' 两，余 '+(d.loan.due-stamp(g))+' 天');
    if(Diplomacy.ongoing(d.tea))contracts.push('春茶交期余 '+(d.tea.due-stamp(g))+' 天');
    if(g.housebook.pledge?.outcome===-1)contracts.push('闽地粮约待交割');
    for(const r of g.world.rivals){
      const z=Diplomacy.bond(g,r.id);
      if(z.trade)contracts.push(r.title+'商契余 '+(z.trade-stamp(g))+' 天');
      if(Diplomacy.truce(g,r.id))contracts.push(r.title+(z.ally>stamp(g)?'盟约':'停战')+'余 '+(Math.max(z.ally,z.peace)-stamp(g))+' 天');
    }
    if(s.army.active)contracts.push('辽东军务余 '+(s.army.active.start+90-stamp(g))+' 天');
    const rows=list=>list.map(p=>{
      const busy=Houses.remote(g,p),isKid=age(g,p)<18;
      return `<div class="pc-candidate">${btn('pc:bio:'+p.id,portrait(p),'pc-avatar','aria-label="查看'+p.name+'详情"')}
        <div><b>${p.name} · ${age(g,p)} 岁</b><small>${M.relation(g,p)}${p.branch?' · 旁支':''} · 智 ${p.s[0]}　武 ${p.s[1]}　缘 ${p.s[5]}</small></div>
        ${btn('pc:'+(isKid?'train:':'handover:')+p.id,busy?'在外':isKid?'培养':'交接','light',busy?'disabled':'')}</div>`;
    }).join('');
    return `<div class="pc-plan">
      <div class="pc-note"><b>现任家主　${h.name}</b><p>公账 ${fmt(g.money)} 两 · 家声 ${g.fame} · 在世 ${alive(g).length} 人</p>
      <small>皇帝 ${M.ruler(g)?.name||'外廷'}　首辅 ${C.chief(g)?.name||'未在本族'}。交接家业不改变这两项职务。</small></div>
      ${t?`<p class="pc-hint">${byId(g,t.id).name} · ${t.notified?'已成年，等候交接':'培养中'}　${M.attrs[t.track]} ${byId(g,t.id).s[t.track]} / ${t.goal}　${btn('pc:clear','撤销标记','plainLink')}</p>`:''}
      ${heading('三房与未完契书')}${g.housebook.rooms.map((r,i)=>line(Houses.defs[i].name,r?(r.lead?btn('pc:bio:'+r.lead,byId(g,r.lead).name,'plainLink'):'暂缺')+' · 房银 '+fmt(r.capital)+' 两':'尚未开房')).join('')}
      <p>${contracts.join('。')||'没有待还借款或未完契约'}。</p>
      ${heading('可接掌家业',grown.length+' 人')}${rows(grown)||'<p>暂无年满十八的下一代。可先培养子女或谱中较晚一辈的旁支。</p>'}
      ${heading('未成年培养对象',kids.length+' 人')}${rows(kids)||'<p>暂无适龄晚辈。家宅安排婚育，已婚且女方年过四十五、没有待产或休养限制，子女未满三人时，可付 30 两收养。</p>'}
      ${g.end?btn('endless','保留现任 · 继续无尽模式','solid block'):btn('close','继续当前日程','light block')}
    </div>`;
  }
  function ledger(g){
    const b=g.council.book;
    if(!b)return '';
    const amount=n=>fmt(n/90)+' 两';
    return `<details class="pc-detail"><summary>国库对账 · 自登基或旧档升级起</summary>
      ${line('期初余额',amount(b.opening))}${line('税赋',amount(b.taxes))}${line('其他入账',amount(b.extra))}
      ${line('公费与养护',amount(-b.publicCost))}${line('内帑拨款',amount(-b.grant))}${line('专项支出',amount(-b.out))}
      ${line('核算结余',amount(C.total(b)))}${line('拨款扣除宫费后归家银',amount(b.grant-b.palace))}
      <small>金额按日折算，保留不足一两的余数。修改器校订列入其他入账或专项支出。</small></details>`;
  }
  function votes(g,o){
    return `<div class="pc-votes">${o.votes.map(v=>`<div><b>${C.member(g,v.key).name}</b> <i class="${v.yes?'':'pc-no'}">${v.yes?'赞成':'保留'}</i><small>${v.why}</small></div>`).join('')}</div>`;
  }
  function cabinet(g,{btn}){
    const s=g.council,p=C.chief(g),a=s.case,m=C.motion(g),last=s.review;
    const court=g.court;
    const report=last?`<div class="pc-note"><b>上次考核 · ${byId(g,last.author).name}</b><p>${C.laws[last.k][0]} · ${{approved:'获准',denied:'驳回',vote:'留中'}[last.phase]}，官声 ${sign(last.delta)}</p></div>`:'';
    let casework='';
    if(a){
      const waiting=a.phase==='vote',why=C.why(g,a.k);
      casework=`${heading(C.laws[a.k][0],waiting?'待批复':a.phase==='approved'?'已批允':'已驳回')}
        <p>${byId(g,a.author).name}拟票 · ${lawText(C.laws[a.k])}</p>
        <p>${a.support} 人赞成 · 外廷参考通过率 ${a.odds}%${court?' · 由'+C.authority(g)+'亲裁':''}</p>${votes(g,a)}
        ${waiting?court?`<div class="pc-pair">${btn('pc:approve:1',why||'准奏','solid',why?'disabled':'')}${btn('pc:approve:0','驳回','light')}</div>`:btn('pc:approve:1','呈递外廷 · 查看批复','solid block'):''}
        <small>${waiting?'过季未批按留中处理，考核官声 −3。':'本案季末考核。已批允 +4，驳回 −1。'}</small>`;
    }else if(p&&m){
      casework=`${heading(m.subject+'奏疏','本季待拟')}<p>${m.title}</p>
      <div class="pc-pair">${m.options.map(k=>{
        const a=C.laws[k],o=C.opinion(g,k),why=C.used(g)?'本季已决':C.why(g,k);
        return `<article class="pc-option"><b>${a[0]}</b><p>${lawText(a)}</p>
          <details><summary>${o.support} 人赞成 · 预计 ${o.odds}%</summary>${votes(g,o)}</details>
          ${btn('pc:submit:'+k,why||'依此拟票','solid block',why?'disabled':'')}</article>`;
      }).join('')}</div><small>${court?'拟票后由本族君主批复，通过率仅作外廷参考。':'由外廷批复并承担国库收支，本族不能支配国帑。'}拟票占本季重大决策。</small>`;
    }else casework='<p>首辅未在本族。培养族人走文试路线，入阁拜相后可亲自拟票。</p>';
    return `<div class="pc-steps">拟票 <i>›</i> 同僚表态 <i>›</i> 批复 <i>›</i> 季末考核</div>
      ${heading(p?'首辅 · '+p.name:'内阁',p?btn('pc:seal','首辅交印 ›','plainLink'):'')}
      ${metric([['官声',s.prestige],...C.sides.map((n,i)=>[n,s.sides[i]])])}${casework}${report}`;
  }
  function ministries(g,v,{btn}){
    const s=g.council,i=v.office,key=s.seats[i],a=C.member(g,key),why=C.available(g);
    return `<div class="pc-ministries">${C.names.map((name,j)=>{
      const k=s.seats[j],m=C.member(g,k);
      return btn('pc:office:'+j,`<b>${name}</b><span>${m?m.name:'候补'}</span><small>${m?C.sides[m.side]+' · '+C.loyalty(g,k):'主官出缺'}</small>`,j===i?'is-on':'');
    }).join('')}</div>
    ${heading(C.names[i]+' · '+(a?a.name:'暂缺'),btn('pc:staff:'+i,'任免主官 ›','plainLink'))}
    ${a?`<p>${C.sides[a.side]}　办事 ${C.fit(g,key,i)}　忠诚 ${C.loyalty(g,key)} / 100</p>
      <small>${s.loyal[key]?.why||'依入仕时的信任与立场定初值'}。${a.p?'性情 · '+Houses.traits[a.p.mind.kind].name:''}</small>`:''}
    <div class="pc-pair">${[i*2,i*2+1].map(k=>{
      const law=C.laws[k],error=why||C.why(g,k);
      return btn('pc:law:'+k,`<b>${law[0]}</b><span>${coin(law[1])}</span><small>${law[5]}。民心 ${sign(law[3])}、官声 ${sign(law[4])}。</small><em>${error||'审阅诏令 ›'}</em>`,'pc-policy',error?'disabled':'');
    }).join('')}</div>
    ${i===5?btn('edict:0','修渠兴田 · 48 万两，水利 +1'+(g.court.works>=12?' · 已满级':g.court.treasury<480000?' · 库银不足':why?' · '+why:''),'light block',why||g.court.works>=12||g.court.treasury<480000?'disabled':''):''}
    ${i===1?'<p>当季税基调整 '+sign(C.rates(g).tax)+' 两。'+(s.nextTax?'下季另有赋税调整 '+sign(s.nextTax.value)+' 两。':'')+'</p>':''}
    ${i===3?btn('pc:page:war','调兵、议和与盟军接应 · 查看军报 ›','solid block'):''}
    ${s.build?`<p class="pc-hint">${C.laws[s.build.k][0]} · ${s.build.due-stamp(g)} 天后交验</p>`:''}
    ${metric([['书院名望',s.academy],['冤案风险',s.justice],['城防',s.wall+'/3'],['港口',s.port+'/3']])}
    <small>部职下方显示立场与忠诚。任免、拟票、出兵、六部决策和原有诏令合计每季一次。冤案风险达 50，每季民心 −3。</small>`;
  }
  function shortlist(g,i,{btn}){
    const s=g.council,why=C.available(g);
    return `<div class="pc-plan"><p>一人一部。任免占本季重大决策。新任忠诚 +6、本派支持 +4。任用族人另减清议 6、民心 2。原任离职忠诚 −6。</p>
      <small>族人须成年，健康至少 20，未退任，未担任三房管事、朝中要职或在外领兵、护航。</small>
      ${why?'<p class="pc-hint">'+why+'</p>':''}
      ${s.seats[i]?btn('pc:hire:'+i+':none','免去 '+C.member(g,s.seats[i]).name+' 职务','light block',why?'disabled':''):''}
      ${C.staff(g).map(k=>{
        const a=C.member(g,k);
        return `<div class="pc-line"><span><b>${a.name} · ${a.p?'族人':'外臣'}</b><small>${C.sides[a.side]}　办事 ${C.fit(g,k,i)}　忠诚 ${C.loyalty(g,k)}</small></span>${btn('pc:hire:'+i+':'+k,'授职','solid',why?'disabled':'')}</div>`;
      }).join('')}</div>`;
  }

  function front(g,v,{btn}){
    const w=g.council.army,a=w.active,now=stamp(g),r=Diplomacy.house(g,'r4'),z=Diplomacy.bond(g,'r4');
    const info=heading('辽东告急',a?'军令在途':g.t>=w.again?'候旨':'休整 '+(w.again-g.t)+' 季')+
      metric([['边防',w.border],['粮饷',w.grain],['军心',w.morale],['敌情',w.enemy]])+
      `<div class="pc-line"><span>机动官军 <b>${fmt(B.free(g))}</b> / ${fmt(w.total)}</span><span>疲劳 ${w.fatigue}</span></div>
      <p>${r.title} · ${B.ally(g)?'接应中，胜算 +8，盟约余 '+(z.ally-now)+' 天':'未结盟'}　${btn('env:detail:r4','查看名帖 ›','plainLink')}</p>`;
    let operations;
    if(a){
      const elapsed=now-a.start;
      operations=`<div class="pc-note"><b>${B.plans[a.k].name} · ${C.member(g,a.general).name}</b>
       <p>官军 ${fmt(a.men)} 人，随军私兵 ${a.escort} 人。已付 ${fmt(a.paid)} 两。</p>
       <div class="pc-progress"><i style="width:${elapsed/90*100}%"></i></div>
       <small>${elapsed} / 90 天 · ${a.stage==='road'?'距粮道抉择 '+(30-elapsed)+' 天':a.stage==='supply'?'押运粮秣':a.stage==='fast'?'轻装抢道':'遣使赴会'} · 预计胜算 ${B.outlook(g,a)}</small>
       <p>${date(g,a.start+90)}结算，军饷不再重复扣除。</p></div>`;
    }else{
      const gens=B.generals(g),general=gens.includes(v.general)?v.general:'e10';
      const count=World.freeSoldiers(g),guard=v.escort&&count>=30?30:0;
      operations=`<div class="pc-options"><label>领军或出使<select id="pc-general">${gens.map(k=>`<option value="${k}" ${k===general?'selected':''}>${C.member(g,k).name} · 武 ${C.fit(g,k,3)} / 文 ${C.fit(g,k,0)}</option>`).join('')}</select></label>
        <label>家族护送 · 可调 ${count} 人<select id="pc-escort"><option value="0">不派私兵</option><option value="30" ${guard?'selected':''} ${count<30?'disabled':''}>${count<30?'机动不足 30 人':'派 30 人 · 胜算 +5'}</option></select></label></div>
        <small>固守与增援第 30 天决定粮道，第 90 天结算。主将和护送私兵锁定到归队，议和不带兵。山口险峻，固守得地利，驰援翻山。轻装胜时损兵更多，族人主将有阵亡风险。驰援时若盟约维持至归队，好感 +6。</small>
        <div class="pc-pair">${B.plans.map((p,k)=>{
          const escort=k<2?guard:0,error=B.reason(g,k,general,escort);
          const odds=B.outlook(g,B.make(g,k,general,escort));
          return btn('pc:deploy:'+k+':'+general+':'+escort,`<b>${k===1&&B.ally(g)?'驰援盟友':p.name}</b><span>${coin(p.cost)} · ${fmt(p.men)} 人</span>
            <small>${p.desc}。${k===3?'':'胜算 '+odds+'。'}</small><em>${error||'核对军令 ›'}</em>`,'pc-policy',error?'disabled':'');
        }).join('')}</div>`;
    }
    return info+operations+(w.last?`<div class="pc-note"><b>上次战报 · ${date(g,w.last.at)}</b><p>${w.last.line}</p></div>`:'');
  }
  function history(g){
    const s=g.council;
    const blocks=(data)=>data.length?`<ol class="pc-timeline">${data.map(([time,title,text])=>`<li><small>${date(g,time)}</small><b>${title}</b><p>${text}</p></li>`).join('')}</ol>`:'<p>尚无记录。</p>';
    return ledger(g)+`<details class="pc-detail"><summary>内阁交印簿 · ${s.seals.length} 任</summary>
      ${blocks(s.seals.slice().reverse().map(r=>[r.since,byId(g,r.id).name,(r.inherited?'旧档接续 · ':'')+(r.until==null?'在任':'卸印于'+date(g,r.until))]))}</details>
      <details class="pc-detail"><summary>六部忠诚变动 · 最近 ${s.changes.length} 笔</summary>
      ${blocks(s.changes.map(r=>[r.at,C.member(g,r.key).name+' '+sign(r.delta),r.why]))}</details>`+
      heading('朝政纪事','近 '+s.news.length+' 则')+blocks(s.news.map(r=>[r.at,r.title,r.line]));
  }
  function panel(g,ctx){
    const {btn,imperial}=ctx,s=g.council,c=g.court,p=C.chief(g),v=view(g);
    if(!c&&!p&&!g.endless&&!s.seals.length)return '';
    const pages=[...(c?[['throne','朝政'],['ministries','六部']]:[]),['cabinet','内阁'],...(c?[['war','军报']]:[]),['history','纪事']];
    const page=pages.some(([key])=>key===v.page)?v.page:c?'throne':'cabinet';
    const group=s.army.active;
    return `<section class="pc-wrap">
      <div class="pc-banner"><div><small>${c?C.authority(g)+' · '+(s.regent?'代行诏令':'御前议政'):p?p.name+' · 内阁首辅':'家业传承'}</small>
        <b>江山与家业</b></div>${btn('pc:inherit','安排传承 ›','pc-stamp')}</div>
      <div class="pc-nav" style="--count:${pages.length}">${pages.map(([key,name])=>btn('pc:page:'+key,name,key===page?'is-on':'')).join('')}</div>
      <div class="pc-status"><span>${C.used(g)?s.case?.phase==='vote'?'待批复':'本季已决':'本季可议'}${c?' · 国库 '+fmt(c.treasury)+' 两':''}</span>
      ${c?btn('pc:page:war',group?'军报余 '+(group.start+90-stamp(g))+' 天 ›':g.t>=s.army.again?'辽东告急 ›':'边军休整','plainLink'):''}</div>
      ${s.guide?`<p class="pc-hint">${byId(g,s.guide.id).name} · ${s.guide.notified?'已成年，可交接':M.attrs[s.guide.track]+' '+byId(g,s.guide.id).s[s.guide.track]+' / '+s.guide.goal}</p>`:''}
      ${page==='throne'?imperial()+ledger(g):page==='ministries'?ministries(g,v,ctx):page==='war'?front(g,v,ctx):page==='cabinet'?cabinet(g,ctx):history(g)}
    </section>`;
  }
  function attach(g,render){
    for(const k of ['general','escort']){
      document.getElementById('pc-'+k)?.addEventListener('change',e=>{
        view(g)[k]=k==='escort'?Number(e.target.value):e.target.value;render(false);
      });
    }
  }
  function click(g,parts,ctx){
    const {btn,portrait,dialog,confirmDialog,closeDialog,persist,render,toast,meters}=ctx;
    const [,cmd,x,y,z]=parts,id=Number(x),p=byId(g,id),v=view(g),s=g.council;
    const done=(ok,msg)=>{
      if(!ok){toast('条件已变化，请重新核对。');return;}
      closeDialog();persist();if(!g.event)toast(msg||s.news[0]?.line||'已办妥。',3000);
    };
    switch(cmd){
      case 'page':v.page=x;render(false);document.querySelector('.pc-wrap')?.scrollIntoView({block:'start'});return;
      case 'office':v.office=id;render(false);return;
      case 'inherit':dialog('安排传承',heritage(g,ctx),'pc');return;
      case 'bio':
        dialog('传承人选',`<div class="pc-candidate">${portrait(p)}<div><b>${p.name} · ${age(g,p)} 岁</b><small>${M.title(g,p)} · ${M.relation(g,p)}</small></div></div>
          ${meters(p)}<p>${Houses.traits[p.mind.kind].name} · 信任 ${p.mind.trust} · 心愿 ${Houses.interests[p.mind.wish]}</p>${btn('pc:inherit','返回传承名册','solid block')}`,'pc');return;
      case 'train':
        dialog('为'+p.name+'定下目标',`<p>成年当日会提醒一次。培养方向只作标记，仍需安排日程，现任家主继续掌家。</p><div class="pc-plan">${[0,1,5].map(i=>btn('pc:guide:'+id+':'+i,M.attrs[i]+' · '+p.s[i]+' → '+Math.min(200,Math.max(75,p.s[i]+18)),'light block')).join('')}${btn('pc:inherit','返回名册','plainLink')}</div>`,'pc');return;
      case 'guide':done(C.continueGame(g,'guide',id,+y),'已记下目标，成年时提醒。');return;
      case 'clear':done(C.continueGame(g,'clear'),'培养标记已清除。');return;
      case 'handover':confirmDialog('核对家业交接',C.head(g).name+' → '+p.name+'。现任家主卸下家务，新家主成为当前人物。家银 '+fmt(g.money)+' 两、三房、盟约与债务一并延续。皇位及首辅不变。'+(g.end?'确认后进入无尽模式。':''),'pc:pass:'+id,'确认交接','pc:inherit');return;
      case 'pass':done(C.continueGame(g,'pass',id),p.name+'接掌家业。');return;
      case 'seal':{
        const list=alive(g).filter(q=>C.eligibleChief(g,q));
        dialog('移交首辅印信',`<p>成年本族人文职达进士或智慧满 90，健康至少 20，且无冲突职务时可接印。原首辅致仕，家主、皇位均不变。</p>
          ${s.case?.phase==='vote'?'<p>请先处理待批奏疏。</p>':list.map(q=>btn('pc:sealAsk:'+q.id,q.name+' · '+M.title(g,q)+' · 智慧 '+q.s[0],'light block')).join('')||'<p>暂无合资格族人。</p>'}`,'pc');return;
      }
      case 'sealAsk':confirmDialog('确认交印',C.chief(g).name+'致仕，'+p.name+'接任首辅。','pc:give:'+id,'确认交印','pc:seal');return;
      case 'give':done(C.passSeal(g,id),'已交接内阁印信。');return;
      case 'staff':dialog(C.names[id]+'任免',shortlist(g,id,ctx),'pc');return;
      case 'hire':done(C.appoint(g,id,y==='none'?'':y));return;
      case 'law':confirmDialog(C.laws[id][0],lawText(C.laws[id])+'本季重大决策仅一次。','pc:order:'+id,'颁行','close');return;
      case 'order':done(C.order(g,id));return;
      case 'submit':done(C.propose(g,id),'同僚已表态，请查阅批复。');return;
      case 'approve':done(C.approve(g,!!id));return;
      case 'deploy':{
        const a=B.make(g,id,y,+z);
        confirmDialog('核对军令',B.plans[id].name+' · '+coin(a.paid)+'。'+(id===3?B.plans[id].desc:
          C.member(g,y).name+'领命，官军 '+a.men+' 人，护送私兵 '+z+' 人。预计成功率 '+B.outlook(g,a)+'。90 天后结算，失利可能损兵两成、民心 −6、辽东影响 −6。'+(id<2&&y.startsWith('p')?'若选择轻装，族人主将另有 6% 阵亡风险。':''))+'本季不能再颁诏令。','pc:launch:'+id+':'+y+':'+z,'确认军令','close');return;
      }
      case 'launch':done(B.launch(g,id,y,+z));return;
    }
  }
  return {panel,click,attach};
})(Ming,Council,Campaign);
