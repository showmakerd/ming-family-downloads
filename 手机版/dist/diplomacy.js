/* 大明世家 · 世家风云。双边契书以绝对日计时，意图只在季末生成。 */
globalThis.Diplomacy=(M=>{
  'use strict';

  const {byId,age,stamp,clamp,choice,log,addStat}=M;
  const ids=['r1','r2','r3','r4','r5'];
  const defs={
    r1:['丝织','春绸销往两京，重商路也重交期。','绸庄争单','绸价看涨，愿合售。',690,55,96],
    r2:['票号','票号遍布九边，肯放贷也会追债。','票号拆借','库银充盈，正寻借主。',900,68,70],
    r3:['书院','雅集论经，常邀各府子弟切磋。','书院邀讲','学馆新开，正在延师。',510,90,56],
    r4:['边军','镇守关隘，凭军功换取守备。','边镇演武','边烽未息，欲邀联防。',610,77,220],
    r5:['海贸','熟悉风信与水道，愿与商船共担风浪。','联船护航','南风将至，盼结船队。',780,59,125]
  };
  const house=(g,id)=>g.world.rivals.find(r=>r.id===id);
  const region=(g,r)=>g.world.regions.find(q=>q.id===r.region);
  const key=(a,b)=>[a,b].sort().join('_');
  const bond=(g,a,b='home')=>g.diplomacy.links[key(a,b)];
  // 季末先结清刚刚过去的守约期。当天回到界面时，新一季已可自由行动。
  const truce=(g,id,closing=false)=>!!g.diplomacy&&Math.max(bond(g,id).ally,bond(g,id).peace)>stamp(g)-Number(closing&&g.t>0);
  const active=r=>!!r&&['active','independent'].includes(r.status)&&!r.bastards.some(b=>b.regency&&b.death==null)&&
    !!member(r,r.headKey)&&member(r,r.headKey).death==null;
  const head=g=>byId(g,g.head);
  const member=(r,id)=>r.ladies.find(l=>l.id===id)||r.bastards.find(b=>b.id===id);
  const cap=(list,item,n)=>{list.unshift(item);if(list.length>n)list.length=n;};
  const news=(g,line)=>cap(g.diplomacy.news,{day:stamp(g),line},32);
  function update(g,a,text,aff=0,credit=0,b='home'){
    const z=bond(g,a,b),old=z.affinity,rep=z.credit;
    z.affinity=clamp(old+aff,-100,100);z.credit=clamp(rep+credit);
    const line=text+(old!==z.affinity?' · 好感 '+M.sign(z.affinity-old):'')+(rep!==z.credit?' · 信誉 '+M.sign(z.credit-rep):'');
    cap(z.history,{day:stamp(g),line},8);
    news(g,line);
    if(b==='home')log(g,'宗族',house(g,a).title+' · 往来',line);
  }
  function createRelative(r,sex,years,name,parent){
    const n=++r.serial,letters=['景','怀','云','怀','知','元','之','令','守','绍'];
    const endings=sex?'月棠柔雪竹宁霜蕙瑛兰':'行远章言清山修文亭衡';
    const l={id:r.id+'_n'+n,sex,name:name||r.surname+letters[Math.floor(n/10)%10]+endings[n%10],
      role:sex?'族女':'族子',age:years,face:(n*3+r.power)%9,s:[53,41,80,72,75,64],
      genes:[{id:['fortune','fortune','genius','martial','vital'][ids.indexOf(r.id)],tier:1,chain:1}],
      affection:0,seduced:false,seduceAt:-1,loverId:0,pregnant:null,eligible:!!parent,parentKey:parent||''};
    r.ladies.push(l);
    return l;
  }
  function init(g){
    if(!g.world||g.diplomacy)return;
    const d=g.diplomacy={version:1,links:{},news:[],queue:[],seed:(g.seed^0x591c384b)>>>0,last:g.t,
      invited:-1,next:g.t+4,tea:null,loan:null,cover:false};
    const all=['home',...ids];
    for(const [i,a] of all.entries())for(const b of all.slice(i+1))
      d.links[key(a,b)]={affinity:0,credit:60,visit:-1,task:-1,ally:0,peace:0,aided:false,trade:0,history:[]};
    for(const r of g.world.rivals){
      const [,,,intent,cash,fame,troops]=defs[r.id];
      Object.assign(r,{intent,cash,fame,troops,serial:0});
      const lord=r.ladies.find(l=>l.name===r.heirName&&l.sex===0);
      const ruler=r.bastards.find(b=>b.death==null&&(b.regency||b.ascended||b.independent));
      const leader=ruler||createRelative(r,0,Math.min(75,Math.max(49,(lord?.age||23)+24)),r.headName===r.heirName?null:r.headName);
      r.headKey=leader.id;
      const heir=lord||createRelative(r,0,24,r.heirName,r.headKey);
      heir.eligible=true;heir.parentKey=!ruler&&leader.age-heir.age>=18?r.headKey:'';r.heirKey=heir.id;
      const daughter=createRelative(r,1,20,r.surname+['锦书','玉筠','静姝','怀瑾','南音'][ids.indexOf(r.id)],r.headKey);
      if(ruler)daughter.parentKey='';
    }
    sync(g);
  }
  function sync(g){
    // 入谱后只按 personId 回查，不再给另一份人物副本推进年龄。
    for(const r of g.world.rivals){
      for(const l of r.ladies)if(l.personId){
        const p=byId(g,l.personId);
        l.name=p.name;l.age=age(g,p);l.face=p.face;l.death=p.death;
      }
      for(const b of r.bastards){
        const l=member(r,b.otherId);
        if(l)b.otherName=l.name;
      }
      if(r.status==='annexed')continue;
      const ruler=r.bastards.find(b=>b.death==null&&(b.regency||b.ascended||b.independent));
      if(ruler){
        r.headKey=ruler.id;r.headName=ruler.regency?'族老摄政':ruler.name;
      }else{
        let leader=r.ladies.find(l=>l.id===r.headKey&&l.death==null&&!l.personId);
        if(!leader){
          leader=r.ladies.find(l=>l.id===r.heirKey&&l.death==null&&!l.personId)||createRelative(r,0,34);
          leader.eligible=false;
          r.headKey=leader.id;
          news(g,r.title+'改立'+leader.name+'掌家，旧契照行。');
        }
        r.headName=leader.name;
      }
      for(const sex of [0,1]){
        let l=r.ladies.find(l=>l.sex===sex&&l.eligible&&!l.personId&&l.death==null&&l.age<50);
        if(!l){
          // 无合适嫡嗣时由旁系递补，不把成年的堂亲记作少年家主的子女。
          l=createRelative(r,sex,20+sex);
          l.eligible=true;
        }
        if(!sex){r.heirKey=l.id;r.heirName=l.name;}
      }
    }
  }
  function kin(g,p,r){
    // 只沿血亲与归宗父母向上查。配偶的姻亲关系不会错误传给兄弟姐妹。
    const seen=new Set(),stack=[p];
    while(stack.length){
      const q=stack.pop();
      if(!q||seen.has(q.id))continue;
      seen.add(q.id);
      if(q.origin?.rival===r.id||r.bastards.some(b=>b.personId===q.id||b.id===q.foreignKin?.key))return true;
      stack.push(...q.parents.map(id=>byId(g,id)));
    }
    return false;
  }
  function refusal(g,r,p,l){
    if(!active(r))return '对方暂不能议亲';
    if(l&&M.alive(g).some(q=>q.name===l.name))return '与族人重名，请先更名再议亲';
    if(!p||!p.kin||!l||!r.ladies.includes(l)||!l.eligible||l.personId||l.id===r.headKey)return '已入谱或身份不合';
    if(p.death!=null||l.death!=null||age(g,p)<18||l.age<18||p.sex===l.sex)return '须双方在世、成年且异性';
    if(M.spouse(g,p)||l.seduced||l.pregnant||g.expect.some(e=>e.parents.includes(p.id))||World.expecting(g,p))return '已有婚配、私约或正在待产';
    if(p.familyAt>stamp(g))return '尚在守丧或休养';
    if(Houses.remote(g,p))return '随船在外，尚未归来';
    if(kin(g,p,r))return '两家有直系或同宗血缘，避亲不婚';
    if(bond(g,r.id).affinity<30)return '两家好感未满 30';
    if(bond(g,r.id).wedding===g.t)return '两府本季已结亲，来季再议';
    const m=p.mind;
    if(m.trust<40)return p.name+'信任不足 40，想先谈谈';
    if(p.s[2]<35||p.s[3]<30||m.wish===5&&m.trust<60)return p.name+'想先休养身心';
    if(m.kind===0&&m.wish===0&&m.trust<55)return p.name+'一心向学，暂不愿议亲';
    if(Math.abs(age(g,p)-l.age)>22)return l.name+'顾虑年岁相差过大';
    if(bond(g,r.id).credit<40)return l.name+'担心本家失信';
    return '';
  }
  function marry(g,r,p,l){
    const q=M.makePerson(g,l.sex,r.surname,p.gen,l.age,[],true);
    Object.assign(q,{name:l.name,face:l.face,s:l.s.slice(),genes:l.genes.map(x=>({...x})),life:Math.max(q.life,l.age+6),
      origin:{rival:r.id,key:l.id}});
    M.wed(g,p,q);
    l.personId=q.id;bond(g,r.id).wedding=g.t;
    sync(g);
    update(g,r.id,p.name+'与'+r.title+l.name+'结为夫妇，婚书入谱。',12,5);
  }

  const services={
    r1:'竞价抢单 · 投 16 两，胜收 38 两，败收 8 两。好感 −5',
    r2:'拆借 60 两 · 180 天后还 66 两，逾期加收 6 两',
    r3:'互派学生 · 束脩 10 两，智慧 +4，两家家声 +2',
    r4:'派 20 人驻辽东 · 操练 +5、家声 +4，可在舆图撤防',
    r5:'预付 8 两 · 下次出航平安率 +6，平安多收 16 两，遇险补一半货损'
  };
  const charges={visit:8,trade:30,peace:24,r1:16,r2:0,r3:10,r4:0,r5:8};
  const student=g=>M.alive(g).filter(p=>age(g,p)>=6&&!Houses.remote(g,p)&&p.s[0]<200)
    .sort((a,b)=>age(g,a)-age(g,b)||a.id-b.id)[0];
  const odds=g=>clamp(35+Math.floor((head(g).s[0]+head(g).s[5])/5),35,90);
  const ongoing=t=>t&&['signed','repair','delay'].includes(t.state);
  const canTea=g=>!g.diplomacy.tea&&active(house(g,'r1'))&&(g.property[1]>0||g.housebook?.rooms[0]?.terms>0);
  function reason(g,cmd,r,p,l){
    if(!r)return '未找到此世家';
    const d=g.diplomacy,z=bond(g,r.id),cost=charges[cmd==='service'?r.id:cmd]||0;
    if(!active(r)&&cmd!=='repay'&&cmd!=='break')return '摄政、归附或吞并期间不签新约';
    if(head(g)?.death!=null)return '等待新家主接任';
    if(g.money<cost)return '公账不足 '+cost+' 两';
    switch(cmd){
      case 'visit':return z.visit===g.t?'本季已拜访':'';
      case 'trade':return z.trade?'已有商契在途':z.affinity<10?'好感需 10':r.cash<30?'对方缺少货本':'';
      case 'marry':return refusal(g,r,p,l);
      case 'ally':return truce(g,r.id)?'已有盟约或停战中':z.affinity<50||z.credit<60?'好感需 50、信誉需 60':'';
      case 'aid':return z.ally<=stamp(g)?'须先结盟':z.aided?'本盟已请援':r.cash<40?'对方库银不足':'';
      case 'peace':return truce(g,r.id)?'尚在约期':z.affinity>=0&&r.hostility<60?'交恶或敌意达 60 方可和谈':'';
      case 'break':return truce(g,r.id)||z.trade||r.id==='r1'&&ongoing(d.tea)?'':'暂无可解除的契书';
      case 'repay':return r.id!=='r2'||!d.loan?'尚无借款':g.money<d.loan.amount?'公账不足以还清':'';
      case 'service':
        if(z.task===g.t)return '本季已办过';
        if(r.id==='r1'&&truce(g,r.id))return '约期内不竞价';
        if(r.id==='r2')return d.loan?'请先还清借款':z.credit<45?'信誉需 45':r.cash<60?'票号暂缺银两':'';
        if(r.id==='r3'&&!student(g))return '暂无可就学的族人';
        if(r.id==='r4'&&World.freeSoldiers(g)<20)return '需机动私兵 20 人';
        if(r.id==='r5'&&d.cover)return '已预订下一航次';
        return '';
      default:return '未知交涉';
    }
  }
  function service(g,r){
    const id=r.id,d=g.diplomacy,w=g.world;
    bond(g,id).task=g.t;
    let line,aff=5;
    if(id==='r1'){
      const won=M.random(g,1,100)<=odds(g),gain=won?38:8;
      g.money+=gain;aff=-5;line='竞得绸单，回银 38 两。';
      if(!won){r.cash+=8;line='压价落败，只收回 8 两。';}
    }else if(id==='r2'){
      r.cash-=60;g.money+=60;
      if(g.economy)Economy.post(g,'借款',60,'票号借入本金');
      d.loan={due:stamp(g)+180,amount:66,late:false};
      line='借得 60 两，180 天后到期自动还 66 两。';aff=0;
    }else if(id==='r3'){
      const p=student(g),before=p.s[0];addStat(p,0,4);r.cash+=10;
      r.fame+=2;g.fame+=2;line=p.name+'赴书院听讲，智慧 +'+(p.s[0]-before)+'，两家家声各 +2。';
    }else if(id==='r4'){
      World.station(g,r.region,20);w.training=clamp(w.training+5);g.fame+=4;
      line='合练守军，辽东增驻 20 人，家声 +4。';
    }else{
      if(g.economy)Economy.post(g,'运输',-8,'岭南联船保费');
      r.cash+=8;d.cover=true;line='已付 8 两，下一航次由岭南商船护送。';
    }
    update(g,id,r.title+' · '+line,aff);
    return line;
  }
  function sail(g,v){
    if(!g.diplomacy?.cover)return;
    v.convoy=true;g.diplomacy.cover=false;
  }
  function dock(g,v,ok,gain){
    const amount=ok?16:Math.ceil(Math.max(0,v.cost-gain)/2),r=house(g,'r5');
    r.cash=Math.max(0,r.cash+(ok?8:-amount));
    update(g,r.id,r.title+(ok?'合船分利':'分担海损')+'，多收 '+amount+' 两。',3,2);
    return amount;
  }
  function repay(g){
    const d=g.diplomacy,t=d.loan,r=house(g,'r2');
    if(g.economy){
      Economy.post(g,'还本',-60,'票号还本');
      Economy.post(g,'利息',60-t.amount,t.late?'含逾期利息':'票号付息',60-t.amount);
    }
    g.money-=t.amount;r.cash+=t.amount;d.loan=null;
    update(g,r.id,'向'+r.title+'清偿 '+t.amount+' 两。',t.late?0:6,t.late?2:5);
  }
  function contest(g,r,force){
    if(!active(r))return;
    r.attacked=g.t+1;
    update(g,r.id,'本族在'+World.regionName(r.region)+(force?'动兵威慑':'抢占商路')+'，'+r.title+'拟加固守备。',force?-15:-6);
  }
  function relief(g){
    const r=house(g,'r4');
    if(!active(r)||bond(g,r.id).ally<=stamp(g))return;
    r.fame+=4;
    update(g,r.id,'辽东官军驰援，'+r.title+'稳住守备，家声 +4。',6,2);
  }
  function breach(g,r){
    const z=bond(g,r.id),trade=z.trade;
    z.trade=z.ally=z.peace=0;
    if(trade){
      r.cash+=30;
      if(g.economy)Economy.post(g,'商契',0,r.title+' · 违约损失',-30);
    }
    update(g,r.id,'撕毁与'+r.title+'的契书，互保中止。'+(trade?'我方货本 30 两损失，对方收回本金。':''),-30,-20);
  }
  function penalty(g,id,resale=false){
    return '好感 −30、信誉 −20，取消盟约和停战。'+(bond(g,id).trade?'通商作废，我方损失货本 30 两。':'')+
      (id==='r1'&&ongoing(g.diplomacy.tea)?(resale?'立即转售收回 50 两':'自行解约不返已付茶银')+'，继任者将被追讨。':'')+
      (id==='r2'&&g.diplomacy.loan?'欠款仍须归还。':'');
  }
  function handle(g,cmd,id,pid,lid,confirmed=false){
    if(g.end||g.event)return '请先处理当前事件。';
    const r=house(g,id),p=byId(g,+pid),l=r&&member(r,lid),err=reason(g,cmd,r,p,l);
    if(err)return err;
    const z=bond(g,id),d=g.diplomacy;
    if(cmd==='break'){
      if(!confirmed)return penalty(g,id);
      if(id==='r1'&&ongoing(d.tea))finishTea(g,true,false);
      else breach(g,r);
      return '已按契书清算。';
    }
    g.money-=charges[cmd==='service'?id:cmd]||0;
    switch(cmd){
      case 'visit':z.visit=g.t;update(g,id,'拜访'+r.title+'，'+r.intent,4);return r.intent;
      case 'trade':
        if(g.economy)Economy.post(g,'商契',-30,r.title+' · 订立商契');
        z.trade=stamp(g)+90;r.cash-=30;
        update(g,id,'与'+r.title+'各出 30 两，90 天后各收 42 两。');break;
      case 'ally':z.ally=stamp(g)+360;z.aided=false;update(g,id,'与'+r.title+'结盟四季，彼此不争地。');break;
      case 'aid':z.aided=true;r.cash-=40;g.money+=40;update(g,id,r.title+'援银 40 两。');break;
      case 'peace':
        r.cash+=24;r.hostility=Math.max(0,r.hostility-25);z.peace=stamp(g)+180;
        update(g,id,'赔银 24 两，'+r.title+'同意停争两季。',8);break;
      case 'marry':marry(g,r,p,l);break;
      case 'repay':repay(g);break;
      case 'service':return service(g,r);
    }
    return z.history[0].line;
  }

  // 借款、茶约、商契各自订立截止日。只在引擎切片处入账。
  const pending=g=>!!g.diplomacy?.queue.length;
  const follow=(g,t)=>t&&['kept','broken'].includes(t.state)&&!t.reply&&g.head!==t.signer;
  function enqueue(g,token){
    const q=g.diplomacy.queue;
    if(!q.includes(token)&&g.event?.envoy!==token)q.push(token);
  }
  function nextStop(g,days){
    const d=g.diplomacy,t=d.tea,now=stamp(g);
    let stop=days;
    if(pending(g)||follow(g,t)||canTea(g)&&d.invited!==g.t)stop=1;
    for(const n of [t?.state==='signed'?t.start+45:ongoing(t)?t.due:0,d.loan?.due,...ids.map(id=>bond(g,id).trade)])
      if(n>now)stop=Math.min(stop,n-now);
    return stop;
  }
  function when(g,n){
    const [year,season]=M.date(g,Math.floor(n/90));
    return year+season+'第'+(n%90+1)+'日';
  }
  function finishTea(g,broken,resale=true){
    const t=g.diplomacy.tea,r=house(g,'r1');
    if(!ongoing(t))return;
    const delayed=t.state==='delay',gain=broken?(resale?50:0):delayed?48:60;
    if(broken)breach(g,r);
    else{
      g.money+=gain;
      update(g,r.id,r.title+'验茶付清 '+gain+' 两，公账净得 18 两。',delayed?3:10,4);
    }
    Object.assign(t,{state:broken?'broken':'kept',end:stamp(g),received:gain,settler:g.head,receiver:r.headName,net:gain-t.paid});
    if(g.economy)Economy.post(g,'茶约',gain,'一纸茶约 · '+(broken?'解约':'收讫'),t.net);
    if(broken){t.decider=g.head;t.decision=resale?'转售':'撤单';t.decided=stamp(g);}
    if(follow(g,t))enqueue(g,'letter');
  }
  function settle(g){
    const d=g.diplomacy,t=d.tea,now=stamp(g);
    for(const id of ids){
      const z=bond(g,id),r=house(g,id);
      if(z.trade&&now>=z.trade){
        z.trade=0;g.money+=42;r.cash+=42;
        if(g.economy)Economy.post(g,'商契',42,r.title+' · 商契回款',12);
        update(g,id,'与'+r.title+'的商契交割，双方各收 42 两。',6,3);
      }
    }
    if(t?.state==='signed'&&now>=t.start+45)enqueue(g,'rain');
    else if(ongoing(t)&&now>=t.due)finishTea(g,false);
    if(d.loan&&now>=d.loan.due){
      if(g.money>=d.loan.amount)repay(g);
      else if(g.opening?.grace){
        g.opening.grace=false;d.loan.due=now+90;
        update(g,'r2','凭旧年保书免息展期 90 天，仍还 '+d.loan.amount+' 两。');
        Scenarios.note(g,'保书兑现','晋中票号延至'+when(g,d.loan.due)+'收款。');
      }else{
        if(!d.loan.late){
          d.loan.late=true;d.loan.amount+=6;
          update(g,'r2',house(g,'r2').title+'遣人催款，展期一季，加收 6 两一次。',-10,-12);
        }else news(g,'票号催还欠银 72 两，下一季再扣。');
        d.loan.due=now+90;
      }
    }
    if(follow(g,t))enqueue(g,'letter');
    if(canTea(g)&&d.invited!==g.t){
      enqueue(g,'tea');d.invited=g.t;d.next=Math.max(d.next,g.t+4);
    }
  }
  function event(g,token){
    const t=g.diplomacy.tea,r=house(g,'r1'),who=r.title+r.headName;
    const make=(title,story,...opts)=>({id:g.head,kind:'宗族',title,story,opts,envoy:token});
    if(token==='tea'&&canTea(g))return make('一纸茶约 · 春茶来信',
      who+'送来一方茶样。「春水初生，愿托贵府备一船新茶。」从公账锁定 30 两，90 天后（'+when(g,stamp(g)+90)+'）交割。途中若遇风雨，可议延期。此约由后人承继。',
      choice('落印承单 · 公账出银',[],-30),choice('婉辞这笔生意'));
    if(token==='rain'&&t?.state==='signed'&&stamp(g)>=t.start+45)return make('一纸茶约 · 雨打茶篓',
      '第 45 天，夜雨浸坏了半船新茶。'+byId(g,t.signer).name+'签下的契书还在，'+who+'等候回音。补货可如期交割，延期不用再垫银。转卖将解除双方商契、盟约及停战，后人还要面对旧账。',
      choice('补货 · 原期收 60 两，好感 +10',[],-12),choice('延期 30 天 · 收 48 两，好感 +3'),
      choice('转卖毁约 · 信誉 −20、好感 −30',[],50));
    if(token==='letter'&&follow(g,t)){
      const kept=t.state==='kept';
      return make(kept?'一纸茶约 · 两家联营':'一纸茶约 · 故纸追银',
        r.title+'递来'+byId(g,t.signer).name+'当年签的茶约。'+(kept?'「当年贵府守信，今日愿合开茶行。」共用旧商路，先收分红 24 两。':'「当年贵府中途毁约，误了我们交货。请补偿 20 两。」偿付可恢复好感 15、信誉 10。'),
        kept?choice('联营 · 共用茶路',[],24,5):choice('代偿旧债',[],-20),choice(kept?'留作世交':'不认旧债 · 好感 −5'));
    }
    const a=house(g,token);
    if(!active(a)||g.diplomacy.invited!==g.t)return null;
    const offers={
      r1:['新绸待售，借贵府铺面展货，可先分润 12 两。','借铺合售',12,0],
      r2:['票号欲开分柜，愿以 10 两换贵府引荐。','代为引荐',10,0],
      r3:['请贵府家主赴书院讲学，添智慧 3、家声 2。','登坛讲学',0,2],
      r4:['边墙失修，愿出银 8 两相助否？守军将来府演武，操练 +6、家声 +4。','助修城垣',-8,4],
      r5:['新航图绘成，借贵府抄录，愿付润笔 10 两。','共绘航图',10,0]
    };
    const [line,label,money,fame]=offers[token];
    return make(a.title+' · '+defs[token][2],a.headName+'来信。'+line+' 接受后好感 +6，婉拒不影响关系。',
      choice(label,token==='r3'?[3]:[],money,fame),choice('婉言回绝'));
  }
  function validEvent(g,e){
    const expected=event(g,e.envoy);
    return !!expected&&expected.id===e.id&&JSON.stringify(expected.opts)===JSON.stringify(e.opts);
  }
  function pull(g){
    while(pending(g)){
      const e=event(g,g.diplomacy.queue.shift());
      if(e)return e;
    }
    return null;
  }
  function resume(g){
    if(g.end||g.event)return;
    if(follow(g,g.diplomacy.tea))enqueue(g,'letter');
    if(!pending(g))return;
    g.event=pull(g);
    if(pending(g))g.inbox={actor:g.head,queue:['diplomacy']};
  }
  function answer(g,e,i){
    const d=g.diplomacy,t=d.tea,id=e.envoy,r=house(g,'r1'),now=stamp(g);
    if(id==='tea'){
      if(g.economy&&!i)Economy.post(g,'茶约',-30,'一纸茶约 · 现金备货');
      d.tea={state:i?'declined':'signed',start:now,signer:g.head,partner:r.headName,partnerKey:r.headKey,due:now+90,paid:i?0:30};
      update(g,'r1',i?'婉拒'+r.title+'的春茶订单。':head(g).name+'与'+r.title+'签下春茶订单，公账付 30 两，'+when(g,now+90)+'交割。');
    }else if(id==='rain'){
      if(i===2){finishTea(g,true);return;}
      if(typeof Chronicle!=='undefined')Chronicle.add(g,'rain',[g.head],'雨打茶篓',i?'延期':'补货');
      Object.assign(t,{state:i?'delay':'repair',decision:i?'延期':'补货',decider:g.head,decided:now});
      if(i)t.due+=30;else t.paid+=12;
      if(g.economy&&!i)Economy.post(g,'茶约',-12,'一纸茶约 · 雨损补茶');
      update(g,'r1',head(g).name+'决定'+t.decision+'，改在'+when(g,t.due)+'交割。');
    }else if(id==='letter'){
      const kept=t.state==='kept';
      t.reply={day:now,who:g.head,text:e.opts[i].label,money:e.opts[i].money};
      update(g,'r1',head(g).name+'回覆'+r.title+'的旧茶约，'+t.reply.text+'。',kept?(i?0:12):(i?-5:15),!kept&&!i?10:0);
    }else{
      if(id==='r4'&&!i)g.world.training=clamp(g.world.training+6);
      update(g,id,(i?'婉拒':'应下')+house(g,id).title+'之邀。',i?0:6);
    }
  }
  function auto(g){
    const e=g.event;
    return M.resolve(g,e.envoy==='rain'?1:e.opts[0].money+g.money<40&&e.opts[0].money<0?1:0);
  }

  // 同季的意图先全部写入临时表，后结算。双方各自发起的交涉不会重复计账。
  function planSeason(g){
    const d=g.diplomacy,plans=[],roster=ids.map(id=>house(g,id)).filter(active);
    const roll=n=>{d.seed=(Math.imul(d.seed,1664525)+1013904223)>>>0;return Math.floor(d.seed/4294967296*n);};
    const draw=roster.map(r=>{
      const others=roster.filter(b=>b!==r);
      return {r,b:others[roll(others.length)],die:roll(100),lot:roll(1000)};
    });
    const candidate=d.next<=g.t&&!canTea(g)&&d.invited!==g.t&&draw.filter(({r})=>
      r.cash>=100&&r.attacked!==g.t&&bond(g,r.id).affinity>=0).sort((a,b)=>b.lot-a.lot)[0];
    for(const a of draw){
      const {r,b,die}=a,reg=region(g,r),z=bond(g,r.id),pair=b&&bond(g,r.id,b.id);
      let act;
      if(r.attacked===g.t)act='defend';
      else if(r.cash<100)act='rest';
      else if(a===candidate)act='invite';
      else if(!truce(g,r.id,true)&&reg.rivalCtrl<100&&reg.garrison<50&&
        (die<(r.id==='r4'||r.id==='r5'?32:15)||z.affinity<0&&die<65))act='land';
      else if(b&&b.cash>=30&&die<79){
        if(r.id==='r2'&&b.cash<120)act='fund';
        else if(pair.affinity>=25&&pair.ally<=stamp(g)&&r.cash>500)act='ally';
        else if(pair.ally<=stamp(g)&&die<40&&r.cash<800)act='quarrel';
        else act='trade';
      }else act='work';
      plans.push({...a,act});
    }
    return plans;
  }
  function afterSeason(g){
    const d=g.diplomacy;
    if(d.last>=g.t)return;
    d.last=g.t;
    // 未曾投递的普通请帖只在当季有效，交割与回信始终保留。
    d.queue=d.queue.filter(q=>!ids.includes(q));
    for(const r of g.world.rivals){
      if(r.status==='annexed')continue;
      for(const l of r.ladies)if(!l.personId&&l.death==null&&!l.pregnant&&l.age>=78)l.death=g.t;
      r.ladies=r.ladies.filter(l=>l.death==null||l.personId||l.id===r.headKey||r.bastards.some(b=>b.otherId===l.id)||
        d.tea?.partnerKey===l.id||g.t-l.death<=4);
    }
    sync(g);
    const plans=planSeason(g),used=new Set();
    for(const {r,b,act} of plans){
      const id=r.id;
      r.actionAt=g.t;
      r.intent=defs[id][3];
      const report=line=>{r.intent=line;news(g,r.title+' · '+line);};
      if(act==='defend'){
        r.troops+=6;r.cash=Math.max(0,r.cash-8);
        report('商路受压，增募 6 人守土。');
      }else if(act==='rest'){
        r.cash+=50;report('库银告急，收租休整，回银 50 两。');
      }else if(act==='invite'){
        d.invited=g.t;d.next=g.t+4;enqueue(g,id);
        report('遣使拜访'+g.house+'氏，商议'+defs[id][2]+'。');
      }else if(act==='land'){
        const reg=region(g,r),old=reg.player;
        const amount=World.share(reg,'rivalCtrl',r.troops>=160?4:2);
        r.cash-=12;
        r.intent='争夺'+World.regionName(reg.id)+'，影响力 +'+amount+'。';
        update(g,id,r.title+'欲扩张据点，'+r.intent+(reg.player<old?'本族失去 '+(old-reg.player)+' 点。':''),reg.player<old?-6:0);
      }else if(act==='work'||used.has(key(id,b.id))){
        r.cash+=id==='r2'?14:9;
        if(id==='r3')r.fame+=2;
        if(id==='r4')r.troops+=3;
        news(g,r.title+'经营'+defs[id][0]+'，回银 '+(id==='r2'?14:9)+' 两。');
      }else{
        used.add(key(id,b.id));
        const link=(line,n,c=0)=>{
          r.intent=line;
          update(g,id,r.title+line,n,c,b.id);
        };
        if(act==='ally'){
          bond(g,id,b.id).ally=stamp(g)+360;
          link('因往来已久，与'+b.title+'缔盟四季。',5,3);
        }else if(act==='fund'){
          r.cash-=25;b.cash+=25;
          link('见'+b.title+'短银，资助 25 两。',8);
        }else if(act==='quarrel'){
          const win=r.power+r.fame+r.troops>b.power+b.fame+b.troops;
          r.cash=Math.max(0,r.cash-6);b.cash=Math.max(0,b.cash-6);
          (win?r:b).fame+=2;
          link('为抢商路与'+b.title+'起争端，双方各损 6 两，'+(win?r:b).title+'占先。',-9,-3);
        }else{
          r.cash+=12;b.cash+=12;
          link('因'+defs[id][0]+'有余利，与'+b.title+'通商，各得 12 两。',6,2);
        }
      }
    }
  }
  function valid(g){
    const d=g.diplomacy,n=Number.isSafeInteger,pos=v=>n(v)&&v>=0,ref=i=>!!byId(g,i);
    const entries=(arr,max)=>Array.isArray(arr)&&arr.length<=max&&arr.every(a=>pos(a.day)&&typeof a.line==='string');
    if(!d||d.version!==1||!pos(d.seed)||!pos(d.last)||d.last>g.t||!n(d.invited)||!pos(d.next)||
      !entries(d.news,32)||typeof d.cover!=='boolean'||!Array.isArray(d.queue)||d.queue.length>3||
      new Set(d.queue).size!==d.queue.length||d.queue.some(q=>![...ids,'rain','letter','tea'].includes(q)||q===g.event?.envoy))return false;
    if(d.queue.some(q=>!event(g,q))||d.queue.filter(q=>ids.includes(q)||q==='tea').length>1)return false;
    const all=['home',...ids],people=new Set();
    if(Object.keys(d.links).length!==15||g.world.rivals.length!==5)return false;
    for(const [i,a] of all.entries())for(const b of all.slice(i+1)){
      const z=bond(g,a,b);
      if(!z||!n(z.affinity)||Math.abs(z.affinity)>100||!pos(z.credit)||z.credit>100||
        ![z.ally,z.peace,z.trade].every(pos)||z.trade&&z.trade<=stamp(g)||![z.visit,z.task].every(n)||
        !n(z.wedding??-1)||!entries(z.history,8)||typeof z.aided!=='boolean')return false;
    }
    for(const id of ids){
      const r=house(g,id);
      if(!r||!region(g,r)||!['active','independent','annexed','puppet'].includes(r.status)||![r.cash,r.fame,r.troops,r.serial].every(pos)||typeof r.intent!=='string'||
        !member(r,r.headKey)||!member(r,r.heirKey)||new Set(r.ladies.map(l=>l.id)).size!==r.ladies.length)return false;
      for(const l of r.ladies){
        if(!pos(l.age)||![0,1].includes(l.sex)||!Array.isArray(l.genes)||!l.genes.every(v=>v&&Object.hasOwn(M.geneDefs,v.id))||typeof l.name!=='string'||!/^r[1-5]_[lmn]\d+(-\d+)?$/.test(l.id)||!Array.isArray(l.s)||l.s.length!==6||!l.s.every(n))return false;
        if(!l.personId)continue;
        const p=byId(g,l.personId);
        if(people.has(l.personId)||p?.origin?.rival!==id||p.origin.key!==l.id)return false;
        people.add(l.personId);
      }
    }
    if(g.people.some(p=>p.origin&&!people.has(p.id))||g.sea.voyages.some(v=>v.convoy!=null&&typeof v.convoy!=='boolean'))return false;
    if(d.loan&&(!pos(d.loan.due)||d.loan.due<=stamp(g)||d.loan.amount!==(d.loan.late?72:66)))return false;
    const t=d.tea;
    if(!t)return !['rain','letter'].includes(g.event?.envoy);
    if(!ref(t.signer)||!pos(t.start)||t.start>stamp(g)||typeof t.partner!=='string'||
       !['declined','signed','delay','repair','broken','kept'].includes(t.state))return false;
    if(t.state==='declined')return t.paid===0;
    if(t.state!=='signed'&&(!ref(t.decider)||!pos(t.decided)))return false;
    if(ongoing(t))return !t.reply&&t.paid===(t.state==='repair'?42:30)&&t.due===t.start+(t.state==='delay'?120:90)&&
      t.due>stamp(g)&&(t.state!=='signed'||stamp(g)<t.start+45||d.queue.includes('rain')||g.event?.envoy==='rain');
    if(!ref(t.settler)||!pos(t.end)||t.end>stamp(g)||!pos(t.received)||!pos(t.paid)||t.net!==t.received-t.paid)return false;
    if(t.state==='kept'&&(t.end!==t.due||t.net!==18||![48,60].includes(t.received)))return false;
    if(t.state==='broken'&&![0,50].includes(t.received))return false;
    return !t.reply||ref(t.reply.who)&&typeof t.reply.text==='string'&&pos(t.reply.day);
  }
  return {relief,init,valid,sync,active,house,bond,update,member,defs,truce,afterSeason,contest,refusal,handle,reason,
    services,student,odds,penalty,ongoing,canTea,when,nextStop,settle,pending,pull,validEvent,answer,auto,resume,sail,dock};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Diplomacy;
