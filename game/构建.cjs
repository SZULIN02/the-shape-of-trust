const fs=require('fs'),path=require('path'); const root=path.resolve(process.argv[2]||__dirname);
const mime={'.png':'image/png','.jpg':'image/jpeg','.gif':'image/gif','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.ttf':'font/ttf','.woff':'font/woff'};
function data(file){return 'data:'+(mime[path.extname(file)]||'application/octet-stream')+';base64,'+fs.readFileSync(file).toString('base64');}
function refs(s,dir){return s.replace(/url\(['"]?([^)'"\s]+)['"]?\)/g,(all,p)=>{const f=path.resolve(dir,p);return fs.existsSync(f)?'url("'+data(f)+'")':all;});}
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
html=html.replace('<head>','<head><meta id="packed32">');
html=html.replace(/<link rel="stylesheet" href="([^"?]+)[^"]*">/g,(_,p)=>'<style>'+refs(fs.readFileSync(path.join(root,p),'utf8'),path.dirname(path.join(root,p)))+'</style>');
html=html.replace(/<script src="([^"?]+)[^"]*"><\/script>/g,(_,p)=>'<script>'+fs.readFileSync(path.join(root,p),'utf8').replace(/<\/script/gi,'<\\/script')+'</script>');
const assets={};function walk(dir){if(!fs.existsSync(dir))return;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(mime[path.extname(f)]||f.endsWith('.json')){const rel=path.relative(root,f).replaceAll('\\','/');assets[rel]=f.endsWith('.json')?JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')):data(f);}}}walk(path.join(root,'assets'));walk(path.join(root,'sprites'));
html=html.replace('href="favicon.png"','href="'+data(path.join(root,'favicon.png'))+'"');
const words=fs.readFileSync(path.join(root,'words.html'),'utf8').replace(/src="([^"]+)"/g,(all,src)=>assets[src]?'src="'+assets[src]+'"':all);
const shim=`
var OFFLINE_ASSETS=${JSON.stringify(assets)};
var OfflineOriginalImageBox=ImageBox;ImageBox=function(config){var mapped=Object.assign({},config,{src:OFFLINE_ASSETS[config.src]||config.src});OfflineOriginalImageBox.call(this,mapped);};
Words.convert=function(){var d=document.createElement('div');d.innerHTML=${JSON.stringify(words)};Words.text={};d.querySelectorAll('p').forEach(function(p){Words.text[p.id]=p.innerHTML;});return Q.resolve(Words.text);};
Loader.loadAssets=function(manifest,complete,progress){var keys=Object.keys(manifest),done=0;var pending=keys.map(function(key){var src=manifest[key];return new Promise(function(resolve){if(src.endsWith('.mp3')||src.endsWith('.wav')){Loader.sounds[key]=new Howl({src:[OFFLINE_ASSETS[src]],onload:resolve,onloaderror:resolve});return;}var json=src.endsWith('.json')?OFFLINE_ASSETS[src]:null;var image=json?src.slice(0,src.lastIndexOf('/')+1)+json.meta.image:src;var img=new Image();img.onload=function(){var base=new PIXI.BaseTexture(img);if(json){var sheet=new PIXI.Spritesheet(base,json);sheet.parse(function(){PIXI.loader.resources[key]={textures:sheet.textures,data:json};resolve();});}else{PIXI.loader.resources[key]={texture:new PIXI.Texture(base)};resolve();}};img.onerror=resolve;img.src=OFFLINE_ASSETS[image];}).then(function(){done++;if(progress)progress(done/keys.length);});});var deferred=Q.defer();Promise.all(pending).then(function(){if(complete)complete();deferred.resolve();});return deferred.promise;};
window.addEventListener('error',function(e){var d=document.getElementById('preloader');if(d)d.textContent='运行错误：'+e.message;});
`;
html+='<script>'+shim.replace(/<\/script/gi,'<\\/script')+'</script>';
// DOM 创建的投币机、硬币和样式中的本地素材也内嵌。
// 保留 manifest 和素材索引的路径键名；只有 loader 将路径解析为 data URL。
html+='<script type="text/plain" id="Kuai-license">'+fs.readFileSync(path.join(root,'css/kuai-OFL.txt'),'utf8')+'</script>';
for(const doc of ['THIRD-PARTY-NOTICES.txt','Apache-2.0.txt','Nicky-Case-CC0.txt','素材与许可.md']){
 html+='<script type="text/plain" data-notice="'+doc+'">'+fs.readFileSync(path.join(root,doc),'utf8')+'</script>';
}
fs.writeFileSync(path.join(root,'离线即玩.html'),html);
console.log('已生成离线即玩.html');


