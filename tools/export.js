// Runtime and atlases use the same joint solver, including inverse kinematics.
const {heroes,bestiary}=require('./Content'),{frames,beastPage,borders}=require('./Frames')
const {solve,weaponData,redSword}=require('./Skeleton'),{puppet,dress}=require('./Puppet')
const {beast,beastBones,beastMesh,families}=require('./Beasts'),T=require('./Tracks'),{slots}=require('./Skins')
const names=[...heroes.map(h=>h.name),...bestiary],imgs={}
const keys={idle:'待机',run:'移动',attack:'普通攻击',skill1:'技能一',skill2:'技能二',skill3:'技能三',skill4:'技能四',skill5:'技能五',jump:'跳跃',dodge:'闪避',hurt:'受击'}
const combos={attack:1,rise:2,crush:0}
const actions=i=>i===2?['idle','run','jump',...Object.keys(combos),'skill1','skill2','skill3','skill4','skill5','hurt']:i<12?Object.keys(keys):['idle','run','attack','skill1','hurt']
const title=(i,a)=>i===2&&a in combos?['下劈','横斩','上挑'][combos[a]]:i>=12&&a==='skill1'?require('./Tactics').moveOf(i)[0]:a.startsWith('skill')?heroes[i].skills[Number(a.slice(5))-1][0]:keys[a]
const count=(i,a)=>i===2?({idle:24,run:32,jump:32,attack:24,rise:24,crush:24,hurt:12,skill5:60}[a]||36):(i===4||i===5)&&a==='attack'?32:i<12?({idle:24,run:32,jump:24,attack:24,dodge:16,hurt:12}[a]||32):({idle:16,run:20,hurt:12,attack:20,skill1:24}[a])
const seconds=(i,a)=>i===2&&a in combos?.51:(i===4||i===5)&&a==='attack'?heroes[i].interval:i>=12?({run:.72,skill1:.95,attack:.75}[a]||T.duration[a]):T.duration[a]
const data=(i,a,p)=>({action:i===2&&a in combos?'attack':a,phase:p,time:p*seconds(i,a),variant:i===2&&a in combos?combos[a]:i>=66?(a==='skill1'?(i===69?2:1):0):undefined})
const render=(c,i,s)=>(i<12?puppet:beast)(c,imgs,i,s)
const pose=(i,a,p)=>(i<12?solve:beastBones)(i,data(i,a,p))
const canvas=(w,h)=>{const v=document.createElement('canvas');v.width=w;v.height=h;return v}
const loaded=Promise.all(Object.entries(assets).map(([k,src])=>new Promise((ok,no)=>{
 const im=imgs[k]=new Image();im.onload=ok;im.onerror=no;im.src=src
})))
// Return the unscaled RGBA cell for this clip. The atlas uses canonical
// orientations, while exported textures face the same way as the preview.
const magic=require('./Arcana'),uv=require('./TextureRegions').regions
function textureInfo(i,a){
 if(i===2&&a in combos)return null
 if(a!=='attack'&&!a.startsWith('skill'))return null
 const ch=i*5+Number(a.slice(5))-1
 const n=i>=12?magic.enemyImage(i,data(i,a,0).variant):
   a==='attack'?[144,145,146,147,37,42,48,156,59,9,10,11][i]:magic.heroImage(ch)
 return {page:magic.pageNames[n>>4]+'.png',id:n,region:uv[n>>4][n%16],mirror:i>=12||ch===52||ch===55}
}
function master(i,a,flip=false){
 const info=textureInfo(i,a)
 if(!info)return null
 const [,,w,h]=info.region,img=canvas(w,h)
 magic.stamp(img.getContext('2d'),imgs,info.id,w/2,h/2,(info.mirror!==flip?-1:1)*w,h)
 return img
}
function record(i){
 const sk=pose(i,'idle',0),boneNames=Object.keys(sk)
 const rig={id:i,name:names[i],family:i<12?T.rigs[i]:families[i-12],facing:i<12?'right':'left',unitHeight:160,
    channels:['localX','localY','localRadians','worldX','worldY','worldRadians'],
    bones:boneNames.map(n=>({name:n,parent:sk[n].parent})),clips:{}}
 if(i<12){
  // Pose data stays in rig space. Scale its root once when replaying with the sprite attachments.
  rig.heightTier=T.heightTier[i];rig.rootScale=T.heroScale[i]
  rig.headScale=[.85,.85,.84,.85,.86,.88,.85,.85,.88,.84,.87,.84][i];rig.texture='rig'+Math.floor(i/4)+'.png';rig.slots=slots[i];rig.dress=dress[i];rig.weapon=weaponData(i)
  rig.attachments=['head','torso','cape','upperArm','forearm','hand','thigh','shin','boot','weapon']
  const t=T.rigs[i],which=[t,...T.skillTracks[i],'hurt','dodge',...(t==='sword'?['rising']:[])]
  rig.motion={bowHand:t==='bow'?T.bowKeys:undefined,bowRelease:t==='bow'?T.bowRelease:undefined,stance:T.guard[t],strideLength:T.strideLength,stride:T.strideKeys,swingAngles:T.swingKeys,legLengths:[T.upperLeg,T.lowerLeg],skills:T.skillTracks[i],keys:Object.fromEntries(which.map(k=>[k,T.clips[k]]))}
  if(i===2){
    const {redKeys}=require('./Berserker')
    Object.assign(rig.motion,{stance:redKeys.idle[0].slice(1),keys:{...redKeys,hurt:T.clips.hurt},skills:['skill1','skill2','skill3','skill4','skill5'],combos,redSword})
  }
 }else{rig.texture=beastPage(i)+'.png';rig.region=frames[i];rig.cutline=borders[i];rig.mesh=beastMesh(i)}
 for(const a of actions(i)){
  const n=count(i,a)
  rig.clips[a]={title:title(i,a),effect:textureInfo(i,a),duration:seconds(i,a),loop:['idle','run'].includes(a),poses:Array.from({length:n},(_,f)=>{
   const joints=pose(i,a,f/n)
   return boneNames.map(n=>{const j=joints[n];return [j.lx,j.ly,j.angle,j.x,j.y,j.a].map(x=>+x.toFixed(5))})
  })}
 }
 return rig
}
// Union all frames to preserve foot placement. Combined and effect layers use the same rectangle.
const boxes=new Map()
function bounds(i,a){
 const key=i+'-'+a
 if(boxes.has(key))return boxes.get(key)
 const n=count(i,a),tmp=canvas(920,670),c=tmp.getContext('2d',{willReadFrequently:true})
 c.translate(460,448)
 for(let f=0;f<n;f++)render(c,i,data(i,a,f/n))
 const d=c.getImageData(0,0,920,670).data
 let l=920,r=0,t=670,b=0
 for(let y=0;y<670;y++)for(let x=0;x<920;x++){
  if(!d[(920*y+x)*4+3])continue
  if(l>x)l=x;if(r<x)r=x;if(t>y)t=y;if(b<y)b=y
 }
 if(l<1||r>918||t<1||b>668||r<l)throw Error('超出图幅 '+key+' '+[l,r,t,b])
 const k=i<12?1.5:i>=66?1.45:1
 const box={width:Math.ceil((r-l+21)*k/2)*2,height:Math.ceil((b-t+21)*k/2)*2,anchorX:Math.round((470-l)*k),anchorY:Math.round((458-t)*k),scale:k}
 boxes.set(key,box)
 return box
}
function sheet(i,a,layer='all',p=null,bones=false,flipped=false){
 const n=p==null?count(i,a):1,cols=n===1?1:n===32?(bounds(i,a).width>512?6:8):n===24?6:n===20?5:4,rows=Math.ceil(n/cols)
 const box=bounds(i,a),{width:w,height:h,anchorX:x,anchorY:y,scale:k}=box
 const out=canvas(w*cols,h*rows),c=out.getContext('2d'),rects=[]
 for(let f=0;f<n;f++){
  const l=f%cols*w,t=Math.floor(f/cols)*h
  c.save();c.beginPath();c.rect(l,t,w,h);c.clip();c.translate(l+(flipped?w-x:x),t+y);c.scale(flipped?-k:k,k)
  render(c,i,{...data(i,a,p==null?f/n:p),sprite:layer!=='fx',fx:layer!=='body',skeleton:bones})
  c.restore();rects.push([l,t,w,h])
 }
 return {out,info:{...box,rootScale:i<12?T.heroScale[i]:1,anchorX:flipped?w-x:x,flipped,action:a,layer,title:title(i,a),frames:n,columns:cols,rows,duration:seconds(i,a),rects}}
}
window.Atlas={record,sheet,master,textureInfo,names,keys,actions,title}
