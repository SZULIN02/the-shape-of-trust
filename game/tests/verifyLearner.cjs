const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dir=path.resolve(__dirname,'..');
const raw=['sims/PD','sims/Rules','slides/World'].map(x=>fs.readFileSync(path.join(dir,'js',x+'.js'),'utf8'));
for(let file of raw)assert.ok(fs.readFileSync(path.join(dir,'离线即玩.html'),'utf8').includes(file));
const api=new Function('subscribe','publish','window',raw.join('\n')+'\nfor(const id of World.ids)window["Logic_"+id]=eval("Logic_"+id);return {World,Story,PD,match,C,D,window,Tournament:{}}')(()=>{},()=>{},{});
const {World,Story,PD,match,C,D}=api;
global.Tournament=api.Tournament;

// Reconstruct every condition from the full history, without reading learner state.
const names=['第一次见面，我先给','我失手了，先补上','对方连给两次，重新合作','对方连续给，继续互惠','对方连续交替，暂停付出','我已多给两次，等回应','刚才我失手，主动补救','对方给了，继续互惠','可能在回应我，先给一次','曾经互惠，打破僵局试一次','对方连续收手，先停下','有互惠记录，宽容一次','回应还不稳定，先收手'];
const cnt=names.map(()=>0);
function model(x,y,decisions){
 const t=x.length,Y=y.join('');
 const b=x.reduce((s,a,i)=>s+a-y[i],0), mutual=x.map((a,i)=>a*y[i]);
 const h=mutual.filter(Boolean).length;
 const owed=x.some((a,i)=>i>=t-2&&!a&&y[i]&&decisions[i].give);
 const N=x.slice(0,-1).filter(Boolean).length,K=x.slice(0,-1).filter((v,i)=>v&&y[i+1]).length;
 const p=(K+1)/(N+2),{R,P,S}=PD.PAYOFFS;
 const rule=!t?0:Y.endsWith('11')?(owed?1:b>=2?2:3):
  /01010$|10101$/.test(Y)?4:b>=2?5:
  owed&&!Y.endsWith('00')?6:Y.endsWith('1')?7:
  b<=0&&K&&!Y.endsWith('00')?8:
  Y.endsWith('100')&&h>=2&&b<=0&&!decisions.slice(mutual.lastIndexOf(1)+1).some(q=>q.rule===9)?9:
  Y.endsWith('00')?10:
  h>=2&&p>=.5&&R>P&&p*(R-P)>=(1-p)*Math.max(0,P-S)?11:12;
 return {rule,give:![4,5,10,12].includes(rule),N,K,b};
}
let total=0;
for(const pay of [{},{S:-3},{R:0}]){
 PD.PAYOFFS={...PD.PAYOFFS_DEFAULT,...pay};
 // Every one of the 4^7 possible executed pair histories, and every shorter prefix.
 for(let code=0;code<4**7;code++){
  const l=new api.window.Logic_adaptive(),x=[],y=[],decisions=[];
  for(let i=0;i<=7;i++){
   const a=(code>>(i*2))&1,d=(code>>(i*2+1))&1;
   const z=model(x,y,decisions);
   if(code<4**i){ // count each unique prefix only once
    cnt[z.rule]++;total++;
    assert.equal(l.play(),z.give?C:D);
    assert.equal(l.status(),names[z.rule]+'　'+(z.N?'给后回给 '+z.K+'/'+z.N:'还没看到回给')+'　'+(!z.b?'付出相同':z.b>0?'我多给 '+z.b:'他多给 '+(-z.b)));
   }
   decisions.push(z);x.push(a);y.push(d);l.remember(a?C:D,d?C:D);
  }
 }
}
console.log({total,counts:Object.fromEntries(names.map((s,i)=>[s,cnt[i]]))});
assert.ok(cnt.every(Boolean));
PD.PAYOFFS={...PD.PAYOFFS_DEFAULT};
for(const id of ['alternator','tft']){
 for(const rescue of [false,true]){
  const g=match('adaptive',id,50,{slips:[[],id==='tft'?[2]:[]],override:[rescue?{5:C}:{},{}]});
  assert.deepEqual(g.score,id==='tft'?(rescue?[93,97]:[6,6]):(rescue?[71,-13]:[72,-16]));
 }
}
console.log('PASS');

module.exports={model,names};
