import {layout,roomHint,roomZoom,roomTop,roomBottom,roomView,Obstacle,limitX} from './Rooms';
import {frames as buildingRects} from './Architecture';
import {ladder,districts,parentGate,entryLevel,skillLevels,armorAt,throughput,recovery,reduction,recommended,encounters} from './Dungeons';
import {dungeonId,dungeonName,dungeonBoss,cleared,mobList,sourceEnemy,supplies,pathSupplies} from './Content';
import {penetration,materials,mineralColors,chances,enhancement,recipe} from './Gear';
import {slots,grades,tones,quality,codeFor,slotOf,owner,itemName,attributes,suits,basics,wearable,maxLevel,maxGrade,epicReady} from './Gear';
import {residents,townWidth,roadWidth,roadEnd,areaName,places,gates,jobOrder,branches,roots,unlockedJob,trialHint,trials,activeTrial} from './World';
import {field,impact,projectile,forecast,stamp,spells} from './Arcana';
import {canVisit,requirement,powers,powerUse,hasPower,windRune,canDoubleJump,hasVault,vaultOpen,vaultReward,
    vaultIndex,vaultNames,relics,capacity,resonates,sigils,bonds,portals,awakened,echoes,
    keysPC,keyFor,slotKeys,skillTime,bookStep,points,routeType,terrainNames} from './Content';
import {moveOf,windTime} from './Tactics';
import {castHero} from './Cast';
import {sunId,sunIcon,sunShot,sunBurst,sunBolt,sunPreview} from './Sunlance';
import {lion} from './Lion';
import {beast} from './Beasts';
import {Action,battleZoom,heroScale,duration} from './Tracks';
import { Game } from './Game';
import {saga,honor,chapterArt,homecoming,homeReply,acts,chapters,chapterNumber,levelSpan,rewardText,mission,isTarget,battleHint,searchDoor} from './Story';
import { W, H, clamp, stats, heroes, needed, regionId, stageCode, titles, regions, colors, range, enemyName, isArena } from './Content';

import { drawMotion } from './Motion';
import { Battle } from './Battle';
import {Pose} from './Tracks';
import {redClip,redPhase} from './Berserker';
import {redAtlas,redScale,redPages} from './BerserkerAtlas';
import {enchant} from './Sorcery';
export type Art = Record<string, HTMLImageElement>;
const gold = '#f6d591', ink = '#0c1426', ivory = '#ffefd0', gray = '#c9d5e3', pi = Math.PI, tau = 2 * pi;
const serif = '"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';
const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const roomScreenY=70;

export class Paint {
    constructor(public ctx: CanvasRenderingContext2D, public game: Game, public img: Art) { }
    get v(){ return this.game.view; }
    private fillScreen(color:any){
        const {x,y,w,h}=this.v;
        this.rect(x,y,w,h,color);
    }
    grad(x: number, y: number, dx: number, dy: number, ...stops: string[]) {
        const g = this.ctx.createLinearGradient(x, y, x + dx, y + dy);
        stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
        return g;
    }
    rect(x: number, y: number, w: number, h: number, c: any) { this.ctx.fillStyle = c; this.ctx.fillRect(x, y, w, h); }
    outline(x: number, y: number, w: number, h: number, c: any, l = 1) { this.ctx.lineWidth = l; this.ctx.strokeStyle = c; this.ctx.strokeRect(x + .5, y + .5, w - 1, h - 1); }
    poly(pts: number[], fill: any, stroke?: any, w = 1, close = true) {
        const c = this.ctx;
        c.beginPath();
        c.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2)
            c.lineTo(pts[i], pts[i + 1]);
        if (close)
            c.closePath();
        if (fill) {
            c.fillStyle = fill;
            c.fill();
        }
        if (stroke) {
            c.strokeStyle = stroke;
            c.lineWidth = w;
            c.stroke();
        }
    }
    box(x: number, y: number, w: number, h: number, f: any, b?: any, k = 7) {
        this.poly([x + k, y, x + w - k, y, x + w, y + k, x + w, y + h - k, x + w - k, y + h, x + k, y + h, x, y + h - k, x, y + k], f, b);
    }
    oval(x: number, y: number, rx: number, ry: number, col: any, stroke?: any, l = 1) {
        const c = this.ctx;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, tau);
        if (col) {
            c.fillStyle = col;
            c.fill();
        }
        if (stroke) {
            c.strokeStyle = stroke;
            c.lineWidth = l;
            c.stroke();
        }
    }
    light(x: number, y: number, r: number, col: string) {
        const g = this.ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, col);
        g.addColorStop(1, col.slice(0, 7) + '00');
        this.rect(x - r, y - r, r * 2, r * 2, g);
    }
    txt(str: string | number, x: number, y: number, z: number, col: any = ivory, align: CanvasTextAlign = 'left', weight = 500, fancy = false, shade = true) {
        const c = this.ctx;
        c.save();
        c.fillStyle = col;
        c.textAlign = align;
        c.textBaseline = 'middle';
        c.font = weight + ' ' + z + 'px ' + (fancy ? serif : sans);
        if (shade) {
            c.shadowColor = '#040717eb';
            c.shadowBlur = 4;
            c.shadowOffsetY = 2;
        }
        c.fillText(String(str), x, y);
        c.restore();
    }
    diamond(x: number, y: number, r: number, col = gold) { this.poly([x, y - r, x + r, y, x, y + r, x - r, y], col); }
    line(x: number, y: number, w: number, col = '#d9bb82') {
        this.rect(x, y, w, 1, this.grad(x, y, w, 0, col + '00', col, col + '00'));
        if(this.game.screen!=='result')this.diamond(x + w / 2, y, 3, col);
    }
    reg(a: string, x: number, y: number, w: number, h: number) {
        this.game.controls.push({ action: a, x, y, w, h });
        const g = this.game;
        return g.hoverX >= x && g.hoverX < x + w && g.hoverY >= y && g.hoverY < y + h;
    }
    button(a: string, x: number, y: number, w: number, h: number, label: string, main = false, size = 21) {
        const hot = this.reg(a, x, y, w, h), c = this.ctx;
        c.save();
        if (hot) {
            c.shadowBlur = 17;
            c.shadowColor = '#ffd17977';
        }
        this.box(x, y, w, h, main ? this.grad(x, y, 0, h, hot ? '#ffffff' : '#ffedb5', '#eec479', '#be8541') : this.grad(x, y, 0, h, hot ? '#436181' : '#283957', '#111b32'), main ? '#fff0b9' : '#b69b77', 10);
        c.restore();
        this.box(x + 4, y + 4, w - 8, h - 8, null, main ? '#965e31' : '#ae997760', 7);
        if (main && this.game.screen!=='result') {
            this.diamond(x + 25, y + h / 2, 5, '#855124');
            this.diamond(x + w - 25, y + h / 2, 5, '#855124');
        }
        this.txt(label, x + w / 2, y + h / 2, size, main ? '#412311' : ivory, 'center', 850, true, !main);
    }
    coin(x: number, y: number, r: number, turn = 1) {
        const c = this.ctx;
        c.save();
        c.translate(x, y);
        c.scale(turn, 1);
        this.oval(0, 1, r, r, '#b16b19', '#6d4016', 2);
        this.oval(0, -1, r * .93, r * .91, this.grad(0, -r, 0, r * 2, '#fff9b8', '#ffce48', '#cf7620'), '#ffe797', 1.6);
        this.oval(0, -1, r * .69, r * .69, null, '#bc731c', 1.5);
        this.diamond(0, -1, r * .49, '#aa5b14');
        this.diamond(0, -2, r * .34, '#fff7a7');
        c.restore();
    }
    icon(id: number, x: number, y: number, s: number, round = false) {
        const c=this.ctx;
        c.save();
        if (round)
            this.oval(x + s / 2, y + s / 2, s / 2, s / 2, ink);
        else
            this.box(x, y, s, s, ink, gold, 6);
        c.clip();
        if(id===sunId)sunIcon(c,x,y,s);
        else {
            const sheet=this.img['ui'+Math.floor(id/20)],w=sheet.width/5,h=sheet.height/4;
            c.drawImage(sheet,id%5*w+5,Math.floor(id%20/5)*h+5,w-10,h-10,x,y,s,s);
        }
        c.restore();
        if (round)
            this.oval(x + s / 2, y + s / 2, s / 2, s / 2, null, gold, 2);
        else
            this.box(x, y, s, s, null, gold, 6);
    }
    private fighter(id:number,st:Pose & {portrait?:boolean}) {
        if(id===2)lion(this.ctx,this.img,st);
        else castHero(this.ctx,this.img,id,st);
    }
    portrait(id: number, x: number, y: number, w: number, h: number, zoom = 1) {
        const c = this.ctx, k = h/70*zoom;
        c.save();
        c.beginPath();
        c.rect(x, y, w, h);
        c.clip();
        this.light(x + w * .5, y + h * .51, w * .88, heroes[id].tint + '9a');
        const face=[16,6,11,5,11,13,15,11,11,5,14,13][id];
        const eye=[144,144,151,140,136,145,136,136,141,135,133,125][id];
        c.translate(x+w*.49-face*k,y+h*.4+eye*k);
        c.scale(k,k);
        this.fighter(id,{action:'idle',phase:0,time:0,fx:false,portrait:true});
        c.restore();
    }
    motes(n: number, col: string, t: number, shift = 0) {
        const c = this.ctx;
        c.save();
        const w=this.v.w+30,h=this.v.h+60;
        for (let i = 0; i < n; i++) {
            const x = this.v.x+((i * 181.9 - shift + 15 * Math.sin(i + t * .93)) % w + w) % w;
            const y = this.v.y+h-20 - ((i * i * 45.38 + t * (10 + i % 17)) % h);
            c.globalAlpha = .55 + .38 * Math.sin(i * 1.2 + t * 1.8);
            this.diamond(x, y, 1.2 + i % 4 * .55, col);
        }
        c.restore();
    }
    private roadScenery(){
        const c=this.ctx,g=this.game,w=g.world,t=g.time,v=this.v,cam=w.cam;
        const lo=cam+v.x,hi=lo+v.w;
        c.save();c.translate(-cam,0);
        // Use the far edges of the paintings to cover extra-wide and tall windows.
        const layer=(img:HTMLImageElement,sy:number,sh:number,x:number,width:number)=>{
            if(x+width<lo||x>hi)return;
            const draw=(source:number,sw:number,X:number,W:number)=>{
                c.drawImage(img,source,sy,sw,sh,X,0,W,720);
                if(v.y<0)c.drawImage(img,source,sy,sw,4,X,v.y,W,-v.y+.5);
                if(v.y+v.h>720)c.drawImage(img,source,sy+sh-6,sw,6,X,719,W,v.y+v.h-719);
            };
            // A narrow crossfade keeps the walking surface continuous at region edges.
            const fade=x===0?0:126;
            const start=fade*img.width/width;
            if(fade){
                for(let i=0;i<21;i++){
                    c.globalAlpha=(i+.5)/21;
                    draw(i*start/21,start/21,x+6*i,6);
                }
                c.globalAlpha=1;
            }
            draw(start,img.width-start,x+fade,width-fade);
            if(x===0&&lo<0)draw(0,18,lo,-lo);
            if(x+width>=roadEnd&&hi>roadEnd)draw(img.width-20,20,roadEnd,hi-roadEnd);
        };
        layer(this.img.town,0,this.img.town.height,0,townWidth+63);
        const strip=this.img.roads.height/3;
        for(let r=0;r<3;r++){
            const start=townWidth+r*roadWidth;
            layer(this.img.roads,r*strip+2,strip-4,start-63,roadWidth+(r===2?63:126));
        }
        if(hi>roadEnd-720)this.rect(roadEnd-720,v.y,900,v.h,this.grad(roadEnd-720,0,620,0,'#1c082600','#16042ad9'));
        c.restore();
        this.motes(45,w.zone<0?'#ffed91':colors[w.zone],t,cam*.64);
    }
    private resident(actor:number,x:number,y:number,mirror:boolean){
        const c=this.ctx,[,sx,sy,sw,sh,h]=residents[actor],width=h*sw/sh,t=this.game.time;
        c.save();c.translate(x,y);if(mirror)c.scale(-1,1);
        this.oval(0,0,width*.43,7,'#140d1c82');
        c.drawImage(this.img.residents,sx,sy,sw,sh,-width/2,-h,width,h);
        if(actor===3||actor===4){
            const px=actor===3?26:32,py=actor===3?-135:-118;
            this.light(px,py,21+4*Math.sin(t*3),actor===3?'#ffe06d85':'#70faff87');
            for(let j=0;j<3;j++)this.diamond(px+15*Math.cos(t*2+j*2.1),py+10*Math.sin(t*2+j*2.1),1.9,ivory);
        }
        if(actor===1)for(let j=0;j<5;j++){
            const u=(t*.65+j*.2)%1;c.globalAlpha=1-u;
            this.diamond(35+Math.sin(j*3+u*4)*8,-24-u*60,2,'#ffc866');
        }
        c.restore();
    }
    private promenade(){
        const g=this.game,s=g.save,w=g.world,c=this.ctx,t=g.time,cam=w.cam,near=w.near,goal=g.objective,q=g.mainQuest;
        this.roadScenery();
        c.save();c.translate(-cam,0);
        const left=cam+this.v.x-180,right=left+this.v.w+360;
        places.forEach((p,k)=>{
            const x=p.x,y=p.y,id=p.stage,shop=id<0;
            if(x<left||x>right)return;
            const boss=!shop&&isArena(id),ok=shop||canVisit(s,id),selected=p===near;
            const col=shop?gold:boss?'#ffbe80':colors[regionId(id)];
            const h=shop?175:boss?268:218,tag=y-h-52,wide=shop?148:202;
            const hot=this.reg('place'+k,x-cam-wide*.5,tag,wide,h+65);
            if(selected||hot||id===goal)this.light(x,y-84,143,col+'56');
            if(shop&&p.actor>=0){
                this.resident(p.actor,x,y,w.x<x);
            }else if(!shop){
                const index=boss?3:regionId(id),sw=this.img.gates.width/4;
                this.oval(x,y,99,13,'#0b081d9e');
                c.save();if(!ok)c.globalAlpha=.64;
                c.drawImage(this.img.gates,sw*index+2,0,sw-4,670,x-h*.403,y-h,h*.806,h+4);
                c.restore();
                if(ok){
                    this.light(x,y-h*.34,h*.34,col+'6e');
                    stamp(c,this.img,154,x,y,168,39,0,.85);
                    for(let j=0;j<7;j++){
                        const a=(j/7+t*.33)%1;
                        this.diamond(x+Math.sin(j*6.8+t)*33,y-30-a*(h*.48),2+2*Math.sin(a*pi),col);
                    }
                    if(s.completed[id])this.txt('已通关',x,y-72,14,'#93f0cf','center',700,true);
                }else{
                    this.box(x-58,y-91,116,35,'#090d1ee8','#a19a9b');
                    this.txt(requirement(id),x,y-73,16,gray,'center',700);
                }
            }
            const border=selected||hot?ivory:ok?col:'#97a1b3';
            this.box(x-wide/2,tag,wide,36,selected?'#452a11ed':'#081328e6',border,8);
            this.txt((shop?'':stageCode(id)+'   ')+p.name,x,tag+18,shop?17:18,ok?ivory:gray,'center',750,true);
            this.diamond(x,tag+40+3*Math.sin(t*3+k),5,border);
            if(shop&&p.actor>=0){
                const [name,,,,,,dialogue]=residents[p.actor];
                this.box(x-32,tag-28,64,28,'#111c2fd9','#c2a478',6);
                this.txt(name,x,tag-14,16,'#fff3c8','center',800,true);
                if(selected&&!w.aim&&w.speed<.12){
                    const talk=q?.actor===p.actor?'主线「'+q.title+'」   按 Q 交谈':
                        !q&&p.actor===0?'粥还热着呢。谢谢你带她回家。':
                        p.action==='jobs'&&(stats(s,roots[s.hero]).lv>=18)?'星盘发光了。来看看你的转职试炼吧。':dialogue;
                    const tx=clamp(x,cam+197,cam+1083);
                    this.box(tx-181,tag-91,362,45,'#071326eb','#cfb484',9);
                    this.txt(talk,tx,tag-68,16,ivory,'center',650);
                }
            }
            if(id===goal&&(!s.completed[id]||q&&parentGate(q.id)===id)||p.action==='jobs'&&branches(s.hero).some(n=>s.trials[n]===2)){
                this.diamond(x+(shop?55:0),tag-19+Math.sin(t*3)*3,13,gold);
                this.txt('!',x+(shop?55:0),tag-19+Math.sin(t*3)*3,16,ink,'center',900,false,false);
            }
            if(shop&&q?.actor===p.actor){
                this.bell(x-53,tag-16,.65);
                this.reg('story',x-73-cam,tag-36,40,40);
            }
        });
        if(w.aim&&Math.abs(w.aim.x-w.x)>62){
            const x=w.aim.x,y=w.aim.y;
            stamp(c,this.img,154,x,y,90,23,0,.94);
            this.diamond(x,y-23+Math.sin(t*4)*3,7,ivory);
        }
        const px=w.x,py=w.y,air=w.height>0,run=w.speed>.04;
        this.oval(px,py,51,10,'#110e2096');
        stamp(c,this.img,154,px,py,117,31,0,.94);
        const stride=w.stride%1,phase=air?clamp((595-w.lift)/1190,0,1):run?stride:t/2.4%1;
        c.save();c.translate(px,py-w.height);c.scale(w.zoom*w.face,w.zoom);
        this.fighter(s.hero,{action:air?'jump':run?'run':'idle',time:t,phase,speed:air?0:w.speed,
            stride,airborne:air?phase:-1});
        c.restore();
        const marker=py-w.height-189*w.zoom*heroScale[s.hero]+Math.sin(t*3)*3;
        this.poly([px-9,marker,px,marker+10,px+9,marker,px,marker+3],'#b4fffa','#14546b',1.4);
        c.restore();
        this.roadHud();
    }
    private roadHud(){
        const g=this.game,s=g.save,w=g.world,c=this.ctx,v=this.v,st=stats(s),p=w.near,i=g.objective;
        const left=28-v.inset,end=Math.min(v.header-10,1250+v.inset),town=w.zone<0;
        this.rect(v.x,v.y,v.w,159-v.y,this.grad(0,v.y,0,159-v.y,'#03091cd9','#040b1c00'));
        this.rect(v.x,588,v.w,v.y+v.h-588,this.grad(0,588,0,135,'#040b1c00','#030a1cea'));
        this.box(left,24,268,82,'#091629e8','#dabb78',11);
        this.portrait(s.hero,left+5,29,70,72);
        this.txt(heroes[s.hero].name,left+86,48,21,ivory,'left',800,true);
        this.txt('Lv. '+st.lv,left+248,48,17,gold,'right',750);
        this.rect(left+86,69,162,4,'#455066');
        this.rect(left+86,69,162*(st.lv===maxLevel?1:st.xp/needed(st.lv)),4,'#f4d081');
        this.coin(left+95,89,9);this.txt(s.gold,left+112,89,15,ivory);
        this.txt('整备  I',left+248,89,15,gold,'right',700);
        this.reg('roster',left,24,268,82);
        this.box(503,21,274,53,'#061529ce','#bfa47a',16);
        this.txt(areaName(w.x),640,47,26,ivory,'center',850,true);
        this.diamond(528,47,5,gold);this.diamond(752,47,5,gold);
        this.button('gear',left+282,27,141,48,'装备  U',false,18);
        const raidX=end-451;
        this.button('epics',raidX<790?end-276:raidX,raidX<790?164:27,163,48,'史诗讨伐  L',false,17);
        this.button('journey',end-276,27,156,48,'副本手册  M',false,17);
        this.button('camp',end-108,27,108,48,'回营  R',false,17);
        this.box(end-276,86,276,67,'#07152ada','#af976f',8);
        this.reg('guide',end-276,86,276,67);
        const distance=gates[i].x-w.x;
        const q=g.mainQuest,trial=activeTrial(s),trying=trial!==undefined&&trials[trial][0]===i;
        const secret=!trying&&q&&q.id>=22,front=!trying&&q?.front;
        this.txt(front?'主线战场  ·  '+front.place:(trying?'试炼  ':secret?'秘境入口  ':s.completed[i]?'回访  ':'前往  ')+stageCode(i)+'   '+titles[i],end-259,106,17,ivory,'left',750,true);
        this.txt(front?'打开主线出发':Math.abs(distance)<116?'已抵达':(distance>0?'向东  ›  ':'向西  ‹  ')+Math.round(Math.abs(distance)/10)+' m',end-259,134,15,gray);
        this.txt(front?'主线  Q':'寻路  N',end-18,134,15,gold,'right',700);
        const sy=town?117:170,held=s.story[s.hero].held;
        const hot=this.reg('story',left,sy,318,82);
        this.box(left,sy,318,82,this.grad(left,sy,318,0,hot?'#614625f5':'#2c241ef2','#071426ed'),hot?ivory:'#c69a5e',9);
        this.bell(left+32,sy+28,.77);
        this.txt(q?'主线  '+chapterNumber(q)+'   '+q.title:honor+'   ·   主线完结',left+56,sy+26,18,ivory,'left',810,true);
        this.box(left+273,sy+12,30,28,'#161d29',gold,5);
        this.txt('Q',left+288,sy+26,16,gold,'center',750);
        this.txt(q?q.place:saga,left+18,sy+59,16,gray,'left',650);
        this.txt(!q?'回顾故事':held?'暂存经验  '+held:'主线'+rewardText(q),left+299,sy+59,15,gold,'right',680);
        if(!town){
            const start=townWidth+w.zone*roadWidth;
            this.box(left,116,268,44,'#071326df','#957852');
            this.rect(left+16,138,236,1,'#b9a477');
            for(const gate of gates){
                if(gate.x<start||gate.x>=start+roadWidth)continue;
                const x=left+16+236*(gate.x-start)/roadWidth;
                this.oval(x,138,4,4,canVisit(s,gate.stage)?'#a6ffec':'#646f86');
            }
            const x=left+16+236*(w.x-start)/roadWidth;
            this.poly([x-5,121,x,131,x+5,121],ivory);
        }
        const label=p?.stage!==undefined&&p.stage>=0&&!canVisit(s,p.stage)?requirement(p.stage):
            p&&p.stage>=0?'进入  '+p.name:p?.action==='guide'?'出城冒险':p?.name;
        this.button('roster',left,652,126,45,'职业  I',false,17);
        this.button('jobs',left+137,652,140,45,'转职  T',false,17);
        this.button('book',end-259,652,125,45,'战技  H',false,17);
        this.button('relic',end-124,652,124,45,'遗物符文 J',false,16);
        if(!s.platform&&!w.aim&&p&&hasVault(p.stage)){
            const id=dungeonId(p.stage,true);
            this.button('sideGate',490,589,300,46,'Z    秘境  '+stageCode(id)+'  '+dungeonName(id),false,16);
        }
        if(w.aim)this.button('stopWalk',493,645,294,55,'停止寻路   Esc',false,19);
        else if(label)this.button('interact',490,645,300,55,'E    '+label,!!p&&(p.stage<0||canVisit(s,p.stage)),19);
        else this.txt('方向键移动   C / 空格跳跃   E 互动   N 寻路',640,674,17,ivory,'center',700);
    }
    private bell(x:number,y:number,scale:number){
        const c=this.ctx;
        c.save();c.translate(x,y);c.scale(scale,scale);
        this.oval(0,0,23,23,'#1a1d29','#e0b369');
        this.oval(0,0,19,19,null,'#b7894e77');
        this.oval(0,-11,3,4,null,gold,2);
        this.oval(0,10,3,3,gold);
        this.poly([-12,7,-9,3,-7,-6,-4,-9,0,-10,4,-9,7,-6,9,3,12,7],
            this.grad(-12,0,24,0,'#b47537',ivory,'#ab7237'),gold);
        this.rect(-9,3,18,1.5,'#825328');
        this.diamond(0,-2,3,'#825328');
        c.restore();
    }
    private story(){
        const c=this.ctx,g=this.game,s=g.save,v=this.v,t=g.time,q=chapters[g.storyPage];
        const current=g.mainQuest,recap=q!==current,ending=!current&&q.index===g.latestPage;
        const col=colors[q.act],resident=residents[q.actor],mentor=!recap&&g.mustPromote;
        const sky=this.img[ending?'town':['wood','mine','abyss','crypt'][q.act]];
        const scale=Math.max(v.w/sky.width,v.h/sky.height);
        c.drawImage(sky,640-sky.width*scale/2,360-sky.height*scale/2,sky.width*scale,sky.height*scale);
        this.fillScreen(this.grad(v.x,0,v.w,0,'#050c19fe','#081326f5','#0b1526cb','#10142053','#060f2077'));
        this.fillScreen(this.grad(0,v.y,0,v.h,'#060913ac','#06112100','#050d1a27','#040913f2'));
        const [key,cell,cols,rows]=chapterArt[ending?19:q.index];
        const panel=this.img[key];
        if(panel){
            // Edge-to-edge paintings. Keep the gutter outside the stage, including wide screens.
            const w=panel.width/cols,h=panel.height/rows;
            const dstW=v.x+v.w-535,dstH=605-v.y,zoom=Math.max(dstW/(w-18),dstH/(h-18));
            const sw=dstW/zoom,sh=dstH/zoom;
            c.drawImage(panel,(cell%cols+.5)*w-sw/2,(Math.floor(cell/cols)+.5)*h-sh/2,sw,sh,535,v.y,dstW,dstH);
            this.rect(534,v.y,304,dstH,this.grad(534,0,304,0,'#071328ff','#071328f6','#07132894','#07132800'));
            this.rect(534,v.y,dstW,162-v.y,this.grad(0,v.y,0,162-v.y,'#060d1bb6','#070f2100'));
        }
        this.motes(38,col,t);
        this.rect(v.x,446,v.w,v.y+v.h-446,this.grad(0,446,0,158,'#060e1b00','#060e1be7','#060e1b'));
        this.bell(90,62,1.06);
        this.txt(saga,130,61,26,gold,'left',820,true);
        this.txt('主线故事    /    '+chapterNumber(q)+'  ·  '+chapters.length,307,63,16,gray,'left',660);
        this.button('closeStory',1067,33,145,47,'返回   Esc',false,18);
        this.txt(['第一幕','第二幕','第三幕','终章'][q.act]+'   ·   '+acts[q.act]+'      '+levelSpan(q),72,136,19,col,'left',730);
        this.txt(q.title,68,194,52,this.grad(0,164,0,60,'#fffdf3','#ffedc7','#d6a666'),'left',900,true);
        this.diamond(77,262,6,gold);
        this.txt(resident[0],96,261,22,gold,'left',820,true);
        this.rect(162,262,474,1,this.grad(162,262,474,0,'#dcac69b5','#f2cd8e00'));
        let line='',y=293;
        for(const ch of ending?homecoming:q.intro){
            if(line.length>=26&&!'。？！、，”…'.includes(ch)){
                this.txt(line,72,y,22,ivory,'left',590,true);line='';y+=32;
            }
            line+=ch;
        }
        this.txt(line,72,y,22,ivory,'left',590,true);
        this.txt('我    “'+(ending?homeReply:q.reply)+'”',72,394,19,'#ffdb98','left',680,true);
        this.rect(72,421,3,84,col);
        this.txt(recap?'故事回顾':(mentor?'转职':q.front?'战场':q.id>=22?'秘境':'任务')+'   ·   '+(mentor?'导师试炼':q.place),93,438,20,col,'left',760,true);
        if(recap){
            this.txt(q.after,93,482,19,ivory,'left',600,true);
        }else{
            this.txt(mentor?'完成同系试炼，再点亮祭坛':mission(q,s.platform),298,438,19,ivory,'left',640);
            this.txt('主线'+rewardText(q),93,483,22,gold,'left',800);
            this.txt(q.end===maxLevel?'完成后获得称号「'+honor+'」':'完成后至少达到 Lv. '+(q.end+1),329,483,17,gray);
        }
        const held=s.story[s.hero].held;
        this.txt(recap?ending?'获得称号   ·   '+honor:'已解锁的章节可随时回顾':
            q.end===maxLevel?'已达 60 级上限，终章经验仍计入累计经验。':
            q.front?q.front.tip:held?'已暂存 '+held+' 经验，完成本章后结算':'完成本章才能进入下一等级阶段，多余经验会自动暂存',72,544,16,gray);
        this.txt('章节',72,613,17,gold,'left',700);
        chapters.forEach((entry,k)=>{
            const px=144+32*k+(entry.act*14),on=k===g.storyPage,ready=k<=g.latestPage;
            const tint=ready?colors[entry.act]:'#6d7585';
            if(k){const gap=chapters[k-1].act===entry.act?32:46;this.rect(px-gap,613,gap,1,ready?'#ba9c68':'#46516b')}
            const over=ready&&this.reg('page'+k,px-15,593,30,40);
            if(on||over)this.light(px,613,20,gold+'74');
            this.diamond(px,613,on?11:7,on||over?gold:tint);
            if(!ready||on)this.diamond(px,613,on?6:4,ink);
            if(on)this.diamond(px,613,3,ivory);
        });
        this.txt('←  →   翻阅剧情',72,665,16,gray);
        this.txt(heroes[s.hero].name+'   Lv. '+stats(s).lv,764,665,16,gray,'right');
        if(!recap)this.button('mode',847,565,232,40,(s.platform?'跳台探险':'房间战斗')+'    X  切换',false,16);
        this.button('storyStart',796,617,334,62,ending?'返回营地   Enter':recap?'回到最新章节   Enter':mentor?'选择转职方向   Enter':'前往'+q.place+'   Enter',true,21);
    }
    private gearIcon(j:number,p:number,x:number,y:number,w:number,q=0,alpha=1){
        const c=this.ctx,armor=q>=3&&p<6&&!!suits[j];
        const arm=p===6&&q>=3&&!!suits[j],row=[1,2,3,5,7,8,10,11].indexOf(j);
        const im=armor?(q===3?this.img.artifact:this.img.legend):arm?this.img.armory:this.img.equipment;
        const k=p===6?[9,9,10,11,12,12,13,14,13,15,15,15][j]:p>6?p-1:p;
        const dx=im.width/4,dy=im.height/4;
        c.save();c.globalAlpha*=alpha;
        c.globalCompositeOperation='screen';
        if(armor){
            // Vertical seams drift slightly across the two illustrations.
            const xs=q===3?[3,187,372,543,719,915,1085]:[3,200,383,545,725,924,1085];
            const ys=q===3?[1,177,356,539,717,893,1067,1250,1446]:[1,177,353,538,715,888,1055,1228,1446];
            const sx=xs[p],sy=ys[row],sw=xs[p+1]-sx,sh=ys[row+1]-sy,zoom=w/Math.max(sw,sh);
            c.drawImage(im,sx,sy,sw,sh,x+(w-sw*zoom)/2,y+(w-sh*zoom)/2,sw*zoom,sh*zoom);
        }else if(arm){
            const at=row+(q-3)*8,lines=[0,305,617,926,1254],v=Math.floor(at/4);
            c.drawImage(im,at%4*dx+1,lines[v],dx-2,lines[v+1]-lines[v],x,y,w,w);
        }else{
            c.drawImage(im,k%4*dx+1,Math.floor(k/4)*dy+1,dx-2,dy-2,x,y,w,w);
        }
        c.restore();
    }
    private wardrobe(){
        const g=this.game,s=g.save,c=this.ctx,t=g.time,j=g.gearJob,h=heroes[j],st=stats(s,j);
        const {gear}=s,row=gear.worn[j],basic=basics.includes(j),p=g.gearSlot,q=g.gearGrade;
        const id=g.inspected,own=gear.stock.includes(id),color=tones[q],on=row[p]===id,active=s.hero===j;
        const cap=maxGrade(s,st.lv,j),ok=active&&wearable(s,id,st.lv),family=suits[j];
        this.fillScreen('#040c1bed');this.light(228,340,388,h.tint+'26');
        this.txt('装备库',45,51,36,ivory,'left',850,true);
        this.txt('破甲  '+st.gear.pen+'    ·    '+gear.stock.length+' 件',182,56,16,gold);
        if(g.ttl<=0)this.txt('防具和武器限本职业    ·    首饰全职业共享    ·    重复装备自动换成金币',640,55,16,gray,'center');
        this.button('gearExit',1082,29,157,46,'返回   Esc',false,18);
        const plate=(x:number,w:number)=>this.box(x,98,w,573,this.grad(0,98,0,573,'#192943ee','#0a1427eb','#0d1b2ff0'),'#8e7b5c',13);
        plate(37,386);plate(438,398);plate(851,392);
        this.button('gear-',57,116,51,36,'‹',false,25);this.button('gear+',352,116,51,36,'›',false,25);
        this.txt(h.name+'   Lv. '+st.lv,230,133,24,h.tint,'center',800,true);
        this.txt(active?'当前出战':unlockedJob(s,j)?'职业预览':'未解锁  ·  职业预览',230,168,15,active?gold:gray,'center',650);
        this.light(227,348,178,h.tint+'37');
        this.oval(230,468,100,13,'#010418b0',h.tint+'44');
        c.save();c.translate(230,467);c.scale(1.46,1.46);
        this.fighter(j,{action:'idle',phase:t%2.4/2.4,time:t,fx:false});c.restore();
        [0,1,2,3,4,6,5,7,8,9].forEach((n,i)=>{
            const x=i<5?58:350,y=182+67*(i%5),worn=row[n],col=worn<0?'#5d6f8b':tones[quality(worn)];
            let k=worn>=0?quality(worn):0;
            if(worn<0)for(let r=0;r<=cap;r++)if(gear.stock.includes(codeFor(j,n,r)))k=r;
            const hot=this.reg('slot'+(5*n+k),x-3,y-3,59,65);
            this.box(x,y,52,48,worn<0?'#080e20':col+'26',hot||p===n?ivory:col,6);
            this.gearIcon(j,n,x+5,y+3,42,quality(worn),worn<0?.26:1);
            this.txt(slots[n],x+26,y+57,13,col,'center',600);
        });
        this.line(61,525,338);
        const info=[['攻击',st.atk],['生命',st.hp],['暴击',(13+st.gear.crit+(s.kits[j].includes(4)?7:0))+'%'],['减伤',st.gear.resist+'%']];
        info.forEach(([name,v],i)=>{
            const x=91+i*92;
            this.txt(name,x,548,15,gray,'center');this.txt(v,x,573,21,ivory,'center',750,true);
        });
        if(active)this.button('best',66,602,327,47,'按品质一键穿戴   F',false,18);
        else this.txt('在职业面板切换出战后可穿戴',230,625,17,gray,'center');
        this.txt('部位',487,134,16,gray,'center',700);
        grades.forEach((name,i)=>this.txt(name,554+i*60,134,17,tones[i],'center',800,true));
        this.line(454,157,365);
        slots.forEach((name,n)=>{
            const y=184+n*46;
            if(n===7)this.rect(457,y-23,359,1,'#7e725a');
            this.txt(name,487,y,16,n===p?gold:n>=7?'#93e7e5':gray,'center',650);
            for(let r=0;r<5;r++){
                const x=554+r*60,item=codeFor(j,n,r),col=tones[r];
                const got=gear.stock.includes(item),selected=n===p&&r===q,worn=row[n]===item;
                if(basic&&n<7&&r>1){
                    this.rect(x-7,y,14,1,'#3d4c66');continue;
                }
                const hot=this.reg('slot'+(5*n+r),x-26,y-21,52,42);
                this.box(x-23,y-19,46,38,selected||hot?col+'48':got?col+'1f':'#060f21',selected?ivory:got?col:'#334259',5);
                if(selected)this.box(x-25,y-21,50,42,null,col,6);
                this.gearIcon(j,n,x-16,y-16,32,r,got?1:selected?.63:.17);
                if(worn)this.diamond(x+18,y+13,5,'#78ffdb');
                const plus=enhancement(gear,item);
                if(plus){this.box(x-22,y+2,28,16,'#050c1ce8',null,3);this.txt('+'+plus,x-8,y+10,13,gold,'center',830)}
            }
        });
        this.line(454,628,365);
        this.diamond(491,648,5,'#78ffdb');
        this.txt('已穿戴       暗格可预览       横线为无此装备',506,648,14,gray);
        this.light(927,171,114,color+'32');
        this.box(875,125,96,96,'#040919',color,12);
        this.gearIcon(j,p,882,132,82,q);
        this.txt(itemName(id),989,146,22,color,'left',820,true);
        this.txt(grades[q]+'  ·  '+(p>=7?'通用首饰':h.name+'专属'),989,179,16,ivory,'left',650);
        this.txt((on?'穿戴中':own?'已收集':'尚未获得')+(own?'    强化 +'+enhancement(gear,id):''),989,205,15,on||own?'#88ebcc':gray);
        const a=attributes(id,enhancement(gear,id));
        const vals=[a.atk?'攻击 +'+a.atk:'',a.hp?'生命 +'+a.hp:'',a.crit?'暴击 +'+a.crit+'%':'',a.resist?'减伤 +'+a.resist+'%':''];
        this.txt(vals.filter(Boolean).concat('破甲 +'+penetration(id)).join('  '),1047,254,16,ivory,'center',750);
        const match=p<6&&q>=3,comparison=on?'已穿戴此件':row[p]>=0?'当前穿戴  ·  '+itemName(row[p]):'当前部位空闲';
        this.txt(comparison,1047,284,15,gray,'center');
        this.line(873,310,348);
        if(family){
            const tier=match?q:st.gear.counts[4]>st.gear.counts[3]?4:3,num=st.gear.counts[tier],leg=tier===4;
            this.txt(family[tier-3],878,339,23,tones[tier],'left',820,true);
            this.txt(grades[tier]+'    '+num+' / 6',1215,340,17,tones[tier],'right',730);
            const bonuses=['生命上限 +'+(leg?200:120),'攻击 +'+(leg?40:24),family[tier-1]];
            bonuses.forEach((bonus,k)=>{
                const need=(k+1)*2,co=num>=need?'#87ffcf':'#a6b6ce';
                this.diamond(882,377+k*32,4,co);
                this.txt(need+' 件',897,377+k*32,16,co,'left',750);
                this.txt(bonus,946,377+k*32,bonus.length>17?14:15,co);
            });
            this.txt('仅同套六个防具部位计数，武器和首饰除外',1047,474,15,gray,'center');
        }else{
            this.txt('基础职业  ·  普通与魔法',1047,345,21,gold,'center',800,true);
            this.txt('18 级完成转职任务后可穿戴稀有装备',1047,385,17,gray,'center');
            this.txt('转职且达到 20 级后开放神器与传奇',1047,418,17,gray,'center');
            this.txt('点左侧职业箭头，预览各分支的专属套装',1047,459,15,'#96e6dc','center');
        }
        this.line(873,496,348);
        this.txt('普通首领    神器 3%    ·    传奇 0.5%',1047,522,16,tones[3],'center',650);
        this.txt('史诗首领    神器 85%    ·    传奇 15%',1047,552,16,tones[4],'center',650);
        this.txt('小怪最高稀有  ·  高品质限转职后 20 级起',1047,579,14,gray,'center');
        const label=!active?'预览其他职业':q>cap?'未达到穿戴条件':!own?'尚未获得':on?'卸下    Enter':'穿戴    Enter';
        this.button('wear',877,602,181,47,label,ok&&!on,17);
        this.button('forge',1067,602,150,47,'强化   K',ok&&on,17);
        this.txt('A / D  切换职业预览      ·      方向键  选择装备      ·      Enter  穿戴或卸下',640,695,15,gray,'center');
    }
    private raids(){
        const g=this.game,s=g.save,t=g.time,c=this.ctx,st=stats(s),lv=st.lv,open=epicReady(s,lv);
        this.fillScreen('#050b19eb');this.motes(58,'#ffcd84',t);
        this.txt('史诗讨伐',55,63,38,ivory,'left',870,true);
        this.txt('转职职业  Lv. 50  开放',258,70,19,gold,'left',670);
        const pen=st.gear.pen,armor=armorAt(50),loss=reduction(throughput(pen,armor)),regen=recovery(pen,armor);
        this.txt('破甲 '+pen+' / '+armor+(loss?'   减伤 '+loss+'%':''),586,regen?52:67,17,loss?'#ffae7c':'#97edcd','center',700);
        if(regen)this.txt('首领每 5 秒回复 '+regen+'% 生命',586,79,15,'#ffae7c','center');
        this.txt(heroes[s.hero].name+'    Lv. '+lv,884,62,20,ivory,'right',750);
        this.button('gear',914,39,139,46,'装备  U',false,18);
        this.button('road',1067,39,158,46,'返回  Esc',false,18);
        for(let i=0;i<3;i++){
            const x=48+401*i,y=118,w=382,center=x+w/2,co=['#de9cff','#9ebfff','#ffb46b'][i];
            const hot=g.hoverX>x&&g.hoverX<x+w&&g.hoverY>y&&g.hoverY<612;
            this.box(x,y,w,497,this.grad(0,y,0,497,'#1c273f','#0f192c','#091122'),hot||i===g.epicIndex?gold:'#776550',15);
            c.save();c.beginPath();c.rect(x+5,y+10,w-10,298);c.clip();
            const bg=this.img[['wood','mine','abyss'][i]];
            c.globalAlpha=.45;c.drawImage(bg,x-132,y,650,360);c.globalAlpha=1;
            this.rect(x,y,w,308,this.grad(0,y,0,308,'#030a1cb0','#0b10251a','#0f192cff'));
            this.light(center,284,183,co+'66');this.oval(center,393,126,15,'#02091ac4');
            c.translate(center,395);c.scale(1.43,1.43);
            beast(c,this.img,66+i,{action:'idle',phase:t/2.4%1,time:t});c.restore();
            this.txt(regions[i],center,154,20,co,'center',800,true);
            this.txt(enemyName(66+i),center,440,27,ivory,'center',850,true);
            this.txt(['蛛网围猎','晶潮合拢','熔火追猎'][i]+'    ·    击败 '+s.gear.wins[i]+' 次',center,480,17,co,'center');
            this.line(x+39,509,w-78);
            this.button('raid'+i,x+45,535,w-90,54,open?'发起讨伐':'转职后 50 级开放',open&&g.epicIndex===i,20);
            this.reg('raid'+i,x,y,w,410);
        }
        this.txt('每次胜利必得 1 件装备     ·     神器 85%     /     传奇 15%',640,650,20,gold,'center',760,true);
        this.txt('防具和武器随机归属八个转职职业，首饰通用。可重复挑战，不改变普通副本进度。',640,686,16,gray,'center');
    }
    private jobs(){
        const g=this.game,s=g.save,id=g.job,base=roots[s.hero],t=g.time,lv=stats(s,base).lv;
        const ids=branches(s.hero),c=this.ctx,[stage,name]=trials[id],state=s.trials[id],can=canVisit(s,stage);
        this.fillScreen('#050d1ce7');
        this.txt('导师   ·   瑟琳',862,58,18,gold,'right',700);
        this.oval(921,56,38,38,ink,gold);c.save();c.clip();
        c.drawImage(this.img.residents,157,506,153,151,881,18,80,80);c.restore();
        this.txt('转职试炼',55,58,36,ivory,'left',850,true);
        this.txt(heroes[base].name+'    Lv. '+lv+'   /   18',268,63,20,lv>=18?'#a3ffdc':gold);
        this.button('road',1036,32,191,47,'返回街区   Esc',false,18);
        this.line(50,104,1180);
        this.box(51,131,469,507,'#0c1b31','#928164',12);
        c.save();c.clip();
        c.drawImage(this.img.town,-435,131,1521,507);
        this.rect(51,131,469,508,this.grad(0,131,0,508,'#0a1631af','#0b152355','#061026ed'));
        this.light(288,385,222,heroes[id].tint+'68');
        stamp(c,this.img,154,287,537,272,61,0,.99);
        c.translate(285,539);c.scale(1.84,1.84);
        this.fighter(id,{action:'idle',phase:t/2.4%1,time:t,fx:false});c.restore();
        this.txt(heroes[id].name,285,583,32,ivory,'center',850,true);
        this.txt(heroes[id].kind,285,617,16,heroes[id].tint,'center',650);
        const width=665/ids.length;
        ids.forEach((j,k)=>{
            const x=556+k*width,on=j===id;
            this.reg('trial'+j,x,132,width-10,96);
            this.box(x,132,width-10,96,on?'#4e392a':'#192a43',on?gold:'#566887',9);
            this.portrait(j,x+5,140,78,80);
            this.txt(heroes[j].name,x+97,165,21,ivory,'left',800,true);
            this.txt(['未接取','进行中','待交付','已转职'][s.trials[j]],x+97,198,16,on?gold:gray);
        });
        this.txt(name,561,283,32,gold,'left',850,true);
        this.txt('使用  '+heroes[base].name+'    ·    '+stageCode(stage)+'   '+titles[stage],563,340,21,ivory,'left',750);
        this.txt(trialHint(id,s.platform),563,385,21,'#b7f5e1','left',700);
        this.line(554,423,651);
        this.txt(g.mustPromote?'主线转职   ·   接取后再按 Enter 直接开始试炼。':'接取后完成目标，回到导师处交付。',562,464,18,ivory);
        this.txt(g.mustPromote?'交付后继承等级，铜锤会为你打造 +3 稀有武器。':'继承等级，获赠未强化的本职业魔法武器。',562,501,17,gray);
        this.txt(lv<18?'击败副本首领并完成试炼，转职时获得专属魔法武器。':'已解锁的职业可在冒险公会自由切换。',562,533,17,gray);
        const label=state===3?'切换至'+heroes[id].name:base!==s.hero?'切换至'+heroes[base].name:lv<18?'基础职业达到 18 级后开放':
            state===2?'交付任务并转职':state===1?g.mustPromote?'开始转职试炼   Enter':can?'前往试炼入口':'需要先开放 '+stageCode(stage):'接取试炼';
        this.button('jobAction',557,571,654,66,label,lv>=18||state===3,22);
        this.txt('←  →   选择转职方向       Enter   确认       T   寻找导师',640,685,17,gray,'center');
    }
    private forge(){
        const g=this.game,s=g.save,c=this.ctx,bag=s.gear,id=g.forgeItem,ids=g.forgeList;
        const item=id>=0,req=recipe(bag,item?id:0),{rank,goal,gold:price,rate,amount,kind,cores}=req;
        const can=item&&rate>0&&s.gold>=price&&bag.materials[kind]>=amount&&bag.materials[4]>=cores;
        const mint='#95efce',warn='#ffa68a',co=item?tones[quality(id)]:gold;
        this.fillScreen('#060c19f2');
        this.light(292,286,400,'#d163322c');this.motes(36,'#ffc381',g.time);
        this.txt('锻造工坊',47,54,36,ivory,'left',850,true);
        this.txt(heroes[s.hero].name+'   ·   Lv. '+stats(s).lv,249,59,20,gold);
        this.txt('强化只作用于当前装备    ·    失败不降级，无保底',658,59,16,gray,'center');
        this.coin(948,55,12);this.txt(s.gold,973,56,20,gold,'left',750);
        this.button('forgeExit',1081,31,152,46,'返回   Esc',false,17);
        this.box(42,104,552,444,this.grad(0,104,0,444,'#2c2830','#181f30','#0e192c'),'#a48557',14);
        c.save();c.globalAlpha=.28;
        c.drawImage(this.img.landmarks,5,647,385,337,132,106,366,292);c.restore();
        this.light(316,241,152,'#fa863f55');
        this.button('forgePrev',69,205,52,55,'‹',false,29);
        this.button('forgeNext',515,205,52,55,'›',false,29);
        if(item){
            const p=slotOf(id),q=quality(id),worn=bag.worn[s.hero][p]===id;
            this.txt(grades[q]+'    '+slots[p]+(worn?'    已穿戴':'    库存')+'      '+(ids.indexOf(id)+1)+' / '+ids.length,318,136,16,co,'center',700);
            this.oval(318,230,74,74,'#100e18dd',co,1.4);
            this.oval(318,230,68,68,co+'22',co+'85');
            this.gearIcon(s.hero,p,259,171,118,q);
            this.txt(itemName(id)+'    +'+rank,318,331,26,co,'center',850,true);
            const now=attributes(id,rank),next=attributes(id,goal);
            const delta=[next.atk!==now.atk?'攻击  '+now.atk+' → '+next.atk:'',next.hp!==now.hp?'生命  '+now.hp+' → '+next.hp:''].filter(Boolean);
            this.txt(rate?delta.join('     '):'强化已满',318,369,19,mint,'center',700);
            this.line(68,395,496);
            this.txt(rate?'成功率   '+rate+'%':'已达上限',79,428,19,gold,'left',800);
            if(rate){
                this.coin(85,467,10);this.txt(price+' 金币',105,467,17,s.gold>=price?ivory:warn);
                this.txt(materials[kind]+' ×'+amount+(cores?'    核心 ×'+cores:''),78,507,16,gray);
            }
            this.button('upgrade',293,410,272,60,rate?'强化至 +'+goal+'    Enter':'已达 +20',can,20);
            const issue=rate&&!can?(s.gold<price?'金币不足':'所需材料不足'):'';
            this.txt(issue||'每次尝试均消耗所列费用',428,501,15,issue?warn:gray,'center');
        }else{
            this.txt('尚无可强化的装备',318,267,25,ivory,'center',800,true);
            this.txt('进入苔痕前哨，击败狼人获得第一把武器',318,327,17,gray,'center');
            this.button('source0',162,414,312,57,'前往副本手册   F',true,19);
        }
        this.box(615,104,624,444,this.grad(0,104,0,444,'#1a293c','#0b1527'),'#766854',14);
        this.txt('材料仓库',643,142,24,ivory,'left',800,true);
        this.txt('持有 / 消耗',893,144,16,gold,'center');
        this.txt('点击前往掉落副本',1208,144,16,gray,'right');
        this.line(640,171,572);
        materials.forEach((name,k)=>{
            const y=209+k*68,src=g.sourceFor(k),col=mineralColors[k],count=bag.materials[k];
            const need=!item||!rate?0:k===kind?amount:k===4?cores:0;
            const hot=this.reg('source'+k,632,y-31,592,62);
            const who=sourceEnemy(src,k);
            this.box(632,y-30,592,60,hot?'#334664':need?col+'15':'#111f32',hot?gold:need?col+'88':'#273954',6);
            this.rect(634,y-21,3,42,col);
            this.txt(name,654,y-9,18,col,'left',740);
            this.txt(['武器、手套','上衣、下装','头部、肩部、腰带','戒指、项链、手镯','强化至 +7 起'][k],654,y+14,13,gray);
            this.txt(count+(need?' / '+need:''),889,y,19,count<need?warn:need?mint:ivory,'center',730);
            this.txt(stageCode(src)+'  '+dungeonName(src),990,y-10,16,ivory,'left',700);
            this.txt(enemyName(who)+(k===4?'  ·  首领':''),990,y+14,13,gray);
            this.txt('›',1200,y,23,gold,'center');
        });
        this.txt('← →  切换装备       F  定位所需材料       首领掉落淬火核心',927,526,15,gray,'center');
        this.box(43,566,1196,119,'#101c2c','#6e6049',10);
        this.txt('强化概率',68,594,18,gold,'left',750);
        this.txt(g.forgeNote||'按目标等级独立判定，失败保留装备和原强化等级',1208,594,17,g.forgeNote?(g.forgeSuccess?mint:warn):gray,'right',700);
        chances.forEach((v,i)=>{
            const x=87+i*58,on=item&&i===rank;
            if(on)this.box(x-27,611,54,65,'#71512c80',gold,6);
            this.txt('+'+(i+1),x,630,16,on?ivory:gray,'center',650);
            this.txt(v+'%',x,656,16,on?gold:i<3?mint:i<10?'#e9ca99':'#ef9b90','center',750);
        });
    }
    home() {
        const c = this.ctx, g = this.game, s = g.save, id = s.hero, h = heroes[id], st = stats(s), t = g.time;
        const v=this.v;
        this.rect(v.x, v.y, 450-v.x, v.h, this.grad(0, 0, 450, 0, '#050c1cf9', '#0a162ad9', '#0d182e00'));
        this.rect(v.x, 500, v.w, v.h+v.y-500, this.grad(0, 500, 0, 220, '#070c1900', '#050c1fc9'));
        this.rect(685, v.y, v.x+v.w-685, v.h, this.grad(685, 0, 390, 0, '#09132500', '#081225ec', '#060d1dfc'));
        this.motes(67, '#ffe39c', t);
        const px = 540, py = 589;
        this.oval(px, py, 135, 19, '#0e0d23a3');
        c.save();
        c.translate(px + Math.max(0, g.intro) * 92, py);
        c.globalAlpha = clamp(1 - g.intro * 3, 0, 1);
        const scale=2.5; // Same camera for all twelve classes.
        c.scale(scale,scale);
        this.fighter(id,{action:'idle',phase:t%2.4/2.4,time:t,skeleton:g.bones});
        c.restore();
        this.light(553, 573, 94, h.tint + '28');
        // Guild crest
        this.poly([36, 43, 60, 31, 84, 43, 80, 77, 60, 97, 40, 77], '#101d37', gold, 2);
        this.poly([42, 47, 60, 38, 78, 47, 74, 74, 60, 89, 46, 74], null, '#bc8d52');
        this.poly([60, 44, 66, 57, 60, 80, 54, 57], null, gold, 2);
        this.poly([48, 64, 48, 58, 60, 64, 72, 58, 72, 64], null, gold, 2, false);
        this.txt('魔物战争', 95, 64, 55, this.grad(0, 32, 0, 61, '#fff8e2', '#f9dfaa', '#c79550'), 'left', 900, true);
        this.txt('M  O  N  S  T  E  R     W  A  R', 100, 110, 12, '#eed4a2', 'left', 650, true);
        this.line(35, 138, 290);
        this.txt(h.name, 38, 196, h.name.length >= 5 ? 39 : 47, ivory, 'left', 900, true);
        this.txt('Lv. ' + st.lv, 40, 249, 24, gold, 'left', 800, true);
        this.txt(h.kind, 137, 250, 18, '#e1eaff');
        this.rect(40, 275, 254, 5, '#34425b');
        this.rect(40, 275, 254 * (st.lv >= maxLevel ? 1 : st.xp / needed(st.lv)), 5, '#ffda8f');
        const held=s.story[id].held;
        this.txt(held?'已暂存 '+held:'经验', 40, 299, 15, held?gold:gray);
        this.txt(st.lv >= maxLevel ? '已满级' : st.xp + ' / ' + needed(st.lv), 294, 299, 15, gray, 'right');
        this.txt('生命', 40, 344, 18, gray);
        this.txt(st.hp, 90, 344, 25, ivory, 'left', 700, true);
        this.txt('攻击', 182, 344, 18, gray);
        this.txt(st.atk, 234, 344, 25, ivory, 'left', 700, true);
        this.line(29, 379, 276);
        h.skills.forEach(([name,icon],i)=>{
            const x=39+i*(h.skills.length===6?46:55),r=s.skills[id][i];
            c.save();c.globalAlpha=r?1:.34;this.icon(icon,x,397,46,true);c.restore();
            this.oval(x+23,420,23,23,null,r?gold:'#697284',1.3);
            this.txt(keyFor(s,i),x+23,459,15,r?ivory:gray,'center',750);
            if(this.reg('book',x,394,h.skills.length===6?46:52,80))this.txt(name,164,486,16,gold,'center',700);
        });
        this.button('book',39,501,255,48,'战技研习  H    ·    '+points(s)+' 点',points(s)>0,18);
        this.line(27, 566, 284);
        this.txt('武器  +' + st.rank, 40, 604, 20, gold, 'left', 700, true);
        this.coin(208,604,10);this.txt(s.gold,230,604,17,ivory);
        this.button('forge',39,632,255,53,'装备强化   K',false,21);
        const usable=jobOrder.filter(n=>unlockedJob(s,n));
        this.reg('hero'+usable[(usable.indexOf(id)+1)%usable.length],365,120,348,478);
        this.button('gear',365,68,145,44,'装备   U',false,18);
        this.button('epics',522,68,181,44,'史诗讨伐   L',false,18);
        this.line(397, 641, 286);
        this.button('bones',349,650,110,44,g.bones?'隐藏  B':'敌骨架  B',false,16);
        this.button('practice',470,650,116,44,'训练场  G',false,16);
        this.button('relic',597,650,130,44,'遗物符文 J',s.relics.some(Boolean)&&!s.kits[id].length,16);
        // Selection rail
        const ox = 797;
        // The native menu capsule can occupy the last two header slots.
        const end=Math.min(1235,v.header);
        const narrow=end-ox<414;
        if(!narrow) this.txt('出战阵容', ox, 54, 32, ivory, 'left', 850, true);
        const start=Math.min(end-252,narrow?ox:983);
        this.box(start,34,125,38,'#060e1b99','#95826988',14);
        this.coin(start+20,53,12);
        this.txt(s.gold,start+103,53,21,gold,'right',650);
        this.roundBtn('sound',start+163,53,s.sound?'音':'静');
        this.roundBtn('help',start+227,53,'?');
        this.rect(ox, 92, 437, 1, this.grad(ox, 92, 438, 0, '#e8c387', '#e8c38733'));
        this.diamond(ox, 92, 4);
        for (let slot = 0; slot < 12; slot++) {
            const i=jobOrder[slot],locked=!unlockedJob(s,i);
            const x = ox + slot % 4 * 112, y = 114 + Math.floor(slot / 4) * 128, w = 101, hh = 115, on = id === i, hot = this.reg('hero' + i, x, y, w, hh);
            const col = on ? '#ffda87' : hot ? '#fff3c9' : '#867a70';
            c.save();
            if (on) {
                c.shadowBlur = 15;
                c.shadowColor = '#ffb63788';
            }
            this.box(x, y, w, hh, on ? '#79572d' : '#101e35', col, 8);
            c.restore();
            c.save();
            this.box(x + 3, y + 3, w - 6, hh - 6, '#11213b', null, 6);
            c.clip();
            this.portrait(i, x + 3, y + 3, w - 6, hh - 6);
            this.rect(x, y + 62, w, hh - 62, this.grad(x, y + 62, 0, 51, '#04081200', on ? '#482b0dda' : '#050d20da', on ? '#55320c' : '#050d20'));
            c.restore();
            if(locked){
                this.box(x+3,y+3,w-6,hh-6,'#03081b94',null,6);
                this.box(x+8,y+54,w-16,25,'#091326e3','#957f60',5);
                this.txt(s.trials[i]===2?'待交付':s.trials[i]===1?'试炼中':'转职 Lv.18',x+w/2,y+67,13,gold,'center',650);
            }
            this.txt(heroes[i].name, x + w / 2, y + 96, heroes[i].name.length >= 5 ? 15 : 17, on ? '#ffe59b' : ivory, 'center', 700, true);
            if (on) {
                this.box(x + 2, y + 2, w - 4, hh - 4, null, '#ffd581', 7);
                this.poly([x + 70, y + 1, x + 94, y + 1, x + 100, y + 7, x + 100, y + 31], '#ffdc8c');
                this.poly([x + 83, y + 10, x + 87, y + 14, x + 94, y + 6], null, '#593119', 2.5, false);
            }
        }
        const i = g.mainQuest?.front?s.stage:g.mainQuest?.id??s.stage;
        this.reg('journey', ox, 511, 437, 83);
        c.save();
        this.box(ox, 511, 437, 83, '#1b263e', null, 8);
        c.clip();
        const region=regionId(parentGate(i));
        const bg = this.img[['wood', 'mine', 'abyss', 'wood'][region]];
        c.drawImage(bg, 0, 20, bg.width, bg.height * .38, ox, 511, 437, 105);
        this.rect(ox, 511, 437, 83, this.grad(ox, 511, 437, 0, '#051224ee', '#07102199', '#030a17e8'));
        c.restore();
        this.box(ox, 511, 437, 83, null, '#a39172', 8);
        this.txt(regions[region], 817, 535, 15, colors[region], 'left', 650);
        this.txt(stageCode(i) + '   ' + dungeonName(i), 817, 568, 24, ivory, 'left', 800, true);
        this.txt('副本手册   M', 1214, 554, 18, gold, 'right', 600);
        const hotMode=this.reg('difficulty',ox,611,143,73);
        const accent=s.veteran?'#ffb16c':'#b6f5e5';
        this.box(ox,611,143,73,this.grad(0,611,0,73,hotMode?'#47506b':s.veteran?'#66301e':'#183c4b','#0b1526'),accent,9);
        this.txt(s.veteran?'强敌  V':'标准  V',ox+71,636,22,accent,'center',800,true);
        this.txt(s.veteran?'金币 +35%':'切换难度',ox+71,664,14,ivory,'center');
        this.button('road',ox+156,611,281,73,'返回大世界',true,26);
        this.button('jobs',385,23,311,44,'转职导师    T',false,18);
        this.button('story',393,594,283,43,g.mainQuest?'主线   '+g.mainQuest.title+'   Q':honor+'   ·   剧情回顾   Q',false,17);
    }
    roundBtn(action: string, x: number, y: number, label: string) {
        const hot = this.reg(action, x - 25, y - 25, 50, 50);
        this.oval(x, y, 21, 21, hot ? '#344467' : '#111e36', '#c5a877', 1.3);
        if (action === 'sound') {
            this.poly([x - 10, y - 3, x - 6, y - 3, x, y - 9, x, y + 9, x - 6, y + 3, x - 10, y + 3], gold);
            if (this.game.save.sound) {
                for (let r of [6, 10]) {
                    const c = this.ctx;
                    c.beginPath();
                    c.arc(x, y, r, -.78, .78);
                    c.strokeStyle = gold;
                    c.lineWidth = 1.6;
                    c.stroke();
                }
            }
            else {
                this.poly([x + 4, y - 4, x + 11, y + 4], null, gold, 2);
                this.poly([x + 11, y - 4, x + 4, y + 4], null, gold, 2);
            }
        }
        else
            this.txt(label, x, y, 23, ivory, 'center', 700, true);
    }
    book(){
        const g=this.game,s=g.save,h=heroes[s.hero],c=this.ctx,t=g.time;
        this.fillScreen('#040b1ce6');
        const st=stats(s);
        this.txt('战技研习',58,61,37,ivory,'left',850,true);
        this.txt(h.name+'   /   Lv. '+stats(s).lv,251,66,20,h.tint,'left',600);
        if(awakened(s))this.txt('共鸣  ·  '+echoes[s.hero],647,64,17,gold,'center',700);
        this.txt('可用技能点   '+points(s),1004,63,22,gold,'right',800);
        this.button('home',1042,37,185,46,'返 回    Esc',false,17);
        this.line(52,105,1176);
        const labels=['壹','贰','叁','肆','伍']
        this.light(203,350,262,h.tint+'33');
        const k=Math.max(0,g.bookRow),sun=h.skills[k][1]===sunId,phase=(t%2)/(sun?duration.skill6:1.22);
        const scale=sun?.76:s.hero===2?1.24:1.38;
        c.save()
        if(sun){c.beginPath();c.rect(25,112,335,420);c.clip()}
        c.translate(sun?106:s.hero===2?148:185,514);c.scale(scale,scale);
        this.fighter(s.hero,{action:phase>=1?'idle':('skill'+(k+1)) as Action,phase:phase%1,time:t,skeleton:g.bones})
        if(sun)sunPreview(c,phase,211);
        c.restore();
        this.txt('演示  /  '+h.skills[k][0],197,552,21,gold,'center',750,true);
        this.button('practice',66,598,261,61,'训练场   Enter',true,23);
        h.skills.forEach(([name,icon,,kind,desc],i)=>{
            const step=bookStep(s.hero),y=123+i*step,r=s.skills[s.hero][i],x=369,cd=skillTime(s,i,r);
            const compact=step<91;
            this.box(x,y,855,step-10,i===k?'#20314eeb':'#0b1629e1',i===k?'#b69765':'#495269',6);
            this.rect(x+3,y+9,3,step-28,icon===sunId?'#ffdc63':spells[icon].main);
            this.icon(icon,x+15,y+(compact?5:12),56);
            this.txt(keyFor(s,i),x+20,y+(compact?53:60),16,ivory,'center',850);
            this.txt(name,x+89,y+25,22,ivory,'left',750,true);
            this.txt(['起手','进阶','连携','强攻','终结','奥义'][i],x+263,y+25,15,h.tint,'left',690);
            this.txt(desc,x+89,y+(compact?49:56),16,gray);
            for(let j=0;j<3;j++)this.diamond(x+465+j*19,y+25,6,j<r?gold:'#495872');
            const unlock=skillLevels[i][r],locked=r<3&&st.lv<unlock;
            this.txt(r?labels[r-1]+' 阶':'未习得',x+484,y+(compact?49:56),15,r?gold:gray,'center');
            this.txt(cd+' 秒',x+611,y+25,18,h.tint,'center',700);
            this.txt('Lv. '+skillLevels[i][0]+' 习得',x+611,y+(compact?49:55),14,gray,'center');
            if(locked)this.txt('Lv. '+unlock+(r?' 升阶':' 解锁'),x+765,y+(step-10)/2,16,'#afbcd1','center',650);
            else if(r<3)this.button('learn'+i,x+689,y+(step-59)/2,149,49,(r?'强化':'学习')+'   '+(i+1),points(s)>0,18);
            else this.txt('已精通',x+765,y+(step-10)/2,19,gold,'center',650);
        });
        this.button('resetSkills',1054,592,170,43,'重置技能点',false,16);
        this.button('resetBar',1054,645,170,43,'恢复默认键位',false,16);
        this.txt('每升 3 级获得 1 点。升阶使战技伤害提高 12%，冷却缩短 4%。',373,611,17,ivory);
        this.txt('鼠标移到战技上，按下方字母换键。数字 1 – '+h.skills.length+' 分配技能点。',373,646,16,gray);
        keysPC.forEach((letter,i)=>{
            const x=374+i*52+(i>=6?20:0),skill=s.bars[s.hero][i],on=skill===g.bookRow&&skill>=0;
            this.box(x,667,46,32,skill<0?'#081426':on?'#563c1d':'#203653',on?gold:skill<0?'#33455d':'#61869f',5);
            this.txt(letter,x+23,683,16,on?gold:skill<0?'#8597af':ivory,'center',750);
        });
    }
    journey(){
        const g=this.game,c=this.ctx,s=g.save,st=stats(s),t=g.time,r=g.chapter,id=g.focus,co=colors[r];
        const gate=parentGate(id),lv=entryLevel(id),open=canVisit(s,id),boss=dungeonBoss(id),done=cleared(s,id);
        const pen=st.gear.pen,armor=armorAt(lv),loss=reduction(throughput(pen,armor)),regen=recovery(pen,armor);
        const [rule,tip]=encounters[id],img=this.img[['wood','mine','abyss'][r]];
        this.fillScreen('#040e1df1');
        this.light(348,325,553,co+'14');
        this.txt('副本手册',43,53,37,ivory,'left',900,true);
        this.txt(heroes[s.hero].name+'   Lv. '+st.lv,243,57,21,heroes[s.hero].tint,'left',800,true);
        this.button('mode',461,28,218,47,s.platform?'跳台探险    X':'房间战斗    X',false,18);
        this.button('suggest',697,28,178,47,'适级副本   R',false,18);
        this.button('gear',889,28,159,47,'装备   U',false,18);
        this.button('home',1063,28,171,47,'返回   Esc',false,18);
        districts.forEach((ids,n)=>{
            const x=43+n*236,on=r===n,col=colors[n];
            const hot=this.reg('tab'+n,x,102,223,61);
            this.box(x,102,223,61,on?col+'27':hot?'#253852':'#101e32',on?col:'#4a6076',9);
            this.txt(regions[n],x+111,122,21,on?col:ivory,'center',780,true);
            this.txt('Lv. '+entryLevel(ids[0])+' – '+(n===2?60:20+n*20),x+111,146,14,on?col:gray,'center',600);
        });
        g.listed.forEach((n,k)=>{
            const x=43+Math.floor(k/6)*354,y=183+76*(k%6),can=canVisit(s,n),on=n===id,won=cleared(s,n);
            const active=this.reg('node'+n,x,y,341,65),hint=encounters[n][0];
            const col=on?gold:can?co:'#75879d';
            this.box(x,y,341,65,on?this.grad(x,y,341,0,'#553e29','#231f28'):active?'#273a53':can?'#14283c':'#101b2c',on?gold:active?ivory:can?'#455d72':'#2a384f',9);
            this.rect(x+8,y+12,2,41,col);
            this.txt(stageCode(n),x+49,y+32,17,col,'center',760,true);
            this.rect(x+85,y+13,1,38,col+'66');
            this.txt(dungeonName(n),x+102,y+21,19,can||on?ivory:'#a0aebe','left',780,true);
            this.txt(hint,x+102,y+46,14,can?gray:'#8696ab');
            const state=!can?'未开放':g.mainQuest?.id===n&&!g.mainQuest.front&&!g.mustPromote?'主线':won?'已通关':g.suggested===n?'推荐':n>=22?'秘境':'可进入';
            this.txt(state,x+318,y+32,15,!can?'#93a1b7':state==='主线'||state==='推荐'?gold:co,'right',710);
        });
        this.txt('副本进度    '+ladder.filter(n=>cleared(s,n)).length+' / 31',44,656,17,co,'left',700);
        this.button('story',229,638,154,38,g.mainQuest?'主线剧情   Q':'剧情回顾   Q',false,16);
        if(armorAt(entryLevel(g.suggested))>pen){
            const farm=g.farming;
            this.button('farm',396,638,341,38,'刷装备   F     '+stageCode(farm)+'  '+dungeonName(farm),false,16);
        }else this.txt('击败敌人获得金币与装备   ·   可重复挑战',734,656,16,gray,'right');
        const x=767,y=102,w=468;
        this.box(x,y,w,565,'#0c182c','#b79b69',14);
        c.save();c.beginPath();c.rect(x+5,y+10,w-10,222);c.clip();
        c.globalAlpha=.76;c.drawImage(img,x-18,y,w+36,268);c.globalAlpha=1;
        this.rect(x,y,w,232,this.grad(x,y,0,232,'#051128dc','#09132734','#0c182cff'));
        this.light(1000,233,158,co+'48');this.oval(1001,298,111,12,'#03091bb5');
        c.translate(1001,299);c.scale(.91,.91);
        beast(c,this.img,boss,{action:'idle',phase:t/2.4%1,time:t});c.restore();
        this.txt(stageCode(id)+'   '+dungeonName(id),1001,139,25,ivory,'center',850,true);
        this.txt('首领   ·   '+enemyName(boss),1001,318,19,co,'center',750,true);
        if(!s.platform){
            const route=layout(id);
            this.txt(route.cells.length+' 间  ·  '+(route.cells.length-1-route.end)+' 条支路',804,183,15,gold,'left',700,true);
            this.txt('长战场  ·  怪群驻守',804,209,13,gray,'left',650,true);
        }
        const mobs=mobList(id);
        this.txt(mobs.length?'驻守   '+mobs.join('   '):'独立首领战    ·    '+moveOf(boss)[0],1001,346,15,gray,'center');
        this.line(791,367,418);
        this.txt(rule,1001,396,22,gold,'center',800,true);
        this.txt(s.platform?tip:roomHint(id,tip),1001,427,16,ivory,'center');
        const prompt=id>=22?'秘境遗物   ·   '+relics[vaultReward(gate)][0]:
            id===3?'踏风符文   ·   按 J 装配后可二段跳':id===6?'首胜开启第三个遗物槽':gate%7===3?'探索能力   ·   '+powers[r]:
            id===0?'职业首胜必得本职业武器':done?'已完成   ·   可再次挑战':'首次通关可获得额外经验';
        const products=(s.platform?pathSupplies:supplies)[ladder.indexOf(id)];
        const q=g.mainQuest;
        this.txt(q&&q.id===id?g.mustPromote?'按 Q 完成转职，再挑战主线祭坛':q.front?'按 Q 前往主线战场  ·  '+q.place:'主线  ·  '+mission(q,s.platform)+'    '+rewardText(q):prompt,1001,454,15,q?.id===id?gold:co,'center');
        this.txt((s.platform?'素材    ':'含支路    ')+materials.map((name,k)=>products[k]?name.replace('淬火','')+'×'+products[k]:'').filter(Boolean).join('  '),1001,476,13,gray,'center');
        this.box(789,483,424,86,'#071122','#3d516c',8);
        this.txt(armor?'破甲   '+pen+' / '+armor:'敌人无护甲',805,508,17,loss?'#ffb078':'#97edcd','left',700);
        this.txt('建议   '+recommended(lv),1194,508,16,gray,'right');
        const advice=loss?'敌方减伤 '+loss+'%'+(regen?'    首领每 5 秒回复 '+regen+'% 生命':'    用武器和防具提升破甲'):'破甲达标    ·    可造成完整伤害';
        this.txt(advice,1001,544,16,loss?'#ffb078':'#a4e9d5','center',680);
        this.button('track',789,590,143,55,'寻路   N',false,17);
        this.button('depart',945,590,268,55,open?'进入副本   Enter':requirement(id),open,19);
        this.txt('方向键选副本      [   ]  切换地区      X  切换玩法      N  寻找野外入口      Enter  直接进入',640,695,15,gray,'center');
    }
    relic(){
        const g=this.game,c=this.ctx,s=g.save,id=g.chosen,r=Math.floor(id/4),col=id%4;
        const kit=s.kits[s.hero],slots=capacity(s),own=s.relics[id],on=kit.includes(id),match=resonates(kit,col);
        const palette=['#ffaf86','#ffd88e','#83f5d1','#c9b3ff'],hue=palette[col],stage=r*7+Math.max(0,col-1);
        this.fillScreen('#040b1ae9');
        this.txt('遗物与符文',53,40,30,ivory,'left',850,true);
        this.txt('已收集遗物   '+s.relics.filter(Boolean).length+' / 12',55,75,16,gray);
        const active=canDoubleJump(s),available=hasPower(s,0);
        this.box(275,17,728,72,active?'#143532':'#101f35',active?'#77e7bf':'#536379',9);
        this.icon(21,289,27,52,true);
        this.txt('踏风符文',356,39,21,active?'#95ffde':ivory,'left',800);
        this.txt(active?'已装配  ·  空中再跳一次':available?'二段跳  ·  未装配':'二段跳  ·  未解锁',475,40,17,active?'#95ffde':gold,'left',680);
        this.txt(available?'当前职业占用 1 个遗物槽，不计入共鸣':'通关腐根密室，或当前职业达到 9 级',356,69,15,gray);
        if(available)this.button('windRune',790,28,194,50,active?'卸下符文   R':'装配符文   R',!active,17);
        else this.button('runeSource',790,28,194,50,'查看副本',false,17);
        this.button('back',1032,31,194,46,'返 回     Esc',false,18);
        this.line(44,99,1186);
        sigils.forEach((name,k)=>{
            this.txt(name+(resonates(kit,k)?'   ·   共鸣中':''),145+192*k,134,21,palette[k],'center',800,true);
        });
        relics.forEach(([name,icon],j)=>{
            const x=55+j%4*192,y=160+Math.floor(j/4)*144,sel=id===j,found=s.relics[j],used=kit.includes(j);
            const hot=this.reg('item'+j,x,y,180,131),color=palette[j%4];
            this.box(x,y,180,131,this.grad(x,y,0,131,sel?'#604635':hot?'#314464':used?'#1e3946':'#1b2941','#0a1325'),sel?gold:used?color:'#4c5870',9);
            if(sel)this.box(x+4,y+4,172,123,null,'#f9d494a3',7);
            c.save();if(!found)c.globalAlpha=.45;
            this.light(x+90,y+51,59,color+'49');this.icon(icon,x+56,y+15,68,true);c.restore();
            this.txt(name,x+90,y+106,19,found?ivory:gray,'center',700,true);
            if(used)this.diamond(x+154,y+23,7,gold);
            else if(!found)this.txt('未得',x+157,y+21,13,'#9aaaae','center');
        });
        this.box(55,599,756,66,'#101c32','#827355',7);
        this.txt(heroes[s.hero].name+'    '+kit.length+' / '+slots,80,631,19,gold,'left',750,true);
        for(let k=0;k<3;k++){
            const x=263+180*k,j=kit[k];
            if(j!=null){
                this.reg(j===windRune?'windRune':'item'+j,x,608,171,47);
                this.icon(j===windRune?21:relics[j][1],x,611,39,true);
            }
            this.txt(j===windRune?'踏风符文':j!=null?relics[j][0]:k<slots?'空槽':'黑铁巢庭',x+52,632,17,j!=null?ivory:gray);
        }
        this.box(844,122,382,543,this.grad(0,122,0,543,'#253249','#0a1428'),'#a89067',12);
        this.light(1035,228,158,hue+'56');
        this.oval(1035,227,78,78,null,hue+'77');
        for(let k=0;k<12;k++){
            const a=tau*k/12+g.time*.12;
            this.diamond(1035+78*Math.cos(a),227+78*Math.sin(a),k%3?2:5,hue);
        }
        this.icon(relics[id][1],976,168,118,true);
        this.txt(relics[id][0],1035,343,29,ivory,'center',850,true);
        this.txt(relics[id][2],1035,388,17,hue,'center',650);
        this.line(870,420,330);
        this.txt(sigils[col]+'共鸣   ·   '+(match?'已激活':'同列装备两枚'),1035,454,18,match?gold:gray,'center',750);
        this.txt(bonds[col],1035,490,18,ivory,'center');
        this.txt((own?'获得于  ':'前往  ')+stageCode(dungeonId(stage,!!col))+'   '+(col?vaultNames[vaultIndex(stage)]+' 秘境':titles[stage]+' 首胜'),1035,546,16,gray,'center');
        this.button(own?'equip':'locate',875,579,320,58,own?(on?'卸 下    Enter':'装 配    Enter'):'在地图中查看',!on,21);
        this.txt('方向键选遗物    Enter 装卸    R 装卸符文',54,692,16,gray);
        this.txt((awakened(s)?'共鸣已激活':'同列两枚激活')+'    ·    '+echoes[s.hero],1224,692,17,awakened(s)?gold:ivory,'right',700);
    }
    // Standalone cel playback. Only the baked palm and tip sockets are
    // needed for the sword streaks. No joints or pose mixer on this path.
    private redCel(st:Pose){
        const seq=redAtlas[redClip(st)],count=seq.length;
        const frame=(p:number)=>seq[clamp(Math.floor(p*count),0,count-1)];
        const index=clamp(Math.floor(redPhase(st)*count),0,count-1);
        const [page,x,y,w,h,dx,dy]=seq[index],c=this.ctx;
        const sockets=(p:number)=>{
            const f=frame(p);
            return {grip:{x:f[7],y:f[8]},tip:{x:f[9],y:f[10]}};
        };
        const weapon=sockets(redPhase(st));
        enchant(c,2,st,weapon,false,this.img,sockets);
        c.drawImage(this.img[redPages[page]],x,y,w,h,dx,dy,w/redScale,h/redScale);
        enchant(c,2,st,weapon,true,this.img,sockets);
    }
    hero(b: Battle) {
        const c = this.ctx, id = b.save.hero, air = b.ground < 0;
        const stride = b.stride/tau%1, airborne=air?clamp((b.vy+824)/1740,0,1):-1;
        const k = (b.time-b.poseStart)/b.poseDuration;
        let action:Action = 'idle', phase = (b.time%2.4)/2.4;
        if(k<1){action=b.lastPose;phase=k}
        else if(air){action='jump';phase=airborne}
        else if(b.run>.04){action='run';phase=stride}
        c.save();
        {
            c.translate(b.x,b.y);c.scale(b.face,1);
            c.save();c.scale(heroScale[id],heroScale[id]);
            if (b.inv>0 && Math.floor(b.inv*17)%2) c.globalAlpha=.61;
            if (!air){
                this.oval(0,0,39,7,'#0c0f2396');
                if(action!=='skill5')stamp(c,this.img,154,0,0,98,27,0,.6);
            }
            this.diamond(0,-169,6,'#b4ffef');
            if (b.guard>0 || b.buff>0 || b.spin>0){
                if(b.guard>0)stamp(c,this.img,id===7?54:id===0?17:65,0,-76,171,181,0,.57+.07*Math.sin(b.time*4));
                if(b.buff>0)stamp(c,this.img,id===2?153:id===10?152:155,0,-6,153,48,0,.86)
                if(b.spin>0)stamp(c,this.img,id===6?49:58,0,-74,222,104,0,.67)
            }
            c.restore();
        }
        c.scale(battleZoom,battleZoom);
        const pose:Pose={action,phase,time:b.time,speed:air?0:b.run,stride,airborne,
            land:b.landing,injury:clamp(b.hurt/.17,0,1),variant:b.chain,skeleton:this.game.bones,fx:true};
        if(id===2){
            if(this.game.redFrames&&this.game.redReady)this.redCel(pose);
            else lion(c,this.img,pose);
        }else this.fighter(id,pose);
        c.restore();
    }
    private roomBackdrop(b:Battle,cam:number){
        const c=this.ctx,v=this.v;
        const scenes=[
            [['grove',440],['rookery',418]],
            [['quarry',372],['cistern',409]],
            [['forge',412],['citadel',426]],
            [['hive',399],['crypt',443]]
        ] as const;
        const floor=this.img[['flagstones','bluestone','ironstone','moonstone'][b.region]];
        const sx=c.canvas.width/v.w,sy=c.canvas.height/v.h;
        const horizon=Math.round((roomScreenY+roomZoom*(roomTop-29)-v.y)*sy);
        const seed=b.room*253+b.dungeon*113;
        c.save();
        c.setTransform(1,0,0,1,0,0);
        // Round shared edges only once in device pixels. Alternate two
        // different paintings in the distance while the road tracks the feet.
        const span=Math.round(Math.max(1260*sx,horizon*3.65));
        const scroll=Math.round((cam*.42+seed%683+v.x)*sx);
        const overlap=Math.round(24*sx);
        for(let i=Math.floor(scroll/span);i*span-scroll<c.canvas.width;i++){
            const x=i*span-scroll;
            const [name,cut]=scenes[b.region][(i+b.chamber!.theme)&1];
            const image=this.img[name];
            c.drawImage(image,0,0,image.width,cut,x,0,span+overlap,horizon);
            // Both panoramas end in masonry or foliage. A short transition
            // between the edges hides the cut without softening the scene.
            if(x> -overlap&&x<c.canvas.width){
                const [prev,edge]=scenes[b.region][(i+b.chamber!.theme+1)&1];
                const last=this.img[prev];
                const scale=last.width/(span+overlap);
                for(let dx=0;dx<overlap;dx+=2){
                    c.globalAlpha=1-dx/overlap;
                    c.drawImage(last,last.width-(overlap-dx)*scale,0,2*scale,edge,x+dx,0,2,horizon);
                }
                c.globalAlpha=1;
            }
        }
        const width=Math.round(1000*sx);
        const offset=Math.round((cam*roomZoom+v.x+seed%711)*sx);
        for(let i=Math.floor(offset/width);i*width-offset<c.canvas.width;i++){
            c.save();
            c.translate(i*width-offset+(i%2?width:0),horizon);
            if(i%2)c.scale(-1,1);
            c.drawImage(floor,0,0,width,c.canvas.height-horizon);
            c.restore();
        }
        c.restore();
        const curb=v.y+horizon/sy;
        this.rect(v.x,curb,v.w,38,this.grad(0,curb,0,38,'#07092177','#06091b00'));
        this.motes(36,colors[b.region],b.time,cam*.32);
    }
    private obstacle(b:Battle,wall:Obstacle,cam:number,scenery=false){
        const {left,right,front,building,art}=wall;
        if(right<cam+this.v.x/roomZoom-40||left>cam+(this.v.x+this.v.w)/roomZoom+40)return;
        const c=this.ctx,x=(left+right)/2;
        const col=[0,420,837,1254],row=[0,305,614,910,1210];
        const towers=[
            [[150,373],[764,610],[1488,625]],
            [[41,650],[777,608],[1460,697]],
            [[12,671],[744,684],[1482,668]]
        ];
        const atlas=building?this.img[['rangerTowers','mineTowers','ironTowers'][b.region]]:this.img.barricades;
        const [sx,sw]=building?towers[b.region][art]:[col[art],col[art+1]-col[art]];
        const sy=building?0:row[b.region],sh=building?atlas.height:row[b.region+1]-sy;
        const width=Math.min(right-left-5,(front-75)*sw/sh),h=width*sh/sw;
        const y=front-24;
        c.save();
        c.translate(x,y);
        // Stone, rubble and roots anchor the collision footprint to the road.
        const baseWidth=(right-left)*1.17,baseHeight=baseWidth*.255;
        const baseY=[142,440,722,1011][b.region];
        const baseX=building||art===2?0:627;
        this.oval(4,-4,baseWidth*.5,baseHeight*.4,'#08091e44');
        c.drawImage(this.img.footings,baseX,baseY,627,160,-baseWidth/2,21-baseHeight,baseWidth,baseHeight);
        this.oval(0,-6,width*.47,12,'#07071870');
        const overlap=(px:number,py:number)=>clamp((width*.5+12-Math.abs(px-x))/48,0,1)*clamp((py-y+h)/46,0,1);
        if(!scenery){
            let fade=b.lane<front?.72*overlap(b.x,b.y):0;
            for(const m of b.foes){
                if(m.hp>0&&m.lane<front)fade=Math.max(fade,.54*overlap(m.x,m.y));
            }
            c.globalAlpha=1-fade;
        }
        c.drawImage(atlas,sx,sy,sw,sh,-width/2,-h,width,h);
        c.restore();
    }
    private courtyard(b:Battle){
        const c=this.ctx;
        const plate=b.switchPlate;
        if(plate){
            stamp(c,this.img,153,plate.x,plate.y,120,54);
            this.light(plate.x,plate.y,52,'#39efdf70');
            this.box(plate.x-49,plate.y-36,98,25,'#091c2cda','#639f98',6);
            this.txt('踩停机关',plate.x,plate.y-24,16,'#a7fcee','center',700,true);
        }
        if(b.runeNeeded){
            stamp(c,this.img,153,b.runeX,b.runeY,155,81);
            this.light(b.runeX,b.runeY-10,72,'#ffbe2a75');
            this.diamond(b.runeX,b.runeY-23,12,gold);
            this.txt('踏印',b.runeX,b.runeY-51,20,gold,'center',850,true);
        }
        if(b.ground<0)this.oval(b.x,b.lane,48,10,'#08091680');
    }
    private entrances(b:Battle){
        const path=b.chambers!,v=this.v;
        const exits=b.exits;
        const goal=searchDoor(this.game.mainQuest,b);
        for(const [i,d] of exits.entries()){
            const dst=path.cells[d.to];
            const x=roomZoom*(d.x-b.cam);
            const y=roomZoom*d.y+roomScreenY-(d.dy<0?12:0);
            const tint=goal===d.to?gold:dst.cleared?'#90d9e0':dst.side?'#dbb5ff':d.to===path.end?'#ff996d':gold;
            const title=goal===d.to?'主线物资':dst.cleared?'返回':dst.side?'物资库':d.to===path.end?'首领':'前进';
            const arrow=d.dy?(d.dy<0?'↑':'↓'):d.dx<0?'←':'→';
            // The signpost stays accessible even after a long fight far from the exit.
            if(b.chamber!.cleared){
                const cx=640+124*(i-(exits.length-1)*.5);
                const hover=this.reg('door'+d.to,cx-57,88,114,34);
                this.box(cx-57,88,114,34,hover?'#334467':'#071225ee',tint,6);
                this.txt(arrow+'  '+title,cx,105,16,tint,'center',750);
            }
            if(x<v.x+22||x>v.x+v.w-22)continue;
            if(!b.chamber!.cleared){
                this.box(x-16,y-16,32,32,'#071225a6','#8fa8b499',6);
                this.txt(arrow,x,y,19,'#c2d2e6','center',800);
                continue;
            }
            const hot=this.reg('door'+d.to,x-58,y-23,116,46);
            this.light(x,y,83,tint+'41');
            this.box(x-55,y-20,110,40,hot?'#334065fa':'#060f22e9',tint,8);
            this.txt(arrow+'  '+title,x,y+Math.sin(5*b.time)*1.8,19,tint,'center',850,true);
        }
    }
    private floorPlan(b:Battle){
        const c=this.ctx,{cells,end}=b.chambers!;
        const xs=cells.map(a=>a.x),ys=cells.map(a=>a.y);
        const x0=(Math.max(...xs)+Math.min(...xs))/2,y0=(Math.max(...ys)+Math.min(...ys))/2;
        const sx=(i:number)=>1124+(xs[i]-x0)*28,sy=(i:number)=>119+(ys[i]-y0)*15;
        this.box(1016,86,216,132,'#040d1fde','#8a8167aa',9);
        for(const [n,txt] of ['已清理','物资库','首领'].entries()){
            const x=1031+n*71;
            this.diamond(x,160,4,['#79e4cc','#d19bff','#ff805e'][n]);
            this.txt(txt,x+9,160,12,ivory);
        }
        const px=(x:number)=>1031+186*x/b.map.length;
        const py=(y:number)=>176+30*(y-roomTop)/(roomBottom-roomTop);
        this.rect(1031,176,186,30,'#202d43');
        this.rect(px(b.cam),176,186*roomView/b.map.length,30,'#4b4950');
        for(const wall of b.chamber!.obstacles)
            this.rect(px(wall.left),py(wall.back),px(wall.right)-px(wall.left),py(wall.front)-py(wall.back),'#b89b69');
        for(const m of b.foes)if(m.hp>0){
            const x=px(m.x),y=py(m.lane);
            if(m.elite||m.boss)this.diamond(x,y,4,m.boss?'#ff6348':'#ffd38c');
            else this.rect(x-1.5,y-1.5,3,3,m.awake?'#ff7359':'#cf8a96');
        }
        for(const d of b.exits)this.diamond(px(d.x),py(d.y),3,pathDoorColor(d.to));
        this.diamond(px(b.x),py(b.lane),4.5,'#9ffff0');
        function pathDoorColor(to:number){
            return cells[to].side?'#d19bff':to===end?'#ff805e':'#aac6ce';
        }
        c.save();c.lineWidth=2;c.strokeStyle='#7c8a9c';
        cells.forEach((a,i)=>a.doors.forEach(d=>{
            if(d.to<=i)return;
            c.beginPath();c.moveTo(sx(i),sy(i));c.lineTo(sx(d.to),sy(d.to));c.stroke();
        }));
        c.restore();
        cells.forEach((a,i)=>{
            const x=sx(i),y=sy(i),here=i===b.room;
            if(here)this.light(x,y,20,'#ffd278a8');
            this.diamond(x,y,here?9:7,here?gold:a.cleared?'#79e4cc':i===end?'#ff805e':a.side?'#d19bff':'#8594b2');
            if(!a.cleared&&!here)this.diamond(x,y,4,'#101730');
        });
    }
    private architecture(b:Battle){
        const c=this.ctx,stamp=this.img.landmarks;
        const visible=(x:number)=>x>b.cam+this.v.x-340&&x<b.cam+this.v.x+this.v.w+340;
        for(const distant of [true,false])for(const p of b.district.buildings){
            if(p.far!==distant||!visible(p.x))continue;
            const [sx,sy,sw,sh]=buildingRects[p.art],w=sw*p.h/sh;
            const x=p.x+(distant?(b.cam+640-p.x)*.09:0);
            c.save();c.translate(x,p.y);
            if(p.flip)c.scale(-1,1);
            c.globalAlpha=distant?.72:.94;
            c.drawImage(stamp,sx,sy,sw,sh,-w/2,-p.h,w,p.h);
            this.light(0,-p.h*.37,w*.32,['#ffb44033','#9131fc4b','#ff570054'][Math.floor(p.art/4)]);
            c.restore();
        }
        if(b.district.buildings.length){
            this.fillScreenOverMap(b);
        }
    }
    private fillScreenOverMap(b:Battle){
        const x=b.cam+this.v.x,y=this.v.y-b.camY;
        this.rect(x,y,this.v.w,this.v.h,this.grad(x,y,0,this.v.h,'#07132808','#0b10242b','#0b102455'));
    }
    private beacons(b:Battle){
        const c=this.ctx,t=b.time;
        for(const lamp of b.district.lights){
            const d=b.map.decks[lamp.deck];
            if(d.x+d.w<b.cam+this.v.x-60||d.x>b.cam+this.v.x+this.v.w+60)continue;
            const x=d.x+d.w/2,y=d.y,on=lamp.lit,col=on?'#7bffe7':gold;
            const a=on?'#61ffe1aa':'#ffc453a6';
            // Brass trim marks every one-way balcony. The sigil goes dark after capture.
            this.box(d.x,y,d.w,22,'#122036','#bb9955',5);
            this.rect(d.x+2,y,d.w-4,3,col);
            for(let k=-2;k<=2;k++)this.diamond(x+k*32,y+12,4,col);
            this.poly([x-23,y-3,x-14,y-15,x-5,y-21,x-16,y-34,x+16,y-34,x+5,y-21,x+14,y-15,x+23,y-3],'#34304a',gold,2);
            this.light(x,y-47,48+7*Math.cos(t*4),a);
            c.save();c.translate(x,y-49+3*Math.cos(3*t));
            this.diamond(0,0,13,col);this.diamond(0,0,8,'#fffadd');c.restore();
            if(!on){
                this.box(x-53,y-94,106,24,'#071326dc','#9d865c',5);
                this.txt('跃上点灯',x,y-82,14,gold,'center',760);
            }
        }
    }
    deck(b: Battle) {
        const c = this.ctx, reg = b.region, t = b.time;
        const top = [139, 501, 879][reg], surface = [183, 535, 894][reg], height = [288, 296, 289][reg];
        for (const d of b.map.decks) {
            if (d.x + d.w < b.cam + this.v.x - 20 || d.x > b.cam + this.v.x+this.v.w+20)
                continue;
            const thin = d.type !== 'floor', sy = clamp(d.w / 570, .48, 1) * (thin ? .74 : 1);
            const padL = d.x===0 ? Math.max(0,-this.v.x+10) : 0;
            const padR = d.x+d.w===b.map.length ? Math.max(0,this.v.x+this.v.w-W+10) : 0;
            const x = d.x - padL + (d.timer > 2 ? Math.sin(t * 58) * 4 : 0), y = d.y;
            c.save();
            if (d.timer > 0 && d.timer <= 2)
                c.globalAlpha = .16;
            const k = thin ? Math.min(1225, Math.max(d.w * 1.9, 450)) : 1225;
            if (k < 1225) {
                const w = d.w * .5;
                c.drawImage(this.img.tiles, 14, top, k / 2, height, x, y - (surface - top) * sy, w + .5, height * sy);
                c.drawImage(this.img.tiles, 1239 - k / 2, top, k / 2, height, x + w, y - (surface - top) * sy, w, height * sy);
            }
            else
                c.drawImage(this.img.tiles, 14, top, 1225, height, x, y - (surface - top) * sy, d.w+padL+padR, height * sy);
            if (d.type === 'slide' || d.type === 'lift') {
                const mx = x + d.w / 2, my = y + 32;
                this.light(mx, my, 47, '#b4f9ff9a');
                this.txt(d.type === 'slide' ? '↔' : '↕', mx, my, 32, '#cbffff', 'center', 900);
            }
            if(d.type==='spring'){
                const mx=x+d.w/2,k=6*Math.sin(6*t);
                stamp(c,this.img,154,mx,y,258,61,0,.96);
                for(const side of [-1,1])stamp(c,this.img,159,mx+side*91,y-4,36,54+k,0,.8,true);
                for(let j=0;j<2;j++){
                    const py=y-14-15*j+k;
                    this.poly([mx-19,py,mx,py-11,mx+19,py,mx+19,py+6,mx,py-4,mx-19,py+6],'#aefff0','#205667');
                }
                this.txt('弹跳台',mx,y+26,17,'#abffea','center',800);
            }
            if (d.type === 'fragile')
                this.txt(d.timer > 2 ? '快跳！' : '裂石', x + d.w / 2, y + 25, 17, '#ffce85', 'center', 750);
            c.restore();
        }
        for (const x of b.map.vents) {
            const p = (t + x * .01) % 3.2;
            if (p > 1.65) {
                stamp(c,this.img,153,x,495,139,44,0,.95)
                if (p > 2.48) {
                    const h=219+19*Math.sin(t*32)
                    stamp(c,this.img,127,x,504-h*.46,159,h)
                    stamp(c,this.img,149,x,480,128,99,t*.21,.86,true)
                } else
                    this.txt('!', x, 456, 40, '#ffb764', 'center', 900);
            }
        }
        for (const l of b.map.loot) {
            if (l.got || l.x < b.cam+this.v.x - 50 || l.x > b.cam+this.v.x+this.v.w+50)
                continue;
            const y = l.y + 4 * Math.sin(t * 3.4 + l.x / 78);
            if(l.type==='rune'){
                if(l.room!==b.barrier?.room)continue;
                this.light(l.x,y,79,'#64ffefac');
                stamp(c,this.img,6,l.x,y,86,86,t*.56,.97);
                stamp(c,this.img,154,l.x,l.y+55,159,34,0,.91);
                this.diamond(l.x,y,21,'#9cffe6');this.diamond(l.x,y,17,'#102d45');
                this.txt('印',l.x,y,19,'#c9fff8','center',800,true);
                continue;
            }
            this.light(l.x, y, 55, '#7fffd794');
            this.oval(l.x, y, 16, 16, '#32b97e', '#f2ffcb', 2);
            this.txt('+', l.x, y - 1, 26, 'white', 'center', 900);
        }
        const cp = b.map.checkpoint, y = b.map.checkY;
        this.rect(cp - 2, y - 167, 5, 167, '#d6b275');
        this.diamond(cp, y - 170, 8);
        this.poly([cp + 2, y - 157, cp + 78, y - 149, cp + 64, y - 128, cp + 78, y - 103, cp + 2, y - 109], b.lit ? '#2dba9b' : '#263967', gold);
        this.diamond(cp + 34, y - 132, 12, b.lit?ivory:gold);
        if (b.lit)
            this.light(cp, y - 120, 80, '#6fffbc70');
        const gx = b.map.gate, gy = b.map.endY;
        const shut=!b.ready
        stamp(c,this.img,shut?99:67,gx,gy-86,166+5*Math.sin(t*3),225,0,shut?.67:.98)
        stamp(c,this.img,shut?155:154,gx,gy,169,43,0,.9)
        this.txt(shut?'尚未解封':'终点', gx, gy - 208, 21, gold, 'center', 750, true);
        this.txt('››', gx, gy - 85, 54, '#fff2b5', 'center', 800);
    }
    world(b: Battle) {
        const c = this.ctx, g = this.game, t = b.time;
        if(b.map.seals.length&&!b.training){
            const motif=[0,0,1,2,0,3,0][b.stage%7];
            const tone=[['#194b4525','#08464000'],['#182249bf','#1819414a'],['#33154d77','#11635c32'],['#380e3592','#36071052']][motif];
            this.fillScreen(this.grad(0,0,0,660,...tone));
            if(motif===1){
                c.save();c.strokeStyle=b.region===2?'#ff813c67':'#ceecff56';c.lineWidth=1.2;c.beginPath();
                for(let j=0;j<105;j++){
                    const px=(j*193-t*228-b.cam*.27+1e6)%this.v.w+this.v.x;
                    const py=(t*652+j*541)%760-25;c.moveTo(px,py);c.lineTo(px-6,py+21)
                }c.stroke();c.restore()
            }else if(motif===2||motif===3){
                const hue=b.region===0?'#7ba1af':b.region===1?'#ac89fa':'#ff6729';
                for(let j=0;j<11;j++){
                    const px=((j*261+t*32-b.cam*.32+1e6)%2100)-375;
                    this.light(px,476+52*Math.sin(j*7+t*.94),185,hue+'37')
                }
            }
        }
        if (!b.front&&b.stage % 7 === 4)
            this.fillScreen(this.grad(0, 0, 0, H, ...[['#23254b83', '#7053aa27'], ['#510c5c85', '#7e3ab315'], ['#6c1a3699', '#db492420']][b.region]));
        if(g.inspectCam!==null){
            this.roomBackdrop(b,g.inspectCam);
            c.save();
            c.translate(0,roomScreenY);
            c.scale(roomZoom,roomZoom);
            c.translate(-g.inspectCam,0);
            const walls=b.chamber!.obstacles.slice().sort((a,e)=>a.front-e.front);
            for(const wall of walls)this.obstacle(b,wall,g.inspectCam,true);
            c.restore();
            return;
        }
        if(b.siege){
            const skyline=this.img.town,v=this.v;
            c.drawImage(skyline,skyline.width*.54,0,skyline.width*.46,skyline.height,v.x,v.y,v.w,v.h);
            this.fillScreen(this.grad(0,0,0,620,'#c427193d','#391b1c25','#16122096'));
            this.motes(78,'#ff995c',t*1.85,0);
        }else if(b.chambers)this.roomBackdrop(b,b.cam);
        else this.motes(57, colors[b.region], t, b.cam * .46);
        c.save();
        if(b.chambers){
            c.translate(0,roomScreenY);
            c.scale(roomZoom,roomZoom);
            c.translate(-b.cam,0);
        }else c.translate(-Math.round(b.cam),Math.round(b.camY));
        if(b.chambers)this.courtyard(b);
        else this.architecture(b);
        if (!b.map.arena)this.deck(b);
        this.beacons(b);
        if(b.portal&&b.portalX>b.cam-180&&b.portalX<b.cam+W+180){
            const s=b.save,y=b.map.decks[b.portalDeck].y,x=b.portalX,ready=vaultOpen(s,b.stage);
            const col=ready?colors[b.region]:'#c3cdda',done=s.relics[vaultReward(b.stage)];
            this.light(x,y-81,105,col+(ready?'6a':'20'));
            stamp(c,this.img,ready?67:99,x,y-77,115,169,0,ready?.86:.5);
            stamp(c,this.img,154,x,y,129,34,0,.83);
            this.diamond(x,y-85+6*Math.sin(t*3),12,done?gold:col);
            const tagY=Math.max(y-211,139-b.camY);
            this.txt(vaultNames[vaultIndex(b.stage)],x,tagY,18,ivory,'center',750,true);
            this.txt(ready?(done?'↓  再访':'↓  进入秘境'):requirement(dungeonId(b.stage,true)),x,tagY+25,16,col,'center',700);
        }
        if(b.vault&&!b.chambers&&b.cam<900){
            const y=b.map.decks[0].y,col=colors[b.region];
            if(!b.region){
                for(let j=0;j<3;j++){
                    const x=505+j*96,py=y-87-j*129+6*Math.sin(t*4+j);
                    stamp(c,this.img,154,x,py,105,36,0,.84);
                    this.txt('↑',x,py-22,31,col,'center',800);
                }
            }else if(b.sealed){
                const x=b.wall;
                this.rect(x-24,y-460,48,460,this.grad(x,y-460,0,460,col+'00',col+'79'));
                for(let j=0;j<6;j++){
                    stamp(c,this.img,b.region===1?17:127,x,y-39-j*73,87,112,0,.93-.1*j);
                    this.diamond(x,y-35-j*73,10,col);
                }
                if(b.region===2)stamp(c,this.img,153,440,y,210,62,0,.98);
                this.txt(b.region===1?'X   破晶':'V   坠焰',b.region===1?420:440,y-135,22,col,'center',800);
            }
        }
        if((b.barrier||b.warden)&&!b.training){
            const room=b.barrier,guard=b.warden;
            const d=b.map.decks[room?room.room:guard!.deck],door=d.x+d.w-15,y=d.y;
            if(!room?.clear){
                this.rect(door-33,y-333,66,333,this.grad(0,y-333,0,333,'#fd534400','#d2353677'));
                for(let k=-1;k<=1;k++)this.rect(door+k*9,y-297,1.6,297,'#ff978a94');
                for(let j=0;j<9;j++)this.diamond(door+8*Math.sin(t*4+j),y-(j*31+t*47)%281,4,'#ffcf9b');
                this.txt('封',door,y-164,24,'#ffd59f','center',800,true);
            }else this.txt('››',door-58,y-67,44,'#8cffe0','center',800);
        }
        if(b.ambush)for(const m of b.mobs){
            if(!m.reserve||m.deck!==b.barrier?.room)continue;
            const f=1-(b.ambush-t)/1.16;
            stamp(c,this.img,153,m.x,m.y,154,52,0,.93);
            stamp(c,this.img,149,m.x,m.y-49,112*f,135*f,t*1.2,.72);
            this.txt('伏兵',m.x,m.y-98,18,'#ffd3ac','center',800);
        }
        for (const h of b.hazards) {
            c.save();c.translate(0,h.y-498);
            const x = h.x, r = h.r, p = 1 - h.left / h.dur;
            if(b.chambers){
                const depth=Math.min(71,r*.5+12);
                this.box(x-r,498-depth,r*2,2*depth,'#ff512e34','#ff9467a0',12);
            }
            forecast(c,this.img,h.channel,x,498,r,['slam','pool','root'].includes(h.kind)?101:232,p,h.kind);
            this.rect(x-r,493,2*r,4,'#ff6f55ac');
            this.rect(x-r*p,493,2*r*p,4,'#fff4cb');
            this.txt('!', x, 385, 29, '#ffc58c', 'center', 900);c.restore();
        }
        let drawn=false;
        const walls=b.chamber?.obstacles.slice().sort((a,e)=>a.front-e.front)??[];
        let next=0;
        const drawThrough=(lane:number)=>{
            while(next<walls.length&&walls[next].front<=lane)this.obstacle(b,walls[next++],b.cam);
        };
        const order=b.chambers?b.foes.slice().sort((a,e)=>a.lane-e.lane):b.mobs;
        for (const m of order) {
            const freed=b.binding&&m===b.captain&&m.hp===0;
            if (m.x < b.cam+this.v.x/(b.chambers?roomZoom:1)-260 || m.x > b.cam+(this.v.x+this.v.w)/(b.chambers?roomZoom:1)+260 || (!freed && m.hp <= 0 && m.death <= 0))
                continue;
            const x = m.x, y = m.y, h = m.height;
            if(!b.active(m))continue;
            if(b.chambers&&!drawn&&b.hp>0&&m.lane>b.lane){drawThrough(b.lane);this.hero(b);drawn=true}
            drawThrough(m.lane);
            if(m.mark>0)stamp(c,this.img,40,x,y-h-58,43,43);
            if(m.wind>0){
                const [,pattern,,r]=moveOf(m.id);
                const phase=1-m.wind/windTime(m.id),aim=pattern==='rush'?m.x+m.face*r:m.aim;
                const to=b.chamber?limitX(b.chamber.obstacles,m.x,m.lane,aim):aim;
                if(['pulse','guard','echo','drain'].includes(pattern)){
                    stamp(c,this.img,153,x,y-8,r*2,54)
                    stamp(c,this.img,153,x,y-8,r*2*phase,55*phase,0,.72,true)
                }else if(['rush','lance','pounce','blink'].includes(pattern)){
                    const lance=b.chamber?limitX(b.chamber.obstacles,x,m.lane,x+m.face*580)-x:m.face*580;
                    const len=pattern==='lance'?lance:to-x,py=y-(pattern==='lance'?73:6);
                    stamp(c,this.img,156,x+len*.5,py,len,42,0,.8)
                    stamp(c,this.img,159,x+len*phase,py,44,42,0,.93,true)
                }
            }
            c.save();
            c.translate(x, y);
            if (freed) this.light(0,-h*.5,h*.9,'#5dffd177');
            else if (m.hp <= 0) {
                c.globalAlpha = m.death / .48;
                c.translate(0, (.48 - m.death) * -55);
                c.rotate(.48 - m.death);
            }
            if (m.mode !== 'fly' && m.move <= 0)
                this.oval(0, 1, h * .42, h * .07, '#0708198f');
            c.scale(-m.face, 1);

            c.translate(Math.max(0, m.flash) * 74, 0);
            c.rotate(m.stun>0?.12*Math.sin(m.stun*16):0);
            if (!freed && m.boss && m.hp < m.max * .48)
                stamp(c,this.img,149,0,-h*.48,h*1.57,h*1.37,0,.61+.09*Math.sin(t*6))
            if (m.burn > 0)
                stamp(c,this.img,127,0,-h*.45,h*.98,h*(1.18+.12*Math.sin(t*11)),0,.87);
            if (m.stun > 0) {
                if (g.save.hero===5) stamp(c,this.img,45,0,-h*.34,h*1.33,h*.88,0,.82)
                else {
                    stamp(c,this.img,24,0,-h*.94,h*.67,h*.26,0,.86)
                    stamp(c,this.img,159,h*.23*Math.sin(t*9),-h*.94+h*.055*Math.cos(t*9),20,24,t,.94,true)
                }
            }
            const ranged = m.mode==='shoot'||m.mode==='fly';
            const wind=m.id>=66?.58:windTime(m.id);
            const charge=m.id>=66?m.cd:m.wind, casting=charge>0&&charge<=wind||m.anim>0;
            const wait=!casting&&(m.stun>0||m.pace<.03);
            const phase=casting ? m.anim>0 ? 1-.66*clamp(m.anim/.36,0,1) : .34*(1-charge/wind) : m.age/(wait?2.4:.72)%1;
            c.scale(h/160,h/160);
            beast(c,this.img,m.id,{action:casting?m.boss||ranged?'skill1':'attack':wait?'idle':'run',phase,time:m.age,speed:m.pace,stride:m.gait,variant:m.boss&&m.anim>0?Math.max(0,m.pattern-1):m.pattern,injury:clamp(m.flash/.115,0,1),skeleton:g.bones});
            if (m.flash>0) stamp(c,this.img,159,0,-83,124,92,.3,m.flash*7,true);
            c.restore();
            if (!m.boss && m.hp > 0) {
                const w=m.elite?116:70, py=y-h-17;
                if(m.elite){
                    this.diamond(x-w/2-5,py+4,7,gold);
                    this.diamond(x+w/2+5,py+4,7,gold);
                }
                this.box(x - w / 2, py, w, 7, '#140f22', '#792d32', 2);
                this.rect(x - w / 2 + 1, py + 1, (w - 2) * m.hp / m.max, 5, m.elite?'#ffbf5c':'#fc7465');
                if (m.wind > 0)
                    this.txt('!  '+moveOf(m.id)[0], x, py - 20, 17, '#ffcf7b', 'center', 800);
                else if(m.elite)
                    this.txt((m===b.captain?'首领 · ':'精英 · ')+enemyName(m.id),x,py-16,16,'#ffd78a','center',800);
                else if (Math.abs(x - b.x) < 300)
                    this.txt(enemyName(m.id), x, py - 14, 14, '#ffefe1', 'center', 600);
            }
        }
        if (b.hp > 0&&!drawn){drawThrough(b.lane);this.hero(b)}
        drawThrough(Infinity);
        for (const s of b.shots) {
            c.save();
            c.translate(s.x,s.y);
            c.rotate(Math.atan2(s.vy,s.vx));
            if(s.sun)sunShot(c,s.sun.elapsed/s.sun.duration);
            else projectile(c,this.img,s.channel,s.r,t,s.kind==='wave',g.save.hero);
            c.restore();
        }
        for (const f of b.fx) {
            if(f.kind==='text')continue;
            const {kind,x,y,r,dx,dy,label}=f,k=f.life/f.dur,p=1-k;
            c.save();
            c.globalAlpha=Math.min(1,k*2.4);
            c.translate(x,y);
            if(kind==='solarBurst')sunBurst(c,p);
            else if(kind==='solarBolt')sunBolt(c,p,dx);
            else if(kind==='signature'||kind==='landmark'||kind==='slipstream'){
                if(kind==='slipstream'){c.globalAlpha*=.36;c.scale(1.22,.66)}
                impact(c,this.img,dx,p,r,dy,kind==='landmark'?label:'',kind==='slipstream')
            }else if(kind==='field')field(c,this.img,dx,p,r,dy)
            else drawMotion(c,this.img,f,p,g.save.hero)
            c.restore();
        }
        // Keep numbers readable above the brightest spells. Stack older hits
        // upward, leaving the newest one closest to the point of contact.
        const labels:{x:number,y:number,w:number,h:number}[]=[];
        c.save();
        for(let j=b.fx.length-1;j>=0;j--){
            const f=b.fx[j];
            if(f.kind!=='text'||b.chambers&&(f.x<b.cam-180||f.x>b.cam+roomView+180))continue;
            const u=f.dur-f.life,p=u/f.dur,h=f.r,w=h*(.45+f.label.length*.37);
            let x=f.x+f.dx*u,y=f.y+f.dy*u-12*Math.sin(p*pi);
            const base=y;
            for(let pass=0;pass<5;pass++){
                const overlap=labels.find(box=>Math.abs(x-box.x)<w+box.w&&Math.abs(y-box.y)<(h+box.h)*.53);
                if(!overlap)break;
                const next=overlap.y-(overlap.h+h)*.55;
                if(next+b.camY<110||base-next>104){
                    x+=((j%2)*2-1)*(w+overlap.w);y=base;
                }else y=next;
            }
            labels.push({x,y,w,h});
            c.globalAlpha=Math.min(1,(1-p)*2.4);
            c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
            c.font='850 '+h+'px '+sans;c.strokeStyle='#160d23b3';c.lineWidth=3;
            c.strokeText(f.label,x,y);c.restore();
            this.txt(f.label,x,y,h,f.color,'center',850,false,false);
        }
        c.restore();
        c.restore();
        if (b.hurt > 0) {
            this.fillScreen(this.grad(this.v.x, 0, this.v.w, 0, '#ff28064b', '#ff190000', '#ff28064b'));
        }
        if(b.chambers)this.entrances(b);
        this.hud(b);
    }
    private shortcuts(b:Battle){
        const c=this.ctx,s=this.game.save,bar=s.bars[s.hero];
        const jump=canDoubleJump(s)?'踏风二段跳':'跳跃';
        this.txt((b.chambers?'方向键  移动':'← →  移动')+'     C / 空格  '+jump,34,634,16,ivory,'left',650,true);
        this.txt('X  普攻     O  自动普攻     Esc  暂停',34,673,16,gray,'left',650,true);
        this.txt(b.chambers?'H  恢复药     F2  看场景':b.training?'[   ]  切换对手     Z  慢放':'↓  进入秘境     B  骨架',1246,634,16,ivory,'right',650,true);
        this.txt('营地按 H 调整技能键位',1246,673,16,gray,'right',650,true);
        this.box(359,593,562,119,'#071122ee','#aa9065',10);
        let hint='';
        keysPC.forEach((key,i)=>{
            const x=369+(i%6)*91+(i>=6?12:0),y=i<6?601:655,j=bar[i];
            const hot=this.reg('pad'+slotKeys[i],x,y,85,48);
            const rank=j>=0?b.rank(j):0,cd=j>=0?b.cool[j]:0;
            const ink=hot?gold:j<0?'#374962':rank?'#947954':'#4a627f';
            this.box(x,y,85,48,hot?'#31435b':j<0?'#0c1829':'#1c2b40',ink,6);
            this.txt(key,x+17,y+24,18,hot?ivory:j<0?'#95a6bc':rank?gold:gray,'center',800,true);
            if(j<0){
                this.rect(x+46,y+23,14,2,'#41526a');
                if(hot)hint=key+'   空槽    ·    在营地按 H 设置战技';
                return;
            }
            const [name,icon,,,desc]=b.cfg.skills[j];
            c.save();if(!rank)c.globalAlpha=.42;
            this.icon(icon,x+36,y+3,42);
            c.restore();
            if(cd>0||!rank){
                const frac=rank?clamp(cd/(b.training?1.25:skillTime(s,j,rank)),0,1):1;
                this.box(x+36,y+3,42,42,'#030b1a72',null,5);
                this.rect(x+38,y+43-38*frac,38,38*frac,'#04081790');
                this.txt(cd>0?cd.toFixed(1):b.st.lv<skillLevels[j][0]?'Lv.'+skillLevels[j][0]:'未学',x+57,y+25,cd>0?16:13,ivory,'center',800,true);
            }
            if(hot)hint=name+'   ·   '+(rank?desc:'Lv. '+skillLevels[j][0]+' 开放，在营地按 H 学习');
        });
        if(b.chambers){
            const ready=b.potions>0&&b.potionTime<=0,hot=this.reg('drink',836,655,75,48);
            this.box(836,655,75,48,hot?'#543341':'#2c2032',hot?gold:ready?'#bd7768':'#614757',6);
            this.txt('H',850,679,17,ready?gold:gray,'center',800);
            c.save();if(!ready)c.globalAlpha=.46;
            this.oval(878,682,12,13,this.grad(867,671,21,24,'#ff987b','#d02740','#700f26'),'#ffe3ba',1.5);
            this.box(872,663,12,7,'#b98350','#ffe4a2',2);
            this.rect(876,675,4,14,ivory);this.rect(871,680,14,4,ivory);c.restore();
            if(b.potionTime>0)this.txt(Math.ceil(b.potionTime),878,683,16,ivory,'center',800,true);
            this.txt(b.potions,902,690,14,ivory,'center',700);
            if(hot)hint='恢复药  ·  回复 34% 生命，冷却 25 秒。清理精英房补 1 瓶。';
        }else this.txt('X  普攻',872,679,15,gold,'center',700);
        if(hint){
            this.box(350,542,580,39,'#081428f2','#a78859');
            this.txt(hint,640,562,16,ivory,'center',700);
        }
    }
    hud(b: Battle) {
        const c = this.ctx, g = this.game, s = g.save, st = b.st, i = b.stage;
        const v=this.v, mobile=v.mobile;
        this.rect(v.x, v.y, v.w, 142-v.y, this.grad(0, v.y, 0, 142-v.y, '#040d1cf2', '#06122600'));
        c.save();
        c.translate(-v.inset,0);
        this.box(30, 25, 302, 68, '#050d1ec2', '#b16f4b', 10);
        this.txt(b.cfg.name, 112, 42, 18, ivory, 'left', 800, true);
        this.txt('Lv. ' + st.lv, 313, 42, 15, gold, 'right', 700);
        this.rect(105, 60, 211, 19, '#321b2c');
        this.rect(105, 60, 211 * (b.hp / st.hp), 19, this.grad(0, 60, 0, 19, '#89efac', '#219378'));
        this.txt(b.hp + ' / ' + st.hp, 212, 70, 14, '#fff', 'center', 750);
        if (b.guard > 0)
            this.rect(104, 82, Math.min(211, 211 * b.guard / st.hp), 5, '#97e1ff');
        c.save();
        this.oval(65, 59, 42, 42, ink);
        c.clip();
        this.portrait(s.hero, 23, 17, 84, 84, 1.1);
        c.restore();
        this.oval(65, 59, 42, 42, null, gold, 2.6);
        this.coin(54, 123, 13);
        this.txt(b.coins, 79, 123, 21, ivory, 'left', 700);
        if(b.armor){
            const loss=reduction(b.output),y=b.boss||b.vault?123:157;
            const x=y===123?151:45;
            this.box(x-9,y-13,loss?186:118,27,'#071527bf',null,5);
            this.txt('破甲 '+st.gear.pen+' / '+b.armor+(loss?'  减伤 '+loss+'%':''),x,y,15,loss?'#ffb477':'#9aebd6','left',670);
        }
        c.restore();
        if(b.siege){
            this.txt('曦光东门    ·    第 '+b.wave+' / 3 波',654,35,23,ivory,'center',800,true);
            this.txt('东门耐久  '+b.gateLife+'%     敌军  '+b.remaining,654,71,18,b.gateLife>30?gold:'#ff715a','center',740,true);
        }else if (b.training&&!b.boss) {
            this.txt('自由训练',640,44,26,ivory,'center',800,true);
            this.line(510,73,260);
        }else if(b.chambers&&!b.boss){
            this.txt(stageCode(b.dungeon)+'   '+(b.front?.place??dungeonName(b.dungeon)),640,35,23,ivory,'center',800,true);
            const detail=b.chamber!.cleared?'走向出口或点击路标   ·   Enter '+(b.chamber!.side?'返回':searchDoor(g.mainQuest,b)!==undefined?'搜索物资库':'前进'):
                b.roomName+'    ·    剩余 '+b.remaining+' 名敌人';
            this.txt(detail,640,68,17,gold,'center',700,true);
            if(!b.chamber!.cleared){
                const unseen=b.foes.filter(f=>f.hp>0&&(f.x<b.cam||f.x>b.cam+roomView));
                if(unseen.length&&b.foes.every(f=>f.hp<=0||!f.awake)){
                    const m=unseen.reduce((a,f)=>Math.abs(a.x-b.x)<Math.abs(f.x-b.x)?a:f);
                    this.txt(m.x<b.x?'←   前往下一队':'前往下一队   →',640,99,15,'#b6c5d9','center',700,true);
                }
            }

        }else if (!b.boss) {
            this.txt(b.vault?stageCode(b.dungeon)+'   '+vaultNames[vaultIndex(i)]:stageCode(i) + '   ' + titles[i], 640, 38, 23, ivory, 'center', 800, true);
            const v = clamp((b.x - 165) / (b.map.gate - 165), 0, 1);
            this.rect(485, 68, 310, 6, '#091027aa');
            this.rect(485, 68, v * 310, 6, gold);
            this.diamond(485 + 310 * (b.map.checkpoint - 165) / (b.map.gate - 165), 71, 7, b.lit ? '#87ffd4' : '#ddd5c5');
            for(const seal of b.map.seals.slice(0,-1))
                this.diamond(485+310*(seal.end-165)/(b.map.gate-165),71,4,seal.clear?'#97ffdd':'#e99073');
            if(!b.barrier)for(const m of b.mobs)if(m.elite)
                this.diamond(485+310*(b.map.decks[m.deck].x+575-165)/(b.map.gate-165),71,6,m.hp?'#ff9a5d':'#86ffe6');
            if(b.portal){
                const marker=485+310*(b.portalX-165)/(b.map.gate-165);
                this.diamond(marker,56,5,s.waypoints[vaultIndex(i)]?colors[b.region]:gray);
            }
            this.diamond(485 + 310 * v, 71, 8, '#fff3bf');
            this.diamond(799,70,7,gold);
        }
        else {
            const m = b.boss;
            if(m.id<66&&m.wind>0)this.txt(moveOf(m.id)[0],664,110,19,'#ffc787','center',700);
            if(m.id>=66&&m.cd>0&&m.cd<=.58)this.txt(['散射弹幕',moveOf(m.id)[0],'跃击'][m.pattern%3],664,110,19,'#ffc787','center',700);
            this.txt((b.binding?'火锁  ·  ':b.front?'主线  ·  ':b.epic?'史诗  ·  ':!b.training?'副本首领  ·  ':'')+enemyName(m.id), 662, 39, 25, ivory, 'center', 850, true);
            this.box(407, 62, 510, 19, '#270d18', '#eeaf80');
            this.rect(412, 66, 500 * m.hp / m.max, 11, this.grad(0, 66, 0, 11, '#ff875b', '#b52c3f'));
            if(!b.training)for(const frac of b.binding?[1/3,2/3]:m.id>=66?[.3,.48,.72]:[.55]){
                const x=412+500*frac;
                this.rect(x-1,65,2,13,'#37161e');
                this.diamond(x,62,4,m.hp>m.max*frac?gold:'#764750');
            }
            this.txt(Math.ceil(m.hp) + ' / ' + m.max, 663, 72, 14, '#fff', 'center', 700);
        }
        if(b.veteran)this.txt('强敌',352-v.inset,60,17,'#ffac66','left',800);
        const compact=v.header<1160;
        const dy=v.header<1111 ? Math.max(0,v.capY-17) : 0;
        const end=dy?W+v.inset-46:Math.min(W+v.inset-46,v.header-2);
        this.button('auto',end-(compact?171:220),29+dy,compact?97:136,49,
            (compact?'自动 ':'自动普攻  ')+(s.auto?'开':'关'),false,mobile?18:16);
        this.roundBtn('pause',end-27,54+dy,'Ⅱ');
        if(b.chambers&&b.boss){
            const left=b.remaining-Number(b.boss.hp>0);
            this.txt(b.runeNeeded?'先踏亮金色符印':left?'护卫剩余 '+left:b.boss.hp>0?'首领战': '',911,122,15,gold,'right',750,true);
        }
        if (b.labelTime > 0) {
            c.save();
            c.globalAlpha = clamp(b.labelTime * 2, 0, 1);
            this.rect(385, 146, 510, 62, this.grad(385, 146, 510, 0, '#07142700', '#071427de', '#07142700'));
            this.txt(b.banner, 640, 177, b.chambers?19:28, gold, 'center', 850, true);
            c.restore();
        }
        // Compact desktop controls leave the middle of the field unobstructed.
        const footer=b.chambers?585:563;
        this.rect(v.x,footer,v.w,H-footer-v.y,this.grad(0,footer,0,H-footer,'#04081200','#030919e8'));
        if(b.training){
            if(g.party){
                this.button('partyPrev',966,144,50,40,'‹',false,24);
                this.button('partyNext',1023,144,227,40,heroes[s.hero].name+'    换职业 Tab  ›',false,17);
            }
            if(s.hero===2){
                const mode=!g.redFrames?'单手巨剑':g.redReady?'双手旧版':'加载旧版中';
                this.txt(mode+'    /    F6 切换',30,139,17,ivory,'left',650,true);
            }
            this.button('opponent-',29,171,45,38,'‹',false,24);
            this.button('opponent+',261,171,45,38,'›',false,24);
            this.txt(enemyName(g.target),167,191,18,ivory,'center',750,true);
            this.txt(moveOf(g.target)[0]+'  ·  '+moveOf(g.target)[5],30,232,15,gold,'left',650,true);
            this.button('slomo',28,259,137,39,g.slowMotion?'正常速度 Z':'慢放   Z',false,15);
            this.button('home',179,259,128,39,'结束训练',false,16);
            this.txt('训练   /   全技能开放   ·   冷却 1.25 秒',640,b.boss?141:116,16,'#abf5e8','center',650);
        }else if(b.siege){
            this.txt('守住东门  ·  每波前 12 秒免受撞击',654,101,15,ivory,'center',700,true);
        }else if(b.chambers){
            this.floorPlan(b);
        }else if(!b.boss){
            const room=b.barrier,guard=b.warden,zone=b.dangerZone;
            const action=zone&&b.x>=zone.x&&b.x<zone.x+zone.w?'   ·   '+terrainNames[b.region]:'';
            let label=routeType(i)+'   ·   ';
            if(room){
                const n=b.mobs.filter(f=>b.active(f)&&f.hp>0).length;
                const rune=room.rune&&!room.rune.got?room.rune:null;
                label+=(b.room+1)+' / '+b.map.seals.length+'     ';
                if(room.clear)label+=b.ready?'进入光门  ›':'跃过断桥  ›';
                else if(b.ambush)label+='伏兵将至';
                else if(!n&&rune)label+=(b.x>rune.x+55?'← ':b.x<rune.x-55?'→ ':'↑ ')+'落到符印上';
                else label+='剩余 '+n+' 只'+(rune?'   ·   高台符印未亮':room.rune?'   ·   符印已亮':'');
            }else label+=guard?'击败精英  '+b.mobs.filter(m=>m.elite&&!m.hp).length+' / 2':'进入光门  ›';
            if(b.vault)label=b.sealed||(!b.region&&b.x<720)?powerUse[b.region]:
                guard?'击败首领   ·   '+enemyName(guard.id):'进入光门   ·   '+relics[vaultReward(i)][0];
            if(b.captain&&b.captain.hp>0&&!b.vault)this.txt('首领  ·  '+enemyName(b.captain.id)+'    '+encounters[b.dungeon][0],640,133,15,gold,'center',700);
            this.txt(label+action,640,105,17,b.ready||room?.clear?'#92ffe2':ivory,'center',700);
            // Keep a distant ambush visible, even when the hero camps the exit.
            if(room&&!room.clear||guard&&b.x>b.map.decks[guard.deck].x){
                const left=b.cam+v.x+12,right=left+v.w-24;
                for(const dir of [-1,1]){
                    const hidden=b.mobs.find(m=>m.hp>0&&(room?m.deck===room.room&&(!m.reserve||b.ambush):m===guard)
                        &&(dir<0?m.x<left:m.x>right));
                    if(!hidden)continue;
                    const px=dir<0?v.left+51:v.right-51,py=272;
                    this.box(px-42,py-16,84,32,'#1b1126e8','#f4a569',7);
                    const text=hidden.reserve?'伏兵':hidden.elite?'精英':'守卫';
                    this.txt(dir<0?'‹  '+text:text+'  ›',px,py,17,'#ffcd8a','center',750);
                }
            }
        }
        if(b.chainTime>0&&b.combo>1){
            const shift=b.chambers?54:0;
            this.txt(b.combo,1227,181+shift,47,gold,'right',900,true);
            this.txt('连  击',1224,220+shift,17,ivory,'right',800);
            this.rect(1226-109*b.chainTime/2,239+shift,109*b.chainTime/2,3,gold)
        }
        if(b.snare>0||b.reflect>0)this.txt(b.reflect>0?'弹体反射':'减速',274,99,15,'#bcf5ee','center',700);
        const task=branches(s.hero).find(j=>s.trials[j]===1&&roots[j]===s.hero&&trials[j][0]===i);
        const q=g.mainQuest;
        let taskY=b.armor&&!b.boss&&!b.vault?180:150;
        if(isTarget(q,b)){
            this.box(25-v.inset,taskY,307,56,'#071425dc','#bb9660');
            this.bell(49-v.inset,taskY+28,.6);
            this.txt('主线   ·   '+q.title,75-v.inset,taskY+17,16,gold,'left',760,true);
            this.txt(battleHint(q,b),75-v.inset,taskY+39,15,ivory);
            taskY+=61;
        }
        if(!b.training&&!b.vault&&!b.epic&&task!==undefined){
            this.box(21,taskY,354,62,'#071425d9','#aa8751');
            const progress=task===2||task===11||task===8?b.kills+' / '+(task===2?10:8):task===3&&b.chambers?(b.roomSeal?'已解封':'符印未亮'):
                task===5?(b.chambers?'物资库 '+b.branchClears+' / 1':'坠落 '+b.falls+' 次'):task===7?'首领战':'生命 '+Math.floor(b.hp/b.st.hp*100)+'%';
            this.txt('转职试炼   ·   '+trials[task][1],36,taskY+19,16,gold,'left',750);
            this.txt(progress,357,taskY+19,15,ivory,'right',700);
            this.txt(trialHint(task,s.platform),36,taskY+44,15,ivory);
        }
        if(b.atPortal&&vaultOpen(s,i))this.button('down',495,518,290,49,'↓   进入'+vaultNames[vaultIndex(i)],false,19);
        if(hasPower(s,2)&&b.ground<0)this.button('down',1109,545,131,45,'坠焰   V',false,18);
        this.shortcuts(b);
    }
    modal() {
        const g = this.game, s = g.save, b = g.battle;
        this.fillScreen('#030918bd');
        const report=g.screen==='result'?g.storyReport:undefined;
        const top=report?36:100;
        this.box(307, top, 666, 620-top, this.grad(0, top, 0, 620-top, '#1a2d49', '#0a1123'), '#e7c180', 18);
        this.box(314, top+7, 652, 606-top, null, '#a18b6b88', 15);
        this.line(381, 203, 518);
        if (g.screen === 'help') {
            this.txt('冒险指南', 640, 161, 34, ivory, 'center', 850, true);
            const rows = [
                ['移动',s.platform?'← → 移动，C 或空格跳跃，↓ 进入秘境':'方向键移动，C 或空格跳跃，清场后按 Enter 前进'],
                ['战斗','按住 X 原地三连击，O 切换自动普攻，空中按 V 坠焰'],
                ['战技','Q W E R T Y 和 A S D F G 共 11 格，龙骑士默认 Y 为阳光枪'],
                ['换键','营地按 H，鼠标移到战技上，按目标技能键'],
                ['破阵',s.platform?'清场后落到符印上，靠近晶壁按 X 击碎':'踩蓝色机关停止陷阱，首领房踩金色符印解封'],
                ['探索',s.platform?'M 选副本，跳上楼台点灯，关闭机关并获得护盾':'H 喝药，清理精英房补药，物资库可刷材料'],
                ['养成','H 学战技，J 装遗物，U 穿装备，K 强化装备'],
                ['主线','营地按 Q 看剧情和目标，完成后解锁下一阶段']
            ];
            rows.forEach(([title, desc], i) => { this.txt(title, 364, 233 + i * 38, 19, gold, 'left', 700); this.txt(desc, 453, 233 + i * 38, 18, gray); });
            this.button('home', 480, 530, 320, 55, '我知道了', true);
        }
        else if (g.screen === 'pause') {
            this.txt('暂停冒险', 640, 159, 36, ivory, 'center', 850, true);
            this.txt(b?.epic?'史诗讨伐  ·  '+enemyName(66+b.region):b?.training?'训练场  ·  '+enemyName(g.target):b?.vault?'秘境  ·  '+vaultNames[vaultIndex(s.stage)]:stageCode(s.stage) + '    ' + titles[s.stage], 640, 248, 22, gold, 'center', 700);
            this.button('resume', 435, 300, 410, 65, '继续冒险', true);
            (['musicOn','effectsOn','voicesOn'] as const).forEach((k,i)=>{
                this.button(k,353+i*194,389,184,55,['音乐','音效','英文语音'][i]+'  '+(s.sound&&s[k]?'开':'关'),false,19);
            });
            this.button(b?.vault?'return':'home', 435, 468, 410, 55, b?.epic?'返回史诗讨伐':b?.vault?(g.parent?'返回原副本':'返回手册'):'返回大世界');
            this.txt('离开将放弃当前未结算的奖励', 640, 566, 16, gray, 'center');
        }
        else if (b) {
            const win = b.finished === 1, stage = b.stage, lv = stats(s).lv;
            if(report){
                const {chapter:q,bonus,missing}=report;
                this.txt('主线  '+chapterNumber(q)+'   ·   '+q.title,640,80,30,gold,'center',850,true);
                this.txt(bonus?q.after:'副本已通关，主线还需在同一场完成以下目标',640,127,19,ivory,'center',600,true);
                this.txt(bonus?'主线经验  +'+bonus+(g.mainQuest?'':'     获得称号「'+honor+'」'):missing+'   ·   再次挑战',640,171,23,bonus?'#99ffcf':'#ffbf8c','center',820);
            }else this.txt(win ? (b.epic?'史诗讨伐成功':b.vault?'秘境探明':stage === 21 ? '旧巢已平定' : '副本通关') : b.siege&&!b.gateLife?'东门失守':'挑战失败', 640, 162, 35, gold, 'center', 900, true);
            this.txt((b.veteran?'强敌   ·   ':'')+(b.front?stageCode(b.dungeon)+'   '+b.front.place:b.epic?enemyName(66+b.region):b.vault?stageCode(b.dungeon)+'   '+vaultNames[vaultIndex(stage)]:stageCode(stage) + '    ' + titles[stage]), 640, 243, 22, ivory, 'center', 700);
            if(win){
                const sec=Math.floor(b.elapsed),clock=Math.floor(sec/60)+' 分 '+sec%60+' 秒';
                const detail=b.binding?'斩断三道火锁  ·  地脉之主归顺':b.siege?'成功抵御三波进攻':b.front?'击杀 '+enemyName(b.front.enemy):b.chambers?'清理 '+b.chambers.cells.filter(a=>a.cleared).length+' 间   /   物资库 '+b.branchClears+' 间':
                    b.vault?'取得遗物   '+relics[vaultReward(stage)][0]:'击败 '+enemyName(b.captain!.id);
                this.rect(430,274,420,1,'#ad916466');
                this.txt(detail,640,302,22,gold,'center',780);
                this.txt('用时  '+clock+'       受伤  '+b.damageTaken,640,332,16,gray,'center');
            }
            else
                this.txt(b.front?b.front.tip:b.output<1?'破甲不足，敌方减伤 '+reduction(b.output)+'%'+(g.parent?'  ·  返回大世界后按 U 换装':'  ·  按 U 换装再战'):b.epic?'注意预警，提前走位或跳跃':b.chambers?roomHint(b.dungeon,encounters[b.dungeon][1]):encounters[b.dungeon][1], 640, 305, 21, gray, 'center');
            if(!win&&!g.parent&&b.output<1){
                const farm=g.farming;
                this.button('farm',442,328,396,40,'刷装备   F     '+stageCode(farm)+'  '+dungeonName(farm),false,17);
            }else if(g.gain)this.txt(g.gain,640,357,18,'#93f7dc','center',700);
            this.txt('击败  ' + b.kills + '       金币  +' + b.coins + '       战斗经验  +' + b.xp, 640, 385, 19, ivory, 'center', 600);
            const loot=b.materials.map((n,k)=>n?materials[k]+' ×'+n:'').filter(Boolean);
            if(loot.length)this.txt(loot.join('    '),640,414,15,'#9de3fa','center',650);
            this.txt(b.cfg.name + '   Lv. ' + g.lastLevel + (lv > g.lastLevel ? '   →   Lv. ' + lv + '    升级！' : ''), 640, 450, 23, lv > g.lastLevel ? '#99ffcf' : gold, 'center', 700, true);
            const held=s.story[s.hero].held;
            if(held&&!g.questNote.includes('试炼'))this.txt('已暂存 '+held+' 经验   ·   完成「'+g.mainQuest?.title+'」后结算',640,484,17,gold,'center',650);
            else if(g.questNote)this.txt(g.questNote,640,484,17,'#9af6d6','center',650);
            else if(points(s)>0)this.txt('可分配 '+points(s)+' 点战技  ·  返回营地按 H 学习',640,484,17,'#9af6d6','center',650);
            const best=g.bestDrop;
            if(best>=0){
                const co=tones[quality(best)],j=owner(best);
                this.box(323,612,634,75,'#071224f6',co,9);
                this.gearIcon(j,slotOf(best),341,622,54,quality(best));
                this.txt(grades[quality(best)]+'  '+itemName(best)+'  ·  '+(j===12?'通用':heroes[j].name),410,637,19,co,'left',750,true);
                this.txt('共掉落 '+b.drops.length+' 件'+(b.salvaged?'   ·   重复已折合 '+b.salvaged+' 金币':'   ·   已存入装备库'),410,664,15,gray);
                if(!g.parent)this.button('gear',785,626,153,46,'装备库   U',false,17);
            }
            if(b.epic){
                this.button('home',354,516,235,60,'返回史诗讨伐');
                this.button('play',610,516,316,60,'再次挑战   Enter',true);return;
            }
            if(b.vault&&g.parent){
                this.button('return',489,516,win?302:211,60,g.parent?'返回原副本':'返回手册',win);
                if(!win)this.button('play',720,516,190,60,'再次挑战',true);
                return;
            }
            this.button('home', 353, 516, 173, 60, '返回大世界');
            if(!b.front||!win)this.button('play',545,516,155,60,'再战',!win||!!report?.missing);
            if(g.returnToMentor)this.button('mentor',719,516,207,60,'找导师   Enter',true,18);
            else if(report?.bonus)this.button('story',719,516,207,60,g.mainQuest?'下一章  Enter':'尾声  Enter',true,18);
            else this.button('next',719,516,207,60,'副本手册',win&&!report,19);
        }
    }
    background() {
        const b = this.game.battle, g = this.game;
        const {x,y,w,h}=this.v;
        if (!b || g.screen==='story'||g.screen==='gear'||g.screen==='epics'||g.screen === 'home' || g.screen === 'help' || g.screen === 'journey')
            return {name:'hall',x,y,w,h};
        const a=b.map.arena;
        const name = a ? ['wood','mine','abyss','wood'][b.region] : ['canopy','cavern','inferno'][b.region];
        const span=a?0:Math.max(260, W+620-w);
        return { name,x:x-(a?0:Math.round(b.cam/(b.map.length-W)*span)), y,w:w+span,h };
    }
    private hall() {
        // Extend only the side walls, sky and steps. Keep the circular crest
        // and the hero's feet on the dais in the original proportions.
        const v=this.v,c=this.ctx,im=this.img.hall;
        const X=[v.x,268,837,v.x+v.w],Y=[v.y,64,631,v.y+v.h];
        const sx=[0,268,837,W],sy=[0,64,631,H];
        for(let j=0;j<3;j++)for(let i=0;i<3;i++){
            c.drawImage(im,sx[i]*im.width/W,sy[j]*im.height/H,(sx[i+1]-sx[i])*im.width/W,
                (sy[j+1]-sy[j])*im.height/H,X[i],Y[j],X[i+1]-X[i]+.65,Y[j+1]-Y[j]+.65);
        }
    }
    draw(withBackground=true,pixelsX?:number,pixelsY?:number) {
        const c=this.ctx,g=this.game,v=this.v;
        const w=pixelsX??c.canvas.width,h=pixelsY??c.canvas.height;
        c.save();
        c.clearRect(0,0,w,h);
        c.imageSmoothingEnabled=true;
        c.imageSmoothingQuality='medium';
        c.scale(w/v.w,h/v.h);
        c.translate(-v.x,-v.y);
        g.controls.length=0;
        const bg=this.background();
        if(g.screen==='road')this.promenade();
        else if(g.screen==='story')this.story();
        else if(bg.name==='hall') this.hall();
        else if(withBackground&&!g.battle?.chambers) c.drawImage(this.img[bg.name],bg.x,bg.y,bg.w,bg.h);
        if (g.screen === 'home' || g.screen === 'help')this.home();
        else if(g.screen==='gear')this.wardrobe();
        else if(g.screen==='epics')this.raids();
        else if(g.screen==='jobs')this.jobs();
        else if(g.screen==='forge')this.forge();
        else if(g.screen==='book')this.book();
        else if(g.screen==='relic')this.relic();
        else if (g.screen === 'journey')
            this.journey();
        else if (g.battle&&g.screen!=='story')
            this.world(g.battle);
        if (['pause', 'help', 'result'].includes(g.screen)) {
            g.controls.length = 0;
            this.modal();
        }
        if (g.ttl > 0) {
            const toastY=g.screen==='gear'?23:100;
            this.box(405, toastY, 470, 53, '#081426ef', '#b89a66');
            this.txt(g.notice, 640, toastY+26, 18, ivory, 'center', 650);
        }
        if (v.portrait) {
            this.fillScreen('#030816ed');
            this.txt('请旋转设备，横屏冒险', 640, 360, 58, gold, 'center', 800, true);
            g.controls.length = 0;
        }
        c.restore();
    }
}
