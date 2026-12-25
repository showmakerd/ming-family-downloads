/* 族谱的房、婚配、连线全部从人物关系推导。视图状态不写入游戏存档。 */
const Pedigree=(()=>{
 'use strict';
 const W=108,H=170,CY=35,GAP=26,STEP=W+GAP,ROW=230,PAGE=18;
 const kinds=['全族','主支','旁支','婚配'];
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const born=p=>p.born*90+(p.bornDay||0);
 const byBirth=(a,b)=>born(a)-born(b)||a.id-b.id;
 function family(g){
   const ids=new Map(),links=new Map(),generations=new Set();
   let living=0;
   for(const p of g.people){
     ids.set(p.id,p);links.set(p.id,new Set());generations.add(p.gen);
     if(p.death==null)living++;
   }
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
     if(queue.length<=2){
       group.members.push(p);
       if(queue.length===2)group.members.push(ids.get(queue[1]));
     }else{
       const todo=new Set(queue);
       let id=queue.find(n=>links.get(n).size<=1)??p.id;
       while(todo.size){
         group.members.push(ids.get(id));todo.delete(id);
         id=[...links.get(id)].find(n=>todo.has(n))??todo.values().next().value;
       }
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
   const path=new Set(),direct=new Set([of.get(g.head)]);
   for(let a=of.get(g.head);a;a=a.parent)path.add(a);
   // 主支为家主上溯祖辈和下及子孙。养亲照常入线，外家婚配单列。
   for(const a of families)if(direct.has(a.parent))direct.add(a);
   const kind=new Map(),heads=new Set();
   for(const p of g.people){
     const a=of.get(p.id);
     kind.set(p.id,!p.kin?3:path.has(a)||direct.has(a)?1:2);
   }
   for(const e of g.scrollBook?.entries||[])if(e.kind==='head')for(const id of e.ids)heads.add(id);
   return {ids,families,roots,of,path,links,kind,heads,living,generations:generations.size};
 }
 function filter(model,kind,query){
   return [...model.ids.values()].filter(p=>(!kind||model.kind.get(p.id)===kind)&&p.name.includes(query));
 }
 function badges(g,model,p,M){
   const id=p.id,same=(p.side||0)===(model.ids.get(g.head).side||0),owner=model.ids.get(p.side);
   const role=id===g.head?'家主':id===g.court?.ruler?'帝':id===g.court?.heir?'皇储':p.retired?(p.death==null?'太上':'先帝'):model.heads.has(id)?'前任':
     id===g.council?.guide?.id?'培育':p.bastard?'暗':p.adopt?'养':!p.kin?'姻':p.branch?'旁':'';
   const room=g.housebook?.rooms?.findIndex(r=>r?.lead===id)??-1;
   const seat=g.council?.seats?.indexOf('p'+id)??-1;
   const job=seat>=0&&typeof Council!=='undefined'?Council.names[seat]+'尚书':g.council?.regent==='p'+id?'摄政':
     room>=0&&typeof Houses!=='undefined'?Houses.defs[room].role:'';
   const origin=p.origin?(g.world?.rivals?.find(r=>r.id===p.origin.rival)?.title||'世家联姻'):p.foreignKin?.house||
     (!p.kin?['书香门第','商贾之家','将门之后'][p.marriageFrom]||'旧谱未载':'');
   const title=M.title(g,p);
   const pledge=g.housebook?.pledge,tea=g.diplomacy?.tea,pacts=[];
   if(tea&&tea.state!=='declined'&&[tea.signer,tea.decider,tea.settler,tea.reply?.who].includes(id))pacts.push('茶约');
   if(pledge&&[pledge.signer,pledge.head,pledge.reader].includes(id))pacts.push('粮约');
   if(g.economy?.orders?.some(o=>o.agent===id&&o.state==='已签'))pacts.push('商单');
   const branch=model.of.get(id);
   const rank=branch.order?branchName(branch,M):'';
   const office=job||title;
   const home=same?'本房':owner?'分房':'祖房';
   return {same,home,role,rank,origin,office,pacts,
     line:origin||office,
     detail:[same?'家主本房':home,owner?.name,rank,role,id!==g.head&&model.heads.has(id)?'曾掌家业':'',title,job,
       origin&&(p.foreignKin?'生亲':'婚配')+'出身 · '+origin,...pacts].filter(Boolean).join(' · ')};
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
   // 筛选时只保留匹配者及必要的祖辈连线，不把同姓的人误合为一人。
   const keep=new Set();
   if(view.matches){
     for(const id of view.matches)for(let a=model.of.get(id);a&&!keep.has(a);a=a.parent)keep.add(a);
     roots=roots.filter(a=>keep.has(a));
   }
   const nodes=roots.slice();
   if(!nodes.length)return {nodes,lines:[],width:0,height:0,roots};
   for(const a of nodes){
     a.visible=view.folded.has(a.id)?[]:a.kids.filter(c=>(!near||near.has(c))&&(!view.matches||keep.has(c)));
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
   for(const a of nodes){
    const ports=new Map();
    for(const c of a.visible){
      if(!ports.has(c.port))ports.set(c.port,[]);
      ports.get(c.port).push(c);
    }
    for(const child of a.visible){
     const x=slot(a,child.port),hidden=id=>view.matches&&!view.matches.has(id);
     const y=a.y+(child.couple.length>1?CY:hidden(child.couple[0])?57:H);
     const dest=at(child,child.anchor),top=child.y+(hidden(child.anchor.id)?13:0);
     const joint=a.y+H+51;
     // 先从父母之间的婚配结向下，再连到两人共有的孩子。继亲不占亲生父母的端口。
     const same=ports.get(child.port);
     // 再婚时各段婚配分开分叉，避免两道水平线重叠在一起。
     const junction=clamp(x,at(same[0],same[0].anchor),at(same.at(-1),same.at(-1).anchor));
     const firstLeg=same.length===a.visible.length?`V${joint}`:`V${a.y+H+4} L${junction},${joint}`;
     const d=`M${x},${y} ${firstLeg} H${dest} V${top}`;
     lines.push({a,child,x,y,d,dest,top,main:model.path.has(child),adopt:!!child.anchor.adopt});
    }
   }
   const more=!view.matches&&nodes.some(a=>a.gen===last&&a.kids.length);
   return {nodes,lines,width:width(roots),height:(last-first)*ROW+H+(more?82:58),first,last,roots};
 }
 // 以谱中坐标裁剪。留出半行预绘区，父母和孩子均在屏外时仍可能看见横线。
 function clip(plan,x,y,w,h){
   const left=Math.max(0,Math.floor(x-STEP)),right=Math.min(plan.width,Math.ceil(x+w+STEP));
   const top=Math.max(0,Math.floor(y-ROW/2)),bottom=Math.min(plan.height,Math.ceil(y+h+ROW/2));
   const nodes=plan.nodes.filter(a=>a.y<=bottom&&a.y+ROW>=top&&a.x+a.width/2>=left&&a.x-a.width/2<=right);
   const lines=plan.lines.filter(l=>l.y<=bottom&&l.top>=top&&Math.min(l.x,l.dest)<=right&&Math.max(l.x,l.dest)>=left);
   return {left,right,top,bottom,nodes,lines};
 }
 // 整房优先，连同婚配、折叠按钮和阴影一起挂载。只延后完全在谱窗以外的房。
 function inFrame(a,x,y,w,h){
   return a.y<=y+h+10&&a.y+ROW>=y&&a.x+a.width/2>=x-10&&a.x-a.width/2<=x+w+10;
 }
 function create({M,btn,icon,portrait,member,dialog,close,change,persist,toast}){
   const views=new WeakMap();
   let view,model,plan,canvas,scroll,viewWidth,viewGame,paintArea,tiles;
   const tools=(kind,label,cls='',attrs='')=>btn('tree:'+kind,label,cls,attrs);
   const history=(p,b)=>btn('scroll:'+p.id,(b.pacts[0]?'<i>'+b.pacts[0]+'</i>':'')+'家史'+icon('arrow',12),'ft-history','aria-label="查看'+p.name+'的家史，谱号'+p.id+'"');
   // 大谱立户或读档后，利用家宅的空闲帧建立一次索引，预解码家主近亲。
   // 只保留一批。任意落档、切局或更新页面都使旧批次失效。
   let warm,idle;
   function invalidate(){
     if(idle!=null)cancelIdleCallback(idle);
     idle=warm=null;
   }
   function preload(g,mode){
     invalidate();
     if(!g||g.people.length<=28||typeof requestIdleCallback!=='function')return;
     idle=requestIdleCallback(deadline=>{
       idle=null;
       if(deadline.timeRemaining()<6)return;
       const index=family(g),target=index.of.get(g.head);
       warm={game:g,index};
       const near=[target,target.parent,...target.kids,...(target.parent?.kids||[])];
       let budget=12;
       for(const group of new Set(near))for(const p of group?.members||[]){
         if(deadline.timeRemaining()<2||!budget--)return;
         Appearance.preload(g,p,mode);
       }
     });
   }
   function prepare(g,current){
     viewGame=g;
     view=views.get(g);
     if(!view){
       view={mode:'tree',target:g.head,scope:g.people.length>28?'near':'all',folded:new Set(),scale:0,head:g.head,stamp:M.stamp(g),kind:0,query:'',page:0};
       views.set(g,view);
     }
     if(view.head!==g.head||view.stamp!==M.stamp(g)){
       if(view.head!==g.head){view.target=g.head;view.scope=g.people.length>28?'near':'all';view.folded.clear();view.kind=0;view.query='';}
       view.head=g.head;view.stamp=M.stamp(g);view.center=true;
     }
     model=current||(warm?.game===g?warm.index:family(g));
     invalidate();
     model.found=view.kind||view.query?filter(model,view.kind,view.query):g.people;
     view.matches=view.kind||view.query?new Set(model.found.map(p=>p.id)):null;
     if(view.matches?.size&&!view.matches.has(view.target)){view.target=model.found[0].id;view.center=true;}
     return view;
   }
   function nodeCard(g,a,p){
     const pos=`left:${at(a,p)-W/2}px;top:${a.y}px`;
     if(view.matches&&!view.matches.has(p.id))return `<span class="ft-guide" style="${pos}" title="只为连线保留的位置">${p.name}</span>`;
     const b=badges(g,model,p,M),live=p.death==null,role=b.role,name=p.name;
     const state=live?M.age(g,p)+'岁':'故·'+M.age(g,p)+'岁';
     const relation=M.relation(g,p);
     const topGene=(p.genes||[])[0];
     const geneInfo=topGene?M.geneInfo(topGene):null;
     const css=(p.id===g.head?' ft-head':'')+(p.id===g.focus&&live?' ft-focus':'')+(p.id===view.target?' ft-picked':'')+(live?'':' ft-past')+(p.bastard?' ft-bastard':'');
     const badge=role?`<i class="ft-badge">${role}</i>`:'';
     const geneDot=geneInfo?`<i class="ft-gene-dot tier-${geneInfo.tier}" title="血脉：${geneInfo.name}"></i>`:'';
     const tip=escape(`${name} · ${state} · ${relation} · ${b.detail}${geneInfo?' · 血脉「'+geneInfo.name+'」':''}（点击查看详情）`);
     const tag=`<i class="ft-tag ${b.same?'ft-local':''}">${b.home}</i>`;
     const line=[b.rank,b.line].filter(Boolean).join(' · ');
     const body=`<span class="ft-avatar-wrap"><span class="ft-avatar">${portrait(p)}</span>${tag}${badge}${geneDot}${typeof Houses!=='undefined'?Houses.seal(g,p):''}</span><strong>${name}${icon(p.sex?'female':'male',12)}</strong><small>${state} · ${relation}</small><span class="ft-caption">${escape(line)}</span>`;
     return `<div class="ft-node${css}" data-person="${p.id}" style="${pos}">${btn('details:'+p.id,body,'ft-circle-btn',`title="${tip}" aria-label="${tip}"`)}${history(p,b)}</div>`;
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
     return unions+memberCards+(view.matches?'':fold);
   }
   function drawing(g){
     plan=layout(model,view);
     const {width,height}=plan;
     return `<div class="ft-frame">
      <div class="ft-scroll" tabindex="0" aria-label="家族关系树，可上下左右滑动">
       <div class="ft-extent"><div class="ft-canvas" style="width:${width}px;height:${height}px">
        <svg class="ft-links" aria-hidden="true"></svg>
       </div></div>
      </div>
      <div class="ft-pins" aria-hidden="true"></div>
     </div>`;
   }
   function mount(nodes){
     const pending=nodes.filter(a=>!tiles.has(a.id));
     if(!pending.length)return;
     const previous=canvas.lastElementChild;
     canvas.insertAdjacentHTML('beforeend',pending.map(a=>'<div class="ft-group">'+familyNode(viewGame,a)+'</div>').join(''));
     let el=previous;
     for(const a of pending){el=el.nextElementSibling;tiles.set(a.id,el);}
   }
   let cancelFill;
   function stopFill(){
     if(cancelFill){cancelFill();cancelFill=null;}
   }
   function paint(){
     const {dx,dy,actual:z}=view,x=(scroll.scrollLeft-dx)/z,y=(scroll.scrollTop-dy)/z;
     const w=scroll.clientWidth/z,h=scroll.clientHeight/z;
     if(paintArea&&paintArea.w===w&&paintArea.h===h){
       const sx=Math.abs(x-paintArea.x),sy=Math.abs(y-paintArea.y);
       if((!sx&&!sy)||(paintArea.filled&&sx<STEP*.6&&sy<ROW*.3))return;
     }
     stopFill();
     const area=paintArea={x,y,w,h,filled:false};
     const {left,top,right,bottom,nodes,lines}=clip(plan,x,y,w,h);
     const graph=canvas.querySelector('.ft-links');
     graph.style.left=left+'px';graph.style.top=top+'px';
     graph.setAttribute('width',right-left);graph.setAttribute('height',bottom-top);
     graph.setAttribute('viewBox',[left,top,right-left,bottom-top].join(' '));
     graph.innerHTML=lines.sort((a,b)=>Number(a.main)-Number(b.main)).map(l=>`<path class="${l.main?'ft-direct ':''}${l.adopt?'ft-adopt':''}" data-parents="${l.child.couple.join('-')}" data-child="${l.child.anchor.id}" d="${l.d}"/>`).join('');
     // 可视区相交的房沿用原 DOM，拖动、连续按键和键盘焦点不会因移除整棵树而中断。
     const keep=new Set(nodes.map(a=>a.id));
     for(const [id,el] of tiles)if(!keep.has(id)&&!el.contains(document.activeElement)){
       el.remove();tiles.delete(id);
     }
     const visible=[],nearby=[];
     for(const a of nodes)if(!tiles.has(a.id))(inFrame(a,x,y,w,h)?visible:nearby).push(a);
     mount(visible);
     if(!nearby.length)area.filled=true;
     else{
       // 滚动、换页、换档或换装都会取消上一轮补绘。未补齐前每次移动都重新裁剪。
       const fill=()=>{
         if(area!==paintArea||!scroll?.isConnected)return;
         cancelFill=null;mount(nearby);area.filled=true;
       };
       if(typeof requestIdleCallback==='function'){
         const id=requestIdleCallback(fill,{timeout:300});
         cancelFill=()=>cancelIdleCallback(id);
       }else{
         const id=setTimeout(fill,80);cancelFill=()=>clearTimeout(id);
       }
     }
     const pins=scroll.parentElement.querySelector('.ft-pins');
     const rows=new Set(nodes.map(a=>a.gen));
     for(let i=Math.max(0,Math.floor(top/ROW));i<=Math.min(plan.last-plan.first,Math.floor(bottom/ROW));i++)rows.add(i+plan.first);
     pins.innerHTML=[...rows].map(gen=>`<span style="top:${dy+(24+(gen-plan.first)*ROW+CY)*z}px">${M.chinese(gen)}代</span>`).join('');
   }
   function list(g){
     const groups=new Map(),counts=new Map();
     const entries=model.found.slice().sort((a,b)=>b.gen-a.gen||a.id-b.id);
     const last=Math.ceil(entries.length/PAGE)-1,page=view.page=clamp(view.page,0,last);
     for(const p of entries)counts.set(p.gen,(counts.get(p.gen)||0)+1);
     for(const p of entries.slice(page*PAGE,(page+1)*PAGE)){
       if(!groups.has(p.gen))groups.set(p.gen,[]);
       groups.get(p.gen).push(p);
     }
     const pager=last?`<div class="ft-pages">${tools('page:'+(page-1),'上一页','light',page?'':'disabled')}<span>${page+1} / ${last+1}</span>${tools('page:'+(page+1),'下一页','light',page===last?'disabled':'')}</div>`:'';
     const card=p=>{
       const b=badges(g,model,p,M);
       return `<div class="ft-entry">${member(p,true)}<div><small>${escape(b.detail)}</small>${history(p,b)}</div></div>`;
     };
     return pager+[...groups].map(([n,people])=>`<h3 class="divider">第${M.chinese(n)}代 · ${counts.get(n)} 人</h3><div class="cards">${people.map(card).join('')}</div>`).join('')+pager;
   }
   function panel(g,current){
     prepare(g,current);
     const v=view,tree=v.mode==='tree',person=model.ids.get(v.target);
     const sub=v.scope==='branch',near=v.scope==='near',enabled=g.kinAuto!==false;
     const gens=model.generations;
     const nav=`<div class="ft-top">
       <div class="ft-modes">${tools('tree',icon('clan',17)+'世系树',tree?'on':'',`aria-pressed="${tree}"`)}${tools('list',icon('logs',17)+'按代查看',tree?'':'on',`aria-pressed="${!tree}"`)}</div>
       ${tools('settings',`<i class="ft-lamp ${enabled?'lit':''}"></i>自主婚育 · ${enabled?'开':'关'}`,'ft-config')}
     </div>`;
     const stats=`<div class="ft-stats"><span>家主 <b>${model.ids.get(g.head).name}</b></span><span>共 <b>${gens}</b> 代</span><span>在世 <b>${model.living}</b> 人</span><span>入谱 <b>${g.people.length}</b> 人</span></div>`;
     const filters=`<div class="ft-filters" role="group" aria-label="筛选族谱">${kinds.map((s,i)=>tools('kind:'+i,s,i===v.kind?'on':'',`aria-pressed="${i===v.kind}"`)).join('')}${tree?'':tools('search',icon('search',16)+'查找','ft-list-search')}</div>`;
     const bar=`<div class="ft-bar">
       ${tools('search',icon('search',16)+'查找','ft-search','title="按姓名或分支查找"')}
       ${tools('head',icon('pin',15)+'家主','ft-home')}
       ${tools(near||sub||v.matches?'all':'near',near||sub||v.matches?'看全族':'看近亲','ft-scope')}
       <span class="ft-fill"></span>
       <div class="ft-zoom">${tools('out','−','','aria-label="缩小族谱"')}${tools('fit','适应','ft-pct','aria-label="适应窗口或还原缩放" title="适应窗口或还原缩放"')}${tools('in','＋','','aria-label="放大族谱"')}</div>
       ${tools('wide',icon(v.wide?'contract':'expand',17),'ft-wide-button',`title="${v.wide?'退出全屏':'全屏看谱'}" aria-label="${v.wide?'退出全屏':'全屏看谱'}"`)}
     </div>`;
     const results=v.matches?`<div class="ft-context ft-result-count"><span>${kinds[v.kind]}${v.query?' · '+escape(v.query):''} · ${v.matches.size} 人</span>${tree&&v.matches.size>1?tools('next','下一位','plainLink'):''}${tools('clear','清除筛选','plainLink')}</div>`:'';
     const context=results||(sub?`<div class="ft-context">${person.name}一支 · 含婚配共 ${model.of.get(person.id).count} 人${tools('search','切换分支','plainLink')}</div>`:near?`<div class="ft-context">${person.name}的近亲 · 上下两代及手足${tools('branch:'+v.target,'只看此支','plainLink')}</div>`:'');
     const legend=`<div class="ft-key"><span><i></i>家主一脉</span><span><i></i>婚配</span><span><i></i>养亲</span><span>灰像已故</span></div>`;
     const hint=v.matches?'主支含家主及其直系长辈、子孙。旁支为其余本族成员。灰色姓名只为标明亲缘。':g.people.length===1?'先到家宅选择「寻觅良缘」。成婚后，配偶与子女会在这里入谱。':'点头像看人物，点家史读往事。拖动或按方向键看各代，点连线处的加减号收展后人。';
     const empty='<p class="empty">未找到相符的族人。可换个姓名或清除筛选。</p>';
     const main=filters+(tree?`${model.found.length?bar:''}${context}${model.found.length?drawing(g)+legend:empty}<div class="ft-tip">${hint}</div>`:results+(model.found.length?list(g):empty));
     const news=g.logs.filter(l=>l.kind==='宗族'&&/另立门户|一房有喜|一房添丁/.test(l.headline)).slice(0,3);
     const notices=news.length?`<div class="ft-news"><div><b>各房近况</b>${btn('tree:news','更多纪事'+icon('arrow',13),'plainLink')}</div>${news.map(l=>`<div><small>${M.date(g,l.t).slice(0,2).join(' · ')}</small><span>${l.body}</span></div>`).join('')}</div>`:'';
     const story=g.housebook?.pledge&&typeof Houses!=='undefined'?btn('house:open:'+g.housebook.pledge.i,'<strong>粮约</strong> '+Houses.pledgeStory(g),'lineage-letter'):'';
     return `<section class="ft-panel" aria-label="宗族世系">${nav}${stats}${story}${main}${notices}</section>`;
   }
   let observer;
   document.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&view?.wide&&scroll&&!document.querySelector('dialog[open]')){
       toggleWide(view);
     }
   });
   function attach(){
     stopFill();observer?.disconnect();paintArea=null;tiles=new Map();
     scroll=document.querySelector('.ft-scroll');
     document.body.classList.toggle('ft-open',!!scroll&&!!view.wide);
     if(!scroll){
       if(view)view.wide=false;
       canvas=plan=null;
       if(!document.querySelector('.ft-panel'))viewGame=model=view=null;
       return;
     }
     canvas=scroll.querySelector('.ft-canvas');
     const pins=scroll.parentElement.querySelector('.ft-pins'),v=view;
     const el=scroll;
     function shift(){
       if(el!==scroll)return;
       pins.style.transform='translateY('+(-scroll.scrollTop)+'px)';
       v.position=[scroll.scrollLeft,scroll.scrollTop];
       paint();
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
         if(scroll===el&&(scroll.clientWidth!==viewWidth||v.wide&&v.height!==scroll.clientHeight)){v.center=true;size();}
       });observer.observe(scroll);
     }
   }
   function size(zoom=0){
     if(!scroll)return;
     const v=view,width=scroll.clientWidth,extent=canvas.parentElement;
     const pinMargin=width<520?26:38,oldZ=v.actual||1;
     const prevX=(scroll.scrollLeft+width/2-(v.dx||0))/oldZ;
     const prevY=(scroll.scrollTop+scroll.clientHeight/2-(v.dy||0))/oldZ;
     const available=v.wide?scroll.clientHeight:clamp(window.innerHeight*(plan.height<=710?.79:.64),360,710);
     const fit=Math.min((width-pinMargin-18)/plan.width,(available-16)/plan.height);
     const z=zoom?clamp(Math.round((oldZ+zoom)*100)/100,.29,1.65):v.overview?clamp(fit,.29,1):v.scale||clamp(fit,.92,1);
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
     const target=plan.nodes.includes(model.of.get(v.locate||v.target))?v.locate||v.target:plan.nodes[0].anchor.id;
     const a=model.of.get(target);
     if(zoom)scroll.scrollTo(dx+prevX*z-width/2,dy+prevY*z-viewportHeight/2);
     else if(v.anchor){
       const [id,x,y]=v.anchor,b=model.of.get(id);
       scroll.scrollTo(dx+b.x*z-x,dy+b.y*z-y);v.anchor=null;
     }else if(!v.position||v.center||v.locate){
       const cx=a.width*z<width-pinMargin-10?a.x:at(a,model.ids.get(target));
       const offset=Math.max(viewportHeight/2,Math.min((ROW+H/2+24)*z,viewportHeight-(H/2+18)*z));
       scroll.scrollTo(dx+cx*z-(width+pinMargin)/2,dy+(a.y+H/2)*z-offset);
     }else scroll.scrollTo(...v.position);
     viewWidth=width;
     Object.assign(v,{dx,dy,actual:z,center:false,locate:0,height:scroll.clientHeight,position:[scroll.scrollLeft,scroll.scrollTop]});
     scroll.parentElement.querySelector('.ft-pins').style.transform='translateY('+(-scroll.scrollTop)+'px)';
     paintArea=null;paint();
   }
   function search(g){
     const members=g.people.slice().sort((a,b)=>Number(a.death!=null)-Number(b.death!=null)||b.gen-a.gen||a.id-b.id);
     const branches=model.families.filter(a=>a.order||a.anchor.branch||!a.parent);
     const label=p=>M.chinese(p.gen)+'代 · '+p.name;
     const options=branches.map(a=>`<option value="${a.anchor.id}">${label(a.anchor)} · ${branchName(a,M)} · ${a.count} 人</option>`).join('');
     dialog('寻人 · 看分支',`<div class="ft-finder"><label>按房查看<select aria-label="选择分支" id="ft-branches"><option value="">全族各房 · 含配偶与后人</option>${options}</select></label>
       <label>按姓名查找<input type="search" id="ft-query" maxlength="6" value="${escape(view.query)}" placeholder="输入姓名中的任意字" autocomplete="off"></label>
       <div class="ft-finder-bar"><select aria-label="按亲属关系筛选" id="ft-kind">${kinds.map((n,i)=>`<option value="${i}" ${view.kind===i?'selected':''}>${n}</option>`).join('')}</select>${tools('apply','应用筛选','solid')}</div>
       <div class="ft-results"></div></div>`,'finder');
     const results=document.querySelector('.ft-results'),input=document.querySelector('#ft-query'),kind=document.querySelector('#ft-kind');
     const show=(start=0)=>{
       const k=Number(kind.value);
       const match=members.filter(p=>(!k||model.kind.get(p.id)===k)&&p.name.includes(input.value.trim()));
       const entries=match.slice(start,start+PAGE).map(p=>`<div>${portrait(p)}<div><b>${label(p)}</b><small>${M.relation(g,p)} · ${p.death==null?M.age(g,p)+'岁':'已故'}<br>谱号 ${p.id}</small></div>${tools('find:'+p.id,'定位','light')}${tools('branch:'+p.id,'此支','solid')}</div>`).join('');
       const pages=match.length>PAGE?`<div class="ft-pages">${tools('prevHits','上一页','light',start?'':'disabled')}<span>${start+1}–${Math.min(start+PAGE,match.length)} / ${match.length}</span>${tools('nextHits','下一页','light',start+PAGE>=match.length?'disabled':'')}</div>`:'';
       results.innerHTML=pages+(entries||'<p>没有找到这位族人。</p>');
       results.querySelector('[data-act="tree:prevHits"]')?.addEventListener('click',e=>{e.stopPropagation();show(start-PAGE);});
       results.querySelector('[data-act="tree:nextHits"]')?.addEventListener('click',e=>{e.stopPropagation();show(start+PAGE);});
       results.scrollTop=0;
     };
     input.addEventListener('input',()=>show());
     input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)handle(g,'apply');});
     kind.addEventListener('change',()=>show());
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
   // 只在本次已挂载的谱页中复用亲缘索引。凡从外部进入或游戏状态改变，都走完整 panel(g)。
   function redraw(g){
     const live=document.querySelector('.ft-panel');
     if(!live||viewGame!==g||!model)return change(false);
     live.outerHTML=panel(g,model);
     attach();
   }
   function toggleWide(v){
     if(!v.wide)v.widePageY=window.scrollY;
     v.wide=!v.wide;v.center=true;v.overview=false;v.scale=0;redraw(viewGame);
     if(!v.wide)window.scrollTo({top:v.widePageY,behavior:'instant'});
     document.querySelector('.ft-wide-button')?.focus({preventScroll:true});
   }
   function handle(g,cmd,n){
     const v=views.get(g)||prepare(g);
     if(cmd==='settings')return settings(g);
     if(cmd==='set'){
       g.kinAuto=!!n;persist();settings(g);return;
     }
     if(cmd==='search')return search(g);
     if(cmd==='page'){
       v.page=n;redraw(g);
       document.querySelector('.ft-panel')?.scrollIntoView({block:'start',behavior:'instant'});return;
     }
     if(cmd==='next'){
       const ids=[...v.matches];
       v.target=ids[(ids.indexOf(v.target)+1)%ids.length];v.center=true;return redraw(g);
     }
     if(cmd==='kind'||cmd==='apply'||cmd==='clear'){
       v.kind=cmd==='apply'?Number(document.querySelector('#ft-kind').value):cmd==='clear'?0:n;
       if(cmd==='apply')v.query=document.querySelector('#ft-query').value.trim();
       if(cmd==='clear'||cmd==='kind'&&!n)v.query='';
       close();v.page=0;v.scope='all';v.center=true;v.folded.clear();v.scale=0;v.overview=false;return redraw(g);
     }
     if(cmd==='in'||cmd==='out')return size(cmd==='in'?.15:-.15);
     if(cmd==='wide')return toggleWide(v);
     if(cmd==='fit'){v.scale=0;v.center=true;v.overview=!v.overview;return size();}
     if(cmd==='fold'){
       const a=model.of.get(n);
       v.anchor=[n,v.dx+a.x*v.actual-scroll.scrollLeft,v.dy+a.y*v.actual-scroll.scrollTop];
       if(v.folded.has(n))v.folded.delete(n);else v.folded.add(n);
       if(!v.scale)v.scale=v.actual;
       return redraw(g);
     }
     if(cmd==='list'||cmd==='tree'){v.mode=cmd;return redraw(g);}
     close();
     const id=cmd==='head'?g.head:n||v.target;
     v.mode='tree';v.target=id;v.locate=id;v.scale=0;v.overview=false;v.folded.clear();v.kind=0;v.query='';v.page=0;
     v.scope=cmd==='branch'?'branch':cmd==='near'||cmd==='head'&&g.people.length>28?'near':'all';
     redraw(g);
     document.querySelector('.ft-panel')?.scrollIntoView({block:'nearest',behavior:'instant'});
   }
   function bookmark(g){
     const v=views.get(g);
     if(!v)return;
     v.saved=document.querySelector('.ft-panel')&&viewGame===g?{
       position:scroll?[scroll.scrollLeft,scroll.scrollTop]:v.position,wide:v.wide,
       stamp:M.stamp(g),y:window.scrollY,focus:document.activeElement?.dataset?.act
     }:null;
   }
   function back(g,id){
     const v=views.get(g),s=v?.saved;
     if(!s||s.stamp!==M.stamp(g))return handle(g,'find',M.byId(g,id)?.id||g.head);
     close();v.saved=null;v.wide=s.wide;v.position=s.position;v.center=false;
     change(false);
     window.scrollTo({top:s.y,behavior:'instant'});
     if(s.focus)for(const el of document.querySelectorAll('.ft-panel button[data-act]'))if(el.dataset.act===s.focus){
       el.focus({preventScroll:true});break;
     }
   }
   return {panel,attach,handle,bookmark,back,preload,invalidate};
 }
 return {family,layout,create,filter,badges,clip,inFrame};
})();
if(typeof module!=='undefined')module.exports=Pedigree;
