// Compile the same game & renderer for a dependency-free single-file Web preview.
// Usage: node tools/offline.cjs output.html  (requires typescript)
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript')
const read=(p)=>fs.readFileSync(path.resolve(__dirname,'../assets/'+p))
const gallery=process.argv.includes('--scenery')
const sun=process.argv.includes('--sun')
const party=sun||process.argv.includes('--party')
const trial=party||process.argv.includes('--berserker')
const scenery=gallery?JSON.parse(fs.readFileSync(path.join(__dirname,'room-art.json'),'utf8')):null
const res={}
for(const f of fs.readdirSync(path.resolve(__dirname,'../assets/resources'))){
 const [k,ext]=f.split('.');if(['icons','monsters','rig0','rig1','rig2'].includes(k))continue;if(f.endsWith('.meta')||!['png','jpg','mp3'].includes(ext))continue
 if(gallery&&!Object.hasOwn(scenery,k))continue
 res[k]='data:'+({png:'image/png',jpg:'image/jpeg',mp3:'audio/mpeg'}[ext])+';base64,'+read('resources/'+f).toString('base64')
}
const modules=['Frames','Tactics','Gear','Dungeons','Rooms','Content','Viewport','Berserker','BerserkerAtlas','Tracks','Skins','Skeleton','TextureRegions','Arcana','Motion','Sorcery','Puppet','Beasts','Architecture','SunFrames','Sunlance','Battle','Foley','World','Story','Game','LionFrames','Lion','CastFrames','ComboFrames','Cast','Paint'].map(name=>{
 const src=ts.transpileModule(read('scripts/'+name+'.ts').toString(),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}})
 return '((exports)=>{'+src.outputText+'})(mod["./'+name+'"]={});'
}).join('\n')
if(gallery){
 const template=fs.readFileSync(path.join(__dirname,'scenery.html'),'utf8')
 const src=modules+'\nconst images='+JSON.stringify(res)
 fs.writeFileSync(process.argv[2],template.replace('/* BUNDLE */',()=>src))
 return
}
fs.writeFileSync(process.argv[2]||'MonsterWar.html',`<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><title>魔物战争 · ${sun?'龙骑士 · 阳光枪（按 Y 投掷）':party?'十二职业训练场（临时存档）':trial?'狂战士训练场（临时存档）':'断界远征'}  |  PC</title>
<style>
*{margin:0;box-sizing:border-box;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
html,body{width:100%;height:100%;overflow:hidden;background:#040815;color:#ffe7bd}
body{display:grid;place-items:center;font:24px serif}
canvas{position:absolute;top:0;left:0;display:block}
#wait{position:absolute;pointer-events:none}
</style><body><div id="wait">正在载入魔物战争…</div><canvas width="1280" height="720"></canvas>
<script>(()=>{'use strict';const mod={},require=k=>mod[k];
${modules}
const res=${JSON.stringify(res)}
const c=document.querySelector('canvas'),ctx=c.getContext('2d'),images={}
const {Game}=mod['./Game'],{Cues}=mod['./Foley'],{Paint}=mod['./Paint'],{art}=mod['./Content']
const cues=new Cues(),track=new Audio(res.oath);track.loop=true;track.volume=.46
cues.bank=${read('resources/foley.json').toString()}
const music=(v,volume,voices,effects)=>{
 cues.configure(v,voices,effects)
 track.volume=volume
 if(v&&volume>0){if(track.paused)track.play().catch(()=>{})}else if(!track.paused)track.pause()
}
let store;try{store=localStorage}catch{store={getItem:()=>null,setItem:()=>{throw Error()}}}
const g=new Game(${trial?'{getItem:()=>null,setItem:()=>{}}':'store'},cues.play,music),paint=new Paint(ctx,g,images)
const {redPages}=mod['./BerserkerAtlas']
let redLoading
g.loadRed=()=>redLoading??=Promise.all(redPages.map(async n=>{
 const i=new Image();i.src=res[n];await i.decode();images[n]=i
})).then(()=>{g.redReady=true}).catch(()=>{g.redFrames=false;redLoading=null;g.toast('旧版加载失败，已恢复单手巨剑')})
const {fitWindow,pointAt,webInsets,desktopPixels}=mod['./Viewport']
function layout(){
 const vv=window.visualViewport,w=Math.round(vv?.width||innerWidth),h=Math.round(vv?.height||innerHeight)
 if(w<=0||h<=0)return
 const v=fitWindow(w,h,webInsets(w,h),undefined,navigator.maxTouchPoints>0)
 const pixels=desktopPixels(w,h,devicePixelRatio)
 c.style.width=w+'px';c.style.height=h+'px'
 c.style.left=(vv?.offsetLeft||0)+'px';c.style.top=(vv?.offsetTop||0)+'px'
 if(c.width!==pixels.width)c.width=pixels.width
 if(c.height!==pixels.height)c.height=pixels.height
 if(v.portrait&&!g.view.portrait)g.blur()
 if(v.w!==g.view.w||v.h!==g.view.h||v.x!==g.view.x||v.y!==g.view.y){g.clear();g.controls.length=0}
 g.view=v
}
layout()
addEventListener('resize',layout)
addEventListener('pageshow',layout)
addEventListener('orientationchange',()=>{layout();setTimeout(layout,280);setTimeout(layout,850)})
window.visualViewport?.addEventListener('resize',layout)
window.visualViewport?.addEventListener('scroll',layout)

${process.env.GAME_QA?'window.test={g,paint,mod,cues,track};':''}
Promise.all(art.map(n=>new Promise((ok,no)=>{const i=images[n]=new Image();i.onload=ok;i.onerror=no;i.src=res[n]}))).then(async()=>{
 ${sun?'g.party=true;g.target=40;g.switchDemo(7);g.battle.announce("龙骑士   ·   Y  阳光枪      Z  慢放");':party?'g.party=true;g.target=40;g.switchDemo(location.hash==="#sun"?7:0);':trial?'g.save.hero=2;g.save.xp[2]=200000;g.save.trials[2]=3;g.save.skills[2]=[3,3,3,3,3];g.save.auto=false;g.practice(40);g.battle.foes[0].cd=Infinity;g.battle.x=g.battle.foes[0].x-156;g.battle.announce("狂战士  ·  训练靶     [ / ] 换对手");':''}
 document.getElementById('wait').remove()
 let t=performance.now()
 function frame(now){
  if(g.view.portrait&&g.screen==='fight')g.blur()
  g.tick(Math.max(0,Math.min(.1,(now-t)/1000)));t=now;paint.draw()
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
 for(const [event,type] of [['pointerdown','down'],['pointerup','up'],['pointercancel','up'],['pointermove','move']]){
  c.addEventListener(event,e=>{
   if(g.view.portrait)return
   if(type==='down')c.setPointerCapture(e.pointerId)
   const r=c.getBoundingClientRect(),{x,y}=pointAt(g.view,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
   e.preventDefault();g.pointer(type,e.pointerId,x,y)
   c.style.cursor=g.hit(x,y)?'pointer':'default'
  })
 }
 addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();g.key(e.code||e.key,true,e.repeat)})
 addEventListener('keyup',e=>g.key(e.code||e.key,false))
 addEventListener('blur',()=>g.blur())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)g.blur()})
 c.addEventListener('contextmenu',e=>e.preventDefault())
}).catch(()=>{document.getElementById('wait').textContent='资源载入失败，请重新打开完整文件'})
})();</script></body></html>`)
