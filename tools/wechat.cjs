// Node.js build of the WeChat Mini Game entry, sharing Creator's TypeScript sources.
const fs=require('fs'),path=require('path'),ts=require('typescript'),sharp=require('sharp')
const root=path.resolve(__dirname,'../assets'),dest=path.resolve(process.argv[2]||path.join(__dirname,'../../MonsterWar-WeChat'))
const dir=n=>fs.mkdirSync(path.join(dest,n),{recursive:true}), file=(n,s)=>fs.writeFileSync(path.join(dest,n),typeof s==='string'?s:JSON.stringify(s,null,2))
const configPath=path.join(__dirname,'wechat.local.json')
const appid=process.env.WECHAT_APPID || (fs.existsSync(configPath) && JSON.parse(fs.readFileSync(configPath,'utf8')).appid)
if(!appid)throw new Error('Set WECHAT_APPID or configure appid in tools/wechat.local.json')
const bundles={
  '':['hall.jpg','oath.mp3','icons.jpg'],
  knights:['rig0.png','rig1.png','rig2.png'],
  foes:['monsters.png','spells.png'],
  maps:['tiles.png','canopy.jpg','cavern.jpg','inferno.jpg','wood.jpg','mine.jpg','abyss.jpg']
}
const roots=Object.keys(bundles).filter(Boolean), files={}
for(const [group,items] of Object.entries(bundles)){
 dir(group)
 if(group) file(group+'/game.js','// Resources for '+group+'\n')
 for(const item of items)files[item.split('.')[0]]=group?group+'/'+item:item
}
file('project.config.json',{description:'魔物战争 · 横屏动作 RPG',compileType:'game',appid,projectname:'MonsterWar',setting:{urlCheck:true,es6:false,postcss:false,minified:true,enhance:false,uploadWithSourceMap:false,compileWorklet:false},packOptions:{ignore:[],include:[]},condition:{}})
file('game.json',{deviceOrientation:'landscape',showStatusBar:false,subpackages: roots.map(name=>({name,root:name+'/'}))})
dir('core')
for(const name of ['Frames','Content','Motion','Berserker','BerserkerAtlas','Tracks','Skins','Skeleton','Sorcery','Puppet','Beasts','Battle','Game','LionFrames','Lion','CastFrames','ComboFrames','Cast','Paint']){
 let src=fs.readFileSync(path.join(root,'scripts',name+'.ts'),'utf8')
 // The mobile atlases use a smaller texture but keep the same UV mapping.
 if(name==='Skins')src+='\nslots.forEach(list=>list.forEach(r=>r.forEach((v,i)=>r[i]=v*.75)))'
 if(name==='Frames')src+='\nframes.slice(12).forEach(r=>r.forEach((v,i)=>r[i]=v*.75))'
 file('core/'+name+'.js',ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2018,removeComments:true}}).outputText)
}
file('game.js','const files='+JSON.stringify(files)+', groups='+JSON.stringify(roots)+';\n'+fs.readFileSync(path.join(__dirname,'mini-entry.js'),'utf8'))
async function pack(){
 for(const [n,to] of Object.entries(files)){
  const f=path.join(root,'resources',path.basename(to)),out=path.join(dest,to)
  if(process.argv.includes('--code-only')&&fs.existsSync(out))continue
  if(to.endsWith('.mp3'))fs.copyFileSync(f,out)
  else if(to.endsWith('.jpg'))await sharp(f).resize({width:n==='icons'?896:n==='hall'?1360:1440,withoutEnlargement:true}).jpeg({quality:81,mozjpeg:true}).toFile(out)
  else {
   let pic=sharp(f)
   if(n.startsWith('rig'))pic=pic.resize(1440,1296)
   if(n==='monsters')pic=pic.resize(1470,2535)
   if(n==='spells')pic=pic.resize(896,896)
   await pic.png({palette:true,colours:256,dither:.42,effort:4,compressionLevel:9}).toFile(out)
  }
  console.log(n,Math.ceil(fs.statSync(out).size/1024)+' KiB')
 }
}
pack().catch(e=>{console.error(e);process.exitCode=1})
