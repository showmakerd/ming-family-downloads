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
 // 古风试绘 · 以原稿每格 512 × 512 的坐标分别制版，外框按小像取中间 4:5。
 // 六种轮廓和八种眉眼来自原底稿。正面小像在 x=256 对齐瞳距、鼻唇与颏底。
 const hairInk=[['#392b29','#211814','#513b34'],['#4a3730','#2d1e1a','#674d3e'],
   ['#784937','#4b2c26','#986548'],['#4a4042','#2c2327','#6c605f']];
 const skinTones=[['#ffe2c7','#dfa47e'],['#ffd6b1','#d6976e'],['#ffcea1','#d79769'],['#f2b887','#c7825d']];
 const dyes=[['#547166','#34483d','#a8b9a1'],['#505476','#343650','#a5a9cd'],
   ['#c9644c','#94432e','#efab7e'],['#947184','#684758','#e2b9c4'],
   ['#dba05a','#a86d36','#f6d58c'],['#b4bf9d','#778663','#e2e6c5'],
   ['#a73d34','#742823','#eeb96b'],['#40556a','#243448','#a5becc'],
   ['#df9f32','#9f521c','#ffdf6d'],['#ad7c55','#78502f','#e5bb8a'],['#983f32','#592a25','#fbd18d']];
 const ink='#382218';
 const path=(d,c='none',s=ink,w=2.35)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
 const fill=(d,c)=>path(d,c,'none',0);
 const line=(d,c=ink,w=2)=>path(d,'none',c,w);
 const oval=(x,y,rx,ry,c,s='none',w=2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
 const dot=(x,y,r,c,s,w)=>oval(x,y,r,r,c,s,w);
 const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>';
 const move=(x,y,s)=>group('translate('+x+' '+y+')',s);
 const tilt=(a,x,y,s)=>group('rotate('+a+' '+x+' '+y+')',s);
 const flower=(x,y,c,size=1)=>move(x,y,group('scale('+size+')',[0,72,144,216,288].map(a=>
   tilt(a,0,0,oval(0,-10,6.6,9,c,'#674128',1.9))).join('')+dot(0,0,4,'#ad682e')));
 // 每层使用同一中轴。后发、衣领和面部各自定位，换发式或锁定服装不移动脸。
 const mirror=s=>group('translate(512 0) scale(-1 1)',s);
 const pair=s=>s+mirror(s);
 const around=(x,y,sx,sy,s)=>group('translate('+x+' '+y+') scale('+sx+' '+sy+') translate('+-x+' '+-y+')',s);
 const panel=(name,s)=>'<g data-layer="'+name+'">'+s+'</g>';
 function draw(config,lite){
   const [f,age,jaw,eye,hair,tone,complexion,robe,dyed,pinned,mature]=config;
   const kid=age===0,old=age===3,man=!f&&age>=2,royal=robe===8||robe===10;
   const [h,hd,glow]=old&&!dyed?['#e5d3c6','#bba599','#f7e8da']:hairInk[tone];
   const [skin,shade]=skinTones[complexion],[cloth,dark,light]=dyes[robe];
   const chin=[391,393,398,394][age]+[0,-6,0,7,2,4][jaw];
   const o={f,age,kid,old,man,jaw,eye,hair,h,hd,glow,skin,shade,cloth,dark,light,robe,mature,lite,royal,
     cap:!f&&(hair===3||hair===2&&mature&&!pinned),chin,eyeY:[261,254,246,241][age],
     rim:old?'#704c37':'#57301d',strand:old&&!dyed?'#85695c':'#291c19'};
   const {back,front}=coiffure(o);
   const head=panel('back',back)+panel('body',garment(o))+panel('face',outline(o))+
     panel('eyes',browsAndEyes(o))+panel('features',expression(o))+panel('front',front);
   const width=kid?1.055:old?1.025:man?1.02:1;
   return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="51.2 0 409.6 512" data-portrait="E" data-view="front" stroke-linecap="round" stroke-linejoin="round">'+
     around(256,256,width,1,head)+'</svg>';
 }
 function svg(g,p,mode='standard'){return draw(layers(g,p),mode==='lite');}

 function garment(o){
   const {f,age,kid,royal,robe,cloth,dark,light,skin,shade,rim,lite,chin,hair}=o;
   const standing=(kid||f&&age>=2&&hair!==4&&hair!==5)&&robe!==7;
   const cream='#ffebd0',edging=royal?'#ffdf6d':robe===6||robe===7?'#e8bd78':light;
   const trim=royal?'#25353b':dark;
   // 颈部明暗跟随颏底，领口保持在原处。
   let body=path('M204 320H308L311 416L256 485L201 416Z',skin,rim,2.6)+
     fill(`M205 343H307L308 381Q265 ${chin+29} 256 ${chin+28}Q243 ${chin+30} 204 381Z`,shade);
   const base=path('M-10 529C16 465 76 462 141 427L178 411L191 393L204 388Q218 413 256 438Q294 413 308 388L321 393L334 411L371 427C436 462 496 465 522 529Z',cloth,ink,2.9);
   if(standing){
     body+=base+pair(path('M256 476L232 456Q202 437 173 421L184 381Q189 374 203 372L203 393C210 408 252 410 256 441',cloth,ink,2.45))+
       path('M257 524L247 524L247 464C247 424 177 422 189 382Q191 377 203 376L203 390C214 404 247 409 256 431C265 409 298 404 309 390L309 376Q321 377 323 382C335 422 265 424 265 464V485Z',cream,rim,2.1)+
       line('M256 434V486M266 481V519',rim,2)+
       pair(path('M253 468L220 467C209 468 209 481 220 481L254 479Z',cloth,rim,2.5)+
          fill('M217 477L255 475V479L219 480Z',dark))+
       oval(256,474,10,9,royal?edging:cloth,rim,2.35)+fill('M248 477Q260 482 266 471Q264 484 252 482Z',dark);
   }else{
     body+=base+path('M132 431L178 396Q190 375 204 372Q205 398 277 479L244 522H184Q159 485 132 431Z',cloth,ink,2.7)+
       path('M201 371C201 393 238 433 275 473L258 497Q181 402 188 382Q194 375 201 371Z',cream,rim,2.2)+
       path('M311 371C311 395 264 447 205 522H311Q358 467 380 432L338 401Q328 379 311 371Z',cloth,ink,2.65)+
       path('M311 372Q324 378 325 390C326 411 277 466 238 522H204C272 435 310 394 311 372Z',cream,rim,2.25)+
       fill('M178 400Q178 441 209 494Q170 447 178 400M337 401Q334 447 269 520L286 520Q338 451 337 401Z',dark);
     if(robe>=6)body+=line('M187 397Q194 418 243 481M331 397Q323 425 247 522',edging,4.3);
   }
   body+=pair(fill('M390 456Q419 482 428 518H410Q405 482 390 456Z',dark)+
     (lite?'':line('M391 461Q402 485 405 509',light,1.8)));
   if(robe===7){
     body+=pair(path('M374 444Q445 456 479 505L482 522H452C445 496 409 469 369 462Z',trim,ink,2.5)+
       line('M381 454Q443 475 461 514',edging,3));
   }
   if(robe===6||royal){
     body+=tilt(10,372,483,path('M341 453H402V515H341Z',trim,edging,3)+
       line('M346 458H397V510H346Z',edging,1.4)+flower(371,482,edging,1.03)+
       (lite?'':line('M349 498Q359 489 370 501T393 500',edging,2)));
   }
   return age<2?around(256,401,kid ? .83 : .91,1,body):body;
 }

 // 颧骨以上共用同一条发际线和耳位。下颌由单侧控制点沿中线成对生成。
 function outline({kid,old,man,jaw,skin,shade,rim,lite,chin}){
   const ear=path('M357 267C365 230 387 235 391 256C398 287 379 310 354 314L344 298Z',skin,rim,2.6)+
     fill('M361 278Q379 234 384 268Q381 258 375 266Q383 283 366 293L360 298Z',shade)+
     line('M362 276C369 254 381 249 384 268M374 266Q380 282 366 292',rim,1.85);
   const cheek=(kid?9:man?4:0)+(old?2:0),corner=man?8:kid?7:0;
   // 每组为右颊控制点、下颌角、右侧下巴控制点和颏底水平切线。
   let [x1,y1,x2,y2,x3,y3,x4,y4,k]=[
     [358,313,351,333,336,348,320,365,19],
     [361,323,345,352,319,368,297,382,27],
     [357,312,354,338,345,348,331,363,36],
     [355,313,348,339,331,354,312,373,19],
     [357,304,345,337,339,343,318,361,28],
     [355,316,340,339,326,352,307,370,11]
   ][jaw];
   x1+=cheek;x2+=cheek;x3+=corner;x4+=corner;
   const breakY=jaw===2||jaw===4;
   const bottom=breakY?
     `L${x2} ${y2}L${x3} ${y3}L${256+k} ${chin-6}Q256 ${chin+6} ${256-k} ${chin-6}L${512-x3} ${y3}L${512-x2} ${y2}L148 277`:
     `C${x1} ${y1} ${x2} ${y2} ${x3} ${y3}C${x4} ${y4} ${256+k} ${chin} 256 ${chin}S${512-x4} ${y4} ${512-x3} ${y3}C${512-x2} ${y2} ${512-x1} ${y1} 148 277`;
   return pair(ear)+path('M148 277C124 130 184 81 256 81S388 130 364 277'+bottom+'Z',skin,rim,2.85)+
     pair(fill('M153 251Q156 139 221 133Q243 134 256 145L256 100L168 119Q135 178 153 251Z',shade))+
     (lite?'':pair(fill('M153 276Q158 295 158 309Q155 299 153 276',shade)));
 }

 // 两眼复用同一局部轮廓，镜像后单独落高光，保证视线向前且光源一致。
 function browsAndEyes(o){
   const {eye,h,hd,old,man,f,kid,age,lite,shade,eyeY,strand}=o;
   const child=age<2,soft=f||child,L='#321c13';
   const brow=[
     'M-36 -3Q-33 -8 -23 -8Q16 -10 26 -6L41 1Q25 -3 11 -2L-31 1Z',
     'M-34 3C-27 -12 11 -20 37 -2Q-2 -13 -34 3Z',
     'M-35 1Q-19 -13 3 -10Q30 -7 42 -14Q31 -1 6 -4Q-15 -8 -35 1Z',
     'M-33 2C-22 -18 14 -20 35 1C14 -10 -10 -12 -33 2Z',
     'M-37 6L-34 -1L20 -15Q31 -17 43 -8Q26 -10 16 -7Z',
     'M-32 1C-25 -14 20 -15 39 0C17 -7 -8 -9 -32 1Z',
     old?'M-42 -2C-35 -19 15 -22 45 13Q10 -8 -23 -4L-32 -2L-29 -5Z':
       'M-39 4L-35 -3Q11 -17 24 -14Q33 -12 44 -4Q28 -8 19 -6L-39 6Z',
     'M-33 2Q-7 -8 36 -3Q12 -10 -7 -9Q-24 -8 -33 2Z'
   ][eye];
   const distance=kid?52:man?54:53,by=child?-40:old?-36:man?-27:-35;
   const browShape=move(0,by,group('scale('+(kid ? .84 : f ? .94 : 1)+' '+(old?1.62:man?1.15:child ? .82 : .9)+')',
     path(brow,old?h:hd,old?strand:hd,old?1.35:man?1.45:.65)));
   const narrow=old&&eye===6,closed=eye===3||narrow;
   const angle=[0,1,-4,-1,-8,0,-5,-3][eye];
   const high=[12,17,10,12,12,16,11,7][eye],low=[10,14,8,11,10,14,10,7][eye];
   const rx=[13,16,12,14,13,15,12.5,11][eye];
   const size=child?(kid?1.42:1.22):old ? .77 : man ? .84 : 1;
   // 坐标原点在瞳孔中心。巩膜、虹膜与睫毛相接处采用同一弧线。
   const top=`M-30 2C-21 ${-high-5} 9 ${-high-6} 32 ${angle-1}`;
   const base=`Q8 ${low*1.7+1} -16 ${low-2}Q-25 ${low-5} -30 2Z`;
   const arc=fill(top+base,'#fff3dd');
   const iris=fill(`M${-rx} ${-high+1}C${-rx-4} 0 ${-rx+1} ${low} -5 ${low+1}L5 ${low+1}Q${rx+4} ${low-2} ${rx} ${-high-1}Q0 ${-high-5} ${-rx} ${-high+1}Z`,'#372219')+
     fill(`M${-rx+2} 0Q0 5 ${rx-2} -2Q${rx-2} ${low} 0 ${low}Q${-rx+2} ${low} ${-rx+2} 0Z`,'#815033')+
     oval(0,-1,rx*.54,(high+low)*.32,'#2c1a13')+
     (lite?'':fill(`M-6 ${low-3}Q-1 ${low-2} 7 ${low-5}Q2 ${low} -6 ${low-3}`,'#ce8e51'));
   const tip=f&&!kid?43:37;
   const lashes=fill(top+`L27 ${angle+5}Q32 ${angle+1} ${tip} ${angle-6}L31 ${angle-6}C8 ${-high-14} -23 ${-high-12} -30 2Z`,L)+
     fill(`M32 ${angle}Q22 ${low-2} 9 ${low}Q23 ${low-3} 32 ${angle-5}Z`,'#80442c');
   const crease=lite?'':fill(`M-27 ${-high+1}Q-17 ${-high-16} 12 ${-high-11}Q-14 ${-high-13} -27 ${-high+1}Z`,shade);
   const shut=fill('M-29 1C-22 -17 15 -20 33 4Q4 -8 -29 1Z',L)+
     fill('M-21 8Q-3 13 18 10Q1 17 -21 8Z',shade);
   const wrinkles=old?fill('M26 6Q44 6 49 0Q46 7 26 6M33 9Q49 14 52 23Q46 15 33 9M17 12Q37 17 42 34Q33 19 17 12Z','#b27553'):'';
   const shape=group('scale('+(kid?1.01:old ? .95 : 1)+' '+size+')',closed?shut:arc+iris+lashes+crease);
   let result=pair(move(256+distance,eyeY,browShape+shape+wrinkles));
   if(!closed)for(const x of [256-distance,256+distance]){
     result+=dot(x-6,eyeY-high*size*.48,eye===7?2.1:man?2.6:child?3.9:3.2,'#fff9ed');
     if(!lite&&soft&&eye!==7)result+=dot(x+6,eyeY+low*size*.45,1.3,'#ffe2b4');
   }
   return result;
 }
 function expression(o){
   const {age,kid,old,man,mature,f,eye,h,hd,shade,rim,lite,chin}=o;
   const broadSmile=eye===3||old&&eye===6;
   let marks='';
   if(old){
     marks+=fill('M210 159Q230 155 256 158Q290 162 303 157Q288 164 256 161Q229 157 210 159M235 166Q252 169 276 167Q263 173 235 166Z','#ba7951')+
       pair(fill('M319 270Q335 279 343 307Q334 285 319 270M349 276Q352 285 349 297Q354 284 349 276Z','#b27553'));
   }
   if(age<2){
     marks+=fill(kid?'M254 292Q261 290 256 299Q253 298 254 292Z':'M256 281Q260 296 256 302Q253 298 256 281Z','#995330');
     if(!lite)marks+=pair(move(333,age===0?301:292,
       fill('M-11 -5L-8 6L-11 4ZM-3 -7Q2 4 1 6Q-3 5 -3 -7M6 -6Q12 4 10 6Q7 4 6 -6Z','#df8765')));
   }else if(old&&man){
     marks+=fill('M245 251L244 276Q239 286 253 295Q235 291 240 277Z',shade)+
       line('M244 250Q244 264 240 275C232 292 251 300 261 294Q267 291 273 292C292 289 286 278 279 274',rim,2.15)+
       pair(fill('M282 271Q307 276 320 294Q307 281 282 271Z','#a66b47'));
   }else if(man){
     marks+=fill('M256 249Q260 269 257 296Q254 283 256 249Z','#7b432b')+
       pair(fill('M260 298Q263 291 272 293L269 295Z','#9f5936'));
   }else{
     marks+=fill('M256 266Q257 280 258 290Q258 296 256 301Q252 294 256 266Z','#88482a')+
       (eye===4?dot(177,294,2.65,'#5b3321'):'');
   }
   const y=kid?330:old?320:man?327:331;
   if(kid){
     const smileWidth=broadSmile?1.08:eye===7 ? .73 : 1;
     const smileHeight=broadSmile?1.08:(eye===4||eye===7) ? .52 : .94;
     marks+=move(256,y,group('scale('+smileWidth+' '+smileHeight+')',
       fill('M-35 -4C-29 -15 28 -15 35 -4C39 4 27 36 0 36C-26 36 -39 4 -35 -4Z','#833c26')+
       fill('M-31 12C-24 -2 18 -8 31 11Q22 36 0 36Q-21 36 -31 12Z','#eb8c67')+
       line('M-31 13C-35 6 -39 0 -35 -5C-27 -15 28 -15 35 -5Q39 -1 31 13',rim,2.65)+
       line('M-31 13Q-20 36 0 36Q20 36 31 13','#bb6741',1.65)));
   }else{
     const wide=old?1.32:man?1.09:age===1 ? .87 : 1;
     marks+=move(256,y,group('scale('+wide+' '+(broadSmile?1.46:man&&!old ? .56 : 1)+')',
       fill('M-31 -3Q0 8 31 -3Q5 20 -20 5Z',man?'#c16a4d':'#ef916d')+
       fill('M-32 -4Q-7 5 32 -4C20 5 -24 6 -32 -4Z','#602b1c')+
       (lite||man?'':line('M-5 6L3 6','#ffcfaa',1.6))));
   }
   if(man&&mature){
     marks+=pair(fill('M256 314L260 307L261 310L266 306L265 308L278 308L275 306Q302 309 311 321L303 319L306 322L295 322L298 324L279 322L281 324Q256 323 256 314Z',h)+
       fill('M257 317Q282 321 299 317Q297 321 283 322L286 324Q260 323 257 317Z',hd))+
       fill('M244 344L256 354L268 344Z',h)+
       move(256,chin-19,fill('M-48 -13L-33 -4L-37 -9L-24 -2L-26 -9L-14 -2L-16 -10L-11 -5L-8 -13L-6 -6L0 -17L4 -8L7 -13L11 -3L17 -10L16 -4L27 -9L25 -2L38 -9L34 -4L48 -13L34 3L35 0L18 19L18 14L0 35L-15 16L-14 21L-31 4L-30 9Z',h)+
         fill('M-34 1L-13 13L-17 4L-2 21L6 12L4 20L28 1L0 34Z',hd));
   }
   if(man&&old)marks+=beard(o);
   if(old&&f)marks+=pair(line('M307 296Q321 300 324 319M299 324L306 329','#ac714e',1.7));
   return marks;
 }
 function beard({h,hd,glow,strand,lite}){
   return fill('M184 330Q189 357 209 365L211 354L221 371Q228 352 239 346L238 359L255 343L269 357L270 347L290 367L296 352L307 362L331 332C344 382 331 447 311 486L315 461L294 526H224L202 466L206 490Q171 425 184 330Z',h)+
     line('M185 339C179 402 186 443 206 490L202 466L224 526M331 345Q341 417 311 486L315 461L294 526M205 387Q204 446 222 482M307 390Q306 454 288 503M237 495L243 523M276 364Q289 404 278 447M221 368Q229 351 239 346M255 344L269 358',strand,1.65)+
     fill('M191 341Q187 422 202 456L201 411L214 474Q204 447 206 391L221 367L211 378ZM228 379Q217 435 236 489Q207 442 228 379M276 362Q303 418 269 473Q289 428 276 362M327 384Q321 462 293 505Q323 440 309 395Z',hd)+
     (lite?'':line('M240 369Q218 423 248 482M289 383Q303 431 281 491M318 367L318 414',glow,4))+
     path('M256 296C201 270 154 300 171 407Q177 341 210 318L206 326L227 316L224 320Q241 319 256 310Q271 319 288 320L285 315L309 326L302 318Q335 337 341 406C361 301 312 272 268 292Z',h,strand,2.15)+
     pair(fill('M266 310Q309 307 323 329Q344 360 341 396Q338 347 303 318L310 326Z',hd));
 }

 // 发髻和发带在耳后，额发、绦带与首饰最后绘制，避免剪掉耳廓。
 function coiffure(o){
   const {f,kid,hair,h,hd,glow,strand,lite,cap,royal,robe,cloth,light}=o;
   const band=hair===5?'#a63f2d':f?'#515478':'#45645f';
   const gold=royal?'#ffdf6d':'#f5c77e',tie=kid&&!f?'#c74e35':royal?gold:f?'#b4c390':'#825033';
   const braid=f&&hair===1,twins=hair===0&&(f||kid),loose=!f&&hair===2&&!cap;
   const bun=(x,y,s)=>move(x,y,group('scale('+s+')',
     path('M-46 5C-49 -21 -29 -45 -2 -42C26 -47 47 -22 47 1C47 27 20 45 -8 42Q-45 38 -46 5Z',h,strand,2.6)+
     fill('M-40 -17Q-52 33 -2 29Q32 26 41 -3Q32 51 -13 40Q-45 37 -40 -17Z',hd)+
     line('M-35 -27Q-36 9 -4 11Q-31 5 -25 -32M-3 -40Q19 -30 20 -4',strand,1.7)+
     (lite?'':line('M1 -34Q14 -24 15 -13M27 -25Q33 -18 34 -7',glow,3))));
   const lock=(d,w=2.4)=>path(d,h,strand,w);
   let back='',front='';
   if(twins||braid){
     back+=pair(bun(kid?372:366,kid?81:87,kid?1.13:1.17)+
       path('M316 104Q351 42 394 74L400 92L341 139Z',tie,strand,2.25));
     if(kid)back+=pair(path('M382 106Q426 135 453 187L435 209L411 172L439 272L415 291L382 148Z',tie,ink)+
       line('M390 121Q416 170 420 208',light,2));
   }else if(!cap&&!loose){
     if(f&&hair===3)back+=path('M158 103C126 48 172 5 253 13C336 4 385 46 354 102L309 87C327 32 192 32 200 91Z',h,strand,2.8)+
       line('M160 85C128 25 257 3 285 33M332 37Q361 57 345 85',hd,5);
     else if(f)back+=bun(218,65,1.17)+bun(292,65,1.14)+bun(253,73,1.09);
     else back+=around(256,68,1.34,1,bun(256,66,1.18))+
       line('M138 74L378 74',ink,11)+line('M138 74L378 74',hair===5?band:'#965c35',6)+
       path('M184 80Q252 44 328 80L320 93Q259 65 190 94Z',hair===5?band:'#47322b');
   }
   if(cap)back+=path('M66 246L138 43Q143 30 155 27H357Q371 30 374 43L446 246Q353 222 256 229Q159 222 66 246Z','#403436',ink,2.8);
   if(loose)back+=pair(lock('M158 151Q101 235 108 328Q109 378 86 435L152 414L141 434L197 408L211 165Z')+
     fill('M119 232Q99 394 157 356L112 410Q130 315 119 232Z',hd));
   if(braid||twins&&!kid){
     back+=pair([0,1,2,3,4].map(i=>bun(378+i*3,118+i*43,.83)).join(''));
   }
   const full=f&&!kid;
   back+=full?
     lock('M111 232C67 178 103 108 155 94Q174 40 256 54Q326 37 365 101C414 118 438 182 402 231Q429 297 369 323Q366 385 311 407H202Q139 388 143 335Q82 317 111 232Z')+
       pair(fill('M103 226Q96 294 163 307L205 263L210 401Q153 383 145 325Q95 314 103 226Z',hd)):
     lock('M128 257C89 134 156 67 256 73C356 67 423 134 384 257Q381 347 302 370H210Q131 347 128 257Z')+
       pair(fill('M121 202Q153 248 192 237L220 359Q155 350 121 202Z',hd));
   if(braid){
     for(let i=0;i<5;i++){
       const x=388-i*3,y=288+i*32;
       back+=pair(move(x,y,tilt(i%2?17:-17,0,0,
         lock('M-18 -20Q6 -32 19 -9Q28 11 2 29Q-21 22 -18 -20Z',2)+
         fill('M-18 -17Q-8 19 19 1Q14 17 2 27Q-20 20 -18 -17Z',hd))));
     }
     back+=pair(lock('M371 416Q346 452 352 483L362 473L380 502Q410 461 381 416Z')+
       path('M356 418L394 422L393 438L352 433Z',tie,ink,2.1));
   }
   front=cap?scholarCap(o):full?sweptHair(o):shortHair(o);
   if((twins||braid)&&!kid){
     front+=pair(path('M390 133Q415 132 447 194L428 213L408 180L431 430L397 450L387 187L376 211L362 207L375 149Z',tie,'#535333',2.15)+
       fill('M382 147Q405 158 400 208L392 186L391 225Z','#889364')+
       path('M365 126Q397 99 405 135Q397 158 371 146Z',tie,'#535333',2.2)+line('M374 144Q385 118 401 136','#747d4d',1.8));
   }
   if(f){
     if(hair===2||hair===5){
       const spray=line('M356 115L436 115','#6d4529',10)+line('M356 115L436 115',gold,6)+
         (hair===5?line('M392 127V192M406 119V174',gold,2.4)+oval(392,192,5,9,'#fff2d9',rimGold,1.75)+dot(406,174,5,gold,rimGold):'')+
         flower(380,115,gold,hair===5?1.42:1.2);
       front+=hair===5?tilt(-20,380,115,spray):spray;
     }
     if(hair===3)front+=path('M350 91Q389 63 419 70L395 88L418 97L363 112Z',cloth,ink,2.2)+flower(354,101,light,1.04);
     if(kid&&(twins||braid))front+=pair(flower(382,132,tie,.84));
   }
   if(hair===4||!f&&hair===5){
     front+=path('M118 153C155 32 357 32 394 153Q326 91 256 92Q185 91 118 153Z',band,ink,2.6)+
       fill('M140 127Q247 26 374 128Q247 19 140 127Z',light);
     if(f)front+=line('M86 100H168','#5f4e48',10)+line('M86 100H168','#dbc6ac',6)+
       path('M85 105C74 108 72 96 87 94Q94 73 114 84Q128 70 141 88C159 110 123 120 115 106Q94 122 85 105Z','#ead8c4','#624f48',2.4)+
       line('M95 106C80 93 108 79 113 96C115 109 96 103 103 96M115 91Q132 78 136 96Q135 105 122 100','#968073',3);
     else front+=oval(256,75,15,10,gold,rimGold,2.5);
   }
   if(royal||robe===6||robe===7)front+=f?flower(320,92,gold,.92):
     move(256,cap?116:99,path('M-18 -11L0 -19L18 -11L22 12L0 19L-22 12Z',gold,ink,2.3)+
       oval(0,0,10,12,robe===7?'#456276':'#a53424','#fff3bc',2.5));
   return {back,front};
 }
 const rimGold='#704029';
 function scholarCap({h,hd,strand,lite,mature,hair}){
   const band=hair===2&&mature?'#47393a':'#25353b',edge='#211919';
   return pair(path('M129 234Q127 194 157 152L181 135Q148 205 162 284L146 249Z',h,strand)+
     fill('M144 241L157 259Q146 214 170 159L140 181Z',hd))+
     path('M118 205L138 44Q140 28 155 26Q256 12 357 26Q372 28 374 44L394 205Q280 106 118 205Z',band,edge,3.2)+
     path('M116 215L120 111L151 73Q256 43 361 73L392 111L396 215C371 146 141 146 116 215Z',band,edge,3)+
     pair(fill('M356 169L365 70L376 186Z',edge)+fill('M357 28L367 76L380 98Q373 53 357 28',edge))+
     line('M116 210C136 127 376 127 396 210',edge,3.8)+
     (lite?'':line('M161 75Q226 59 312 68M141 168Q168 147 223 144','#ffffff15',3));
 }
 function sweptHair({h,hd,glow,strand,lite,hair}){
   const lock=(d,w=2.4)=>path(d,h,strand,w);
   // 发际中间留出完整眉弓，鬓角不随下颌变化。
   let a=lock('M148 259C88 255 72 178 117 142C123 90 189 31 256 56C323 31 389 90 395 142C440 178 424 255 364 259Q362 213 333 179C308 141 286 123 256 145C226 123 204 141 179 179Q150 213 148 259Z',2.85);
   a+=pair(fill('M255 143C290 86 330 131 370 172Q403 207 415 183Q401 232 348 192Q372 221 406 217Q397 251 364 257C364 204 325 187 305 148Q290 132 255 143Z',hd)+
     fill('M257 105Q267 57 315 69Q270 68 257 105M255 139C269 99 296 94 341 127Q287 95 255 139Z',hd)+
     line('M256 138C280 77 323 81 375 142Q404 168 396 137M256 99Q264 50 315 60M333 180Q390 249 411 212',strand,2.3)+
     lock('M333 179C367 217 370 266 369 308Q377 364 345 407C379 349 347 277 354 236Q350 204 333 179Z',1.65));
   if(!lite)a+=pair(fill('M281 76Q323 43 370 109Q321 62 281 76M283 123Q302 110 353 165Q295 115 283 123M359 178Q406 220 408 179Q399 203 359 178Z',glow)+
     line('M371 274Q384 332 365 362',strand,1.4));
   a+=fill('M231 141Q245 135 251 144L250 138L256 145L261 137L260 144Q269 134 281 142Q262 128 248 134Z',h);
   if(hair===0||hair===1)a+=pair(fill('M272 133Q303 151 304 203Q312 151 279 128Z',h));
   return a;
 }
 function shortHair({hair,kid,man,old,h,hd,glow,strand,lite}){
   const lock=(d,w=2.35)=>path(d,h,strand,w);
   let a=lock('M144 248C101 215 97 113 187 80Q223 60 256 68Q307 58 361 99C413 139 396 225 368 248L354 280L358 203C345 142 315 119 256 131C195 119 167 142 154 203L158 280Z',2.7)+
     pair(fill('M360 261L358 201Q390 196 390 153Q398 215 370 239Z',hd)+
       fill('M377 110Q368 170 309 126Q369 181 377 110Z',hd)+
       line('M257 130Q280 71 324 87M292 124Q361 158 361 108M350 162Q373 182 389 147',strand,1.9));
   if(!lite)a+=pair(fill('M270 115Q300 75 337 97Q307 68 270 115M357 181Q375 210 386 164Q375 193 357 181Z',glow));
   if(kid||!man){
     a+=lock('M121 209C112 90 240 39 303 80Q365 91 394 151L371 132Q391 166 375 261Q365 205 343 171L350 197Q321 179 305 137Q316 169 304 191Q291 147 278 137Q279 182 236 201Q252 178 245 137Q231 169 209 181L214 150Q190 175 181 205L177 186Q149 214 156 283Q132 264 132 219L123 239Z',2.3)+
       fill('M126 175Q126 95 223 87Q166 98 157 126Q196 95 266 107Q188 112 152 170L155 149Z',hd)+
       fill('M248 139Q259 166 238 199Q255 188 264 167L257 177Q252 144 248 139M343 165Q368 184 375 245Q368 202 343 165Z',hd);
     if(!lite)a+=line('M190 106Q247 80 286 112M343 117Q368 136 373 153',glow,3.5);
   }
   if(hair===1&&!old)a+=lock('M145 171Q196 87 282 106Q331 106 366 171L332 174L323 155L323 178L269 180L258 166L257 180L201 177L199 158L189 180L150 181',2)+
     fill('M153 165Q191 107 261 110Q210 117 174 157Z',hd);
   else if(hair===2)a+=lock('M271 108C230 97 130 127 146 276L166 230L169 277C196 222 161 177 271 108',1.85)+
     fill('M147 254L152 176L171 145Q150 208 168 211Z',hd);
   else if(man&&old)a+=fill('M221 128Q253 129 256 137Q278 122 299 130L274 120L256 128L247 121Z',h)+
     pair(lock('M356 202Q367 268 355 345L376 401C351 366 334 347 356 202Z',1.45));
   else if(man)a+=lock('M158 174Q200 152 224 107Q239 137 277 147L267 137L301 150Q299 139 292 127Q326 126 350 169Q327 91 251 91',1.8);
   if(old&&hair===1)a+=pair(fill('M255 135Q297 87 342 123Q294 97 255 135Z',hd));
   return a;
 }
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
   return '<span aria-hidden="true" data-portrait="E" class="portrait likeness '+cls+'" data-af="'+key+'" style="background-image:url(\''+source(config,lite,key)+'\')"></span>';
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
     '<p class="muted">整画随年龄换段，手选只在当前年龄段生效。换装不改变遗传。家宅的「画境」里可切到「E 古风小像」，分别调整六项装扮。</p>'+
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
   const natural=layers(g,{...p,locks:null}),auto=natural.slice(2,8),age=natural[1],names=titles(p.sex,age);
   // 年长后的随龄造型戴方巾，手动锁定的垂髫仍保持披发。
   const capLabel=!p.sex&&natural[10]&&auto[2]===2;
   const controls=fields.map((label,i)=>{
     const opts=['随龄 · '+(i===2&&capLabel?'方巾':names[i][auto[i]]),...names[i].slice(0,limits[i])];
     return '<label>'+label+'<select name="part'+i+'">'+opts.map((option,n)=>
       '<option value="'+(n-1)+'"'+((p.locks?.[i]??-1)===n-1?' selected':'')+'>'+option+'</option>').join('')+'</select></label>';
   }).join('');
   dialog('古风小像 · 换装',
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
