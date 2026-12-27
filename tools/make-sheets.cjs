const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const folder=path.resolve(process.argv[3]||'sheets')+'/'
const json=(f,v)=>fs.writeFileSync(f,JSON.stringify(v))
function plist(base,info){
 let xml='<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>frames</key><dict>'
 info.rects.forEach(([x,y,w,h],i)=>{xml+='<key>'+base+'_'+String(i).padStart(2,'0')+'.png</key><dict><key>frame</key><string>{{'+x+','+y+'},{'+w+','+h+'}}</string><key>offset</key><string>{0,0}</string><key>rotated</key><false/><key>sourceColorRect</key><string>{{0,0},{'+w+','+h+'}}</string><key>sourceSize</key><string>{'+w+','+h+'}</string></dict>'})
 return xml+'</dict><key>metadata</key><dict><key>format</key><integer>2</integer><key>size</key><string>{'+(info.width*info.columns)+','+(info.height*info.rows)+'}</string><key>textureFileName</key><string>'+base+'.png</string><key>realTextureFileName</key><string>'+base+'.png</string></dict></dict></plist>'
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--disable-background-networking','--no-first-run']})
 try{
  const p=await b.newPage()
  p.on('pageerror',e=>console.log(e.message))
  await p.addInitScript(()=>window.requestAnimationFrame=()=>0)
  await p.goto('file://'+path.resolve(process.argv[2]||'Studio.html'))
  await p.waitForFunction(()=>window.ready,null,{polling:120})
  const list=await p.evaluate(()=>Atlas.names)
  let all=[]
  for(let i=0;i<list.length;i++){
   const dir=String(i).padStart(2,'0')+'-'+list[i],path=folder+dir+'/'
   if(fs.existsSync(path+'atlas.json')){all.push({id:i,name:list[i],dir,clips:JSON.parse(fs.readFileSync(path+'atlas.json'))});continue}
   fs.mkdirSync(path,{recursive:true})
   const sk=await p.evaluate(i=>Atlas.record(i),i)
   json(path+'skeleton.json',sk)
   let clips={}
   for(const [a,clip] of Object.entries(sk.clips)){
    for(const layer of ['attack','skill1','skill2','skill3','skill4','skill5'].includes(a)?['all','fx']:['all']){
     const {info,png}=await p.evaluate(([i,a,layer])=>{const {out,info}=Atlas.sheet(i,a,layer);const png=out.toDataURL().split(',')[1];out.width=0;return {info,png}},[i,a,layer])
     const base=a+'-'+clip.title+(layer==='fx'?'-纯特效':'')
     if(!png)throw Error(base)
     fs.writeFileSync(path+base+'.png',Buffer.from(png,'base64'));fs.writeFileSync(path+base+'.plist',plist(base,info))
     clips[base+'.png']=info
    }
   }
   json(path+'atlas.json',clips);console.log(dir,Object.keys(clips).length)
   all.push({id:i,name:list[i],dir,clips})
  }
  json(folder+'index.json',all)
 }finally{await b.close()}
})()
