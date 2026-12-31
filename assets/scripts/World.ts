import {codeFor,receive,basics,advanced} from './Gear';
import {Save,canDoubleJump,clamp,regions,titles,range,regionId,stats} from './Content';
import {heroScale,strideLength} from './Tracks';

// Distances are in stage coordinates. The road has a continuous depth lane,
// independent of the vertical jump axis used by dungeon combat.
export const townWidth=2160, roadWidth=3380, roadEnd=townWidth+roadWidth*3;
export const homeX=1070;
export const areaAt=(x:number)=>Math.floor((x-townWidth)/roadWidth);
export const areaName=(x:number)=>x<townWidth?'曦光营地':x>roadEnd-515?regions[3]:regions[areaAt(x)];
export const roadLimit=(_s:Save)=>roadEnd-95;
export type Place={x:number;y:number;name:string;action:string;actor:number;stage:number};
export const shops:Place[]=[
    [212,'冒险公会','roster',0],[553,'锻造工坊','forge',1],[810,'战技导师','book',2],
    [1208,'转职导师','jobs',3],[1487,'遗物商会','relic',4],[1780,'训练场','practice',5],
    [2033,'东门','guide',-1]
].map(([x,name,action,actor])=>({x:+x,y:523,name:String(name),action:String(action),actor:+actor,stage:-1}));
// Sprite bounds, height in the street and conversational text. No playable rigs here.
export const residents:[string,number,number,number,number,number,string][]=[
    ['蕾娜',151,0,274,486,145,'新来的冒险者？在这里登记出战职业吧。'],
    ['铜锤',591,12,354,471,132,'带上材料和金币，我来替你强化装备。'],
    ['鹤川',1150,0,250,486,162,'出招快慢要看时机。来，试试新招。'],
    ['瑟琳',127,502,306,509,155,'等你到了十八级，星盘会指引新的道路。'],
    ['米洛',562,500,336,511,138,'带回来的遗物里，有两枚能互相呼应吗？'],
    ['珂拉',1128,500,272,511,158,'挑个对手吧。今天想练走位还是连招？']
];
const offsets=[
    [352,790,1162,1630,2100,2536,3024],
    [347,812,1260,1723,2145,2548,3025],
    [240,620,982,1360,1740,2130,2546]
];
export const gates:Place[]=titles.map((name,i)=>{
    const r=regionId(i),j=i%7;
    const x=i===21?roadEnd-275:townWidth+roadWidth*r+offsets[r][j];
    const y=i===21?548:[534,519,582,533,515,583,542][j];
    return {x,y,name,action:'gate',actor:-1,stage:i};
});
export const places=shops.concat(gates);
export const unlockedJob=(s:Save,id:number)=>baseJobs.includes(id)||s.trials[id]===3;
export const baseJobs=basics;
export const jobOrder=[...baseJobs,...advanced];
export const roots=[0,0,0,0,4,4,6,6,6,9,9,9];
export const branches=(id:number)=>jobOrder.filter(k=>roots[k]===roots[id]&&k!==roots[id]);
export const trials:Record<number,[number,string,string]>={
    1:[2,'坚守之誓','击败暗影兽，结束时生命不少于一半'],
    2:[5,'赤刃猎场','击败至少 10 只敌人并通关'],
    3:[3,'折光誓约','点亮符印，不坠落通关'],
    5:[4,'霜径追风','穿过树冠断桥，不坠落通关'],
    7:[4,'龙脉试炼','击败骨刀魔'],
    8:[2,'银棘突围','消灭伏兵，击败至少 8 只敌人并通关'],
    10:[3,'守护之光','解除封印，通关时生命不少于七成'],
    11:[5,'焚尽余烬','击败至少 8 只敌人并通关']
};
export function trialHint(id:number,platform:boolean){
    if(!platform){
        if(id===3)return '踩亮金色符印并击败首领';
        if(id===5)return '清理至少一间物资库，再击败首领';
        if(id===8)return '消灭护卫，击败至少 8 只敌人并通关';
    }
    return trials[id][2];
}
export function passedTrial(id:number,b:{hp:number;st:{hp:number};kills:number;roomSeal?:boolean;falls:number;chambers?:unknown;branchClears?:number}){
    switch(id){
        case 1:return b.hp>=b.st.hp*.5;
        case 2:return b.kills>=10;
        case 3:return b.chambers?!!b.roomSeal:b.falls===0;
        case 5:return b.chambers?(b.branchClears??0)>0:b.falls===0;
        case 7:return true;
        case 10:return b.hp>=b.st.hp*.7;
        case 8:case 11:return b.kills>=8;
        default:return false;
    }
}
export const activeTrial=(s:Save)=>branches(s.hero).find(j=>s.trials[j]===1&&s.hero===roots[j]);
function inheritProgress(s:Save,to:number,from:number){
    const a=s.story[to],b=s.story[from];
    const total=Math.max(s.xp[to]+a.held,s.xp[from]+b.held);
    s.xp[to]=Math.max(s.xp[to],s.xp[from]);
    a.held=total-s.xp[to];
    a.ending=a.ending||b.ending;
}
export function transfer(s:Save,id:number){
    const base=roots[id];
    if(!trials[id]||s.hero!==base||stats(s).lv<18||s.trials[id]!==2)return false;
    s.trials[id]=3;
    inheritProgress(s,id,base);
    // A branch cannot use the old class weapon. Trial loot supplies a starter.
    receive(s.gear,codeFor(id,6,1));
    if(s.gear.worn[id][6]<0)s.gear.worn[id][6]=codeFor(id,6,1);
    for(let p=7;p<10;p++)if(s.gear.worn[id][p]<0)s.gear.worn[id][p]=s.gear.worn[base][p];
    s.hero=id;
    return true;
}
export function restoreJobs(s:Save){
    s.trials=range(12).map(id=>trials[id]&&[1,2,3].includes(s.trials?.[id])?s.trials[id]:0);
    // A legacy advanced character remains intact while its original class
    // earns the right to use it under the new progression rules.
    for(const id of jobOrder)if(!unlockedJob(s,id)){
        const base=roots[id];
        inheritProgress(s,base,id);
        s.rank[base]=Math.max(s.rank[base],s.rank[id]);
    }
    if(!unlockedJob(s,s.hero))s.hero=roots[s.hero];
}
export class World {
    x=homeX;y=578;cam=homeX-640;
    vx=0;vy=0;face=1;height=0;lift=0;stride=0;speed=0;
    aim:{x:number;y:number;use?:Place}|null=null;
    private foot=0;
    private lastWrite=0;
    private moving=false;
    constructor(private s:Save,private sound:(name:string)=>void,private store:()=>void){
        this.warp(Number.isFinite(s.roadX)?s.roadX:homeX,Number.isFinite(s.roadY)?s.roadY:578,false);
    }
    get near(){
        return places.find(p=>Math.abs(p.x-this.x)<115&&Math.abs(p.y-this.y)<107);
    }
    get zone(){return areaAt(this.x)}
    get zoom(){return .96+(this.y-505)/860}
    get limit(){return roadLimit(this.s)}
    private write(){this.s.roadX=Math.round(this.x);this.s.roadY=Math.round(this.y);this.store();this.lastWrite=0}
    warp(x:number,y:number,save=true){
        this.stop();
        this.x=clamp(x,77,this.limit);this.y=clamp(y,511,645);
        this.cam=clamp(this.x-640,0,roadEnd-1280);
        this.height=this.lift=0;
        if(save)this.write();
    }
    stop(){
        this.vx=this.vy=this.speed=0;this.aim=null;
        if(this.moving)this.write();
        this.moving=false;
    }
    private airJumpUsed=false;
    jump(){
        if(this.height<=0&&this.lift<=0){
            this.airJumpUsed=false;this.lift=595;this.sound('jump');
        }else if(this.height>0&&!this.airJumpUsed&&canDoubleJump(this.s)){
            this.airJumpUsed=true;this.lift=530;this.sound('airJump');
        }
    }
    walk(x:number,y:number,use?:Place){
        this.aim={x:clamp(x,77,this.limit),y:clamp(y,511,645),use};
    }
    guide(place:Place,interact=false){
        this.walk(place.x+(place.stage<0?-62:-65),place.y+33,interact?place:undefined);
    }
    tick(dt:number,keys:Set<string>,onDiscover:(id:number)=>void):Place|undefined{
        const held=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
        let dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),
            dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
        if(dx||dy)this.aim=null;
        const run=!!this.aim||held('ShiftLeft','ShiftRight'),speed=run?545:345;
        const dest=this.aim;
        if(dest){
            dx=clamp((dest.x-this.x)/50,-1,1);
            dy=clamp((dest.y-this.y)/24,-1,1);
        }
        const blend=1-Math.exp(-dt*19);
        this.vx+=(dx*speed-this.vx)*blend; this.vy+=(dy*208-this.vy)*blend;
        const ox=this.x,oy=this.y;
        this.x=clamp(this.x+this.vx*dt,77,this.limit);
        this.y=clamp(this.y+this.vy*dt,511,645);
        if(Math.abs(this.vx)>45)this.face=Math.sign(this.vx);
        if(this.height>0||this.lift>0){
            this.lift-=1690*dt;this.height=Math.max(0,this.height+this.lift*dt);
            if(this.height===0){this.sound('land');this.lift=0}
        }
        const ds=Math.hypot(this.x-ox,this.y-oy);
        this.speed+=(clamp(ds/(dt*320),0,1)-this.speed)*blend;
        if(!this.height){
            this.stride+=ds/(strideLength*heroScale[this.s.hero]*this.zoom);
            if(Math.floor(this.stride*2)>this.foot){
                this.foot=Math.floor(this.stride*2);
                this.sound('step'+(this.zone<0?3:this.zone)+(this.foot%2?'a':'b'));
            }
        }
        this.cam+=(clamp(this.x-640+this.vx*.18,0,roadEnd-1280)-this.cam)*(1-Math.exp(-dt*7));
        const near=this.near;
        if(near&&near.stage>=0&&!this.s.foundGates[near.stage]){
            this.s.foundGates[near.stage]=true;this.write();this.sound('checkpoint');onDiscover(near.stage);
        }
        this.lastWrite+=dt;
        if(this.moving&&(ds<.025||this.lastWrite>1.4))this.write();
        this.moving=ds>=.025;
        if(dest&&Math.abs(this.x-dest.x)<6&&Math.abs(this.y-dest.y)<5){
            this.stop();return dest.use;
        }
    }
}
