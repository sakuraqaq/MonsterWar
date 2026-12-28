// Test interaction and progression with the same Game API as the desktop and offline clients.
const ts=require('typescript'),fs=require('fs'),assert=require('assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {skillScale}=require('../assets/scripts/Dungeons.ts')
const {Game}=require('../assets/scripts/Game.ts')
const {Battle}=require('../assets/scripts/Battle.ts')
const {fresh,stats,needed,range,course,vaultCourse,hasVault,captains,migrate}=require('../assets/scripts/Content.ts')
const {attributes,advanced,basics,epicReady,rollGear,codeFor,quality,owner,slotOf,suits,validItem,wearable,receive,equip,optimize,readGear}=require('../assets/scripts/Gear.ts')
const noop=()=>{}, xp=lv=>range(lv-1).reduce((a,i)=>a+needed(i+1),0)
const actor=(j,lv)=>{
 const s=fresh();s.hero=j;s.xp[j]=xp(lv)
 if(advanced.includes(j))s.trials[j]=3
 return s
}
const seq=(...a)=>()=>a.shift()
let seed=81817
Math.random=()=> (seed=seed*16807%2147483647)/2147483647
const old=actor(1,30);delete old.gear;old.gold=100
assert.equal(migrate(old).gold,100);assert.equal(stats(migrate(old)).lv,30)
assert.equal(stats(actor(1,65)).lv,60)
assert.equal(range(1300).filter(validItem).length,351)
const clean=readGear({stock:[0,0,3,1.1,99999],worn:[[0,0]],wins:[4,null,-4]})
assert.deepEqual(clean.stock,[0]);assert.deepEqual(clean.wins,[4,0,0]);assert.equal(clean.worn[0][0],0);assert.equal(clean.worn[0][1],-1)
for(const j of basics.concat(advanced)){
 for(const lv of [17,18,19,20,49,50,60]){
  const s=actor(j,lv),base=basics.includes(j)
  for(const src of ['mob','elite','boss','epic']){
   for(let i=0;i<500;i++){
    const id=rollGear(s,lv,src)
    if(src==='epic'&&!epicReady(s,lv)){assert.equal(id,-1);continue}
    if(id<0){assert(['mob','elite'].includes(src));continue}
    assert(validItem(id))
    if(src==='epic')assert(quality(id)>=3)
    else assert(owner(id)===j||owner(id)===12)
    if(base||lv<18)assert(quality(id)<=1)
    if(lv<20||['mob','elite'].includes(src))assert(quality(id)<=2)
   }
  }
  const min=rollGear(s,lv,'boss',()=>0)
  assert.equal(quality(min),base||lv<18?1:lv<20?2:4)
  assert.equal(epicReady(s,lv),!base&&lv>=50)
 }
}
const s=actor(2,50),rates=(src)=>{const n=[0,0,0,0,0]
 for(let i=0;i<10000;i++)n[quality(rollGear(s,50,src,seq((i+.5)/10000,.55,.1)))]++
 return n}
assert.deepEqual(rates('boss'),[2600,5050,2000,300,50])
assert.deepEqual(rates('epic'),[0,0,0,8500,1500])
const foreign=rollGear(s,50,'epic',seq(.01,.65,.99))
assert.equal(owner(foreign),5);assert.equal(slotOf(foreign),6)
receive(s.gear,foreign);assert(!equip(s,foreign,50))
const shared=codeFor(2,8,1);receive(s.gear,shared);assert(equip(s,shared,50))
s.hero=0;assert(equip(s,shared,1))
s.hero=5;s.trials[5]=3;assert(!equip(s,foreign,19));assert(equip(s,foreign,20))
assert(receive(s.gear,foreign)>0);assert.equal(s.gear.stock.length,2)
s.hero=4
for(let p=0;p<10;p++)for(let q=0;q<5;q++){
 const id=codeFor(5,p,q);receive(s.gear,id)
 assert.equal(wearable(s,id,60),p>=7&&q<=1)
}
console.log('351 items, 168000 bounded loot rolls, 10000 thresholds per boss pool, class/level locks, shared jewelry, migration OK')
const leaders=new Set()
for(let i=0;i<22;i++)for(const vault of hasVault(i)?[false,true]:[false]){
 const map=vault?vaultCourse(i):course(i),caps=map.spawns.filter(m=>m.captain)
 assert.equal(caps.length,1);assert(caps[0].elite);leaders.add(caps[0].id)
 assert(!map.spawns.some(m=>[66,67,68].includes(m.id)))
 assert(new Set(map.spawns.map(m=>m.id)).size<=4)
 if(!vault)assert.equal(caps[0].id,captains[i])
 const b=new Battle(actor(2,60),i,noop,0,vault)
 b.finish(true);assert(!b.finished&&!b.ready)
 b.captain.reserve=false
 if(b.map.seals.length)b.room=b.map.seals.length-1
 b.hit(b.captain,100000)
 assert.equal(b.drops.length,1);assert.equal(b.captain.hp,0)
}
assert.equal(leaders.size,31)
console.log('31 distinct final captains, no early clears, no epic leaks, at most 3 patrol species, guaranteed boss roll OK')
// Test the actual in-combat hook separately for each job, with item stats as the baseline.
const saved=Math.random
Math.random=()=>.99
for(const j of advanced)for(const q of [3,4]){
 const s=actor(j,50),leg=q===4
 let hp=0,atk=0
 for(let p=0;p<5;p++){
  const id=codeFor(j,p,q),a=attributes(id)
  receive(s.gear,id);equip(s,id,50)
  hp+=a.hp;atk+=a.atk
  const gear=stats(s).gear
  assert.equal(gear.hp,hp+(p>=1?(leg?200:120):0))
  assert.equal(gear.atk,atk+(p>=3?(leg?40:24):0))
 }
 for(let p=6;p<10;p++)receive(s.gear,codeFor(j,p,q))
 optimize(s,50)
 assert.equal(stats(s).gear.counts[q],5);assert.equal(stats(s).gear.full,0)
 const id=codeFor(j,5,q);receive(s.gear,id);equip(s,id,50)
 const b=new Battle(s,0,noop,13),m=b.mobs[0],a=b.st.atk,dmg=()=>m.max-m.hp
 assert.equal(b.st.gear.full,q);assert.equal(b.st.gear.counts[q],6)
 assert(suits[j][q-3])
 const original=b.hp
 b.hurtHero(100);assert.equal(original-b.hp,100-b.st.gear.resist)
 b.hp=Math.round(b.st.hp*.6)
 const start=b.hp
 switch(j){
  case 1:b.skill(0);assert(b.guard>=Math.round(original*(leg?.14:.08)));break
  case 2:b.hit(m,1);assert(b.hp>start);break
  case 3:Math.random=()=>.4;b.withSource(15,()=>b.hit(m,1));Math.random=()=>.99
    assert.equal(dmg(),Math.round(a*skillScale[0]*1.24*(leg?2.25:1.65)));break
  case 5:b.withSource(25,()=>b.hit(m,1));assert.equal(m.stun,leg?1:.7);break
  case 7:b.guard=30;b.hit(m,1);assert.equal(dmg(),Math.round(a*(leg?1.55:1.35)));break
  case 8:b.combo=2;b.chainTime=1;b.hit(m,1);assert.equal(dmg(),Math.round(a*(leg?1.48:1.28)));break
  case 10:b.skill(0);assert(b.hp>=start+Math.round(original*(leg?.09:.05)));break
  case 11:m.burn=.5;b.withSource(55,()=>b.hit(m,1));assert.equal(dmg(),Math.round(a*skillScale[0]*1.24*(leg?1.55:1.30)));if(leg)assert.equal(m.burn,2);break
 }
 assert(equip(s,id,50));assert.equal(stats(s).gear.full,0)
 const other=codeFor(j,5,leg?3:4);receive(s.gear,other);equip(s,other,50);assert.equal(stats(s).gear.full,0)
}
Math.random=saved
console.log('All 16 sets: armor only, mismatched grade, six-piece skills, mitigation and removal OK')
let raw=null
const store={getItem:()=>raw,setItem:(_,v)=>raw=v},g=new Game(store,noop,noop)
const tap=k=>{g.key(k,true);g.key(k,false)}
// Ordinary gear code 0 is valid. Verify shelving, salvage, equipping and remembering it on a reload.
g.play();g.battle.drops=[0,0];g.battle.finish(false);g.collect()
assert.equal(g.save.gold,6);assert.deepEqual(g.save.gear.stock,[0])
tap('KeyU');assert.equal(g.inspected,0);tap('Enter')
assert.equal(new Game(store,noop,noop).save.gear.worn[0][0],0)
tap('Escape');tap('Escape');assert.equal(g.screen,'road')
g.save=actor(2,49);tap('KeyL');tap('Enter');assert.equal(g.screen,'epics')
assert.throws(()=>new Battle(g.save,6,noop,0,false,true))
assert.throws(()=>new Battle(g.save,6,noop,66))
tap('Escape');g.save.xp[2]=xp(50)
for(let i=0;i<3;i++){
 tap('KeyL');g.act('raid'+i)
 const b=g.battle;assert.equal(b.boss.id,66+i);assert(b.epic)
 b.hit(b.boss,1e6);assert.equal(b.drops.length,1);assert(quality(b.drops[0])>=3)
 g.collect();const gold=g.save.gold;g.collect();assert.equal(g.save.gold,gold);assert.equal(g.save.gear.wins[i],1)
 assert.equal(g.save.stage,0);assert(g.save.completed.every(v=>!v));assert(!('stars' in g.save))
 tap('KeyU');assert.equal(g.inspected,b.drops[0]);tap('Escape');tap('Enter');assert(g.battle.epic)
 g.battle.finish(false);g.collect();assert.equal(g.save.gear.wins[i],1)
 tap('Escape');assert.equal(g.screen,'epics');tap('Escape')
}
assert.deepEqual(new Game(store,noop,noop).save.gear,g.save.gear)
g.practice(66);g.battle.hit(g.battle.boss,1e6);assert.equal(g.battle.drops.length,0)
console.log('49/50 epic gate, all three bosses, retry, result inspection, no double credit, no campaign shortcuts or training loot OK')
