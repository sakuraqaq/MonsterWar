// Test held and tapped attacks using the simulation and the PC keyboard path.
const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict')
require.extensions['.ts']=(m,file)=>m._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,file)
const {Battle}=require('../assets/scripts/Battle.ts')
const {Game}=require('../assets/scripts/Game.ts')
const {heroes,fresh}=require('../assets/scripts/Content.ts')
const noop=()=>{},dt=1/120
const pos=b=>[b.x,b.y,b.lane,b.cam,b.stride,b.face]
const still=(b,root)=>{
 assert.deepEqual(pos(b),root,heroes[b.save.hero].name+' slipped')
 assert.deepEqual([b.vx,b.strafe,b.run],[0,0,0])
}
function room(id){
 const s=fresh();s.auto=false;s.hero=id
 const b=new Battle(s,0,noop,0,false,false,true)
 for(const f of b.foes)f.cd=Infinity
 return b
}
for(let id=0;id<heroes.length;id++){
 for(const fast of [false,true]){
   const b=room(id)
   // Start a diagonal sprint. Miss all hits with no targets nearby.
   b.foes.length=0;b.mobs=[];b.chamber.cleared=true
   for(let i=0;i<22;i++)b.tick(dt,{right:true,down:true})
   assert(b.vx>0&&b.strafe>0)
   b.cam=40
   if(fast)b.buff=8
   const root=pos(b),seq=[]
   let start=b.poseStart
   for(let i=0;i<500&&seq.length<5;i++){
     b.tick(dt,{atk:true,left:i%2===0,right:i%2===1,down:i%2===1,up:i%2===0})
     if(b.poseStart!==start){start=b.poseStart;seq.push(b.chain)}
     still(b,root)
   }
   assert.deepEqual(seq,[1,2,0,1,2])
   assert.equal(b.combo,0)
   for(let i=0;i<160;i++){
     b.tick(dt,{right:true,up:true})
     if(!b.striking)break
     still(b,root)
   }
   assert(b.x>root[0]&&b.lane<root[2])
   for(let i=0;i<80;i++)b.tick(dt,{})
   b.press('atk');assert.equal(b.chain,1)
   while(b.attack>.1)b.tick(dt,{})
   b.press('atk');b.press('atk')
   for(let i=0;i<18;i++)b.tick(dt,{})
   assert.equal(b.chain,2)
   for(let i=0;i<100;i++)b.tick(dt,{})
   assert(!b.striking)
 }
 const g=new Game({getItem:()=>null,setItem:noop},noop,noop)
 g.party=true;g.switchDemo(id)
 const b=g.battle
 b.x=b.foes[0].x-104;b.foes[0].cd=Infinity
 g.tick(dt)
 g.key('ArrowLeft',true);g.key('KeyX',true)
 const startX=b.x,seq=[]
 let prior=-5
 for(let f=0;f<800&&seq.length<4;f++){
   g.tick(dt)
   if(prior!==b.poseStart){prior=b.poseStart;seq.push(b.chain)}
   assert.equal(b.x,startX)
 }
 assert.deepEqual(seq,[1,2,0,1])
 assert(b.combo>=3,heroes[id].name+' failed to hit')
 g.key('KeyX',false)
 for(let i=0;i<91;i++)g.tick(dt)
 assert(b.x<startX)
 g.key('ArrowLeft',false)
 b.x=b.foes[0].x-116
 g.save.auto=true
 for(let i=0;i<10;i++)g.tick(dt)
 assert(b.striking)
 const anchor=b.x
 for(let i=0;i<120;i++){
    b.tick(dt,{right:true})
    if(!b.striking)break
    assert.equal(b.x,anchor)
 }
 assert(b.x>anchor)
 g.save.auto=false
 b.press('atk')
 const p=b.x
 b.skill(0)
 assert(!b.striking)
 b.tick(dt,{left:true});assert(b.x<p)
}
console.log('12 classes: held and buffered X, misses, hits, attack speed, auto, both movement axes, facing, camera, recovery and skill cancels OK')
