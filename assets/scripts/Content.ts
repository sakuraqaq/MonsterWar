export const W = 1280, H = 720;
export const art = ['hall', 'wood', 'mine', 'abyss', 'canopy', 'cavern', 'inferno', 'spells','veil0','veil1','veil2','veil3','veil4','veil5','veil6','veil7','veil8', 'tiles', 'ui0', 'ui1', 'ui2', 'foe0', 'foe1', 'foe2', 'foe3', 'foe4', 'foe5', 'foe6', 'foe7', 'rig0', 'rig1', 'rig2'];
export const regions = ['幽影森林', '水晶矿脉', '熔核深渊', '遗落巢穴'];
export const colors = ['#88ffd2', '#c1b1ff', '#ffa36f', '#f2c67e'];
export const titles = [
 '苔痕前哨','林间古道','月下兽径','腐根密室','树冠断桥','噬影回廊','蛛母巢庭',
 '紫晶隘口','悬晶栈道','群星矿井','棱镜祭坛','深井升降台','龙骸封门','地脉之心',
 '焦土哨塔','灼热裂谷','赤铜工坊','余烬兽栏','熔炉天梯','日轮圣殿','熔冠王座','旧巢回响'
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
    job('剑士', '近战 · 均衡', 360, 35, 158, .45, '#ba95ff', ['月弧斩', 0, 3.2, 'cut', '挥出一道穿透剑气'], ['守御反击', 1, 7, 'guard', '震晕近敌，获得护盾']),
    job('圣剑士', '近战 · 守护', 385, 36, 164, .51, '#ffe396', ['圣光裁决', 5, 3.8, 'holy', '召唤圣光，打击并回血'], ['天羽庇护', 6, 8, 'ward', '恢复生命，短暂无敌']),
    job('狂战士', '近战 · 吸血', 365, 44, 167, .57, '#ff7853', ['裂地重劈', 10, 3.5, 'quake', '裂地猛击，震晕近敌'], ['血怒', 11, 8, 'rage', '攻速提升，攻击吸血']),
    job('晶剑士', '近战 · 魔剑', 335, 36, 174, .49, '#b38aff', ['晶棱散射', 15, 3.1, 'crystal', '扇形射出五枚碎晶'], ['星芒剑阵', 16, 7.2, 'storm', '召唤持续追击的剑阵']),
    job('弓箭手', '远程 · 速射', 278, 28, 530, .56, '#b5f4a4', ['连珠箭', 20, 3.1, 'volley', '向目标快速连射五箭'], ['疾风步', 21, 7, 'wind', '加速移动并提升攻速']),
    job('寒冰射手', '远程 · 控制', 288, 36, 545, .64, '#87e6ff', ['霜冻箭', 25, 3.4, 'ice', '冰箭穿透并冻结敌人'], ['凛冬风暴', 26, 7, 'blizzard', '降下持续减速的冰雨']),
    job('长枪兵', '近战 · 突刺', 340, 38, 203, .5, '#c9afff', ['破阵枪', 30, 3.1, 'pierce', '贯穿前方的敌人'], ['回旋枪舞', 31, 6.2, 'spin', '连续横扫身边敌人']),
    job('碎晶龙骑士', '近战 · 重甲', 422, 42, 177, .6, '#ffb16b', ['龙息', 35, 3.7, 'breath', '扇形喷出灼热龙焰'], ['玄甲冲击', 36, 7, 'guard', '爆发重击并获得护盾']),
    job('银棘枪姬', '近战 · 连击', 315, 32, 199, .39, '#f7dbff', ['银棘乱舞', 40, 3.4, 'flurry', '锁定敌人连续刺击'], ['流星贯日', 41, 6, 'lance', '蓄力长枪横贯战场']),
    job('魔法师', '远程 · 奥术', 265, 40, 477, .57, '#cfa1ff', ['连锁闪电', 45, 3.5, 'bolt', '落雷打击多个目标'], ['奥术结界', 46, 7, 'nova', '冲击全场并吸收伤害']),
    job('圣光神官', '远程 · 治疗', 296, 33, 463, .5, '#ffe9a4', ['日耀', 50, 3.4, 'holy', '降下圣光并恢复生命'], ['祈愿之翼', 51, 7.5, 'heal', '大幅治疗并召唤圣盾']),
    job('火焰女巫', '远程 · 爆发', 255, 42, 490, .56, '#ff8378', ['爆裂火球', 55, 3.1, 'fire', '火球爆炸并点燃目标'], ['陨火天降', 56, 7, 'meteor', '陨石轰炸整片区域'])
];
// Additional techniques in key order. The final field describes the actual combat effect.
export const techniques: Skill[][] = [
 [['挑空斩',2,4,'lift','挑飞近敌，可接空中普攻'],['掠影步',3,6,'blink','闪身穿过近敌，留下回斩'],['千刃圆舞',4,12,'waltz','沿身侧交替斩击七次']],
 [['圣盾投掷',7,4,'disc','光盾飞出折返，两段贯穿'],['净罪环',8,7,'cleanse','净化减速，震退并治疗'],['天穹审判',9,14,'judge','三重圣柱，终击附加失血伤害']],
 [['血镰',12,4,'scythe','拉近敌人，挥镰吸血'],['断头台',13,7,'execute','斩杀残血目标，击杀刷新'],['赤狱崩裂',14,12,'rupture','引爆五段向前延伸的地火']],
 [['镜刃',17,4,'mirror','穿透晶刃并在原地留下碎晶'],['棱光牢笼',18,7,'prison','向中心聚怪并冻结'],['辰星坠落',19,13,'starfall','晶刺从四方向目标汇聚']],
 [['后跃射',22,4,'retreat','后跳拉开距离，连射三箭'],['猎人印记',23,6,'mark','标记目标，四秒内增伤'],['暴雨箭幕',24,12,'hail','向目标区域倾泻十二支箭']],
 [['裂冰矢',27,4,'shatter','命中冻结的敌人追加冰爆'],['镜湖',28,8,'lake','脚下生成持续冻结的冰阵'],['极光贯穿',29,13,'aurora','贯穿前方并引发连锁冰刺']],
 [['登龙枪',32,4,'vault','腾空挑枪，刷新一次跳跃'],['缚阵',33,6,'hook','将前方敌人钩回并定身'],['百骑破军',34,12,'cavalry','六道枪芒逐次贯穿前方']],
 [['碎甲重踏',37,5,'break','震地并让周围目标易伤'],['鳞返',38,8,'reflect','格挡来袭弹体并反射'],['炎龙俯冲',39,13,'dragon','突进并在落点引发龙炎']],
 [['穿花',42,4,'petal','闪身突刺，命中恢复生命'],['飞燕回锋',43,6,'swallow','挑起近敌后再向下刺击'],['星河乱舞',44,12,'galaxy','光枪追刺，最后一击贯穿']],
 [['引力井',47,5,'well','持续吸引并灼伤周围敌人'],['相位迁移',48,6,'phase','瞬移并在两端引爆奥术'],['雷暴核心',49,13,'tempest','连续追踪雷击，击中则眩晕']],
 [['晨星',52,4,'dawn','圣弹穿透，命中恢复生命'],['赐福',53,8,'bless','加速普攻并持续恢复生命'],['圣域',54,14,'sanctuary','圣环脉冲，造成伤害并叠盾']],
 [['余火',57,4,'cinder','放出三枚点燃敌人的火种'],['引燃',58,6,'ignite','引爆燃烧状态，追加爆伤'],['不死鸟',59,13,'phoenix','火翼横扫，击中燃烧目标回血']]
];
heroes.forEach((h,i)=>h.skills.push(...techniques[i]));
export const keysPC=['Q','E','R','T','Y'];
export const stageCode=(i:number)=>i===21?'EX':(1+Math.floor(i/7))+'-'+(1+i%7);
export const regionId=(i:number)=>Math.floor(i/7);
export const isArena=(i:number)=>i%7===6||i===21;
export const isPath=(i:number)=>i<21&&(i%7===1||i%7===4);
export const routeType=(i:number)=>isArena(i)?'首领':isPath(i)?'穿越':'歼灭';
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const clamp = (n: number, l: number, r: number) => Math.max(l, Math.min(r, n));
export function fresh() {
    return { hero: 0, stage: 0, unlocked: 0, gold: 0, skills:range(12).map(()=>[1,1,0,0,0]), stars: range(titles.length).map(() => 0), xp: range(12).map(() => 0), rank: range(12).map(() => 0), auto: false, sound: true, musicOn: true, effectsOn: true, voicesOn: true };
}
export type Save = ReturnType<typeof fresh>;
export const needed = (lv: number) => 60 + lv * 24;
export function stats(save: Save, id = save.hero) {
    const h = heroes[id], rank = save.rank[id];
    let xp = save.xp[id], lv = 1;
    while (lv < 30 && xp >= needed(lv))
        xp -= needed(lv++);
    return { lv, xp, hp: Math.round(h.hp * (1 + .075 * (lv - 1) + .045 * rank)), atk: Math.round(h.atk * (1 + .09 * (lv - 1) + .085 * rank)), cost: 60 + 45 * rank, rank };
}
export function points(save:Save){
 return Math.max(0,Math.min(15,2+stats(save).lv)-save.skills[save.hero].reduce((a,b)=>a+b,0))
}
export const cooldown=(h:number,i:number,rank:number)=>+(heroes[h].skills[i][2]*(1-.12*Math.max(0,rank-1))).toFixed(1);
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
};
type Layout = [
    number,
    number,
    number,
    string?
][];
// Hand-built routes. Side paths above the main route hold one of three star shards.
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
export function course(stage: number, practice=0) {
    const waves=practice?[[practice]]:patrols[stage];
    const seals:{start:number,end:number,room:number,clear:boolean}[]=[];
    if(waves){
        const decks:Deck[]=[],spawns:{id:number,at:number,deck:number}[]=[],loot:Loot[]=[];
        let start=0;
        const add=(x:number,y:number,w:number,type:string)=>decks.push({x,y,w,ox:x,oy:y,type,timer:0,phase:x/512});
        const layout=[[0,35,-20,0],[0,-45,25,-30],[0,20,55,-15],[0,-64,-16,25]][stage%4];
        waves.forEach((row,i)=>{
            const w=practice?W:1110+((stage*3+i*2)%5)*78, y=practice?498:502+layout[i];
            const deck=decks.length;
            add(start,y,w,'floor');
            seals.push({start,end:start+w,room:deck,clear:false});
            row.forEach((id,k)=>spawns.push({id,at:start+(practice?755:520+(w-670)*k/Math.max(1,row.length-1)),deck}));
            if(!practice){
                const offset=(stage*2+i)%4;
                const x=start+w*(offset%2?.32:.64),ay=y-139-offset*12;
                add(x-120,ay,240,'ledge');
                if(offset===2||offset===3)add(start+w*(offset===2?.23:.71)-98,y-122,196,'ledge');
                loot.push({x,y:ay-56,type:i<3?'star':'potion',got:false});
                for(let j=0;j<5;j++)loot.push({x:start+245+j*51,y:y-43-32*Math.sin(j*.785),type:'coin',got:false});
            }
            start+=w;
        });
        const cp=decks[seals[Math.floor(waves.length/2)].room],last=decks[seals[seals.length-1].room];
        return {decks,spawns,loot,vents:[] as number[],length:start,checkpoint:cp.x+80,checkY:cp.y,endY:last.y,gate:start-96,arena:!!practice,seals};
    }
    const track=regionId(stage)*3+(stage%7===4?1:0);
    const arena = isArena(stage), raw: Layout = arena ? [[0, 498, W]] : routes[track];
    const decks: Deck[] = raw.map(([x, y, w, type = 'floor'], i) => ({ x, y, w, type, ox: x, oy: y, timer: 0, phase: i * 1.7 }));
    const loot: Loot[] = [], spawns: {
        id: number;
        at: number;
        deck: number;
    }[] = [], vents: number[] = [];
    const ground = decks.filter(d => d.type !== 'ledge'), end = ground[ground.length - 1], length = end.x + end.w;
    const cp = ground.filter(d => d.type === 'floor' && d.w >= 550).sort((a, b) => Math.abs(a.x - length * .5) - Math.abs(b.x - length * .5))[0];
    const checkpoint = arena ? 0 : cp.x + 85;
    if (arena)
        spawns.push({ id: 66 + regionId(stage), at: 839, deck: 0 });
    else {
        const upper = decks.filter(d => d.type === 'ledge');
        [upper[0], upper[Math.floor(upper.length / 2)], upper[upper.length - 1]].forEach(d => loot.push({ x: d.x + d.w / 2, y: d.y - 55, type: 'star', got: false }));
        ground.forEach((d, i) => {
            const ids = groups[track][i] || [];
            ids.forEach((id, k) => spawns.push({ id, deck: i, at: d.x + (i ? d.w * (.37 + .45 * (k + 1) / ids.length) : 475 + 218 * k) - (d === end ? 115 : 0) }));
            if (i < ground.length - 1) {
                const next = ground[i + 1];
                for (let n = 0; n < 5; n++) {
                    const t = n / 4;
                    loot.push({ x: d.x + d.w - 78 + (next.x - d.x - d.w + 156) * t, y: d.y + (next.y - d.y) * t - 72 - 94 * Math.sin(t * Math.PI), type: 'coin', got: false });
                }
            }
            if (d.type === 'floor' && d.w > 480)
                for (let k = 0; k < 4; k++)
                    loot.push({ x: d.x + (i ? 190 : 254) + 49 * k, y: d.y - 57, type: 'coin', got: false });
            if (track >= 6 && i % 2 === 1)
                vents.push(d.x - 68);
        });
        for (const d of upper)
            if (!loot.some(l => l.type === 'star' && l.x === d.x + d.w / 2))
                loot.push({ x: d.x + d.w / 2, y: d.y - 45, type: 'potion', got: false });
    }
    return { decks, spawns, loot, vents, length, checkpoint, checkY: cp.y, endY: end.y, gate: length - 118, arena,seals };
}
