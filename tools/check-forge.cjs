// Run 'node tools/check-forge.cjs' with TypeScript installed. No DOM or Cocos runtime required.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {fresh,stats,migrate,range,supplies,pathSupplies,sourceEnemy}=require('../assets/scripts/Content.ts')
const {ladder}=require('../assets/scripts/Dungeons.ts')
const {Game}=require('../assets/scripts/Game.ts')
const {Battle}=require('../assets/scripts/Battle.ts')
const {validItem,owner,receive,enhance,gearPower,readGear,codeFor,recipe,enhancement,equip,materialDrop,chances}=require('../assets/scripts/Gear.ts')
assert.deepEqual(chances,[100,100,100,70,60,50,40,30,20,10,5,4.5,4,3.5,3,2.5,2,1.5,1.2,1])
const items=range(1250).filter(validItem)
assert.equal(items.length,351)
for(const id of items){
 const s=fresh(),g=s.gear
 s.hero=owner(id)===12?1:owner(id)
 s.trials[s.hero]=3
 assert.equal(enhance(s,id,60),'unavailable')
 receive(g,id);equip(s,id,60)
 assert.equal(enhance(s,id,60),'gold')
 s.gold=100000
 assert.equal(enhance(s,id,60),'materials')
 assert.equal(s.gold,100000)
 g.materials.fill(10000)
 for(let n=1;n<=20;n++){
  const {rate,goal,rank,gold,kind,amount,cores}=recipe(g,id)
  assert.equal(rate,chances[n-1]);assert.equal(goal,n);assert.equal(rank,n-1)
  assert.equal(cores>0,n>=7)
  if(cores){
   const count=g.materials[4],bal=s.gold
   g.materials[4]=cores-1
   assert.equal(enhance(s,id,60),'materials');assert.equal(s.gold,bal)
   g.materials[4]=count
  }
  const attempt=(roll,expected)=>{
   const bal=s.gold,stock=g.materials.slice(),prev=gearPower(s,60)
   assert.equal(enhance(s,id,60,()=>roll),expected)
   assert.equal(s.gold,bal-gold)
   stock[kind]-=amount;stock[4]-=cores
   assert.deepEqual(g.materials,stock)
   const now=gearPower(s,60)
   assert.equal(now.pen,prev.pen)
   if(expected==='success')assert(now.atk>prev.atk||now.hp>prev.hp)
   else assert.deepEqual(now,prev)
  }
  if(n>3)attempt(rate/100,'failed')
  if(n===20&&id===30)for(let i=0;i<155;i++)attempt(.995,'failed')
  attempt(rate/100-1e-8,'success')
  assert.equal(enhancement(g,id),n)
 }
 const before=JSON.stringify(s)
 assert.equal(enhance(s,id,60),'max')
 assert.equal(JSON.stringify(s),before)
 assert.equal(enhancement(readGear(g),id),20)
}
const old=fresh()
old.rank[0]=9;delete old.gear.enhanced;delete old.gear.materials
const a=codeFor(0,6,0),b=codeFor(0,6,1)
receive(old.gear,a);receive(old.gear,b);equip(old,a,1)
const s=migrate(old)
assert.equal(stats(s).rank,9)
equip(s,b,1);assert.equal(stats(migrate(s)).rank,0)
assert.equal(enhancement(s.gear,a),9)
s.hero=4;assert.equal(enhance(s,a,60),'unavailable')
console.log('351 items, all 20 target levels, threshold rolls, no pity, no loss of level, currencies, reloading and migration OK')
for(let id=12;id<=69;id++){
 const {kind}=materialDrop(id,'mob')
 assert(Number.isInteger(kind)&&kind>=0&&kind<4)
 for(const [i,k] of ['mob','elite','boss','epic'].entries())
  assert.deepEqual(materialDrop(id,k),{kind,amount:[1,2,3,6][i],cores:[0,0,1,4][i]})
}
for(const list of [supplies,pathSupplies]){
 assert(list[0].every(n=>n>0))
 list.forEach((row,i)=>row.forEach((v,k)=>{
  if(v&&k!==4)assert.equal(materialDrop(sourceEnemy(ladder[i],k),'mob').kind,k)
 }))
}
const noop=()=>{}
let raw=null
const store={getItem:()=>raw,setItem:(_,data)=>raw=data}
const game=new Game(store,noop,noop)
game.key('KeyK',true);assert.equal(game.screen,'forge')
game.key('Enter',true);assert.equal(game.save.gold,0)
game.key('Escape',true)
game.play()
const f=game.battle
f.hit(f.mobs[0],1000)
f.finish(false);game.collect()
const credited=JSON.stringify(game.save)
assert.equal(game.save.gear.materials.reduce((a,b)=>a+b),1)
game.collect();assert.equal(JSON.stringify(game.save),credited)
const training=new Battle(fresh(),0,noop,12)
training.hit(training.mobs[0],1e6)
assert.deepEqual(training.materials,[0,0,0,0,0])
game.road()
receive(game.save.gear,a);equip(game.save,a,1);game.save.gold=500;game.save.gear.materials.fill(5)
game.key('KeyK',true);game.key('Enter',true)
assert.equal(enhancement(new Game(store,noop,noop).save.gear,a),1)
game.key('KeyF',true);assert.equal(game.screen,'journey');assert.equal(game.focus,0)
console.log('58 material sources, all recipes farmable, training, loss settlement exactly once and keyboard forge workflow OK')
