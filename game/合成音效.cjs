// Standalone synthesized sound effects and generator. CC0 1.0 Universal.
// https://creativecommons.org/publicdomain/zero/1.0/  No recorded samples or external libraries.
const fs=require('fs'),path=require('path'),rate=32000,tau=2*Math.PI;
const dir=path.join(__dirname,'assets','sounds');
fs.mkdirSync(dir,{recursive:true});
let seed;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
function wav(id,duration,volume,score){
 seed=129643;
 const main=new Float64Array(Math.ceil(rate*duration));
 const draw=(t0,len,fn)=>{
  let at=Math.round(t0*rate),n=Math.min(main.length-at,Math.round(len*rate));
  for(let i=0;i<n;i++)main[at+i]+=fn(i/rate,i/n)*Math.min(1,i/15,(n-i)/100);
 };
 const bell=(t,hz,len,gain,ratios=[1,2.69,4.39])=>{
  ratios.forEach((r,j)=>draw(t,len,(s,u)=>gain*[1,.36,.18,.08][j]*Math.exp(-u*(5+3*j))*Math.sin(tau*hz*r*s)));
 };
 const rub=(at,len,gain,k=.18)=>{
  let x=0,y=0;
  draw(at,len,(s,u)=>{x+=k*(noise()-x);y+=.06*(x-y);return (x-y)*Math.sin(Math.PI*u)**1.3*gain});
 };
 const swoop=(t,a,b,len,gain)=>draw(t,len,(s,u)=>gain*Math.sin(Math.PI*u)**.85*Math.sin(tau*s*(a+.5*(b-a)*u)));
 score({draw,bell,rub,swoop});
 const mix=main.map((v,i)=>v+.12*(main[i-677]||0)+.05*(main[i-1213]||0));
 const peak=mix.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
 if(!peak||!isFinite(peak))throw Error(id);
 const bytes=Buffer.alloc(44+2*mix.length);
 bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);
 bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);
 bytes.writeUInt32LE(rate,24);bytes.writeUInt32LE(rate*2,28);bytes.writeUInt16LE(2,32);
 bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(bytes.length-44,40);
 mix.forEach((x,i)=>bytes.writeInt16LE(Math.round(32767*volume*x/peak),44+i*2));
 fs.writeFileSync(path.join(dir,id+'.wav'),bytes);
}
[330,494,392].forEach((f,i)=>wav('button'+(i+1),.16,.24,({bell,rub,swoop})=>{
 rub(0,.011,.75,.85);swoop(0,f*1.34,f*.92,.024,.6);bell(.006,f,.14,.65,[1,1.99,3.75]);
}));
wav('coin_insert',.32,.82,({bell,rub,swoop})=>{
 bell(0,1190,.12,.62);rub(.002,.028,.87,.93);swoop(.016,530,180,.063,.32);
 bell(.072,885,.227,.8);bell(.094,1782,.20,.18);rub(.074,.013,1,.8);
});
wav('coin_get',.28,.9,({bell,rub})=>{
 bell(0,1318.5,.185,.75,[1,2.03,3.6]);bell(.027,1975.5,.24,.58,[1,2,3.11]);rub(0,.012,.41,.8)
});
wav('bonk',.22,.45,({bell,swoop})=>{swoop(0,259,86,.091,.8);bell(.009,152,.189,.5)});
wav('thump',.22,.36,({rub,swoop})=>{rub(0,.063,.94,.42);swoop(0,137,47,.16,.59)});
wav('squeak',.18,.26,({swoop})=>{swoop(0,570,1090,.064,.65);swoop(.052,1040,646,.114,.45)});
wav('whoosh',.28,.17,({rub})=>{rub(0,.27,1);rub(.08,.16,.38,.38)});
for(const side of ['in','out'])wav('scratch_'+side,.39,.155,({rub})=>{
 for(let n=0;n<5;n++)rub(.057*n,.117,n%2?.68:1,side==='in'?.25+.09*n:.65-.09*n);
});
wav('machine_start',.83,.32,({rub,bell,swoop})=>{
 swoop(.004,75,156,.57,.15);rub(.03,.58,.41);
 for(let j=0;j<10;j++){let t=.034*j+.0032*j*j;bell(t,242+j*12,.059,.33);rub(t,.02,.4,.63)}
 bell(.591,494,.183,.34);bell(.63,659,.195,.32)
});
wav('evil_laugh',.53,.26,({swoop})=>{
 for(let i=0;i<3;i++){const a=.156*i,h=370-i*49;swoop(a,h,h*.62,.135,.67);swoop(a,2*h,1.24*h,.11,.29)}
});
