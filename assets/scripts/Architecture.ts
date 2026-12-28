import type {Deck} from './Content';

// Atlas rows are forest, crystal mine, foundry. Each route specifies the facade
// sequence, first balcony side, height of the beacons and the crossing type.
type Plan=[string,number,number,number,number];
const plans:Plan[]=[
 ['0321',0,164,214,0],['3021',1,198,237,1],['2301',0,218,168,2],
 ['1203',1,196,257,0],['3201',0,227,197,2],['2031',1,236,221,1],['0132',0,176,197,1],
 ['0123',1,207,233,1],['3210',0,250,181,2],['2031',1,232,245,0],
 ['1230',0,212,256,1],['3021',1,264,206,2],['0213',0,248,230,0],['2130',1,185,228,2],
 ['0312',0,236,270,2],['1302',1,273,220,0],['2031',0,251,202,1],
 ['3210',1,246,261,2],['0123',1,234,213,0],['2301',0,272,230,1],['3102',1,198,240,2],
 ['9216',0,220,259,0],
 ['0231',0,200,225,0],['3102',1,208,242,2],['1320',0,227,175,1],
 ['3012',1,245,183,1],['1023',0,232,224,0],['2301',1,202,244,2],
 ['2103',0,225,268,2],['0231',1,249,213,1],['1320',0,271,235,0]
];
export const frames=[
 [77,0,263,334],[390,0,377,334],[779,0,365,334],[1169,0,358,334],
 [9,337,361,306],[390,336,377,307],[772,337,373,306],[1150,337,386,306],
 [3,645,387,340],[392,645,377,345],[771,645,378,345],[1151,645,384,345]
];
export type Structure={x:number,y:number,h:number,art:number,flip:boolean,far:boolean};
export type Beacon={deck:number,base:number,lit:boolean,next:number};
export function buildDistrict(id:number,decks:Deck[],region:number,arena:boolean){
    const buildings:Structure[]=[],lights:Beacon[]=[];
    if(id<0)return {buildings,lights};
    const [sequence,side,low,high,crossing]=plans[id];
    const style=(n:number)=>region===3?[9,2,10,6][n%4]:region*4+Number(sequence[n%4]);
    const floors=decks.filter(d=>d.type==='floor'&&d.w>=850);
    const far=(x:number,y:number,h:number,n:number)=>buildings.push({x,y,h,art:style(n),flip:!!(n%2),far:true});
    const platform=(x:number,y:number,w:number)=>{
        decks.push({x:x-w/2,y,w,ox:x-w/2,oy:y,timer:0,phase:0,type:'ledge'});
        return decks.length-1;
    };
    const balcony=(floor:Deck,n:number,onRight:boolean,rise:number)=>{
        // Anchor a new balcony in an open lane, out of the path of seals and exits.
        const edge=arena?.14:floor.w>1190?.15:.20;
        const center=floor.x+floor.w*(onRight?1-edge:edge),y=floor.y-rise;
        const deck=platform(center,y,arena?167:192);
        lights.push({deck,base:decks.indexOf(floor),lit:false,next:0});
        buildings.push({x:center,y:floor.y+8,h:rise+74,art:style(n?2:0),flip:onRight,far:false});
    };
    floors.forEach((f,i)=>{
        const first=i===0,last=i===floors.length-1;
        far(f.x+f.w*(i%2?.48:.55),f.y+14,arena?418:344+(i*47+id*29)%90,i+1);
        if(first)balcony(f,0,!!side,low);
        if(last)balcony(f,1,!side,high);
        if(!first||side)if(!last||!side)far(f.x+f.w*.11,f.y+12,218+i%2*61,i+3);
        if(!last||side)if(!first||!side)far(f.x+f.w*.89,f.y+12,238+i%2*65,i+2);
    });
    // Additional high crossing between patrols. Decks append after the fixed
    // spawn indices so all original checkpoints, portals and seals stay put.
    if(!arena){
        const road=decks.filter(d=>d.type!=='ledge');
        const begin=Math.min(road.length-3,1+crossing);
        for(let i=1;i<road.length-1;i++){
            const d=road[i];
            if(d.w>=850)continue;
            const x=d.ox+d.w/2;
            if(i%2===crossing%2)far(x,d.oy+40,205+(id+37*i)%123,i);
            if(i<begin||i>begin+2||d.oy<250||d.type==='spring')continue;
            const y=Math.max(115,d.oy-157-((i+crossing)%3)*29);
            if(!decks.some(p=>p.type==='ledge'&&Math.abs(p.ox+p.w/2-x)<186&&Math.abs(p.y-y)<130))
                platform(x,y,182+crossing*21);
        }
    }
    return {buildings,lights};
}
