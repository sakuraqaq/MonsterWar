// Stable save identifiers: roads 0..21 and the nine former side gates 22..30.
// Sorting by unlock level keeps the old world coordinates and inventory intact.
export const districts=[
 [0,1,2,3,22,4,23,5,24,6],
 [7,8,9,10,25,11,26,12,27,13],
 [14,15,16,17,28,18,29,19,30,20,21]
];
export const ladder=([] as number[]).concat(...districts);
export const district=(id:number)=>districts.findIndex(row=>row.includes(id));
export const parentGate=(id:number)=>id<22?id:Math.floor((id-22)/3)*7+(id-22)%3;
export const entryLevel=(id:number)=>Math.min(60,1+2*ladder.indexOf(id));
export const nearest=(lv:number)=>ladder[Math.min(30,lv===60?30:Math.floor((lv-1)/2))];
export const skillLevels=[[1,8,16],[5,15,26],[12,22,36],[20,31,48],[35,45,55],[46,53,60]];
export const baseCD=[4,7,10,15,24,30];
export const skillScale=[.74,.94,1.15,1.48,1.84,2.05];
export const rankLimit=(lv:number,i:number)=>skillLevels[i].filter(v=>v<=lv).length;
export const skillBudget=(lv:number,count=5)=>Math.min(count*3,1+Math.floor((lv-1)/3));
export const armorAt=(lv:number)=>Math.max(0,Math.round((lv-1)*.78));
export const throughput=(pen:number,armor:number)=>{
 const gap=Math.max(0,armor-pen);
 return 1/(1+gap*.087+gap*gap*.004);
};
export const reduction=(ratio:number)=>Math.round((1-ratio)*100);
export const recommended=(lv:number)=>lv<3?'新手试炼':lv<9?'普通武器':lv<18?'魔法武器与防具':lv<31?'魔法全身装':lv<45?'稀有武器与防具':'稀有全身装以上';

// Each encounter uses one authored rule in addition to the monster's own move.
// The first word is the hint displayed on telegraphed attacks.
export const encounters:[string,string][]=[
 ['狼群扑猎','狼王冲刺后震地，跳出落点反击'],
 ['毒针回廊','击倒杂兵会留下毒池，击杀后继续跑动'],
 ['吞影契约','同场护卫存活时首领减伤，先清护卫'],
 ['蛇瞳封印','踏印前树根追踪，点亮符印消除追击'],
 ['双刃断桥','两侧斩波在桥中央相遇，起跳越过'],
 ['幽魂回廊','援军从背后现身，落地后引爆残影'],
 ['铁壁破绽','铁卫格挡正面普攻，绕背或趁蓄力放战技'],
 ['沸晶爆裂','晶泥爆开后留下一圈延迟晶刺'],
 ['折光追击','魅影同时锁定脚下与镜像位置'],
 ['菌毯侵蚀','孢子覆盖地面，跳上高台躲开毒潮'],
 ['晶盾共振','击破符印前怪物获得晶盾，先点亮符印'],
 ['碎岩连拳','重拳从桥头依次推进，逆向跳过震波'],
 ['钻地伏击','钻地三次追踪，最后一次范围更大'],
 ['紫晶震荡','地刺从两侧合拢，起跳越过地刺'],
 ['熔铁拳印','击杀留下熔印，稍后炸出左右火柱'],
 ['锯轮折返','锯轮交替封锁高低位置，跳跃后落地'],
 ['金针三叠','震波按三拍扩散，靠近发射源躲下一拍'],
 ['日蚀祭坛','符印未亮时太阳灼烧高台，等火柱消退'],
 ['犀角践踏','冲锋震裂前方，越过首领躲到背后'],
 ['管风齐鸣','每波援军带来整排冲击，提前上高台'],
 ['狱焰三重奏','扇形火雨与连续脚下追踪交替出现'],
 ['旧巢孵化','巢核半血后孵化毒卵，避开脚下毒爆'],
 ['风铃古根','跨越树梢后古根由外向内收紧'],
 ['悬叶落毒','孢子落点预判移动方向，急停或反向跑'],
 ['流萤重坠','连续砸落三次，最后一次覆盖两侧'],
 ['鸣晶回音','穿过晶壁后，每道声波还会反向回响'],
 ['镜面突刺','中央闪烁后晶刺向两侧扩展'],
 ['浮棱交错','半空飞弹和地面尖刺交错封路'],
 ['熔井喷口','击破焰印后，熔井从左到右分段喷发'],
 ['炉心过载','连续起爆同一位置，等第二次爆炸再靠近'],
 ['赤铁牢笼','锁链封锁两侧，随后引爆中心']
];
// Sustained damage matters once armor greatly exceeds the equipped penetration.
export const recovery=(pen:number,armor:number)=>Math.min(6,Math.max(0,Math.floor((armor-pen-4)/3)));

// Campaign-only encounters. Their level slots remain the same as the original
// campaign, but the Q entrance has a separate arena, opponent and objective.
export const fronts:Partial<Record<number,{map:number;enemy:number;place:string;tip:string}>>={
    14:{map:20,enemy:46,place:'曦光东门',tip:'连续击退三波敌军，城门耐久耗尽前清场'},
    18:{map:6,enemy:66,place:'蛛母巢穴',tip:'从蛛网间隙穿过，躲开追击'},
    19:{map:13,enemy:67,place:'地脉囚牢',tip:'攻击颈锁，跳过合拢的晶刺'},
    21:{map:20,enemy:68,place:'熔冠王庭',tip:'躲开连续火柱，利用地脉护盾反击'}
};
