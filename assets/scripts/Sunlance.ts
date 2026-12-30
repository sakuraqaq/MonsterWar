import {sunFrames,sunAngles} from './SunFrames'
import {duration} from './Tracks'

// Channel 60 follows the original twelve groups of five spells.
export const sunId=60, sunRelease=.44, sunRadius=188
export const sunStrikes=[.07,.23,.39]
export const sunGrip=sunFrames[7].slice(8)
export const sunFlightTime=(length:number)=>Math.min(.39,.112+length/2250)
const poses=[0,.06,.132,.204,.293,.357,.405,sunRelease,.495,.56,.666,.8]
export function sunIndex(p:number){
    let i=poses.length-1
    while(i>0&&p<poses[i])i--
    return i
}
type C=CanvasRenderingContext2D
const pi=Math.PI,tau=2*pi,{sin,cos}=Math
const unit=(v:number)=>Math.max(0,Math.min(1,v))
const noise=(i:number)=>{const n=sin(i*91.19+1.412)*37953.799;return n-Math.floor(n)}
function glow(c:C,x:number,y:number,r:number,h:number,color:string){
    c.save()
    c.translate(x,y);c.scale(r,h)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(-1,-1,2,2)
    c.restore()
}
function path(c:C,pts:number[]){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
}
function facet(c:C,col:string,...pts:number[]){
    path(c,pts);c.closePath();c.fillStyle=col;c.fill()
}
function ray(c:C,x:number,y:number,r:number,h:number,col:string){
    facet(c,col,x-r,y,x,y-h,x+r,y,x,y+h)
}
function ring(c:C,r:number,w:number,col:string){
    c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
}
// Subdivide in the direction normal to the arc. Reuse the same path for the
// transparent corona, coloured plasma and hot core. No game RNG or camera offsets.
function arc(c:C,x:number,y:number,tx:number,ty:number,amp:number,width:number,seed:number,blue=false){
    const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1
    const pts=[x,y],steps=len>320?6:len>115?5:len>42?4:3
    function split(a:number,b:number,l:number,r:number,depth:number,strength:number){
        if(!depth)return
        const j=seed*31+pts.length*9+depth*57
        const u=.34+.32*noise(j)
        const mid=a+(b-a)*u,d=l+(r-l)*u+(noise(j+1)-.5)*strength
        split(a,mid,l,d,depth-1,strength*.585)
        pts.push(x+dx*mid-d*dy/len,y+dy*mid+d*dx/len)
        split(mid,b,d,r,depth-1,strength*.585)
    }
    split(0,1,0,0,steps,amp*1.7)
    pts.push(tx,ty);path(c,pts)
    c.lineJoin='bevel';c.lineCap='round'
    c.lineWidth=width*5.8;c.strokeStyle=blue?'#6279ff29':'#ff910025';c.stroke()
    c.lineWidth=width*2.2;c.strokeStyle=blue?'#7ba8ffbd':'#ffc433df';c.stroke()
    c.lineWidth=width;c.strokeStyle=blue?'#e1faff':'#fffde7';c.stroke()
    if(len>260&&width>2){
        for(let n=0;n<6;n++){
            const j=2*Math.floor((.15+n*.113+noise(seed+n)*.14)*(pts.length/2-1))
            const bx=pts[j],by=pts[j+1],ex=bx+(n%2?-1:1)*(50+noise(seed+n)*100)
            const ey=by+50+100*noise(seed+n+6)
            arc(c,bx,by,ex,ey,44,Math.max(.45,width*.16),seed+n*19+23,n%3===0)
        }
    }
}
function corona(c:C,r:number,t:number){
    c.save();c.rotate(t)
    ring(c,r,.82,'#ffdc7cca');ring(c,r*.95,.58,'#ffaf5892')
    for(let j=0;j<32;j++){
        const k=j%8===0?1.39:j%4===0?1.19:j%2===0?1.09:1.04
        facet(c,j%4?'#fbc761b9':'#fff6c8',r*.96,-1.6,r*k,0,r*.96,1.6)
        if(!(j%4))facet(c,'#ffca6f',r*.82,0,r*.9,-2,r*.93,0,r*.9,2)
        c.rotate(tau/32)
    }
    c.restore()
}
function sparks(c:C,t:number,n:number,r:number,up=0){
    for(let j=0;j<n;j++){
        const a=j*2.39996,d=r*(.32+noise(j)*.68)*t
        c.save();c.translate(d*cos(a),d*sin(a)*.68-d*up);c.rotate(a)
        const l=(j%5===0?24:8)*(.3+noise(j+19))
        ray(c,0,0,l,1+noise(13+j),j%4?'#ffe689':'#e5f8ff')
        c.restore()
    }
}
// A single axial lance. Only the discharges branch, never the shaft or blade.
function lance(c:C,power:number,seed:number,held:boolean,light:boolean){
    if(light){
        glow(c,15,0,151,21,'#ff840093');glow(c,90,0,67,36,'#ffca4eb4')
        for(let i=-1;i<=1;i+=2){
            arc(c,-88,0,79,i*8,12*power,1.15,seed+28*i)
            arc(c,37,i*3,144,0,15*power,.75,seed+54*i,true)
        }
    }
    const gap=held?7:0
    facet(c,'#ea8e18',-115,0,-74,-3,-gap,-2,-gap,2,-74,3)
    facet(c,'#fff8bf',-110,0,-gap,-1.6,-gap,1.6)
    facet(c,'#ffae27',gap,-2.4,84,-4,84,4,gap,2.4)
    facet(c,'#fffde6',gap,-1.36,86,-2,86,2,gap,1.36)
    for(const side of [-1,1]){
        c.save();c.scale(1,side)
        facet(c,'#ffc045',54,2,94,13,144,0,93,2)
        facet(c,'#fff9b2',63,3,96,9,144,0,93,2)
        facet(c,'#f89320',63,2,47,15,81,7,91,4)
        facet(c,'#fff6aa',58,11,76,3,84,5)
        facet(c,'#ffda79',-95,1,-107,8,-73,1)
        c.restore()
    }
    facet(c,'#fffff8',58,0,94,-5.5,144,0,94,4.7)
    facet(c,'#ffd861',74,0,92,-2.8,116,0,92,1.8)
    ray(c,92,0,11,2,'#ffffff')
    if(light){
        ray(c,77,0,3,26*power,'#fff9cce6');ray(c,77,0,20,1.4,'#ffffff')
        glow(c,130,0,35,9,'#fff7bbce')
    }
}
export function sunCharge(c:C,p:number,i:number,front:boolean,fx:boolean){
    const q=unit(p/sunRelease),seed=Math.floor(p*32)
    const fade=unit((.62-p)*6.5)
    if(!front&&fx&&fade>0){
        c.save()
        c.globalAlpha*=fade*unit(q*4)
        c.translate(-16,-89)
        glow(c,0,-8,148,148,'#f983005b')
        corona(c,60+q*29,.08+q*.58)
        c.save();c.translate(16,89);c.scale(1,.21)
        glow(c,0,0,159,159,'#ffa52a8f');corona(c,94+q*22,-q*.6);c.restore()
        for(let j=0;j<28;j++){
            const a=tau*noise(30+j),v=(noise(j)+q*.88)%1
            const x=cos(a)*(98-54*v)-10,y=sin(a)*60+78-v*158
            ray(c,x,y,1.1,3+noise(9+j)*6,'#ffe194')
        }
        c.restore()
    }
    if(!front||p>=sunRelease)return
    const [x,y]=sunFrames[i].slice(8)
    c.save();c.translate(x,y)
    if(fx){
        glow(c,0,0,49,49,'#ffbb34b9')
        if(q>.29){
            arc(c,-12,-11,-29,-55+sin(seed)*22,18,1.45,seed)
            arc(c,6,3,32,52,20,.9,seed+53,true)
        }
    }
    c.rotate(sunAngles[i]);c.globalAlpha*=unit((p-.02)*12)
    lance(c,q,seed*3,true,fx)
    c.restore()
}
export function sunShot(c:C,t:number){
    c.save()
    c.scale(.884,.884);c.translate(-144*t,0)
    glow(c,-61,0,195,27,'#ffbb38a3')
    for(let j=0;j<13;j++){
        const y=(noise(j)-.5)*43
        ray(c,-15-132*noise(j+3),y,58+noise(j+13)*55,.43+noise(j+6),j%4?'#ffdd7cad':'#b6e5ffcc')
    }
    lance(c,1,Math.floor(t*14)+210,false,true);c.restore()
}
export function sunBurst(c:C,p:number){
    c.save();c.globalAlpha*=1-p
    const r=55+120*Math.sqrt(p)
    glow(c,0,0,r,r,'#ffba2dc9');glow(c,0,0,1.8*r,12,'#fff6c1')
    ray(c,0,0,r*1.65,4,'#fffdf0');ray(c,0,0,5,r*.78,'#fff4b7')
    sparks(c,.32+Math.sqrt(p),38,158)
    c.rotate(p*.51);ring(c,r*.74,2.2*(1-p),'#ffc245')
    c.restore()
}
export function sunBolt(c:C,p:number,i:number){
    const fin=i===2,t=unit(p),seed=i*73+Math.min(4,Math.floor(p*6)),v=1-t
    const x=fin?0:i===0?-41:41
    c.save()
    c.globalAlpha*=v
    c.save();c.scale(1,.225)
    const r=(fin?sunRadius:137)*(.5+.5*Math.sqrt(t))
    glow(c,0,0,r*1.5,r*1.5,'#ffb443bc')
    ring(c,r,4*v+.3,'#ffe594');ring(c,r*.84,1.7,'#fff8cb')
    if(fin)corona(c,r*.65,t*.3)
    c.restore()
    c.translate(x,-7)
    glow(c,0,-122,fin?112:65,360,'#ffa9148e')
    glow(c,0,-147,fin?35:17,440,'#fff3a0a5')
    glow(c,0,0,fin?206:119,48,'#fff29be8')
    const drift=fin?8:i===0?-72:72
    const width=(fin?8:4.6)*(.25+.75*v*v)
    arc(c,drift,-683,0,0,fin?68:48,width,seed)
    for(const side of [-1,1]){
        arc(c,0,-5,drift+side*60,-462,67,1.38*v+.3,seed+side*14,true)
        arc(c,0,-5,drift+side*124,-278,58,1.23*v+.25,seed+side*58)
        arc(c,0,0,side*(fin?165:94),-12,38,1.64,seed+side*33)
        if(fin)arc(c,0,-4,side*47,-576,62,2.8*v+.34,seed+side*7)
    }
    ray(c,0,0,fin?222:132,4,'#fffacf')
    sparks(c,Math.sqrt(t),fin?41:23,fin?202:132,.55)
    c.restore()
}
// The inspector replays the same launch and impact timeline as a stationary target.
export function sunPreview(c:C,p:number,dist:number){
    const t=(p-sunRelease)*duration.skill6
    if(t<0)return
    c.save()
    const x=sunGrip[0]*.95,y=sunGrip[1]*.95
    const dx=dist-x,dy=-42-y,travel=sunFlightTime(Math.hypot(dx,dy))
    if(t<travel){
        c.translate(x+dx*t/travel,y+dy*t/travel);c.rotate(Math.atan2(dy,dx));sunShot(c,t/travel)
    }else{
        const age=t-travel
        c.globalAlpha*=unit((1-p)/.07)
        c.translate(dist,0)
        if(age<.44){c.save();c.translate(0,-42);sunBurst(c,age/.44);c.restore()}
        for(let i=0;i<sunStrikes.length;i++){
            const v=(age-sunStrikes[i])/.36
            if(v>=0&&v<1)sunBolt(c,v,i)
        }
    }
    c.restore()
}
export function sunIcon(c:C,x:number,y:number,s:number){
    c.save();c.translate(x+s/2,y+s/2);c.scale(s/100,s/100)
    c.fillStyle='#241431';c.fillRect(-50,-50,100,100)
    glow(c,1,2,72,72,'#ee741c');corona(c,37,.1)
    c.rotate(-pi*.25);arc(c,-68,-17,61,-6,23,2.5,307,true)
    arc(c,-52,17,60,6,25,3,389)
    c.translate(-55,0);c.scale(.78,1.4)
    lance(c,1,2,false,false);c.restore()
}
