import {clamp} from './Content'
import {archer,Pose,rigs,hierarchy,keyPose,footTrack,lerp,hipAt,upperLeg,lowerLeg} from './Tracks'
export type Joint={name:string,parent:string,x:number,y:number,a:number,lx:number,ly:number,angle:number}
export type Skeleton=Record<string,Joint>
export type Point={x:number,y:number}
const {cos,sin,atan2,sqrt,hypot}=Math,deg=Math.PI/180
export function child(b:Skeleton,name:string,parent:string,x:number,y:number,angle:number=0){
 const base=b[parent],a=base?.a||0
 return b[name]={name,parent,lx:x,ly:y,angle,x:(base?.x||0)+x*cos(a)-y*sin(a),y:(base?.y||0)+y*cos(a)+x*sin(a),a:a+angle}
}
export function world(b:Skeleton,name:string,x:number,y:number,a=0){
 const parent=hierarchy[name]||'',p=b[parent],angle=p?.a||0,dx=x-(p?.x||0),dy=y-(p?.y||0)
 return child(b,name,parent,dx*cos(angle)+dy*sin(angle),dy*cos(angle)-dx*sin(angle),a-angle)
}
// Two-link inverse kinematics with radial reach clamping. Bend sign differs for
// elbows and knees. Local rotations propagate through child joints.
function ik(b:Skeleton,from:string,mid:string,end:string,tx:number,ty:number,l1:number,l2:number,bend:number){
 const start=b[from],dx=tx-start.x,dy=ty-start.y
 const dist=clamp(hypot(dx,dy),Math.abs(l1-l2)+.1,l1+l2-.0001)
 const angle=atan2(dy,dx),along=(l1*l1-l2*l2+dist*dist)/(2*dist),away=sqrt(Math.max(0,l1*l1-along*along))*bend
 const p=world(b,mid,start.x+cos(angle)*along-sin(angle)*away,start.y+sin(angle)*along+cos(angle)*away,angle+atan2(away,along)-Math.PI/2)
 const ax=start.x+dist*cos(angle),ay=start.y+dist*sin(angle)
 return world(b,end,ax,ay,atan2(ay-p.y,ax-p.x)-Math.PI/2)
}
export function solve(id:number,state:Pose):Skeleton{
 const {time,phase:p,action}=state,b:Skeleton={},t=time*2.9
 const move=clamp(state.speed??(action==='run'?1:0),0,1),run=state.stride??(action==='run'?p:0)
 const jump=state.airborne??(action==='jump'?p:-1)
 const air=jump>=0,hop=air?sin(Math.PI*jump):0
 const type=rigs[id],bow=type==='bow',spear=type==='spear',mage=type==='staff',wounded=state.injury||0
 const aim=archer(id,state),power=aim.strength
 const [lean,mx,my,pitch,sway,drop]=keyPose(id,state)
 const step=run*2*Math.PI,breath=sin(t),heavy=id===2||id===7
 // The low point follows loading; the high point is in flight.
 const low=cos(2*step-1.76),[hipSwing,runHeight]=hipAt(run)
 const support=1-move
 const active=action==='attack'||action.startsWith('skill')
 const actionMix=active?Math.min(1,p*5.8,(1-p)*4.9):0
 const settle=Math.sin((state.land||0)*Math.PI)
 const torsion=move*(1-actionMix)*cos(step+.97)
 const thrust=active?Math.min(1,Math.max(-1,sway/12)):0
 const hipX=(sway-7*wounded)*support
 // Idle stance is solved from the actual leg span. The breathing layer ends at the ribs.
 const halfHip=heavy?8:7.2
 const halfStance=heavy?17:(id===5||id===8||id>=9)?14.6:15.9
 const restY=-7.25-sqrt((upperLeg+lowerLeg)**2-(halfStance-halfHip)**2)
 const compression=drop+3*wounded+Math.abs(sway)*.24
 const hipY=lerp(restY+compression,runHeight,move)+5*hop+settle*7
 const runLean=[20,16,13,19,20,17,18,14,21,14,13,17][id]+1.15*sin(step*2-.38)
 const tilt=(lean+runLean*move*(1-.64*actionMix)+(air?6:0)+breath*1.2*(1-move)-12*wounded+settle*6)*deg
 world(b,'root',0,0)
 world(b,'pelvis',hipX,hipY)
 // Pelvis initiates the strike. Rib cage follows, gaze compensates.
 const follow=(move*.04*sin(step*2-1.2)+.057*thrust)*(1-wounded)
 child(b,'lumbar','pelvis',0,-4,tilt*.38-follow)
 child(b,'spine','lumbar',0,-4,tilt*.62+follow)
 child(b,'chest','spine',0,-22,.44*follow+.012*breath)
 child(b,'neck','chest',0,-17-breath*1.25*(1-move)-.76*move*low,-b.chest.a*(.61+.25*move))
 child(b,'head','neck',1,-1,(-1+power*5+sin(t-.36)*1.6*(1-move)+move*.68*sin(step*2))*deg)
 child(b,'crest','head',1,-29,0)
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,off=side==='L'?0:.5
  const [px,py,ang]=footTrack(((run+off)%1+1)%1)
  const hip=child(b,'hip'+side,'pelvis',sign*lerp(halfHip,hipSwing,move),0,0)
  let ax=lerp(sign*halfStance,px,move),ay=lerp(-7.25,py,move),a=ang*move
  if(aim.active&&!air){ax+=sign*power*(sign>0?15:13)*(1-move);a+=sign>0?0:-8*power*(1-move)}
  if(air){
   ax=lerp(ax,sign>0?24+9*hop:-27,Math.min(1,hop*4))
   ay-=hop*(sign>0?27:17)
   a=lerp(a,sign>0?-5:50,hop)
  }
  if(action==='dodge'){ax+=sin(p*Math.PI)*sign*17;ay-=sign<0?12*sin(p*Math.PI):0}
  const ankle=ik(b,hip.name,'knee'+side,'ankle'+side,ax,ay,upperLeg,lowerLeg,-1)
  ankle.a=a*deg;ankle.angle=ankle.a-b['knee'+side].a
  child(b,'toe'+side,'ankle'+side,14,5,0)
 }
 const collar=child(b,'clasp','chest',-7,-14,0)
 const breeze=power*31+(aim.active&&aim.since>=0?12*Math.exp(-aim.since*8)*sin(aim.since*24):0)+(id===1?6:2.9)*sin(t-1)*(1-move)+46*move+7*hop+lean*.16+sin(step*2)*move*3.8
 const cape=world(b,'cape',collar.x,collar.y,(breeze-15)*deg)
 // Four connected sections of cloth. Delay increases down the free edge.
 let fabric='cape'
 for(let j=1;j<=4;j++){
  const lag=(.043+.026*move)*sin(t*1.46-j*.92)+move*.052*sin(step-j*.86)
  const drag=active?.042*sin(2*Math.PI*p-j*.64)*actionMix:0
  const next=j===4?'hem':'fold'+j
  child(b,next,fabric,-12.25,23.5,lag+drag+.012*hop);fabric=next
 }
 const chest=b.neck,turn=torsion*3.1+thrust*4.8
 for(const sign of [-1,1]){
   const side=sign>0?'L':'R'
   child(b,'clavicle'+side,'chest',sign*3.4,-6,-b.chest.a)
   world(b,'shoulder'+side,chest.x+sign*9.4-turn*sign,
       chest.y+10+sign*(1.8*torsion-2.15*thrust)-power*1.7)
 }
 const sl=b.shoulderL,sr=b.shoulderR
 const amount=actionMix,cycle=sin(step)*move*(1-amount)
 let angle=(pitch+cycle*7+breath*1.3+move*(spear?29:mage?9:bow?13:10)*(1-amount))*deg
 let tx=chest.x+mx+cycle*7,ty=chest.y+10+my+cycle*6+breath
 let lx=tx-sin(angle)*10,ly=ty+cos(angle)*10
 if(spear){tx=Math.min(tx,chest.x+24);lx=tx+sin(angle)*28;ly=ty-cos(angle)*28}
 if(mage){lx=sl.x+15+10*cycle;ly=sl.y+39-6*cycle;lx+=amount*20;ly-=amount*(action==='skill2'?59:38)}
 if(bow){
  lx=tx+power*2.4;ly=ty
  tx=chest.x+(aim.active?aim.x:10)-cycle*17;ty=chest.y+(aim.active?aim.y:25)+cycle*9
 }
 // The free arm counter-swings with the opposite thigh. The weapon arm
 // travels less; two-handed grips stay together even during weight transfer.
 const gait=move*(1-amount)*(action==='dodge'?1-Math.sin(Math.PI*p):1),swing=cos(step+.97)
 if(gait>0){
  const pump=(j:Joint,v:number)=>{
   const upper=(-15+55*v)*deg,fore=(73+48*v-8*sin(step))*deg
   return [j.x+23*sin(upper)+24*sin(fore),j.y+23*cos(upper)+24*cos(fore)]
  }
  if(bow){
   const hand=pump(sr,swing)
   tx=lerp(tx,hand[0],gait);ty=lerp(ty,hand[1],gait)
   lx=lerp(lx,sl.x+18-11*swing,gait);ly=lerp(ly,sl.y+32+5*swing,gait)
   angle=lerp(angle,(38+9*swing+2*low)*deg,gait)
  }else if(spear||type==='great'){
   tx=lerp(tx,chest.x+(spear?5:17)+swing*6,gait)
   ty=lerp(ty,chest.y+37+2.3*low-swing*2,gait)
   angle=lerp(angle,((spear?84:38)+swing*3-2*low)*deg,gait)
   lx=tx-sin(angle)*10;ly=ty+cos(angle)*10
  }else{
   const hand=pump(sl,-swing)
   lx=lerp(lx,hand[0],gait);ly=lerp(ly,hand[1],gait)
   // Light weapons trail behind the hips. Their inertia damps the arm swing.
   const drag=type==='sword'&&id!==1
   tx=lerp(tx,chest.x+(drag?-36:mage?13:7)+swing*(drag?7:10),gait)
   ty=lerp(ty,chest.y+(drag?35:40)+low*2-6*swing,gait)
   angle=lerp(angle,((drag?-112:mage?32:61)+swing*(drag?5:7)+2*low)*deg,gait)
  }
 }
 // Soft clavicle reach prevents a locked elbow at the tip of a thrust.
 for(const [joint,xx,yy] of [[sr,tx,ty],[sl,lx,ly]] as [Joint,number,number][]){
   const x=xx-joint.x,y=yy-joint.y,d=hypot(x,y)||1
   const stretch=clamp((d-40)*.48,0,7)
   world(b,joint.name,joint.x+x/d*stretch,joint.y+y/d*stretch)
 }
 const R=ik(b,'shoulderR','elbowR','wristR',tx,ty,23.5,24.5,1)
 if(aim.active){
  const blend=Math.min(1,p*7,(1-p)*8)
  const el=b.elbowR
  const ex=lerp(el.x,chest.x+aim.ex,blend),ey=lerp(el.y,chest.y+aim.ey,blend)
  world(b,'elbowR',ex,ey,atan2(ey-sr.y,ex-sr.x)-Math.PI/2)
  world(b,'wristR',R.x,R.y,atan2(R.y-ey,R.x-ex)-Math.PI/2)
 }
 if(spear){const travel=28*Math.min(1,Math.max(.36,(sl.x+46-R.x)/Math.max(1,28*sin(angle))));lx=R.x+sin(angle)*travel;ly=R.y-cos(angle)*travel}
 if(type==='great'||type==='sword'&&gait<.99){
   const hold=type==='great'?1:(1-gait)*actionMix
   lx=lerp(lx,R.x-sin(angle)*10,hold);ly=lerp(ly,R.y+cos(angle)*10,hold)
 }
 const L=ik(b,'shoulderL','elbowL','wristL',lx,ly,24,24,1)
 world(b,'fistR',R.x,R.y,angle);world(b,'fistL',L.x,L.y,bow?angle:mage?L.a:angle)

 child(b,'grip',bow?'fistL':'fistR',0,0,0)
 const size=weaponData(id)
 child(b,'tip','grip',0,-size[0]*size[1],0)
 child(b,'butt','grip',0,size[0]*(1-size[1]),0)
 if(bow){
  const bx=id===4?-22.3:-21.6,by=id===4?43:47
  const u=child(b,'limbUpper','grip',bx,-by),v=child(b,'limbLower','grip',bx,by)
  const settle=aim.active&&aim.since>=0?10*sin(aim.since*117)*Math.exp(-aim.since*24):0
  const ratio=aim.held?Math.min(1,p*6):0
  const sx=lerp((u.x+v.x)/2+settle,R.x,ratio),sy=lerp((u.y+v.y)/2,R.y,ratio)
  const a=atan2(L.y-sy,L.x-sx)
  const n=child(b,'nock','root',sx,sy,a)
  child(b,'arrowhead','nock',aim.held?82:0,0)
 }
 return b
}
// Visual length, hand position along shaft, hand horizontal position, width.
export function weaponData(id:number){
 return [[110,.825,.5,28],[116,.79,.5,29],[131,.819,.5,34],[116,.81,.5,31],
 [114,.5,.75,33],[116,.5,.75,32],[193,.64,.5,19],[191,.64,.5,23],
 [196,.64,.5,19],[153,.55,.5,38],[154,.56,.5,39],[150,.56,.53,45]][id]
}
export function debugPose(c:CanvasRenderingContext2D,b:Skeleton){
 c.save();c.lineJoin='round';c.lineCap='round'
 for(const k of Object.keys(b)){
  const j=b[k],parent=b[j.parent]
  if(!parent||k==='pelvis')continue
  const long=k==='tip'||k==='butt'||k==='hem'
  c.beginPath();c.moveTo(parent.x,parent.y);c.lineTo(j.x,j.y)
  c.strokeStyle='#041329da';c.lineWidth=2.4;c.stroke()
  c.strokeStyle=long?'#ffd271':k.endsWith('L')?'#73ffc0':'#55dcff';c.lineWidth=1.15;c.stroke()
 }
 for(const j of Object.values(b)){
  c.beginPath();c.arc(j.x,j.y,j.name==='grip'?2.1:1.46,0,Math.PI*2)
  c.fillStyle=j.name==='grip'?'#ffbf5b':'#fff9c5';c.fill();c.strokeStyle='#062744';c.lineWidth=.7;c.stroke()
 }
 c.restore()
}

// Short pose transitions are evaluated in joint space, preserving limb lengths.
// Running leg contacts are evaluated live even during a weapon change.
export class PoseMixer {
    private last?:Skeleton;
    private source?:Skeleton;
    private action='';
    private start=-1;
    private span=.09;
    private landing=false;
    private lastAir=false;
    private phase=0;
    mix(next:Skeleton,state:Pose){
        const air=(state.airborne??-1)>=0;
        if(this.last && (state.action!==this.action || air!==this.lastAir ||
            (state.action.startsWith('skill')&&state.phase+.25<this.phase))){
            this.source=this.last;this.start=state.time;
            this.landing=this.lastAir&&!air;
            this.span=state.action==='dodge'?.047:air?.104:this.landing?.092:state.action==='attack'?.069:.094;
        }
        this.action=state.action;this.phase=state.phase;this.lastAir=air;
        const z=clamp((state.time-this.start)/this.span,0,1),t=z*z*(3-2*z);
        if(z>=1)this.source=undefined;
        if(this.source){
            const angle=(a:number,b:number)=>a+t*atan2(sin(b-a),cos(b-a));
            const src=this.source;
            const walking=!air&&!this.landing&&(state.speed||0)>.35;
            for(const key of Object.keys(next)){
                if(walking && /^(hip|knee|ankle|toe|pelvis)/.test(key))continue;
                const j=next[key],a=src[key];
                if(!a)continue;
                const parent=next[j.parent];
                const x=lerp(a.lx,j.lx,t),y=lerp(a.ly,j.ly,t),rotation=angle(a.a,j.a)-(parent?.a||0);
                if(/^(knee|ankle|elbow|wrist)/.test(key)){
                    const length=lerp(hypot(a.lx,a.ly),hypot(j.lx,j.ly),t);
                    const dir=angle(atan2(a.ly,a.lx),atan2(j.ly,j.lx));
                    child(next,key,j.parent,length*cos(dir),length*sin(dir),rotation);
                }else child(next,key,j.parent,x,y,rotation);
            }
        }
        this.last=next;
        return next;
    }
}
