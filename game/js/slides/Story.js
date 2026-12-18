const word=k=>Words.get(k),nameOf=id=>word('label_short_'+id),move=x=>x===C?'给':'收';
const go=id=>publish('slideshow/scratch',[id]), next=()=>publish('slideshow/next');
function fit(){
 const foot=Math.min(1,innerWidth/700),z=Math.min(innerWidth/960,(innerHeight-foot*60)/540,1.48);
 const style=document.documentElement.style;
 style.setProperty('--zoom',z);style.setProperty('--foot',foot*60+'px');style.setProperty('--fw',100/foot+'%');
 $('#footer').style.transform='scale('+foot+')';
}
fit();window.addEventListener('resize',fit);
const rotate=document.createElement('div');rotate.id='rotate';rotate.textContent='横过来玩，能看得更清楚。';document.body.append(rotate);
function link(parent,title,fn,cls='lnk'){
 const b=document.createElement('button');b.className=cls;b.textContent=title;b.onclick=fn;parent.appendChild(b);return b;
}
function add(opt){slideshow.add(opt);return slideshow.objects[opt.id]}
function remove(id){if(slideshow.objects[id])slideshow.remove(id)}
let seq=0;
function box(x,y,width,size,text='',id='u'+(++seq)){
 const o=add({type:'TextBox',id,x,y,width,size,align:'center',text});return o.dom;
}
function buttons(list,y=461){
 const widths=list.map(a=>a[2]==='short'?115:a[2]==='long'?345:195);
 let x=(960-widths.reduce((a,b)=>a+b,0)-24*(list.length-1))/2;
 list.forEach(([label,fn,size],i)=>{
  const b=add({id:'u'+(++seq),type:'Button',x,y,text_id:'blank',size,onclick:fn});
  b.setText2(label);const h=b.dom.querySelector('#hitbox');h.setAttribute('aria-label',label);hotKey(h);x+=widths[i]+24;
 });
}
function hotKey(d){d.tabIndex=0;d.setAttribute('role','button');d.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();d.click()}}}
function bar(){
 const aux=$('#aux');aux.replaceChildren();
 const b=link(aux,'',()=>{Story.speed=Story.speed===1?3:1;update()});
 function update(){b.textContent=Story.speed===1?'原速 ×1':'快放 ×3';for(const m of Object.values(slideshow.objects))if(m.showTurn)m.speed=Story.speed}
 update();b.title='切换投币速度';
 link(aux,'玩法',()=>{if(slideshow.objects.guide)remove('guide');else if(!Stage.running)guide()});
 for(const d of document.querySelectorAll('#select .dot')){hotKey(d);d.setAttribute('aria-label',d.dataset.balloon)}
}
function guide(){
 const g=box(0,0,960,23,'','guide');
 g.style.cssText+=';background:#fffffff9;z-index:200;height:540px;display:grid;place-content:center;line-height:1.9';
 g.innerHTML='<div style="font-size:33px">一枚硬币的去向</div><br>给，花一枚，让对方得到三枚。收，把硬币留在手里。<br>两边同时决定，谁都看不见对方这一次的选择。<br><span>两人都给，各赚 2。两人都收，各得 0。</span><br><span>黄圈是给，红斜线是收。底下的小圆点可以跳章。</span><br>';
 link(g,'回到刚才',()=>remove('guide'));
}
function ruler(x,y,width,min,max,value,fn){
 const slider=add({id:'u'+(++seq),type:'Slider',x,y,width,min,max,step:1,onchange:v=>{slider.dom.setAttribute('aria-valuenow',v);fn(v)}});
 const el=slider.dom;el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-valuemin',min);el.setAttribute('aria-valuemax',max);
 slider.setValue(value);el.setAttribute('aria-valuenow',value);
 el.onkeydown=e=>{const n=Math.min(max,Math.max(min,e.key==='End'?max:e.key==='Home'?min:value));
 const v=e.key.startsWith('Arrow')?Math.min(max,Math.max(min,slider.value+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1))):n;
 if(e.key.startsWith('Arrow')||['Home','End'].includes(e.key)){e.preventDefault();slider.setValue(v);fn(v)}};
 return slider;
}
function track(el,label,arr,count=arr.length,pick=null,focus=-1,start=0){
 const row=document.createElement('div');row.className='track';el.append(row);
 if(label){const l=document.createElement('em');l.textContent=label;row.append(l)}
 for(let j=0;j<count;j++){
  const i=start+j,a=arr[i],b=document.createElement(pick?'button':'span');row.append(b);
  b.className='mark '+(a===C?'yes':a===D?'no':'empty')+(pick?' pick':'')+(focus===i?' focus':'')+(i===arr.length-1?' edge':'');
  b.textContent=i+1;b.title='第 '+(i+1)+' 手'+(a?' · '+move(a):'');if(pick)b.onclick=()=>pick(i+1);
 }return row;
}
function history(el,g,n,pick,focus){
 el.replaceChildren();const start=Math.max(0,n-10);
 for(let i=0;i<2;i++)track(el,i?'对方':'左边',g.turns.slice(0,n).map(e=>e.moves[i]),Math.min(10,g.turns.length),i?null:pick,focus,start);
}
const Stage={
 epoch:0,running:false,
 clean(){
  this.epoch++;this.running=false;this.skip=false;this.paused=false;
  for(const id of Object.keys(slideshow.objects))if(/^u\d+$/.test(id)||id==='guide')remove(id);
 },
 clear(){this.clean();slideshow.clear()},
 setup(pair=false){
  this.clean();
  if(!pair)remove('machine2');
  const list=pair?['machine','machine2']:['machine'];
  return list.map((id,i)=>{
   const m=slideshow.objects[id]||add({type:'Iterated',id,x:130,y:98});
   m.dom.classList.add('machine');
   m.dom.style.left=(pair?19+i*480:130)+'px';m.dom.style.top=(pair?147:93)+'px';m.dom.style.transform=pair?'scale(.63)':'';
   m.speed=Story.speed;m.dehighlightPayoff();m.playerA.resetFace();m.playerB.resetFace();
   m.payoffs.visible=true;m.dom.querySelectorAll('.label').forEach(el=>el.hidden=false);
   m.dom.querySelector('.replayPay')?.remove();return m;
  })
 },
 show(g,n,title,caption,opts={}){
  const [m]=this.setup();
  const top=box(35,5,890,31,title);top.classList.add('note');
  const sub=box(30,53,900,21,caption);sub.style.color='#666';
  const names=g.ids.map((id,i)=>opts.names?.[i]||nameOf(id));
  m.playerA.chooseHat(g.ids[0]);m.playerB.chooseHat(g.ids[1]);
  if(g.payoffs&&Object.keys(g.payoffs).some(k=>g.payoffs[k]!==PD.PAYOFFS_DEFAULT[k])){
   m.payoffs.visible=false;m.dom.querySelectorAll('.label').forEach(el=>el.hidden=true);
   const panel=document.createElement('div');panel.className='replayPay';m.dom.append(panel);
   panel.style.cssText='position:absolute;left:277px;top:56px;width:146px;height:142px;text-align:center;background:#fafafa;border:3px solid #333;transform:rotate(-1deg);padding:6px 0;line-height:1.3;font-size:19px';
   const {R,S,T,P}=g.payoffs;panel.innerHTML='本届收益<br>给给　'+R+' / '+R+'<br>给收　'+S+' / '+T+'<br>收给　'+T+' / '+S+'<br>收收　'+P+' / '+P;
  }
  const tags=[box(48,93,290,22),box(622,93,290,22)];
  const rows=box(0,358,960,17),counter=box(117,144,150,17);
  const paint=i=>{
   const score=i?g.turns[i-1].total:[0,0];
   tags.forEach((d,j)=>{d.innerHTML='<span class="tag" style="color:'+PEEP_METADATA[g.ids[j]].color+'">'+names[j]+' <strong>'+score[j]+'</strong></span>'});
   counter.innerHTML=i?'<span class="sub">第 '+i+' / '+(opts.length||g.turns.length)+' 手</span>':'';
   if(opts.opening&&i<5){
    rows.replaceChildren();
    if(i>=2){track(rows,'收到',g.turns.slice(0,i).map(e=>e.moves[1]),2,null,-1,i-2);rows.append('复读鸭只记得这两手。')}
    else if(i===1)rows.innerHTML='投进 1 枚　→　收到 3 枚　→　各赚 2 枚';
   }else if(!opts.noHistory)history(rows,g,i,opts.pick,opts.focus);
  };
  paint(n);return {m,paint,top,sub,rows,tags,counter};
 },
 async run(g,from,to,done,title,caption,opts={}){
  const ui=this.show(g,from,title,caption,opts),key=this.epoch;this.running=true;
  const tools=box(0,474,960,20);
  if(to-from>1){
   const p=link(tools,'暂停',()=>{this.paused=!this.paused;p.textContent=this.paused?'继续':'暂停'});
   tools.append('　　 ');link(tools,'看完这局 →',()=>{this.skip=true;this.paused=false});
  }
  for(let i=from;i<to;i++){
   while(this.paused&&key===this.epoch)await new Promise(r=>setTimeout(r,70));
   if(key!==this.epoch)return;
   if(this.skip)break;
   if(opts.before)opts.before(ui,i);
   await ui.m.showTurn(g.turns[i]);if(key!==this.epoch)return;ui.paint(i+1);
  }
  if(key===this.epoch){this.running=false;done()}
 }
};
const run=(...a)=>Stage.run(...a),show=(...a)=>Stage.show(...a);
function chapter(id,fn,exit){
 SLIDES.push({id,onstart(self){remove('splash');bar();fn(self)},onend(){Stage.clean();exit?.()}});
}
function opening(){
 const g=match('tf2t','alternator'),names=['复读鸭','？'],o={names,opening:true};
 function step(n){
  const title=[word('first'),word('second'),word('third'),'它给了。下一次呢？','又少了一枚。','你看出右边的节拍了吗？'][n]||'他还会照旧吗？';
  show(g,n,title,[ '左边是复读鸭。把那枚硬币送到对面去。','所以，刚才两人各赚了两枚。','猜猜左边的小家伙会怎么做。','右边又把币投进来了。','只要中间收到过一次，它就重新开始等。'][n]||word('duck'),o);
  const more=()=>run(g,n,n+1,()=>step(n+1),title,'',o);
  if(n<2)buttons([[n?'再投一枚':word('give'),more]]);
  else if(n===2)buttons([['它还会给',()=>{Story.prediction=C;more()}],['它会收手',()=>{
   Story.prediction=D;const alt=match('tf2t','alternator',10,{override:[{3:D}]});
   run(alt,2,3,()=>{show(alt,3,'按你的猜法，两边都收过一次手了。','这是你猜的走法。看看复读鸭自己会怎么做。',o);buttons([['回到第三手',more]])},'你的猜法','暂时替它收回这一枚。',o);
  }]]);
  else if(n===10)buttons([['换我来试',()=>free(n)],['揭开帽子 →',next]]);
  else buttons([[n<5?'再看一手':'看下一手',more],['换我来试',()=>free(n)],['打完十手 →',()=>run(g,n,10,()=>step(10),'留意右边的硬币。',word('duck'),o)]]);
 }
 function free(at,choices={}){
  const i=Object.keys(choices).length,h=match('mine','alternator',10,{override:[choices]}),opt={names:['你','？']};
  show(h,i,'换你来。能让他改主意吗？','这是另开的一局。复读鸭在等你。',opt);
  const act=x=>{choices[i+1]=x;run(match('mine','alternator',10,{override:[choices]}),i,i+1,()=>free(at,choices),'你选了「'+move(x)+'」。','',opt)};
  buttons([...(i<10?[['给',()=>act(C),'short'],['收',()=>act(D),'short']]:[['重来',()=>free(at)]]),['回到复读鸭',()=>step(at)],['我有答案了 →',next]]);
 }
 step(0);
}
function compare(){
 const duck=match('tf2t','alternator',100),copy=match('tft','alternator',100);
 function display(n){
  const g=copy,a=g.turns[n-1].total,b=duck.turns[n-1].total;
  const ask=n===10?word('extra'):n===11?'打平了。你俩一共挣了多少？':'把最后一手往回拖一格试试。';
  const ui=show(g,n,ask,'同样 '+n+' 手，复读鸭是 '+b.join(' ∶ ')+'。',{noHistory:true});ui.counter.style.visibility='hidden';
  ui.rows.innerHTML='复读机和阴阳手共得 <b>'+(a[0]+a[1])+'</b> 枚　·　如果每次互给，共有 '+(4*n)+' 枚';
  const label=box(45,403,200,21,n+' 手');
  ruler(250,402,460,10,100,n,v=>{label.innerHTML=v+' 手';ui.sub.innerHTML='复读鸭 '+duck.turns[v-1].total.join(' ∶ ')+'　　复读机 '+copy.turns[v-1].total.join(' ∶ ');ui.paint(v);ui.rows.innerHTML='两人共得 '+copy.turns[v-1].total.reduce((a,b)=>a+b)+' 枚　·　若始终互给，共 '+4*v+' 枚';ui.top.textContent=v===11?'打平了。可惜少了二十枚。':word('extra')});
  buttons([['第 11 手',()=>display(11)],['一百手',()=>display(100)],['改改它的办法 →',next]]);
 }
 show({...duck,turns:duck.turns.slice(0,10)},10,word('reveal'),word('duck'));
 buttons([['换复读机试试 →',()=>run({...copy,turns:copy.turns.slice(0,10)},0,10,()=>display(10),'深蓝帽子只等一手。','复读机照着对方上一手做。')]]);
}
function editor(){
 let [m,k]=Story.rule;
 const g=match('tf2t','alternator');
 const ui=show(g,4,word('draft'),'拖动下面的两条线，替自己定个办法。',{noHistory:true});
 ui.m.playerA.chooseHat('mine');
 const a=box(45,350,260,22),b=box(45,399,260,22),preview=box(645,354,282,20);
 let threshold;
 function update(){
  k=Math.min(k,m);a.innerHTML='记住最近 <b>'+m+'</b> 手';b.innerHTML='没收到 <b>'+k+'</b> 次就收手';
  preview.replaceChildren();const r=match('mine','alternator',5,{rule:[m,k]});
  track(preview,'',g.turns.slice(0,4).map(e=>e.moves[1]),Math.min(4,m),null,-1,Math.max(0,4-m));
  preview.append('下一手，'+move(r.turns[4].moves[0]));
  ui.top.innerHTML='看最近 <b>'+m+'</b> 手，有 <b>'+k+'</b> 次没收到就收手。';
  ui.sub.innerHTML='刚才的四手留作练习。开始时，旧记录会清空。';
 }
 function drawK(){if(threshold)remove(threshold.id);threshold=ruler(283,400,322,1,Math.max(2,m),k,v=>{k=Math.min(m,v);threshold.setValue(k);update()});threshold.dom.style.visibility=m===1?'hidden':''}
 ruler(283,350,322,1,6,m,v=>{m=v;update();drawK()});drawK();update();
 ui.tags[0].innerHTML='<span class="hot">你</span>';ui.tags[1].innerHTML='阴阳手';ui.counter.textContent='第 4 手之后';
 function test(){
  Story.rule=[m,k];Story.saved=true;const h=match('mine','alternator');
  run(h,0,10,()=>{
   show(h,10,'你赚了 '+h.score[0]+' 枚，复读鸭原来赚了 5 枚。','你们合起来有 '+(h.score[0]+h.score[1])+' 枚。对方的节拍变了吗？');
   buttons([['再改改',editor],['换个顺序',sequence],['就用这个 →',next]]);
  },'让它去试试。','最近 '+m+' 手，遇到 '+k+' 次就收手。');
 }
 buttons([['像复读鸭',()=>{m=2;k=2;Story.rule=[2,2];editor()}],['试一试 →',test]]);
}
function sequence(arr=[C,D,C,D]){
 const override={};for(let i=0;i<12;i++)override[i+1]=arr[i%4];
 const g=match('mine','alternator',12,{override:[{},override]});
 const ui=show(g,12,'把四枚币重新排一排。','右边照这四手重复三次。点一枚就能翻转。',{noHistory:true,names:['我的规则','练习']});
 track(ui.rows,'',arr,4,i=>{arr[i-1]=other(arr[i-1]);sequence(arr)});
 box(0,405,960,19,'右边收了 '+arr.filter(x=>x===D).length*3+' 次　·　双方共得 '+g.score.reduce((a,b)=>a+b)+' 枚');
 buttons([['给给收收',()=>sequence([C,C,D,D])],['给收给收',()=>sequence()],['回到规则',editor]]);
}


function trip(){
 const test=id=>{
  const g=match(id,'tft',10,{slips:[[3],[]]});
  function finish(){
   const j=repaired(g);
   show(g,10,j?'从第 '+j+' 手起，他们又一起投币了。':'两个人还在轮流收手。','第三手只有一次意外。'+(j?'第 '+(j+2)+' 手，已经连续三手互给。':'到第十手，谁还记得那一跤？'));
   buttons(id==='tft'?[['让复读鸭来 →',()=>test('tf2t')]]:id==='tf2t'?[['换我的办法',()=>test('mine')],['再看两份记录 →',next]]:[['再改一次',()=>go('rule')],['再看两份记录 →',next]]);
  }
  const play=()=>run(g,0,3,()=>{
   show(g,3,word('fall'),word('repeat'));
   buttons([['后来呢？',()=>run(g,3,10,finish,word('repeat'),'留意下一枚硬币去了哪里。')]]);
  },'他们都打算给。','只有左边的第三手会出错。');
  if(id!=='tft')return play();
  show(g,0,'两个复读机相遇了。','如果其中一个不小心犯了错，会发生什么？',{noHistory:true});
  buttons([['让他们试试 →',play]]);
 };
 test('tft');
}
function mystery(){
 let rule=Story.rule.slice(),sample=false,where=0,original,changed,choice,guess;
 let blindOrder=Math.random()<.5?[0,1]:[1,0];
 const label=i=>blindOrder.indexOf(i)===0?'甲':'乙';
 function dual(games,n,title,caption,revealed=false,pick,focus){
  const ms=Stage.setup(true);
  const headline=box(15,7,930,31,title);headline.classList.add('note');
  const sub=box(15,56,930,20,caption);sub.style.color='#666';
  const paints=[];
  blindOrder.forEach((j,i)=>{
   const m=ms[i],g=games[j],x=i*480;
   m.playerA.chooseHat('mine');m.playerB.chooseHat(revealed?g.ids[1]:'unknown');
   const title=box(x,106,480,23);const rows=box(x,326,480,18);rows.classList.add('pairTrack');
   paints[j]=count=>{
    const score=count?g.turns[count-1].total:[0,0];
    title.innerHTML='<span class="hot">'+(sample?'试稿':'你')+'</span>　'+score.join(' ∶ ')+'　'+label(j)+(revealed?' · '+nameOf(g.ids[1]):'');
    history(rows,g,count,pick,focus);
   };paints[j](n);
  });
  return {ms,paints};
 }
 function intro(force=false){
  Story.intervention=null;sample=force;if(force)blindOrder=Math.random()<.5?[0,1]:[1,0];rule=sample?[3,2]:Story.rule.slice();original=twoStories(rule);
  const equal=original[0].turns.every((t,i)=>t.moves.join()===original[1].turns[i].moves.join());
  dual(original,10,equal?'两份记录，连最后一手都一样。':'两场比赛，从哪一手开始不同？',
   (sample?'红帽的试稿':'你的规则')+'　·　记 '+rule[0]+' 手，遇 '+rule[1]+' 次就收。这里只记下了硬币有没有投进去。');
  if(!equal){
   buttons([['揭开记录',()=>reveal(original)],['看红帽的试稿 →',()=>intro(true),'long']]);return;
  }
  buttons([['甲故意的',()=>pickHand('甲')],['乙故意的',()=>pickHand('乙')],['看不出来',()=>pickHand('？')]]);
 }
 function pickHand(ans='？'){
  dual(original,10,word('playback'),(ans==='？'?'只凭这十手，很难分辨。':'你猜是'+ans+'。')+' 点任一场上排的一枚币，两场一起改。',false,decide);
  buttons([['给个提示',()=>{document.querySelectorAll('.pairTrack .track:first-child .mark:nth-of-type(5)').forEach(b=>b.classList.add('focus'))}],['我先不改',()=>reveal(original)]]);
 }
 function decide(n){
  where=n;const from=original[0].turns[n-1].moves[0];
  dual(original,10,'第 '+n+' 手，你本来会「'+move(from)+'」。','只接管这一手。往后，仍由原来的办法决定。',false,decide,n-1);
  buttons([['再选一手',()=>pickHand()],['这次我'+(from===D?'投进去':'收回来')+' →',()=>execute(other(from))]]);
 }
 async function both(games,n,reveal,title,caption,cb){
  const ui=dual(games,n-1,title,caption,reveal);const key=Stage.epoch;Stage.running=true;
  await Promise.all(ui.ms.map((m,i)=>{
   const e=games[blindOrder[i]].turns[n-1];
   return m.showTurn(reveal?e:{...e,trip:[false,false]});
  }));
  if(key!==Stage.epoch)return;
  Stage.running=false;ui.paints.forEach(p=>p(n));cb();
 }
 function execute(action){
  choice=action;changed=twoStories(rule,{[where]:choice});
  both(changed,where,false,'这一次，你选了「'+move(choice)+'」。','两边同时决定。',()=>{
   if(where===10)return result();
   dual(changed,where,where===5&&choice===C?word('guess'):'下一手，两边还会一样吗？','先猜，再看。');
   function bet(v){guess=v;both(changed,where+1,false,'第 '+(where+1)+' 手','你猜两边会'+(v?'一样。':'不同。'),result)}
   buttons([['还是一样',()=>bet(true)],['会不一样',()=>bet(false)]]);
  });
 }
 function result(){
  const diff=changed[0].turns.findIndex((t,i)=>t.moves[1]!==changed[1].turns[i].moves[1]);
  const correct=where<10&&(changed[0].turns[where].moves[1]===changed[1].turns[where].moves[1])===guess;
  const confirmed=where===5&&choice===C&&diff===5&&repaired(changed[1],4)===5;
  Story.intervention={original,changed,rule,where,choice,confirmed,sample};
  dual(changed,10,diff<0?'两边仍然一样。':'第 '+(diff+1)+' 手，第一次不同。',(where===10?'已经到最后一手了。':correct?'你猜对了。':'这次出乎意料。')+' 两局都走完了。原先各是 '+original[0].score.join(' ∶ ')+'。',false,null,diff);
  const changes=box(0,404,960,19);changes.innerHTML=blindOrder.map(i=>{const v=changed[i].score[0]-original[i].score[0];return label(i)+' 局里，你'+(v===0?'的得分没变':v>0?'多得 '+v+' 枚':'少得 '+(-v)+' 枚')}).join('　　　　　');
  buttons([['换一手再试',()=>pickHand()],['看看他们是谁 →',()=>reveal(changed)]]);
 }
 function reveal(games){
  const originalView=games===original;
  const t=games[1].turns[5];
  dual(games,10,label(1)+'，是复读机。',label(0)+' 固定交替。'+label(1)+' 只在第 2、4 手失误。第六手他在学你第五手的「'+move(games[1].turns[4].moves[0])+'」。',true,null,5);
  const replay=n=>both(games,n,true,'第 '+n+' 手', n===6?'看右边。复读机记住了你上一手。':'只有复读机绊了一跤。',()=>reveal(games));
  const row=box(0,407,960,18);[2,4,6].forEach(n=>{link(row,'重看第 '+n+' 手',()=>replay(n));row.append('　')});
   if(!originalView){link(row,'原来的十手',()=>reveal(original))}
   else if(changed){link(row,'改过的十手',()=>reveal(changed))}
  buttons([['再选一次',()=>pickHand()],...(rule[0]!==3||rule[1]!==2?[['看试稿',()=>intro(true)]]:[]),['走进人群 →',()=>{World.story();next()}]]);
 }
 intro();
}
function network(r){
 Stage.clear();
 const previous=Tournament.INITIAL_AGENTS;
 Tournament.INITIAL_AGENTS=r.rows.map(a=>({strategy:a.id,count:1}));
 const t=add({id:'finalRing',type:'Tournament',x:249,y:0});
 t.dom.style.transformOrigin='top left';t.dom.style.transform='scale(.92)';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)t.dom.animate([{opacity:0,transform:'scale(1.35) translate(-16%, -14%)'},{opacity:1,transform:'scale(.92)'}],{duration:950,easing:'ease-out'});
 Tournament.INITIAL_AGENTS=previous;
 const data=t.connections.map((c,i)=>{
  c.graphics.alpha=0;
  const g=r.games[i],cc=g.turns.map(e=>e.moves.every(x=>x===C));
  let repair=false,broken=false,seen=false,streak=0;
  for(const x of cc){
   if(!x){if(seen)broken=true;streak=0}
   else{seen=true;if(broken&&++streak>=3)repair=true}
  }
  return {c,repair,broken,ratio:cc.filter(Boolean).length/cc.length};
 });
 const active=data.filter(d=>d.ratio>0);
 const fixed=data.filter(d=>d.repair);
 const broken=active.filter(d=>d.broken).length;
 const text=box(288,163,384,28,'第 '+r.generation+' 届的 25 个人');
 text.style.cssText+=';background:radial-gradient(ellipse,#fff 54%,transparent 72%);height:151px;padding-top:48px;line-height:1.4';
 const key=Stage.epoch;
 function tick(n){
  if(key!==Stage.epoch)return;
  const e=active[n];
  if(!e){
   text.style.fontSize='23px';
   text.innerHTML=active.length?active.length+' 对曾经互给。<br>'+(broken?broken+' 对后来中断过。<br><span style="color:#2675a9;font-size:19px">其中 '+fixed.length+' 对又连续互给了三手。</span>':'从第一次互给起，<br>没有一对中断过。'):'这一届，没人同时投币。';
   return
  }
  const line=e.c.graphics;line.alpha=.08+.4*e.ratio;line.tint=e.repair?0x2b8ecc:0x666666;
  if(e.repair){const width=line.width;line.texture=PIXI.Texture.WHITE;line.width=width;line.height=2;line.alpha=.68;line.tint=0x438fca}
  if(n%48===0)Loader.sounds.coin_get.volume(.08).play();
  if(n%3===2)requestAnimationFrame(()=>tick(n+1));else tick(n+1);
 }
 setTimeout(()=>tick(0),650);buttons([['回到沙箱',()=>go('world')],['看结尾 →',curtain]]);
}

// The closing drawing is decorative. It never reads the tournament or changes its scores.
function curtain(){
 Stage.clear();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const layer=box(0,0,960,16);
 layer.style.cssText+=';height:438px;pointer-events:none;line-height:1';
 layer.setAttribute('aria-hidden','true');
 const pts=[],paths=[];
 for(let band=0;band<3;band++){
  const count=band?24:16;
  for(let i=0;i<count;i++){
   const angle=Math.PI*2*(i+.34*band)/count;
   pts.push([480+(325+band*68)*Math.cos(angle),221+(148+band*24)*Math.sin(angle),band]);
  }
 }
 pts.forEach(([x,y,r],i)=>{
  const links=[r===0?(i+1)%16:r===1?16+(i-15)%24:40+(i-39)%24,r===0?16+Math.floor(i*1.5):r===1?i+24:16+(i+2)%24];
  for(const j of links){
   const [a,b]=pts[j],cx=(x+a)/2+(i%3-1)*18,cy=(y+b)/2+(i%5-2)*11;
   paths.push('<path pathLength="1" stroke="'+(i%4?'#a7c9d3':'#ecc46b')+'" stroke-width="'+(i%3+1)+'" style="animation-delay:'+i*.022+'s" d="M'+x+' '+y+'Q'+cx+' '+cy+' '+a+' '+b+'"/>');
  }
 });
 layer.innerHTML='<svg class="thread32" viewBox="0 0 960 438" width="960" height="438" fill="none" stroke-linecap="round">'+paths.join('')+'</svg>';
 pts.forEach(([x,y,r],i)=>{
  const id=['plain','plain','tft','pavlov','plain','prober','tf2t','adaptive'][i%8];
  const tex=Art.small(id==='plain'?'tft':id),f=tex.frame||tex._frame;
  const c=document.createElement('canvas'),w=22-r*3;
  c.width=f.width;c.height=f.height;
  const ctx=c.getContext('2d');ctx.drawImage(tex.baseTexture.source,f.x,f.y,f.width,f.height,0,0,c.width,c.height);
  if(id==='plain'){
   const im=ctx.getImageData(0,0,c.width,c.height),d=im.data;
   for(let k=0;k<d.length;k+=4){
    const u=k/4%c.width,v=Math.floor(k/4/c.width);
    if(v<45||(v<52&&u<19)||(v<48&&u<29))d[k+3]=0;
    else if(d[k+2]>d[k]+14)d[k]=d[k+1]=d[k+2]=85;
   }
   ctx.putImageData(im,0,0);
  }
  c.style.cssText='position:absolute;left:'+(x-w/2)+'px;top:'+(y-w*.85)+'px;width:'+w+'px;transform-origin:center 75%';
  layer.append(c);
  if(!reduce)c.animate([{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'scale(1)'}],{duration:420,delay:i*21,fill:'backwards',easing:'ease-out'});
 });
 const lines=[[138,24,'你帮过的人，也许再也不会遇见你。','#404040'],[188,24,'但有一天，他也会坐到另一个人对面。','#28658c'],[246,44,'信任的形状','#292927']];
 lines.forEach(([y,size,words,color],i)=>{
  const line=box(70,y,820,size,words);line.style.color=color;
  if(!reduce)line.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:950,delay:400+i*1300,fill:'backwards'});
 });
 buttons([['再玩一次',restart],['自由沙箱',()=>go('world')],['研究与署名',credits]]);
}
function restart(){
 Story.intervention=null;Story.rule=[2,2];Story.saved=false;Story.prediction=null;
 World.resume=null;World.config=null;World.archive=null;World.returnTo=null;World.reference=null;World.teach=false;
 go('start')
}
function ending(){
 const entry=Story.lastView;Story.lastView=null;
 if(entry?.record)return network(entry.record);
 const e=Story.intervention;
 if(!entry?.replay||!e)return curtain();
 const g=e.changed[1];
 function finish(){
  show(g,e.confirmed?6:10,e.confirmed?'第五手，是你投的。第六手，是他。':repaired(g,4)?'这一回，你们又一起投了币。':word('last'),'你改变的是第 '+e.where+' 手。'+(e.sample?'　这段记录来自红帽的试稿。':''));
  buttons([['回到沙箱',()=>go('world')],['看结尾 →',curtain]]);
 }
 if(e.confirmed){
  const music=Loader.sounds.bg_music;music.fade(music.volume(),.1,480);
  run(g,4,6,()=>{music.fade(.1,.44,1600);finish()},'再看一眼，那枚硬币。','');
 }else finish()
}
function credits(){
 Stage.clear();
 box(0,16,960,32,'这些问题从哪里来？');
 box(0,68,960,19,'点问题阅读论文。两份记录中的失手时机和学习算法的判断条件由本作设定。').style.color='#666';
 const papers=[
 ['一次失手，为什么会传下去？','Wu 与 Axelrod · 1995','https://eric.ed.gov/?id=EJ511337'],
 ['什么时候值得再给一次？','Fudenberg 等 · 2012','https://www.aeaweb.org/articles?id=10.1257/aer.102.2.720'],
 ['只记上一手够吗？','Li 等 · 2022','https://www.nature.com/articles/s43588-022-00334-w']
 ];
 papers.forEach(([question,cite,url],i)=>{
  const a=box(50,127+i*58,860,22);
  a.innerHTML='<a class="source32" href="'+url+'" target="_blank" rel="noopener noreferrer">'+question+'</a>　<small>'+cite+'</small>';
 });
 link(box(0,277,960,20),'学习算法 · 公式与反例',()=>learnerNotebook(credits)).style.color='#8052a6';
 box(32,324,896,20,'独立改编自 Nicky Case《信任的进化》　·　中文角色名沿用 DCCXI 译本<br>音乐　Komiku《Bleu》　·　音效　项目自制　·　字体　站酷快乐体<br><small>终幕群像是插画。沙箱本届记录中的关系图来自模拟。</small>');
 buttons([['回到结尾',curtain],['素材与许可',licenses],['再玩一次',restart]])
}
function licenses(){
 Stage.clear();box(0,22,960,32,'素材与许可');
 box(48,99,864,21,'<a class="source32" href="https://github.com/ncase/trust" target="_blank" rel="noopener">Nicky Case · The Evolution of Trust</a>　与 <a class="source32" href="https://github.com/dccxi/trust-zh-CN" target="_blank" rel="noopener">DCCXI 译本</a>　CC0<br><br>音乐　Komiku《Bleu》 · CC0　　　音效　本项目程序合成<br><br>字体　站酷快乐体 · SIL OFL 1.1<br><br>使用 PIXI、Howler、TweenJS、Balloon.css、Q、MinPubSub、Pegasus。<br>离线网页内嵌字体版权和第三方许可全文。<br><br>本作独立制作，未获原作者背书。');
 buttons([['研究与署名',credits],['回到结尾',curtain]])
}
chapter('start',opening);chapter('again',compare);chapter('rule',editor);chapter('trip',trip);chapter('pair',mystery);
chapter('world',()=>World.start(),()=>World.dispose());chapter('end',ending,()=>Loader.sounds.bg_music.volume(.44));
