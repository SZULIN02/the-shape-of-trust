const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dir=path.resolve(__dirname,'..');
const raw=['sims/PD','sims/Rules','slides/World'].map(x=>fs.readFileSync(path.join(dir,'js',x+'.js'),'utf8'));
for(let file of raw)assert.ok(fs.readFileSync(path.join(dir,'离线即玩.html'),'utf8').includes(file));
const api=new Function('subscribe','publish','window',raw.join('\n')+'\nfor(const id of World.ids)window["Logic_"+id]=eval("Logic_"+id);return {World,Story,PD,match,C,D,window,Tournament:{}}')(()=>{},()=>{},{});
const {World,Story,PD,match,C,D}=api;
global.Tournament=api.Tournament;

const noAlt='  if(alternating>=4)return choose(D,\'对方连续交替，暂停付出\');';
assert.ok(raw[1].includes(noAlt));
api.window.Logic_cut=new Function("PD","C","D",raw[1].slice(raw[1].indexOf('function Logic_adaptive'),raw[1].indexOf('// V3.0')).replace(noAlt,'')+'\nreturn Logic_adaptive')(PD,C,D);
const group={memory:[],period:[]},move=b=>b?C:D;
for(let m=0;m<32;m++){
 group.memory.push(function(){let z=0;this.play=()=>move(m&(1<<z));this.remember=(x,y)=>{z=1+2*(x===C)+(y===C)}});
}
for(let len=3;len<=8;len++)for(let m=0;m<2**len;m++){
 const s=m.toString(2).padStart(len,'0');
 if((s+s).indexOf(s,1)<len)continue;
 group.period.push(function(){let t=0;this.play=()=>move(+s[t%len]);this.remember=()=>t++});
}
const who=['adaptive','cut','tft','tf2t'];
for(let seq of ['10','110','1100','10100','10110','1010100','100','1110']){
 api.window.Logic_probe=function(){let t=0;this.play=()=>move(+seq[t%seq.length]);this.remember=()=>t++};
 console.log(seq,who.map(id=>{let g=match(id,'probe',50);return [g.score.join('/'),g.turns.slice(0,12).map(e=>+(e.moves[0]===C)).join('')]}));
}
let csv=['family,opponents,hands,error,seeds,adaptive,noAlternation,tft,tf2t'];
for(let [name,list] of Object.entries(group))for(let n of [10,50])for(let noise of [0,.05,.15]){
 const seeds=noise?8:1,points=who.map(()=>0);
 list.forEach((Logic,i)=>{
  api.window.Logic_probe=Logic;
  for(let j=0;j<seeds;j++)who.forEach((id,k)=>points[k]+=match(id,'probe',n,{noise,key:[4001+j,1,0,i+1]}).score[0]);
 });
 const line=[name,list.length,n,noise,seeds,...points.map(x=>(x/(list.length*seeds*n)).toFixed(5))].join(',');
 console.log(line);csv.push(line);
}
fs.writeFileSync(path.join(__dirname,'generalization.csv'),csv.join('\n')+'\n');
