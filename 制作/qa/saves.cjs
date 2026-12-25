/* 在「制作」运行 node qa/saves.cjs [离线 HTML 路径]。需 Node.js、playwright 和 Chrome。
 * 默认检查 ../大明世家.html。手机端可传 ../大明世家手机版.html。
 * 浏览器断网，使用临时用户环境，不读取玩家进度。所有故障均由测试页模拟。
 */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../../大明世家.html'));
const url=pathToFileURL(file).href;
function instrument(){
 if(location.protocol!=='file:')return;
 const prefix='ming-household-1-',store=window.localStorage;
 const read=store.getItem.bind(store),write=store.setItem.bind(store);
 const mode=()=>sessionStorage.getItem('fault');
 const denied=()=>{throw new DOMException('测试禁用','SecurityError');};
 const quota=()=>{throw new DOMException('测试满额','QuotaExceededError');};
 let writes=0;
 // 保留独立读回通道，以便在禁读模式下核实原档确实没变。
 window.saveProbe={
  raw:k=>read(prefix+k),
  put:(k,v)=>v===null?store.removeItem(prefix+k):write(prefix+k,v),
  fault:m=>sessionStorage.setItem('fault',m),
  count:()=>writes
 };
 if(mode()==='getter')Object.defineProperty(window,'localStorage',{get:denied});
 const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
 Storage.prototype.getItem=function(k){
  if(this===store&&mode()==='denyRead')denied();
  return get.call(this,k);
 };
 Storage.prototype.setItem=function(k,v){
  if(this===store&&k.startsWith(prefix)){
   const s=k.slice(prefix.length);
   if(mode()==='denyWrite')denied();
   if(mode()==='quota'||mode()==='quota:'+s)quota();
   if(s==='auto')writes++;
  }
  return set.call(this,k,v);
 };
}
async function run(b){
 const ctx=await b.newContext({offline:true,acceptDownloads:true,viewport:{width:320,height:760},hasTouch:true,isMobile:true});
 try{
  await ctx.addInitScript(instrument);
  const errors=[];
  ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.stack)));
  const p=await ctx.newPage();
  p.setDefaultTimeout(10000);
  const raw=(k='auto')=>p.evaluate(k=>saveProbe.raw(k),k);
  const state=async k=>JSON.parse(await raw(k));
  const put=(k,v,page=p)=>page.evaluate(([k,v])=>saveProbe.put(k,v),[k,v]);
  const fault=mode=>p.evaluate(mode=>saveProbe.fault(mode),mode);
  const reset=async(mode='',slots={})=>{
   await p.evaluate(({mode,slots})=>{
    saveProbe.fault(mode);
    for(const [k,v] of Object.entries(slots))saveProbe.put(k,v);
   },{mode,slots});
   await p.reload();
  };
  const button=a=>p.locator('[data-act="'+a+'"]:visible').last();
  const hit=async(...actions)=>{
   for(const a of actions){
    try{await button(a).evaluate(el=>{if(el.disabled)throw Error('禁用 '+el.dataset.act);el.click();});}
    catch(e){throw Error('未能点击 '+a+'\n'+errors.join('\n')+'\n'+(await p.locator('#popup').innerText()).slice(0,500)+'\n'+e.message);}
   }
  };
  const popup=()=>p.locator('#popup').innerText();
  const check=async re=>A.match(await popup(),re);
  const warning=()=>p.locator('[data-save]').innerText();
  const setup=async sn=>{
   await p.locator('#eraStory').evaluate(el=>{if(el.checked)el.click();});
   await p.locator('#newSurname').fill(sn);
   await hit('start:0','found');
  };
  const download=async(a='export')=>{
   const [d]=await Promise.all([p.waitForEvent('download'),hit(a)]);
   return fs.readFileSync(await d.path(),'utf8');
  };
  const upload=async text=>{
   await p.locator('#import').setInputFiles({name:'备份.json',mimeType:'application/json',buffer:Buffer.from(text)});
   await p.locator('.popup-confirm:visible, #dialogTitle:has-text("无法导入")').first().waitFor();
  };
  const width=async()=>A(await p.evaluate(()=>[...document.querySelectorAll('.dialogBody,.slot')].every(e=>e.scrollWidth<=e.clientWidth+2)),'320px 存档界面横向溢出');
  const ok=msg=>{A.deepEqual(errors,[]);console.log('✓ '+msg);};

  await p.goto(url);
  await setup('秦');
  const original=await raw(),base=JSON.parse(original);
  A.equal(base.house,'秦');
  await hit('save','write:1','write:2','write:3');
  for(const n of [1,2,3])A.deepEqual(await state(n),base);
  await width();
  await hit('close','unit:1');
  const before=await raw();
  await fault('quota:auto');
  await hit('choose:rest','advance');
  A.match(await warning(),/空间不足/);
  await hit('save','write:2','overwrite:2');
  await check(/手动档二已存入/);
  await check(/自动保存失败/);
  await check(/上次自动保存至 .*1月1日/);
  const live=JSON.parse(await download());
  A.equal(live.day,1);
  A.deepEqual(await state(2),live);
  A.equal(await raw(),before);
  await fault('quota');
  await hit('write:3','overwrite:3');
  await check(/写入失败/);A.equal(await raw(3),original);
  ok('三手动槽、配额不足、自动失败且手动成功、上次保存日期');

  await hit('read:1','load:1');
  await check(/仅本次打开/);
  await hit('save');
  A.deepEqual(JSON.parse(await download()),live);
  await hit('read:1','load:1','openOnce');
  A.match(await warning(),/仅本次打开/);
  await fault('');
  await hit('unit:1','save');
  A.equal(await raw(),before);
  A.equal(JSON.parse(await download()).day,0);
  await hit('returnGame','confirmReturn','save');
  A.deepEqual(JSON.parse(await download()),live);
  await fault('quota:auto');
  await upload(original);
  await hit('acceptImport');await check(/自动保存失败/);
  await hit('save','new');
  await setup('方');
  await check(/自动保存失败/);
  A.equal(await raw(),before);
  await hit('openOnce','save');
  A.equal(JSON.parse(await download()).house,'方');
  await hit('returnGame','confirmReturn','save');
  A.deepEqual(JSON.parse(await download()),live);
  await fault('');
  await hit('close','unit:1');
  A.equal((await state()).day,1);
  await p.reload();
  A.equal((await state()).day,1);
  ok('切档、导入与重开失败时保留进度，临时局暂停自动保存并可返回原局');

  const damaged='  { "损坏": "<b>原 文</b>"\r\n\t  ',future=JSON.stringify({...base,version:42});
  await reset('',{auto:damaged,1:damaged,2:future,3:original});
  await check(/自动存档无法读取/);await check(/版本暂不支持/);
  await width();
  A.equal(await download(),damaged);
  A.equal(await download('raw:1'),damaged);
  A.equal(await download('raw:2'),future);
  A(await button('read:1').isDisabled());A(await button('read:2').isDisabled());
  await upload(future);await check(/版本暂不支持/);
  await hit('save');await upload(damaged);await check(/无法导入/);
  await hit('save');await upload(JSON.stringify({...base,focus:10000000}));await check(/无法导入/);
  A.equal(await raw(),damaged);
  await hit('save','read:3','load:3');
  A.deepEqual(await state(),base);
  await hit('save','write:1');await check(/数据损坏/);
  await hit('save','write:2');await check(/版本暂不支持/);
  await hit('save');await width();
  A.equal(await raw(1),damaged);A.equal(await raw(2),future);
  ok('坏档与高版本逐字下载、明确告知覆盖对象、拒绝无效导入');

  const peer=await ctx.newPage();
  await peer.goto(url);
  await hit('read:3');await put(3,damaged,peer);await hit('load:3');
  await check(/已变化/);A.equal(await raw(3),damaged);
  await hit('write:1');await put(1,future,peer);await hit('overwrite:1');
  await check(/已在别处变化/);A.equal(await raw(1),future);
  await put(3,original,peer);
  await hit('close','save','read:3');
  await put('auto',JSON.stringify(live),peer);await hit('load:3');
  await check(/已在别处变化/);
  await hit('save','close','unit:1');
  A.deepEqual(await state(),live);
  await hit('save','readAuto','confirmAuto','save','read:3');
  const count=await p.evaluate(()=>saveProbe.count());
  await button('load:3').evaluate(el=>{el.click();el.click();});
  A.equal(await p.evaluate(()=>saveProbe.count()),count+1);
  A.deepEqual(await state(),base);
  await peer.close();
  ok('真实第二标签页在确认中更换手动档与自动档、重复确认只切换一次');

  const review=()=>hit('save','editor','editPage:assets','quick:rich','reviewEdit');
  await review();await hit('commitEdit');
  A((await state()).editRef);
  const undo=await raw('editorUndo'),edited=await raw();
  await hit('save','undoEdit','restoreEdit');
  A.deepEqual(await state(),base);
  await review();await fault('quota:auto');await hit('commitEdit');
  await check(/修改尚未生效/);
  A.equal(await raw('editorUndo'),undo);A.deepEqual(await state(),base);
  await reset('quota:editorUndo',{auto:original});
  await review();await hit('commitEdit');await check(/无法保存修改前/);
  A.deepEqual(await state(),base);
  await reset('quota:auto',{auto:edited});
  await hit('save','undoEdit','restoreEdit');
  await check(/仅本次打开/);
  A.equal(await raw(),edited);
  await hit('openOnce','save');
  A.deepEqual(JSON.parse(await download()),base);A.equal(await raw('editorUndo'),undo);
  ok('修改器撤销、写入失败回滚、撤销失败时保留两份进度');

  const legacy={...base};delete legacy.scrollBook;
  const oldText=JSON.stringify(legacy,null,2);
  await reset('quota:previous',{auto:oldText});
  await hit('save');await check(/更新前原档未写成/);
  A.equal(await raw(),oldText);A.equal(await raw('previous'),null);
  await fault('');
  await hit('close','unit:1','save');
  A.equal(await raw('previous'),oldText);
  A.equal(await download('raw:previous'),oldText);
  await hit('previous','restore');
  A.equal((await state()).scrollBook.version,1);
  A.equal(await raw('previous'),oldText);
  await hit('save');await upload(JSON.stringify(live));await hit('acceptImport');
  A.deepEqual(await state(),live);
  await p.reload();A.deepEqual(await state(),live);
  ok('更新前原档写入失败时保留旧文，恢复空间后迁移、旧档恢复和 JSON 往返');

  for(const mode of ['denyWrite','getter','denyRead']){
   const blocked=mode!=='denyWrite';
   await reset(mode,{auto:blocked?original:null});
   if(blocked){
    await hit('save');await check(/拒绝访问/);
    A.doesNotMatch(await popup(),/尚无存档/);
    await hit('close');
   }
   await setup('韩');
   A.match(await warning(),/自动保存失败/);
   await hit('unit:1','save');
   if(blocked)A(await button('write:1').isDisabled());
   const snap=JSON.parse(await download());
   A.equal(snap.house,'韩');A.equal(snap.unit,1);
   A.equal(await raw(),blocked?original:null);
   A.equal(await raw(3),original);
   A.equal(await raw('previous'),oldText);
  }
  ok('首次立户禁写、全局 localStorage 访问失败、只禁读仍可游玩导出，原槽未改');
 }finally{await ctx.close();}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{await run(b);console.log('存档保护通过 · '+path.basename(file));}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
