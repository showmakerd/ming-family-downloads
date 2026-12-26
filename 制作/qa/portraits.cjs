/* node qa/portraits.cjs 三代样档.json 截图目录 [v2.5三代样档.json]
   在制作目录运行。两端单文件禁网，390 像素静态页仅可访问本机临时端口。 */
'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright'),A=require('assert/strict');
const key='ming-household-1-auto',qa=process.argv[3],source=process.argv[2],archive=process.argv[4];
A(qa&&source,'需要三代样档和截图目录');fs.mkdirSync(qa,{recursive:true});
const http=require('http');
const server=http.createServer((req,res)=>{
 const file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';
 if(!/^[\w-]+\.(html|css|js|webp|png|svg|webmanifest)$/.test(file)){res.writeHead(404);res.end();return;}
 const f=path.resolve('../手机版/dist/',file);
 if(!fs.existsSync(f)){res.writeHead(404);res.end();return;}
 const type={js:'text/javascript',html:'text/html',css:'text/css',webp:'image/webp',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
 res.setHeader('Content-Type',type[path.extname(f).slice(1)]);fs.createReadStream(f).pipe(res);
});
async function inspect(b,width){const web=width===390;
 const h=width>600?890:width===320?730:844,pc=width>600;
 const ctx=await b.newContext({viewport:{width,height:h},isMobile:!pc,hasTouch:!pc,acceptDownloads:true});
 const p=await ctx.newPage();p.on('pageerror',e=>{console.log(width,e.stack);process.exitCode=1});p.setDefaultTimeout(8000);
 const hit=async a=>{const loc=p.locator('[data-act="'+a+'"]:visible').last();await(pc?loc.click():loc.tap())};
 const shot=async(name,sel)=>{if(sel)await p.locator(sel).first().evaluate(el=>el.scrollIntoView({block:'start'}));await p.waitForTimeout(120);
 await p.locator('#toast.visible').waitFor({state:'detached'});
 const issue=await p.evaluate(()=>[document.documentElement.scrollWidth,[...document.querySelectorAll('.estate-row,.bk,.ft-panel,.dialogBody,.detailTop,.bk-item,.bk-filters,.bk-actions,.estate-doors')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+3).map(x=>x.className)]);
 A.deepEqual(issue,[width,[]],name+JSON.stringify(issue));
 await p.screenshot({animations:'disabled',path:path.join(qa,name+width+'.png')});};

 const errors=[];p.on('response',r=>{if(r.status()>=400)console.log('Resource error',r.url())});p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const fixture=JSON.parse(fs.readFileSync(source,'utf8'));
 const upload=async(file,ok=true)=>{
  if(!await p.locator('.popup-new').count())await hit('save');
  await p.locator('#import').setInputFiles({name:'family.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});
  if(ok)await hit('acceptImport');else{await p.getByText('无法导入',{exact:true}).waitFor();await hit('save');await hit('close')}
 };
 const url=web?'http://127.0.0.1:'+server.address().port+'/':pathToFileURL(path.resolve('..',pc?'大明世家.html':'大明世家手机版.html')).href;
 const at=a=>p.locator('[data-atlas="'+a+'"]').first().click();
 const camera=()=>p.locator('#wm-viewport').evaluate(el=>[el.scrollLeft,el.scrollTop,el.scrollWidth]);
 const changeStyle=async style=>{
  const before=await state();
  await hit('display');await hit('portraitStyle:'+style);
  A.equal(await p.evaluate(()=>localStorage.getItem('ming-household-1-portrait-style')),style);
  A.deepEqual(await state(),before,'切换画风不改进度');
 };
 // 核实实际加载的图集和画格，不能只看 data-tile 标签。
 const classic=async(parent,tile)=>{
  const el=p.locator(parent+' .portrait.classic');
  A.equal(await el.getAttribute('data-tile'),tile,parent);
  const result=await el.evaluate(async(node,tile)=>{
   const [sheet,slot]=tile.split(':'),style=getComputedStyle(node);
   const extract=css=>/^url\(["']?([^"')]+)["']?\)$/.exec(css.trim())?.[1];
   const source=extract(style.backgroundImage),raw=extract(getComputedStyle(document.documentElement).getPropertyValue('--'+sheet));
   if(!source||!raw||new URL(raw,document.baseURI).href!==source)return false;
   const img=new Image();img.src=source;await img.decode();
   const x=Math.round(parseFloat(style.backgroundPositionX)*3/100),y=Math.round(parseFloat(style.backgroundPositionY)/100);
   return x+4*y===Number(slot)&&style.backgroundSize==='400% 200%'&&img.naturalWidth>0;
  },tile);
  A(result,parent+' 图集或画格异常 '+tile);
 };
 // 检查真正显示的 SVG 与当前成员的正面小像像素相同，兼顾离线与静态资源。
 const checkFront=async(selector,id)=>{
  const ok=await p.locator(selector).first().evaluate(async(el,[slot,id])=>{
   const state=JSON.parse(localStorage.getItem(slot)),member=state.people.find(q=>q.id===id);
   const svg=Appearance.svg(state,member);
   if(!svg.includes('data-view="front"'))return false;
   const raster=async src=>{
    const img=new Image();img.src=src;await img.decode();
    const cv=document.createElement('canvas');cv.width=160;cv.height=200;
    cv.getContext('2d').drawImage(img,0,0,160,200);return cv.toDataURL();
   };
   const expected=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
   try{return (await raster(getComputedStyle(el).backgroundImage.slice(5,-2)))===(await raster(expected))}
   finally{URL.revokeObjectURL(expected)}
  },[key,id]);A(ok,selector+' 正面小像不一致');
 };
 const classicExport=async()=>{
  await hit('scroll:0');await hit('book:tea');await hit('book:saveTea');await hit('book:export');
  await p.check('[name="includeFace"][value="2"]');
  const download=p.waitForEvent('download');await hit('book:download');
  const data=await fs.promises.readFile(await (await download).path(),'utf8');
  A.equal((data.match(/<figure>/g)||[]).length,1);
  A.equal((data.match(/data:image\/png;base64,/g)||[]).length,1);
  A.doesNotMatch(data,/file:|blob:|<svg|<script|image\/webp|scrollBook|visage|editRef|欧阳知微/);
  const page=await ctx.newPage();
  try{
   await page.setContent(data);
   A.equal(await page.locator('img').count(),1);
   const size=await page.locator('figure img').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]});
   A(size[0]>0&&size[0]*5===size[1]*4,'仅导出 4:5 单格');
   A.match(await page.innerText('figcaption'),/欧阳景明/);
   await page.screenshot({path:path.join(qa,'classicSouvenir'+width+'.png')});
  }finally{await page.close()}
  await hit('book:clear');await hit('tab:home');
 };
 try{
 if(web)await ctx.route('**/*',r=>r.request().url().startsWith(url)||r.request().url().startsWith('blob:')?r.continue():r.abort());
 else await ctx.setOffline(true);
 await p.goto(url);await p.locator('#eraStory').uncheck();await hit('start:0');await hit('found');
 await shot('court');await hit('unit:1');await hit('choose:rest');await p.waitForTimeout(300);await hit('advance');
 A.equal((await state()).day,1);await hit('tab:logs');A(await p.locator('.bk-item').count()>0);
 await hit('save');await hit('write:1');const save=await state();await hit('read:1');await hit('load:1');await p.reload();A.deepEqual(await state(),save);
 await upload(fixture);let g=await state();A.equal(g.people.length,5);A.equal(g.sea.voyages.length,2);
 await classic('.profile','mature:0');await shot('classicHome');
 await hit('details:2');await classic('.detailTop','mature:0');await shot('classicPerson');
 await hit('atelier:2');
 const paint='.af-classic #afFigure',choosePlain=()=>p.locator('.af-classic input[name="look"][value="0"] + span').click();
 await classic(paint,'mature:0');await shot('classicPaint');
 await choosePlain();await classic(paint,'people:4');await shot('classicTry');
 await p.click('#afCancel');A.deepEqual(await state(),g);await classic('.detailTop','mature:0');
 await hit('tree:find:2');await hit('tree:wide');await shot('classicWide','.ft-panel');
 const tiles=['people:6','mature:0','young:5','royals:3','stages:2'];
 for(const [i,tile] of tiles.entries())await classic('.ft-node[data-person="'+(i+1)+'"] .ft-avatar',tile);
 await hit('tree:wide');await hit('tab:home');
 await classicExport();A.deepEqual(await state(),g);
 await changeStyle('layered');A.equal(await p.locator('.profile .portrait.likeness[data-portrait="E"]').count(),1);await checkFront('.profile .likeness',2);await shot('home');
 await p.reload();A.deepEqual(await state(),g);A.equal(await p.locator('.profile [data-portrait="E"]').count(),1);
 for(let i=0;i<3;i++){await hit('house:open:'+i);A((await p.locator('.house-title h3').first().innerText()).includes(['清溪商号','龙江镖局','问津书院'][i]));await hit('tab:home')}
 await hit('details:2');await checkFront('.detailTop .likeness',2);await shot('person');await hit('atelier:2');await shot('paint');
 const part=(i,v)=>p.selectOption('[name=part'+i+']',String(v));
 const preview=()=>p.locator('#afFigure .likeness').getAttribute('data-af');
 await checkFront('#afFigure .likeness',2);
 const original=await preview();
 A.equal(await p.locator('[name=part2] option:checked').innerText(),'随龄 · 方巾');
 await part(5,0);A.notEqual(await preview(),original);await p.click('#afCancel');A.deepEqual(await state(),g);
 await hit('atelier:2');await p.click('[data-try="2"]');
 A.equal(await p.inputValue('[name=part2]'),'3');A.equal(await p.inputValue('[name=part5]'),'0');
 await shot('try');await hit('close');A.deepEqual(await state(),g);await hit('details:2');await hit('atelier:2');
 const look=[0,1,3,0,1,0];
 for(const [i,v] of look.entries()){
  const before=await preview();
  const pic=()=>p.locator('#afFigure').screenshot({animations:'disabled'});
  const a=await pic();await part(i,v);A.notEqual(await preview(),before);
  A.notDeepEqual(await pic(),a,'部件未变化 '+i);
 }
 await p.click('#afApply');const locked=await state();const expected=structuredClone(g);expected.people[1].locks=look;
 A.deepEqual(locked,expected);
 await p.reload();A.deepEqual(await state(),locked);
 // 既有的六项选择仍可切回。换整画、跨刷新和恢复随龄都不能重写遗传底稿。
 await changeStyle('classic');await p.reload();await classic('.profile','mature:0');A.deepEqual(await state(),locked);
 await hit('details:2');await hit('atelier:2');await choosePlain();await p.click('#afApply');
 const dressed=structuredClone(locked);Object.assign(dressed.people[1],{outfit:0,outfitStage:4});
 A.deepEqual(await state(),dressed);await p.reload();await classic('.profile','people:4');A.deepEqual(await state(),dressed);
 await hit('details:2');await hit('atelier:2');await p.click('#afReset');await classic(paint,'mature:0');
 await p.click('#afCancel');A.deepEqual(await state(),dressed);await classic('.detailTop','people:4');
 await hit('atelier:2');await p.click('#afReset');await p.click('#afApply');await hit('close');
 await classic('.profile','mature:0');A.deepEqual(await state(),locked);
 await changeStyle('layered');await p.reload();A.deepEqual(await state(),locked);await hit('details:2');await hit('atelier:2');
 await p.click('#afReset');A.equal(await preview(),original);await p.click('#afCancel');A.deepEqual(await state(),locked);
 await hit('edit:2');await p.locator('input[name=look][value="1"] + span').click();await hit('identity:2');
 A.equal((await state()).people[1].outfit,1);await shot('legacy');
 await hit('atelier:2');await p.click('#afReset');await p.click('#afCancel');A.equal((await state()).people[1].outfit,1);
 await hit('edit:2');await p.locator('input[name=look][value="-1"] + span').click();await hit('identity:2');
 A.equal(await p.locator('.detailTop .likeness').count(),1);await shot('restored');
 await hit('close');await upload(locked);A.deepEqual(await state(),locked);
 await hit('save');await hit('editor');await hit('editPage:assets');await hit('quick:rich');await hit('reviewEdit');await hit('commitEdit');
 A((await state()).editRef);await hit('save');await hit('undoEdit');await hit('restoreEdit');A.deepEqual(await state(),locked);
 await hit('details:2');await hit('atelier:2');await p.click('#afReset');await p.click('#afApply');A.deepEqual(await state(),g);
 await hit('tree:find:2');await shot('tree','.ft-panel');await hit('tree:wide');await shot('wide','.ft-panel');
 for(let i=1;i<=5;i++)A.equal(await p.locator('.ft-node[data-person="'+i+'"] .ft-avatar .likeness[data-portrait="E"]').count(),1);
 for(let i=1;i<=5;i++)await checkFront('.ft-node[data-person="'+i+'"] .ft-avatar .likeness',i);
 if(width===320)await hit('tree:in');
 const spot=()=>p.locator('.ft-scroll').evaluate(el=>[el.scrollLeft,el.scrollTop]);
 await p.locator('.ft-node [data-act="scroll:2"]').scrollIntoViewIfNeeded();const saved=await spot();
 await hit('scroll:2');A.equal(await p.inputValue('#bk-who'),'2');await hit('scrollBack:2');
 A.deepEqual(await spot(),saved);A(await p.locator('body.ft-open').count());await hit('tree:wide');
 await hit('tree:kind:3');await hit('tree:search');await p.fill('#ft-query','清荷');await hit('tree:apply');A(await p.locator('.ft-node[data-person="3"]').count());
 await hit('tree:kind:0');await hit('tab:world');await shot('map','.at-wrap');
 await at('toggle:sail');A.equal(await p.locator('.at-ship').count(),0);await at('toggle:sail');
 await p.fill('#at-query','福船');await at('find');await at('zoom:+');await p.waitForTimeout(330);const c=await camera();
 await hit('tab:clan');await hit('tab:world');await p.waitForTimeout(350);A.deepEqual(await camera(),c);await shot('ship','.at-sheet');
 await upload(locked);await hit('scroll:0');await shot('book','.bk');await hit('book:tea');await shot('tea');A.match(await p.innerText('.bk-contract'),/净得 18 两/);
 await hit('book:saveTea');await hit('book:export');await p.check('[name="includeFace"][value="2"]');await shot('export');
 const d=p.waitForEvent('download');await hit('book:download');const f=await d,html=await fs.promises.readFile(await f.path(),'utf8');
 A(html.includes('另收 24 两'));A(html.includes('data-portrait="E"'));A(html.includes('data-view="front"'));A.equal((html.match(/data-layer=/g)||[]).length,6);A(html.includes('#25353b')&&html.includes('#547166'));A.equal((html.match(/<figure>/g)||[]).length,1);A(!/file:|blob:|editRef|scrollBook|visage|<script|问津书院|龙虎|欧阳知微/.test(html));
 const off=await ctx.newPage();await off.setContent(html);A.equal(await off.locator('svg').count(),1);await off.screenshot({path:path.join(qa,'new'+width+'souvenir.png')});await off.close();
 await p.selectOption('#bk-year','1488');await p.selectOption('#bk-who','2');await hit('book:reset');
 await hit('tab:home');await upload(g);await hit('display');await hit('showMode:lite');A.deepEqual(await state(),g);
 await p.reload();A(await p.locator('.display-lite .portrait.likeness').count());await hit('tab:clan');await hit('tree:in');await hit('tab:world');A(await p.locator('.at-ship').count()>=2);await hit('tab:home');
 await hit('display');await hit('showMode:reduced');A.deepEqual(await state(),g);
 await p.evaluate(()=>window.scrollBy(0,500));await hit('details:2');await p.evaluate(()=>document.querySelector('#popup').style.fontSize='150%');
 A.equal(await p.locator('#popup').evaluate(el=>getComputedStyle(el).position),'fixed');await hit('scroll:2');await hit('tab:home');
 const bad=structuredClone(g);bad.scrollBook.entries[0].ids=[99999];await upload(bad,false);A.deepEqual(await state(),g);
 if(archive){const old=JSON.parse(fs.readFileSync(archive,'utf8'));old.people[0].outfit=1;old.people[0].outfitStage=5;
 await upload(old);const migrated=await state();A.equal(migrated.seed,old.seed);A.equal(migrated.people[0].outfit,1);A.equal(migrated.scrollBook.prior,121);await p.reload();A.deepEqual(await state(),migrated);
 await hit('tab:logs');await hit('book:tea');await hit('book:saveTea');await hit('book:export');await p.check('[name="includeFace"][value="1"]');
 const oldDownload=p.waitForEvent('download');await hit('book:download');A((await fs.promises.readFile(await (await oldDownload).path(),'utf8')).includes('data:image/png;base64,'));
 await hit('tab:home');await hit('unit:90');await hit('choose:rest');await p.waitForTimeout(400);await hit('advance');
 let n=20;while((await state()).event&&n-->0)await hit('event:0');
 A(n>0);A((await state()).scrollBook.entries.some(e=>e.kind==='voyage'));await p.reload();await hit('tab:logs');A((await p.innerText('.bk')).includes('返港存记'));
 } A.deepEqual(errors,[]);console.log(width,'三房、换装、修改器、查谱与返回、双船、纪念页、损坏档通过',archive?'含旧整画导出':'');
 }catch(e){console.log(width,web,e.stack,errors.slice(0,3),(await p.innerText('body')).slice(-140));process.exitCode=1;await p.screenshot({path:path.join(qa,'fail'+width+'.png')});}finally{await ctx.close()}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({channel:'chrome'});try{for(const w of [390,320,1280])await inspect(b,w)}finally{await b.close();server.close()}})();
