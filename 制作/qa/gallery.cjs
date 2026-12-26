/* 制作目录下运行 node qa/gallery.cjs 三代样档.json 新图目录。对照使用游戏实际的 SVG。
 * 寿数和身份为显示测试的临时副本，不写入进度。 */
'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),F=require('../appearance.js');
const [file,folder]=process.argv.slice(2);
A(file&&folder,'请给出样档和截图目录');
const sample=fs.readFileSync(file,'utf8'),g=JSON.parse(sample);
A.equal(g.people.length,5);fs.mkdirSync(folder,{recursive:true});
const [grand,dad,mum]=g.people;
const years=[4,13,36,68];
const age=(p,a)=>({...p,born:g.t-4*a,bornDay:0,death:null});
const css=`*{box-sizing:border-box}body{margin:0;background:#f5eddd;color:#244d43;font:20px "Microsoft Yahei";padding:34px 46px 30px}
header,footer{display:flex;align-items:center;gap:18px}h1{font:700 42px KaiTi,serif;letter-spacing:3px;margin:0}
header{border-bottom:2px solid #c5ae7d;padding-bottom:18px}span{font:700 22px KaiTi,serif;border:2px solid #a94731;color:#a94731;padding:4px 9px;border-radius:3px;letter-spacing:2px}
small{font-size:18px;color:#79613f;margin-left:auto}
section{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:22px;margin-top:24px}
article{position:relative;border:1px solid #c9bb99;background:linear-gradient(145deg,#fffaf0,#f9f2df 60%,#e7dfc2)}
svg{width:100%;display:block;height:auto}b{height:50px;display:grid;place-items:center;border-top:1px solid #d4c6a7;font-weight:500;letter-spacing:2px;font-size:19px;background:#fffaf0}
footer{border-top:1px solid #c5ae7d;margin-top:26px;padding-top:18px;font-size:18px;color:#605537}footer i{width:9px;height:9px;background:#9e4936;transform:rotate(45deg)}`;
function cell(person,label,game=g){
 const art=F.svg(game,person);
 return '<article>'+art+'<b>'+label+'</b></article>';
}
function row(cells){return '<section style="--n:'+cells.length+'">'+cells.join('')+'</section>'}
function sheet(title,subtitle,rows,note){
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'+css+'</style><header><span>大明世家</span><h1>'+title+'</h1><small>'+subtitle+'</small></header>'+rows+'<footer><i></i>'+note+'<small>古风小像 E　·　3.1.2</small></footer></html>';
}
const portraits=sheet('岁岁留影','同一底稿　·　四龄对照',
 [dad,mum].map(p=>row(years.map((n,i)=>cell(age(p,n),p.name+'　'+n+' 岁')))).join(''),
 '幼年、少年、成年和老年沿用同一副眉眼。发式随龄，未锁定的发色入老转白。');
const looks=sheet('衣冠小记','试搭与身份衣装',
 row([cell(dad,'景明 · 随龄'),cell({...dad,locks:[-1,-1,3,-1,-1,0]},'景明 · 书斋'),
 cell(mum,'清荷 · 随龄'),cell({...mum,locks:[-1,-1,4,-1,-1,5]},'清荷 · 春游')])+
 row([cell({...dad,rank:[5,0]},'文官绯袍'),cell({...dad,rank:[0,5]},'武官青袍'),
 cell(age(dad,4),'幼主 · 御用衮服',{...g,court:{ruler:dad.id}}),cell({...grand,retired:true},'退位 · 退居常服')]),
 '只换发式和衣饰，轮廓与眉眼保持不变。单独解锁衣饰，即可随身份换袍。');
const family=sheet('三代同堂','欧阳家　·　传承与换装',
 row([dad,mum,grand,g.people[3],g.people[4]].map(p=>cell(p,p.name+'　'+require('../engine.js').age(g,p)+' 岁'))),
 '同一份三代存档，使用随龄发式和原有衣色。');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1120,height:400}});
  for(const [name,html] of [['四龄对照',portraits],['换装与身份',looks],['三代同堂',family]]){
   await page.setContent(html);A.equal(await page.locator('svg[data-portrait="E"]').count(),html===family?5:8);
   await page.screenshot({path:path.join(folder,name+'.png'),fullPage:true});
  }
  console.log('四龄、换装、幼主与退位者对照通过');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
