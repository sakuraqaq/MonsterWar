// Generate a portable, offline animation and rig inspector.
const fs=require('fs'),path=require('path'),ts=require('typescript')
const file=p=>fs.readFileSync(path.join(__dirname,p))
function compileSource(textures){
const img={}
for(const n of textures)img[n]='data:image/png;base64,'+file('../assets/resources/'+n+'.png').toString('base64')
const modules=['Frames','Tactics','Gear','Dungeons','Rooms','Content','Berserker','Tracks','Skins','Skeleton','TextureRegions','Arcana','Sorcery','Puppet','Beasts'].map(n=>{
 const js=ts.transpileModule(file('../assets/scripts/'+n+'.ts').toString(),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText
 return '((exports)=>{'+js+'})(mod["./'+n+'"]={});'
}).join('\n')
return modules+'\nconst assets='+JSON.stringify(img)+';\n'+file('export.js').toString()
}
module.exports={compileSource}
if(require.main===module){
 const textures=['spells','veil0','veil1','veil2','veil3','veil4','veil5','veil6','veil7','veil8','rig0','rig1','rig2','ui0','ui1','ui2','foe0','foe1','foe2','foe3','foe4','foe5','foe6','foe7']
 const src=file('studio.html').toString().replace('/*SOURCE*/',()=>compileSource(textures))
 fs.writeFileSync(process.argv[2]||'Studio.html',src)
}
