/* 先用 v3.0 的 node check-visuals.cjs --large big.json 在新路径生成同一份测试进度。
   node qa/perf.cjs <旧版双端目录> <big.json> [结果.json] [轮数=5] [新版目录=仓库根]
   需要 Chrome 和 Playwright。每次新建离线浏览器环境，只读单文件、样档。 */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [base,input,output,count='5',current=path.resolve(__dirname,'../..')]=process.argv.slice(2);
const rounds=Number(count),slot='ming-household-1-auto';
assert(base&&input&&Number.isInteger(rounds)&&rounds>=1,'请传入旧版目录和大谱样档，正式测量至少五轮');
const sample=fs.readFileSync(input,'utf8'),g=JSON.parse(sample);
assert.equal(g.people.length,305);assert.equal(g.housebook.rooms.filter(Boolean).length,3);assert.equal(g.sea.voyages.length,2);
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const file=(dir,width)=>path.resolve(dir,width===390?'大明世家手机版.html':'大明世家.html');
const widths=[390,1280],versions={before:base,after:current};
const metadata={sample:sha(input),bytes:Buffer.byteLength(sample),rounds,offline:true,reducedMotion:'reduce',files:{}};
for(const [name,dir] of Object.entries(versions))for(const w of widths)metadata.files[name+w]=sha(file(dir,w));

async function run(browser,width,version,round){
 const mobile=width===390,context=await browser.newContext({
   viewport:{width,height:mobile?844:890},hasTouch:mobile,isMobile:mobile,offline:true,reducedMotion:'reduce'
 });
 try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.addInitScript(([slot,save])=>localStorage.setItem(slot,save),[slot,sample]);
   await page.goto(pathToFileURL(file(versions[version],width)).href);
   const data=await page.evaluate(async({slot,head})=>{
     const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()))));
     const button=act=>document.querySelector('[data-act="'+act+'"]');
     const requireState=(condition,label)=>{if(!condition)throw Error(label)};
     const time=async f=>{const t=performance.now();f();return Math.round(await frame()-t)};
     const start=Math.round(await frame());
     const game=JSON.parse(localStorage.getItem(slot));
     requireState(game.people.length===305&&game.head===head&&!document.querySelector('dialog[open]'),'进度未正确载入');
     const t=performance.now();
     button('tab:clan').click();
     const sync=Math.round(performance.now()-t),tree=Math.round(await frame()-t);
     const all=()=>Array.from(document.querySelectorAll('.ft-node'));
     const mounted=all().length,bounds=document.querySelector('.ft-scroll').getBoundingClientRect();
     // 可见范围以谱窗为准，包含在页面折线下、滑动页面即可看到的部分。
     const visible=all().filter(node=>{
       const box=node.getBoundingClientRect();
       return box.right>bounds.left&&box.left<bounds.right&&box.bottom>bounds.top&&box.top<bounds.bottom;
     });
     const target=document.querySelector('.ft-node[data-person="'+head+'"] .ft-circle-btn');
     requireState(target&&visible.length,'未挂载家主或人物');
     const ids=visible.map(el=>el.dataset.person);
     const hasHit=el=>{
       const box=el.querySelector('.ft-avatar').getBoundingClientRect();
       const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
       return hit&&hit.closest('button')===el;
     };
     const onScreen=Boolean(hasHit(target));
     // 旧版若需下滑到家主，保留其首帧数据，并将滚动计入实际可点时间。
     if(!onScreen)target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
     await Promise.all(visible.map(async node=>{
       const face=node.querySelector('.ft-avatar .portrait'),btn=node.querySelector('.ft-circle-btn');
       requireState(face&&btn&&!btn.disabled&&btn.dataset.act==='details:'+node.dataset.person,'人物按钮未就绪');
       const css=getComputedStyle(face);
       const match=/^url\(["']?([^"')]+)["']?\)$/.exec(css.backgroundImage);
       requireState(match&&face.getBoundingClientRect().width&&css.visibility==='visible'&&Number(css.opacity)>0,'小像未绘制');
       const image=new Image();image.src=match[1];await image.decode();
     }));
     const ready=Math.round(await frame()-t);
     requireState(hasHit(target),'家主头像不能命中');
     target.click();
     requireState(document.querySelector('dialog[open] [data-act="scroll:'+head+'"]'),'第一次点击未打开详情');
     document.querySelector('dialog[open] [data-act="close"]').click();
     await frame();
     if(button('tree:all')){button('tree:all').click();await frame()}
     const whole=all().length,zoom=await time(()=>button('tree:in').click());
     button('tree:search').click();await frame();
     const select=document.querySelector('#ft-branches');
     requireState(select&&[...select.options].some(o=>o.value==='6'),'缺少第六号分支');
     const branch=await time(()=>{select.value='6';select.dispatchEvent(new Event('change',{bubbles:true}))});
     requireState(document.querySelector('.ft-context')&&document.querySelector('.ft-picked[data-person="6"]'),'切支失败');
     return {start,tree,ready,zoom,branch,sync,mounted,whole,onScreen,ids};
   },{slot,head:g.head});
   assert.deepEqual(errors,[]);
   return {version,width,round,...data};
 }finally{await context.close()}
}

function report(results){
 const summary={};
 for(const width of widths)for(const version of Object.keys(versions)){
   const rows=results.filter(r=>r.width===width&&r.version===version);
   const entry=summary[version+width]={};
   for(const key of ['start','tree','ready','zoom','branch','sync','mounted','whole']){
     const x=rows.map(row=>row[key]).sort((a,b)=>a-b);
     entry[key]={median:(x[Math.floor(x.length/2)]+x[Math.floor((x.length-1)/2)])/2,max:x.at(-1)};
   }
 }
 return summary;
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),results=[];
 metadata.chrome=browser.version();
 console.log(JSON.stringify(metadata));
 try{
   for(let i=0;i<rounds;i++)for(const w of widths){
     for(const v of i%2?['after','before']:['before','after']){
       const row=await run(browser,w,v,i+1);results.push(row);console.log(JSON.stringify(row));
     }
     const [a,b]=results.slice(-2);
     assert.deepEqual(a.ids.sort(),b.ids.sort(),'前后谱窗中显示的人物不同');
   }
   const summary=report(results);console.log(JSON.stringify(summary));
   if(output)fs.writeFileSync(output,JSON.stringify({metadata,results,summary},null,2),{flag:'wx'});
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
