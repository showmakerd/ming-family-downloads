
(() => {
'use strict';
const M=Ming,$=s=>document.querySelector(s),root=$('#root'),pop=$('#popup');
const prefix='ming-household-1-', screens=['home','clan','shop','office','world','logs'],screenNames=['家宅','族谱','产业','仕途','舆图','纪事'];
const attrIcons=['book','sword','heart','smile','flower','users'], attrDesc=[
  '提高文试成功率和行商收入，才学出众时有机会受邀赴文会。',
  '决定武职晋升机会，身手不凡可受镖局之邀。',
  '不足 35 时学习与行商效率降低，不足 25 无法晋升，降至 0 会辞世。',
  '影响应试、结亲和添丁。低于 35 时学习与行商效率降低。',
  '影响说亲、行商与游历所得的家声，出众时画师可能登门。',
  '有助结亲、行商、官职晋升，也带来更多合作机会。'
];
const routeNames=['文官拜相','武将称帝'], autoNames={civil:'文官拜相',military:'武将称帝',family:'养育后代',wealth:'经商置业'};
let houseIndex=0,displayMode='standard';
const modes={standard:'标准',lite:'精简',reduced:'减少动态'};
try{
 const mode=localStorage.getItem(prefix+'display');
 if(Object.hasOwn(modes,mode))displayMode=mode;
 else if(matchMedia('(prefers-reduced-motion: reduce)').matches)displayMode='reduced';
}catch{}
let game,tab='home',clanSub='tree',shopSub='land',chosen='study',filter='全部',historyN=30,sound=false,autoplay=null,autoTimer,toastTimer,openType='',lock=false,previousFocus=null;
let firstEntry=false,recovering=false,autoBase,lastAuto='',autoIssue='',backupIssue='';
let sessionOnly=false,returnGame=null,temporary=null,slots={};
let autoPrefs={mode:'civil',speed:780,length:0},lastTouched=0;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n.toLocaleString('zh-CN'), short=n=>Math.abs(n)>=1e8?M.round(n/1e8)+'亿':Math.abs(n)>=10000?M.round(n/10000)+'万':fmt(n);
const monthDay=(t,d)=>((t%4)*3+Math.floor(d/30)+1)+'月'+(d%30+1)+'日';
const compactSign=n=>Math.abs(n)>=10000?(n>0?'+':'−')+M.round(Math.abs(n)/10000)+'万':M.sign(n);
const when=(g,t=g.t,d=t===g.t?g.day:0)=>M.date(g,t)[0]+' · '+monthDay(t,d||0), person=()=>M.current(game), family=()=>M.alive(game);
const btn=(action,label,cls='',attrs='')=>`<button type="button" data-act="${action}" class="${cls}" ${attrs}>${label}</button>`;
const roundBtn=(action,ic,text)=>btn(action,icon(ic,20),'round',`title="${text}" aria-label="${text}"`);
const right=icon('arrow',15),rule='<i class="rule"></i>';
const deskUI={btn,esc,short},deskFilters=new WeakMap();
let deskTrip=null;
function toast(msg,n=2400){
  const el=$('#toast');el.textContent=msg;el.classList.add('visible');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),n);
}
// 浏览器拒绝访问时，槽位内容未知。只有明确读到 null 才可视作空槽。
const slotStatus={empty:'尚无存档',ok:'可读取',broken:'数据损坏',version:'版本暂不支持',denied:'浏览器拒绝访问',quota:'本机存储空间不足',blocked:'浏览器拒绝写入',changed:'存档已在别处变化',temporary:'仅本次打开'};
function rawSlot(slot){
 try{
  const raw=localStorage.getItem(prefix+slot);
  return {slot,raw,kind:raw===null?'empty':'raw'};
 }catch{return {slot,kind:'denied'};}
}
function parseSlot(raw,slot){
 try{
  const data=JSON.parse(raw),undo=slot==='editorUndo',g=undo?data.before:data;
  if(undo&&typeof data.ref!=='string')throw Error();
  const old=g?.calendar!==2||!g?.diplomacy||!g?.council||!g?.economy||!g?.scenarioId||!g?.scrollBook;
  return {slot,raw,old,ref:undo?data.ref:null,...valid(g)};
 }catch{return {slot,raw,kind:'broken'};}
}
function get(slot){
 const s=rawSlot(slot);
 return s.kind==='raw'?parseSlot(s.raw,slot):s;
}
// 每次落笔都重读并与当时看到的原文比较，包括确认框打开期间的跨标签更换。
function checkSlot(before){
 const now=rawSlot(before.slot);
 if(now.kind==='denied'||before.kind==='denied')return {slot:before.slot,kind:'denied'};
 if(now.raw!==before.raw)return {slot:before.slot,kind:'changed'};
 return {slot:before.slot,kind:'ok'};
}
function writeSlot(before,raw){
 const result=checkSlot(before),slot=before.slot;
 if(result.kind!=='ok')return result;
 try{
  if(raw===null)localStorage.removeItem(prefix+slot);
  else localStorage.setItem(prefix+slot,raw);
  return {slot,raw,kind:'ok'};
 }catch(e){return {slot,kind:e.name==='QuotaExceededError'?'quota':'blocked'};}
}
function protectOriginal(){
 if(!autoBase.old||autoBase.kind!=='ok')return;
 const prior=rawSlot('previous');
 if(prior.kind==='raw'){
  if(prior.raw!==autoBase.raw)backupIssue='更新前原档已有内容，本次未替换。';
  else backupIssue='';
  return;
 }
 const copy=writeSlot(prior,autoBase.raw);
 if(copy.kind!=='ok'){
  backupIssue='更新前原档未写成，'+slotStatus[copy.kind]+'。已保护原自动档。';
  return copy;
 }
 backupIssue='';
}
function save(slot='auto',g=game){
 pedigree.invalidate();
 if(slot!=='auto')return writeSlot(slots[slot],JSON.stringify(g));
 if(sessionOnly&&g===game)return {slot,kind:'temporary'};
 const check=checkSlot(autoBase);
 const result=check.kind!=='ok'?check:protectOriginal()||writeSlot(autoBase,JSON.stringify(g));
 if(result.kind==='ok'){
  autoBase=result;
  lastAuto=g.house+'氏 · '+when(g);
  autoIssue='';
 }else if(g===game||result.kind==='changed'||result.kind==='denied'){
  autoIssue='自动保存失败，'+slotStatus[result.kind]+'。';
 }
 if(g===game)showSaveWarning();
 return result;
}
function showSaveWarning(){
 const msg=sessionOnly?'仅本次打开，自动保存已暂停。':autoIssue;
 let el=root.querySelector('.warning[data-save]');
 if(!msg){el?.remove();return;}
 if(!el){
  el=document.createElement('div');el.className='warning';el.dataset.save='';
  el.setAttribute('role','status');(root.querySelector('header')||root).append(el);
 }
 el.textContent=msg+'请到「存档」导出备份。';
}
const lifeStage=p=>{const a=M.age(game,p);return a<2?0:a<6?1:a<16?2:a<38?3:a<60?4:5;};
const looks=p=>{
 const female=p.sex;
 return [
   [],[],['青衫','栗发','乌发'],
   ['素衣','文士','商贾','戎装','闲居',...(female?['双髻 · 圆脸','栗辫 · 瓜子脸','银髻 · 长脸','黛发 · 方脸']:['乌髻 · 方脸','栗发 · 圆脸','银发 · 长脸','巾帽 · 棱角'])],
   ['常服',female?'花髻 · 圆脸':'乌髻 · 方脸',female?'栗发 · 长脸':'栗发 · 圆脸'],
   ['常服','银发 · 长脸','花白 · 圆脸']
 ][lifeStage(p)];
};
const oldPortrait=(p,cls='')=>{
  const stage=lifeStage(p),f=p.sex,face=p.face??0;
  const custom=Number.isInteger(p.outfit)&&(p.outfitStage??3)===stage;
  const n=custom?p.outfit:face;
  let sheet='people',x=f;
  if(stage<2){sheet='stages';x=stage*2+f;}
  else if(stage===2){
    const child=custom?n:face===6?1:face%3;
    if(child){sheet='royals';x=(child-1)*2+f;}else x=2+f;
  }else if(!custom&&(p.id===game.court?.ruler||p.retired)){
    sheet=stage===4?'stages':'royals';x=(stage===3?4:6)+f;
  }else if(stage>=4){
    const kind=custom?n:face===6?2:face===7?1:face%3;
    if(kind){sheet='mature';x=(stage===5?2:0)+kind-1+4*f;}
    else x=(stage===5?6:4)+f;
  }else if(!custom&&p.rank[0]>=5){sheet='stages';x=4+f;}
  else if(n>=5){sheet='faces';x=n-5+4*f;}
  else if(n>0){sheet='young';x=n-1+4*f;}
  globalThis.mingArt?.(sheet);
  return `<span aria-hidden="true" class="portrait ${cls}" style="background-image:var(--${sheet});background-position:${(x%4)*100/3}% ${x>=4?100:0}%"></span>`;
};
const portrait=(p,cls='')=>Appearance.portrait(game,p,cls,oldPortrait,displayMode);
const art=i=>`<span aria-hidden="true" class="art" style="background-position:${(i%3)*50}% ${i>=3?100:0}%"></span>`;
const geneTags=p=>(p.genes||[]).map(g=>{const gi=M.geneInfo(g);return gi?`<span class="gene-tag tier-${gi.tier}" title="${gi.family}血脉 · ${['','一','二','三'][gi.tier]}阶（第${M.chinese(gi.chain)}代遗传）：${gi.desc}">${gi.name}</span>`:'';}).join('');
const ribbons=p=>`<div class="tags">${p.traits.map(tr=>`<span title="${M.traits[tr]}">${tr}</span>`).join('')}${geneTags(p)}</div>`;
const status=p=>p.death!=null?'已故':M.spouse(game,p)?M.spouses(game,p).length>1?'再婚':'已婚':p.mate?'丧偶':M.age(game,p)<18?'年幼':'未婚';
const identity=p=>`<span class="identity">${M.age(game,p)} 岁 <b>·</b> ${M.title(game,p)} <b>·</b> ${status(p)}</span>`;
const relation=p=>M.relation(game,p);
const head=(ico,title,extra='')=>`<div class="section-heading"><h2>${icon(ico,23)}${title}</h2>${rule}${extra}</div>`;
const box=(content,cls='')=>`<section class="paper ${cls}"><div class="edging" aria-hidden="true"></div>${content}</section>`;
function navigation(){
 const available=Legacy.ready(game)+World.intrigueAlerts(game),wAlert=World.mapAlerts(game);
 return `<header><div class="wrap top"><div class="brand">大明世家<span class="brandmark">世傳</span></div>
 <nav aria-label="游戏栏目">${screens.map((k,i)=>btn('tab:'+k,icon(k,22)+screenNames[i]+(k==='clan'&&available?'<sup class="prizes" aria-label="宗族与暗谋提醒">'+available+'</sup>':'')+(k==='world'&&wAlert?'<sup class="prizes" aria-label="朝廷风险提醒">'+wAlert+'</sup>':''),k===tab?'active':'',k===tab?'aria-current="page"':'')).join('')}</nav>
 <div class="tools">${roundBtn('sound',sound?'music':'mute',sound?'关闭音乐':'开启音乐')}${roundBtn('editor','tune','专属修改器')}${roundBtn('save','save','存档与重开')}${roundBtn('help','help','玩法说明')}</div>
 </div></header>`;
}
function banner(){
 const g=game,h=M.byId(g,g.head), [year,season,y]=M.date(g),w=World.init(g),rs=World.riskStage(w.risk);
 const res=(tab,k,label,n,suffix)=>btn('tab:'+tab,gem(k)+`<span>${label}</span><strong>${short(n)}</strong>${suffix}`,'res'+(n>999||n%1?' longAmount':''),'title="'+label+' '+fmt(n)+suffix+'"');
 const armyChip=(w.soldiers>0||w.risk>0)?btn('tab:world',icon(w.risk>=60?'alert':'shield',15)+`私兵 ${w.soldiers} · 风险 ${w.risk}`,'res-risk '+rs.cls,'title="'+rs.label+'：'+rs.desc+'"'):'';
 return `<div class="banner">
 <div class="landscape${tab==='office'?' vista career'+game.route:tab==='world'?' vista career1':tab==='shop'?' vista town':''}"></div><div class="veil"></div>
 <div class="petals" aria-hidden="true">${Array.from({length:9},(_,i)=>`<i style="left:${37+i*7}%;animation-delay:-${i*2.7}s;animation-duration:${7+(i%4)*2.1}s"></i>`).join('')}</div>
 <div class="wrap intro">
 ${tab==='home'?btn('festival','<span class="sealSmall">'+(g.almanac.t===g.t?'赏':'游')+'</span><span>'+Seasons.names[g.t%4]+'</span>','festivalLink','title="四时绘卷 · 本季活动不消耗回合"'):''}
 <div class="house-name">${g.house}氏${({home:'家宅',office:'仕途',shop:'商号',clan:'族谱',world:'疆域',logs:'家史'})[tab]}<span class="chop">${g.endless?'无尽':h.gen===1?'初代':M.chinese(h.gen)+'代'}</span>${btn('difficulty',M.rule(g).name+icon('arrow',12),'levelChip','aria-label="切换难度，当前'+M.rule(g).name+'"')}</div>
 <div class="season" title="公元${y}年">${blossom()}<span>${year} · ${season}　${monthDay(g.t,g.day)}</span><span class="place"><em></em>${icon('pin',17)}${g.court?'京师':Scenarios.get(g.scenarioId).place}</span></div>
 <div class="resources${(short(M.cash(g))+short(g.fame)+family().length).length>11?' slim':''}">${res('shop','gold','家银',M.cash(g),'两')}<em></em>${res('office','fame','家声',g.fame,'')}<em></em>${res('clan','kin','族人',family().length,'人')}</div>
   ${armyChip||g.mods?.length?`<div class="extra-res">${armyChip}${g.mods.length?btn('effects',g.mods.length>2?'时局 · '+g.mods.length+' 项':g.mods[0].name+(g.mods.length>1?' 等 2 项':'')+' ›','effects'):''}</div>`:''}
 </div></div>`;
}
function meters(p,inc){
 return `<div class="meters">${p.s.map((v,i)=>{
 v=M.stat(p,i);const d=inc?.[i]||0;
 return `<div class="meter stat${i}${v%1||d%1?' fraction':''}" title="${v} / ${M.CAP}　${attrDesc[i]}">
 ${icon(attrIcons[i],19)}<label>${M.attrs[i]}</label><span class="track"><i style="width:${v/M.CAP*100}%"></i></span><b>${v}</b><small class="forecast ${d<0?'loss':''}">${d?M.sign(d):''}</small></div>`;
 }).join('')}</div>`;
}
function profile(p,inc){
 const many=family().length>1;
 return box(`<div class="profileTop">
 ${btn('details:'+p.id,portrait(p)+`<span class="mobile-wish">${Houses.traits[p.mind.kind].name} · 想${Houses.interests[p.mind.wish]}</span><div class="profileInfo"><div class="pname">${p.name}${icon(p.sex?'female':'male',17)}</div>${identity(p)}${ribbons(p)}</div>`,'profileBtn','aria-label="'+p.name+'人物详情"')}
 <span class="role${relation(p).length>2?' longRole':''}">${relation(p)}</span>${many?btn('select',icon('switch',16),'quickSwap','aria-label="切换族人"'):''}</div>
 <div class="ornament"><i></i></div>
 ${meters(p,inc)}
 <div class="profileFoot">${btn('details:'+p.id,'<b class="wish-hint">'+Houses.traits[p.mind.kind].name+' · 想'+Houses.interests[p.mind.wish]+'</b>'+right,'plainLink')}<em></em>${btn(many?'select':'tab:clan',icon(many?'switch':'clan',17)+(many?'切换族人':'家族谱系'),'plainLink')}</div>`,'profile');
}
const planDetail=a=>{
 const special=a.special==null?'':M.specials[a.special]+(a.training?' +'+a.training:'已满');
 return [...a.inc.map((v,i)=>v?M.attrs[i]+' '+M.sign(v):''),special,a.rep?'家声 '+M.sign(a.rep):'',a.cost?'家银 '+M.sign(-a.cost)+' 两':''].filter(Boolean).join('，');
};
const scalePlan=(a,days=game.unit)=>{
 if(a.once)return a;
 const p=person(),n=v=>M.round(v*days/90);
 const inc=a.inc.map((v,i)=>{
  const before=M.stat(p,i);
  return M.round(Math.max(-before,Math.min(M.CAP-before,n(v))));
 });
 const x={...a,inc,rep:n(a.rep),cost:n(a.cost)};
 if(a.special!=null){
  const gk=['genius','martial','fortune',''][a.special];
  const rate=2+(gk?M.geneTier(p,gk):0);
  x.training=M.round(Math.min(M.CAP-M.talent(p,a.special),n(rate)));
 }
 const stat=i=>M.attrs[i]+(inc[i]?' '+M.sign(inc[i]):'已满');
 const primary={study:0,train:1,trade:0,tour:5,rest:2,love:5}[a.key];
 if(a.key==='trade'&&x.cost<0)x.desc='家银 +'+(-x.cost)+' 两';
 else if(a.act!=='bond'||!a.desc.includes('天')){
  const extra=x.rep?'家声 +'+x.rep:a.key==='train'?stat(2):a.key==='rest'||a.key==='love'?stat(3):a.key==='trade'?stat(5):'花费 '+x.cost+' 两';
  x.desc=stat(primary)+((days===90||days===360)?' · '+extra:'');
 }
 return x;
};
function unitTabs(){
 if(M.isReal(game))return '<div class="timeUnits dailyUnits">'+btn('unit:1','1 天','selected','aria-pressed="true"')+'<span>现实模式 · 每次亲自安排一天</span></div>';
 return `<div class="timeUnits" role="group" aria-label="每次推进时间">${Object.keys(M.units).map((d,i)=>btn('unit:'+d,['1 天','1 周','1 个月','1 季','1 年'][i],+d===game.unit?'selected':'',`aria-pressed="${+d===game.unit}" title="每次推进 ${d} 天" ${autoplay?'disabled':''}`)).join('')}</div>`;
}
function dayPlans(p){
 const raw=M.keys.map(key=>M.plan(game,p,key,null)),selected=M.keys.indexOf(chosen);
 const list=raw.map(a=>scalePlan(a));
 return {list,a:raw[selected],inc:autoplay?null:list[selected].inc,report:autoplay?null:Desk.review(game,raw[selected])};
}
function schedule({list,a,report}){
 const wish=person().mind.wish;
 const plans=list.map((a,i)=>{
   const key=a.key,sel=key===(autoplay?game.lastKey:chosen);
   const extra=a.act==='marry'?'缔结姻亲，聘礼 32 两起':a.act==='baby'?'花费 12 两，三季后添丁':planDetail(a);
   return btn('choose:'+key,art(i)+`<span class="actText"><strong>${a.label}</strong><small>${a.desc}</small></span>${sel?'<i class="tick">'+icon('check',14)+'</i>':''}`,
     'action'+(i===wish?' wish-action':'')+(sel?' picked':'')+(a.why?' costly':''),`aria-pressed="${sel}" title="${a.why||extra}"`);
 }).join('');
 const net=autoplay?0:M.round(report.total-report.initial);
 const run=autoplay?`<div class="runState"><span class="pulse"></span><span>${autoNames[autoplay.mode]} · 托管中 ${autoplay.left>=0?'余 '+autoplay.left+' 天':''}</span></div>${btn('stop',icon('pause')+'暂停托管','redBtn')}`:
  (M.isReal(game)?btn('preview',icon('coin',19)+'今日收支','outlineBtn'):btn('auto',icon('auto',20)+'开启托管','outlineBtn'))+btn('advance',(a.act==='marry'?'挑选姻缘':'度过'+M.units[game.unit])+icon('next',21),'redBtn',`title="${a.why||a.label+'，预计家银 '+M.sign(net)+' 两'}"`);
 const risk=report?.short||report?.urgent.length;
 const hint=autoplay?'管家正在安排':a.why?'家银不足':report.urgent.length?'有 '+report.urgent.length+' 单将到期':report.short?'需备 '+short(report.short)+' 两':a.act==='marry'?'聘礼 32 两起':'预计净收支 '+compactSign(net)+' 两';
 return box(`${head('plan','日程安排',btn(autoplay?'stop':'preview',hint+(autoplay?'':icon('help',15)),'little tip'+(risk||a.why?' minus':'')))}${unitTabs()}<div class="activities">${plans}</div><div class="controls">${run}</div>`,'schedule');
}
function timeline(logs,full=false){
 return `<div class="timeline ${full?'full':''}">${logs.map(l=>`<div class="record"><div class="time"><span>${when(game,l.t,l.day||0)}</span>${full?`<span class="mark">${l.kind}</span>`:''}</div>
 <p><b>${l.headline}</b>${full?'':'。'}${full?'':l.body}</p>${full?`<div>${l.body}</div>`:''}</div>`).join('')}</div>`;
}
function side(p,report){
 const g=game,step=M.nextRank(g,p,g.route);
 const target=g.court?'皇帝 · '+M.ruler(g).name:!step?'功业已成':step.ready?step.exam+' · 可尝试':step.exam+' · '+step.lack[0][0]+' '+step.lack[0][1]+'/'+step.lack[0][2];
 const goal=btn('tab:office',`<div class="targetIcon">${icon('office',28)}</div><div><small>${g.court?'第'+M.chinese(g.court.history.length)+'任 · 朝政与传位':routeNames[g.route]}</small><strong>${target}</strong></div>${right}`,'target'+(step?.ready?' ready':''));
 return box(`${head('logs','家族纪事',btn('scroll:0','家史'+right,'plainLink tiny'))}
 ${report?Desk.home(g,report,deskUI):''}
 ${game.opening&&M.stamp(game)<360?btn('opening',icon('logs',18)+'<span><b>'+Scenarios.get(g.scenarioId).name+'</b><small>'+esc(Scenarios.status(g)[0])+'</small></span>'+icon('arrow',16),'sc-shortcut'):''}
 <div class="recent">${timeline(g.logs.slice(0,3))}</div>${goal}`,'diary');
}
// 手机把案头放到日程前，横屏切回纪事栏。始终只有一个按钮和一组筛选条件。
const compactDesk=matchMedia('(max-width:740px)');
function placeDesk(){
 const button=root.querySelector('.desk-home');
 if(!button)return;
 if(compactDesk.matches)root.querySelector('.schedule')?.before(button);
 else root.querySelector('.diary .sc-shortcut,.diary .recent')?.before(button);
}
compactDesk.addEventListener?.('change',placeDesk);
function home(p){
 const plans=dayPlans(p);
 return `${Chronicle.plaques(game,btn,displayMode)}<main class="wrap dashboard">${profile(p,plans.inc)}${schedule(plans)}${side(p,plans.report)}</main>`;
}
function goHome(){return btn('tab:home',icon('back',16)+'返回家宅','plainLink tiny');}
function page(p){
 let content='';
 if(tab==='clan')content=clan();
 if(tab==='shop')content=shop();
 if(tab==='office')content=office(p);
 if(tab==='world')content=World.mapPanel(game,{btn,icon,portrait});
 if(tab==='logs')content=records();
 return `<main class="wrap submain">${box(head(tab,['','宗族世系与世家','家族产业','功名仕途','大明两京十三省舆图','家族纪事'][screens.indexOf(tab)],goHome())+content,'subpage')}</main>`;
}
function attachWorld(){
 if(tab==='world')Atlas.attach(game,root,render);
 if(tab==='clan'&&clanSub==='intrigue'){
  root.querySelector('#wm-agent-select')?.addEventListener('change',e=>{
   World.handle(game,'agent',e.target.value);render(false);
  });
 }
 if(tab==='shop'&&shopSub==='sea'){
  root.querySelector('#sea-ship')?.addEventListener('change',e=>{Sea.handle(game,'ship',e.target.value);render(false);});
  root.querySelector('#sea-escort')?.addEventListener('change',e=>{Sea.handle(game,'escort',e.target.value);render(false);});
 }
}
function render(reset=false){
 if(deskTrip&&(tab==='home'||game!==deskTrip.game||game.focus!==deskTrip.focus||M.stamp(game)!==deskTrip.day||game.event||game.end))deskTrip=null;
 const manor=Chronicle.estate(game);
 globalThis.mingArt?.('hills','activities',['estate','summer','autumn','winter'][game.t%4],
   tab==='home'&&manor!==2&&manor!==4?'manors':'',manor===4||['office','world','shop'].includes(tab)?'vistas':'');
 const p=person();document.body.className=(tab==='home'?'mainpage':'inner')+' season'+game.t%4+' display-'+displayMode+' manor-'+manor;
 root.innerHTML=navigation()+banner()+(tab==='home'?home(p):page(p));
 if(tab==='home'&&compactDesk.matches)placeDesk();
 showSaveWarning();
 pedigree.attach();
 if(tab!=='clan'||clanSub!=='tree')pedigree.preload(tab==='home'&&!firstEntry&&!recovering&&!autoplay?game:null,displayMode);
 attachWorld();
 if(tab==='logs')scrollView.attach(game);
 if(tab==='office')Palace.attach(game,render);
 if(tab==='shop')Market.attach(game,()=>persist());
 if(deskTrip)root.insertAdjacentHTML('beforeend',deskReturn('desk-back'));
 if(reset){
  // 进入大谱时给当前人物及其家史留出一行。由家史返回走原位恢复，不能移动谱窗。
  const mark=tab==='clan'&&clanSub==='tree'&&root.querySelector('.ft-node.ft-picked');
  const bottom=mark?mark.getBoundingClientRect().bottom+window.scrollY+16:0;
  window.scrollTo({top:Math.max(0,bottom-window.innerHeight),behavior:'instant'});
 }
 if(!firstEntry){if(game.end)endDialog();else if(game.event)eventDialog();}
}
function initExtensions(g){Legacy.init(g);Seasons.init(g);World.init(g);Sea.init(g);World.syncKin(g);Houses.init(g);Diplomacy.init(g);Council.init(g);Economy.init(g);Appearance.init(g);Chronicle.init(g);}
function persist(reset=false){initExtensions(game);save();render(reset);}
function changeTab(next,reset=true){
 if(autoplay)stopAuto(false);
 tab=next;historyN=30;filter='全部';render(reset);
}


function member(p,detail=false){
 const alive=p.death==null, parent=detail&&p.parents.map(id=>M.byId(game,id).name).join('、'),sp=detail&&M.spouse(game,p);
 const active=p.id===game.focus;
 return `<article class="member ${alive?'':'deceased'} ${active?'here':''}">
 <div class="row"><div class="face">${portrait(p)}</div><div class="flex"><h3>${p.name} <span class="mark">${relation(p)}</span></h3>${identity(p)}</div></div>
 ${detail?`<p>${parent?(p.adopt?'养亲':'双亲')+' · '+parent:sp?'配偶 · '+sp.name:p.branch?'旁支入继':p.mate?'曾婚配 · '+M.byId(game,p.mate).name:'自立门户'}${parent&&sp?'<br>配偶 · '+sp.name:''}</p>`:''}
 <small class="kin-mind">${Houses.traits[p.mind.kind].name} · ${p.death==null?'心愿 '+Houses.interests[p.mind.wish]+' · 信任 '+p.mind.trust:'生前心愿已入谱'}</small>
 <div class="row buttons">${btn('details:'+p.id,'人物详情','light')+ (alive?btn('focus:'+p.id,Council.away(game,p.id)?'出征中':active?'继续安排':'亲自安排','solid',Council.away(game,p.id)?'disabled':''):'')}</div></article>`;
}
const pedigree=Pedigree.create({
 M,btn,icon,portrait,member,dialog,close:closeDialog,change:reset=>{clanSub='tree';changeTab('clan',reset);},persist,toast
});
function clan(){
 const iAlert=World.intrigueAlerts(game),lAlert=Legacy.ready(game);
 const nav=`<div class="clan-hub-tabs" role="tablist" aria-label="宗族栏目">
  ${btn('clanSub:tree',icon('clan',18)+'宗族世系',clanSub==='tree'?'on':'')}
  ${btn('clanSub:houses',icon('shop',18)+'分房经营',clanSub==='houses'?'on':'')}
  ${btn('clanSub:intrigue',icon('spark',18)+'世家往来'+(iAlert?'<b>'+iAlert+' 可夺位</b>':''),clanSub==='intrigue'?'on':'')}
  ${btn('clanSub:legacy',icon('star',18)+'家训传宝'+(lAlert?'<b>'+lAlert+' 可领</b>':''),clanSub==='legacy'?'on':'')}
 </div>`;
 const body=clanSub==='houses'?Houses.panel(game,houseIndex,{btn,portrait}):clanSub==='intrigue'?Embassy.panel(game,{btn,icon,portrait}):clanSub==='legacy'?Legacy.panel(game):pedigree.panel(game);
 return nav+body;
}
function imperial(){
 const g=game,c=g.court;
 if(!c)return '';
 const h=M.ruler(g),heir=M.byId(g,c.heir),first=M.successors(g)[0],budget=M.budget(g);
 const age=M.age(g,h),years=Math.floor((M.stamp(g)-c.history.at(-1).since)/360);
 return `<section class="court">
 <div class="audience">${btn('details:'+h.id,portrait(h),'imperialPortrait','aria-label="皇帝人物详情"')}<div class="flex">
 <div class="courtLabel">承平帝系　·　第${M.chinese(c.history.length)}任</div>
 <h3>皇帝　${h.name}</h3><span>${age} 岁　·　${g.council.regent?Council.authority(g):years?'在位 '+years+' 年':'新君即位'}</span>
 </div>${btn('lineage','历代帝系'+right,'plainLink')}</div>
 <div class="throne"><span>${heir?'皇储　'+heir.name+' · '+M.age(g,heir)+' 岁':first?'未立储 · 顺位首选 '+first.name:'尚无继嗣 · 可先养育子女'}</span>
 <div>${btn('heirs',heir?'改立皇储':'册立皇储','light',!first?'disabled':'')}${heir?btn('retire:'+heir.id,'禅让皇位','redBtn',age<18||M.age(g,heir)<18?'disabled':''):''}</div></div>
 <p class="muted">家主与皇帝分别传承。禅让须双方成年。皇帝驾崩时由皇储即位，未立储则依次从子女、后裔和旁支中择嗣，幼主由摄政者代行政务，年满十八还政。</p>
 <div class="courtLedger"><div>国库存银<b>${short(c.treasury)} 两</b></div><div>预计岁入<b>${short(budget.taxes*4)} 两</b></div><div>民心<b>${c.trust} / 100</b></div><div>水利<b>${c.works} / 12</b></div></div>
 <div class="edictHeader"><strong>${c.decree===g.t?'本季重大决策已用':'朝政 · 每季一议'}</strong>${btn('tab:shop','查看国库明细'+right,'plainLink')}</div>
 <div class="edicts">${M.edicts.map((d,i)=>btn('edict:'+i,`<b>${d.name}　${compactSign(-d.cost)} 两</b><small>${d.desc}${c.decree===g.t?' 本季已决。':c.treasury<d.cost?' 库银不足。':i===0&&c.works>=12?' 水利已满。':i===2&&c.trust<5?' 民心不足。':''}</small>`,'choice',c.decree===g.t||c.treasury<d.cost||i===0&&c.works>=12||i===2&&c.trust<5?'disabled':'')).join('')}</div>
 </section>`;
}
function heirs(){
 const g=game,h=M.ruler(g),list=M.successors(g);
 dialog('册立皇储',`<p>以下为宗室继承顺位，亲属称谓以${h.name}为准。收养子女与亲生子女均可承统。册立后，君主在位期间可改立或禅让。</p>${list.map((p,i)=>`<div class="kinRow">${portrait(p)}<div class="flex"><h3>${i+1}. ${p.name} · ${M.relation(g,p,h)}</h3><small>${M.age(g,p)} 岁　智慧 ${p.s[0]}　武力 ${p.s[1]}</small></div>${btn('appoint:'+p.id,g.court.heir===p.id?'已立储':Council.occupied(g,p.id)||Council.away(g,p.id)?'任职中':'册立','solid',g.court.heir===p.id||Council.occupied(g,p.id)||Council.away(g,p.id)?'disabled':'')}</div>`).join('')}`,'heirs');
}
function lineage(){
 const g=game,history=g.court.history;
 const str=x=>when(g,Math.floor(x/90),x%90);
 dialog('历代帝系',history.slice().reverse().map((item,i)=>{
   const p=M.byId(g,item.id);
   return `<div class="kinRow">${portrait(p)}<div class="flex"><h3>第${M.chinese(history.length-i)}任　${p.name} · ${M.title(g,p)}</h3><p>${item.reason}　${str(item.since)} 起<br>${item.until==null?'当今在位':str(item.until)+' 止'}</p></div>${btn('details:'+p.id,'详情','light')}</div>`;
 }).join(''),'lineage');
}
function treasury(){
 const g=game,c=g.court;
 if(!c)return '';
 const b=M.budget(g);
 const row=(k,n)=>`<div class="line"><span>${k}</span><b>${fmt(n)} 两</b></div>`;
 return `<div class="treasury"><div class="row spread"><h3>国库　${short(c.treasury)} 两</h3>${btn('tab:office','处理朝政'+right,'plainLink')}</div>
 <div class="estimate">${row('朝廷岁入',b.taxes*4)}${row('军饷、百官与民生',-b.publicCost*4)}${row('拨入内帑',-b.grant*4)}${row('预计年结余',b.surplus*4)}</div>
 <p>税收的 2% 拨入内帑，其中六成用于宫廷开支。皇室全年约有 <b>${fmt((b.grant-b.palace)*4)} 两</b> 入家银。国库只用于朝政，随皇位承继。</p>
 <small>按当前民心、家声和水利推算全年。每年春季民心自然下降 2 点，财政数额为游戏设定。</small></div>`;
}
function shop(){
 const g=game,b=M.balance(g),voyN=Sea.init(g).voyages.length;
 const subNav=`<div class="clan-hub-tabs em-tabs" role="tablist" aria-label="产业栏目">
  ${btn('shopSub:land','田庄商铺',shopSub==='land'?'on':'')}
  ${[['store','仓库'],['market','行市'],['orders','接单'],['sea','远洋海贸'+(voyN?' · '+voyN:'')],['book','账本']].map(([k,n])=>btn('shopSub:'+k,n,shopSub===k?'on':'')).join('')}
 </div>`;
 if(shopSub==='sea')return subNav+Sea.panel(g,{btn,icon});
 if(shopSub!=='land')return subNav+Market.panel(g,shopSub,btn);
 const cols=[['产业进账',b.land],['官职俸禄',b.salary],['族人营生',b.work],...(b.territory?[['地盘贡银',b.territory]]:[]),...(g.court?[['内帑净入',b.grant-b.palace]]:[]),['家用开支',-b.living],...(b.army?[['私兵军饷',-b.army]]:[]),['每季净收支',b.net]];
 return `${subNav}${treasury()}${btn('house:open:0','分房经营 · '+game.housebook.rooms.filter(Boolean).length+'/3 房　查看季末分红与独立房银 ›','house-link')}<h3 class="divider">家银 ${fmt(M.cash(g))} 两 · 每季收支</h3><div class="account${g.court?' royalAccount':''}">${cols.map(([label,v])=>`<div>${label}<strong class="${v<0?'minus':''}">${compactSign(v)} 两</strong></div>`).join('')}</div>
 <div class="cards">${M.businesses.map((b,i)=>{
  const n=g.property[i],buy=M.price(g,i),sell=M.price(g,i,true);
  return `<article class="biz"><div class="row">${art([3,5,2][i])}<div><h3>${b.name}　${n} ${b.unit}</h3><strong>每${b.unit}本季租收 ${M.yieldOf(g,i)} 两</strong></div></div>
  <p>${b.desc}</p>${Market.land(g,i)}${i===1?btn('env:detail:r1','一纸茶约 · '+Embassy.tea(g)+' ›','house-link'):''}<div class="row buttons">${btn('sell:'+i,n?'卖出 '+sell+' 两':'暂无可售','light',!n?'disabled':'')}${btn('buy:'+i,n>=20?'已达上限':'买入 '+buy+' 两','solid',g.money<buy||n>=20?'disabled':'')}</div></article>`;
 }).join('')}</div>
 <div class="hint">${icon('coin')}<span>置业不耗回合，每类最多 20 份。上方收支尚未计入主动安排与奇遇。每季宅费 ${M.rule(game).base} 两，成人另需 ${M.rule(game).adult} 两，孩子 ${M.rule(game).child} 两。${b.independent?'各分房另行负担 '+b.independent+' 两，其日常营生与家用独立核算。':''}按日折算，推进时若欠银，先清仓抵债，再变卖产业，仍有欠款则破产。</span></div>`;
}
function office(p){
 const g=game,r=g.route,lv=p.rank[r],step=M.nextRank(g,p,r);
 const route=M.offices[r],traditions=M.traditions(g),contacts=M.pendingOffice(g);
 const targets=step?step.req.map(([k,v,req])=>`<div class="requirement ${v>=req?'met':''}">${v>=req?icon('check',17):icon('star',17)} ${k} <b>${v} / ${req}</b></div>`).join(''):'';
 const blocked=r&&g.court&&p.id!==g.court.ruler&&lv===5;
 const grandTip=(r===0&&lv>0&&lv<3&&typeof Exam!=='undefined'&&Exam.isGrandYear(g,lv))?' · 适逢三年大比吉年！':r===0&&Houses.schoolCost(g,p)?' · 山长授课 −8%':'';
 const action=blocked?`<div class="hint">${icon('flag')}当今皇帝为${M.ruler(g).name}。现有皇位须通过皇储继承或禅让传承。</div>`:step?`<div class="promotion">
 <div class="row"><div class="flex"><h3>${step.exam} · ${step.name}${grandTip}</h3><p>${r===0&&lv<3?'可进入贡院考场亲答经义策论冲击案首/解元/状元（亦可快捷放榜），':'推进'+M.units[g.unit]+'，'}需 ${step.cost} 两。${r&&lv===5?'登基后分设国库与内帑':'晋升后季俸 '+step.salary+' 两'}，家声 +${step.rep}。每人两次考核至少间隔 90 天。</p></div><strong class="prob">${step.ready?'成功率 '+step.odds+'%':'条件未足'}</strong></div>
 <div class="requirements">${targets}</div>
 <div class="row spread"><p>${step.ready?M.specials[r]+'加成 '+M.tier(p,r)*2+' 个百分点，心情和健康也影响成功率。':'尚需提升'+step.lack.map(x=>x[0]).join('、')+'。'}</p>
 ${step.ready?(r===0&&lv<3?btn('exam:open','进入贡院应试'+right,'redBtn'):btn('try:'+r,(r===0&&lv<3?'参加':'')+step.exam+right,'redBtn')):btn('prepare:'+r,'前往准备'+right,'solid')}</div></div>`:`<div class="hint">${icon('flag')} ${p.id===g.court?.ruler?'在位期间可处理朝政、册立皇储。':p.retired||p.formerChief?'已卸任，可继续安排日常起居。':p.name+'已达成「'+routeNames[r]+'」，可以培养晚辈。'}</div>`;
 return `${Palace.panel(g,{btn,portrait,imperial})}<div class="row spread pad"><div class="row">${icon('office',31)}<h3>${p.name} · ${M.title(g,p)}</h3> ${btn('select','切换族人'+right,'plainLink')}</div>
 <div class="tabs">${routeNames.map((n,i)=>btn('route:'+i,n,i===r?'on':'')).join('')}</div></div>
 <div class="steps">${route.map((a,i)=>`<div class="step ${i<lv?'done':i===lv?'now':''}"><span>${i<lv?icon('check'):M.chinese(i+1)}</span><b>${a[1]}</b></div>`).join('')}</div>${action}
 <h3 class="divider">世交人脉</h3><div class="bonds">${[2,4].map(level=>{
   const active=traditions.find(t=>t.route===r&&t.level===level), pending=contacts.find(t=>t.route===r&&t.level===level);
   return active?`<article><strong>${active.name}</strong><span>由${active.founder}结交</span><p>${active.desc}</p></article>`:
   `<article><strong>${route[level-1][1]}之交</strong>${pending?btn('contact:'+r+':'+level,'拜会故交','light'):'<p>晋为'+route[level-1][1]+'后，可结识一方人脉，后代也能受益。</p>'}</article>`;
 }).join('')}</div>
 <p class="muted">${r?'架空线 · 习武、游历，积累家声与军资，以郡王之身受禅称帝。':'明初废丞相，本作以官至内阁首辅达成宰相结局。研读经史增长智慧，游历提高人缘与家声。'} 两线可兼修，俸禄取高者。</p>`;
}
function chronicle(){
 const g=game,s=Scenarios.get(g.scenarioId),h=SpecialEvents.history(g);
 const panel=(title,rows,empty)=>`<details class="sc-history" ${rows.length&&title!=='开局前史'?'open':''}>
  <summary>${title}<b>${rows.length}</b></summary>
  ${rows.map(x=>`<div><strong>${esc(x.title||x.era)}</strong><small>${x.day!=null?Economy.when(g,x.day)+' · '+esc(x.label):x.minYear+'–'+x.maxYear+' 年'}</small></div>`).join('')||'<p>'+empty+'</p>'}</details>`;
 const notes=g.opening?.notes||[];
 return `<section class="sc-archive">
   <div class="sc-stamp"><div><small>${s.year} 年 · ${s.place}立户</small><h3>${s.name}</h3></div>
    <span>${M.date(g)[2]} 年 · 已过 ${M.stamp(g)} 天</span></div>
   <div class="sc-columns">${panel('开局前史',h.before,'本局从弘治元年开始。')}${panel('本局亲历',h.live,'尚未亲历史事。')}${panel('改写史事',h.changed,'即位后裁决的御前议题记在这里。')}</div>
   ${h.available.length?'<p class="sc-window">当世风云　'+h.available.map(x=>x.era).join('、')+' · 本期尚有机会遇见。</p>':''}
   ${notes.length?`<details class="sc-notes"><summary>首年家书与凭据 · ${notes.length} 则</summary>
    ${notes.map(x=>`<article><small>${Economy.when(g,x.day)} · ${M.byId(g,x.id).name}</small><strong>${esc(x.title)}</strong><p>${esc(x.body)}</p></article>`).join('')}</details>`:''}
 </section>`;
}
function openingDialog(){
 globalThis.mingArt?.('estate','autumn','vistas');
 const g=game,s=Scenarios.get(g.scenarioId);
 dialog(s.name+' · 首年家书',`<div class="sc-art sc-${s.id}"><div><small>${s.year} 年　·　${s.place}</small><h2>${g.house}氏</h2><span>立户已过 ${M.stamp(g)} 天</span></div></div>
  <p>${s.goal}。${s.load}。</p>
  <div class="sc-docket">${Scenarios.status(g).map(x=>'<div>'+esc(x)+'</div>').join('')}</div>
  <p class="muted">立户条款 · ${Scenarios.rules(g.opening?.level||g.difficulty)}${g.opening?.rescued?'急援已用。':''}</p>
  <div class="row buttons">${btn('archive','查看史册','light')}${btn('openingGo',({hongzhi:'前往仕途',jiajing:'前往舆图',longqing:'核对账本',wanli:'前往行市',chongzhen:'查看仓库'})[s.id],'solid')}</div>`,'opening');
}
const scrollView=Chronicle.viewer({btn,portrait,dialog,closeDialog,render,toast,oldPortrait});
function records(){
 const logs=game.logs.filter(l=>filter==='全部'||l.kind===filter);
 return `${scrollView.panel(game)}${chronicle()}<div class="tabs pad">${['全部','大事','日常','宗族','家业','仕途','奇遇','节令'].map(k=>btn('filter:'+k,k,k===filter?'on':'')).join('')}</div>
 ${logs.length?timeline(logs.slice(0,historyN),true):'<p class="empty">尚无此类纪事。</p>'}
 ${logs.length>historyN?btn('more','查看更早的记录','light'):''}<p class="muted">家族纪事保留最近 360 条，历代人物另存于族谱。</p>`;
}
function dialog(title,body,kind='',locked=false,wide=false){
 if(!pop.open)previousFocus=document.activeElement;
 lock=locked;openType=kind;
 pop.className=(wide?'wide ':'')+'popup-'+kind;
 pop.innerHTML=`<div class="dialogBody"><div class="dialogTitle"><h2 id="dialogTitle">${title}</h2>${locked?'':roundBtn('close','close','关闭')}</div>${body}</div>`;
 if(!pop.open)pop.showModal();pop.scrollTop=0;
}
function closeDialog(){
 if(pop.open)pop.close();
 if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 openType='';lock=false;bench=null;
}
function choosePerson(){
 const all=family();
 dialog('选择族人',`<p>选择亲自安排的族人，其他人将自行活动。</p><div class="cards selectList">${all.map(p=>member(p)).join('')}</div>`,'select',false,all.length>1);
}
function kinLines(p){
 const relatives=(label,list)=>list.length?`<div><b>${label}</b><span>${list.map(q=>btn('details:'+q.id,q.name+' · '+M.relation(game,q,p)+(q.death!=null?'（故）':''),'plainLink')).join('')}</span></div>`:'';
 const pair=M.spouses(game,p),sibs=game.people.filter(q=>q!==p&&q.parents.some(id=>p.parents.includes(id)));
 const stepparents=p.parents.map(id=>M.spouse(game,M.byId(game,id))).filter(q=>q&&!p.parents.includes(q.id));
 const items=relatives(p.adopt?'养亲':'双亲',p.parents.map(id=>M.byId(game,id)))+relatives('继亲',stepparents)+relatives('婚配',pair)+relatives('手足',sibs)+relatives('子女',M.children(game,p));
 return items?'<div class="kinLines">'+items+'</div>':'';
}
function household(p){
 const g=game,partner=M.spouse(g,p),who=p.kin?p:partner?.kin?partner:null;
 const home=p.side&&M.byId(g,p.side);
 const branch=home?home.name+'一房'+(p.side===M.byId(g,g.head).side?' · 家主本房':' · 家用自理'):'';
 const jump=btn('tree:find:'+p.id,icon('clan',15)+'族谱定位','plainLink')+btn('tree:branch:'+p.id,'看这一支'+right,'plainLink');
 const note=p.death!=null?'':M.familyStatus(g,p);
 const canToggle=p.death==null&&who&&![p,partner].some(q=>q&&(q.id===g.head||q.id===g.focus));
 return `<div class="ft-house"><div>${jump}</div>
   ${branch?'<small>'+branch+'</small>':''}
   ${note?`<div class="ft-house-state"><small>${note}</small>${canToggle?btn('hold:'+who.id,who.holdFamily?'允许自主':'改由我安排','light','aria-pressed="'+!!who.holdFamily+'"'):''}</div>`:''}
 </div>`;
}
function genePanel(p){
 const list=p.genes||[];
 const body=list.length?list.map(g=>{
  const gi=M.geneInfo(g);if(!gi)return '';
  const singlePass=Math.min(82,54+(gi.chain-1)*8);
  const nextUp=gi.tier<3?Math.min(58,16+Math.max(0,gi.chain-1)*14):0;
  const bothUp=gi.tier<3?Math.min(78,36+gi.chain*12):0;
  const chainTip=gi.tier<3
   ?`连续第 ${gi.chain} 代遗传 · 单亲遗传率 ${singlePass}%（反复遗传升阶率 ${nextUp}%；双亲同脉遗传率 88%，升阶率 ${bothUp}%）`
   :`连续第 ${gi.chain} 代遗传 · 已臻三阶巅峰血脉`;
  return `<div class="gene-row"><span class="gene-tag tier-${gi.tier}">${gi.name} · ${['','一','二','三'][gi.tier]}阶</span><div><p>${gi.desc}</p><small>${chainTip}</small></div></div>`;
 }).join(''):'<p class="gene-empty">暂无显性遗传血脉。与身负血脉特质的良配结亲，或勾引敌族名门女眷育嗣，均有机会遗传并在代际传承中升阶。</p>';
 return `<div class="gene-box"><div class="gene-box-head"><span>遗传血脉特质</span><small>亲代遗传子代 · 反复遗传可升阶</small></div>${body}</div>`;
}
function details(p){
 const years=M.age(game,p),h=M.byId(game,game.head);
 const alive=p.death==null,support=alive&&M.support(game,p);
 const canPass=alive && !Council.away(game,p.id) && p.kin && p.gen>h.gen && years>=18;
 const familyLine=kinLines(p);
 const honorTags=(p.honors||[]).map(x=>`<span class="honor-seal">${x}</span>`).join('');
 dialog('人物详情',`<div class="detailTop">${portrait(p)}<div><h3>${p.name} · ${relation(p)}${p.bastard?' <span class="mark">暗脉私生</span>':''}${honorTags}</h3>${identity(p)}<p>第${M.chinese(p.gen)}代　${p.sex?'女':'男'}　${p.id===game.court?.ruler?'御用从内帑支出':p.retired?'退位尊养':'季俸 '+M.income(game,p)+' 两'}</p></div></div>${meters(p)}
 <div class="scroll-tools">${alive?btn('atelier:'+p.id,'绘制小像','light'):''}${btn('scroll:'+p.id,'查阅家史','solid')}</div>
 ${p.origin?btn('env:detail:'+p.origin.rival,'联姻出身 · '+Diplomacy.house(game,p.origin.rival).title+'　查看本家 ›','house-link'):''}
 ${Houses.note(game,p,btn)}${genePanel(p)}${talents(p)}<div class="traits">${p.traits.map(tr=>`<p><b>${tr}</b>　${M.traits[tr]}</p>`).join('')}${support?'<p><b>家人</b>　'+support+'</p>':''}</div>
 ${Legacy.note(game,p)}${alive?'<div class="tunePair">'+btn('edit:'+p.id,'更名改姓与相貌','plainLink customize')+btn('editor:'+p.id,icon('tune',16)+'修改数值','plainLink customize')+'</div>':''}
 ${familyLine}${p.foreignKin?`<p class="muted">另一位生亲 · ${p.foreignKin.house} · ${p.foreignKin.sex?'生母':'生父'} ${p.foreignKin.name}</p>`:''}${household(p)}
 ${alive?`<h4>日常志向</h4><div class="tabs">${Object.entries(M.passive).map(([k,n])=>btn('pref:'+p.id+':'+k,n,p.pref==k?'on':'')).join('')}</div>
 <p class="muted">未受安排时，${['自行读书，成人每年智慧 +1，未成年每两季 +1。','自行练武，成人每年武力 +1，未成年每两季 +1。','成年后每季营生赚银，进账随智慧与人缘提高。','每季恢复 5 点健康与 6 点心情。'][p.pref]}</p>
  <div class="row buttons">${canPass?btn('pass:'+p.id,'交接家业','light'):''}${btn('focus:'+p.id,Council.away(game,p.id)?'出征中':'亲自安排','solid',Council.away(game,p.id)?'disabled':'')}</div>`:`<p>于${when(game,p.death,0)}辞世，享年 ${years} 岁。</p>`}`,'person');
}
function marriage(){
 const p=person();
 dialog('寻觅良缘',`<p>媒人带来三份庚帖，请为${p.name}择一良配。说亲推进${M.units[game.unit]}，若未谈成，只收谢媒钱 4 两。</p><div class="suitors">${M.proposal(game,p).map(({q,cost,odds,from},i)=>
 `<div class="candidate">${portrait(q)}<div class="flex"><h3>${q.name} <small>${M.age(game,q)} 岁 · ${from}</small></h3>
 <p>${q.traits.join(' · ')}　${M.passive[q.pref]} ${geneTags(q)}</p><small class="candidateStats">${M.attrs.map((n,i)=>'<span>'+n+q.s[i]+'</span>').join('')}</small></div>
 ${btn('marry:'+i,'说亲 '+cost+' 两<br><small>成功率 '+odds+'%</small>','solid',game.money<cost?'disabled':'')}</div>`).join('')}</div>`,'marriage',false,true);
}


function scene(index,vista=false){
 globalThis.mingArt?.(vista?'vistas':'festivals');
 return '<div aria-hidden="true" class="painting '+(vista?'vista':'seasonPrint')+'" style="--row:'+index+'"></div>';
}
function deskReturn(cls){
 return btn('desk:back',icon('back',16)+(deskTrip.preview?'返回原安排':'返回案头'),cls);
}
function deskCommand(cmd,arg){
 if(firstEntry||game.event||game.end||game.resume||autoplay)return;
 const state=deskFilters.get(game)||{range:'season',filter:'all'};
 deskFilters.set(game,state);
 if(cmd==='preview'){preview();return;}
 if(cmd==='back'){
  if(!deskTrip||deskTrip.game!==game)return;
  const trip=deskTrip;deskTrip=null;
  closeDialog();chosen=trip.chosen;tab='home';render();
  window.scrollTo({top:trip.top,behavior:'instant'});
  if(trip.preview){preview();return;}
  cmd='open';
 }
 if(cmd==='range'||cmd==='filter')state[cmd]=arg;
 const rows=Desk.visible(game,state);
 if(['open','range','filter'].includes(cmd)){
  dialog('掌家案头',Desk.sheet(game,rows,state,deskUI),'desk');return;
 }
 if(cmd==='continue'){
  if(openType==='preview')runSchedule(true);
  return;
 }
 const item=cmd==='order'?Desk.list(game).find(r=>r.source==='order'&&r.id===Number(arg)):
  cmd==='orders'?{page:'orders'}:rows[Number(arg)];
 if(!item)return;
 deskTrip={game,day:M.stamp(game),focus:game.focus,chosen,top:window.scrollY,preview:openType==='preview'};
 closeDialog();
 const {page,target}=item;
 if(page==='opening'||page==='person'){
  if(page==='opening')openingDialog();else details(M.byId(game,target));
  pop.querySelector('.dialogBody').insertAdjacentHTML('beforeend',deskReturn('plainLink block'));return;
 }
 if(page==='war'||page==='ministries'){
  tab='office';Palace.click(game,['pc','page',page],{render});return;
 }
 if(page==='houses'||page==='env'){
  tab='clan';clanSub=page==='houses'?'houses':'intrigue';
  if(page==='houses')houseIndex=target;else Embassy.open(game,'detail',target);
  render(true);return;
 }
 tab='shop';shopSub=page==='receipt'?'book':page;render(true);
 const anchor=page==='sea'?document.querySelectorAll('.sea-voyages .sea-v-row')[target]:
  page==='orders'?root.querySelector('[data-order="'+target+'"]'):null;
 if(anchor){anchor.classList.add('desk-target');anchor.scrollIntoView({block:'center'});}
 if(page==='receipt'){
  if(game.economy.receipts.some(x=>x.ref===target)){
   Market.click(game,['biz','receipt',target],{dialog});
   pop.querySelector('.dialogBody').insertAdjacentHTML('beforeend',deskReturn('plainLink block'));
  }else toast('旧凭据已封存，请在账本核对收付。');
 }
}
function runSchedule(confirmed=false){
 if(game.event||game.end||game.resume||autoplay||firstEntry)return;
 const raw=M.plan(game,person(),chosen,null);
 if(raw.why){toast(raw.why);return;}
 if(!confirmed&&Desk.review(game,raw).urgent.length){preview();return;}
 if(raw.act==='marry')marriage();
 else act(chosen);
}
function preview(){
 const p=person(),raw=M.plan(game,p,chosen,null),a=scalePlan(raw),report=Desk.review(game,raw),b=report.estimate;
 const info=a.act==='marry'?'聘礼按所选人家收取，未成只扣 4 两。':a.act==='baby'?'求子成功率 '+a.odds+'%，成功后三季迎来孩子。':planDetail({...a,cost:0});
 const rows=[['产业收入',b.land],['官职俸禄',b.salary],['族人营生',b.work],...(b.territory?[['地盘与贡银',b.territory]]:[]),...(game.court?[['拨入内帑',b.grant],['宫廷开支',-b.palace]]:[]),['宅费与家用',-b.living],...(b.army?[['私兵军饷',-b.army]]:[]),[a.label,-b.cost]];
 dialog(M.units[game.unit]+'收支',`<div class="estimate"><div class="row">${art(M.keys.indexOf(chosen))}<div class="flex"><h3>${p.name} · ${a.label}</h3><p>${info}</p></div></div>
 ${Desk.warning(game,report,deskUI)}
 ${raw.why?'<p class="minus">'+esc(raw.why)+'</p>':''}
 <h4>日常收支</h4>
 ${rows.map(([key,val])=>'<div class="line"><span>'+key+'</span><b class="'+(val<0?'minus':'')+'">'+M.sign(val)+' 两</b></div>').join('')}
 <div class="line total"><span>公账现银 ${report.initial} 两</span><strong>日常合计 ${M.sign(b.total)} 两</strong></div>
 ${Desk.balances(game,report,deskUI)}
 <p class="muted">按 ${report.days} 天和现有家人、产业估算，含换季差异。零头会累计。${M.support(game,p)}</p>
 <div class="desk-actions">${btn('desk:open','看案头','plainLink')}${btn('close','返回安排','light')}${raw.why?'':btn('desk:continue',report.urgent.length?'照常推进':a.act==='marry'?'挑选姻缘':'确认安排','solid')}</div></div>`,'preview');
}
function editPerson(p){
 const choices=['随年龄与身份',...looks(p)];
 const outfits=choices.length>1,currentLook=(p.outfitStage??3)===lifeStage(p)?p.outfit??-1:-1;
 const {surname,given}=M.splitName(p,game.house);
 dialog('更名改姓与相貌',`<p>可自由修改${p.name}的姓氏与名字，或点随机重掷；原有纪事保留旧名。</p>
 <div class="name-row">
  <label>姓氏<input id="surnameInput" value="${surname}" maxlength="2" aria-label="姓氏" autocomplete="off"></label>
  <label>名字<input id="givenName" value="${given}" maxlength="3" aria-label="名字" autocomplete="off"></label>
  ${btn('randEdit:'+p.sex,icon('dice',16)+'随机','light randBtn','title="随机生成姓氏与名字"')}
 </div>
 ${p.kin?`<label class="sync-house"><input id="syncHouse" type="checkbox" ${p.id===game.head?'checked':''}>同步变更家族堂号（当前「${game.house}氏」）</label>`:''}
 <small id="nameNote">姓氏 1–2 个汉字（支持复姓），名字 1–3 个汉字。</small>
 ${outfits?'<div class="outfits">'+choices.map((label,i)=>`<label><input name="look" type="radio" value="${i-1}" ${currentLook===i-1?'checked':''}><span>${portrait({...p,outfitStage:lifeStage(p),outfit:i===0?null:i-1})}<small>${label}</small></span></label>`).join('')+'</div>':'<p>孩童满六岁后可自选相貌。</p>'}
 <p class="muted">这里可沿用整幅旧画，换龄后恢复小像。选「随年龄与身份」可重新显示已设定的部件。装扮不改变长相数值。</p>
 ${btn('identity:'+p.id,'确认修改','solid block')}`,'edit');
}
function applyIdentity(p){
 const sn=$('#surnameInput').value.trim(),gn=$('#givenName').value.trim();
 const sync=!!$('#syncHouse')?.checked;
 const res=M.rename(game,p,sn,gn,sync);
 if(!res.ok){
  $('#nameNote').textContent=res.error;$('#nameNote').className='minus';return;
 }
 const outfit=$('input[name="look"]:checked');
 if(outfit){if(+outfit.value<0)delete p.outfit;else {p.outfit=+outfit.value;p.outfitStage=lifeStage(p);}}
 persist();details(p);
}
let beats=null;
function festival(){
 const g=game,s=g.t%4,a=Seasons.init(g),q=Seasons.puzzle(g),done=a.t===g.t;
 const drum=s===1;
 const count=Seasons.gifts.filter((_,i)=>a.seals&(1<<i)).length;
 const prizes=Seasons.gifts.map((name,i)=>`<div class="${a.seals&(1<<i)?'won':''}"><b>${M.seasons[i]}</b><small>${name}</small></div>`).join('');
 const picks=q.answers.map((item,i)=>btn('answer:'+i,item,'light')).join('');
 const drums=drum?`<div class="beats">${q.right.map((x,i)=>'<span>'+(beats===null?x:beats[i]||'·')+'</span>').join('')}</div>`:'';
 const content=done?
 `<div class="verdict"><h3>${a.hit?'拔得头筹 · '+Seasons.gifts[s]:'下次再来'}</h3><p>正确${drum?'鼓点':'答案'}为「${drum?q.right.join(' '):q.right}」。${g.logs.find(l=>l.t===g.t&&l.kind==='节令')?.body||'本季已参加。'}</p></div>`:
 `<p>${Seasons.intros[s]}</p><h3 class="question">${drum&&beats===null?'记住这四声':q.q}</h3>${drums}
 ${drum&&beats===null?btn('memorize','记住了，开始击鼓','solid block'):'<div class="festivalAnswers '+(s===0?'poem':'')+'">'+picks+'</div>'}
 <p class="muted">每季一次，不消耗回合。答对可得${M.attrs[Seasons.mainStat[s]]} +4、家声 +2，答错心情 +2。</p>`;
 dialog(Seasons.names[s],scene(s)+content+`<div class="album"><h4>四时绘卷　${count} / 4</h4><div class="prints">${prizes}</div>
 <small>${count===4?'已集齐四时纪念物。四季常新，来年再会。':'集齐四件可额外获得 40 两家银和 8 点家声。'}</small></div>${done?btn('close','返回家宅','solid block'):''}`,'festival');
}
function answerFestival(i){
 const q=Seasons.puzzle(game),item=q.answers[i],drum=Array.isArray(q.right);
 if(game.almanac.t===game.t||item===undefined)return;
 if(drum){
  if(!beats)return;
  beats.push(item);note([146,311,490][i],.09,.45);
  if(beats.length<4){$('.beats span:nth-child('+beats.length+')').textContent=item;return;}
 }
 if(Seasons.finish(game,drum?beats.join('')===q.right.join(''):item===q.right)){
  persist();festival();if(game.almanac.hit){note(523,.035);note(784,.035,1.4,.16);}
 }
}
function examDialog(){
 const s=Exam.current();
 if(!s)return;
 dialog(s.lv===2?'会试殿试 · 传胪':'江南贡院 · '+s.exam,Exam.renderDialog(game,btn),'exam',s.stage>0&&s.stage<3);
}
function eventDialog(){
 const e=game.event;
 const career=e.kind==='仕途',kin=e.kind==='宗族',epic=e.kind==='大事',crisis=e.opts.some(c=>c.world)&&!epic,p=M.byId(game,e.id);
 const artIndex=e.envoy?2:career?(e.route===1?1:0):crisis?1:epic?(e.histId?0:2):e.opts[0].state?0:/茶庄|丝|贩|古玩/.test(e.title)?2:-1;
 const pic=artIndex>=0?scene(artIndex,true):kin?portrait(M.byId(game,e.opts[0].child)||p):scene((game.t+3)%4);
 const heading=e.scenario?'风云开局 · 家书':e.commerce?'百业兴隆':e.dispatch?(e.dispatch==='adult'?'家业传承':e.dispatch==='supply'?'辽东军报':'御前急报'):e.envoy?(e.title.startsWith('一纸茶约')?'一纸茶约':'世家来信'):e.opts[0].petition!=null?'家中来信':e.opts[0].houseVote!=null?'分房经营 · 家书':career?'仕途抉择':crisis?'朝廷风波':e.histId?'大明史册大事':epic?'江湖奇缘 · 特殊事件':kin?'家中喜讯':e.opts[0].state?'御前议事':'途中奇遇';
 const eraBadge=e.era?`<span class="era-badge ${e.histId?'':'spec'}">${e.era}</span>`:'';
 dialog(heading,`<div class="eventHead ${e.envoy||e.dispatch||e.commerce||e.scenario?'env-message':kin?'birthScene':''}">${e.envoy||e.dispatch||e.commerce||e.scenario?'':pic}<div>${eraBadge}<small>${when(game)} · ${p.name}</small><h2>${e.envoy?e.title.replace(/^一纸茶约 · /,''):e.title}</h2></div></div><p>${e.story}</p>${game.resume?'<p class="muted">选择后将继续「'+game.resume.label+'」，余 '+game.resume.left+' 天。</p>':''}
 <div class="choices">${e.opts.map((c,i)=>{
 if(e.specId?.startsWith('mystery_'))return btn('event:'+i,'<strong>'+c.label+'</strong>','choice');
  const info=[planDetail({inc:c.attr,cost:-c.money,rep:c.fame}),c.child?M.byId(game,c.child).name+M.attrs[c.course]+' +6':'',M.eventExtra(game,c)].filter(Boolean).join('，');
 const tagHtml=c.tag?`<span class="choice-tag">${c.tag}</span>`:'';
 return btn('event:'+i,`<strong>${tagHtml}${c.label}${c.odds<100?'　'+c.odds+'%':''}</strong>${e.scenario?'<small>'+esc(c.hint)+'</small>':''}${info?'<small>'+info+'</small>':''}${c.block||game.money+c.money<0?'<small class="minus">'+(c.block||'家银还差 '+(-game.money-c.money)+' 两')+'</small>':''}${c.odds<100&&c.fail?'<small>失手时，'+c.fail+'</small>':''}`,'choice',c.block||game.money+c.money<0?'disabled':'');
 }).join('')}</div>${e.scenario?'<div class="sc-foot">'+btn('save','存档与重开','plainLink')+'</div>':''}`,'event'+(e.histId?' is-epic':''),true);
}
function endDialog(){
 const e=game.end, win=e.type==='win';
 const title=win?e.route?'君临天下':'位极人臣':'家道中落';
 const tale=win?e.route?e.name+'威望日隆，百官奉表，受禅登基。新朝将以「承平」为元。':e.name+'入阁为首辅，执掌朝纲。昔日寒窗，终成一代名相。':'变卖全部产业后，家中仍有 '+(-M.cash(game))+' 两欠款。'+game.house+'氏家业至此破产。';
 dialog(win?'功业已成 · 通关':'本局结束',`${win?scene(0,true):''}<div class="ending"><span class="chop">${win?'荣显':'终卷'}</span><h1>${title}</h1><div>${when(game,e.t,e.day)}　·　历时 ${Math.floor(M.stamp(game)/360)} 年 ${M.stamp(game)%360} 天</div></div>
 <p>${tale}</p><p class="muted">传承 ${Math.max(...game.people.map(p=>p.gen))} 代　·　族人 ${family().length} 位　·　家声 ${game.fame}</p>
 ${win?btn('pc:inherit','安排传承 · 查看家业与人选','solid block pc-next'):''}
 <div class="row buttons">${btn('save','存档管理','light')}${win?btn('endless','继续无尽模式','redBtn'):btn('new','再起家业','redBtn')}</div>`,'end',true);
}
function autoDialog(){
 if(M.isReal(game))return;
 const choice=(name,items)=>`<div class="tabs">${Object.entries(items).map(([val,text])=>btn('option:'+name+':'+val,text,autoPrefs[name]==val?'on':'')).join('')}</div>`;
 dialog('托管安排',`<h4>家族目标</h4>${choice('mode',autoNames)}
 <p class="muted">${{civil:'优先让家主读书入仕，争取成为内阁首辅。',military:'优先练武、累积家声与军资，走受禅称帝路线。',family:'优先成婚、养育子女，长子女成年后即传位。',wealth:'优先行商、购置田铺，累积家银。'}[autoPrefs.mode]}</p>
 <h4>托管时长</h4>${choice('length',{'0':'不限','4':'一年','20':'五年','80':'二十年'})}
 <h4>每次推进${M.units[game.unit]} · 速度</h4>${choice('speed',{'1600':'悠闲','780':'适中','150':'快速'})}
 <p class="muted">由管家安排家主与族人，自动处理婚育、奇遇和置业。可随时暂停，通关或破产时会自动停下。</p>
 ${btn('begin','开始托管 '+icon('auto',18),'redBtn block')}`,'auto');
}
function stopAuto(refresh=true){
 clearTimeout(autoTimer);autoplay=null;
 if(refresh){persist();toast('已暂停托管');}
}
function tick(){
 if(!autoplay)return;
 if(M.isReal(game))return stopAuto();
 try{
   const days=autoplay.left<0?game.unit:Math.min(autoplay.left,game.unit);
   if(!M.bot(game,autoplay.mode,days))return stopAuto();
   if(autoplay.left>0)autoplay.left-=days;
   if(game.end || !autoplay.left){stopAuto(false);if(!game.end)toast('托管期满，已交回家业。');}
   persist();
   if(autoplay)autoTimer=setTimeout(tick,autoplay.speed);
 }catch(e){stopAuto();console.error(e);toast('托管已中止，当前进度已保留。');}
}
function help(){
 dialog('玩法说明 · v3.1',`<div class="help">
 <h3>掌家有方</h3><p>家宅案头按期限列出要办的事与待收的款。出门前先看安排会越过哪些期限，办妥再回来。路上货款可能折损，预留还债的银子时请看公账缺口。</p>
 <p>点人物选「绘制小像」，可试换六项。选「随龄」让部件随年岁与身份变化。子女继承父母的底稿，换衣和改眉眼不会改变遗传。换设备前，请在存档页导出 JSON 留底。</p>
 <h3>山河家谱</h3><p>点家宅下的门牌进三房，点景别选显示方式。点人物头像可绘制小像、查看此人家史或定位族谱。族谱可按姓名、房支、婚配查人。进舆图搜索省镇和船名。纪事里的家史长卷可按人和年份查阅，在「一纸茶约」中翻看每笔损益。勾选想留下的条目，再导出纪念页。</p>
 <h3>百业兴隆</h3><p>产业 → 田庄商铺可按数量安排下季自营，余下照常收租。自营水田和茶庄满一季后收获，绸缎铺用生丝加工。仓库能查看批次、焙茶、织造、赈济与供军。在行市购销，去接单预留、交货，或从远洋海贸装船。账本可核对收付和船单。</p>
 <h3>心愿与谈心</h3><p>点击人物头像可查看性情、心愿、记忆和信任。日程上的「愿」标出当下心愿。累计安排 30 天，季末兑现。长期违愿可能收到家书。点击「围炉谈心」可缓和关系。</p>
 <h3>分房经营</h3><p>在「族谱 → 分房经营」选一名成年族人授印。每房拨银 40 两，满一季结账。先开商号可求稳，镖局能为海船派将，书院能栽培晚辈。三房独立记账，分红在季末另结，不计入日常预估。遇到周转困难可调回房银。</p>
 <h3>一门三房</h3><p>经营一季后，任一房都能签下闽地粮约。两季后由家主裁决，交接家业后再推进一天或以上，继任者会收到家书。三房齐开且回信入谱即可达成可选目标，不影响拜相或称帝通关。</p>
 <h3>风云开局</h3><p>从「存档与重开 → 重新开局」选年代、难度和姓名。关闭首年家书可自行经营，初始资产、借据、差徭和夏旱照常生效。以后切换难度，已签的立户条款不变。家宅「家族纪事」可查近期事项，「纪事」保留首年凭据与史册。托管会代答来信。</p>
 <p>隆庆立户借得 35 两，90 天后先收船款再还债。45 天可谈展期。若届时仍有欠款，可转借、抵工或请船行宽限。海贸账目见「产业 → 账本」。</p>
 <h3>安排日程</h3><p>在日程上方选 1 天、1 周、1 个月、1 季或 1 年，再选一项安排并推进。每周 7 天，游戏每月 30 天、每季 90 天、每年 360 天。日常收益按天累计，跨季遇到抉择会暂停，作答后继续。婚育和晋升每次只办一件。先研读经史，再去「仕途」参加院试。家银紧张时可行商，想成家就选「寻觅良缘」。</p>
 <h3>游戏难度</h3><p>轻点家宅名称旁的难度可随时调节。简单、普通、困难可选五种步长，也可托管。现实模式只允许每天手动推进，不影响其他族人的自主婚育。</p>
 <h3>特殊资质</h3><p>点人物头像查看。六项基础属性和四项特殊资质均为 200 点上限。读书练悟性，练武长根骨，行商攒财运，游历积福缘。每季增长 2 点，每 40 点升一阶。</p><p>悟性每阶使每季读书多得 1 智慧，文试成功率加 2 个百分点。根骨每阶使练武多得 1 武力和 1 健康，武试成功率加 2 个百分点。财运每阶让行商多赚 5 两，皇庄多收 100 两。福缘每阶让奇遇触发率增加 3 个百分点，说亲成功率增加 2 个百分点。</p>
 <h3>专属修改器</h3><p>点右上角的滑杆图标可修改在世族人或家产。先核对，再生效。修改前的备份仅保存在本机，供当前进度撤销最近一次修改。请先用手动存档保留需要的进度。</p>
 <h3>四时绘卷</h3><p>轻点庭院右侧的节令牌，春日接诗、端午击鼓、中秋猜谜、冬日算灯钱。每季可额外参加一次。初次集齐四件纪念物，可得 40 两与 8 点家声。</p>
 <h3>遗传血脉与升阶</h3><p>族人与良配皆有机会携带天资、武骨、容颜、体魄、商脉五系遗传血脉（一至三阶）。亲生子女可继承双亲血脉；连续多代反复遗传，或双亲同脉联姻时，有概率触发「血脉升阶」（如早慧→奇才→绝世天才）。</p>
 <h3>大明舆图与私兵风险</h3><p>点「舆图」查看《大明两京十三省舆图》（涵盖顺天、应天、苏州、浙江、山东、河南、山西、陕西、湖广、江西、福建、广东、四川、辽东、云南 15 个明代核心省镇与长城九边）。点击任意省镇版图可商脉经略、私兵震慑或驻军。私兵超过官阶容忍度会推高「朝廷风险度」，达 60/85 易触发锦衣暗访与诏狱风波。</p>
 <h3>江山与家业</h3><p>拜相或称帝后，可直接继续无尽，也可安排传承。由「仕途」进入内阁、六部和军报。首辅拟票后须查看批复，结案后在季末考核。皇帝任免、出兵、颁诏与拟票共用每季一次的重大决策。军报、财政与成年提醒独立处理。</p>
 <p>皇位交接在「朝政」，首辅交印在「内阁」，家主交接在「安排传承」。培养晚辈只标记目标，不会自动取代在任家主。</p>
 <h3>世家风云</h3><p>族谱 → 世家往来。打开名帖可拜访，积攒好感后通商、议亲、结盟。有约期间不得争地，毁约会降低好感与信誉。敌意另计，影响暗谋警戒。在「世家动向」看各府消息，原有勾引、暗脉、摄政和夺位保留在「世家暗谋」。</p>
 <h3>一纸茶约</h3><p>买入茶庄或经营清溪商号满一季，继续安排日程，等待姑苏来信。签约付 30 两，45 天后要决定是否补货。到姑苏名帖查交期和收支，家主换代后留意回信。托管会代答来信，想亲自选请暂停托管。</p>
 <h3>大明史册大事与特殊奇缘</h3><p>随年号推进，将陆续触发弘治均田、正德南巡、宁王宸濠之乱、嘉靖大礼议、戚家军抗倭、隆庆开关、张居正改革、万历援朝、东林党争、魏忠贤阉祸、崇祯烽烟等 12 大历史事件，以及血脉异象升阶、郑和宝船遗图、永乐大典秘卷、红夷番商、敌族刺客反间计等 12 大特殊奇缘，提供三选一深度抉择。</p>
 <h3>更名改姓与圆形谱系</h3><p>开局或人物详情中均可自由改姓（含复姓）与改名，或点随机重掷，并可同步变更家族堂号。族谱树采用圆形头像徽章，点击头像即可查看详情与亲自安排。</p>
 <p>自主婚育默认开启。家主与当前安排的角色由你决定。其他成年族人可以从族外择偶，自筹婚资，另立门户。你能在族谱中为全族暂停，或在人物详情中单独接管。已在孕期的孩子仍会出生。</p>
 <h3>家训与人脉</h3><p>在族谱中立家训、领传家宝。家训每年春天惠及家主与晚辈，传家宝能让新生儿与养子女受益。仕途第二、第四阶可结交世代往来的人脉。托管会代选剧情，家训和传家宝留给你决定。</p>
 <h3>人物与收支</h3><p>轻点立绘可查看人物、改名或更换衣饰。选中一项活动，人物栏会预览数值变化。点「预计净收支」可查看所选期间的家用和俸禄。数值最多显示两位小数，余数保留。</p>
 <h3>通关与破产</h3><p>任一族人升至内阁首辅（宰相结局）或受禅称帝即可通关。通关后可继续无尽模式。推进时负债先卖库存，必要时解约和卖产，仍欠银即破产。</p>
 <h3>皇位与国库</h3><p>称帝后可在「仕途」册立皇储、禅让与颁诏。退位后尊为太上皇，驾崩后按顺位继承。皇室内帑计入家银，可在「产业」查看国库明细。赈济提升民心，修渠增加税收。</p>
 <h3>传承家业</h3><p>十八岁后可说亲。配偶离世后，守丧一年可再婚。婚后选择「绵延子嗣」，成功后三季迎来新生儿。女方超过四十五岁可收养，夫妻每人最多三个在世子女。亲生子女有机会继承双亲的相貌、属性和特质，养子女有独立的相貌与天赋。产后需休养 180 天。可在族谱中切换族人、设定志向，或将家业传给成年晚辈。若家主辞世，由族人或旁支承继。</p>
 <h3>人物属性</h3>${attrDesc.map((s,i)=>`<p><b>${M.attrs[i]}</b>　${s}</p>`).join('')}
 <h3>离线游玩</h3><p>进度随操作保存在本浏览器中。更换浏览器、文件位置或清理数据前，请先在右上方「存档」导出备份。托管不在关闭页面后运行。</p>
 <p class="muted">本作以明代江南为背景，官阶、考期、女性入仕、年号与称帝情节均作游戏化改编。</p></div>${btn('close','知道了','solid block')}`,'help');
}
function valid(g){
 if(g?.version!=null&&g.version!==1||g?.calendar>2||
    ['diplomacy','council','economy','opening','scrollBook'].some(k=>g?.[k]?.version>1))return {kind:'version'};
 if(!checkGame(g))return {kind:'broken'};
 try{initExtensions(g);return {kind:'ok',game:g};}
 catch{return {kind:'broken'};}
}
function checkGame(g){
 try{
  if(!g||g.version!==1||!M.validSurname(g.house))return false;
  const int=Number.isSafeInteger, arr=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(int);
  if(/[<>&]|\\"/.test(JSON.stringify(g)))return false;
  if(![g.seed,g.t,g.money,g.fame,g.next,g.head,g.focus,g.route,g.transfers].every(int)||g.t<0||![0,1].includes(g.route)||!arr(g.property,3)||g.property.some(n=>n<0||n>20))return false;
  if(!['people','logs','expect','wins'].every(k=>Array.isArray(g[k]))||!g.people.length||g.people.length>10000||g.logs.length>360)return false;
  if(!g.people.every(p=>[p.id,p.sex,p.gen,p.born,p.life,p.mate,p.pref].every(int)&&[0,1].includes(p.sex)&&p.pref>=0&&p.pref<=3 &&
    typeof p.name==='string'&&/^[一-龥]{2,6}$/.test(p.name)&&arr(p.rank,2)&&p.rank.every(n=>n>=0&&n<=6)&&arr(p.fails,2)&&
    (p.face==null||int(p.face)&&p.face>=0&&p.face<=8)&&Array.isArray(p.parents)&&(!p.mate||M.byId(g,p.mate))&&
    Array.isArray(p.traits)&&p.traits.length===2&&p.traits.every(t=>typeof t==='string'&&Object.hasOwn(M.traits,t))&&(p.death==null||int(p.death)&&p.death>=0&&p.death<=g.t)))return false;
  if(!M.current(g)||M.current(g).death!=null||!M.byId(g,g.head)||M.byId(g,g.head).death!=null)return false;
  const dayOK=d=>d==null||int(d)&&d>=0&&d<90;
  if(!g.logs.every(l=>int(l.t)&&l.t>=0&&dayOK(l.day)&&[l.body,l.headline,l.kind].every(x=>typeof x==='string')))return false;
  if(!g.expect.every(e=>int(e.t)&&arr(e.parents,2)&&e.parents.every(id=>M.byId(g,id))))return false;
  if(g.end&&(!['win','loss'].includes(g.end.type)||!int(g.end.t)||g.end.t<0||!dayOK(g.end.day)))return false;
  if(!Sea.valid(g)||!M.validExtras(g)||g.people.some(p=>p.outfit!=null&&(!int(p.outfit)||p.outfit<0||p.outfit>8)))return false;
  M.migrate(g);
  return M.validCalendar(g)&&Houses.valid(g)&&Diplomacy.valid(g)&&Council.valid(g)&&Economy.valid(g);
 }catch{return false;}
}
// 只在核对时向副本写入允许调整的字段。游戏的时间、血缘和官位始终由引擎管理。
let bench=null;
function startEditor(id){
 const p=M.byId(game,id)||person();
 if(game.end||game.event||game.resume||p.death!=null)return;
 if(sessionOnly)return toast('仅本次打开期间无法写入修改备份。');
 slots.editorUndo=get('editorUndo');
 bench={id:p.id,page:'person',changes:new Map(),fields:[],ready:null};
 editScreen();
}
function fieldList(){
 const id=bench.id,p=M.byId(game,id),list=[];
 const add=(key,name,base,min,max,write,options=null)=>{
  const target=bench.page==='person'?id:0;
  const ref=target+'-'+key;
  list.push({ref,key,name,base,min,max,write,options,target,who:target?p.name:'家族',value:bench.changes.get(ref)?.value??base});
 };
 if(bench.page==='person'){
  for(const special of [false,true]){
   const labels=special?M.specials:M.attrs;
   labels.forEach((name,i)=>{
    const [stat,part]=special?['apt','aptPart']:['s','part'];
    const value=special?M.talent(p,i):M.stat(p,i);
    add(stat+i,name,value,!special&&i===2?1:0,M.CAP,(g,v)=>{
     const q=M.byId(g,id);q[stat][i]=v;
     if(q[part])q[part][i]=0;
     delete q.base;
    });
   });
  }
  add('life','寿元上限',p.life,M.age(game,p)+1,200,(g,v)=>{M.byId(g,id).life=v;});
  for(let i=0;i<2;i++)add('trait'+i,'特质'+M.chinese(i+1),p.traits[i],0,0,(g,v)=>{M.byId(g,id).traits[i]=v;},Object.keys(M.traits));
  const geneOpts=['无',...M.geneKeys.flatMap(k=>[1,2,3].map(t=>M.geneDefs[k].tiers[t-1].name))];
  const curGene=p.genes?.[0]?M.geneInfo(p.genes[0]).name:'无';
  add('gene0','主血脉特质',curGene,0,0,(g,v)=>{
   const q=M.byId(g,id);
   if(v==='无'){q.genes=[];return;}
   for(const k of M.geneKeys){
    const idx=M.geneDefs[k].tiers.findIndex(x=>x.name===v);
    if(idx>=0){q.genes=[{id:k,tier:idx+1,chain:q.genes?.[0]?.id===k?(q.genes[0].chain||1):1}];return;}
   }
  },geneOpts);
 }else{
  add('money','家银（两）',M.cash(game),0,99999999999,(g,v)=>{g.money=v;g.dust=0;});
  add('fame','家声',game.fame,0,9999999,(g,v)=>{g.fame=v;g.renown=0;delete g.assessedFame;});
  M.businesses.forEach((x,i)=>add('shop'+i,x.name+'（'+x.unit+'）',game.property[i],0,20,(g,v)=>{g.property[i]=v;}));
  const w=World.init(game);
  add('soldiers','私兵人数',w.soldiers,Campaign.guard(game)+(game.opening?.guard||0),2000,(g,v)=>{World.init(g).soldiers=v;World.rebalanceGarrisons(g);});
  add('risk','朝廷风险度',w.risk,0,100,(g,v)=>{World.init(g).risk=v;});
  if(game.court){
   add('treasury','国库（两）',game.court.treasury,0,999999999999,(g,v)=>Council.edit(g,v));
   add('trust','民心',game.court.trust,0,100,(g,v)=>{g.court.trust=v;});
   add('works','水利',game.court.works,0,12,(g,v)=>{g.court.works=v;});
  }
 }
 return list;
}
function editScreen(){
 const p=M.byId(game,bench.id),isPerson=bench.page==='person';
 const fields=bench.fields=fieldList();
 const control=f=>{
  const attrs=`data-tune="${f.key}" aria-label="${f.name}"${bench.changes.has(f.ref)?' class="altered"':''}`;
  const form=f.options?`<select ${attrs}>${f.options.map(t=>`<option ${t===f.value?'selected':''}>${t}</option>`).join('')}</select>`:
    `<input ${attrs} type="number" inputmode="numeric" value="${f.value}" min="${f.min}" max="${f.max}" step="1" required>`;
  return `<label>${f.name}${form}</label>`;
 };
 const group=(a,b,cls='')=>`<div class="tuneGrid ${cls}">${fields.slice(a,b).map(control).join('')}</div>`;
 const heading=(name,tip)=>`<div class="aptTitle"><b>${name}</b><span>${tip}</span></div>`;
 const people=()=>`<div class="pickKin">${portrait(p)}<div><small>选择在世族人</small><select id="tuneWho" aria-label="选择在世族人">${family().map(q=>`<option value="${q.id}" ${p===q?'selected':''}>${q.name} · ${relation(q)} · ${M.age(game,q)} 岁</option>`).join('')}</select></div></div>
  ${heading('基础属性',btn('quick:heal','恢复健康心情','plainLink')+btn('quick:full','十项全满','plainLink'))}
  ${group(0,6,'three')}
  ${heading('特殊资质','基础与资质上限 '+M.CAP)}
  ${group(6,10)}
  ${heading('天命、特质与血脉','寿元需高于当前年龄')}
  ${group(10,14)}`;
 const assets=()=>`${heading(game.house+'氏家业',btn('quick:rich','家银加一万','plainLink'))}
  ${group(0,2,'assets')}${heading('家族产业',btn('quick:shops','全部置满','plainLink'))}
  ${group(2,5,'three')}
  ${heading('私兵与朝廷风险','私兵上限 2000 · 风险上限 100')}
  ${group(5,7,'assets')}
  ${game.court?heading('朝廷','民心上限 100 · 水利上限 12')+group(7,10,'assets'):'<div class="levelNote">每类产业最多 20 份。称帝后可调整国库、民心与水利。</div>'}`;
 dialog('专属修改器',`<div class="tabs">${btn('editPage:person','人物属性',isPerson?'on':'')}${btn('editPage:assets','家族资产',isPerson?'':'on')}</div>
 ${isPerson?people():assets()}
 <p class="muted tuneNote">填写整数，未改动的数值保留零头。可切换族人和家产一起修改。</p>
 ${slots.editorUndo.game&&slots.editorUndo.ref===game.editRef?btn('undoEdit','恢复修改前的进度'+right,'plainLink undoEntry'):''}
 <div class="tuneFoot"><div id="tuneError" role="alert"></div><div class="row buttons">${btn('close','取消','light')}${btn('reviewEdit','核对修改','solid')}</div></div>`,'editor');
 pop.querySelector('#tuneWho')?.addEventListener('change',e=>{
  if(!collectFields()){e.target.value=bench.id;return;}
  bench.id=Number(e.target.value);editScreen();
 });
 for(const el of pop.querySelectorAll('[data-tune]'))el.addEventListener('input',()=>{
  const f=fields.find(x=>x.key===el.dataset.tune);
  el.classList.toggle('altered',el.value!==String(f.base));
  $('#tuneError').textContent='';
 });
}
function tunePreset(key){
 const put=(name,value)=>{
  const input=pop.querySelector('[data-tune="'+name+'"]');
  input.value=value;input.dispatchEvent(new Event('input'));
 };
 if(key==='heal'){put('s2',M.CAP);put('s3',M.CAP);}
 if(key==='full')bench.fields.slice(0,10).forEach(f=>put(f.key,M.CAP));
 if(key==='rich'){
  const input=pop.querySelector('[data-tune="money"]');
  put('money',Math.min(+input.max,Math.floor(+input.value)+10000));
 }
 if(key==='shops')M.businesses.forEach((_,i)=>put('shop'+i,20));
}
function editError(msg,el){
 if(el){el.focus();el.scrollIntoView({block:'center'});}
 $('#tuneError').textContent=msg;return false;
}
function collectFields(){
 const input=k=>pop.querySelector('[data-tune="'+k+'"]');
 const changes=new Map(bench.changes);
 for(const f of bench.fields){
  const el=input(f.key),value=f.options?el.value:Number(el.value);
  if(el.value!==''&&value===f.base){changes.delete(f.ref);continue;}
  if(f.options){
   if(!f.options.includes(value))return editError('请重新选择特质。',el);
  }else if(el.value===''||!Number.isSafeInteger(value)||value<f.min||value>f.max){
   return editError(f.name+'请填 '+f.min+' 到 '+f.max+' 的整数。',el);
  }
  changes.set(f.ref,{...f,value});
 }
 if(bench.page==='person'&&input('trait0').value===input('trait1').value)return editError('两项特质请选不同的内容。',input('trait1'));
 bench.changes=changes;bench.ready=null;return true;
}
function reviewEdit(){
 if(!collectFields())return;
 if(!bench.changes.size)return editError('还没有改动，请先调整一项数值。');
 const g=JSON.parse(JSON.stringify(game)),sets=new Map();
 const pretty=v=>typeof v==='number'?fmt(v):esc(v);
 for(const f of bench.changes.values()){
  f.write(g,f.value);
  if(!sets.has(f.target))sets.set(f.target,[]);
  sets.get(f.target).push(`<div class="tuneChange"><span>${f.name}</span><s>${pretty(f.base)}</s>${icon('arrow',14)}<b>${pretty(f.value)}</b></div>`);
 }
 Council.sync(g);Economy.sync(g);
 if(g.money!==game.money)Economy.post(g,'校订',g.money-game.money,'修改器 · 家银调整');
 g.editRef=Date.now()+'-'+(game.seed>>>0);
 if(valid(g).kind!=='ok')return editError('这次改动未通过存档检查，请重新调整。');
 bench.undo=get('editorUndo');
 bench.ready=g;
 const list=[...sets].map(([id,lines])=>{
  const p=M.byId(game,id);
  return `<h4>${p?p.name+' · '+relation(p):game.house+'氏家业'}</h4>${lines.join('')}`;
 }).join('');
 dialog('核对修改',`${list}<p class="muted">共 ${bench.changes.size} 项。确认后会在本机保留修改前的进度，替换上一次修改备份（${slotStatus[bench.undo.kind]}）。三个手动存档保持不变。</p>
 <div class="tuneFoot"><div id="tuneError" role="alert"></div><div class="row buttons">${btn('backEdit','返回调整','light')}${btn('commitEdit','确认修改','redBtn')}</div></div>`,'reviewEdit');
}
function commitEdit(){
 if(openType!=='reviewEdit'||!bench?.ready||game.event||game.end)return;
 const g=bench.ready,prior=bench.undo,check=checkSlot(autoBase);
 if(sessionOnly||check.kind!=='ok')return editError('修改尚未生效，'+slotStatus[sessionOnly?'temporary':check.kind]+'。请先导出备份。');
 const backup=writeSlot(prior,JSON.stringify({ref:g.editRef,before:game}));
 if(backup.kind!=='ok')return editError('无法保存修改前的备份，'+slotStatus[backup.kind]+'。修改尚未生效。');
 const result=save('auto',g);
 if(result.kind!=='ok'){
  // 回滚仅限本次写入的副本，不碰确认后被其他标签页换掉的备份。
  const rollback=writeSlot(backup,prior.raw);
  showSaveWarning();
  return editError('修改尚未生效，自动保存失败，'+slotStatus[result.kind]+'。'+(rollback.kind==='ok'?'原修改备份未变。':'未能还原上次修改备份，请检查本机存储。'));
 }
 game=g;closeDialog();render();
 toast('修改已生效，可在「存档」中恢复修改前的进度。');
}
function undoEdit(){
 const g=slots.editorUndo.game;
 if(!g||slots.editorUndo.ref!==game.editRef)return;
 confirmDialog('恢复修改前的进度','将回到'+when(g)+'修改前的状态。上次修改及其后的游戏进度会一并撤销。三个手动存档保持不变。','restoreEdit','确认恢复','save');
}
function slotText(s){
 if(!s.game)return '<span class="'+(s.kind==='empty'?'muted':'minus')+'">'+slotStatus[s.kind]+'</span>';
 const g=s.game;
 return `<strong>${g.house}氏 · ${Scenarios.get(g.scenarioId).name} · ${when(g)}${g.end?'　已结局':g.endless?'　无尽':''}</strong><small>${M.date(g)[2]} 年 · ${M.rule(g).name}${g.editRef?' · 已修改':''}　${M.byId(g,g.head).name}　家银 ${short(M.cash(g))} 两　家声 ${g.fame}</small>`;
}
function rawButton(s){
 return s.raw==null?'':btn('raw:'+s.slot,'下载原文','plainLink');
}
function replacementNote(){
 if(sessionOnly)return '成功后将替换本机自动档，结束临时游玩。';
 return recovering?'确认后会替换原自动档（'+slotStatus[autoBase.kind]+'），请先下载原文。':'确认后将替换当前自动进度，三个手动存档保留。';
}
function saveDialog(report=''){
 temporary=null;
 slots=Object.fromEntries(['auto',1,2,3,'previous','editorUndo'].map(slot=>[slot,get(slot)]));
 const {auto,previous,editorUndo:undo}=slots,playing=!recovering&&!firstEntry;
 const stale=auto.kind!=='denied'&&auto.raw!==autoBase.raw;
 const issue=sessionOnly?'仅本次打开，自动保存已暂停。关闭前请导出备份。':
  auto.kind==='denied'?'浏览器拒绝访问，无法确认本机存档。可继续游玩并导出备份。':
  stale?'本机自动档已在别处变化，已暂停写入。请先导出当前进度。':
  recovering?slotStatus[auto.kind]+'，原自动档已保留。请下载原文后再读档或立户。':
  firstEntry?'选择已有进度，或从 JSON 备份接续家业。':
  autoIssue?autoIssue+'当前进度尚未保存，请导出备份。':'可另存三个手动进度。';
 const autoNote=lastAuto?'<small>上次自动保存至 '+lastAuto+'</small>':'';
 const backups=[
  stale||recovering||autoBase.old?['本机自动档',auto,stale&&auto.game?btn('readAuto','切到本机进度','plainLink'):'']:null,
  previous.kind!=='empty'?['更新前的自动档',previous,previous.game?btn('previous','恢复旧进度','plainLink'):'']:null,
  undo.kind!=='empty'?['修改前的撤销备份',undo,playing&&undo.game&&game.editRef===undo.ref?btn('undoEdit','恢复修改前的进度'+right,'plainLink undoEntry'):'']:null
 ].filter(Boolean).map(([label,s,action])=>`<div class="slot"><div class="flex"><b>${label}</b>${slotText(s)}${rawButton(s)}</div>${action}</div>`).join('');
 dialog(firstEntry?'读取或导入存档':recovering?'自动存档无法读取':'存档与重开',`
 ${report?'<p role="status"><b>'+report+'</b></p>':''}
 <p class="${autoIssue||sessionOnly||recovering||stale||auto.kind==='denied'?'minus':''}">${issue}</p>${autoNote}
 ${backupIssue?'<p class="minus">'+backupIssue+'</p>':''}
 ${playing?'<div class="sc-slot">当前 · '+game.house+'氏 · '+Scenarios.get(game.scenarioId).name+' · '+M.date(game)[2]+' 年 · '+when(game)+'</div>':''}
 ${returnGame?btn('returnGame','返回原局 · '+returnGame.house+'氏 · '+when(returnGame),'house-link'):''}
 ${!playing||game.end||game.event?'':'<div class="row buttons tunePair">'+btn('difficulty','难度 · '+M.rule(game).name,'light')+btn('editor',icon('tune',17)+'专属修改器','light',sessionOnly?'disabled':'')+'</div>'}
 ${playing?btn('display','显示方式 · '+modes[displayMode]+' ›','house-link'):''}
 <div class="slots">${[1,2,3].map(n=>{const s=slots[n];return `<div class="slot"><b>${M.chinese(n)}</b><div class="flex">${slotText(s)}${s.game?'':rawButton(s)}</div>
 ${playing?btn('write:'+n,'存入','light',s.kind==='denied'?'disabled':''):''}${btn('read:'+n,'读取','solid',s.game?'':'disabled')}</div>`;}).join('')}</div>
 ${backups}
 <div class="row buttons">${firstEntry?'':btn('export',recovering?'导出原文件':'导出备份','light')}${btn('import','导入备份','light')}${firstEntry?btn('close','返回立户','solid'):btn('new','重新开局','solid')}</div>`,'save',recovering);
}
function writeManual(n){
 const result=save(n);
 return saveDialog('手动档'+M.chinese(n)+(result.kind==='ok'?'已存入。':'写入失败，'+slotStatus[result.kind]+'。请核对后重试。'));
}
function confirmDialog(title,desc,action,text='确定',cancel='save'){
 dialog(title,`<p>${desc}</p><div class="row buttons">${btn(cancel,'取消','light')}${btn(action,text,'redBtn')}</div>`,'confirm');
}
function difficultyList(){
 const selected=game.difficulty;
 return `<fieldset class="levelList"><legend>选择本局难度<span>每季宅费及单人家用</span></legend>
 ${Object.entries(M.difficulties).map(([key,r])=>`<label>
 <input name="level" type="radio" value="${key}" ${key===selected?'checked':''}>
 <span><b>${r.name}</b><span class="levelCost">宅费 ${r.base} 两 · 成人 ${r.adult} 两</span>
 <small>拜相需智慧 ${M.offices[0][5][2]+r.gate} · 称帝需武力 ${M.offices[1][5][2]+r.gate}</small>
 ${key==='real'?'<strong>固定一天，无法托管</strong>':''}<i>${icon('check',15)}</i></span></label>`).join('')}</fieldset>`;
}
function difficultyDialog(){
 dialog('游戏难度',`${difficultyList()}<p class="muted">难度越高，学习和行商收益越低，考核与家用开销越高。前三档可托管，可选一天至一年。</p>
 <div class="levelNote">切换后保留当前进度。祖银不重复发放，差徭、急援与借据仍按立户时的难度执行。</div>
 <div class="row buttons">${btn('close','取消','light')}${btn('setLevel','应用难度','solid')}</div>`,'difficulty');
}
let draft=null;
function newDialog(back=false){
 if(!back)draft={id:'hongzhi',level:game.difficulty,sn:'',gn:'',sex:2,story:true};
 const d=draft;
 const tabs=Scenarios.list.map(s=>btn('era:'+s.id,
   `<small>${s.year}</small><strong>${s.name.slice(0,2)}<span>${s.name.slice(2)}</span></strong><em>${s.place}</em>`,'sc-era','aria-pressed="'+(s.id===d.id)+'"')).join('');
 const levels=Object.entries(M.difficulties).map(([k,r])=>`<label><input type="radio" name="level" value="${k}" ${k===d.level?'checked':''}><span>${r.name}<small>${r.start} 两</small></span></label>`).join('');
 dialog('风云开局',`<section class="sc-setup">
  <div class="sc-eras" role="group" aria-label="选择立户年代">${tabs}</div>
  <div id="eraDetail" aria-live="polite"></div>
  <fieldset class="sc-levels"><legend>开局难度 <small>祖传家银</small></legend><div>${levels}</div></fieldset>
  <div id="eraRule" class="sc-rule" aria-live="polite"></div>
  <fieldset class="new-naming"><legend>初代家主 · 十八岁</legend><div class="name-row">
   <label>姓氏<input id="newSurname" maxlength="2" placeholder="留空随机" value="${esc(d.sn)}" autocomplete="off"></label>
   <label>名字<input id="newGiven" maxlength="3" placeholder="留空随机" value="${esc(d.gn)}" autocomplete="off"></label>
   ${btn('randNew',icon('dice',16)+'随机','light randBtn','title="随机掷出一组姓名"')}
  </div><small id="newNameNote">可用复姓。血脉与资质随机，确认前可返回改选。</small></fieldset>
  <div class="sc-prefer"><label><input id="eraStory" type="checkbox" ${d.story?'checked':''}>首年家书</label>
   <small>可跳过剧情，借据和年景仍生效。</small></div>
  <div class="row buttons sc-actions">${btn('start:0','男家主','light')}${btn('start:1','女家主','light')}${btn('start:2','随机家主','solid')}</div>
  <div class="sc-foot">${btn('save','读取或导入存档','plainLink')}${btn('help','玩法说明','plainLink')}</div>
 </section>`,'new',firstEntry,true);
 drawEra();
}
function keepDraft(){
 draft.sn=$('#newSurname').value.trim();draft.gn=$('#newGiven').value.trim();
 draft.level=readLevel();draft.story=$('#eraStory').checked;
}
function drawEra(){
 globalThis.mingArt?.('estate','autumn','vistas');
 const s=Scenarios.get(draft.id),level=readLevel();
 for(const b of pop.querySelectorAll('.sc-era'))b.setAttribute('aria-pressed',b.dataset.act==='era:'+s.id);
 $('#eraDetail').innerHTML=`<div class="sc-art sc-${s.id}">
   <div><small>${s.year} 年　·　${s.place}</small><h2>${s.name}<i>初</i></h2><span>${s.play}</span></div></div>
   <dl class="sc-list">
    <dt>家底</dt><dd>${M.difficulties[level].start} 两，${s.gift}</dd>
    <dt>负担</dt><dd>${s.load}</dd><dt>首务</dt><dd>${s.goal}</dd>
    <dt>来信</dt><dd>${s.mid} 天后，${s.next}</dd>
   </dl>`;
 $('#eraRule').textContent=Scenarios.rules(level);
}
pop.addEventListener('change',e=>{
 if(openType==='new'&&e.target.name==='level')drawEra();
});
function reviewStart(sn,gn,sex){
 const tmp={seed:(Date.now()^Math.floor(Math.random()*1e9))>>>0};
 draft={id:draft.id,level:readLevel(),sn:sn||M.randomSurname(tmp),gn,sex:sex===2?M.random(tmp,0,1):sex,story:$('#eraStory').checked};
 if(!draft.gn)draft.gn=M.randomGiven(tmp,draft.sex);
 const d=draft,s=Scenarios.get(d.id);
 dialog('核对户帖',`<div class="sc-art sc-${d.id}"><div><small>${s.year} 年　·　${s.place}</small><h2>${d.sn+d.gn}</h2><span>${d.sex?'女':'男'}家主 · 十八岁</span></div></div>
 <p><b>${s.name} · ${M.difficulties[d.level].name}</b>　${d.story?'首年家书开启':'自行经营'}</p>
 <p>祖银 ${M.difficulties[d.level].start} 两，${s.gift}。${s.load}。${Scenarios.rules(d.level)}</p>
 <div class="levelNote">${autoBase.kind==='denied'?'浏览器拒绝访问，立户后请手动导出备份。':replacementNote()}</div>
 <div class="row buttons">${btn('amend','返回修改','light')}${btn('found','确认立户','redBtn')}</div>`,'found');
}
function readLevel(){
 return pop.querySelector('input[name=level]:checked')?.value||game.difficulty;
}
function talents(p){
 const effects=['读书 · 文试','练武 · 武试','行商 · 皇庄','奇遇 · 说亲'];
 return `<div class="aptTitle"><b>特殊资质</b><span>各项上限 ${M.CAP}</span></div>
 <div class="aptGrid">${M.specials.map((name,i)=>{
  const v=M.talent(p,i),lv=M.tier(p,i);
  return `<div><div>${icon(['book','sword','coin','flower'][i],17)}<b>${name}</b><strong>${v}</strong></div>
  <span class="aptScale"><i style="width:${v/M.CAP*100}%"></i></span>
  <small>${effects[i]}<span>${lv===5?'圆满':lv?lv+' 阶':'初学'}</span></small></div>`;
 }).join('')}</div><p class="muted aptNote">习文、习武、行商、游历依次培养四项资质，每季增加 2 点。每满 40 点提升一阶，日常加成从下季起更新。</p>`;
}
// 入口只接收已校验的存档或引擎新建的进度。
function activate(g,once=false){
 closeDialog();stopAuto(false);
 if(once){if(!firstEntry&&!recovering&&!sessionOnly)returnGame=game;}
 else returnGame=null;
 temporary=null;sessionOnly=once;recovering=false;firstEntry=false;draft=null;
 game=g;chosen='study';tab='home';clanSub='tree';shopSub='land';
 render(true);autoPrefs.mode=g.route?'military':'civil';
}
function loadGame(source){
 // 读档和写回均成功后才切换当前局。导入或开局的候选不来自本机槽位。
 if(!source?.game)return saveDialog('候选进度无法读取，当前进度未变。');
 const fromSlot=source.slot!=null;
 if(fromSlot&&checkSlot(source).kind!=='ok')return saveDialog('所选存档已变化或无法访问，请重新核对。当前进度未变。');
 const g=source.game;
 if(source.slot==='auto'){
  autoBase=source;
  lastAuto='';autoIssue='';backupIssue='';
  activate(g);save();return;
 }
 const result=save('auto',g);
 if(result.kind==='ok'){
  activate(g);
  if(source.slot==='editorUndo')toast('已恢复修改前的进度。');
  return result;
 }
 // 第一次立户时没有已玩的原局，可直接继续游玩，并持续显示未写入提示。
 if(firstEntry&&source.found&&result.kind!=='changed'){
  autoIssue='自动保存失败，'+slotStatus[result.kind]+'。';
  activate(g);toast(autoIssue+'请导出备份。',4500);return result;
 }
 temporary=source;
 showSaveWarning();
 dialog('自动保存失败',`<p>${slotStatus[result.kind]}。没有替换自动档或手动档。${backupIssue}</p>
 <p>仅本次打开「${g.house}氏 · ${when(g)}」会暂停自动保存。关闭前请导出备份。${firstEntry||recovering?'':'可在存档页返回原局。'}</p>
 <div class="row buttons">${btn('save',firstEntry?'返回立户前':recovering?'返回存档':'留在原局','light')}${btn('openOnce','仅本次打开','solid')}</div>`,'switchFailure');
 return result;
}
function openOnce(){
 if(!temporary)return;
 if(temporary.slot!=null&&checkSlot(temporary).kind!=='ok')return saveDialog('所选存档已变化或无法访问，请重新核对。');
 activate(temporary.game,true);
}
function download(raw,name){
 const u=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
 const link=document.createElement('a');link.download='大明世家_'+name+'.json';
 link.href=u;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);
}
function exportSlot(s){
 if(s?.raw==null)return;
 const label={auto:'自动存档',previous:'更新前原档',editorUndo:'修改前备份'}[s.slot]||'手动档'+M.chinese(s.slot);
 download(s.raw,label+'_原文');
}
let imported=null;
$('#import').addEventListener('change',async e=>{
 const f=e.target.files[0],view=pop.firstElementChild;e.target.value='';if(!f)return;
 imported=null;
 let source;
 try{
  if(f.size<=8000000)source=parseSlot(await f.text());
 }catch{}
 if(!pop.open||view!==pop.firstElementChild)return;
 if(!source?.game){
  const msg=source?.kind==='version'?'版本暂不支持':f.size>8000000?'文件过大':'文件无效';
  dialog('无法导入','<p>'+msg+'，请选择由《大明世家》导出的 JSON 存档。</p>'+btn('save','返回存档','light'));
  return;
 }
 const g=source.game;
 imported=source;
 confirmDialog('导入备份','将载入 '+g.house+'氏 · '+Scenarios.get(g.scenarioId).name+' · '+when(g)+' 的进度。'+replacementNote(),'acceptImport','确认导入');
});

let audio,beat,measure=0;
function note(hz,volume=.038,time=1.8,delay=0){
 if(!audio||!sound)return;
 const now=audio.currentTime+delay;
 [1,2,3.01].forEach((harm,i)=>{
  const wave=audio.createOscillator(),gain=audio.createGain();
  wave.type='sine';wave.frequency.value=hz*harm;
  const vol=volume/[1,3.5,8][i];
  gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(vol,now+.017);
  gain.gain.exponentialRampToValueAtTime(.0001,now+time/(1+i*.45));
  wave.connect(gain);gain.connect(audio.destination);wave.start(now);wave.stop(now+time+.02);
 });
}
function melody(){
 const seq=[0,4,7,9,12, null,9,7, 4,2,0,null,-5,null,2,4, 7,9,12,16,14,12,9,null,7,4,2,null,0,null,null,null];
 const v=seq[measure%seq.length];if(v!=null)note(293.66*2**(v/12),.04,2.6);
 if(measure%4===0)note(146.83*2**([0,-5,-3,-5,0,-3,-5,0][measure/4%8]/12),.048,3.5);
 measure++;
}
function music(){
 try{audio ||= new (window.AudioContext||window.webkitAudioContext)();
 sound=!sound;clearInterval(beat);
 if(sound){audio.resume();melody();beat=setInterval(melody,615);}else audio.suspend();
 $('.tools').firstElementChild.outerHTML=roundBtn('sound',sound?'music':'mute',sound?'关闭音乐':'开启音乐');
 }catch{sound=false;toast('当前浏览器暂不支持音乐。');}
}
function act(key,index=0){
 if(M.advance(game,key,index)){
  closeDialog();const wasTab=tab;tab='home';
  if(key==='love'||key==='office')chosen=game.route?'train':'study';
  persist(wasTab!=='home');
  if(!game.event&&!game.end)toast(game.result,2700);
  note(587,.03,.78);note(880,.018,.86,.12);
 }else toast(M.plan(game,person(),key,index)?.why||'暂时无法执行');
}
function dismiss(){
 if(lock)return;
 closeDialog();
 if(firstEntry)newDialog(true);else if(recovering)saveDialog();else if(game.end)endDialog();else if(game.event)eventDialog();
}
pop.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
pop.addEventListener('click',e=>{if(e.target===pop){
 const r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&autoplay){stopAuto();return;}
 if(!pop.open&&!autoplay&&tab==='home'&&/^[1-6]$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  chosen=M.keys[+e.key-1];render();
 }
});
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-act]');
 if(!el||!el.isConnected||el.disabled||pop.contains(el)!==pop.open)return;
 const parts=el.dataset.act.split(':'),[k,v,w,x]=parts,n=Number(v);
 if(autoplay&&k!=='sound'&&k!=='stop'){
   stopAuto(false);render();
   if(k==='advance'||k==='choose'){toast('托管已暂停');return;}
 }
 if(k!=='sound')note(660,.012,.18);
 switch(k){
 case 'display':{
   const house=Chronicle.homes[Chronicle.estate(game)];
   dialog('宅院与显示',`<p>当前为「${house}」。家产决定私宅大小，家银不足六十两时回到小院。亲自安排在任高官或当朝天子，可进入官邸或宫苑。</p>
    <div class="scroll-tools">${Object.entries(modes).map(([id,s])=>btn('showMode:'+id,s,displayMode===id?'solid':'light','aria-pressed="'+(displayMode===id)+'"')).join('')}</div>
    <p>标准保留四季飘落效果。减少动态保留完整小像，精简还会省去部分纹样。三种模式均可查看航程、战报和事件结果。</p><p class="muted">选项仅保存在本浏览器中，不影响日程和存档。</p>`,'display');break;
 }
 case 'showMode':if(Object.hasOwn(modes,v)){
   displayMode=v;try{localStorage.setItem(prefix+'display',v);}catch{toast('仅在本次打开期间有效');}
   closeDialog();render();
 }break;
 case 'atelier':Appearance.open(game,M.byId(game,n),{btn,dialog,persist,details,oldPortrait,mode:displayMode});break;
 case 'scroll':
   if(tab==='clan'&&clanSub==='tree')pedigree.bookmark(game);
   closeDialog();scrollView.open(game,v);changeTab('logs');break;
 case 'scrollBack':pedigree.back(game,n);break;
 case 'daily':document.querySelector('.sc-archive')?.scrollIntoView({block:'start'});break;
 case 'book':scrollView.click(game,v,w);break;
 case 'pc':Palace.click(game,parts,{btn,portrait,dialog,confirmDialog,closeDialog,persist,render,toast,meters});break;
 case 'effects':
  dialog('时局',game.mods.map(m=>`<div class="effect-card"><b>${m.name} · 余 ${m.until-game.t} 季</b><p>${m.desc||''}</p></div>`).join(''),'effects');break;
 case 'tree':
   if(v==='news'){tab='logs';filter='宗族';historyN=30;render(true);}
   else pedigree.handle(game,v,+w);
   break;
 case 'hold':{
   const p=M.byId(game,n);
   p.holdFamily=!p.holdFamily;save();details(p);break;
 }
 case 'house':{
   const i=Number(w);
   if(v==='open'){
    closeDialog();tab='clan';clanSub='houses';houseIndex=i;render(true);
    document.querySelector('.house-overview')?.scrollIntoView({block:'nearest'});break;
   }
   if(v==='choose'){
    dialog(Houses.defs[i].name+' · 择人',Houses.roster(game,i,{btn,portrait}),'steward');break;
   }
   const msg=Houses.handle(game,v,i,Number(x));
   const detailsOpen=pop.open&&v==='talk';
   if(pop.open)closeDialog();
   persist();
   if(detailsOpen)details(M.byId(game,i));
   if(msg)toast(msg);
   break;
 }
 case 'clanSub':{
   tab='clan';clanSub=['tree','houses','intrigue','legacy'].includes(v)?v:'tree';render(false);break;
 }
 case 'shopSub':{
   tab='shop';shopSub=['store','market','orders','sea','book'].includes(v)?v:'land';render(false);break;
 }
 case 'biz':{
   Market.click(game,parts,{btn,dialog,persist,closeDialog,confirmDialog,toast,render,change:page=>{tab='shop';shopSub=page;render(true);}});break;
 }
 case 'sea':{
   const msg=Sea.handle(game,v,w);
   persist();if(msg)toast(msg,3000);break;
 }
 case 'exam':{
   if(v==='open'){if(Exam.start(game,person()))examDialog();}
   else if(v==='quick'){Exam.cancel();closeDialog();act('office',0);}
   else if(v==='style'){if(Exam.pickStyle(game,w))examDialog();}
   else if(v==='classic'){if(Exam.answerClassic(Number(w)))examDialog();}
   else if(v==='essay'){if(Exam.answerEssay(game,Number(w))){persist();examDialog();}}
   else if(v==='done'){
    Exam.cancel();closeDialog();
   persist();
   }
   break;
 }
 case 'env':{
   if(['list','detail','news','plots'].includes(v)){
     closeDialog();tab='clan';clanSub='intrigue';Embassy.open(game,v,w);
     render(false);root.querySelector('.env-hero,.env-nav')?.scrollIntoView({block:'start'});break;
   }
   if(v==='break'&&x!=='yes'){
     confirmDialog('确认毁约',Diplomacy.penalty(game,w),'env:break:'+w+':yes','按约清算','close');break;
   }
   if(v==='marry'&&parts[5]!=='yes'){
     const r=Diplomacy.house(game,w),l=Diplomacy.member(r,parts[4]),p=M.byId(game,+x);
     confirmDialog('两姓婚书',p.name+'与'+r.title+l.name+'自愿结亲，婚后同入'+game.house+'氏族谱。双方好感 +12、信誉 +5。',el.dataset.act+':yes','落印成婚','close');break;
   }
   const msg=Diplomacy.handle(game,v,w,x,parts[4],x==='yes');
   Campaign.sync(game);
   closeDialog();persist();toast(msg,3000);break;
 }
 case 'world':{
   const msg=World.handle(game,v,w,x);
   if(msg==='__GOTO_CLAN_INTRIGUE__'){Embassy.open(game,'plots',w);tab='clan';clanSub='intrigue';render(true);break;}
   if(msg==='__GOTO_WORLD_MAP__'){tab='world';render(true);break;}
   persist();if(msg)toast(msg,3000);break;
 }
 case 'randEdit':{
   const tmp={seed:(Date.now()^Math.floor(Math.random()*1e9))>>>0};
   const snEl=$('#surnameInput'),gnEl=$('#givenName');
   if(snEl)snEl.value=M.randomSurname(tmp);
   if(gnEl)gnEl.value=M.randomGiven(tmp,n);
   break;
 }
 case 'randNew':{
   const tmp={seed:(Date.now()^Math.floor(Math.random()*1e9))>>>0};
   const snEl=$('#newSurname'),gnEl=$('#newGiven');
   if(snEl)snEl.value=M.randomSurname(tmp);
   if(gnEl)gnEl.value=M.randomGiven(tmp,Math.round(Math.random()));
   break;
 }
 case 'legacy':{const msg=Legacy.handle(game,v,w);persist();if(msg)toast(msg);break;}
 case 'contact':if(M.openOffice(game,n,+w))persist();break;
 case 'unit':if(M.setUnit(game,n))persist();break;
 case 'editor':startEditor(n);break;
 case 'editPage':if(bench.page!==v&&collectFields()){bench.page=v;editScreen();}break;
 case 'quick':tunePreset(v);break;
 case 'reviewEdit':reviewEdit();break;
 case 'backEdit':editScreen();break;
 case 'commitEdit':commitEdit();break;
 case 'undoEdit':undoEdit();break;
 case 'restoreEdit':loadGame(slots.editorUndo);break;
 case 'difficulty':difficultyDialog();break;
 case 'setLevel':{
   const level=readLevel();
   if(M.setDifficulty(game,level)){
    closeDialog();persist();toast('当前难度 · '+M.rule(game).name+(M.isReal(game)?'　每日手动推进':''));
   }
   break;
 }
 case 'heirs':heirs();break;
 case 'lineage':lineage();break;
 case 'appoint':if(M.royal(game,'heir',n)){closeDialog();persist();toast('已册立'+M.byId(game,n).name+'为皇储。');}break;
 case 'retire':confirmDialog('禅让皇位',M.ruler(game).name+'将退居太上皇，由'+M.byId(game,n).name+'即位。禅让后不能复位，家主人选保持不变。','abdicate:'+n,'确认禅让','close');break;
 case 'abdicate':if(M.royal(game,'abdicate',n)){closeDialog();persist();toast(M.ruler(game).name+'即位。');}break;
 case 'edict':if(M.decree(game,n)){persist();toast(game.logs[0].headline+' · '+game.logs[0].body);}break;
 case 'preview':preview();break;
 case 'desk':deskCommand(v,w);break;
 case 'edit':editPerson(M.byId(game,n));break;
 case 'identity':applyIdentity(M.byId(game,n));break;
 case 'festival':beats=null;festival();break;
 case 'memorize':beats=[];festival();break;
 case 'answer':answerFestival(n);break;
 case 'sound':music();break;
 case 'tab':changeTab(v);break;
 case 'close':dismiss();break;
 case 'help':if(firstEntry&&openType==='new')keepDraft();help();break;
 case 'details':details(M.byId(game,n));break;
 case 'select':choosePerson();break;
 case 'pref':{
   const p=M.byId(game,n);p.pref=+w;save();details(p);render();break;
 }
 case 'focus':if(Council.away(game,n)){toast('主将出征，归队后再安排。');break;}game.focus=n;chosen=game.route?'train':'study';closeDialog();tab='home';persist(true);break;
 case 'pass':confirmDialog('交接家业','确定把家主之位传给'+M.byId(game,n).name+'？家业交出后只可再传给下一代。原家主仍能接受安排，在位皇帝也不会因此退位。','inherit:'+n,'交接家业','details:'+n);break;
 case 'inherit':if(M.succession(game,n)){closeDialog();tab='home';persist(true);toast(person().name+'已接掌家业。');}break;
 case 'buy':case 'sell':if(M.deal(game,n,k==='sell')){persist();toast(game.logs[0].headline+'，'+game.logs[0].body);}break;
 case 'choose':{
   chosen=v;const plans=dayPlans(person());
   $('.schedule').outerHTML=schedule(plans);
   $('.desk-home').outerHTML=Desk.home(game,plans.report,deskUI);
   $('.profile .meters').outerHTML=meters(person(),plans.inc);
   if(plans.a.why)toast(plans.a.why);break;
 }
 case 'advance':{
   if(Date.now()-lastTouched<280)break;
   lastTouched=Date.now();
   runSchedule();break;
 }
 case 'marry':act('love',n);break;
 case 'filter':filter=v;historyN=30;render();break;
 case 'more':historyN+=30;render();break;
 case 'route':game.route=n;autoPrefs.mode=n?'military':'civil';persist();break;
 case 'prepare':{
   const lack=M.nextRank(game,person(),n).lack[0][0];chosen=lack==='健康'?'rest':lack==='家银'?'trade':['人缘','家声'].includes(lack)?'tour':n?'train':'study';
   changeTab('home');toast('已选「'+M.plan(game,person(),chosen).label+'」，确认后度过'+M.units[game.unit]+'。');break;
 }
 case 'try':act('office',n);break;
 case 'event':{
  if(game.event?.envoy==='rain'&&n===2&&w!=='yes'){
    confirmDialog('转卖春茶',Diplomacy.penalty(game,'r1',true),'event:2:yes','确认转卖','close');break;
  }
  const mystery=game.event?.specId?.startsWith('mystery_');
  if(M.resolve(game,n)){
    const result=mystery?game.logs.find(l=>l.headline.includes('失窃案')||l.headline.includes('毒茶疑案')):null;
    closeDialog();persist();
    if(result)dialog('案情揭晓','<p>'+result.body+'</p>'+btn('close','继续','solid block'),'verdict');
    else if(!game.event)toast(game.result);
  }
  break;
 }
 case 'endless':Council.continueGame(game);closeDialog();persist();toast('已进入无尽模式，可继续培养后代。');break;
 case 'auto':autoDialog();break;
 case 'option':autoPrefs[v]=v==='mode'?w:+w;autoDialog();break;
 case 'begin':if(M.isReal(game))break;closeDialog();autoplay={...autoPrefs,left:autoPrefs.length*90||-1};tick();break;
 case 'stop':stopAuto();break;
 case 'save':if(firstEntry&&openType==='new')keepDraft();saveDialog();break;
 case 'opening':openingDialog();break;
 case 'archive':closeDialog();changeTab('logs');break;
 case 'openingGo':{
   const dest=game.scenarioId;closeDialog();
   shopSub=({longqing:'book',wanli:'market',chongzhen:'store'})[dest]||'land';
   changeTab(dest==='hongzhi'?'office':dest==='jiajing'?'world':'shop');break;
 }
 case 'new':newDialog();break;
 case 'era':draft.id=v;drawEra();break;
 case 'amend':newDialog(true);break;
 case 'found':{
   const d=draft;
   if(d)loadGame({...valid(M.create(Date.now(),d.sex,d.sn,d.level,d.gn,d.id,d.story)),found:true});break;
 }
 case 'start':{
   const sn=($('#newSurname')?.value||'').trim(),gn=($('#newGiven')?.value||'').trim();
   if(sn&&!M.validSurname(sn)){const note=$('#newNameNote');if(note){note.textContent='姓氏请填写 1 至 2 个汉字，或留空随机。';note.className='minus';}break;}
   if(gn&&!M.validGiven(gn)){const note=$('#newNameNote');if(note){note.textContent='名字请填写 1 至 3 个汉字，或留空随机。';note.className='minus';}break;}
   reviewStart(sn,gn,n);break;
 }
 case 'write':{
   const s=slots[n];
   if(s.kind==='empty')writeManual(n);
   else confirmDialog('覆盖存档','会替换第'+M.chinese(n)+'个手动存档（'+slotStatus[s.kind]+'）。'+(s.game?when(s.game):'建议先下载原文。'),'overwrite:'+n,'确认存入');
   break;
 }
 case 'overwrite':writeManual(n);break;
 case 'read':confirmDialog('读取存档','将读取第'+M.chinese(n)+'个手动存档。'+replacementNote(),'load:'+n,'确认读取');break;
 case 'load':loadGame(slots[n]);break;
 case 'previous':confirmDialog('恢复旧进度','将读取更新前原档，并按新规则整理帝系。'+replacementNote(),'restore','确认恢复');break;
 case 'restore':loadGame(slots.previous);break;
 case 'readAuto':confirmDialog('切到本机进度','当前未保存的进度会丢失，建议先导出备份。','confirmAuto','确认切换');break;
 case 'confirmAuto':loadGame(slots.auto);break;
 case 'openOnce':openOnce();break;
 case 'returnGame':confirmDialog('返回原局','将放弃仅本次打开的进度。需要留存时，请先导出备份。','confirmReturn','返回原局');break;
 case 'confirmReturn':if(returnGame)activate(returnGame);break;
 case 'raw':exportSlot(slots[v]);break;
 case 'export':if(recovering)exportSlot(autoBase);else download(JSON.stringify(game),game.house+'氏_'+Scenarios.get(game.scenarioId).name+'_'+M.date(game)[2]+'年_'+when(game).replace(' · ',''));break;
 case 'import':$('#import').click();break;
 case 'acceptImport':loadGame(imported);imported=null;break;
 }
});
autoBase=get('auto');
recovering=['version','broken'].includes(autoBase.kind);
firstEntry=['empty','denied'].includes(autoBase.kind);
game=autoBase.game??M.create();
autoPrefs.mode=game.route?'military':'civil';
if(recovering){initExtensions(game);render();saveDialog();}
else if(firstEntry){initExtensions(game);render();newDialog();}
else persist();
})();
