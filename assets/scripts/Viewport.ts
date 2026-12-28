import { W, H, clamp } from './Content';

// All four edges are absolute window coordinates, in points (not backing pixels).
export type Edges = Partial<{left:number;top:number;right:number;bottom:number;width:number;height:number}>;
const value=(n: number|undefined, fallback:number)=>Number.isFinite(n) ? Number(n) : fallback;
export function fitWindow(width:number,height:number,safe:Edges={},menu?:Edges,mobile=false) {
    const w=Math.max(1,value(width,W)),h=Math.max(1,value(height,H));
    let l=value(safe.left,0),t=value(safe.top,0);
    let r=value(safe.right,l+value(safe.width,w-l)),b=value(safe.bottom,t+value(safe.height,h-t));
    // Some devices still report portrait bounds on the first landscape callback.
    if (w>h && b>h*1.1 && r<=h+2) {
        const edge=clamp(t,0,w*.16),home=clamp(w-b,0,h*.065);
        l=edge;r=w-edge;t=0;b=h-home;
    }
    if(l<0||r>w+2||r-l<w*.58){l=0;r=w;}
    if(t<0||b>h+2||b-t<h*.55){t=0;b=h;}
    r=Math.min(r,w);b=Math.min(b,h);
    const capLeft=value(menu?.left,w),capBottom=value(menu?.bottom,0);
    const cap=capLeft>w*.52 && capLeft<w && capBottom>0 && capBottom<h*.38;
    // Keep the entire 1280x720 play area. Only the top right controls must
    // clear the capsule. The first portrait row starts below logical y=100.
    let scale=Math.min((r-l)/W,(b-t)/H);
    if(cap)scale=Math.min(scale,(b-capBottom-5)/(H-100));
    scale=Math.max(.0001,scale);
    const ox=(l+r-W*scale)/2;
    const oy=Math.max((t+b-H*scale)/2,cap?capBottom+5-100*scale:t);
    const x=-ox/scale,y=-oy/scale,widthUnits=w/scale,heightUnits=h/scale;
    const left=(l-ox)/scale,right=(r-ox)/scale,top=(t-oy)/scale,bottom=(b-oy)/scale;
    const inset=Math.max(0,Math.min(185,(right-W)*.86));
    const down=clamp((bottom-H)*.75,0,200);
    const header=cap?Math.min(W+inset-16,(capLeft-7-ox)/scale):W+inset-16;
    return {
        x,y,w:widthUnits,h:heightUnits,scale,ox,oy,left,top,right,bottom,header,inset,down,
        joyX:144-inset,joyY:588+down,portrait:h>w,mobile,
        capY:cap?(capBottom+5-oy)/scale:0
    };
}
export type Viewport = ReturnType<typeof fitWindow>;
// Render one backing pixel per display pixel through UHD, including Retina
// windows. Cap total pixels separately so ultrawide displays can use 4096px.
export function desktopPixels(width:number,height:number,ratio:number){
    const scale=Math.min(Math.max(1,ratio||1),4096/Math.max(width,height),Math.sqrt(3840*2160/(width*height)));
    return {width:Math.round(width*scale),height:Math.round(height*scale)};
}
export function pointAt(v:Viewport,u:number,t:number) {
    return {x:v.x+u*v.w,y:v.y+t*v.h};
}
// Read env() only during layout changes. Web views can already exclude
// hardware cutouts; their reported insets are then zero.
export function webInsets(width:number,height:number):Edges {
    const probe=document.createElement('div');
    probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(probe);
    const s=getComputedStyle(probe);
    const bounds={left:parseFloat(s.paddingLeft)||0,top:parseFloat(s.paddingTop)||0,
        right:width-(parseFloat(s.paddingRight)||0), bottom:height-(parseFloat(s.paddingBottom)||0)};
    probe.remove();
    return bounds;
}
