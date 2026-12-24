/* 山河家谱 · 舆图。读当前日程绘制，视角与检索只存于 World 的 WeakMap。 */
globalThis.Atlas=((M)=>{
  'use strict';
  const layers={land:'势力',bond:'世交',sail:'海船',war:'军情',aid:'灾情'};
  const esc=x=>String(x??'').replace(/[<>&"']/g,s=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[s]));
  const reg=id=>World.REGIONS.find(r=>r.id===id);
  const full=d=>d.prov+' · '+d.name;
  const ports={fujian:[756,487],suzhou:[783,374],guangdong:[606,568]};
  const routeLine=r=>{
    const [a,b]=ports[r.port];
    return [a,b,(a+r.x)/2+26,(b+r.y)/2-14,r.x,r.y];
  };
  // 往返各用一半航期。曲线参数由启航日与实际返港日决定，读档时无需保存坐标。
  function point(r,v,now){
    const [a,b,c,d,x,y]=routeLine(r),length=Math.max(1,v.dueDay-v.startDay);
    const t=2*Math.min(M.clamp(now-v.startDay,0,length),M.clamp(v.dueDay-now,0,length))/length,u=1-t;
    return [u*u*a+2*u*t*c+t*t*x,u*u*b+2*u*t*d+t*t*y];
  }
  function relation(g,r,now){
    if(r.status==='annexed')return '吞并';
    if(r.status==='puppet')return '归附';
    if(!Diplomacy.active(r))return '摄政';
    const z=Diplomacy.bond(g,r.id);
    return z.ally>now?'盟友':z.peace>now?'停战':z.affinity<0?'交恶':r.status==='independent'?'自立':'往来';
  }
  function entries(g){
    const now=M.stamp(g),items=[];
    function add(layer,key,region,title,short,body,link,jump,extra={}){
      const d=reg(region);
      items.push({layer,key,region,title,short,body,link,jump,x:d.x,y:d.y,...extra});
    }
    const army=g.council?.army,a=army?.active,o=g.opening;
    if(a){
      const days=a.start+90-now,name=Council.member(g,a.general).name;
      const step={road:'行军',supply:'稳守粮道',fast:'轻装急进',envoy:'使者在途'}[a.stage];
      add('war','battle','liaodong','辽东 · '+Campaign.plans[a.k].name,'余 '+days+' 天',
        (a.k===2?'使臣 ':'主将 ')+name+' · '+step+'。官军 '+a.men+' 人，私兵 '+a.escort+' 人。'+
        (a.stage==='road'?'距粮道决策 '+Math.max(0,a.start+30-now)+' 天。':'')+'预计胜算 '+Campaign.outlook(g,a)+'。',
        'tab:office','查阅朝政',{remaining:days});
    }else if(army?.last&&g.court&&now-army.last.at<90){
      add('war','report','liaodong','辽东战报',army.last.won?'告捷':army.last.k===3?'回撤':'失利',army.last.line,'tab:office','查阅朝政');
    }
    if(o?.guard)add('war','watch','fujian',o.path?'福建 · 烽铺巡守':'福建 · 盐船护卫','余 '+(90-now)+' 天',
      '海防出勤 '+o.guard+' 人，春末归队。其间不能另调。','scroll:0','查阅家史');
    if(g.scenarioId==='wanli'&&o?.story&&o.path>=0&&o.path<2&&o.turn<=0&&now<90)
      add('war','grain','liaodong','辽东 · 军需粮车',o.turn<0?'待备粮':'余 '+(90-now)+' 天',Scenarios.status(g)[0],'shopSub:market','查看行市');
    for(const m of g.mods||[])if(m.id==='famine'&&m.until>g.t)
      add('aid','famine',m.name==='晋地夏旱'?'shanxi':'yingtian',m.name,'余 '+(m.until*90-now)+' 天',m.desc,'shopSub:market','查看行市');
    for(const v of g.sea?.voyages||[]){
      const r=Sea.ROUTES.find(d=>d.id===v.route),c=Sea.CARGOS.find(d=>d.id===v.cargo);
      const [x,y]=point(r,v,now),remaining=v.dueDay-now;
      const way=now-v.startDay<remaining?'去程':now-v.startDay===remaining?'抵埠':'返航';
      const name=v.shipName||g.sea.ships.find(q=>q.id===v.shipId)?.name||'旧船';
      const cargo=c.name+(v.boxes?' '+(v.boxes-v.loss)+' 箱'+(v.loss?'（损 '+v.loss+' 箱）':''):'（旧航次）');
      const general=M.byId(g,v.officer)?.name;
      add('sail','ship'+v.shipId,r.port,name,way+' · 余 '+remaining+' 天',
        reg(r.port).name+' ⇄ '+r.name+'。'+cargo+'，'+(general?'主将 '+general:'未派主将')+'，护卫 '+v.escort+' 人。'+
        (v.convoy?'联船分险。':'')+(v.storm?'风浪待决。':v.action?v.action+'。':''),
        'shopSub:sea','查看船队',{x,y,remaining,voyage:v,route:r,way});
    }
    for(const r of g.world.rivals)if(g.diplomacy){
      const z=Diplomacy.bond(g,r.id),tag=relation(g,r,now);
      const days=tag==='盟友'?z.ally-now:tag==='停战'?z.peace-now:0;
      const allies=(!Diplomacy.active(r)?[]:g.world.rivals.filter(s=>s!==r&&Diplomacy.active(s)&&Diplomacy.bond(g,r.id,s.id).ally>now))
        .map(s=>({id:s.id,region:s.region,name:s.title,days:Diplomacy.bond(g,r.id,s.id).ally-now}));
      add('bond',r.id,r.region,r.title,tag+(days?' · 余 '+days+' 天':''),
        '家主 '+r.headName+'。好感 '+M.sign(z.affinity)+' · 信誉 '+z.credit+' · 敌意 '+r.hostility+'。'+
        (z.trade>now?'商契余 '+(z.trade-now)+' 天。':'')+(tag==='盟友'?(z.aided?'本盟已请援。':'可请援一次。'):'')+
        allies.map(s=>'与'+s.name+'结盟，余 '+s.days+' 天。').join(''),
        'env:detail:'+r.id,'世家往来',{tag,allies});
    }
    for(const d of World.REGIONS){
      const q=g.world.regions.find(r=>r.id===d.id),rv=g.world.rivals.find(r=>r.id===q.rivalId);
      const own=q.player>=50,other=!own&&rv&&rv.status!=='annexed'&&q.rivalCtrl>=50;
      const text=own?'本族 '+q.player+'%':other?rv.surname+'氏 '+q.rivalCtrl+'%':q.player?'本族 '+q.player+'%':'官府';
      add('land',d.id,d.id,full(d),d.alias,
        '本族影响 '+q.player+'%'+(rv?' · '+rv.title+' '+q.rivalCtrl+'%':'')+'。驻兵 '+q.garrison+' 人。'+
        (own?'每季进账 ':'掌控后每季进账 ')+d.income+' 两。'+d.bonusText+'。',
        'region','经略省镇',{q,rv,own,other,text});
    }
    return items;
  }
  function search(list,text){
    const needle=text.trim().replace(/\s/g,'').toLowerCase();
    return list.filter(i=>[i.title,i.short,i.body,full(reg(i.region)),layers[i.layer]].join('').replace(/\s/g,'').toLowerCase().includes(needle))
      .sort((a,b)=>Number(b.title.includes(needle))-Number(a.title.includes(needle)));
  }
  function state(g){
    const v=World.cameraState(g);
    if(!v.layers)v.layers=Object.fromEntries(Object.keys(layers).map(x=>[x,true]));
    return v;
  }

  const button=(act,label,attrs='')=>`<button type="button" data-atlas="${act}" ${attrs}>${label}</button>`;
  const jump=(act,label)=>`<button type="button" class="plainLink" data-act="${act}">${label} ›</button>`;
  const interactive=(i,cls='')=>`class="at-hit ${cls}" data-pick="${i.key}" tabindex="0" role="button" aria-label="${esc(i.title+'，'+i.short)}"`;
  function seaLayer(list,chosen){
    const ships=list.filter(i=>i.layer==='sail');
    const lines=Sea.ROUTES.map(r=>{
      const live=ships.some(i=>i.route===r),[a,b,c,d,x,y]=routeLine(r);
      const color=live?'#873f29':'#426c69';
      return `<path d="M${a} ${b} Q${c} ${d} ${x} ${y}" stroke="${color}" stroke-width="${live?3:1.4}" fill="none" stroke-dasharray="${live?'9 4':'2 4'}"/>
        <circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="#fff8e3"/>
        <text x="${x}" y="${y+24}" text-anchor="middle" class="at-port">${r.name.split(' · ')[0]}</text>`;
    }).join('');
    // 同日一起靠港的船共用一枚船标，每艘都能通过下方航签或检索单独查看。
    const fleet=[];
    for(const i of ships){
      const group=fleet.find(([p])=>Math.hypot(p.x-i.x,p.y-i.y)<32);
      if(group)group.push(i);else fleet.push([i]);
    }
    return lines+fleet.map(group=>{
      const sel=group.includes(chosen),s=sel?chosen:group[0],next=group[(group.indexOf(chosen)+1)%group.length];
      return `<g ${interactive(next,'at-ship')} transform="translate(${s.x},${s.y})">
        <circle r="22" fill="transparent"/><circle r="16" class="at-halo" fill="${sel?'#fee7bb':'#fffae9'}" stroke="${sel?'#a73629':'#77532e'}" stroke-width="${sel?2.6:1.4}"/>
        <path d="M-13 4L13 4L8 9H-8Z" fill="#63462d"/><path d="M0 -13V5M1 -11Q12 -7 10 1L1 2ZM-2 -8L-11 1L-2 2Z" fill="#bd4530" stroke="#79351e" stroke-width=".9"/>
        <path d="M1 -6L7 -5M1 -2L9 -2M-7 0L-2 0" stroke="#e7b069"/>
        ${group.length>1?`<circle cx="13" cy="-13" r="9" fill="#1b5751"/><text x="13" y="-9" text-anchor="middle" fill="#fff9df" font-size="12">${group.length}</text>`:''}
      </g>`;
    }).join('');
  }
  function places(list,v,chosen){
    const polygons=[],markers=[],alerts=[];
    // 五府之间的有效盟约各画一条，期限随点击任一端的世家签展示。
    if(v.layers.bond)for(const i of list.filter(i=>i.layer==='bond')){
      for(const ally of i.allies)if(ally.id>i.key){
        const d=reg(ally.region),x=(i.x+d.x)/2-52,y=(i.y+d.y)/2-38;
        markers.push(`<path d="M${i.x},${i.y-30} Q${x},${y} ${d.x},${d.y-30}" fill="none" stroke="#135649" opacity=".8" stroke-dasharray="10 3 2 3" stroke-width="2.6"/>`);
      }
    }
    for(const i of list.filter(i=>i.layer==='land')){
      const {q,own,other,rv,x}=i,d=reg(i.region),mine=v.layers.land&&own,foe=v.layers.land&&other;
      // 苏杭相邻，两枚城印略作错位，给世家签留出一行。
      const y=i.y+(i.region==='suzhou'?-6:i.region==='zhejiang'?7:0);
      const sel=i.region===chosen.region;
      const bond=v.layers.bond&&list.find(j=>j.layer==='bond'&&j.region===i.region);
      const paint=mine?'#236154':foe&&/^#[A-Fa-f0-9]{6}$/.test(rv.color)?rv.color:v.layers.land&&q.player?'#629285':'#e9debf';
      const opacity=mine ? .24+.3*q.player/100 : foe ? .29 : v.layers.land&&q.player ? .27 : .8;
      polygons.push(`<path class="wm-prov" data-pick="${i.key}" data-region="${i.key}" d="${d.poly}" fill="${paint}" fill-opacity="${opacity}" stroke="${sel?'#a43628':'#857453'}" stroke-width="${sel?2.9:1.2}" stroke-linejoin="round"/>`);
      const tag=bond?.tag,ally=['盟友','停战','归附'].includes(tag),rival=tag==='交恶',ink=ally?'#17574b':rival?'#963329':'#685132';
      const label=v.layers.land?i.text:'';
      const sign=d.prov.endsWith('直隶')?d.name:d.prov;
      markers.push(`<g transform="translate(${x} ${y})" ${interactive(i,'wm-node')} data-region="${i.key}">
        <rect x="-33" y="-21" width="66" height="43" rx="5" fill="transparent"/>
        <rect class="at-halo" x="-32" y="-16" width="64" height="${label?35:24}" rx="5" fill="${mine?'#24574c':sel?'#fff3d0':'#fff9e9'}" stroke="${sel?'#a23427':mine||foe?paint:'#ab936a'}" stroke-width="${sel?2.5:1.3}"/>
        <text text-anchor="middle" y="0" class="at-name" fill="${mine?'#fff5d7':'#273f39'}">${sign}</text>
        ${label?`<text text-anchor="middle" y="14" class="at-sub" fill="${mine?'#f9edc5':'#624c32'}">${esc(label)}</text>`:''}
      </g>`);
      if(bond){
        markers.push(`<g transform="translate(${x} ${y-30})" ${interactive(bond,'at-bond')}>
          <rect x="-27" y="-10" width="54" height="20" rx="9" fill="${ally||rival?ink:'#f5eace'}" stroke="${ink}" stroke-width="1.6" class="at-halo" stroke-dasharray="${rival?'3 2':ally?'none':'1 2'}"/>
          <text y="4" text-anchor="middle" fill="${ally||rival?'#fffbe9':ink}" class="at-sub">${esc(rv?.surname||'')} · ${tag}</text>
        </g>`);
      }
      if(v.layers.war&&q.garrison>0){
        markers.push(`<g transform="translate(${x-27} ${y-17})" pointer-events="none"><circle r="10" fill="#85571d"/><text y="4" class="at-sub" text-anchor="middle" fill="#fff8e1">驻</text></g>`);
      }
      const flags=list.filter(j=>['war','aid'].includes(j.layer)&&j.region===i.region&&v.layers[j.layer]);
      for(const [k,f] of flags.entries()){
        const war=f.layer==='war',dx=i.region==='liaodong'?56:-55;
        alerts.push(`<g transform="translate(${x+dx} ${y+k*36})" ${interactive(f,'at-alert')}>
          <path d="${war?'M-16 -14H16L10 0L16 14H-16Z':'M0 -19L19 0L0 19L-19 0Z'}" class="at-halo" fill="${war?'#9f3827':'#825318'}" stroke="#fff6dc" stroke-width="1.6"/>
          <text class="at-name" text-anchor="middle" x="${war?-2:0}" y="5" fill="#fffbee">${war?'军':'灾'}</text>
        </g>`);
      }
    }
    return {polygons:polygons.join(''),markers:markers.join('')+alerts.join('')+(v.layers.sail?seaLayer(list,chosen):'')};
  }

  const options=(matches,selected)=>matches.map(i=>`<option value="${i.key}" ${i===selected?'selected':''}>${layers[i.layer]} · ${esc(i.title)} ${i.layer==='land'?'':esc(i.short)}</option>`).join('');
  function frame(g,selectedId){
    const list=entries(g),v=state(g),active=list.filter(i=>v.layers[i.layer]);
    const chosen=active.find(i=>i.key===v.pick)||(!v.pick&&active.find(i=>['sail','war','aid'].includes(i.layer)))||
      list.find(i=>i.key===selectedId)||list.find(i=>i.key==='yingtian');
    v.pick=chosen.key;v.region=chosen.region;
    const geo=places(list,v,chosen);
    const query=v.query||'',matches=query?search(list,query):list;
    const searchBar=`<div class="at-find">
      <input type="search" id="at-query" placeholder="地名、船名" maxlength="30" value="${esc(query)}" aria-label="在舆图中检索" enterkeyhint="search">
      <select id="wm-select" aria-label="检索结果及全部地点">${options(matches,chosen)}</select>
      ${button('find','定位')}</div>`;
    const bar=`<div class="wm-wrap at-wrap">
      <div class="at-tools">
        <div class="at-layers" role="group" aria-label="舆图图层开关">${Object.entries(layers).map(([k,name])=>button('toggle:'+k,name,'aria-pressed="'+v.layers[k]+'"')).join('')}</div>
        ${searchBar}
      </div>
      <div class="at-grid"><div class="at-sheet">
      <div class="wm-viewport" id="wm-viewport" role="region" aria-label="省镇和商船，可拖动或用方向键平移" tabindex="0">
       <div class="wm-stage" style="width:${v.zoom*100}%">`;
    const current=chosen.layer;
    const tracks=active.filter(i=>['war','aid','sail'].includes(i.layer)||i.layer==='bond'&&i.tag!=='往来');
    const bond=active.find(i=>i.layer==='bond'&&i.region===chosen.region);
    const panel=`</div></div>
      <div class="at-camera">
        <div>${[['all','全景'],['jiangnan','江南'],['north','京畿'],['sea','海疆']].map(([k,n])=>button('cam:'+k,n)).join('')}</div>
        <div class="wm-zoom-grp">${button('zoom:-','−','aria-label="缩小地图"')}<b>${Math.round(v.zoom*100)}%</b>${button('zoom:+','＋','aria-label="放大地图"')}</div>
      </div>
      </div><aside class="at-notes">
        <div class="at-focus" aria-live="polite">
          <div class="at-kicker"><i>${layers[current]}</i> ${esc(chosen.short)}</div>
          <h3>${esc(chosen.title)}</h3><p>${esc(chosen.body)}</p>
          <div class="at-links">
            ${current==='land'?'':jump(chosen.link,chosen.jump)}
            ${button('region',reg(chosen.region).name+'经略 ›')}
            ${current==='land'&&bond?jump(bond.link,esc(bond.title)+' · '+bond.tag):''}
            ${chosen.region==='suzhou'&&g.diplomacy?.tea?jump('scroll:tea','一纸茶约'):''}
          </div>
        </div>
        ${tracks.length?`<div class="at-track"><h4>往来与急报</h4>${tracks.map(i=>button('pin:'+i.key,'<i>'+layers[i.layer]+'</i><span>'+esc(i.title)+'</span><small>'+esc(i.short)+'</small>','aria-pressed="'+(i===chosen)+'"')).join('')}</div>`:''}
        <footer>${jump('scroll:0','家史长卷')}${jump('shopSub:sea','远洋海贸')}</footer>
      </aside></div>
      <div class="at-help">点城印查省镇，点船标查航次。同处的船可轮流点选。世家间的点划线表示结盟。</div>
    </div>`;
    return {...geo,bar,panel};
  }

  function attach(g,root,render){
    const v=state(g),box=root.querySelector('.at-wrap');
    if(!box)return;
    const $=q=>box.querySelector(q),vp=$('#wm-viewport'),stage=$('.wm-stage'),list=entries(g);
    const pick=key=>list.find(i=>i.key===key),zlabel=$('.wm-zoom-grp b'),zoom=(z)=>M.clamp(z,1,5);
    const at=act=>$('[data-atlas="'+act+'"]');
    const query=$('#at-query'),sel=$('#wm-select');
    const middle=()=>({
      x:(vp.scrollLeft+vp.clientWidth/2)/stage.offsetWidth*960,
      y:(vp.scrollTop+vp.clientHeight/2)/stage.offsetHeight*660
    });
    function save(){
      if(vp.isConnected&&vp.clientWidth)v.center=middle();
    }
    function scale(z){
      v.zoom=zoom(z);stage.style.width=v.zoom*100+'%';
      zlabel.textContent=Math.round(v.zoom*100)+'%';
      at('zoom:-').disabled=v.zoom<=1;at('zoom:+').disabled=v.zoom>=5;
    }
    function move(p,z){
      scale(z);
      vp.scrollTo(p.x/960*stage.offsetWidth-vp.clientWidth/2,p.y/660*stage.offsetHeight-vp.clientHeight/2);
      save();
    }
    // 视角用地图坐标记录；切换栏目、缩放、展开事件后仍回原处。
    const comfortable=()=>zoom(955/Math.max(1,vp.clientWidth));
    const current=pick(v.pick);
    move(v.center||current,v.center?v.zoom:vp.clientWidth>=750?1:comfortable());
    vp.addEventListener('scroll',save,{passive:true});
    function filter(){
      v.query=query.value;
      const matches=v.query?search(list,v.query):list;
      sel.innerHTML=options(matches,v.query?null:current)||'<option value="">无匹配</option>';
      sel.disabled=at('find').disabled=!matches.length;
    }
    query.addEventListener('input',filter);
    if(!sel.options.length)filter();
    query.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&!e.isComposing&&sel.value){e.preventDefault();select(sel.value,true);}
    });
    sel.addEventListener('change',()=>select(sel.value,true));
    function select(key,locate,keyboard=false){
      const i=pick(key);
      if(!i)return;
      save();v.pick=key;v.region=i.region;v.drawer=false;
      if(locate){
        v.layers[i.layer]=true;v.center={x:i.x,y:i.y};v.zoom=Math.max(v.zoom,comfortable());v.query='';
      }
      render(false);
      const dest=root.querySelector('.at-focus');
      if(keyboard)root.querySelector('.at-hit[data-pick="'+key+'"]')?.focus({preventScroll:true});
      if(dest&&!keyboard)dest.scrollIntoView({block:'nearest'});
    }
    function run(act,keyboard){
      const [k,arg]=act.split(':');
      if(k==='find')return select(sel.value,true,keyboard);
      if(k==='pin')return select(arg,true,keyboard);
      if(k==='toggle'){
        save();v.layers[arg]=!v.layers[arg];render(false);
        root.querySelector('[data-atlas="'+act+'"]')?.focus({preventScroll:true});
      }
      if(k==='region'){
        save();World.handle(g,'region',current.region);v.pick=current.key;render(false);
        const target=root.querySelector('.wm-region-box');
        target?.scrollIntoView({block:'nearest'});
        if(keyboard)target?.querySelector('button:not([disabled])')?.focus();
      }
      if(k==='zoom')move(middle(),Math.round((v.zoom+(arg==='+' ? .4 : -.4))*100)/100);
      if(k==='cam'){
        const [x,y]={all:[480,330],jiangnan:[685,390],north:[650,192],sea:[780,492]}[arg];
        move({x,y},arg==='all'?1:Math.max(1.7,comfortable()*1.15));
      }
    }
    box.addEventListener('click',e=>{
      const a=e.target.closest('[data-atlas]'),p=e.target.closest('[data-pick]');
      if(a)run(a.dataset.atlas,e.detail===0);
      if(p)select(p.dataset.pick,false);
    });
    vp.addEventListener('keydown',e=>{
      const p=e.target.closest('[data-pick]');
      if(p&&['Enter',' '].includes(e.key)){e.preventDefault();select(p.dataset.pick,false,true);}
      if(['+','=','-'].includes(e.key)){e.preventDefault();run('zoom:'+(e.key==='-'?'-':'+'));}
    });
    // 单指仍由浏览器滚动，双指围绕触点中点缩放。
    const distance=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    let pinch=null,drag=null,moved=false;
    vp.addEventListener('touchstart',e=>{
      if(e.touches.length!==2)return;
      const rect=vp.getBoundingClientRect(),[a,b]=e.touches;
      const x=(a.clientX+b.clientX)/2-rect.left,y=(a.clientY+b.clientY)/2-rect.top;
      pinch={dist:Math.max(1,distance(e.touches)),z:v.zoom,x,y,left:vp.scrollLeft+x,top:vp.scrollTop+y};
    },{passive:true});
    vp.addEventListener('touchmove',e=>{
      if(!pinch||e.touches.length!==2)return;
      if(e.cancelable)e.preventDefault();
      scale(pinch.z*distance(e.touches)/pinch.dist);
      const ratio=v.zoom/pinch.z;
      vp.scrollTo(pinch.left*ratio-pinch.x,pinch.top*ratio-pinch.y);save();
    },{passive:false});
    for(const ev of ['touchend','touchcancel'])vp.addEventListener(ev,()=>{pinch=null;});
    vp.addEventListener('pointerdown',e=>{
      moved=false;
      if(e.pointerType!=='mouse'||e.button!==0)return;
      drag=[e.clientX,e.clientY,vp.scrollLeft,vp.scrollTop];
    });
    vp.addEventListener('pointermove',e=>{
      if(!drag||!(e.buttons&1))return;
      const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
      if(!moved&&Math.abs(dx)+Math.abs(dy)<5)return;
      if(!moved)vp.setPointerCapture(e.pointerId);
      moved=true;vp.classList.add('dragging');vp.scrollTo(drag[2]-dx,drag[3]-dy);
    });
    const stop=()=>{drag=null;vp.classList.remove('dragging');};
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])vp.addEventListener(ev,stop);
    vp.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false;}},true);
  }
  return {entries,point,search,frame,attach};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Atlas;
