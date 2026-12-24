/* 江山与家业。家主、内阁与帝位分开继承，官职与在途任务按稳定编号引用。 */
globalThis.Council=(M=>{
  'use strict';

  const {byId,age,alive,ruler,stamp,clamp,choice,log,sign}=M;
  const names=['吏部','户部','礼部','兵部','刑部','工部'],sides=['清议','实务','勋贵'];
  const elders=[
    ['陆廷芳',0,76,42],['许时济',1,85,35],['高闻礼',0,82,29],
    ['邵振威',2,64,84],['方伯衡',0,80,47],['沈应川',1,84,40],
    ['杜怀义',2,69,77],['李长庚',1,88,55],['何云章',0,86,30],['贺守备',2,58,79],
    ['周靖远',1,68,82],['顾廷槐',0,85,41]
  ];
  const head=g=>byId(g,g.head),chief=g=>byId(g,g.council?.chief);
  const person=(g,key)=>/^p[1-9]\d*$/.test(key)?byId(g,Number(key.slice(1))):null;
  const member=(g,key)=>{
    const p=person(g,key);
    if(p)return {name:p.name,side:[0,2,1,1,2,0][p.mind.kind],wit:p.s[0],force:p.s[1],p};
    const o=/^e(?:[0-9]|1[01])$/.test(key)&&elders[+key.slice(1)];
    return o?{name:o[0],side:o[1],wit:o[2],force:o[3]}:null;
  };
  const fit=(g,key,i)=>{
    const x=member(g,key);return x?clamp(Math.round(i===3?x.force*.8+x.wit*.2:x.wit*.9+x.force*.1)):0;
  };
  const onShip=(g,id)=>g.sea?.voyages.some(v=>v.officer===id);
  const occupied=(g,id)=>!!g.council&&(g.council.seats.includes('p'+id)||g.council.regent==='p'+id);
  const away=(g,id)=>g.council?.army?.active?.general==='p'+id;
  const serving=(g,p)=>p&&p.death==null&&age(g,p)>=18&&p.s[2]>=20&&!p.retired&&!p.formerChief&&
    p.id!==g.court?.ruler&&p.id!==g.court?.heir&&p.id!==g.council.chief&&!onShip(g,p.id)&&Houses.post(g,p)<0;
  const free=(g,p)=>serving(g,p)&&!occupied(g,p.id)&&!away(g,p.id);
  const loyalty=(g,key)=>g.council.loyal[key]?.score??clamp(person(g,key)?.mind.trust??63);
  const note=(g,title,line)=>{
    const v=g.council.news;
    v.unshift({at:stamp(g),title,line});if(v.length>48)v.pop();
    log(g,'仕途',title,line);
  };
  function change(g,key,amount,why){
    if(!key)return;
    const old=loyalty(g,key),score=clamp(old+amount);
    g.council.loyal[key]={score,why,at:stamp(g)};
    if(score!==old){
      const a=g.council.changes;
      a.unshift({at:stamp(g),key,delta:score-old,why});if(a.length>36)a.pop();
    }
  }
  function init(g){
    if(g.council)return;
    g.council={version:1,chief:0,seals:[],guide:null,queue:[],used:g.court?.decree??-1,
      seats:names.map((_,i)=>'e'+i),regent:'',loyal:{},changes:[],sides:[55,60,50],
      last:g.t,review:null,case:null,prestige:50,academy:0,justice:0,
      tax:null,wall:0,port:0,build:null,news:[],book:null,rescue:-1,army:Campaign.create(g)};
    const incumbents=alive(g).filter(p=>p.rank[0]===6&&p.id!==g.court?.ruler);
    for(const p of incumbents.slice(0,-1)){p.rank[0]=5;p.formerChief=true;}
    sync(g,true);
  }
  function sync(g,initial=false){
    const s=g.council;if(!s)return;
    const now=stamp(g),c=g.court,p=alive(g).find(q=>q.rank[0]===6&&q.id!==c?.ruler);
    if(s.chief!==(p?.id||0)){
      const prev=s.seals.at(-1);
      if(prev&&prev.until==null)prev.until=now;
      s.chief=p?.id||0;
      if(p)s.seals.push({id:p.id,since:now,inherited:initial});
      if(!initial)note(g,'内阁交印',p?p.name+'掌内阁印。':'首辅席位暂缺。');
    }
    if(c){
      if(!s.book){
        s.book={opening:c.treasury*90+c.remainder,taxes:0,publicCost:0,grant:0,palace:0,extra:0,out:0};
        c.decree=Math.max(c.decree,s.used);s.used=c.decree;
      }
      for(const [i,k] of s.seats.entries()){
        if(!k||!k.startsWith('p')||serving(g,person(g,k)))continue;
        const a=member(g,k);s.seats[i]='';
        note(g,names[i]+'出缺',(a?.name||'原任')+'已离任，候补新官。');
      }
      const h=ruler(g);
      if(age(g,h)<18){
        if(!s.regent||s.regent!=='e11'&&!serving(g,person(g,s.regent))){
          const elder=alive(g).find(q=>q.kin&&free(g,q));
          s.regent=elder?'p'+elder.id:'e11';
          note(g,'摄政辅国',member(g,s.regent).name+'代理政务，'+h.name+'仍是唯一在位君主。');
        }
      }else if(s.regent){
        if(c.history.at(-1)?.id!==s.ward)s.regent='';
        else enqueue(g,'return');
      }
      s.ward=h.id;
    }
    if(s.guide){
      const q=byId(g,s.guide.id);
      if(!q||q.death!=null||q.gen<=head(g).gen){
        if(q?.death!=null)note(g,'另择传人',q.name+'故去，已撤下培养标记。可到仕途重新安排。');
        s.guide=null;
        s.queue=s.queue.filter(k=>k!=='adult');
      }else if(age(g,q)>=18&&!s.guide.notified)enqueue(g,'adult');
    }
    Campaign.sync(g);
  }
  function successionList(g){
    return alive(g).filter(p=>p.kin&&p.gen>head(g).gen).sort((a,b)=>
      Number(b.parents.includes(g.head))-Number(a.parents.includes(g.head))||a.gen-b.gen||a.born-b.born);
  }
  function continueGame(g,cmd='endless',id=0,track=0){
    if(g.event||g.end&&g.end.type!=='win')return false;
    const s=g.council,p=byId(g,id);
    if(!['guide','pass','endless','clear'].includes(cmd))return false;
    if(['guide','pass'].includes(cmd)&&(!successionList(g).includes(p)||away(g,p.id)||onShip(g,p.id)))return false;
    if(cmd==='guide'&&(age(g,p)>=18||![0,1,5].includes(track)))return false;
    if(cmd==='pass'&&age(g,p)<18)return false;
    if(g.end){g.end=null;g.endless=true;}
    if(cmd==='guide'){
      s.guide={id,track,goal:Math.min(200,Math.max(75,p.s[track]+18)),notified:false};
      note(g,'立下期许',p.name+'成年前以'+M.attrs[track]+' '+s.guide.goal+' 为目标，不预定家主。');
    }
    if(cmd==='clear')s.guide=null;
    if(cmd==='pass'&&!M.succession(g,id))return false;
    Diplomacy.resume(g);resume(g);if(g.economy)Economy.resume(g);
    if(g.opening)Scenarios.resume(g);
    return true;
  }
  const eligibleChief=(g,p)=>free(g,p)&&p.kin&&(p.rank[0]>=3||p.s[0]>=90);
  function passSeal(g,id){
    const prev=chief(g),q=byId(g,id);
    if(!prev||g.end||g.event||!eligibleChief(g,q)||g.council.case?.phase==='vote')return false;
    prev.formerChief=true;prev.rank[0]=5;q.rank[0]=6;
    if(typeof Chronicle!=='undefined')Chronicle.add(g,'office',[q.id,prev.id],'首辅交印',prev.name+'致仕，'+q.name+'接印入阁。');
    sync(g);return true;
  }
  // 国库流水以九十分之一两记账，按日切片不会引入多次取整。
  function post(g,amount){
    const b=g.council.book;
    if(amount>=0)b.extra+=amount*90;else b.out-=amount*90;
  }
  function spend(g,cost){
    g.court.treasury-=cost;post(g,-cost);
  }
  function accrue(g,f,n){
    const b=g.council.book;
    for(const key of ['taxes','publicCost','grant','palace'])b[key]+=f[key]*n;
  }
  const total=b=>b.opening+b.taxes-b.publicCost-b.grant+b.extra-b.out;
  function edit(g,n){
    const b=g.council.book,delta=n*90-total(b);
    if(delta>=0)b.extra+=delta;else b.out-=delta;
    g.court.treasury=n;g.court.remainder=0;
    if(delta)note(g,'国库校订','修改器调整库银 '+sign(Math.round(delta/90))+' 两。');
  }
  function rates(g){
    const s=g.council;
    return {tax:(s.tax?.term===g.t?s.tax.value:0)+s.port*30000,upkeep:s.wall*12000+s.port*8000};
  }
  function used(g){
    return g.council.used===g.t||g.court?.decree===g.t;
  }
  const authority=g=>g.council.regent?member(g,g.council.regent).name+'摄政':ruler(g)?.name||'外廷';
  function mark(g){
    g.council.used=g.t;
    if(g.court)g.court.decree=g.t;
  }
  function available(g){
    if(g.event||g.end)return '请先处理眼前事项';
    if(!g.court)return '须由本族君主裁决';
    if(used(g))return '本季已决，下一季再议';
    return '';
  }
  function staff(g){
    const s=g.council;
    return [...elders.slice(0,9).map((_,i)=>'e'+i).filter(k=>!s.seats.includes(k)),
      ...alive(g).filter(q=>free(g,q)).map(q=>'p'+q.id)];
  }
  function appoint(g,i,key){
    const s=g.council;
    if(available(g)||!names[i]||!Number.isInteger(i)||key&&!staff(g).includes(key))return false;
    const prev=s.seats[i];
    if(!prev&&!key)return false;
    const a=member(g,key),b=member(g,prev);
    if(prev)change(g,prev,-6,'被免去'+names[i]+'主官');
    s.seats[i]=key;
    if(key){
      change(g,key,6,'受命执掌'+names[i]);
      s.sides[a.side]=clamp(s.sides[a.side]+4);
      if(a.p){s.sides[0]=clamp(s.sides[0]-6);g.court.trust=clamp(g.court.trust-2);}
    }
    mark(g);
    note(g,names[i]+'任免',authority(g)+(b?'免去'+b.name+'部职。':'')+(a?'任命'+a.name+'，办事 '+fit(g,key,i)+(a.p?'，任亲招议，清议 −6、民心 −2。':'。'):'部职暂缺。'));
    return true;
  }

  // 名称、国库支出、受益立场、民心、官声、附加效果。
  const laws=[
    ['考功擢才',30000,0,2,5,'按能力提拔一名候补外臣，清议拥护'],
    ['留用亲信',10000,2,-3,-3,'六部在任者忠诚另 +5，任亲争议'],
    ['蠲减田赋',120000,0,8,4,'下季税基 +6 万两'],
    ['加征军费',-180000,2,-7,-3,'下季税基 −9 万两'],
    ['加开恩科',100000,0,3,3,'书院名望 +8，族中成年学子智慧 +2'],
    ['兴办府学',75000,1,4,3,'书院名望 +5，未成年族人智慧 +3'],
    ['调防九边',90000,2,1,3,'补官军 800，军心 +6，疲劳 +5'],
    ['转运边粮',60000,1,2,2,'粮饷 +18，边防 +4，疲劳 −5'],
    ['复核疑案',45000,0,5,5,'纠正旧案，冤案风险 −12'],
    ['严查贪墨',-100000,1,-2,2,'追回亏空，冤案风险 +10，过高将伤民心'],
    ['加固城防',180000,2,3,2,'90 天完工，边防 +15，每季养护 1.2 万两'],
    ['抢修港口',140000,1,2,3,'90 天完工，每季税收 +3 万、养护 0.8 万两']
  ];
  const issue=['吏治积弊，京察应看资历还是功绩？','春耕缺银，边营又催新饷。','书院人手不足，先择成才还是广设学舍？',
    '关外驿路不靖，边将请增兵粮。','积案压堂，乡绅与御史各有陈词。','城墙渗水，商船又在港外搁浅。'];
  function why(g,k){
    const a=laws[k],s=g.council;
    if(!a||!Number.isInteger(k))return '无此条陈';
    if(g.court&&a[1]>0&&g.court.treasury<a[1])return '国库不足';
    if(k>=10&&(s.build||(k===10?s.wall:s.port)>=3))return s.build?'工程在建':'已建至三级';
    if(k===0&&!staff(g).some(x=>x[0]==='e'))return '外臣无人候补';
    return '';
  }
  function movement(g,k){
    const s=g.council,a=laws[k];
    s.prestige=clamp(s.prestige+a[4]);
    s.sides=s.sides.map((x,i)=>clamp(x+(i===a[2]?6:-2)));
    for(const [i,key] of s.seats.entries()){
      if(!key)continue;
      const m=member(g,key),like=a[2]===m.side,office=Math.floor(k/2)===i;
      const skill=fit(g,key,i)>=75?1:-1,stance=like?3:-2,trust=s.sides[m.side]>=65?1:s.sides[m.side]<35?-1:0;
      change(g,key,skill+stance+trust+(office?2:0)+(k===1?5:0),a[0]+' · '+sides[m.side]+(like?'立场相投':'意见相左')+
        (office?'、本部受益':'')+'，办事 '+fit(g,key,i)+'，本派支持 '+s.sides[m.side]+(k===1?'，留任加恩':''));
    }
  }
  function execute(g,k,source){
    const a=laws[k],s=g.council,c=g.court,w=s.army;
    movement(g,k);
    if(c){
      spend(g,a[1]);c.trust=clamp(c.trust+a[3]);
      if(k===0){
        const next=staff(g).filter(x=>x[0]==='e').sort((a,b)=>fit(g,b,0)-fit(g,a,0))[0];
        const old=s.seats[0];
        if(old)change(g,old,-3,'吏部考功轮替');
        s.seats[0]=next;change(g,next,8,'吏部考功获擢');
        note(g,'吏部考功',member(g,next).name+'出掌吏部，办事 '+fit(g,next,0)+'。');
      }
      if(k===2||k===3)s.nextTax={term:g.t+1,value:k===2?60000:-90000};
      if(k===6){w.total+=800;w.morale=clamp(w.morale+6);w.fatigue=clamp(w.fatigue+5);}
      if(k===7){w.grain=clamp(w.grain+18);w.border=clamp(w.border+4);w.fatigue=clamp(w.fatigue-5);}
      if(k>=10)s.build={k,due:stamp(g)+90};
    }
    if(k===4||k===5){
      s.academy=clamp(s.academy+(k===4?8:5));
      for(const p of alive(g))if((age(g,p)>=18)===(k===4)&&age(g,p)>=6&&!Houses.remote(g,p))M.addStat(p,0,k===4?2:3);
    }
    if(k===8||k===9)s.justice=clamp(s.justice+(k===8?-12:10));
    note(g,names[Math.floor(k/2)]+' · '+a[0],source+(c?'，国库 '+sign(-a[1])+' 两、民心 '+sign(a[3])+'。':'，公帑由外廷承担。')+'官声 '+sign(a[4])+'。');
  }
  function order(g,k){
    if(available(g)||why(g,k))return false;
    mark(g);execute(g,k,authority(g)+'裁定');return true;
  }
  function motion(g){
    const s=g.council,p=chief(g);
    if(!p)return null;
    const i=(g.t+2)%6;
    return {i,title:issue[i],subject:names[i],options:[i*2,i*2+1]};
  }
  function opinion(g,k){
    const s=g.council,a=laws[k],p=chief(g);
    const votes=s.seats.flatMap((key,i)=>{
      if(!key)return [];
      const x=member(g,key),same=x.side===a[2],gain=Math.floor(k/2)===i;
      const score=loyalty(g,key)+Math.round((s.sides[x.side]-50)/3)+(same?20:-9)+(gain?11:0)+(fit(g,key,i)>=75?4:0);
      return [{key,yes:score>=63,why:sides[x.side]+(same?'赞同此议':gain?'本部受益':'顾虑本派利益')+'，忠诚 '+loyalty(g,key)}];
    });
    const support=votes.filter(v=>v.yes).length;
    return {votes,support,odds:clamp(16+support*9+Math.floor(s.prestige/5)+Math.floor((p?.s[0]||0)/10),10,96)};
  }
  function propose(g,k){
    const s=g.council,m=motion(g);
    if(g.end||g.event||!m?.options.includes(k)||used(g)||why(g,k))return false;
    const o=opinion(g,k);
    s.case={term:g.t,k,author:s.chief,...o,phase:'vote'};
    mark(g);
    note(g,'内阁拟票',chief(g).name+'提议'+laws[k][0]+'，同僚 '+o.support+' 票支持。');
    return true;
  }
  function approve(g,yes=true){
    const s=g.council,a=s.case;
    if(g.end||g.event||a?.phase!=='vote'||a.term!==g.t)return false;
    const accepted=g.court?yes&&!why(g,a.k):M.random(g,1,100)<=a.odds;
    if(yes&&g.court&&why(g,a.k))return false;
    a.phase=accepted?'approved':'denied';
    if(accepted)execute(g,a.k,g.court?authority(g)+'批允':'外廷批允');
    else note(g,'内阁封驳',laws[a.k][0]+'未获批复，没有动用库银。');
    return true;
  }
  function season(g){
    const s=g.council;
    if(s.last>=g.t)return;
    s.last=g.t;
    s.tax=s.nextTax||null;s.nextTax=null;
    if(s.case&&s.case.term<g.t){
      const a=s.case,delta=a.phase==='approved'?4:a.phase==='denied'?-1:-3;
      s.prestige=clamp(s.prestige+delta);
      s.review={...a,delta};
      note(g,'季末考核',byId(g,a.author).name+' · '+laws[a.k][0]+({approved:'获准',denied:'被驳回',vote:'留中未发'})[a.phase]+'，官声 '+sign(delta)+'。');
      s.case=null;
    }
    if(s.justice>=50&&g.court){g.court.trust=clamp(g.court.trust-3);s.justice-=5;note(g,'冤案积压','民心 −3，刑部清理积案。');}
    if(g.court)Campaign.season(g);
  }
  function edict(g,i){
    mark(g);post(g,-M.edicts[i].cost);
    note(g,'御前颁诏',authority(g)+' · '+M.edicts[i].name+'，国库 '+sign(-M.edicts[i].cost)+' 两。');
  }

  const pending=g=>!!g.council.queue.length;
  function enqueue(g,k){
    const q=g.council.queue;
    if(!q.includes(k)&&g.event?.dispatch!==k)q.push(k);
  }
  function nextStop(g,days){
    const s=g.council,now=stamp(g);
    let n=Campaign.nextStop(g,days);
    if(pending(g))n=1;
    const left=s.build?.due-now;
    if(left>0)n=Math.min(n,left);
    const c=g.court;
    if(c&&s.rescue!==g.t){
      const surplus=M.budget(g).surplus,remaining=(c.treasury-80000)*90+c.remainder;
      if(remaining<0)n=1;
      else if(surplus<0)n=Math.min(n,Math.floor(remaining/-surplus)+1);
    }
    return n;
  }
  function settle(g,endSeason=false){
    const s=g.council,c=g.court;
    if(endSeason)season(g);
    if(c||s.guide||s.chief)sync(g);
    if(!c)return;
    if(s.build&&s.build.due<=stamp(g)){
      const k=s.build.k;
      if(k===10){s.wall++;s.army.border=clamp(s.army.border+15);}
      else s.port++;
      s.build=null;note(g,'工部交验',laws[k][0]+'竣工，养护费计入公费。');
    }
    Campaign.settle(g);
    if(c.treasury<80000&&s.rescue!==g.t)enqueue(g,'fund');
  }
  function dispatch(g,token){
    const s=g.council,c=g.court,h=ruler(g);
    const make=(title,story,a,b,id=h?.id||g.head)=>({kind:'大事',dispatch:token,id,title,story,opts:[choice(a),choice(b)]});
    if(token==='supply'&&s.army.active?.stage==='road'&&stamp(g)>=s.army.active.start+30)
      return make('辽东急递 · 粮道分歧','出师已满三十日。押运稳妥，轻装可以抢占山口。军饷已付，两策均不再扣银。押运胜时损兵 8%，轻装胜时损兵 12%。'+(s.army.active.general.startsWith('p')?'轻装另有 6% 的族人主将阵亡风险，副将接替。':'')+Campaign.compare(g),
        '押运粮秣 · 补给 +16','轻装抢道 · 军心 +10，补给 −10');
    if(token==='fund'&&c&&c.treasury<80000&&s.rescue!==g.t)
      return make('户部急报 · 库银告罄','现存 '+c.treasury+' 两，不足八万两的边防备银。本季可紧急筹措一次，不动家银，不占诏令。','预售盐引 · 国库 +18 万，民心 −5','核减军需 · 国库 +12 万，粮饷 −12');
    if(token==='return'&&s.regent&&age(g,h)>=18)
      return make('幼主成年 · 还政','君主'+h.name+'已满十八，'+authority(g)+'任期届满。两种选择都将归还大政，不另立新帝。','赐礼致谢 · 民心 +3','亲阅部务 · 六部忠诚 +3');
    if(token==='adult'&&s.guide&&!s.guide.notified){
      const t=s.guide,p=byId(g,t.id);
      if(p.death==null&&age(g,p)>=18)return make('传人成年 · 家业待托',p.name+'已满十八，'+M.attrs[t.track]+' '+p.s[t.track]+' / '+t.goal+'。家主仍是'+head(g).name+'。可在「仕途 → 安排传承」确认交接。','列为接班人 · 保留现任家主','结束培养 · 以后再议',p.id);
    }
    return null;
  }
  function pull(g){
    while(pending(g)){
      const ev=dispatch(g,g.council.queue.shift());
      if(ev)return ev;
    }
    return null;
  }
  function resume(g){
    if(g.event||g.end||!pending(g))return;
    g.event=pull(g);
    if(pending(g))g.inbox={actor:g.head,queue:['council']};
  }
  function validEvent(g,e){
    const expected=dispatch(g,e.dispatch);
    return !!expected&&e.id===expected.id&&e.kind==='大事'&&JSON.stringify(expected.opts)===JSON.stringify(e.opts);
  }
  function answer(g,ev,i){
    const s=g.council,c=g.court;
    switch(ev.dispatch){
      case 'adult':if(i)s.guide=null;else s.guide.notified=true;break;
      case 'supply':Campaign.march(g,i);break;
      case 'fund':
        s.rescue=g.t;spend(g,i?-120000:-180000);
        if(i)s.army.grain=clamp(s.army.grain-12);else c.trust=clamp(c.trust-5);
        break;
      case 'return':
        if(i)for(const key of s.seats)change(g,key,3,'新君亲阅部务');
        else c.trust=clamp(c.trust+3);
        s.regent='';break;
    }
    note(g,ev.title,ev.opts[i].label+'。');
  }
  function valid(g){
    const s=g.council,c=g.court,int=Number.isSafeInteger,pct=n=>int(n)&&n>=0&&n<=100,day=n=>int(n)&&n>=0&&n<=stamp(g);
    if(!s||s.version!==1||![s.used,s.rescue,s.last].every(n=>int(n)&&n<=g.t)||
      ![s.prestige,s.academy,s.justice,...s.sides].every(pct)||s.sides.length!==3||
      !Array.isArray(s.seats)||s.seats.length!==6||new Set(s.seats.filter(Boolean)).size!==s.seats.filter(Boolean).length)return false;
    if(!s.seats.every(k=>typeof k==='string'&&(k===''||/^e[0-8]$/.test(k)||serving(g,person(g,k))))||
      !Object.entries(s.loyal).every(([k,l])=>member(g,k)&&pct(l.score)&&day(l.at)&&typeof l.why==='string'))return false;
    if(typeof s.regent!=='string')return false;
    if(s.regent&&(!c||s.ward!==c.ruler||s.seats.includes(s.regent)||s.regent!=='e11'&&!serving(g,person(g,s.regent))))return false;
    if(!Array.isArray(s.news)||s.news.length>48||!s.news.every(a=>day(a.at)&&typeof a.title==='string'&&typeof a.line==='string')||
      !Array.isArray(s.changes)||s.changes.length>36||!s.changes.every(a=>day(a.at)&&member(g,a.key)&&int(a.delta)&&typeof a.why==='string'))return false;
    const chiefs=alive(g).filter(p=>p.rank[0]===6);
    if(chiefs.length>1||(chiefs[0]?.id||0)!==s.chief||s.chief===c?.ruler||!s.seals.every((r,i)=>byId(g,r.id)&&day(r.since)&&
      (r.until==null?i===s.seals.length-1&&r.id===s.chief:day(r.until)&&r.until>=r.since)))return false;
    if(s.chief&&s.seals.at(-1)?.id!==s.chief)return false;
    const t=s.guide;
    if(t&&(!successionList(g).some(p=>p.id===t.id)||![0,1,5].includes(t.track)||!int(t.goal)||t.goal<1||t.goal>200||typeof t.notified!=='boolean'))return false;
    const has=k=>g.event?.dispatch===k||s.queue.includes(k);
    if(!Array.isArray(s.queue)||s.queue.length>4||new Set(s.queue).size!==s.queue.length||
      s.queue.some(k=>k===g.event?.dispatch||!dispatch(g,k)))return false;
    if(t&&!t.notified&&age(g,byId(g,t.id))>=18&&!has('adult'))return false;
    for(const a of [s.case,s.review])if(a&&(!byId(g,a.author)||!int(a.term)||!int(a.k)||!laws[a.k]||!['vote','approved','denied'].includes(a.phase)||
      !pct(a.odds)||!Array.isArray(a.votes)||a.votes.length>6||!a.votes.every(v=>member(g,v.key)&&typeof v.yes==='boolean'&&typeof v.why==='string')))return false;
    if(s.case&&(s.case.term!==g.t||s.used!==g.t||![(g.t+2)%6*2,(g.t+2)%6*2+1].includes(s.case.k)))return false;
    if(![s.wall,s.port].every(n=>int(n)&&n>=0&&n<=3)||s.build&&(!c||![10,11].includes(s.build.k)||!int(s.build.due)||s.build.due<=stamp(g)))return false;
    for(const q of [s.tax,s.nextTax])if(q&&(!int(q.term)||![-90000,60000].includes(q.value)))return false;
    if(c){
      const b=s.book;
      if(!b||![b.opening,b.taxes,b.publicCost,b.grant,b.palace,b.extra,b.out].every(int)||total(b)!==c.treasury*90+c.remainder||c.decree!==s.used)return false;
      if(age(g,ruler(g))<18?!s.regent:s.regent&&!has('return'))return false;
    }else if(s.book||s.regent)return false;
    return Campaign.valid(g);
  }
  return {init,sync,valid,chief,head,sides,names,laws,member,person,fit,occupied,away,free,loyalty,note,available,authority,
    staff,appoint,change,mark,used,propose,approve,opinion,motion,order,why,edict,rates,accrue,post,spend,edit,total,
    continueGame,successionList,passSeal,eligibleChief,enqueue,nextStop,settle,pending,pull,resume,validEvent,answer};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Council;
