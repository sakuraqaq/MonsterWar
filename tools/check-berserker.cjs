const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const root='../assets/scripts/'
const {solve,redSword,PoseMixer}=require(root+'Skeleton.ts'),{redKeys,cleaveContact,artContact}=require(root+'Berserker.ts')
const {Battle}=require(root+'Battle.ts'),{fresh}=require(root+'Content.ts')
let maxerr=0,unsteady=0,peakY=-Infinity,maxPalm=0,when=[],count=0
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function inspect(r,st){
 count++
 const {fistL:l,fistR:h,grip:g,tip}=r
 const hypothetical={x:g.x-Math.sin(g.a)*redSword.spacing,y:g.y+Math.cos(g.a)*redSword.spacing}
 const slip=Math.max(dist(l,hypothetical),dist(h,g),Math.abs(dist(l,h)-redSword.spacing))
 maxerr=Math.max(maxerr,slip)
 assert(slip<1e-5)
 for(const s of ['L','R']){
  const h=r['fist'+s],w=r['wrist'+s],e=r['elbow'+s]
  const d=Math.abs(dist(w,e)-24.5)
  if(d>unsteady){when=[s,st.action,st.variant,st.phase];unsteady=d}
  maxPalm=Math.max(maxPalm,Math.abs(dist(h,w)-6.25),Math.abs(dist(h,e)-30.75))
 }
 peakY=Math.max(peakY,tip.y)
}
const keys=Object.keys(redKeys)
for(let [name,track] of Object.entries(redKeys)){
 const k=['crush','cross','rise'].indexOf(name)
 for(let j=1;j<track.length;j++)assert(track[j][0]>track[j-1][0])
 if(k>=0||name.startsWith('skill'))assert(track.some(a=>a[0]===(k>=0?cleaveContact:artContact)))
 for(const speed of [0,.5,1])for(let n=0;n<=120;n++){
  const p=n/120,st={action:k>=0?'attack':name,variant:k<0?undefined:k,phase:p,time:2.4*p,speed,stride:p}
  const r=solve(2,st);inspect(r,st)
  if(k>=0&&speed===0&&Math.abs(p-.4)<.001)assert(r.tip.x>130)
 }
}
const mixer=new PoseMixer()
for(let t=0;t<420;t++){
 let name=keys[Math.floor(t/19)%keys.length],k=['crush','cross','rise'].indexOf(name)
 let st={action:k>=0?'attack':name,variant:k<0?undefined:k,phase:t%19/19,time:t/60}
 inspect(mixer.mix(solve(2,st),st,2),st)
}
assert(unsteady<.00001&&maxPalm<.00001&&peakY<=0)
console.log(count,'poses. max slip',maxerr,'arm length error',unsteady,'palm err',maxPalm,'tipY',peakY,when)
for(let moving of [false,true]){
 const s=fresh();s.hero=2;s.xp[2]=200000;s.trials[2]=3;s.skills[2]=[3,3,3,3,3]
 const b=new Battle(s,20,()=>{},40)
 b.x=b.foes[0].x-156;b.foes[0].cd=Infinity
 if(moving)b.mobs=[]
 const seq=[]
 let prev=-100
 for(let j=0;j<240;j++){
   b.tick(1/120,{atk:true})
   if(b.poseStart!==prev){prev=b.poseStart;seq.push(b.bladePose)}
 }
 assert.deepEqual(seq.slice(0,4),[1,2,0,1])
 if(moving)assert.equal(b.combo,0)
 else assert(b.combo>=3)
}
console.log('Held X combo, missed attacks and 5 contact phases passed.')

// Reject incomplete packs, broken foot pivots and accidental rig calls in cel playback.
const {redAtlas,redScale,redPages}=require(root+'BerserkerAtlas.ts'),{Paint}=require(root+'Paint.ts')
const art={},sizes=redPages.map(name=>{
 const data=fs.readFileSync(require('path').join(__dirname,'../assets/resources/'+name+'.png'))
 art[name]={id:name}
 return [data.readUInt32BE(16),data.readUInt32BE(20)]
})
const arc=require(root+'Arcana.ts'),sk=require(root+'Skeleton.ts')
const spell=arc.spellCast,stamp=arc.stamp,previous=sk.solve
const nop=()=>{}
let renders=0
const ctx=new Proxy({globalAlpha:1,drawImage(tex,sx,sy,w,h,x,y,sw,sh){
 assert(tex.id.startsWith('redCel'));assert.equal(sw,w/redScale);assert.equal(sh,h/redScale)
 renders++
},createLinearGradient:()=>({addColorStop:nop})},{get:(o,k)=>o[k]??nop})
const painter=new Paint(ctx,{},art)
try{
 arc.stamp=nop;arc.spellCast=nop
 sk.solve=()=>{throw Error('Skeletal pose calculation during cel playback')}
 assert.deepEqual(Object.keys(redAtlas).sort(),Object.keys(redKeys).sort())
 for(const clip of Object.keys(redKeys)){
   const frames=redAtlas[clip]
   const v=['crush','cross','rise'].indexOf(clip),action=v<0?clip:'attack'
   frames.forEach(([page,x,y,w,h,ox,oy,gx,gy,tx,ty],j)=>{
     assert(x>0&&y>0&&x+w<sizes[page][0]&&y+h<sizes[page][1])
     assert(Math.abs(Math.hypot(gx-tx,gy-ty)-(redSword.first+redSword.blade))<.025)
     const phase=j/frames.length
     painter.redCel({action,variant:v,phase,time:phase*2.4})
   })
 }
}finally{sk.solve=previous;arc.stamp=stamp}
assert.equal(renders,364)
console.log(renders+' cel draws across '+redPages.length+' atlases without a rig, including slash paths.')
