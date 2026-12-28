// One collectible per (job, slot, grade). The last three slots use a shared collection.
export const slots=['头部','上衣','下装','肩部','腰带','手套','武器','戒指','项链','手镯'];
export const grades=['普通','魔法','稀有','神器','传奇'];
export const tones=['#c3d0d8','#78c1ff','#c197ff','#ff87bf','#ffbe53'];
export const basics=[0,6,9,4], advanced=[2,3,1,8,7,11,10,5];
export const maxLevel=60;
export const weapons=['铁剑','圣剑','重剑','棱刃','长弓','霜弓','长枪','龙戟','银枪','法杖','权杖','焰杖'];
const parts=['冠冕','战衣','腿甲','肩甲','束带','护手','武器','指环','吊坠','腕轮'];
const prefix=['行旅','月纹','秘银','星祷','永恒'];
// Tier six effects are applied in Battle.hit and Battle.castSkill.
export const suits:Record<number,[string,string,string,string]>={
 1:['白羽誓卫','不落圣城','施法获得 8% 生命护盾','施法获得 14% 护盾并无敌 0.6 秒'],
 2:['赤血战歌','猩红王座','攻击吸血 4%','攻击吸血 7%，半血以下增伤 35%'],
 3:['碎星棱镜','万象晶庭','技能暴击率提高 25%','技能暴击率提高 35%，暴伤升至 225%'],
 5:['雾凇巡猎','永冬极夜','技能附加 0.7 秒冻结','技能冻结 1 秒，首领增伤 40%'],
 7:['玄鳞壁垒','古龙逆鳞','持盾时伤害提高 35%','施法叠加 6% 护盾，持盾增伤 55%'],
 8:['银棘花影','星河飞燕','连击达 3 次后增伤 28%','连击达 3 次后增伤 48% 并回 1% 生命'],
 10:['晨祷颂诗','天穹福音','施法恢复 5% 生命','施法恢复 9% 生命，≥75% 血量增伤 40%'],
 11:['燃烬蔷薇','涅槃凤羽','攻击灼烧目标增伤 30%','所有技能点燃目标，灼烧增伤 55%']
};
export function newGear(){
 return {enhanced:{} as Record<number,number>,materials:[0,0,0,0,0],stock:[] as number[],worn:Array.from({length:12},()=>Array(10).fill(-1) as number[]),wins:[0,0,0]};
}
export type GearState=ReturnType<typeof newGear>;
export const codeFor=(job:number,slot:number,q:number)=>(slot>=7?12:job)*100+slot*5+q;
export const slotOf=(id:number)=>Math.floor(id%100/5);
export const owner=(id:number)=>Math.floor(id/100);
export const quality=(id:number)=>id%5;
export const itemName=(id:number)=>{
 const j=owner(id),p=slotOf(id),q=quality(id);
 return (j<12&&q>=3?suits[j][q-3]:prefix[q])+'·'+(p===6?weapons[j]:parts[p]);
};
export function validItem(id:number){
 const j=owner(id), p=slotOf(id);
 return Number.isInteger(id)&&id>=0&&p<10&&(p>=7?j===12:j<12&&(!basics.includes(j)||quality(id)<=1));
}
export function readGear(data?:Partial<GearState>){
 const g=newGear();
 if(!data)return g;
 if(Array.isArray(data.stock))g.stock=Array.from(new Set(data.stock.filter(validItem)));
 const count=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0?n:0;
 g.materials=g.materials.map((_,i)=>count(data.materials?.[i]));
 for(const id of g.stock){
   const r=count(data.enhanced?.[id]);
   if(r)g.enhanced[id]=Math.min(20,r);
 }
 g.worn.forEach((row,j)=>row.forEach((_,p)=>{
   const id=data.worn?.[j]?.[p]??-1;
   if(g.stock.includes(id)&&slotOf(id)===p&&id===codeFor(j,p,quality(id)))row[p]=id;
 }));
 g.wins=g.wins.map((_,i)=>{const n=data.wins?.[i]??0;return Number.isSafeInteger(n)&&n>0?n:0});
 return g;
}
type Party={hero:number,trials:number[],gear:GearState};
export const promoted=(s:Party,j=s.hero)=>advanced.includes(j)&&s.trials[j]===3;
export const epicReady=(s:Party,lv:number)=>promoted(s)&&lv>=50;
export const maxGrade=(s:Party,lv:number,j=s.hero)=>promoted(s,j)&&lv>=18?(lv>=20?4:2):1;
export function wearable(s:Party,id:number,lv:number,j=s.hero){
 return validItem(id)&&(owner(id)===12||owner(id)===j)&&quality(id)<=maxGrade(s,lv,j)
   &&(basics.includes(j)||promoted(s,j))&&s.gear.stock.includes(id);
}
export function equip(s:Party,id:number,lv:number){
 if(!wearable(s,id,lv))return false;
 const row=s.gear.worn[s.hero],p=slotOf(id);
 row[p]=row[p]===id?-1:id;
 return true;
}
export function optimize(s:Party,lv:number){
 const row=s.gear.worn[s.hero];
 for(const id of s.gear.stock){
  const p=slotOf(id);
  if(wearable(s,id,lv)&&(row[p]<0||quality(row[p])<quality(id)))row[p]=id;
 }
}
export const penetration=(id:number)=>[1,2,4,6,8][quality(id)]*(slotOf(id)===6?4:1);
export function attributes(id:number,rank=0){
 const p=slotOf(id),q=quality(id),k=[1,2,4,7,11][q];
 return {
   atk:(p===6?5*k:p===5||p===7?2*k:p===3||p===8?k:0)+
       (p===6?Math.floor((3+.5*q)*rank):[5,7,8].includes(p)?rank:0),
   hp:[10,16,12,6,10,0,0,0,5,8][p]*k+[8,13,10,8,8,0,0,0,3,7][p]*rank,
   crit:p===7||p===0?[1,2,3,5,8][q]:0,
   resist:p===9||p===4?[1,2,3,5,8][q]:0
 };
}
export function gearPower(s:Party,lv:number,j=s.hero){
 const sum={pen:0,atk:0,hp:0,crit:0,resist:0,counts:[0,0,0,0,0],full:0};
 for(const [p,id] of s.gear.worn[j].entries()){
  if(id<0||p!==slotOf(id)||!wearable(s,id,lv,j))continue;
  const a=attributes(id,enhancement(s.gear,id));
  sum.pen+=penetration(id);sum.atk+=a.atk;sum.hp+=a.hp;sum.crit+=a.crit;sum.resist+=a.resist;
  if(p<6)sum.counts[quality(id)]++;
 }
 for(const q of [3,4]){
  const num=sum.counts[q];
  if(num>=2)sum.hp+=q===3?120:200;
  if(num>=4)sum.atk+=q===3?24:40;
  if(num===6)sum.full=q;
 }
 return sum;
}
export type DropSource='mob'|'elite'|'boss'|'epic';
export const salvage=[6,12,24,100,240];
// Allocate low rolls to rarer grades. A boss always awards one piece, even on repeats.
export function rollGear(s:Party,lv:number,src:DropSource,rng=Math.random){
 const cap=maxGrade(s,lv),epic=src==='epic',boss=src==='boss';
 if(epic&&!epicReady(s,lv))return -1;
 if(!epic&&!boss&&rng()>=(src==='elite'?.35:.14))return -1;
 const r=rng();
 const q=epic?(r<.15?4:3):boss&&cap===4&&r<.035?(r<.005?4:3):
   cap>=2&&r<(boss?.235:.08)?2:r<(boss?.74:.36)?1:0;
 const p=Math.floor(rng()*10);
 const j=epic&&p<7?advanced[Math.floor(rng()*advanced.length)]:s.hero;
 return codeFor(j,p,q);
}
export function receive(g:GearState,id:number){
 if(!validItem(id))return 0;
 if(g.stock.includes(id))return salvage[quality(id)];
 g.stock.push(id);
 return 0;
}


// Order is the target level, from +1 through +20. Each roll is independent.
export const chances=[100,100,100,70,60,50,40,30,20,10,5,4.5,4,3.5,3,2.5,2,1.5,1.2,1];
export const materials=['裂锋牙','韧兽皮','玄铁甲片','灵辉砂','淬火核心'];
export const mineralColors=['#ffd390','#eea178','#94caff','#cfacff','#ff866a'];
// Each row follows the bestiary in Content, starting at slime (12).
const origin=[
  1,0,2,3,2,2,3,0,0,1,3,1,2,0,
  2,1,3,3,0,0,2,1,3,3,2,0,
  1,2,3,0,2,1,1,2,0,3,2,0,2,3,
  0,1,3,0,2,1,1,3,3,0,2,0,2,0,
  0,2,3,1
];
export function materialDrop(enemy:number,src:DropSource){
 const grade=src==='epic'?3:src==='boss'?2:src==='elite'?1:0;
 return {kind:origin[enemy-12],amount:[1,2,3,6][grade],cores:[0,0,1,4][grade]};
}
export const enhancement=(gear:GearState,id:number)=>gear.enhanced[id]??0;
export function recipe(gear:GearState,id:number){
 const rank=enhancement(gear,id),goal=rank+1,kind=[2,1,1,2,2,0,0,3,3,3][slotOf(id)];
 const gold=20+quality(id)*5+8*rank+Math.floor(rank*rank*.6);
 const amount=goal<=3?1:goal<=6?2:goal<=10?3:goal<=15?4:5;
 const cores=goal<7?0:goal<=10?1:goal<=15?2:3;
 return {rank,goal,gold,kind,amount,cores,rate:chances[rank]??0};
}
export function enhance(s:Party&{gold:number},id:number,lv:number,rng=Math.random){
 if(!wearable(s,id,lv))return 'unavailable';
 const {gear:g}=s,{goal,gold,rate,kind,amount,cores}=recipe(g,id);
 if(!rate)return 'max';
 if(s.gold<gold)return 'gold';
 if(g.materials[kind]<amount||g.materials[4]<cores)return 'materials';
 // Charge once for an attempt, including a failed attempt. No failure counter.
 s.gold-=gold;g.materials[kind]-=amount;g.materials[4]-=cores;
 if(rate<100&&rng()>=rate/100)return 'failed';
 g.enhanced[id]=goal;
 return 'success';
}
// The old per-job weapon bonus is consumed exactly once when loading a pre-2.8 save.
export function migrateEnhancement(g:GearState,ranks:number[]){
 ranks.forEach((n,j)=>{
  if(!Number.isInteger(n)||n<1)return;
  const worn=g.worn[j][6],best=g.stock.filter(id=>owner(id)===j&&slotOf(id)===6).sort((a,b)=>b-a)[0];
  const id=worn>=0?worn:best??codeFor(j,6,0);
  if(!g.stock.includes(id))g.stock.push(id);
  if(worn<0&&best===undefined)g.worn[j][6]=id;
  g.enhanced[id]=Math.min(15,n);
 });
}
