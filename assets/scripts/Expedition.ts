import { _decorator, Component, Node, Sprite, SpriteFrame, Texture2D, UITransform, resources, ImageAsset, JsonAsset, AudioClip, AudioSource, Input, input, EventTouch, EventMouse, sys, view, ResolutionPolicy, game, Game as Engine, Mask } from 'cc';
import { Game } from './Game';
import {redPages} from './BerserkerAtlas';
import {fitWindow,pointAt,webInsets,desktopPixels} from './Viewport';
import { Cues } from './Foley';
import { Paint, Art } from './Paint';
import { art, W, H } from './Content';
const { ccclass } = _decorator;
// Creator Web: a native scrolling Sprite for the parallax art and a transparent
// dynamic texture for the animated scene, effects and localized controls.
@ccclass('Expedition')
export class Expedition extends Component {
    private viewport!: Node;
    private shape='';
    private retry=0;
    private onResize=()=>{this.shape='';this.retry=performance.now()+1000;};
    private screen!: HTMLCanvasElement;
    private run: Game | null = null;
    private paint!: Paint;
    private layer!: Sprite;
    private backdrop!: Sprite;
    private hud!: Texture2D;
    private track!: AudioSource;
    private cues = new Cues();
    private backFrames: Record<string, SpriteFrame> = {};
    private loaded = false;

    private nodeSprite(name: string, parent: Node = this.node) {
        const n = new Node(name);
        n.layer = this.node.layer;
        parent.addChild(n);
        const sprite = n.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        n.getComponent(UITransform)!.setContentSize(W, H);
        return sprite;
    }
    onLoad() {
        view.setDesignResolutionSize(W, H, ResolutionPolicy.FIXED_HEIGHT);
        const viewport = this.viewport = new Node('Viewport');
        viewport.layer = this.node.layer;
        this.node.addChild(viewport);
        viewport.addComponent(UITransform).setContentSize(W, H);
        viewport.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT;
        this.backdrop = this.nodeSprite('Parallax', viewport);
        const canvas = game.canvas;
        if (canvas)
            canvas.style.touchAction = 'none';
        this.layer = this.nodeSprite('Action');
        this.track = this.node.addComponent(AudioSource);
        this.track.loop = true;
        this.track.volume = .46;
        this.screen = document.createElement('canvas');
        this.screen.width = W;
        this.screen.height = H;
        const ctx = this.screen.getContext('2d')!;
        ctx.fillStyle = '#091429';
        ctx.fillRect(0, 0, W, H);
        this.bindSurface(W,H);
        this.layer.node.getComponent(UITransform)!.setContentSize(W, H);
        const images: Art = {};
        let count = 0;
        const show = (msg: string) => {
            ctx.fillStyle = '#091429';
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#ffde9f';
            ctx.textAlign = 'center';
            ctx.font = 'bold 52px serif';
            ctx.fillText('魔 物 战 争', 640, 330);
            ctx.font = '20px sans-serif';
            ctx.fillText(msg, 640, 404);
            this.hud.uploadData(this.screen);
        };
        show('正在载入远征地图…');
        resources.load('oath', AudioClip, (err, clip) => { if (!err && this.isValid)
            this.track.clip = clip; });
        const complete = () => {
            count++;
            show('正在载入远征地图    ' + count + ' / ' + (art.length + 1));
            if (count === (art.length + 1)) {
                this.run = new Game(sys.localStorage, this.cues.play, (v,volume,voices,effects) => {
                    this.cues.configure(v,voices,effects);
                    this.track.volume=volume;
                    if (v && volume>0) {
                        if (this.track.clip && !this.track.playing)
                            this.track.play();
                    }
                    else if (this.track.playing)
                        this.track.pause();
                });
                const run=this.run;
                let loading=false;
                run.loadRed=()=>{
                    if(loading||run.redReady)return;
                    loading=true;
                    let left=redPages.length, failed=false;
                    for(const name of redPages)resources.load(name,ImageAsset,(error,asset)=>{
                        if(!this.isValid)return;
                        if(error)failed=true;
                        else images[name]=asset.data as HTMLImageElement;
                        if(--left===0){
                            loading=false;run.redReady=!failed;
                            if(failed){run.redFrames=false;run.toast('旧版加载失败，已恢复单手巨剑')}
                        }
                    });
                };
                this.paint = new Paint(ctx, this.run, images);
                this.loaded = true;
            }
        };
        resources.load('foley', JsonAsset, (err, data) => {
            if(!this.isValid) return;
            if(err) console.error(err);
            else this.cues.bank=data.json as Record<string,string>;
            complete();
        });
        art.forEach((name, i) => resources.load(name, ImageAsset, (err, a) => {
            if (!this.isValid)
                return;
            if (err) {
                console.error(err);
                show('资源载入失败  ' + name);
                return;
            }
            images[name] = a.data as HTMLImageElement;
            if (i < 7) {
                const tex = new Texture2D();
                tex.image = a;
                const frame = new SpriteFrame();
                frame.texture = tex;
                this.backFrames[name] = frame;
            }
            complete();
        }));
        input.on(Input.EventType.TOUCH_START, this.down, this);
        input.on(Input.EventType.TOUCH_MOVE, this.move, this);
        input.on(Input.EventType.TOUCH_END, this.up, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.up, this);
        input.on(Input.EventType.MOUSE_MOVE, this.hover, this);
        window.addEventListener('keydown',this.keyDown,true);
        window.addEventListener('keyup',this.keyUp,true);
        game.on(Engine.EVENT_HIDE, this.hide, this);
        window.addEventListener('blur', this.hide);
        window.addEventListener('resize',this.onResize);
        window.addEventListener('orientationchange',this.onResize);
        window.visualViewport?.addEventListener('resize',this.onResize);
        this.onResize();
    }
    private bindSurface(w:number,h:number) {
        // A new texture and frame flush Creator's cached render binding after rotation.
        const oldFrame=this.layer.spriteFrame, oldTexture=this.hud;
        this.screen.width=w; this.screen.height=h;
        const tex=new Texture2D();
        tex.reset({width:w,height:h,format:Texture2D.PixelFormat.RGBA8888});
        const frame=new SpriteFrame();
        frame.texture=tex;
        this.hud=tex;
        this.layer.spriteFrame=frame;
        oldFrame?.destroy();
        oldTexture?.destroy();
    }
    private adjust(){
        const size=view.getVisibleSize(),vw=size.width,vh=size.height;
        const w=window.innerWidth,h=window.innerHeight;
        const key=[vw,vh,w,h,window.devicePixelRatio,Math.max(0,Math.ceil((this.retry-performance.now())/220))].join(',');
        if(!this.run||!w||!h||!vw||!vh||this.shape===key)return;
        this.shape=key;
        const v=fitWindow(w,h,webInsets(w,h),undefined,navigator.maxTouchPoints>0);
        const old=this.run.view;
        if(v.portrait&&!old.portrait)this.run.blur();
        if(old.w!==v.w||old.h!==v.h||old.x!==v.x||old.y!==v.y)this.run.clear();
        this.run.view=v;
        const {width:px,height:py}=desktopPixels(w,h,window.devicePixelRatio);
        if(this.screen.width!==px||this.screen.height!==py){
            this.bindSurface(px,py);
        }
        this.viewport.getComponent(UITransform)!.setContentSize(vw,vh);
        this.layer.node.getComponent(UITransform)!.setContentSize(vw,vh);
    }
    private local(p:{x:number,y:number}){
        const size=view.getVisibleSize();
        return pointAt(this.run!.view,p.x/size.width,1-p.y/size.height);
    }
    private hide = () => { this.run?.blur(); };
    private keyDown=(e:KeyboardEvent)=>{
        if(e.metaKey||e.altKey||e.ctrlKey||!this.run)return;
        const code=e.code||e.key;
        if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','F6'].includes(code))e.preventDefault();
        this.run.key(code,true,e.repeat);
    };
    private keyUp=(e:KeyboardEvent)=>this.run?.key(e.code||e.key,false);
    private hover(e: EventMouse) { if (this.run) {
        if(!this.run||this.run.view.portrait)return;
        const p = this.local(e.getUILocation());
        this.run.hoverX = p.x;
        this.run.hoverY = p.y;
    } }
    private pointer(a: string, e: EventTouch) {
        if(!this.run||this.run.view.portrait)return;
        const p = this.local(e.getUILocation());
        this.run?.pointer(a, e.getID() ?? 0, p.x, p.y);
    }
    private down(e: EventTouch) { this.pointer('down', e); }
    private move(e: EventTouch) { this.pointer('move', e); }
    private up(e: EventTouch) { this.pointer('up', e); }
    update(dt: number) {
        if (!this.loaded || !this.run)
            return;
        this.adjust();
        this.run.tick(dt);
        const bg=this.paint.background(),v=this.run.view,size=view.getVisibleSize();
        const sx=size.width/v.w,sy=size.height/v.h;
        if(this.backdrop.spriteFrame!==this.backFrames[bg.name])this.backdrop.spriteFrame=this.backFrames[bg.name];
        this.backdrop.node.active=bg.name!=='hall'&&!this.run.battle?.chambers;
        this.backdrop.node.getComponent(UITransform)!.setContentSize(bg.w*sx,bg.h*sy);
        this.backdrop.node.setPosition((bg.x-v.x+(bg.w-v.w)/2)*sx,(v.y-bg.y+(v.h-bg.h)/2)*sy);
        this.paint.draw(false);
        this.hud.uploadData(this.screen);
    }
    onDestroy() {
        input.off(Input.EventType.TOUCH_START, this.down, this);
        input.off(Input.EventType.TOUCH_MOVE, this.move, this);
        input.off(Input.EventType.TOUCH_END, this.up, this);
        input.off(Input.EventType.TOUCH_CANCEL, this.up, this);
        input.off(Input.EventType.MOUSE_MOVE, this.hover, this);
        window.removeEventListener('keydown',this.keyDown,true);
        window.removeEventListener('keyup',this.keyUp,true);
        game.off(Engine.EVENT_HIDE, this.hide, this);
        window.removeEventListener('blur', this.hide);
        window.removeEventListener('resize',this.onResize);
        window.removeEventListener('orientationchange',this.onResize);
        window.visualViewport?.removeEventListener('resize',this.onResize);
        this.cues.dispose();
        this.hud?.destroy();
        Object.values(this.backFrames).forEach(f => { f.texture.destroy(); f.destroy(); });
    }
}
