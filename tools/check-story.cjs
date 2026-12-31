// Deterministic campaign flow. Accelerate combat with direct hits, keeping
// the real room graph, objectives, keyboard dispatch, XP and save paths.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=(m,fn)=>m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)
const {Game}=require('../assets/scripts/Game.ts')
const {fresh,progress,needed,migrate,canVisit,dungeonName}=require('../assets/scripts/Content.ts')
const {chapters,goalCount}=require('../assets/scripts/Story.ts')
const {transfer}=require('../assets/scripts/World.ts')
const noop=()=>{},xp=lv=>Array.from({length:lv-1},(_,i)=>needed(i+1)).reduce((x,y)=>x+y,0)
let g,raw,seed=3945
Math.random=()=>(seed=seed*16807%2147483647)/2147483647
const load=()=>g=new Game({getItem:()=>raw,setItem:(_,text)=>raw=text},noop,noop)
function boot(lv=1){
 const s=fresh()
 s.xp[0]=xp(lv)
 delete s.story
 raw=JSON.stringify(s)
 load()
}
const key=code=>{g.key(code,true);g.key(code,false)}
const tick=()=>{for(let n=0;n<11;n++)g.tick(.1)}
const total=()=>g.save.xp[g.save.hero]+g.save.story[g.save.hero].held
function resolve(ok=true){
 const b=g.battle
 if(ok)b.captain.hp=0
 b.finish(ok);g.collect();assert.equal(g.screen,'result')
}
function fightRooms(){
 const b=g.battle
 for(let turns=0;turns<12&&!b.finished;turns++){
  if(b.runeNeeded){b.x=b.runeX;b.y=b.lane=b.runeY}
  for(const m of b.foes)if(b.active(m))b.hit(m,1e6)
  tick()
  if(b.finished)break
  assert(b.chamber.cleared)
  const from=b.room
  key('Enter')
  assert.notEqual(b.room,from)
 }
 assert.equal(b.finished,1)
}
assert.equal(chapters.length,19)
assert.equal(new Set(chapters.map(q=>q.id)).size,chapters.length)
for(let lv=1;lv<=60;lv++){
 boot(lv)
 assert.equal(chapters.filter(q=>lv>=q.level&&lv<=q.end).length,1)
 const q=g.mainQuest
 assert(q.level<=lv&&q.end>=lv&&canVisit(g.save,q.id))
 assert.equal(g.save.xp[0],xp(lv))
 assert.equal(g.save.story[0].held,0)
 assert.equal(g.save.story[0].ending,false)
}
console.log('All 60 legacy levels have one playable chapter. No XP on loading.')
for(const platform of [false,true]){
 boot()
 key('KeyQ')
 if(platform)key('KeyX')
 for(const q of chapters){
  const {index,id}=q
  assert.equal(g.screen,'story')
  assert.equal(g.mainQuest,q)
  assert.equal(g.storyPage,index)
  key('ArrowRight');assert.equal(g.storyPage,index)
  if(index){
   key('ArrowLeft');assert.equal(g.storyPage,index-1)
   key('Enter');assert.equal(g.screen,'story');assert.equal(g.storyPage,index)
  }
  const before=total()
  key('Enter')
  const b=g.battle
  assert.equal(g.screen,'fight');assert.equal(b.dungeon,id);assert.equal(!b.chambers,platform)
  if(platform){
   // Jumping/positioning is covered in check.cjs and check-atlas.cjs.
   if(q.goal==='cache'||q.goal==='hunt')assert(b.map.spawns.length>=goalCount(q,true))
   if(q.goal==='seal')assert(b.map.seals.some(a=>a.rune))
   b.map.seals.forEach(a=>{if(a.rune)a.rune.got=true})
   b.kills=b.map.spawns.length
   resolve()
  }else fightRooms()
  assert.equal(g.screen,'result')
  if(!platform&&q.goal==='cache')assert.equal(b.branchClears,1)
  const {bonus,missing}=g.storyReport
  assert.equal(missing,'')
  assert(bonus>=q.reward&&bonus>=needed(q.level))
  assert.equal(total(),before+b.xp+bonus)
  assert.equal(g.mainQuest,chapters[index+1])
  assert(progress(g.save).lv>=Math.min(q.end+1,60))
  const snapshot=raw
  g.collect();assert.equal(raw,snapshot)
  assert.equal(total(),before+b.xp+bonus)
  if(!platform)console.log(q.level,dungeonName(id),'battle',b.xp,'story',bonus,'Lv.',progress(g.save).lv,'bank',g.save.story[0].held)
  key('Enter')
  assert.equal(g.screen,'story');assert.equal(g.storyPage,Math.min(index+1,18))
  load();assert.equal(g.mainQuest,chapters[index+1])
  assert.equal(total(),before+b.xp+bonus)
  key('KeyQ')
 }
 assert(g.save.story[0].ending)
 key('Enter');assert.equal(g.screen,'road')
 g.atlas(21);key('Enter');resolve();assert.equal(g.storyReport,undefined)
 assert(g.save.story[0].ending)
 console.log(platform?'Platform':'Rooms','19 ordered chapter rewards, replays, save/resume, ending OK')
}
boot(4)
g.atlas(1);key('Enter')
const original=total()
g.battle.xp=9999;resolve()
assert.equal(g.storyReport,undefined)
assert.equal(progress(g.save).lv,4);assert(!canVisit(g.save,2))
assert.equal(total(),original+g.battle.xp)
load();assert(g.save.story[0].held>0)
const kept=total()
assert(kept>original+9999)
g.act('hero6');assert.equal(total(),0);assert.equal(g.mainQuest.index,0)
g.act('hero0');assert.equal(total(),kept)
key('KeyQ');key('Enter');resolve(false)
assert.equal(g.storyReport,undefined);assert.equal(total(),kept)
key('Enter');resolve()
assert.equal(g.mainQuest.index,1);assert.equal(progress(g.save).lv,8)
assert.equal(total(),kept+g.storyReport.bonus+g.battle.xp)
g.act('play');resolve()
assert.equal(g.storyReport,undefined);assert.equal(g.mainQuest.index,1)
console.log('Held XP conserved across overlevel, loss, alt, restart and replay. No skipped chapter.')
for(const q of chapters.filter(q=>q.goal!=='clear')){
 for(const platform of [false,true]){
  boot(q.level);g.save.platform=platform;key('KeyQ');key('Enter')
  g.battle.kills=goalCount(q,platform)-1
  resolve()
  assert.equal(g.storyReport.bonus,0);assert(g.storyReport.missing)
  assert.equal(g.mainQuest,q);key('Enter');assert.equal(g.battle.dungeon,q.id)
 }
}
boot(18);g.save.trials[2]=2;g.save.story[0].held=120
g.save.xp[0]=xp(19)-1
assert(transfer(g.save,2));assert.equal(g.mainQuest.level,15)
assert.notEqual(g.save.story[2],g.save.story[0]);assert.equal(g.save.story[2].held,120)
g.persist();load()
assert.equal(g.save.hero,2);assert.equal(g.save.story[2].held,120)
g.practice(12);g.battle.finish(true);g.collect()
assert(!g.battle.finished);assert.equal(g.save.story[2].held,120)
boot(59);g.save.hero=2;g.save.xp[2]=xp(59);g.save.trials[2]=3
g.act('epics');g.act('raid2');resolve()
assert.equal(g.storyReport,undefined);assert.equal(progress(g.save).lv,59)
assert.equal(g.mainQuest.id,20)
boot(9);g.save.platform=true;g.play()
const parent=g.battle
g.enterVault(0,true);resolve()
assert(g.storyReport.bonus>0);key('Enter')
assert.equal(g.battle,parent);assert.equal(g.mainQuest.level,11)
resolve();assert.equal(g.storyReport,undefined)
const damaged=fresh();damaged.story=[{held:-10,ending:true},{held:'5'},null]
assert.deepEqual(migrate(damaged).story,fresh().story)
console.log('Incomplete subgoals, transfer, training, epic, nested vault and invalid records OK')
