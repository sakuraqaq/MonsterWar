import { Battle, Command, Input } from './Battle';
import { points, titles, regionId, fresh, Save, heroes, stats, clamp, W, H } from './Content';
import { fitWindow } from './Viewport';
export type Screen = 'home' | 'journey' | 'fight' | 'pause' | 'result' | 'help' | 'book';
export const slot = 'monster-war.pc.v2';
type Rect = {
    x: number;
    y: number;
    w: number;
    h: number;
    action: string;
};
const bindings: Record<string, Command> = { KeyA: 'left', ArrowLeft: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump', KeyJ: 'atk', KeyK: 'q', KeyQ: 'q', KeyR:'r', KeyT:'t', KeyY:'y', Digit1:'q', Digit2:'e', Digit3:'r', Digit4:'t', Digit5:'y', KeyL: 'e', KeyE: 'e', ShiftLeft: 'dash', ShiftRight: 'dash' };
export class Game {
    view=fitWindow(W,H);
    bones = false;
    target=13;
    chapter=0;
    slowMotion=false;
    practice(id:number){
        this.target=12+((id-12+58)%58);
        const stage=this.target<26||this.target===66?6:this.target<38||this.target===67?13:this.target===69?21:20;
        this.battle=new Battle(this.save,stage,this.sfx,this.target);
        this.go('fight');this.acc=0;
    }
    screen: Screen = 'home';
    save: Save = fresh();
    battle: Battle | null = null;
    time = 0;
    controls: Rect[] = [];
    keys: Input = {};
    private heldCodes = new Set<string>();
    held = new Map<number, Command>();
    stick: {
        id: number;
        x: number;
        y: number;
        dx: number;
    } | null = null;
    hoverX = -1;
    hoverY = -1;
    notice = '';
    ttl = 0;
    intro = 0;
    lastLevel = 1;
    acc = 0;
    private duckUntil = 0;
    private audioStarted = false;
    private volume = -1;
    private syncAudio(force=false) {
        if (!this.audioStarted) return;
        const s=this.save, v=s.sound && s.musicOn ? (this.time < this.duckUntil && s.voicesOn ? .15 : .34) : 0;
        if (force || this.volume!==v) {
            this.volume=v;
            this.music(s.sound,v,s.voicesOn,s.effectsOn);
        }
    }
    private listen(){ this.audioStarted=true; this.syncAudio(true); }
    constructor(public storage: Pick<Storage, 'getItem' | 'setItem'>, public sound: (s: string) => void, public music: (v: boolean, volume: number, voices: boolean, effects: boolean) => void) {
        try {
            const data = JSON.parse(storage.getItem(slot) || 'null');
            if (data && data.rank?.length === 12 && data.xp?.length === 12 && data.stars?.length === titles.length && data.skills?.length===12 && data.skills.every((v:number[])=>v.length===5&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=3)) && titles[data.stage] && heroes[data.hero])
                this.save = { ...fresh(), ...data };
        }
        catch { }
    }
    sfx = (s: string) => {
        const voice=/^v[0-9]+_/.test(s);
        if (!this.save.sound || (voice ? !this.save.voicesOn : !this.save.effectsOn)) return;
        if(voice){ this.duckUntil=this.time+1.15; this.syncAudio(); }
        this.sound(s);
    };
    persist() { try {
        this.storage.setItem(slot, JSON.stringify(this.save));
    }
    catch {
        this.toast('存储不可用，进度仅在本次保留');
    } }
    toast(t: string) { this.notice = t; this.ttl = 2; }
    clear() { this.heldCodes.clear(); this.keys = {}; this.held.clear(); this.stick = null; }
    go(s: Screen) { this.screen = s; this.clear(); this.controls = []; this.ttl = 0; }
    play() {
        this.battle = new Battle(this.save, this.save.stage, this.sfx);
        this.go('fight');
        this.acc = 0;
        this.sfx(this.battle.boss?'roar':'start');
    }
    collect() {
        const b = this.battle!, s = this.save, i = s.stage;
        this.lastLevel = stats(s).lv;
        s.xp[s.hero] += b.xp;
        s.gold += b.coins;
        if (b.finished === 1) {
            s.stars[i] = Math.max(s.stars[i], b.stars);
            s.unlocked = Math.max(s.unlocked, Math.min(titles.length-1, i + 1));
        }
        this.go('result');
        this.persist();
        this.sfx(b.finished > 0 ? 'win' : 'lose');
    }
    act(a: string) {
        const s = this.save;
        if (a === '')
            return;
        this.sfx('tap');
        if(a==='practice'){this.practice(this.target);return}
        if(a==='slomo'){this.slowMotion=!this.slowMotion;return}
        if(a==='opponent+'||a==='opponent-'){this.practice(this.target+(a==='opponent+'?1:-1));return}
        if(a==='difficulty'&&this.screen==='home'){
            s.veteran=!s.veteran;
            this.toast(s.veteran?'强敌模式  ·  恢复量降低 35%，通关金币增加 35%':'标准模式  ·  敌人强度随关卡提升');
            this.persist();return;
        }
        if(a==='book'){this.go('book');return}
        if(a.startsWith('tab')){this.chapter=Number(a.slice(3));return}
        if(a==='resetSkills'){
            s.skills[s.hero]=[1,1,0,0,0];this.persist();this.toast('已返还技能点');return
        }
        if(a.startsWith('learn')){
            const i=Number(a.slice(5)),r=s.skills[s.hero];
            if(!heroes[s.hero].skills[i]||r[i]>=3)return this.toast('已达到最高阶');
            if(points(s)<1)return this.toast('升级可获得技能点，也可以重置分配');
            r[i]++;this.persist();this.sfx('up');
            this.toast((r[i]===1?'已学会  ':'已强化  ')+heroes[s.hero].skills[i][0]+'  ·  '+r[i]+' 阶');return
        }
        if (a==='bones') {this.bones=!this.bones; return;}
        if (a.startsWith('hero')) {
            const id = Number(a.slice(4));
            if (id !== s.hero) {
                s.hero = id;
                this.intro = .27;
                this.sfx('choose');
                this.persist();
            }
        }
        else if (a.startsWith('level')) {
            const i = Number(a.slice(5));
            if (i > s.unlocked)
                return this.toast('先完成上一关');
            s.stage = i;
            this.persist();
            this.go('home');
        }
        else
            switch (a) {
                case 'auto':
                    s.auto = !s.auto;
                    this.toast(s.auto ? '自动普攻已开启' : '长按普攻或 J 键攻击');
                    this.persist();
                    break;
                case 'sound':
                    s.sound = !s.sound;
                    this.syncAudio(true);
                    this.persist();
                    break;
                case 'musicOn':
                case 'voicesOn':
                case 'effectsOn':
                    s[a]=!s.sound || !s[a];
                    if(s[a]) s.sound=true;
                    this.syncAudio(true);
                    if(a==='voicesOn' && s.voicesOn) this.sfx('v'+s.hero+'_1');
                    if(a==='effectsOn' && s.effectsOn) this.sfx('steelHit');
                    this.persist();
                    break;
                case 'upgrade': {
                    const st = stats(s);
                    if (st.rank >= 15)
                        return this.toast('武器已满阶');
                    if (s.gold < st.cost)
                        return this.toast('还差 ' + (st.cost - s.gold) + ' 枚金币，可在关卡中收集');
                    s.gold -= st.cost;
                    s.rank[s.hero]++;
                    this.sfx('up');
                    this.persist();
                    const next = stats(s);
                    this.toast('强化成功    攻击 +' + (next.atk - st.atk) + '    生命 +' + (next.hp - st.hp));
                    break;
                }
                case 'play':
                    this.play();
                    break;
                case 'next':
                    s.stage = Math.min(s.stage + 1, s.unlocked);
                    this.persist();
                    this.play();
                    break;
                case 'home':
                    if (this.screen === 'result' && this.battle?.finished === 1)
                        s.stage = Math.min(s.stage + 1, s.unlocked);
                    this.persist();
                    this.go('home');
                    this.battle = null;
                    break;
                case 'help':
                    this.go('help');
                    break;
                case 'journey':
                    this.chapter=regionId(s.stage);this.go('journey');
                    break;
                case 'pause':
                    this.go('pause');
                    break;
                case 'resume':
                    this.go('fight');
                    break;
            }
    }
    key(code: string, down: boolean, repeat = false) {
        if (down)
            this.listen();
        const key = bindings[code];
        if (!down) {
            this.heldCodes.delete(code);
            if (key) {
                // Releasing a secondary binding must not release a held arrow.
                this.keys[key] = Array.from(this.heldCodes).some(k => bindings[k] === key);
            }
            return;
        }
        if (repeat)
            return;
        if(code==='KeyB') {this.act('bones'); return;}
        if (code === 'Escape' || code === 'KeyP') {
            if (this.screen === 'fight')
                this.act('pause');
            else if (this.screen === 'pause')
                this.act('resume');
            else if (this.screen !== 'home')
                this.act('home');
            return;
        }
        if (this.screen === 'fight') {
            if(this.battle!.training){
                if(code==='BracketLeft'||code==='BracketRight')this.act(code==='BracketLeft'?'opponent-':'opponent+');
                if(code==='KeyZ')this.act('slomo');
            }
            if (key) {
                this.heldCodes.add(code);
                if (!this.keys[key])
                    this.battle!.press(key);
                this.keys[key] = true;
            }
            if (code === 'KeyF')
                this.act('auto');
        }
        else if (this.screen === 'home') {
            if(code==='KeyV')this.act('difficulty');
            if(code==='KeyH')this.act('book');
            if(code==='KeyG')this.act('practice');
            if(code==='KeyM')this.act('journey');
            if (code === 'Enter')this.act('play');
            if (code === 'ArrowRight' || code === 'ArrowLeft')
                this.act('hero' + ((this.save.hero + (code === 'ArrowLeft' ? 11 : 1)) % 12));
        }
        else if(this.screen==='book'){
            if(code==='KeyG')this.act('practice');
            if(code==='KeyH')this.act('home');
            if(code.startsWith('Digit')&&Number(code.slice(5))>=1&&Number(code.slice(5))<=5)this.act('learn'+(Number(code.slice(5))-1));
        }
        else if (code === 'Enter' && this.screen === 'pause')
            this.act('resume');
        else if (code === 'Enter' && this.screen === 'result')
            this.act(this.battle!.finished === 1 && this.save.stage < titles.length-1 ? 'next' : 'play');
    }
    hit(x: number, y: number) {
        for (let i = this.controls.length - 1; i >= 0; i--) {
            const b = this.controls[i];
            if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
                return b.action;
        }
        return '';
    }
    pointer(type: string, id: number, x: number, y: number) {
        this.hoverX = x;
        this.hoverY = y;
        if (type === 'up') {
            this.held.delete(id);
            if (this.stick?.id === id)
                this.stick = null;
            this.hoverX = -1;
            return;
        }
        if (type === 'move') {
            if (this.stick?.id === id)
                this.stick.dx = clamp(x - this.stick.x, -51, 51);
            return;
        }
        this.listen();
        const a = this.hit(x, y);
        if (this.screen === 'fight') {
            if (a.startsWith('pad')) {
                const key = a.slice(3) as Command;
                this.held.set(id, key);
                this.battle!.press(key);
                return;
            }
            const v=this.view;
            if (!a && x < 520 && y > 305 && x>=v.left && y<=v.bottom) {
                const snap=Math.abs(x-v.joyX)<104 && Math.abs(y-v.joyY)<126;
                const sx=snap?v.joyX:clamp(x,v.left+84,488);
                this.stick = { id, x: sx, y: snap?v.joyY:clamp(y,400,v.bottom-108), dx:clamp(x-sx,-51,51) };
                return;
            }
        }
        this.act(a);
    }
    blur() { if (this.screen === 'fight' && !this.battle?.finished)
        this.go('pause'); this.clear(); this.audioStarted=false; this.volume=-1; this.music(false,0,false,false); }
    tick(dt: number) {
        dt = Math.min(.1, dt);
        this.time += dt;
        this.syncAudio();
        this.intro -= dt;
        this.ttl -= dt;
        if (this.screen !== 'fight')
            return;
        const input = { ...this.keys };
        this.held.forEach(k => input[k] = true);
        if (this.stick) {
            input.left = this.stick.dx < -9;
            input.right = this.stick.dx > 9;
        }
        this.acc += dt*(this.battle!.training&&this.slowMotion?.35:1);
        // Fixed step avoids tunnelling through moving platforms during frame drops.
        while (this.acc >= 1 / 120) {
            this.battle!.tick(1 / 120, input);
            this.acc -= 1 / 120;
            if (this.battle!.finished && this.battle!.resultDelay <= 0) {
                this.collect();
                break;
            }
        }
    }
}
