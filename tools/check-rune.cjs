// PC input and save regression tests. Use the public input path whenever possible.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Game}=require('../assets/scripts/Game.ts')
const {Battle}=require('../assets/scripts/Battle.ts')
const {canDoubleJump,grantRoute,windRune,needed,range,fresh,resonates,migrate}=require('../assets/scripts/Content.ts')
const xp=lv=>range(lv-1).reduce((n,i)=>n+needed(i+1),0)
let raw=null,g
const noop=()=>{},sfx=[]
function load(){g=new Game({getItem:()=>raw,setItem:(_,v)=>raw=v},k=>sfx.push(k),noop)}
const tap=k=>{g.key(k,true);g.key(k,false)}
const step=n=>{for(let j=0;j<n;j++)g.tick(1/120)}
load()
tap('KeyJ');tap('KeyR')
assert.match(g.notice,/解锁/);assert(!canDoubleJump(g.save))
g.save.xp[0]=xp(9)
assert(!canDoubleJump(g.save))
tap('KeyR');assert(canDoubleJump(g.save))
load();assert(canDoubleJump(g.save))
tap('KeyJ');assert.notEqual(g.chosen,windRune)
tap('KeyR');load();assert(!canDoubleJump(g.save))
g.save.xp[0]=0;grantRoute(g.save,3)
assert(!canDoubleJump(g.save))
tap('KeyJ');tap('KeyR');tap('Escape')
assert(canDoubleJump(g.save))
g.act('hero4');assert.equal(g.save.hero,4);assert(!canDoubleJump(g.save))
g.act('hero0');assert(canDoubleJump(g.save))
assert(!resonates([windRune,0],0))
const full=fresh()
full.kits[0]=[0,1];full.relics[0]=full.relics[1]=true;full.xp[0]=xp(60)
raw=JSON.stringify(full);load();tap('KeyJ');tap('KeyR')
assert.deepEqual(g.save.kits[0],[0,1]);assert.match(g.notice,/槽位已满/)
assert(!canDoubleJump(g.save))
const locked=fresh();locked.kits[0]=[windRune];assert.deepEqual(migrate(locked).kits[0],[])
const old=fresh();delete old.completed;old.stars=[2,0,3,1];old.gold=555
raw=JSON.stringify(old);load()
assert.deepEqual(g.save.completed.slice(0,4),[true,false,true,true])
assert(!canDoubleJump(g.save));assert(!('stars' in JSON.parse(raw)));assert.equal(g.save.gold,555)
console.log('Rune unlock, class-specific choice, save migration, capacity and resonance OK')
for(const mode of ['road','chambers','platform','training','vault','epic']){
 for(const equipped of [false,true]){
  raw=null;load()
  if(mode==='epic'){g.save.trials[1]=3;g.save.hero=1}
  g.save.xp[g.save.hero]=xp(60)
  if(equipped){tap('KeyJ');tap('KeyR');tap('Escape')}
  assert.equal(canDoubleJump(g.save),equipped)
  if(mode==='training')tap('KeyG')
  else if(mode==='epic'){tap('KeyL');tap('Enter')}
  else if(mode!=='road'){g.save.platform=mode!=='chambers';g.play(mode==='vault')}
  const b=g.battle
  if(mode!=='road'){
   assert.equal(g.screen,'fight')
   assert.equal(!!b.chambers,mode==='chambers')
   assert.equal(!!b.training,mode==='training')
   assert.equal(!!b.epic,mode==='epic')
   assert.equal(!!b.vault,mode==='vault')
  }
  const k=mode==='training'||mode==='platform'?'KeyC':'Space'
  sfx.length=0
  g.key(k,true);step(14);g.key(k,true,true);step(5);g.key(k,false)
  assert(!sfx.includes('airJump'))
  tap(k);step(4);tap(k);step(3)
  assert.equal(sfx.filter(x=>x==='airJump').length,Number(equipped),mode)
  if(b)assert.equal(b.jumps,equipped?2:1)
  step(175)
  if(b)assert.equal(b.jumps,0)
  else assert.equal(g.world.height,0)
  tap(k);step(18);tap(k);step(2)
  assert.equal(sfx.filter(x=>x==='airJump').length,equipped?2:0,mode)
 }
}
console.log('Jump, air press, repeat guard, third press and landing reset in six modes OK')
for(const armed of [false,true]){
 const s=fresh();s.xp[0]=xp(60);if(armed)s.kits[0]=[windRune]
 const b=new Battle(s,0,noop)
 b.ground=-1;b.coyote=0;b.y-=100;b.jumps=0
 b.press('jump');b.physics(1/120,{})
 assert.equal(b.vy<0,armed)
 b.press('jump');b.physics(1/120,{})
 if(armed)assert.equal(b.jumps,2)
 const c=new Battle(s,0,noop)
 c.ground=-1;c.coyote=.08;c.y-=30
 c.press('jump');c.physics(1/120,{})
 assert.equal(c.jumps,1)
 c.press('jump');c.physics(1/120,{})
 assert.equal(c.jumps,armed?2:1)
 for(const hero of [0,4,6]){
  const player=fresh();player.hero=hero;player.xp[hero]=xp(60)
  if(armed)player.kits[hero]=[windRune]
  const t=new Battle(player,6,noop,13)
  const advance=n=>{for(let j=0;j<n;j++)t.tick(1/120,{})}
  t.press('jump');advance(9)
  if(armed){t.press('jump');advance(3)}
  t.press('e');advance(45)
  assert.equal(t.lastPose,'skill3')
  const before=t.vy;t.press('jump');advance(1)
  assert(t.vy>=before);assert.equal(t.jumps,armed?2:1)
 }
}
console.log('Leaving ledges, grace jump and airborne skills cannot bypass rune choice OK')

