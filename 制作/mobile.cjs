/* 生成独立的静态手机版。只带游戏代码和内嵌画稿，不读取本机存档。 */
const fs=require('node:fs'), path=require('node:path'), sharp=require('sharp');
process.chdir(__dirname);
const dest=path.resolve('../手机版/dist');
const put=(file,data)=>fs.writeFileSync(path.join(dest,file),data);
const {read,artwork,offline,scripts,styles}=require('./build.cjs');
async function main(art){
  fs.mkdirSync(dest,{recursive:true});
  const mobile=read('mobile.css');
  const refs=art.map(({name,bytes})=>{
    put(name+'.webp',bytes);
    return '--'+name+':url("'+name+'.webp");';
  });
  put('game.css',':root{'+refs.join('')+'}'+styles+'\n'+mobile);
  const game=read('app.js')
    .replace("const right=icon('arrow',15)","const right=''")
    .replace("+icon('next',21)","").replace("icon('back',16)+","")
    .replace("离线游玩","手机游玩与存档")
    .replace('进度随操作保存在本浏览器中。更换浏览器、文件位置或清理数据前，请先在右上方「存档」导出备份。','可通过手机浏览器的「添加到主屏幕」保存游戏入口。进度只保存在当前浏览器。要继续旧版进度，先在原游戏导出备份，再用右上角「存档」导入。')
    .replace('${a.desc}</small>','${a.desc.replace(/ /g,"")}</small>');
  put('app.js',game);
  offline('大明世家手机版.html',art,game.replace('可通过手机浏览器的「添加到主屏幕」保存游戏入口。','此文件可离线使用。'),mobile);
  for(const f of scripts)put(f,read(f));
  const symbol=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="#1c4c44"/>
    <rect x="15" y="15" width="98" height="98" rx="13" fill="#b33928" stroke="#f6d398" stroke-width="3"/>
    <rect x="20" y="20" width="88" height="88" rx="8" fill="none" stroke="#e8b770"/>
    <g stroke="#fff2cc" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none">
      <path d="M34 88V39H54V83H34M34 61H54M59 96Q69 84 69 60V33H94V96L83 94M69 54H94M68 73H94"/>
    </g></svg>`;
  for(const side of [180,192,512])put('ming-'+side+'.png',await sharp(Buffer.from(symbol)).resize(side,side).png().toBuffer());
  put('app.webmanifest',JSON.stringify({name:'大明世家',short_name:'大明世家',lang:'zh-CN',id:'/',start_url:'/',scope:'/',display:'standalone',background_color:'#f6efdf',theme_color:'#f6efdf',icons:[192,512].map(n=>({src:'/ming-'+n+'.png',type:'image/png',sizes:n+'x'+n}))},null,2));
  put('index.html',`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<title>大明世家 v3.1.2 · 掌家有方 · 传承立绘与正面小像</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f6efdf">
<meta name="apple-mobile-web-app-title" content="大明世家">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="description" content="五个年代任选立户，在家宅案头查交货与收支，为家人更换传承立绘，在家史长卷回看世代兴衰。">
<meta name="robots" content="noindex,nofollow">
<link rel="manifest" href="/app.webmanifest" crossorigin="use-credentials">
<link rel="apple-touch-icon" href="/ming-180.png">
<link rel="icon" type="image/png" href="/ming-192.png">
<link rel="stylesheet" href="/game.css?v=312-front">
${[...scripts,'app.js'].map(file=>'<script src="/'+file+'?v=312-front" defer></script>').join('\n')}
</head><body>
<div id="root"></div><dialog id="popup" aria-labelledby="dialogTitle"></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<input type="file" accept=".json,application/json" id="import" hidden>
<noscript>请在浏览器中开启 JavaScript 以运行《大明世家》。</noscript>
</body></html>`);
}
module.exports=main;
if(require.main===module)artwork().then(main);
