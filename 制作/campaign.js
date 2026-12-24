/* 辽东军务。兵额包含在外官军，私兵仅作额外护送，不并入官军。 */
globalThis.Campaign=(M=>{
  'use strict';

  const {byId,age,clamp,stamp,sign}=M;
  const plans=[
    {name:'固守关隘',cost:120000,men:1500,base:37,terrain:10,desc:'借城防据守，胜则边防 +8、影响 +3'},
    {name:'驰援辽东',cost:240000,men:3000,base:56,terrain:-6,desc:'越山驰援，胜则边防 +14、影响 +8'},
    {name:'遣使议和',cost:80000,men:0,base:32,terrain:0,desc:'以文才折冲，成功缓解敌情，边防 +4'},
    {name:'收缩防线',cost:0,men:0,base:0,terrain:0,desc:'当日回撤，边防 −10、民心 −4、本族影响最多 −8'}
  ];
  const army=g=>g.council.army;
  const create=g=>({total:12000,morale:68,grain:72,border:58,enemy:64,fatigue:0,again:g.t,active:null,last:null});
  const free=g=>army(g).total-(army(g).active?.men||0);
  const guard=g=>g.council?.army?.active?.escort||0;
  const ally=g=>Diplomacy.active(Diplomacy.house(g,'r4'))&&Diplomacy.bond(g,'r4').ally>stamp(g);
  const generals=g=>['e10','e9',...M.alive(g).filter(p=>p.id!==g.head&&p.id!==g.focus&&Council.free(g,p)&&
    !g.expect.some(e=>e.parents.includes(p.id))&&!World.expecting(g,p)).map(p=>'p'+p.id)];
  const skill=(g,a)=>Council.fit(g,a.general,a.k===2?0:3);
  const who=(g,a)=>Council.member(g,a.general).name;
  function make(g,k,general,escort){
    const w=army(g);
    return {k,general,escort,start:stamp(g),men:plans[k].men,paid:plans[k].cost,emperor:g.court.ruler,
      stage:k<2?'road':'envoy',support:ally(g),morale:w.morale,grain:w.grain,enemy:w.enemy,
      terrain:plans[k].terrain+(k===0?Math.floor(w.border/10):0),fatigue:w.fatigue};
  }
  function chance(g,a,mode=a.stage){
    const logistics=mode==='supply'?16:mode==='fast'?-10:0;
    const supply=clamp(a.grain+logistics),morale=clamp(a.morale+(mode==='fast'?10:0));
    const score=plans[a.k].base+Math.floor(skill(g,a)/4)+Math.floor(morale/6)+Math.floor(supply/7)+a.terrain+
      (a.support&&ally(g)?8:0)+(a.escort?5:0)+(mode==='fast'?6:0)-Math.floor(a.enemy/3)-Math.floor(a.fatigue/4);
    return clamp(score,8,96);
  }
  function outlook(g,a){
    if(a.k===3)return '主动撤离';
    const scores=a.stage==='road'?[chance(g,a,'supply'),chance(g,a,'fast')]:[chance(g,a)];
    const min=Math.min(...scores),max=Math.max(...scores);
    return (min===max?min:min+'–'+max)+'%';
  }
  function compare(g){
    const a=army(g).active;
    return '当前押运胜算 '+chance(g,a,'supply')+'%，轻装抢道 '+chance(g,a,'fast')+'%。';
  }
  function reason(g,k,general='e10',escort=0){
    const w=army(g),p=plans[k];
    if(!p||!Number.isInteger(k)||![0,30].includes(escort)||k>=2&&escort)return '方案或护送人数有误';
    if(w.active)return '已有军务在途';
    if(g.t<w.again)return '边军休整中，余 '+(w.again-g.t)+' 季';
    if(Council.available(g))return Council.available(g);
    if(k!==3&&!generals(g).includes(general))return '主将正忙或已失去资格';
    if(p.men>free(g))return '官军不足';
    if(p.cost&&g.court.treasury<p.cost)return '库银不足，可收缩防线';
    if(escort>World.freeSoldiers(g))return '机动私兵不足 30 人';
    return '';
  }
  function launch(g,k,general='e10',escort=0){
    if(reason(g,k,general,escort))return false;
    const w=army(g),a=make(g,k,k===3?'e10':general,escort);
    Council.mark(g);Council.spend(g,a.paid);w.active=a;
    if(k===3)finish(g);
    else Council.note(g,'辽东告急 · '+plans[k].name,Council.authority(g)+'命'+who(g,a)+'出发，预付 '+a.paid+' 两，官军 '+a.men+' 人，私兵护送 '+escort+' 人。');
    return true;
  }
  function march(g,i){
    const a=army(g).active;
    if(!a||a.stage!=='road'||stamp(g)!==a.start+30||![0,1].includes(i))return false;
    a.stage=i?'fast':'supply';
    if(i&&a.general.startsWith('p')&&M.random(g,1,100)<=6){
      const p=Council.person(g,a.general);
      M.recordDeath(g,p,'阵亡');World.syncKin(g);Council.sync(g);
    }
    return true;
  }
  function nextStop(g,n){
    const a=army(g).active;
    if(!a)return n;
    const left=a.start+(a.stage==='road'?30:90)-stamp(g);
    return Math.min(n,Math.max(1,left));
  }
  function sync(g){
    const a=army(g).active;
    if(!a)return;
    if(a.general.startsWith('p')){
      const p=byId(g,+a.general.slice(1));
      if(p.death!=null||p.s[2]<20||p.id===g.head||p.id===g.court.ruler||p.id===g.court.heir||p.id===g.council.chief){
        a.general='e10';
        Council.note(g,'阵前换将',p.name+(p.death!=null?'故去':'另有重任')+'，由'+who(g,a)+'接掌军务，沿用原军饷与归期。');
      }
    }
    if(a.emperor!==g.court.ruler){
      a.emperor=g.court.ruler;
      Council.note(g,'新君承诏',M.ruler(g).name+'接手辽东军务，兵额及粮饷照旧。');
    }
    if(a.support&&!ally(g)){
      a.support=false;
      Council.note(g,'辽东撤援',Diplomacy.house(g,'r4').title+'盟约已止，失去 8 点胜算加成，原部继续执行。');
    }
  }
  function finish(g){
    const w=army(g),a=w.active,k=a.k,c=g.court,retreat=k===3;
    const odds=retreat?0:chance(g,a),won=!retreat&&M.random(g,1,100)<=odds;
    const loss=Math.round(a.men*(won?(a.stage==='fast'?.12:.08):.20)),back=a.men-loss;
    const delta=retreat?-8:won?[3,8,0][k]:-6;
    const reg=g.world.regions.find(r=>r.id==='liaodong'),prev=w.border,trust=c.trust;
    const actual=World.share(reg,'player',delta,Diplomacy.truce(g,'r4'));
    c.trust=clamp(c.trust+(won?3:retreat?-4:-6));
    w.border=clamp(w.border+(retreat?-10:won?[8,14,4][k]:-12));
    w.enemy=clamp(w.enemy+(won?-12:6),30,95);
    w.total-=loss;w.fatigue=clamp(w.fatigue+(a.men?18:0));w.morale=clamp(w.morale+(won?6:-6));
    if(a.men)w.grain=clamp(w.grain-(a.stage==='supply'?6:16));
    if(k===1&&a.support&&ally(g))Diplomacy.relief(g);
    const verdict=retreat?'回撤':won?'告捷':'失利';
    const line=plans[k].name+' · '+verdict+'。'+(k===1&&a.support?'驰援盟友，好感 +6。':'')+(retreat?'':who(g,a)+'，胜算 '+odds+'%。')+
      '已付 '+a.paid+' 两。官军 '+a.men+' 人，损失 '+loss+'，归队 '+back+'。护送私兵归队 '+a.escort+'。'+
      '边防 '+sign(w.border-prev)+'，本族影响 '+sign(actual)+'，民心 '+sign(c.trust-trust)+'。';
    w.last={...a,won,at:stamp(g),odds,loss,back,actual,line};w.active=null;w.again=g.t+4;
    if(!won&&g.council.chief)g.council.prestige=clamp(g.council.prestige-3);
    if(typeof Chronicle!=='undefined')Chronicle.add(g,'war',[a.emperor,...(/^p\d+$/.test(a.general)?[+a.general.slice(1)]:[])],'辽东战报 · '+verdict,line);
    Council.note(g,'辽东战报 · '+verdict,line);
  }
  function settle(g){
    const a=army(g).active;
    if(!a)return;
    if(a.stage==='road'&&stamp(g)>=a.start+30)Council.enqueue(g,'supply');
    else if(stamp(g)>=a.start+90)finish(g);
  }
  function season(g){
    const w=army(g);
    w.fatigue=clamp(w.fatigue-4);w.grain=clamp(w.grain+3);w.enemy=clamp(w.enemy+2,30,95);
    if(!w.active&&g.t>=w.again&&w.enemy>=80)w.border=clamp(w.border-2);
  }
  function valid(g){
    const w=army(g),a=w?.active,n=Number.isSafeInteger;
    if(!w||!n(w.total)||w.total<0||!n(w.again)||![w.morale,w.grain,w.border,w.enemy,w.fatigue].every(v=>n(v)&&v>=0&&v<=100))return false;
    if(w.last&&(!n(w.last.loss)||w.last.loss<0||!n(w.last.back)||w.last.back<0||w.last.loss+w.last.back!==w.last.men||typeof w.last.line!=='string'))return false;
    if(!a)return true;
    if(!g.court||![0,1,2].includes(a.k)||a.men!==plans[a.k].men||a.paid!==plans[a.k].cost||
      ![a.start,a.morale,a.grain,a.enemy,a.fatigue,a.terrain].every(n)||a.start<0||a.start>stamp(g)||a.start+90<=stamp(g)||
      a.emperor!==g.court.ruler||typeof a.support!=='boolean'||free(g)<0||![0,30].includes(a.escort)||a.k===2&&a.escort)return false;
    if(g.world.regions.reduce((u,r)=>u+r.garrison,0)+g.sea.voyages.reduce((u,v)=>u+v.escort,0)+a.escort>g.world.soldiers)return false;
    if(!['e9','e10'].includes(a.general)){
      const p=Council.person(g,a.general);
      if(!p||a.general!=='p'+p.id||p.death!=null||age(g,p)<18||p.id===g.head||p.id===g.focus||p.id===g.court.ruler||
        Council.occupied(g,p.id)||Houses.post(g,p)>=0||g.sea.voyages.some(v=>v.officer===p.id))return false;
    }
    const days=stamp(g)-a.start;
    if(a.k===2)return a.stage==='envoy';
    return a.stage==='road'?days<30||days===30&&(g.event?.dispatch==='supply'||g.council.queue.includes('supply')):
      days>=30&&['fast','supply'].includes(a.stage);
  }
  return {create,free,guard,ally,plans,generals,make,outlook,compare,reason,launch,march,nextStop,sync,settle,season,valid};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Campaign;
