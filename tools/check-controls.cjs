// PC input and save regression tests. Use the public input path whenever possible.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Game}=require('../assets/scripts/Game.ts')

const {fresh,keysPC,defaultBar,migrate,heroes}=require('../assets/scripts/Content.ts')
let raw=null
const noop=()=>{},boot=()=>new Game({getItem:()=>raw,setItem:(_,v)=>raw=v},noop,noop)
const tap=(g,k)=>{g.key(k,true);g.key(k,false)}
const advance=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/120)}
const standard=[0,1,2,3,4,-1,-1,-1,-1,-1,-1],letters=[...'QWERTYASDFG']
assert.deepEqual(keysPC,letters);assert.deepEqual(defaultBar(),standard)
const old=fresh();delete old.bars;old.gold=420
assert.deepEqual(migrate(old).bars[0],standard)
old.bars=[[0,0,1,2,3,-1,-1,-1,-1,-1,-1]]
assert.deepEqual(migrate(old).bars[0],standard)
raw=JSON.stringify(old)
for(const [n,letter] of letters.entries()){
 const g=boot()
 assert.equal(g.save.gold,420)
 tap(g,'KeyH')
 const bar=g.save.bars[0]
 assert.deepEqual(bar,standard)
 g.pointer('move',1,499,163)
 tap(g,'Key'+letter)
 assert.equal(bar[n],0)
 assert.deepEqual(bar.filter(x=>x>=0).sort(),[0,1,2,3,4])
 assert.deepEqual(g.save.bars[4],standard)
 g.persist()
 const r=boot()
 assert.deepEqual(r.save.bars[0],bar)
 tap(r,'KeyG')
 const b=r.battle
 tap(r,'Key'+letter)
 assert.equal(b.cool[0],1.25,letter)
 assert.equal(b.lastPose,'skill1')
 assert(!r.save.auto)
 g.act('resetBar');assert.deepEqual(g.save.bars[0],standard)
}
console.log('All 11 keys accept reassignment, swap without duplicates, persist per class and cast the expected skill')
for(const platform of [false,true]){
 const g=boot();g.save.platform=platform;g.play()
 const b=g.battle
 for(const code of ['KeyY','KeyA','KeyS','KeyD','KeyF','KeyG','KeyJ','KeyK','KeyL','Digit1','ShiftLeft','ShiftRight']){
  const before=[b.x,b.lane,b.y,b.inv,b.attack,g.save.auto,b.diving,b.labelTime]
  g.key(code,true)
  assert(!g.keys.left&&!g.keys.right&&!g.keys.up&&!g.keys.down&&!g.keys.jump&&!g.keys.atk)
  assert.deepEqual([b.x,b.lane,b.y,b.inv,b.attack,g.save.auto,b.diving,b.labelTime],before,code)
  assert(!b.cool.some(Boolean))
  g.key(code,false)
 }
 assert(!('dash' in b)&&!('dodgeReward' in b))
 const hold=(code,n)=>{g.key(code,true);advance(g,n);g.key(code,false)}
 const x=b.x,y=b.lane
 hold('ArrowUp',20);assert.equal(b.jumps,0)
 if(!platform)assert(b.lane<y)
 hold('ArrowDown',36);if(!platform)assert(b.lane>y)
 hold('ArrowRight',24);assert(b.x>x)
 hold('ArrowLeft',44);assert(b.x<x)
 g.key('KeyC',true);advance(g,8);assert.equal(b.jumps,1)
 g.key('Space',true);g.key('KeyC',false);assert(g.keys.jump)
 g.key('Space',false);assert(!g.keys.jump)
 advance(g,122);assert.equal(b.jumps,0)
 tap(g,'Space');advance(g,5);assert.equal(b.jumps,1)
 hold('KeyX',100);assert.equal(b.lastPose,'attack');assert(b.poseStart>1.8)
 tap(g,'KeyO');assert(g.save.auto)
 tap(g,'KeyO');assert(!g.save.auto)
}
const g=boot();const w=g.world,x=w.x,y=w.y
g.key('KeyD',true);advance(g,30);g.key('KeyD',false)
assert.equal(w.x,x);assert.equal(w.y,y)
tap(g,'KeyC');advance(g,4);assert.equal(g.screen,'road');assert(w.height>0)
tap(g,'KeyJ');assert.equal(g.screen,'relic')
console.log('Directional movement, X held attack, C / Space, no dodge, no actions on empty keys and town shortcuts OK')

