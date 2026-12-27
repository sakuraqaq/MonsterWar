import {codeFor,slotOf,quality,owner,epicReady,equip,optimize,receive,maxGrade} from './Gear';
import { Battle, Command, Input } from './Battle';
import { points, titles, regionId, fresh, Save, heroes, stats, clamp, W, H } from './Content';
import { canVisit,requirement,routesFrom,stageCode,capacity,migrate,grantRoute,relics,
    vaultOpen,vaultIndex,hasVault,portals,vaultReward,hasPower,powers,powerStage,powerUse } from './Content';
import {World,Place,gates,shops,places,homeX,baseJobs,jobOrder,trials,passedTrial,roots,branches,
    restoreJobs,transfer,activeTrial,unlockedJob} from './World';
import { fitWindow } from './Viewport';
export type Screen = 'gear' | 'epics' | 'road' | 'jobs' | 'forge' | 'home' | 'journey' | 'fight' | 'pause' | 'result' | 'help' | 'book' | 'relic';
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
    focus=0;
    chosen=0;
    gain='';
    gearJob=0;
    gearSlot=6;
    gearGrade=0;
    gearBack:Screen='road';
    epicIndex=0;
    get inspected(){return codeFor(this.gearJob,this.gearSlot,this.gearGrade)}
    get bestDrop(){
        return this.battle?.drops.reduce((a,v)=>a<0||quality(v)>=quality(a)?v:a,-1)??-1;
    }
    private showGear(){
        if(!['road','home','result','epics'].includes(this.screen)||this.parent)return;
        this.gearBack=this.screen;
        const s=this.save,recent=this.screen==='result'?this.bestDrop:-1;
        this.gearJob=recent>=0&&owner(recent)<12?owner(recent):s.hero;
        const id=recent>=0?recent:s.gear.stock.slice().reverse().find(n=>[12,s.hero].includes(owner(n)))??-1;
        this.gearSlot=id<0?6:slotOf(id);
        this.gearGrade=id<0?0:quality(id);
        this.go('gear');
    }
    private epicRun(r:number){
        if(![0,1,2].includes(r))return;
        this.epicIndex=r;
        if(!epicReady(this.save,stats(this.save).lv))return this.toast('需要转职职业达到 50 级');
        this.parent=null;this.gain=this.questNote='';
        this.battle=new Battle(this.save,6+7*r,this.sfx,0,false,true);
        this.go('fight');this.acc=0;this.sfx('roar');
    }
    parent:Battle|null=null;

    get nextSteps(){return routesFrom(this.save,this.save.stage)}
    atlas(id:number){
        this.battle=this.parent=null;
        this.focus=id;this.chapter=regionId(id);
        this.go('journey');
    }
    private enterVault(i:number,field:boolean){
        if(!hasVault(i))return;
        if(!canVisit(this.save,i))return this.toast(requirement(i));
        if(!hasPower(this.save,regionId(i)))return this.toast('先通关 '+stageCode(powerStage(regionId(i)))+' 学会'+powers[regionId(i)]);
        if(!vaultOpen(this.save,i)&&!field)return this.toast('请先点亮入口  ·  '+portals[vaultIndex(i)][2]);
        this.parent=field?this.battle:null;
        this.save.stage=i;this.persist();
        this.play(true);
    }
    private leaveVault(){
        if(!this.parent){this.atlas(this.save.stage);return}
        this.battle=this.parent;this.parent=null;
        this.acc=0;this.go('fight');
        this.battle.inv=Math.max(this.battle.inv,1);
        this.battle.announce('原路返回  ·  继续远征');
    }
    private equip(){
        const s=this.save,kit=s.kits[s.hero],id=this.chosen,slot=kit.indexOf(id);
        if(!s.relics[id])return this.toast('尚未获得这枚遗物');
        if(slot>=0)kit.splice(slot,1);
        else {
            if(kit.length>=capacity(s))return this.toast('槽位已满，请先卸下一枚遗物');
            kit.push(id);this.sfx('up');
        }
        this.persist();
    }
    slowMotion=false;
    practice(id:number){
        const direction=id<this.target?-1:1;
        this.target=12+((id-12+58)%58);
        if(this.target>=66&&this.target<=68&&!epicReady(this.save,stats(this.save).lv))this.target=direction<0?65:69;
        const stage=this.target<26||this.target===66?6:this.target<38||this.target===67?13:this.target===69?21:20;
        this.battle=new Battle(this.save,stage,this.sfx,this.target);
        this.go('fight');this.acc=0;
    }
    screen: Screen = 'road';
    world:World;
    job=2;
    private previous:Screen='road';
    private entry:Screen='road';
    questNote='';
    get objective(){
        const s=this.save,t=activeTrial(s);
        if(t!==undefined&&canVisit(s,trials[t][0]))return trials[t][0];
        if(canVisit(s,s.stage)&&!s.completed[s.stage])return s.stage;
        const next=titles.findIndex((_,i)=>canVisit(s,i)&&!s.completed[i]);
        return next<0?s.stage:next;
    }
    road(){
        this.battle=this.parent=null;
        this.go('road');
    }
    private visit(p:Place){
        if(p.stage>=0){
            if(!canVisit(this.save,p.stage))return this.toast(requirement(p.stage));
            this.save.stage=p.stage;this.save.foundGates[p.stage]=true;this.persist();this.play();
        }else this.act(p.action);
    }
    private navigate(i:number,warp=false){
        if(!canVisit(this.save,i))return this.toast(requirement(i));
        const p=gates[i];this.save.stage=i;this.persist();this.road();
        if(warp&&this.save.foundGates[i]){
            this.world.warp(p.x-64,p.y+33);this.sfx('checkpoint');
        }else this.world.guide(p);
    }
    private showJobs(id:number){
        if(this.screen!=='road'||this.world.near?.action!=='jobs'){
            this.road();
            if(this.world.zone>=0)this.world.warp(homeX,578);
            this.world.guide(shops.find(p=>p.action==='jobs')!,true);
            this.job=id;return;
        }
        const s=this.save;
        this.job=branches(s.hero).find(j=>s.trials[j]===2)??(branches(s.hero).includes(id)?id:activeTrial(s)??branches(s.hero)[0]);
        this.go('jobs');
    }
    private progressJob(){
        const s=this.save,id=this.job,base=roots[id];
        if(this.screen!=='jobs'||!trials[id])return;
        if(s.trials[id]===3){this.act('hero'+id);this.road();return}
        if(s.hero!==base){this.act('hero'+base);return}
        if(stats(s).lv<18)return this.toast(heroes[base].name+' 达到 18 级后才能接取试炼');
        if(s.trials[id]===0){
            s.trials[id]=1;this.persist();this.sfx('checkpoint');
            this.toast('已接取  ·  '+trials[id][1]);return;
        }
        if(s.trials[id]===1)return this.navigate(trials[id][0],true);
        if(transfer(s,id)){
            this.persist();this.road();this.sfx('up');this.toast('转职成功  ·  '+heroes[id].name+'    按 H 分配技能点');
        }
    }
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
                this.save = migrate(data);
        }
        catch { }
        restoreJobs(this.save);
        this.world=new World(this.save,this.sfx,()=>this.persist());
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
    clear() { this.world?.stop(); this.heldCodes.clear(); this.keys = {}; this.held.clear(); this.stick = null; }
    go(s: Screen) { this.screen = s; this.clear(); this.controls = []; this.ttl = 0; }
    play(vault=false) {
        if(!vault)this.parent=null;
        this.gain='';this.questNote='';
        this.battle = new Battle(this.save, this.save.stage, this.sfx,0,vault);
        this.go('fight');
        this.acc = 0;
        this.sfx(this.battle.boss?'roar':'start');
    }
    collect() {
        const b = this.battle!, s = this.save, i = b.stage;
        if(!b.finished||b.collected||b.training)return;
        b.collected=true;
        for(const id of b.drops)b.salvaged+=receive(s.gear,id);
        b.coins+=b.salvaged;
        this.lastLevel = stats(s).lv;
        if(b.finished===1&&!b.vault&&!b.epic){
            if(baseJobs.includes(s.hero)&&!s.practiceWins[s.hero][i]){
                s.practiceWins[s.hero][i]=true;
                b.xp+=180;this.questNote='职业首胜  ·  额外经验 +180';
            }
            for(const id of branches(s.hero)){
                if(s.hero!==roots[id]||s.trials[id]!==1||trials[id][0]!==i)continue;
                if(passedTrial(id,b)){
                    s.trials[id]=2;
                    this.questNote=heroes[id].name+'试炼完成  ·  回营按 T 交付';
                }else this.questNote='试炼尚未完成  ·  '+trials[id][2];
            }
        }
        s.xp[s.hero] += b.xp;
        s.gold += b.coins;
        if(this.lastLevel<18&&stats(s).lv>=18&&baseJobs.includes(s.hero))this.questNote='已达 18 级  ·  按 T 寻找转职导师';
        if(b.epic){
            if(b.finished===1){
                s.gear.wins[b.region]++;
                this.gain='史诗讨伐成功   ·   累计击败 '+s.gear.wins[b.region]+' 次';
            }
        } else if (b.finished === 1 && b.vault) {
            const id=vaultReward(i);
            this.gain=s.relics[id]?'秘境已探索':'获得遗物  ·  '+relics[id][0]+'    营地按 C 装配';
            s.relics[id]=true;
        } else if (b.finished === 1) {
            const r=regionId(i);
            if(!s.completed[i]){
                if(i<21&&i%7===0)this.gain='获得遗物  ·  '+relics[r*4][0]+'    营地按 C 装配';
                if(i%7===3)this.gain='学会'+powers[r]+'  ·  '+powerUse[r];
                if(i===6)this.gain='击败铁甲卫  ·  全职业开启第三个遗物槽';
            }
            s.stars[i] = Math.max(s.stars[i], b.stars);
            grantRoute(s,i);
        }
        this.go('result');
        this.persist();
        this.sfx(b.finished > 0 ? 'win' : 'lose');
    }
    act(a: string):void {
        const s = this.save;
        if (a === '')
            return;
        this.sfx('tap');
        if(a==='gear')return this.showGear();
        if(this.screen==='gear'){
            if(a==='gearExit')return this.go(this.gearBack);
            if(a==='gear+'||a==='gear-'){
                this.gearJob=jobOrder[(jobOrder.indexOf(this.gearJob)+(a==='gear+'?1:11))%12];
                if(baseJobs.includes(this.gearJob)&&this.gearSlot<7)this.gearGrade=Math.min(1,this.gearGrade);
            }else if(a.startsWith('slot')){
                const k=Number(a.slice(4));
                if(!Number.isInteger(k)||k<0||k>=50||(baseJobs.includes(this.gearJob)&&k<35&&k%5>1))return;
                this.gearSlot=Math.floor(k/5);this.gearGrade=k%5;
            }else if(a==='wear'||a==='best'){
                if(this.gearJob!==s.hero)return this.toast('仅供预览  ·  请在职业面板切换出战职业');
                const lv=stats(s).lv;
                if(a==='best'){
                    optimize(s,lv);this.toast('已按品质穿戴  ·  套装可手动搭配');
                }else if(!equip(s,this.inspected,lv)){
                    return this.toast(this.gearGrade>maxGrade(s,lv)?'当前职业或等级无法穿戴':'尚未获得这件装备');
                }
                this.persist();this.sfx('up');
            }
            return;
        }
        if(a==='epics'&&['road','home'].includes(this.screen)){this.go('epics');return}
        if(this.screen==='epics'&&a.startsWith('raid'))return this.epicRun(Number(a.slice(4)));
        if(a==='stopWalk'){this.clear();return}
        if(a==='road'){this.road();return}
        if(a==='camp'){this.road();this.world.warp(homeX,578);this.sfx('checkpoint');return}
        if(a==='roster'){this.go('home');return}
        if(a==='forge'){this.go('forge');return}
        if(a==='jobs')return this.showJobs(this.job);
        if(a==='jobAction')return this.progressJob();
        if(a.startsWith('trial')){
            const id=Number(a.slice(5));if(branches(s.hero).includes(id))this.job=id;return
        }
        if(a==='guide')return this.navigate(this.objective);
        if(a==='interact'){
            const p=this.world.near;
            if(p)this.visit(p);else this.navigate(this.objective);
            return;
        }
        if(a.startsWith('place')){
            const p=places[Number(a.slice(5))];
            if(!p)return;
            if(p.x>this.world.limit)return this.toast(requirement(regionId(p.stage)*7));
            if(this.world.near===p)this.visit(p);else this.world.guide(p,p.stage<0);
            return;
        }
        if(a==='practice'){this.practice(this.target);return}
        if(a==='slomo'){this.slowMotion=!this.slowMotion;return}
        if(a==='opponent+'||a==='opponent-'){this.practice(this.target+(a==='opponent+'?1:-1));return}
        if(a==='difficulty'&&(this.screen==='home'||this.screen==='road')){
            s.veteran=!s.veteran;
            this.toast(s.veteran?'强敌模式  ·  恢复量降低 35%，通关金币增加 35%':'标准模式  ·  敌人强度随关卡提升');
            this.persist();return;
        }
        if(a==='book'){this.entry=this.screen;this.go('book');return}
        if(a.startsWith('tab')){
            const tab=Number(a.slice(3));
            this.chapter=tab;this.focus=regionId(s.stage)===tab?s.stage:tab*7;return;
        }
        if(a.startsWith('node')){this.focus=Number(a.slice(4));return}
        if(a==='depart'){
            if(!canVisit(s,this.focus))return this.toast(requirement(this.focus));
            return this.navigate(this.focus,true);
        }
        if(a==='vault')return this.enterVault(this.focus,false);
        if(a==='return')return this.leaveVault();
        if(a==='down'&&this.screen==='fight'){
            const b=this.battle!;
            if(b.finished)return;
            if(b.atPortal)this.enterVault(b.stage,true);
            else if(b.ground<0&&hasPower(s,2))b.dive();
            return;
        }
        if(a==='relic'){
            this.previous=this.screen;
            this.chosen=s.kits[s.hero][0]??Math.max(0,s.relics.indexOf(true));
            this.go('relic');return;
        }
        if(a==='back'){this.go(this.previous);return}
        if(a.startsWith('item')){this.chosen=Number(a.slice(4));return}
        if(a==='locate'||(a==='equip'&&!s.relics[this.chosen]))
            return this.atlas(Math.floor(this.chosen/4)*7+Math.max(0,this.chosen%4-1));
        if(a==='equip')return this.equip();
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
            if(!heroes[id])return;
            if(!unlockedJob(s,id)){
                this.job=id;
                this.toast(heroes[roots[id]].name+' 18 级后找转职导师完成试炼');
                return;
            }
            if (id !== s.hero) {
                s.hero = id;
                this.intro = .27;
                this.sfx('choose');
                this.persist();
            }
        }
        else if (a.startsWith('level')) {
            const i = Number(a.slice(5));
            if (!canVisit(s,i))return this.toast(requirement(i));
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
                    if(this.battle?.epic)return this.epicRun(this.battle.region);
                    this.play(!!this.battle?.vault);
                    break;
                case 'next': {
                    if(this.battle?.epic)return this.act('home');
                    if(this.battle?.vault)return this.leaveVault();
                    const next=this.nextSteps;
                    if(!next.length)return this.road();
                    s.stage=next[0];this.persist();this.road();
                    if(next.length===1)this.world.guide(gates[s.stage]);
                    else this.toast('岔路已开启  ·  选择沿途的任一入口');
                    break;
                }
                case 'home':
                    if(this.battle?.epic){
                        this.battle=null;this.go('epics');return;
                    }
                    if(this.screen==='result'&&this.battle?.finished===1&&!this.battle.vault)
                        s.stage=this.nextSteps[0]??s.stage;
                    this.persist();
                    if((this.screen==='book'&&this.entry==='home')||this.screen==='help'){this.go('home');return}
                    this.road();
                    break;
                case 'help':
                    this.go('help');
                    break;
                case 'journey':
                    this.atlas(s.stage);
                    break;
                case 'pause':
                    if(this.battle?.finished)return;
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
        if(this.screen==='gear'){
            if(['Escape','KeyU','KeyP'].includes(code))this.act('gearExit');
            if(code==='KeyF')this.act('best');
            if(code==='Enter')this.act('wear');
            if(code==='KeyA'||code==='KeyD')this.act(code==='KeyA'?'gear-':'gear+');
            if(code==='ArrowUp'||code==='ArrowDown')this.gearSlot=(this.gearSlot+(code==='ArrowUp'?9:1))%10;
            const columns=this.gearSlot<7&&baseJobs.includes(this.gearJob)?2:5;
            if(code==='ArrowLeft'||code==='ArrowRight')this.gearGrade=(this.gearGrade+(code==='ArrowLeft'?columns-1:1))%columns;
            if(this.gearSlot<7&&baseJobs.includes(this.gearJob))this.gearGrade%=2;
            return;
        }
        if(code==='KeyU'&&['road','home','epics','result'].includes(this.screen)){this.act('gear');return}
        if(code==='KeyL'&&['road','home'].includes(this.screen)){this.act('epics');return}
        if(this.screen==='epics'){
            if(['KeyL','Escape','KeyP'].includes(code))this.road();
            if(code==='ArrowRight'||code==='ArrowLeft')this.epicIndex=(this.epicIndex+(code==='ArrowLeft'?2:1))%3;
            if(code==='Enter')this.act('raid'+this.epicIndex);
            return;
        }
        if(code==='KeyB') {this.act('bones'); return;}
        if (code === 'Escape' || code === 'KeyP') {
            if(this.screen==='road'){
                if(this.world.aim)this.clear();else this.act('roster');
            }else if (this.screen === 'fight')
                this.act('pause');
            else if (this.screen === 'pause')
                this.act('resume');
            else if(this.screen==='relic')this.act('back');
            else if(this.screen==='result'&&this.battle?.vault)this.act('return');
            else this.act('home');
            return;
        }
        if(this.screen==='road'){
            this.heldCodes.add(code);
            if(code==='Space')this.world.jump();
            const actions:Record<string,string>={KeyV:'difficulty',KeyI:'roster',KeyT:'jobs',KeyG:'practice',
                KeyM:'journey',KeyC:'relic',KeyH:'book',KeyN:'guide',KeyE:'interact',Enter:'interact',KeyR:'camp'};
            if(actions[code])this.act(actions[code]);
            return;
        }
        if(this.screen==='jobs'){
            const ids=branches(this.save.hero);
            if(code==='ArrowLeft'||code==='ArrowRight')
                this.job=ids[(ids.indexOf(this.job)+(code==='ArrowLeft'?ids.length-1:1))%ids.length];
            if(code==='Enter'||code==='KeyE')this.act('jobAction');
            return;
        }
        if(this.screen==='forge'){if(code==='Enter')this.act('upgrade');return}
        if (this.screen === 'fight') {
            if(code==='ArrowDown'||code==='KeyS'){this.act('down');return}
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
            if(code==='KeyC')this.act('relic');
            if(code==='KeyV')this.act('difficulty');
            if(code==='KeyH')this.act('book');
            if(code==='KeyG')this.act('practice');
            if(code==='KeyM')this.act('journey');
            if(code==='KeyT')this.act('jobs');
            if(code==='Enter'||code==='KeyI')this.act('road');
            if (code === 'ArrowRight' || code === 'ArrowLeft'){
                const ids=jobOrder.filter(i=>unlockedJob(this.save,i));
                this.act('hero'+ids[(ids.indexOf(this.save.hero)+(code==='ArrowLeft'?ids.length-1:1))%ids.length]);
            }
        }
        else if(this.screen==='journey'){
            const off=this.focus%7, base=this.chapter*7;
            if(code==='KeyM')this.act('home');
            if(code==='KeyC')this.act('relic');
            if(code==='Enter')this.act('depart');
            if(code==='KeyR'&&this.chapter<3&&off<3)this.act('vault');
            if(code==='BracketLeft'||code==='BracketRight')this.act('tab'+((this.chapter+(code==='BracketLeft'?3:1))%4));
            if(this.chapter===3)return;
            const nav:Record<string,number[]>={
                ArrowRight:[1,3,3,4,6,6,6],ArrowLeft:[0,0,0,1,3,3,4],
                ArrowUp:[1,1,1,4,4,4,4],ArrowDown:[2,2,2,5,5,5,5]
            };
            if(nav[code])this.act('node'+(base+nav[code][off]));
        }
        else if(this.screen==='relic'){
            if(code==='Enter')this.act('equip');
            if(code==='KeyC')this.act('back');
            const by:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4};
            if(by[code])this.act('item'+((this.chosen+by[code]+12)%12));
        }
        else if(this.screen==='book'){
            if(code==='KeyG')this.act('practice');
            if(code==='KeyH')this.act('home');
            if(code.startsWith('Digit')&&Number(code.slice(5))>=1&&Number(code.slice(5))<=5)this.act('learn'+(Number(code.slice(5))-1));
        }
        else if (code === 'Enter' && this.screen === 'pause')
            this.act('resume');
        else if (code === 'Enter' && this.screen === 'result')
            this.act(this.battle!.epic?'play':this.battle!.finished === 1 && (this.battle!.vault||this.save.stage < titles.length-1) ? 'next' : 'play');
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
        if(this.screen==='road'&&!a){
            if(y>285)this.world.walk(x+this.world.cam,y);
            return;
        }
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
        if(this.screen==='road'){
            while(dt>0){
                const step=Math.min(dt,1/90);dt-=step;
                const dest=this.world.tick(step,this.heldCodes,i=>this.toast('发现入口  ·  '+stageCode(i)+'  '+titles[i]));
                if(dest){this.visit(dest);break}
            }
            return;
        }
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
            const b=this.battle!;
            if(b.atPortal&&!this.save.waypoints[vaultIndex(b.stage)]){
                this.save.waypoints[vaultIndex(b.stage)]=true;
                this.persist();this.sfx('checkpoint');
                b.announce(hasPower(this.save,b.region)?'已点亮秘境  ·  按 ↓ 进入':'入口已记录  ·  学会'+powers[b.region]+'后可传送');
            }
            this.acc -= 1 / 120;
            if (this.battle!.finished && this.battle!.resultDelay <= 0) {
                this.collect();
                break;
            }
        }
    }
}
