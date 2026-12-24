/* 大明特殊事件引擎：多幕分支链、延迟伏笔、线索破案、属性/血脉/家人专属隐藏选项与跨季时局。 */
globalThis.SpecialEvents = (Ming => {
  'use strict';
  const {clamp,random,pick,age,date,choice,geneTier,spouse,children,byId}=Ming;
  const worldOf=g=>typeof World!=='undefined'?World.init(g):null;
  const tagged=(tag,opt)=>({...opt,tag});

  // ===== 延迟伏笔结算事件（前幕抉择在数季后爆发因果！） =====
  function resolveHook(g,p,hook){
    const w=worldOf(g);
    switch(hook.id){
      case 'ningwang_loyal':
        return {
          id:p.id,kind:'大事',era:'因果应验 · 鄱阳大捷',
          title:'王阳明捷报飞传 · 勤王首功',
          story:'你此前扣押宁王细作、密呈水师布防的功绩起了决定性作用！王阳明仅用三十五日便生擒朱宸濠，特在奏疏中盛赞你'+g.house+'氏忠义智勇，朝廷厚赏随之抵府！',
          opts:[
            tagged('【大功受赏】',{...choice('领受赏银与江西商路特许',[4,4,0,12,0,10],220,24),world:{risk:-32,regionId:'jiangxi',regionDelta:36},mod:{id:'martial_tide',name:'勤王振武',desc:'习武武力 +3',val:3,turns:4}}),
            {...choice('辞让赏银恳请赐匾扬名',[4,0,0,14,0,16],0,38),world:{risk:-40,regionId:'yingtian',regionDelta:20},aptBoost:[0,14]}
          ]
        };
      case 'ningwang_bribe':
        return {
          id:p.id,kind:'大事',era:'因果反噬 · 逆案株连',
          title:'宁王账簿落网 · 锦衣卫夜叩府门',
          story:'宁王宸濠兵败被擒，锦衣卫在南昌王府抄出往来密账，上面赫然记着你'+g.house+'氏当年收受金银的笔录！百户已带缇骑围住大门！',
          opts:[
            ...(g.money>=140?[tagged('【破财灭口】',{...choice('重金买通锦衣百户焚毁账页',[0,0,0,-8],-140,-8),world:{risk:-22}})]:[]),
            ...(w&&w.rivals.some(r=>r.status==='active')?[tagged('【祸水东引】',{...choice('仿造笔迹嫁祸敌对世家',[5,0,0,4,0,-6],0,0,clamp(48+Math.floor(p.s[0]*0.35),42,90),'笔迹露馅反遭御史参奏！'),world:{rivalHit:true,risk:-12,failDemote:true}})]:[]),
            {...choice('连夜自毁密函死口不认',[2,2,0,-6],0,-6,clamp(42+Math.floor(p.s[0]*0.3),38,85),'锦衣卫搜出余灰，强行削官罚银！'),world:{risk:-15,failDemote:true}},
            {...choice('坦承曾受胁迫并献粮草赎罪',[0,0,0,-10],0,-16),world:{soldiers:-Math.min(w?.soldiers||0,60),risk:-25}}
          ]
        };
      case 'donglin_gratitude':
        return {
          id:p.id,kind:'大事',era:'因果厚报 · 崇祯新政',
          title:'东林孤臣入阁 · 雪中送炭终得报',
          story:'魏忠贤倒台后，当年你在天启年间暗中庇护的那位东林孤臣已平反昭雪、荣升六部大员！今夜他微服登门，亲手奉上荐书与秘藏古卷。',
          opts:[
            tagged('【清流提携】',{...choice('受其举荐共倡江南文教',[8,0,0,14,0,14],80,26),world:{risk:-30,regionId:'beizhili',regionDelta:22},mod:{id:'scholar_boom',name:'文风鼎盛',desc:'研读智慧 +3 · 文试 +6%',val:6,turns:4}}),
            {...choice('请其指点家中晚辈启迪血脉',[4,0,0,10,0,8],0,14),geneAwaken:true}
          ]
        };
      case 'foreign_debt':
        return {
          id:p.id,kind:'大事',era:'因果远航 · 红夷报恩',
          title:'红夷大帆船重返港湾 · 异域重礼',
          story:'三季前被你救下的西洋航海家驾驶满载白银与奇货的大帆船重返海港！他摘帽致礼，愿以三箱佛头银元、新式火铳或南洋海图报答救命之恩。',
          opts:[
            tagged('【美洲白银】',{...choice('收下三箱西洋银元与海贸契约',[2,0,0,10,0,6],260,12),world:{regionId:'fujian',regionDelta:18},mod:{id:'silk_boom',name:'海丝大旺',desc:'产业 +28% · 行商 +16 两',val:28,turns:4}}),
            {...choice('换取红夷燧发铳武装家族私兵',[0,6,0,8],40,8),world:{training:26,soldiers:40,risk:6}},
            {...choice('只要他手绘的《万国航海秘图》',[8,0,0,10,0,6],0,14),aptBoost:[2,16],world:{regionId:'guangdong',regionDelta:24}}
          ]
        };
      default:return null;
    }
  }

  // ===== 即时多幕续集剧情（点击选项后立刻展开第二幕！） =====
  function followup(g,p,key){
    const w=worldOf(g);
    const kids=children(g,p).filter(q=>q.death==null&&age(g,q)<18);
    const kid=kids[0]||null;
    switch(key){
      case 'box_open':{
        const roll=random(g,1,100);
        if(roll<=38){
          return {
            id:p.id,kind:'大事',era:'第二幕 · 破封显灵',
            title:'漆匣启封 · 前朝碧玉丹瓶',
            story:'机括轻响，匣中竟是一只温润无瑕的宣德碧玉瓶，内盛三枚异香扑鼻的古方「洗髓丹」，另附半张《山海脉象图》！',
            opts:[
              tagged('【亲服启灵】',{...choice('由'+p.name+'亲服丹药冲关破脉',[4,4,8,10],0,8),geneAwaken:true}),
              ...(kid?[tagged('【泽被子嗣】',{...choice('赐予爱子/女'+kid.name+'启蒙洗髓',[0,0,0,12],0,10),geneAwaken:true,geneTarget:kid.id})]:[]),
              {...choice('将宣德玉瓶与丹方高价售予王府',[2,0,0,6,0,6],240,6)}
            ]
          };
        }
        if(roll<=72){
          return {
            id:p.id,kind:'大事',era:'第二幕 · 破封见图',
            title:'漆匣启封 · 建文旧臣藏银图',
            story:'匣中并无金玉，唯有一幅以密文绘就的江南古刹地宫藏银图，图角注着「非智勇兼备者不可轻启」。',
            opts:[
              ...(p.s[0]>=65||geneTier(p,'genius')>=1?[tagged('【智破密文】',{...choice('破译密文避开机关独吞宝藏',[6,0,0,12],280,14),aptBoost:[0,10]})]:[]),
              {...choice('携家丁强行掘地寻宝',[0,5,-4,6],190,6,68,'触发暗箭机关仓皇撤出，空手而归。')},
              {...choice('上交应天府衙换取朝廷嘉奖',[2,0,0,6,0,10],40,18),world:{risk:-22,regionId:'yingtian',regionDelta:16}}
            ]
          };
        }
        return {
          id:p.id,kind:'大事',era:'第二幕 · 机括暗藏',
          title:'漆匣启封 · 暴雨梨花毒针！',
          story:'匣盖弹开的刹那，三枚淬蓝细针破风射出！危急关头，须瞬息应对！',
          opts:[
            ...(p.s[1]>=60||geneTier(p,'martial')>=1?[tagged('【武艺格挡】',{...choice('挥袖震落毒针反得暗格秘籍',[2,10,0,10],80,10),aptBoost:[1,14]})]:[]),
            {...choice('翻身闪避砸毁毒匣',[0,4,-4,2],30,4,75,'衣袖擦破微中寒毒，调养数日方愈。')},
            {...choice('高声呼救唤护院以铁盾遮挡',[0,0,-2,4],0,2)}
          ]
        };
      }
      case 'auction_round2':{
        const rv=w?.rivals.find(r=>r.status==='active');
        const rvName=rv?rv.title:'江南豪商';
        return {
          id:p.id,kind:'大事',era:'第二幕 · 终轮竞价',
          title:'秦淮夜拍 · 与'+rvName+'决胜一锤',
          story:'全场屏息！'+rvName+'的大管事冷笑举牌，将那件传说中的「永乐青花缠枝莲梅瓶」喊到了 110 两，挑衅地望向你的包厢！',
          opts:[
            ...(p.s[0]>=70||geneTier(p,'genius')>=2?[tagged('【火眼识赝】',{...choice('当众点破款识破绽令对手大赔',[6,0,0,14,0,14],45,18),world:{rivalHit:true}})]:[]),
            ...(g.money>=135?[tagged('【压轴落锤】',{...choice('加价 135 两强夺国宝转入密藏',[4,0,0,14,4,10],-135,24),aptBoost:[2,14],mod:{id:'silk_boom',name:'名器生辉',desc:'产业 +22% · 行商 +16 两',val:22,turns:3}})]:[]),
            {...choice('虚抬一口价后突然撒手坑死对手',[4,0,0,10,0,4],0,8,74,'对手察觉异样临时收手，拍卖草草收场。'),world:{rivalHit:true}},
            {...choice('微笑收牌保存实力',[2,0,0,6,0,4],0,2)}
          ]
        };
      }
      case 'sage_trial':{
        const real=random(g,1,100)<=72;
        if(!real){
          return {
            id:p.id,kind:'大事',era:'第二幕 · 识破玄机',
            title:'装神弄鬼 · 江湖骗局败露',
            story:'闭关静室中，那「白眉仙师」刚端出朱砂符水，就被你看出袖口藏着市井障眼法的机关火石！',
            opts:[
              {...choice('当场拆穿并没收其行骗银囊',[5,2,0,10,0,4],88,8)},
              {...choice('顺手送官领赏兼赚清名',[3,0,0,8,0,12],25,14),world:{risk:-10}}
            ]
          };
        }
        return {
          id:p.id,kind:'大事',era:'第二幕 · 仙缘三途',
          title:'真隐高人 · 龙脉点化三择',
          story:'老者拂尘一挥，满室檀香如雾，竟是隐居终南山的前朝秘术宗师！他颔首微笑：「缘分已定，你可择一造化！」',
          opts:[
            tagged('【己身破境】',{...choice('为'+p.name+'打通奇经觉醒/升阶血脉',[4,4,6,12],0,10),geneAwaken:true}),
            ...(kid?[tagged('【荫庇后辈】',{...choice('为幼子/女'+kid.name+'启灵传功',[0,0,0,14],0,12),geneAwaken:true,geneTarget:kid.id})]:[]),
            {...choice('求赐《家风安宅阵》福泽全族四季',[4,0,8,12,0,8],0,14),mod:{id:'scholar_boom',name:'紫气文昌',desc:'研读智慧 +3 · 文试 +6%',val:6,turns:4}}
          ]
        };
      }
      default:return null;
    }
  }

  // ===== 12 大明历史时代大事件（融入伏笔、时局与专属选项） =====
  const HISTORICAL=[
    {
      id:'hongzhi_land',era:'弘治中兴',minYear:1489,maxYear:1505,
      build(g,p){
        const partner=spouse(g,p);
        return {
          title:'弘治均田 · 江南丈量',
          story:'孝宗新政整饬赋役，户部侍郎亲赴南直隶核查隐田与鱼鳞册。'+(partner?'爱侣'+partner.name+'连夜捧来家中田契账簿，与你商议对策。':'江南豪绅人人自危，你'+g.house+'氏门下亦有庄田待核。'),
          opts:[
            {...choice('率先呈报鱼鳞清册赢官府嘉许',[3,0,0,4,0,8],-18,12),world:{risk:-12,regionId:'yingtian',regionDelta:14},mod:{id:'bumper',name:'赋平岁丰',desc:'宅费与家用减免 35%',val:35,turns:4}},
            ...(partner?[tagged('【夫妻核账】',{...choice('与'+partner.name+'巧妙分户合法减税',[5,0,0,8,0,6],45,6),assist:{id:partner.id,stat:0,value:6},world:{regionId:'yingtian',regionDelta:10}})]:[]),
            {...choice('趁乱低价收买流民荒田扩张庄产',[2,0,0,0,0,-2],-30,0),world:{regionId:'yingtian',regionDelta:22,risk:6}},
            {...choice('托请故交斡旋暗中隐匿薄产',[0,0,0,2,0,2],58,-2,clamp(62+Math.floor(p.s[5]*0.3),45,92),'书吏走漏风声，反被御史记过。'),world:{risk:9}}
          ]
        };
      }
    },
    {
      id:'zhengde_tour',era:'正德南巡',minYear:1508,maxYear:1517,
      build(g,p){
        const w=worldOf(g),hasArmy=w&&w.soldiers>=60;
        const beauty=geneTier(p,'beauty')>=2||p.s[4]>=90;
        return {
          title:'正德微服 · 豹房选奇',
          story:'武宗朱厚照率边军南巡扬州应天，自称「威武大将军」，微服逛秦淮灯市、访江南奇才猛士。你的名帖恰巧递到了行宫案头。',
          opts:[
            ...(hasArmy?[tagged('【私兵护驾】',{...choice('遣精锐家丁扮作商旅暗中护驾',[0,6,0,8,0,8],0,18),world:{risk:-28,training:12,regionId:'yingtian',regionDelta:16}})]:[]),
            ...(beauty?[tagged('【倾城惊鸿】',{...choice('以风姿才情惊艳行宫赐御扇',[2,0,0,12,4,14],60,22),world:{risk:-20}})]:[]),
            {...choice('赴行宫献策论边防得天子赏识',[6,4,0,6,0,6],0,12,clamp(56+Math.floor((p.s[0]+p.s[1])*0.25),42,95),'言辞直率惹怒近侍，被请出行宫。'),aptBoost:[0,12],mod:{id:'martial_tide',name:'天子尚武',desc:'习武武力 +3',val:3,turns:4}},
            {...choice('闭门谢客潜心治家避其锋芒',[2,2,8,8],20,2)}
          ]
        };
      }
    },
    {
      id:'ningwang_rebel',era:'正德十四年 · 伏笔',minYear:1518,maxYear:1522,
      build(g,p){
        return {
          title:'宁王密使夜访 · 风雨欲来',
          story:'南昌宁王朱宸濠反意已决！深夜一名黑衣密使持王府金令潜入你书房，许诺只要你起兵接应或提供粮船，事成之后封侯拜相。你的抉择将在两季后引爆截然不同的因果！',
          opts:[
            tagged('【大义勤王·埋伏笔】',{...choice('当场扣押密使连夜呈报王阳明',[4,4,0,8,0,10],0,16),world:{risk:-18,regionId:'jiangxi',regionDelta:14},hook:{id:'ningwang_loyal',delay:2}}),
            tagged('【险中贪财·埋伏笔】',{...choice('收下王府黄金二百两静观其变',[0,0,0,4],200,-6),world:{risk:14},hook:{id:'ningwang_bribe',delay:2}}),
            {...choice('严辞逐客暗中加固庄堡备战',[2,4,0,4,0,4],0,6),world:{soldiers:30,regionId:'yingtian',regionDelta:10}}
          ]
        };
      }
    },
    {
      id:'jiajing_rites',era:'嘉靖大礼议',minYear:1523,maxYear:1532,
      build(g,p){
        const scholar=p.rank[0]>=2||geneTier(p,'genius')>=1;
        return {
          title:'大礼议之争 · 朝堂站队',
          story:'新君嘉靖帝欲尊生父兴献王为皇考，与首辅杨廷和等百官势同水火。京师与留都清流纷纷递帖，探问你'+g.house+'氏立场。',
          opts:[
            ...(scholar?[tagged('【经义立言】',{...choice('援引礼经折中上疏两派皆叹',[8,0,0,10,0,14],0,22),world:{risk:-18,regionId:'beizhili',regionDelta:20},mod:{id:'scholar_boom',name:'礼议文潮',desc:'研读智慧 +3 · 文试 +6%',val:6,turns:4}})]:[]),
            {...choice('力挺张璁新派押注帝王圣心',[5,0,0,4,0,5],0,14,clamp(58+Math.floor(p.s[0]*0.32),42,94),'疏文词锋欠妥，反惹两派忌恨。'),world:{risk:-15,regionId:'beizhili',regionDelta:18}},
            {...choice('声援清流共守祖制博海内清誉',[4,0,0,6,0,12],0,18),world:{risk:8,regionId:'yingtian',regionDelta:14}},
            {...choice('托病避议趁机专营南北商号',[0,0,5,6],75,0),aptBoost:[2,10]}
          ]
        };
      }
    },
    {
      id:'jiajing_alchemy',era:'嘉靖中叶',minYear:1538,maxYear:1549,
      build(g,p){
        return {
          title:'西苑青词 · 严党专权',
          story:'嘉靖帝移居西苑修道炼丹，严嵩父子以青词得宠、把持朝政。各省督抚与大族皆须暗备炭敬冰敬，方能立足。',
          opts:[
            {...choice('进献工整青词与江南秘药',[4,0,0,2,0,4],-45,12),world:{risk:-24,regionId:'beizhili',regionDelta:14}},
            {...choice('暗结清流搜集严党罪证',[6,0,0,5,0,10],0,18,clamp(56+Math.floor((p.s[0]+p.s[5])*0.22),42,92),'密折被严府门客截获，招致厂卫盯梢。'),world:{risk:10}},
            {...choice('趁京师空虚广拓江南与海商势力',[2,2,0,4],45,4),world:{regionId:'suzhou',regionDelta:18}}
          ]
        };
      }
    },
    {
      id:'wokou_crisis',era:'嘉靖倭患',minYear:1552,maxYear:1564,
      build(g,p){
        const w=worldOf(g),hasArmy=w&&w.soldiers>=80;
        return {
          title:'东南倭患 · 戚家军募勇',
          story:'倭寇勾结海盗流窜苏松杭嘉，沿海烽烟四起！名将戚继光在浙东创练鸳鸯阵，广募乡勇铁甲共抗海寇。',
          opts:[
            ...(hasArmy?[tagged('【私兵抗倭】',{...choice('率私兵合击倭寇大破海寨',[0,10,-4,10,0,10],60,26,clamp(64+Math.floor((w.training+p.s[1])*0.28),50,96),'海盗狡黠突围，战事惨烈，但终保乡梓无虞。'),world:{risk:-32,training:18,regionId:'zhejiang',regionDelta:34},mod:{id:'martial_tide',name:'鸳鸯阵威',desc:'习武武力 +3',val:3,turns:4}})]:[]),
            {...choice('捐银铸造佛郎机炮助战浙东',[2,4,0,6,0,8],-65,18),world:{risk:-18,regionId:'zhejiang',regionDelta:22}},
            {...choice('闭寨练勇兼收难民工匠',[0,5,4,4],25,6),world:{soldiers:40,training:10}},
            {...choice('趁乱收购沿海贱价丝绸田庄',[2,0,0,0,0,-4],135,-6),world:{regionId:'suzhou',regionDelta:14}}
          ]
        };
      }
    },
    {
      id:'longqing_open',era:'隆庆开关',minYear:1567,maxYear:1573,
      build(g,p){
        return {
          title:'隆庆开关 · 月港开禁通番',
          story:'月港开海后，持引的商船渐多。番商带来大批白银，江南生丝、瓷器的身价跟着上涨。船行来问，这一季可要合本？',
          opts:[
            tagged('【海丝大旺】',{...choice('抢先领引组船出海大兴海贸',[3,0,-2,8,0,8],190,14),world:{regionId:'fujian',regionDelta:28},mod:{id:'silk_boom',name:'隆庆海丝旺',desc:'产业 +28% · 行商 +16 两',val:28,turns:5}}),
            {...choice('购入红夷火器武装家族私兵',[0,6,0,6],-55,6),world:{training:24,risk:6,regionId:'guangdong',regionDelta:18}},
            {...choice('扩建丝瓷货栈稳赚港口抽成',[2,0,0,5,0,4],95,6),aptBoost:[2,12]}
          ]
        };
      }
    },
    {
      id:'wanli_reform',era:'万历新政',minYear:1574,maxYear:1584,
      build(g,p){
        return {
          title:'张居正改革 · 一条鞭法',
          story:'首辅张居正推行考成法与一条鞭法，田赋徭役折银征收，严查豪强欠税。天下财赋一振，守旧士绅暗潮汹涌。',
          opts:[
            {...choice('率先折银纳赋获首辅嘉许',[6,0,0,6,0,8],-40,18),world:{risk:-18,regionId:'huguang',regionDelta:22},mod:{id:'bumper',name:'一条鞭新政',desc:'宅费与家用减免 30%',val:30,turns:4}},
            {...choice('联合士绅暗中抵制清丈保产',[0,0,0,2,0,4],115,-6),world:{risk:14,regionId:'henan',regionDelta:14}},
            {...choice('顺势整顿商号转营白银票号',[4,0,0,6,0,4],70,6),aptBoost:[2,12]}
          ]
        };
      }
    },
    {
      id:'wanli_korea',era:'万历三大征',minYear:1592,maxYear:1600,
      build(g,p){
        const w=worldOf(g),hasArmy=w&&w.soldiers>=100;
        return {
          title:'援朝抗倭 · 辽东大军集结',
          story:'丰臣秀吉大举侵朝，明军渡鸭绿江激战平壤！辽东粮饷告急，兵部紧急向天下豪族征募铁骑与漕粮。',
          opts:[
            ...(hasArmy?[tagged('【铁骑援朝】',{...choice('遣精锐私兵北赴辽东立大功',[0,10,-4,8,0,8],45,28),world:{soldiers:-40,training:20,risk:-34,regionId:'liaodong',regionDelta:38}})]:[]),
            {...choice('承揽京杭漕运军粮赚取差价',[4,0,-2,4,0,6],155,10),world:{regionId:'shandong',regionDelta:22}},
            {...choice('捐银慰劳边军换朝廷褒奖',[2,2,0,6,0,10],-75,20),world:{risk:-22,regionId:'beizhili',regionDelta:16}},
            {...choice('趁边防紧绷收拢晋陕商道',[3,0,0,4],75,4),world:{regionId:'shanxi',regionDelta:18}}
          ]
        };
      }
    },
    {
      id:'donglin_tax',era:'万历后期',minYear:1605,maxYear:1620,
      build(g,p){
        return {
          title:'东林党争 · 矿监税使之祸',
          story:'无锡东林书院清议朝政，声震海内；内廷派出矿监税使横行江南搜刮商民，苏州织工怒潮暗涌。',
          opts:[
            {...choice('慷慨资助东林书院博海内清名',[6,0,0,8,0,12],-45,22),world:{risk:6,regionId:'suzhou',regionDelta:20},mod:{id:'scholar_boom',name:'东林清议',desc:'研读智慧 +3 · 文试 +6%',val:6,turns:4}},
            {...choice('密贿税使借刀重创敌对世家',[2,0,0,2,0,-6],65,-8),world:{rivalHit:true,risk:8}},
            {...choice('暗联江南商帮迫退税使',[3,2,0,6,0,10],30,12),world:{regionId:'yingtian',regionDelta:18}}
          ]
        };
      }
    },
    {
      id:'tianqi_eunuch',era:'天启阉祸 · 伏笔',minYear:1623,maxYear:1627,
      build(g,p){
        return {
          title:'九千岁权倾朝野 · 魏忠贤生祠',
          story:'司礼监秉笔太监魏忠贤掌东厂，各地官绅竞相为其建生祠，东林君子惨遭诏狱。今夜有一位遭东厂追捕的御史孤臣逃至你后门，同时东厂的生祠募捐帖也送到了正厅。',
          opts:[
            tagged('【暗护忠良·埋伏笔】',{...choice('密藏孤臣于地窖并敷衍东厂',[6,0,0,8,0,10],-30,18),world:{risk:4,regionId:'zhejiang',regionDelta:14},hook:{id:'donglin_gratitude',delay:4}}),
            {...choice('重金献媚换取东厂免查金牌',[0,0,0,-4,0,-8],-80,-12),world:{risk:-45}},
            {...choice('拒帖闭门暗中扩练护院精兵',[2,6,0,8],0,14),world:{soldiers:65,training:14,risk:16}}
          ]
        };
      }
    },
    {
      id:'chongzhen_storm',era:'崇祯烽烟',minYear:1632,maxYear:1665,
      build(g,p){
        return {
          title:'小冰河大旱 · 闯王烽烟四起',
          story:'连年奇旱蝗灾席卷北方，关中饥荒、闯军四起、关外铁骑叩关！江淮亦受旱情波及，天下动荡，正是世家定鼎乾坤之时。',
          opts:[
            {...choice('开仓赈济流民收编为铁甲私兵',[2,6,0,8,0,10],-70,20),world:{soldiers:150,training:12,risk:8,regionId:'shaanxi',regionDelta:28}},
            {...choice('尽忠勤王守卫留都与大运河',[4,6,0,8,0,10],0,26),world:{risk:-30,regionId:'yingtian',regionDelta:24}},
            {...choice('囤积粮草趁乱经略巴蜀西南',[4,4,0,6],105,6),world:{regionId:'sichuan',regionDelta:28,risk:12},mod:{id:'famine',name:'江淮岁饥',desc:'田庄产业暂减 25%',val:25,turns:3}}
          ]
        };
      }
    }
  ];

  // ===== 非公式化多样特殊事件（多幕开匣、夜拍博弈、破案推演、异人试炼、家人互动、海上救人伏笔） =====
  const SPECIAL=[
    {
      id:'mystery_box',tag:'多幕奇遇',
      can:(g,p)=>age(g,p)>=16,
      build(g,p){
        return {
          title:'鬼市封印漆匣 · 一念藏凶吉',
          story:'秦淮暗市角落，一名神秘货郎压低斗笠，掏出一只刻满宣德年款与火漆密印的紫檀方匣：「要价 45 两，匣内或是前朝秘宝，亦或暗藏机括，买定离手！」',
          opts:[
            ...(g.money>=45?[tagged('【二幕破封】',{...choice('买下漆匣今夜亲自破封查验',[2,0,0,4],-45,0),followup:'box_open'})]:[]),
            ...(g.money>=45?[tagged('【稳赚转手】',{...choice('买下不拆直接转卖京城古董商',[2,0,0,4,0,4],48,4)})]:[{...choice('与货郎口舌交锋替旁人掌眼赚佣银',[4,0,0,6,0,4],24,3)}]),
            {...choice('细察火漆纹路识其渊源后离开',[5,0,0,4,0,2],0,3),aptBoost:[0,6]}
          ]
        };
      }
    },
    {
      id:'qinhuai_auction',tag:'世家博弈',
      can:(g,p)=>age(g,p)>=18,
      build(g,p){
        const w=worldOf(g),rv=w?.rivals.find(r=>r.status==='active');
        return {
          title:'秦淮珍宝夜拍 · 龙争虎斗',
          story:'金陵最大典当行举办秘藏夜拍，压轴拍品据传是宫中流出的「永乐青花梅瓶」。台下坐着'+(rv?rv.title:'各大商帮')+'的代表，正频频向你投来挑衅目光。',
          opts:[
            tagged('【入局竞价·二幕】',{...choice('举牌跟进试探对手底牌',[3,0,0,6,0,4],0,4),followup:'auction_round2'}),
            ...(geneTier(p,'fortune')>=1||p.s[5]>=70?[tagged('【商脉暗访】',{...choice('买通后台小厮探清底价稳赚佣银',[4,0,0,6,0,8],85,8)})]:[]),
            {...choice('袖手旁观与邻座雅士品茗论画',[4,0,4,8,0,6],0,5)}
          ]
        };
      }
    },
    {
      id:'sage_omen',tag:'血脉试炼',
      can:(g,p)=>age(g,p)>=14,
      build(g,p){
        const clever=p.s[0]>=72||geneTier(p,'genius')>=1;
        return {
          title:'紫气东来 · 异人叩门问缘',
          story:'一位白眉道人停在府门前望气良久，高声道：「府上隐有贵脉浮沉，贫道愿入室点化，但须诚心设坛三日，香火银 50 两。」路人议论纷纷，不知是真仙还是江湖术士。',
          opts:[
            ...(g.money>=50?[tagged('【二幕试炼】',{...choice('奉上香火银请入静室验明真伪',[2,0,0,4],-50,2),followup:'sage_trial'})]:[]),
            ...(clever?[tagged('【慧眼试探】',{...choice('出三道道藏深题当门考校',[6,0,0,8,0,6],0,8),followup:'sage_trial'})]:[{...choice('请道人当门露一手看家本领',[2,0,0,4,0,4],0,4),followup:'sage_trial'}]),
            {...choice('赠一壶清茶礼送出府',[1,0,6,8,0,4],0,4),aptBoost:[3,8]}
          ]
        };
      }
    },
    {
      id:'mystery_vault',tag:'线索破案',
      can:(g,p)=>age(g,p)>=16,
      build(g,p){
        return {
          title:'金陵银库失窃案 · 抽丝剥茧',
          story:'应天府知府请你协助查办一桩奇案：官银库雨夜失银三千两。现场留有三条线索：①门锁完好，钥匙仅「账房掌柜」与「守库老兵」持有；②库内青砖印着半枚沾有昂贵松烟墨的文士靴印，而老兵目不识丁且常年穿草鞋；③掌柜近日在秦淮赌坊欠下巨债。你判断真凶是？',
          opts:[
            tagged('【指认掌柜】',{...choice('账房掌柜监守自盗，当堂搜其书房！',[9,0,0,12,0,12],110,16),world:{risk:-12,regionId:'yingtian',regionDelta:12},aptBoost:[0,10]}),
            tagged('【指认老兵】',{...choice('守库老兵勾结外贼，严刑拷问！',[0,0,0,-6,0,-4],0,-4,10,'老兵冤屈哭诉，真凶趁机逃之夭夭。')}),
            tagged('【指认飞贼】',{...choice('必是江湖飞贼翻墙而入，全城通缉！',[0,0,0,-4,0,-2],0,-2,15,'门窗丝毫未动，知府暗叹你判断失误。')})
          ]
        };
      }
    },
    {
      id:'mystery_tea',tag:'线索破案',
      can:(g,p)=>age(g,p)>=16,
      build(g,p){
        return {
          title:'江南毒茶疑案 · 细辨蛛丝',
          story:'贡茶试饮会上两位贵客突然腹痛！线索如下：①所有宾客均饮了同一口井水沏的同一批龙井；②唯有两位中毒者用了新买的一对「彩釉锡嘴茶壶」盛热茶，其余人皆用紫砂壶；③该批彩釉壶出自城西某敌对商号的劣质铅釉窑。你当场断定祸首是？',
          opts:[
            tagged('【指认铅釉茶壶】',{...choice('祸在劣质彩釉铅毒，查封城西黑窑！',[8,0,0,10,0,14],95,16),world:{rivalHit:true,regionId:'zhejiang',regionDelta:12},mod:{id:'silk_boom',name:'茶名远扬',desc:'产业 +22% · 行商 +16 两',val:22,turns:3}}),
            tagged('【指认井水】',{...choice('必定有人在院中井水投毒！',[0,0,0,-6,0,-4],0,-4,10,'喝井水的十余人皆安然无恙，全场哗然。')}),
            tagged('【指认茶农】',{...choice('茶叶采摘有毒，严惩茶农！',[0,0,0,-6,0,-4],0,-4,10,'用紫砂壶饮同一批茶者毫无异状，冤枉好人。')})
          ]
        };
      }
    },
    {
      id:'shipwreck_foreigner',tag:'海疆伏笔',
      can:(g,p)=>age(g,p)>=18,
      build(g,p){
        return {
          title:'落难红夷水手 · 潮落海滩',
          story:'一场台风过后，几名金发碧眼的西洋航海家抱着罗盘与湿透的海图漂到江南荒滩，官兵正四处搜捕私渡番人。他们指着大海比划，承诺来日必驾宝船厚报。',
          opts:[
            tagged('【暗中搭救·埋伏笔】',{...choice('藏匿船舱悉心医治并送其出海',[3,0,0,8,0,6],-25,6),world:{risk:5},hook:{id:'foreign_debt',delay:3}}),
            {...choice('拿走其单筒望远镜与星盘后放行',[7,0,0,6],35,4),aptBoost:[0,12]},
            {...choice('押送海防衙门换取官府嘉奖',[0,3,0,4,0,8],40,12),world:{risk:-18,regionId:'fujian',regionDelta:12}}
          ]
        };
      }
    },
    {
      id:'rival_assassin',tag:'世家暗战',
      can:(g,p)=>{
        const w=worldOf(g);
        return age(g,p)>=18&&w&&w.rivals.some(r=>r.status==='active');
      },
      build(g,p){
        const w=worldOf(g);
        const rv=w.rivals.find(r=>r.status==='active'&&r.ladies.some(L=>L.seduced))||w.rivals.find(r=>r.status==='active');
        const hasInsider=rv.ladies.some(L=>L.seduced);
        const lady=rv.ladies.find(L=>L.seduced);
        return {
          title:'黑衣夜袭 · '+rv.title+'的暗箭',
          story:hasInsider
            ?rv.title+'暗雇江湖死士今夜行刺，幸得你在敌府勾引的'+lady.name+'提前飞鸽传书，连刺客暗号与撤退路线都写得清清楚楚！'
            :rv.title+'忌惮我族日盛，竟暗雇江湖刺客夜潜庄园，寒光已至窗棂！',
          opts:[
            ...(hasInsider?[tagged('【内应反杀】',{...choice('借'+lady.name+'密报设伏生擒并栽赃敌族嫡嗣',[5,6,0,12,0,8],85,16),world:{rivalHit:true,allBastardsClout:22,regionId:rv.region,regionDelta:18}})]:[]),
            ...(w.soldiers>=60?[tagged('【私兵合围】',{...choice('一声梆响调动私兵铁网尽歼刺客',[0,9,0,10,0,6],45,14),world:{training:12,regionId:rv.region,regionDelta:12}})]:[]),
            {...choice('亲手迎敌血战退贼',[0,9,-5,6,0,6],20,12,clamp(54+Math.floor(p.s[1]*0.35),42,95),'一番激斗击退刺客，臂膀微受剑伤。')},
            {...choice('报官弹劾借官府打压敌族',[2,0,0,4,0,6],0,10),world:{risk:-10,regionId:rv.region,regionDelta:10}}
          ]
        };
      }
    },
    {
      id:'family_banquet',tag:'阖家逸事',
      can:(g,p)=>age(g,p)>=18&&(spouse(g,p)||children(g,p).some(k=>k.death==null)),
      build(g,p){
        const partner=spouse(g,p),kid=children(g,p).find(k=>k.death==null);
        const who=kid?kid.name:partner.name;
        return {
          title:'中秋桂花宴 · 宾客出题考家风',
          story:'府中大摆桂花家宴，几位江南名士微醺之下兴起考校'+g.house+'氏家风，把目光投向了座中的'+who+'。满堂宾客皆在静候佳音。',
          opts:[
            ...(kid?[tagged('【提携后辈】',{...choice('让'+kid.name+'即席赋诗展现少年锐气',[2,0,0,10,0,8],0,14),assist:{id:kid.id,stat:0,value:10},mod:{id:'scholar_boom',name:'家风雅誉',desc:'研读智慧 +3 · 文试 +6%',val:6,turns:3}})]:[]),
            ...(partner?[tagged('【伉俪同心】',{...choice('与'+partner.name+'联袂抚琴酬宾',[2,0,4,14,2,12],0,12),assist:{id:partner.id,stat:5,value:10}})]:[]),
            {...choice('亲自舞剑助兴彰显文武兼备',[0,7,4,10,0,8],0,10),mod:{id:'martial_tide',name:'豪气干云',desc:'习武武力 +3',val:3,turns:3}},
            {...choice('大开善门分赠桂糕四邻同乐',[0,0,6,12,0,12],-15,12),mod:{id:'bumper',name:'乡邻和睦',desc:'宅费与家用减免 25%',val:25,turns:3}}
          ]
        };
      }
    },
    {
      id:'yongle_scroll',tag:'典籍奇遇',
      can:(g,p)=>age(g,p)>=16,
      build(g,p){
        return {
          title:'《永乐大典》秘卷现世',
          story:'金陵旧书坊暗室突现三册黄绫抄本，竟是宫中失散的《永乐大典》孤本！详载古今兵法、水利与算学秘术。',
          opts:[
            ...(g.money>=80?[tagged('【孤本秘藏】',{...choice('倾囊购下全族传阅研习',[12,4,0,10],-80,14),aptBoost:[0,16],mod:{id:'scholar_boom',name:'大典藏书',desc:'研读智慧 +3 · 文试 +6%',val:6,turns:4}})]:[]),
            {...choice('连夜雇书手誊抄副本后转售孤本',[6,0,-4,4],105,4,76,'书商压价仅微赚一笔。')},
            {...choice('购下或引荐恭呈翰林院博圣眷',[3,0,0,6,0,12],0,18),world:{risk:-22,regionId:'beizhili',regionDelta:14}}
          ]
        };
      }
    },
    {
      id:'qinhuai_muse',tag:'秦淮风月',
      can:(g,p)=>age(g,p)>=18,
      build(g,p){
        const charm=geneTier(p,'beauty')>=1||p.s[4]>=80;
        return {
          title:'秦淮名姝夜访 · 画舫求助',
          story:'才貌双绝的秦淮名姝遭豪强逼债，听闻'+p.name+'风雅仁厚，连夜乘画舫前来求助，愿以诗画与金陵贵妇圈秘闻相报。',
          opts:[
            ...(charm?[tagged('【风流倾心】',{...choice('凭风度折服佳人免赎银共建暗网',[3,0,0,12,4,12],0,12),world:{allLadiesAffection:26,allBastardsClout:18}})]:[]),
            ...(g.money>=50?[tagged('【暗网情报】',{...choice('仗义赎身托其经营敌族情报网',[2,0,0,8,2,8],-50,10),world:{allLadiesAffection:22,allBastardsClout:14}})]:[{...choice('邀入偏厅抚琴论诗暂避风头',[4,0,0,10,0,8],0,8)}]),
            {...choice('以名望施压恶霸护其安稳还乡',[0,0,0,10,0,10],0,10)}
          ]
        };
      }
    },
    {
      id:'general_defects',tag:'江湖猛将',
      can:(g,p)=>age(g,p)>=18,
      build(g,p){
        return {
          title:'边塞猛将夜投 · 落魄铁骑',
          story:'暴雨之夜，一位身披旧甲的关外游击将军带着数十名旧部扣响侧门。他因得罪监军太监被迫挂印逃亡，愿投靠名门效力。',
          opts:[
            ...(g.money>=45?[tagged('【收编精锐】',{...choice('雪中送炭收编为私兵教头',[0,6,0,8,0,4],-45,8),world:{soldiers:80,training:22,risk:10},mod:{id:'martial_tide',name:'边将督训',desc:'习武武力 +3',val:3,turns:4}})]:[]),
            {...choice('邀其于后院切磋枪法剑术',[0,12,-4,6],0,6),aptBoost:[1,16]},
            {...choice('赠干粮马匹助其远遁江湖',[0,2,0,8,0,10],0,10)}
          ]
        };
      }
    },
    {
      id:'white_lotus',tag:'地下暗流',
      can:(g,p)=>age(g,p)>=18,
      build(g,p){
        return {
          title:'白莲密使夜访 · 地下暗桩',
          story:'一名自称白莲教江南堂主的蒙面人潜入书房，称教中眼线遍布两京十三省，愿替你暗中策反敌族内应与搅动地方格局。',
          opts:[
            ...(g.money>=35?[tagged('【暗桩交易】',{...choice('暗中交易借其眼线全面策反敌族',[2,0,0,4],-35,0),world:{allBastardsClout:26,allLadiesAffection:20,risk:16}})]:[]),
            {...choice('设伏擒拿献交锦衣卫领赏',[0,5,0,8,0,10],55,18),world:{risk:-28}},
            {...choice('礼送出境两不相干',[2,0,4,6,0,4],0,4)}
          ]
        };
      }
    }
  ];

  function takeDue(g,p){
    const hooks=g.hooks||[];
    while(hooks.length){
      const i=hooks.reduce((best,h,j)=>h.dueT<hooks[best].dueT?j:best,0);
      if(hooks[i].dueT>g.t)break;
      const ev=resolveHook(g,p,hooks.splice(i,1)[0]);
      if(ev)return ev;
    }
    return null;
  }
  // 沿用同一年代窗口和史册编号，新朝的诏令由在位君主裁定。
  const council=[
    ['鱼鳞图册','江南隐田积弊，户部请核田亩。','丈量田亩','减赋劝耕'],
    ['南巡之议','江南连岁丰收，地方官奏请御驾南巡。','轻骑巡察','遣使访民'],
    ['藩镇异动','江西有密疏告警，宗藩私募部曲。','水师戒备','派使安抚'],
    ['宗庙议礼','礼部为新朝宗庙祀典争执不休。','亲定新仪','集议修典'],
    ['方士进言','有方士进献金丹，太医院请先查明来历。','查禁妄言','拨资修医书'],
    ['沿海告急','东南海商上书，请朝廷整饬海防。','扩充水师','筑垒安民'],
    ['市舶新政','海贸早已开放，月港船舶日增，商户请求增设市舶司。','增设市舶司','减免港税'],
    ['赋役新章','新朝财赋渐繁，户部建议简并杂役。','试行折银','宽限三年'],
    ['辽东军报','边将急奏邻境有警，粮道漫长。','增兵固边','开仓济民'],
    ['江南税议','织户联名请减机税，商路亟需疏通。','整顿税关','罢征杂税'],
    ['内廷越权','内廷私发谕令，御史请清查。','收回印信','明定章程'],
    ['北地旱灾','数府告旱，边军与郡县争相请粮。','调运军粮','开仓赈济']
  ];
  function imperialEvent(g,h){
    const [title,story,a,b]=council[HISTORICAL.indexOf(h)];
    return {id:g.court.ruler,kind:'大事',era:date(g)[0]+' · 御前',histId:h.id,title,story,opts:[
      {...choice(a,[3,2,0,-2,0,1],0,8),state:[36000,-2]},
      {...choice(b,[1,0,0,4,0,4],0,3),state:[-48000,6]}
    ]};
  }
  function roll(g,p,key){
    const due=takeDue(g,p);
    if(due)return due;
    if(g.t<2||['office','love'].includes(key))return null;
    const year=date(g)[2];
    const seenHist=g.seenHist||[];
    // 2. 符合当前明代年份的历史大事件
    const dueHist=HISTORICAL.filter(h=>!seenHist.includes(h.id)&&year>=h.minYear&&year<=h.maxYear);
    if(dueHist.length&&g.t-(g.lastEvent||0)>=2&&random(g,1,100)<=62){
      const h=dueHist[0];
      if(g.court)return imperialEvent(g,h);
      const built=h.build(g,p);
      return {id:p.id,kind:'大事',era:h.era,histId:h.id,title:built.title,story:built.story,opts:built.opts.slice(0,4)};
    }
    // 3. 多样化特殊事件（多幕链、破案推演、拍卖博弈、血脉试炼、家人互动）
    if(g.t-(g.lastEvent||0)>=3&&random(g,1,100)<=44+Math.floor((p.apt?.[3]||0)/35)*3){
      const recent=g.seenSpec||[];
      const pool=SPECIAL.filter(s=>s.can(g,p)&&!recent.includes(s.id));
      const list=pool.length?pool:SPECIAL.filter(s=>s.can(g,p));
      if(!list.length)return null;
      const s=pick(g,list),built=s.build(g,p);
      if(s.id.startsWith('mystery_')){
        // 顺序随本案掷骰一次，之后直接存入事件，读档不重新洗牌。
        for(let i=built.opts.length-1;i>0;i--){
          const j=random(g,0,i);
          [built.opts[i],built.opts[j]]=[built.opts[j],built.opts[i]];
        }
      }
      return {id:p.id,kind:'大事',era:s.tag,specId:s.id,title:built.title,story:built.story,opts:built.opts.slice(0,4)};
    }
    return null;
  }

  function remember(g,id,title,label,changed=false,who){
    if(!(g.seenHist||=[]).includes(id)){
      g.seenHist.push(id);
      (g.historyLog||=[]).push({id,day:Ming.stamp(g),title,label,changed,...(who?{who}:{})});
    }
  }
  function history(g){
    const before=[],live=[],changed=[],available=[];
    const year=date(g)[2];
    for(const h of HISTORICAL){
      if(h.maxYear<(g.startYear??1488)){before.push(h);continue;}
      if(!g.seenHist?.includes(h.id)){
        if(h.minYear<=year&&year<=h.maxYear)available.push(h);
        continue;
      }
      const r=g.historyLog?.find(x=>x.id===h.id);
      // 旧档若仍留有御前纪事，可按原题辨认；无记录时不猜测选择与日期。
      const rewritten=r?.changed??g.logs.some(l=>l.headline===council[HISTORICAL.indexOf(h)][0]);
      (rewritten?changed:live).push({...h,...r});
    }
    return {before,live,changed,available};
  }
  function stats(g){
    return {seen:(g.seenHist||[]).length,total:HISTORICAL.length};
  }

  return {HISTORICAL,SPECIAL,takeDue,roll,followup,stats,remember,history};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.SpecialEvents;
