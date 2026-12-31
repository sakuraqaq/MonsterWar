// Bundle the actual PC renderer into a self-contained animation reference.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript')
const src=path.join(__dirname,'../assets')
const code=['Frames','Tactics','Gear','Dungeons','Rooms','Content','Berserker','Tracks','TextureRegions','Arcana','LionFrames','Lion','CastFrames','ComboFrames','SunFrames','Sunlance','Cast'].map(n=>{
 const text=fs.readFileSync(path.join(src,'scripts',n+'.ts'),'utf8')
 return '((exports)=>{'+ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText+'})(mod["./'+n+'"]={});'
}).join('\n')
const resources={}
for(const name of fs.readdirSync(path.join(src,'resources'))){
 if(!/^(lion\w+|cast\d+(Body|Arts|Sun|Combo)|veil[01238]|spells)\.png$/.test(name))continue
 resources[name.slice(0,-4)]='data:image/png;base64,'+fs.readFileSync(path.join(src,'resources',name)).toString('base64')
}
const html=fs.readFileSync(path.join(__dirname,'party.html'),'utf8')
fs.writeFileSync(process.argv[2]||'十二职业动作图鉴.html',html.replace('/* BUNDLE */',()=>code+'\nconst resources='+JSON.stringify(resources)+';'))

