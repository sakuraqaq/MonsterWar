import {district,districts,ladder,nearest,parentGate,skillLevels,entryLevel,armorAt} from './Dungeons';
import {codeFor,slotOf,quality,owner,epicReady,equip,optimize,receive,maxGrade,wearable,enhance,enhancement,recipe,materials} from './Gear';
import { Battle, Command, Input } from './Battle';
import { isArena, points, titles, regionId, fresh, Save, heroes, keysPC, slotKeys, defaultBar, initialSkills, bookStep, stats, clamp, W, H } from './Content';
import { canVisit,requirement,dungeonId,supplies,pathSupplies,progress,stageCode,capacity,migrate,grantRoute,relics,
    vaultOpen,vaultIndex,hasVault,portals,vaultReward,hasPower,powers,powerStage,powerUse,windRune } from './Content';
import {World,Place,gates,shops,places,homeX,baseJobs,jobOrder,trials,trialHint,passedTrial,roots,branches,
    restoreJobs,transfer,activeTrial,unlockedJob} from './World';
import {roomView} from './Rooms';
import {chapters,currentChapter,needsTrial,forgeGift,searchDoor,settleExperience,StoryReport} from './Story';
import { fitWindow } from './Viewport';
export type Screen = 'story' | 'gear' | 'epics' | 'road' | 'jobs' | 'forge' | 'home' | 'journey' | 'fight' | 'pause' | 'result' | 'help' | 'book' | 'relic';
export const slot = 'monster-war.pc.v2';
type Rect = {
    x: number;
    y: number;
    w: number;
    h: number;
    action: string;
};
const bindings:Record<string,Command>={
    ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
    Space:'jump',KeyC:'jump',KeyX:'atk'
};
keysPC.forEach((letter,i)=>bindings['Key'+letter]=slotKeys[i]);
export class Game {
    inspectCam:number|null=null;
    view=fitWindow(W,H);
    bones = false;
    // F6 optionally loads the previous two-handed atlas for comparison.
    redFrames=false;
    redReady=false;
    loadRed?:()=>void;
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
    forgeBack:Screen='road';
    forgeItem=-1;
    forgeNote='';
    forgeSuccess=false;
    get forgeList(){
        const s=this.save,lv=progress(s).lv;
        return s.gear.stock.filter(id=>wearable(s,id,lv))
            .sort((a,b)=>slotOf(a)-slotOf(b)||quality(b)-quality(a));
    }
    private openForge(){
        const s=this.save,ids=this.forgeList;
        this.forgeBack=this.screen;
        this.forgeItem=this.screen==='gear'?this.inspected:
            [s.gear.worn[s.hero][6],...s.gear.worn[s.hero],...ids].find(id=>ids.includes(id))??-1;
        if(this.screen==='gear'&&(this.gearJob!==s.hero||!ids.includes(this.forgeItem)))
            return this.toast('请先选择当前职业已获得、可穿戴的装备');
        this.forgeNote='';this.go('forge');
    }
    // Pick a productive level-appropriate source. Materials never require a locked class.
    sourceFor(kind:number){
        const s=this.save,{lv,gear}=stats(s);
        let picked=0,score=-1;
        ladder.forEach((id,i)=>{
            const req=entryLevel(id),count=(s.platform?pathSupplies:supplies)[i][kind];
            if(req>lv||!count)return;
            const value=count*(armorAt(req)<=gear.pen?2:1)/(1+.035*(lv-req));
            if(value>=score){picked=id;score=value}
        });
        return picked;
    }
    private temper(){
        const s=this.save,id=this.forgeItem;
        const result=enhance(s,id,progress(s).lv);
        this.forgeSuccess=result==='success';
        if(result==='success'||result==='failed'){
            this.persist();
            this.sfx(this.forgeSuccess?'up':'steelHit');
            this.forgeNote=this.forgeSuccess?'强化成功   ·   +'+enhancement(s.gear,id):'强化失败   ·   已消耗金币与素材，等级不变';
        }else this.forgeNote={max:'已达到强化上限',gold:'金币不足',materials:'素材不足，请查看右侧来源',unavailable:'先获得一件可穿戴的装备'}[result];
    }
    get inspected(){return codeFor(this.gearJob,this.gearSlot,this.gearGrade)}
    get bestDrop(){
        return this.battle?.drops.reduce((a,v)=>a<0||quality(v)>=quality(a)?v:a,-1)??-1;
    }
    private showGear(){
        if(!['road','home','result','epics','journey'].includes(this.screen)||this.parent)return;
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

    get suggested(){return nearest(progress(this.save).lv)}
    // Prefer patrols with multiple rolls and no armor penalty when a boss is too strong.
    get farming(){
        const {lv,gear}=stats(this.save);
        return ladder.reduce((best,id)=>id<22&&!isArena(id)&&entryLevel(id)<=lv&&
            armorAt(entryLevel(id))<=gear.pen?id:best,0);
    }
    get listed(){return districts[this.chapter]}
    selectDungeon(id:number){
        if(!ladder.includes(id))return;
        this.focus=id;this.chapter=district(id);
    }
    atlas(id:number){
        this.battle=this.parent=null;
        this.selectDungeon(id);
        this.go('journey');
    }
    private enterVault(i:number,field:boolean){
        if(!hasVault(i))return;
        if(!vaultOpen(this.save,i))return this.toast(requirement(dungeonId(i,true)));
        this.parent=field?this.battle:null;
        this.save.stage=i;this.persist();
        this.play(true);
    }
    private leaveVault(){
        if(!this.parent){this.atlas(dungeonId(this.save.stage,true));return}
        this.battle=this.parent;this.parent=null;
        this.acc=0;this.go('fight');
        this.battle.inv=Math.max(this.battle.inv,1);
        this.battle.announce('原路返回  ·  继续远征');
    }
    private equip(id=this.chosen){
        const s=this.save,kit=s.kits[s.hero],slot=kit.indexOf(id);
        if(id===windRune){
            if(!hasPower(s,0))return this.toast('通关腐根密室或当前职业达到 9 级后解锁');
        }else if(!s.relics[id])return this.toast('尚未获得这枚遗物');
        if(slot>=0)kit.splice(slot,1);
        else {
            if(kit.length>=capacity(s))return this.toast('槽位已满，请先卸下一枚遗物或符文');
            kit.push(id);this.sfx('up');
        }
        this.persist();
        if(id===windRune)this.toast(slot<0?'已装配踏风符文  ·  空中可再跳一次':'已卸下踏风符文  ·  恢复单次跳跃');
    }
    slowMotion=false;
    // Enabled only in the separate, in-memory training build.
    party=false;
    switchDemo(index:number){
        if(!this.party)return;
        const s=this.save,id=(index+heroes.length)%heroes.length;
        s.hero=id;s.xp[id]=200000;s.trials[id]=3;s.skills[id]=heroes[id].skills.map(()=>3);s.auto=false;
        this.redFrames=false;this.bones=false;
        this.practice(this.target);
    }
    practice(id:number){
        const direction=id<this.target?-1:1;
        this.target=12+((id-12+58)%58);
        if(this.target>=66&&this.target<=68&&!epicReady(this.save,stats(this.save).lv))this.target=direction<0?65:69;
        const stage=this.target<26||this.target===66?6:this.target<38||this.target===67?13:this.target===69?21:20;
        this.battle=new Battle(this.save,stage,this.sfx,this.target);
        if(this.party){
            const b=this.battle,m=b.foes[0];
            m.cd=Infinity;
            b.x=m.x-(this.save.hero===7?404:heroes[this.save.hero].range>300?340:145);
        }
        this.go('fight');this.acc=0;
    }
    screen: Screen = 'road';
    world:World;
    job=2;
    private previous:Screen='road';
    private entry:Screen='road';
    questNote='';
    storyReport?:StoryReport;
    storyPage=0;
    private storyBack:Screen='road';
    get mainQuest(){return currentChapter(this.save)}
    get mustPromote(){return needsTrial(this.save,this.mainQuest)}
    get returnToMentor(){
        return this.mustPromote&&this.battle?.finished===1&&!this.storyReport&&!this.parent&&
            branches(this.save.hero).some(i=>this.save.trials[i]===2&&trials[i][0]===this.battle?.dungeon);
    }
    private trialForStory(){
        const s=this.save,ids=branches(s.hero);
        this.job=ids.find(i=>s.trials[i]===2)??activeTrial(s)??(ids.includes(this.job)?this.job:ids[0]);
        this.battle=this.parent=null;
        this.go('jobs');
    }
    private frontBattle(){
        const s=this.save,q=this.mainQuest;
        if(!q?.front)return;
        this.parent=null;this.gain=this.questNote='';
        this.battle=new Battle(s,q.id,this.sfx,0,false,false,!s.platform,true);
        this.go('fight');this.acc=0;this.sfx('roar');
    }
    get latestPage(){return this.mainQuest?.index??chapters.length-1}
    private readStory(){
        if(this.parent||!['road','home','journey','result'].includes(this.screen))return;
        this.storyBack=this.screen;
        this.storyPage=this.latestPage;
        this.go('story');
    }
    private storyAction(a:string){
        if(a==='closeStory')return this.go(this.storyBack);
        if(a.startsWith('page')){
            const n=Number(a.slice(4));
            if(Number.isInteger(n)&&n>=0&&n<=this.latestPage)this.storyPage=n;
            return;
        }
        if(a==='storyStart'){
            if(this.storyPage!==this.latestPage){this.storyPage=this.latestPage;return}
            const q=this.mainQuest;
            if(!q)return this.act('camp');
            if(this.mustPromote)return this.trialForStory();
            if(q.front)return this.frontBattle();
            this.selectDungeon(q.id);
            this.act('depart');
        }
    }
    get objective(){
        const s=this.save,t=activeTrial(s);
        if(t!==undefined&&canVisit(s,trials[t][0]))return trials[t][0];
        if(this.mainQuest)return parentGate(this.mainQuest.id);
        const best=this.suggested;
        return best<22?best:s.platform?ladder[ladder.indexOf(best)-1]:parentGate(best);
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
        if(s.trials[id]===1){
            if(!this.mustPromote)return this.navigate(trials[id][0],true);
            this.selectDungeon(trials[id][0]);return this.act('depart');
        }
        const onPath=this.mustPromote;
        if(transfer(s,id)){
            if(onPath){
                const gift=forgeGift(s,6);
                this.persist();this.road();this.readStory();this.sfx('up');
                this.toast(heroes[id].name+'   ·   '+gift);return;
            }
            this.persist();this.road();this.sfx('up');this.toast('转职成功  ·  获得专属魔法武器    按 H 学习');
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
            if (data && data.rank?.length === 12 && data.xp?.length === 12 && data.skills?.length===12 && data.skills.every((v:number[],i:number)=>Array.isArray(v)&&(v.length===5||v.length===heroes[i].skills.length)&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=3)) && titles[data.stage] && heroes[data.hero]){
                this.save = migrate(data);
                if('stars' in data)this.persist();
            }
        }
        catch { }
        restoreJobs(this.save);
        if(!canVisit(this.save,this.save.stage))this.save.stage=this.objective;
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
    go(s: Screen) { this.inspectCam=null; this.screen = s; this.clear(); this.controls = []; this.ttl = 0; }
    play(vault=false) {
        const id=dungeonId(this.save.stage,vault);
        if(vault&&!hasVault(this.save.stage)||!canVisit(this.save,id))return this.toast(requirement(id));
        if(!vault)this.parent=null;
        this.gain='';this.questNote='';
        this.battle = new Battle(this.save, this.save.stage, this.sfx,0,vault,false,!this.save.platform);
        this.go('fight');
        this.acc = 0;
        this.sfx(this.battle.boss?'roar':'start');
    }
    collect() {
        const b = this.battle!, s = this.save, i = b.stage;
        if(!b.finished||b.collected||b.training)return;
        b.collected=true;
        b.materials.forEach((n,k)=>s.gear.materials[k]+=n);
        for(const id of b.drops)b.salvaged+=receive(s.gear,id);
        b.coins+=b.salvaged;
        this.lastLevel = stats(s).lv;
        if(b.finished===1&&!b.vault&&!b.epic&&!b.front){
            if(!s.practiceWins[s.hero][i]){
                s.practiceWins[s.hero][i]=true;
                this.questNote='职业首胜  ·  获得额外经验';
            }
            for(const id of branches(s.hero)){
                if(s.hero!==roots[id]||s.trials[id]!==1||trials[id][0]!==i)continue;
                if(passedTrial(id,b)){
                    s.trials[id]=2;
                    this.questNote=heroes[id].name+'试炼完成  ·  回营按 T 交付';
                }else this.questNote='试炼尚未完成  ·  '+trialHint(id,s.platform);
            }
        }
        this.storyReport=settleExperience(s,b);
        s.gold += b.coins;
        const level=progress(s).lv;
        const learned=skillLevels.findIndex((t,i)=>i<heroes[s.hero].skills.length&&t[0]>this.lastLevel&&t[0]<=level);
        if(learned>=0&&!this.questNote.includes('试炼'))this.questNote='可学习  ·  '+heroes[s.hero].skills[learned][0]+'    返回大世界按 H';
        if(this.lastLevel<18&&stats(s).lv>=18&&baseJobs.includes(s.hero))this.questNote='已达 18 级  ·  按 T 寻找转职导师';
        if(b.front){
            if(b.finished===1&&b.binding)this.gain='地脉盟约  ·  对决熔冠君王时获得岩晶护盾';
            if(b.finished===1&&b.siege)this.gain='东门守住了   ·   城门剩余耐久 '+b.gateLife+'%';
        } else if(b.epic){
            if(b.finished===1){
                s.gear.wins[b.region]++;
                this.gain='史诗讨伐成功   ·   累计击败 '+s.gear.wins[b.region]+' 次';
            }
        } else if (b.finished === 1 && b.vault) {
            s.clearedVaults[vaultIndex(i)]=true;
            const id=vaultReward(i);
            this.gain=s.relics[id]?'秘境已探索':'获得遗物  ·  '+relics[id][0]+'    营地按 J 装配';
            s.relics[id]=true;
        } else if (b.finished === 1) {
            const r=regionId(i);
            if(!s.completed[i]){
                if(i<21&&i%7===0)this.gain='获得遗物  ·  '+relics[r*4][0]+'    营地按 J 装配';
                if(i===powerStage(0))this.gain='解锁踏风符文  ·  营地按 J 后按 R 装配二段跳';
                else if(i%7===3)this.gain='学会'+powers[r]+'  ·  '+(b.chambers&&r===2?'空中按 V 震击地面':powerUse[r]);
                if(i===6)this.gain='击败铁甲卫  ·  全职业开启第三个遗物槽';
            }
            grantRoute(s,i);
        }
        if(this.mustPromote&&b.dungeon===10)this.questNote='按 Q 找导师完成转职，再挑战主线祭坛';
        if(this.storyReport?.gift)this.gain='锻造赠礼   ·   '+this.storyReport.gift;
        this.go('result');
        this.persist();
        this.sfx(b.finished > 0 ? 'win' : 'lose');
    }
    act(a: string):void {
        const s = this.save;
        if (a === '')
            return;
        this.sfx('tap');
        if(a==='story')return this.readStory();
        if(a==='mentor'&&this.mustPromote&&this.screen==='result')return this.trialForStory();
        if(this.screen==='story'&&(a==='closeStory'||a==='storyStart'||a.startsWith('page')))
            return this.storyAction(a);
        if(a==='mode'&&(this.screen==='journey'||this.screen==='story')){
            s.platform=!s.platform;this.persist();return;
        }
        if(a==='drink'&&this.screen==='fight'){this.battle!.drink();return}
        if(a.startsWith('door')&&this.screen==='fight'){this.battle!.travel(Number(a.slice(4)));return}
        if(a==='forge'&&['road','home','gear'].includes(this.screen))return this.openForge();
        if(this.screen==='forge'){
            if(a==='forgeExit')return this.go(this.forgeBack);
            if(a==='upgrade')return this.temper();
            if(a==='forgeNext'||a==='forgePrev'){
                const ids=this.forgeList;
                if(ids.length)this.forgeItem=ids[(ids.indexOf(this.forgeItem)+(a==='forgeNext'?1:-1)+ids.length)%ids.length];
                this.forgeNote='';return;
            }
            if(a.startsWith('source')){
                const kind=Number(a.slice(6));
                if(Number.isInteger(kind)&&materials[kind])this.atlas(this.sourceFor(kind));
                return;
            }
        }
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
        if(a==='jobs')return this.showJobs(this.job);
        if(a==='jobAction')return this.progressJob();
        if(a.startsWith('trial')){
            const id=Number(a.slice(5));if(branches(s.hero).includes(id))this.job=id;return
        }
        if(a==='sideGate'&&this.screen==='road'){
            const gate=this.world.near?.stage;
            if(!s.platform&&gate!==undefined&&hasVault(gate))this.enterVault(gate,false);
            return;
        }
        if(a==='guide')return this.mainQuest?.front&&activeTrial(s)===undefined?this.readStory():this.navigate(this.objective);
        if(a==='interact'){
            const p=this.world.near;
            if(p)this.visit(p);else this.navigate(this.objective);
            return;
        }
        if(a.startsWith('place')){
            const p=places[Number(a.slice(5))];
            if(!p)return;
            if(p.stage>=0&&!canVisit(s,p.stage))return this.toast(requirement(p.stage));
            if(this.world.near===p)this.visit(p);else this.world.guide(p,p.stage<0);
            return;
        }
        if(a==='practice'){this.practice(this.target);return}
        if(this.party&&this.battle?.training&&(a==='partyPrev'||a==='partyNext')){
            this.switchDemo(s.hero+(a==='partyPrev'?-1:1));return;
        }
        if(a==='slomo'){this.slowMotion=!this.slowMotion;return}
        if(a==='opponent+'||a==='opponent-'){this.practice(this.target+(a==='opponent+'?1:-1));return}
        if(a==='difficulty'&&(this.screen==='home'||this.screen==='road')){
            s.veteran=!s.veteran;
            this.toast(s.veteran?'强敌模式  ·  恢复量降低 35%，击杀金币增加 35%':'标准模式  ·  敌人强度随副本等级提升');
            this.persist();return;
        }
        if(a==='book'){this.entry=this.screen;this.go('book');return}
        if(a.startsWith('tab')){
            const ids=districts[Number(a.slice(3))];if(ids)this.selectDungeon(ids.includes(this.suggested)?this.suggested:ids[0]);return;
        }
        if(a.startsWith('node')){this.selectDungeon(Number(a.slice(4)));return}
        if(a==='farm'&&!this.parent&&(this.screen==='journey'||this.screen==='result'))return this.atlas(this.farming);
        if(a==='suggest')return this.selectDungeon(this.suggested);
        if(a==='depart'){
            if(!canVisit(s,this.focus))return this.toast(requirement(this.focus));
            if(this.focus>=22)return this.enterVault(parentGate(this.focus),false);
            s.stage=this.focus;s.foundGates[this.focus]=true;this.persist();this.play();return;
        }
        if(a==='track'){
            if(!canVisit(s,this.focus))return this.toast(requirement(this.focus));
            return this.navigate(parentGate(this.focus),true);
        }
        if(a==='vault')return this.enterVault(parentGate(this.focus),false);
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
            this.chosen=s.kits[s.hero].find(n=>n!==windRune)??Math.max(0,s.relics.indexOf(true));
            this.go('relic');return;
        }
        if(a==='runeSource'&&this.screen==='relic')return this.atlas(powerStage(0));
        if(a==='windRune'&&this.screen==='relic')return this.equip(windRune);
        if(a==='back'){this.go(this.previous);return}
        if(a.startsWith('item')){this.chosen=Number(a.slice(4));return}
        if(a==='locate'||(a==='equip'&&!s.relics[this.chosen]))
            return this.atlas(this.chosen%4?22+Math.floor(this.chosen/4)*3+this.chosen%4-1:Math.floor(this.chosen/4)*7);
        if(a==='equip')return this.equip();
        if(a==='resetBar'&&this.screen==='book'){
            s.bars[s.hero]=defaultBar(s.hero);this.persist();this.toast('已恢复默认技能键位');return;
        }
        if(a==='resetSkills'){
            s.skills[s.hero]=initialSkills(s.hero);this.persist();this.toast('已返还技能点');return
        }
        if(a.startsWith('learn')){
            const i=Number(a.slice(5)),r=s.skills[s.hero];
            if(!heroes[s.hero].skills[i]||r[i]>=3)return this.toast('已达到最高阶');
            const min=skillLevels[i][r[i]];
            if(progress(s).lv<min)return this.toast('需要 Lv. '+min+' 才能'+(r[i]?'强化':'学习'));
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
                if(!canVisit(s,s.stage))s.stage=this.objective;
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
                    this.toast(s.auto ? '自动普攻已开启' : '按住 X 连续普攻');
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
                case 'play':
                    if(this.battle?.front){
                        if(this.mainQuest?.id===this.battle.stage)return this.frontBattle();
                        return this.readStory();
                    }
                    if(this.battle?.epic)return this.epicRun(this.battle.region);
                    this.play(!!this.battle?.vault);
                    break;
                case 'next': {
                    if(this.battle?.epic)return this.act('home');
                    if(this.battle?.vault)return this.leaveVault();
                    this.atlas(this.suggested);return;
                }
                case 'home':
                    if(this.battle?.epic){
                        this.battle=null;this.go('epics');return;
                    }
                    if(this.screen==='result'&&this.battle?.finished===1&&!this.battle.vault)s.stage=this.objective;
                    this.persist();
                    if((this.screen==='book'&&this.entry==='home')||this.screen==='help'){this.go('home');return}
                    this.road();
                    break;
                case 'help':
                    this.go('help');
                    break;
                case 'journey':
                    this.atlas(this.mainQuest?.id??this.suggested);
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
    get bookRow(){
        const dy=this.hoverY-123,job=this.save.hero,step=bookStep(job);
        return this.hoverX>=369&&this.hoverX<=1224&&dy>=0&&dy<step*heroes[job].skills.length&&dy%step<step-10?Math.floor(dy/step):-1;
    }
    key(code: string, down: boolean, repeat = false) {
        if (down)
            this.listen();
        const key=bindings[code];
        if (!down) {
            this.heldCodes.delete(code);
            if (key) {
                // Releasing C must not release a held Space, and vice versa.
                this.keys[key] = Array.from(this.heldCodes).some(k => bindings[k] === key);
            }
            return;
        }
        if (repeat)
            return;
        if(this.screen==='story'){
            if(['Escape','KeyQ','KeyP'].includes(code))this.act('closeStory');
            if(code==='ArrowLeft'||code==='ArrowRight')this.act('page'+(this.storyPage+(code==='ArrowLeft'?-1:1)));
            if(code==='KeyX'&&this.storyPage===this.mainQuest?.index)this.act('mode');
            if(code==='Enter')this.act('storyStart');
            return;
        }
        if(code==='KeyQ'&&['road','home','journey','result'].includes(this.screen)){
            this.act('story');return;
        }
        if(this.screen==='fight'&&this.battle?.chambers&&!this.battle.finished){
            if(code==='F2'||(this.inspectCam!==null&&code==='Escape')){
                this.inspectCam=this.inspectCam===null?this.battle.cam:null;
                this.clear();
                this.controls=[];
                this.ttl=0;
                return;
            }
            if(this.inspectCam!==null){
                if(key==='left'||key==='right')this.heldCodes.add(code);
                return;
            }
        }
        if(code==='KeyK'&&['road','home','gear'].includes(this.screen)){this.act('forge');return}
        if(this.screen==='forge'){
            if(['Escape','KeyK','KeyP'].includes(code))this.act('forgeExit');
            if(code==='ArrowRight'||code==='ArrowLeft')this.act(code==='ArrowRight'?'forgeNext':'forgePrev');
            if(code==='Enter')this.act('upgrade');
            if(code==='KeyF'){
                const req=recipe(this.save.gear,this.forgeItem);
                this.act('source'+(this.forgeItem<0?0:req.cores>this.save.gear.materials[4]?4:req.kind));
            }
            return;
        }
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
        if(code==='KeyU'&&['road','home','epics','result','journey'].includes(this.screen)){this.act('gear');return}
        if(code==='KeyL'&&['road','home'].includes(this.screen)){this.act('epics');return}
        if(this.screen==='epics'){
            if(['KeyL','Escape','KeyP'].includes(code))this.road();
            if(code==='ArrowRight'||code==='ArrowLeft')this.epicIndex=(this.epicIndex+(code==='ArrowLeft'?2:1))%3;
            if(code==='Enter')this.act('raid'+this.epicIndex);
            return;
        }
        if(code==='KeyF'&&(this.screen==='journey'||this.screen==='result'&&this.battle?.finished===-1)){
            this.act('farm');return;
        }
        if(code==='F6'&&this.save.hero===2&&this.screen==='fight'){
            this.bones=false;
            this.redFrames=!this.redFrames;
            if(this.redFrames&&!this.redReady)this.loadRed?.();
            this.toast(this.redFrames?(this.redReady?'狂战士 · 双手旧版':'正在加载双手旧版'):'狂战士 · 单手巨剑');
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
            if(key==='jump')this.world.jump();
            const actions:Record<string,string>={KeyV:'difficulty',KeyI:'roster',KeyT:'jobs',KeyG:'practice',
                KeyZ:'sideGate',KeyM:'journey',KeyJ:'relic',KeyH:'book',KeyN:'guide',KeyE:'interact',Enter:'interact',KeyR:'camp'};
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
        if (this.screen === 'fight') {
            if(this.battle?.chambers){
                if(code==='KeyH'){this.battle.drink();return}
                if(code==='Enter'){this.battle.travel(searchDoor(this.mainQuest,this.battle)??this.battle.nextRoom);return}
            }else if(code==='ArrowDown'&&this.battle?.atPortal){this.act('down');return}
            if(code==='KeyV'&&this.battle!.ground<0){this.battle!.dive();return}
            if(this.battle!.training){
                if(this.party&&['Tab','PageUp','PageDown'].includes(code)){
                    this.act(code==='PageUp'?'partyPrev':'partyNext');return;
                }
                if(code==='BracketLeft'||code==='BracketRight')this.act(code==='BracketLeft'?'opponent-':'opponent+');
                if(code==='KeyZ')this.act('slomo');
            }
            if (key) {
                this.heldCodes.add(code);
                if (!this.keys[key])
                    this.battle!.press(key);
                this.keys[key] = true;
            }
            if (code === 'KeyO')this.act('auto');
        }
        else if (this.screen === 'home') {
            if(code==='KeyJ')this.act('relic');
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
            if(code==='KeyM')this.act('home');
            if(code==='KeyX')this.act('mode');
            if(code==='KeyJ')this.act('relic');
            if(code==='Enter')this.act('depart');
            if(code==='KeyN')this.act('track');
            if(code==='KeyR')this.act('suggest');
            if(code==='BracketLeft'||code==='BracketRight')
                this.act('tab'+((this.chapter+(code==='BracketLeft'?2:1))%3));
            const step:Record<string,number>={ArrowUp:-1,ArrowDown:1,ArrowLeft:-6,ArrowRight:6};
            if(step[code])this.selectDungeon(this.listed[clamp(this.listed.indexOf(this.focus)+step[code],0,this.listed.length-1)]);
        }
        else if(this.screen==='relic'){
            if(code==='KeyR')this.act('windRune');
            if(code==='Enter')this.act('equip');
            if(code==='KeyJ')this.act('back');
            const by:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4};
            if(by[code])this.act('item'+((this.chosen+by[code]+12)%12));
        }
        else if(this.screen==='book'){
            if(code==='Enter')this.act('practice');
            const target=slotKeys.findIndex(k=>k===key);
            if(target>=0){
                const row=this.bookRow;
                if(row<0)return this.toast('先将鼠标移到要换键的战技上');
                const bar=this.save.bars[this.save.hero],from=bar.indexOf(row);
                if(from!==target){
                    [bar[target],bar[from]]=[bar[from],bar[target]];
                    this.persist();
                    this.toast(heroes[this.save.hero].skills[row][0]+'  ·  已放到 '+keysPC[target]+' 键');
                }
                return;
            }
            if(code==='KeyH')this.act('home');
            if(code.startsWith('Digit')&&Number(code.slice(5))>=1&&Number(code.slice(5))<=heroes[this.save.hero].skills.length)this.act('learn'+(Number(code.slice(5))-1));
        }
        else if (code === 'Enter' && this.screen === 'pause')
            this.act('resume');
        else if (code === 'Enter' && this.screen === 'result'){
            if(this.returnToMentor)this.act('mentor');
            else if(this.storyReport&&!this.parent)this.act(this.storyReport.bonus?'story':'play');
            else this.act(this.battle!.epic?'play':this.battle!.finished === 1 ? 'next' : 'play');
        }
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
        if(this.inspectCam!==null)return;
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
        if(this.inspectCam!==null){
            const down=(code:string)=>this.heldCodes.has(code);
            const dir=Number(down('ArrowRight'))-Number(down('ArrowLeft'));
            this.inspectCam=clamp(this.inspectCam+dir*dt*720,0,this.battle!.map.length-roomView);
            return;
        }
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
                b.announce(vaultOpen(this.save,b.stage)?'秘境已开放  ·  按 ↓ 进入':'秘境  ·  '+requirement(dungeonId(b.stage,true)));
            }
            this.acc -= 1 / 120;
            if (this.battle!.finished && this.battle!.resultDelay <= 0) {
                this.collect();
                break;
            }
        }
    }
}
