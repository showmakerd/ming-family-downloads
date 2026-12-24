/* 宗族、个人心志及分房账簿。所有长期状态均以族谱编号引用，界面不消耗剧情随机数。 */
globalThis.Houses=(M=>{
  'use strict';
  const {byId,age,alive,stamp,clamp,addStat,log,geneTier,choice}=M;
  const traits=[
    {name:'好学',like:0,avoid:2,voice:'想去书院借一卷旧抄本。',motto:'喜欢钻研，厌烦迎来送往的买卖。'},
    {name:'果毅',like:1,avoid:5,voice:'愿同镖师走一趟山路。',motto:'偏爱操练，闲居太久会焦躁。'},
    {name:'精明',like:2,avoid:3,voice:'想亲手算清铺子里的盈亏。',motto:'擅长经营，不喜无目的的远游。'},
    {name:'旷达',like:3,avoid:0,voice:'听说渡口来了远客，想去听听见闻。',motto:'喜爱游历，久坐书斋容易走神。'},
    {name:'重情',like:4,avoid:1,voice:'愿在家中多陪陪亲人。',motto:'看重团聚，对校场争胜兴趣不大。'},
    {name:'恬淡',like:5,avoid:2,voice:'庭前桂影正好，想安静歇几日。',motto:'重视身心调养，不爱奔走逐利。'}
  ];
  const interests=['读书','习武','经营','游历','陪伴','休养'];
  const defs=[
    {name:'清溪商号',role:'掌柜',mark:'商',fav:2,stat:5,apt:2,gene:'fortune',type:'商脉',modes:['包销','现货'],desc:'包销保底，现货随市价盈亏。人缘、财运和商脉提高收益。'},
    {name:'龙江镖局',role:'主将',mark:'武',fav:1,stat:1,apt:1,gene:'martial',type:'武骨',modes:['守宅','随船'],desc:'守宅可训练私兵。随船时，选二十人护航可抵三十人，主将离府期间停办本地差事。'},
    {name:'问津书院',role:'山长',mark:'文',fav:0,stat:0,apt:0,gene:'genius',type:'天资',modes:['讲学','收徒'],desc:'讲学可添家声。收徒时每季教导两名六至十七岁晚辈，山长文试成功率减 8 个百分点。'}
  ];
  const paths=['依约赈粮','先交商货','分兵两送'];
  const book=g=>g.housebook;
  const room=(g,i)=>book(g)?.rooms[i];
  const post=(g,p)=>book(g)?.rooms.findIndex(r=>r?.lead===p.id)??-1;
  const remote=(g,p)=>typeof Council!=='undefined'&&Council.away(g,p?.id)||!!g.sea?.voyages.some(v=>v.officer===p?.id&&v.officer);
  function initPerson(g,p){
    if(p.mind||!p.id)return;
    const seed=(Math.imul(p.id,2654435761)^Math.imul(p.born+991,7919)^p.name.charCodeAt(1)^Math.imul(p.face||1,373))>>>0;
    const kind=seed%traits.length;
    p.mind={kind,trust:55+(seed>>>9)%21,wish:traits[kind].like,progress:0,strain:0,met:0,
      since:g.t,spoken:-1,memories:[]};
  }
  function init(g){
    if(!g.housebook)g.housebook={rooms:[null,null,null],pledge:null};
    for(const p of g.people)initPerson(g,p);
    return g.housebook;
  }
  function recall(g,p,line,trust=0){
    const m=p.mind;
    m.trust=clamp(m.trust+trust);
    m.memories.unshift({t:g.t,line});m.memories=m.memories.slice(0,5);
  }
  function textWish(p){
    const m=p.mind;
    if(m.wish===traits[m.kind].like)return traits[m.kind].voice;
    return ['想安静读几天书。','想去校场舒展筋骨。','想学着照看家业。','想到城外走走。','想与家人坐下来聊聊。','近来有些累，想好好歇息。'][m.wish];
  }
  function nextWish(g,p){
    const m=p.mind,t=traits[m.kind];
    const choices=[t.like,t.like,(t.like+3)%6,(t.like+1)%6].filter(i=>i!==t.avoid&&i!==m.wish);
    m.wish=p.s[2]<35||p.s[3]<35?5:choices[(p.id+m.met+g.t)%choices.length]??t.like;
    m.progress=0;m.since=g.t;
  }
  // 心愿以入账的天数累计，季末结算一次。拆成 90 次单日操作不会多领。
  function record(g,p,key,n){
    const i=M.keys.indexOf(key),m=p.mind;
    if(!m||i<0)return;
    if(i===m.wish)m.progress=Math.min(90,m.progress+n);
    if(i===traits[m.kind].avoid&&i!==m.wish&&!(i===5&&p.s[2]<45))m.strain+=n;
  }
  function adapt(g,p,a){
    const i=M.keys.indexOf(a.key),m=p.mind;
    if(!m||i<0||a.once)return;
    const t=traits[m.kind];
    if(i===m.wish){
      a.inc[3]+=3;
      if(i===0||i===1)a.inc[i]++;
      if(i===2&&a.cost<0)a.cost-=4;
    }else if(i===t.avoid&&!(i===5&&p.s[2]<45))a.inc[3]-=3;
  }
  function seasonMind(g,p){
    const m=p.mind;
    if(m.progress>=30){
      recall(g,p,'家里听取了我想'+interests[m.wish]+'的心愿。',5);
      addStat(p,3,3);m.met++;nextWish(g,p);
    }else if(g.t-m.since>=4){
      if(m.strain>=30)recall(g,p,'一年过去了，还是没能如愿。',-3);
      nextWish(g,p);
    }
    if(m.strain>=60){
      recall(g,p,'反复安排我不喜欢的差事，有些心灰。',-4);
      addStat(p,3,-2);
    }
    m.strain=0;
    // 没有亲自安排时，族人仍有自己的生活。玩家设置的日常志向保持不变。
    if(!p.activeDays&&age(g,p)>=6&&!remote(g,p)&&(p.id+g.t)%4===0){
      const i=traits[m.kind].like,stat=[0,1,5,5,3,2][i];
      addStat(p,stat,m.trust>=70?2:1);
      recall(g,p,['独自读完一部家藏。','随乡勇练了几式刀法。','替邻里核过一册账。','在渡口结识了新朋友。','替家人料理了一桌饭。','在园中静养了几日。'][i]);
    }
  }
  function fit(g,p,i){
    const d=defs[i],m=p.mind,t=traits[m.kind];
    const interest=t.like===d.fav?3:t.avoid===d.fav?-2:0;
    return clamp(Math.floor((p.s[d.stat]+p.apt[d.apt])/34)+2*geneTier(p,d.gene)+interest+
      Math.floor((m.trust-50)/15)+(p.s[3]<35?-2:0),0,20);
  }
  // 以谱中血亲和婚配逐代推导房属。后辈另开一房时仅随迁本人和本支，管事可跨支借调。
  function families(g){
    const seat=new Map(),result=[[],[],[]];
    book(g).rooms.forEach((r,i)=>{if(r)seat.set(r.founder,i);});
    for(const p of g.people){
      if(!seat.has(p.id)){
        const parent=p.parents.find(id=>seat.has(id));
        if(parent)seat.set(p.id,seat.get(parent));
        else if(!p.kin&&seat.has(p.mate))seat.set(p.id,seat.get(p.mate));
      }
      if(seat.has(p.id)&&p.death==null)result[seat.get(p.id)].push(p);
    }
    return result;
  }
  function available(g,p,i){
    return p&&p.death==null&&age(g,p)>=18&&p.s[2]>=20&&post(g,p)<0&&!remote(g,p)&&
      !(typeof Council!=='undefined'&&Council.occupied(g,p.id))&&!book(g).rooms.some((r,j)=>j!==i&&r?.founder===p.id);
  }
  function issue(g,r,line){
    r.lines.unshift({t:g.t,line});r.lines=r.lines.slice(0,8);
  }
  function leader(g,i){
    const r=room(g,i),p=byId(g,r?.lead);
    return p?.death==null&&p?.s[2]>=20?p:null;
  }
  function inOffice(g,i){
    const r=room(g,i),p=leader(g,i);
    return !!(p&&r.capital>=10&&g.t>=r.from&&!remote(g,p));
  }
  function escort(g){
    return room(g,1)?.mode===1&&inOffice(g,1)?leader(g,1):null;
  }
  function schoolCost(g,p){
    return room(g,2)?.mode===1&&inOffice(g,2)&&room(g,2).lead===p.id?8:0;
  }
  const children=g=>alive(g).filter(p=>age(g,p)>=6&&age(g,p)<18);
  function students(g,r){
    return children(g).sort((a,b)=>Number(r.pupils.includes(b.id))-Number(r.pupils.includes(a.id))||
      Number(b.parents.includes(r.lead))-Number(a.parents.includes(r.lead))||a.id-b.id).slice(0,2);
  }
  function forecast(g,i){
    const r=room(g,i),p=leader(g,i);
    if(!r||!p||r.capital<10||remote(g,p))return null;
    const merit=fit(g,p,i),bonus=Math.min(5,Math.floor(r.capital/40));
    const helpers=families(g)[i].filter(q=>q.id!==p.id&&age(g,q)>=18&&post(g,q)<0&&q.mind.trust>=50).length;
    const base=[7,4,3][i]+merit+bonus+Math.min(4,helpers)-M.rule(g).loss;
    return {base,merit,odds:clamp(48+2*merit,48,88),loss:Math.min(r.capital,14),risk:i===0&&r.mode===1};
  }
  function appoint(g,i,p){
    const d=defs[i],b=book(g);
    let r=room(g,i);
    if(!available(g,p,i))return '请选择健康不低于 20 的成年闲员。';
    if(!r){
      if(g.money<40)return '开房需 40 两。';
      g.money-=40;
      if(g.economy)Economy.post(g,'开房',-40,d.name+'开房 · 房银 30，开办费 10',0,'',30);
      r=b.rooms[i]={founder:p.id,lead:0,capital:30,mode:0,from:0,pupils:[],lines:[],
        last:null,terms:0,sent:0,funded:40,changed:-1,share:50};
    }else{
      const prev=byId(g,r.lead);
      if(prev&&remote(g,prev))return '主将尚在海上，返港后方可交印。';
      if(prev&&prev.death==null)recall(g,prev,'将'+d.name+'交给了'+p.name+'。');
    }
    r.lead=p.id;r.from=g.t+Number(!!g.day);r.pupils=[];
    if(g.economy)Economy.sync(g);
    const msg=p.name+'出任'+d.name+d.role+'。';
    if(typeof Chronicle!=='undefined')Chronicle.add(g,'room',[p.id],d.name+'授印',msg);
    recall(g,p,msg);log(g,'宗族',d.name+'授印',msg);issue(g,r,msg);
    return msg;
  }
  // 管事辞世，先由这一支的成年子女接印，若无合适人选则保留房银和账簿，等待家主任命。
  function succession(g,r,i){
    const old=byId(g,r.lead);
    if(!old||old.death==null)return;
    r.lead=0;
    const heir=M.children(g,old).filter(q=>available(g,q,i)).sort((a,b)=>fit(g,b,i)-fit(g,a,i)||a.id-b.id)[0];
    if(heir&&!M.isReal(g))appoint(g,i,heir);
    else{
      const line=old.name+'辞世，暂停经营，待家主择人。';
      issue(g,r,line);log(g,'宗族',defs[i].name+'虚位',line);
    }
  }
  function settle(g,r,i){
    const p=leader(g,i),f=forecast(g,i);
    if(!f||g.t<=r.from){
      r.last=null;succession(g,r,i);return;
    }
    const d=defs[i];
    const net=f.risk?(M.random(g,1,100)<=f.odds?f.base*2:-f.loss):f.base;
    const transfer=Math.max(0,Math.floor(net*r.share/100));
    g.money+=transfer;r.capital+=net-transfer;r.sent+=transfer;r.terms++;
    if(g.economy)Economy.post(g,'分红',transfer,d.name+' · 净收益 '+M.sign(net),0,'',net-transfer);
    let note='';
    if(i===1&&!r.mode&&g.world?.soldiers&&World.freeSoldiers(g)>0){
      const n=Math.min(100-g.world.training,1+Math.floor(f.merit/5));
      g.world.training+=n;note='操练 +'+n;
    }
    if(i===2){
      if(r.mode){
        const pupils=students(g,r);
        const n=1+Math.floor(f.merit/6);
        if(g.economy)Economy.learn(g,pupils);
        for(const q of pupils){addStat(q,0,n);recall(g,q,'随'+p.name+'读书，智慧提升。');}
        note=pupils.length?pupils.map(q=>q.name).join('、')+' 智慧各 +'+n+(g.economy?' · 习得簿记':''):'暂无适龄学生';
      }else{
        const n=1+Math.floor(f.merit/8);g.fame+=n;note='家声 +'+n;
      }
    }
    const t=traits[p.mind.kind],match=t.like===d.fav?1:t.avoid===d.fav?-1:0;
    const delta=match+(r.share===80?-2:r.share===20?1:0)+(net<0?-2:0);
    if(delta)p.mind.trust=clamp(p.mind.trust+delta);
    if(net<0)recall(g,p,'现货压在仓里，亏了 '+(-net)+' 两。');
    if(p.mind.trust<25){
      const reason='积怨已深，辞去'+d.name+d.role+'一职。';
      recall(g,p,reason);r.lead=0;log(g,'宗族',p.name+'交还印信',reason);
      note+=' · '+p.name+'辞任';
    }
    r.last={net,transfer};
    issue(g,r,p.name+' · '+d.modes[r.mode]+' '+M.sign(net)+' 两，入公账 '+transfer+' 两。'+note);
  }
  function onDeath(g,p){
    const i=post(g,p);
    if(i>=0)succession(g,room(g,i),i);
  }
  function afterSeason(g){
    book(g).rooms.forEach((r,i)=>{if(r)settle(g,r,i);});
  }
  function handle(g,cmd,i,n){
    if(g.end||g.event)return '请先处理当前事件。';
    const b=book(g),r=room(g,i),d=defs[i];
    if(cmd==='talk'){
      const p=byId(g,i);
      if(!p||p.death!=null||p.mind.spoken===g.t||g.money<4)return '本季已谈心或家银不足。';
      p.mind.spoken=g.t;g.money-=4;addStat(p,3,5);
      recall(g,p,'围炉夜话，家里愿意听听我的想法。',6);
      return '谈心后心情 +5，信任 +6。';
    }
    if(!d)return '房号无效。';
    if(cmd==='appoint')return appoint(g,i,byId(g,n));
    if(!r)return '此房尚未开设。';
    if(cmd==='fund'&&g.money>=20){
      if(g.economy)Economy.post(g,'拨款',-20,defs[i].name+'注资',0,'',20);
      r.capital+=20;g.money-=20;r.funded+=20;issue(g,r,'公账注资 20 两。');return '已拨银 20 两。';
    }
    if(cmd==='draw'&&r.capital>=30){
      if(g.economy)Economy.post(g,'拨款',20,defs[i].name+'调回',0,'',-20);
      r.capital-=20;g.money+=20;r.sent+=20;issue(g,r,'调回公账 20 两。');return '已调回 20 两。';
    }
    if(cmd==='pupil'&&i===2&&children(g).some(q=>q.id===n)){
      if(r.pupils.includes(n))r.pupils=r.pupils.filter(id=>id!==n);
      else r.pupils=[n,...r.pupils].slice(0,2);
      return '已更新优先受教名单。';
    }
    if(cmd==='mode'&&[0,1].includes(n)&&r.mode!==n){
      if(remote(g,byId(g,r.lead)))return '主将出海期间不可改派。';
      if(r.changed===g.t)return '本季已调整过经营方向。';
      r.mode=n;r.changed=g.t;r.from=g.t+Number(!!g.day);
      issue(g,r,'转为'+d.modes[n]+'，做满一季起结算。');
      return d.name+'改为'+d.modes[n]+'。';
    }
    if(cmd==='share'&&[20,50,80].includes(n)){
      r.share=n;return '季末将盈利的 '+n+'% 交公。';
    }
    const grain=cmd==='grain'&&g.economy&&Economy.count(g,'rice')>=5;
    if((grain||cmd==='sign'&&r.capital>=20)&&!b.pledge&&r.lead&&r.terms){
      if(grain)Economy.pledge(g);
      else {r.capital-=20;if(g.economy)Economy.post(g,'备粮',0,'粮约用房银',0,'',-20);}
      b.pledge={i,signer:r.lead,head:g.head,due:g.t+2,outcome:-1,reply:false};
      const line=byId(g,r.lead).name+'签下闽地粮约，'+(grain?'拨稻谷 5 箱':'以房银 20 两备粮')+'，两季后交割。';
      issue(g,r,line);log(g,'宗族','一纸粮约',line);return line;
    }
    return '条件不足，账目未改动。';
  }
  // 信任过低时人物会主动求见，家主可答应、另寻折中方案或坚持己见。
  function petition(g){
    if(g.t<4||g.t-(book(g).lastRequest??-4)<4)return null;
    const p=alive(g).filter(q=>q.id!==g.head&&age(g,q)>=6&&q.mind.trust<46&&!remote(g,q))
      .sort((a,b)=>a.mind.trust-b.mind.trust||a.id-b.id)[0];
    if(!p)return null;
    const m=p.mind;
    book(g).lastRequest=g.t;
    return {id:p.id,kind:'宗族',era:'围炉夜话',title:p.name+'有话想说',
      story:'“'+textWish(p)+'可家里近日的安排，和我心里想的相差甚远。”'+p.name+'把信推到案前，等着家主答复。',
      opts:[{...choice('拨银圆愿 · 信任 +14',[0,0,0,8],-12,0),petition:0},
        {...choice('坐下细谈 · 信任 +6',[0,0,0,3,0,2]),petition:1},
        {...choice('仍以家业为先 · 信任 −6',[0,0,0,-3],0,4),petition:2}]};
  }
  function reply(g,p,v){
    const m=p.mind;
    recall(g,p,['家中出银，让我如愿'+interests[m.wish]+'。','与家主谈过，心里轻松了一些。','家主说家业更要紧。'][v],[14,6,-6][v]);
    if(v===0){m.met++;nextWish(g,p);}
  }
  function letter(g){
    const c=book(g)?.pledge;
    if(!c||c.reply||g.t<c.due)return null;
    const signer=byId(g,c.signer),h=byId(g,g.head);
    if(c.outcome>=0){
      if(h.id===c.head)return null;
      const body=['当年的赈粮救了许多佃户，乡人捎来一册恩名录。','当年的商货保住了铺面，乡民却仍记得欠粮。','两路粮船平安抵达，水手至今传颂护粮的义举。'][c.outcome];
      return {id:h.id,kind:'宗族',era:'隔代家书',title:'福建来信 · 旧约新章',
        story:signer.name+'当年签下粮约，前任家主'+byId(g,c.head).name+'选择了「'+paths[c.outcome]+'」。'+body+'新任家主打算如何回信？',
        opts:[{...choice('续办义仓，留下家训',[3,0,0,6],-20,c.outcome===1?14:22),houseVote:3},
          {...choice('将原信收入家谱，回赠乡里',[1,0,0,4,0,4],c.outcome===1?0:18,5),houseVote:4}]};
    }
    const free=typeof World!=='undefined'?World.freeSoldiers(g):0;
    const opts=[{...choice('依约赈粮，错过船期',[0,0,0,5,0,3],0,16),houseVote:0},
      {...choice('优先履行商约，承担欠粮之名',[1,0,0,-4],68,-6),houseVote:1}];
    if(free>=30)opts.push({...choice('调三十名机动私兵分送两批粮，事后遣散',[0,3,0,6],65,18),world:{soldiers:-30},houseVote:2});
    return {id:h.id,kind:'宗族',era:'分房经营',title:'闽地粮约 · 两船争粮',
      story:signer.name+'经手的赈粮今日交割，南下商船也在等这批货。季风只剩七日。'+(free<30?'若有 30 名机动私兵，可另辟山路同时交付。':'可分兵两送，事后须让三十人卸甲归田。'),opts};
  }
  function decide(g,vote){
    const c=book(g).pledge,r=room(g,c.i),p=byId(g,c.signer);
    if(vote<=2){
      c.outcome=vote;c.head=g.head;c.at=g.t;
      const line=byId(g,g.head).name+'裁定「'+paths[vote]+'」，家书留待下一任家主拆阅。';
      issue(g,r,line);if(p.death==null)recall(g,p,line,vote===1?-4:5);
    }else{
      c.reply=true;c.reader=g.head;c.replyAt=g.t;c.replyChoice=vote;
      const line=byId(g,g.head).name+(vote===3?'续办义仓。':'将回信收入家谱。');
      issue(g,r,line);recall(g,byId(g,g.head),line,6);
    }
  }
  function valid(g){
    const b=book(g),int=Number.isSafeInteger,ref=id=>int(id)&&!!byId(g,id);
    const range=(v,hi)=>int(v)&&v>=0&&v<=hi;
    const lines=(ls,max)=>Array.isArray(ls)&&ls.length<=max&&ls.every(x=>x&&range(x.t,g.t)&&typeof x.line==='string');
    if(!b||!Array.isArray(b.rooms)||b.rooms.length!==3)return false;
    if(b.lastRequest!=null&&!range(b.lastRequest,g.t))return false;
    if(g.event?.opts?.some(o=>o.petition!=null&&!range(o.petition,2)))return false;
    const used=new Set();
    for(const r of b.rooms){
      if(r===null)continue;
      if(!r||!ref(r.founder)||r.lead!==0&&(!ref(r.lead)||used.has(r.lead)||byId(g,r.lead).death!=null||age(g,byId(g,r.lead))<18))return false;
      if(r.lead)used.add(r.lead);
      if(!range(r.capital,1e12)||!range(r.mode,1)||!range(r.from,g.t+1)||![20,50,80].includes(r.share)||!lines(r.lines,8)||
        ![r.sent,r.funded,r.changed,r.terms].every(int)||!Array.isArray(r.pupils)||r.pupils.length>2||!r.pupils.every(ref)||
        r.last&&![r.last.net,r.last.transfer].every(int))return false;
    }
    const c=b.pledge;
    if(c&&(!range(c.i,2)||!b.rooms[c.i]||!ref(c.signer)||!ref(c.head)||!int(c.due)||![-1,0,1,2].includes(c.outcome)||
      typeof c.reply!=='boolean'||c.reply&&(!ref(c.reader)||![3,4].includes(c.replyChoice))))return false;
    if(g.event?.opts?.some(o=>o.houseVote!=null&&(!c||c.reply||g.t<c.due||o.odds!==100||
      !(c.outcome<0?[0,1,2]:[3,4]).includes(o.houseVote))))return false;
    if(g.sea?.voyages.some(v=>v.officer&&!ref(v.officer)))return false;
    return g.people.every(({mind:m})=>m&&range(m.kind,traits.length-1)&&range(m.wish,5)&&range(m.trust,100)&&
      range(m.progress,90)&&range(m.strain,90)&&range(m.since,g.t)&&int(m.spoken)&&int(m.met)&&lines(m.memories,5));
  }

  const seal=(g,p)=>{
    const i=post(g,p),promise=book(g)?.pledge;
    return i<0&&promise?.signer!==p.id?'':`<i class="house-seal">${promise?.signer===p.id?'约':defs[i].mark}</i>`;
  };
  const history=(g,items)=>items.map(o=>`<li><time>${M.date(g,o.t).slice(0,2).join(' · ')}</time>${o.line}</li>`).join('');
  function note(g,p,btn){
    const m=p.mind,t=traits[m.kind],i=post(g,p);
    return `<section class="mind-note">
      <div class="house-title"><b>${t.name} · ${p.name}的心事</b><span>信任 ${m.trust} / 100</span></div>
      <p>${t.motto}${i>=0?' 任'+defs[i].name+defs[i].role+'。':''}</p>
      ${p.death==null?`<blockquote>“${textWish(p)}”</blockquote>
      <div class="house-trust"><i style="width:${Math.min(100,m.progress/30*100)}%"></i></div>
      <small>心愿 · ${interests[m.wish]}　${Math.min(m.progress,30)}/30 天 · 季末兑现，信任 +5、心情 +3</small>
      <div class="house-actions">${btn('house:talk:'+p.id,m.spoken===g.t?'本季已谈心':'围炉谈心 · 4 两','light',m.spoken===g.t||g.money<4?'disabled':'')}${btn('house:open:'+Math.max(0,i),i<0?'分房经营':'查看本房','solid')}</div>
      <small>每季可谈心一次，信任 +6、心情 +5。连续安排不喜欢的事满 60 天，季末会伤感情。</small>`:''}
      ${m.memories.length?`<h4>记在心里</h4><ol class="house-history">${history(g,m.memories)}</ol>`:''}
    </section>`;
  }
  function roster(g,i,{btn,portrait}){
    const d=defs[i],r=room(g,i);
    const people=alive(g).filter(p=>available(g,p,i)).sort((a,b)=>fit(g,b,i)-fit(g,a,i)||a.id-b.id);
    return `<p>${r?'交印后沿用本房的房银与旧账。':'从公账支出 40 两，其中 30 两归入房银，10 两置办门面。'}同一人只能执掌一房。${d.desc}</p>
    <div class="house-roster">${people.map(p=>{
      const m=p.mind,t=traits[m.kind];
      return `<div class="house-candidate">${portrait(p)}<div><b>${p.name} · ${M.relation(g,p)} · ${age(g,p)} 岁</b><small>${t.name}　信任 ${m.trust}　${M.attrs[d.stat]} ${p.s[d.stat]}</small><small>${M.specials[d.apt]} ${p.apt[d.apt]} · ${d.type} ${geneTier(p,d.gene)} 阶 · 胜任 ${fit(g,p,i)}/20</small></div>${btn('house:appoint:'+i+':'+p.id,'授印','solid',!r&&g.money<40?'disabled':'')}</div>`;
    }).join('')||'<p>暂无可任命的成年族人。可以先为族人说亲，或等晚辈成年。</p>'}</div>`;
  }
  function pledgeStory(g){
    const c=book(g).pledge;
    if(!c)return '由一房经营满一季后，动用 20 两房银备粮。家主决定如何交割，下一任家主会收到回信。';
    const prefix=byId(g,c.signer).name+' · '+defs[c.i].name+'承办。';
    if(c.outcome<0)return prefix+'交割还剩 '+Math.max(0,(c.due-g.t)*90-g.day)+' 天。';
    return prefix+byId(g,c.head).name+'选择「'+paths[c.outcome]+'」。'+(c.reply?
      byId(g,c.reader).name+(c.replyChoice===3?'续办义仓。':'将回信收入家谱。'):'交接家业后，下一任家主将收到回信。');
  }
  function panel(g,i,{btn,portrait}){
    const b=book(g),d=defs[i],r=room(g,i),p=byId(g,r?.lead),f=forecast(g,i);
    const total=b.rooms.reduce((a,o)=>a+(o?.capital||0),0),opened=b.rooms.filter(Boolean).length;
    const button=(cmd,label,n='',cls='light',disabled=false)=>btn('house:'+cmd+':'+i+':'+n,label,cls,disabled?'disabled':'');
    const busy=p&&remote(g,p),c=b.pledge;
    const heads=defs.map((v,k)=>{
      const a=room(g,k),q=byId(g,a?.lead);
      return btn('house:open:'+k,`<i>${v.mark}</i><span><b>${v.name}</b><small>${a?(q?.name||'虚位')+' · '+a.capital+' 两':'待开房 · 40 两'}</small></span>`,i===k?'on':'',`aria-pressed="${i===k}"`);
    }).join('');
    const list=i===2&&r?.mode?students(g,r):[];
    const modeButtons=!r?'':d.modes.map((v,n)=>button('mode',v,n,n===r.mode?'solid':'light',busy||r.changed===g.t||r.mode===n)).join('');
    const shares=[20,50,80].map(n=>button('share',n+'%',n,r?.share===n?'solid':'light',r?.share===n)).join('');
    const suggestion=alive(g).filter(q=>available(g,q,i)).sort((a,b)=>fit(g,b,i)-fit(g,a,i))[0];
    const next=busy?'主将随船 · 本季停业':!p?'待新管事接印':p.s[2]<20?'管事病休':r.capital<10?'房银不足 10 两，请注资':r.from>g.t?'下季开始经营':f?.risk?`${f.odds}% 盈 ${f.base*2} 两，失手亏 ${f.loss} 两`:'预计本季盈 '+(f?.base||0)+' 两';
    const goal=opened===3&&c?.reply?'已成 · 一门三房':`已开 ${opened}/3 房　${c?.reply?'家书已收':c?'粮约在册':'粮约未立'}`;
    return `<div class="house-panel">
      <div class="house-overview"><div><small>${g.house}氏公账</small><b>${M.cash(g).toLocaleString('zh-CN')} 两</b></div><div><small>三房存银</small><b>${total.toLocaleString('zh-CN')} 两</b></div><div><small>传承目标 · 一门三房</small><b>${goal}</b></div></div>
      <div class="house-tabs">${heads}</div>
      <section class="house-sheet">
      <div class="house-title"><h3>${d.name} <small>· ${d.role}</small></h3>${r?button('choose',p?'更换管事':'择人接印','','light',busy):''}</div>
      ${r?`<div class="house-manager">${p?btn('details:'+p.id,portrait(p),'house-photo','aria-label="查看'+p.name+'详情"'):''}
        <div><b>${p?p.name+' · '+traits[p.mind.kind].name+' · 信任 '+p.mind.trust:'印信暂存公堂'}</b>
        <small>${byId(g,r.founder).name}创房 · 经营 ${r.terms} 季${p?' · 胜任 '+fit(g,p,i)+'/20':''}</small>
        <strong>${next}</strong></div></div>
        <p>${d.desc}</p>
        <details class="house-kin"><summary>本房族人 · ${families(g)[i].length} 人</summary>
        <small>创房人的在世子孙与婚配随房，另立门户后自成一支。信任满 50 的成年闲员每人帮衬 1 两，最多 4 两。可从其他支房借调管事。</small>
        ${families(g)[i].map(q=>btn('details:'+q.id,q.name+' · '+age(g,q)+'岁','light')).join('')||'此房暂无在世族人'}</details>
        <div class="house-rule"><b>经营</b><div>${modeButtons}</div></div>
        ${i===2&&r.mode?`<div class="house-pupils">本季受教　${list.map(q=>q.name).join('、')||'尚无适龄晚辈'}<details><summary>优先收徒 · 最多两人</summary>
        ${children(g).map(q=>button('pupil',q.name,q.id,r.pupils.includes(q.id)?'solid':'light')).join('')||'待家中子女满六岁后再来。'}</details></div>`:''}
        <div class="house-rule"><b>交公</b><div>${shares}</div></div>
        <small>季末只分盈利，余款留在本房。交公两成可增信任，八成易伤情分。信任低于 25 可能辞任。中途换人或改业从下季起算。</small>
        <div class="house-cash"><div><small>本房存银</small><b>${r.capital} 两</b></div><div><small>上季盈亏</small><b>${r.last?M.sign(r.last.net)+' 两':'—'}</b></div><div><small>累计交公含调回</small><b>${r.sent} 两</b></div></div>
        <div class="house-actions">${button('fund','公账拨入 20 两','','light',g.money<20)}${button('draw','调回 20 两','','light',r.capital<30)}</div>
        <details open><summary>本房近账 · 累计拨入 ${r.funded} 两</summary><ol class="house-history">${history(g,r.lines)}</ol></details>`
        :`<div class="house-empty"><i>${d.mark}</i><p>${d.desc}</p></div>
        ${suggestion?`<div class="house-manager">${portrait(suggestion)}<div><small>族中推荐 · ${d.role}</small><b>${suggestion.name} · ${traits[suggestion.mind.kind].name}</b><small>胜任 ${fit(g,suggestion,i)}/20　信任 ${suggestion.mind.trust}</small></div></div>`:'<p>待更多族人成年后即可分房。</p>'}
        <p>从公账拨出 40 两，其中 10 两置办门面、30 两留作周转。一人一职，独立记账。</p>
        ${button('choose',g.money<40?'开房还差 '+(40-g.money)+' 两':'择人开房 · 40 两','','redBtn block',!suggestion||g.money<40)}`}
      </section>
      <section class="house-letter"><div class="house-title"><b>闽地粮约 · 隔代家书</b><i>${c?.reply?'阅':c?'契':'约'}</i></div><p>${pledgeStory(g)}</p>
        ${!c&&r&&g.economy&&Economy.count(g,'rice')>=5?button('grain','签粮约 · 用库存稻谷 5 箱','','light',!r.terms||!p):''}
        ${!c&&r?button('sign',r.terms?'签下粮约 · 房银 20 两':'经营满一季可签约','','solid',!r.terms||!p||r.capital<20):''}
      </section>
      ${i===0&&typeof Embassy!=='undefined'?btn('env:detail:r1','春茶来信 · '+Embassy.tea(g)+' ›','house-link'):''}
      <small>各房跟随创房人一支记录。管事故去优先由合适的成年子女接任，缺人时可跨支任命。现实模式始终由你授印。房银与公账分开，破产前需亲自调回。</small>
    </div>`;
  }

  return {init,initPerson,record,adapt,seasonMind,onDeath,afterSeason,petition,reply,letter,decide,handle,valid,fit,escort,schoolCost,
    families,leader,inOffice,post,remote,seal,traits,interests,defs,note,roster,panel,pledgeStory};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Houses;
