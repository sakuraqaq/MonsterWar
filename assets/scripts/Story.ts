import type {Battle} from './Battle';
import {Save,progress,needed,dungeonBoss,enemyName} from './Content';
import {entryLevel} from './Dungeons';
import {maxLevel} from './Gear';

type Goal = 'clear' | 'cache' | 'hunt' | 'seal';
export const acts=['林中失踪者','水晶里的声音','重铸归钟','第七声归钟'];
// Dungeon IDs are shared by both combat modes. A side gate has its own ID.
const script:[number,number,string,Goal,string,string][]=[
    [0,0,'无人敲响的钟','clear',
     '天还没亮，营地的归钟就响了六声。可钟舌昨晚就被偷走了。守夜人看见狼人叼着它跑进了前哨。把它夺回来！',
     '狼人的行囊里有六枚巡夜徽章。背面的血还没干。'],
    [2,5,'月下的第七人','cache',
     '这六个兵都是我带出来的。那晚我亲眼看见他们出门，队尾还有个提灯的孩子。找找他们留下的哨册。',
     '哨册末页多了一行小字。第七人，见习信使阿遥。'],
    [22,4,'树梢上的信','clear',
     '有封没写地址的信，挂在风铃古树的最高处。树人不许任何人靠近。你听，铃声像不像有人在喊姐姐？',
     '信里画了六个笼子，落款是一只歪歪扭扭的小鹿。'],
    [4,0,'向东的脚印','clear',
     '这只小鹿……阿遥是我妹妹。我让她留在营地，她还是跟去了。断桥上的脚印只到一半，替我去对岸看看。',
     '桥下系着一条红围巾，打的是巡夜队求援用的绳结。'],
    [5,2,'黑暗中的点名','hunt',
     '隔着石墙，我听见六个人依次报到。每响一声，暗影军团就往墙里钉一枚铁楔。冲开包围，我来拔楔子。',
     '石墙后只剩六道影子。铁楔上都刻着黑铁巢庭的印记。'],
    [6,1,'铁卫的心跳','clear',
     '铁甲卫胸前那块铜，是我给营地打的钟舌。听准两次重击之间的空隙，把它从那身铁皮里解下来。',
     '钟舌里传来阿遥的低语。“姐姐，他们把人运进矿山了。”'],

    [7,3,'矿脉在说话','clear',
     '把钟舌贴在耳边。水晶会记住附近的声音，隘口的晶泥兽吞下了押送队伍经过的那段路。',
     '晶泥散尽，地上显出两行车辙。一行通往矿井，一行原地消失。'],
    [9,4,'六盏矿灯','cache',
     '矿车有去无回，灯油却每天都有人领。把矿井的领用簿带回来，我想看看是谁还在替他们点灯。',
     '六盏灯用的是同一个签名。阿遥还活着。'],
    [10,3,'把影子还给人','seal',
     '棱镜把人的声音和影子分开了。点亮祭坛的符印，别让护卫碰到那些影子。它们还记得主人。',
     '六道影子同时抬手，指向一架早已停转的升降台。'],
    [11,5,'第七层','clear',
     '升降台只有六个刻度。我把耳朵贴上去时，底下有人用刀柄敲了七下。让守护者把路让开。',
     '轿厢沉入第七层。门背面是阿遥刻下的三个字。“别敲钟。”'],
    [12,2,'龙骨间的呼救','hunt',
     '有人拿巡夜队的声音诱我们开门。听口令，先清掉地龙身边的伏兵。真正的巡夜队员会等你问第二遍。',
     '第二遍口令响起，六人走出石门。“信使去了矿心，快！”'],
    [13,0,'一封迟到的家书','clear',
     '她把信封在紫晶魔兽的心口。我能认出她的字。替我把信取出来，这一次我想自己读。',
     '“姐，巢核借钟声吃掉人的名字。我把自己的换给了它。”'],

    [14,1,'不肯熄灭的火','clear',
     '有个法子。铸一口只认自己人声音的钟。哨塔的山魈守着一炉百年没灭的炭，我需要一捧火种。',
     '炭火遇见旧钟舌，火星竟排成一只奔跑的小鹿。'],
    [16,1,'缺角的铜模','cache',
     '工坊的旧铜模还在，缺角正好能嵌进那六枚徽章。替我把模子找回来。我要让每一声都叫得出名字。',
     '铜模的内壁还有第七处凹槽，恰好能放下一枚信使印。'],
    [28,4,'井底的鹿印','clear',
     '信使把印章藏在最烫的地方。她知道魔物怕火。穿过灰烬熔井，取回那枚小鹿印，别烫着手。',
     '小鹿印嵌入铜模，一口新钟在炉火里慢慢成形。'],
    [18,5,'扛钟上天梯','clear',
     '六个人都救出来了，谁也说不出她叫什么。他们坚持要一起扛钟。天梯上的翠甲斧犀就交给你了。',
     '六人抬着钟登上最后一级台阶。圣殿里传来一阵刺耳的琴声。'],
    [19,3,'让圣殿安静','hunt',
     '管风琴在替巢核唱歌。每多唱一节，就会有人忘记自己为何而来。拆散它的合唱队，让新钟的声音传过去。',
     '琴声停了。六个巡夜人第一次齐声喊出了阿遥的名字。'],
    [20,2,'六声之后','clear',
     '每敲一次钟，狱獒就会扑向敲钟的人。挡住它，给六个巡夜人一点时间。第七声，留给蕾娜。',
     '第六声落下，王座裂开。旧巢深处有人轻轻拉住了钟绳。'],

    [21,0,'轮到你回家了','clear',
     '我一直记着她临走前说的话。她说，等大家都到齐，姐姐就敲最后一下。帮我打碎巢核，我来敲钟。',
     '第七声里，阿遥推开营地的门。“姐，你又把粥煮糊了。”']
];

const thresholds=[0,0];
for(let lv=1;lv<maxLevel;lv++)thresholds[lv+1]=thresholds[lv]+needed(lv);
export const chapters=script.map(([id,actor,title,goal,intro,after],index)=>{
    const level=entryLevel(id),next=script[index+1];
    const end=next?entryLevel(next[0])-1:maxLevel;
    // A normal first clear contributes about 1.3 levels. Cover the rest even
    // on a short route, an already explored vault, or a low-XP victory.
    const reward=next?Math.max(needed(level),thresholds[end+1]-thresholds[level]-Math.round(needed(level)*1.3)):needed(maxLevel)*3;
    return {index,id,actor,title,goal,intro,after,level,end,reward,act:Math.floor(index/6)};
});
export type Chapter=typeof chapters[number];
export const chapterNumber=(q:Chapter)=>String(q.index+1).padStart(2,'0');
export const levelSpan=(q:Chapter)=>'Lv. '+q.level+(q.end===q.level?'':' – '+q.end);
export const rewardText=(q:Chapter)=>'经验  '+(q.end===maxLevel?'+':'≥ ')+q.reward;
const clues=['巡夜哨册','领用簿','旧铜模'];

// The level itself identifies the active chapter, including for pre-story saves.
// Only the last quest has no following level to mark its completion.
export function currentChapter(s:Save){
    const lv=progress(s).lv;
    if(lv===maxLevel&&s.story[s.hero].ending)return undefined;
    return chapters.find(q=>lv<=q.end);
}
export const goalCount=(q:Chapter,platform:boolean)=>q.goal==='cache'?(platform?10:1):platform?8:24;
export function mission(q:Chapter,platform:boolean){
    if(q.goal==='cache'&&!platform)return '在物资库找回'+clues[q.act]+'并通关';
    if(q.goal==='hunt'||q.goal==='cache')return '击败 '+goalCount(q,platform)+' 名敌人并通关';
    if(q.goal==='seal')return (platform?'点亮沿途全部符印':'踩亮首领房金色符印')+'并通关';
    return '击败'+enemyName(dungeonBoss(q.id))+'并通关';
}
export function isTarget(q:Chapter|undefined,b:Battle):q is Chapter{
    return !!q&&!b.epic&&!b.training&&b.dungeon===q.id;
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
    if(q.goal==='clear')return n?'':'击败'+enemyName(dungeonBoss(q.id));
    const need=goalCount(q,!b.chambers);
    if(n>=need)return '';
    return q.goal==='cache'&&b.chambers?'清理物资库  0 / 1':'击败敌人  '+n+' / '+need;
}
export function battleHint(q:Chapter,b:Battle){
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
export type StoryReport={chapter:Chapter;bonus:number;missing:string};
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
        report={chapter:q,bonus,missing};
    }
    // Store surplus separately so a farming run never skips a chapter.
    const limit=boundary<maxLevel?thresholds[boundary+1]-1:Infinity;
    s.xp[j]=Math.min(earned,limit);
    record.held=earned-s.xp[j];
    return report;
}
