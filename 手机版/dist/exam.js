/* 明代科举互动模块：大比吉年、备考风范、贡院经义策论、甲第荣誉（案首/解元/状元/榜眼/探花/三元及第）。 */
globalThis.Exam = (Ming => {
  'use strict';
  const {clamp,random,date,log,byId,addStat,geneTier,chinese}=Ming;

  // 经义与明代典故题库
  const CLASSICS=[
    {q:'「大学之道，在明明德，在亲民」下句为何？',opts:['在止于至善','在格物致知','在正心诚意'],ans:0},
    {q:'明初洪武年间编纂、用以清查天下田亩赋税的图册名为？',opts:['鱼鳞图册','清明上河图','禹贡地域图'],ans:0},
    {q:'明代江南乡试考场「江南贡院」坐落于何处？',opts:['应天府秦淮河畔','杭州西湖孤山','苏州虎丘山麓'],ans:0},
    {q:'心学大家王阳明于龙场悟道后，提出的核心治学主张是？',opts:['知行合一','存天理灭人欲','经世致用'],ans:0},
    {q:'明代科举乡试第一名与会试第一名分别称为？',opts:['解元、会元','案首、状元','探花、榜眼'],ans:0},
    {q:'明代殿试一甲三名合称「三鼎甲」，依次为？',opts:['状元、榜眼、探花','会元、解元、状元','进士、举人、秀才'],ans:0},
    {q:'「先天下之忧而忧，后天下之乐而乐」出自哪篇名作？',opts:['岳阳楼记','醉翁亭记','滕王阁序'],ans:0},
    {q:'明代张居正推行将田赋徭役合并折银征收的改革称作？',opts:['一条鞭法','两税法','租庸调制'],ans:0},
    {q:'明初废除中书省丞相后，辅佐皇帝票拟奏章的机构是？',opts:['内阁','军机处','尚书省'],ans:0},
    {q:'明代科举正科乡试每三年举行一次，惯例定于何年？',opts:['子午卯酉年秋闱','辰戌丑未年春闱','寅申巳亥年冬闱'],ans:0}
  ];

  // 明代真实朝堂策论题库（不同策论取向对应不同加成，无死板唯一解）
  const ESSAYS=[
    {
      q:'【策论 · 东南海防与市舶】沿海私贩与倭患屡禁不止，阁下以为当如何处置？',
      opts:[
        {label:'疏堵并用：开月港领引通商，以商税养水师',score:14,fame:4,note:'主考深赞「洞悉经世实务」'},
        {label:'严饬海禁：修筑沿海卫所，寸板不许下海',score:9,fame:2,note:'礼部守旧派颔首称妥'},
        {label:'招抚海商：赐予官身编练船队共抗倭寇',score:12,fame:3,note:'兵部大员赞其颇有胆略'}
      ]
    },
    {
      q:'【策论 · 漕运与治河】黄河屡屡南徙淤塞大运河，京师漕粮告急，如何解局？',
      opts:[
        {label:'束水攻沙：固筑长堤借水刷沙，兼疏海运备用',score:14,fame:4,note:'工部考官拍案称绝，直追潘季驯之策'},
        {label:'兴修屯田：于北直隶广开水田，减轻南粮北运',score:12,fame:3,note:'清流考官赞其体恤江南民力'},
        {label:'严核漕弊：清查运丁私带商货，重整漕运法度',score:10,fame:3,note:'都察院考官称其铁面刚直'}
      ]
    },
    {
      q:'【策论 · 赋役与兼并】江南大户隐田逃赋，小民流离失所，请陈整饬之策。',
      opts:[
        {label:'清丈折银：重造鱼鳞清册，田赋徭役合而折银',score:14,fame:4,note:'户部考官盛赞切中时弊'},
        {label:'轻徭薄赋：裁撤冗官内帑，休养生息安抚流民',score:12,fame:5,note:'翰林清流称其仁厚有古风'},
        {label:'兴办义仓：劝谕乡绅共设常平仓以济凶年',score:11,fame:3,note:'考官评其稳重可行'}
      ]
    },
    {
      q:'【策论 · 九边军饷】宣府大同九边岁费数百万两，国库捉襟见肘，如何足兵足食？',
      opts:[
        {label:'恢复开中：令盐商运粮赴边换取盐引，兵商两利',score:14,fame:4,note:'主考叹为「深得洪武盐法精义」'},
        {label:'清核虚冒：裁汰老弱空额，重赏能战家丁精锐',score:12,fame:3,note:'兵部考官颇为赏识'},
        {label:'互市羁縻：适度开边马市，以茶丝易战马省军费',score:11,fame:3,note:'阁臣赞其老成谋国'}
      ]
    }
  ];

  const STYLES=[
    {id:'bagu',name:'谨守八股',desc:'起承转合严谨工整，保底稳健（墨卷基础分 +8）。',cost:0,base:8,ceil:4,risk:0},
    {id:'celun',name:'策论时务',desc:'直陈经世大略，智慧高或具天资血脉时极易夺魁！',cost:0,base:4,ceil:14,risk:0},
    {id:'xingjuan',name:'行卷交游',desc:'考前支银 18 两与同年名士切磋行卷（基础分 +12，略涨风议）。',cost:18,base:12,ceil:8,risk:3}
  ];

  let active=null;

  function isGrandYear(g,lv){
    const y=date(g)[2];
    if(lv===1)return (y-1480)%3===0; // 乡试大比年
    if(lv===2)return (y-1481)%3===0; // 会试大比年
    return false;
  }

  function start(g,p){
    const step=Ming.nextRank(g,p,0);
    if(!step||!step.ready||step.lv>2)return null;
    const seed=(g.seed^Math.imul(g.t+7,2654435761)^p.id*97)>>>0;
    const cIdx=seed%CLASSICS.length;
    const eIdx=((seed>>>8)+step.lv)%ESSAYS.length;
    const rawC=CLASSICS[cIdx];
    // 洗牌选项避免永远是第一项
    const order=[0,1,2];
    const rot=(seed>>>4)%3;
    const shuffled=order.map((_,i)=>rawC.opts[(i+rot)%3]);
    const rightIdx=(3-rot)%3;
    active={
      personId:p.id,lv:step.lv,exam:step.exam,targetName:step.name,
      cost:step.cost,odds:step.odds,rep:step.rep,grand:isGrandYear(g,step.lv),
      stage:0,style:null,score:0,
      classic:{q:rawC.q,opts:shuffled,ans:rightIdx,picked:-1},
      essay:{...ESSAYS[eIdx],picked:-1},
      notes:[]
    };
    return active;
  }

  function current(){return active;}
  function cancel(){active=null;}

  function pickStyle(g,styleId){
    if(!active||active.stage!==0)return false;
    const st=STYLES.find(s=>s.id===styleId);
    const p=byId(g,active.personId);
    if(!st||!p||g.money<active.cost+st.cost)return false;
    active.style=st;
    let bonus=st.base;
    if(st.id==='celun'&&(p.s[0]>=68||geneTier(p,'genius')>=1))bonus+=10;
    if(active.grand){bonus+=8;active.notes.push('适逢三年大比吉年，文运加成 +8');}
    active.score=50+Math.min(24,Math.floor((p.s[0]-40)*0.35))+geneTier(p,'genius')*6+bonus;
    active.stage=1;
    return true;
  }

  function answerClassic(idx){
    if(!active||active.stage!==1||![0,1,2].includes(idx))return false;
    active.classic.picked=idx;
    if(idx===active.classic.ans){
      active.score+=14;
      active.notes.push('第一场四书经义对答如流，考官朱批「根柢深厚」（+14 分）');
    }else{
      active.score+=2;
      active.notes.push('第一场经义略有疏漏（正确为「'+active.classic.opts[active.classic.ans]+'」）');
    }
    active.stage=2;
    return true;
  }

  function answerEssay(g,idx){
    if(!active||active.stage!==2||![0,1,2].includes(idx))return null;
    const opt=active.essay.opts[idx];
    if(!opt)return null;
    active.essay.picked=idx;
    active.score+=opt.score;
    active.notes.push('第二场策论：'+opt.note+'（+'+opt.score+' 分）');
    return finalize(g,opt.fame||0);
  }

  function finalize(g,extraFame){
    const s=active;
    const p=byId(g,s.personId);
    if(!p)return null;
    const styleCost=s.style?.cost||0;
    if(styleCost){g.money=Math.max(0,g.money-styleCost);}
    if(s.style?.risk&&typeof World!=='undefined'&&!g.court){
      const w=World.init(g);w.risk=clamp(w.risk+s.style.risk,0,100);
    }
    const finalScore=clamp(s.score+random(g,-4,6),30,115);
    const boostedOdds=clamp(Math.round(s.odds+(finalScore-72)*0.75),25,100);
    // 手动推进考场结果，保持与 engine.js 晋升机制完全一致
    g.route=0;
    g.money-=s.cost;
    p.examAt=Ming.stamp(g)+90;
    const pass=random(g,1,100)<=boostedOdds;
    let honor='',honorBonus=0,triple=false;
    if(pass){
      p.rank[0]++;p.fails[0]=0;
      g.fame+=s.rep+extraFame;
      addStat(p,3,10);addStat(p,5,4);
      p.honors??=[];
      if(s.lv===0&&finalScore>=86){honor='案首';honorBonus=5;}
      else if(s.lv===1&&finalScore>=88){honor='解元';honorBonus=10;}
      else if(s.lv===2){
        if(finalScore>=94){honor='状元';honorBonus=24;}
        else if(finalScore>=86){honor='榜眼';honorBonus=16;}
        else if(finalScore>=78){honor='探花';honorBonus=12;}
        else {honor='二甲进士';honorBonus=6;}
      }
      if(honor){
        if(!p.honors.includes(honor))p.honors.push(honor);
        g.fame+=honorBonus;
        addStat(p,0,honor==='状元'?6:3);
        if(honor==='状元'&&p.honors.includes('解元')){
          triple=true;
          if(!p.honors.includes('三元及第'))p.honors.push('三元及第');
          g.fame+=30;
          // 三元及第绝世奇才，额外触发一次血脉觉醒/升阶！
          p.genes??=[];
          const up=p.genes.find(x=>x.tier<3);
          if(up){up.tier++;Ming.applyGeneBorn(p);}
          else if(p.genes.length<2){p.genes.push({id:'genius',tier:2,chain:1});Ming.applyGeneBorn(p);}
        }
      }
      log(g,'仕途',p.name+s.exam+'高中'+(honor?' · '+honor:''),
        s.exam+'放榜！墨卷评定 '+finalScore+' 分，成功晋为「'+s.targetName+'」'+(honor?'，荣膺「'+honor+'」加家声 +'+honorBonus:'')+(triple?'！更成就大明稀世「三元及第」，名动天下、血脉跃升！':'。'));
    }else{
      p.fails[0]++;
      addStat(p,0,4);addStat(p,3,-3);
      log(g,'仕途',p.name+s.exam+'名落孙山','墨卷评定 '+finalScore+' 分，惜未中式。苦读获益智慧 +4，下次应试成功率提高 16%。');
    }
    // 推进一个时间步长的日常经济结算（按单日/步长不重复扣考费，只走时间）
    active.result={pass,finalScore,boostedOdds,honor,honorBonus,triple};
    active.stage=3;
    return active.result;
  }

  function renderDialog(g,btn){
    const s=active;
    if(!s)return '';
    const p=byId(g,s.personId);
    if(s.stage===0){
      return `<div class="ex-box">
        <div class="ex-head"><b>${p.name} · 赴${s.exam}</b><span>晋升目标：${s.targetName} · 盘缠 ${s.cost} 两</span></div>
        ${s.grand?'<div class="ex-grand">适逢明代三年大比正科吉年！本届应试墨卷额外 +8 分</div>':''}
        <p>贡院号舍已备妥。请先选定本届应试风范，随后作答经义与明代策论两题定甲第名次（高分可夺<strong>${s.lv===0?'案首':s.lv===1?'解元':'状元 / 榜眼 / 探花'}</strong>！）。</p>
        <div class="choices">${STYLES.map(st=>{
          const lack=g.money<s.cost+st.cost;
          return btn('exam:style:'+st.id,`<strong>${st.name}${st.cost?' · 另需 '+st.cost+' 两':''}</strong><small>${st.desc}</small>`,'choice',lack?'disabled':'');
        }).join('')}</div>
        <div class="row buttons">${btn('exam:quick','跳过笔试直接放榜（'+s.odds+'%）','light')}${btn('close','暂缓赴考','light')}</div>
      </div>`;
    }
    if(s.stage===1){
      return `<div class="ex-box">
        <div class="ex-head"><b>第一场 · 四书经义与典故</b><span>风范：${s.style.name}</span></div>
        <p class="ex-q">${s.classic.q}</p>
        <div class="choices">${s.classic.opts.map((txt,i)=>btn('exam:classic:'+i,`<strong>${['甲','乙','丙'][i]}、${txt}</strong>`,'choice')).join('')}</div>
      </div>`;
    }
    if(s.stage===2){
      return `<div class="ex-box">
        <div class="ex-head"><b>第二场 · 朝堂实务策论</b><span>墨卷暂评 ${s.score} 分</span></div>
        <p class="ex-note">${s.notes.at(-1)||''}</p>
        <p class="ex-q">${s.essay.q}</p>
        <div class="choices">${s.essay.opts.map((o,i)=>btn('exam:essay:'+i,`<strong>${o.label}</strong>`,'choice')).join('')}</div>
      </div>`;
    }
    const r=s.result;
    return `<div class="ex-box ex-result">
      <div class="ex-banner ${r.pass?'is-pass':'is-fail'}">
        <span class="chop">${r.pass?(r.honor||'高中'):'落第'}</span>
        <h3>${r.pass?p.name+'高中'+s.targetName+(r.honor?' · '+r.honor:''):'名落孙山 · 再接再厉'}</h3>
        <p>墨卷总评 <b>${r.finalScore}</b> 分 · 综合中式率 ${r.boostedOdds}%</p>
      </div>
      ${r.triple?'<div class="ex-grand">绝世传奇！连中解元与状元，成就「三元及第」！家声 +30，天资血脉破境升阶！</div>':''}
      <ul class="ex-notes">${s.notes.map(n=>'<li>'+n+'</li>').join('')}</ul>
      ${btn('exam:done','收卷回府','solid block')}
    </div>`;
  }

  return {start,current,cancel,pickStyle,answerClassic,answerEssay,renderDialog,isGrandYear};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Exam;
