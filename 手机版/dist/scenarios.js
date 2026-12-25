/* 风云开局。所有期限均为立户后实际经过的天数，绝不把年号偏移写进年龄或任务。 */
globalThis.Scenarios=(M=>{
  'use strict';
  const {stamp,choice,log,byId,sign}=M;
  const list=[
    {id:'hongzhi',year:1488,name:'弘治起家',place:'应天府',region:'yingtian',play:'科举 · 分房',mid:75,
      gift:'祖传水田一庄',load:'束脩与开房银都从公账支取',goal:'为赴试留银，或亲掌清溪商号',next:'渡口涨水，考棚和铺面都在等船。'},
    {id:'jiajing',year:1552,name:'嘉靖海防',place:'福建',region:'fujian',play:'练兵 · 守土',mid:45,
      gift:'水田一庄、家丁 20 人，前两季各补饷 3 两',load:'应募的家丁要到春末才能归队',goal:'派人护船挣银，或守住沿海商路',next:'雾里传来求救的梆声，烽火台却没亮。'},
    {id:'longqing',year:1567,name:'隆庆开海',place:'广东',region:'guangdong',play:'海贸 · 周转',mid:45,
      gift:'水田一庄、旧沙船、借入货银 35 两',load:'90 天后还 35 两，同日先收船款',goal:'琉球短单回款，或筹银押远洋',next:'船行递来展期契，海上也将迎来风季。'},
    {id:'wanli',year:1592,name:'万历军需',place:'辽东',region:'liaodong',play:'调粮 · 结交',mid:60,
      gift:'水田一庄、边镇引荐信、可拒的军需单',load:'接单须付押金，误期损银失信',goal:'运足八箱粮，或请辽东世家合运',next:'雨淹官道，粮车要临时换成驮马。'},
    {id:'chongzhen',year:1632,name:'崇祯守业',place:'山西',region:'shanxi',play:'备荒 · 借贷',mid:90,
      gift:'水田一庄、稻谷 12 箱、免息展期一次',load:'夏季歉收，租收与自营水田产量减半',goal:'开仓助邻、留粮自守或向票号借银',next:'春末井水见底，粮价随旱情上涨。'}
  ];
  const get=id=>list.find(x=>x.id===id),levy=level=>({easy:0,normal:0,hard:6,real:10})[level];
  const fee=level=>({easy:3,normal:4,hard:6,real:8})[level];
  function rules(level){
    const burden=levy(level);
    return (level==='easy'?'首年家银见负，族亲自动垫 45 两一次，家声 −8。':burden?'春末另纳差徭银 '+burden+' 两。':'春末无额外差徭银。')+
      (level==='real'?' 每次仅过一天，禁托管，管事亲任。':'');
  }
  // 只供新建档调用，迁移和读档不能经过这里。
  function setup(g,story){
    const s=get(g.scenarioId);
    g.opening={version:1,level:g.difficulty,story,stage:story?0:3,path:-1,turn:-1,end:-1,
      guard:0,grace:s.id==='chongzhen',rescued:false,settled:0,notes:[]};
    if(s.region!=='yingtian'){
      g.world.regions.find(r=>r.id==='yingtian').player=0;
      addInfluence(g,s.region,34);
    }
    if(s.id==='jiajing')g.world.soldiers=20;
    if(s.id==='longqing'){
      g.sea.ships.push({id:g.sea.nextId++,name:'归潮号',type:'shachuan',hp:100,trips:0});
      g.opening.debt={due:90,extended:false,late:false,renewed:false,paid:0,method:''};
    }
    if(s.id==='wanli')Diplomacy.update(g,'r4','卫所主簿替两家递了名帖。',15);
  }
  function addInfluence(g,region,n){
    const r=g.world.regions.find(x=>x.id===region);
    return World.share(r,'player',n,!!r.rivalId&&Diplomacy.truce(g,r.rivalId));
  }
  function saveLine(g,title,body){
    g.opening.notes.push({day:stamp(g),id:g.head,title,body});
  }
  function note(g,title,body){
    saveLine(g,title,body);log(g,'大事',title,body);
  }
  function cash(g,n,title,profit=0){
    g.money+=n;Economy.post(g,'立户',n,title,profit);
  }
  function begin(g){
    const s=get(g.scenarioId),o=g.opening;
    if(o.debt)cash(g,35,'广船行借入货银');
    note(g,s.name+' · '+s.place,s.year+' 年立户。'+s.gift+'。'+s.load+'。'+rules(o.level)+(o.story?'':'已选择自行经营。'));
    if(o.story)g.event=pull(g);
    else if(o.debt)SpecialEvents.remember(g,'longqing_open','月港开海','持引自行经营',false,g.head);
  }
  const owed=g=>35+(g.opening.debt.extended?fee(g.opening.level):0)+(g.opening.debt.late?4:0);
  const deadline=(g,day)=>Economy.when(g,day)+'（余 '+Math.max(0,day-stamp(g))+' 天）';
  function debtText(g){
    const d=g.opening.debt;
    return (d.late?'曾逾期 · ':'')+owed(g)+' 两 · '+(d.paid?d.method+'已清':deadline(g,d.due));
  }
  function nextStop(g,n){
    const o=g.opening,now=stamp(g);
    for(const day of [o.stage===1?get(g.scenarioId).mid:o.stage===2?330:0,o.debt?.paid?0:o.debt?.due]){
      if(day>now)n=Math.min(n,day-now);
    }
    return n;
  }
  function pending(g){
    const o=g.opening,now=stamp(g);
    if(o.debt&&!o.debt.paid&&now>=o.debt.due)return 'due';
    if(!o.stage)return 'start';
    if(o.stage===1&&now>=get(g.scenarioId).mid)return 'turn';
    if(o.stage===2&&now>=330)return 'end';
    return '';
  }
  function resume(g){
    if(!g.end&&!g.event&&pending(g))g.event=pull(g);
  }
  function pay(g,method){
    const d=g.opening.debt,n=owed(g);
    d.paid=stamp(g);d.method=method;
    if(method!=='抵工')cash(g,-n,'广船行 · '+method+'结清',35-n);
    else Economy.post(g,'立户',0,'船行以工抵清欠款 '+n+' 两');
    note(g,'归潮号 · 清偿',method+'结清 '+n+' 两。'+(d.late?'留有逾期记录。':'按约交割。'));
  }
  function rescue(g){
    g.opening.rescued=true;cash(g,45,'族亲急援');g.fame-=8;
    note(g,'族亲急援','族亲垫银 45 两，家声 −8。此后不再补贴。');
  }
  function season(g){
    // 先把夏旱交给开市和收成，秋初由原有时局到期逻辑解除。
    if(g.scenarioId==='chongzhen'&&g.t===1&&g.opening.settled===0){
      g.mods=g.mods.filter(m=>m.id!=='famine');
      g.mods.push({id:'famine',name:'晋地夏旱',desc:'租收减半，粮价上涨，自营水田每庄只收 2 箱。',val:50,until:2});
      note(g,'井绳到底','旱情将持续一季。夏季租收减半，自营水田每庄只收两箱。');
    }
  }
  function quarter(g){
    const o=g.opening,s=g.scenarioId;
    if(s==='jiajing'){
      cash(g,3,'海防补饷');note(g,'卫所补饷','收到军饷 3 两。'+(g.t===2?'补饷到此为止。':'秋初再补一次。'));
      if(g.t===1&&o.guard){
        const n=o.guard,sea=o.path===0;
        const gain=sea?n+4:6,influence=addInfluence(g,'fujian',sea?3:n);
        o.guard=0;cash(g,gain,sea?'护船酬银':'沿海巡饷');
        note(g,'海防交班',n+' 人归队，得银 '+gain+' 两，福建影响 '+sign(influence)+'。');
      }
    }
    if(g.t!==1)return;
    if(s==='wanli'&&o.story&&o.path!==2&&o.turn===0){
      const n=o.path===0?8:4;
      cash(g,11*n,'边镇交割（含退押）',9*n);
      if(o.path===1)Diplomacy.house(g,'r4').cash+=44;
      Diplomacy.update(g,'r4','粮车抵营，双方点清粮袋。',o.path===0?5:12,5);
      note(g,'辽东回执','交粮 '+n+' 箱，退押 '+n+' 两，另收货款 '+n*10+' 两。');
    }
    const cost=levy(o.level);
    if(cost){cash(g,-cost,'春末差徭');note(g,'差徭银','按立户约定缴纳 '+cost+' 两。');}
  }
  function settle(g){
    const o=g.opening,d=o.debt,now=stamp(g);
    if(g.t>o.settled&&g.t<=2){o.settled=g.t;quarter(g);}
    if(g.scenarioId==='hongzhi'&&o.path===0&&o.stage===1&&now===75&&!o.refunded){
      o.refunded=true;
      cash(g,18,'取回盘缠');note(g,'启封盘缠','原封 18 两退回公账。');
    }
    // 此时船款、当日商契、军需回执均已入账。催收停在本日，不提前清算在途资产。
    if(d&&!d.paid&&now>=d.due){
      if(g.money>=owed(g))pay(g,'扣银');
      else if(!d.late){
        d.late=true;note(g,'船行催收','到期不足，违约银只计一次，共欠 '+owed(g)+' 两。');
      }
    }
    if(now<=360&&g.money<0&&o.level==='easy'&&!o.rescued)rescue(g);
  }
  // 按当日库存与报价生成选项。附加成本走原业务入口，避免重复扣现。
  const opt=(label,hint,attr=[],money=0,fame=0,block='')=>({...choice(label,attr,money,fame),hint,block});
  function voyage(g,route){
    const v=Sea.estimateVoyage(g,g.sea.ships[0],route,'tea',0),short=route==='ryukyu';
    const hint='归潮号装茶 10 箱，今日付 '+v.pay+' 两。'+(short?'90 天保价回款 ':'180 天预计回款 ')+v.profit+
      ' 两，平安率 '+v.safeOdds+'%。'+(short?'遇险修缮会误期。':'港价浮动，先筹还款。');
    return opt(short?'签琉球短单，即日开船':'往吕宋押远洋',hint,[],0,0,g.money<v.pay?'还差 '+(v.pay-g.money)+' 两':'');
  }
  function bank(g){
    return opt('向晋中票号借银','借入 60 两，180 天后还 66 两。',[],0,0,Diplomacy.reason(g,'service',Diplomacy.house(g,'r2')));
  }
  function grain(g,label,n,attr,fame){
    const have=Economy.count(g,'rice');
    return opt(label,'从现货支取 '+n+' 箱稻谷。',attr,0,fame,have<n?'仅有 '+have+' 箱可用':'');
  }
  function start(g){
    switch(g.scenarioId){
      case 'hongzhi':return ['一枚旧书签','父亲在书里夹了张考棚的路引。掌柜却把另一串钥匙放在桌上。赶考要盘缠，开门做买卖要本钱，先办哪件？',
        opt('封存盘缠，闭门读书','第 75 天取回 18 两，届时可再决定用途。',[3],-18),
        opt('亲掌清溪商号','家主亲任掌柜，支 40 两，其中 30 两留作房银，10 两办铺。')];
      case 'jiajing':return ['一盏孤灯照海门','卫所拨来二十名家丁。运盐船等着护送，岸上的烽铺也已三夜无人值守。前两季各补饷三两，两处只能顾一处。',
        opt('随盐船出海','占用 20 人至春末，满员归来得 24 两、福建影响 +3。'),
        opt('守烽铺，保住岸上市集','占用 20 人至春末，满员归来得 6 两、福建影响 +20。')];
      case 'longqing':return ['归潮号的旧借据','月港准许领引出海。舅父留下旧沙船，广船行借你 35 两备货，已入公账。第 45 天可谈展期，第 90 天收银，先收船款再还债。逾期一次加 4 两。',
        voyage(g,'ryukyu'),voyage(g,'manila'),opt('先筹银，留船在港','可先行商，再从产业里的远洋海贸自行装船。借据照旧。')];
      case 'wanli':return ['关外催粮','驿卒展开卫所的火漆文书。军中要八箱稻谷，交割日在第 60 天。'+Diplomacy.house(g,'r4').title+'愿出一半。眼下先交押银，押银和粮款在第 90 天一并发还。',
        opt('自运八箱','先押 8 两。届时交八箱另付脚钱 8 两，收回 88 两。失约没收押金、家声 −4。',[],-8),
        opt('与边镇世家各运四箱','两家各押 4 两。每家交四箱、付脚钱 4 两，收回 44 两。失约两家都失押金，我家家声 −4。',[],-4),
        opt('辞去军需单','不付押金，也不承担交货责任。')];
      case 'chongzhen':return ['井台上的刻痕','祖仓存有十二箱稻谷。井水已低过去年的刻痕，入夏恐有旱情。票号念着旧谊，许下还款不足时免息展期九十天的保书，限用一次。',
        grain(g,'先分五箱给邻里',5,[0,0,0,3,0,4],6),opt('不动祖仓，先顾家用','十二箱仍可在仓库出售或留到夏天。',[0,0,3,2]),bank(g)];
    }
  }
  function grainQuote(g){
    const n=g.opening.path===0?8:4,q=Economy.quote(g,'rice',1),lack=Math.max(0,n-Economy.count(g,'rice'));
    return {n,lack,price:q.buy,why:lack>q.left?'辽东行市余粮不足':''};
  }
  function turn(g){
    const o=g.opening,p=o.path;
    switch(g.scenarioId){
      case 'hongzhi':return p===0?
        ['涨水误船','原封的 18 两盘缠已送回公账。渡口涨水，私塾先生愿为耽搁的学子讲一场策论。',
          opt('出银借厅，请先生讲学','听完讲席，仍须亲赴仕途应考。',[5,0,0,2],-10,2),
          opt('留下盘缠，抄书等渡','不另花银。',[2,0,0,-1])]:
        ['水漫货栈','清溪商号的货栈进了水。挑夫挤在檐下问，东家是否愿意出钱连隔壁的货也一道搬走？',
          opt('雇人救两家货物','邻铺会记下这份人情。',[0,0,0,2,0,5],-9,6),
          opt('卷袖抢救自家货物','亲自出力，保全房银。',[0,3,-2,0])];
      case 'jiajing':return ['雾中三声梆',p===0?'盐船驶进浓雾，一条小舟失了舵。留下十人护送渔户上岸，还是雇熟路的水手？':'烽台的干柴淋了雨。请乡勇驮来新柴，或撤十人回村求援？',
        opt('出钱雇人，守住原班','二十人按原约办差。',[0,2],-6,3),
        opt('分十人回乡救急',p===0?'十人立即归队，春末酬银减至 14 两。':'十人立即归队，春末福建影响改为 +10。',[0,1,0,0,0,3],0,2)];
      case 'longqing':{
        const v=g.sea.voyages.find(x=>x.shipId===1);
        return ['广船行改契','账房把红印按在第 45 格。'+(v?'归潮号预计'+Economy.when(g,v.dueDay)+'返港。':'归潮号仍在港。')+
          '公账现有 '+g.money+' 两整银。东家愿多等一季，利钱写进借据，到期一次收齐。',
          opt('照原契，第 90 天偿还','应还 35 两。若钱不够，另加 4 两违约银。'),
          opt('展期九十天','加息 '+fee(o.level)+' 两，第 180 天还 '+(35+fee(o.level))+' 两。')];
      }
      case 'wanli':{
        if(p===2)return ['驿路断桥','你曾婉拒军需单。如今雨水冲断小桥，驿卒改向村民打听山道。',
          opt('带人勘查便道','辽东世家好感 +4。',[0,2,-1],0,3),opt('送一张旧路图','不动用家产。',[1])];
        const {n,lack,price,why}=grainQuote(g);
        return ['驮马过泥滩','雨水淹了官道，驿卒牵来驮马。'+(p?'约好合运的另一半已经备齐。':'军中等着全数交割。')+'能动用的稻谷有 '+Economy.count(g,'rice')+' 箱，预留货不能挪用。',
          opt('装车交粮 '+n+' 箱','支现货 '+(n-lack)+' 箱，辽东补购 '+lack+' 箱（每箱 '+price+' 两），脚钱 '+n+' 两。第 90 天收 '+(11*n)+' 两。',[],-n-lack*price,3,why),
          opt('退回文书，认赔押银','押银 '+n+' 两不退，辽东信誉 −6。',[],0,-4)];
      }
      case 'chongzhen':return ['河床露白',(p===0?'受过接济的邻里扛着锄头来帮忙。':p===1?'门前等粮的人排到了井台边。':'票号的伙计送来各地粮价。')+
        '本季租收减半，自营水田一庄只得两箱粮。'+(o.grace?'免息保书仍在。':''),
        grain(g,'开仓共渡',5,[0,0,0,4,0,3],p===0?10:6),
        opt('闭仓节用，守住余粮','一季内先紧着家中老小。',[0,0,4,-2]),bank(g)];
    }
  }
  function letter(g){
    const o=g.opening,p=o.path,a=o.turn;
    let title,line,offer;
    switch(g.scenarioId){
      case 'hongzhi':
        title='秦淮寄来的书签';
        line=p===0?(a?'你在渡口抄的书，如今已传到乡塾。':'那日借厅听讲的学生凑齐纸墨，请你批读新文章。')+
          (byId(g,1).rank[0]?'榜上有名，乡里都来道贺。':'先生说，不必为一时功名误了读书。'):
          (a?'你亲手抢下的货都卖出去了。':'隔壁掌柜记着那场水，送来了新客人的名帖。')+'清溪商号已结过 '+g.housebook.rooms[0].terms+' 季账。';
        offer=p===0?opt('回乡塾授课','把旧书签留给学生。',[4,0,0,0,0,3],0,4):opt('接下邻铺年礼','商号往来另记一笔。',[0,0,0,2],14,2);break;
      case 'jiajing':
        title='海门换防帖';
        line=(p===0?'盐船靠了岸，水手把你的旗号绣在船头。':'烽铺日日有人交班，赶集的商贩又多起来了。')+
          (a?'那十名先回村的家丁，也带回了沿海舆图。':'二十人同去同还，卫所想借一份操典。');
        offer=opt('誊写操典，传授乡勇','私兵操练 +8。',[0,5],-5,6);break;
      case 'longqing':
        title='海潮退后的红印';
        line=(g.sea.completed?'船行清点了 '+g.sea.completed+' 航货单。':'船行留下了第一本空白航簿。')+
          (o.debt.late?'借据上仍有逾期的朱批。愿你下一回给风浪多留几日。':o.debt.extended?'改契多付的几两，换回了一个季度的从容。':'东家在如期结清的借据上题了「守信」。');
        offer=opt('抄录水程，交给岭南船商','岭南好感 +8、信誉 +4。',[3,0,0,0,0,3],0,o.debt.late?2:6);break;
      case 'wanli':
        title='戍楼雪夜书';
        line=p===2?(a?'驿卒循着旧图找到了河滩。':'那条便道已经立了新路碑。'):a?'驿卒记下缺粮的缘故，盼来岁能再通商。':p?'两家粮袋同印一枚关防，边军寄回一双羊皮手套。':'八箱粮已分到各哨所。夜里炉火不熄，哨兵轮流写了这封谢信。';
        offer=opt('留书边镇，约定互助','辽东好感 +8、信誉 +4。',[0,3,0,0,0,2],0,4);break;
      case 'chongzhen':
        title='石井又见水';
        line=(p===0||a===0?'分过粮的乡亲合力淘了井，捎来头一桶清水。':'熬过夏旱，祖仓又支起了秤杆。')+
          (o.grace?'票号说，旧保书仍可用一次。':'票号说，免息展期已兑付，往后请看清还期。');
        offer=opt('立下义仓的规矩','晋中好感 +8、信誉 +4。',[3,0,0,0,0,4],-8,8);break;
    }
    return [title,line,offer,opt('回信报平安，岁末团聚','一家人围炉守岁。',[0,0,3,6])];
  }
  function collection(g){
    const o=g.opening,d=o.debt;
    // 差徭造成负余额时，清算或急援可能已经筹够款项。保留直接偿还的入口。
    if(g.money>=owed(g))return ['催收当日 · 银两已齐','到期时不足，公账现已有 '+g.money+' 两。含一次违约银 4 两，共须还 '+owed(g)+' 两。',
      opt('用现银还清','从公账支付 '+owed(g)+' 两。'),opt('以工抵债，保留家银','折尽本息。',[0,0,-4,-8],0,-8)];
    const opts=[opt('请船行再宽限一季','再展 90 天，扣家声 4，不再加息。',[],0,-4,d.renewed?'已用过逾期展限':''),
      {...bank(g),label:'借票号银，立即清船债'},
      opt('替船行做工抵债','折尽本息，无须再付银两。',[0,0,-4,-8],0,-8)];
    if(o.level==='easy'&&!o.rescued)opts.unshift(opt('请族亲代垫','动用唯一一次急援，收 45 两，家声 −8，随即还清。'));
    return ['借据到期 · 缺银','船款与本日往来已结清，公账尚有 '+g.money+' 两整银。含一次违约银 4 两，现须还 '+owed(g)+' 两。还有在途货物也不能提前折现。',...opts];
  }
  function pull(g){
    const token=pending(g);
    if(!token)return null;
    const [title,story,...opts]=({start,turn,end:letter,due:collection})[token](g);
    const e={scenario:token,id:g.head,kind:'大事',era:get(g.scenarioId).name+' · '+({start:'立户',turn:'变故',end:'年末回信',due:'催收'})[token],title,story,opts};
    if(token==='start'&&g.opening.debt)e.histId='longqing_open';
    return e;
  }
  function auto(g){
    const o=g.opening,e=g.event;
    let i=0;
    if(e.scenario==='due'&&e.opts.length>2)i=o.level==='easy'&&!o.rescued?0:1;
    if(e.scenario==='turn'&&o.debt){
      const ship=g.sea.voyages.find(v=>v.shipId===1);
      i=Number((!ship||ship.dueDay>90)&&g.money<35+levy(o.level)+16);
    }
    return !e.opts[i].block&&g.money+e.opts[i].money>=0?i:e.opts.findIndex(c=>!c.block&&g.money+c.money>=0);
  }
  function answer(g,e,i){
    const o=g.opening,id=g.scenarioId,c=e.opts[i],n=stamp(g);
    if(e.scenario==='due'){
      if(e.opts.length===2){pay(g,i===0?'扣银':'抵工');i=-1;}
      if(e.opts.length===4){
        if(i===0){rescue(g);pay(g,'族援');}
        i--;
      }
      if(i===0){o.debt.renewed=true;o.debt.due=n+90;}
      if(i===1){Diplomacy.handle(g,'service','r2');pay(g,'转借');}
      if(i===2)pay(g,'抵工');
    }else{
      if(c.money)Economy.post(g,'立户',c.money,e.title);
      if(e.scenario==='start'){
        o.path=i;
        if(id==='hongzhi'&&i===1)Houses.handle(g,'appoint',0,g.head);
        if(id==='jiajing')o.guard=20;
        if(id==='wanli'&&i===1){
          Diplomacy.house(g,'r4').cash-=4;
          Diplomacy.update(g,'r4','合运军粮，两家各押 4 两。');
        }
        if(id==='longqing'&&i!==2)Sea.dispatch(g,1,i===0?'ryukyu':'manila','tea',0);
        if(id==='chongzhen'&&i===0)Economy.pledge(g,5,'春日周济');
        if(id==='chongzhen'&&i===2)Diplomacy.handle(g,'service','r2');
      }else if(e.scenario==='turn'){
        o.turn=i;
        if(id==='jiajing'&&i===1)o.guard=10;
        if(id==='longqing'&&i===1){o.debt.extended=true;o.debt.due=180;}
        if(id==='wanli'&&o.path===2&&i===0)Diplomacy.update(g,'r4','驿路指引。',4);
        if(id==='wanli'&&o.path!==2){
          const {n:qty,lack,price}=grainQuote(g);
          if(!i){
            if(qty>lack)Economy.pledge(g,qty-lack,'辽东军需');
            g.economy.market[1].prices[0].left-=lack;
            if(o.path===1){
              const ally=Diplomacy.house(g,'r4'),outlay=4*(price+1);
              ally.cash-=outlay;
              Diplomacy.update(g,'r4',ally.title+'另备四箱军粮，货本与脚钱共 '+outlay+' 两。');
            }
            Economy.post(g,'军需',0,'军需补粮 '+lack+' 箱',-lack*price);
          }else{
            Diplomacy.update(g,'r4','军需误期。',0,-6);
            Economy.post(g,'军需',0,'未交粮，扣押银',-qty);
          }
        }
        if(id==='chongzhen'&&i===0)Economy.pledge(g,5,'夏荒赈邻');
        if(id==='chongzhen'&&i===2)Diplomacy.handle(g,'service','r2');
      }else{
        o.end=i;
        if(!i){
          const ally={wanli:'r4',longqing:'r5',chongzhen:'r2'}[id];
          if(ally)Diplomacy.update(g,ally,e.title,8,4);
          if(id==='jiajing')World.applyEvent(g,byId(g,g.head),{training:8});
        }
      }
      o.stage++;
    }
    saveLine(g,e.title,c.label+'。'+c.hint);
    return c.hint;
  }

  function status(g){
    const s=get(g.scenarioId),o=g.opening,n=stamp(g),lines=[];
    if(!o)return ['旧谱接续，沿用弘治元年历元。'];
    if(o.debt)lines.push('船行借据 · '+debtText(g));
    if(o.guard)lines.push((o.path?'巡守':'护船')+' '+o.guard+' 人，春末归队。');
    if(o.story&&s.id==='wanli'&&o.path>=0&&o.path<2&&n<90){
      const qty=o.path===0?8:4;
      lines.push(o.turn<0?'军需 '+qty+' 箱，先备稻谷，不足可按辽东市价补购。':o.turn?'军需退契，已扣押银。':'军粮在途，春末收 '+qty*11+' 两。');
    }
    if(o.grace)lines.push('晋中保书 · 还款不足时自动免息展期 90 天一次。');
    if(o.stage===1)lines.push('下封信 · '+deadline(g,s.mid));
    if(o.stage===2)lines.push('年末回信 · '+deadline(g,330));
    if(n<90&&levy(o.level))lines.push('春末另付差徭 '+levy(o.level)+' 两。');
    if(!lines.length)lines.push(o.story?'首年家书已收齐。':'自行经营，未启用首年家书。');
    return lines;
  }
  function validEvent(g,e){
    try{
      const expected=pull(g);
      return !!expected&&['scenario','kind','era','id','histId','title','story'].every(k=>e[k]===expected[k])&&
        JSON.stringify(e.opts)===JSON.stringify(expected.opts)&&e.opts.some(c=>!c.block&&c.money+g.money>=0);
    }catch{return false;}
  }
  function valid(g){
    try{
      const s=get(g.scenarioId),o=g.opening,now=stamp(g),int=Number.isSafeInteger;
      const text=x=>typeof x==='string'&&x.length<=650&&!/[<>&]/.test(x);
      const date=x=>int(x)&&x>=0&&x<=now;
      if(!s||s.year!==g.startYear||!int(now)||now<0||g.reign!=null&&(!int(g.reign)||g.reign<g.startYear))return false;
      const history=g.historyLog||[];
      if(!Array.isArray(history)||history.length>SpecialEvents.HISTORICAL.length||new Set(history.map(x=>x.id)).size!==history.length||
        !history.every(x=>date(x.day)&&text(x.title)&&text(x.label)&&typeof x.changed==='boolean'&&g.seenHist?.includes(x.id)&&
          SpecialEvents.HISTORICAL.some(h=>h.id===x.id)))return false;
      const waiting=g.event?.scenario||g.inbox?.queue.includes('scenario');
      if(o==null)return s.id==='hongzhi'&&!waiting;
      if(o.version!==1||!Object.hasOwn(M.difficulties,o.level)||typeof o.story!=='boolean'||typeof o.rescued!=='boolean'||
        typeof o.grace!=='boolean'||o.grace&&s.id!=='chongzhen'||o.rescued&&o.level!=='easy'||o.settled!==Math.min(g.t,2))return false;
      if(!Array.isArray(o.notes)||o.notes.length>32||!o.notes.every(x=>date(x.day)&&byId(g,x.id)&&text(x.title)&&text(x.body)))return false;
      if(![0,1,2,3].includes(o.stage)||!o.story&&o.stage!==3)return false;
      const maxPath=['hongzhi','jiajing'].includes(s.id)?1:2;
      const maxTurn=s.id==='chongzhen'?2:1;
      if(![o.path,o.turn,o.end].every((v,i)=>o.story&&o.stage>i?int(v)&&v>=0&&v<=[maxPath,maxTurn,1][i]:v===-1))return false;
      if(o.story&&(o.stage===0&&now!==0||o.stage===1&&now>s.mid||o.stage===2&&(now<s.mid||now>330)||o.stage===3&&now<330))return false;
      if(!!o.refunded!==(o.path===0&&s.id==='hongzhi'&&now>=75)||o.refunded!=null&&o.refunded!==true)return false;
      if(o.guard!==(s.id==='jiajing'&&o.story&&o.stage&&now<90?(o.turn===1?10:20):0))return false;
      if(o.guard&&o.guard+Campaign.guard(g)+g.sea.voyages.reduce((v,x)=>v+x.escort,0)+
        g.world.regions.reduce((v,x)=>v+x.garrison,0)>g.world.soldiers)return false;
      const d=o.debt;
      if((s.id==='longqing')!==!!d)return false;
      if(d){
        const due=90+(d.extended?90:0)+(d.renewed?90:0);
        if(![d.extended,d.renewed,d.late].every(x=>typeof x==='boolean')||d.extended!==(o.turn===1)||d.renewed&&!d.late||
          d.due!==due||!date(d.paid)||d.paid&&d.paid!==due||!d.paid&&now>due||d.late&&now<(d.extended?180:90)||
          (d.paid?!['扣银','转借','抵工','族援'].includes(d.method):d.method!==''))return false;
        if(o.stage&&!g.seenHist?.includes('longqing_open'))return false;
      }
      if(g.event?.scenario&&!validEvent(g,g.event))return false;
      return !!g.end||Boolean(waiting)===!!pending(g);
    }catch{return false;}
  }
  return {list,get,rules,setup,begin,note,season,settle,nextStop,pending,pull,resume,answer,validEvent,valid,auto,debtText,status,owed,levy};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Scenarios;
