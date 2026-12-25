/* 在制作目录运行 node qa/desk.cjs 茶单.json [截图目录或 -] [离线HTML] [三代档.json] [改契档.json]。
 * 仅使用 check-desk --sample 等生成的样档，在隔离、断网的 Chrome 窗口中实走界面。 */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [, ,sample,folder,html=path.join(__dirname,'../../大明世家.html'),family,debt]=process.argv;
const url=pathToFileURL(path.resolve(html)).href;
if(folder&&folder!=='-')fs.mkdirSync(folder,{recursive:true});
async function play(browser,width,source,mode,kind){
 const ctx=await browser.newContext({offline:true,viewport:{width,height:width===390?844:760},
   hasTouch:width<700,isMobile:width<700,reducedMotion:mode==='reduced'?'reduce':'no-preference'});
 try{
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.stack));
  await page.addInitScript(({raw,mode})=>{
    localStorage.setItem('ming-household-1-auto',raw);
    localStorage.setItem('ming-household-1-display',mode);
  },{raw:fs.readFileSync(source,'utf8'),mode});
  await page.goto(url);
  async function frame(label){
    const bounds=await page.evaluate(()=>{
      const pop=document.querySelector('#popup[open]');
      return [document.documentElement.scrollWidth-innerWidth,pop?pop.scrollWidth-pop.clientWidth:0];
    });
    A(bounds.every(x=>x<=1),label+' '+width+' 溢出 '+bounds);
    if(folder&&folder!=='-'){
      await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>Number.isFinite(a.effect.getTiming().iterations)).map(a=>a.finished.catch(()=>{}))));
      await page.screenshot({path:path.join(folder,kind+'-'+label+'-'+width+'.png')});
    }
  }
  const button=key=>page.locator('button[data-act="'+key+'"]:visible');
  const click=key=>button(key).click(),popup=()=>page.locator('#popup[open]').innerText();
  const raw=(key='auto')=>page.evaluate(k=>localStorage.getItem('ming-household-1-'+k),key);
  const save=async n=>{await click('save');await click('write:'+n);await click('close');return raw(n);};
  const start=JSON.parse(await raw());
  A.deepEqual(errors,[]);
  if(kind==='tea'){
    A.equal(start.day,28);A.equal(start.unit,90);
    await click('choose:rest');await frame('home');
    await click('desk:open');A.match(await popup(),/驿递急茶/);await frame('desk');
    await click('desk:range:today');await click('desk:filter:wait');A.doesNotMatch(await popup(),/驿递急茶/);
    await click('desk:filter:decide');A.match(await popup(),/驿递急茶/);await click('close');
    await click('advance');A.match(await popup(),/再过 2 天截单，今天或明天可交/);
    await frame('warning');await click('desk:order:2');
    A.equal(await page.locator('.desk-target').getAttribute('data-order'),'2');
    await click('biz:reserve:2');await click('biz:send:2');await click('desk:back');
    A.match(await popup(),/休养生息/);A.match(await popup(),/在途/);A.doesNotMatch(await popup(),/截单/);
    await frame('payment');
    const sent=JSON.parse(await raw());
    A.equal(sent.focus,start.focus);A.equal(sent.t,0);A.equal(sent.day,28);A.equal(sent.unit,90);
    A.equal(sent.economy.orders[1].state,'交齐');A.equal(sent.economy.bills.length,2);
    A.equal(sent.seed,start.seed);
    await click('desk:continue');
    const finished=JSON.parse(await raw());A(finished.t*90+finished.day>=90);
    await page.reload();
    await click('choose:rest');await click('advance');await click('desk:continue');
    const skip=JSON.parse(await raw());
    A(skip.economy.receipts.some(r=>r.ref==='单2'&&r.text.includes('违约')));
    A.deepEqual(errors,[]);
    return [finished,skip];
  }
  if(kind==='family'){
    const before=await save(1);
    for(let i=0;i<20;i++){
      await click('desk:open');
      if(i===0){
        await click('desk:range:year');A.match(await popup(),/余 60 天/);A.match(await popup(),/余 150 天/);
        await frame('ships');
      }
      await click('close');
    }
    A.equal(await save(2),before);
    await click('desk:open');await click('desk:go:1');A.match(await page.locator('.desk-target').innerText(),/福建福船/);
    await click('desk:back');A.match(await popup(),/余 150 天/);
  }
  if(kind==='debt'){
    A.match(await popup(),/广船行改契/);await page.keyboard.press('Escape');A.match(await popup(),/广船行改契/);
    await page.locator('#root [data-act="desk:open"]').evaluate(el=>el.click());
    A.match(await popup(),/广船行改契/);await click('event:1');
    const amended=JSON.parse(await raw());A.equal(amended.opening.debt.due,180);
    await page.reload();await click('event:0');
    const paid=JSON.parse(await raw());A.equal(paid.opening.debt.paid,90);A.equal(paid.sea.completed,1);
  }
  A.deepEqual(errors,[]);
 }finally{await ctx.close();}
}
(async()=>{
 A(sample,'请传入 check-desk.cjs --sample 生成的茶单样档');
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const baseline=await play(browser,1280,sample,'standard','tea');
   A.deepEqual(await play(browser,390,sample,'lite','tea'),baseline);
   A.deepEqual(await play(browser,320,sample,'reduced','tea'),baseline);
   if(family)await play(browser,390,family,'reduced','family');
   if(debt)await play(browser,320,debt,'reduced','debt');
   console.log(path.basename(html),'案头断网试玩通过 1280/390/320 三种显示与两种选择',family?'双船 20 次':'',debt?'待答与改契':'');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
