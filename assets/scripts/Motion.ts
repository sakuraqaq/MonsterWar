import type {Effect} from './Battle'
import {Art,stamp,arcing,glints,hits} from './Arcana'
type C=CanvasRenderingContext2D

// Additional image passes for hits, ground contact and delayed attacks.
export function drawMotion(c:C,img:Art,f:Effect,p:number,job:number){
 const {kind,r,dx,dy,channel:ch}=f,k=1-p,q=1-k**3,peak=Math.sin(Math.sqrt(p)*Math.PI)
 const dir=dx<0?-1:1
 switch(kind){
  case 'arc': {
    c.scale(dir,dy<0?-1:1)
    const slash=ch===12?28:ch===13?29:ch===43?61:ch===5?13:arcing[job]
    stamp(c,img,slash,r*(.28+q*.29),r*(q-.55)*.67,r*1.23,r*1.51,(q-.53)*1.23,ch<0?.6:.88)
    return
  }
  case 'thrust':
    c.scale(dir,1)
    if(dy)c.rotate(dy)
    stamp(c,img,ch===33?51:job===8?59:job===7?156:48,r*q*.5,0,r*(.29+.92*q),ch===33?103:72,0,.83)
    return
  case 'rush':
    stamp(c,img,job===4?4:job===5?46:19,-dir*r*p*.64,0,dir*r*1.63,93,0,.69*k)
    return
  case 'aura':
    stamp(c,img,152,0,0,2.9*r*q,64*q,0,.94)
    stamp(c,img,ch===53?72:10,0,-64-96*p,r*1.22,r*1.22,p,.84)
    for(let j=0;j<5;j++)stamp(c,img,12,Math.sin(j*8+p)*67,-24-102*q+24*Math.sin(j),25,32,j+p*2,.78)
    return
  case 'spark':{
    const u=f.dur*p
    stamp(c,img,159,dx*u,dy*u+210*u*u,r*6*k,r*3,Math.atan2(dy,dx),.94,true)
    return
  }
  case 'puff':
    stamp(c,img,157,0,-9*q,r*(1+2.3*q),r*1.17,0,.83*k)
    return
  case 'bolt':
    stamp(c,img,64,0,-209,2*r,508,0,.91)
    stamp(c,img,68,0,-31,1.42*r*peak,r*peak,p*2,.93,true)
    return
  case 'meteor': {
    const dist=297*(1-q)
    stamp(c,img,15,dir*(dist*.48+39),-74-dist,dir*179,188,0,.97)
    if(q>.61)stamp(c,img,149,0,-44,201*q,157*q,0,.83)
    return
  }
  case 'holy':case 'storm':case 'blizzard':{
    if(kind==='blizzard'){
      // Shearing ice lances and flying chips land under the caster's snow sigil.
      const y=-43-312*(1-q),x=dir*87*(1-q)
      for(let j=-1;j<=1;j++){
        stamp(c,img,42,x+j*44,y-96-Math.abs(j)*54,212-39*Math.abs(j),61,Math.PI*.5+.28*dir,.95)
      }
      stamp(c,img,44,0,-52,146*q,114*q,Math.PI*.41,.94*peak)
      stamp(c,img,154,0,2,190*q,46*q,0,.96*peak)
      return
    }
    const sword=kind==='storm',a=sword?33:ch===9?25:21
    const h=294
    stamp(c,img,a,dir*(1-q)*57,-h*.41-235*(1-q),sword?187:162,h,-dir*(1-q)*.25,.93)
    stamp(c,img,sword?110:79,0,-30,197*q,129*q,0,peak*.85)
    return
  }
  case 'seal': stamp(c,img,40,0,-97,132*q,139*q,0,.9);return
  case 'web':case 'eruption':
    stamp(c,img,kind==='web'?94:127,0,-83*peak,r*2,193*peak);return
  case 'burst': case 'contact':{
    const impact=kind==='contact'?hits[job]:ch>=0&&ch<60?hits[Math.floor(ch/5)]:ch>=126&&ch<138?110:ch>=138||r>=150?149:148
    const w=r*(.47+q*1.52)
    stamp(c,img,impact,0,0,w,w,impact===149?0:dir*.38*p,.9)
    stamp(c,img,159,0,0,r*2.62*k,r*1.65*k,dir*.37,.87,true)
    glints(c,img,p,r*.86,7,job)
    return
  }
 }
}
