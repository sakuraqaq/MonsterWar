import type {Battle} from './Battle';
import {Save,progress,needed,dungeonName,dungeonBoss,enemyName} from './Content';
import {entryLevel,fronts} from './Dungeons';
import {branches,baseJobs} from './World';
import {maxLevel,codeFor,quality,enhancement,promoted,receive,itemName} from './Gear';

type Goal = 'clear' | 'cache' | 'hunt' | 'seal';
export const saga='曦光不灭',honor='曦光守护者';
export const acts=['转生与兽潮','矿火淬刃','熔岩围城','三王决战'];
const script:[number,number,string,Goal,string,string][]=[
    [0,0,'死后第一夜','clear',
     '醒醒，听得见吗？这里是曦光镇。你从转生阵里摔下来，差点把我家的面包摊砸了。等等……狼人冲进前哨了！',
     '“别关东门！外头还有人。给我一把趁手的家伙！”'],
    [2,5,'最后一辆车','cache',
     '你救回了半条街的人。还有一车孩子没回来。去月下兽径找车队的路标，我带人接应。只要我还站着，东门就开着。',
     '最后一辆马车冲过城门。车底垂下一根绷紧的紫丝。'],
    [22,4,'牵狼的线','clear',
     '看，狼脖子上也有这种丝。昨晚我割断一根，那头狼就掉头往林子里逃。丝线都连着风铃古树，树上的东西归你了。',
     '蛛丝断开，树人松开了手。树皮下烙着一顶燃烧的王冠。'],
    [4,2,'桥上还有人','clear',
     '猎人要烧桥挡住兽潮，偏偏铜锤还押着一车铁胚在桥对面。你去拦住骨刀魔，我撑住绞盘。别忘了，你答应过不落下一个人。',
     '“救命之恩先欠着。等回了镇，第一把新武器给你打！”'],
    [5,5,'林中军旗','hunt',
     '兽群往南跑，穿黑甲的却往北走。有人趁我们救人，运了一整窝蛛卵进回廊。跟我截断车队，看看是谁在给蛛母喂食。',
     '军旗上的火冠和树皮上的烙印一模一样。熔岩军团来了。'],
    [6,1,'折刃','clear',
     '蛛母缩回了地底。堵在巢口的铁甲卫，穿的正是熔岩军团的黑钢。别跟盾牌硬碰，等它举拳，绕到身后去！',
     '“刃口崩了？铁卫那面盾都让你劈开了！走，去矿里取晶。”'],

    [7,1,'断刃入矿','clear',
     '普通钢铁砍不穿魔王的铠甲。紫晶能把热量导出去，熔岩也烧不坏它。先替我清掉隘口的晶泥兽，让第一车矿石运回来。',
     '矿车里滚出一截烧红的锁链。断口还在渗着紫色的血。'],
    [9,1,'第一炉紫晶','cache',
     '还记得桥上那车铁吗？炉子已经热了。帮我从物资库取回紫晶母矿，我把这车铁里最好的那一块锻给你。',
     '“试试手感。紫晶入刃，连黑钢都能切开了。”'],
    [10,3,'星盘转职','seal',
     '你问怎样才能挡住一支军队？先选好自己要走的路。完成转职试炼，再点亮棱镜祭坛。让这把新武器认得你的力量。',
     '星盘映出了地底的火光。数万支火把正朝曦光镇移动。'],
    [11,4,'脚下的军队','clear',
     '我把耳朵贴在矿轨上听了一夜。每隔十息，地下就传来一阵脚步声。搭升降台下去看看，千万别让他们摸到镇子的地基。',
     '脚下是一条行军隧道。尽头的铁门上，刻着东门的门徽。'],
    [12,2,'撑住矿顶','hunt',
     '岩层快塌了！地龙一直拿背顶着洞口，给矿工留路。清掉冲进来的魔物，我把最后一批伤员抬上去。',
     '矿工拉住我。“别杀地脉之主。替我们撑住整座山的，是它。”'],
    [13,3,'锁在山下的王','clear',
     '熔冠君王用三道火锁驱使地脉之主凿穿山腹。替我打倒看守锁链的紫晶魔兽！只要拿到锁芯，就有办法救它。',
     '锁芯刚到手，东门的求援焰就升起来了。“全军回防！”'],

    [14,5,'东门不能关','clear',
     '主力从地道杀出来了！还有两百多人挤在门外。我要把他们全接进来。你守东门，挡住三波冲锋，别让攻城槌砸穿门板！',
     '最后一个孩子跨过门槛。墙头传来一片欢呼。“全进来了！”'],
    [16,1,'把炮口转过来','cache',
     '城墙挨不住下一轮炮击。赤铜工坊里还有一门旧炮，缺了引火栓。替我从军团的物资库抢回来，我要用它轰开旧水闸。',
     '一炮轰穿闸门。被截断十年的河水，冲进了镇外的引水渠。'],
    [28,5,'让河水进来','clear',
     '水还差最后一段！熔井里的釉火鹤守着泄洪口。你去打通它，我带人把军团引到干河床上。听见我的号角，就放水！',
     '白汽漫过战场，熔岩凝成了黑石。城守住了。该我们出击了。'],

    [18,2,'蛛母伏诛','clear',
     '魔王撤了，蛛母却在森林里织第二张网。沿着紫丝杀回去，别让它再驱使一头狼。它的獠牙能咬断火锁，记得带回来。',
     '“蛛母死了，狼群也散了。快，把那对獠牙交给瑟琳！”'],
    [19,3,'斩锁不斩王','clear',
     '我把蛛牙嵌进了锁芯。瞄准地脉之主身上的三道火锁，别伤它的心脏。它能听懂我们说话。你试着叫它一声。',
     '巨兽低下头。“人类，坐稳了。我带你去找那个给我上锁的人。”'],
    [20,5,'踏破王座','clear',
     '地脉之主顶开了熔岩城门。三首狱獒守在王座前，身后连着给魔王供火的地炉。你去斩断火源，我守住你的退路。',
     '地炉熄灭，王座缓缓沉入岩浆。熔冠君王拔出了战斧。'],
    [21,0,'这次一起回家','clear',
     '转生阵又亮了！魔王要烧掉全镇，换你一个人回到前世。你在火场里没能走出那扇门……这次，我们都在门口等你。',
     '熔冠君王倒下了。东门还开着。“欢迎回家。”']
];

// The player's line stays visible while choosing a challenge and on review.
const replies=[
    '我明明死在那场大火里了。这双手……是谁的？',
    '我去推车。你替我把门撑住。',
    '先割线。它们跑得比咱们还急，准是在逃命。',
    '上辈子那扇门，我差一步没赶上。今天我来拉。',
    '蛛母在前面赶兽群，军团就能从背后偷袭。',
    '盾留给我。等它举拳，你们就冲过去。',
    '铜锤，矿井这么深，哪儿来的铁水？',
    '多打一把吧。守门那个小兵，刀比我的还钝。',
    '上一次，我只能护住身后一个人。我要守住整座镇。',
    '别点火把。往下看……底下已经亮得像白天了。',
    '先走！我跟它一起撑。',
    '我会回来给你解开。活着等我。',
    '先放人进来！谁也不许落闸！',
    '炮口往左三尺。水闸后头，就是旧河床。',
    '珂拉，等你过了桥，我才会放水。',
    '撤掉火把。我听得见它在网上爬。',
    '地脉之主，看着我。我答应过要回来。',
    '这一回换你开路了，老伙计。',
    '我已经到家了。'
];
export const homecoming='那天你问我，城门还要开多久。现在我可以答你了。只要还有一个人没回家，这扇门就开着。';
export const homeReply='那我去换岗。明天早上，记得叫我吃饭。';
const thresholds=[0,0];
for(let lv=1;lv<maxLevel;lv++)thresholds[lv+1]=thresholds[lv]+needed(lv);
export const chapters=script.map(([id,actor,title,goal,intro,after],index)=>{
    const level=entryLevel(id),next=script[index+1];
    const end=next?entryLevel(next[0])-1:maxLevel;
    // A normal first clear contributes about 1.3 levels. Cover the rest even
    // on a short route, an already explored vault, or a low-XP victory.
    const reward=next?Math.max(needed(level),thresholds[end+1]-thresholds[level]-Math.round(needed(level)*1.3)):needed(maxLevel)*3;
    return {index,id,actor,title,goal,intro,after,reply:replies[index],level,end,reward,act:index<6?0:index<12?1:index<15?2:3,front:fronts[id],place:fronts[id]?.place??dungeonName(id)};
});
export type Chapter=typeof chapters[number];
export const chapterNumber=(q:Chapter)=>String(q.index+1).padStart(2,'0');
export const levelSpan=(q:Chapter)=>'Lv. '+q.level+(q.end===q.level?'':' – '+q.end);
export const rewardText=(q:Chapter)=>'经验  '+(q.end===maxLevel?'+':'≥ ')+q.reward;
const clues=['车队路标','紫晶母矿','引火栓'];

// The level itself identifies the active chapter, including for pre-story saves.
// Only the last quest has no following level to mark its completion.
export function currentChapter(s:Save){
    const lv=progress(s).lv;
    if(lv===maxLevel&&s.story[s.hero].ending)return undefined;
    return chapters.find(q=>lv<=q.end);
}
export const goalCount=(q:Chapter,platform:boolean)=>q.goal==='cache'?(platform?10:1):platform?8:24;
export function mission(q:Chapter,platform:boolean){
    if(q.front)return q.id===14?'守住东门，击退三波敌军':q.id===19?'破除三道火锁，降服地脉之主':'击杀'+enemyName(q.front.enemy);
    if(q.goal==='cache'&&!platform)return '在物资库找回'+clues[q.act]+'并通关';
    if(q.goal==='hunt'||q.goal==='cache')return '击败 '+goalCount(q,platform)+' 名敌人并通关';
    if(q.goal==='seal')return (platform?'点亮沿途全部符印':'踩亮首领房金色符印')+'并通关';
    return '击败'+enemyName(dungeonBoss(q.id))+'并通关';
}
export function isTarget(q:Chapter|undefined,b:Battle):q is Chapter{
    return !!q&&!b.epic&&!b.training&&b.dungeon===q.id&&b.front===q.front&&!needsTrial(b.save,q);
}
function doneCount(q:Chapter,b:Battle){
    if(q.goal==='cache'&&b.chambers)return b.branchClears;
    if(q.goal==='seal')return Number(b.chambers?b.roomSeal:b.map.seals.every(a=>!a.rune||a.rune.got));
    if(q.goal==='clear')return Number(b.captain?.hp===0);
    return b.kills;
}
export function remainingGoal(q:Chapter,b:Battle){
    const n=doneCount(q,b);
    if(q.goal==='seal')return n?'':b.chambers?'踩亮首领房金色符印':'点亮沿途全部符印';
    if(q.goal==='clear')return n?'':mission(q,!b.chambers).replace('并通关','');
    const need=goalCount(q,!b.chambers);
    if(n>=need)return '';
    return q.goal==='cache'&&b.chambers?'清理物资库  0 / 1':'击败敌人  '+n+' / '+need;
}
export function battleHint(q:Chapter,b:Battle){
    if(b.binding)return '已破除 '+b.brokenLocks+' / 3 道火锁';
    if(b.siege)return '第 '+b.wave+' / 3 波   ·   城门耐久 '+b.gateLife+'%';
    const todo=remainingGoal(q,b);
    if(todo)return todo+'   ·   通关';
    if(b.finished===1)return '任务达成';
    if(q.goal==='cache')return '已找到'+clues[q.act]+'   ·   完成通关';
    return '目标达成，继续通关';
}
// Enter and the gold door sign both guide a search party into the same branch.
export function searchDoor(q:Chapter|undefined,b:Battle){
    if(!isTarget(q,b)||q.goal!=='cache'||!b.chambers||b.branchClears)return;
    return b.chamber?.doors.find(d=>b.chambers!.cells[d.to].side)?.to;
}
export function needsTrial(s:Save,q:Chapter|undefined){
    return q?.goal==='seal'&&baseJobs.includes(s.hero)&&!branches(s.hero).some(id=>s.trials[id]===3);
}
// The forge guarantees a minimum upgrade. Never replace a player's existing
// equipment or lower any previously earned enhancement.
export function forgeGift(s:Save,slot:number,rank=3){
    const g=s.gear,row=g.worn[s.hero],worn=row[slot],grade=promoted(s)?2:1;
    const id=worn>=0&&quality(worn)>=grade?worn:codeFor(s.hero,slot,grade);
    if(!g.stock.includes(id))receive(g,id);
    g.enhanced[id]=Math.max(rank,enhancement(g,id));
    if(worn<0)row[slot]=id;
    return itemName(id)+' +'+g.enhanced[id]+(row[slot]===id?'   ·   已穿戴':'   ·   按 U 换装');
}
export type StoryReport={chapter:Chapter;bonus:number;missing:string;gift:string};
export function settleExperience(s:Save,b:Battle):StoryReport|undefined{
    const j=s.hero,record=s.story[j],q=currentChapter(s);
    let boundary=q?.end??maxLevel;
    let earned=s.xp[j]+b.xp+record.held;
    let report:StoryReport|undefined;
    if(b.finished===1&&isTarget(q,b)){
        const missing=remainingGoal(q,b);
        const next=chapters[q.index+1];
        const bonus=missing?0:Math.max(q.reward,next?thresholds[next.level]-earned:0);
        if(!missing){
            earned+=bonus;
            boundary=next?.end??maxLevel;
            if(!next)record.ending=true;
        }
        const gift=bonus&&(q.id===9||q.id===13||q.id===16)?forgeGift(s,q.id===13?1:6,q.id===16?5:3):'';
        report={chapter:q,bonus,missing,gift};
    }
    // Store surplus separately so a farming run never skips a chapter.
    const limit=boundary<maxLevel?thresholds[boundary+1]-1:Infinity;
    s.xp[j]=Math.min(earned,limit);
    record.held=earned-s.xp[j];
    return report;
}

// Story paintings in chapter order, with a final homecoming panel.
export const chapterArt:[string,number,number,number][]=[
    ["frontier25",1,3,3],
    ["frontier24",1,3,3],
    ["frontier24",2,3,3],
    ["frontier25",3,3,3],
    ["frontier24",4,3,3],
    ["frontier25",5,3,3],
    ["frontier24",6,3,3],
    ["frontier23",1,3,3],
    ["frontier24",8,3,3],
    ["frontier14",1,2,3],
    ["frontier14",3,2,3],
    ["frontier25",6,3,3],
    ["dawn2",0,2,2],
    ["dawn2",1,2,2],
    ["dawn2",2,2,2],
    ["dawn2",3,2,2],
    ["dawn3",0,2,2],
    ["dawn3",1,2,2],
    ["dawn3",2,2,2],
    ["dawn3",3,2,2]
];
