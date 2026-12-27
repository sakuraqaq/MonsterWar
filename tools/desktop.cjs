// Apply desktop window settings after a Web Desktop build in Creator 3.8.8.
const fs=require('node:fs'), path=require('node:path')
const file=path.resolve(__dirname,'../build/web-desktop/src/settings.json')
const settings=JSON.parse(fs.readFileSync(file,'utf8'))
if(settings.engine.platform!=='web-desktop')throw new Error('Use Desktop build only')
settings.screen.exactFitScreen=true
fs.writeFileSync(file,JSON.stringify(settings))
console.log('PC viewport',settings.screen)
