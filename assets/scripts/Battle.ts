import {sunId,sunRelease,sunStrikes,sunGrip,sunFlightTime,sunRadius} from './Sunlance';
import {cleaveContact,artContact} from './Berserker';
import {attackers,gateBattle,roomMap,roomTitles,doorway,roomView,platePosition,limitX,limitLane,firstWall,detour} from './Rooms';
import {buildDistrict} from './Architecture';
import {fronts,entryLevel,rankLimit,skillScale,armorAt,throughput,encounters,recovery} from './Dungeons';
import {dungeonId,canVisit,needed,requirement} from './Content';
import {epicReady,rollGear,itemName,quality,tones,codeFor,materialDrop,materials,mineralColors} from './Gear';
import {beastBones} from './Beasts';
import {modeFor,moveOf,windTime,reach} from './Tactics';
import {SkillKey,slotKeys,skillTime,resonates,vaultCourse,powerUse,canDoubleJump,hasPower,hasVault,portals,vaultIndex,awakened} from './Content';
import {battleZoom,heroScale,strideLength,duration,bowRelease,volleyRelease,volleyStep} from './Tracks';
import { course, Save, heroes, stats, clamp, enemyName, regionId, colors, W, ClassDef } from './Content';
export type Command = 'up'|'down'|'left' | 'right' | 'jump' | 'atk' | SkillKey;
export type Input = Partial<Record<Command, boolean>>;
export type Effect = {
    channel:number;
    kind: string;
    x: number;
    y: number;
    r: number;
    color: string;
    life: number;
    dur: number;
    dx: number;
    dy: number;
    label: string;
};
type Foe = {
    id: number;
    x: number;
    y: number;
    hp: number;
    max: number;
    height: number;
    deck: number;
    cell:number; lane:number; pack:number; flank:number; home:number; awake:boolean;
    mode: string;
    boss: boolean;
    elite: boolean;
    reserve: boolean;
    face: number;
    cd: number;
    stun: number;
    flash: number;
    wind: number;
    aim: number;
    move: number;
    pattern: number;
    age: number;
    anim: number;
    death: number;
    burn: number; mark:number; launch:number; gait:number; pace:number;
};
type Shot = { channel: number; lane?:number;
    sun?:{fromX:number;fromY:number;fromLane:number;toX:number;toY:number;floor:number;elapsed:number;duration:number};
    depth:number; depthRate:number; targetDepth:number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    damage: number;
    owner: boolean;
    color: string;
    time: number;
    kind: string;
    pierce: boolean;
    hits: Set<Foe>;
};
type Hazard = { channel: number; y:number;
    x: number;
    r: number;
    dur: number;
    left: number;
    kind: string;
    damage: number;
};
type Event = {
    time: number;
    run: () => void;
};
// Standard mode uses only the stage and species, so upgrades always retain their value.
export function enemyLife(stage:number,id:number,elite=false,captain=false,vault=false){
    const lv=entryLevel(dungeonId(stage,vault));
    // Let early weapons matter. Mid-game elites withstand a full opening combo.
    const boost=(captain?.12:elite?.22:.26)+Math.min(.18,(lv-1)*.005);
    const life=(83+lv*7.7+lv*lv*.29)*(1+(id%5)*.055)*(1+boost);
    if(!vault&&captain&&(stage%7===6||stage===21))return Math.round(life*(13+lv*.13));
    return Math.round(life*(captain?(vault?6:3.7)+lv*.035:elite?1.6:1));
}
export class Battle {
    chambers:ReturnType<typeof roomMap>|null=null;
    elapsed=0;
    // Only the current room needs AI, projectile collision or target queries.
    private occupants:Foe[][]=[];
    get foes(){return this.occupants[this.room]??this.mobs}
    get exits(){
        const path=this.chambers;
        return path?path.cells[this.room].doors.map(d=>({...d,...doorway(path.cells,this.room,d)})):[];
    }
    get runeX(){return Math.round(this.map.length*.49)}
    get runeY(){return 383}
    private alert(m:Foe){
        if(m.awake)return;
        for(const f of this.foes)if(m.pack===f.pack){
            f.awake=true;
            f.cd=Math.max(f.cd,.4+((f.home*7)%127)/150);
        }
    }
    // Keep the weapon and trailing cloak inside the viewport at either end.
    private boundX(x:number){
        const margin=this.chambers?106:38;
        if(this.chamber)x=limitX(this.chamber.obstacles,this.x,this.lane,x);
        return clamp(x,margin,this.map.length-margin);
    }
    private enemyEndX(m:Foe,x:number){
        return this.chamber?limitX(this.chamber.obstacles,m.x,m.lane,x):x;
    }
    private moveEnemy(m:Foe,x:number){
        m.x=this.enemyEndX(m,x);
    }
    private covered(m:Foe){
        return this.chamber&&firstWall(this.chamber.obstacles,this.x,this.lane,m.x,m.lane);
    }
    private cameraTarget(){
        return clamp(this.x-roomView*.5+this.vx*.39,0,this.map.length-roomView);
    }
    potions=3;
    potionTime=0;
    drink(){
        if(!this.chambers||this.finished||!this.potions||this.potionTime>0||this.hp>=this.st.hp)return;
        this.potions--;this.potionTime=25;this.heal(this.st.hp*.34);
        this.effect('burst',this.x,this.y-65,88,'#69efaf',.42);
        this.sfx('up');
    }
    lane=480;
    private strafe=0;
    private enteredAt=0;
    private unlockedAt=0;
    private volleyAt=0;
    roomSeal=false;
    private disabled=false;
    get switchPlate(){
        const c=this.chamber;
        if(!c||this.room===0||c.cleared||this.inBossRoom||this.disabled||!this.rule)return;
        return platePosition(c);
    }
    get chamber(){return this.chambers?.cells[this.room]}
    get branchClears(){return this.chambers?.cells.filter(c=>c.side&&c.cleared).length??0}
    get nextRoom(){
        const cell=this.chamber;
        if(!cell)return -1;
        return cell.side?cell.doors[0].to:this.room+1;
    }
    get inBossRoom(){return this.chambers?.end===this.room}
    get runeNeeded(){return this.inBossRoom&&[3,10,17].includes(this.rule)&&!this.roomSeal}
    get remaining(){return this.foes.reduce((count,m)=>count+Number(m.hp>0&&this.active(m)),0)}
    get roomName(){
        const cell=this.chamber;
        return cell?(this.inBossRoom?'首领殿堂':cell.side?'物资库':roomTitles[this.region][cell.theme]):'';
    }
    travel(to:number){
        const c=this.chamber,path=this.chambers,door=c?.doors.find(d=>d.to===to);
        if(!path||!c?.cleared||!door||this.finished||this.time<this.unlockedAt+.23)return;
        this.room=to;this.chainUntil=-1;this.nextStrike=false;this.poseStart=-10;this.disabled=false;this.diving=false;this.bowLock=0;
        this.queue=[];this.fx=[];this.shots=[];this.hazards=[];
        const dst=path.cells[to],entry=doorway(path.cells,to,dst.doors.find(d=>path.cells[d.to]===c)!);
        this.map.length=this.map.decks[0].w=dst.width;
        this.map.gate=dst.width-40;
        this.x=entry.x+door.dx*108;
        this.lane=this.y=entry.y+door.dy*52;
        this.map.decks[0].y=this.lane;
        this.ground=0;this.face=this.x>dst.width*.5?-1:1;
        this.vx=this.vy=this.strafe=this.buffer=this.jumps=this.attack=0;
        this.cam=this.cameraTarget();
        this.pending=-1;this.castUntil=this.time;this.inv=.7;
        this.enteredAt=this.time;this.volleyAt=this.time+2.7;
        this.boss=this.inBossRoom?this.captain:null;
        this.sfx(this.inBossRoom?'roar':'start');
        this.announce(this.inBossRoom?enemyName(this.captain!.id)+'   ·   '+(this.front?.tip??encounters[this.rule][0]):
            path.cells[to].cleared?'已清理   ·   '+this.roomName:this.roomName+(path.cells[to].side?'   ·   击败精英获取素材':''));
    }
    private roomStep(input:Input){
        const cell=this.chamber;
        if(!cell||this.finished)return;
        if(this.runeNeeded&&Math.abs(this.x-this.runeX)<78&&Math.abs(this.lane-this.runeY)<48&&this.ground>=0){
            this.roomSeal=true;this.sfx('checkpoint');this.announce('符印已点亮   ·   结界解除');
        }
        if(!cell.cleared&&!this.remaining){
            if(this.runeNeeded){if(this.labelTime<=0)this.announce('走到金色符印上解除封锁');return}
            cell.cleared=true;this.unlockedAt=this.time;
            this.shots=[];this.hazards=[];this.queue=[];this.sfx('checkpoint');
            if(this.inBossRoom){
                this.finish(true);return;
            }
            this.heal(this.st.hp*(cell.side?.15:.055));
            const refill=this.potions<3&&this.foes.some(m=>m.elite);
            if(refill)this.potions++;
            this.announce((cell.side?'物资库肃清':'区域肃清')+(refill?'   ·   恢复药 +1':'   ·   出口开启'));
        }
        if(cell.cleared){
            if(this.striking||this.time-Math.max(this.enteredAt,this.unlockedAt)<.46)return;
            for(const d of this.exits){
                if(Math.abs(this.x-d.x)>(d.dy?120:54)||Math.abs(this.lane-d.y)>(d.dy?28:76))continue;
                if((d.dx<0&&input.left)||(d.dx>0&&input.right)||(d.dy<0&&input.up)||(d.dy>0&&input.down)){
                    this.travel(d.to);break;
                }
            }
            return;
        }
        const plate=this.switchPlate;
        if(plate&&this.ground>=0&&Math.abs(this.x-plate.x)<60&&Math.abs(this.lane-plate.y)<29){
            this.disabled=true;
            this.sfx('checkpoint');this.effect('burst',plate.x,plate.y,85,'#86f4ed',.36);
            this.announce('机关已关闭   ·   本房间不再触发陷阱');
        }
        if(this.time<this.volleyAt||this.disabled||this.rule===0&&!this.inBossRoom)return;
        this.volleyAt=this.time+(this.veteran?5.4:7.4);
        const damage=15+this.minLevel,here=this.lane;
        this.withSource([116,135,146,169][this.region],()=>{
            if(this.runeNeeded){
                this.danger(this.x,114,1.36,this.rule===17?'flame':this.rule===3?'root':'spike',damage,here);
            }else if(cell.side||this.room>0&&!this.inBossRoom){
                // Crossfire, tracking traps and lanes vary with the building.
                if(cell.theme===0)this.danger(this.x,102,1.17,'root',damage,here);
                if(cell.theme===1)for(const dx of [-138,138])this.danger(this.x+dx,92,1.35,'spike',damage,here);
                if(cell.theme===2)for(let i=0;i<5;i++)this.danger(clamp(this.x,560,cell.width-560)+(i-2)*235,111,1.2+i*.14,'flame',damage,here);
                if(cell.theme===3)this.danger(this.x+Math.sign(this.vx)*94,137,1.3,'pool',damage,here);
            }
            if(this.inBossRoom&&(this.rule===5||this.rule===19)){
                for(let i=0;i<(this.rule===5?2:5);i++)this.danger(this.rule===5?this.x+(i-.5)*225:clamp(this.x,565,cell.width-565)+(i-2)*246,108,1.1+i*.11,'slam',damage,here);
            }
        });
    }
    map: ReturnType<typeof course>;
    district:ReturnType<typeof buildDistrict>;
    cfg: ClassDef;
    st: ReturnType<typeof stats>;
    x = 165;
    y = 530;
    vx = 0;
    vy = 0;
    ground = 0;
    face = 1;
    cam = 0;
    jumps = 0;
    coyote = .1;
    buffer = 0;
    run = 0;
    stride = 0;
    // Scale offsets on the combatant. World travel, reach, damage and hit boxes
    // stay independent of the silhouette.
    get stature(){return heroScale[this.save.hero]}
    private stepAt = -1;
    private leftFoot = false;
    private voiceAt = -1;
    private voiceAlt = false;
    private hitAt = -1;
    private lastVent = -1;
    private step() {
        if (this.time < this.stepAt) return;
        this.stepAt = this.time + .105;
        this.sfx('step' + this.region + (this.leftFoot ? 'a' : 'b'));
        this.leftFoot = !this.leftFoot;
        if ([0,1,2,3,6,7].includes(this.save.hero)) this.sfx('mail');
    }
    private speak(skill = -1){
        if (skill < 0 && this.time < this.voiceAt) return;
        const take = skill >= 0 ? skill+2 : (this.voiceAlt ? 0 : 1);
        if (skill < 0) this.voiceAlt = !this.voiceAlt;
        this.voiceAt = this.time + (skill < 0 ? 3.25 : 2.55);
        const line='v'+this.save.hero+'_'+take;
        if (skill>=0) this.sfx(line);
        else {
            // Let a skill pressed on the same swing replace the ordinary call.
            const request=this.voiceAt;
            this.after(.096,()=>{ if(this.voiceAt===request) this.sfx(line); });
        }
    }
    time = 0;
    hp = 0;
    guard = 0;
    inv = 0;
    hurt = 0;
    cool:number[];
    room=0; reflect=0; snare=0; landing=0;
    combo=0; chainTime=0; castUntil=0;
    pending=-1; bufferedUntil=0;
    get veteran(){return !this.training&&this.save.veteran}
    get training(){return this.practice!==0}
    rank(i:number){return this.training?3:Math.min(this.save.skills[this.save.hero][i]??0,rankLimit(this.st.lv,i))}
    get dungeon(){return dungeonId(this.stage,this.vault)}
    get minLevel(){return this.epic?50:entryLevel(this.dungeon)}
    get armor(){return this.training?0:armorAt(this.minLevel)}
    get output(){return throughput(this.st.gear.pen,this.armor)}
    get rule(){return this.training||this.epic||this.front?-1:this.dungeon}
    get front(){return this.campaign?fronts[this.stage]:undefined}
    get siege(){return this.front?.enemy===46}
    get binding(){return this.front?.enemy===67}
    get brokenLocks(){
        const m=this.captain;
        return !this.binding||!m?0:m.hp===0?3:m.hp<=m.max/3?2:m.hp<=2*m.max/3?1:0;
    }
    wave=1;
    gateLife=100;
    private nextRam=12;
    private defendGate(){
        if(this.finished)return;
        if(this.remaining===0){
            if(this.wave===attackers.length){this.finish(true);return}
            for(const foe of this.mobs)if(foe.pack===this.wave){foe.reserve=false;foe.awake=true}
            this.wave++;
            this.nextRam=this.time+12;
            this.sfx('warning');
            this.announce('第 '+this.wave+' 波  ·  '+(this.wave===3?'击破锻拳山魈':'敌军增援'));
            this.heal(this.st.hp*.10);
        }else if(this.time>=this.nextRam){
            this.nextRam+=7;
            this.gateLife=Math.max(0,this.gateLife-10);
            this.sfx('crack');
            this.announce('攻城槌撞击东门  ·  耐久 '+this.gateLife+'%');
            if(!this.gateLife)this.finish(false);
        }
    }
    get rewardUnit(){
        const lv=this.minLevel,over=Math.max(0,this.st.lv-lv-3);
        return needed(lv)*(this.epic?1.1:Math.max(.15,1-over*.065));
    }
    get kit(){return this.save.kits[this.save.hero]}
    get portal(){return !this.front&&!this.chambers&&!this.vault&&!this.training&&hasVault(this.stage)}
    get portalDeck(){return portals[vaultIndex(this.stage)][0]}
    get portalX(){return this.map.decks[this.portalDeck].x+portals[vaultIndex(this.stage)][1]}
    get atPortal(){return this.portal&&this.ground===this.portalDeck&&Math.abs(this.x-this.portalX)<92}
    sealed=false;
    diving=false;
    private diveAt=0;
    get wall(){return this.region===1?535:602}
    dive(){
        if(this.finished||this.ground>=0||this.diving||this.time<this.diveAt||
           this.time<this.castUntil||!hasPower(this.save,2))return;
        this.diving=true;this.vy=1160;this.buffer=0;
        this.effect('rush',this.x,this.y-68,108,'#ff9c49',.33,1);
        this.sfx('rush');
    }
    private breakWall(){
        this.sealed=false;
        this.sfx('crush');
        this.effect('burst',this.wall,this.map.decks[0].y-95,188,colors[this.region],.54);
        this.announce('封印已破  ·  越过断层');
    }
    private impactDive(deck:number){
        this.diving=false;this.diveAt=this.time+1.25;
        if(this.sealed&&this.region===2&&deck===0&&Math.abs(this.x-440)<=105)this.breakWall();
        const boost=this.kit.includes(10),r=boost?240:159;
        this.effect('eruption',this.x,this.y,r,'#ff7844',.52);
        this.sfx('crush');
        for(const m of this.near(r))this.hit(m,boost?3.2:1.6,.4);
    }
    get ready(){return this.captain?.hp===0&&!this.sealed&&this.map.seals.every(s=>s.clear)&&!this.warden}
    get warden(){
        if(this.map.seals.length||this.map.arena)return;
        return this.mobs.find(m=>m.elite&&m.hp>0);
    }
    get forwardLimit(){
        if(this.training)return Infinity;
        if(this.sealed)return this.wall-30;
        if(this.barrier&&!this.barrier.clear)return this.barrier.end-36;
        const guard=this.warden;
        if(!guard)return Infinity;
        const d=this.map.decks[guard.deck];
        return d.x+d.w-36;
    }
    ambush=0;
    private surge=0;
    private terrainAt=3.5;
    private lastSentry=-1;
    private safeDeck=0;
    private safeX=165;
    get dangerZone(){
        if(this.map.arena||(!this.stage&&!this.veteran))return;
        const room=this.barrier;
        if(room&&!room.clear && (this.veteran||this.stage%7===3||this.stage%7===5||this.stage%7===2&&this.room>0))
            return this.map.decks[room.room];
        if(!room&&this.warden)return this.map.decks[this.warden.deck];
    }
    get barrier(){return this.map.seals[this.room]}
    attack = 0;
    bowLock = 0;
    poseStart = -10;
    poseDuration = .48;
    lastPose: 'attack'|'skill1'|'skill2'|'skill3'|'skill4'|'skill5'|'skill6' = 'attack';
    swing = 0;
    // Attack pose order is independent of the hit counter. 0 is the finisher.
    chain = 0;
    private chainUntil = -1;
    private nextStrike = false;
    get striking() { return this.lastPose==='attack' && this.attack>0 }
    buff = 0;
    rage = false;
    spin = 0;
    mobs: Foe[] = [];
    shots: Shot[] = [];
    fx: Effect[] = [];
    hazards: Hazard[] = [];
    queue: Event[] = [];
    camY = 0;
    impact = 0;
    coins = 0;
    materials=materials.map(()=>0);
    xp = 0;
    kills = 0;
    falls = 0;
    lit = false;
    slow = 0;
    banner = '';
    labelTime = 0;
    finished = 0;
    resultDelay = 0;
    boss: Foe | null = null;
    captain:Foe|null=null;
    drops:number[]=[];
    salvaged=0;
    collected=false;
    region = 0;
    damageTaken = 0;
    constructor(public save: Save, public stage: number, public sfx: (type: string) => void, public practice=0, public vault=false, public epic=false,roomMode=false,public readonly campaign=false) {
        if(!practice&&!epic&&((vault&&!hasVault(stage))||!canVisit(save,this.dungeon)))
            throw new Error(requirement(this.dungeon));
        const special=practice>=66&&practice<=68;
        if((epic||special)&&!epicReady(save,stats(save).lv))throw new Error('转职且达到 50 级才能挑战史诗首领');
        if(epic&&(practice||vault||![6,13,20].includes(stage)))throw new Error('史诗副本入口无效');
        if(campaign&&(!this.front||practice||epic||vault))throw new Error('无效的主线战场');
        const zone=this.front?.map??stage;
        this.map = vault?vaultCourse(stage):course(zone,practice);
        this.region = regionId(zone);
        if(this.siege){
            const gate=gateBattle(this.map,roomMode);
            this.map=gate.map;
            if(roomMode)this.chambers=gate;
        }else{
            if(this.front)this.map.spawns.find(m=>m.captain)!.id=this.front.enemy;
            if(roomMode&&!practice&&!epic){
                this.chambers=roomMap(this.front?zone:this.dungeon,this.map);
                this.map=this.chambers.map;
            }
        }
        if(this.chambers){
            this.occupants=this.chambers.cells.map(()=>[]);
            this.volleyAt=4;
        }
        this.district=buildDistrict(practice||this.chambers?-1:this.front?.map??this.dungeon,this.map.decks,this.region,this.map.arena);
        if(epic){
            this.map.spawns=this.map.spawns.filter(f=>f.captain);
            this.map.spawns[0].id=66+this.region;
        }
        this.st = stats(save);
        this.sealed=!this.chambers&&vault&&this.region>0;
        if(this.kit.includes(1))this.guard=Math.round(this.st.hp*.18);
        this.cfg = heroes[save.hero];
        this.cool=this.cfg.skills.map(()=>0);
        this.x = this.map.arena ? 255 : 165;
        this.hp = this.st.hp;
        this.y = this.map.decks[0].y;
        for (const sp of this.map.spawns) {
            const { id, at, deck } = sp, boss = id >= 66||!!(this.map.arena&&sp.captain);
            const mode = modeFor(id);
            const elite=!!sp.elite&&id<66;
            const prior=enemyLife(stage,id,elite,sp.captain,vault);
            const leader=this.front&&!this.siege&&sp.captain;
            const marathon=!vault&&(stage%7===6||stage===21);
            const endurance=boss?(marathon?1.85:vault?2.55:3.35):elite?2.5:1.9;
            const base=epic?[88000,109000,132000][this.region]:leader?Math.round([28500,35000,48000][this.region]*(this.chambers?1.45:1)):this.chambers?Math.round(prior*endurance):prior;
            // Veteran enemies have a minimum strength for returning high-level parties.
            const baseline=Math.round(35*(1+.052*(this.st.lv-1)+.035*this.st.rank));
            const max=practice?999999:!this.veteran?base:
                Math.max(Math.round(base*(boss?1.23:1.36)),baseline*(boss?170:elite?19:10));
            const height=boss?[226,238,256,260][this.region]:(id===12?76:95+(id%4)*11)*(sp.captain?1.47:elite?1.19:1);
            const pos=this.chambers?.positions[this.mobs.length];
            const f:Foe={id,boss,elite,pack:pos?.pack??0,flank:pos?.flank??0,home:at,awake:!pos,cell:pos?.cell??0,lane:pos?.lane??498,reserve:!!sp.reserve,mode,x:at,y:pos?.lane??this.map.decks[deck].y,
                hp:max,max,height,deck,face:at<this.x?1:-1,cd:boss?1.4:.61+(id%5)*.115,
                stun:0,flash:0,wind:0,aim:0,move:0,pattern:0,age:id,anim:0,death:0,burn:0,
                mark:0,launch:0,gait:0,pace:0};
            this.mobs.push(f);
            if(this.siege){
                f.pack=this.mobs.length<=attackers[0].length?0:this.mobs.length<=attackers[0].length+attackers[1].length?1:2;
                f.awake=true;
            }
            if(pos)this.occupants[pos.cell].push(f);
            if(sp.captain)this.captain=f;
            if (boss&&!this.chambers)this.boss = f;
        }
        if(this.siege){
            this.boss=null;
            this.announce('守住东门  ·  12 秒后攻城槌开始撞门');
            return;
        }
        if(this.campaign&&stage===21){
            this.guard+=Math.round(this.st.hp*.45);
            this.announce('地脉之主  ·  岩晶护盾');
        }else if(this.binding)this.announce('击碎三道火锁  ·  不要伤及地脉之主');
        if(this.chambers){
            if(!this.dungeon)this.announce('↑ / ↓  绕过路障，利用掩体挡住直射攻击');
            return;
        }
        if(this.front)return;
        if(vault)this.announce(powerUse[this.region]);
        else if(!practice&&!this.boss)
            this.announce(['击败守卫  ·  跃过断桥','击败两名金标精英','小心伏兵  ·  留意身后','清场并触碰高台符印','逐台越险  ·  击败两名精英','围猎精英  ·  躲开地面预警'][stage%7]);
        if (this.boss&&!practice&&this.boss.id<66)this.announce('副本首领  ·  '+enemyName(this.boss.id)+'    '+moveOf(this.boss.id)[0]);
        else if (this.boss&&!practice)
            this.announce(['跳起避开蛛网，注意幼体', '晶刺会沿地面蔓延', '保持移动，避开追踪火柱', '当心连续两次跃击'][this.region]);
    }
    announce(s: string) { this.banner = s; this.labelTime = 1.65; }
    // Store the origin at scheduling time. A second cast can overlap the first.
    private channel=-1;
    private withSource(channel:number,run:()=>void) {
        const previous=this.channel;
        this.channel=channel;
        try { run() } finally { this.channel=previous }
    }
    after(t:number,run:()=>void) {
        const channel=this.channel;
        this.queue.push({time:this.time+t,run:()=>this.withSource(channel,run)});
    }
    effect(kind: string, x: number, y: number, r: number, color: string, dur = .35, dx = 0, dy = 0, label = '') {
        this.fx.push({ channel:this.channel, kind, x, y, r, color, dur, life: dur, dx, dy, label });
    }
    sparks(x: number, y: number, color: string, n = 8) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * 6.283, v = 70 + Math.random() * 220;
            this.effect('spark', x, y, 2 + Math.random() * 3, color, .17 + Math.random() * .22, Math.cos(a) * v, Math.sin(a) * v);
        }
    }
    text(x: number, y: number, s: string, color = '#fff3d3', size = 23) {
        this.effect('text', x, y, size, color, .68, Math.random() * 44 - 22, -88, s);
    }
    heal(n: number) {
        n = Math.min(Math.round(n*(this.veteran?.65:1)*(this.kit.includes(5)?1.3:1)), this.st.hp - this.hp);
        if (n <= 0)
            return;
        this.hp += n;
        this.text(this.x, this.y - 142*this.stature, '+' + n, '#91ffab');
    }
    hurtHero(n: number, force = false, groundStrike=false) {
        if ((this.inv > 0 && !force) || this.finished)
            return;
        if(this.epic&&!force)n=Math.round(n*4.2);
        if(this.veteran&&!force)n=Math.max(Math.round(n*1.48),Math.round(this.st.hp*(this.boss?.145:.11)));
        if(!force)n=Math.round(n*(1-this.st.gear.resist/100));
        // Marked ground attacks crack shields.
        const shieldCap=groundStrike&&!this.training?.55:this.chambers&&this.inBossRoom?.80:1;
        const absorb=force?0:Math.min(this.guard,Math.floor(n*shieldCap));
        this.guard -= absorb;
        n -= absorb;
        this.hp = Math.max(this.training?1:0, this.hp - n);
        if(n>0)this.combo=0;
        this.damageTaken += n;
        this.inv = .79;
        this.hurt = .17;
        if(this.channel>=112)this.effect('signature',this.x,this.y-71*this.stature,67,'#ffc6a3',.35,this.channel,-this.face);
        this.sfx(force ? 'fall' : n ? 'hurt' : 'block');
        this.text(this.x, this.y - 143*this.stature, n ? '-' + n : '格挡', n ? '#ff9b86' : '#aeeaff', 27);
        if (this.hp <= 0)
            this.finish(false);
    }
    hit(m: Foe, mult: number, stun = 0, fire = false) {
        if (!this.active(m)||m.hp <= 0 || this.finished)
            return;
        if(this.chambers)this.alert(m);
        const cast=this.channel>=0&&(this.channel<60||this.channel===sunId);
        if(this.rule===6&&m===this.captain){
            const facing=(this.x-m.x)*m.face>=0;
            if(m.wind>0&&cast)mult*=1.65;
            else if(!cast&&facing)mult*=.55;
        }else if(m.wind>0&&moveOf(m.id)[1]==='guard')mult*=.28;
        if(this.rule===2&&m===this.captain&&this.foes.some(f=>f!==m&&f.hp>0&&this.active(f)))mult*=.42;
        if(this.rule===10&&(this.runeNeeded||this.barrier?.rune&&!this.barrier.rune.got))mult*=.62;
        if(m.mark>0)mult*=1.4;
        if(mult>.35){this.combo=this.chainTime>0?this.combo+1:1;this.chainTime=2}
        const kit=this.kit;
        if(kit.includes(0)&&this.combo>=5)mult*=1.15;
        if(kit.includes(8)&&m.hp<m.max*.35)mult*=1.25;
        if(cast){
            const i=this.channel===sunId?5:this.channel%5;
            mult*=skillScale[i]*(1+Math.max(0,this.rank(i)-1)*.12);
            if(kit.includes(11))mult*=1.16;
            if(resonates(kit,3))mult*=1.12;
        }
        const gear=this.st.gear,job=this.save.hero,legend=gear.full===4,skill=cast;
        let chance=(kit.includes(4)?.20:.13)+gear.crit/100,critical=1.65;
        if(gear.full){
            switch(job){
                case 2:if(legend&&this.hp<this.st.hp*.5)mult*=1.35;break;
                case 3:if(skill){chance+=legend?.35:.25;if(legend)critical=2.25}break;
                case 5:if(legend&&m===this.captain)mult*=1.40;
                    if(skill&&!m.boss)stun=Math.max(stun,legend?1:.7);break;
                case 7:if(this.guard>0)mult*=legend?1.55:1.35;break;
                case 8:if(this.combo>=3){mult*=legend?1.48:1.28;if(legend)this.heal(this.st.hp*.01)}break;
                case 10:if(legend&&this.hp>=this.st.hp*.75)mult*=1.40;break;
                case 11:if(m.burn>0)mult*=legend?1.55:1.30;if(legend&&skill)fire=true;break;
            }
        }
        const crit=Math.random()<chance,n=Math.max(1,Math.round(this.st.atk*mult*this.output*(crit?critical:1)));
        if(gear.full&&job===2)this.heal(Math.min(m.hp,n)*(legend?.07:.04));
        const tether=this.binding&&m===this.captain;
        const locks=tether?this.brokenLocks:0;
        // The target bar in this fight measures the collars, not the guardian's life.
        // An overpowered strike can break just one of the three locks.
        const floor=tether?Math.floor(m.max*(2-locks)/3):this.training?1:0;
        m.hp = Math.max(floor, m.hp - n);
        if(tether&&this.brokenLocks>locks){
            this.sfx('crack');
            this.announce(m.hp?'火锁破碎  ·  还剩 '+(3-this.brokenLocks)+' 道':'地脉之主  ·  缔结盟约');
            if(!m.hp){
                m.burn=m.wind=m.anim=m.move=m.mark=m.flash=m.pace=m.stun=0;
                m.cd=10;
                this.hazards=[];this.shots=[];this.queue=[];
                this.effect('burst',m.x,m.y-m.height*.5,218,'#98fada',.65);
                this.sfx('heal');
                if(!this.chambers)this.finish(true);
                return;
            }
        }
        m.flash = .115;
        m.stun = Math.max(m.stun, m.boss ? 0 : m.elite ? (m.wind>0?0:stun*.42) : stun);
        if(m.elite&&m.hp>0&&m.hp<=m.max*.55&&m.hp+n>m.max*.55){
            const d=this.map.decks[m.deck],target=clamp(this.x,d.x+64,d.x+d.w-64);
            this.sfx('warning');
            this.text(m.x,m.y-m.height-50,'精英反击','#ffbd72',21);
            this.withSource(m.id+100,()=>this.danger(target,142,.88,'slam',this.power(m)+14,d.y));
        }
        if (fire)
            m.burn = 2;
        if (!tether && m.boss && m.hp < m.max * .48 && m.hp + n >= m.max * .48 && m.hp > 0) {
            this.announce('首领狂暴  ·  攻势加快');
            this.sfx('rage');
            this.effect('burst', m.x, m.y - 110, 175, '#ff6541', .45);
        }
        if (this.buff > 0 && this.rage)
            this.heal(n * .16);
        this.text(m.x + Math.random() * 48 - 24, m.y - m.height * .75, (crit ? '暴击 ' : '') + n, crit ? '#ffdf75' : '#fffbea', crit ? 31 : 23);
        this.sparks(m.x, m.y - m.height * .47, this.cfg.tint);
        if (mult > .4) {
            const heavy = crit || mult > 1.35;
            if (this.time >= this.hitAt) {
                this.hitAt = this.time + .056;
                const h=this.save.hero;
                const contact = h===5?'frostHit':h===4?'arrowHit':h===11?'flameHit':h>=9||h===3?'arcHit':
                    h===2||h===7?'crush':h>=6?'stab':'steelHit';
                this.sfx(contact);
                if (heavy) this.sfx(crit?'critical':'weight');
            }
            if(this.channel>=0&&this.channel<60)
                this.effect('signature',m.x,m.y-m.height*.48,heavy?83:57,this.cfg.tint,.37,this.channel,Math.sign(m.x-this.x)||this.face);
            else this.effect('contact', m.x, m.y - m.height * .46, heavy ? 85 : 48, this.cfg.tint, heavy ? .26 : .195, this.face, heavy ? 1 : 0);
            if (heavy && this.impact <= 0)
                this.impact = .045;
        }
        if (m.hp === 0) {
            m.death = .48;
            this.kills++;
            if(kit.includes(2))this.heal(this.st.hp*.03);
            // Summons are never equipment sources, even when spawned by an epic boss.
            const paid=!this.training&&(!this.epic||m===this.captain)&&(!this.front||this.map.spawns.length>this.mobs.indexOf(m));
            if(paid){
                const boss=m===this.captain,lv=this.minLevel;
                const pay=boss?32+lv*2.3:m.elite?14+lv*.83:6+lv*.39;
                const coins=Math.max(1,Math.round(pay*.82*(this.chambers&&!boss?.34:1)*(this.veteran?1.35:1)));
                const dropKind=boss?(this.epic?'epic':'boss'):m.elite?'elite':'mob';
                const loot=materialDrop(m.id,dropKind);
                this.materials[loot.kind]+=loot.amount;
                this.materials[4]+=loot.cores;
                if(!this.chambers||m.elite)this.text(m.x,m.y-62,materials[loot.kind]+' ×'+loot.amount,mineralColors[loot.kind],16);
                if(loot.cores)this.text(m.x,m.y-86,materials[4]+' ×'+loot.cores,mineralColors[4],16);
                this.coins+=coins;
                this.text(m.x,m.y-30,'金币 +'+coins,'#ffcd62',17);
                this.sfx('coin');
                if((this.chambers||this.siege)&&!boss){
                    // Round cumulative XP, so even early patrols with small fractional shares count.
                    const perFoe=this.rewardUnit*.29/(this.map.spawns.length-1);
                    const n=this.kills-Number(this.captain?.hp===0);
                    this.xp+=Math.round(n*perFoe)-Math.round((n-1)*perFoe);
                }else this.xp+=Math.round(this.rewardUnit*(boss?.24:this.map.arena?.08:.29/Math.max(1,this.map.spawns.length-1)));
                this.deathRule(m);
                const starter=boss&&!this.epic&&!this.vault&&this.stage===0&&!this.save.practiceWins[this.save.hero][0];
                const drop=starter?codeFor(this.save.hero,6,0):rollGear(this.save,this.st.lv,dropKind);
                if(drop>=0){
                    this.drops.push(drop);
                    const color=tones[quality(drop)];
                    this.text(m.x,m.y-m.height-29,itemName(drop),color,20);
                    this.effect('burst',m.x,m.y-40,120,color,.58);
                    if(quality(drop)>=3)this.sfx('star');
                }
            }
            if(kit.includes(3))for(let j=0;j<this.cool.length;j++)this.cool[j]=Math.max(0,this.cool[j]-.6);

            if(!this.siege&&!this.chambers&&m.elite&&!this.barrier&&!m.boss){
                this.announce(this.warden?'封锁解除  ·  前往下一道关隘':'精英已击败  ·  进入光门');
                this.sfx('checkpoint');
            }

            this.effect('burst', m.x, m.y - m.height / 2, m.boss ? 200 : 75, '#ffe9af', .46);
            this.sparks(m.x, m.y - 55, '#ffd172', 20);
            this.sfx(m.boss?'bossDown':'kill');
            if (m.boss&&!this.chambers&&!this.siege) {
                this.slow = .13;
                this.finish(true);
            }
        }
    }
    finish(ok: boolean) {
        if (this.finished||this.training||(ok&&(this.captain?.hp!==0||this.siege&&(this.wave!==3||this.remaining>0||this.gateLife<=0))))
            return;
        this.finished = ok ? 1 : -1;
        this.resultDelay = .8;
        if (ok) {
            const first=!this.epic&&!this.campaign&&(this.vault?!this.save.clearedVaults[vaultIndex(this.stage)]:!this.save.practiceWins[this.save.hero][this.stage]);
            this.xp+=Math.round(this.rewardUnit*((this.epic?.58:this.map.arena&&!this.chambers?.50:.40)+(first?.46:0)));
        }
    }
    near(max: number) {
        return this.foes.filter(m => this.active(m)&&m.hp > 0 && Math.hypot(m.x - this.x, (m.y - m.height * .4 - this.y + 65) * .78) < max + (m.boss ? 86 : 0)).sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x));
    }
    shoot(x: number, y: number, angle: number, speed: number, damage: number, color: string, kind: string, r = 10, owner = true, pierce = false, originLane=this.lane, target?:{x:number,lane:number}) {
        // A floor wave stays on its original line even if the caster moves.
        const lane=this.chambers&&!owner&&kind==='wave'?originLane:undefined;
        // A shot's height on screen and its path across the ground are independent.
        const vx=Math.cos(angle)*speed,targetDepth=target?.lane??originLane;
        const depthRate=target?(targetDepth-originLane)*Math.abs(vx)/Math.max(1,Math.abs(target.x-x)):0;
        this.shots.push({channel:this.channel,lane,depth:originLane,depthRate,targetDepth,x,y,vx, vy: Math.sin(angle) * speed, damage, r, color, kind, owner, pierce, time: owner ? 1.14 : 3.5, hits: new Set() });
    }
    fire(kind: string, dmg: number, angle = 0, color = this.cfg.tint, r = 12, pierce = false, strike?:number) {
        const m = this.near(670).find(f=>!this.covered(f)&&(strike===undefined||(f.x-this.x)*this.face>=0));
        const arrow=kind==='arrow'||kind==='ice';
        if(arrow && m && !this.striking)this.face=Math.sign(m.x-this.x)||this.face;
        // Release the projectile at the pose's hand, including crouched and high shots.
        const height=arrow?(strike===2?82:strike===0?137:113):
            strike===undefined?75:strike===2&&this.save.hero===11?144:102;
        const reach=arrow?54:strike===undefined?15:66;
        const lead=Math.min(reach*this.stature,m&&(arrow||strike!==undefined)?Math.abs(m.x-this.x)*.43:Infinity);
        const x = this.chamber?this.boundX(this.x+this.face*lead):this.x+this.face*lead, y = this.y - height*this.stature;
        const a = m ? Math.atan2(m.y - m.height * .46 - y, m.x - x) : this.face === 1 ? 0 : Math.PI;
        this.shoot(x, y, a + angle, kind === 'fire' ? 650 : arrow ? 1120 : 895, dmg, color, kind, r, true, pierce,this.lane,m);
    }
    normal(manual: boolean) {
        if (this.diving || this.time<this.castUntil || this.attack > 0 || this.bowLock>this.time)
            return;
        const cfg = this.cfg, targets = this.near(cfg.range), m = targets.find(f=>
            !this.chambers||!this.covered(f)&&(cfg.range>300||Math.abs(f.lane-this.lane)<56));
        if (!m && !manual)
            return;
        if (m)
            this.face = Math.sign(m.x - this.x) || 1;
        this.attack = cfg.interval * (this.buff > 0 ? .6 : 1) * (this.kit.includes(6)?.92:1);
        this.swing = .31;
        this.poseStart = this.time;
        this.lastPose = 'attack';
        this.poseDuration = this.attack;
        this.vx = this.strafe = this.run = 0;
        this.nextStrike = false;
        this.chain = this.time<this.chainUntil ? (this.chain+1)%3 : 1;
        this.chainUntil = this.time+this.attack+.43;
        const facing = this.face, chain = this.chain;
        const bow=[4,5].includes(this.save.hero);
        this.speak();
        const start=this.poseStart;
        if(this.save.hero===2){
            const sound=chain===2?'slash2':'cleave';
            this.after(this.poseDuration*.28,()=>{
                if(this.lastPose==='attack'&&start===this.poseStart)this.sfx(sound);
            });
        }else if (bow) {
            this.bowLock=this.time+this.attack*.71;
            this.sfx('draw');
        } else {
            const id=this.save.hero;
            this.sfx(id>=9?'orb':id===7?'cleave':id>=6?'thrust':'slash'+this.chain);
        }
        this.after(bow?this.attack*bowRelease:this.poseDuration*(this.save.hero===2?cleaveContact:.35), () => {
            if(start!==this.poseStart||this.lastPose!=='attack')return;
            if(this.sealed&&this.region===1&&this.wall-this.x<=156&&hasPower(this.save,1))this.breakWall();
            const bonus=resonates(this.kit,2)?1.12:1;
            if (bow) this.sfx('loose');
            if (cfg.range > 300)
                this.fire(bow?'arrow':'orb',(bow?(this.save.hero===4?.94:.82):.55)*bonus,0,cfg.tint,12,false,chain);
            else {
                const big = chain === 0;
                const id=this.save.hero;
                const thrust=id===6||id===8||id===7&&!big;
                const slope=chain===1?0:id===6?(big?-.56:.29):big?.36:-.54;
                if(id===1&&chain===2)this.effect('burst',this.x+facing*77,this.y-92*this.stature,61,cfg.tint,.2);
                else if(id!==2)this.effect(thrust?'thrust':'arc',this.x+facing*17,this.y-(thrust?86:73)*this.stature,
                    thrust?161:big?144:121,cfg.tint,.24,facing,thrust?slope:(id===3?big:chain===2)?-1:1);
                for (const f of this.near(cfg.range + 24))
                    if ((!this.chambers||!this.covered(f)&&Math.abs(f.lane-this.lane)<(big?80:56))&&((f.x-this.x)*facing>=-48||big||f===m))
                        this.hit(f, (big ? .79 : .54)*bonus);
            }
        });
    }
    skill(index:number) {
        const skill=this.cfg.skills[index];
        if(skill)this.withSource(skill[1],()=>this.castSkill(index));
    }
    private castSkill(index: number) {
        if(!this.rank(index)){this.announce('尚未习得  ·  在战技研习中学习');return}
        if(this.cool[index]>0||this.finished)return;
        if(this.time<this.castUntil){
            this.pending=index;this.bufferedUntil=this.time+.52;return;
        }
        const [title, , , kind] = this.cfg.skills[index], c = this.cfg.tint;
        const set=this.st.gear.full,legend=set===4;
        if(set){
            if(this.save.hero===1){
                this.guard=Math.max(this.guard,Math.round(this.st.hp*(legend?.14:.08)));
                if(legend)this.inv=Math.max(this.inv,.6);
            }
            if(this.save.hero===7&&legend)this.guard=Math.min(Math.round(this.st.hp*.5),this.guard+Math.round(this.st.hp*.06));
            if(this.save.hero===10)this.heal(this.st.hp*(legend?.09:.05));
        }
        this.cool[index]=this.training?1.25:skillTime(this.save,index,this.rank(index));
        this.pending=-1;
        this.nextStrike=false;this.chainUntil=-1;
        this.swing = .32;
        this.lastPose = (['skill1','skill2','skill3','skill4','skill5','skill6'] as const)[index];
        this.poseStart = this.time;
        this.poseDuration = duration[this.lastPose];
        if(kind==='sunlance'){this.speak();this.sfx('cast_holy')}
        else if(index<2){this.speak(index);this.sfx('cast_'+kind)}
        else {this.speak();this.sfx('cast_'+this.cfg.skills[index===3?1:0][3])}
        this.sparks(this.x, this.y - 65*this.stature, c, 18);
        const list=this.near(kind==='sunlance'?780:680);
        const m=kind==='sunlance'?list.find(f=>!this.covered(f)):list[0];
        if (m)
            this.face = Math.sign(m.x - this.x) || 1;
        const x = this.x, y = this.y - 66*this.stature;
        this.text(x, y - 91*this.stature, title, '#fff3be', 21);
        if (['guard', 'ward', 'heal', 'rage', 'wind'].includes(kind))
            this.effect('aura', x, this.y, 83, kind === 'heal' ? '#a8ffcc' : c, .81);
        if (kind === 'cut')
            this.effect('arc', x, y, 167, c, .37, this.face, 1);
        if([4,5].includes(this.save.hero))this.bowLock=this.time+this.poseDuration;
        const cast=(kind==='sunlance'?sunRelease:kind==='volley'?volleyRelease:kind==='ice'||([4,5].includes(this.save.hero)&&index>=2)?bowRelease:artContact)*this.poseDuration;
        this.castUntil=this.time+cast+(kind==='sunlance'?.19:.048);
        const start=this.poseStart;
        this.after(cast, () => {
            if(this.poseStart!==start)return;
            if(kind==='sunlance'){this.throwSun();return}
            if(index>=2){this.technique(kind,index);return}
            const area = (radius: number, mul: number, stun = 0) => {
                this.effect('field',this.x,this.y-60,radius,c,.38,this.channel,this.face);
                for (const f of this.near(radius))
                    this.hit(f, mul, stun);
            };
            const shield = (p: number) => { this.guard = Math.max(this.guard, Math.round(this.st.hp * p)); this.effect('burst', x, y, 92, '#9adeff'); };
            const rain = (color: string, n: number, mul: number) => {
                const ax = m ? m.x : x + 190 * this.face;
                for (let i = 0; i < n; i++)
                    this.after(.17 * i, () => {
                        const t = this.near(720)[0], px = t ? t.x : ax, py = t ? t.y : this.y;
                        if (i < 4) this.sfx(kind==='meteor'?'flameHit':kind==='blizzard'?'frostHit':'arcHit');
                        this.effect(kind, px + Math.random() * 70 - 35, py, 100, color, .42, Math.random() > .5 ? 1 : -1);
                        for (const f of this.foes)
                            if (Math.abs(f.x - px) < 170)
                                this.hit(f, mul, kind === 'blizzard' ? .75 : 0, kind === 'meteor');
                    });
            };
            const echo=index===0&&awakened(this.save);
            if(echo){
                this.effect('aura',this.x,this.y,86,c,.42);
                this.text(this.x,this.y-122*this.stature,'共鸣',c,18);
            }
            switch (kind) {
                case 'cut':
                case 'pierce':
                case 'lance':
                    this.fire('blade', kind === 'lance' ? 5.2 : 3.5, 0, c, 45, true);
                    if(echo&&kind==='cut')this.after(.21,()=>this.fire('blade',1.45,0,c,33,true));
                    if(echo&&kind==='pierce')area(245,1.4,.35);
                    break;
                case 'guard':
                    shield(.24);
                    area(275, 2.8, .9);
                    break;
                case 'holy':
                    this.heal(this.st.hp * .11);
                    if(echo&&this.save.hero===1)shield(.11);
                    rain('#ffed98',echo&&this.save.hero===10?4:3,1.1);
                    break;
                case 'ward':
                    this.heal(this.st.hp * .26);
                    this.inv = 2.8;
                    shield(.14);
                    break;
                case 'quake':
                    area(335, 3.7, 1.5);
                    if(echo)this.after(.35,()=>area(296,1.55,.42));
                    break;
                case 'rage':
                case 'wind':
                    this.buff = 4.6;
                    this.rage = kind === 'rage';
                    this.inv = .9;
                    break;
                case 'crystal':
                case 'breath':
                    if(echo&&kind==='breath')shield(.12);
                    const spread=echo&&kind==='crystal'?3:2;
                    for (let a = -spread; a <= spread; a++)
                        this.fire(kind, kind === 'breath' ? 1.33 : 1.14, a * .095, c, 18, true);
                    break;
                case 'volley':
                    for (let i = 0; i < 5; i++)
                        this.after(.74*volleyStep*i, () => { this.sfx('loose'); this.fire('arrow', .95, 0, c, 10,echo&&i===4); });
                    break;
                case 'ice':
                    this.sfx('loose');
                    this.fire('ice', 3.7, 0, c, 23, true);
                    break;
                case 'storm':
                    rain(c, 7, .89);
                    break;
                case 'blizzard':
                    rain(c, 8, .76);
                    break;
                case 'spin':
                case 'flurry':
                    const count=echo?7:5;
                    this.spin = count*.19+.1;
                    for (let i = 0; i < count; i++)
                        this.after(i * .19, () => { this.sfx(kind==='spin'?'slash1':'thrust');this.effect('arc', this.x, this.y - 70*this.stature, 176, c, .25, i % 2 ? 1 : -1, 1); area(kind === 'spin' ? 248 : 310, 1.15, .3); });
                    break;
                case 'bolt':
                    for (const t of list) {
                        this.effect('bolt', t.x, t.y, 140, c);
                        this.hit(t, 3.6, 1);
                    }
                    if(echo&&m)this.after(.25,()=>{
                        if(m.hp>0){this.effect('bolt',m.x,m.y,113,c);this.hit(m,1.65,.28)}
                    });
                    if (!m)
                        this.effect('bolt', x + this.face * 200, this.y, 100, c);
                    break;
                case 'nova':
                    shield(.23);
                    area(690, 3.8, .8);
                    break;
                case 'heal':
                    this.heal(this.st.hp * .36);
                    shield(.18);
                    break;
                case 'fire':
                    this.fire('fire', 3.75, 0, c, 25);
                    if(echo)this.after(.24,()=>this.fire('fire',1.25,0,c,15));
                    break;
                case 'meteor':
                    rain(c, 5, 1.4);
                    break;
            }
        });
    }
    private technique(kind:string,index:number) {
        const c=this.cfg.tint, dir=this.face, x=this.x, y=this.y-62;
        const current=(r=700)=>this.near(r).filter(f=>this.active(f));
        const first=current()[0], target=first?first.x:x+dir*170;
        const strike=(f:Foe,mult:number,stun=0,flame=false)=>this.hit(f,mult,stun,flame);
        const series=(count:number,step:number,call:(i:number)=>void)=>{
            for(let j=0;j<count;j++) this.after(j*step,()=>{if(!this.finished)call(j)});
        };
        const pulse=(xx:number,yy:number,r:number,power:number,fx='burst',stun=0,burn=false)=>{
            if(fx==='burst'||fx==='eruption')this.effect('field',xx,yy,r,c,.4,this.channel,dir);
            else this.effect(fx,xx,yy,r,c,.4,dir,1);
            for(const f of current(950)) if(Math.hypot(xx-f.x,yy-(f.y-f.height*.5))<r+(f.boss?88:25))strike(f,power,stun,burn);
        };
        const shift=(dist:number)=>{
            const deck=this.map.decks[this.ground];
            this.effect('rush',x,y,160,c,.35,dir);
            const to=this.x+dist*dir;
            this.x=deck&&!this.chambers?clamp(to,deck.x+24,deck.x+deck.w-24):this.boundX(to);
            this.x=Math.min(this.x,this.forwardLimit);
            this.inv=Math.max(this.inv,.48);
            this.vx=0;
        };
        const pull=(f:Foe,to:number,frac=1)=>{
            if(f.boss)return;
            const d=this.map.decks[f.deck];
            this.moveEnemy(f,clamp(f.x+(to-f.x)*frac,d.x+35,d.x+d.w-35));
            f.move=0;
        };
        const rise=(force:number)=>{
            this.ground=-1;this.vy=-force;this.jumps=Math.max(1,this.jumps);this.coyote=0;this.inv=Math.max(this.inv,.34);
            for(const f of current(218)){
                if(!f.boss)f.launch=.63;
                strike(f,3.15,.68);
            }
            this.effect('arc',x,y,175,c,.32,dir,-1);
        };
        const bolt=(f:Foe,mult:number)=>{
            this.effect('bolt',f.x,f.y,99,c,.32);
            strike(f,mult,.26);
        };
        const flash=(count:number,step:number,fx:string,mul:number,r:number)=>{
            series(count,step,j=>{
                const f=current()[0];
                const px=f?f.x:x+dir*120, py=f?f.y-f.height*.5:y;
                this.effect(fx,px+(j%2?42:-42),py,r,c,.24,j%2?1:-1,1);
                pulse(px,py,r*.77,mul,'burst',.12);
            });
        };
        this.sfx(['slash2','cast_holy','cleave','cast_crystal','loose','cast_ice','thrust','cast_breath','cast_flurry','cast_bolt','cast_heal','cast_fire'][this.save.hero]);
        switch(kind){
            case 'lift': rise(465);break;
            case 'blink': shift(Math.min(205,Math.abs(target-x)+55));pulse((this.x+x)*.5,y,210,3.6,'arc',.36);break;
            case 'waltz':series(7,.13,j=>{
                this.effect('arc',this.x,this.y-65,211,c,.27,j%2?-1:1,j%2?-1:1);
                pulse(this.x,this.y-65,224,j===6?2.35:.99,'burst',.15);
            });break;
            case 'disc':this.fire('blade',2.1,0,c,33,true);
                this.after(.46,()=>this.shoot(x+dir*408,y,dir>0?Math.PI:0,865,2.1,c,'blade',33,true,true));break;
            case 'cleanse':this.snare=0;this.heal(this.st.hp*.17);
                for(const f of current(282))pull(f,f.x+Math.sign(f.x-x)*106);
                pulse(x,y,318,2.65,'burst',.85);break;
            case 'judge':series(3,.27,j=>{
                const f=current()[0];if(!f)return;
                bolt(f,2.15+(j===2?3.6*(1-f.hp/f.max):0));
                this.effect('holy',f.x,f.y,142,c,.44);
            });break;
            case 'scythe':
                for(const f of current(295)){pull(f,x+dir*75);strike(f,2.6,.42);this.heal(this.st.hp*.06)}break;
            case 'execute':if(first&&Math.abs(first.x-x)<290){
                strike(first,first.hp<first.max*.32?8.2:3.6,.45);
                if(!first.hp)this.cool[index]=0;
            } break;
            case 'rupture':series(5,.126,j=>pulse(x+dir*(65+j*90),y+47,129,2.8,'eruption',.25,true));break;
            case 'mirror':this.fire('blade',2.8,0,c,32,true);this.after(.68,()=>pulse(target,y,146,1.9,'eruption'));break;
            case 'prison':for(const f of current(480))pull(f,target);
                pulse(target,y,209,3.3,'burst',1.9);break;
            case 'starfall':for(let j=0;j<4;j++){
                const a=j*Math.PI*.5+.61;
                this.shoot(target-Math.cos(a)*305,y-Math.sin(a)*305,a,735,2.3,c,'crystal',22,true,true)
            }break;
            case 'retreat':shift(-128);this.vy=-425;this.ground=-1;this.jumps=Math.max(1,this.jumps);this.coyote=0;
                series(3,.104,()=>this.fire('arrow',1.28));break;
            case 'mark':if(first){first.mark=4;this.effect('seal',first.x,first.y,100,c,.52);strike(first,1.7)}break;
            case 'hail':series(12,.082,j=>this.shoot(target-90+(j*67)%180,y-375,Math.PI/2,890,1.08,c,'arrow',14,true,true));break;
            case 'shatter':if(first&&first.stun>0)pulse(first.x,first.y-56,149,3.5,'burst');
                this.fire('ice',2.9,0,c,18,true);break;
            case 'lake':series(6,.51,()=>pulse(x,y,242,.71,'burst',.78));break;
            case 'aurora':this.fire('ice',4.3,0,c,37,true);
                series(6,.09,j=>pulse(x+dir*(82+99*j),y+50,115,1.7,'eruption',.6));break;
            case 'vault':rise(680);this.fire('blade',1.7,-dir*.22,c,25,true);break;
            case 'hook':for(const f of current(430))if((f.x-x)*dir>=0){pull(f,x+dir*82);strike(f,3.24,1.25)}
                this.effect('thrust',x,y,402,c,.37,dir);break;
            case 'cavalry':series(6,.145,j=>{this.effect('thrust',this.x,this.y-32-j*11,272,c,.28,dir);this.fire('blade',1.45,0,c,20,true)});break;
            case 'break':for(const f of current(256))f.mark=3;
                pulse(x,y,256,2.25,'burst',.62);break;
            case 'reflect':this.reflect=3.4;this.guard=Math.max(this.guard,Math.round(this.st.hp*.22));break;
            case 'dragon':shift(Math.min(280,Math.abs(target-x)));pulse(this.x,this.y-60,278,6.1,'burst',.6,true);
                this.effect('landmark',this.x,this.y,186,c,.54,this.channel,dir,'flame');break;
            case 'petal':shift(Math.min(225,Math.abs(target-x)+22));
                if(current(160).length)this.heal(this.st.hp*.09);
                pulse(this.x,y,172,3,'thrust',.38);break;
            case 'swallow':rise(550);this.after(.42,()=>{this.vy=848;pulse(this.x,this.y+54,209,2.4,'arc',.42)});break;
            case 'galaxy':flash(7,.105,'thrust',.9,153);this.after(.78,()=>this.fire('blade',3,0,c,39,true));break;
            case 'well':series(7,.28,()=>{for(const f of current(516))pull(f,target,.35);pulse(target,y,197,.55,'burst',.11,true)});break;
            case 'phase':pulse(x,y,152,2.65);shift(221);pulse(this.x,y,177,3.1,'burst',.5);break;
            case 'tempest':series(7,.2,()=>{const f=current()[0];if(f)bolt(f,1.35)});break;
            case 'dawn':this.fire('dawn',3.3,0,c,21,true);break;
            case 'bless':this.rage=false;this.buff=4.5;series(5,.85,()=>{this.heal(this.st.hp*.046);this.effect('aura',this.x,this.y,78,c,.48)});break;
            case 'sanctuary':series(5,.47,()=>{pulse(this.x,this.y-66,295,1.46,'burst',.2);this.guard=Math.min(Math.round(this.st.hp*.42),this.guard+Math.round(this.st.hp*.06))});break;
            case 'cinder':for(let i=-1;i<=1;i++)this.fire('breath',1.36,i*.1,c,17);break;
            case 'ignite':for(const f of current()){const lit=f.burn>0;strike(f,lit?5.9:1.55);f.burn=0;this.effect('landmark',f.x,f.y,lit?131:63,c,.46,this.channel,dir,'flame')}break;
            case 'phoenix':for(const f of current()){if(f.burn>0)this.heal(this.st.hp*.11);strike(f,6.4,.64,true);this.effect('field',f.x,f.y-50,164,c,.61,this.channel,dir)}
                this.fire('breath',1.35,0,c,65,true);break;
        }
    }
    // Commit the trajectory when the gauntlet opens. Height in the drawing
    // and depth on the walkable floor are separate, including during jumps.
    private throwSun(){
        const dir=this.face, scale=battleZoom*this.stature;
        const m=this.near(780).find(f=>(f.x-this.x)*dir>=-26&&!this.covered(f));
        const toX=m?.x??clamp(this.x+dir*584,15,this.map.length-15);
        const floor=m?.y??(this.chambers?this.lane:this.map.decks[this.ground]?.y??this.map.decks[this.safeDeck]?.y??this.y);
        const toY=floor-(m?m.height*.38:0);
        const fromX=this.x+dir*Math.min(sunGrip[0]*scale,Math.abs(toX-this.x)*.6);
        const fromY=this.y+sunGrip[1]*scale;
        const time=sunFlightTime(Math.hypot(toX-fromX,toY-fromY));
        this.sfx('cast_lance');
        this.shoot(fromX,fromY,Math.atan2(toY-fromY,toX-fromX),1,3.1,'#ffdc63','sunlance',18);
        const shot=this.shots[this.shots.length-1];
        shot.targetDepth=m?.lane??this.lane;
        shot.sun={fromX,fromY,fromLane:this.lane,toX,toY,floor,elapsed:0,duration:time};
        if(this.chamber&&firstWall(this.chamber.obstacles,this.x,this.lane,fromX,this.lane)){
            shot.x=this.x;shot.y=fromY;shot.sun.fromX=this.x;
        }
    }
    private advanceSun(s:Shot,dt:number){
        const a=s.sun!;
        const t=Math.min(1,(a.elapsed+=dt)/a.duration);
        const x=a.fromX+(a.toX-a.fromX)*t,y=a.fromY+(a.toY-a.fromY)*t;
        const depth=a.fromLane+(s.targetDepth-a.fromLane)*t;
        const wall=this.chamber&&firstWall(this.chamber.obstacles,s.x,s.depth,x,depth);
        if(!wall&&t<1){s.x=x;s.y=y;s.depth=depth;return}
        s.time=0;
        const px=wall?s.x:x, py=wall?s.y:y, floor=wall?s.depth:a.floor, lane=wall?s.depth:depth;
        this.withSource(s.channel,()=>{
            const strike=(r:number,mul:number,stun:number)=>{
                for(const f of this.foes){
                    if(!this.active(f)||!f.hp)continue;
                    if(this.chamber&&firstWall(this.chamber.obstacles,px,lane,f.x,f.lane))continue;
                    const dy=this.chambers?(f.lane-lane)*1.8:f.y-floor;
                    if(Math.hypot(f.x-px,dy)<r+(f.boss?45:0))this.hit(f,mul,stun);
                }
            };
            this.effect('solarBurst',px,py,sunRadius,s.color,.44);
            strike(106,s.damage,.48);
            for(let i=0;i<sunStrikes.length;i++)this.after(sunStrikes[i],()=>{
                this.effect('solarBolt',px,floor,sunRadius,s.color,.36,i);
                if(i!==1)this.sfx(i===0?'cast_bolt':'crush');
                strike(sunRadius,i===2?3.7:1.4,i===2?.9:.29);
            });
        });
    }
    press(key: Command) {
        if (this.finished)
            return;
        if(this.diving)return;
        if (key === 'jump')
            this.buffer = .14;
        const slot=slotKeys.findIndex(k=>k===key);
        if(slot>=0){
            const skill=this.save.bars[this.save.hero][slot];
            if(skill>=0)this.skill(skill);
            return;
        }
        if (key === 'atk') {
            // Keep just one early tap near recovery. Holding X uses tick().
            if(this.striking && this.attack<=.14)this.nextStrike=true;
            else this.normal(true);
        }
    }
    // Platform motion is integrated before hero movement, so passengers keep their footing.
    physics(dt: number, input: Input) {
        this.map.decks.forEach((d, i) => {
            let x = d.x, y = d.y;
            if (d.type === 'slide')
                d.x = d.ox + 64 * Math.sin(this.time * 1.7 + d.phase);
            if (d.type === 'lift')
                d.y = d.oy + 54 * Math.sin(this.time * 1.88 + d.phase);
            if (i === this.ground) {
                this.x += d.x - x;
                this.y += d.y - y;
            }
            if (d.type === 'fragile') {
                if (d.timer === 0 && i === this.ground) {
                    d.timer = 3.1;
                    this.sfx('crack');
                }
                else if (d.timer > 0)
                    d.timer = Math.max(0, d.timer - dt);
                if (d.timer > 0 && d.timer <= 2 && i === this.ground)
                    this.ground = -1;
            }
        });
        // Planted attacks still ride platforms and obey gravity.
        const planted=this.striking;
        let dir = planted?0:Number(!!input.right) - Number(!!input.left);
        const z=planted?0:Number(!!input.down)-Number(!!input.up);
        let shift=0;
        if(this.chambers){
            this.strafe+=((this.snare>0?147:249)*z-this.strafe)*(1-Math.exp(-dt*21));
            const oldLane=this.lane;
            this.lane=limitLane(this.chamber!.obstacles,this.x,this.lane,this.lane+this.strafe*dt);
            shift=this.lane-oldLane;
            this.y+=shift;
            this.map.decks[0].y=this.lane;
            if(dir&&z)dir*=.8;
        }
        if (dir && this.bowLock<=this.time&&this.time>=this.castUntil&&this.time-this.poseStart>.185)
            this.face = Math.sign(dir);
        else if(!dir&&this.training&&this.time>this.poseStart+this.poseDuration&&Math.abs(this.vx)<18){
            const target=this.mobs[0];
            if(target&&Math.abs(target.x-this.x)>18)this.face=Math.sign(target.x-this.x);
        }
        this.coyote = this.ground >= 0 ? .115 : this.coyote - dt;
        // Walking off a ledge spends the ground jump once the grace period ends.
        const takeoff=this.ground>=0||(this.jumps===0&&this.coyote>0);
        if (this.buffer>0 && !this.diving && (takeoff || (this.jumps<2 && canDoubleJump(this.save)))) {
            this.jumps=takeoff?1:2;
            this.coyote = 0;
            this.ground = -1;
            this.buffer = 0;
            this.vy = this.jumps === 1 ? -824 : -745;
            if(!takeoff)this.effect('burst',this.x,this.y,85,'#74ffcf',.32);
            this.sfx(this.jumps===1?'jump':'airJump');
            this.effect('puff', this.x, this.y, 52, '#ddf8ff', .28);
        }
        this.buffer -= dt;
        const speed = this.snare>0?222:this.buff > 0 && !this.rage ? 465 : this.chambers?390:346;
        this.vx += (dir * speed - this.vx) * (1 - Math.exp(-dt * (dir ? 18 : 24)));
        const startX=this.x;
        this.x = this.boundX(this.x + this.vx * dt);
        if(this.chamber&&startX===this.x)this.vx=0;
        this.x=Math.min(this.x,this.forwardLimit);
        const old = this.y;
        this.vy = Math.min(1180, this.vy + 1780 * dt);
        this.y += this.vy * dt;
        // A bounce is automatic. Only a landing resets a spent rune jump.
        if (!this.diving && !this.map.arena && this.vy > 130) {
            const foe = this.mobs.find(m => this.active(m) && m.hp > 0 && Math.abs(this.x - m.x) < 42 && old <= m.y - m.height * .78 + 2 && this.y >= m.y - m.height * .78);
            if (foe) {
                this.y = foe.y - foe.height * .78;
                this.vy = -558;
                this.jumps = Math.max(1,this.jumps);this.coyote=0;
                this.inv = Math.max(this.inv, .32);
                this.hit(foe, .88, .65);
                this.effect('puff', this.x, this.y, 50, '#ffef92');
                this.sfx('stomp');
            }
        }
        const fallSpeed = this.vy;
        let landed = -1;
        if (this.vy >= 0)
            for (let i = 0; i < this.map.decks.length; i++) {
                const d = this.map.decks[i];
                if (d.timer > 0 && d.timer <= 2)
                    continue;
                if (this.x < d.x - 9 || this.x > d.x + d.w + 9)
                    continue;
                if (old <= d.y + 2 && this.y >= d.y) {
                    landed = i;
                    this.y = d.y;
                    this.vy = 0;
                }
            }
        if(landed>=0&&this.diving)this.impactDive(landed);
        if(landed>=0&&this.map.decks[landed].type==='spring'){
            this.effect('puff',this.x,this.y,92,'#8bfff1',.38);
            this.sfx('airJump');
            this.vy=-1100;this.jumps=1;this.coyote=0;this.buffer=0;
            landed=-1;
        }
        if (landed >= 0) {
            if (this.ground < 0) {
                this.effect('puff', this.x, this.y, 37, '#ffe4bc', .19);
                this.landing=Math.min(1,fallSpeed/760);
                this.sfx(fallSpeed>645?'landHeavy':'land');
                this.sfx('step'+this.region+(this.leftFoot?'a':'b'));
                this.leftFoot=!this.leftFoot;
                this.stepAt=this.time+.14;
            }
            this.jumps = 0;
            // Only save a firm landing, never a moving stone or an aerial crossing.
            const d=this.map.decks[landed];
            if(d.type==='floor'&&d.w>=900&&d.x+85>this.safeX){
                this.safeDeck=landed;this.safeX=d.x+85;
            }
        }
        this.ground = landed;
        this.run += (Math.hypot(this.vx,shift/dt) / 346 - this.run) * (1 - Math.exp(-dt * 14));
        if (this.ground>=0) {
            const before=this.stride;
            this.stride += (shift?Math.hypot(this.x-startX,shift):(this.x-startX)*this.face)*(2*Math.PI)/(battleZoom*this.stature*strideLength);
            // Foot strikes occur at zero and half phase, even when backpedalling.
            if (Math.hypot(this.x-startX,shift)>dt*40 && (Math.floor(before/Math.PI)!==Math.floor(this.stride/Math.PI) ||
                this.run<.17 && Math.abs(dir)>0)) this.step();
            this.stride=(this.stride+Math.PI*2)%(Math.PI*2);
        }
        if (this.y > 850) {
            this.falls++;
            this.hurtHero(Math.round(this.st.hp * .105), true);
            this.x=this.safeX;
            this.diving=false;
            this.ground=this.safeDeck;
            this.y=this.map.decks[this.safeDeck].y;
            this.vx = this.vy = this.buffer = 0;
            this.inv = 1.65;
            this.jumps = 0;
            this.cam = clamp(this.x - 365, 0, this.map.length - W);
            this.announce(this.safeDeck?'已返回安全平台':'已返回起点');
        }
        // Don't let the running camera lead slide the hero across the screen
        // when X cuts a sprint short. Resume tracking once movement resumes.
        if(planted&&this.ground>=0&&this.map.decks[this.ground].type==='floor')return;
        if(this.chambers){
            this.cam+=(this.cameraTarget()-this.cam)*(1-Math.exp(-dt*7));
            return;
        }
        this.camY += (clamp((this.map.arena?254:302) - this.y, 0, 438) - this.camY) * (1 - Math.exp(-dt * 8));
        this.cam += (clamp(this.x - 388, 0, this.map.length - W) - this.cam) * (1 - Math.exp(-dt * 7.5));
    }
    danger(x: number, r: number, dur: number, kind: string, damage: number,y=this.chambers?this.lane:498) { this.hazards.push({ channel:this.channel,y,x, r, dur, left: dur, kind, damage }); }
    active(f:Foe) {
        return (!this.chambers||f.cell===this.room)&&!f.reserve && (!this.map.seals.length||this.barrier?.room===f.deck);
    }
    private muzzle(m:Foe){
        const joint=beastBones(m.id,{time:m.age,phase:.34,action:'skill1'}).release;
        const scale=m.height/160;
        // If the hero has crossed into the sprite, avoid starting a shot behind them.
        let x=m.x+m.face*Math.min(Math.max(0,-joint.x*scale),Math.abs(this.x-m.x)*.72);
        x=this.enemyEndX(m,x);
        return {x,y:m.y+joint.y*scale};
    }
    private power(m:Foe){
        const basic=14+this.region*5+(m.id%4)*2;
        return this.training?basic:Math.round((14+this.minLevel*1.18+m.id%5)*(m===this.captain?1.62:m.elite?1.27:1));
    }
    private castEnemy(m:Foe) {
        const [,kind,n,size,delay]=moveOf(m.id), deck=this.chambers?{...this.map.decks[0],y:m.lane}:this.map.decks[m.deck], dx=m.face;
        const damage=this.power(m), co=colors[this.region];
        const limit=(x:number)=>clamp(x,deck.x+32,deck.x+deck.w-32);
        const area=(x:number,r:number,wait:number,k:string)=>this.danger(limit(x),r,wait,k,damage,deck.y);
        m.cd=((m.elite?.86:1.28)+n*delay*.85+(m.mode==='shoot'?.42:0))*
            (this.chambers&&m.boss&&m.hp<m.max*.48?.72:1);
        m.anim=.36;m.pattern++;
        if(this.rule===0&&m===this.captain)this.danger(this.x,98,1.28,'slam',damage,deck.y);
        if(this.rule===18&&m===this.captain)for(let i=1;i<=3;i++)area(m.x+dx*136*i,83,.7+.18*i,'slam');
        this.sfx(m.mode==='shoot'||m.mode==='fly'?'venom':m.mode==='bite'?'bite':'rush');
        const origin=m.x,aim=m.aim;
        for(let j=0;j<n;j++) this.after(j*delay,()=>{
            if(!m.hp||m.stun>0||this.finished||!this.active(m))return;
            const y=m.y-m.height*.49;
            if(kind==='salvo'||kind==='fan')m.face=Math.sign(this.x-m.x)||m.face;
            const source=this.muzzle(m),angle=Math.atan2(this.y-62-source.y,this.x-source.x);
            const fire=(a:number,r=13,speed=292)=>this.shoot(source.x,source.y,a,speed,damage,co,'venom',r,false,false,m.lane,this);
            if(delay>0)m.anim=.32;
            switch(kind){
                case 'fan':fire(angle+size*(j-(n-1)/2));break;
                case 'ring':fire(size+Math.PI*2*j/n+m.pattern*.38,11,187);break;
                case 'salvo':fire(angle+size*.32*Math.sin(j*2),12,312);if(m.id===65){fire(angle+size);fire(angle-size)}break;
                case 'lance':this.shoot(source.x,deck.y-72,dx>0?0:Math.PI,636,damage,co,'wave',size,false,false,deck.y);break;
                case 'wave':for(const k of [0,Math.PI])this.shoot(m.x,deck.y-size,k,335,damage,co,'wave',size,false,false,deck.y);break;
                case 'rush':
                    m.aim=this.enemyEndX(m,j%2?origin:limit(origin+dx*size));
                    m.face=Math.sign(m.aim-m.x)||dx;
                    m.move=.31;
                    break;
                case 'pounce':
                    m.aim=this.enemyEndX(m,j?limit(this.x):aim);
                    m.face=Math.sign(m.aim-m.x)||dx;
                    m.move=.46;
                    area(m.aim,size,.5,m.id===12?'pool':'slam');
                    break;
                case 'mine':area(aim+(j-(n-1)/2)*size*1.85,size,.79,'spike');break;
                case 'pool':area(this.x,size,.85,'pool');break;
                case 'trap':area(aim+(j-(n-1)*.5)*dx*size*1.68,size,.68,'root');break;
                case 'blink':this.effect('burst',m.x,y,80,co);
                    this.moveEnemy(m,limit((j?this.x:aim)+dx*56));m.face=Math.sign(this.x-m.x)||-dx;area(m.x,size,.46,'slam');break;
                case 'pulse':area(m.x,size+j*36,.48,'slam');break;
                case 'drain':case 'echo':case 'guard':{
                    this.effect('signature',m.x,y,size,'#ff7466',.34,this.channel,m.face);
                    if((!this.chambers||!this.covered(m)&&Math.abs(m.lane-this.lane)<62)&&Math.hypot(m.x-this.x,y-this.y+63)<size+20){
                        if(kind==='drain'&&this.inv<=0){m.hp=Math.min(m.max,m.hp+damage);this.text(m.x,y-66,'+'+damage,'#9bf9af')}
                        this.hurtHero(damage+4)
                    }break;
                }
            }
        });
    }
    private doors(){
        if(this.map.arena)return;
        const seal=this.barrier,guard=this.warden;
        if(guard&&this.lastSentry!==guard.deck&&this.x>=this.map.decks[guard.deck].x){
            this.lastSentry=guard.deck;this.terrainAt=this.time+1.95;
            this.announce('精英拦路  ·  '+enemyName(guard.id));
        }
        if(!seal)return;
        if(!seal.clear){
            if(this.mobs.some(f=>this.active(f)&&f.hp>0))return;
            const backup=this.mobs.filter(f=>f.deck===seal.room&&f.reserve);
            if(backup.length){
                if(!this.ambush){
                    this.ambush=this.time+1.16;this.sfx('warning');
                    this.announce('伏兵将至  ·  留意红色印记');
                }else if(this.time>=this.ambush){
                    this.ambush=0;
                    for(const f of backup){
                        f.reserve=false;
                        if(this.rule===5)this.danger(f.x,105,1.05,'slam',this.power(f),f.y);
                        if(this.rule===19)this.danger(f.x,165,1.45,'slam',this.power(f),f.y);
                        this.effect('burst',f.x,f.y-60,88,'#ff9462',.48);
                    }
                }
                return;
            }
            if(seal.rune&&!seal.rune.got)return;
            seal.clear=true;this.sfx('checkpoint');
            this.effect('burst',seal.end-40,this.map.decks[seal.room].y-70,114,'#6df7dd',.52);
            this.announce(this.room+1===this.map.seals.length?'封印解除  ·  进入光门':'封印解除  ·  跃过断桥');
            this.heal(this.st.hp*(this.stage===0?.06:.025));
            this.shots=[];this.hazards=[];
        }
        const next=this.map.seals[this.room+1];
        if(next&&this.x>=next.start&&this.y<=this.map.decks[next.room].y+6){
            this.room++;this.inv=Math.max(this.inv,.42);
            this.terrainAt=this.time+1.95;
        }
    }
    // Each cycle snapshots the target before showing the danger zone. Every
    // eruption is visible for at least .85 s and resolves at the marked spot.
    private deathRule(m:Foe){
        if(m===this.captain)return;
        const damage=this.power(m),floor=this.chambers?m.lane:this.map.decks[m.deck].y;
        if(this.rule===1)this.danger(m.x,105,.96,'pool',damage,floor);
        if(this.rule===7)for(const dir of [-1,1])this.danger(m.x+dir*129,77,1.1,'spike',damage,floor);
        if(this.rule===14)for(const dir of [-1,1])for(let k=0;k<2;k++)
            this.danger(m.x+dir*k*181,83,.9+k*.72,'flame',damage,floor);
    }
    // Capture each roof once. Unlit towers telegraph their own regional traps.
    private towers(){
        for(const lamp of this.district.lights){
            if(lamp.lit)continue;
            const roof=this.map.decks[lamp.deck],floor=this.map.decks[lamp.base];
            if(!roof||!floor)continue;
            const x=roof.x+roof.w/2;
            if(this.ground===lamp.deck){
                lamp.lit=true;
                const both=this.district.lights.every(l=>l.lit);
                this.guard=Math.min(this.st.hp,Math.max(0,this.guard)+Math.round(this.st.hp*.08));
                if(both)this.heal(this.st.hp*.12);
                this.sfx('checkpoint');this.effect('burst',x,roof.y-52,120,'#70ffde',.59);
                this.announce(both?'双灯点亮   ·   恢复生命与护盾':'烽灯点亮   ·   机关停转，获得护盾');
                continue;
            }
            if(this.stage===0&&!this.vault||this.x<floor.x||this.x>floor.x+floor.w||Math.abs(this.x-x)>585)continue;
            if(!this.mobs.some(m=>m.hp&&m.deck===lamp.base&&this.active(m)))continue;
            if(!lamp.next){lamp.next=this.time+4.4;continue}
            if(this.time<lamp.next)continue;
            lamp.next=this.time+(this.veteran?6.6:9.2);
            const r=this.region%3,damage=Math.round(14+this.minLevel*.86);
            this.sfx('warning');
            this.withSource([116,135,146][r],()=>{
                const warn=(at:number,delay:number,kind:string)=>{
                    this.danger(clamp(at,floor.x+35,floor.x+floor.w-35),77,delay,kind,damage,floor.y);
                };
                if(r===0)warn(this.x,1.34,'root');
                if(r===1)for(const dir of [-1,1])warn(this.x+dir*124,1.4,'spike');
                if(r===2){warn(this.x,1.28,'flame');warn(this.x+Math.sign(this.vx)*155,1.97,'flame')}
            });
        }
    }
    private repair=0;
    private repairArmor(dt:number){
        const m=this.captain;
        if(this.binding||!m||!m.hp||m.hp===m.max||!this.active(m)||this.finished)return;
        const rate=recovery(this.st.gear.pen,this.armor);
        if(!rate)return;
        this.repair+=dt;
        if(this.repair<5)return;
        this.repair-=5;
        const amount=Math.min(m.max-m.hp,Math.round(m.max*rate/100));
        m.hp+=amount;
        this.text(m.x,m.y-m.height-55,'护甲再生 +'+amount,'#7ffcd6',20);
    }
    private cycle=0;
    private nextPattern=0;
    private specials(){
        const id=this.rule,m=this.captain;
        if(id<0||!m||m.hp<=0||!m.awake||this.finished)return;
        const rune=this.barrier?.rune;
        const seal=(id===3||id===17)&&rune&&!rune.got;
        // Center each pattern on the visible combat zone, including at the ends of long rooms.
        const deck=this.chambers?{x:clamp(this.x-640,0,this.map.length-1280),w:1280,y:this.lane}:
            this.map.decks[seal?this.barrier!.room:m.deck];
        if(!seal&&(!this.active(m)||id===3||id===17))return;
        if(this.x<deck.x||this.x>deck.x+deck.w||this.time<this.nextPattern)return;
        if(id===21&&m.hp>m.max*.5)return;
        if(![3,4,8,9,11,12,13,15,16,17,20,21,22,23,24,25,26,27,28,29,30].includes(id))return;
        if(!this.nextPattern){this.nextPattern=this.time+1.4;return}
        const target=this.x,mid=deck.x+deck.w*.5,ground=deck.y,damage=this.power(m),side=this.cycle++%2?1:-1;
        this.nextPattern=this.time+(this.veteran?4.2:5.5);
        this.sfx('warning');this.text(this.x,this.y-166,encounters[id][0],'#ffc473',19);
        this.withSource(m.id+100,()=>{
            const mark=(x:number,delay:number,r=88,kind='slam',floor=ground)=>{
                this.danger(clamp(x,deck.x+35,deck.x+deck.w-35),r,delay,kind,damage,floor);
            };
            const wave=(dir:number,high=0)=>{
                this.shoot(mid-dir*(deck.w/2-8),ground-28-high,dir===1?0:Math.PI,326,damage,'#ff9960','wave',23,false);
            };
            const pursue=(n:number,kind:string)=>{
                for(let k=0;k<n;k++)this.after(.55*k,()=>{
                    if(m.hp>0&&this.active(m))mark(this.x,.95,k===n-1?136:71,kind)
                });
            };
            switch(id){
                case 3:mark(target,1.1,96,'root');break;
                case 4:wave(-1);wave(1);break;
                case 8:mark(target,.9,73,'spike');mark(mid*2-target,1.34,116,'spike');break;
                case 9:for(let x=deck.x+92;x<deck.x+deck.w;x+=190)mark(x,1.35,103,'pool');break;
                case 11:for(let k=0;k<6;k++)mark(deck.x+82+165*k,1+k*.23,88);break;
                case 12:pursue(3,'spike');break;
                case 13:for(const dir of [-1,1])for(let k=0;k<4;k++)mark(mid+dir*(559-k*153),1+k*.25,88,'spike');break;
                case 15:wave(side);this.after(1.26,()=>{if(m.hp)wave(-side,119)});break;
                case 16:for(let k=1;k<=3;k++)for(const dir of [-1,1])mark(m.x+dir*k*172,.59+.42*k,82);break;
                case 17:mark(rune!.x,1.15,93,'flame',rune!.y+55);break;
                case 20:if(side<0)pursue(4,'flame');else for(let k=-3;k<=3;k++)this.shoot(m.x,m.y-139,Math.PI*.5+k*.46,268,damage,'#ff8844','venom',16,false);break;
                case 21:mark(target,1.05,105,'pool');mark(target,2.6,145,'web');break;
                case 22:for(const dir of [-1,1])for(let k=0;k<3;k++)mark(target+dir*(238-k*108),.85+k*.28,74,'root');break;
                case 23:mark(target+clamp(this.vx*.68,-230,230),1,117,'pool');break;
                case 24:mark(target,.88);mark(target,1.52);for(const dir of [-1,1])mark(target+dir*188,2.2,119);break;
                case 25:wave(side);this.after(1.88,()=>{if(m.hp)wave(-side)});break;
                case 26:for(let k=-3;k<=3;k++)mark(mid+k*154,.95+Math.abs(k)*.34,71,'spike');break;
                case 27:wave(side,117);mark(target,1.1,92,'spike');break;
                case 28:for(let k=0;k<5;k++)mark(deck.x+deck.w*(k+.5)/5,1+.36*k,105,'flame');break;
                case 29:mark(target,.92,124,'flame');mark(target,2.12,163,'flame');break;
                case 30:for(const dir of [-1,1])mark(target+dir*218,.92,110,'root');mark(target,1.92,134,'flame');break;
            }
        });
    }
    private terrain(){
        const d=this.dangerZone;
        if(!d||this.time<this.terrainAt||this.x<d.x||this.x>d.x+d.w||this.y>d.y+10)return;
        const target=this.x;
        const damage=[31,43,56][this.region];
        this.terrainAt=this.time+(this.veteran?2.92:this.stage%7===5?3.65:4.65);
        this.sfx('warning');
        this.withSource([116,167,168][this.region],()=>{
            const mark=(x:number,r:number,dt:number,kind:string)=>{
                if(x>=d.x&&x<=d.x+d.w)this.danger(x,r,dt,kind,damage,d.y);
            };
            if(!this.region){
                mark(target,108,.96,'root');
                for(const dir of [-1,1])mark(target+dir*213,84,1.32,'root');
            }else if(this.region===1){
                const side=target<d.x+d.w/2?1:-1;
                for(let j=-1;j<=3;j++)mark(target+side*146*j,72,1.06+j*.18,'spike');
            }else{
                mark(target,96,.92,'flame');
                mark(target+245,76,1.35,'flame');
                mark(target-245,76,1.35,'flame');
                mark(target,98,2.04,'flame');
            }
        });
    }
    private enemyStepAt = -1;
    private enemyStep(m:Foe, dt:number) {
        // Beasts.ts places the feet on the ground twice in each .72-second cycle.
        if (Math.floor(m.age/.36)===Math.floor((m.age-dt)/.36) || m.anim>0) return;
        if (m.boss) { if(m.cd>.45) this.sfx(m.id===66 || m.id===69 ? 'scuttle' : 'bossStep'); return; }
        if (Math.abs(this.x-m.x)>385 || this.time<this.enemyStepAt) return;
        this.enemyStepAt=this.time+.22;
        this.sfx(m.mode==='fly'?'wing':[14,26,34,41,42,54,56].includes(m.id)?'scuttle':'prowl');
    }
    bossAI(m: Foe, dt: number) {
        const dx = this.x - m.x, enraged = m.hp < m.max * .48;
        // Give a boss its own transition pattern, separated from the regular combo.
        if(!this.training&&this.surge<2&&m.hp<=m.max*(this.surge===0?.72:.30)&&m.cd<=.62&&m.move<=0){
            this.surge++;
            const phase=this.surge,region=this.region,aim=this.x,damage=42+region*12;
            this.sfx('warning');m.cd=phase===2?3.25:2.72;
            this.announce(['蛛网围猎  ·  穿过空隙','晶潮合拢  ·  跳过地刺','熔火追猎  ·  持续移动','巢核震荡  ·  跳过冲击波'][region]);
            const origin=this.chambers?clamp(this.x-640,0,this.map.length-1280):0;
            if(region===0){
                for(let j=0;j<5;j++)this.danger(origin+110+j*265,85,1.14+j*.14,'web',damage);
                if(phase===2)this.danger(aim,116,2.46,'slam',damage);
            }else if(region===1){
                for(let j=0;j<4;j++)for(const xx of [80+j*160,1200-j*160])
                    this.danger(origin+xx,80,.92+j*(phase===1?.27:.18),'spike',damage);
            }else if(region===2){
                for(let j=0;j<3+phase;j++)this.after(.37*j,()=>this.danger(this.x,102,.88,'flame',damage));
            }else{
                for(let j=0;j<=phase;j++)this.after(.65*j,()=>{
                    this.danger(this.x,122,1.05,'slam',damage);
                    this.shoot((this.chambers?clamp(this.x-640,0,this.map.length-1280):0)+(j%2?1280:0),this.chambers?this.lane-23:475,j%2?Math.PI:0,445,damage,'#ff9368','wave',25,false);
                });
            }
        }
        if (m.cd <= 0) {
            const t = m.pattern++ % 3, dmg = 39 + this.region * 13, aim = this.x;
            m.cd = ((enraged ? 1.8 : 2.45) + t * .16)*(this.veteran?.87:1);
            m.anim = .36;
            this.sfx(t===0?'bossShot':t===1?'warning':'roar');
            if (t === 0) {
                const n = (m.id === 66 || m.id === 69) ? 5 : 3, source=this.muzzle(m);
                for (let i = 0; i < n; i++)
                    this.shoot(source.x, source.y, Math.atan2(this.y - 68 - source.y, this.x-source.x) + (i - (n - 1) / 2) * .24, 275 + this.region * 37, dmg - 7, colors[this.region], 'venom', 16, false,false,m.lane,this);
            }
            else if (t === 1) {
                const kind = ['web', 'spike', 'flame', 'spike'][this.region];
                if (this.region === 1) {
                    const step = aim < m.x ? -145 : 145;
                    for (let k = 0; k < 6; k++)
                        this.danger(m.x + step * (k + 1), 74, .72 + .135 * k, kind, dmg + 4);
                }
                else if (this.region === 2) {
                    for (let k = 0; k < 5; k++)
                        this.after(k * .22, () => this.danger(this.x, 83, .82, kind, dmg + 4));
                }
                else
                    for (let k = -1; k <= 1; k++)
                        this.danger(aim + k * 240, 85, 1 + .19 * Math.abs(k), kind, dmg + 6);
                if (enraged)
                    this.after(.52, () => this.danger(this.x, 76, .86, kind, dmg));
            }
            else {
                const dest = this.enemyEndX(m,clamp(aim,125,this.map.length-125));
                this.danger(dest, 164, .96, 'slam', dmg + 10);
                this.after(.74, () => { m.aim = dest; m.face=Math.sign(dest-m.x)||m.face; m.move = .225; });
                if (m.id === 69)
                    this.after(1.42, () => this.danger(this.x, 140, .92, 'slam', dmg + 12));
                if (m.id !== 66)
                    this.after(.99, () => { for (const dir of [1, -1])
                        this.shoot(m.x, this.chambers?this.lane-34:464, dir > 0 ? 0 : Math.PI, 365, dmg, '#ff9368', 'wave', 23, false); });
            }
            if (enraged && m.id === 66 && this.mobs.filter(f => !f.boss && f.hp > 0).length < 2)
                this.mobs.push({ ...m, id: 12, boss: false, height: 68, mode: 'leap', hp: 165, max: 165, cd: .55, anim: 0, move: 0, burn: 0 });
        }
        if (m.move > 0) {
            this.moveEnemy(m,m.x+(m.aim-m.x)*Math.min(1,dt/m.move));
            m.move -= dt;
            m.y = (this.chambers?m.lane:498) - 96 * Math.sin(Math.PI * clamp(m.move / .225, 0, 1));
        }
        else {
            m.y = this.chambers?m.lane:498;
            if (Math.abs(dx) > 265) {
                this.moveEnemy(m,m.x+Math.sign(dx)*dt*(enraged?113:78));
                this.enemyStep(m,dt);
            }
        }

    }
    ai(m: Foe, dt: number) {
        // Track the player between actions. During a committed attack the
        // displayed line, facing and travelled path share one direction.
        if(m.hp>0&&m.move<=0&&m.wind<=0&&m.anim<=0&&Math.abs(this.x-m.x)>2)
            m.face=Math.sign(this.x-m.x);
        if(!this.active(m))return;
        if (m.hp <= 0) {
            m.death -= dt;
            return;
        }
        if(!m.awake){
            if(Math.abs(this.x-m.home)<(m.boss?800:610))this.alert(m);
            else {
                m.age+=dt;
                const phase=m.age*.84+m.home*.01;
                this.moveEnemy(m,m.home+Math.sin(phase)*36);
                m.face=Math.cos(phase)<0?-1:1;
                m.pace=.25;m.gait+=dt*.32;
                m.y=m.lane-(m.mode==='fly'?87+Math.sin(phase*3)*19:0);
                return;
            }
        }
        m.age += dt; m.mark-=dt;
        m.launch=Math.max(0,m.launch-dt);
        if(!m.boss&&m.launch>0)m.y=(this.chambers?m.lane:this.map.decks[m.deck].y)-141*Math.sin(m.launch/.63*Math.PI);
        m.pace*=Math.exp(-dt*12);
        m.cd -= dt;
        m.flash -= dt;
        m.stun -= dt;
        m.anim -= dt;
        if (m.burn > 0) {
            const b = m.burn;
            m.burn -= dt;
            if (Math.floor(b * 2) > Math.floor(m.burn * 2))
                this.hit(m, .21);
        }
        if(m.stun>0)m.wind=0;
        if(m.stun>0||(!this.chambers&&!m.boss&&Math.abs(m.x-this.x)>790&&!this.barrier)||m.hp<=0)
            return;
        if(this.chamber&&m.move<=0&&m.wind<=0){
            const walls=this.chamber.obstacles;
            const block=firstWall(walls,m.x,m.lane,this.x,this.lane);
            const turn=block&&detour(block,m.x,m.lane,this.x,this.lane);
            const offset=m.boss?0:m.flank*(Math.abs(this.x-m.x)>reach(m.id)+54?89:37);
            const step=(m.elite?131:102)*dt;
            const lane=turn?turn.y:this.lane+offset;
            const old=m.lane;
            if(m.anim<=0)m.lane=limitLane(walls,m.x,old,old+clamp(lane-old,-step,step));
            if(Math.abs(m.lane-old)>.12){m.pace=.72;m.gait+=Math.abs(m.lane-old)/150}
            if(turn){
                const before=m.x;
                this.moveEnemy(m,m.x+clamp(turn.x-m.x,-step,step));
                m.y=m.lane-(m.mode==='fly'?100+Math.sin(m.age*3)*32:0);
                if(m.x!==before){m.face=Math.sign(m.x-before);m.gait+=Math.abs(m.x-before)/155;m.pace=1}
                return;
            }
        }
        if (m.boss&&m.id>=66) {
            const old=m.x;this.bossAI(m, dt);
            if(Math.abs(m.x-old)>.01){m.gait+=Math.abs(m.x-old)/155;m.pace=1}
            return;
        }
        const d = this.map.decks[m.deck], dx = this.x - m.x, dist = Math.abs(dx), fly = m.mode === 'fly', shoot = m.mode === 'shoot' || fly;
        const strength=this.power(m);
        m.y = (this.chambers?m.lane:d.y) - (fly ? 100 + Math.sin(m.age * 3) * 32 : 0);
        if (m.move > 0) {
            this.moveEnemy(m,m.x+(m.aim-m.x)*Math.min(1,dt/m.move));
            m.move -= dt;
            if(m.move>0&&Math.floor((m.move+dt)*16)!==Math.floor(m.move*16))
                this.effect('slipstream',m.x,m.y-m.height*.45,m.height*.42,colors[this.region],.19,this.channel,m.face);
            if(m.move<=0 && m.mode==='leap' && dist<440) this.sfx('pounce');
            if (m.mode === 'leap')
                m.y -= 92 * Math.sin(Math.PI * clamp(m.move / .46, 0, 1));
            if ((!this.chambers||Math.abs(m.lane-this.lane)<56&&!this.covered(m))&&Math.abs(m.x - this.x) < 68 && Math.abs(this.y - m.y) < 88)
                this.hurtHero(strength);
        }
        else if (m.wind > 0) {
            m.wind -= dt;
            if (m.wind <= 0) {
                this.castEnemy(m);
            }
        }
        else {

            const range=reach(m.id);
            if (dist < range && m.cd <= 0&&(!this.chambers||shoot||Math.abs(m.lane-this.lane)<51)) {
                m.wind=windTime(m.id);
                m.aim = clamp(this.x + m.face * 24, d.x + 34, d.x + d.w - 34);
            }
            else if (dist > range * (this.chambers?.56+.10*m.flank:.64)) {
                const before=m.x;
                this.moveEnemy(m,clamp(m.x+Math.sign(dx)*dt*(83+(m.id%5)*13)*(m.elite?1.3:1),d.x+34,d.x+d.w-34));
                if(m.x!==before){
                    m.gait+=Math.abs(m.x-before)/(m.height*.75);
                    m.pace=Math.min(1,m.pace+dt*32);this.enemyStep(m,dt);
                }
            }
        }
    }
    tick(dt: number, input: Input) {
        // Hit emphasis briefly slows combat only. Jump and platform physics keep real time.
        const real = dt;
        if(!this.finished)this.elapsed+=dt;
        this.potionTime=Math.max(0,this.potionTime-dt);
        if (this.impact > 0) {
            this.impact -= real;
            dt *= .29;
        }
        if (this.slow > 0) {
            this.slow -= dt;
            dt *= .28;
        }
        this.time += dt;
        this.labelTime -= dt;
        this.fx = this.fx.filter(f => (f.life -= dt) > 0);
        if (this.finished) {
            this.resultDelay -= dt;
            this.mobs.forEach(m => m.death -= dt);
            return;
        }
        this.chainTime-=dt;
        this.snare-=dt;this.reflect-=dt;this.landing=Math.max(0,this.landing-dt*5.6);
        if(this.pending>=0&&this.time>=this.castUntil){
            const i=this.pending;this.pending=-1;if(this.bufferedUntil>=this.time)this.skill(i)
        }
        this.attack -= dt;
        this.inv -= dt;
        this.hurt -= dt;
        this.swing -= dt;
        this.buff -= dt;
        this.spin -= dt;
        for (let i = 0; i < this.cool.length; i++)
            this.cool[i] = Math.max(0, this.cool[i] - dt);
        const due = this.queue.filter(e => e.time <= this.time);
        this.queue = this.queue.filter(e => e.time > this.time);
        due.forEach(e => e.run());
        // Resolve held X before movement, including on the first tick of every
        // follow-up. With auto enabled, walking takes priority after recovery.
        const manual=!!input.atk||this.nextStrike;
        const moving=input.left||input.right||(this.chambers&&(input.up||input.down));
        if (!this.finished && (manual || this.save.auto&&!moving))this.normal(manual);
        this.physics(real, input);
        if (this.finished)return;
        if(this.siege)this.defendGate();
        else if(this.chambers)this.roomStep(input);
        if(this.finished)return;
        this.doors();
        this.towers();
        this.terrain();
        this.specials();
        this.repairArmor(dt);
        this.foes.forEach(m => this.withSource(m.id+100,()=>this.ai(m, dt)));
        for (const s of this.shots) {
            if(s.sun){this.advanceSun(s,dt);continue}
            s.time -= dt;
            const depth=s.depth+Math.sign(s.depthRate)*Math.min(Math.abs(s.targetDepth-s.depth),Math.abs(s.depthRate)*dt);
            if(this.chamber&&firstWall(this.chamber.obstacles,s.x,s.depth,s.x+s.vx*dt,depth)){
                this.effect('puff',s.x,s.y,30,s.color,.16);
                s.time=0;
                continue;
            }
            s.depth=depth;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            if (s.owner) {
                for (const m of this.foes) {
                    if (!this.active(m)||!m.hp || s.hits.has(m) || Math.abs(m.x - s.x) > s.r + (m.boss ? 85 : 35) || s.y < m.y - m.height - s.r || s.y > m.y + s.r)
                        continue;
                    if(this.chamber&&firstWall(this.chamber.obstacles,s.x,s.depth,m.x,m.lane))continue;
                    s.hits.add(m);
                    if(s.kind==='dawn')this.heal(this.st.hp*.055);
                    this.withSource(s.channel,()=>{
                        this.hit(m, s.damage, s.kind === 'ice' ? 2 : 0, ['fire', 'breath'].includes(s.kind));
                        if(s.channel===20&&s.pierce)m.mark=Math.max(m.mark,2.5);
                        if(s.channel===25&&awakened(this.save)&&m.hp>0)this.after(.28,()=>{
                            if(m.hp>0){this.effect('blizzard',m.x,m.y,116,s.color,.43);this.hit(m,1.3,.5)}
                        });
                        if (s.kind === 'fire') {
                            this.effect('burst', s.x, s.y, 156, s.color);
                            this.foes.forEach(f => { if (f !== m && Math.abs(f.x - s.x) < 156)
                                this.hit(f, 2, 0, true); });
                        }
                    });
                    if (!s.pierce) {
                        s.time = 0;
                        break;
                    }
                }
            }
            else if ((s.lane===undefined||Math.abs(s.lane-this.lane)<54)&&Math.abs(s.x - this.x) < s.r + 22 && s.y > this.y - 121 - s.r && s.y < this.y + s.r) {
                if(this.chamber&&firstWall(this.chamber.obstacles,s.x,s.depth,this.x,this.lane))continue;
                if(this.reflect>0){this.withSource(38,()=>this.fire('blade',3.8,0,'#ffc58b',25,true));this.sfx('block')}
                else this.withSource(s.channel,()=>this.hurtHero(s.damage));
                s.time = 0;
            }
        }
        this.shots = this.shots.filter(s => s.time > 0);
        for (const h of this.hazards) {
            h.left -= dt;
            if (h.left <= 0) {
                if(h.channel>=112)this.effect('landmark',h.x,h.y,h.r,'#ffaa69',.55,h.channel,1,h.kind);
                else this.effect(h.kind === 'web' ? 'web' : 'eruption', h.x, h.y, h.r, h.kind === 'spike' ? '#cdaaff' : h.kind === 'web' ? '#efffff' : '#ff7952', .5);
                this.sfx('boom');
                if((!this.chambers||Math.abs(this.lane-h.y)<Math.min(71,h.r*.5+12))&&Math.abs(h.x-this.x)<h.r && this.y>h.y-(['slam','pool','root'].includes(h.kind)?101:232)&&this.y<h.y+151){
                    if(this.inv<=0&&['pool','web','root'].includes(h.kind))this.snare=1.6;
                    this.withSource(h.channel,()=>this.hurtHero(h.damage,false,true));
                }
            }
        }
        this.hazards = this.hazards.filter(h => h.left > 0);
        for (const x of this.map.vents) {
            const phase=(this.time+x*.01)%3.2;
            if (Math.abs(x-this.x)<480 && phase>=2.48 && phase<2.48+dt && this.lastVent<this.time) {
                this.sfx('vent'); this.lastVent=this.time+.35;
            }
            if (phase>2.48 && Math.abs(x-this.x)<41 && this.y>340) this.hurtHero(27);
        }
        if (this.map.arena)
            return;
        if (!this.lit && this.x >= this.map.checkpoint && this.y <= this.map.checkY+6) {
            this.lit = true;
            if(this.safeX<this.map.checkpoint){
                this.safeX=this.map.checkpoint;
                this.safeDeck=this.map.checkDeck;
            }
            this.heal(this.st.hp * .16);
            this.announce('检查点已点亮');
            this.sfx('checkpoint');
        }
        this.map.loot.forEach(l => {
            if (l.got || Math.abs(l.x - this.x) > 44 || l.y < this.y - 146 || l.y > this.y + 14)
                return;
            if(l.type==='rune'&&(l.room!==this.barrier?.room||this.ground<0||Math.abs(this.y-l.y-55)>10))return;
            l.got = true;
            this.sparks(l.x, l.y, '#ffe587');
            if(l.type==='rune'){
                this.sfx('checkpoint');this.effect('burst',l.x,l.y,98,'#8fffe3',.53);
                if(this.mobs.some(m=>m.hp>0&&this.active(m)))this.announce('符印点亮  ·  击败剩余守卫');
            }
            else {
                this.heal(this.st.hp * .18);
                this.sfx('heal');
            }
        });
        if (this.ready&&this.x > this.map.gate - 33 && Math.abs(this.y - this.map.endY) < 139)
            this.finish(true);
    }
}
