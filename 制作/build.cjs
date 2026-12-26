
// node build.cjs 生成桌面单文件。加 --all 还会同步本地手机版单文件与 dist。
const fs=require('node:fs');
const path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const sheets=['estate','summer','autumn','winter','people','activities','hills','young','stages','vistas','festivals','faces','mature','royals','manors'];
const scripts=['engine.js','icons.js','legacy.js','seasons.js','world.js','sea.js','exam.js','events.js','houses.js','diplomacy.js','embassy.js','campaign.js','court.js','palace.js','economy.js','market.js','scenarios.js','appearance.js','chronicle.js','atlas.js','pedigree.js','desk.js'];
const styles=['style','legacy','detail','dynasty','pedigree','workshop','world','houses','diplomacy','court','market','scenarios','appearance','chronicle','atlas','desk'].map(n=>read(n+'.css')).join('\n');

// 两个可打印的 ASCII 字符可表示 13 位。跳过 <，保证原始数据不会结束 script 标签。
// 画稿仅改变封装，构建时逐字节回读校验。网页不必再把数 MB 的 data URL 作为 CSS 解析。
function pack(bytes){
  const out=Buffer.alloc(Math.ceil(bytes.length*8/13)*2);
  const digit=v=>33+v+(v>=27?1:0);
  let bits=0,value=0,pos=0;
  for(const byte of bytes){
    value|=byte<<bits;bits+=8;
    if(bits<13)continue;
    const pair=value&8191;
    out[pos++]=digit(pair%91);out[pos++]=digit(Math.floor(pair/91));
    value>>>=13;bits-=13;
  }
  if(bits){out[pos++]=digit(value%91);out[pos++]=digit(Math.floor(value/91));}
  return out.toString('ascii');
}
function unpack(text,size){
  const bytes=new Uint8Array(size);
  const digit=c=>c-33-(c>60?1:0);
  let bits=0,value=0,pos=0;
  for(let i=0;i<text.length;i+=2){
    value|=(digit(text.charCodeAt(i))+91*digit(text.charCodeAt(i+1)))<<bits;
    bits+=13;
    while(bits>=8&&pos<size){
      bytes[pos++]=value;value>>>=8;bits-=8;
    }
  }
  return bytes;
}
function installArt(decode){
  // 首屏只解开本季和当前栏目所需的画稿，未访问的整幅立绘仍保持紧凑封装。
  const sheets=new Map();
  for(const el of document.querySelectorAll('script[data-art]')){
    sheets.set(el.dataset.art,el);el.remove();
  }
  globalThis.mingArt=(...keys)=>{
    for(const key of keys){
      const el=sheets.get(key);
      if(!el)continue;
      const bytes=decode(el.textContent,Number(el.dataset.size));
      const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
      document.documentElement.style.setProperty('--'+key,'url("'+url+'")');
      sheets.delete(key);
    }
  };
}
async function artwork(){
  const sharp=require('sharp');
  return Promise.all(sheets.map(async name=>{
    const quality=['people','young','stages','faces','mature','royals'].includes(name)?92:88;
    const bytes=await sharp('素材/'+name+'.png').webp({quality,effort:5}).toBuffer();
    const data=pack(bytes);
    if(!bytes.equals(unpack(data,bytes.length)))throw Error('画稿校验失败 '+name);
    const tag=`<script type="application/octet-stream" data-art="${name}" data-size="${bytes.length}">${data}</script>`;
    return {name,bytes,tag};
  }));
}
function offline(file,art,app,extraCSS=''){
  const css=(styles+'\n'+extraCSS).replace(/\/\*[\s\S]*?\*\//g,'').replace(/^[ \t]+/gm,'');
  const html=`<!DOCTYPE html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f5efdf">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src blob:; font-src data:">
<title>大明世家 v3.1.2 · 掌家有方 · 传承立绘与正面小像</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='46' height='46' x='1' y='1' rx='7' fill='%23a33827'/%3E%3Ctext x='6' y='37' font-size='35' fill='%23fff5dc'%3E明%3C/text%3E%3C/svg%3E">
<style>${css}</style></head>
<body><div id="root"></div><dialog id="popup" aria-labelledby="dialogTitle"></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<input type="file" accept=".json,application/json" id="import" hidden>
<noscript>请在浏览器中开启 JavaScript 以运行《大明世家》。</noscript>
${art.map(a=>a.tag).join('\n')}
<script>(${installArt})(${unpack});</script>
<script>${scripts.map(read).join('\n')}
${app}</script></body></html>`;
  const output=path.resolve('..',file);
  fs.writeFileSync(output,html);console.log(output,Buffer.byteLength(html),'bytes');
}
async function build(){
  const art=await artwork();
  offline('大明世家.html',art,read('app.js'));
  if(process.argv.includes('--all'))await require('./mobile.cjs')(art);
}
module.exports={artwork,offline,pack,unpack,read,scripts,styles};
if(require.main===module)build();
