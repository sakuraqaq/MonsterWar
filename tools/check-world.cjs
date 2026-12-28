// Test interaction and progression with the same Game API as the desktop and offline clients.
const ts=require('typescript'),fs=require('fs'),assert=require('assert/strict')
require.extensions['.ts']=function(m,fn){m._compile(ts.transpileModule(fs.readFileSync(fn,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,fn)}
const {Game}=require('../assets/scripts/Game.ts')
const {fresh,stats,heroes,grantRoute,needed,range}=require('../assets/scripts/Content.ts')
const {branches,roots,baseJobs,unlockedJob,trials,gates,shops,residents,roadLimit}=require('../assets/scripts/World.ts')
let raw=null,g
const noop=()=>{},load=()=>g=new Game({getItem:()=>raw,setItem:(_,v)=>raw=v},noop,noop)
const key=k=>{g.key(k,true);g.key(k,false)}
const run=n=>{for(let j=0;j<n;j++)g.tick(1/60)}
const arrive=()=>{for(let j=0;j<2000&&g.world.aim;j++)g.tick(1/60);assert(!g.world.aim)}
const newGame=()=>{raw=null;load()}
newGame()
assert.equal(g.screen,'road')
assert.deepEqual(baseJobs.map(i=>heroes[i].name),['剑士','长枪兵','魔法师','弓箭手'])
assert.deepEqual(baseJobs.map(i=>branches(i).map(j=>heroes[j].name)),
    [['狂战士','晶剑士','圣战士'],['枪姬','龙骑士'],['火焰女巫','神官'],['寒冰射手']])
assert.equal(heroes.filter((_,i)=>unlockedJob(g.save,i)).length,4)
assert.equal(residents.length,6)
assert.equal(new Set(shops.slice(0,6).map(p=>residents[p.actor][0])).size,6)
for(const [j,screen] of ['home','forge','book','jobs','relic','fight'].entries()){
 key('KeyR');g.act('place'+j);arrive()
 assert.equal(g.screen,screen)
 if(j===5)assert(g.battle.training)
 g.act('home')
}
console.log('Four basic classes, eight branches and six distinct resident interactions OK')
newGame()
g.key('ArrowRight',true);g.key('ShiftLeft',true);run(1530);g.clear()
assert.equal(g.world.x,roadLimit(g.save));assert.equal(g.world.zone,2)
assert(g.save.foundGates.slice(0,7).every(Boolean));assert(g.save.foundGates[7])
load();assert.equal(g.world.x,roadLimit(g.save))
g.atlas(6);key('Enter');assert(!g.battle)
g.act('camp');key('KeyN');arrive();assert.equal(g.world.near.stage,0)
g.save.xp[0]=50000
for(const i of range(22)){
 if(i>0){grantRoute(g.save,i-1);g.atlas(i);key('KeyN');arrive()}
 assert.equal(g.world.near.stage,i)
 key('KeyE');assert.equal(g.battle.stage,i)
 key('Escape');g.act('home');assert.equal(g.screen,'road');assert.equal(g.world.near.stage,i)
 key('KeyR');g.atlas(i);key('KeyN')
 assert(!g.world.aim&&g.world.near.stage===i)
}
console.log('Road boundaries, movement, discovery, gate entry, return and warp across 22 gates OK')
const xp18=range(17).reduce((n,j)=>n+needed(j+1),0)
for(const id of Object.keys(trials).map(Number)){
 newGame()
 const base=roots[id],i=trials[id][0]
 for(let k=0;k<=i;k++)grantRoute(g.save,k)
 g.act('hero'+base);g.act('hero'+id);assert.equal(g.save.hero,base)
 const w=100*base+30;g.save.gear.stock.push(w);g.save.gear.worn[base][6]=w;g.save.gear.enhanced[w]=7;g.save.xp[base]=xp18-1
 key('KeyT');arrive();assert.equal(g.screen,'jobs')
 g.act('trial'+id);key('Enter');assert.equal(g.save.trials[id],0)
 g.save.xp[base]++;assert.equal(stats(g.save).lv,18)
 key('Enter');assert.equal(g.save.trials[id],1);load()
 assert.equal(g.save.trials[id],1)
 const challenge=()=>{key('KeyT');arrive();g.act('trial'+id);key('Enter');arrive();key('KeyE')
    assert.equal(g.battle.stage,i);return g.battle}
 let b=challenge();b.hp=1;b.falls=1;b.captain.hp=0;b.finish(id!==7);g.collect()
 assert.equal(g.save.trials[id],1,'failure '+id)
 g.act('camp')
 b=challenge();if(id===5)b.chambers.cells.find(c=>c.side).cleared=true;b.hp=b.st.hp;b.roomSeal=true;b.kills=12;b.captain.hp=0;b.finish(true);g.collect()
 assert.equal(g.save.trials[id],2)
 load();assert.equal(g.save.trials[id],2);assert(!unlockedJob(g.save,id))
 key('KeyT');arrive();assert.equal(g.job,id)
 key('Enter');assert.equal(g.screen,'road');assert.equal(g.save.hero,id)
 assert.equal(g.save.gear.worn[id][6],id*100+31);assert.equal(stats(g.save).rank,0);assert.equal(g.save.gear.enhanced[w],7);assert.equal(g.save.xp[id],g.save.xp[base])
 load();assert.equal(g.save.hero,id);assert.equal(g.save.trials[id],3)
 assert.equal(heroes.filter((_,k)=>unlockedJob(g.save,k)).length,5)
 console.log(heroes[base].name,'->',heroes[id].name,'Lv.17 blocked, Lv.18 accepted, failed trial, passed, turned in, reloaded OK')
}
newGame()
g.play();g.battle.captain.hp=0;g.battle.finish(true);g.collect()
const first=g.battle.xp
g.play();g.battle.captain.hp=0;g.battle.finish(true);g.collect()
assert(first>g.battle.xp)
g.act('camp');g.act('hero6');g.play();g.battle.captain.hp=0;g.battle.finish(true);g.collect()
assert.equal(g.battle.xp,first)
console.log('First victory bonus per base class only OK')
const legacy=fresh()
delete legacy.trials;delete legacy.roadX;delete legacy.roadY;delete legacy.foundGates;delete legacy.practiceWins
legacy.hero=11;legacy.xp[11]=5775;legacy.rank[11]=11;legacy.skills[11]=[3,2,1,1,1]
raw=JSON.stringify(legacy);load()
assert.equal(g.save.hero,9);assert.equal(g.save.rank[9],11);assert.equal(g.save.xp[9],5775)
assert.equal(g.save.xp[11],5775);assert.deepEqual(g.save.skills[11],[3,2,1,1,0])
assert(!unlockedJob(g.save,11));console.log('Advanced class save migration and original progress retained')

// Only pre-completion saves may use old rating data to unlock a map.
const rated=fresh()
delete rated.completed
rated.stars=[1,0,2]
rated.gold=763
raw=JSON.stringify(rated);load()
assert(g.save.completed[0]&&g.save.completed[2])
assert(!('stars' in g.save))
g.persist();load()
assert(!('stars' in JSON.parse(raw)))
assert.equal(g.save.gold,763)
assert(g.save.completed[2])
const modern=fresh()
modern.stars=[3,3,3]
raw=JSON.stringify(modern);load()
assert(!g.save.completed[2])
console.log('Legacy map completion survives saving, with obsolete ratings removed')
