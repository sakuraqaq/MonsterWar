import {redClip,redKeys,redPhase,sampleRed} from './Berserker'
// Local joints use a 160-unit reference rig. Apply one scale at the feet in all
// full-body views, after solving IK, so bone angles and the bow draw stay intact.
export const heightTier = [
 '高','高','高','高',             // 剑士、圣战士、狂战士、魔剑士
 '中','中',                       // 弓箭手、寒冰射手
 '中高','中高','中高',           // 长枪兵、龙骑士、枪姬
 '低','中高','低',               // 魔法师、神官、火焰女巫
] as const
const proportions = { 高:1, 中高:.95, 中:.90, 低:.84 }
export const heroScale = heightTier.map(tier=>proportions[tier])
export const battleZoom = .93
// Motion keys [time, spine tilt, dominant hand X/Y from chest, weapon pitch,
// pelvis shift, pelvis drop]. Spline sampling keeps velocity continuous at keys.
export type Action='idle'|'run'|'attack'|'skill1'|'skill2'|'skill3'|'skill4'|'skill5'|'skill6'|'jump'|'dodge'|'hurt'
export type Pose={action:Action; phase:number; time:number; stride?:number; speed?:number; airborne?:number; variant?:number; injury?:number;land?:number; skeleton?:boolean; fx?:boolean; sprite?:boolean}
export const rigs=['sword','sword','great','sword','bow','bow','spear','spear','spear','staff','staff','staff']
export const duration:Record<Action,number>={idle:2.4,run:.564,attack:.48,skill1:.74,skill2:.95,skill3:.68,skill4:.79,skill5:1.06,skill6:1.42,jump:.92,dodge:.42,hurt:.35}
export const hierarchy:Record<string,string>={
 pelvis:'root',lumbar:'pelvis',spine:'lumbar',chest:'spine',neck:'chest',head:'neck',crest:'head',
 shoulderL:'clavicleL',elbowL:'shoulderL',wristL:'elbowL',fistL:'wristL',
 shoulderR:'clavicleR',elbowR:'shoulderR',wristR:'elbowR',fistR:'wristR',
 grip:'fistR',tip:'grip',butt:'grip',
 hipL:'pelvis',kneeL:'hipL',ankleL:'kneeL',toeL:'ankleL',
 hipR:'pelvis',kneeR:'hipR',ankleR:'kneeR',toeR:'ankleR',
 clasp:'spine',cape:'clasp',hem:'cape'
}
// The stance foot rolls over a fixed toe while the body travels forward.
// Once clear of the ground the thigh leads, then the shin unfolds. Define
// that part in joint angles so the knee never snaps through full extension.
export const strideLength=210
const rad=Math.PI/180
export const upperLeg=37, lowerLeg=37.8
export function hipAt(p:number){
 return [4.5*Math.cos(p*2*Math.PI+.68),-76.73+2.54*Math.cos(p*4*Math.PI-1.76)]
}
function stance(p:number){
 const roll=Math.max(0,(p-.14)/.22)
 const a=45*roll*roll*(1.83-.83*roll),r=a*rad
 return [26-p*strideLength+14*(1-Math.cos(r))+7.25*Math.sin(r),-7.25*Math.cos(r)-14*Math.sin(r),a]
}
function anglesAt(p:number){
 const [x,y,a]=stance(p),[ox,oy]=hipAt(p),dx=x-ox,dy=y-oy,d=Math.hypot(dx,dy)
 const u=Math.atan2(dx,dy)+Math.acos((upperLeg**2-lowerLeg**2+d*d)/(2*upperLeg*d))
 const bend=Math.acos((d*d-upperLeg**2-lowerLeg**2)/(2*upperLeg*lowerLeg))
 return [u/rad,bend/rad,a]
}
// [phase, thigh angle, knee flexion, boot pitch, derivatives per cycle].
export const swingKeys=[
 [.36,...anglesAt(.36),-270,-340,239],
 [.385,-18.1,27,52,-117,240,310],
 [.455,-19,56,73,78,524,243],
 [.535,-6.4,94,86,235,385,56],
 [.613,16,116,79,330,151,-207],
 [.672,35,119,63,308,-53,-295],
 [.741,53,106,40,190,-315,-356],
 [.794,58.4,85,22,0,-470,-328],
 [.86,53.7,52,4,-152,-467,-208],
 [.922,41.4,28,-4,-240,-303,-59],
 [.97,30,16.6,-4,-192,-104,95],
 [.987,27.68,16.7,-1.3,-45,128,152],
 [1,...anglesAt(0),227,710,0]
]
export function footTrack(p:number){
 if (p<=.36) return stance(p)
 let j=1
 while(j<swingKeys.length-1 && swingKeys[j][0]<p) j++
 const a=swingKeys[j-1],b=swingKeys[j],span=b[0]-a[0],t=(p-a[0])/span,s=1-t
 const key=(n:number)=>a[n]*s*s*(1+2*t)+b[n]*t*t*(1+2*s)+span*t*s*(s*a[n+3]-t*b[n+3])
 const u=key(1)*rad,l=u-key(2)*rad,[x,y]=hipAt(p)
 return [x+upperLeg*Math.sin(u)+lowerLeg*Math.sin(l),y+upperLeg*Math.cos(u)+lowerLeg*Math.cos(l),key(3)]
}
// Keep the exported inspector track in the original ankle format.
export const strideKeys=Array.from({length:101},(_,i)=>[i/100,...footTrack(i/100)])
export const guard:Record<string,number[]>={
 sword:[2,25,19,17,0,0],great:[4,24,18,16,0,0],bow:[2,37,11,12,0,0],spear:[2,25,18,32,0,0],staff:[1,32,15,4,0,0]
}
export const clips:Record<string,number[][]>={
 drive:[[.13,-11,-5,7,-8,-11,8],[.27,12,13,-9,42,-3,5],[.37,27,43,6,88,13,12],[.54,21,46,13,104,15,14],[.81,9,32,20,67,5,7]],
 launch:[[.14,16,12,36,131,-6,15],[.24,22,23,33,128,3,16],[.36,10,44,-9,45,12,2],[.52,-7,18,-30,-17,3,-2],[.71,-4,20,-15,-8,2,0]],
 chant:[[.14,5,26,15,35,4,7],[.25,-7,14,-10,4,-4,4],[.39,-13,8,-26,-43,-6,6],[.51,-8,19,-20,-27,-4,2],[.63,12,41,0,48,8,6],[.77,15,42,8,57,9,8]],
 lunge:[[.12,-8,9,18,45,-7,6],[.24,-15,-13,10,73,-11,15],[.36,29,46,-1,81,16,13],[.49,26,45,-2,77,13,9],[.66,14,32,14,88,6,8],[.84,1,17,21,65,2,4]],
 wheel:[[.14,-10,14,-9,-49,-5,8],[.34,22,40,7,79,10,11],[.47,13,29,28,132,7,13],[.63,17,41,7,69,11,8],[.77,-6,21,-17,-16,-2,2],[.9,-2,24,1,3,-4,5]],
 sword:[[.14,-14,1,-17,-72,-7,6],[.25,6,31,-22,1,1,1],[.36,23,44,4,86,13,8],[.52,19,34,21,122,11,10],[.73,7,23,19,72,3,4]],
 rising:[[.17,-10,12,35,146,-7,13],[.32,14,42,11,74,9,5],[.46,9,30,-24,-5,10,-2],[.62,1,16,-23,-33,5,-1],[.8,0,19,-3,-8,1,2]],
 great:[[.16,-15,-11,-22,-99,-11,9],[.26,-2,13,-28,-43,-4,3],[.39,25,40,9,85,14,12],[.55,30,32,22,118,15,15],[.77,8,26,27,70,4,5]],
 spear:[[.18,-7,-10,18,72,-10,9],[.24,-4,1,13,86,-7,7],[.35,21,46,4,88,15,11],[.5,22,46,4,91,15,11],[.7,5,14,19,103,3,6]],
 bow:[[.11,9,36,4,18,4,8],[.26,3,49,-21,-10,-1,6],[.43,-2,54,-13,-5,-6,8],[.55,-2,54,-13,-4,-6,8],[.59,-3,54,-13,-4,-7,8],[.66,-10,52,-19,-13,-10,8],[.77,-6,49,-12,-10,-7,7],[.89,0,42,1,5,-2,4]],
 staff:[[.16,-9,13,-8,-33,-6,2],[.29,0,28,-8,15,0,3],[.4,16,42,5,53,9,8],[.61,13,44,7,51,7,6],[.79,3,36,10,27,1,3]],
 sweep:[[.12,-10,3,-8,-54,-6,6],[.21,-13,-8,-21,-89,-10,9],[.31,15,40,-13,36,10,5],[.41,24,39,16,106,16,13],[.62,15,36,23,131,10,8],[.83,3,21,22,65,2,3]],
 vault:[[.11,-8,17,18,11,-3,11],[.26,-7,11,-26,-16,2,-3],[.42,-9,7,-32,-21,3,-5],[.62,-2,21,-16,-9,0,-2],[.8,5,26,4,20,0,5]],
 ward:[[.13,9,10,24,34,3,13],[.26,-9,7,-10,-15,-7,6],[.38,-11,17,-23,-11,-4,1],[.59,-4,27,-14,3,0,2],[.82,1,29,5,11,1,5]],
 spark:[[.12,-6,15,15,-29,-6,9],[.23,-11,10,-16,-36,-8,3],[.34,14,43,0,56,11,7],[.56,15,44,4,63,12,9],[.7,9,36,10,44,7,5]],
 flurry:[[.14,-8,1,16,87,-9,9],[.24,17,42,4,90,13,7],[.32,5,7,5,75,4,6],[.41,21,44,0,77,14,11],[.5,3,4,23,102,1,9],[.59,21,46,15,105,14,12],[.72,7,25,20,89,5,7]],
 spin:[[.14,-6,9,11,-49,-6,9],[.29,17,39,6,105,12,7],[.47,-4,15,0,274,-2,6],[.66,19,40,10,453,11,11],[.81,8,26,2,408,5,7],[1,2,25,18,392,0,0]],
 volley:[[.12,6,42,-2,7,2,5],[.26,-4,54,-14,-4,-4,8],[.34,-8,53,-17,-10,-7,7],[.43,-3,54,-13,-3,-3,9],[.47,-8,53,-14,-9,-6,8],[.55,-2,54,-13,-4,-2,9],[.59,-8,53,-18,-8,-7,8],[.66,-1,54,-12,-3,-3,8],[.7,-7,52,-16,-9,-5,8],[.78,-3,54,-15,-4,-4,9],[.84,-11,51,-19,-14,-9,8],[.93,0,44,0,5,-1,6]],
 dodge:[[.14,19,17,20,62,7,13],[.35,42,-18,24,152,15,27],[.62,39,-16,22,167,15,25],[.86,23,18,28,94,10,15]],
 hurt:[[.13,-20,12,-5,-19,-9,6],[.4,-12,19,11,3,-6,10],[.76,5,23,24,28,3,7]]
}
export const skillTracks=[
 ['sweep','ward'],['vault','ward'],['great','vault'],['spark','vault'],
 ['volley','ward'],['bow','vault'],['spear','spin'],['spark','ward'],
 ['flurry','spear'],['spark','ward'],['vault','ward'],['spark','vault']
]
const extraTracks=[
 ['launch','drive','wheel'],['sweep','ward','vault'],['wheel','great','drive'],['drive','spark','chant'],
 ['bow','bow','bow'],['bow','bow','bow'],['launch','lunge','flurry'],['sweep','ward','lunge'],
 ['lunge','launch','flurry'],['ward','spark','chant'],['spark','ward','vault'],['spark','vault','chant']
]
skillTracks.forEach((a,i)=>a.push(...extraTracks[i]))
export function sample(keys:number[][],t:number,loop=false){
 let j=1
 while(j<keys.length-1&&t>keys[j][0])j++
 const a=keys[j-1],b=keys[j],prev=keys[j-2]||(loop?keys[keys.length-2]:a),next=keys[j+1]||(loop?keys[1]:b)
 const u=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0]))),v=u*u,w=v*u
 const out:number[]=[]
 for(let n=1;n<a.length;n++){
  const l=(b[n]-prev[n])*.38,r=(next[n]-a[n])*.38
  out.push((2*w-3*v+1)*a[n]+(w-2*v+u)*l+(-2*w+3*v)*b[n]+(w-v)*r)
 }
 return out
}
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
export function keyPose(id:number,pose:Pose){
 if(id===2&&redKeys[redClip(pose)])return sampleRed(redClip(pose),redPhase(pose))
 const {action,phase,variant}=pose,weapon=rigs[id],initial=guard[weapon]
 let track=action.startsWith('skill')?skillTracks[id][Number(action.slice(5))-1]:
 action==='attack'?((variant===2&&weapon==='sword')?'rising':weapon):action
 const keys=clips[track]
 if(!keys)return initial.slice()
 return sample([[0,...initial],...keys,...(track==='spin'?[]:[[1,...initial]])],phase)
}

// Right hand, right elbow and string tension. Draw, aim, loose, follow through.
// Offsets are measured from the base of the neck. The elbow is foreshortened
// as the shoulder opens towards the camera during the draw.
export const bowKeys=[
 [0,10,25,-17,31,0],[.105,20,14,-5,28,.03],[.215,24,-3,0,9,.23],
 [.34,7,-5,-20,1,.7],[.465,-5,-3,-32,-4,1],[.57,-7,-3,-33,-5,1],
 [.59,-7,-3,-33,-5,1],[.65,-20,-6,-34,0,.62],[.73,-23,-3,-32,8,.44],
 [.84,-8,9,-27,17,.19],[.949,7,23,-20,29,.04],[1,10,25,-17,31,0]
]
export const bowRelease=.59, volleyRelease=.32,volleyStep=.115
export function archer(id:number,st:Pose){
 const volley=id===4&&st.action==='skill1',p=st.phase
 const active=(id===4||id===5)&&(st.action==='attack'||st.action.startsWith('skill')&&st.action!=='skill2')
 let q=p,release=bowRelease
 if(volley){
  const end=volleyRelease+volleyStep*4
  if(p<volleyRelease)q=p/volleyRelease*bowRelease
  else if(p>=end)q=bowRelease+(p-end)/(1-end)*(1-bowRelease)
  else {const u=(p-volleyRelease)%volleyStep/volleyStep;q=u<.36?.59+u*.33:.708-(u-.36)*.184375}
  release=p<volleyRelease?volleyRelease:volleyRelease+volleyStep*Math.min(4,Math.floor((p-volleyRelease)/volleyStep))
 }
 const [x,y,ex,ey,strength]=sample(bowKeys,q)
 const since=p-release
 const held=active&&(since<0||volley&&since>volleyStep*.32&&p<volleyRelease+4*volleyStep)
 return {active,x,y,ex,ey,strength:active?Math.min(1,Math.max(0,strength)):0,held,since,volley}
}
