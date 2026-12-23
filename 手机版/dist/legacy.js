/* 家训与传家宝。只保存规则选择、修习进度、家族成就和结算游标。 */
globalThis.Legacy = (Ming => {
  'use strict';
  const paths = [
    {name:'诗书传家', art:0, attr:0, keys:['study'], extra:'读书'},
    {name:'习武强身', art:1, attr:1, keys:['train'], extra:'练武'},
    {name:'广结善缘', art:3, attr:5, keys:['trade','tour'], extra:'营生或游历'},
    {name:'和睦养生', art:5, attr:2, keys:['love','rest'], extra:'家事或休养'}
  ];
  const {attrs,addStat:award}=Ming;
  // 编号用于存档中的位标记，增加收藏时只在末尾追加。
  const treasures = [
    {name:'紫毫湖笔', goal:'一人智慧达 50', attr:0, need:50, value:g=>peak(g,p=>p.s[0]),
      art:'<path d="m18 35 21-28 3 3-20 28zM32 17l4 4M19 34l5 4M18 35c-9-1-5 6-12 9 9 1 14 0 16-6"/><path class="gilt" d="M28 20l4 5-9 12-5-4z"/><path d="M9 32c-8-6-1-10 4-11M33 37c4 0 5-3 7-5"/>'},
    {name:'龙泉剑', goal:'一人武力达 50', attr:1, need:50, value:g=>peak(g,p=>p.s[1]),
      art:'<path d="m19 34 20-19 4-10-10 5-20 19zM17 31l21-21M7 38l7-7 4 4-7 7zM8 36l5 5"/><path class="gilt" d="m9 22 17 17-3 2L7 25z"/><path d="M9 39c-9-1-2-12-6-13M8 39c-6-8 3-5-3-13"/>'},
    {name:'并蒂簪', goal:'结成一门姻缘', attr:4, need:1, value:g=>+g.people.some(p=>p.mate),
      art:'<path d="M31 21 6 43l22-26M38 23v11m0 4v3"/><path class="gilt" d="M30 12c-4-9 8-9 6 0 9-5 10 6 2 6 6 6-3 10-6 3-5 7-12-2-5-5-5-7 2-10 3-4z"/><circle cx="32" cy="16" r="2"/><circle cx="38" cy="36" r="2"/><path d="M22 23c-9 2-13-4-13-4s7-3 13 4zm1-3q-8 0-7-10 8 3 7 10"/>'},
    {name:'如意锁', goal:'首位孩子入谱', attr:2, need:1, value:g=>+g.people.some(p=>p.parents.length),
      art:'<path d="M16 19v-5a8 8 0 1 1 16 0v5M20 19v-5a4 4 0 1 1 8 0v5"/><path class="gilt" d="M12 20h24c7 1 8 11 1 12l-7 1-6 4-6-4-7-1c-7-1-6-11 1-12z"/><path d="M14 27q3-6 10 0 7-6 10 0M14 35v6m10-3v6m10-9v6"/>'},
    {name:'檀木算盘', goal:'同时拥有三类产业', attr:5, need:3, value:g=>g.property.filter(n=>n>0).length,
      art:'<g transform="rotate(-10 24 24)"><rect class="gilt" x="5" y="10" width="38" height="28" rx="2"/><path d="M5 22h38M13 10v28m7-28v28m8-28v28m7-28v28"/><path stroke-width="3" d="M11 15h4m-4 13h4m-4 5h4m3-15h4m-4 7h4m-4 7h4m4-17h4m-4 11h4m-4 7h4m3-17h4m-4 11h4m-4 6h4"/></g>'},
    {name:'松烟砚', goal:'文官晋至进士', attr:0, need:3, value:g=>peak(g,p=>p.rank[0]),
      art:'<path d="M8 27 28 8l14 10v6L22 43 8 33zM8 27l14 10 20-19M22 37v6"/><path class="gilt" d="M15 27q-1-4 9-9l8 6-10 8q-4 0-7-5z"/><path d="m26 15 8 6M12 16 6 6m7 6V8m-3 6H6"/>'},
    {name:'铜虎符', goal:'武官晋至指挥使', attr:1, need:3, value:g=>peak(g,p=>p.rank[1]),
      art:'<path class="gilt" d="M8 22q7-10 16-7l8 2 2-5 5 5 5 3-2 6h-7l-1 6h4v4H27l-1-8h-8l-4 4h3v4H7l2-9Q2 24 5 16q4-6 6-1-4 1-3 7z"/><path d="M22 16v11M18 17l-2 4m10-4 2 4m9 0h1M13 23l2 2m16-5 2 2"/>'},
    {name:'金丝家谱', goal:'完成首次家主交接', attr:3, need:1, value:g=>g.transfers,
      art:'<path class="gilt" d="M10 8h29v34H13q-4 0-4-4V11z"/><path d="M10 38h29M16 8v30M12 14h7m-7 7h7m-7 7h7M25 12h8v17h-8zM28 17h2m-2 4h2m-2 4h2"/>'}
  ];
  const mask=(1<<treasures.length)-1;
  const pages=new WeakMap();
  const valid=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
  const level=n=>n>=18?3:n>=6?2:1;
  const grade=n=>['','一阶','二阶','三阶'][level(n)];
  const peak=(g,fn)=>g.people.reduce((n,p)=>Math.max(n,fn(p)),0);
  const count=n=>treasures.reduce((sum,_,i)=>sum+((n>>i)&1),0);
  const record=(g,headline,body)=>Ming.log(g,'宗族',headline,body);
  // 旧档从载入当天起修习。曾经达成的里程碑不因变卖产业或族人辞世消失。
  function init(g){
    const s=g.legacy||{};
    const study=paths.map((_,i)=>Array.isArray(s.study)&&valid(s.study[i],0,18)?s.study[i]:0);
    const flags=valid(s.unlocked,0,mask)?s.unlocked:0;
    let unlocked=flags;
    treasures.forEach((item,i)=>{
      const bit=1<<i;
      if(!(unlocked&bit)&&item.value(g)>=item.need)unlocked|=bit;
    });
    return g.legacy={
      path:valid(s.path,0,paths.length-1)?s.path:-1,study,unlocked,
      claimed:valid(s.claimed,0,mask)?s.claimed&unlocked:0,
      changeAt:valid(s.changeAt,g.t,g.t+4)?s.changeAt:g.t,
      last:valid(s.last,g.t-1,g.t)?s.last:g.t,
      next:valid(s.next,1,g.next)?s.next:g.next
    };
  }
  function ready(g){const s=g.legacy||init(g);return count(s.unlocked & ~s.claimed);}
  function eligible(g,p) {
    const head=Ming.byId(g,g.head);
    return p.death==null&&(p.id===g.head || p.gen>head.gen);
  }
  // 入谱当天按当时的藏品发放。旧档中待发的奖励仍可在季末补发一次。
  function welcome(g){
    const s=g.legacy;
    if(!s||s.next>=g.next)return;
    const next=s.next;s.next=g.next;
    if(!s.claimed)return;
    const bumps=attrs.map(()=>0);
    treasures.forEach((t,i)=>{if(s.claimed&(1<<i))bumps[t.attr]+=2;});
    for(const child of g.people){
      if(child.id<next||!child.parents.length||child.death!=null)continue;
      const gains=bumps.map((n,i)=>{
        const before=child.s[i];
        award(child,i,n);
        return child.s[i]>before?attrs[i]+' +'+(child.s[i]-before):'';
      }).filter(Boolean);
      if(gains.length)record(g,child.name+'承家藏',gains.join('，')+'。');
    }
  }
  function afterTurn(g){
    const s=init(g);
    if(s.last===g.t)return;
    s.last=g.t;
    if(g.end?.type==='loss')return;
    welcome(g);
    const path=paths[s.path];
    if(!path)return;
    const old=s.study[s.path];
    const now=s.study[s.path]=Math.min(18,old+(path.keys.includes(g.lastKey)?2:1));
    const grew=level(old)<level(now);
    const summary=path.name+' · '+grade(now);
    if(g.t%4===0){
      const chosen=g.people.filter(p=>eligible(g,p));
      let improved=0;
      for(const p of chosen){
        if(p.s[path.attr]<Ming.CAP)improved++;
        award(p,path.attr,level(now));
      }
      if(improved||grew)record(g,grew?'家训精进':'春日传习',summary+'，'+(improved?improved+' 位族人'+attrs[path.attr]+'提升，最多 +'+level(now)+'。':'族人该项属性已满。'));
    }else if(grew)record(g,'家训精进',summary+'，今后每春'+attrs[path.attr]+' +'+level(now)+'。');
    if(g.t%4===0)init(g);
  }
  function handle(g,action,arg){
    if(g.end||g.event)return '请先处理当前事件。';
    const s=init(g),i=Number(arg);
    if(!/^\d$/.test(String(arg)))return '请选择一项。';
    if(action==='book'&&(i===0||i===1)){pages.set(g,i);return '';}
    if(action==='path'&&paths[i]){
      if(s.path===i)return '当前正奉行这条家训。';
      if(s.path!==-1&&s.changeAt>g.t)return '再过 '+(s.changeAt-g.t)+' 季可改立家训。';
      s.path=i;s.changeAt=g.t+4;
      const text='立「'+paths[i].name+'」为家训，四季后可改立。';
      record(g,'家训入谱',text);
      return text;
    }
    if(action==='claim'&&treasures[i]){
      const item=treasures[i],bit=1<<i;
      if(s.claimed&bit)return '此物已入藏。';
      if(!(s.unlocked&bit))return '尚未达成「'+item.goal+'」。';
      const p=Ming.current(g);
      if(!p||p.death!=null)return '请先选定一位族人。';
      welcome(g);
      s.claimed|=bit;
      const before=p.s[item.attr];
      award(p,item.attr,4);
      const delta=p.s[item.attr]-before;
      const text=p.name+'领得'+item.name+'，'+attrs[item.attr]+(delta?' +'+delta:'已满')+'。';
      record(g,'新添传家宝',text+'今后入谱的孩子'+attrs[item.attr]+' +2。');
      return text;
    }
    return '请选择一项。';
  }
  function note(g,p){
    const s=g.legacy||init(g),path=paths[s.path];
    if(!path||!eligible(g,p))return '';
    const n=s.study[s.path];
    return `<div class="lg-note"><b>${path.name} · ${grade(n)}</b><span>每春${attrs[path.attr]} +${level(n)}</span></div>`;
  }
  function pathCard(s,p,i,t){
    const checked=s.path===i,locked=s.changeAt>t&&s.path!==-1,n=s.study[i];
    const max=n<6?6:18;
    const state=checked?'奉行中':locked?'待改立':s.path===-1?'立家训':'改立';
    return `<button type="button" data-act="legacy:path:${i}" class="lg-path${checked?' lg-chosen':''}" aria-pressed="${checked}" ${locked||checked?'disabled':''}>
      <span class="lg-path-top"><i class="lg-art" aria-hidden="true" style="background-position:${p.art%3*50}% ${p.art>=3?100:0}%"></i>
        <span><strong>${p.name}</strong><span>每春${attrs[p.attr]} +${level(n)}</span></span>
      </span>
      <span class="lg-progress"><i style="width:${n/max*100}%"></i></span>
      <span class="lg-path-base"><span>${grade(n)} · ${n===18?'圆满':n+'/'+max}</span><b>${state}</b></span>
    </button>`;
  }
  function pathPanel(g,s){
    const path=paths[s.path];
    const text=path?(s.study[s.path]===18?'家训已修至三阶。':'安排'+path.extra+'，多修习 1 点。')+'<span>'+(s.changeAt>g.t?'再过 '+(s.changeAt-g.t)+' 季可改立。':'可改立，原有进度保留。')+'</span>':'选一条立为家训，每春惠及家主与晚辈。<span>四季后可改立。</span>';
    return `<p class="lg-explain">${text}</p>
      <div class="lg-paths">${paths.map((p,i)=>pathCard(s,p,i,g.t)).join('')}</div>
      <div class="lg-foot">每季修习 1 点，满 6、18 点进阶。家主与晚辈每春受益，换代后仍沿用。</div>`;
  }
  function treasureCard(g,s,item,i){
    const earned=!!(s.unlocked&(1<<i)),claimed=!!(s.claimed&(1<<i));
    const progress=earned||item.need===1?'':' · '+item.value(g)+'/'+item.need;
    const text=claimed?'已入藏':earned?'领取':'未达成';
    const action=earned&&!claimed?`<button type="button" data-act="legacy:claim:${i}" aria-label="领取${item.name}">领取</button>`:`<b>${text}</b>`;
    return `<div class="lg-item ${claimed?'lg-owned':earned?'lg-earned':''}">
       <svg class="lg-treasure" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${item.art}</svg>
       <div><strong>${item.name}</strong><span>${attrs[item.attr]} +4</span><small>${item.goal}${progress}</small></div>${action}
     </div>`;
  }
  function collection(g,s){
    const p=Ming.current(g);
    return `<p class="lg-explain">由当前族人 <b>${p.name}</b> 领取，属性最多 +4。每件藏品还让今后出生或收养的孩子对应属性 +2。</p>
      <div class="lg-items">${treasures.map((item,i)=>treasureCard(g,s,item,i)).join('')}</div>`;
  }
  function panel(g){
    const s=g.legacy||init(g),available=count(s.unlocked&~s.claimed),active=pages.get(g)||0;
    const tabs=['传家家训','传家宝 '+count(s.claimed)+'/'+treasures.length].map((name,i)=>
      `<button type="button" data-act="legacy:book:${i}" aria-pressed="${i===active}">${name}${i===1&&available?'<b>'+available+' 可领</b>':''}</button>`).join('');
    return `<section class="lg-panel" aria-label="家风传承"><div class="lg-tabs">${tabs}</div>${active?collection(g,s):pathPanel(g,s)}</section>`;
  }
  return {init,panel,handle,welcome,afterTurn,note,ready};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Legacy;
