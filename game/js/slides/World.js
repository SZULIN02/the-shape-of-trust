const World={
 ids:Object.keys(PEEP_METADATA),
 classic(){return {pop:[3,3,3,3,3,3,3,4,0,0,0],turns:10,cut:5,noise:.05,seed:135,pay:{...PD.PAYOFFS_DEFAULT}}},
 story(){this.config={...this.classic(),pop:[3,3,3,3,3,3,3,2,1,0,1],noise:0};this.teach=true;this.resume=null;this.reference=null;this.returnTo=null},
 start(){
  Stage.clear();this.config??=this.classic();
  if(this.resume){const r=this.resume;this.resume=null;this.restore(r);return}
  this.make(this.config);if(this.teach){this.teach=false;this.teaching=true;this.extra=true;this.refresh();this.note('先押一个会留下的人，点帽子。再点比赛。')}
 },
 snapshot(){return {pop:Tournament.INITIAL_AGENTS.map(a=>a.count),turns:Tournament.NUM_TURNS,cut:Tournament.SELECTION,noise:PD.NOISE,seed:this.config.seed,pay:{...PD.PAYOFFS}}},
 dispose(){
  if(this.lessonPay){PD.PAYOFFS=this.lessonPay;this.lessonPay=null}
  if(this.t){this.config=this.snapshot();this.resume=this.t.STAGE===0?this.capture():null;this.t=null}
  PD.PAYOFFS={...PD.PAYOFFS_DEFAULT};PD.NOISE=0;
  unlisten(this);slideshow.clear();this.teaching=false;
 },
 live(){return this.ids.map(id=>this.t.agents.filter(p=>p.strategyName===id).length)},
 capture(){
  return {config:this.snapshot(),last:this.last,archive:this.archive,learnerRound:this.learnerRound,generation:this.generation,rule:Story.rule.slice(),extra:this.extra,
   step:this.t.nextPhase(),order:this.t.agentsSorted?.map(a=>a.seat)||[],watching:this.watching,teach:this.teaching,
   people:this.t.agents.map(a=>({id:a.strategyName,seat:a.seat,angle:a.angle,coins:a.coins,parent:a.parentSeat}))}
 },
 restore(r){
  Story.rule=r.rule;this.make(r.config);this.t.restore(r);
  this.last=r.last;this.archive=r.archive;this.learnerRound=r.learnerRound;this.generation=r.generation;this.extra=r.extra;this.watching=r.watching;this.teaching=r.teach;this.refresh();
 },
 make(config){
  unlisten(this);Stage.clear();this.t=null;this.config=structuredClone(config);
  const T=Tournament;T.resetGlobalVariables();Object.assign(PD.PAYOFFS,config.pay);
  T.INITIAL_AGENTS.forEach((a,i)=>a.count=config.pop[i]);
  this.generation=0;this.last=null;this.archive=null;this.learnerRound=null;this.focus=null;this.pending=null;this.extra=!!config.pop.slice(8).some(x=>x);
  this.t=add({id:'tournament',type:'Tournament',x:-20,y:-10});
  this.ui=add({id:'sandbox',type:'SandboxUI'});this.t.reset();
  this.t.dom.style.width='500px';this.t.dom.style.height='500px';
  const [pop,pay,rules]=this.ui.pages;
  this.flip=link(pop,'',()=>{this.extra=!this.extra;this.refresh()});this.flip.style.cssText='position:absolute;right:8px;top:0;font-size:18px';
  const ex=document.createElement('div');ex.className='extras';pop.append(ex);this.ex=ex;
  const ex1=document.createElement('div');ex1.style.cssText='position:absolute;top:313px;width:220px;font-size:16px';pay.append(ex1);this.warning=ex1;
  const ex2=document.createElement('div');ex2.style.cssText='position:absolute;top:335px;font-size:17px';rules.append(ex2);
  this.seedLink=link(ex2,'种子 '+config.seed,()=>{
   const v=prompt('输入非负整数，重开这组对照。',this.config.seed);
   if(v&&/^\d{1,9}$/.test(v)){this.config.seed=Number(v);this.seedLink.textContent='种子 '+v;publish('tournament/reset')}
  });
  ex2.append('　');link(ex2,'保存为对照',()=>{this.reference={config:this.snapshot(),rule:Story.rule.slice()};this.note('已存好。改一项，再看两届的差别。')});
  ex2.append('　');link(ex2,'比较',()=>this.compare());
  this.hint=document.createElement('div');this.hint.style.cssText='position:absolute;top:77px;font-size:15px;color:#785292';rules.append(this.hint);
  this.ui.dom.style.pointerEvents='none';Array.from(this.ui.dom.children).forEach(d=>d.style.pointerEvents='auto');
  this.ui.dom.querySelectorAll('#hitbox,.hitbox').forEach(hotKey);
  this.watching=false;
  listen(this,'tournament/step/completed',phase=>this.phase(phase));
  listen(this,'tournament/reset',()=>{this.generation=0;this.focus=null;this.last=null;this.archive=null;this.learnerRound=null;this.pick=null;this.pending=null;queueMicrotask(()=>{if(this.t)this.refresh()})});
  for(const ev of ['rules/noise','rules/turns','rules/evolution','payoffs/onchange','pd/defaultPayoffs']){
   listen(this,ev,()=>{if(this.t){publish('tournament/autoplay/stop');queueMicrotask(()=>{if(this.t){this.refresh();this.note('新设置在下一场比赛生效。')}})}});
  }
  for(const ev of ['play','eliminate','reproduce'])listen(this,'tournament/'+ev,()=>{if(this.t){this.ui.pages.forEach(d=>d.style.pointerEvents='none');this.hits?.replaceChildren()}});
  this.refresh();
 },
 refresh(){
  const t=this.t;if(!t)return;
  this.config=this.snapshot();
  const pop=this.ui.pages[0],rows=pop.querySelectorAll('.sandbox_pop');
  rows.forEach((r,i)=>r.style.display=(i>=8)===this.extra?'block':'none');
  const otherPage=(this.extra?this.config.pop.slice(0,8):this.config.pop.slice(8)).reduce((a,b)=>a+b);
  this.flip.textContent=(this.extra?'← 原版八人':'更多角色 →')+'　'+otherPage+' 人';
  this.ex.style.display=this.extra?'block':'none';this.ex.replaceChildren();
  this.ex.style.top='233px';
  this.ex.append('红帽　记 '+Story.rule[0]+' 手，有 '+Story.rule[1]+' 次就收。　');
  link(this.ex,'改规则',()=>this.edit());this.ex.append(document.createElement('br'));
  link(this.ex,'它怎样判断？',()=>this.explain('adaptive'));this.ex.append('　');
  link(this.ex,'新旧对照',()=>this.lesson());this.ex.append(document.createElement('br'));
  this.ex.append('学习者　现有 '+t.agents.filter(a=>a.strategyName==='adaptive').length+' 人　');
  link(this.ex,this.watching?'取消跟踪学习者':'学习者出局前暂停',()=>{this.watching=!this.watching;this.refresh()});
  if(this.learnerRound){this.ex.append(document.createElement('br'));link(this.ex,'追查第 '+this.learnerRound.generation+' 届的学习者 →',()=>this.follow())}
  const p=PD.PAYOFFS;
  this.warning.textContent=!(p.T>p.R&&p.R>p.P&&p.P>p.S)?'现在已不满足囚徒困境的收益排序。':2*p.R<=p.T+p.S?'轮流占优的合计收益能赶上互给。':'双方同时决定。';
  this.hint.textContent=Tournament.NUM_TURNS<2?'只有一手，来不及回应。':'学习者每手更新，下手就能调整。';
  this.ui.dom.children[0].style.display=this.teaching?'none':'';
  this.ui.dom.children[1].querySelector('#text').innerHTML=['比赛','淘汰','复制'][this.t.nextPhase()];
  this.ui.dom.children[1].title='单步 · '+['两两比赛','淘汰末位','复制优胜者'][this.t.nextPhase()];
  this.ui.pages.forEach(d=>d.style.pointerEvents='auto');
  this.board();
 },
 board(){
  const t=this.t;
  for(const id of ['hits','info','wtools'])remove(id);
  const h=this.hits=box(0,0,0,18,'','hits');
  t.agents.forEach((a,i)=>{
   const b=link(h,'',()=>this.choose(i),'hits');b.title=(i+1)+' · '+nameOf(a.strategyName)+'　'+a.coins+' 枚';
   b.setAttribute('aria-label',b.title);b.style.left=(a.graphics.x-38)+'px';b.style.top=(a.graphics.y-48)+'px';
   if(this.focus===i)b.classList.add('active');
  });
  this.info=box(4,471,458,16,'','info');
  this.note(this.last?'第 '+this.last.generation+' 届　互给 '+this.last.coop+'%　人均每手 '+this.last.mean:'点「比赛」走一步，再点两顶帽子看回放。');
  const tools=box(0,485,960,18,'','wtools');tools.innerHTML='<div id="worldTools"></div>';const row=tools.firstChild;
  link(row,this.last?'本届记录':this.archive?'上届记录':'比赛记录',()=>this.records());link(row,'用这代开局',()=>{if(this.t.agents.length===25)this.restart({...this.snapshot(),pop:this.live()});else this.note('先单步完成复制。')});
  if(this.returnTo)link(row,'回到实验前',()=>{const old=this.returnTo;this.returnTo=null;this.restore(old)});else link(row,'原版开局',()=>this.restart(this.classic()));link(row,'学习实验',()=>this.lesson());
  link(row,'对照',()=>this.compare());link(row,Story.intervention?'再看最后一枚币 →':'看结尾 →',()=>{Story.lastView={replay:true};go('end')});
 },
 note(text){this.info.textContent=text},
 restart(c){this.teaching=false;this.pick=null;this.make(c)},
 play(t){
  const agents=t.agents;this.generation++;
  const result=this.calculate(agents,this.generation);
  this.last=result;this.archive=result;
  if(result.rows.some(a=>a.id==='adaptive'))this.learnerRound=result;
 },
 calculate(agents,generation){
  const rows=agents.map((a,i)=>{a.resetCoins();a.seat=i;return {id:a.strategyName,seat:i,score:0,parent:a.parentSeat}});
  const games=[];let cc=0;
  for(let i=0;i<agents.length;i++)for(let j=i+1;j<agents.length;j++){
   const g=match(agents[i],agents[j],Tournament.NUM_TURNS,{noise:PD.NOISE,key:[this.config.seed,generation,i,j]});
   g.seats=[i,j];games.push(g);
   for(const e of g.turns)if(e.moves[0]===C&&e.moves[1]===C)cc++;
  }
  rows.forEach((r,i)=>r.score=agents[i].coins);
  const coop=+(cc*100/(games.length*Tournament.NUM_TURNS)).toFixed(1);
  const mean=+(rows.reduce((s,r)=>s+r.score,0)/(2*games.length*Tournament.NUM_TURNS)).toFixed(2);
  return {generation,rows,games,coop,mean,config:this.snapshot(),rule:Story.rule.slice(),learnerVersion:'3.1'};
 },
 ties(a){return a.sort((x,y)=>draw(this.config.seed,this.generation,x.seat,7)-draw(this.config.seed,this.generation,y.seat,7))},
 phase(phase){
  const t=this.t,r=this.last;
  this.focus=null;this.refresh();if(!r)return;
  if(phase==='play'){
   t.agentsSorted.forEach((a,i)=>r.rows[a.seat].rank=25-i);
   const out=r.rows.filter(p=>p.rank>25-r.config.cut);
   const target=out.find(p=>p.id==='adaptive');
   if(this.pending){const id=this.pending;this.pending=null;this.explain(id);return}
   if(this.watching&&target){publish('tournament/autoplay/stop');this.note('学习者第 '+target.rank+' 名，将出局。点本届记录追查。');this.records(r,target.seat);return}
   if(this.pick!=null){const a=r.rows[this.pick];this.note('你押的 '+nameOf(a.id)+' 第 '+a.rank+' 名，'+(out.includes(a)?'将离场。':'留下了。')+' 再点淘汰。');this.pick=null}
   else if(!t.isAutoPlaying)this.note('第 '+r.generation+' 届已计分。点两个人复盘，或点淘汰。');
  }else if(phase==='eliminate'){
   r.losers=r.rows.filter(p=>!t.agents.some(a=>a.seat===p.seat)).map(p=>p.seat);
   this.note('留下 '+t.agents.length+' 人。点复制，让赢家留下后代。');
  }else{
   r.next=this.live();this.teaching=false;this.ui.dom.children[0].style.display='';
   if(!t.isAutoPlaying)this.note('第 '+r.generation+' 届结束。红帽 '+r.next[10]+' 人，学习者 '+r.next[9]+' 人。');
  }
  if(this.pending){const id=this.pending;this.pending=null;this.explain(id)}
 },
 choose(i,skip=false){
  const t=this.t;if(t.STAGE!==0)return;
  publish('tournament/autoplay/stop');const a=t.agents[i];
  if(!skip&&a.strategyName==='adaptive'&&this.focus==null){this.explain('adaptive',i);return}
  if(!this.last||t.nextPhase()===0){
   this.pick=i;this.focus=i;this.board();this.note('押了 '+nameOf(a.strategyName)+'。点比赛，或点同一顶帽子换人。');
   if(this.last)this.records(this.last,a.seat??a.parentSeat);
   else{const h=this.hits.children[i];h.onclick=()=>this.replace(i)}
   return;
  }
  if(this.focus==null||this.focus===i){
   t.dehighlightAllConnections();a.highlightConnections();this.focus=i;this.board();
   this.note(nameOf(a.strategyName)+' · '+a.coins+' 枚。再点一个对手。');return;
  }
  const b=t.agents[this.focus];this.focus=null;t.dehighlightAllConnections();
  this.replay(this.last,b.seat,a.seat,()=>this.back());
 },
 replace(i){
  const old=this.t.agents[i].strategyName;
  this.modal(()=>{box(0,40,960,28,'把第 '+(i+1)+' 席的'+nameOf(old)+'换成谁？');
   this.ids.forEach((id,j)=>{const cell=box(60+j%3*284,132+Math.floor(j/3)*67,268,22);
    link(cell,nameOf(id),()=>{const c=this.snapshot();c.pop[this.ids.indexOf(old)]--;c.pop[j]++;this.restart(c)})});
   buttons([['算了',()=>this.back()]]);
  });
 },
 modal(fn){
  publish('tournament/autoplay/stop');
  if(this.t.STAGE!==0){this.note('这一拍结束后再点一次。');return}
  for(const id of ['tournament','sandbox','hits','info','wtools']){const o=slideshow.objects[id];if(o)o.dom.style.display='none'}
  this.t.pauseDrawing=true;Stage.clean();remove('machine');remove('machine2');fn();
 },
 back(){
  if(this.lessonPay){PD.PAYOFFS=this.lessonPay;this.lessonPay=null}Stage.clean();remove('machine');remove('machine2');this.t.pauseDrawing=false;
  this.t.dom.style.display='';this.ui.dom.style.display='';this.refresh();
 },
 records(r=this.last||this.archive,seat){
  if(!r){this.note('先点比赛，完成一届比赛。');return}
  this.modal(()=>{
   if(seat==null){
    box(0,12,960,27,'第 '+r.generation+' 届　·　互给 '+r.coop+'%　·　人均每手 '+r.mean);
    box(0,59,960,17,'按总分排列，点名字查看 24 个对手。红线以下离场，同分按种子抽签。');
    r.rows.slice().sort((a,b)=>a.rank-b.rank).forEach((a,j)=>{
     const cell=box(8+191*Math.floor(j/5),110+62*(j%5),188,17);
     const b=link(cell,a.rank+'　'+nameOf(a.id)+' '+a.score,()=>this.records(r,a.seat));
     if(a.rank>25-r.config.cut)b.style.color='#d84032';
     if(a.rank<=r.config.cut)b.style.color='#298672';
    });
    box(0,417,960,17,'绿色复制　·　红色淘汰　·　红帽 '+r.rows.filter(a=>a.id==='mine').length+' 人　·　学习者 '+r.rows.filter(a=>a.id==='adaptive').length+' 人');
    buttons([['保存记录',()=>this.save(r)],['本届关系图',()=>{Story.lastView={record:r};go('end')}],['回到轮盘',()=>this.back()]]);
   }else{
    const a=r.rows[seat];box(0,16,960,29,nameOf(a.id)+'　'+a.score+' 枚　·　第 '+a.rank+' 名');
    box(0,66,960,19,'点一场看投币。你选中的人始终在左边。');
    r.games.filter(g=>g.seats.includes(seat)).forEach((g,j)=>{
     const k=g.seats[0]===seat?1:0;
     const cell=box(10+j%4*235,118+53*Math.floor(j/4),230,18);
     link(cell,nameOf(g.ids[k])+' '+g.score[1-k]+' ∶ '+g.score[k],()=>this.replay(r,seat,g.seats[k],()=>this.records(r,seat)));
    });
    buttons([['总榜',()=>this.records(r)],['回到轮盘',()=>this.back()]]);
   }
  })
 },
 save(r){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:'application/json'}));a.download='第六手-第'+r.generation+'届.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 },
 replay(r,seat,otherSeat,done){
  const raw=r.games.find(g=>g.seats.includes(seat)&&g.seats.includes(otherSeat));
  const g={...(raw.seats[0]===seat?raw:mirror(raw)),payoffs:r.config.pay};
  this.modal(()=>{
   function at(n){
    const e=g.turns[n-1],ai=g.ids.indexOf('adaptive'),info=ai>=0?((ai?'右':'左')+'边的学习者　'+e.memory[ai]):e.memory.map((m,i)=>m||('上手见到'+(n>1?move(g.turns[n-2].moves[1-i]):'空白'))).join('　/　');
    const ui=show(g,n,'第 '+n+' 手　·　'+e.pay.join(' ∶ '),'出手前　'+info,{noHistory:true});
    ui.rows.innerHTML=e.plan.map((x,i)=>'想'+move(x)+' → '+(e.trip[i]?'失误，':'')+'实际'+move(e.moves[i])).join('　　　　　');
    if(g.turns.length>1)ruler(230,402,500,1,g.turns.length,n,v=>{if(v!==n)at(v)});
    buttons([['重放这一手',()=>run(g,n-1,n,()=>at(n),'第 '+n+' 手','记录回放 · 不重新计分')],['从头看',()=>run(g,0,g.turns.length,()=>at(g.turns.length),'逐手重放','本届的真实记录')],['返回',done]]);
   }at(1);
  })
 },

 edit(){
  this.modal(()=>{
   let [m,k]=Story.rule;
   box(0,40,960,32,'给红帽写一条新规则');
   const text=box(0,103,960,23);
   function update(){text.innerHTML='看最近 <b>'+m+'</b> 手，有 <b>'+k+'</b> 次没收到就收手。'}
   const a=ruler(260,200,440,1,6,m,v=>{m=v;k=Math.min(k,v);b.setValue(k);update()});
   const b=ruler(260,296,440,1,6,k,v=>{k=Math.min(m,v);b.setValue(k);update()});
   update();box(0,380,960,19,'应用后从原来的起始人口重新比赛。');
   buttons([['取消',()=>this.back()],['应用',()=>{Story.rule=[m,k];Story.saved=true;this.restart(this.snapshot())}]]);
  })
 },
 compare(){
  this.modal(()=>{
   const cfg=this.snapshot(),a=this.reference||{config:cfg,rule:[2,2]},b={config:cfg,rule:Story.rule.slice()};
   const evaluate=({config,rule})=>{
    const prev=Story.rule,old=this.config,turns=Tournament.NUM_TURNS,noise=PD.NOISE,pay=PD.PAYOFFS;
    try{
     Story.rule=rule;this.config=config;Tournament.NUM_TURNS=config.turns;PD.NOISE=config.noise;PD.PAYOFFS=config.pay;
     let people=[];config.pop.forEach((n,i)=>{for(let j=0;j<n;j++)people.push({strategyName:this.ids[i],resetCoins(){this.coins=0},resetLogic(){this.logic=new window['Logic_'+this.strategyName]()},play(r){return this.logic.play(r)},remember(x,y){this.logic.remember(x,y)},addPayoff(x){this.coins+=x}})});
     const r=this.calculate(people,1);
     const rows=r.rows.sort((x,y)=>x.score-y.score||draw(config.seed,1,x.seat,7)-draw(config.seed,1,y.seat,7));
     const num=arr=>arr.filter(p=>p.id==='mine').length;
     return {mean:r.mean,coop:r.coop,count:num(rows)+num(rows.slice(-config.cut))-num(rows.slice(0,config.cut))};
    }finally{Story.rule=prev;this.config=old;Tournament.NUM_TURNS=turns;PD.NOISE=noise;PD.PAYOFFS=pay}
   };
   box(0,18,960,30,'从头打一届');box(0,72,960,20,'在规矩页保存一组设置，改一项再比较。多项一起改，只能看结果。');
   [a,b].forEach((x,i)=>{
    const c=x.config,v=evaluate(x);box(i*450+35,134,440,23,(i?'现在的设置':this.reference?'保存的对照':'红帽用复读鸭的规则')+'<br><small>记 '+x.rule[0]+' 手 / '+x.rule[1]+' 次　·　'+c.turns+' 手　·　失误 '+Math.round(c.noise*100)+'%<br>种子 '+c.seed+'　淘汰 '+c.cut+' 人　收益 '+['R','T','S','P'].map(k=>c.pay[k]).join(' / ')+'<br>人口 '+c.pop.join('·')+'</small><br><br>红帽 '+c.pop[10]+' → <b>'+v.count+'</b> 人<br>互给 '+v.coop+'%<br>人均每手 '+v.mean+' 枚');
   });
   buttons([['保存当前为对照',()=>{this.reference=structuredClone(b);this.compare()}],['返回',()=>this.back()]]);
  })
 },
 follow(){
  const r=this.learnerRound;if(!r)return;
  const players=r.rows.filter(a=>a.id==='adaptive').sort((a,b)=>b.rank-a.rank);
  this.records(r,players[0].seat);
 },
 explain(id,seat=null){
  publish('tournament/autoplay/stop');
  if(this.t.STAGE!==0){this.pending=id;return}
  this.modal(()=>{
   const learner=id==='adaptive';
   const emblem=box(193,31,105,18);
   const hat=document.createElement('canvas');hat.width=160;hat.height=140;
   hat.getContext('2d').drawImage(Art.cap(id),0,0);hat.style.width='80px';emblem.append(hat);
   box(290,37,424,34,nameOf(id)+'　·　处理规则').style.color=PEEP_METADATA[id].color;
   box(190,106,580,21,'起始 '+this.config.pop[this.ids.indexOf(id)]+' 人　 /　当前 '+this.t.agents.filter(a=>a.strategyName===id).length+' 人　 /　每对 '+Tournament.NUM_TURNS+' 手');
   const body=box(115,165,730,21);
   if(learner){
    body.innerHTML='<div class="rule-note"><p><b>初见</b>　先给一枚。之后每一手都记账，换人就重新开始。</p><p><b>互惠</b>　我投币后，对方下一手给了吗？我还会记住谁多给了几次。</p><p><b>误会</b>　自己失手会试着补救。合作稳定后，一次落空可以先等一等。</p><p><b>边界</b>　我多给两次，或对方交替五手，就停。对方连给两次，我再给。</p></div>';
    const links=box(50,385,860,19);
    link(links,'回给率怎么算？',()=>this.rateExample(seat));links.append('　　 ');link(links,'具体判断顺序',()=>this.details(seat));links.append('　　 ');
    link(links,'看一场新旧对照',()=>this.lesson());
    if(this.learnerRound){links.append('　　 ');link(links,'看第 '+this.learnerRound.generation+' 届的真实记录',()=>this.follow())}
   }else{
    const rule=id==='mine'?'看最近 '+Story.rule[0]+' 手，至少 '+Story.rule[1]+' 次没收到就收手。':word('who_'+id);
    body.innerHTML=rule;
    const g=match(id,'alternator',10,{key:[135,1,0,1]});
    const rows=box(0,258,960,18);history(rows,g,10);
    box(0,360,960,18,'示例　·　左边是'+nameOf(id)+'，对方固定交替。黄圈给，红线收。');
   }
   const actions=[];
   if(seat!==null)actions.push([!this.last?'押它留下':this.t.nextPhase()===0?'查看上一届':'选它回放',()=>{this.back();this.choose(seat,true)}]);
   if(learner)actions.push(['公式与反例',()=>learnerNotebook(()=>this.explain(id,seat))]);
   if(learner)actions.push([this.watching?'取消出局暂停':'出局前暂停',()=>{this.watching=!this.watching;this.back()}]);
   actions.push(['回到轮盘',()=>this.back()]);buttons(actions);
  })
 },
 details(seat){
  this.modal(()=>{
   box(0,20,960,30,'每手结束，我按这个顺序想一遍。');
   box(76,82,808,19,'<div class="rule-note"><p>① 他连续给两次，我就给。否则，若他连续五手交替，或我累计多给至少两次，我收手。</p><p>② 该我给却失手、而他给了，接下来两手优先补救，除非他连续收手。上一手收到币，也给。</p><p>③ 我没多给、他曾回给过，这次只落空一手，我先给。曾经互给至少两次且我没多给，连续两次落空时试着破冰一次，互给后才再试。</p><p>④ 其余连续收手，我跟着收。孤立的一次落空，若已互给至少两次，就看回给率和收益。条件不够，先收。</p></div>');
   box(60,345,840,17,'只在第④步用回给率。点「看看实例」，试着数一次。<br>估计回给率至少一半，互给比互收好，且按这个概率估算的收益能抵消损失，才再给。<br>这个数只记录先后顺序，不能证明他是为了回应我才投。');
   buttons([['回到规则',()=>this.explain('adaptive',seat)],['看看实例',()=>this.rateExample(seat)],['公式与反例',()=>learnerNotebook(()=>this.details(seat))],['回到轮盘',()=>this.back()]]);
  });
 },
 // This isolated example uses the same learner and engine as the wheel.
 rateExample(seat){
  this.modal(()=>{
   const saved=PD.PAYOFFS;
   let g;
   try{
    PD.PAYOFFS={...PD.PAYOFFS_DEFAULT};
    g=match('adaptive','tft',4,{slips:[[],[3]]})
   }finally{PD.PAYOFFS=saved}
   const h=g.turns.slice(0,3),opp=h.slice(1).map(t=>t.moves[1]);
   const replies=opp.filter(x=>x===C).length,rate=(replies+1)/(opp.length+2);
   box(0,13,960,30,'我投了三次，为什么只算两次？');
   box(0,68,960,20,'用默认收益试一局。复读机第三手绊了一跤，学习算法只看见没收到币。').style.color='#656565';
   const rows=box(0,128,960,20);rows.classList.add('example32');
   track(rows,'学习算法',h.map(t=>t.moves[0]),4);
   track(rows,'复读机',h.map(t=>t.moves[1]),4);
   const why=box(0,255,960,21),math=box(0,316,960,23),tip=box(0,376,960,19);
   tip.style.color='#636363';
   let focus=0;
   function pick(k){
    focus=k;
    rows.querySelectorAll('.mark').forEach(el=>el.classList.remove('focus'));
    rows.children[0].children[k+1].classList.add('focus');
    rows.children[1].children[k+2].classList.add('focus');
    why.textContent=['第一手我投。第二手他也投了，记一次回给。','第二手我投。第三手他没投，记一次没回。','第三手我投。第四手还没发生，这一次先不算。'][k];
    math.innerHTML='回给 '+replies+' 次，没回 '+(opp.length-replies)+' 次。估计回给率 <b>（'+replies+' + 1）÷（'+opp.length+' + 2）= '+Math.round(rate*100)+'%</b>';
    tip.innerHTML='先给「回」和「没回」各记一次，免得只看一次就认定他总会回，或永远不回。<br>前两手互给过。这次落空后，学习算法第四手决定'+(g.turns[3].moves[0]===C?'再给一次。':'先停一下。');
   }
   pick(0);
   buttons([['看下一笔',()=>pick((focus+1)%3)],['判断顺序',()=>this.details(seat)],['回到轮盘',()=>this.back()]]);
  })
 },
 lesson(){
  this.modal(()=>{
   this.lessonPay=PD.PAYOFFS;PD.PAYOFFS={...PD.PAYOFFS_DEFAULT};
   const cases=[
    ['tft',0,10,9],['all_d',0,10,2],['alternator',0,10,6],['grudge',0,16,9],
    ['tft',2,10,3],['tft',1,10,3]
   ];
   const choose=()=>{
    Stage.clean();remove('machine');remove('machine2');
    box(0,14,960,32,'想让学习算法遇见谁？');
    box(0,67,960,20,'选一个对手。左边每四手评估一次，右边每手都评估。');
    cases.slice(0,4).forEach(([id,err],i)=>{
     const x=23+i*230,y=131;
     const cell=box(x,y,222,21);
     const b=link(cell,'',()=>view(i),'experiment');
     const hat=Art.cap(id).cloneNode();hat.getContext('2d').drawImage(Art.cap(id),0,0);
     b.style.width='222px';b.append(hat, nameOf(id));
     const s=document.createElement('small');
     s.textContent=err===1?'第三手，学习算法失手':err===2?'第三手，复读机失手':word('who_'+id).replace('先合作，','');
     b.append(s);
    });
    box(0,301,960,22,'如果第三手有人按错了呢？');
    const slips=box(0,364,960,21);link(slips,'复读机按错',()=>view(4));slips.append('　　　 ');link(slips,'学习算法按错',()=>view(5));
    buttons([['回到轮盘',()=>this.back()]]);
   };
   function view(i){
    const [id,err,len,keyTurn]=cases[i],slips=[err===1?[3]:[],err===2?[3]:[]];
    const games=[true,false].map(legacy=>match('adaptive',id,len,{slips,legacy}));
    const machines=Stage.setup(true),epoch=Stage.epoch;
    const subject=err===1?'学习算法':nameOf(id);
    box(0,7,960,30,'学习算法 遇见 '+nameOf(id));
    const sub=box(15,54,930,20,err?'第三手，'+subject+' 会绊一跤。留意下一枚硬币。':'每一台机器的两个人，都只记自己的那一局。');
    const heads=[],trails=[];
    machines.forEach((m,j)=>{
     m.playerA.chooseHat('adaptive');m.playerB.chooseHat(id);
     heads.push(box(j*480,103,480,22));trails.push(box(j*480,309,480,18));
     trails[j].classList.add('lessonTrail');
    });
    const why=box(12,365,936,21),details=box(0,405,960,18);
    let index=0,auto=false,busy=false;
    const paint=()=>{
     games.forEach((g,j)=>{
      const total=g.turns[index-1]?.total||[0,0];
      heads[j].innerHTML='<span style="color:#754893">'+(j?'新版':'旧版')+'学习者</span>　'+total.join(' ∶ ')+'　'+nameOf(id);
      trails[j].replaceChildren();
      for(const side of [0,1])track(trails[j],side?'对手':'学习者',g.turns.slice(0,index).map(e=>e.moves[side]),Math.min(len,10),null,-1,Math.max(0,index-10));
     });
     if(index===len){
      why.innerHTML='走完 '+len+' 手，旧版拿到 '+games[0].score[0]+' 枚，新版拿到 '+games[1].score[0]+' 枚。';
      details.textContent=i===0?'面对 24 个复读机，旧版共 456 枚，新版共 480 枚。新版和大家同分，也可能被抽中出局。':'点「回到关键一手」再看看，哪一次回应改变了后来的走法。';
     }else{
      const e=games[1].turns[index];
      why.innerHTML='第 '+(index+1)+' 手　旧版打算'+move(games[0].turns[index].plan[0])+'　·　<b>新版打算'+move(e.plan[0])+'</b>';
      details.textContent='新版　'+e.memory[0];
     }
    };
    const start=seq;
    const controls=()=>{
     for(let k=start+1;k<=seq;k++)remove('u'+k);
     if(busy){buttons([[auto?'这手后停下':'继续连播',()=>{auto=!auto;controls()}]]);return}
     buttons([['换对手',choose,'short'],[index===len?'从头再看':'下一手',()=>{if(index===len)index=0;advance(false)},'short'],
     ['回到关键一手',()=>{index=keyTurn-1;paint();advance(false)}],
     ['连播',()=>{if(index===len)index=0;advance(true)},'short'],['回到轮盘',leave]]);
    };
    const advance=async(cont)=>{
     if(busy||epoch!==Stage.epoch)return;auto=cont;busy=true;Stage.running=true;controls();
     do{
      paint();
      sub.textContent=err&&index===2?'第三手，'+subject+' 原本想给。':index<4?'旧版先连续给四次。新版每次都看对方怎样回应。':index<8?'旧版开始复读。两位对手分别回应自己看到的动作。':index<12?'旧版正在试着收手。新版会怎么做？':'旧版开始按组收入挑选办法。';
      await Promise.all(machines.map((m,j)=>m.showTurn(games[j].turns[index])));
      if(epoch!==Stage.epoch)return;
      index++;paint();
      if(auto)await new Promise(r=>setTimeout(r,420));
     }while(auto&&index<len&&epoch===Stage.epoch);
     if(epoch!==Stage.epoch)return;
     busy=false;auto=false;Stage.running=false;controls();
    };
    paint();controls();
   }
   const leave=()=>this.back();
   choose();
  })
 }
};

// Isolated examples. Run the shipped strategy, changing only the example payoff
// or a specified move. Restore the wheel's exact payoff reference before rendering.
function learnerNotebook(exit,page=0,changed=false){
 Stage.clean();
 const open=(p,flag=false)=>learnerNotebook(exit,p,flag);
 const ink='#8052a6',blue='#206c98';
 const line=(y,size,text,col='#333')=>{const e=box(15,y,930,size,text);e.style.color=col;return e};
 function example(id,n,slips,override={},S=-1){
  const pay=PD.PAYOFFS;
  try{
   PD.PAYOFFS={...PD.PAYOFFS_DEFAULT,S};
   return match('adaptive',id,n,{slips:[[],slips],override:[override,{}]});
  }finally{PD.PAYOFFS=pay}
 }
 const back=['返回',exit];
 if(page===0){
  const S=changed?-3:-1,g=example('tft',4,[3],{},S),give=g.turns[3].plan[0]===C;
  line(14,31,'一次落空，值不值得再给？');
  line(67,20,'前两手互给。第三手我给了，复读机却失手了。下一手怎么办？','#666');
  line(121,26,'估计回给率　p = ( K + 1 ) / ( N + 2 )',ink);
  line(166,19,'我投币后，能看到下一手的有 N 次。其中对方在下一手也投了 K 次。');
  line(198,19,'这里 2 次里有 1 次回给。先给两种结果各加一次，算得 p = 2 / 4。');
  line(250,24,'p ≥ 1/2　且　p × 额外收益 ≥ (1 − p) × 落空损失',blue);
  line(293,19,'相对双方都停，互给多赚 2 枚，只有我给会亏 '+(-S)+' 枚。');
  line(330,25,'第四手　'+(give?'给':'停')+'　　 0.5 × 2　'+(give?'≥':'<')+'　0.5 × '+(-S),ink);
  line(391,18,'这条规则排在最后。前面都没决定、已互给至少两次，且互给比都停好，才用它。','#666');
  buttons([back,[changed?'改回亏一枚':'改成亏三枚',()=>open(0,!changed)],['试个反例',()=>open(1)],['换群对手',()=>open(2)]]);
 }else if(page===1){
  const force=changed?{5:C}:{};
  const games=[example('alternator',50,[],force),example('tft',50,[2],force)];
  line(14,31,changed?'第五手，多给这一枚。':'它认出了阴阳手。真的认准了吗？');
  line(65,20,'左边固定交替。右边的复读机只在第二手失手。两局都用默认收益。','#666');
  games.forEach((g,i)=>{
   const x=i*466+14,label=i?'复读机':'阴阳手';
   box(x,120,466,22,'学习算法　与　'+label).style.color=i?blue:'#444';
   const rows=box(x,168,466,18);rows.classList.add('noteTrail');
   track(rows,'学习算法',g.turns.slice(0,10).map(t=>t.moves[0]),10,null,changed?4:5);
   track(rows,label,g.turns.slice(0,10).map(t=>t.moves[1]),10,null,changed?4:5);
   box(x,270,466,22,'50 手后　学习算法得 '+g.score[0]+' 分').style.color=ink;
  });
  line(314,17,'只画前十手　·　黄圈是给，红线是停　·　蓝圈标出'+(changed?'你改过的第五手':'算法收手的第六手'),'#777');
  line(357,21,changed?'阴阳手照旧。复读机第六手跟着给，两人从第八手起一直互给。':'前五手完全一样。学习算法见到交替就停，右边的两人从此都停了。');
  line(396,19,changed?'同一枚币，遇到不同的人，改变的事也不同。':'假如让学习算法在第五手多给一枚，谁会改变？',blue);
  buttons([back,[changed?'撤回这一枚':'第五手多给',()=>open(1,!changed)],['看公式',()=>open(0)],['换群对手',()=>open(2)]]);
 }else if(page===2){
  line(15,31,'换一群对手，学习算法还领先吗？');
  line(70,20,'每对玩 50 手，每人每手有 5% 的概率失手。比较自己每手平均赚了多少。','#666');
  const columns=[['对手','32 种只记一手的规则','468 种循环出法'],['学习算法','1.0224','0.9793'],['去掉交替判断','1.0320','0.9758'],['复读机','1.0220','0.9928']];
  columns.forEach((col,j)=>col.forEach((s,i)=>{
   box([25,348,540,744][j],133+i*54,[320,170,192,170][j],i?22:20,s).style.color=j===1?ink:i?'#333':'#666';
  }));
  line(300,21,'同一条防交替的规则，在第一组拉低了均分，在第二组却帮了忙。',blue);
  line(349,18,'第一组只看上一手双方的动作。第二组重复 3 到 8 手的短序列，起点不同分开算。','#666');
  line(387,18,'默认收益，每种出法用相同的 8 个种子复测。这里只比得分，轮盘还要看谁被复制。','#666');
  buttons([back,['看公式',()=>open(0)],['试个反例',()=>open(1)],['看轮盘结果',()=>open(3)]]);
 }else{
  line(14,30,'只放一个学习算法，最后会剩几个？');
  line(66,19,'同一组 25 人，换 32 个种子。每届淘汰后五名，复制前五名。看第 30 届更替后。','#666');
  const columns=[['每对','50 手','50 手','50 手','10 手'],['每人每手失误','0%','5%','15%','5%'],['占满 25 席','0 次','20 次','6 次','1 次'],['共存','18 次','10 次','22 次','15 次'],['全部出局','14 次','2 次','4 次','16 次']];
  columns.forEach((col,j)=>col.forEach((s,i)=>{
   box(31+j*180,118+i*42,178,21,s).style.color=i===2?ink:i?'#333':'#666';
  }));
  line(342,21,'同样有失误，局越短，留给它补救的机会就越少。',blue);
  line(384,17,'这组有 6 个复读机、5 个阴阳手、3 个红帽（记 4 手，遇 2 次停就停）、1 个学习算法。','#666');
  line(413,17,'老油条、小粉红、黑帮老铁、福尔摩星儿、复读鸭各 2 人。默认收益，种子 4001 至 4032。','#666');
  buttons([back,['看公式',()=>open(0)],['试个反例',()=>open(1)],['换群对手',()=>open(2)]]);
 }
}
