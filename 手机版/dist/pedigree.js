/* 族谱的房、婚配、连线全部从人物关系推导。视图状态不写入游戏存档。 */
const Pedigree=(()=>{
 'use strict';
 const W=88,H=106,CY=35,GAP=26,STEP=W+GAP,ROW=168;
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const born=p=>p.born*90+(p.bornDay||0);
 const byBirth=(a,b)=>born(a)-born(b)||a.id-b.id;
 function family(g){
   const ids=new Map(g.people.map(p=>[p.id,p]));
   const links=new Map(g.people.map(p=>[p.id,new Set()]));
   function marry(a,b){
     if(a&&b&&a!==b&&ids.has(a)&&ids.has(b)&&ids.get(a).gen===ids.get(b).gen){
       links.get(a).add(b);links.get(b).add(a);
     }
   }
   for(const p of g.people){marry(p.id,p.mate);marry(...p.parents);}
   const families=[],of=new Map();
   // 丧偶再婚在同一代按婚配顺序排成链。旧配偶仍连接自己的子女。
   for(const p of g.people){
     if(of.has(p.id))continue;
     const group={id:p.id,gen:p.gen,members:[],kids:[],parent:null,couple:[],count:0,living:0};
     const queue=[p.id];of.set(p.id,group);
     for(const id of queue)for(const other of links.get(id))if(!of.has(other)){
       of.set(other,group);queue.push(other);
     }
     const todo=new Set(queue);
     let id=queue.find(n=>links.get(n).size<=1)??p.id;
     while(todo.size){
       group.members.push(ids.get(id));todo.delete(id);
       id=[...links.get(id)].find(n=>todo.has(n))??todo.values().next().value;
     }
     group.anchor=group.members.find(q=>q.parents.length)||group.members.find(q=>q.kin)||p;
     group.count=group.members.length;
     group.living=group.members.filter(q=>q.death==null).length;
     group.width=group.count*STEP-GAP;
     families.push(group);
   }
   const roots=[];
   for(const a of families){
     const couple=a.anchor.parents,up=of.get(couple[0]);
     if(up&&up.gen<a.gen){
       a.parent=up;a.couple=couple.filter(id=>of.get(id)===up);
       a.port=a.couple.reduce((sum,id)=>sum+up.members.findIndex(p=>p.id===id),0)/a.couple.length;
       up.kids.push(a);
     }else roots.push(a);
   }
   families.sort((a,b)=>a.gen-b.gen||byBirth(a.anchor,b.anchor));
   for(const a of families){
     const regular=a.kids.filter(c=>!c.anchor.bastard).sort((b,c)=>byBirth(b.anchor,c.anchor));
     regular.forEach((child,i)=>{child.order=regular.length>1?i+1:0;});
     a.kids.sort((b,c)=>b.port-c.port||byBirth(b.anchor,c.anchor));
     a.branch=a.order||!a.parent?a:a.parent.branch;
   }
   for(let i=families.length-1;i>=0;i--){
     const a=families[i];
     if(a.parent){a.parent.count+=a.count;a.parent.living+=a.living;}
   }
   const path=new Set();
   for(let a=of.get(g.head);a;a=a.parent)path.add(a);
   return {ids,families,roots,of,path,links};
 }
 const branchName=(a,M)=>a.anchor.bastard?'暗脉':a.order===1?'长房':a.order?M.chinese(a.order)+'房':a.anchor.branch?'旁支':'始祖';
 const slot=(a,i)=>a.x-(a.members.length-1)*STEP/2+i*STEP;
 const at=(a,p)=>slot(a,a.members.indexOf(p));
 // 每房先从下往上计算占宽，然后逐代放置。子代总宽不会侵入相邻的房。
 function layout(model,view){
   const pivot=model.of.get(view.target);
   let roots=model.roots,near=null;
   if(view.scope==='branch')roots=[pivot];
   if(view.scope==='near'){
     const parent=pivot.parent,grand=parent?.parent;
     roots=[grand||parent||pivot];
     near=new Set([...roots,parent,pivot,...(parent?.kids||[]),...pivot.kids,...pivot.kids.flatMap(a=>a.kids)]);
   }
   const nodes=roots.slice();
   for(const a of nodes){
     a.visible=view.folded.has(a.id)?[]:a.kids.filter(c=>!near||near.has(c));
     for(const child of a.visible)nodes.push(child);
   }
   const first=Math.min(...roots.map(a=>a.gen)),last=Math.max(...nodes.map(a=>a.gen));
   const width=arr=>arr.reduce((sum,n)=>sum+n.span+24,0)-(arr.length?24:0);
   for(let i=nodes.length-1;i>=0;i--){
     const a=nodes[i];
     a.below=width(a.visible);
     a.span=Math.max(a.width,a.below);
   }
   function place(arr,start){
     for(const a of arr){
       a.x=start+a.span/2;
       a.y=24+(a.gen-first)*ROW;
       start+=a.span+24;
     }
   }
   place(roots,0);
   for(const a of nodes)place(a.visible,a.x-a.below/2);
   const lines=[];
   for(const a of nodes)for(const child of a.visible){
     const x=slot(a,child.port),y=a.y+(child.couple.length>1?CY:H);
     const dest=at(child,child.anchor),top=child.y;
     const joint=a.y+H+28;
     // 先从父母之间的婚配结向下，再连到两人共有的孩子。继亲不占亲生父母的端口。
     const same=a.visible.filter(b=>b.port===child.port);
     // 再婚时各段婚配分开分叉，避免两道水平线重叠在一起。
     const junction=clamp(x,at(same[0],same[0].anchor),at(same.at(-1),same.at(-1).anchor));
     const firstLeg=same.length===a.visible.length?`V${joint}`:`V${a.y+H+4} L${junction},${joint}`;
     const d=`M${x},${y} ${firstLeg} H${dest} V${top}`;
     lines.push({a,child,x,y,d,dest,top,main:model.path.has(child),adopt:!!child.anchor.adopt});
   }
   return {nodes,lines,width:width(roots),height:(last-first)*ROW+H+58,first,last,roots};
 }
 function create({M,btn,icon,portrait,member,dialog,close,change,persist,toast}){
   const views=new WeakMap();
   let view,model,plan,canvas,scroll,viewWidth;
   const tools=(kind,label,cls='',attrs='')=>btn('tree:'+kind,label,cls,attrs);
   const mark=(p,g)=>p.id===g.head?'家主':p.id===g.court?.ruler?'帝':p.id===g.court?.heir?'储':p.retired&&p.death==null?'太上':p.bastard?'暗':p.origin?'姻':p.adopt?'养':p.branch?'旁':'';
   function prepare(g){
     view=views.get(g);
     if(!view){
       view={mode:'tree',target:g.head,scope:g.people.length>28?'near':'all',folded:new Set(),scale:0,head:g.head,stamp:M.stamp(g)};
       views.set(g,view);
     }
     if(view.head!==g.head||view.stamp!==M.stamp(g)){
       if(view.head!==g.head){view.target=g.head;view.scope=g.people.length>28?'near':'all';view.folded.clear();}
       view.head=g.head;view.stamp=M.stamp(g);view.center=true;
     }
     model=family(g);
     return view;
   }
   function nodeCard(g,a,p){
     const live=p.death==null,role=mark(p,g),name=p.name;
     const state=live?M.age(g,p)+'岁':'故·'+M.age(g,p)+'岁';
     const relation=M.relation(g,p);
     const who=role||relation;
     const topGene=(p.genes||[])[0];
     const geneInfo=topGene?M.geneInfo(topGene):null;
     const css=(p.id===g.head?' ft-head':'')+(p.id===g.focus&&live?' ft-focus':'')+(p.id===view.target?' ft-picked':'')+(live?'':' ft-past')+(p.bastard?' ft-bastard':'');
     const badge=role?`<i class="ft-badge">${role}</i>`:'';
     const geneDot=geneInfo?`<i class="ft-gene-dot tier-${geneInfo.tier}" title="血脉：${geneInfo.name}"></i>`:'';
     const tip=`${name} · ${M.title(g,p)} · ${who}${geneInfo?' · 血脉「'+geneInfo.name+'」':''}（点击查看详情）`;
     const body=`<span class="ft-avatar-wrap"><span class="ft-avatar">${portrait(p)}</span>${badge}${geneDot}${typeof Houses!=='undefined'?Houses.seal(g,p):''}</span><strong>${name}${icon(p.sex?'female':'male',12)}</strong><small>${state}·${relation}</small>`;
     return `<div class="ft-node${css}" data-person="${p.id}" style="left:${at(a,p)-W/2}px;top:${a.y}px">${btn('details:'+p.id,body,'ft-circle-btn',`title="${tip}" aria-label="${tip}"`)}</div>`;
   }
   function familyNode(g,a){
     const memberCards=a.members.map(p=>nodeCard(g,a,p)).join('');
     const unions=a.members.slice(1).map((p,i)=>{
       const q=a.members[i];
       if(!model.links.get(q.id).has(p.id))return '';
       const former=p.death!=null||q.death!=null;
       return `<span class="ft-marriage${former?' ft-former':''}" style="left:${slot(a,i+.5)}px;top:${a.y+CY}px" title="${q.name}与${p.name}的婚配"><i></i></span>`;
     }).join('');
     const visible=a.visible.length>0,collapsed=view.folded.has(a.id);
     const options=visible||collapsed?'fold:':'branch:';
     const count=a.count-a.members.length;
     const fold=a.kids.length?tools(options+a.id,visible?'−':('＋'+count),'ft-fold',`style="left:${a.x}px;top:${a.y+H+1}px" aria-expanded="${visible}" aria-label="${visible?'收起':'展开'}${a.anchor.name}一支，共${count}人"`):'';
     const label=a.order||a.anchor.branch||a.anchor.bastard?`<span class="ft-order" style="left:${at(a,a.anchor)}px;top:${a.y-20}px">${branchName(a,M)}</span>`:'';
     return memberCards+unions+fold+label;
   }
   function drawing(g){
     plan=layout(model,view);
     const {nodes,lines,width,height,first,last}=plan;
     const paths=lines.slice().sort((a,b)=>Number(a.main)-Number(b.main)).map(l=>`<path class="${l.main?'ft-direct ':''}${l.adopt?'ft-adopt':''}" data-parents="${l.child.couple.join('-')}" data-child="${l.child.anchor.id}" d="${l.d}"/>`).join('');
     const pins=Array.from({length:last-first+1},(_,i)=>`<span data-row="${i}">${M.chinese(first+i)}代</span>`).join('');
     return `<div class="ft-frame">
      <div class="ft-scroll" tabindex="0" aria-label="家族关系树，可上下左右滑动">
       <div class="ft-extent"><div class="ft-canvas" style="width:${width}px;height:${height}px">
        <svg class="ft-links" width="${width}" height="${height}" aria-hidden="true">${paths}</svg>
        ${nodes.map(a=>familyNode(g,a)).join('')}
       </div></div>
      </div>
      <div class="ft-pins" aria-hidden="true">${pins}</div>
     </div>`;
   }
   function list(g){
     const groups=new Map();
     for(const p of g.people){
       if(!groups.has(p.gen))groups.set(p.gen,[]);
       groups.get(p.gen).push(p);
     }
     return [...groups].sort((a,b)=>b[0]-a[0]).map(([n,people])=>`<h3 class="divider">第${M.chinese(n)}代 · ${people.length} 人</h3><div class="cards">${people.map(p=>member(p,true)).join('')}</div>`).join('');
   }
   function panel(g){
     prepare(g);
     const v=view,tree=v.mode==='tree',person=model.ids.get(v.target);
     const sub=v.scope==='branch',near=v.scope==='near',enabled=g.kinAuto!==false;
     const gens=new Set(g.people.map(p=>p.gen)).size;
     const nav=`<div class="ft-top">
       <div class="ft-modes">${tools('tree',icon('clan',17)+'世系树',tree?'on':'',`aria-pressed="${tree}"`)}${tools('list',icon('logs',17)+'按代查看',tree?'':'on',`aria-pressed="${!tree}"`)}</div>
       ${tools('settings',`<i class="ft-lamp ${enabled?'lit':''}"></i>自主婚育 · ${enabled?'开':'关'}`,'ft-config')}
     </div>`;
     const stats=`<div class="ft-stats"><span>家主 <b>${model.ids.get(g.head).name}</b></span><span>共 <b>${gens}</b> 代</span><span>在世 <b>${M.alive(g).length}</b> 人</span><span>入谱 <b>${g.people.length}</b> 人</span></div>`;
     const bar=`<div class="ft-bar">
       ${tools('search',icon('search',16)+'查找','ft-search','title="按姓名或分支查找"')}
       ${tools('head',icon('pin',15)+'家主','ft-home')}
       ${tools(near||sub?'all':'near',near||sub?'看全族':'看近亲','ft-scope')}
       <span class="ft-fill"></span>
       <div class="ft-zoom">${tools('out','−','','aria-label="缩小族谱"')}${tools('fit','适应','ft-pct','aria-label="适应窗口或还原缩放" title="适应窗口或还原缩放"')}${tools('in','＋','','aria-label="放大族谱"')}</div>
       ${tools('wide',icon(v.wide?'contract':'expand',17),'ft-wide-button',`title="${v.wide?'退出全屏':'全屏看谱'}" aria-label="${v.wide?'退出全屏':'全屏看谱'}"`)}
     </div>`;
     const context=sub?`<div class="ft-context">${person.name}一支 · 含婚配共 ${model.of.get(person.id).count} 人${tools('search','切换分支','plainLink')}</div>`:near?`<div class="ft-context">${person.name}的近亲 · 上下两代及手足${tools('branch:'+v.target,'只看此支','plainLink')}</div>`:'';
     const legend=`<div class="ft-key"><span><i></i>家主一脉</span><span><i></i>婚配</span><span><i></i>养亲</span><span>灰像已故</span></div>`;
     const hint=g.people.length===1?'先到家宅选择「寻觅良缘」。成婚后，配偶与子女会在这里入谱。':'点击圆形头像即可查看人物详情与亲自安排。拖动查看各代，点连线处的加减号收展后人。';
     const main=tree?`${bar}${context}${drawing(g)}${legend}<div class="ft-tip">${hint}</div>`:tools('search',icon('search',18)+'查找族人或分支','ft-list-search')+list(g);
     const news=g.logs.filter(l=>l.kind==='宗族'&&/另立门户|一房有喜|一房添丁/.test(l.headline)).slice(0,3);
     const notices=news.length?`<div class="ft-news"><div><b>各房近况</b>${btn('tree:news','更多纪事'+icon('arrow',13),'plainLink')}</div>${news.map(l=>`<div><small>${M.date(g,l.t).slice(0,2).join(' · ')}</small><span>${l.body}</span></div>`).join('')}</div>`:'';
     const story=g.housebook?.pledge&&typeof Houses!=='undefined'?btn('house:open:'+g.housebook.pledge.i,'<strong>粮约</strong> '+Houses.pledgeStory(g),'lineage-letter'):'';
     return `<section class="ft-panel" aria-label="宗族世系">${nav}${stats}${story}${main}${notices}</section>`;
   }
   let observer;
   document.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&view?.wide&&scroll&&!document.querySelector('dialog[open]')){
       view.wide=false;view.center=true;change(false);
     }
   });
   function attach(){
     observer?.disconnect();
     scroll=document.querySelector('.ft-scroll');
     document.body.classList.toggle('ft-open',!!scroll&&!!view.wide);
     if(!scroll){if(view)view.wide=false;return;}
     canvas=scroll.querySelector('.ft-canvas');
     const pins=scroll.parentElement.querySelector('.ft-pins'),v=view;
     function shift(){
       pins.style.transform='translateY('+(-scroll.scrollTop)+'px)';
       v.position=[scroll.scrollLeft,scroll.scrollTop];
     }
     scroll.addEventListener('scroll',shift,{passive:true});
     let drag=null,blockClick=false;
     scroll.addEventListener('pointerdown',e=>{
       blockClick=false;
       if(e.pointerType!=='mouse'||e.button!==0)return;
       drag=[e.clientX,e.clientY,scroll.scrollLeft,scroll.scrollTop];
     });
     scroll.addEventListener('pointermove',e=>{
       if(!drag||!(e.buttons&1))return;
       const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
       if(!blockClick&&Math.abs(dx)+Math.abs(dy)<5)return;
       if(!blockClick){scroll.setPointerCapture(e.pointerId);scroll.classList.add('dragging');}
       blockClick=true;scroll.scrollTo(drag[2]-dx,drag[3]-dy);
     });
     function release(){drag=null;scroll.classList.remove('dragging');}
     scroll.addEventListener('pointerup',release);
     scroll.addEventListener('pointercancel',release);
     scroll.addEventListener('click',e=>{if(blockClick&&e.detail){e.preventDefault();e.stopPropagation();blockClick=false;}},true);
     size();
     if(typeof ResizeObserver!=='undefined'){
       observer=new ResizeObserver(()=>{
         if(scroll&&(scroll.clientWidth!==viewWidth||v.wide&&v.height!==scroll.clientHeight)){v.center=true;size();}
       });observer.observe(scroll);
     }
   }
   function size(zoom=0){
     if(!scroll)return;
     const v=view,width=scroll.clientWidth,extent=canvas.parentElement;
     const pinMargin=width<520?26:38,oldZ=v.actual||1;
     const prevX=(scroll.scrollLeft+width/2-(v.dx||0))/oldZ;
     const prevY=(scroll.scrollTop+scroll.clientHeight/2-(v.dy||0))/oldZ;
     const available=v.wide?scroll.clientHeight:clamp(window.innerHeight*.56,340,650);
     const fit=Math.min((width-pinMargin-18)/plan.width,(available-16)/plan.height);
     const z=zoom?clamp(Math.round((oldZ+zoom)*100)/100,.29,1.65):v.overview?clamp(fit,.29,1):v.scale||clamp(fit,width<520?.79:.83,1);
     if(zoom){v.scale=z;v.overview=false;}
     const viewportHeight=v.wide?available:Math.min(Math.max(208,Math.round(plan.height*z)+16),available);
     const boxW=Math.max(width,Math.ceil(plan.width*z)+pinMargin+18);
     const boxH=Math.max(viewportHeight,Math.ceil(plan.height*z)+16);
     const dx=(boxW+pinMargin-plan.width*z)/2,dy=(boxH-plan.height*z)/2;
     scroll.style.height=viewportHeight+'px';
     extent.style.width=boxW+'px';extent.style.height=boxH+'px';
     canvas.style.transform=`translate(${dx}px,${dy}px) scale(${z})`;
     const pct=document.querySelector('.ft-pct');
     pct.textContent=Math.round(z*100)+'%';
     pct.previousElementSibling.disabled=z<=.29;pct.nextElementSibling.disabled=z>=1.65;
     scroll.parentElement.querySelectorAll('.ft-pins span').forEach(pin=>pin.style.top=(dy+(24+Number(pin.dataset.row)*ROW+CY)*z)+'px');
     const a=model.of.get(v.locate||v.target);
     if(zoom)scroll.scrollTo(dx+prevX*z-width/2,dy+prevY*z-viewportHeight/2);
     else if(v.anchor){
       const [id,x,y]=v.anchor,b=model.of.get(id);
       scroll.scrollTo(dx+b.x*z-x,dy+b.y*z-y);v.anchor=null;
     }else if(!v.position||v.center||v.locate){
       const cx=a.width*z<width-pinMargin-10?a.x:at(a,model.ids.get(v.locate||v.target));
       const offset=Math.max(viewportHeight/2,Math.min((ROW+H/2+24)*z,viewportHeight-(H/2+18)*z));
       scroll.scrollTo(dx+cx*z-(width+pinMargin)/2,dy+(a.y+H/2)*z-offset);
     }else scroll.scrollTo(...v.position);
     viewWidth=width;
     Object.assign(v,{dx,dy,actual:z,center:false,locate:0,height:scroll.clientHeight,position:[scroll.scrollLeft,scroll.scrollTop]});
   }
   function search(g){
     const members=g.people.slice().sort((a,b)=>Number(a.death!=null)-Number(b.death!=null)||b.gen-a.gen||a.id-b.id);
     const branches=model.families.filter(a=>a.order||a.anchor.branch||!a.parent);
     const label=p=>M.chinese(p.gen)+'代 · '+p.name;
     const options=branches.map(a=>`<option value="${a.anchor.id}">${label(a.anchor)} · ${branchName(a,M)} · ${a.count} 人</option>`).join('');
     dialog('寻人 · 看分支',`<div class="ft-finder"><label>按房查看<select aria-label="选择分支" id="ft-branches"><option value="">全族各房 · 含配偶与后人</option>${options}</select></label>
       <label>按姓名查找<input type="search" id="ft-query" placeholder="输入姓名中的任意字" autocomplete="off"></label>
       <div class="ft-results"></div></div>`,'finder');
     const results=document.querySelector('.ft-results'),input=document.querySelector('#ft-query');
     const show=()=>{
       const match=members.filter(p=>p.name.includes(input.value.trim()));
       const entries=match.slice(0,80).map(p=>`<div>${portrait(p)}<div><b>${label(p)}</b><small>${M.relation(g,p)} · ${p.death==null?M.age(g,p)+'岁':'已故'}</small></div>${tools('find:'+p.id,'定位','light')}${tools('branch:'+p.id,'此支','solid')}</div>`).join('');
       results.innerHTML=(match.length>80?'<small>先列出前 80 位，输入姓名可缩小范围。</small>':'')+(entries||'<p>没有找到这位族人。</p>');
       results.scrollTop=0;
     };
     input.addEventListener('input',show);
     document.querySelector('#ft-branches').addEventListener('change',e=>{
       if(e.target.value)handle(g,'branch',Number(e.target.value));
     });
     show();
   }
   function settings(g){
     const enabled=g.kinAuto!==false;
     const pending=g.expect.filter(e=>e.independent);
     const text=pending.map(e=>M.byId(g,e.parents[0]).name+'一房 · 还有 '+(e.t*90+(e.day||0)-M.stamp(g))+' 天').join('<br>');
     dialog('族人自主婚育',`<div class="ft-policy">
       <div class="tabs">${tools('set:1','自主婚育',enabled?'on':'')}${tools('set:0','暂停自主婚育',!enabled?'on':'')}</div>
       <p>${enabled?'每季，成年族人可向族外说亲，婚后自主养育后人。你可以在人物详情中单独暂停。':'已暂停新的自主婚育，已有身孕的族人仍会按期生产。你仍可手动安排，开启托管后管家也会照常照料家主。'}</p>
       <h4>谁来做主</h4><p>家主、正在安排的人物及两人的配偶由你决定。开启托管后，管家代为安排家主。其余人依年龄、健康、心情、人缘与长相择偶。守丧期不再婚。</p>
       <h4>分房与养育</h4><p>自行成婚的族人另立门户，自筹婚资。家主所在房以外的分房自理家用与日常营生，仍可亲自安排、承继家业。婚后满一年可自行求子，通常养育一至两名孩子。大族优先延续各房。</p>
       ${text?'<h4>待添丁</h4><p>'+text+'</p>':''}
       ${btn('close','回到族谱','solid block')}</div>`,'kinpolicy');
   }
   function handle(g,cmd,n){
     const v=views.get(g)||prepare(g);
     if(cmd==='settings')return settings(g);
     if(cmd==='set'){
       g.kinAuto=!!n;persist();settings(g);return;
     }
     if(cmd==='search')return search(g);
     if(cmd==='in'||cmd==='out')return size(cmd==='in'?.15:-.15);
     if(cmd==='wide'){v.wide=!v.wide;v.center=true;v.overview=false;v.scale=0;return change(false);}
     if(cmd==='fit'){v.scale=0;v.center=true;v.overview=!v.overview;return size();}
     if(cmd==='fold'){
       const a=model.of.get(n);
       v.anchor=[n,v.dx+a.x*v.actual-scroll.scrollLeft,v.dy+a.y*v.actual-scroll.scrollTop];
       if(v.folded.has(n))v.folded.delete(n);else v.folded.add(n);
       if(!v.scale)v.scale=v.actual;
       return change(false);
     }
     if(cmd==='list'||cmd==='tree'){v.mode=cmd;v.center=true;return change(false);}
     close();
     const id=cmd==='head'?g.head:n||v.target;
     v.mode='tree';v.target=id;v.locate=id;v.scale=0;v.overview=false;v.folded.clear();
     v.scope=cmd==='branch'?'branch':cmd==='near'||cmd==='head'&&g.people.length>28?'near':'all';
     change(false);
     document.querySelector('.ft-panel')?.scrollIntoView({block:'nearest',behavior:'instant'});
   }
   return {panel,attach,handle};
 }
 return {family,layout,create};
})();
if(typeof module!=='undefined')module.exports=Pedigree;
