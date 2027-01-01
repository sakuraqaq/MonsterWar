import {roomMap} from './Rooms';
import {entryLevel,baseCD,rankLimit,skillBudget,ladder,parentGate} from './Dungeons';
import {newGear,readGear,gearPower,migrateEnhancement,enhancement,materialDrop,maxLevel} from './Gear';
export const W = 1280, H = 720;
export const art = ['frontier25','frontier24','frontier23','frontier14','dawn2','dawn3','hall', 'wood', 'mine', 'abyss', 'canopy', 'cavern', 'inferno', 'spells','veil0','veil1','veil2','veil3','veil4','veil5','veil6','veil7','veil8', 'tiles', 'ui0', 'ui1', 'ui2', 'foe0', 'foe1', 'foe2', 'foe3', 'foe4', 'foe5', 'foe6', 'foe7', 'town', 'roads', 'gates', 'residents','equipment','artifact','legend','armory','landmarks','grove','quarry','forge','hive','barricades',
    'rookery','cistern','citadel','crypt','footings','flagstones','bluestone','ironstone','moonstone',
    'rangerTowers','mineTowers','ironTowers',
    'cast7Sun','lionIdle','lionRun','lionJump','lionCross','lionRise','lionCrush','lionQuake','lionRage','lionScythe','lionExecute','lionRupture',
    ...[0,1,3,4,5,6,7,8,9,10,11].flatMap(i=>['cast'+i+'Body','cast'+i+'Arts','cast'+i+'Combo'])];
export const regions = ['幽影森林', '水晶矿脉', '熔核深渊', '遗落巢穴'];
export const colors = ['#88ffd2', '#c1b1ff', '#ffa36f', '#f2c67e'];
export const titles = [
 '苔痕前哨','林间古道','月下兽径','腐根密室','树冠断桥','噬影回廊','黑铁巢庭',
 '紫晶隘口','悬晶栈道','群星矿井','棱镜祭坛','深井升降台','龙骸封门','紫晶之心',
 '焦土哨塔','灼热裂谷','赤铜工坊','余烬兽栏','熔炉天梯','日轮圣殿','狱火王座','旧巢回响'
];
export const bestiary = ('史莱姆 狼人 毒蝎 幻翅蝶 树人 熔岩眼 虚空孢子 暗影兽 虚空王蛇 暗影先锋 暗影军团 岩毛兽 铁甲卫 骨刀魔 ' +
    '掘晶虫 掘晶兽 晶泥兽 虚空魅影 晶脉地龙·幼年期 晶脉地龙·成年期 穿山兽 孢晶兽 晶爆虫 紫晶护卫 紫晶守护者 紫晶魔兽 ' +
    '熔岩爬兽 赤岩甲兽 熔鼓蟾 裂刃螳 炭壳蜱 燎耳兔 铜钟岩羊 镜壳螺 锻拳山魈 釉火鹤 吞焰窑 蓝刃旗鱼 合钳铁鲨 轮刃独眼 ' +
    '灰烬长牙象 啄髓鹫 哀鸣管风琴 金针豪猪 锁魂棺 烟钩袋兽 砧首蛮牛 酸囊鹈鹕 祭面焰魟 双颚剑齿兽 四臂日像 引灯巨口 翠甲斧犀 三首狱獒 ' +
    '深渊蛛母·阿拉克涅 地脉之主 熔冠君王 巢核').split(' ');
export const enemyName = (id: number) => bestiary[id - 12];
export type Skill = [
    string,
    number,
    number,
    string,
    string
];
export interface ClassDef {
    name: string;
    kind: string;
    hp: number;
    atk: number;
    range: number;
    interval: number;
    tint: string;
    skills: Skill[];
}
function job(name: string, kind: string, hp: number, atk: number, range: number, interval: number, tint: string, q: Skill, e: Skill): ClassDef {
    return { name, kind, hp, atk, range, interval, tint, skills: [q, e] };
}
export const heroes = [
    job('剑士', '近战 · 均衡', 360, 35, 158, .45, '#ba95ff', ['月弧斩', 0, baseCD[0], 'cut', '挥出一道穿透剑气'], ['守御反击', 1, baseCD[1], 'guard', '震晕近敌，获得护盾']),
    job('圣战士', '近战 · 守护', 385, 36, 164, .51, '#ffe396', ['圣光裁决', 5, baseCD[0], 'holy', '召唤圣光，打击并回血'], ['天羽庇护', 6, baseCD[1], 'ward', '恢复生命，短暂无敌']),
    job('狂战士', '近战 · 吸血', 365, 44, 167, .57, '#ff7853', ['裂地重劈', 10, baseCD[0], 'quake', '裂地猛击，震晕近敌'], ['血怒', 11, baseCD[1], 'rage', '攻速提升，攻击吸血']),
    job('魔剑士', '近战 · 魔剑', 335, 36, 174, .49, '#b38aff', ['晶棱散射', 15, baseCD[0], 'crystal', '扇形射出五枚碎晶'], ['星芒剑阵', 16, baseCD[1], 'storm', '召唤持续追击的剑阵']),
    job('弓箭手', '远程 · 速射', 278, 28, 530, .56, '#b5f4a4', ['连珠箭', 20, baseCD[0], 'volley', '向目标快速连射五箭'], ['疾风步', 21, baseCD[1], 'wind', '加速移动并提升攻速']),
    job('寒冰射手', '远程 · 控制', 288, 36, 545, .64, '#87e6ff', ['霜冻箭', 25, baseCD[0], 'ice', '冰箭穿透并冻结敌人'], ['凛冬风暴', 26, baseCD[1], 'blizzard', '降下持续减速的冰雨']),
    job('长枪兵', '近战 · 突刺', 340, 38, 203, .5, '#c9afff', ['破阵枪', 30, baseCD[0], 'pierce', '贯穿前方的敌人'], ['回旋枪舞', 31, baseCD[1], 'spin', '连续横扫身边敌人']),
    job('龙骑士', '近战 · 重甲', 422, 42, 177, .6, '#ffb16b', ['龙息', 35, baseCD[0], 'breath', '扇形喷出灼热龙焰'], ['玄甲冲击', 36, baseCD[1], 'guard', '爆发重击并获得护盾']),
    job('枪姬', '近战 · 连击', 315, 32, 199, .39, '#f7dbff', ['银棘乱舞', 40, baseCD[0], 'flurry', '锁定敌人连续刺击'], ['流星贯日', 41, baseCD[1], 'lance', '蓄力长枪横贯战场']),
    job('魔法师', '远程 · 奥术', 265, 40, 477, .57, '#cfa1ff', ['连锁闪电', 45, baseCD[0], 'bolt', '落雷打击多个目标'], ['奥术结界', 46, baseCD[1], 'nova', '冲击全场并吸收伤害']),
    job('神官', '远程 · 治疗', 296, 33, 463, .5, '#ffe9a4', ['日耀', 50, baseCD[0], 'holy', '降下圣光并恢复生命'], ['祈愿之翼', 51, baseCD[1], 'heal', '大幅治疗并召唤圣盾']),
    job('火焰女巫', '远程 · 爆发', 255, 42, 490, .56, '#ff8378', ['爆裂火球', 55, baseCD[0], 'fire', '火球爆炸并点燃目标'], ['陨火天降', 56, baseCD[1], 'meteor', '陨石轰炸整片区域'])
];
// Additional techniques in key order. The final field describes the actual combat effect.
export const techniques: Skill[][] = [
 [['挑空斩',2,baseCD[2],'lift','挑飞近敌，可接空中普攻'],['掠影步',3,baseCD[3],'blink','闪身穿过近敌，留下回斩'],['千刃圆舞',4,baseCD[4],'waltz','沿身侧交替斩击七次']],
 [['圣盾投掷',7,baseCD[2],'disc','光盾飞出折返，两段贯穿'],['净罪环',8,baseCD[3],'cleanse','净化减速，震退并治疗'],['天穹审判',9,baseCD[4],'judge','三重圣柱，终击附加失血伤害']],
 [['血镰',12,baseCD[2],'scythe','拉近敌人，挥镰吸血'],['断头台',13,baseCD[3],'execute','斩杀残血目标，击杀刷新'],['赤狱崩裂',14,baseCD[4],'rupture','引爆五段向前延伸的地火']],
 [['镜刃',17,baseCD[2],'mirror','穿透晶刃并在原地留下碎晶'],['棱光牢笼',18,baseCD[3],'prison','向中心聚怪并冻结'],['辰星坠落',19,baseCD[4],'starfall','晶刺从四方向目标汇聚']],
 [['后跃射',22,baseCD[2],'retreat','后跳拉开距离，连射三箭'],['猎人印记',23,baseCD[3],'mark','标记目标，四秒内增伤'],['暴雨箭幕',24,baseCD[4],'hail','向目标区域倾泻十二支箭']],
 [['裂冰矢',27,baseCD[2],'shatter','命中冻结的敌人追加冰爆'],['镜湖',28,baseCD[3],'lake','脚下生成持续冻结的冰阵'],['极光贯穿',29,baseCD[4],'aurora','贯穿前方并引发连锁冰刺']],
 [['登龙枪',32,baseCD[2],'vault','腾空挑枪，将附近敌人挑飞'],['缚阵',33,baseCD[3],'hook','将前方敌人钩回并定身'],['百骑破军',34,baseCD[4],'cavalry','六道枪芒逐次贯穿前方']],
 [['碎甲重踏',37,baseCD[2],'break','震地并让周围目标易伤'],['鳞返',38,baseCD[3],'reflect','格挡来袭弹体并反射'],['炎龙俯冲',39,baseCD[4],'dragon','突进并在落点引发龙炎'],['阳光枪',60,baseCD[5],'sunlance','投掷雷枪，落点引下三道范围闪电']],
 [['穿花',42,baseCD[2],'petal','闪身突刺，命中恢复生命'],['飞燕回锋',43,baseCD[3],'swallow','挑起近敌后再向下刺击'],['星河乱舞',44,baseCD[4],'galaxy','光枪追刺，最后一击贯穿']],
 [['引力井',47,baseCD[2],'well','持续吸引并灼伤周围敌人'],['相位迁移',48,baseCD[3],'phase','瞬移并在两端引爆奥术'],['雷暴核心',49,baseCD[4],'tempest','连续追踪雷击，击中则眩晕']],
 [['晨星',52,baseCD[2],'dawn','圣弹穿透，命中恢复生命'],['赐福',53,baseCD[3],'bless','加速普攻并持续恢复生命'],['圣域',54,baseCD[4],'sanctuary','圣环脉冲，造成伤害并叠盾']],
 [['余火',57,baseCD[2],'cinder','放出三枚点燃敌人的火种'],['引燃',58,baseCD[3],'ignite','引爆燃烧状态，追加爆伤'],['不死鸟',59,baseCD[4],'phoenix','火翼横扫，击中燃烧目标回血']]
];
heroes.forEach((h,i)=>{
    h.skills.push(...techniques[i]);
});
export const keysPC=['Q','W','E','R','T','Y','A','S','D','F','G'] as const;
export type SkillKey=Lowercase<typeof keysPC[number]>;
export const slotKeys=keysPC.map(k=>k.toLowerCase() as SkillKey);
export const defaultBar=(job=0)=>keysPC.map((_,i)=>i<heroes[job].skills.length?i:-1);
export const initialSkills=(job:number):number[]=>heroes[job].skills.map((_,i)=>i===0?1:0);
export const bookStep=(job:number)=>heroes[job].skills.length>5?76:91;
export const keyFor=(s:Save,skill:number)=>keysPC[s.bars[s.hero].indexOf(skill)];
function readBar(value:unknown,job:number):number[]{
    if(!Array.isArray(value)||value.length!==keysPC.length)return defaultBar(job);
    const count=heroes[job].skills.length;
    const bar=Array.from(value,n=>Number.isInteger(n)&&n>=0&&n<count?n:-1);
    // Keep all custom bindings from a five-skill save, including a previously occupied Y.
    if(count===6&&!bar.includes(5))bar[bar[5]===-1?5:bar.indexOf(-1)]=5;
    return bar.filter(i=>i>=0).length===count&&heroes[job].skills.every((_,i)=>bar.includes(i))?bar:defaultBar(job);
}
export const stageCode=(i:number)=>'Lv. '+entryLevel(i);
export const regionId=(i:number)=>Math.floor(i/7);
export const isArena=(i:number)=>i%7===6||i===21;
export const isPath=(i:number)=>i<21&&(i%7===1||i%7===4);
export const routeType=(i:number)=>isArena(i)?'首领':['歼灭','突围','伏击','破阵','险渡','围猎'][i%7];
export const routeHints = [
    '清除守卫，跃过断桥', '击破两道精英封锁', '留意身后的第二波', '跃上高台点亮符印', '逐台越过碎裂栈道', '击败精英与援军',
];
export const terrainNames = ['缠根','晶刺','炎雨'];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const clamp = (n: number, l: number, r: number) => Math.max(l, Math.min(r, n));
export function fresh() {
    return {
        platform:false,gear:newGear(),clearedVaults:range(9).map(()=>false),completed:range(titles.length).map(()=>false),
        trials:range(12).map(()=>0),practiceWins:range(12).map(()=>range(titles.length).map(()=>false)),
        storyEdition:'dawn',bellEnding:heroes.map(()=>false),
        story:heroes.map(()=>({held:0,ending:false})),
        roadX:1070,roadY:578,foundGates:range(titles.length).map(()=>false),
        waypoints:range(9).map(()=>false),
        relics:range(12).map(()=>false),
        kits:range(12).map(():number[]=>[]),
        bars:heroes.map((_,i)=>defaultBar(i)),
        hero: 0, veteran: false, stage: 0, unlocked: 0, gold: 0, skills:range(12).map(initialSkills), xp: range(12).map(() => 0), rank: range(12).map(() => 0), auto: false, sound: true, musicOn: true, effectsOn: true, voicesOn: true };
}
export type Save = ReturnType<typeof fresh>;
export const needed = (lv: number) => 60 + lv * 24;
export function progress(save:Save,id=save.hero){
    let xp=save.xp[id],lv=1;
    while (lv < maxLevel && xp >= needed(lv))
        xp -= needed(lv++);
    return {lv,xp};
}
export function stats(save:Save,id=save.hero){
    const h=heroes[id],rank=enhancement(save.gear,save.gear.worn[id][6]),{lv,xp}=progress(save,id);
    const kit=save.kits[id];
    const gear=gearPower(save,lv,id);
    const life=1+(kit.includes(9)?.14:0)+(resonates(kit,1)?.09:0);
    return { lv, xp, gear, hp: gear.hp+Math.round(h.hp * life * (1 + .075 * (lv - 1))), atk: gear.atk+Math.round(h.atk * (resonates(kit,0)?1.08:1) * (1 + .052 * (lv - 1))), rank };
}
export function points(save:Save){
 return Math.max(0,skillBudget(progress(save).lv,heroes[save.hero].skills.length)-save.skills[save.hero].reduce((a,b)=>a+b,0))
}
export const cooldown=(h:number,i:number,rank:number)=>+(baseCD[i]*(1-.04*Math.max(0,rank-1))).toFixed(1);
// Each platform is specified in world space. Positive y points down.
export type Deck = {
    x: number;
    y: number;
    w: number;
    ox: number;
    oy: number;
    type: string;
    timer: number;
    phase: number;
};
export type Loot = {
    x: number;
    y: number;
    type: string;
    got: boolean;
    room?: number;
};
type Layout = [
    number,
    number,
    number,
    string?
][];
// Hand-built routes. Raised walkways provide cover and routes around patrols.
const routes: Record<number, Layout> = {
    0: [[0, 530, 930], [1060, 510, 670], [1830, 435, 400], [2360, 530, 740], [3240, 475, 480], [3870, 405, 420], [4360, 520, 770],
        [480, 385, 230, 'ledge'], [1280, 350, 225, 'ledge'], [2460, 365, 250, 'ledge'], [3470, 315, 215, 'ledge'], [4560, 365, 260, 'ledge']],
    1: [[0, 530, 640], [800, 440, 370], [1330, 365, 290], [1720, 505, 570], [2500, 455, 398, 'slide'], [3030, 380, 420], [3550, 515, 710], [4420, 430, 320], [4920, 345, 300], [5320, 500, 690],
        [1850, 320, 200, 'ledge'], [3690, 355, 225, 'ledge'], [4020, 245, 220, 'ledge'], [5500, 340, 235, 'ledge']],
    3: [[0, 530, 730], [905, 425, 330], [1440, 490, 400, 'lift'], [1920, 365, 380], [2425, 520, 680], [3260, 455, 380, 'slide'], [3860, 385, 385], [4410, 505, 675], [5210, 420, 690],
        [300, 365, 215, 'ledge'], [2625, 355, 250, 'ledge'], [4480, 340, 225, 'ledge'], [4860, 250, 225, 'ledge']],
    4: [[0, 520, 640], [780, 455, 365, 'lift'], [1250, 330, 350], [1710, 478, 340], [2170, 380, 360, 'fragile'], [2670, 530, 720], [3530, 465, 385, 'lift'], [4070, 350, 380], [4630, 425, 350, 'fragile'], [5160, 485, 360, 'slide'], [5740, 385, 720],
        [1320, 175, 205, 'ledge'], [2950, 350, 225, 'ledge'], [4170, 190, 200, 'ledge'], [5970, 230, 215, 'ledge']],
    6: [[0, 530, 900], [1020, 460, 610], [1770, 380, 425], [2350, 525, 810], [3350, 460, 420, 'slide'], [3940, 360, 510], [4620, 500, 800], [5570, 415, 485], [6210, 495, 780],
        [490, 365, 245, 'ledge'], [1170, 285, 215, 'ledge'], [2570, 345, 250, 'ledge'], [4790, 315, 240, 'ledge'], [6420, 330, 225, 'ledge']],
    7: [[0, 520, 810], [960, 425, 460], [1560, 345, 370, 'fragile'], [2050, 510, 600], [2800, 445, 398, 'lift'], [3320, 360, 400], [3860, 530, 720], [4760, 430, 400, 'fragile'], [5290, 345, 430], [5890, 495, 475, 'slide'], [6560, 425, 380], [7070, 510, 750],
        [340, 340, 230, 'ledge'], [2250, 335, 260, 'ledge'], [3960, 350, 230, 'ledge'], [4350, 220, 230, 'ledge'], [7210, 345, 225, 'ledge']]
};
const groups: Record<number, number[][]> = {
    0: [[12], [13], [14], [15, 16], [17], [18], [12]],
    1: [[19], [20], [21], [22], [], [23], [24], [25], [], [13]],
    3: [[26], [27], [], [28], [29], [], [30], [31], [26]],
    4: [[32], [], [33], [34], [], [35], [], [36], [], [], [37]],
    6: [[38, 39], [40, 41], [42], [43, 44], [], [45, 46], [47, 48], [49], [50, 51]],
    7: [[52, 53], [54], [], [55, 56], [], [57], [58, 59], [], [60, 61], [], [62], [63, 64, 65]]
};
// Each seal links a real group of opponents to a room. Cleared rooms remain open.
const patrols:Record<number,number[][]>={
 0:[[12,13],[14,12],[16,15,13]], 2:[[19,23],[13,13,18],[20,24],[22,19,15]],
 3:[[16,17],[21,14,12],[18,20,16]],5:[[24,25,21],[22,18],[25,23,19],[21,24,22]],
 7:[[26,27],[28,26,29],[30,27,28]],9:[[32,33],[34,26,32],[35,27,29],[30,31]],
 10:[[28,35,26],[29,29,36],[33,34,37],[36,30,35]],12:[[30,32,34],[31,33],[37,36,29],[30,31,35]],
 14:[[38,40],[39,41,42],[43,44,45],[46,47,38]],16:[[48,49],[50,51,42],[52,54,46],[56,55,48]],
 17:[[52,53,55],[57,58,43],[59,60,57],[61,49,62]],19:[[63,59,51],[64,58,60],[62,61,56],[65,64,63]]
};
// Only the last leader can roll boss equipment. Each district has a small patrol pool.
export const captains=[13,14,19,20,25,22,24,28,31,33,35,36,30,37,46,51,55,62,64,54,65,69];
const patrolKinds=[
 [12,15,16],[12,13,17],[23,15,18],[16,17,21],[19,15,18],[21,23,18],[22],
 [26,27,29],[26,28,32],[32,34,27],[28,29,34],[33,27,32],[34,32,29],[28],
 [38,39,40],[42,43,44],[48,49,50],[52,53,57],[58,59,60],[61,63,56],[38],[14]
];
type Spawn = {id:number, captain?:boolean, at:number, deck:number, elite?:boolean, reserve?:boolean};
type Seal = {start:number, end:number, room:number, clear:boolean, rune?:Loot};

// Each entry is the crossing AFTER a sealed room. The long upper ledges let
// skilled players bypass a moving or crumbling step on the lower route.
const links:Record<number,string[]> = {
    0:['step','fork'], 2:['rise','split','raft'], 3:['vine','rise'], 5:['split','raft','vault'],
    7:['lift','split'], 9:['shaft','fork','lift'], 10:['vault','shaft','rise'], 12:['raft','vault','split'],
    14:['fork','raft','rise'], 16:['split','lift','vault'], 17:['rise','vault','shaft'], 19:['vault','split','shaft']
};
// [width, offset from interpolated floor, movement type]
const spans:Record<string,[number,number,string][]> = {
    step:[[305,-55,'floor']],
    fork:[[295,20,'floor'],[302,-32,'floor']],
    rise:[[310,-96,'floor'],[286,-153,'fragile']],
    vine:[[268,-50,'fragile'],[295,-105,'floor']],
    split:[[290,16,'fragile'],[292,-8,'fragile']],
    raft:[[364,-34,'slide'],[270,-83,'floor']],
    lift:[[322,-38,'lift'],[280,-118,'floor']],
    shaft:[[270,-18,'floor'],[305,-87,'lift'],[280,-143,'fragile']],
    vault:[[227,8,'spring'],[304,-209,'floor'],[272,-103,'fragile']]
};
// Second waves enter only after the opening patrol is dead. They can approach
// from either side, even when the player has already reached the exit.
const reserves:Record<number,number[][]> = {
    2:[[],[21,14],[],[13,24]], 5:[[15],[],[25],[20,13]],
    9:[[29,32],[],[34,30],[33,27]], 12:[[],[28,32],[26],[34,37]],
    16:[[],[41,47],[54,49],[51,50]], 19:[[45,52],[56,59],[61],[62,65,46]]
};
const sentries:Record<number,[number,number]> = {
    0:[3,6],1:[3,9],3:[4,8],4:[5,10],6:[3,8],7:[6,11]
};
const detours:Record<number,string[]> = {
    0:['fork'],1:['vault','vine'],3:['shaft'],4:['lift','vault'],6:['split','raft'],7:['vault','shaft']
};

export function course(stage:number,practice=0) {
    const decks:Deck[]=[],spawns:Spawn[]=[],loot:Loot[]=[],seals:Seal[]=[],vents:number[]=[];
    const add=(x:number,y:number,w:number,type='floor')=>{
        decks.push({x,y,w,ox:x,oy:y,type,timer:0,phase:decks.length*1.7});
        return decks.length-1;
    };
    const prize=(x:number,y:number,type:string,room?:number)=>{
        const item={x,y,type,got:false,room};loot.push(item);return item;
    };
    // Each bridge follows the previous room. Side branches are never an
    // implicit requirement for a normal jump.
    const bridge=(name:string,left:number,y:number,toY:number)=>{
        const steps=spans[name],gap=name==='raft'?128:stage<6?142:168;
        let x=left+gap;
        steps.forEach(([w,dy,type],i)=>{
            const py=Math.round(y+(toY-y)*(i+1)/(1+steps.length)+dy);
            add(x,py,w,type);

            x+=w+gap;
        });
        if(name==='fork'||name==='split'||name==='shaft'){
            const h=Math.max(231,Math.min(y,toY)-(name==='shaft'?236:202));
            add(left+gap+50,h,232,'ledge');
            add(left+gap+410,h-65,246,'ledge');

            if(name==='split')prize(left+gap+557,h-125,'potion');
        }
        return x;
    };
    const arena=!!practice||isArena(stage);
    let length=W,cp=0,last=0;
    if(arena){
        add(0,498,W);
        spawns.push({id:practice||captains[stage],at:practice?755:839,deck:0});
    }else if(!isPath(stage)){
        const waves=patrols[stage];
        let start=0;
        const profile=[[0,35,-20,0],[0,-45,25,-30],[0,20,55,-15],[0,-64,-16,25]][stage%4];
        waves.forEach((row,i)=>{
            const w=1240+((stage*3+i*2)%5)*84,y=502+profile[i];
            const deck=add(start,y,w);
            const seal:Seal={start,end:start+w,room:deck,clear:false};
            seals.push(seal);
            const second=reserves[stage]?.[i]||[];
            const squad=(ids:number[],reserve:boolean)=>ids.forEach((id,k)=>{
                const elite=(i===waves.length-1||stage%7===5||stage%7===3&&i===1)
                    && (reserve||!second.length) && k===ids.length-1;
                const at=reserve ? start+155+(w-360)*k/Math.max(1,ids.length-1)
                    : start+500+(w-705)*k/Math.max(1,ids.length-1);
                spawns.push({id,at,deck,elite,reserve});
            });
            squad(row,false);squad(second,true);
            const mirrored=(i+stage)%2===1;
            const ledge=(u:number,h:number,width:number,type='ledge')=>{
                const x=start+w*(mirrored?1-u:u);add(x-width/2,y-h,width,type);return x;
            };
            const high=stage%7===3, offset=high?166:132+(i+stage)%4*14;
            const x=ledge(.65,offset,258);
            if(high){
                ledge(.32,112,235);
                seal.rune=prize(x,y-offset-55,'rune',deck);
            }else{
                if((i+stage)%3!==0)ledge(.29,126,218);
            }
            if(i===3)prize(start+w*.47,y-64,'potion');

            last=deck;
            if(i===Math.floor(waves.length/2))cp=deck;
            start=seal.end;
            if(i+1<waves.length)start=bridge(links[stage][i],start,y,502+profile[i+1]);
        });
        length=start;
    }else{
        // Spread the old stepping stones around two larger sentry arenas.
        const track=regionId(stage)*3+(stage%7===4?1:0);
        const raw=routes[track],ground=raw.filter(d=>d[3]!=='ledge'),guards=sentries[track];
        const ledges=raw.filter(d=>d[3]==='ledge');
        const upper:number[]=[];
        let shift=0;
        ground.forEach(([ox,y,w,type],i)=>{
            const guard=guards.includes(i);
            if(guard){
                const section=detours[track][i===guards[1]?0:1];
                if(section){
                    const prev=decks[last];
                    shift=bridge(section,prev.x+prev.w,prev.y,y)-ox;
                }
            }
            const x=ox+shift, width=guard?Math.max(w,1050):w;
            const deck=add(x,y,width,type);
            last=deck;
            if(i===guards[0])cp=deck;
            const ids=groups[track][i]||[];
            ids.forEach((id,k)=>spawns.push({id,deck,elite:guard&&k===ids.length-1,
                at:x+(guard?width*(.64+k*.095):!i?475+k*218:w*(.37+.45*(k+1)/ids.length))}));
            if(guard && ids.length===1){
                const ally=[14,21,32,33,47,54][regionId(stage)*2+Number(stage%7===4)];
                spawns.push({id:ally,deck,at:x+369});
            }
            for(const [lx,ly,lw] of ledges){
                if(lx>=ox&&lx<ox+w)upper.push(add(lx+shift,ly,lw,'ledge'));
            }
            if(guard&&!ledges.some(([lx,,lw])=>lx>=ox&&lx<ox+w&&lx-ox+lw>width-430))
                add(x+width-365,y-172,221,'ledge');
            if(track>=6&&i%2===1&&!guard)vents.push(x-68);
            shift+=width-w;
        });
        // Retain the existing potion ledges.
        upper.forEach((d,j)=>{
            if(j===0||j===Math.floor(upper.length/2)||j===upper.length-1)return;
            const p=decks[d];
            prize(p.x+p.w/2,p.y-55,'potion');
        });
        length=decks[last].x+decks[last].w;
    }
    if(!practice){
        const cap=arena?spawns[0]:spawns.filter(m=>m.elite).pop()!;
        cap.captain=true;cap.elite=true;cap.id=captains[stage];
        if(isPath(stage)){cap.deck=last;cap.at=decks[last].x+decks[last].w*.73}
        const pool=patrolKinds[stage];
        // Arena sentries can be killed for gold, even on an unsuccessful boss attempt.
        if(arena)spawns.push({id:pool[0],at:542,deck:0});
        spawns.forEach((m,k)=>{if(m!==cap&&!pool.includes(m.id))m.id=pool[k%pool.length]});
    }
    return {decks,spawns,loot,vents,seals,length,arena,checkpoint:arena?0:decks[cp].x+85,
        checkDeck:cp, checkY:decks[cp].y, endY:decks[last].y,gate:length-108};
}

export const powers = ['踏风符文','破晶','坠焰'];
export const powerUse = ['沿树梢逐级上行，靠近边沿再起跳','靠近晶壁按 X 普攻击碎','空中按 V 震击地面，破除焰印'];
export const vaultNames = ['风铃古树','悬叶廊桥','流萤深井','鸣晶隧道','碎镜阶梯','浮空棱柱','灰烬熔井','炉心回廊','赤铁天台'];
export const vaultIndex=(i:number)=>regionId(i)*3+i%7;
export const hasVault=(i:number)=>i>=0&&i<21&&i%7<3;
export const powerStage=(r:number)=>r*7+3;
export const hasPower=(s:Save,r:number,id=s.hero)=>!!s.completed[powerStage(r)]||progress(s,id).lv>=entryLevel(powerStage(r))+2;
// The rune shares a slot with relics but never contributes to column resonance.
export const windRune=12;
export const canDoubleJump=(s:Save)=>s.kits[s.hero].includes(windRune)&&hasPower(s,0);
export const vaultReward=(i:number)=>regionId(i)*4+1+i%7;
export const vaultOpen=(s:Save,i:number)=>hasVault(i)&&canVisit(s,22+vaultIndex(i));
export const vaultFoes = [[15,16],[14,18],[22,23],[34,27],[29,32],[33,34],[45,47],[51,56],[60,63]];
export const dungeonId=(i:number,vault=false)=>vault?22+vaultIndex(i):i;
export const dungeonName=(id:number)=>id>=22?vaultNames[id-22]:titles[id];
export const dungeonBoss=(id:number)=>id>=22?vaultFoes[id-22][1]:captains[id];
export const cleared=(s:Save,id:number)=>id>=22?s.clearedVaults[id-22]:s.completed[id];
export function canVisit(s:Save,id:number):boolean{
    return ladder.includes(id)&&progress(s).lv>=entryLevel(id);
}
export const requirement=(id:number)=>stageCode(id)+' 开放';
export const roadsFor=(id:number)=>id>=22?vaultCourse(parentGate(id)):course(id);
export function fitSkills(s:Save,j:number){
    const lv=progress(s,j).lv,ranks=s.skills[j];
    // Refund inaccessible ranks from old builds, keeping the first skill at all times.
    const count=heroes[j].skills.length;
    let left=skillBudget(lv,count);
    ranks[0]=Math.max(1,ranks[0]);
    for(let i=0;i<count;i++){
        ranks[i]=Math.min(left,rankLimit(lv,i),ranks[i]??0);
        left-=ranks[i];
    }
}
export const sigils=['锋刃','圣佑','流风','星术'];
export const bonds=['攻击力 +8%','生命上限 +9%','普攻伤害 +12%','战技伤害 +12%'];
export const relics:[string,number,string][]=[
    ['狼牙坠',11,'第 5 次连击起，伤害提高 15%'],
    ['古树年轮',51,'每次出战获得生命上限 18% 的护盾'],
    ['萤羽',22,'击败敌人时回复 3% 生命'],
    ['夜露',45,'击败敌人，所有战技冷却减少 0.6 秒'],
    ['碎星棱镜',16,'暴击率提高 7 个百分点'],
    ['晶脉之心',54,'所有生命回复效果提高 30%'],
    ['逐光石',27,'普攻间隔缩短 8%'],
    ['回响晶簇',48,'战技冷却缩短 10%'],
    ['斩王之齿',9,'对生命不足 35% 的敌人增伤 25%'],
    ['炉心勋章',37,'生命上限提高 14%'],
    ['赤焰靴',59,'坠焰范围扩大，伤害翻倍'],
    ['日轮残片',56,'战技命中时额外造成 16% 伤害']
];
export const capacity=(s:Save)=>s.completed[6]?3:2;
export const resonates=(kit:number[],column:number)=>kit.filter(id=>id!==windRune&&id%4===column).length>=2;
export function grantRoute(s:Save,i:number){
    s.completed[i]=true;s.foundGates[i]=true;
    if(i<21&&i%7===0)s.relics[regionId(i)*4]=true;
    // Compatibility for older saves. Never use this counter for branch access.
    const first=s.completed.indexOf(false);
    s.unlocked=first<0?titles.length-1:first;
}
export function migrate(data:Partial<Save>&{stars?:number[]}):Save {
    // Only the oldest saves lack explicit clear flags. Drop the retired rating on load.
    const {stars,...current}=data;
    const s={...fresh(),...current};
    s.bellEnding=heroes.map((_,j)=>data.bellEnding?.[j]===true||
        (data.storyEdition!=='dawn'&&data.story?.[j]?.ending===true&&progress(s,j).lv===maxLevel));
    s.storyEdition='dawn';
    s.story=heroes.map((_,j)=>{
        const record=data.story?.[j],held=record?.held??0;
        return {held:Number.isSafeInteger(held)&&held>0?held:0,
            ending:data.storyEdition==='dawn'&&record?.ending===true&&progress(s,j).lv===maxLevel};
    });
    s.bars=heroes.map((_,j)=>readBar(data.bars?.[j],j));
    s.gear=readGear(data.gear);
    if(!data.gear?.enhanced)migrateEnhancement(s.gear,s.rank);
    s.clearedVaults=range(9).map(n=>data.clearedVaults?.[n]===true||data.relics?.[Math.floor(n/3)*4+1+n%3]===true);
    s.skills=range(12).map(j=>s.skills[j].slice());
    for(let j=0;j<12;j++)fitSkills(s,j);
    s.completed=range(titles.length).map(i=>Array.isArray(data.completed)
        ? data.completed[i]===true : i<s.unlocked||(stars?.[i]??0)>0);
    s.practiceWins=range(12).map(j=>range(titles.length).map(i=>data.practiceWins?.[j]?.[i]===true));
    s.foundGates=range(titles.length).map(i=>s.completed[i]||data.foundGates?.[i]===true);
    s.relics=range(relics.length).map(i=>data.relics?.[i]===true);
    s.completed.forEach((done,i)=>{if(done)grantRoute(s,i)});
    s.kits=range(heroes.length).map(i=>{
        const kit=data.kits?.[i];
        return !Array.isArray(kit)?[]:kit.filter((n,j)=>Number.isInteger(n)&&(n===windRune?hasPower(s,0,i):s.relics[n])&&kit.indexOf(n)===j).slice(0,capacity(s));
    });
    // Existing players receive warp points for stages they already cleared.
    s.waypoints=range(9).map(j=>{
        const i=Math.floor(j/3)*7+j%3;
        return data.waypoints?.[j]===true||s.relics[vaultReward(i)]||(!data.waypoints&&s.completed[i]);
    });
    if(!titles[s.stage]||!canVisit(s,s.stage))s.stage=0;
    return s;
}

// Optional, hand-built return routes. Each one opens with a physical mastery test.
const vaultLayouts: Layout[] = [
    [[735,420,260],[1110,285,250],[1480,151,360],[2030,280,340,'slide'],[2530,400,300],[2980,510,1190]],
    [[750,416,275],[1150,280,270,'fragile'],[1550,140,310],[2065,300,285,'fragile'],[2535,230,270,'fragile'],[3015,355,280,'lift'],[3465,465,1240]],
    [[755,428,245],[1125,280,265],[1520,135,290],[2010,475,255,'spring'],[2410,210,310],[2860,325,275,'slide'],[3360,510,1150]],
    [[765,528,398],[1320,427,385,'lift'],[1900,455,1150]],
    [[762,530,376],[1295,410,296,'fragile'],[1740,272,287,'fragile'],[2210,360,305,'fragile'],[2710,500,1250]],
    [[777,526,423],[1324,430,322,'slide'],[1810,452,310,'lift'],[2280,378,1120]],
    [[800,540,243,'spring'],[1160,279,370],[1720,360,304,'fragile'],[2210,500,1200]],
    [[860,520,320],[1320,436,305,'lift'],[1750,379,326,'slide'],[2230,405,295,'fragile'],[2710,480,1180]],
    [[845,530,290,'fragile'],[1300,425,245,'spring'],[1640,177,313,'fragile'],[2115,300,300,'slide'],[2590,480,1220]]
];
export function vaultCourse(stage:number):ReturnType<typeof course>{
    const r=regionId(stage), id=vaultIndex(stage);
    const layout:Layout=[[0,[560,510,350][r],r===1?710:625],...vaultLayouts[id]];
    const decks=layout.map(([x,y,w,type='floor'],j)=>({x,y,w,type,ox:x,oy:y,timer:0,phase:1.7*j}));
    const last=decks.length-1,d=decks[last],length=d.x+d.w,loot:Loot[]=[];
    const spawns:Spawn[]=vaultFoes[id].map((foe,k)=>({id:foe,deck:last,at:d.x+(k?835:410),elite:!!k,captain:!!k}));
    // The old traversal tests now have their own patrol and final encounter.
    const escort=[17,21,12,26,35,31,41,58,59][id];
    spawns.unshift({id:escort,deck:last,at:d.x+215},{id:vaultFoes[id][0],deck:last,at:d.x+620});
    return {decks,spawns,loot,seals:[],vents:[],length,arena:false,
        checkpoint:d.x+85,checkDeck:last,checkY:d.y,endY:d.y,gate:length-108};
}
const residentTypes=ladder.map(id=>{
    const chief=dungeonBoss(id);
    return Array.from(new Set(roadsFor(id).spawns.filter(m=>m.id!==chief).map(m=>enemyName(m.id))));
});
// Rates and sources come from the same roster that spawns into each map.
const yields=(room:boolean)=>ladder.map(id=>{
    const counts=[0,0,0,0,0];
    const base=roadsFor(id);
    for(const m of (room?roomMap(id,base).map:base).spawns){
        const d=materialDrop(m.id,m.captain?'boss':m.elite?'elite':'mob');
        counts[d.kind]+=d.amount;counts[4]+=d.cores;
    }
    return counts;
});
export const supplies=yields(true),pathSupplies=yields(false);
const sources=ladder.map(id=>{
    const list=roadsFor(id).spawns;
    return range(5).map(k=>list.find(m=>k===4?m.captain:materialDrop(m.id,'mob').kind===k)?.id??dungeonBoss(id));
});
export const sourceEnemy=(id:number,kind:number)=>sources[ladder.indexOf(id)][kind];
export const mobList=(id:number)=>residentTypes[ladder.indexOf(id)];
export const skillTime=(s:Save,i:number,rank:number)=>
    +(cooldown(s.hero,i,rank)*(s.kits[s.hero].includes(7)?.9:1)).toFixed(1);
// For the first visit the portal glows at the start. The other eight lie on upper routes.
export const portals:[number,number,string][]=[
    [0,318,'起点右侧'],[3,53,'第二座高台左侧'],[6,198,'第二处战场的高台右侧'],
    [2,109,'起点右上方的小平台'],[7,110,'旗帜右侧的高台'],[9,109,'第二处战场的左侧高台'],
    [1,197,'起点上方的平台右侧'],[9,110,'旗帜右侧的高台'],[9,109,'第二处战场的右侧高台']
];
export const awakened=(s:Save)=>sigils.some((_,k)=>resonates(s.kits[s.hero],k));
export const echoes=[
    '月弧斩追加一道回声剑气','圣光裁决额外生成护盾','裂地重劈留下余震',
    '晶棱散射增加两枚外侧碎晶','连珠箭的最后一箭穿透并标记','霜冻箭命中后追加冰雨',
    '破阵枪附带近身横扫','龙息同时获得玄甲护盾','银棘乱舞追加两次追击',
    '连锁闪电对最近目标再落一雷','日耀击出第四束圣光','爆裂火球追加一枚余烬'
];
