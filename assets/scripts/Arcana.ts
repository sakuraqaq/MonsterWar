// Visual identity follows the cast through delayed hits, moving hazards, and missiles.
import {regions} from './TextureRegions'
import {moveOf} from './Tactics'
type C=CanvasRenderingContext2D
const {sin,cos,PI,abs}=Math, tau=PI*2
const sat=(n:number)=>Math.max(0,Math.min(1,n))
export type Sig={shape:string,main:string,edge:string,count:number,seed:number}
function parse(spec:string){
 return spec.trim().split(/\s+/).map((row,seed):Sig=>{
   const [shape,main,edge,n]=row.split('/')
   return {shape,main:'#'+main,edge:'#'+edge,count:+n,seed}
 })
}
export const spells=parse(`
crescent/9746ff/effaff/2 ward/7875ff/ffde89/4 rise/d054ff/daefff/3 dash/633bef/b38bff/3 vortex/7453ff/ffddff/7
pillar/ffae18/fff7ac/1 wings/ffb52f/fff9d7/6 wheel/ff9e20/ffed83/6 sun/ffd952/8cffdd/9 pillar/ff8527/fff896/3
fault/e44120/ffc239/6 howl/fc2449/ffc74b/3 crescent/da1f33/ff9754/1 axe/df1b16/ffbc6c/2 fault/ff5a10/ffe26a/9
shard/9b41ff/5ef1ff/5 rain/7446ef/ff82fc/7 prism/5188fc/95f6ff/2 cage/d33eff/b2fffb/6 star/846bff/ff8bf1/4
arrow/2bb969/eeff82/5 dash/43e278/b2ffdc/5 arrow/6edb96/fffaa6/3 target/dda328/bbff78/4 rain/97cf29/ffec8a/12
arrow/1daeff/d0ffff/1 snow/6591ff/e9ffff/6 shard/56c5ff/f0fdff/7 lake/007aff/99fffd/12 ray/00e2ff/c6c3ff/4
lance/9a5af7/fff1c6/1 vortex/7834db/ffe286/2 rise/b971ff/fff9a8/2 chain/6742c7/ffd48a/9 lance/b558ff/fff2fc/6
dragon/f55715/ffd053/4 ward/915129/ffcd61/6 fault/fc7b16/ffe89e/4 wheel/ffab3b/fef4c5/8 dragon/e63519/ffae22/8
lance/f162dd/f1fbff/5 ray/c593ff/ffffff/1 petal/f134a2/ffeefa/5 wings/956dff/fac4ff/3 star/e466fd/c0d9ff/9
thunder/616fff/8dffff/3 cage/673ffc/74dcff/8 void/7138bf/e77dff/4 portal/077cc6/85fff7/2 thunder/902bfb/89f9ff/7
sun/ffad1d/fffbad/12 wings/ffca31/85ffbb/7 star/ff971d/ffffab/5 bless/43cc93/fff78f/4 chapel/e8ac25/fff4af/5
comet/f1290a/ffcc26/1 rain/ff3d1a/ffbd3a/5 comet/f53570/ffdb4d/3 sun/ff161a/ffe484/7 phoenix/ff3940/fff98a/9
`)
export const foeSigns=parse(`
slime/5cae1a/caff4a/5 fang/5580b1/a7eeff/3 thorn/b66123/f9e075/2 petal/e2c178/fff4cf/4 root/996023/ccff61/4 ray/ff6419/ffff7a/1 spore/682da4/75ff9e/5
void/125673/45ffb3/4 fang/8a2a92/f869fa/2 crescent/716b86/cceaff/1 void/2354b0/37edff/6 fault/925028/fed28b/4 ward/714267/ffd87d/6 axe/c22032/ffcd93/2
shard/8f3aca/e697ff/4 fang/5f53b8/cca4ff/3 slime/3a64fe/f4a7ff/6 portal/4729cb/42f3ff/2 thorn/6b2cdb/ce61ff/3 dragon/7434ce/f59eff/5
fault/5434ca/e0a4ff/4 spore/a62ad8/ffadeb/3 star/c226e3/ffa6fa/7 prism/4820cb/75f1ff/6 cage/6129bd/dda3ff/5 shard/3d64ed/da9cff/8
slime/ff440a/ffc240/4 ward/932622/ff7d19/5 comet/ff7414/ffe958/5 crescent/e94913/ffd441/2 sun/e52810/ffc129/5 dash/fc5419/fff649/3 howl/d58432/ffe688/4
wheel/c98056/ffe9a3/5 fault/e42921/ffae13/3 ray/079e94/ffdf85/2 ray/ff6415/ffe642/4 lance/126cbb/ffb83a/1 fang/cf531d/ffdf85/2 wheel/d02c0e/ffa331/6
fault/9f3d18/ffba44/6 wings/8a201d/ff9345/4 howl/e06627/fce57c/3 thorn/e69416/fff783/9 chain/dc431b/f3c882/5 crescent/ff4428/ffdf6e/3 fang/963627/e6f6fc/4
slime/88bd0c/d8ff33/5 petal/c51d12/ffbb36/7 fang/0e7475/ff7930/4 sun/e1810d/ffff48/8 ray/ac24b3/ffaf21/3 root/127c62/f9c622/5 dragon/e51f13/ff9527/3
web/822bcb/ff89ff/9 shard/6637ff/daccff/7 axe/ee3214/ffcc28/5 web/912014/ffc18b/6
`)
export function sign(channel:number){return channel>=100?foeSigns[channel-112]:spells[channel]}

// Page 0 is the original painterly spell sheet. Pages 1–4 contain three jobs
// per sheet plus a contact effect. Pages 5–8 are grouped by combat region.
// Page 9 supplies transparent crescents, flashes, ground rings and trails.
export type Art=Record<string,HTMLImageElement>
export const pageNames=['spells','veil0','veil1','veil2','veil3','veil4','veil5','veil6','veil7','veil8']
export const heroImage=(ch:number)=>16+ch+Math.floor(ch/15)
export function enemyImage(id:number,part=id===69?2:1){
 if(id>=66)return [[95,94,81],[109,108,111],[126,127,116],[143,128,142]][id-66][part%3]
 return id<26?80+id-12:id<38?96+id-26:id<52?112+id-38:128+id-52
}
const rings=[155,152,153,155,152,154,155,153,155,155,152,153]
export const arcing=[144,145,146,147,144,147,144,145,144,147,145,146]
export const hits=[31,79,149,110,148,47,151,149,63,151,79,149]
const normal=[144,145,146,147,37,42,48,156,59,9,71,74]
const full=(n:number)=>sat(n)*sat(n)*(3-2*sat(n))
const out=(n:number)=>1-(1-sat(n))**3
export const soften=(p:number)=>sat(p*7)*sat((1-p)*4)
const cache=new WeakMap<HTMLImageElement,HTMLCanvasElement[]>()
// Cache isolated UV cells. Fade only the outer gutter to avoid bleeding from
// a neighbouring tile under minification. Preserve the source RGBA texture.
function tile(img:Art,index:number){
 const page=index>>4,n=index&15,source=img[pageNames[page]]
 if(!source)throw new Error('Missing combat texture '+pageNames[page])
 let bank=cache.get(source)
 if(!bank)cache.set(source,bank=[])
 if(bank[n])return bank[n]
 const [x,y,w,h]=regions[page][n]
 const frame=document.createElement('canvas')
 frame.width=w;frame.height=h
 const c=frame.getContext('2d')!
 c.drawImage(source,x,y,w,h,0,0,w,h)
 c.globalCompositeOperation='destination-in'
 // Strip very faint paper haze at draw time without modifying source art.
 if(page===1||page===2||page===5||index===159)
  c.drawImage(source,x,y,w,h,0,0,w,h)
 if([17,33,34,89,159].includes(index))c.drawImage(source,x,y,w,h,0,0,w,h)
 for(const axis of [0,1]){
  const mask=c.createLinearGradient(0,0,axis?0:w,axis?h:0)
  const d=page===0?.028:page===1||page===5?.083:.057
  mask.addColorStop(0,'transparent');mask.addColorStop(d,'black')
  mask.addColorStop(1-d,'black');mask.addColorStop(1,'transparent')
  c.fillStyle=mask;c.fillRect(0,0,w,h)
 }
 bank[n]=frame
 return frame
}
export function stamp(c:C,img:Art,index:number,x:number,y:number,w:number,h=w,angle=0,opacity=1,screen=false){
 if(opacity<.002||abs(w)<.35||abs(h)<.35)return
 const art=tile(img,index)
 c.save();c.translate(x,y)
 if(angle)c.rotate(angle)
 if(w<0||h<0)c.scale(w<0?-1:1,h<0?-1:1)
 c.globalAlpha*=sat(opacity)
 c.globalCompositeOperation=screen?'screen':'source-over'
 c.drawImage(art,-abs(w)*.5,-abs(h)*.5,abs(w),abs(h))
 c.restore()
}
export function glints(c:C,img:Art,p:number,r:number,n:number,seed:number,pull=false){
 const u=pull?1-p:out(p)
 for(let j=0;j<n;j++){
  const a=j*2.39996+seed*.39+p*.32,l=r*(.38+.61*u)*(.69+.33*sin(j*31+seed))
  const size=(9+8*sin(a*32))*sin(p*PI)
  stamp(c,img,159,cos(a)*l,sin(a)*l-12*p,size,size,a*.17,.92,true)
 }
}
// Distinct choreography per ability, in the default Q W E R T order. Position in rig space,
// final dimensions, travel after release, angular travel, and drawing layer.
type Cue=[number,number,number,number,number,number,number,number]
const casts:Cue[]=[
 [76,-84,184,203,67,-6,1.2,1],[54,-78,131,151,7,0,0,1],[72,-118,162,245,13,-65,0,0],[-25,-72,266,125,-72,0,0,0],[0,-97,253,244,0,-13,3.1,0],
 [94,-126,155,258,0,45,0,0],[-9,-115,306,221,0,-25,0,0],[60,-85,114,114,41,0,2.6,1],[0,-116,260,130,0,-51,0,0],[0,-140,296,280,0,-24,0,0],
 [64,-57,244,143,30,9,0,0],[-29,-130,232,208,45,-26,-.35,0],[69,-101,237,227,62,12,1.95,1],[77,-130,161,192,36,61,1.53,1],[49,-76,247,185,94,0,0,0],
 [57,-81,184,153,70,-9,0,0],[0,-158,288,164,12,49,0,0],[64,-97,153,164,34,7,.21,1],[47,-100,226,222,64,3,0,0],[58,-147,230,157,93,32,.15,0],
 [72,-106,148,85,55,0,0,0],[-5,-82,213,172,0,-10,4.6,0],[57,-111,183,119,85,0,0,0],[112,-109,113,113,22,0,0,1],[70,-173,251,198,82,101,0,0],
 [76,-107,178,101,70,0,0,0],[0,-112,226,226,14,-29,2.1,0],[67,-105,173,108,91,0,0,0],[0,-16,292,108,0,0,0,0],[87,-114,251,108,78,-19,0,0],
 [97,-80,233,102,84,0,0,0],[0,-78,292,141,0,0,0,0],[36,-116,184,244,0,-55,0,0],[85,-81,255,84,74,0,0,1],[68,-86,235,190,110,0,0,0],
 [75,-115,234,197,61,-9,0,0],[44,-78,157,160,10,0,0,1],[58,-69,183,158,62,0,.28,0],[56,-82,149,162,16,0,0,1],[31,-135,288,260,85,19,.2,0],
 [91,-96,242,145,68,-8,0,0],[92,-83,259,101,104,0,0,0],[27,-89,190,183,36,0,1.55,0],[10,-117,228,202,112,-59,-.46,0],[41,-106,267,208,94,-23,.1,0],
 [86,-157,146,279,21,44,0,0],[0,-96,280,216,0,0,0,0],[28,-102,215,215,105,-9,-3.25,0],[0,-88,137,216,0,0,0,0],[20,-135,233,228,47,-36,1.4,0],
 [20,-163,185,185,17,-24,.6,0],[-7,-118,315,218,0,-23,0,0],[59,-124,-147,109,66,-19,0,1],[0,-149,185,173,0,-49,.38,0],[0,-126,310,264,0,0,0,0],
 [68,-112,-155,103,66,-2,0,1],[102,-177,171,192,-32,79,0,0],[69,-98,177,172,39,-15,2.7,0],[62,-94,208,184,55,-10,.51,0],[0,-143,329,306,34,-41,0,0],
]
export function spellCast(c:C,img:Art,ch:number,p:number,front:boolean,x:number,y:number,release:number){
 if(p<=0||p>=1)return
 const [cx,cy,w,h,tx,ty,turn,layer]=casts[ch]
 const id=Math.floor(ch/5),key=ch%5,q=full(p/release),u=sat((p-release)/(1-release)),rise=out(u)
 const fade=sat(p*8)*sat((1-p)*3.5),surge=sin(PI*u),rot=(u*.82+.18*q-.31)*turn
 const spirit=id*5+1
 if(!front){
  const foot=(key===4?296:208)*(.49+.51*q+.16*surge)
  if(key===4||[1,6,8,11,16,21,26,31,36,38,46,48,50,51,53,56].includes(ch))
   stamp(c,img,rings[id],0,-4,foot,foot*.32,0,.7*fade)
  const charge=fade*(1-sat(u*2.8))
  const base=id
  const d=(spirit===ch?159:201)*(.47+.53*q)
  if(ch!==6&&ch!==26&&ch!==51&&ch!==59)
   stamp(c,img,base,-9,-96,d,d,[0,3,5,6,8,9,10,11].includes(id)?p*1.33:0,.53*charge,true)
  if(ch===6||ch===51||ch===59){
   stamp(c,img,ch===59?11:10,0,-124,166*q,166*q,p*.46,.53*fade,true)
  }
  if(ch===31||ch===4||ch===47||ch===26){
    c.save();c.translate(0,-70);c.scale(1,.36)
    stamp(c,img,ch===26?5:6,0,0,277,277,p*6,.59*fade)
    c.restore()
  }
 }
 if(front===!!layer){
  const floorStrike=ch===10||ch===14
  const bloom=floorStrike?full((p-release+.018)/.112):1
  const size=(.24+.64*q+.16*rise+.11*surge)*(.62+.38*bloom)
  let show=sat(p/release*1.45)*sat((1-u)*3.1)*bloom
  // The released projectile takes over from its hand-bound energy.
  if([0,7,17,19,22,25,27,29,30,41,52,55].includes(ch))show*=1-full(u/.36)
  if(ch===20)show*=1-full(u/.28)
  let px=cx+tx*rise,py=cy+ty*rise
  if([20,22,25,27,29].includes(ch)){
   px=x+23+tx*rise;py=y
  }
  if(ch===6||ch===51||ch===59)py-=sin(PI*p)*8
  if(ch===31){c.save();c.translate(px,py);c.scale(1,.51);stamp(c,img,heroImage(ch),0,0,w*size,w*size,tau*p,show);c.restore()}
  else stamp(c,img,heroImage(ch),px,py,w*size,h*size,rot,show*(layer?.92:1))
 }
 if(front){
  const charge=1-sat(u*2.1)
  stamp(c,img,159,x,y,22+47*q,22+49*q,p*1.8,fade*charge,true)
  if(!u){c.save();c.translate(x,y);glints(c,img,q,84,9,ch,true);c.restore()}
  else{
   c.save();c.translate(cx*.46,-89);glints(c,img,u,key===4?159:119,key===4?19:11,ch);c.restore()
   if(ch===6||ch===51)for(let j=0;j<7;j++){
    const dx=(j%2?1:-1)*(48+92*rise)*(1-j*.062)
    stamp(c,img,12,dx,-112+76*u+33*cos(j*6.8),26,34,j*.8+2*p,fade*.87)
   }
  }
 }
}

export function monsterCast(c:C,img:Art,id:number,p:number,x:number,y:number,special:boolean,pattern=0){
 if(p<=0||p>=1)return
 const part=id>=66?pattern%3:1,idx=enemyImage(id,part)
 const k=moveOf(id)[1],u=sat((p-.34)/.66),wind=full(p/.34)
 const bolt=id>=66?part===0:['fan','salvo','lance','ring','wave'].includes(k)
 const down=id>=66?part===2:['trap','pool','pounce','mine','pulse'].includes(k)
 const sweep=['rush','guard','echo','drain','blink'].includes(k)
 const r=(special?110:130)*(id>=66?1.09:1)*(.32+.48*wind+.33*out(u)),alpha=soften(p)
 c.save();c.translate(x,y);c.scale(-1,1)
 if(!u){
  stamp(c,img,159,0,0,62*wind,60*wind,p*2,.81,true)
  glints(c,img,wind,69,9,id,true)
 }
 if(bolt){
  stamp(c,img,idx,12+31*out(u),0,r*.87,r*.72,0,alpha*(1-.8*u))
 }else if(down){
  stamp(c,img,idx,18,-18*wind+42*u,r,r,0,.84*alpha)
 }else{
  const a=sweep?.43*(out(u)-.51):p*.34
  stamp(c,img,idx,14+36*out(u),9*cos(p*PI),r*1.17,r,a,alpha)
 }
 if(u)glints(c,img,u,87,10,id)
 c.restore()
}
function contact(ch:number){
 if(ch<0)return 148
 if(ch<60)return hits[Math.floor(ch/5)]
 const id=ch-100
 if([12,16,18,20,59,64].includes(id))return 150
 if([15,21,23,24,44,45,51,54,55,62].includes(id))return 148
 if(id===66||[22,25,34,35,63].includes(id))return 151
 return id===67||id<38?110:149
}
// The transform of a missile already points along its velocity.
export function projectile(c:C,img:Art,ch:number,r:number,t:number,wave=false,job=0){
 const enemy=ch>=112,id=ch-100,k=enemy?moveOf(id)[1]:'',a=t*4
 const spin=[7,47,17].includes(ch)||k==='ring'||id===68
 let index=ch<0?normal[job]:enemy?enemyImage(id,wave?2:0):heroImage(ch)
 let width=Math.max(51,r*3.3),height=width
 if(enemy){
  if(k==='lance'){width=r*6.9;height=r*2.72}
  else if(wave){width=r*3.68;height=r*2.85}
  else if([14,30,55,65].includes(id)){width=r*4.8;height=r*2.9}
  else{width=r*3.12;height=width}
 }else if(ch===59){
  // A plume of fire travels from the phoenix, leaving the bird above its caster.
  stamp(c,img,74,-66,0,-192,101,0,.94)
  stamp(c,img,12,-21,0,119,86,.57,.88,true)
  stamp(c,img,159,12,0,74,69,a,.84,true)
  return
 }
 else if([20,22,24,25,27,29,30,34,41].includes(ch)||ch<0&&[4,5].includes(job)){
  if(ch===24)index=37
  if(ch===34)index=48
  width=Math.min(232,81+3.23*r);height=width*([22,27,29].includes(ch)?.58:.43)
 }else if(ch===0){width=83;height=124}
 else if(ch===35){index=122;width=105;height=57}
 else if(ch===55||ch===57||ch===52||ch<0&&(job===11||job===10)){index=ch===52||ch<0&&job===10?71:74;width=-Math.max(83,r*3.5);height=abs(width)*.65}
 else if(ch===15){index=36;width=79;height=49}
 else if(ch===19){width=110;height=62}
 else if(ch<0){width=52;height=51}
 const length=abs(width),arrow=length>height*1.65
 const drift=Math.min(length*.22,r*.87),offset=arrow?-length*.28:-drift
 const roll=spin?a:ch===20||ch===24?-.04:(wave?0:.035*sin(a*2))
 stamp(c,img,index,offset-r*1.47,0,width*.87,height*.78,roll,.2,true)
 stamp(c,img,index,offset,0,width,height,roll)
 stamp(c,img,159,r*.43,0,r*1.55,r*1.32,a,.75,true)
}
export function forecast(c:C,img:Art,ch:number,x:number,y:number,r:number,h:number,p:number,kind:string){
 const enemy=ch>=112,index=enemy?enemyImage(ch-100,kind==='slam'?2:1):153
 c.save();c.translate(x,y)
 stamp(c,img,153,0,0,2.06*r,61,0,.95)
 stamp(c,img,153,0,0,2*r*p,54*p,0,.68,true)
 stamp(c,img,index,0,-h*.28,Math.min(94,r*1.12),h*.54,0,.22+.24*p)
 for(const s of [-1,1])stamp(c,img,159,r*s,0,26,24+p*33,0,.93,true)
 c.restore()
}
export function impact(c:C,img:Art,ch:number,p:number,r:number,dir:number,ground='',trail=false){
 const foe=ch>=112,id=ch-100,base=foe?enemyImage(id,ground==='slam'?2:1):heroImage(ch)
 const f=sin(Math.sqrt(p)*PI),q=out(p),a=sat((1-p)*2.7)
 c.save();c.scale(dir||1,1)
 if(ground){
  const wide=ground==='pool'||ground==='web',low=wide||ground==='slam'||ground==='root'
  const w=r*(1.26+.78*q),h=wide?88:low?Math.min(134,1.8*r):219
  const image=ground==='flame'?127:base
  stamp(c,img,foe?153:152,0,0,r*2.14,66*f,0,.67*a)
  if(id===69&&ground==='slam'){
   // Impact debris sits beneath the brood's curved claws.
   stamp(c,img,128,0,-h*.4*f,w,h*1.14*f,0,a*.85)
   stamp(c,img,142,0,-h*.54,w*.63,w*.63,p*1.79,a)
  }else if(ground==='flame'){
   for(const d of [-1,1])stamp(c,img,127,d*w*.28,-h*.32*f,d*w*.42,h*.77*f,d*.15,.81*a)
  }
  if(id!==69||ground!=='slam')stamp(c,img,image,0,-h*(wide?.26:.44)*f,w*(wide?1:.92),h*(.36+.82*f),0,a)
  if(ground==='slam'||ground==='pool')stamp(c,img,contact(ch),0,-22,w*.89,94,0,.67*a,true)
  glints(c,img,p,Math.min(98,r),12,ch)
 }else if(trail){
  stamp(c,img,base,-45*q,-4,2.8*r,1.69*r,0,.77*a)
 }else{
  const k=foe?moveOf(id)[1]:''
  const area=foe&&['echo','drain','guard'].includes(k)&&r>88
  const d=r*(.58+q*1.54)
  if(area){
   stamp(c,img,base,r*.34,0,d*.91,d*.87,(p-.35)*.49,a*.87)
   stamp(c,img,153,0,43,d,66,0,.67*a)
  }else{
   const flare=ch===42||ch===44?63:ch===26||ch===27||ch===29?47:contact(ch)
   stamp(c,img,flare,0,0,d,d,flare===149||flare===150?0:ch*.49+p*.27,a*.94)
   if([23,27,18,42,58,17,37].includes(ch))
     stamp(c,img,base,0,0,d*.9,d*.83,0,.82*a)
   stamp(c,img,159,0,0,r*2.76*(1-p)**2,r*1.72*(1-p),.46,.88,true)
  }
  glints(c,img,p,r*1.14,9,ch)
 }
 c.restore()
}
export function field(c:C,img:Art,ch:number,p:number,r:number,dir:number){
 const id=Math.floor(ch/5),idx=heroImage(ch),q=out(p),fade=sat((1-p)*2.7),f=sin(PI*p)
 const l=r*(.32+.7*q)
 c.save();c.scale(dir,1)
 if(ch===47){
  stamp(c,img,idx,0,0,l*1.29,l*1.26,-p*2.74,.71*fade)
 }else if(ch===48||ch===18){
  stamp(c,img,idx,0,-11,ch===48?154:279,201+45*f,0,.8*fade)
 }else if(ch===10){
  // Branch out from the sword impact. Separate fissures stay on the floor
  // even at the maximum quake radius, leaving the torso and blade visible.
  c.save();c.translate(0,60)
  c.globalAlpha*=fade
  const origin=108,extent=Math.min(r,290)
  for(let i=0;i<12;i++){
    const a=i*2.39996,dx=cos(a)*extent-origin,dy=sin(a)*54
    c.beginPath();c.moveTo(origin,0)
    for(let j=1;j<=8;j++){
      const u=q*j/8
      c.lineTo(origin+u*dx+10*sin(67*j+i)*q,u*dy+5*sin(j*3.3+i)*q)
    }
    c.lineWidth=4.4; c.strokeStyle='#451121'; c.stroke()
    c.lineWidth=2.5; c.strokeStyle='#ec3710'; c.stroke()
    c.lineWidth=.95; c.strokeStyle='#ffdd77'; c.stroke()
  }
  stamp(c,img,idx,origin,-18,132,98,0,.9*f)
  stamp(c,img,149,origin,-14,88,88,0,.8*(1-p),true)
  c.restore()
 }else if(ch===14){
  // Five advancing eruptions; grow each burst at its native aspect ratio.
  const size=38+108*f
  stamp(c,img,idx,0,12-size*.45,size,size,0,.89*fade)
  stamp(c,img,149,0,-7,84,84,0,.67*fade,true)
 }else if(ch===29||ch===37){
  const ground=ch===29?12:60
  const h=Math.min(r*1.41,183)*(.48+.57*f)
  stamp(c,img,ch===29?45:idx,0,ground-h*.44,l*1.96,h,0,.91*fade)
  stamp(c,img,contact(ch),0,ground-32,l,102,0,fade*.62,true)
 }else if(ch===4||ch===31||ch===40||ch===44){
  c.scale(1,.46)
  stamp(c,img,ch===44?14:6,0,0,l*1.94,l*1.94,p*4.88,fade*.65)
  stamp(c,img,idx,0,0,l*1.56,l*1.56,p*4.5,fade*.48)
 }else{
  const ground=ch===28||ch===54?58:49
  stamp(c,img,rings[id],0,ground,l*2,l*.47,0,fade*.93)
  if(ch===28)stamp(c,img,idx,0,14,l*1.95,132*f,0,.88*fade)
  else if(ch===54)stamp(c,img,idx,0,-43,l*1.25,212,0,.54*fade)
  else if(ch===39||ch===59)stamp(c,img,contact(ch),0,14,l*1.12,143,0,.58*fade)
  else if(ch===46||ch===1||ch===36)stamp(c,img,hits[id],0,0,l*.58,115,0,.46*fade)
  else stamp(c,img,idx,0,0,Math.min(l*1.5,212),153,0,.48*fade)
 }
 glints(c,img,p,Math.min(l,124),11,ch)
 c.restore()
}
