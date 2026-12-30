// Export untrimmed RGBA images using the same poses and timing as the studio.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const {compileSource}=require('./studio.cjs')
const names={
 idle:'idle',run:'run',jump:'jump',attack:'cross',rise:'rise',crush:'crush',
 skill1:'quake',skill2:'rage',skill3:'scythe',skill4:'execute',skill5:'rupture'
}
async function main(){
 if(!process.argv[2])throw Error('Usage: node tools/export-berserker.cjs OUTPUT_DIRECTORY')
 const dir=path.resolve(process.argv[2])
 fs.mkdirSync(dir,{recursive:true})
 if(fs.readdirSync(dir).some(f=>f.endsWith('.png')||f==='clips.json'))throw Error('Choose an empty frame directory')
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-gpu','--disable-background-networking']})
 try{
  const page=await browser.newPage()
  const source=compileSource(['rig0'])
  await page.addScriptTag({content:'(()=>{const mod={},require=k=>mod[k];\n'+source+'\nwindow.studio={loaded,canvas,count,seconds,title,data,render}})()'})
  await page.exposeFunction('emitPng',(file,bytes)=>{
   if(!/^\d\d_[a-z]+_\d{3}\.png$/.test(file))throw Error('Unexpected name '+file)
   return fs.promises.writeFile(path.join(dir,file),Buffer.from(bytes,'base64'),{flag:'wx'})
  })
  const manifest=await page.evaluate(async names=>{
   const {loaded,canvas,count,seconds,title,data,render}=window.studio
   await loaded
   const pivot=[480,690],size=[1024,768],out=canvas(...size),c=out.getContext('2d')
   c.imageSmoothingQuality='high'
   let total=0
   const clips=[]
   for(const [action,clip] of Object.entries(names)){
    const n=count(2,action)
    clips.push({clip,name:action==='run'?'奔跑':title(2,action),duration:seconds(2,action),first:total,count:n})
    for(let j=0;j<n;j++){
     c.clearRect(0,0,...size)
     c.save()
     c.translate(...pivot)
     c.scale(2.58,2.58)
     render(c,2,{...data(2,action,j/n),fx:false,skeleton:false})
     c.restore()
     await window.emitPng(String(clips.length).padStart(2,'0')+'_'+clip+'_'+String(j).padStart(3,'0')+'.png',out.toDataURL().split(',')[1])
     total++
    }
   }
   return {pivot,canvas:size,total,clips}
  },names)
  fs.writeFileSync(path.join(dir,'clips.json'),JSON.stringify(manifest,null,2))
  console.log(manifest.total+' frames in '+manifest.clips.length+' clips')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.message.slice(0,600));process.exitCode=1})
