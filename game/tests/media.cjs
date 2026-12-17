const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
process.chdir(path.join(__dirname,'..'));
const html=fs.readFileSync('离线即玩.html','utf8');
const rows=JSON.parse(fs.readFileSync('素材校验清单.json','utf8'));
const ext={};
for(const {file,sha256} of rows){
 const b=fs.readFileSync(file),e=path.extname(file);
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),sha256,file);
 ext[e]=(ext[e]||0)+1;
 if(e==='.json')assert.ok(html.includes(JSON.stringify(JSON.parse(b.toString().replace(/^\uFEFF/,'')))),file);
 else assert.ok(html.includes('base64,'+b.toString('base64')),file);
 if(e==='.wav'){assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.length,b.readUInt32LE(40)+44)}
}
assert.deepEqual(ext,{'.ttf':1,'.png':26,'.json':8,'.wav':13,'.mp3':1});
for(const file of ['THIRD-PARTY-NOTICES.txt','Nicky-Case-CC0.txt','Apache-2.0.txt','css/kuai-OFL.txt','素材与许可.md'])
 assert.ok(html.includes(fs.readFileSync(file,'utf8')),file);
assert.ok(!/FuturaHandwritten|assets\/conclusion\/truce\.jpg|Rally\.js|assets\/sounds\/(?!bg_music)[a-z_0-9]+\.mp3/.test(html));
assert.equal(html.split('data:audio/mpeg;base64,').length-1,1);
assert.equal(html.split('data:font/ttf;base64,').length-1,1);
assert.equal((html.match(/"assets\/sounds\/[^"]+\.wav":"data:audio\/wav;base64,/g)||[]).length,13);
console.log('Verified',rows.length,'assets and 5 embedded notices',ext);
