// Run 'node tools/check.cjs' with TypeScript installed. No DOM or Cocos runtime required.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Game}=require('../assets/scripts/Game.ts')
const {Battle}=require('../assets/scripts/Battle.ts')
const {heroes,range,stats,fresh,needed,migrate,points,roadsFor,dungeonBoss,skillTime}=require('../assets/scripts/Content.ts')
const {entryLevel,ladder,encounters,rankLimit,skillLevels,baseCD,skillScale,skillBudget,armorAt,throughput,recovery}=require('../assets/scripts/Dungeons.ts')
const {advanced,basics,codeFor,receive,optimize}=require('../assets/scripts/Gear.ts')
const {roots,transfer}=require('../assets/scripts/World.ts')
const noop=()=>{},xp=lv=>range(lv-1).reduce((n,i)=>n+needed(i+1),0)
const game=()=>new Game({getItem:()=>null,setItem:noop},noop,noop)
let seed=9167
Math.random=()=> (seed=seed*16807%2147483647)/2147483647
assert.deepEqual(ladder.map(entryLevel),[...range(30).map(i=>1+2*i),60])
assert.equal(new Set(ladder.map(dungeonBoss)).size,31)
assert.equal(new Set(ladder.map(id=>encounters[id][0])).size,31)
const foes=new Set()
for(const id of ladder){
 const {loot,spawns}=roadsFor(id)
 assert(loot.every(l=>['potion','rune'].includes(l.type)))
 assert.equal(spawns.filter(m=>m.captain).length,1)
 assert(spawns.some(m=>!m.captain),'Every regular dungeon needs a paid patrol')
 if(roadsFor(id).arena){
  const s=fresh();s.xp[0]=xp(entryLevel(id))
  const b=new Battle(s,id,noop)
  b.hit(b.mobs.find(m=>!m.boss),99999)
  assert(b.coins>0&&!b.finished)
 }
 assert.equal(spawns.find(m=>m.captain).id,dungeonBoss(id))
 assert(new Set(spawns.map(m=>m.id)).size<=4)
 spawns.forEach(m=>foes.add(m.id))
}
for(let id=12;id<66;id++)assert(foes.has(id))
for(const job of basics){
 const g=game(),s=g.save;s.hero=job
 const b=g.battle=new Battle(s,0,noop)
 assert.equal(b.coins,0)
 const m=b.mobs.find(f=>b.active(f))
 b.hit(m,999);const paid=b.coins;assert(paid>0)
 b.hit(m,999);assert.equal(b.coins,paid)
 b.room=b.map.seals.length-1
 b.hit(b.captain,999)
 assert(b.drops.includes(codeFor(job,6,0)))
 const gold=b.coins;assert(gold>paid)
 b.finish(true);assert.equal(b.coins,gold)
 g.collect();const total=s.gold;assert(total>=gold)
 g.collect();assert.equal(s.gold,total)
}
for(const id of advanced){
 const s=fresh();s.hero=roots[id];s.trials[id]=2;s.xp[s.hero]=xp(18)
 assert(transfer(s,id));assert.equal(s.gear.worn[id][6],codeFor(id,6,1));assert.equal(stats(s).gear.pen,8)
}
assert.deepEqual(skillLevels.map(row=>row[0]),[1,5,12,20,35,46])
assert.deepEqual(baseCD,[4,7,10,15,24,30])
for(let i=1;i<6;i++)assert(skillScale[i]>skillScale[i-1])
for(const job of range(heroes.length)){
 const g=game(),s=g.save;s.hero=job
 if(advanced.includes(job))s.trials[job]=3
 for(let i=0;i<heroes[job].skills.length;i++){
  assert.equal(heroes[job].skills[i][2],baseCD[i])
  for(let rank=i?0:1;rank<3;rank++){
   const min=skillLevels[i][rank]
   s.xp[job]=xp(min)-1;g.act('resetSkills')
   s.skills[job][i]=rank;g.act('learn'+i)
   assert.equal(s.skills[job][i],rank)
   s.skills[job][i]++
   assert.equal(new Battle(s,0,noop).rank(i),rank)
   s.skills[job][i]--;s.xp[job]++
   g.act('learn'+i);assert.equal(s.skills[job][i],rank+1)
   const b=new Battle(s,0,noop);b.skill(i)
   assert.equal(b.cool[i],skillTime(s,i,rank+1))
   if(rank)assert(b.cool[i]<skillTime(s,i,rank))
  }
 }
 for(let lv=1;lv<=60;lv++){
  s.skills[job]=[3,3,3,3,3];s.xp[job]=xp(lv)
  const old=migrate(s),r=old.skills[job]
  assert(r.every((v,i)=>v<=rankLimit(lv,i)))
  assert.equal(points(old)+r.reduce((a,b)=>a+b,0),skillBudget(lv,heroes[job].skills.length))
 }
}
// Exclude critical strikes so this measures the raw attack and armor factors.
Math.random=()=>.99
const first=new Battle(fresh(),0,noop,12)
const target=first.mobs[0]
first.x=target.x-80
first.normal(true)
for(let i=0;i<48;i++)first.tick(1/120,{})
assert.equal(target.max-target.hp,Math.round(first.st.atk*.54))
const armor=armorAt(59)
assert(throughput(0,armor)<.1&&throughput(26,armor)<.3)
assert.equal(throughput(52,armor),1)
assert.equal(recovery(armor-6,armor),0)
assert.equal(recovery(armor-7,armor),1)
const s=fresh();s.hero=2;s.xp[2]=xp(59);s.trials[2]=3
for(const quality of [-1,1,2,4]){
 if(quality>=0)for(let slot=0;slot<10;slot++)receive(s.gear,codeFor(2,slot,quality))
 optimize(s,59)
 const b=new Battle(s,20,noop),m=b.captain
 m.hp=Math.floor(m.max*.5);const before=m.hp
 b.repairArmor(4.9);assert.equal(m.hp,before)
 b.repairArmor(.11);assert.equal(m.hp>before,quality<2)
 const hp=m.hp; b.hit(m,1)
 assert.equal(hp-m.hp,Math.max(1,Math.round(b.st.atk*b.output)), 'Non-critical damage should use the same armor curve as the menu')
}
console.log('31 named encounters, 54 regular enemy types, kill-only gold, 8 starter weapons, 61 skills, legacy ranks, armor and regeneration OK')
const g=game();g.save.hero=5;g.save.xp[5]=xp(19);g.save.trials[5]=3
for(const p of [6,0])receive(g.save.gear,codeFor(5,p,1))
optimize(g.save,19)
g.atlas(6);g.act('depart');g.battle.finish(false);g.collect();g.go('result')
g.key('KeyF',true);g.key('KeyF',false)
assert.equal(g.screen,'journey');assert.equal(g.focus,4)
g.act('depart');assert.equal(g.battle.output,1)
console.log('Undergeared Lv.19 archer can select a farmable patrol after defeat')
