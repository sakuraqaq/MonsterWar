// Optional authoring tool. Reads original RGBA; only writes UV coordinates.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const root=path.join(__dirname,'..','assets')
const pts=(arr,cell)=>{
 const len=arr.length,split=[0]
 for(let j=1;j<4;j++){
  const middle=Math.round(j*len/4),d=Math.round(len*.044)
  let best=middle,score=Infinity
  for(let i=middle-d;i<=middle+d;i++){
   let value=cell*.035*((i-middle)/d)**2
   for(let k=-4;k<=4;k++)value+=arr[i+k]/9
   if(value<score){best=i;score=value}
  }
  split.push(best)
 }
 return split.concat(len)
}
;(async()=>{
 let out=[]
 for(const key of ['spells',...Array.from({length:9},(_,n)=>'veil'+n)]){
  const {data,info:{width:w,height:h}}=await sharp(path.join(root,'resources',key+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const a=new Float64Array(w),b=new Float64Array(h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const v=(data[4*(y*w+x)+3]/255)**3
   a[x]+=v;b[y]+=v
  }
  const X=pts(a,h),Y=pts(b,w)
  console.log(key,X,Y)
  out.push(Array.from({length:16},(_,n)=>{
   let i=n%4,j=n>>2
   return [X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j]]
  }))
 }
 fs.writeFileSync(path.join(root,'scripts/TextureRegions.ts'),'// UV rectangles in page order, from tools/texture-index.cjs\nexport const regions:number[][][]=[\n'+out.map(a=>JSON.stringify(a)).join(',\n')+'\n]\n')
})()
