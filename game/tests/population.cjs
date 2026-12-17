const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dir=path.resolve(__dirname,'..');
const raw=['sims/PD','sims/Rules','slides/World'].map(x=>fs.readFileSync(path.join(dir,'js',x+'.js'),'utf8'));
for(let file of raw)assert.ok(fs.readFileSync(path.join(dir,'离线即玩.html'),'utf8').includes(file));
const api=new Function('subscribe','publish','window',raw.join('\n')+'\nfor(const id of World.ids)window["Logic_"+id]=eval("Logic_"+id);return {World,Story,PD,match,C,D,window,Tournament:{}}')(()=>{},()=>{},{});
const {World,Story,PD,match,C,D}=api;
global.Tournament=api.Tournament;
const start=[6,2,2,2,2,2,0,0,5,1,3];
function agent(strategyName){return {strategyName,resetCoins(){this.coins=0},resetLogic(){this.logic=new api.window['Logic_'+this.strategyName]()},play(r){return this.logic.play(r)},remember(x,y){this.logic.remember(x,y)},addPayoff(x){this.coins+=x}}}
function run(turns,seed,generations=30,noise=.05,pop=start){
 Story.rule=[4,2];World.config={seed};World.generation=0;PD.NOISE=noise;Tournament.NUM_TURNS=turns;Tournament.SELECTION=5;
 Tournament.INITIAL_AGENTS=pop.map((count,i)=>({strategy:World.ids[i],count}));
 let agents=pop.flatMap((n,i)=>Array.from({length:n},()=>agent(World.ids[i]))),history=[];
 for(let i=1;i<=generations;i++){
  World.play({agents});let r=World.last;
  const ordered=World.ties(agents.slice()).sort((a,b)=>a.coins-b.coins);
  const best=ordered.slice(-5),worst=ordered.slice(0,5);
  agents=agents.filter(a=>!worst.includes(a)).flatMap(a=>best.includes(a)?[agent(a.strategyName),a]:[a]);
  const n=agents.filter(a=>a.strategyName==='adaptive').length;
  history.push({g:i,n,coop:r.coop});
  if((n===0||n===25))break;
 }
 return history
}

const out=['roster,hands,noise,seed,lastGeneration,learnerCount'];
for(const [key,pop,turns,noise] of [
 ['screenshot',start,50,.05],['screenshot',start,50,0],['screenshot',start,50,.15],['screenshot',start,10,.05],
 ['balanced',[3,3,3,3,2,2,2,2,2,1,2],50,.05], ['tft',[24,0,0,0,0,0,0,0,0,1,0],50,.05],
 ['allD',[0,24,0,0,0,0,0,0,0,1,0],50,.05]]){
 let fixed=0,gone=0;
 for(let seed=4001;seed<=4032;seed++){
  const r=run(turns,seed,30,noise,pop).at(-1);
  fixed+=+(r.n===25);gone+=+(r.n===0);
  out.push([key,turns,noise,seed,r.g,r.n].join(','));
 }
 console.log({key,turns,noise,fixed,gone,mixed:32-fixed-gone});
}
fs.writeFileSync(path.join(__dirname,'population.csv'),out.join('\n')+'\n');
