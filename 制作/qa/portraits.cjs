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
 try{
 if(web)await ctx.route('**/*',r=>r.request().url().startsWith(url)||r.request().url().startsWith('blob:')?r.continue():r.abort());
 else await ctx.setOffline(true);
 await p.goto(url);await p.locator('#eraStory').uncheck();await hit('start:0');await hit('found');
 await shot('court');await hit('unit:1');await hit('choose:rest');await p.waitForTimeout(300);await hit('advance');
 A.equal((await state()).day,1);await hit('tab:logs');A(await p.locator('.bk-item').count()>0);
 await hit('save');await hit('write:1');const save=await state();await hit('read:1');await hit('load:1');await p.reload();A.deepEqual(await state(),save);
 await upload(fixture);let g=await state();A.equal(g.people.length,5);A.equal(g.sea.voyages.length,2);await shot('home');
 for(let i=0;i<3;i++){await hit('house:open:'+i);A((await p.locator('.house-title h3').first().innerText()).includes(['清溪商号','龙江镖局','问津书院'][i]));await hit('tab:home')}
 await hit('details:2');await shot('person');await hit('atelier:2');await shot('paint');
 const part=(i,v)=>p.selectOption('[name=part'+i+']',String(v));
 const preview=()=>p.locator('#afFigure .likeness').getAttribute('data-af');
 const original=await preview();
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
 await p.reload();A.deepEqual(await state(),locked);await hit('details:2');await hit('atelier:2');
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
 A(html.includes('另收 24 两'));A(html.includes('#25353b')&&html.includes('#547166'));A.equal((html.match(/<figure>/g)||[]).length,1);A(!/file:|blob:|editRef|scrollBook|visage|<script|问津书院|龙虎|欧阳知微/.test(html));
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
