/* 山河家谱 · 主谱只存无法由既有凭据重建的节点。编号不随更名、排序或纪事滚动而变。 */
globalThis.Chronicle=(M=>{
 'use strict';
 const {byId,stamp}=M;
 const kinds={head:'传承',wed:'婚配',kin:'宗族',death:'宗族',office:'仕途',room:'家业',war:'军报',rename:'宗族',rain:'茶约',voyage:'海贸'};
 function init(g,fresh=false){
   if(g.scrollBook===undefined)g.scrollBook={version:1,prior:fresh?null:stamp(g),entries:[]};
 }
 function add(g,kind,ids,title,body){
   init(g);
   const a=g.scrollBook.entries;
   a.push({no:a.length+1,kind,day:stamp(g),ids:[...new Set(ids)],title,body});
 }
 // 每条航路只留一笔返港凭据。日常航次仍入船队的滚动账簿。
 function landfall(g,v,route,cargo,net){
   init(g);
   const book=g.scrollBook,title=route.name+' · 返港存记';
   if(book.entries.some(e=>e.kind==='voyage'&&e.title===title))return;
   const ids=[g.head];if(v.officer&&byId(g,v.officer))ids.push(v.officer);
   const line=String(v.shipName).slice(0,40)+'运送'+cargo.name+'，往返 '+(stamp(g)-v.startDay)+' 天。'+
     (v.officer?'主将'+current(g,v.officer)+'随船。':'')+(v.loss?'货损 '+v.loss+' 箱。':'')+
     (v.estimatedCost?'按估算货本，':'')+coins(net)+'。';
   add(g,'voyage',ids,title,line);
 }
 function valid(g){
   const s=g.scrollBook,n=Number.isSafeInteger,day=d=>n(d)&&d>=0&&d<=stamp(g);
   const line=t=>typeof t==='string'&&t.length<=680&&!/[<>&]/.test(t);
   const ref=id=>n(id)&&id>0&&!!byId(g,id);
   return !!s&&s.version===1&&(s.prior===null||day(s.prior))&&Array.isArray(s.entries)&&
     s.entries.every((x,i)=>x&&x.no===i+1&&Object.hasOwn(kinds,x.kind)&&day(x.day)&&
       x.day>=(i?s.entries[i-1].day:s.prior||0)&&line(x.title)&&line(x.body)&&
       Array.isArray(x.ids)&&x.ids.length>=1&&x.ids.length<=3&&x.ids.every(ref))&&
     (g.historyLog||[]).every(r=>r.who==null||ref(r.who));
 }
 const current=(g,id)=>byId(g,id)?.name||'旧谱未载';
 const date=(g,d)=>Number.isSafeInteger(d)&&d>=0&&d<=stamp(g)?
   ((g.startYear+Math.floor(d/360))+'年'+(Math.floor(d/30)%12+1)+'月'+(d%30+1)+'日'):'旧谱未载';
 const coins=n=>n>0?'净得 '+n+' 两':n<0?'净损 '+(-n)+' 两':'收支相抵';
 function tea(g){
   const t=g.diplomacy?.tea;
   if(!t)return [];
   const out=[],name=id=>current(g,id);
   const row=(day,id,title,body)=>out.push({day,id,title,body});
   if(t.state==='declined'){
     row(t.start,t.signer,'婉辞春茶',name(t.signer)+'婉拒了姑苏的春茶订单，未动用家银。');
     return out;
   }
   row(t.start,t.signer,'两家签约',name(t.signer)+'与姑苏的'+t.partner+'签约，付备货银 30 两，原定九十天交割。');
   // 主动解约会更新原契的最后裁决，另存的雨损记录仍须可见。
   const rain=g.scrollBook.entries.find(e=>e.kind==='rain');
   const decision=rain?.body||(t.decision==='撤单'?null:t.decision);
   if(decision){
     const id=rain?.ids[0]||t.decider;
     row(rain?.day??t.decided,id,'雨损裁决',name(id)+'选择'+decision+'。'+({补货:'添银 12 两，按原期送茶。',延期:'不补货，宽限三十天。',转售:'另寻买主，茶约就此中断。'}[decision]||''));
   }else if(t.state==='broken'&&t.paid===42)row(null,0,'雨损裁决','已付补茶银，裁决人和日期旧谱未载。');
   if(t.end!=null)row(t.end,t.settler,t.state==='kept'?'如期交割':'茶约中止',
     name(t.settler)+(t.decision==='撤单'?'撤单。':'经手。')+'共付 '+t.paid+' 两，收回 '+t.received+' 两，'+coins(t.net)+'。');
   if(t.reply){
     const r=t.reply;
     row(r.day,r.who,'后代回信',name(r.who)+'回覆「'+r.text+'」。'+(r.money?'另'+(r.money>0?'收 ':'付 ')+Math.abs(r.money)+' 两。':'未动家银。'));
   }
   return out;
 }
 function rows(g){
   const list=[],name=id=>current(g,id);
   const append=(key,day,ids,label,title,body,steps)=>list.push({key,day,ids:[...new Set(ids.filter(id=>byId(g,id)))],label,title,body,steps});
   for(const e of g.scrollBook.entries)if(e.kind!=='rain')append('n'+e.no,e.day,e.ids,kinds[e.kind],e.title,e.body);
   for(const [i,e] of (g.opening?.notes||[]).entries())append('s'+i,e.day,[e.id],'立户',e.title,e.body);
   for(const e of g.historyLog||[])append('h'+e.id,e.day,[e.who],e.changed?'改写':'亲历',e.title,e.label+(e.who?'':' · 经手人旧谱未载'));
   for(const [i,e] of (g.court?.history||[]).entries()){
     const prev=g.court.history[i-1];
     append('k'+i,e.since,[e.id,prev?.id],'帝系',name(e.id)+'即位',e.reason+'。'+(prev?'前任为'+name(prev.id)+'。':'')+(e.until!=null?'在位至'+date(g,e.until)+'。':'今上在位。'));
   }
   const steps=tea(g),t=g.diplomacy?.tea;
   if(steps.length)append('tea',steps.at(-1).day,steps.map(x=>x.id),'契书','一纸茶约',
     (t.state==='declined'?'婉拒春茶':t.end!=null?(t.state==='kept'?'交割':'中止')+' · '+coins(t.net)+(t.reply?' · 已回信':' · 待后代回信'):'备茶中 · 距交期 '+Math.max(0,t.due-stamp(g))+' 天'),steps);
   const c=g.housebook?.pledge;
   if(c)append('food',(c.replyAt??c.at??(c.due-2))*90,[c.signer,c.head,c.reader],'契书','闽地粮约',Houses.pledgeStory(g));
   // 旧谱只取已知的季、日和亲缘，不把收养日或认亲日猜作生日。
   const recorded=new Set(g.scrollBook.entries.filter(x=>x.kind==='death'||x.kind==='kin').map(x=>x.kind+x.ids[0]));
   if(g.scrollBook.prior!=null)for(const p of g.people){
     const end=g.scrollBook.prior,d=p.born*90+(p.bornDay||0);
     if(!recorded.has('kin'+p.id)&&p.kin&&p.parents.length&&!p.adopt&&!p.bastard&&d>=0&&d<=end)append('b'+p.id,d,[p.id,...p.parents],'旧谱',p.name+'出生','双亲记有'+p.parents.map(name).join('、')+'。其余旧谱未载。');
     if(!recorded.has('death'+p.id)&&p.death!=null&&p.death*90<=end)append('d'+p.id,p.death*90,[p.id],'旧谱',p.name+'辞世','本季辞世，确日旧谱未载。');
   }
   return list.sort((a,b)=>b.day-a.day);
 }
 function filter(g,list,who,year){
   return list.filter(x=>(!who||x.ids.includes(who))&&(!year||(x.steps||[x]).some(r=>r.day!=null&&g.startYear+Math.floor(r.day/360)===year)));
 }
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function estate(g){
   const p=M.current(g),land=g.property.reduce((x,y)=>x+y,0),silver=M.cash(g);
   if(g.court?.ruler===p.id)return 4;
   if(!p.retired&&!p.formerChief&&Math.max(...p.rank)>=4)return 3;
   if(silver<60||!land&&silver<360)return 0;
   if(silver>=900||land>=5||g.housebook?.rooms.every(Boolean))return 2;
   return silver>=360||land>=2?1:0;
 }
 const homes=['小院','宅邸','世家府','官邸','宫苑'];
 function plaques(g,btn,mode){
   const rank=estate(g);
   return `<div class="wrap estate-row"><div class="estate-doors">${btn('display','<b>'+homes[rank]+'</b><small>'+({standard:'画境',lite:'精简',reduced:'静景'})[mode]+' ▾</small>','estate-title','aria-label="家宅景别与显示选项"')}
     ${Houses.defs.map((def,i)=>{
       const r=g.housebook.rooms[i],note=!r?'未开设':!r.lead?'待授印':'房银 '+(r.capital>=10000?(r.capital/10000).toFixed(1)+'万':r.capital.toLocaleString('zh-CN'))+' 两';
       return btn('house:open:'+i,'<i>'+def.mark+'</i><span>'+def.name+'<small>'+note+'</small></span>','estate-door'+(r?' active':''),'title="查看'+def.name+'账簿"');
     }).join('')}</div></div>`;
 }

 function viewer({btn,portrait,dialog,closeDialog,render,toast,oldPortrait}){
   const views=new WeakMap();
   function state(g){
     if(!views.has(g))views.set(g,{who:0,year:0,count:8,picked:new Set(),tea:false});
     return views.get(g);
   }
   function open(g,id){
     Object.assign(state(g),{who:Number(id)||0,year:0,count:8,tea:id==='tea'});
   }
   function panel(g){
     const v=state(g),all=rows(g),list=filter(g,all,v.who,v.year);
     const option=(id,name,value)=>`<option value="${id}"${id===value?' selected':''}>${escape(name)}</option>`;
     const people=g.people.map(p=>option(p.id,p.name+' · 第'+M.chinese(p.gen)+'代 · '+p.id,v.who)).join('');
     const years=new Set(all.flatMap(x=>(x.steps||[x]).filter(r=>r.day!=null).map(r=>g.startYear+Math.floor(r.day/360))));
     const who=v.who&&byId(g,v.who);
     const convert=x=>`<article class="bk-item"><label class="bk-tick" title="收入纪念页"><input type="checkbox" data-bk="${x.key}" aria-label="收录${escape(x.title)}" ${v.picked.has(x.key)?'checked':''}></label>
       <div><small>${date(g,x.day)}　·　${x.label}</small>
       ${x.steps?btn('book:tea','一纸茶约　›','bk-tea'):'<h4>'+escape(x.title)+'</h4>'}
       <p>${escape(x.body)}</p>
       <div class="bk-kin">${x.ids.map(id=>btn('details:'+id,portrait(byId(g,id))+current(g,id),'plainLink')).join('')}</div></div></article>`;
     return `<section class="bk" aria-label="家史长卷"><div class="bk-head"><h3>家史长卷</h3><span class="bk-nav">${btn('daily','史册与纪事 ↓','plainLink')}
       ${btn('scrollBack:'+(v.who||g.head),who?'返回族谱':'查看族谱','plainLink')}</span></div>
       <div class="bk-filters"><select id="bk-who" aria-label="按人物筛选"><option value="0">全族 · ${g.people.length} 人</option>${people}</select>
         <select id="bk-year" aria-label="按年份筛选"><option value="0">历年</option>${[...years].sort((a,b)=>b-a).map(y=>option(y,y+' 年',v.year)).join('')}</select></div>
       <div class="bk-lead">
         ${who?btn('details:'+who.id,portrait(who)+'<span>'+who.name+' · 谱号 '+who.id+'</span>','bk-selected'):''}
         <span>共 ${list.length} 记</span>${who||v.year?btn('book:reset','清除筛选','plainLink'):''}
         ${btn('book:tea','一纸茶约 ›','plainLink')}</div>
       ${g.scrollBook.prior!=null?'<small>旧谱未载的往事留白。自 '+date(g,g.scrollBook.prior)+' 起续修。</small>':''}
       <div class="bk-actions">${btn('book:pick','选中本页','plainLink') }${btn('book:clear','清空','plainLink')}
         ${btn('book:export','纪念页 · '+v.picked.size,'solid','id="bk-export"')}</div>
       <div class="bk-list">${list.slice(0,v.count).map(convert).join('')||'<p>此处尚无记载。可切换人物、年份或查看下方纪事。</p>'}</div>
       ${v.count<list.length?btn('book:more','再展十二记','light block'):''}
     </section>`;
   }
   function attach(g){
     const v=state(g),wrap=document.querySelector('.bk');
     if(!wrap)return;
     wrap.addEventListener('change',e=>{
       const el=e.target,key=el.dataset.bk;
       if(key){
         if(el.checked)v.picked.add(key);else v.picked.delete(key);
         wrap.querySelector('#bk-export').textContent='纪念页 · '+v.picked.size;
       }else if(el.id==='bk-who'||el.id==='bk-year'){
         v[el.id.slice(3)]=Number(el.value);v.count=8;render();document.getElementById(el.id)?.focus({preventScroll:true});
       }
     });
     if(v.tea){v.tea=false;contract(g);}
   }
   function contract(g){
     const steps=tea(g),t=g.diplomacy?.tea;
     const body=steps.map(x=>`<article><small>${date(g,x.day)}</small><h4>${x.title}</h4><p>${escape(x.body)}</p>
       ${x.id?btn('details:'+x.id,'查看'+current(g,x.id)+' ›','plainLink'):''}</article>`).join('');
     dialog('一纸茶约',`<div class="bk-contract">${body||'<p>买入一间茶庄，或经营清溪商号满一季。继续安排日程，就能收到姑苏的春茶订单。</p>'}</div>
       ${t&&t.state!=='declined'&&!t.reply?'<p>'+escape(rows(g).find(r=>r.key==='tea').body)+'</p>':''}
       <div class="scroll-tools">${t?btn('book:saveTea',state(g).picked.has('tea')?'移出纪念页':'收入纪念页','light'):''}${btn('close','合卷','solid')}</div>`,'tea');
   }
   function click(g,op){
     const v=state(g);
     if(op==='tea')return contract(g);
     if(op==='more')v.count+=12;
     if(op==='reset')open(g,0);
     if(op==='pick')filter(g,rows(g),v.who,v.year).slice(0,v.count).forEach(x=>v.picked.add(x.key));
     if(op==='clear')v.picked.clear();
     if(op==='saveTea'){if(v.picked.has('tea'))v.picked.delete('tea');else v.picked.add('tea');closeDialog();}
     if(op==='export'){
       const selected=rows(g).filter(x=>v.picked.has(x.key));
       if(!selected.length)return toast('先勾选想留下的家史，或点「选中本页」。');
       const ids=[...new Set(selected.flatMap(x=>x.ids))];
       dialog('制作纪念页',`<p>将导出勾选的 ${selected.length} 条家史，含下列条目的完整文字和姓名。茶约会附上全部已发生的往来。</p>
         <details><summary>核对收录内容</summary>${selected.map(x=>'<p>'+date(g,x.day)+' · '+escape(x.title)+'</p>').join('')}</details>
         <h4>随页附上的小像</h4><div class="bk-picks">${ids.map(id=>`<label><input type="checkbox" name="includeFace" value="${id}">${portrait(byId(g,id))}${current(g,id)} · ${id}</label>`).join('')}</div>
         <p class="muted">可只留文字。离线纪念页无法用于读档。</p>${btn('book:download','下载纪念页','solid block','id="bk-download"')}`,'souvenir');
       return;
     }
     if(op==='download'){
       const ids=[...document.querySelectorAll('[name="includeFace"]:checked')].map(x=>+x.value);
       const button=document.querySelector('#bk-download');button.disabled=true;
       souvenir(g,v.picked,ids,p=>Appearance.exportPortrait(g,p,oldPortrait,'standard')).then(html=>{
         if(!button.isConnected)return;
         const link=document.createElement('a'),url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
         link.download='山河家谱_纪念页.html';link.href=url;document.body.append(link);link.click();link.remove();
         setTimeout(()=>URL.revokeObjectURL(url),5000);closeDialog();toast('纪念页已生成。');
       }).catch(()=>{button.disabled=false;toast('小像读取失败，请重试或只导出文字。');});
       return;
     }
     render();
   }
   return {panel,attach,click,open};
 }

 // 纪念页由白名单重建。只允许选中节点的可见文字与其相关人物的小像。
 async function souvenir(g,picked,ids,draw=p=>Appearance.svg(g,p,'standard')){
   const list=rows(g).filter(x=>picked.has(x.key)).reverse();
   const allowed=new Set(list.flatMap(x=>x.ids));
   const faces=[];
   for(const id of new Set(ids))if(allowed.has(id)){
     const p=byId(g,id);
     faces.push(`<figure>${await draw(p)}<figcaption>${escape(p.name)}</figcaption></figure>`);
   }
   const clean=s=>escape(String(s).replace(/(?:file:|[A-Za-z]:[\\/]|\\\\|\/(?:Users|home|mnt|tmp)\/)[^\n。]*/gi,'〔略〕'));
   const pages=list.map(x=>`<article><time>${date(g,x.day)} · ${x.label}</time>
     <h2>${clean(x.title)}</h2><p>${clean(x.body)}</p>
     ${(x.steps||[]).map(r=>`<p><b>${date(g,r.day)}　${r.title}</b><br>${clean(r.body)}</p>`).join('')}</article>`);
   return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
     <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
     <title>山河家谱 · 纪念页</title><style>
     body{margin:0 auto;padding:5% 7%;max-width:710px;background:#f8f3e5;color:#263f37;font:17px/1.9 KaiTi,serif}h1{letter-spacing:.2em;border-bottom:3px double #987548}h1:after{content:"家藏";font-size:16px;border:2px solid;padding:3px;color:#a53421}
     section{display:flex;gap:12px;flex-wrap:wrap}figure{width:100px;text-align:center;margin:0}figure svg,figure img{width:100%;height:124px;object-fit:contain}article{break-inside:avoid;border-left:1px solid #bd9f67;margin:26px 0;padding:0 18px}time{color:#933c2b}h2,p{margin:4px 0}p{overflow-wrap:anywhere}b{color:#256056}
     </style></head><body><h1>山河家谱</h1><section>${faces.join('')}</section>${pages.join('')}</body></html>`;
 }
 return {init,valid,add,landfall,tea,rows,filter,estate,homes,plaques,viewer,souvenir};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Chronicle;
