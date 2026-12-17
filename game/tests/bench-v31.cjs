process.chdir(__dirname);
const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const dir='../',read=file=>fs.readFileSync(file,'utf8');
const pd=read(dir+'js/sims/PD.js'),rules=read(dir+'js/sims/Rules.js');
const old=read('v3-before-learner.js').split('function Logic_adaptive(){')[1].split('// Separate streams')[0];
const code=pd+'\n'+rules+'\nfunction Old(){'+old+'\nreturn {Story,draw,PD,Old,C,D,match,db:{'+['tft','all_d','all_c','grudge','prober','tf2t','pavlov','random','alternator','adaptive','mine'].map(id=>id+':Logic_'+id).join(',')+'}}';
const env={};const {Story,draw,PD,Old,C,D,match,db}=new Function('window','subscribe','publish',code)(env,()=>{},()=>{});
for(let k in db)env['Logic_'+k]=db[k];
Story.rule=[3,2];
const base=[3,2,2,2,2,2,2,2,1,5,2], mix=[3,3,3,3,3,3,3,3,0,1,0];
const run=(player,n,noise,seed,pop=base,gens=5,save=false)=>{
 const types=Object.values(db);types[9]=player;
 let people=pop.flatMap((v,i)=>Array(v).fill(i)),hist=[pop[9]],initial,first=0,cc=0,mean=0,alive=0,details;
 for(let gen=1;gen<=gens;gen++){
  const points=new Array(25).fill(0);
  for(let i=0;i<25;i++)for(let j=i+1;j<25;j++){
   const a=new types[people[i]](),b=new types[people[j]]();
   let h=0;
   for(let hand=1;hand<=n;hand++){
    let x=a.play(()=>draw(seed,gen,i,j,hand,0,0)),y=b.play(()=>draw(seed,gen,i,j,hand,1,0));
    if(noise>0&&draw(seed,gen,i,j,hand,0,1)<noise)x=x===C?D:C;
    if(noise>0&&draw(seed,gen,i,j,hand,1,1)<noise)y=y===C?D:C;
    const p=PD.getPayoffs(x,y);a.remember(x,y);b.remember(y,x);points[i]+=p[0];points[j]+=p[1];
    if(x===C&&y===C)h++;
   }
   if(gen===1)cc+=h;
  }
  const order=people.map((_,i)=>i).sort((i,j)=>points[i]-points[j]||draw(seed,gen,i,7)-draw(seed,gen,j,7));
  if(gen===1){
   initial=points.filter((_,i)=>people[i]===9);mean=initial.reduce((a,b)=>a+b)/initial.length;
   first=order.slice(0,5).filter(i=>people[i]===9).length;
   if(save)details={people,points,order};
  }
  const next=[];
  people.forEach((p,i)=>{const ix=order.indexOf(i);if(ix>=5)next.push(p);if(ix>=20)next.push(p)});
  people=next;alive=people.filter(t=>t===9).length;hist.push(alive);
  if(!alive)break;
 }
 return {hist,mean,first,cc:cc/(3*n),alive,details};
};
function test(player,n,noise,pop,N,offset,gens=5){
 let out=0,extinct=0,lost=0,mean=0,cc=0,count=0;
 for(let k=0;k<N;k++){
  const r=run(player,n,noise,k+offset,pop,gens);if(!r.hist[1])out++;if(!r.alive)extinct++;
  lost+=r.first;mean+=r.mean;cc+=r.cc;count+=r.alive;
 }
 const avg=v=>+(v/N).toFixed(2);
 return {N,out,extinct,lost:avg(lost),mean:avg(mean),cc:avg(cc),count:avg(count)};
}
module.exports={test,run,db,Old,PD,C,D,Story,draw,base,mix,match};
if(require.main===module){
 for(let x of [Old,db.adaptive,db.tft,db.tf2t]){
  console.log(x.name,run(x,10,0,135).hist);
  for(const [n,p,group] of [[10,0,base],[10,.05,base],[16,.05,base],[10,.05,mix]])console.log(n,p,group[9],test(x,n,p,group,40,1))
 }
}
