// Import the supplied bestiary sheet as indexed game sprites. Run with Node + sharp.
const sharp=require('sharp'), path=require('node:path'), fs=require('node:fs')
const out=path.resolve(__dirname,'../assets/resources')
const rows=[
 [146,285,6,126,180,0,222],[309,441,6,126,180,0,379],
 [514,650,7,113,154.25,1,587],[676,806,7,113,154.25,1,741],
 [881,1016,6,126,180,2,952],[1043,1173,6,126,180,2,1107],
 ...[1247,1410,1567,1724].map((y,i)=>[y,y+132,7,113,154.25,3,1318+157*i]),
 [1927,2108,4,170,270,4,2020]
]
const colors=[[23,38,56,25,21,17,92],[17,39,43,19,19,18,85],[32,31,57,22,22,23,88],[42,30,36,22,20,17,85],[41,33,44,24,22,20,125]]
function unpack(raw,S,id,mid,t,b,w,idx,cy){
 const [r,g,bl,ar,ag,ab,rad]=colors[idx], left=Math.round((mid-w/2)*S),top=Math.round(t*S),W=Math.round(w*S),H=Math.round((b-t)*S)
 const rgba=Buffer.alloc(W*H*4), mask=new Uint8Array(W*H)
 for(let k=0;k<W*H;k++){
  const x=left+k%W,y=top+Math.floor(k/W), i=3*(x+4480*y)
  let a=raw[i],c=raw[i+1],d=raw[i+2]
  const dx=x/S-mid,dy=y/S-cy, fall=Math.pow(Math.max(0,1-Math.hypot(dx,dy)/rad),1.45)
  const dr=a-r-fall*ar,dg=c-g-fall*ag,db=d-bl-fall*ab
  const chroma=Math.max(dr,dg,db)-Math.min(dr,dg,db)
  const delta=Math.max(Math.abs(dr),Math.abs(dg),Math.abs(db))
  const shadow=(idx===0 && dy>46 && a<34 && c-a>=6 && d-c>=5 && d<=54)||y/S>cy+32 && a<=r+12 && c<=g+10 && d<=bl+8 && chroma<10
  const score=Math.max(chroma*1.1,delta-2)
  mask[k]=shadow?0:Math.max(0,Math.min(255,(score-4)*43))
  rgba[k*4]=a;rgba[k*4+1]=c;rgba[k*4+2]=d
 }
 // Remove tiny flecks and recover enclosed regions of armor.
 function flood(inside,min){
  const seen=new Uint8Array(W*H),q=new Int32Array(W*H)
  for(let k=0;k<mask.length;k++){
   if(seen[k]||(mask[k]>80)!==inside)continue
   let n=1; q[0]=k;seen[k]=1
   for(let i=0;i<n;i++)for(const j of [q[i]-1,q[i]+1,q[i]+W,q[i]-W]){
    if(j<0||j>=mask.length||seen[j]||(mask[j]>80)!==inside) continue
    q[n++]=j;seen[j]=1
   }
   if(n<min)for(let i=0;i<n;i++)mask[q[i]]=inside?0:255
  }
 }
 flood(true,64);flood(false,300)
 let l=W,t0=H,rt=0,bt=0
 for(let k=0;k<W*H;k++){
  if(mask[k]<82)continue
  const x=k%W,y=Math.floor(k/W)
  rgba[k*4+3]=mask[k]
  l=Math.min(l,x);rt=Math.max(x,rt);t0=Math.min(t0,y);bt=Math.max(bt,y)
 }
 return sharp(rgba,{raw:{width:W,height:H,channels:4}}).extract({left:l,top:t0,width:rt-l+1,height:bt-t0+1})
}
async function main(){
 const raw=await sharp(process.argv[2]).removeAlpha().raw().toBuffer()
 const preview=[], sprites=[], coords=[]
 let i=0
 for(const [t,b,n,c,step,idx,cy] of rows)for(let j=0;j<n;j++){
  const sprite=unpack(raw,4480/1152,i,c+step*j,t,b,idx===4?226:idx===0?164:151,idx,cy)
  let {data,info}=await sprite.resize({width:i>=66?524:i<12?480:304,height:i>=66?418:i<12?486:273,fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true})
  const W=info.width,H=info.height
  let x=0,y=0
  // Two atlases, heroes and enemies, allow selective loading in Creator.
  if(i<12){x=i%4*504;y=Math.floor(i/4)*500}
  else if(i<66){x=(i-12)%6*326;y=Math.floor((i-12)/6)*280}
  else {x=(i-66)%3*540;y=2520+Math.floor((i-66)/3)*428}
  sprites.push({input:data,left:x+2,top:y+2});coords.push([x+2,y+2,W,H])
  preview.push({input:await sharp(data).resize(145,149,{fit:'contain',background:'#778797'}).png().toBuffer(),left:i%10*150,top:Math.floor(i/10)*154});i++
 }
 const canvas=(width,height,background='#00000000')=>sharp({create:{width,height,channels:4,background}})
 await canvas(2016,1500).composite(sprites.slice(0,12)).png().toFile(out+'/soldiers.png')
 await canvas(1960,3380).composite(sprites.slice(12)).png().toFile(out+'/monsters.png')
 if(process.argv[3])await canvas(1500,1078,'#20202c').composite(preview).png().toFile(process.argv[3])
 fs.writeFileSync(out+'/../scripts/Frames.ts','// [left, top, width, height] in soldiers (0-11) or monsters (12-69)\nexport const frames='+JSON.stringify(coords)+';\n')
}
main().catch(e=>{console.error(e);process.exit(1)})
