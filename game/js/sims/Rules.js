// Each decision is based exclusively on earlier, executed moves.
const C=PD.COOPERATE,D=PD.CHEAT, other=x=>x===C?D:C;
const Story={rule:[2,2],saved:false,intervention:null,speed:1};
Object.assign(PEEP_METADATA,{alternator:{color:'#555'},adaptive:{color:'#885bb1'},mine:{color:'#e24938'}});
function Logic_mine(spec=Story.rule){
 const [m,k]=spec,h=[];
 this.play=()=>h.filter(x=>x===D).length>=k?D:C;
 this.remember=(_,b)=>{h.push(b);if(h.length>m)h.shift()};
 this.status=()=>h.map(x=>x===C?'给':'收').join('')||'还没见过';
}
function Logic_alternator(){
 let x=C;this.play=()=>x;this.remember=()=>x=other(x);
}
// Estimate P(they give now | I gave last hand) with one pseudo-observation each way.
// The learner sees only its own intentions, executed history and the public payoff table.
function Logic_adaptive(){
 let n=0,prevSelf=null,prevOther=null,balance=0,replies=0,offers=0;
 let good=0,bad=0,otherGives=0,alternating=0,decision=C,why='第一次见面，我先给';
 let owed=0,restart=true;
 function update(){
  const {R,P,S}=PD.PAYOFFS;
  const gain=Math.max(0,R-P),loss=Math.max(0,P-S);
  const p=(replies+1)/(offers+2);
  const choose=(x,s)=>{decision=x;why=s};
  if(otherGives>=2)return choose(C,owed?'我失手了，先补上':balance>=2?'对方连给两次，重新合作':'对方连续给，继续互惠');
  if(alternating>=4)return choose(D,'对方连续交替，暂停付出');
  if(balance>=2)return choose(D,'我已多给两次，等回应');
  if(owed>0&&bad<=1)return choose(C,'刚才我失手，主动补救');
  if(prevOther===C)return choose(C,'对方给了，继续互惠');
  if(balance<=0 && n>1 && replies>0 && bad<=1)return choose(C,'可能在回应我，先给一次');
  if(bad===2&&good>=2&&restart&&balance<=0){restart=false;return choose(C,'曾经互惠，打破僵局试一次')}
  if(bad>=2)return choose(D,'对方连续收手，先停下');
  if(good>=2 && p>=.5 && p*gain>=(1-p)*loss && gain>0)return choose(C,'有互惠记录，宽容一次');
  return choose(D,'回应还不稳定，先收手');
 }
 this.play=()=>decision;
 this.status=()=>why+'　'+(offers?'给后回给 '+replies+'/'+offers:'还没看到回给')+'　'+(balance===0?'付出相同':balance>0?'我多给 '+balance:'他多给 '+(-balance));
 this.remember=(x,y)=>{
  if(prevSelf===C){offers++;if(y===C)replies++}
  if(prevOther!==null)alternating=prevOther!==y?alternating+1:0;
  if(x===C&&y===C){good++;restart=true}
  if(y===D){bad++;otherGives=0}else{otherGives++;bad=0}
  owed=(decision===C&&x===D&&y===C)?2:Math.max(0,owed-1);
  balance+=Number(x===C)-Number(y===C);prevSelf=x;prevOther=y;n++;
  update();
 };
}
// V3.0 for the optional comparison only. Never instantiated in the live population.
function LegacyLearner(){
 const sums=[0,0,0],counts=[0,0,0];let arm=0,prev=C,round=0,score=0;
 this.play=()=>[C,prev,D][arm];
 this.status=()=>['一直给','复读','一直收'][arm]+'　'+counts.map((n,i)=>n?+(sums[i]/n).toFixed(2):'—').join(' / ');
 this.remember=(x,y)=>{
  prev=y;score+=PD.getPayoffs(x,y)[0];if(++round%4)return;
  counts[arm]++;sums[arm]+=score;score=0;
  const groups=round/4;
  if(groups<3)arm=groups;
  else if(groups%6===0)arm=(groups/6-1)%3;
  else{arm=0;for(let i=1;i<3;i++)if(sums[i]/counts[i]>sums[arm]/counts[arm])arm=i}
 };
}
// Separate streams per seat pair, generation and hand. Animation randomness is irrelevant.
function draw(...keys){
 let h=0x811c9dc5;
 for(const x of keys)h=Math.imul(h^x,0x01000193);
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
PD.turn=function(a,b,opt={}){
 const actors=[a,b], n=opt.n||1,random=opt.random||Math.random;
 const memory=actors.map(p=>(p.logic||p).status?.()||'');
 const plan=actors.map((p,i)=>p.play(()=>random(i,0)));
 const chosen=plan.map((x,i)=>opt.override?.[i]?.[n]||x);
 const trip=chosen.map((x,i)=>opt.slips?!!opt.slips[i]?.includes(n):random(i,1)<(opt.noise??PD.NOISE));
 const moves=chosen.map((x,i)=>trip[i]?other(x):x),pay=PD.getPayoffs(...moves);
 actors.forEach((p,i)=>{p.remember(moves[i],moves[1-i]);p.addPayoff?.(pay[i])});
 return {n,memory,plan,chosen,trip,moves,pay};
};
function match(left,right,n=10,opt={}){
 const ids=[left,right],players=ids.map((id,i)=>{
  if(typeof id==='object'){id.resetLogic();return id}
  if(opt.legacy && id==='adaptive' && i===0)return new LegacyLearner();
  return id==='mine'?new Logic_mine(opt.rule):new window['Logic_'+id]();
 });
 const turns=[],score=[0,0];
 for(let j=1;j<=n;j++){
  const e=PD.turn(...players,{noise:0,...opt,n:j,random:opt.key?(i,r)=>draw(...opt.key,j,i,r):Math.random});
  e.total=e.pay.map((x,i)=>score[i]+=x);
  turns.push(e);
 }
 return {ids:ids.map(id=>id.strategyName||id),turns,score};
}
function mirror(game){
 const turns=game.turns.map(e=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,Array.isArray(v)?v.slice().reverse():v])));
 return {ids:game.ids.slice().reverse(),score:game.score.slice().reverse(),turns};
}
function twoStories(rule,override){
 return [match('mine','alternator',10,{rule,override:[override]}),match('mine','tft',10,{rule,override:[override],slips:[[],[2,4]]})];
}
function repaired(g,after=3){
 for(let n=after;n+2<g.turns.length;n++)if(g.turns.slice(n,n+3).every(e=>e.moves.every(x=>x===C)))return n+1;
 return 0;
}
// Hats from the supplied sandbox atlas share the original animated head anchor.
const Art=(()=>{
 const large={},small={},caps={};
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 function cap(id){
  if(caps[id])return caps[id];
  const a=canvas(160,140),ctx=a.getContext('2d'),meta=PEEP_METADATA[id];
  if(Number.isInteger(meta.frame)){
   ctx.drawImage(PIXI.loader.resources.cssAsset7.texture.baseTexture.source,80*meta.frame,0,80,70,0,0,160,140);
  }else{
   ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=11;
   function path(d,color,line){let p=new Path2D(d);ctx.fillStyle=color;ctx.strokeStyle=line;ctx.fill(p);ctx.stroke(p)}
   if(id==='alternator'){
    path('M10 116 L16 38 L77 64 L131 10 L151 119 Q72 109 10 116Z','#fafafa','#3f3e44');
    path('M77 64 L131 10 L150 118 Q110 112 83 112Z','#515158','#3f3e44');
   }else if(id==='adaptive'){
    path('M17 114 L22 29 Q52 14 80 34 Q113 13 143 22 L145 115 Q110 103 82 123 Q54 108 17 114Z','#c7a4ea','#764899');
    path('M80 34 L82 120 M38 54 L59 58 M103 57 L125 50 M39 78 L58 81 M104 80 L126 74','#c7a4ea','#764899');
   }else if(id==='mine'){
    path('M88 41 Q138 -9 149 109 L128 109 Q124 41 99 56Z','#626262','#373737');
    path('M7 125 L30 28 L106 16 L121 116 Q81 118 7 125Z','#de4545','#a52828');
   }
   else throw Error('Missing cap '+id);
  }
  return caps[id]=a;
 }
 function big(id){
  if(id==='unknown')return PIXI.Texture.EMPTY;
  if(large[id])return large[id];
  const native={mine:12,tft:13,all_d:14,all_c:15,grudge:16,prober:17}[id];
  if(native)return PIXI.Texture.fromFrame('iterated_peep00'+native);
  const a=canvas(302,402),ctx=a.getContext('2d');
  ctx.translate(119,169);ctx.rotate(-.27);ctx.drawImage(cap(id),-66,-61,132,122);
  return large[id]=PIXI.Texture.fromCanvas(a);
 }
 function mini(id){
  const meta=PEEP_METADATA[id];
  if(Number.isInteger(meta.frame))return PIXI.Texture.fromFrame('tournament_peep000'+meta.frame);
  if(small[id])return small[id];
  const a=canvas(79,140),ctx=a.getContext('2d'),tex=PIXI.Texture.fromFrame('tournament_peep0000');
  ctx.drawImage(tex.baseTexture.source,10,10,79,140,0,0,79,140);
  const im=ctx.getImageData(0,0,79,140),d=im.data,col=parseInt(meta.color==='#555'?'555555':meta.color.slice(1),16);
  for(let i=0;i<d.length;i+=4){
   let x=i/4%79,y=Math.floor(i/316);
   if(y<45||(y<52&&x<19))d[i+3]=0;
   else if(d[i+2]>d[i]+14){d[i]=col>>16;d[i+1]=col>>8&255;d[i+2]=col&255}
  }
  ctx.putImageData(im,0,0);ctx.translate(27,25);ctx.rotate(-.28);
  if(id==='mine')ctx.scale(-1,1);
  ctx.drawImage(cap(id),-26,-24,52,48);
  return small[id]=PIXI.Texture.fromCanvas(a);
 }
 function icon(el,id){if(!Number.isInteger(PEEP_METADATA[id].frame))el.style.background='url('+cap(id).toDataURL()+') center/contain no-repeat'}
 function animate(machine,e){
  const a=machine.playerA,b=machine.playerB;
  a.TRIP=e.trip[0]&&e.moves[0]===D;b.TRIP=e.trip[1]&&e.moves[1]===D;
  const symbol=e.moves.map((v,i)=>v===C?(e.moves[1-i]===C?2:-1):(e.moves[1-i]===C?3:0));
  Tween_get(machine.payoffs).wait(_s(1.1)).call(()=>machine.highlightPayoff(symbol[0]));
  return Q.all([a.playMove(symbol[0]),b.playMove(symbol[1])]).then(()=>machine.dehighlightPayoff());
 }
 return {large:big,small:mini,cap,icon,animate};
})();
