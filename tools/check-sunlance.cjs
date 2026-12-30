// Real skill input, old saves, hit events and obstacle collision.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=(m,fn)=>m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)
const {fresh,heroes,needed,range,skillTime,defaultBar}=require('../assets/scripts/Content.ts')
const {Game}=require('../assets/scripts/Game.ts')
const {Battle}=require('../assets/scripts/Battle.ts')
const {sunRelease,sunGrip,sunId,sunIndex}=require('../assets/scripts/Sunlance.ts')
const {castPose}=require('../assets/scripts/Cast.ts')
const noop=()=>{},xp=lv=>range(lv-1).reduce((s,i)=>s+needed(i+1),0)
let raw
const game=()=>new Game({getItem:()=>raw,setItem:(_,s)=>raw=s},noop,noop)
const tap=(g,key)=>{g.key(key,true);g.key(key,false)}
const knight=fresh()
knight.hero=7;knight.xp[7]=xp(60);knight.trials[7]=3
assert.equal(heroes[7].skills[4][3],'dragon')
assert.equal(heroes[7].skills[5][1],sunId)
assert.equal(heroes[8].skills[0][1],40)
assert.equal(knight.bars[7][5],5)
knight.skills[7]=[3,3,3,3,3]
knight.bars[7]=[-1,1,2,3,4,0,-1,-1,-1,-1,-1]
raw=JSON.stringify(knight)
const g=game()
assert.deepEqual(g.save.skills[7],[3,3,3,3,3,0])
assert.deepEqual(g.save.bars[7],[5,1,2,3,4,0,-1,-1,-1,-1,-1])
tap(g,'KeyH')
for(let n=0;n<3;n++)tap(g,'Digit6')
assert.equal(g.save.skills[7][5],3)
g.pointer('move',1,450,533)
assert.equal(g.bookRow,5)
tap(g,'KeyG')
const gg=game()
assert.equal(gg.save.bars[7][10],5)
assert.equal(gg.save.bars[7][5],0)
assert.equal(gg.save.skills[7][5],3)
tap(gg,'KeyH');gg.act('resetBar')
assert.deepEqual(gg.save.bars[7],defaultBar(7))
const save=gg.save
const freshFight=()=>new Battle(save,0,noop)
const b=freshFight();b.press('y')
assert.equal(b.cool[5],skillTime(save,5,3))
assert.equal(b.cool[4],0)
assert.equal(b.lastPose,'skill6')
assert.equal(sunIndex(sunRelease-.001),6)
assert.deepEqual(castPose(7,{action:'skill6',phase:sunRelease}).cell.slice(8),sunGrip)
const locked=freshFight();locked.save.skills[7][5]=0;locked.press('y')
assert.equal(locked.cool[5],0);assert(!locked.shots.length)
locked.save.skills[7][5]=3
for(const offset of [600,120,5,-400,-118]){
 for(const air of [false,true]){
    const f=new Battle(save,20,noop,40),m=f.foes[0],dt=1/120
    f.x=m.x-offset;f.face=-Math.sign(offset);m.stun=6;m.cd=10
    if(air){f.press('jump');for(let i=0;i<8;i++)f.tick(dt,{})}
    const hp=m.hp,bolts=new Set(),t0=f.time
    f.press('y')
    let airborne=false,fly=false
    for(let i=0;i<260;i++){
        f.tick(dt,{})
        const shot=f.shots.find(s=>s.sun)
        if(f.time-t0<sunRelease*f.poseDuration-1e-6){assert(!shot);assert.equal(m.hp,hp)}
        if(shot){
            assert.equal(shot.channel,sunId)
            assert.equal(Math.sign(shot.vx),Math.sign(offset))
            assert.equal(f.face,Math.sign(offset))
            fly=true
            if(f.ground<0)airborne=true
        }
        for(const e of f.fx)if(e.kind==='solarBolt')bolts.add(e.dx)
    }
    assert(fly);if(air)assert(airborne)
    assert.deepEqual([...bolts],[0,1,2]);assert.equal(f.combo,4)
    assert(m.hp<hp);assert(!f.shots.some(s=>s.sun))
 }
}
// Isolate a room with two visible targets, one protected target and one out of range.
for(const blocked of [false,true]){
 const f=new Battle(save,0,noop,0,false,false,true),lane=474
 const base=f.foes[0]
 const foe=(x,y=lane)=>({...base,x,y,lane:y,cell:f.room,awake:true,reserve:false,hp:1e6,max:1e6,stun:5,cd:6})
 const victims=[foe(555),foe(680),foe(736),foe(935)]
 f.occupants[f.room]=victims
 f.x=227;f.face=1;f.y=f.lane=lane
 f.chamber.obstacles=[{left:blocked?441:696,right:blocked?505:711,back:430,front:507}]
 f.press('y')
 for(let i=0;i<277;i++)f.tick(1/120,{})
 const damaged=victims.map(m=>m.hp<m.max)
 assert.deepEqual(damaged,blocked?[false,false,false,false]:[true,true,false,false])
}
console.log('Sunlance: save migration, Y/G swaps, cooldown, level gate, 10 near/far/air trajectories, 1+3 hits, splash and cover OK')
