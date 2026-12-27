// Headless tests for the campaign graph, real traversal inputs and per-class loadouts.
const ts=require('typescript'),fs=require('fs'),assert=require('assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Battle}=require('../assets/scripts/Battle.ts'),{Game}=require('../assets/scripts/Game.ts')
const {fresh,range,grantRoute,canVisit,hasPower,vaultOpen,vaultReward,capacity,stats,skillTime,stageCode}=require('../assets/scripts/Content.ts')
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
const arrive=()=>{
 assert.equal(g.screen,'road')
 for(let k=0;k<2000&&g.world.aim;k++)g.tick(1/60)
 assert.equal(g.world.near?.stage,g.save.stage)
 press('KeyE');assert.equal(g.screen,'fight')
}
const win=()=>{g.battle.captain.hp=0;g.battle.finish(true);g.tick(.1);for(let j=0;j<12&&g.screen==='fight';j++)g.tick(.1);assert.equal(g.screen,'result')}
for(let r=0;r<3;r++){
 const base=r*7
 g.atlas(base);press('Enter');arrive()
 const b=g.battle
 b.x=b.portalX;b.ground=b.portalDeck;b.y=b.map.decks[b.ground].y
 g.tick(tick);assert.ok(g.save.waypoints[r*3]);win();press('Enter')
 assert.equal(g.screen,'road');assert.ok(!canVisit(g.save,base+3));press('KeyM')
 press('ArrowDown');press('Enter');arrive()
 assert.equal(g.save.stage,base+2);win()
 assert.ok(!g.save.completed[base+1]&&canVisit(g.save,base+3))
 g=load();assert.equal(g.save.stage,base+2)
 g.atlas(base+3);press('Enter');arrive();win()
 assert.ok(vaultOpen(g.save,base)&&!vaultOpen(g.save,base+1))
 press('Enter');assert.equal(g.screen,'road');press('KeyM')
 press('ArrowDown');press('Enter');arrive();win()
 assert.ok(!canVisit(g.save,base+6))
 press('Enter');assert.equal(g.save.stage,base+4);arrive();win()
 assert.ok(canVisit(g.save,base+6))
 press('Enter');assert.equal(g.save.stage,base+6);arrive();win()
}
press('Enter');assert.equal(g.save.stage,21)
assert.equal(capacity(g.save),3)
console.log('Legacy saves, zero-star clears, alternative routes, both boss seals, EX and reload OK')
for(const i of [0,1,2,7,8,9,14,15,16]){
 const s=fresh()
 for(let j=0;j<=i-i%7+3;j++)grantRoute(s,j)
 s.hero=0;s.auto=true;s.skills[0]=[2,2,1,1,1];s.rank[0]=Math.min(i+3,15);s.xp[0]=180*(i+3)
 const b=new Battle(s,i,noop,0,true),decks=b.map.decks,last=decks.length-1
 let next=1,dipped=false,dashed=false
 for(let frame=0;frame<120*60&&!b.finished;frame++){
    const d=decks[b.ground]
    let dir=1
    if(b.sealed&&b.region===2){
       dir=b.x<411?1:0
       if(!dir&&d&&!dipped)b.press('jump')
       if(b.y<247&&!dipped){b.dive();dipped=true}
    }else if(b.sealed&&b.region===1){
       if(b.x>345&&d)b.press('jump')
       if(!d&&b.x>410&&!dashed){b.press('dash');dashed=true}
    }else if(b.ground===last||next>last){
       next=last+1
       const m=b.near(1600)[0]
       if(m){
          dir=Math.abs(m.x-b.x)>80?Math.sign(m.x-b.x):0
          if(Math.abs(m.x-b.x)<240&&b.time>=b.castUntil){
             const k=b.cool.slice(0,5).findIndex(t=>t<=0)
             if(k>=0)b.skill(k)
          }
       }
    }else{
       if(d)next=b.ground+1
       else if(decks[next].type==='spring'&&b.x>decks[next].x&&b.vy< -850)next++
       const goal=decks[next],dx=goal.x+Math.min(goal.w/2,120)-b.x
       if(d&&b.x>d.x+d.w-47)b.press('jump')
       else if(!d){
          dir=Math.abs(dx)>17?Math.sign(dx):0
          if(b.dash<=0&&b.vy>=-100&&b.jumps<3&&(b.y>goal.y-14||dx>159))b.press('jump')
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
raw=null;g=load()
for(const i of [0,1,2,7,8,9,14,15,16]){
 const r=Math.floor(i/7)
 for(let k=0;k<=r*7+3;k++)grantRoute(g.save,k)
 g.atlas(i);press('KeyR');assert.equal(g.screen,'journey')
 press('Enter');arrive();const b=g.battle,d=b.map.decks[b.portalDeck]
 assert.ok(i===0||d.type==='ledge')
 assert.ok(b.portalX>d.x+38&&b.portalX<d.x+d.w-38)
 // Simulate arrival after clearing any earlier combat rooms.
 b.map.seals.forEach((seal,j)=>{if(seal.start<=b.portalX)b.room=j})
 b.x=b.portalX;b.ground=b.portalDeck;b.y=d.y;g.tick(tick)
 assert.ok(b.atPortal&&vaultOpen(g.save,i))
 const oldStars=g.save.stars.slice(),hp=b.hp
 press('ArrowDown');assert.ok(g.battle.vault)
 press('Escape');g.act('return')
 assert.equal(g.battle,b);assert.equal(g.battle.hp,hp)
 press('ArrowDown');win();press('Enter');assert.equal(g.battle,b)
 g=load();assert.ok(g.save.relics[vaultReward(i)])
 g.atlas(i);press('KeyR');assert.ok(g.battle.vault)
 win();press('Enter');assert.equal(g.screen,'journey')
 assert.deepEqual(g.save.stars,oldStars)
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
assert.ok(Math.abs(check.dashTime-1.15)<.001)
assert.equal(skillTime(s,0,1),2.9)
check.hp=120;check.press('dash');check.hurtHero(20);assert.equal(check.hp,138)
console.log('9 discovery flags, warp locks, pause, restore, rewards, all 12 relics, slots, healing, dodge and class loadout persistence OK')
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
