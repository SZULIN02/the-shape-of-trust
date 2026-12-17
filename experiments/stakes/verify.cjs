// Run in Node, using the same sources as the browser.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'..'),cc={console,assert,chapter(){},publish(){},subscribe(){}};cc.window=cc;
vm.createContext(cc);
for(const file of ['../../game/js/sims/PD.js','../../game/js/sims/Rules.js','Shape.js'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,file),'utf8'),cc);
vm.runInContext(`
for(const a of [0,4])for(const b of [0,4]){
 assert.deepEqual(Shape.net(a,b).map(v=>v/4),PD.getPayoffs(a?C:D,b?C:D))
}
for(const x of Shape.levels)for(const k of [1,2]){
 const [a,b]=Shape.probe(x,k);
 assert.deepEqual(a.slice(0,5),b.slice(0,5));
 assert.deepEqual(a[3].sum,[8,40]);
 assert.deepEqual(a[5].a,[0,0]);assert.deepEqual(b[5].a,[0,x>=k?x:0]);
 assert.equal(Shape.witness(x,'last'),x>=2?4:0);
 assert.equal(Shape.witness(x,'context'),x>=2?4:2);
 assert.equal(Shape.witness(x,'mean'),4)
}
assert.deepEqual(Shape.series({n:100}).at(-1).sum,[200,200]);
assert.deepEqual(Shape.series({starts:[4,4],n:100}).at(-1).sum,[800,800]);
assert.deepEqual(Shape.series({ids:['raise','raise'],n:4}).map(e=>e.a),[[1,1],[2,2],[3,3],[4,4]]);
assert.deepEqual(Shape.series({change:{1:[2]},n:5}).map(e=>e.a),[[1,1],[2,1],[1,2],[2,1],[1,2]]);
let pairs=0;
for(const a in Shape.names)for(const b in Shape.names)
 for(const x of Shape.levels)for(const y of Shape.levels)for(const m of [2,3,4,5]){
  const g=Shape.series({ids:[a,b],starts:[x,y],n:100,m});
  let total=0;
  for(const e of g){
   total+=(m-1)*(e.a[0]+e.a[1]);assert.equal(e.sum[0]+e.sum[1],total)
  }
  pairs++
 }
for(const motif of [0,1]){
 const r=Shape.group({motif});
 assert.deepEqual(r.score,[8,8,8,8]);assert.equal(r.edges.length,4);
 assert.ok(r.edges.every(e=>r.edges.some(v=>v.to===e.from&&v.from===e.to)===(motif===0)))
}
let boards=0;
for(const mode of ['last','mean','context','off'])for(const k of [1,2,3,4])
 for(let i=0;i<625;i++){
  const base=[0,1,2,3].map(j=>Math.floor(i/5**j)%5);
  const g=Shape.group({mode,k,base,n:12});
  for(const [j,l] of g.log.entries()){
   assert.equal(l[0].a,base[j]);
   assert.equal(new Set(l.slice(0,3).map(e=>e.to)).size,3);
   assert.equal(g.score[j],l.reduce((p,r,t)=>p+3*g.log[r.to][t].a-r.a,0));
   for(let t=1;t<l.length;t++){
    const record=g.log[l[t].to].slice(0,t);
    assert.equal(l[t].a,Shape.assess(record,mode,base[j],k))
   }
  }
  assert.equal(g.score.reduce((a,b)=>a+b),2*g.edges.reduce((a,e)=>a+e.x,0));boards++
 }
for(let i=0;i<125;i++){
 const moves=[i%5,Math.floor(i/5)%5,Math.floor(i/25)];
 for(const mode of ['last','off']){
  const g=Shape.group({mode,moves});
  assert.deepEqual(g.log[0].map(e=>e.a),moves);
  if(mode==='last')for(const t of [1,2])assert.equal(g.rounds[t].pairs[0].a[1],moves[t-1]>=2?4:0)
 }
}
console.log('PASS',pairs,'100-turn settings;',boards,'12-round boards; 125 player paths x 2; all stakes and endpoints')
`,cc)
