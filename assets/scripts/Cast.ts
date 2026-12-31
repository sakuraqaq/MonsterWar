import {castFrames} from './CastFrames'
import {comboFrames} from './ComboFrames'
import {sunFrames} from './SunFrames'
import {sunCharge,sunIndex,sunRelease} from './Sunlance'
import {Pose,heroScale,bowRelease,volleyRelease,volleyStep} from './Tracks'
import {artContact} from './Berserker'
import {Art,spellCast} from './Arcana'

// One entry selects one finished drawing. A beat is the first instant the
// drawing is visible. Weapons and limbs never rotate or blend independently.
type Beat = [number,number]
const idle:Beat[]=[[0,0],[.14,1],[.3,2],[.46,3],[.64,4],[.81,5]]
const leap:Beat[]=[[0,0],[.045,1],[.17,2],[.34,3],[.66,4],[.945,5]]
const cut:Beat[]=[[0,0],[.105,1],[.223,2],[.35,3],[.525,4],[.745,5]]
const counter:Beat[]=[[0,0],[.084,1],[.185,2],[.35,3],[.465,4],[.684,5]]
const heavy:Beat[]=[[0,0],[.073,1],[.161,2],[.35,3],[.64,4],[.823,5]]
const skill:Beat[]=[[0,0],[.091,1],[.21,2],[artContact,3],[.55,4],[.776,5]]
const prayer:Beat[]=[[0,0],[.11,1],[.243,2],[artContact,3],[.68,4],[.85,5]]
const shot:Beat[]=[[0,0],[.14,1],[.29,2],[.446,3],[bowRelease,4],[.787,5]]
const frostShot:Beat[]=[[0,0],[.105,1],[.218,2],[.34,3],[.466,4],[bowRelease,5]]
const repeated:Beat[]=[[0,0],[.1,1],[.236,2],[artContact,3],[.475,4],[.557,2],[.643,3],[.756,4],[.881,5]]
// Contacts vary with the illustration. A shield is already planted on
// drawing three, while a long vault lands on the sixth drawing.
const block:Beat[]=[[0,0],[.15,1],[artContact-.074,2],[.49,3],[.655,4],[.80,5]]
const drive:Beat[]=[[0,0],[.072,1],[.158,2],[.254,3],[artContact,4],[.62,5]]
const slam:Beat[]=[[0,0],[.057,1],[.127,2],[.211,3],[.283,4],[artContact,5]]
const accent:Record<number,Beat[]>={
  1:block,2:drive,4:repeated,5:drive,6:block,7:drive,9:slam,
  15:drive,17:drive,19:slam,21:drive,30:drive,31:repeated,32:drive,
  35:drive,36:drive,37:drive,39:slam,40:repeated,41:drive,44:repeated,
  45:block,46:block,49:drive,51:block,56:drive,59:drive
}
const count=(track:Beat[],t:number)=>{
 let i=track.length-1
 while(i>0 && t<track[i][0])--i
 return track[i][1]
}
const loop=(t:number)=>t-Math.floor(t)
const unit=(t:number)=>Math.max(0,Math.min(1,t))

// The low snap shot and the high shot reach full draw on different cels.
const lowShot:Beat[]=[[0,0],[.1,1],[.22,2],[.34,3],[.45,4],[bowRelease,5]]
const highIce:Beat[]=[[0,0],[.14,1],[.32,2],[bowRelease,3],[.71,4],[.835,5]]
export function castPose(id:number,st:Pose){
 const role=castFrames[id]
 let page=role.a,group=0,frame=0,p=unit(st.phase),release=artContact
 const key=st.action.startsWith('skill')?Number(st.action.slice(5))-1:-1
 const bow=(id===4||id===5)&&(st.action==='attack'||key>=0&&key!==1)
 if(id===7&&key===5&&p<.95){
    const index=sunIndex(p)
    return {page:'cast7Sun',cell:sunFrames[index],index,group:5,phase:p,key,release:sunRelease,bow:false}
 }
 if(id===7&&key===5){
    return {page:role.a.page,cell:role.a.groups[0][0],index:0,group:0,phase:p,key,release:sunRelease,bow:false}
 }
 if(st.action==='run'){
    group=1
    p=loop(st.stride??st.phase)
    frame=Math.floor(p*6)
 }else if(st.action==='jump'){
    group=2
    p=st.airborne!==undefined&&st.airborne>=0?unit(st.airborne):p
    frame=count(leap,p)
 }else if(key>=0||st.action==='attack'){
    const variant=st.variant??1
    if(key>=0){page=role.b;group=key}
    else if(variant===1)group=3
    else {page=comboFrames[id];group=variant===2?0:1}
    if(id===4&&key===0){
       release=volleyRelease
       const end=release+volleyStep*4
       if(p<release)frame=count(shot,p/release*bowRelease)
       else if(p<end)frame=loop((p-release)/volleyStep+1e-7)<.43?4:3
       else frame=p<.89?4:5
    }else if(bow){
       release=bowRelease
       const ice=id===5&&page===role.b&&group!==3
       const track=key<0&&id===4&&variant===2?lowShot:
                   key<0&&id===5&&variant===0?highIce:ice?frostShot:shot
       frame=count(track,p)
       // Drawing six shows the arrow leaving the bow. Hand off to the
       // battle projectile immediately, then settle into the unstrung pose.
       if(ice&&group!==2&&p>=bowRelease+.042){
          page=role.a;group=3;frame=p<.78?4:5
       }
    }else if(key<0){
       release=.35
       frame=count(variant===0?heavy:variant===2?counter:cut,p)
    }else{
       frame=count(accent[id*5+key]??(key===1||key===4?prayer:skill),p)
       // Recover from a dive through the grounded follow-through.
       if(accent[id*5+key]===slam&&p>.69){
          page=role.a;group=3;frame=p<.82?4:5
       }
    }
    if(p>.945&&key>=0){page=role.a;group=0;frame=0}
 }else{
    p=loop(st.time/2.4)
    frame=count(idle,p)
 }
 const cells=page.groups[group]
 // The last spear in the source run was clipped. Mirror the *timing*
 // of the other passing pose without mirroring the weapon or the body.
 let index=frame
 if(cells.length===5){
    if(page===role.a&&group<2)index=frame<5?frame:group===1?2:3
    else if(page===role.a)index=[0,1,2,3,3,4][frame]
    else index=Math.min(frame,4)
 }
 return {page:page.page,cell:cells[index],index,group,phase:p,key,release,bow}
}

export function castHero(c:CanvasRenderingContext2D,img:Art,id:number,st:Pose & {portrait?:boolean}){
 const {page,cell,phase,key,release,bow,index}=castPose(id,st)
 const [sx,sy,w,h,x,y,dw,dh,tx,ty]=cell
 const scale=st.portrait?1:heroScale[id]
 const fx=st.fx!==false&&key>=0
 const light=(front:boolean)=>{
    c.save()
    c.globalAlpha*=front?.69:.83
    spellCast(c,img,id*5+key,phase,front,bow?54:tx,bow?-113:ty,release)
    c.restore()
 }
 c.save()
 c.scale(scale,scale)
 if(id===7&&key===5)sunCharge(c,phase,index,false,fx)
 else if(fx)light(false)
 c.drawImage(img[page],sx,sy,w,h,x,y,dw,dh)
 if(id===7&&key===5)sunCharge(c,phase,index,true,fx)
 else if(fx)light(true)
 c.restore()
}

