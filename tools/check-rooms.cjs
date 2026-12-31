// Run 'node tools/check-rooms.cjs' with TypeScript installed. No DOM or Cocos runtime required.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Battle}=require('../assets/scripts/Battle.ts'),{Game}=require('../assets/scripts/Game.ts')
const {fresh,range}=require('../assets/scripts/Content.ts')
const {entryLevel,ladder,parentGate}=require('../assets/scripts/Dungeons.ts')
const {advanced,receive,codeFor,optimize}=require('../assets/scripts/Gear.ts')
const {needed,dungeonName,fitSkills}=require('../assets/scripts/Content.ts')
const {moveOf}=require('../assets/scripts/Tactics.ts')
const {firstWall,detour,doorway,platePosition,limitX,limitLane,roomTop,roomBottom}=require('../assets/scripts/Rooms.ts')
function steer(b,tx,ty,stop=0){
 const wall=firstWall(b.chamber.obstacles,b.x,b.lane,tx,ty)
 const target=wall?detour(wall,b.x,b.lane,tx,ty):{x:tx,y:ty}
 const dx=target.x-b.x,dy=target.y-b.lane
 const move=Math.abs(dx)>(wall?2:stop),depth=wall?2:19
 return {right:move&&dx>0,left:move&&dx<0,up:dy< -depth,down:dy>depth}
}
const tick=1/120,noop=()=>{}
let seed=277133
Math.random=()=>(seed=seed*16807%2147483647)/2147483647
const xp=lv=>range(lv-1).reduce((v,i)=>v+needed(i+1),0)
function loadout(id,job,q){
 const s=fresh(),lv=entryLevel(id)
 s.hero=job;s.xp[job]=xp(lv)
 s.trials[job]=advanced.includes(job)?3:0;s.skills[job]=[3,3,3,3,3];fitSkills(s,job)
 s.auto=true
 if(q>=0)for(let p=0;p<10;p++)receive(s.gear,codeFor(job,p,q))
 optimize(s,lv)
 return s
}
function rooms(b,branch=true){
 const path=b.chambers
 for(let frame=0;frame<120*900&&!b.finished;frame++){
  const c=b.chamber
  if(c.cleared){
   const extra=c.doors.find(d=>branch&&path.cells[d.to].side&&!path.cells[d.to].cleared)
   b.travel(extra?extra.to:b.nextRoom)
   b.tick(tick,{})
   continue
  }
  if(b.hp<b.st.hp*.66&&b.potions&&b.potionTime<=0)b.drink()
  // Without a defensive skill, finish each cut and jump incoming volleys.
  const basic=!b.rank(1)
  const m=b.near(b.map.length+500)[0],rune=b.runeNeeded
  const input=steer(b,rune?b.runeX:m?.x??b.x,rune?b.runeY:m?.lane??b.lane,rune?15:Math.min(b.cfg.range*(b.cfg.skills[1][3]==='rage'?.4:.52),275))
  const trap=b.hazards.find(h=>Math.abs(h.x-b.x)<h.r+6&&Math.abs(h.y-b.lane)<74&&h.left<.32)
  const shot=b.shots.find(s=>!s.owner&&Math.abs(s.x+s.vx*.08-b.x)<s.r+26&&Math.abs(s.y+s.vy*.08-b.y+59)<s.r+51)
  // Step out of the lane on a rush tell and hold through the return dash.
  if(m&&moveOf(m.id)[1]==='rush'&&(m.wind>0||m.move>0)&&Math.abs(m.x-b.x)<350){
   const escape=m.lane<480?1:-1
   input.down=escape>0
   input.up=escape<0
  }
  const counter=m&&m.wind>0&&m.wind<.12&&['drain','echo','guard'].includes(moveOf(m.id)[1])&&
   Math.abs(m.x-b.x)<moveOf(m.id)[3]+20&&Math.abs(m.lane-b.lane)<62
  // A planted fighter can't sidestep a charge mid-swing. Jump its hit box.
  const incoming=(basic||b.striking)&&b.foes.some(f=>b.active(f)&&f.hp>0&&f.wind>0&&f.wind<(basic?.15:.22)&&
   (basic?['pounce','rush','fan','salvo'].includes(moveOf(f.id)[1]):moveOf(f.id)[1]==='rush')&&Math.abs(f.lane-b.lane)<56&&Math.abs(f.x-b.x)<350)
  if(b.ground===0&&(shot||counter||trap||incoming))b.press('jump')
  if(m&&(!basic||!b.striking)&&Math.abs(m.x-b.x)<b.cfg.range+50&&b.castUntil<b.time)
   for(let i=4;i>=0;i--)if(b.rank(i)&&!b.cool[i]){b.skill(i);break}
  // Auto yields to movement. Press X explicitly when in reach and in line
  // of sight. Guarded fighters can trade blows against a large boss.
  if(m&&!rune&&(!basic||!trap&&m.wind<=0&&m.move<=0)&&Math.abs(m.lane-b.lane)<48&&
     Math.abs(m.x-b.x)<b.cfg.range+(!basic&&m.boss?70:0)&&!firstWall(c.obstacles,b.x,b.lane,m.x,m.lane)) input.atk=true
  b.tick(tick,input)
 }
 return b.finished
}

const {supplies}=require('../assets/scripts/Content.ts')
let totalRooms=0,totalWalls=0
function checkMap(b){
 const {cells,end}=b.chambers
 for(const [i,cell] of cells.entries()){
  totalRooms++
  const walls=cell.obstacles
  totalWalls+=walls.length
  assert(walls.length>=2)
  const open=(x,y)=>assert(!firstWall(walls,x,y,x,y),'Blocked point '+[b.dungeon,i,x,y])
  // Each column leaves a passage and a whole free slice for changing lanes.
  // Together these imply connectivity of all free positions in the room.
  let last=106
  for(const w of walls){
   assert(w.left-last>=95)
   assert(Math.max(w.back-roomTop,roomBottom-w.front)>=90)
   const x=(w.left+w.right)/2,y=(w.front+w.back)/2
   assert.equal(limitX(walls,last,y,w.right+40),w.left)
   assert.equal(limitX(walls,w.right+40,y,last),w.right)
   if(w.back>roomTop)assert.equal(limitLane(walls,x,roomTop,roomBottom),w.back)
   if(w.front<roomBottom)assert.equal(limitLane(walls,x,roomBottom,roomTop),w.front)
   assert.equal(firstWall(walls,last,y,w.right+40,y),w)
   last=w.right
  }
  assert(last<cell.width-300)
  open(255,480)
  for(const d of cell.doors){
   const p=doorway(cells,i,d)
   open(p.x,p.y)
   open(p.x-d.dx*108,p.y-d.dy*52)
  }
  if(i===end)open(Math.round(cell.width*.49),383)
  else if(i>0){const p=platePosition(cell);open(p.x,p.y)}
  for(const m of b.mobs.filter(m=>m.cell===i)){
   assert(!firstWall(walls,m.x-36,m.lane,m.x+36,m.lane))
  }
 }
}
for(const id of ladder){
 const lv=entryLevel(id),j=lv<19?0:1,s=loadout(id,j,lv<3?-1:lv<9?0:lv<29?1:2)
 if(lv>=5)for(const item of s.gear.worn[j])s.gear.enhanced[item]=Math.min(5,Math.floor(lv/5))
 const b=new Battle(s,parentGate(id),noop,0,id>=22,false,true),path=b.chambers
 checkMap(b)
 assert(b.map.length>=3500&&b.foes.length>=12)
 const places=new Set(path.cells.map(c=>c.x+'_'+c.y))
 assert.equal(places.size,path.cells.length)
 assert(path.cells.some(c=>c.side))
 for(const [i,c] of path.cells.entries())for(const d of c.doors){
  const n=path.cells[d.to]
  assert(n.x===c.x+d.dx&&n.y===c.y+d.dy&&n.doors.some(e=>e.to===i))
 }
 b.travel(1);assert.equal(b.room,0)
 const res=rooms(b)
 console.log(id,lv,dungeonName(id),res,b.room,b.kills,b.mobs.length,Math.round(b.time),Math.round(100*b.hp/b.st.hp),b.remaining)
 assert.equal(res,1,dungeonName(id))
 assert(path.cells.every(c=>c.cleared))
 assert.equal(b.kills,b.mobs.length)
 assert.deepEqual(b.materials,supplies[ladder.indexOf(id)])
}
assert.equal(totalRooms,198)
console.log(totalRooms,'rooms,',totalWalls,'obstacles: entrances, switches, seals, spawn patrols, passages OK')
console.log('31 dungeons with entry-level fighters: full branches, backtracking, finale and material counts OK')
let raw=null
const store={getItem:()=>raw,setItem:(_,s)=>raw=s},g=new Game(store,noop,noop)
const press=k=>{g.key(k,true);g.key(k,false)},step=n=>{for(let i=0;i<n;i++)g.tick(1/60)}
press('KeyM');press('Enter')
const b=g.battle
assert(b.chambers&&!b.boss)
const before={time:b.time,x:b.x,cam:b.cam}
press('F2');g.key('ArrowRight',true);step(90);g.key('ArrowRight',false)
assert(g.inspectCam>before.cam)
assert.deepEqual({time:b.time,x:b.x,cam:b.cam},before)
press('Escape');assert.equal(g.inspectCam,null)
press('Enter');assert.equal(b.room,0)
g.key('ArrowUp',true);step(14);g.key('ArrowUp',false)
assert(b.y<466&&b.ground===0&&b.jumps===0)
press('Space');step(5);assert.equal(b.jumps,1)
const kill=()=>{for(const m of b.mobs)if(b.active(m))b.hit(m,1e5);step(65)}
kill()
assert(b.captain.hp>0&&!b.finished&&b.chamber.cleared)
b.x=b.exits.find(d=>d.to===3).x;g.key('ArrowUp',true);step(52);g.key('ArrowUp',false)
assert(b.chamber.side)
b.hp=Math.floor(b.st.hp/2)
press('KeyH');assert.equal(b.potions,2)
kill();assert.equal(b.potions,3)
b.potions=2
const tally=b.kills
press('Enter')
assert.equal(b.room,0);assert.equal(b.remaining,0)
g.act('door3');step(36)
assert.equal(b.remaining,0);assert.equal(b.kills,tally);assert.equal(b.potions,2)
press('Enter');press('Enter')
assert.equal(b.room,1);assert.equal(b.boss,null)
kill();press('Enter')
assert.equal(b.boss,b.captain)
assert(!b.finished);kill();assert.equal(b.finished,1)
g.road();press('KeyM');press('KeyX')
assert(new Game(store,noop,noop).save.platform)
press('Enter');assert(!g.battle.chambers)
const {passedTrial}=require('../assets/scripts/World.ts')
assert(passedTrial(5,{falls:0}))
assert(!passedTrial(5,{falls:0,chambers:{},branchClears:0}))
assert(passedTrial(5,{falls:0,chambers:{},branchClears:1}))
const test=new Battle(fresh(),0,noop,0,false,false,true)
test.danger(test.x,88,.19,'root',35,405)
for(let i=0;i<30;i++)test.tick(tick,{down:true})
assert.equal(test.hp,test.st.hp)
test.danger(test.x,88,.12,'root',35,test.lane)
for(let i=0;i<22;i++)test.tick(tick,{})
assert(test.hp<test.st.hp)
const trap=new Battle(loadout(1,0,0),1,noop,0,false,false,true)
trap.room=1
const plate=trap.switchPlate
trap.x=plate.x;trap.y=trap.lane=plate.y;trap.tick(tick,{})
assert(!trap.switchPlate)
console.log('Default controls, depth movement, switch plate, clear gates, branch trial, no respawn or carry-over and classic mode OK')
// Nine road gates provide a second entrance for room-mode vaults.
const {gates}=require('../assets/scripts/World.ts')
g.road();g.save.platform=false
for(const id of ladder.filter(i=>i>=22)){
 const gate=gates[parentGate(id)]
 g.world.warp(gate.x-64,gate.y+33);g.save.xp[0]=xp(entryLevel(id)-1)
 press('KeyZ');assert.equal(g.screen,'road')
 g.save.xp[0]=xp(entryLevel(id));press('KeyZ')
 assert.equal(g.battle.dungeon,id);assert(g.battle.chambers&&g.battle.vault)
 g.road()
}
console.log('9 vault gates reject ineligible heroes and enter the correct room layout at unlock level')
// Keep the reaction policy and opening seed identical. These are test timeouts,
// not in-game time limits. All three loadouts start unenhanced.
for(const q of [-1,1,2]){
 seed=992635
 const s=loadout(20,2,q)
 const b=new Battle(s,20,noop,0,false,false,true)
 const ok=rooms(b)
 console.log('Lv.59 / grade',q,'result',ok,'seconds',Math.round(b.time),'damage multiplier',b.output.toFixed(3))
 if(q===2)assert.equal(ok,1)
 else assert.notEqual(ok,1)
}

const wide=new Battle(fresh(),0,noop,0,false,false,true)
wide.tick(tick,{})
assert.equal(wide.foes.length,13)
assert(wide.foes.every(m=>m.awake===(m.pack===0)))
assert(!wide.mobs.some(m=>m.cell!==0&&m.awake))
wide.hp=100
wide.drink();wide.drink()
assert.equal(wide.potions,2)
assert.equal(wide.hp,100+Math.round(wide.st.hp*.34))
for(let i=0;i<120*4;i++)wide.tick(tick,steer(wide,wide.map.length-110,480))
assert(wide.cam>0&&wide.cam<=wide.map.length-1600)
assert(wide.foes.some(m=>m.pack===1&&m.awake))
assert(wide.foes.some(m=>m.pack===2&&!m.awake))
console.log('Pack activation, camera tracking and potion cooldown OK')
const edge=new Battle(fresh(),0,noop,0,false,false,true)
edge.x=edge.map.length-107
edge.tick(tick,{right:true})
edge.tick(tick,{right:true})
assert(edge.x<=edge.map.length-106)
edge.foes.forEach(m=>edge.hit(m,1e5))
for(let i=0;i<110;i++)edge.tick(tick,{right:true})
assert.equal(edge.room,1,'Visible right edge must still reach the next room')

const cover=new Battle(fresh(),0,noop,0,false,false,true)
const wall=cover.chamber.obstacles[1]
cover.x=wall.left-28
cover.face=1
for(let i=0;i<36;i++)cover.tick(tick,{right:true})
assert.equal(cover.x,wall.left,'Movement must stop at the palisade')
cover.x=wall.left-100
cover.shoot(wall.right+10,cover.lane-62,Math.PI,1200,25,'#fff','wave',8,false,false,cover.lane)
cover.shoot(cover.x,cover.lane-62,0,1200,25,'#fff','arrow',8,true,true)
for(let i=0;i<14;i++)cover.tick(tick,{})
assert(!cover.shots.some(s=>s.kind==='wave'||s.kind==='arrow'))
const runner=cover.foes[0]
runner.x=wall.right+40
runner.y=runner.lane=cover.lane
runner.move=runner.stun=runner.wind=runner.anim=0
runner.awake=true
for(let i=0;i<120*7&&runner.x>=wall.left;i++){
 cover.ai(runner,tick)
 assert(!firstWall(cover.chamber.obstacles,runner.x,runner.lane,runner.x,runner.lane))
}
assert(runner.x<wall.left,'Pursuit must go around the palisade')
console.log('Player movement, hostile wave, piercing arrow and enemy pursuit OK')
