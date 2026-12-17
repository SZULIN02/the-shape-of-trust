process.chdir(__dirname);
const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),path=require('path');
const root='..',html=fs.readFileSync(path.join(root,'离线即玩.html'),'utf8');
const c={console,subscribe(){},publish(){},assert};c.window=c;vm.createContext(c);
for(const f of ['PD','Rules']){
 const s=fs.readFileSync(path.join(root,'js/sims',f+'.js'),'utf8');
 assert.ok(html.includes(s));vm.runInContext(s,c);
}
vm.runInContext(`
let count=0;
for(let m=1;m<=6;m++)for(let k=1;k<=m;k++)for(let len=0;len<=6;len++)for(let mask=0;mask<1<<len;mask++){
 const h=Array.from({length:len},(_,i)=>mask&(1<<i)?D:C);
 const p=new Logic_mine([m,k]),peer=m===1?new Logic_tft():m===2&&k===2?new Logic_tf2t():null;
 for(const x of h){p.remember(p.play(),x);if(peer)peer.remember(peer.play(),x)}
 assert.equal(p.play(),h.slice(-m).filter(x=>x===D).length>=k?D:C);
 if(peer)assert.equal(p.play(),peer.play());count++;
}
console.log(count,'histories');
for(const [id,expected] of [['tf2t',['5:25','7:27','50:250']],['tft',['9:13','12:12','99:103']]]){
 [10,11,100].forEach((n,i)=>assert.equal(match(id,'alternator',n).score.join(':'),expected[i]))
}
for(const [id,expected] of [['tf2t','18:18'],['tft','12:12']]){
 const g=match(id,'tft',10,{slips:[[3],[]]});assert.equal(g.score.join(':'),expected);assert.ok(g.turns[2].trip[0]);assert.equal(repaired(g),id==='tft'?0:5)
}
const [x,y]=twoStories([3,2]),[a,b]=twoStories([3,2],{5:C});
assert.deepEqual(x.turns.map(e=>e.moves),y.turns.map(e=>e.moves));
assert.deepEqual([x,y,a,b].map(g=>g.score.join(':')),['8:16','8:16','7:19','14:22']);
assert.equal(a.turns.findIndex((e,j)=>e.moves[1]!==b.turns[j].moves[1]),5);
assert.equal(match('adaptive','all_c',16,{legacy:true}).turns[12].moves[0],D);
PD.PAYOFFS.T=1;assert.equal(match('adaptive','all_c',16,{legacy:true}).turns[12].moves[0],C);PD.PAYOFFS.T=3;
assert.equal(match('adaptive','all_d',10).score.join(':'),'-1:3');
assert.equal(match('adaptive','alternator',10).score.join(':'),'12:4');
assert.equal(match('adaptive','tft',10,{slips:[[3],[]]}).score.join(':'),'18:18');
assert.equal(match('adaptive','tft',10).score.join(':'),'20:20');
const quiet=match('adaptive','tft',10,{slips:[[],[3]]});
assert.equal(quiet.turns[3].plan[0],C);
assert.equal(match('adaptive','all_d',10).turns[1].plan[0],D);
PD.PAYOFFS.S=-5;
assert.equal(match('adaptive','tft',10,{slips:[[],[3]]}).turns[3].plan[0],D);
PD.PAYOFFS.S=-1;
assert.equal(match('adaptive','tft',10,{override:[{}, {1:C,2:D,3:C,4:D,5:C,6:C}]}).turns[6].plan[0],C);
for(const i of Object.keys(PEEP_METADATA))for(const j of Object.keys(PEEP_METADATA)){
 let g=match(i,j,50,{noise:.05,key:[135,1,2,3]});
 assert.deepEqual(g,match(i,j,50,{noise:.05,key:[135,1,2,3]}));
 assert.deepEqual(g.score,g.turns[49].total);assert.deepEqual(g.score,mirror(mirror(g)).score);
}
console.log('121 pairings, replay, short games, mistaken moves, intervention & payoff tests passed');
`,c);
