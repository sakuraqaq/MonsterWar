const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict')
require.extensions['.ts']=(m,file)=>m._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,file)
const root='../assets/scripts/'
const {lionFrames}=require(root+'LionFrames.ts'),{beats,lion,lionPose}=require(root+'Lion.ts')
const {art}=require(root+'Content.ts'),{Paint}=require(root+'Paint.ts')
const {Game}=require(root+'Game.ts')
const noop=()=>{},images={},gain=()=>({addColorStop:noop})
const ctx=new Proxy({globalAlpha:1,createLinearGradient:gain,createRadialGradient:gain,drawImage(t,...args){
 assert(t.name.startsWith('lion'));assert(args.every(Number.isFinite))
 const [x,y,w,h,,,dw,dh]=args
 assert(x>0&&y>0&&x+w<t.width&&y+h<t.height)
 assert(Math.abs(w*dh-h*dw)<.001,'nonuniform scale')
 draws++
}}, {get:(o,k)=>o[k]??noop})
const keys=Object.keys(beats),actions=['idle','run','jump','attack','attack','attack','skill1','skill2','skill3','skill4','skill5']
assert.equal(keys.length,11);assert.deepEqual(Object.keys(lionFrames),keys)
for(const [key,{page,frames}] of Object.entries(lionFrames)){
 assert(art.includes(page))
 const png=fs.readFileSync(__dirname+'/../assets/resources/'+page+'.png')
 images[page]={name:page,width:png.readUInt32BE(16),height:png.readUInt32BE(20)}
 assert.equal(png[25],6);assert.equal(frames.length,6)
 assert(beats[key].every(([t,f,src],i)=>t>=0&&t<1&&(!i||beats[key][i-1][0]<t)&&lionFrames[src||key].frames[f-1]))
}
const spread=xs=>Math.max(...xs)-Math.min(...xs)
const tips=lionFrames.run.frames
assert(spread(tips.map(f=>f[9]))<2 && spread(tips.map(f=>f[10]))<6,'unstable sword tip in the run loop')
const arc=require(root+'Arcana.ts')
arc.stamp=noop;arc.spellCast=noop
require(root+'Skeleton.ts').solve=()=>{throw Error('Unexpected use of character skeleton')}
require(root+'Puppet.ts').puppet=()=>{throw Error('Unexpected drawing of separated limbs')}
const game=new Game({getItem:()=>null,setItem:noop},noop,noop)
game.save.hero=2
const paint=new Paint(ctx,game,images),seen=new Set()
let draws=0
for(let i=0;i<keys.length;i++)for(let n=0;n<121;n++){
 const phase=n/120,st={action:actions[i],phase,time:phase*2.4,variant:[1,2,0][i-3]}
 const a=lionPose(st)
 assert.equal(a.clip,keys[i]);seen.add(a.cell)
 const before=draws
 lion(ctx,images,st);assert.equal(draws,before+1)
 const battle={save:game.save,ground:-1,x:400,y:440,face:n%2?-1:1,time:phase*2.4,poseStart:0,poseDuration:2.4,bladePose:st.variant,lastPose:st.action,vy:100,stride:1,hurt:0,run:.6}
 paint.hero(battle);assert.equal(draws,before+2)
}
assert.equal(seen.size,66)
console.log('66 complete cels, 11 actions, '+draws+' single-image draws with rig disabled. Running tip spread',spread(tips.map(f=>f[9])).toFixed(2),spread(tips.map(f=>f[10])).toFixed(2))
