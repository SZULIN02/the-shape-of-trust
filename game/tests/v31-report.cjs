process.chdir(__dirname);
const {db,Old,run,test,base,mix,PD,Story,C,match,draw}=require('./bench-v31.cjs');
const fs=require('fs'),assert=require('node:assert/strict'),stats=[];
const n=160,offset=1001;
for(const [name,pop,turns,noise] of [['截图',base,10,0],['截图',base,10,.05],['截图',base,16,.05],['截图',base,10,.15],['截图',base,5,0],['单人',mix,10,0],['单人',mix,10,.05],['单人',mix,16,.05],['交替较多',[3,3,1,2,1,1,1,1,7,3,2],10,.05],['拒绝较多',[2,13,1,1,1,1,1,1,1,2,1],10,0],['全是复读机',[24,0,0,0,0,0,0,0,0,1,0],10,0]]){
 const r={name,pop,turns,noise,old:test(Old,turns,noise,pop,n,offset),new:test(db.adaptive,turns,noise,pop,n,offset)};
 console.log(name,turns,noise,r.old.extinct,r.new.extinct,r.old.mean,r.new.mean,r.old.cc,r.new.cc,r.old.count,r.new.count);stats.push(r);
}
const stress={};
for(const [name,fn] of [['old',Old],['new',db.adaptive]]){
 let pairs=0,losses=0,first=0;
 for(let seed=2001;seed<=2400;seed++){
  const pop=Array(11).fill(0);pop[9]=1+Math.floor(draw(seed,10)*8);
  for(let j=pop[9];j<25;j++){
   const t=Math.floor(draw(seed,j,34)*10);pop[t===9?10:t]++;
  }
  const r=run(fn,[6,10,16,24][seed%4],[0,.05,.1][seed%3],seed,pop);
  losses+=!r.alive;first+=!r.hist[1];pairs++;
 }
 stress[name]={pairs,losses,first};
}
console.log(stress);
const trace={old:run(Old,10,0,135,base,5,true),new:run(db.adaptive,10,0,135,base,5,true)};
const checks=[];
for(const [id,slips] of [['tft',[[],[3]]],['tft',[[3],[]]],['all_d',[[],[]]],['alternator',[[],[]]],['grudge',[[],[]]]]){
 const a=match('adaptive',id,10,{slips});checks.push({id,slips,moves:a.turns.map(t=>t.moves.map(x=>x===C?'给':'收').join('')),score:a.score});
}
fs.writeFileSync('V3.1-重新计算.json',JSON.stringify({stats,trace,stress,checks,n,offset},null,2));
