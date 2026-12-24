/* 山河家谱 · 小像。编号按轮廓、眉眼、发式、发色、肤色、衣饰排列。
 * 传给后代的是底稿 visage。locks 仅供装扮，不参与遗传或人物数值。 */
globalThis.Appearance=(M=>{
 'use strict';
 const limits=[6,8,6,4,4,6];
 const legal=(a,lock=false)=>Array.isArray(a)&&a.length===limits.length&&
   limits.every((n,i)=>Number.isInteger(a[i])&&a[i]>=(lock?-1:0)&&a[i]<n);
 const valid=g=>g.people.every(p=>legal(p.visage)&&(p.locks===undefined||legal(p.locks,true)))&&
   (g.world?.rivals||[]).every(r=>r.bastards.every(b=>legal(b.visage)));
 // 单独的整数混合，不读写剧情随机源。庚帖或外族亲眷用原画编号，入谱后沿用。
 function mix(n){
   n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
   return (n^(n>>>16))>>>0;
 }
 function sketch(p,parents=[]){
   const f=p.face??0;
   let k=mix(317+f*101+p.sex*11);
   if(p.id&&!p.origin)k=mix(k^Math.imul(+String(p.id).replace(/^b/,''),7793)^Math.imul(p.born??p.bornT,313)^p.life);
   const roll=n=>(k=mix(k+127))%n;
   const a=limits.map(roll);
   a[0]=[0,1,2,3,4,p.sex?1:2,p.sex?5:1,3,p.sex?2:4][f]??a[0];
   if(parents.length){
     const i=roll(parents.length);
     // 一方传轮廓，另一方传眉眼。每种部件独立有 1/16 的机会另取一款。
     for(const j of [0,1,3,4]){
       const from=parents[j<2?(i+j)%parents.length:roll(parents.length)];
       a[j]=roll(16)?from[j]:roll(limits[j]);
     }
   }
   return a;
 }
 function ensure(g,p){
   if(p.visage===undefined){
     const parents=p.adopt?[]:(p.parents||[]).map(id=>M.byId(g,id)?.visage).filter(x=>legal(x));
     p.visage=sketch(p,parents);
   }
   return p.visage;
 }
 function foreign(g,b,l){
   const base=M.byId(g,b.parentId)?.visage;
   b.visage??=sketch(b,[base,l&&sketch({face:l.face,sex:l.sex})].filter(x=>legal(x)));
   return b.visage;
 }
 function claim(g,b,p){p.visage=foreign(g,b).slice();}
 function init(g){
   for(const p of g.people)if(p.visage===undefined)ensure(g,p);
   for(const r of g.world?.rivals||[])for(const b of r.bastards)if(b.visage===undefined){
     const q=M.byId(g,b.personId);
     if(q)b.visage=q.visage.slice();
     else foreign(g,b,r.ladies.find(l=>l.id===b.otherId));
   }
 }
 const years=(g,p)=>{const a=M.age(g,p);return a<6?0:a<16?1:a<60?2:3;};
 const role=(g,p)=>p.id&&p.id===g.court?.ruler?8:p.retired?9:p.id&&p.id===g.court?.heir?10:
   p.formerChief?0:Math.max(...p.rank)>0?(p.rank[0]>p.rank[1]?6:7):-1;
 function layers(g,p){
   const v=p.visage||sketch(p),age=years(g,p),clothes=role(g,p);
   const a=v.map((x,i)=>p.locks?.[i]>=0?p.locks[i]:i===5&&clothes>=0?clothes:x);
   const pinned=p.locks?.[2]>=0;
   if(!pinned)a[2]=(a[2]+[2,1,0,3][age])%6;
   return [p.sex,age,...a,+(p.locks?.[3]>=0),+pinned];
 }
 // 画布 144 × 180。颈心 (72,111)，发髻 (72,28)，耳根 (39,78)/(105,78)，
 // 眉眼 (54,76)/(90,76)，下颌 (72,114)，交领 (72,138)。各龄以颈心为锚。
 const faces=[
   'Q39 92 49 101Q63 114 72 114Q81 114 95 101Q105 92 105 77',
   'Q35 96 50 106Q61 113 72 113Q83 113 94 106Q109 96 105 77',
   'L42 96Q44 103 57 110Q63 114 72 114Q81 114 87 110Q100 103 102 96L105 77',
   'Q42 102 55 110Q65 118 72 118Q79 118 89 110Q102 102 105 77',
   'L45 98L61 111Q72 118 83 111L99 98L105 77',
   'Q38 91 54 102L66 112Q72 117 78 112L90 102Q106 91 105 77'
 ];
 const hairInk=[['#181a20','#46444a'],['#372624','#704637'],['#422e29','#986045'],['#383d42','#737574']];
 const skins=[['#fff3df','#ebb697'],['#ffe7ce','#dc9e81'],['#f6d2ad','#c18563'],['#eaba8a','#ad694b']];
 const dyes=[['#245d59','#7daf99'],['#3b5369','#8faac1'],['#943e35','#d78264'],['#755177','#c3a0bd'],
   ['#936335','#dbb476'],['#445c48','#9fa689'],['#9c2c25','#e46546'],['#223546','#59718a'],
   ['#b37618','#ffdf6d'],['#654434','#c9894a'],['#773331','#eaa255']];
 const black='#382823',gold='#efc56f',rice='#fff1cf',jade='#6fc6aa';
 const path=(d,fill='none',stroke='none',sw=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const line=(d,c=black,w=1)=>path(d,'none',c,w);
 const oval=(x,y,rx,ry,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"/>';
 const dot=(x,y,r,c)=>oval(x,y,r,r,c);
 const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>';
 const mirror=s=>s+group('translate(144) scale(-1 1)',s);
 const flower=(x,y,c)=>group('translate('+x+' '+y+')',
   [0,72,144,216,288].map(a=>group('rotate('+a+')',oval(0,-3,2.2,3.1,c))).join('')+dot(0,0,1.8,gold));
 const wash=(id,a,b,radial=false)=>'<'+(radial?'radialGradient':'linearGradient')+' id="'+id+'" '+
   (radial?'cx=".43" cy=".55" r=".62"':'x2=".82" y2=".46"')+'><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></'+(radial?'radialGradient':'linearGradient')+'>';
 // 眉头、眉峰、眼尾、眼睑开合和瞳仁独立于年龄。坐标为左眼，另一侧镜像。
 const gaze=[[64,61,0,5,3.4],[65,64,2,6,3.8],[64,57,-2,4,3],[62,62,1,3,2.8],
   [65,58,-3,5,3.3],[66,60,1,7,4],[63,56,-1,6,3.5],[66,64,-1,3,2.6]];
 function eyes(eye,f,age,h,lite){
   const [b,c,t,r,u]=gaze[eye],a=75+t;
   const lid='M44 '+a+'Q53 '+(75-r)+' 63 76';
   const arch=age<2?b:c;
   const brow='M42 '+(b+2)+'Q49 '+(arch-3)+' 62 '+(b+1)+'L62 '+(b+(f||age<2?3:4))+'Q47 '+(arch-1)+' 42 '+(b+2);
   const ink=path(brow,h)+path(lid+'Q54 '+(75+r)+' 44 '+a,'#fff4e4')+
     oval(54,75.3,u,r*.57,'#664235')+dot(54,74.9,u*.66,'#271c19')+
     path(lid+'Q52 '+(73-r)+' 42 '+(a-1),black)+line(lid,black,1.1)+dot(55.3,74,.95,'#fff')+
     (lite?'':line('M45 '+(a-2.9)+'Q52 '+(72-r)+' 59 72M47 78Q51 '+(76+r*.45)+' 57 '+(76+r*.33),'#995d47',.68));
   return mirror(age<2?group('translate(54 '+(age?76:79)+') scale('+(age?'1.04 1.10':'1.09 1.23')+') translate(-54 -75)',ink):ink);
 }
 function draw(features,lite=false,key='a'){
   const [f,age,face,eye,hair,color,skin,cloth,lockedColor,pinned]=features;
   const [ink,shine]=hairInk[color],[light,dark]=skins[skin],[base,pale]=dyes[cloth];
   const old=age===3,kid=age===0,teen=age===1,royal=cloth===8||cloth===9;
   const grey=old&&!lockedColor;
   const h=grey?['#62605b','#7b6c61','#958678','#b7b5ac'][color]:ink,glow=grey?'#e8dfcf':shine;
   const ref=n=>'url(#'+key+n+')',inkWash=ref('h'),skinWash=ref('s'),silk=ref('c');
   const defs=wash(key+'h',glow,h,true)+wash(key+'s',light,dark,true)+wash(key+'c',pale,base)+
     (lite?'':wash(key+'b',kid?'#e57b674f':'#ca534439','#dc887400',true));
   const edge=royal?'#ffe792':gold;
   const robe=path('M55 110Q40 120 17 128Q2 135 0 164V180H144V164Q142 135 127 128Q104 120 89 110',silk,base)+
     path('M53 113L90 154L75 169L40 119L50 113M92 112L105 119L53 180H34Z',base)+
     path('M52 108L79 138L72 146L46 113ZM92 108L98 113L45 180H34Z','#fff8e6',base)+
     line('M42 117L68 151M102 117L52 179',edge,2)+
     (lite?'':mirror(line('M10 176Q17 147 13 140M18 166L24 131M41 154L28 129',base,1.3)+
       line('M23 151q-6-5-9 2q-1 6 4 5q3-1 0-3M21 149q8-9 11-4q4 6-3 7q-3 1-2-3M24 150q-1-8 6-11',edge,.9)))+
     (kid?path('M38 127Q72 151 106 127L106 146Q74 179 38 146Z',base,edge,2)+flower(72,148,edge):
      royal?mirror(line('M122 156q-18-7-10-14q6-4 10 3q-8 2-6-2M119 153q10-9 13 0q-4 6-9 4q-10-3-12 7',edge,2)):'');
   const neck=path('M55 94L56 112L72 132L88 112L89 94',dark)+path('M57 110L72 131L84 116L73 119Z',light);
   const folds=lite?'':mirror(line('M6 177Q10 149 15 140M17 169L22 143M117 130Q124 152 123 167M110 132Q117 146 126 153','#fff6cf56',.8)+
     line('M13 178Q15 166 20 159M28 178Q28 153 22 140M37 151Q35 139 31 132M109 175L112 159L123 167','#26171236',1.2));
   const ear=mirror(oval(39,79,6,10,dark)+line('M37 76Q35 70 41 77L39 83','#a3654e',1.1));
   const scalp=path('M36 75Q25 24 72 22Q119 24 108 75L103 93H41Z',inkWash,h,1.5);
   const cheeks=kid?'Q35 94 '+(42+face)+' 101Q56 '+(113+face%2)+' 72 '+(113+face%3)+'Q88 '+(113+face%2)+' '+(102-face)+' 101Q109 94 105 77':faces[face];
   const skinPath='M39 77'+cheeks+'Q106 35 72 34Q38 35 39 77Z';
   const marks=old?mirror(line('M37 74l6 2-6 2m3 4l7-2M47 81q7 5 13 1M63 90q-5 1-6 10M56 56l13 1M53 53l14 1','#976854',.8)):'';
   const beard=old&&!f?path('M49 100Q55 113 72 109Q89 113 95 100Q92 123 73 133Q52 123 49 100',inkWash)+
     mirror(path('M71 94Q62 93 55 105L69 98',h)+line('M62 110q3 13 11 18M55 109q2 10 7 13',glow,.9)):'';
   const facePart=path(skinPath,skinWash,'#975741',.85)+
     (lite?'':mirror(oval(50,kid?89:86,13,7,ref('b'))))+
     eyes(eye,f,age,old?'#63554c':ink,lite)+marks+
     (kid?line('M70 88q2 2 5 0','#a26752'):path('M73 74Q71 85 68 88L73 90L76 89L72 87Z',dark)+line('M67 88Q71 91 75 89M77 88l1 1','#8c503c',.8))+
     group('translate(72 98) scale('+(kid?'.74':teen?'.87':'1')+') translate(-72 -98)',
       path('M62 97Q68 97 70 96L72 97L74 96Q76 97 82 97Q72 '+(f?'107':'104')+' 62 97',f?'#be5044':'#bb6a55')+
       line('M62 97Q72 '+(eye%3?100:102)+' 82 97','#85392f',.9)+line('M69 100h5','#ffc5a7',.8))+beard;
   const bun=(x,y,r)=>oval(x,y,r,r*.88,inkWash)+line('M'+(x-r*.69)+' '+y+'q4-'+Math.floor(r*.65)+' '+r+'-'+Math.floor(r*.4),glow,1.5);
   const double=(kid&&hair%2===0)||f&&hair===0||teen&&hair===1;
   const top=double?mirror(bun(39,33,10+hair%3*2)+line('M31 42L48 35',edge,2.4)):
     f&&hair===3?mirror(oval(58,27,13,18,inkWash)+dot(48,29,2,rice))+bun(72,19,16):
     f&&hair===5?bun(95,28,18):bun(72,20,(kid?9:12)+hair%3*2)+
     path('M56 23L87 23L85 30L59 30Z',base,edge,1.5);
   const part=hair%3;
   const fringe=path(['M36 70Q27 23 71 26Q115 20 108 68Q92 59 69 42Q57 53 43 58L40 80Z',
     'M35 73Q27 25 72 24Q119 25 108 72L100 56L79 58L75 49L73 58L51 57L49 51L43 59L40 78Z',
     'M36 73Q25 25 71 23Q118 26 108 75Q101 45 87 37Q68 53 40 60L39 78Z'][part],inkWash)+
     (lite?'':mirror(line('M38 55Q40 35 68 30M38 47Q42 36 54 33M35 66Q31 45 43 37',glow,.86)+
       line('M42 55Q37 79 44 87M41 88Q38 96 43 100',h,.87)));
   const pair=mirror(line('M46 46L26 26M46 43L25 32',gold,1.5)+flower(27,28,rice)+dot(25,34,2.4,jade));
   const plait=mirror(path('M38 66Q14 110 38 149Q35 124 44 99Z',inkWash)+
     line('M36 80Q25 109 34 132M39 99L36 125',glow,1.1));
   const tail=hair===1&&f?mirror([0,1,2,3,4,5].map(i=>oval(35-i*1.5,88+9*i,7-i*.5,8,inkWash)).join('')+
     path('M27 132L19 155L32 147Z',h)+line('M22 137L30 139',edge,3)):
     hair===2||hair===5?plait:'';
   const kerchief=path('M34 55Q37 29 40 14L69 10L104 15Q107 26 110 55Q73 34 34 55Z','#25353b','#1c282f',1.5)+
     line('M37 47Q67 31 108 47M71 13L71 39','#627575',1.5)+dot(72,41,4,gold)+dot(72,41,2.5,jade);
   const band=path('M34 48Q68 31 110 47L108 58Q75 42 35 57Z',hair===5?'#8b3027':base,edge,1.2)+
     path('M66 44L72 39L78 44L72 50Z',jade,edge);
   const pin=f?flower(39,46,[rice,jade,'#ef877c'][part])+line('M34 47v19',gold)+dot(34,67,2,jade):
     double?mirror(line('M31 35l-3 22m7-19l-3 13','#b94332',2.2)):
       line('M51 29L95 21',gold,2)+dot(95,21,2.5,jade);
   const trim=hair===3&&!f?kerchief:hair===5&&f?flower(100,35,'#e6725d')+flower(110,40,rice)+
     line('M111 45v34M115 44v27',edge)+dot(111,81,2.3,jade)+dot(115,72,2,rice):
     hair>=4?pin+band:hair===3?pair+mirror(flower(51,36,'#e7866f')):hair===2&&f?pin+pair:pin;
   const strands=lite?'':mirror(line('M36 56Q36 41 49 36M36 48Q41 34 56 32M42 51Q41 43 47 40M63 29Q51 30 46 32','#fff6d32c',.86)+
     line('M40 57Q38 75 45 86M43 54Q40 64 45 73',h,.85));
   const crown=royal?path('M53 35L49 19L61 25L72 13L83 25L95 19L91 35Z',cloth===8?'#c4862d':'#57422f',edge,1.7)+
     dot(72,28,4,'#a73322')+line('M53 33L91 33',edge,2):'';
   const head=top+scalp+ear+facePart+fringe+strands+(royal&&!pinned?crown:trim);
   const scale=['1.12 .95','1 .98','1 1','1 1'][age];
   return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 180" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+
     group('translate(72 111) scale('+(kid?'.81':teen?'.92':'1')+' 1) translate(-72 -111)',neck+robe+folds)+tail+
     group('translate(72 111) scale('+scale+') translate(-72 -111)',head)+'</svg>';
 }
 function svg(g,p,mode='standard'){return draw(layers(g,p),mode==='lite','v'+(Number.isSafeInteger(p.id)?p.id:0));}
 // 族谱高频重绘只传短地址。等待当前整批节点插入后，再释放离屏的旧画。
 const cache=new Map();
 let trimTimer=null;
 function trim(){
   trimTimer=null;
   const inView=new Set(Array.from(document.querySelectorAll('.likeness[data-af]'),el=>el.dataset.af));
   for(const [key,url] of cache){
     if(cache.size<=160)break;
     if(inView.has(key))continue;
     URL.revokeObjectURL(url);cache.delete(key);
   }
 }
 if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('pagehide',event=>{
   // 由浏览器保留在前进/后退缓存中的页面仍要使用这些地址。
   if(event.persisted)return;
   clearTimeout(trimTimer);trimTimer=null;
   for(const url of cache.values())if(url.startsWith('blob:'))URL.revokeObjectURL(url);
   cache.clear();
 });
 function source(config,lite,key){
   const blob=typeof document!=='undefined'&&typeof URL.createObjectURL==='function';
   if(!cache.has(key)){
     const xml=draw(config,lite);
     if(blob)cache.set(key,URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'})));
     else{
       if(cache.size>=160)cache.delete(cache.keys().next().value);
       cache.set(key,'data:image/svg+xml,'+encodeURIComponent(xml).replace(/'/g,'%27'));
     }
   }
   if(blob&&cache.size>192&&trimTimer===null)trimTimer=setTimeout(trim,150);
   return cache.get(key);
 }
 function legacy(g,p){
   const a=M.age(g,p),stage=a<2?0:a<6?1:a<16?2:a<38?3:a<60?4:5;
   return Number.isInteger(p.outfit)&&(p.outfitStage??3)===stage;
 }
 function portrait(g,p,cls='',oldPortrait,mode='standard'){
   if(legacy(g,p)||p.visage!==undefined&&!legal(p.visage))return oldPortrait(p,cls);
   const config=layers(g,p),lite=mode==='lite',key=config.join('.')+lite;
   return '<span aria-hidden="true" class="portrait likeness '+cls+'" data-af="'+key+'" style="background-image:url(\''+source(config,lite,key)+'\')"></span>';
 }
 // 纪念页仅带人物所选的画格。手动旧画若未能解码则保留本人的底稿小像。
 async function exportPortrait(g,p,oldPortrait,mode='standard'){
   if(!legacy(g,p)||typeof document==='undefined')return svg(g,p,mode);
   try{
     const match=/background-image:var\(--(people|young|stages|faces|mature|royals)\);background-position:([\d.]+)% ([\d.]+)%/.exec(oldPortrait(p));
     if(!match)return svg(g,p,mode);
     const [,sheet,x,y]=match,col=Math.round(+x*3/100),row=Math.round(+y/100);
     const value=getComputedStyle(document.documentElement).getPropertyValue('--'+sheet).trim();
     const raw=/^url\(["']?([^"')]+)["']?\)$/.exec(value)?.[1];
     if(!raw||col<0||col>3||row<0||row>1)return svg(g,p,mode);
     const url=new URL(raw,document.baseURI);
     if(url.protocol!=='blob:'&&url.href!==new URL(sheet+'.webp',document.baseURI).href)return svg(g,p,mode);
     const img=new Image();img.src=url.href;
     await img.decode();
     const canvas=document.createElement('canvas');
     canvas.width=216;canvas.height=270;
     const w=img.naturalWidth/4,h=img.naturalHeight/2;
     canvas.getContext('2d').drawImage(img,col*w,row*h,w,h,0,0,216,270);
     return '<img alt="" width="144" height="180" src="'+canvas.toDataURL('image/png')+'">';
   }catch{return svg(g,p,mode);}
 }
 const fields=['轮廓','眉眼','发式','发色','肤色','衣饰'];
 function titles(f,age){
   return [
     ['鹅蛋','团圆','方颐','长圆','棱角','瓜子'],
     ['平眉','杏眼','远山','笑眼','剑眉','含露','长眉','细眸'],
     f?['双丫髻','垂双辫','花钿髻','飞云髻','锦抹额','斜簪花']:
       [age?'束发':'总角','齐额','垂髫','儒巾','横带','赤帻'],
     ['乌黑','墨褐','栗棕','烟灰'],
     ['象牙','暖杏','蜜色','麦色'],
     ['松青','黛蓝','榴红','丁香','秋香','松烟','文官绯袍','武官青袍','御用衮服','退居常服','皇储礼服']
   ];
 }
 function familyNote(g,p){
   if(p.adopt)return '收养入谱，轮廓与眉眼另绘。';
   const parents=(p.parents||[]).map(id=>M.byId(g,id)).filter(Boolean);
   if(!parents.length)return '底稿取自本人的原有脸型。';
   const near=[0,1].map(i=>parents.filter(q=>q.visage?.[i]===p.visage[i]));
   const note=a=>a.length?'似'+a.map(q=>q.name).join('与'):p.bastard?'未似本家':'自成一格';
   if(near[0].length===near[1].length&&near[0].every((p,i)=>p===near[1][i]))
     return '轮廓和眉眼'+note(near[0])+'。';
   return '轮廓'+note(near[0])+'，眉眼'+note(near[1])+'。';
 }
 function open(g,p,{dialog,persist,details,oldPortrait,mode='standard'}){
   if(!p||p.death!=null)return;
   const auto=layers(g,{...p,locks:null}).slice(2,8),age=years(g,p),names=titles(p.sex,age);
   const controls=fields.map((label,i)=>{
     const opts=['随龄 · '+names[i][auto[i]],...names[i].slice(0,limits[i])];
     return '<label>'+label+'<select name="part'+i+'">'+opts.map((option,n)=>
       '<option value="'+(n-1)+'"'+((p.locks?.[i]??-1)===n-1?' selected':'')+'>'+option+'</option>').join('')+'</select></label>';
   }).join('');
   dialog('绘制小像',
     '<section class="af-paint"><div class="af-preview"><div id="afFigure"></div><div><h3></h3><small class="af-age"></small><p class="af-family"></p></div></div>'+
     '<div class="af-fields">'+controls+'</div><p class="muted">选定部件会一直保留。“随龄”跟随底稿、年龄与身份变化。装扮不改变长相数值或子女遗传。'+
       (p.outfit!=null?'确认后以小像替换旧画。':'')+'</p>'+
     '<div class="af-actions"><button type="button" class="light" id="afReset">恢复原貌</button>'+
       '<button type="button" class="solid" id="afApply">确认小像</button></div>'+
       '<button type="button" class="plainLink" id="afCancel">不改动，返回人物</button></section>','atelier');
   const root=document.querySelector('.af-paint');
   root.querySelector('h3').textContent=p.name;
   root.querySelector('.af-family').textContent=familyNote(g,p);
   const boxes=Array.from(root.querySelectorAll('select'));
   const locks=()=>boxes.map(b=>Number(b.value));
   function preview(){
     const a=locks(),candidate={...p,locks:a,outfit:null};
     root.querySelector('#afFigure').innerHTML=portrait(g,candidate,'',oldPortrait,mode);
     root.querySelector('.af-age').textContent=['幼年','少年','成年','老年'][age]+' · '+M.age(g,p)+' 岁 · 锁定 '+a.filter(x=>x>=0).length+' 项';
     boxes.forEach(box=>box.classList.toggle('af-locked',box.value!=='-1'));
   }
   root.addEventListener('change',preview);
   root.querySelector('#afReset').onclick=()=>{for(const b of boxes)b.value='-1';preview();};
   root.querySelector('#afApply').onclick=()=>{
     const a=locks();
     if(!legal(a,true))return;
     if(a.some(v=>v>=0))p.locks=a;else delete p.locks;
     delete p.outfit;delete p.outfitStage;
     persist();details(p);
   };
   root.querySelector('#afCancel').onclick=()=>details(p);
   preview();
 }
 return {valid,ensure,foreign,claim,init,layers,svg,portrait,open,legacy,exportPortrait};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Appearance;
