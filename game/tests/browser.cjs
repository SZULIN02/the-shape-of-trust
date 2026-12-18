const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
process.chdir(path.join(__dirname,'..'));fs.mkdirSync('qa',{recursive:true});
(async()=>{
let browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-gpu']});
try{
const page=await browser.newPage({viewport:{width:process.argv.includes('fast')?1180:679,height:721}}),errors=[];
page.on('pageerror',e=>{console.error(e.stack.slice(0,700));errors.push(e.message)});
page.on('console',e=>{if(e.type()==='error'||e.type()==='warning')console.error(e.text().slice(0,240))});
await page.goto(require('url').pathToFileURL(path.resolve((process.argv[2]==='fast'?null:process.argv[2])||''+(process.argv.includes('entry')?'index.html':'离线即玩.html'))).href);
if(process.argv.includes('entry'))await page.waitForURL(url=>decodeURI(url.pathname).endsWith('离线即玩.html'));
page.setDefaultTimeout(60000);
const wait=n=>page.waitForTimeout(n),shot=async id=>{await wait(420);await page.screenshot({path:'qa/seven32-'+id+'.png'})};
await page.waitForFunction(()=>window.slideshow?.objects.loading_button?.active);
await shot('cover');
await page.locator('.button #hitbox').first().click();await shot('first');
const ev=script=>page.evaluate(script);
console.log(await ev('document.body.innerText.slice(0,210)'));
const click=async t=>{await page.locator('.button #hitbox[aria-label="'+t+'"]').click();await wait(125)};

await ev('Story.speed=3');
page.setDefaultTimeout(21000);
const p=async(...labels)=>{for(const l of labels){console.log(l);await click(l);if(await page.getByText("看完这局 →",{exact:true}).count())await page.getByText("看完这局 →",{exact:true}).first().click();await page.waitForFunction(()=>!Stage.running&&!Scratcher.isTransitioning)}};
const tap=async label=>{await page.getByText(label,{exact:true}).first().click();await wait(280);await page.waitForFunction(()=>!Stage.running&&!Scratcher.isTransitioning)};
assert.equal(await page.locator('#select .dot').count(),7);
const jump=async i=>{await page.locator('#select .dot').nth(i).click();await wait(600);await page.waitForFunction(()=>!Scratcher.isTransitioning)};
const checkTripIntro=async()=>{
 const start=page.getByRole('button',{name:'让他们试试 →',exact:true});
 await start.waitFor({state:'visible'});
 await wait(1300);
 assert.equal(await ev('Stage.running'),false);
 assert.deepEqual(await page.locator('.tag strong').allTextContents(),['0','0']);
 assert.equal(await start.isVisible(),true);
 await click('让他们试试 →');
 await page.getByRole('button',{name:'后来呢？',exact:true}).waitFor({state:'visible'});
 assert.deepEqual(await page.locator('.tag strong').allTextContents(),['7','3']);
 assert.equal(await ev('Stage.running'),false);
};
try{
await jump(3);await checkTripIntro();
await jump(6);await wait(3900);await shot('art');assert.equal(await page.locator('.thread32 path').count(),128);assert.equal(await page.locator('.thread32~canvas').count(),64);await p('研究与署名');await shot('paper');await tap('学习算法 · 公式与反例');await p('返回');await p('素材与许可','回到结尾','自由沙箱');
await page.getByText(/更多角色/).first().click();await wait(250);await tap('学习算法');await shot('card');
await p('公式与反例');await shot('formula');await p('改成亏三枚');await shot('loss');assert.ok(await ev("document.body.innerText.includes('第四手　停')"));
await p('试个反例');await shot('trap');await p('第五手多给');await shot('rescue');assert.ok(await ev("document.body.innerText.includes('得 93 分')"));
await p('撤回这一枚','换群对手');await shot('compare');await p('看轮盘结果');await shot('population');await p('返回');
await tap('回给率怎么算？');await shot('rate');await p('看下一笔','看下一笔');await shot('third');await p('判断顺序','看看实例','回到轮盘');
await tap('学习实验');await tap('复读机按错');await p('回到关键一手','回到轮盘');
if(!process.argv.includes('fast')){
await jump(0);await p('帮它投进去','再投一枚','它还会给','打完十手 →','揭开帽子 →','换复读机试试 →','第 11 手','改改它的办法 →','试一试 →','就用这个 →');await checkTripIntro();await p('后来呢？','让复读鸭来 →','后来呢？','再看两份记录 →','看红帽的试稿 →','看不出来');
await page.locator('.pairTrack .track').first().locator('.mark').nth(4).click();await p('这次我投进去 →','会不一样','看看他们是谁 →','走进人群 →');
await page.locator('.hits').first().click();await wait(160);
}
await page.locator('.button #hitbox').nth(1).click();await page.waitForFunction(()=>World.t.STAGE===0&&World.last);assert.equal(await ev('World.last.games.length'),300);await shot('league');await tap('本届记录');await p('本届关系图');await wait(1800);await shot('map');await p('回到沙箱');
if(!process.argv.includes('fast')){await tap('再看最后一枚币 →');await page.waitForFunction(()=>!Stage.running);await p('看结尾 →')}
else await tap('看结尾 →');
await p('再玩一次');assert.equal(await ev("slideshow.currentSlide.id"),'start');

await jump(5);await ev("Story.rule=[4,2];World.restart({...World.classic(),pop:[6,2,2,2,2,2,0,0,5,1,3],turns:31,seed:135})");
await page.locator('.button #hitbox').nth(1).click();
await page.waitForFunction(()=>World.t.STAGE===0&&World.last);
assert.equal(await ev("World.t.agents.find(a=>a.strategyName==='adaptive').logic instanceof Logic_adaptive"),true);
assert.equal(await ev('World.last.coop'),38.8);
assert.equal(await ev("World.last.rows.find(r=>r.id==='adaptive').score"),1053);
const games=await ev("World.last.games.filter(g=>g.ids.includes('adaptive'))");
assert.equal(games.length,24);
const {names,model}=require('./verifyLearner.cjs');
let checked=0;const triggered={};
for(const g of games){
 const side=g.ids.indexOf('adaptive'),x=[],y=[],decisions=[];
 for(const e of g.turns){
  const prediction=model(x,y,decisions),why=names[prediction.rule];
  assert.equal(e.plan[side]==='COOPERATE',prediction.give);
  assert.equal(e.trip[side],e.plan[side]!==e.moves[side]);
  assert.equal(e.memory[side].split('　')[0],why);
  decisions.push(prediction);x.push(+(e.moves[side]==='COOPERATE'));y.push(+(e.moves[1-side]==='COOPERATE'));
  triggered[why]=(triggered[why]||0)+1;checked++;
 }
}
console.log({checked,triggered});assert.equal(checked,744);
const before=await ev('JSON.stringify([World.snapshot(),World.last,World.generation])');
await ev("World.explain('adaptive',21)");await shot('seat');
await p('公式与反例','试个反例','第五手多给','返回','回到轮盘');
assert.equal(await ev('JSON.stringify([World.snapshot(),World.last,World.generation])'),before);
assert.deepEqual(errors,[]);console.log('OK')
}catch(e){console.log(await ev('document.body.innerText.slice(0,390)'));await shot("error");throw e}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});