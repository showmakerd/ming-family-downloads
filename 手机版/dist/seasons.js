/* 题目按家族、年份轮换，换人和读档不刷新。 */
const Seasons=(()=>{
 const names=['曲水流觞','端午竞渡','中秋灯谜','岁末灯市'];
 const gifts=['桃花笺','竞渡鼓','团圆扇','走马灯'], mainStat=[0,1,5,3];
 const intros=[
  '桃花落进酒盏，正好停在你面前。席间文士吟出上句，邀你续完下句。',
  '鼓手敲响船头大鼓。记住这四声鼓点，再按同样的顺序击鼓，为龙舟助威。',
  '一盏画灯随风轻转，灯底垂下谜笺。若能猜中，摊主就赠你一柄团圆扇。',
  '灯市人潮熙攘，掌柜一时忙不过来。帮他算清这笔灯钱，就能换一盏走马灯。'
 ];
 const poems=[
 ['春风又绿江南岸','明月何时照我还','江枫渔火对愁眠','一行白鹭上青天'],
 ['沾衣欲湿杏花雨','吹面不寒杨柳风','春来江水绿如蓝','万紫千红总是春'],
 ['孤帆远影碧空尽','唯见长江天际流','轻舟已过万重山','两岸猿声啼不住'],
 ['水光潋滟晴方好','山色空蒙雨亦奇','淡妆浓抹总相宜','春江水暖鸭先知'],
 ['小楼一夜听春雨','深巷明朝卖杏花','忽闻岸上踏歌声','夜半钟声到客船'],
 ['山重水复疑无路','柳暗花明又一村','闲敲棋子落灯花','潭面无风镜未磨'],
 ['天街小雨润如酥','草色遥看近却无','一枝红杏出墙来','春风不度玉门关'],
 ['乱花渐欲迷人眼','浅草才能没马蹄','似曾相识燕归来','山寺桃花始盛开'],
 ['不知细叶谁裁出','二月春风似剪刀','千树万树梨花开','小荷才露尖尖角'],
 ['等闲识得东风面','万紫千红总是春','一寸光阴一寸金','野渡无人舟自横']
 ];
 const riddles=[
 ['一口咬掉牛尾巴。打一字','告','吞','牵'],
 ['青盘托珠水上漂，泥中白玉红花俏。打一花','荷花','梅花','海棠'],
 ['圆圆肚子红绸衣，肚里点火高高提。打一物','灯笼','铜镜','石磨'],
 ['千条线，万条线，落入水中看不见。打一自然现象','雨','云','霜'],
 ['不走路，能行万里，不开口，能传心意。打一物','书信','棋盘','折扇'],
 ['一字十三点，难在如何点。打一字','汁','米','斗'],
 ['一顶白帐子，住着几兄弟，分开一看，个个穿白衣。打一物','蒜头','枇杷','冬瓜'],
 ['有时挂在树梢，有时停在山腰，有时像个圆盘，有时像把弯刀。打一物','月亮','太阳','风筝'],
 ['一人倚树旁。打一字','休','本','体'],
 ['日月同辉。打一字','明','朋','阳']
 ];
 function init(g){
  let a=g.almanac;
  if(!a||!Number.isInteger(a.t)||a.t>g.t||a.t< -1||!Number.isInteger(a.seals)||a.seals<0||a.seals>15||!Number.isInteger(a.wins)||a.wins<0||a.wins>g.t+1||typeof a.hit!=='boolean')
   a=g.almanac={t:-1,seals:0,wins:0,hit:false};
  return a;
 }
 function surnameIndex(house){
  const idx=Ming.surnames.indexOf(house);
  if(idx>=0)return idx;
  let h=0;
  for(const ch of String(house||''))h=(h*31+ch.charCodeAt(0))&0x7fffffff;
  return h%15;
 }
 function puzzle(g){
  const s=g.t%4,y=Ming.date(g)[2]-1488+surnameIndex(g.house);
  if(s===1){
   let state=(y+19)*137;
   const beats=Array.from({length:4},()=>{state=(Math.imul(1103515245,state)+12345)>>>0;return ['咚','锵','嗒'][(state>>>8)%3]});
   return {q:'请依次击鼓',answers:['咚','锵','嗒'],right:beats};
  }
  let row=(s===0?poems:riddles)[y%10];
  if(s===3){
   const a=2+y%4,b=2+(y*3)%7,c=1+(y*7)%5,d=3+(y*3)%4,total=a*b+c*d;
   row=['宫灯 '+a+' 盏，每盏 '+b+' 钱。兔灯 '+c+' 盏，每盏 '+d+' 钱。共收几钱？',total+' 钱',(total+2)+' 钱',(total-3)+' 钱'];
  }
  const answers=row.slice(1),index=(y*5+s+1)%3;
  answers.splice(index,0,answers.shift());
  return {q:row[0],answers,right:row[1]};
 }
 function finish(g,correct){
   const a=init(g),s=g.t%4,p=Ming.current(g),stat=correct?mainStat[s]:3;
   if(a.t===g.t || g.end||g.event)return false;
   const old=p.s[stat],seals=a.seals;
   a.t=g.t;a.hit=correct;
   if(correct){a.wins++;a.seals|=1<<s;g.fame+=2;}
   Ming.addStat(p,stat,correct?4:2);
   const reward=seals!==15&&a.seals===15;
   if(reward){g.money+=40;g.fame+=8;}
   const v=p.s[stat]-old;
   g.result=p.name+(correct?'拔得头筹':'尽兴而归')+'，'+Ming.attrs[stat]+(v?' +'+v:'已满')+(correct?'，家声 +2':'')+'。'+(reward?'四时绘卷集齐，另获家银 40 两、家声 8 点。':'');
   Ming.log(g,'节令',names[s],g.result);
   return true;
 }
 return {names,gifts,mainStat,intros,init,puzzle,finish};
})();
