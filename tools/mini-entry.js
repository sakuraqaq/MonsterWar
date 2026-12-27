// The first canvas is the WeChat main screen. Keep the same coordinate system
// for drawing and multitouch, even after the player rotates the device.
const {Game,Cues}=require('./core/Game')
const {Paint}=require('./core/Paint')
const {art,W,H}=require('./core/Content')
const screen=wx.createCanvas(),ctx=screen.getContext('2d'),imgs={}
let game,paint,hidden=false,stamp=0,failed=false,loading=false,pending='正在准备远征地图'
let scale,ox,oy,winWidth,winHeight
function layout(){
 const info=wx.getWindowInfo ? wx.getWindowInfo():wx.getSystemInfoSync()
 winWidth=info.windowWidth;winHeight=info.windowHeight
 const safe=info.safeArea||{},left=Math.max(0,safe.left||0),right=Math.min(winWidth,safe.right||winWidth)
 let cap
 try{cap=wx.getMenuButtonBoundingClientRect()}catch(e){}
 const top=cap&&cap.bottom>0 && cap.bottom<winHeight*.28 && cap.left<winWidth*.965 ? cap.bottom+2:Math.max(0,safe.top||0)
 const bottom=Math.min(winHeight,safe.bottom||winHeight)
 const base=Math.min((right-left)/W, (bottom-(safe.top||0))/H)
 const overlap=cap&&cap.left>0&&cap.left<(right+left+base*W)/2-10*base
 const vTop=overlap?top:safe.top||0
 scale=Math.max(.01,Math.min((right-left)/W,(bottom-vTop)/H))
 ox=(left+right-W*scale)/2;oy=(bottom+vTop-H*scale)/2
 const ratio=Math.min(3,Math.max(1,1/scale),2048/Math.max(winWidth,winHeight))
 screen.width=Math.round(winWidth*ratio);screen.height=Math.round(winHeight*ratio)
 if(ctx.setTransform)ctx.setTransform(ratio,0,0,ratio,0,0)
 else ctx.scale(ratio,ratio)
 ctx.fillStyle='#080f1f';ctx.fillRect(0,0,winWidth,winHeight)
 ctx.translate(ox,oy);ctx.scale(scale,scale)
 ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip()
 ctx.imageSmoothingEnabled=true
 if(!ctx.ellipse)ctx.ellipse=function(x,y,a,b,r,start,end,ccw){
  this.save();this.translate(x,y);this.rotate(r);this.scale(Math.max(a,.001),Math.max(b,.001));this.arc(0,0,1,start,end,ccw);this.restore()
 }
}
function title(msg){
 ctx.fillStyle='#091429';ctx.fillRect(0,0,W,H)
 ctx.textAlign='center';ctx.fillStyle='#ffe4ab';ctx.font='bold 58px sans-serif'
 ctx.fillText('魔 物 战 争',640,323)
 ctx.font='24px sans-serif';ctx.fillStyle='#dfebff';ctx.fillText(msg,640,408)
}
function loadPackage(name){
 return new Promise((resolve,reject)=>wx.loadSubpackage({name,success:resolve,fail:reject}))
}
function texture(n){
 return new Promise((resolve,reject)=>{
  const im=wx.createImage();im.onload=()=>{imgs[n]=im;resolve()};im.onerror=()=>reject(new Error('图集 '+n));im.src=files[n]
 })
}
const storage={getItem:k=>wx.getStorageSync(k)||null,setItem:(k,v)=>wx.setStorageSync(k,v)}
const music=wx.createInnerAudioContext(),cues=new Cues()
music.loop=true;music.volume=.46;music.src=files.oath
let audioOn=false
function sound(active){
 if(active===audioOn)return
 audioOn=active
 if(!active){music.pause();return}
 music.play()
 if(!cues.ctx&&wx.createWebAudioContext)try{cues.ctx=wx.createWebAudioContext()}catch(e){}
}
function effect(name){
 if(!cues.ctx)return
 try{cues.play(name)}catch(e){cues.ctx=null}
}
async function setup(){
 if(loading)return
 failed=false;loading=true
 try{
  let done=0
  pending='正在加载地图和角色'
  await Promise.all(groups.map(name=>loadPackage(name).then(()=>{pending='正在加载资源包  '+(++done)+' / '+groups.length})))
  done=0
  await Promise.all(art.map(n=>texture(n).then(()=>{pending='正在整理装备  '+(++done)+' / '+art.length})))
  game=new Game(storage,effect,sound)
  paint=new Paint(ctx,game,imgs)
  console.log('魔物战争 · 横屏就绪',winWidth,winHeight,art.length)
 }catch(e){failed=true;pending='资源加载失败，轻触屏幕重试';console.error('资源加载失败',e)}
 loading=false
}
function frame(){
 if(!hidden){
  const t=Date.now()
  if(winWidth<winHeight)title('请旋转设备，横屏冒险')
  else if(paint){game.tick(Math.min(.1,Math.max(0,(t-stamp)/1000)));paint.draw()}
  else title(pending)
  stamp=t
 }
 requestAnimationFrame(frame)
}
function touch(kind){
 return e=>{
  if(failed&&kind==='down'){setup();return}
  if(!paint||hidden||winWidth<winHeight)return
  for(const v of e.changedTouches){
   const x=((v.clientX==null?v.pageX:v.clientX)-ox)/scale,y=((v.clientY==null?v.pageY:v.clientY)-oy)/scale
   if(kind==='down'&&(x<0||x>W||y<0||y>H))continue
   game.pointer(kind,v.identifier==null?0:v.identifier,x,y)
  }
 }
}
wx.onTouchStart(touch('down'));wx.onTouchMove(touch('move'));wx.onTouchEnd(touch('up'));wx.onTouchCancel(touch('up'))
wx.onHide(()=>{hidden=true;if(game)game.blur()})
wx.onShow(()=>{hidden=false;layout();stamp=Date.now()})
if(wx.onWindowResize)wx.onWindowResize(()=>{if(game)game.blur();layout()})
if(wx.setPreferredFramesPerSecond)wx.setPreferredFramesPerSecond(60)
layout();setup();frame()
