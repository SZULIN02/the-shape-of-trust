// All money in this module is stored as integer quarter-coins.
// Decide both moves before updating either side. No outcome is sampled from a title.
const Shape=(()=>{
 const levels=[0,1,2,3,4];
 function check(x){if(!levels.includes(x))throw RangeError('invalid stake');return x}
 function net(x,y,m=3){return [m*y-x,m*x-y]}
 function duel(n,decide,m=3){
  const rows=[],score=[0,0];
  for(let t=0;t<n;t++){
   const a=decide(t,rows).map(check),p=net(...a,m);
   rows.push({a,p,sum:p.map((v,i)=>score[i]+=v)});
  }
  return rows
 }
 function probe(x,min=1){
  return [false,true].map(copy=>duel(6,(t,h)=>{
   const me=t===4?x:t===5?0:4;
   const last=t?h[t-1].a[0]:4;
   const opp=copy?([1,3].includes(t)||last<min?0:last):(t%2?0:4);
   return [me,opp]
  }))
 }
 const names={mirror:'照投者',raise:'逐步加码者',alternator:'阴阳手',full:'总投整枚',zero:'总不投',less:'少一格'};
 const rules={mirror:'从起始量开始，以后照抄对方上一手的金额。',raise:'同额且大于零，就加一格。否则跟到对方上一手的金额。',alternator:'从整枚开始，整枚与零交替。',full:'始终投整枚。',zero:'始终不投。',less:'按起始量开局，以后比对方上一手少投一格，最低为零。'};
 function amount(id,start,t,i,h){
  if(id==='full')return 4;
  if(id==='zero')return 0;
  if(id==='alternator')return t%2?0:4;
  if(!t)return start;
  const last=h[t-1].a,opp=last[1-i];
  if(id==='raise'&&opp===last[i]&&opp>0)return Math.min(4,opp+1);
  if(id==='less')return Math.max(0,opp-1);
  if(id==='mirror'||id==='raise')return opp;
  throw Error('unknown policy')
 }
 function series({ids=['mirror','mirror'],starts=[1,1],n=10,m=3,change={}}={}){
  return duel(n,(t,h)=>ids.map((id,i)=>change[t]?.[i]??amount(id,starts[i],t,i,h)),m)
 }
 // Observer last, mean, or no update after a prior disadvantage.
 // No context is taken from a simultaneous, still unobserved transaction.
 function assess(log,mode,base=2,k=2){
  if(mode==='off'||!log.length)return base;
  const r=log.at(-1);
  if(mode==='context'&&r.a<k&&r.behind)return base;
  const window=mode==='mean'?log.slice(-3):[r];
  return window.reduce((s,e)=>s+e.a,0)>=k*window.length?4:0
 }
 function witness(x,mode,base=2,k=2){
  return assess(probe(x)[0].slice(0,5).map((e,t,h)=>({a:e.a[0],behind:t>0&&h[t-1].sum[0]<h[t-1].sum[1]})),mode,base,k)
 }
 const schedule=[[[0,1],[2,3]],[[0,2],[3,1]],[[0,3],[1,2]]];
 const motifs=[[[0,1],[1,0],[2,3],[3,2]],[[0,1],[1,2],[2,3],[3,0]]];
 function group({mode='last',base=[1,4,0,2],k=2,moves=[],n=3,motif=-1}={}){
  const log=base.map(()=>[]),score=base.map(()=>0),edges=[],rounds=[];
  for(let t=0;t<n;t++){
   const pairs=schedule[t%3].map(pair=>{
    const a=pair.map((i,j)=>{
     const other=pair[1-j];
     if(motif>=0)return motifs[motif].some(([u,v])=>u===i&&v===other)?4:0;
     if(i===0&&moves[t]!=null)return check(moves[t]);
     return assess(log[other],mode,check(base[i]),k)
    });
    return {pair,a,p:net(...a)}
   });
   const before=score.slice();
   for(const {pair,a,p} of pairs)pair.forEach((i,j)=>{
    const to=pair[1-j];
    log[i].push({a:a[j],to,behind:before[i]<before[to]});
    score[i]+=p[j];if(a[j])edges.push({from:i,to,x:a[j],t})
   });
   rounds.push({pairs,total:score.slice(),edges:edges.slice()})
  }
  return {score,log,edges,rounds}
 }
 return {levels,net,probe,names,rules,series,assess,witness,group,schedule};
})();
const initArchive=()=>({x:null,pair:null,judge:null,revised:null,moves:[],game:null});
const Archive=initArchive();
