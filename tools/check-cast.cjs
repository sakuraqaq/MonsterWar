const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict')
require.extensions['.ts']=(m,file)=>m._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,file)
const root='../assets/scripts/'
const {comboFrames}=require(root+'ComboFrames.ts')
const {castFrames}=require(root+'CastFrames.ts'),{castPose}=require(root+'Cast.ts')
const {Game}=require(root+'Game.ts'),{Paint}=require(root+'Paint.ts')
const {art,heroes}=require(root+'Content.ts'),{heroScale,bowRelease,volleyRelease,volleyStep}=require(root+'Tracks.ts')
const noop=()=>{},images={},seen=new Set(),declared=new Set()
assert.equal(Object.keys(castFrames).length,11)
assert.equal(heroes[3].name,'魔剑士')
// In these poses the weapon extends forward, well above the feet.
for(const [id,g,i] of [[0,4,4],[6,1,3],[8,1,2],[8,3,2],[8,4,3]]){
 const [x,y]=castFrames[id].b.groups[g][i].slice(8)
 assert(x>75&&y< -65,'forward tip '+[id,g,i])
}
// The raised sword stays over the head throughout the spell.
for(const cell of castFrames[3].b.groups[3]){
 assert(Math.abs(cell[8])<25&&cell[9]< -150,'raised magic sword')
}
for(const [id,role] of Object.entries(castFrames)){
 const {sunFrames}=require(root+'SunFrames.ts')
 const sheets={...role,combo:comboFrames[id],sun:{page:'cast7Sun',groups:[sunFrames]}}
 for(const [k,size] of Object.entries({a:4,b:5,combo:2,...(id==='7'?{sun:1}:{})})){
    const {page,groups}=sheets[k]
    assert.equal(groups.length,size)
    assert(!images[page]&&art.includes(page))
    const png=fs.readFileSync(__dirname+'/../assets/resources/'+page+'.png')
    const width=png.readUInt32BE(16),height=png.readUInt32BE(20)
    images[page]={name:page,width,height}
    assert(width<=2048&&height<=2048);assert.equal(png[25],6)
    for(const row of groups){
       if(k==='combo')assert.equal(row.length,6)
       assert(k==='sun'?row.length===12:row.length>=5&&row.length<=6)
       for(const f of row){
          assert(f.every(Number.isFinite));assert.equal(f.length,10)
          const [x,y,w,h,dx,dy,dw,dh]=f
          assert(x>0&&y>0&&x+w<width&&y+h<height&&dw>0&&dh>0)
          assert(Math.abs(w/h-dw/dh)<.001,'stretched '+id)
          assert(dx<0&&dx+dw>0&&dy<0&&Math.abs(dy+dh)<25)
          declared.add([page,x,y].join('/'))
       }
    }
 }
}
const arc=require(root+'Arcana.ts')
arc.spellCast=noop;arc.stamp=noop
require(root+'Skeleton.ts').solve=()=>{throw Error('no player skeleton')}
require(root+'Puppet.ts').puppet=()=>{throw Error('no player parts')}
let expected='',draws=0,scale=1,sy=1
const stack=[]
const c=new Proxy({globalAlpha:1,save(){stack.push([sy,this.globalAlpha])},
 restore(){[sy,this.globalAlpha]=stack.pop()},scale(x,y){sy*=y},drawImage(t,...args){
 scale=sy
 assert.equal(t.name,expected);assert(args.every(Number.isFinite));draws++
}},{get:(o,k)=>k==='createRadialGradient'?()=>({addColorStop:noop}):o[k]??noop})
const game=new Game({getItem:()=>null,setItem:noop},noop,noop)
const paint=new Paint(c,game,images)
const actions=['idle','run','jump','attack','attack','attack','skill1','skill2','skill3','skill4','skill5']
for(let id=0;id<heroes.length;id++){
 if(id===2)continue
 game.save.hero=id
 for(const [i,action] of (id===7?actions.concat('skill6'):actions).entries()){
   const used=new Set()
   for(let n=0;n<=200;n++){
     const phase=n/200,st={action,phase,time:phase*2.4,stride:phase,airborne:action==='jump'?phase:-1,variant:[1,2,0][i-3]}
     const a=castPose(id,st)
     if(action==='attack'){
        const sheet=i===3?castFrames[id].a:comboFrames[id]
        assert.equal(a.page,sheet.page)
        assert.equal(a.group,i===3?3:i-4)
        assert.equal(a.cell,sheet.groups[a.group][a.index])
     }
     expected=a.page;seen.add([expected,...a.cell.slice(0,2)].join('/'));used.add(a.cell)
     const old=draws
     paint.fighter(id,st)
     assert.equal(scale,heroScale[id]);assert.equal(draws,old+1)
     const b={save:game.save,ground:-1,x:400,y:440,face:n%2?-1:1,time:phase*2.4,poseStart:0,poseDuration:2.4,chain:st.variant,lastPose:st.action,vy:phase*1740-824,stride:phase*2*Math.PI,hurt:0,run:.6}
     if(n<200){paint.hero(b);assert.equal(draws,old+2)}
   }
   assert(used.size>=5,id+' '+action)
 }
}
assert.equal(seen.size,declared.size)
for(const id of [4,5]){
 const f=(p,action='attack')=>castPose(id,{action,phase:p,time:1}).index
 for(const variant of [1,2,0]){
    const idx=phase=>castPose(id,{action:'attack',phase,variant,time:1}).index
    assert(idx(bowRelease)>idx(bowRelease-.002))
 }
 if(id===5)for(const action of ['skill1','skill3','skill5']){
    assert.equal(f(bowRelease,action),5)
    assert.equal(f(bowRelease-.001,action),4)
    if(action!=='skill3')
      assert.equal(castPose(id,{action,phase:.64,time:1}).page,'cast5Body')
 }
 if(id===4)for(let i=0;i<5;i++){
   const t=volleyRelease+volleyStep*i
   assert(f(t,'skill1')>f(t-.002,'skill1'))
 }
}
game.switchDemo(1);assert(!game.battle)
game.party=true;game.target=40;game.switchDemo(0)
for(let i=0;i<12;i++){
  assert.equal(game.save.hero,i);assert(game.battle.training)
  assert.equal(game.battle.cfg,heroes[i]);assert.equal(game.target,40)
  for(const [j,letter] of Array.from(i===7?'QWERTY':'QWERT').entries()){
    game.practice(40);game.key('Key'+letter,true);game.key('Key'+letter,false)
    game.tick(.035)
    assert.equal(game.battle.lastPose,'skill'+(j+1))
  }
  game.key('Tab',true);game.key('Tab',false)
}
assert.equal(game.save.hero,0)
console.log(declared.size,'new cels,',draws,'single-image draws, 12 training classes and 61 skills OK')

