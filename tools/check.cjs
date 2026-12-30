// Run 'node tools/check.cjs' with TypeScript installed. No DOM or Cocos runtime required.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Battle}=require('../assets/scripts/Battle.ts'),{Game}=require('../assets/scripts/Game.ts')
const {course,heroes,stats,fresh,range,stageCode,isArena,bestiary}=require('../assets/scripts/Content.ts')
const {frames}=require('../assets/scripts/Frames.ts')
const {entryLevel,skillLevels}=require('../assets/scripts/Dungeons.ts')
const {fitSkills,needed,windRune}=require('../assets/scripts/Content.ts')
const {receive,optimize,codeFor,advanced}=require('../assets/scripts/Gear.ts')
const xpFor=n=>range(n-1).reduce((x,j)=>x+needed(j+1),0)
function readyActor(id=0,lv=60,s=fresh()){
 s.hero=id;s.xp[id]=xpFor(lv);s.auto=true;s.skills[id]=[3,3,3,3,3];fitSkills(s,id)
 const pro=advanced.includes(id)
 if(pro)s.trials[id]=3
 for(let p=0;p<10;p++)receive(s.gear,codeFor(id,p,pro?2:1))
 optimize(s,lv)
 return s
}
let seed=79173
Math.random=()=>(seed=seed*16807%2147483647)/2147483647
const tick=1/120,noop=()=>{},all=new Set()
assert.equal(frames.length,70)
assert.equal(heroes.length,12)
assert.equal(bestiary.length,58)
for(let n=0;n<22;n++){
 const map=course(n);map.spawns.forEach(m=>all.add(m.id))
 assert(map.loot.every(l=>l.type==='potion'||l.type==='rune'))
}
assert([66,67,68].every(n=>!all.has(n)))
function endgame(){
 const s=fresh();s.hero=2;s.xp[2]=33000;s.trials[2]=3;return s
}
let raw=null
const store={getItem:()=>raw,setItem:(_,v)=>raw=v}
const g=new Game(store,noop,noop);g.save.auto=true;g.save.platform=true
// Drive real controls. Aim at a landing, not a time script, so that moving
// platforms, stomps, knock-ups and landing on a side ledge are all exercised.
function expedition(b){
 const terrain=b.map.decks.filter(d=>d.type!=='ledge')
 const direction=n=>({right:n>0,left:n<0})
 let target=null
 for(let frame=0;frame<120*230&&!b.finished;frame++){
  const d=b.map.decks[b.ground], seal=b.barrier, w=b.warden
  const room=seal&&!seal.clear
  const defend=w&&b.x>=b.map.decks[w.deck].x+18
  const foes=b.near(1850)
  let m=room?foes[0]:defend?w:undefined
  let dir=1
  if(m){
   target=null
   const dx=m.x-b.x
   dir=Math.abs(dx)>85?Math.sign(dx):0
   if(Math.abs(dx)<220){
    for(let i=0;i<5;i++)if(b.rank(i)&&b.cool[i]<=0&&b.castUntil<=b.time){b.skill(i);break}
   }
   if(d&&b.hazards.some(h=>h.left<.32&&Math.abs(h.x-b.x)<h.r+10))b.press('jump')
   if(d&&b.y<m.y-135&&d.type==='ledge')dir=b.x<d.x+d.w*.5?-1:1
  }else if(room){
   const rune=seal.rune
   dir=0
   if(!b.ambush && rune&&!rune.got){
    const dx=rune.x-b.x
    dir=Math.abs(dx)>14?Math.sign(dx):0
    if(d&&Math.abs(dx)<55)b.press('jump')
   }
  }else{
   if(d){
    target=null
    const next=terrain.find(p=>p.x>d.x+d.w+5)
    if(next&&(d.type!=='ledge'||next.x-b.x<328)&&b.x>=d.x+d.w-58){target=next;b.press('jump')}
   }else{
    if(b.vy<-900)target=terrain.find(p=>p.x>b.x+86)
    if(!target)target=terrain.find(p=>p.x+p.w>b.x+56)
    if(target){
     if(b.x>target.x+target.w-78&&b.y<target.y)dir=0
    }
   }
   if(foes.length&&b.near(360).length&&b.cool[0]<=0)b.press('q')
  }
  b.tick(tick,direction(dir))
 }
 if(b.finished!==1)console.log('stalled',b.room,Math.round(b.x),Math.round(b.y),b.hp,b.barrier,b.near(1800).map(m=>[m.id,m.hp,Math.round(m.x),Math.round(m.y)]),b.ground)
 return b.finished
}
function fight(b){
 for(let frame=0;frame<120*125&&!b.finished;frame++){
  const m=b.boss,dist=m.x-b.x
  const reach=b.cfg.range,move=Math.abs(dist)>reach*.85
  if(Math.abs(dist)<b.cfg.range+35){
   if(b.cool[0]<=0)b.press('q')
   if(b.cool[1]<=0&&b.time>1)b.press('w')
   for(let j=2;j<5;j++)if(b.rank(j)&&b.cool[j]<=0&&b.castUntil<b.time){b.skill(j);break}
  }
  // Respond to telegraphs without a defensive movement skill.
  const danger=b.hazards.find(h=>h.left<.38&&Math.abs(h.x-b.x)<h.r+12)
  const shot=b.shots.some(s=>!s.owner&&Math.abs(s.x+.24*s.vx-b.x)<s.r+26&&Math.abs(s.y+.24*s.vy-b.y+62)<s.r+60)
  if((danger||shot)&&b.ground>=0)b.press('jump')
  // Ranged characters can keep shooting while walking away from the boss.
  const back=b.cfg.range>300&&Math.abs(dist)<reach*.68
  let direction=move?Math.sign(dist):back?-Math.sign(dist):0
  // The high pillars exceed a single jump. Leave the marked zone on foot.
  const pillar=b.hazards.filter(h=>!['slam','pool','root'].includes(h.kind)&&h.left<.8&&Math.abs(h.x-b.x)<h.r+36)
     .sort((a,c)=>a.left-c.left)[0]
  if(pillar){
   direction=b.x<pillar.x?-1:1
   if(pillar.x-pillar.r<70)direction=1
   if(pillar.x+pillar.r>b.map.length-70)direction=-1
  }
  b.tick(tick,{left:direction<0,right:direction>0})
 }
 return b.finished
}
for(let i=0;i<22;i++){
 assert.equal(g.save.unlocked,i)
 const lv=entryLevel(i)
 readyActor(lv<19?0:1,lv,g.save)
 if(lv>=6)for(const item of g.save.gear.worn[g.save.hero])g.save.gear.enhanced[item]=Math.min(5,Math.floor(lv/6))
 g.save.stage=i;g.play();const b=g.battle
 if(b.map.arena)fight(b);else expedition(b)
 console.log(stageCode(i),'result',b.finished,'secs',b.time.toFixed(1),'hp',b.hp,'hurt',b.damageTaken,'kills',b.kills,'falls',b.falls,'coins',b.coins,'x',Math.round(b.x))
 assert.equal(b.finished,1)
 g.collect();assert.deepEqual(g.save,new Game(store,noop,noop).save)

}
let passed=0,proWins=0
for(let id=0;id<12;id++){
 const s=readyActor(id);for(const item of s.gear.worn[id])s.gear.enhanced[item]=5
 for(const stage of [6,13,20,21]){
  s.auto=true
  const b=new Battle(s,stage,noop);if(fight(b)===1){passed++;if(advanced.includes(id))proWins++}
  else console.log('lost',id,stage,b.boss.hp)
  assert.ok(Number.isFinite(b.hp)&&Number.isFinite(b.boss.hp))
 }
}
console.log('Class and boss trials won',passed,'/48')
const b=new Battle(readyActor(0,3),1,noop);b.press('jump');b.tick(tick,{});assert.ok(b.vy<0);b.press('jump');b.tick(tick,{});assert.equal(b.jumps,1)
b.x=b.map.checkpoint;b.y=b.map.checkY;b.tick(tick,{});assert.ok(b.lit);b.y=858;b.tick(tick,{});assert.equal(b.x,b.map.checkpoint);assert.equal(b.falls,1)
const p=new Game(store,noop,noop);p.play();p.key('Escape',true);assert.equal(p.screen,'pause');p.key('Escape',true);assert.equal(p.screen,'fight')
p.battle.hurtHero(10000);for(let i=0;i<90;i++)p.tick(1/60)
assert.equal(p.screen,'result');p.act('play');assert.ok(p.battle.hp>0)
console.log('Content, progression, saves, jump, checkpoint, restart OK')
assert.equal(proWins,32,'All promoted jobs with rare gear should clear the four boss arenas')
const stomp=new Battle(readyActor(0,3),1,noop)
const slime=stomp.mobs[0]
stomp.x=slime.x;stomp.y=slime.y-slime.height*.78-1;stomp.vy=275;stomp.ground=-1;stomp.tick(tick,{})
assert.ok(stomp.vy<0&&slime.hp<slime.max)
const a=new Game(store,noop,noop)
a.go('journey');a.act('level0');a.play()
a.pointer('down',1,196,590);a.controls=[{x:999,y:575,w:95,h:95,action:'padjump'}]
a.pointer('down',2,1045,620);a.tick(1/30)
assert.ok(a.battle.x>165&&a.battle.vy<0)
a.pointer('up',1,196,590);a.pointer('up',2,1045,620)
assert.ok(!a.stick&&!a.held.size)
console.log('Stomp, simultaneous move + jump, input cleanup OK')
// Check bow release within one simulation step. Disabling auto isolates a single shot.
const {solve}=require('../assets/scripts/Skeleton.ts')
const {bowRelease}=require('../assets/scripts/Tracks.ts')
for (const id of [4,5]){
 const s=readyActor(id);s.auto=false
 const b=new Battle(s,1,noop);b.mobs=[];b.normal(true)
 const aim=solve(id,{action:'attack',phase:.56,time:.3})
 assert.ok(aim.grip.x-aim.nock.x>54 && aim.elbowR.x<aim.nock.x-19)
 assert.ok(Math.abs(aim.nock.y-aim.grip.y)<5)
 for(let f=0;f<120&&!b.shots.length;f++)b.tick(1/120,{})
 assert.equal(b.shots[0].kind,'arrow')
 assert.ok(Math.abs(b.time-heroes[id].interval*bowRelease)<1/120+.00001)
 const v=new Battle(s,1,noop);v.mobs=[];v.skill(0)
 for(let f=0;f<83;f++)v.tick(1/120,{})
 assert.equal(v.shots.length,id===4?5:1)
}
console.log('Bow draw, release, frost shot and five-arrow volley OK')
const {strideLength}=require('../assets/scripts/Tracks.ts')
let maxSlip=0
for(let n=0;n<=1000;n++){
 const phase=n/1000
 const b=solve(0,{action:'run',phase,time:phase*.548})
 if(phase<=.36){
  const a=b.ankleL,r=Math.max(0,a.a)
  const dx=a.x+14*Math.cos(r)-7.25*Math.sin(r)+strideLength*phase-40
  const dy=a.y+14*Math.sin(r)+7.25*Math.cos(r)
  maxSlip=Math.max(maxSlip,Math.hypot(dx,dy))
 }
 if(phase===.44||phase===.94) for(const a of [b.ankleL,b.ankleR]){
   for(const dx of [-6,14])assert(a.y+dx*Math.sin(a.a)+7.25*Math.cos(a.a)<-4)
 }
}
console.log('Peak stance error (rig units):',maxSlip.toFixed(3))
assert(maxSlip<1.2)

// Sound regression tests run on Battle's real event queue, without a Web Audio device.
const bank=require('../assets/resources/foley.json')
const sounds=[]
function logSound(k){
 assert.ok(bank[k], 'Missing WAV for '+k)
 sounds.push(k)
}
for(const [key,data] of Object.entries(bank)){
 const pcm=Buffer.from(data,'base64')
 assert.equal(pcm.toString('ascii',0,4),'RIFF',key)
 assert.equal(pcm.toString('ascii',8,12),'WAVE',key)
 assert.equal(pcm.readUInt16LE(20),1);assert.equal(pcm.readUInt16LE(22),1)
 assert.equal(pcm.readUInt32LE(24),22050);assert.equal(pcm.readUInt16LE(34),16)
 assert.equal(pcm.readUInt32LE(40),pcm.length-44)
 assert(pcm.subarray(44).some(x=>x>0))
}
function simulate(b,n,keys={}){for(let i=0;i<n;i++)b.tick(tick,keys)}
for(let h=0;h<12;h++){
 const s=readyActor(h);s.auto=false
 for(let j=0;j<4;j++)assert(bank['v'+h+'_'+j])
 const b=new Battle(s,1,logSound);b.mobs=[]
 sounds.length=0;b.press('atk');simulate(b,90)
 assert(sounds.includes('v'+h+'_1'))
 assert(!sounds.some(k=>k.endsWith('Hit')||k==='crush'||k==='stab'))
 if(h===4||h===5)assert(sounds.indexOf('loose')>sounds.indexOf('draw'))
 simulate(b,470,{atk:true})
 assert(sounds.includes('v'+h+'_0'))
 assert(sounds.filter(k=>/^v\d/.test(k)).length===2)
 for(let i=0;i<2;i++){
  sounds.length=0;b.skill(i);simulate(b,190)
  assert(sounds.includes('v'+h+'_'+(i+2)))
  assert(sounds.includes('cast_'+heroes[h].skills[i][3]))
 }
 const duel=new Battle(s,6,logSound)
 duel.hit(duel.boss,1.5)
 assert(sounds.some(k=>k.endsWith('Hit')||k==='crush'||k==='stab'))
}
for(const n of [1,8,15,21]){
 const s=readyActor();s.auto=false;s.kits[0]=[windRune]
 const b=new Battle(s,n,logSound)
 b.mobs=[];b.captain=null;b.map.loot=[];b.map.decks=[{...b.map.decks[0],x:0,w:3000}]
 sounds.length=0;simulate(b,120)
 assert(!sounds.some(k=>k.startsWith('step')))
 simulate(b,105,{right:true})
 const steps=sounds.filter(k=>k.startsWith('step'))
 assert(steps.length>=3 && steps.length<=5)
 assert(steps.every((k,i)=>k.startsWith('step'+Math.floor(n/7)) && k!==steps[i-1]))
 sounds.length=0;b.press('jump');simulate(b,24,{right:true});b.press('jump');simulate(b,72,{right:true})
 assert(sounds.includes('jump')&&sounds.includes('airJump')&&!sounds.some(k=>k.startsWith('step')))
 simulate(b,98);assert(sounds.includes('landHeavy'))
 sounds.length=0;b.press('dash');simulate(b,15,{})
 assert(!sounds.includes('dash'))
}
const quick=new Battle(readyActor(0,3),1,logSound)
sounds.length=0;quick.press('atk');quick.press('q');simulate(quick,30)
assert(!sounds.includes('v0_1')&&sounds.includes('v0_2'))
console.log(Object.keys(bank).length+' WAV files OK. 12 classes, 24 skills, swing vs impact, voice priority, 4 terrains, airborne OK')

// 1.0.5. Keep the central stage intact and invert the same fit for input.
const {fitWindow,pointAt}=require('../assets/scripts/Viewport.ts')
for(const [w,h,l,r,t,b,x,y] of [
 [852,393,59,793,0,372,698,38],[852,393,0,393,59,818,698,38],
 [932,430,59,873,0,409,773,42],[734,343,0,734,0,343,636,40],
 [568,320,0,568,0,320,474,41],[960,412,0,922,0,394,824,42],
 [1024,768,0,1024,0,748,922,46],[884,740,16,868,0,716,774,48],
 [1280,720,0,1280,0,720,0,0]]){
 const v=fitWindow(w,h,{left:l,right:r,top:t,bottom:b},{left:x,bottom:y},true)
 assert(v.left<=.001 && v.right>=1279.999 && v.top<=.001 && v.bottom>=719.999)
 assert(v.capY<=100.001)
 for(const [x,y] of [[0,0],[1280,720],[v.joyX,v.joyY],[1182+v.inset,581+v.down]]){
  const pt=pointAt(v,(x*v.scale+v.ox)/w,(y*v.scale+v.oy)/h)
  assert(Math.hypot(x-pt.x,y-pt.y)<1e-5)
 }
 if(w===852){assert(v.ox>59);assert(v.oy+720*v.scale<=372.01)}
}
const {upperLeg,lowerLeg}=require('../assets/scripts/Tracks.ts')
const angle=(a,b)=>Math.atan2(b.x-a.x,b.y-a.y)*180/Math.PI
let bendMin=180,bendMax=0,peakChange=0
for(let hero=0;hero<12;hero++){
 let prev,peakUpper=-1e4,peakLower=-1e4,uPhase=0,lPhase=0
 for(let i=0;i<=200;i++){
  const phase=i/200,st={action:'run',phase,time:phase*.548}
  const b=solve(hero,st)
  const movingAttack=solve(hero,{...st,action:'attack',speed:1,stride:phase})
  for(let side of ['L','R']){
   const h=b['hip'+side],k=b['knee'+side],a=b['ankle'+side]
   assert(Math.abs(Math.hypot(k.x-h.x,k.y-h.y)-upperLeg)<.0001)
   assert(Math.abs(Math.hypot(a.x-k.x,a.y-k.y)-lowerLeg)<.0001)
   assert(Math.hypot(k.x-movingAttack[k.name].x,k.y-movingAttack[k.name].y)<.0001)
   const u=angle(h,k),l=angle(k,a),bend=u-l
   bendMin=Math.min(bendMin,bend);bendMax=Math.max(bendMax,bend)
   if(side==='L'){
    if(phase>.60 && u>peakUpper){peakUpper=u;uPhase=phase}
    if(phase>.60 && l>peakLower){peakLower=l;lPhase=phase}
    if(prev!=null)peakChange=Math.max(peakChange,Math.abs(prev-bend))
    prev=bend
    if(phase>.36 && phase<1){
     for(const dx of [-6,14])assert(a.y+dx*Math.sin(a.a)+7.25*Math.cos(a.a)<.01)
    }
   }
  }
 }
 assert(lPhase>uPhase+.07)
}
assert(bendMin>12 && bendMax<125 && peakChange<4)
console.log('Viewport and inverse touch mapping OK. Twelve rigs, thigh lead, stride continuity and attack blending OK. Knee range',bendMin.toFixed(1),bendMax.toFixed(1))

// Validate the actions against the simulation and bank, not just their metadata.
const {points,cooldown}=require('../assets/scripts/Content.ts')
const {moveOf,attacks}=require('../assets/scripts/Tactics.ts')
const {beastBones,beastMesh}=require('../assets/scripts/Beasts.ts')
const {PoseMixer}=require('../assets/scripts/Skeleton.ts')
assert.equal(attacks.length,58)
assert.equal(new Set(attacks.map(a=>a[0])).size,58)
const outcome=new Set(),nodes=[],digit=['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY']
for(let i=0;i<12;i++){
 const settings=new Game({getItem:()=>null,setItem:noop},logSound,noop)
 const s=settings.save;s.hero=i
 assert.equal(heroes[i].skills.length,i===7?6:5)
 assert.equal(points(s),0);settings.key('KeyH',true);settings.key('Digit3',true)
 assert.equal(s.skills[i][2],0);settings.act('learn3');assert.equal(s.skills[i][3],0)
 settings.act('resetSkills');assert.equal(points(s),0)
 s.xp[i]=200000
 for(let j=0;j<heroes[i].skills.length;j++){
   for(let r=s.skills[i][j];r<3;r++)settings.act('learn'+j)
   assert.equal(s.skills[i][j],3)
   assert(cooldown(i,j,3)<cooldown(i,j,1))
   const mix=new PoseMixer()
   for(let f=0;f<40;f++){
     const pose={action:f<5?'run':'skill'+(j+1),time:f/60,phase:f/40,speed:f<5?1:0}
     const sk=mix.mix(solve(i,pose),pose)
     for(const joint of Object.values(sk))assert(Number.isFinite(joint.x+joint.y+joint.a))
   }
   sounds.length=0
   settings.practice(13);const z=settings.battle;z.mobs[0].x=z.x+114
   z.hp=Math.round(z.st.hp*.7)
   const hp=z.hp
   settings.key(digit[j],true)
   assert.equal(z.cool[j],1.25);assert.equal(z.lastPose,'skill'+(j+1))
   const before=z.mobs[0].hp
   for(let t=0;t<116;t++){z.mobs[0].cd=10;z.tick(tick,{})}
   assert(z.mobs[0].hp<before||z.hp>hp||z.buff>0||z.guard>0||z.reflect>0||z.shots.length>0,heroes[i].name+heroes[i].skills[j][0])
   assert.equal(s.gold,0);assert.equal(s.unlocked,0)
   assert(sounds.length>0);outcome.add(i+'-'+j)
 }
 assert.equal(points(s),0)
}
assert.equal(outcome.size,61)
for(let id=12;id<70;id++){
 const sk=beastBones(id,{action:'run',time:.21,phase:.34})
 const mesh=beastMesh(id);nodes.push(Object.keys(sk).length)
 assert(mesh.vertices.length>=120)
 for(const v of mesh.vertices)assert(Math.abs(v.weights.reduce((z,w)=>z+w[1],0)-1)<1e-6)
 const b=new Battle(endgame(),id===69?21:id===68?20:id===67?13:6,logSound,id),m=b.mobs[0]
 m.x=b.x+65;m.cd=.01
 const step=b.castEnemy.bind(b)
 let times=0
 b.castEnemy=(m)=>{times++;step(m)}
 simulate(b,600)
 assert(Number.isFinite(m.x+m.y+b.hp))
 if(id<66)assert(times>0,'untriggered '+id+' '+moveOf(id)[0])
 else assert(m.pattern>=2)
 assert(b.damageTaken>0,'No damage from '+id+' '+moveOf(id)[0])
}
console.log('61 actions applied. 58 opponents cast moves. Nodes per enemy',Math.min(...nodes),Math.max(...nodes))
const gg=new Game(store,noop,noop)
gg.act('resetSkills');gg.act('learn4')
assert.deepEqual(gg.save.skills,new Game(store,noop,noop).save.skills)
const tr=new Battle(fresh(),0,noop)
tr.x=tr.map.gate;tr.tick(tick,{})
assert(tr.x<=tr.barrier.end && !tr.finished)
tr.press('dash');tr.hurtHero(70);assert.equal(tr.hp,tr.st.hp-70)
assert(!('dodgeReward' in tr)&&!('dash' in tr))
console.log('Skill saves, free reset, gate and damage with retired input OK')
let upright=0
for(let i=0;i<12;i++)for(let n=0;n<60;n++){
 const sk=solve(i,{action:'idle',phase:n/60,time:n/25})
 for(let side of ['L','R']){
  const hip=sk['hip'+side],knee=sk['knee'+side],ankle=sk['ankle'+side]
  const delta=Math.abs(angle(hip,knee)-angle(knee,ankle))
  upright=Math.max(upright,delta)
  assert(Math.abs(ankle.y+7.25)<.01)
 }
}
assert(upright<.25)
console.log('12 idle poses: maximum flexion '+upright.toFixed(3)+' degrees. Feet planted.')
// Hold an arrow through a jump. OS key repeats must not trigger the air jump.
for(const training of [false,true]){
 const game=new Game({getItem:()=>null,setItem:noop},noop,noop)
 game.save.platform=true
 game.key(training?'KeyG':'Enter',true)
 if(!training){for(let j=0;j<240;j++)game.tick(1/60);assert.equal(game.world.near?.stage,0);game.key('KeyE',true)}
 const b=game.battle,initial=b.x
 const advance=n=>{for(let i=0;i<n;i++)game.tick(1/60)}
 game.key('ArrowLeft',true);advance(10)
 assert(b.x<initial)
 game.key('ArrowLeft',false);game.key('ArrowRight',true)
 game.key('KeyD',true);game.key('KeyD',false);advance(20)
 assert(b.x>initial)
 const start=b.x,ground=b.y
 game.key('KeyC',true);advance(6)
 game.key('KeyC',true,true);advance(6)
 assert(b.x>start&&b.y<ground&&b.jumps===1)
 game.key('KeyC',false);game.key('KeyC',true);advance(1)
 assert.equal(b.jumps,1)
 game.key('KeyC',false);game.key('ArrowRight',false);advance(8)
 assert(!game.keys.right&&!game.keys.jump)
 game.key('ArrowLeft',true);game.blur();assert(!game.keys.left)
}
console.log('Arrow movement, running jumps, jump repeat guard, single jump and key release OK')
// The offline player and Web build share this table of regions.
{
 const {spells,foeSigns,sign}=require('../assets/scripts/Arcana.ts')
 const {beastPage,faces}=require('../assets/scripts/Frames.ts')
 const {art}=require('../assets/scripts/Content.ts')
 const unique=rows=>new Set(rows.map(({shape,main,edge,count})=>[shape,main,edge,count].join('/'))).size
 assert.equal(unique(spells),60);assert.equal(unique(foeSigns),58)
 assert.deepEqual(heroes.flatMap(h=>h.skills.map(s=>s[1])).sort((a,b)=>a-b),Array.from({length:61},(_,i)=>i))
 const png=name=>{
   assert(art.includes(name))
   const bytes=fs.readFileSync(__dirname+'/../assets/resources/'+name+'.png')
   return [bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes[25]]
 }
 const {pageNames,heroImage,enemyImage}=require('../assets/scripts/Arcana.ts')
 const {regions}=require('../assets/scripts/TextureRegions.ts')
 assert.equal(regions.length,10)
 pageNames.forEach((name,n)=>{
  const [w,h,type]=png(name)
  assert.equal(type,6)
  assert.equal(regions[n].length,16)
  for(const [x,y,d,e] of regions[n])assert(x>=0&&y>=0&&d>240&&e>240&&x+d<=w&&y+e<=h)
 })
 const heroTiles=Array.from({length:60},(_,j)=>heroImage(j))
 const enemyTiles=Array.from({length:58},(_,j)=>enemyImage(j+12,j===57?2:1))
 assert.equal(new Set([...heroTiles,...enemyTiles]).size,118)
 for(const i of heroTiles)assert(i>=16&&i<80)
 for(const i of enemyTiles)assert(i>=80&&i<144)
 for(let boss=66;boss<=69;boss++)
  assert.equal(new Set([0,1,2].map(n=>enemyImage(boss,n))).size,3)
 console.log('10 RGBA pages, 160 regions, 60 hero casts and 58 enemy signatures. All texture mappings valid.')
 for(let i=0;i<3;i++)assert(png('ui'+i)[0]>1000)
 const pages=new Map()
 for(let i=12;i<70;i++){
  const page=beastPage(i)
  if(!pages.has(page))pages.set(page,png(page))
  const [w,h,channels]=pages.get(page),[x,y,sw,sh]=frames[i]
  assert.equal(channels,6);assert(x>=0&&y>=0&&sw>0&&sh>0&&x+sw<=w&&y+sh<=h)
  assert(faces[i-12][0]<50)
  const test=new Battle(endgame(),i===66?6:i===67?13:i===68?20:i===69?21:6,noop,i)
  const foe=test.mobs[0];foe.cd=10
  for(const dir of [1,-1]){
   test.x=foe.x+dir*140;test.tick(tick,{})
   assert.equal(foe.face,dir)
   const socket=beastBones(i,{action:'skill1',time:1,phase:.34}).release
   assert(Number.isFinite(socket.x)&&Number.isFinite(socket.y))
  }
 }
 assert.equal(pages.size,8)
 const v=fresh();v.hero=4;v.auto=false
 const z=new Battle(v,6,noop,13);z.mobs[0].cd=30
 z.press('q')
 const sources=new Set()
 for(let j=0;j<174;j++){
  if(j===42)z.press('w')
  z.tick(tick,{})
  for(const shot of z.shots){assert(sign(shot.channel));sources.add(shot.channel)}
 }
 assert.deepEqual([...sources],[20])
 console.log('61 unique icons and skill configurations. 58 enemy configurations, 8 RGBA atlas bounds, left/right facing, emission sockets and overlapping casts OK.')
}

// Full-body views share one foot pivot. Equipment must not decide a character's tier.
{
 const {heroScale,heightTier,battleZoom}=require('../assets/scripts/Tracks.ts')
 const {puppet}=require('../assets/scripts/Puppet.ts')
 const groups=[['剑士','狂战士','圣战士','魔剑士'],['长枪兵','龙骑士','枪姬','神官'],['弓箭手','寒冰射手'],['魔法师','火焰女巫']]
 let prev=Infinity,runner,arc
 for(const [tier,names] of groups.entries()){
  const heights=[]
  for(const name of names){
   const id=heroes.findIndex(h=>h.name===name)
   assert(id>=0)
   assert.equal(heightTier[id],['高','中高','中','低'][tier])
   for(const portrait of [false,true]){
    let stack=0,scale
    const ctx={save(){stack++},restore(){stack--},scale(x,y){assert.equal(x,y);scale=x}}
    const rig=puppet(ctx,{},id,{action:'idle',phase:0,time:0,portrait,sprite:false,fx:false})
    assert.equal(stack,0)
    assert.equal(scale,portrait?1:heroScale[id])
    if(!portrait)heights.push(-rig.head.y*scale)
   }
   const save=fresh();save.hero=id
   const b=new Battle(save,6,noop,13)
   b.mobs=[]
   const start=b.x
   for(let n=0;n<20;n++)b.tick(tick,{right:true})
   const dist=b.x-start
   assert(Math.abs(dist-strideLength*battleZoom*heroScale[id]*b.stride/(Math.PI*2))<1e-5)
   if(runner===undefined)runner=dist
   assert.equal(dist,runner)
   b.press('jump');b.tick(tick,{})
   if(arc===undefined)arc=b.vy
   assert.equal(b.vy,arc)
   if(id===4||id===5)for(const dir of [-1,1]){
    const test=new Battle(save,6,noop,13)
    test.mobs=[];test.face=dir;test.fire(id===4?'arrow':'ice',1)
    const grip=solve(id,{action:'attack',phase:bowRelease-.001,time:heroes[id].interval*bowRelease}).grip
    const shot=test.shots[0]
    assert(Math.abs(shot.y-test.y-grip.y*battleZoom*heroScale[id])<2)
    assert(Math.abs(shot.x-test.x-dir*54*heroScale[id])<.001)
   }
  }
  assert(Math.max(...heights)<prev)
  prev=Math.min(...heights)
 }
 console.log('12 hero heights in 4 ordered tiers. Portrait crops, stride, jump and bow release in both directions OK.')
}

// Route invariants, physical gates and counterplay introduced in 2.3.
{
 const {isPath,routeType}=require('../assets/scripts/Content.ts')
 const {enemyLife}=require('../assets/scripts/Battle.ts')
 const modes=new Set(),layouts=new Set()
 let guards=0,ambushes=0,runes=0
 for(const id of range(22)){
  let b=new Battle(readyActor(1),id,noop)
  modes.add(routeType(id))
  for(const m of b.mobs){
   assert(m.hp>0&&m.max===m.hp)
   assert.equal(m.max,enemyLife(id,m.id,m.elite,m===b.captain))
  }
  if(b.map.arena){
   if(id!==21)b=new Battle(readyActor(1),id,noop,0,false,true)
   b.boss.hp=b.boss.max*.68
   b.boss.cd=.15;b.tick(tick,{})
   assert.equal(b.surge,1)
   simulate(b,100)
   assert(b.hazards.some(h=>h.channel===100+b.boss.id))
   b.boss.hp=Math.round(b.boss.max*.25);b.boss.cd=.15;b.tick(tick,{})
   assert.equal(b.surge,2)
   continue
  }
  const map=b.map
  layouts.add(map.decks.map(d=>[d.x,d.y,d.w,d.type].join('/')).join(','))
  assert.equal(map.decks[map.checkDeck].x+85,map.checkpoint)
  assert.equal(map.decks[map.checkDeck].type,'floor')
  for(const d of map.decks)assert(d.x>=0&&d.w>0&&d.x+d.w<=map.length&&d.y>0)
  for(const sp of map.spawns){
   const d=map.decks[sp.deck]
   assert(sp.at>d.x&&sp.at<d.x+d.w)
  }
  if(isPath(id)){
   assert.equal(b.mobs.filter(m=>m.elite).length,2)
   while(b.warden){
    guards++
    const guard=b.warden,limit=b.forwardLimit
    b.x=map.gate;b.tick(tick,{})
    assert(b.x<=limit&&!b.ready&&!b.finished)
    b.hit(guard,999)
    assert(b.forwardLimit>limit)
   }
   assert(b.ready)
  }else{
   for(let i=0;i<map.seals.length;i++){
    const seal=map.seals[i],deck=map.decks[seal.room]
    b.room=i;b.x=deck.x+175;b.y=deck.y;b.ground=seal.room
    const backup=b.mobs.filter(m=>m.deck===seal.room&&m.reserve)
    for(const m of b.mobs)if(b.active(m))b.hit(m,999)
    b.tick(tick,{})
    if(backup.length){
     ambushes++
     assert(!seal.clear&&b.ambush)
     for(const m of backup){b.hit(m,999);assert.equal(m.hp,m.max)}
     simulate(b,160)
     assert(!b.ambush&&backup.every(m=>b.active(m)))
     for(const m of backup)b.hit(m,999)
     b.tick(tick,{})
    }
    if(seal.rune){
     runes++
     assert(!seal.clear&&!seal.rune.got)
     b.x=seal.rune.x;b.y=seal.rune.y+55;b.vy=0
     simulate(b,3);assert(seal.rune.got)
    }
    assert(seal.clear)
   }
   assert(b.ready)
  }
 }
 assert.equal(layouts.size,18);assert.equal(modes.size,7)
 assert.equal(guards,12);assert.equal(runes,11);assert(ambushes>10)
 const spring=new Battle(readyActor(0,11),4,noop)
 spring.mobs=[]
 const pad=spring.map.decks.find(d=>d.type==='spring')
 spring.x=pad.x+90;spring.y=pad.y-1;spring.vy=280;spring.ground=-1
 spring.tick(tick,{})
 assert(spring.vy<-1000&&spring.jumps===1)
 spring.press('jump');spring.tick(tick,{})
 assert(spring.jumps===1&&spring.vy<-1000)
 const saved=fresh();delete saved.veteran
 let json=JSON.stringify(saved)
 const disk={getItem:()=>json,setItem:(_,v)=>json=v}
 const g=new Game(disk,noop,noop)
 assert.equal(g.save.veteran,false)
 g.key('KeyV',true);g.key('KeyV',false)
 assert(new Game(disk,noop,noop).save.veteran)
 const strong=new Battle(g.save,0,noop),regular=new Battle(fresh(),0,noop)
 assert(strong.mobs[0].hp>regular.mobs[0].hp)
 strong.hp=regular.hp=1
 for(const b of [strong,regular]){b.heal(100);b.coins=65;b.captain.hp=0;b.finish(true)}
 assert.equal(strong.hp,66);assert.equal(regular.hp,101)
 assert.equal(strong.coins,65);assert.equal(regular.coins,65)
 const skirmish=new Battle(g.save,0,noop),noBonus=new Battle(fresh(),0,noop)
 for(const battle of [skirmish,noBonus])battle.hit(battle.mobs[0],999)
 assert(skirmish.coins>noBonus.coins)
 const practice=new Battle(g.save,6,noop,13)
 assert(!practice.veteran&&practice.mobs[0].hp===999999)
 const avoid=fresh();avoid.xp[0]=xpFor(21);const dodge=new Battle(avoid,7,noop)
 dodge.guard=100;dodge.hurtHero(100,false,true)
 assert.equal(dodge.damageTaken,45)
 dodge.inv=0;dodge.press('dash');dodge.hurtHero(100,false,true)
 assert.equal(dodge.damageTaken,100)
 console.log('18 distinct courses, 7 objectives, '+guards+' roadblocks, '+ambushes+' ambushes, '+runes+' seals, springs, 8 boss transitions, save migration and Veteran rewards OK.')
}

// Same level, inputs and seed. Only the ten equipped items change.
for(const q of [-1,1,2,4]){
 seed=277133
 const s=fresh();s.hero=2;s.trials[2]=3;s.xp[2]=xpFor(59);s.auto=true
 s.skills[2]=[3,3,3,3,3]
 if(q>=0)for(let p=0;p<10;p++)receive(s.gear,codeFor(2,p,q))
 optimize(s,59)
 for(const item of s.gear.worn[2])if(item>=0)s.gear.enhanced[item]=5
 const b=new Battle(s,20,noop)
 assert.equal(fight(b)===1,q>=2)
 console.log('Lv.59 berserker gear',q,'outcome',b.finished,'seconds',Math.round(b.time),'damage fraction',b.output.toFixed(3))
}
