/* 掌家有方 · 小像。编号按轮廓、眉眼、发式、发色、肤色、衣饰排列。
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
   return [p.sex,age,...a,+(p.locks?.[3]>=0),+pinned,+(age===2&&M.age(g,p)>=34)];
 }
 // 掌家有方 · 古风二次元小像。以六格试绘为比例稿，统一面向右侧制版。
 // 坐标为 512×640，颈心 (259,350)。以整个人物为单位转向，近眼和远眼分别绘制。
 const hairInk=[['#382a29','#241c20','#503d37'],['#51332a','#321e1b','#704434'],
   ['#774a38','#4d3027','#935c43'],['#424349','#2c2e36','#626269']];
 const skinTones=[['#ffe6cd','#edb696'],['#ffdab6','#e8a87d'],['#ffce9f','#db9568'],['#eeb384','#bf7754']];
 const dyes=[['#547166','#334a42','#94b5a2'],['#475776','#2d374f','#91a6bd'],
   ['#cf6d53','#a34a3a','#f3b07a'],['#8a708d','#624c69','#d4a8b8'],
   ['#d79849','#ac6437','#f7c373'],['#81967c','#546d59','#bdd0a4'],
   ['#b33e34','#822a27','#e19551'],['#394960','#222f45','#8396a2'],
   ['#d59531','#ae561f','#ffdf6d'],['#a6724b','#714337','#dfb373'],['#973f34','#63272b','#f7c465']];
 const ink='#3b231e',paper='#fff2d9',red='#b84730',jade='#96bca0';
 const path=(d,c='none',s=ink,w=3.1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
 const fill=(d,c)=>path(d,c,'none',0);
 const line=(d,c=ink,w=2.6)=>path(d,'none',c,w);
 const oval=(x,y,rx,ry,c,s='none',w=2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
 const dot=(x,y,r,c,s)=>oval(x,y,r,r,c,s);
 const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>';
 const move=(x,y,s)=>group('translate('+x+' '+y+')',s);
 const tilt=(a,x,y,s)=>group('rotate('+a+' '+x+' '+y+')',s);
 const flower=(x,y,c)=>move(x,y,[0,72,144,216,288].map(a=>tilt(a,0,0,oval(0,-11,7,10,c,'#775031',1.8))).join('')+dot(0,0,5,'#ae5b27'));
 // 下颌六型，轮廓来自底稿。幼龄保留颌宽差异，但缩短下庭、抬高面颊。
 const jaw=[
  'C380 298 349 337 309 368Q298 377 284 371Q206 334 182 281',
  'C386 312 338 362 290 365Q211 356 179 282',
  'Q380 308 351 346L315 369Q302 377 278 369L207 329Q194 319 180 281',
  'C374 309 344 359 312 383Q301 392 288 385Q211 340 187 282',
  'L368 305Q365 324 327 361L303 375Q295 379 281 372L215 334L182 281',
  'Q379 305 344 336L309 371Q299 383 287 376Q206 333 188 279'
 ];
 // 眉峰、眉尾、眼裂开合、上扬幅度、瞳仁、眉头，左右眼受透视单独定位。
 const expressions=[
  [0,-1,1,0,15,1],[3,4,1.15,1,17,-3],[8,1,.93,-4,14,-5],[1,0,.78,4,14,-1],
  [6,-6,.91,-5,14,6],[5,3,1.08,2,16,0],[3,-4,.97,-2,15,3],[1,2,.83,0,13,0]
 ];
 function eyes(key,index,f,age,h,lite){
   const [peak,tail,height,slant,iris,brow]=expressions[index];
   const child=age===0,teen=age===1,old=age===3,soft=f||teen||child;
   const happy=old&&(index===3||index===6||index===1);
   const browColor=old?h:'#382622',pen=old?'#765a45':ink;
   const eyebrow=soft?3.4:9,dy=child?12:teen?5:0;
   const near=soft?-46:-26,far=soft?-40:-27;
   let result=move(0,dy,
     path('M208 '+(226+near+tail)+'Q237 '+(205+near-peak)+' 294 '+((soft?213:225)+near+brow)+'l-4 '+eyebrow+'Q236 '+(211+near-peak+eyebrow)+' 208 '+(226+near+tail)+'Z',browColor,pen,1.7)+
     path('M328 '+((soft?211:219)+far+brow)+'Q357 '+(195+far-peak)+' 377 '+(211+far+tail)+'Q360 '+(204+far-peak)+' 330 '+((soft?211:219)+far+brow+eyebrow)+'Z',browColor,pen,1.7));
   const open=height*(child?1.46:teen?1.22:f?1.01:old?.84:.85);
   for(const side of [0,1]){
     const cx=side?354:262,cy=(side?218:231)+dy,x=side?.95:1;
     const lid=side?'M-25 8Q-12 -18 19 -16L26 -21':'M-41 -14L-33 -10Q-7 -26 28 3';
     const shape=side?'M-25 8Q-9 -15 19 -15Q23 3 12 11Q-4 14 -25 8Z':'M-33 -10Q-3 -23 28 3Q22 15 -8 14Q-24 10 -33 -10Z';
     const id=key+'i'+side;
     const pupil=(side?5:8)+(index%3),k=child?1.23:teen?1.1:1;
     let eye=happy?fill(side?'M-23 7Q1 -25 23 -7Q3 -9 -23 7':'M-35 0Q-2 -34 29 7Q-4 -11 -35 0',ink):
       '<defs><clipPath id="'+id+'">'+fill(shape,'white')+'</clipPath></defs>'+
       fill(shape,'#fff7e9')+
       '<g clip-path="url(#'+id+')">'+oval(pupil,0,iris*k*(side?.77:1),iris*1.23,'#57321f')+
       (lite?'':oval(pupil,10,iris*k*(side?.58:.82),iris*.73,'#92562b'))+
       oval(pupil,-3,iris*k*(side?.53:.66),iris*.96,'#341f19')+
       dot(pupil-5,-7,child||teen?3.4:2.7,'#fffaee')+'</g>'+
       line(side?'M-19 10Q-2 14 10 11':'M-22 8Q-7 16 12 12','#9e5942',1.45)+
       line(lid,ink,soft?2.8:3.2)+fill(side?'M-25 8Q-8 -23 27 -21L18 -14Q0 -14 -25 8':'M-42 -13Q-3 -31 29 4Q-4 -18 -30 -9Z','#35211a');
     if(!lite)eye+=line(side?'M-20 -9Q-10 -21 9 -22':'M-23 -22Q-2 -29 14 -16','#ae674c',1.3);
     if(f&&!old&&!child)eye+=line(side?'M18 -16l5 -9':'M-32 -12l-6 -10',ink,2);
     // 降低远眼外眦；幼童圆睁，少年放松。只调眼白和眼睑的比例，不作左右镜像。
     const angle=side?12-slant+(soft?3:0):slant-(soft?13:6);
     result+=move(cx,cy,group('rotate('+angle+') scale('+(x*k)+' '+open+')',eye));
   }
   return result;
 }
 function clothes(f,age,cloth,skin,shadow,lite){
   const [c,d,edge]=dyes[cloth],official=cloth>=6,high=(f||age===0)&&!official;
   const collar=official?'#452d29':'#503127';
   let body=path('M-16 640L-8 535Q7 478 62 453L180 396L200 366L317 354L343 393L455 449Q514 474 529 553L535 640Z',c,collar,4);
   body+=fill('M38 641Q54 584 57 468Q95 527 98 640M123 427L206 583L133 513L106 440M461 455Q443 558 464 640H520L516 536Q488 508 461 455M330 386L398 424L295 558Z',d);
   if(!lite)body+=line('M58 470Q83 512 90 542M454 458Q434 510 441 565M426 478L409 519',collar,2.4);
   body+=path('M194 277Q213 352 180 398Q218 454 274 477L330 399Q302 346 319 298Z',skin)+
     fill('M197 300Q211 367 185 391L250 444L213 379Q232 341 315 383L307 306Z',shadow);
   if(high){
     body+=path('M175 378Q220 405 280 449Q293 417 321 375L344 401L279 476L163 410Z',paper,collar,2.4)+
       path('M163 384Q275 434 280 466Q286 433 326 383L352 411Q319 442 290 493V640H274L275 495Q244 474 153 422Z',c,collar)+
       line('M168 396Q259 439 281 479Q293 446 333 399',edge,5)+
       path('M278 490q-18 -15 -27 -4q-2 10 27 8h9q25 6 25 -6q-1 -8 -23 1Z',edge,collar,2.5)+dot(285,491,6,c,collar);
   }else{
     body+=path('M193 353L286 471L258 519L161 395Z',paper,collar)+
       path('M169 375L271 499L245 539L141 409Z',c,collar)+
       path('M310 354Q285 428 129 644H194L345 397Z',paper,collar)+
       path('M335 369L153 640H217L360 407Z',c,collar)+
       line('M344 390L179 640M162 391L227 474',edge,official?8:4);
     if(official)body+=path('M211 640V533H386V640',d,collar,3)+line('M221 640V543H376V640',edge,4)+
       line('M243 580Q270 573 292 590L306 568Q310 562 330 569Q313 571 312 588L355 577L336 597L309 605L283 629L286 605Z',edge,5)+
       dot(343,561,8,cloth===8?'#ffdf6d':'#f4c27e');
   }
   return body;
 }
 function hairParts(f,age,hair,h,shade,glow,cloth,pinned,lite){
   const old=age===3,kid=age===0,teen=age===1;
   const bandColor=kid?['#c24836','#718d64','#df9746',f?'#9780a1':'#25353b','#418479','#972d24'][hair]:hair===5&&!f?red:dyes[cloth][2];
   const formal=!pinned&&(cloth===8||cloth===9||cloth===10);
   const buns=!formal&&(kid||f&&hair===0||teen&&hair===1&&!f);
   const clothCap=!f&&hair===3&&!kid;
   const cap=!formal&&(clothCap||(!pinned&&!f&&cloth===6&&!kid));
   const shaft=old?'#ad7344':'#89502e';
   const pin=(x,y)=>move(x,y,path('M-63 -8L62 4Q72 10 61 15L-64 -2Z',shaft,ink,2)+dot(-62,-6,7,jade,ink));
   function bun(x,y,r){
     return move(x,y,group('scale('+(r/50)+')',path('M-49 2C-50 -42 3 -55 32 -32Q67 -9 32 28Q-17 59 -49 2Z',h)+
       fill('M-48 4Q-24 25 8 9Q28 6 46 -10Q50 10 21 32Q-21 48 -48 4',shade)+
       (lite?'':line('M-27 22Q-50 -12 -9 -39M-21 10Q-9 -35 33 -27',glow,4))+
       path('M-38 18Q-7 34 31 16L41 27Q6 46 -40 31Z',bandColor,ink,2)));
   }
   let back='',front='',acc='';
   if(buns){
     back=bun(126,110,47+hair%3*4)+bun(302,68,47+hair%2*7);
   }else if(f){
     back=bun(117,137,69)+bun(214,83,67);
     if(hair===3)back+=bun(247,59,55);
     if(hair===5)back+=bun(100,89,48);
   }else if(!cap&&!formal)back=bun(224,64,57)+pin(226,65);
   if(f&&hair!==1&&!buns)back+=path('M112 94C30 128 50 202 69 220C34 280 74 343 153 328L222 283Z',h)+
      fill('M61 194Q76 224 128 211Q87 282 168 304Q73 340 64 261Q61 237 74 220Z',shade);
   if(!f&&hair===2&&!kid)back+=path('M134 161Q86 277 115 337Q129 368 97 443Q172 409 182 354Q170 426 214 440L252 246Z',h);
   if(f&&hair===1&&!buns){
     for(const [x,k] of [[124,-1],[361,1]])for(let i=0;i<6;i++){
       back+=oval(x+i*k*5,280+26*i,21-i,23,h,ink,3);
       if(i===5)back+=path('M'+(x+i*k*5-10)+' 406l-8 82l18 -14l11 13l3 -82Z',bandColor,ink,2);
     }
   }
   const base=path('M156 308C86 259 68 137 160 90C232 42 348 76 375 153Q392 184 371 240L280 293L172 323Z',h,ink,4);
   back+=base;
   const tuft=path('M114 248C59 159 130 62 234 70Q305 58 362 123Q386 152 384 199L356 168Q322 144 281 141Q224 142 188 176L163 249L150 229L128 219Z',h);
   const split=path('M110 239C54 175 106 84 208 73Q272 48 313 91Q380 101 390 192Q372 157 325 145L312 122Q289 159 259 170L274 146Q203 213 153 210L143 253L123 219Z',h);
   const fringe=path('M110 250C47 173 118 70 201 74Q241 56 284 80Q355 76 389 136L365 130Q397 159 396 211Q384 175 349 155L354 177L320 149L308 193L296 158L281 189Q278 133 250 122Q256 173 208 207L219 174L179 203L158 248L142 210Z',h);
   const smooth=path('M106 251Q63 203 108 144C108 92 176 39 253 80C333 46 388 121 389 181Q373 150 316 137Q286 134 258 113Q234 175 173 185L155 264Q125 195 106 251Z',h);
   front=kid?[fringe,split,fringe,tuft,fringe,split][hair]:[old?tuft:split,f?split:fringe,f?smooth:split,f?smooth:tuft,tuft,f?smooth:tuft][hair];
   front+=fill('M101 176Q119 214 175 189L157 235Q137 215 111 235Q98 209 101 176',shade);
   if(!lite){
     front+=line('M137 164Q161 109 227 99M184 105Q214 88 263 93M296 98Q343 115 358 143',glow,4);
     if(old)front+=line('M115 178Q126 121 178 99M139 188Q172 171 190 139M182 135Q212 111 239 110M308 113Q334 117 364 150','#fff4d9',3.4);
     if(f&&!kid)front+=line('M185 163C130 221 226 247 163 327M353 145Q398 196 382 260',h,3);
   }
   if(buns){
     acc+=path('M121 138C96 178 98 286 61 338L48 313L32 315Q72 267 99 139Z',bandColor,ink,2.4)+
       path('M120 141Q118 216 90 276L80 255L72 249Q102 203 104 133Z',bandColor,ink,2.3)+
       path('M92 131Q53 92 73 156L100 151Q125 171 132 113Q121 108 92 131Z',bandColor,ink,2.3)+
       dot(100,142,10,bandColor,ink);
     if(hair===1||hair===3)acc+=flower(106,139,'#f9d3a4');
   }else if(f&&hair!==4){
     acc+=line('M58 109L153 153','#6d402b',10)+line('M58 109L153 153','#dca44a',5)+
       flower(117,137,hair===5?'#fc9182':'#ffc96e');
     if(hair===5)acc+=line('M112 149L80 236M93 175L73 213','#ab6d35',3)+dot(80,236,7,jade,ink);
   }
   if(!formal&&(hair===4||hair===5&&(!f||kid)||kid&&hair===3))acc+=path('M107 165Q243 79 371 135L379 170Q261 115 108 202Z',bandColor,ink,3)+
     path('M257 127L276 104L301 127L278 150Z',paper)+dot(278,127,9,jade,ink);
   if(!formal&&!f&&hair===5&&!kid)acc+=path('M111 183Q53 248 70 337L84 318L106 333Q78 256 129 184Z',red,ink,3);
   if(cap)acc+=path('M125 73L52 275L148 228L214 66Z','#4a3836')+path('M122 213L113 131L134 55Q225 15 326 25L370 89L379 155Q247 108 122 213Z',hair===3?'#25353b':'#3a3033',ink,4)+
     fill('M134 56L178 91L153 189L122 209L114 133Z','#1c2228')+
     line('M114 131Q198 56 354 66M134 55L154 103','#1e1518',4);
   if(!f&&hair===3&&!kid)acc+=fill('M125 208Q186 144 269 143Q177 168 124 219Z',shade);
   if(formal){
     const rim=cloth===9?'#c59259':'#ffdf6d';
     acc=path('M113 133Q95 39 152 25Q238 3 265 71L138 142Z','#352c2d')+
       path('M111 190Q105 105 155 74Q237 24 317 57Q366 80 377 148Q252 103 111 190Z','#282732')+
       line('M121 173Q252 90 368 135M144 161Q144 88 191 59M342 125Q340 80 304 57',rim,5)+
       path('M232 85L291 81L297 123L239 132Z','#ad672c',ink,2)+
       dot(265,105,17,rim,ink)+dot(265,105,10,cloth===10?jade:'#ac372b');
   }
   return {back,front:front+acc};
 }
 function draw(features,lite=false,key='a'){
   const [f,age,face,eye,hair,color,skin,cloth,lockedColor,pinned,mature]=features;
   const old=age===3,kid=age===0,teen=age===1;
   const [h,b,g]=old&&!lockedColor?[['#d3c1b6','#ac9488','#ede2d7'],['#b6a092','#927d70','#ddc9b7'],
     ['#c4a690','#a7826c','#ebd4c0'],['#bcbac0','#95919a','#dfd9d6']][color]:hairInk[color];
   const [light,dark]=skinTones[skin],outline='#683927';
   const {back,front}=hairParts(f,age,hair,h,b,g,cloth,pinned,lite);
   const soft=kid||teen,chin=[311,288,326,305,319,298][face],depth=[370,363,368,376,373,372][face];
   const lower=soft?'Q'+(kid?416:395)+' 321 '+chin+' '+depth+' Q'+(kid?215:237)+' '+(depth+5)+' 175 282':jaw[face];
   let head=path('M171 284Q119 162 211 107Q288 57 356 136Q384 167 378 250'+lower+'Z',light,outline,3.4);
   head+=fill('M154 222Q190 197 267 139Q352 136 374 191Q341 70 212 107L137 165L151 232L173 238L192 175Z',dark);
   head+=move(0,kid?16:teen?5:0,
     path('M176 247C125 185 109 264 150 290Q174 308 189 293',light,outline,3)+
     path('M146 258Q137 221 168 253Q154 268 174 280Q148 279 146 258',dark,outline,2));
   head+=eyes(key,eye,f,age,h,lite);
   if(kid){
     head+=line('M318 277q9 -4 10 6',outline,3)+path('M277 310Q307 294 344 301Q346 343 312 342Q290 342 277 310Z','#874332',outline)+
       fill('M285 320Q313 302 337 321Q317 358 285 320','#ef9071');
   }else{
     const smile=teen||f||old||eye===3;
     head+=line(teen?'M320 258l7 10l-4 8':f?'M320 236Q322 259 328 267L319 278':'M317 233L335 268L325 281',outline,2.6);
     head+=fill(smile?'M281 304Q305 329 336 307Z':'M281 311Q305 324 343 303Z','#e99876')+
       line(smile?'M281 304Q298 317 336 307':'M280 311Q308 315 343 303',outline,3.1);
   }
   if(!lite&&soft)head+=line('M226 277l4 8M235 274l4 7M245 274l3 5M362 259l4 6M369 255l4 6','#e78e63',2.6);
   if(old){
     if(!lite)head+=line('M243 158Q280 166 314 153M255 168L285 167M218 239l-19 12M216 244l-10 12M229 251Q253 258 266 253M368 232l7 7M285 270Q241 291 245 315',dark,2.8);
     if(!f)head+=path('M258 345L271 360L279 342L284 362L298 330L305 349L316 339L319 354L335 335Q358 385 322 486L323 438L296 523Q239 463 255 392L236 439Q235 381 258 345Z',h,'#805d49',2.6)+
       fill('M252 385L261 364L254 415L272 387L265 458L286 494Q246 461 252 385M323 361L332 352Q343 398 329 425Z',b)+
       path('M312 281Q368 271 361 322L349 378Q351 319 324 310L304 302L311 309L272 301Q240 302 215 394Q217 311 244 290Q255 280 312 281Z',h,'#805d49',2.5)+
       line('M230 335Q243 296 268 294M280 375Q269 417 278 433M309 370Q311 400 295 438',g,4);
   }else if(!f&&mature){
     head+=path('M309 292Q342 284 352 298L336 297L340 301L309 299Q290 309 266 307L274 301L268 303Q289 290 309 292Z',h,ink,1.9)+
       fill('M298 326L316 323L309 334ZM267 359L284 365L283 356L290 361L300 348L300 355L316 344L315 351L328 345L318 374L303 392L301 386Z',h);
   }
   const body=clothes(f,age,cloth,light,dark,lite)+tilt(kid?-7:teen?-3:0,263,265,back+head+front);
   return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 640" stroke-linecap="round" stroke-linejoin="round">'+
     ((f&&!soft||!f&&old)?group('translate(512 0) scale(-1 1)',body):body)+'</svg>';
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
 // 画风是浏览器的显示偏好。切换时保留原整画编号、六项部件锁定和生亲底稿。
 let style='classic';
 function setStyle(value){
   if(value!=='layered'&&value!=='classic')return false;
   style=value;return true;
 }
 const lifeStage=(g,p)=>{const a=M.age(g,p);return a<2?0:a<6?1:a<16?2:a<38?3:a<60?4:5;};
 const looks=(g,p)=>{
  const female=p.sex;
  return [
    [],[],['青衫','栗发','乌发'],
    ['素衣','文士','商贾','戎装','闲居',...(female?['双髻 · 圆脸','栗辫 · 瓜子脸','银髻 · 长脸','黛发 · 方脸']:['乌髻 · 方脸','栗发 · 圆脸','银发 · 长脸','巾帽 · 棱角'])],
    ['常服',female?'花髻 · 圆脸':'乌髻 · 方脸',female?'栗发 · 长脸':'栗发 · 圆脸'],
    ['常服','银发 · 长脸','花白 · 圆脸']
  ][lifeStage(g,p)];
 };
 const legalOutfit=(stage,n)=>stage>=2&&Number.isInteger(n)&&n>=0&&n<(stage===3?9:3);
 function legacy(g,p,stage=lifeStage(g,p)){
   return (p.outfitStage??3)===stage&&legalOutfit(stage,p.outfit);
 }
 const usePaint=(g,p)=>style==='classic'||legacy(g,p)||p.visage!==undefined&&!legal(p.visage);
 // 复用 v2.5 的选画顺序，预览、家宅、名帖、族谱和单人导出都按同一格取图。
 function classicTile(g,p){
   const stage=lifeStage(g,p),f=p.sex,face=Number.isInteger(p.face)&&p.face>=0&&p.face<9?p.face:0;
   const custom=legacy(g,p,stage),n=custom?p.outfit:face;
   let sheet='people',x=f;
   if(stage<2){sheet='stages';x=stage*2+f;}
   else if(stage===2){
     const child=custom?n:face===6?1:face%3;
     if(child){sheet='royals';x=(child-1)*2+f;}else x=2+f;
   }else if(!custom&&((p.id&&p.id===g.court?.ruler)||p.retired)){
     sheet=stage===4?'stages':'royals';x=(stage===3?4:6)+f;
   }else if(stage>=4){
     const kind=custom?n:face===6?2:face===7?1:face%3;
     if(kind){sheet='mature';x=(stage===5?2:0)+kind-1+4*f;}
     else x=(stage===5?6:4)+f;
   }else if(!custom&&p.rank?.[0]>=5){sheet='stages';x=4+f;}
   else if(n>=5){sheet='faces';x=n-5+4*f;}
   else if(n>0){sheet='young';x=n-1+4*f;}
   return {sheet,x};
 }
 function paint(g,p,cls){
   const {sheet,x}=classicTile(g,p);
   globalThis.mingArt?.(sheet);
   return `<span aria-hidden="true" class="portrait classic ${cls}" data-tile="${sheet}:${x}" style="background-image:var(--${sheet});background-position:${(x%4)*100/3}% ${x>=4?100:0}%"></span>`;
 }
 function preload(g,p,mode){
   if(usePaint(g,p)){
     globalThis.mingArt?.(classicTile(g,p).sheet);
     return;
   }
   if(!legal(p.visage))return;
   const config=layers(g,p),lite=mode==='lite',key=config.join('.')+lite;
   if(cache.has(key))return;
   const img=new Image();
   img.src=source(config,lite,key);
   img.decode?.().catch(()=>{});
 }
 function portrait(g,p,cls='',mode='standard'){
   if(usePaint(g,p))return paint(g,p,cls);
   const config=layers(g,p),lite=mode==='lite',key=config.join('.')+lite;
   return '<span aria-hidden="true" class="portrait likeness '+cls+'" data-af="'+key+'" style="background-image:url(\''+source(config,lite,key)+'\')"></span>';
 }
 // 单文件按需解包，静态版读取同源 WebP。纪念页只能嵌入所选画格。
 async function exportPortrait(g,p,mode='standard'){
   if(!usePaint(g,p)||typeof document==='undefined')return svg(g,p,mode);
   const {sheet,x}=classicTile(g,p);
   globalThis.mingArt?.(sheet);
   const value=getComputedStyle(document.documentElement).getPropertyValue('--'+sheet).trim();
   const raw=/^url\(["']?([^"')]+)["']?\)$/.exec(value)?.[1];
   if(!raw)throw Error('人物图集未就绪');
   const url=new URL(raw,document.baseURI);
   if(url.protocol!=='blob:'&&url.href!==new URL(sheet+'.webp',document.baseURI).href)throw Error('人物图集地址不符');
   const img=new Image();img.src=url.href;
   await img.decode();
   const canvas=document.createElement('canvas');
   canvas.width=288;canvas.height=360;
   const w=img.naturalWidth/4,h=img.naturalHeight/2;
   const left=Math.ceil((x%4)*w),top=Math.ceil((x>>2)*h);
   const right=Math.floor((x%4+1)*w),bottom=Math.floor(((x>>2)+1)*h);
   canvas.getContext('2d').drawImage(img,left,top,right-left,bottom-top,0,0,288,360);
   return '<img alt="" width="144" height="180" src="'+canvas.toDataURL('image/png')+'">';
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
 // 整画与六项装扮各自保留。试装全程使用副本，只有确认才动人物。
 function wearing(g,p,n){
   const q={...p};applyOutfit(g,q,n);return q;
 }
 function applyOutfit(g,p,n){
   const stage=lifeStage(g,p);
   if(n===-1){delete p.outfit;delete p.outfitStage;}
   else if(legalOutfit(stage,n)){p.outfit=n;p.outfitStage=stage;}
 }
 function outfitGrid(g,p,mode){
   const options=looks(g,p);
   if(!options.length)return '<p class="muted">幼童按年龄取画，满六岁后可自选整幅立绘。</p>';
   const current=legacy(g,p)?p.outfit:-1;
   return '<div class="outfits">'+['随年龄与身份',...options].map((label,i)=>
     '<label><input name="look" type="radio" value="'+(i-1)+'" '+(current===i-1?'checked':'')+'><span>'+
     portrait(g,wearing(g,p,i-1),'',mode)+'<small>'+label+'</small></span></label>').join('')+'</div>';
 }
 function openClassic(g,p,{dialog,persist,details,mode}){
   const options=looks(g,p),stage=lifeStage(g,p);
   const intro='<div class="af-preview"><div id="afFigure"></div><div><h3></h3><small class="af-age" aria-live="polite"></small><p class="af-family"></p></div></div>';
   const controls=options.length?'<div class="af-actions"><button class="light" id="afReset">恢复随龄</button><button class="solid" id="afApply">确认换装</button></div>':'';
   dialog('传承立绘 · 换装','<section class="af-paint af-classic">'+intro+outfitGrid(g,p,mode)+
     '<p class="muted">整画随年龄换段，手选只在当前年龄段生效。换装不改变遗传。家宅的「画境」里可切回六项分层。</p>'+
     controls+'<button class="plainLink" id="afCancel">返回人物</button></section>','atelier');
   const root=document.querySelector('.af-classic'),selected=()=>Number(root.querySelector('[name="look"]:checked')?.value??-1);
   root.querySelector('h3').textContent=p.name;
   root.querySelector('.af-family').textContent='先天底稿 · '+familyNote(g,p);
   function preview(){
     const n=selected();
     root.querySelector('#afFigure').innerHTML=portrait(g,wearing(g,p,n),'',mode);
     root.querySelector('.af-age').textContent=M.age(g,p)+' 岁 · '+(options[n]||'随年龄与身份');
   }
   root.addEventListener('change',preview);
   if(options.length){
     root.querySelector('#afReset').onclick=()=>{root.querySelector('[name="look"][value="-1"]').checked=true;preview();};
     root.querySelector('#afApply').onclick=()=>{
       if(lifeStage(g,p)!==stage)return details(p);
       applyOutfit(g,p,selected());persist();details(p);
     };
   }
   root.querySelector('#afCancel').onclick=()=>details(p);
   preview();
 }
 function open(g,p,ui){
   if(!p||p.death!=null)return;
   if(style==='classic')return openClassic(g,p,ui);
   const {dialog,persist,details,mode='standard'}=ui;
   const auto=layers(g,{...p,locks:null}).slice(2,8),age=years(g,p),names=titles(p.sex,age);
   const controls=fields.map((label,i)=>{
     const opts=['随龄 · '+names[i][auto[i]],...names[i].slice(0,limits[i])];
     return '<label>'+label+'<select name="part'+i+'">'+opts.map((option,n)=>
       '<option value="'+(n-1)+'"'+((p.locks?.[i]??-1)===n-1?' selected':'')+'>'+option+'</option>').join('')+'</select></label>';
   }).join('');
   dialog('绘制小像',
     '<section class="af-paint"><div class="af-preview"><div id="afFigure"></div><div><h3></h3><small class="af-age"></small><p class="af-family"></p></div></div>'+
     '<div class="af-looks" aria-label="试搭发式与衣饰">'+
       [['春游',5],['家宴',2],['书斋',0]].map(([label,i],j)=>'<button type="button" data-try="'+j+'"><i style="background:'+dyes[i][0]+'"></i>'+label+'</button>').join('')+'</div>'+
     '<div class="af-fields">'+controls+'</div><p class="muted">试搭只更换发式和衣饰。选「随龄」可单独解锁，随年龄与身份变化。确认才保存，不影响长相数值或子女遗传。'+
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
     root.querySelector('#afFigure').innerHTML=portrait(g,candidate,'',mode);
     root.querySelector('.af-age').textContent=['幼年','少年','成年','老年'][age]+' · '+M.age(g,p)+' 岁 · 锁定 '+a.filter(x=>x>=0).length+' 项';
     boxes.forEach(box=>box.classList.toggle('af-locked',box.value!=='-1'));
   }
   root.addEventListener('change',preview);
   for(const b of root.querySelectorAll('[data-try]'))b.onclick=()=>{
     const i=+b.dataset.try;
     boxes[2].value=String((age<2?[0,1,3]:p.sex?[4,2,5]:[2,0,3])[i]);
     boxes[5].value=String([5,2,0][i]);
     preview();
   };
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
 return {valid,ensure,foreign,claim,init,layers,svg,portrait,preload,open,legacy,exportPortrait,
   classicTile,outfitGrid,applyOutfit,setStyle,get style(){return style;}};
})(typeof module!=='undefined'?require('./engine.js'):Ming);
if(typeof module!=='undefined')module.exports=globalThis.Appearance;
