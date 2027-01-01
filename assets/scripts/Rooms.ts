import type {course} from './Content';
type MapData=ReturnType<typeof course>;
export type Door={to:number,dx:number,dy:number};
export type Obstacle={left:number,right:number,back:number,front:number,art:number,building:boolean};
export type Chamber={x:number,y:number,doors:Door[],side:boolean,cleared:boolean,theme:number,width:number,groups:number,obstacles:Obstacle[]};
// A room tip replaces instructions that require a platform in the other mode.
const roomTips:Record<number,string>={
    4:'两侧斩波在中央相遇，跳跃或前后错开',
    5:'首领与援军夹击，注意身后的连环震地',
    9:'孢子铺满一排地面，沿纵深走出毒潮',
    10:'先踩亮金色符印，再集中火力打破晶盾',
    17:'踏亮金色符印，终止追踪火柱',
    19:'管风琴发动整排震击，提前离开预警区',
    22:'古根向内收紧，沿纵深走出包围',
    25:'声波反向回响，避开第一波后留意身后',
    28:'熔井分段喷发，从右向左穿过火柱'
};
export const roomHint=(id:number,fallback:string)=>roomTips[id]??fallback;
export const roomTitles=[
 ['巡林哨所','古树拱廊','暮钟礼堂','水车坊'],
 ['吊矿平台','棱光长廊','观星厅','引晶水道'],
 ['铁砧工坊','赤铁牢门','燎火祭坛','黑曜城楼'],
 ['孵化场','失落钟庭','熔壳祭坛','巢心']
];
// Main route, then the origin and direction of each optional supply room.
// North/south exits are on the back and front edges of the fighting plane.
const paths=[
 'RR 0U','RUR 1D','RDR 1U','URR 2U','RURD 0D','RDRR 1R 2D','RUR 0D 2U',
 'URDR 1U','DRUR 2D','RRUR 1D 3U','RURR 0D 2U','DRRU 1D 3R','RDRU 1U 3D','URRD 1U 2D',
 'RURDR 0D 2U','DRRUR 1D 3R','RRDRU 1U 3D','URRDR 1U 2U','RDRUR 0U 2D',
 'RRURD 1D 3U','RURRD 0D 3U','URDRR 1U 3D',
 'RU 0D','DRR 1D','RRU 1D','URD 1U','RDR 2D','RUR 2U','DRUR 1D','RURD 1D 2U','RDRR 2D 3U'
];
const directions:Record<string,[number,number]>={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]};
const regionTier=(id:number)=>id<22?Math.min(2,Math.floor(id/7)):Math.floor((id-22)/3);
export function layout(id:number){
    const [path,...sides]=paths[id].split(' ');
    const cells:Chamber[]=[];
    const add=(x:number,y:number,side=false)=>{
        const i=cells.length;
        const boss=i===path.length,tier=regionTier(id);
        const groups=boss?2:side?2+Number(tier===2):3+tier+Number(tier===0&&id>0&&(id+i)%3===0);
        const width=(boss?2450+tier*170:1250+groups*780)+((id*3+i*7)%5)*92;
        cells.push({x,y,width,groups,side,doors:[],cleared:false,obstacles:[],theme:(id*3+i+(side?1:0))%4});
        return i;
    };
    add(0,0);
    const connect=(from:number,key:string,side=false)=>{
        const a=cells[from],[dx,dy]=directions[key];
        const to=add(a.x+dx,a.y+dy,side);
        a.doors.push({to,dx,dy});cells[to].doors.push({to:from,dx:-dx,dy:-dy});
    };
    for(let i=0;i<path.length;i++)connect(i,path[i]);
    sides.forEach(k=>connect(Number(k[0]),k[1],true));
    return {cells,end:path.length};
}
// In world units the combat window is 1600 wide at the design resolution.
// The same doorway coordinates drive drawing, entry points and collision.
export const roomZoom=.8, roomTop=310, roomBottom=646, roomView=1280/roomZoom;
export function platePosition(cell:Chamber){
    return {x:Math.round(cell.width*[.29,.49,.42,.62][cell.theme]),y:cell.theme<2?351:608};
}

// Each column has a single connected footprint. A player can always change
// lanes between columns. B/F hug an edge, C splits the road, T/S force a turn.
const formations=[
    'BCFTSCB','TCFBSCT','FCBTSCF','CTFSBCB','BFSCTFC','SFCTBSC','TSCBTFS',
    'CBFCTSF','BTCFSBC','SCTBFSC','TFBCSCT','FTSCBFT','CFSBTCS','STCBFST',
    'TBSCFTS','FSBTCTS','CTSFBCS','STBFTSC','TCSFTBC','BTSCSFT','SFTCTBS',
    'TSCSTCT',
    'FCBTCSF','CBTSCFT','BSCTFBS','TFCBSTC','CFSTBCF','SBTCFST','FSTCBSF','BCTSFCT','STCTFSC'
];
const footprints:Record<string,[number,number,number]>={
    B:[roomTop-1,424,256], F:[534,roomBottom+1,222], C:[418,539,230],
    T:[roomTop-1,501,286], S:[463,roomBottom+1,262]
};
// Group cover near an approach, a switchback, a courtyard or the last pack.
// The different intervals leave open ground for the next encounter.
const spacing=[
    [0,-134,-220,-42,45,-82,0],
    [0,102,-38,54,-74,65,0],
    [0,-110,32,-60,109,-26,0],
    [0,70,164,10,-112,52,0]
];
function placeObstacles(id:number,cells:Chamber[],index:number,boss:boolean){
    const cell=cells[index];
    const plan=boss?(id%2?'FB':'BF'):cell.side?['CFT','BCS','SBT','TFC'][cell.theme]:formations[id];
    const count=boss||cell.side?plan.length:cell.groups+2;
    const doors=cell.doors.map(d=>doorway(cells,index,d));
    const plate=platePosition(cell);
    const margin=boss?644:590;
    for(let i=0;i<count;i++){
        const offset=boss||cell.side||i===count-1?0:spacing[cell.theme][i];
        const x=Math.round(margin+(cell.width-2*margin)*i/(count-1))+offset;
        let key=plan[(i+(boss||cell.side?0:index*2))%plan.length];
        // Keep the entire doorway approach, return point and switch clear.
        const door=doors.find(d=>Math.abs(x-d.x)<280);
        if(door)key=door.y===roomTop?'F':'B';
        if(!boss&&index>0&&Math.abs(x-plate.x)<218){
            const side=plate.y<480?'F':'B';
            key=door&&side!==key?'C':side;
        }
        const [back,front,width]=footprints[key];
        const building=id!==21&&(key==='T'||key==='B'&&(i===0||boss));
        const art=building?(id+index+Math.floor(i/2))%3:(cell.theme+i+id+Math.floor(i/3))%3;
        cell.obstacles.push({left:x-width/2,right:x+width/2,back,front,building,art});
    }
}

// The bounds include clearance for an actor's feet. Touching an edge allows
// sliding along it, even when a dash would have crossed the whole structure.
export function limitX(walls:Obstacle[],x:number,lane:number,to:number){
    for(const w of walls){
        if(lane<=w.back||lane>=w.front)continue;
        if(x<=w.left)to=Math.min(to,w.left);
        if(x>=w.right)to=Math.max(to,w.right);
    }
    return to;
}
export function limitLane(walls:Obstacle[],x:number,lane:number,to:number){
    for(const w of walls){
        if(x<=w.left||x>=w.right)continue;
        if(lane<=w.back)to=Math.min(to,w.back);
        if(lane>=w.front)to=Math.max(to,w.front);
    }
    return Math.max(roomTop,Math.min(roomBottom,to));
}

// Clip a segment against each open rectangle, in travel order. This also
// catches a projectile which crosses a corner in a single simulation tick.
export function firstWall(walls:Obstacle[],x:number,y:number,tx:number,ty:number){
    const dx=tx-x,dy=ty-y;
    for(let i=0;i<walls.length;i++){
        const w=walls[dx<0?walls.length-1-i:i];
        if(Math.max(x,tx)<=w.left||Math.min(x,tx)>=w.right||
            Math.max(y,ty)<=w.back||Math.min(y,ty)>=w.front)continue;
        if(!dx||!dy)return w;
        const start=Math.max(0,((dx>0?w.left:w.right)-x)/dx,((dy>0?w.back:w.front)-y)/dy);
        const end=Math.min(1,((dx>0?w.right:w.left)-x)/dx,((dy>0?w.front:w.back)-y)/dy);
        if(start<end)return w;
    }
}

// With disjoint columns the next turn is always on the first blocking
// footprint. If both ends are over its width, go around the nearer end.
export function detour(w:Obstacle,x:number,y:number,tx:number,ty:number){
    const inside=x>w.left&&x<w.right,goalInside=tx>w.left&&tx<w.right;
    const left=w.left-22,right=w.right+22;
    if(inside&&goalInside)return {x:x+tx<left+right?left:right,y:ty};
    const back=w.back-20,front=w.front+20;
    const viaBack=inside?y<=w.back:goalInside?ty<=w.back:
        back>=roomTop&&(front>roomBottom||y+ty<back+front);
    return {x:goalInside?tx:tx>x?right:left,y:viaBack?back:front};
}
export function doorway(cells:Chamber[],from:number,d:Door){
    const {width,side}=cells[from],to=cells[d.to];
    const x=d.dx?(d.dx>0?width-78:78):to.side?Math.round(width*.51):side||d.to<from?300:width-295;
    return {x,y:d.dy?(d.dy<0?roomTop:roomBottom):480};
}
export function roomMap(id:number,base:MapData){
    const {cells,end}=layout(id);
    const deck={...base.decks[0],x:0,ox:0,y:480,oy:480,w:cells[0].width,type:'floor'};
    const map:MapData={...base,decks:[deck],loot:[],spawns:[],seals:[],vents:[],arena:true,
        length:deck.w,gate:deck.w-40,checkDeck:0,checkpoint:150,checkY:480,endY:480};
    const roster=base.spawns.filter(m=>!m.captain),boss=base.spawns.find(m=>m.captain)!;
    const positions:{cell:number,lane:number,pack:number,flank:number}[]=[];
    const tier=regionTier(id);
    // Each pack has an approach line, a second rank and a loose rear guard.
    // Moving into the next pack's range before a fight ends pulls both packs.
    cells.forEach((cell,index)=>{
        const {width,side,groups,theme}=cell;
        placeObstacles(id,cells,index,index===end);
        const place=(kind:number,at:number,lane:number,pack:number,flank:number,elite=false,captain=false)=>{
            // Leave enough room for the 36-unit idle patrol on both sides.
            for(const w of cell.obstacles){
                if(at<w.left-48||at>w.right+48||lane<w.back-12||lane>w.front+12)continue;
                const back=w.back-30,front=w.front+30;
                lane=back>=roomTop&&(front>roomBottom||lane-back<front-lane)?back:front;
            }
            map.spawns.push({id:kind,at,deck:0,elite,captain});
            positions.push({cell:index,lane,pack,flank});
        };
        let cursor=(index*7+id)%roster.length;
        for(let group=0;group<groups;group++){
            const n=index===end?2+tier+(group===1?1:0):
                4+Number(tier>0)+Number((id+index+group)%3===1)+Number(tier===2&&group%2===0);
            const center=750+(width-(index===end?1550:1190))*group/(groups-1);
            const type=(theme+group)%4;
            for(let k=0;k<n;k++){
                const at=center+[-184,14,175,-65,116,267,-241][k]+[0,51,-38,28][type];
                const lane=337+((k*3+type*2)%7)*45;
                const elite=group===groups-1&&k===n-1&&(side||index===end&&tier>0||index!==end&&(tier>0||index>0));
                place(roster[cursor++%roster.length].id,at,lane,group,(k%3)-1,elite);
            }
        }
        if(index===end)place(boss.id,width-405,482,groups-1,0,true,true);
    });
    return {map,positions,cells,end};
}

// Both control modes defend the same gate. Only one wave can act or take hits.
export const attackers=[[38,39,40,38],[41,43,44,39,40],[39,40,41,46]];
export function gateBattle(base:MapData,depth:boolean){
    const width=depth?1600:1280;
    const map:MapData={...base,spawns:[],length:width};
    map.decks[0].w=width;
    const cells:Chamber[]=[{x:0,y:0,doors:[],side:false,cleared:false,theme:1,width,groups:3,obstacles:[]}];
    const positions:ReturnType<typeof roomMap>['positions']=[];
    attackers.forEach((group,pack)=>group.forEach((id,i)=>{
        const captain=id===46;
        map.spawns.push({id,at:610+i*117,deck:0,reserve:pack>0,elite:captain||i===2,captain});
        positions.push({cell:0,pack,lane:depth?[420,487,554,505,389][i]:498,flank:i%3-1});
    }));
    return {cells,end:0,map,positions};
}
