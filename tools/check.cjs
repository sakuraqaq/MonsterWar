// Run 'node tools/check.cjs' with TypeScript installed. No DOM or Cocos runtime required.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Battle}=require('../assets/scripts/Battle.ts'),{Game}=require('../assets/scripts/Game.ts')
const {course,heroes,stats,fresh,range,stageCode,isArena,bestiary}=require('../assets/scripts/Content.ts')
const {frames}=require('../assets/scripts/Frames.ts')
let seed=79173
Math.random=()=>(seed=seed*16807%2147483647)/2147483647
const tick=1/120,noop=()=>{},all=new Set()
assert.equal(frames.length,70)
assert.equal(heroes.length,12)
assert.equal(bestiary.length,58)
for(let n=0;n<22;n++){
 const map=course(n);map.spawns.forEach(m=>all.add(m.id))
 if(!map.arena)assert.equal(map.loot.filter(l=>l.type==='star').length,3)
}
assert.equal(all.size,58)
let raw=null
const store={getItem:()=>raw,setItem:(_,v)=>raw=v}
const g=new Game(store,noop,noop);g.save.auto=true
function route(b){
 let jumped=-1,landing=-1
 for(let frame=0;frame<120*80&&!b.finished;frame++){
  const d=b.map.decks[b.ground]
  if(d){
   jumped=-1
   if(d.type!=="ledge"&&b.x>d.x+d.w-65&&d.x+d.w<b.map.length-2){
    jumped=frame;landing=b.ground+1;b.press('jump')
   }
  }else if(jumped>=0&&frame-jumped>=58&&b.jumps===1){
   const next=b.map.decks[landing]
   if(next){
    const dy=next.y-b.y, dt=(b.vy+Math.sqrt(Math.max(0,b.vy*b.vy+3560*dy)))/1780
    const landingX=b.x+346*dt
    if(dy<0||landingX<next.x+28)b.press('jump')
   }
  }
  if(b.near(330).length&&b.cool[0]<=0)b.press('q')
  if(b.hp<b.st.hp*.9&&b.cool[1]<=0)b.press('e')
  b.tick(tick,{right:true})
 }
 return b.finished
}
function rooms(b){
 for(let f=0;f<120*140 && !b.finished;f++){
    const m=b.near(1800)[0]
    const d=m?m.x-b.x:1000
    const move=Math.abs(d)>100
    if(m&&Math.abs(d)<210){
      for(let i=0;i<5;i++)if(b.rank(i)&&b.cool[i]<=0&&b.castUntil<b.time){b.skill(i);break}
    }
    b.tick(tick,{right:move&&d>0,left:move&&d<0})
 }
 if(b.finished!==1)console.log('room',b.room,b.x,b.y,b.hp,b.barrier,b.near(1800).map(m=>[m.id,m.hp,m.x,m.y]))
}
function fight(b){
 for(let frame=0;frame<120*125&&!b.finished;frame++){
  const m=b.boss,dist=m.x-b.x,move=Math.abs(dist)>b.cfg.range*.74
  if(Math.abs(dist)<b.cfg.range+35){
   if(b.cool[0]<=0)b.press('q')
   if(b.cool[1]<=0&&b.time>1)b.press('e')
   for(let j=2;j<5;j++)if(b.rank(j)&&b.cool[j]<=0&&b.castUntil<b.time){b.skill(j);break}
  }
  if(b.hazards.some(h=>h.left<.32&&Math.abs(h.x-b.x)<h.r)&&b.ground>=0)b.press('jump')
  b.tick(tick,{left:move&&dist<0,right:move&&dist>0})
 }
 return b.finished
}
for(let i=0;i<22;i++){
 assert.equal(g.save.unlocked,i)
 g.save.stage=i;for(let k=2;k<5;k++)if(!g.save.skills[0][k])g.act('learn'+k);g.play();const b=g.battle
 if(b.map.arena)fight(b);else if(b.map.seals.length)rooms(b);else route(b)
 console.log(stageCode(i),'result',b.finished,'secs',b.time.toFixed(1),'hp',b.hp,'kills',b.kills,'falls',b.falls,'coins',b.coins,'x',Math.round(b.x))
 assert.equal(b.finished,1)
 g.collect();assert.deepEqual(g.save,new Game(store,noop,noop).save)
 if(stats(g.save).cost<=g.save.gold)g.act('upgrade')
}
let passed=0
for(let id=0;id<12;id++){
 const s=fresh();s.hero=id
 for(const stage of [6,13,20,21]){
  s.auto=true;s.rank[id]=Math.min(15,stage);s.xp[id]=stage*169;s.skills[id]=[2,2,1,1,1]
  const b=new Battle(s,stage,noop);if(fight(b)===1)passed++
  else console.log('lost',id,stage,b.boss.hp)
  assert.ok(Number.isFinite(b.hp)&&Number.isFinite(b.boss.hp))
 }
}
console.log('Class and boss trials won',passed,'/48')
const b=new Battle(fresh(),1,noop);b.press('jump');b.tick(tick,{});assert.ok(b.vy<0);b.press('jump');b.tick(tick,{});assert.equal(b.jumps,2)
b.x=b.map.checkpoint;b.y=b.map.checkY;b.tick(tick,{});assert.ok(b.lit);b.y=858;b.tick(tick,{});assert.equal(b.x,b.map.checkpoint);assert.equal(b.falls,1)
const p=new Game(store,noop,noop);p.play();p.key('Escape',true);assert.equal(p.screen,'pause');p.key('Escape',true);assert.equal(p.screen,'fight')
p.battle.hurtHero(10000);for(let i=0;i<90;i++)p.tick(1/60)
assert.equal(p.screen,'result');p.act('play');assert.ok(p.battle.hp>0)
console.log('Content, progression, saves, jump, checkpoint, restart OK')
assert.equal(passed,48)
const stomp=new Battle(fresh(),1,noop)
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
 const s=fresh();s.hero=id;s.auto=false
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
 const s=fresh();s.hero=h;s.auto=false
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
 const s=fresh();s.auto=false
 const b=new Battle(s,n,logSound)
 b.mobs=[];b.map.loot=[];b.map.decks=[{...b.map.decks[0],x:0,w:3000}]
 sounds.length=0;simulate(b,120)
 assert(!sounds.some(k=>k.startsWith('step')))
 simulate(b,105,{right:true})
 const steps=sounds.filter(k=>k.startsWith('step'))
 assert(steps.length>=3 && steps.length<=5)
 assert(steps.every((k,i)=>k.startsWith('step'+Math.floor(n/7)) && k!==steps[i-1]))
 sounds.length=0;b.press('jump');simulate(b,24,{right:true});b.press('jump');simulate(b,72,{right:true})
 assert(sounds.includes('jump')&&sounds.includes('airJump')&&!sounds.some(k=>k.startsWith('step')))
 simulate(b,98);assert(sounds.includes('landHeavy'))
 sounds.length=0;b.press('dash');simulate(b,15,{right:true})
 assert(sounds.includes('dash')&&!sounds.some(k=>k.startsWith('step')))
}
const quick=new Battle(fresh(),1,logSound)
sounds.length=0;quick.press('atk');quick.press('q');simulate(quick,30)
assert(!sounds.includes('v0_1')&&sounds.includes('v0_2'))
console.log(Object.keys(bank).length+' WAV files OK. 12 classes, 24 skills, swing vs impact, voice priority, 4 terrains, airborne and dash OK')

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
const outcome=new Set(),nodes=[],digit=['KeyQ','KeyE','KeyR','KeyT','KeyY']
for(let i=0;i<12;i++){
 const settings=new Game({getItem:()=>null,setItem:noop},logSound,noop)
 const s=settings.save;s.hero=i
 assert.equal(heroes[i].skills.length,5)
 assert.equal(points(s),1);settings.key('KeyH',true);settings.key('Digit3',true)
 assert.equal(s.skills[i][2],1);settings.act('learn3');assert.equal(s.skills[i][3],0)
 settings.act('resetSkills');assert.equal(points(s),1)
 s.xp[i]=50000
 for(let j=0;j<5;j++){
   while(s.skills[i][j]<3)settings.act('learn'+j)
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
assert.equal(outcome.size,60)
for(let id=12;id<70;id++){
 const sk=beastBones(id,{action:'run',time:.21,phase:.34})
 const mesh=beastMesh(id);nodes.push(Object.keys(sk).length)
 assert(mesh.vertices.length>=120)
 for(const v of mesh.vertices)assert(Math.abs(v.weights.reduce((z,w)=>z+w[1],0)-1)<1e-6)
 const b=new Battle(fresh(),id===69?21:id===68?20:id===67?13:6,logSound,id),m=b.mobs[0]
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
console.log('60 actions applied. 58 opponents cast moves. Nodes per enemy',Math.min(...nodes),Math.max(...nodes))
const gg=new Game(store,noop,noop)
gg.act('resetSkills');gg.act('learn4')
assert.deepEqual(gg.save.skills,new Game(store,noop,noop).save.skills)
const tr=new Battle(fresh(),0,noop)
tr.x=tr.map.gate;tr.tick(tick,{})
assert(tr.x<=tr.barrier.end && !tr.finished)
tr.press('dash');tr.hurtHero(70);assert(tr.dodgeReward>0&&tr.hp===tr.st.hp)
const f1=tr.mobs[0];tr.hit(f1,1);assert.equal(tr.dodgeReward,0)
console.log('Skill saves, free reset, gate, dodge and retaliation OK')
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
 game.key(training?'KeyG':'Enter',true)
 const b=game.battle,initial=b.x
 const advance=n=>{for(let i=0;i<n;i++)game.tick(1/60)}
 game.key('ArrowLeft',true);advance(10)
 assert(b.x<initial)
 game.key('ArrowLeft',false);game.key('ArrowRight',true)
 game.key('KeyD',true);game.key('KeyD',false);advance(20)
 assert(b.x>initial)
 const start=b.x,ground=b.y
 game.key('ArrowUp',true);advance(6)
 game.key('ArrowUp',true,true);advance(6)
 assert(b.x>start&&b.y<ground&&b.jumps===1)
 game.key('ArrowUp',false);game.key('ArrowUp',true);advance(1)
 assert.equal(b.jumps,2)
 game.key('ArrowUp',false);game.key('ArrowRight',false);advance(8)
 assert(!game.keys.right&&!game.keys.jump)
 game.key('ArrowLeft',true);game.blur();assert(!game.keys.left)
}
console.log('Arrow movement, running jumps, jump repeat guard, air jump and key release OK')
// The offline player and Web build share this table of regions.
{
 const {spells,foeSigns,sign}=require('../assets/scripts/Arcana.ts')
 const {beastPage,faces}=require('../assets/scripts/Frames.ts')
 const {art}=require('../assets/scripts/Content.ts')
 const unique=rows=>new Set(rows.map(({shape,main,edge,count})=>[shape,main,edge,count].join('/'))).size
 assert.equal(unique(spells),60);assert.equal(unique(foeSigns),58)
 assert.deepEqual(heroes.flatMap(h=>h.skills.map(s=>s[1])),Array.from({length:60},(_,i)=>i))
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
  const test=new Battle(fresh(),i===66?6:i===67?13:i===68?20:i===69?21:6,noop,i)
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
  if(j===42)z.press('e')
  z.tick(tick,{})
  for(const shot of z.shots){assert(sign(shot.channel));sources.add(shot.channel)}
 }
 assert.deepEqual([...sources],[20])
 console.log('60 unique icons and skill configurations. 58 enemy configurations, 8 RGBA atlas bounds, left/right facing, emission sockets and overlapping casts OK.')
}

// Full-body views share one foot pivot. Equipment must not decide a character's tier.
{
 const {heroScale,heightTier,battleZoom}=require('../assets/scripts/Tracks.ts')
 const {puppet}=require('../assets/scripts/Puppet.ts')
 const groups=[['剑士','狂战士','圣剑士','晶剑士'],['长枪兵','碎晶龙骑士','银棘枪姬','圣光神官'],['弓箭手','寒冰射手'],['魔法师','火焰女巫']]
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
