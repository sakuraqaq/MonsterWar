// Headless tests for the level-based dungeon catalog, real traversal inputs and per-class loadouts.
const ts=require('typescript'),fs=require('fs'),assert=require('assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Battle}=require('../assets/scripts/Battle.ts'),{Game}=require('../assets/scripts/Game.ts')
const {fresh,range,grantRoute,canVisit,hasPower,vaultOpen,vaultReward,capacity,stats,skillTime,stageCode}=require('../assets/scripts/Content.ts')
const {entryLevel,ladder,parentGate}=require('../assets/scripts/Dungeons.ts')
const {receive,optimize,codeFor}=require('../assets/scripts/Gear.ts')
const {needed,fitSkills,dungeonId}=require('../assets/scripts/Content.ts')
const xp=n=>range(n-1).reduce((x,j)=>x+needed(j+1),0)
const noop=()=>{},tick=1/120
let seed=4201,raw=null
Math.random=()=>(seed=seed*16807%2147483647)/2147483647
const load=()=>new Game({getItem:()=>raw,setItem:(_,v)=>raw=v},noop,noop)
const legacy=fresh()
for(const key of ['completed','kits','relics'])delete legacy[key]
legacy.unlocked=12;legacy.stage=12;legacy.hero=3;legacy.gold=487;legacy.rank[3]=3
raw=JSON.stringify(legacy)
const old=load().save
assert.equal(old.completed.filter(Boolean).length,12)
assert.equal(old.completed[11],true)
assert.equal(old.gold,487);assert.equal(old.rank[3],3)
assert.ok(hasPower(old,0)&&hasPower(old,1)&&!hasPower(old,2))
assert.deepEqual(old.relics.flatMap((v,j)=>v?[j]:[]),[0,4])
raw=null
let g=load()
const press=k=>{g.key(k,true);g.key(k,false)}
const win=()=>{g.battle.captain.hp=0;g.battle.finish(true);g.tick(.1);for(let j=0;j<12&&g.screen==='fight';j++)g.tick(.1);assert.equal(g.screen,'result')}
for(const id of ladder){
 const lv=entryLevel(id),i=parentGate(id)
 if(lv>1){
  g.save.xp[0]=xp(lv)-1
  g.atlas(id);press('Enter');assert.equal(g.screen,'journey')
  assert(!g.battle&&!canVisit(g.save,id))
  assert.throws(()=>new Battle(g.save,i,noop,0,id>=22),/开放/)
 }
 g.save.xp[0]=xp(lv)
 g.atlas(id);press('Enter');assert.equal(g.screen,'fight')
 assert.equal(g.battle.dungeon,id)
 win()
 // A simulated captain kill alone does not satisfy a search or seal quest.
 // The story shortcuts must leave the regular catalog action available.
 if(g.storyReport){
  const bonus=g.storyReport.bonus
  press('Enter')
  assert.equal(g.screen,bonus?'story':'fight')
  if(bonus){press('Escape');assert.equal(g.screen,'result');g.act('next')}
  else {assert.equal(g.battle.dungeon,id);press('Escape');g.act('home');press('KeyM')}
 }else press('Enter')
 assert.equal(g.screen,'journey')
 g=load()
 assert(id>=22?g.save.clearedVaults[id-22]:g.save.completed[id])
 if(lv>1){
  g.act('hero4');g.atlas(id);press('Enter');assert(!g.battle)
  g.act('hero0')
 }
}
assert.equal(capacity(g.save),3)
console.log('31 level gates tested immediately below and at unlock, including stale clears on a low-level alt.')
for(const i of [0,1,2,7,8,9,14,15,16]){
 const s=fresh()
 for(let j=0;j<=i-i%7+3;j++)grantRoute(s,j)
 const lv=entryLevel(dungeonId(i,true)),j=lv<18?0:1
 s.hero=j;s.auto=true;s.skills[j]=[3,3,3,3,3];s.xp[j]=xp(lv)
 if(j)s.trials[j]=3
 fitSkills(s,j)
 for(let n=0;n<10;n++)receive(s.gear,codeFor(j,n,j?2:1))
 optimize(s,lv);for(const item of s.gear.worn[j])s.gear.enhanced[item]=Math.min(5,Math.floor(lv/6))
 const b=new Battle(s,i,noop,0,true),decks=b.map.decks,last=b.map.checkDeck
 let next=1,dipped=false
 for(let frame=0;frame<120*150&&!b.finished;frame++){
    const d=decks[b.ground]
    let dir=1
    if(b.sealed&&b.region===2){
       dir=b.x<411?1:0
       if(!dir&&d&&!dipped)b.press('jump')
       if(b.y<247&&!dipped){b.dive();dipped=true}
    }else if(b.sealed&&b.region===1){
       if(b.x>407&&d)b.press('atk')
    }else if(b.ground===last||next>last||b.ground>last&&b.x>=decks[last].x){
       next=last+1
       const m=b.near(1600)[0]
       if(m){
          dir=d&&b.ground>last?Math.sign(decks[last].x+decks[last].w/2-b.x):Math.abs(m.x-b.x)>80?Math.sign(m.x-b.x):0
          if(Math.abs(m.x-b.x)<240&&b.time>=b.castUntil){
             const k=b.cool.slice(0,5).findIndex((t,i)=>b.rank(i)&&t<=0)
             if(k>=0)b.skill(k)
          }
       }
    }else{
       if(d&&b.ground>last){
          const after=decks.slice(0,last+1).findIndex(p=>p.ox+p.w/2>d.ox+d.w/2+55)
          next=after<0?last:after
       }else if(d)next=b.ground+1
       else if(decks[next].type==='spring'&&b.x>decks[next].x&&b.vy< -850)next++
       const goal=decks[next],dx=goal.x+Math.min(goal.w/2,120)-b.x
       if(d&&b.x>d.x+d.w-47)b.press('jump')
       else if(!d){
          dir=Math.abs(dx)>17?Math.sign(dx):0
       }
    }
    b.tick(tick,{right:dir>0,left:dir<0})
 }
 console.log('Vault',stageCode(i),'result',b.finished,'falls',b.falls,'seconds',b.time.toFixed(1),'guard down',!b.warden)
 assert.equal(b.finished,1,'at '+[b.ground,Math.round(b.x),Math.round(b.y),next])
 assert.equal(b.falls,0)
 assert.ok(!b.sealed&&!b.warden)
}
// Portals must be reachable from the selected ledge and may not mark a main stage cleared.
raw=null;g=load();g.save.platform=true;g.save.xp[0]=xp(60)
for(const i of [0,1,2,7,8,9,14,15,16]){
 const r=Math.floor(i/7)
 for(let k=0;k<=r*7+3;k++)grantRoute(g.save,k)
 g.atlas(i);press('Enter');const b=g.battle,d=b.map.decks[b.portalDeck]
 assert.ok(i===0||d.type==='ledge')
 assert.ok(b.portalX>d.x+38&&b.portalX<d.x+d.w-38)
 // Simulate arrival after clearing any earlier combat rooms.
 b.map.seals.forEach((seal,j)=>{if(seal.start<=b.portalX)b.room=j})
 b.x=b.portalX;b.ground=b.portalDeck;b.y=d.y;g.tick(tick)
 assert.ok(b.atPortal&&vaultOpen(g.save,i))
 const oldFlags=g.save.completed.slice(),hp=b.hp
 press('ArrowDown');assert.ok(g.battle.vault)
 press('Escape');g.act('return')
 assert.equal(g.battle,b);assert.equal(g.battle.hp,hp)
 press('ArrowDown');win();press('Enter');assert.equal(g.battle,b)
 g=load();assert.ok(g.save.relics[vaultReward(i)])
 g.atlas(dungeonId(i,true));press('Enter');assert.ok(g.battle.vault)
 win();press('Enter');assert.equal(g.screen,'journey')
 assert.deepEqual(g.save.completed,oldFlags)
}
assert.equal(g.save.relics.filter(Boolean).length,12)
g.act('relic')
for(const id of [1,5,9,11]){g.act('item'+id);press('Enter')}
assert.deepEqual(g.save.kits[0],[1,5,9]);g=load()
assert.deepEqual(g.save.kits[0],[1,5,9])
assert.equal(stats(g.save).hp,Math.round(360*1.23*(1+.075*(stats(g.save).lv-1))))
let check=new Battle(g.save,0,noop)
assert.equal(check.guard,Math.round(check.st.hp*.18))
check.hp-=80;const low=check.hp;check.heal(40);assert.equal(check.hp,low+52)
g.act('hero4');assert.deepEqual(g.save.kits[4],[])
const s=fresh()
s.kits[0]=[2,6,7]
check=new Battle(s,0,noop)
check.press('atk')
assert.ok(Math.abs(check.attack-check.cfg.interval*.92)<.001)
assert.equal(skillTime(s,0,1),3.6)
check.hp=120;check.hit(check.foes[0],9999);assert.equal(check.hp,120+Math.round(check.st.hp*.03))
console.log('9 discovery flags, warp locks, pause, restore, rewards, all 12 relics, slots, healing, attack speed and class loadout persistence OK')
// Same class and target, with and without a pair. No attack bonus from this column.
for(const id of range(12)){
 const cast=(pair)=>{
   const s=fresh();s.hero=id;s.kits[id]=pair?[2,6]:[]
   const b=new Battle(s,0,noop,13),m=b.mobs[0]
   m.x=b.x+105;m.stun=4;b.skill(0)
   let shots=0,mark=false,hits=0
   const hit=b.hit.bind(b),shoot=b.shoot.bind(b)
   b.hit=(...args)=>{hits++;hit(...args)}
   b.shoot=(...args)=>{shots++;shoot(...args)}
   for(let j=0;j<222;j++){b.tick(tick,{});if(m.mark>0)mark=true}
   return {shots,mark,hits,shield:b.guard}
 }
 const a=cast(false),b=cast(true)
 if(id===4)assert.ok(!a.mark&&b.mark)
 else if([0,3,11].includes(id))assert.ok(b.shots>a.shots)
 else if([1,7].includes(id))assert.ok(b.shield>a.shield)
 else assert.ok(b.hits>a.hits,JSON.stringify({id,a,b}))
}
console.log('12 distinct resonance effects verified with and without matching relics')
