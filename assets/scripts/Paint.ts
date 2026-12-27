import {field,impact,projectile,forecast,stamp,spells} from './Arcana';
import {keysPC,cooldown,points,routeType,routeHints,terrainNames} from './Content';
import {moveOf,windTime} from './Tactics';
import {PoseMixer} from './Skeleton';
import {puppet} from './Puppet';
import {beast} from './Beasts';
import {Action,battleZoom,heroScale} from './Tracks';
import { Game } from './Game';
import { W, H, clamp, stats, heroes, needed, regionId, stageCode, titles, regions, colors, range, enemyName, isArena } from './Content';

import { drawMotion } from './Motion';
import { Battle } from './Battle';
export type Art = Record<string, HTMLImageElement>;
const gold = '#f6d591', ink = '#0c1426', ivory = '#ffefd0', gray = '#c9d5e3', pi = Math.PI, tau = 2 * pi;
const serif = '"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';
const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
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
    star(x: number, y: number, r: number, on = true) {
        let arr: number[] = [];
        for (let i = 0; i < 10; i++) {
            const a = i * pi / 5 - pi / 2, v = i % 2 ? r * .49 : r;
            arr.push(x + Math.cos(a) * v, y + Math.sin(a) * v);
        }
        this.poly(arr, on ? this.grad(0, y - r, 0, r * 2, '#fffde0', '#ffcd49', '#ed8424') : '#27354a', on ? '#ffe49c' : '#9d9079', 1.15);
    }
    line(x: number, y: number, w: number, col = '#d9bb82') {
        this.rect(x, y, w, 1, this.grad(x, y, w, 0, col + '00', col, col + '00'));
        this.diamond(x + w / 2, y, 3, col);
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
        if (main) {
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
        const c=this.ctx, sheet=this.img['ui'+Math.floor(id/20)],w=sheet.width/5,h=sheet.height/4;
        c.save();
        if (round)
            this.oval(x + s / 2, y + s / 2, s / 2, s / 2, ink);
        else
            this.box(x, y, s, s, ink, gold, 6);
        c.clip();
        c.drawImage(sheet,id%5*w+5,Math.floor(id%20/5)*h+5,w-10,h-10,x,y,s,s);
        c.restore();
        if (round)
            this.oval(x + s / 2, y + s / 2, s / 2, s / 2, null, gold, 2);
        else
            this.box(x, y, s, s, null, gold, 6);
    }
    portrait(id: number, x: number, y: number, w: number, h: number, zoom = 1) {
        const c = this.ctx, k = h/70*zoom;
        c.save();
        c.beginPath();
        c.rect(x, y, w, h);
        c.clip();
        this.light(x + w * .5, y + h * .51, w * .88, heroes[id].tint + '9a');
        c.translate(x+w*.48,y+h*.39+131*k);
        c.scale(k,k);
        puppet(c,this.img,id,{action:'idle',phase:0,time:0,fx:false,portrait:true});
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
        puppet(c,this.img,id,{action:'idle',phase:t%2.4/2.4,time:t,skeleton:g.bones});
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
        this.rect(40, 275, 254 * (st.lv >= 30 ? 1 : st.xp / needed(st.lv)), 5, '#ffda8f');
        this.txt('经验', 40, 299, 15, gray);
        this.txt(st.lv >= 30 ? '已满级' : st.xp + ' / ' + needed(st.lv), 294, 299, 15, gray, 'right');
        this.txt('生命', 40, 344, 18, gray);
        this.txt(st.hp, 90, 344, 25, ivory, 'left', 700, true);
        this.txt('攻击', 182, 344, 18, gray);
        this.txt(st.atk, 234, 344, 25, ivory, 'left', 700, true);
        this.line(29, 379, 276);
        h.skills.forEach(([name,icon],i)=>{
            const x=39+i*55,r=s.skills[id][i];
            c.save();c.globalAlpha=r?1:.34;this.icon(icon,x,397,46,true);c.restore();
            this.oval(x+23,420,23,23,null,r?gold:'#697284',1.3);
            this.txt(keysPC[i],x+23,459,15,r?ivory:gray,'center',750);
            if(this.reg('book',x,394,52,80))this.txt(name,164,486,16,gold,'center',700);
        });
        this.button('book',39,501,255,48,'战技研习  H    ·    '+points(s)+' 点',points(s)>0,18);
        this.line(27, 566, 284);
        this.txt('武器强化  +' + st.rank, 40, 604, 20, gold, 'left', 700, true);
        if (st.rank < 15) {
            this.coin(223, 604, 10);
            this.txt(st.cost, 246, 604, 19, ivory);
        }
        this.button('upgrade', 39, 632, 255, 53, st.rank >= 15 ? '已满阶' : '强  化', false, 23);
        this.reg('hero' + ((id + 1) % 12), 365, 120, 348, 478);
        this.line(397, 641, 286);
        this.button('bones', 361, 650, 168, 44, g.bones?'隐藏骨架  B':'显示骨架  B',false,17);
        this.button('practice',546,650,169,44,'训练场   G',false,18);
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
        for (let i = 0; i < 12; i++) {
            const x = ox + i % 4 * 112, y = 114 + Math.floor(i / 4) * 128, w = 101, hh = 115, on = id === i, hot = this.reg('hero' + i, x, y, w, hh);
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
            this.txt(heroes[i].name, x + w / 2, y + 96, heroes[i].name.length >= 5 ? 15 : 17, on ? '#ffe59b' : ivory, 'center', 700, true);
            if (on) {
                this.box(x + 2, y + 2, w - 4, hh - 4, null, '#ffd581', 7);
                this.poly([x + 70, y + 1, x + 94, y + 1, x + 100, y + 7, x + 100, y + 31], '#ffdc8c');
                this.poly([x + 83, y + 10, x + 87, y + 14, x + 94, y + 6], null, '#593119', 2.5, false);
            }
        }
        const i = s.stage;
        this.reg('journey', ox, 511, 437, 83);
        c.save();
        this.box(ox, 511, 437, 83, '#1b263e', null, 8);
        c.clip();
        const bg = this.img[['wood', 'mine', 'abyss', 'wood'][regionId(i)]];
        c.drawImage(bg, 0, 20, bg.width, bg.height * .38, ox, 511, 437, 105);
        this.rect(ox, 511, 437, 83, this.grad(ox, 511, 437, 0, '#051224ee', '#07102199', '#030a17e8'));
        c.restore();
        this.box(ox, 511, 437, 83, null, '#a39172', 8);
        this.txt(regions[regionId(i)], 817, 535, 15, colors[regionId(i)], 'left', 650);
        this.txt(stageCode(i) + '   ' + titles[i], 817, 568, 24, ivory, 'left', 800, true);
        this.txt('选择关卡  ›', 1214, 554, 18, gold, 'right', 600);
        const hotMode=this.reg('difficulty',ox,611,143,73);
        const accent=s.veteran?'#ffb16c':'#b6f5e5';
        this.box(ox,611,143,73,this.grad(0,611,0,73,hotMode?'#47506b':s.veteran?'#66301e':'#183c4b','#0b1526'),accent,9);
        this.txt(s.veteran?'强敌  V':'标准  V',ox+71,636,22,accent,'center',800,true);
        this.txt(s.veteran?'金币 +35%':'切换难度',ox+71,664,14,ivory,'center');
        this.button('play', ox+156, 611, 281, 73, '开 始 冒 险', true, 28);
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
        this.txt('战技研习',58,61,37,ivory,'left',850,true);
        this.txt(h.name+'   /   Lv. '+stats(s).lv,251,66,20,h.tint,'left',600);
        this.txt('可用技能点   '+points(s),1004,63,22,gold,'right',800);
        this.button('home',1042,37,185,46,'返回营地   Esc',false,17);
        this.line(52,105,1176);
        const labels=['壹','贰','叁','肆','伍']
        this.light(203,350,262,h.tint+'33');
        const k=clamp(Math.floor((g.hoverY-123)/91),0,4),phase=(t%2)/1.22;
        c.save();c.translate(185,514);c.scale(1.76,1.76);
        puppet(c,this.img,s.hero,{action:phase>=1?'idle':('skill'+(k+1)) as Action,phase:phase%1,time:t,skeleton:g.bones})
        c.restore();
        this.txt('演示  /  '+h.skills[k][0],197,552,21,gold,'center',750,true);
        this.button('practice',66,598,261,61,'训练场    G',true,23);
        h.skills.forEach(([name,icon,,kind,desc],i)=>{
            const y=123+i*91,r=s.skills[s.hero][i],x=369,cd=cooldown(s.hero,i,r);
            this.box(x,y,855,81,i===k?'#20314eeb':'#0b1629e1',i===k?'#b69765':'#495269',6);
            this.rect(x+3,y+9,3,63,spells[s.hero*5+i].main);
            this.icon(icon,x+15,y+12,56);
            this.txt(keysPC[i],x+20,y+60,16,ivory,'center',850);
            this.txt(name,x+89,y+25,22,ivory,'left',750,true);
            this.txt(desc,x+89,y+56,16,gray);
            for(let j=0;j<3;j++)this.diamond(x+465+j*19,y+25,6,j<r?gold:'#495872');
            this.txt(r?labels[r-1]+' 阶':'未习得',x+484,y+56,15,r?gold:gray,'center');
            this.txt(cd+' 秒',x+611,y+25,18,h.tint,'center',700);
            this.txt(r===3?'冷却已最短':'下阶 '+cooldown(s.hero,i,r+1)+' 秒',x+611,y+55,14,gray,'center');
            if(r<3)this.button('learn'+i,x+689,y+16,149,49,(r?'强化':'学习')+'   '+(i+1),points(s)>0,18);
            else this.txt('已精通',x+765,y+40,19,gold,'center',650);
        });
        this.button('resetSkills',1048,600,174,51,'重置分配',false,18);
        this.txt('每升一级获得 1 点，每次学习或强化消耗 1 点',373,611,18,ivory);
        this.txt('按数字 1 – 5 分配技能点。重置可免费返还。训练场开放全部技能。',373,646,16,gray);
    }
    journey(){
        const g=this.game,c=this.ctx,s=g.save,i=g.chapter,co=colors[i];
        this.fillScreen('#020916da');
        this.txt('远征地图',59,59,36,ivory,'left',900,true);
        this.star(276,59,13);this.txt(s.stars.reduce((a,b)=>a+b,0)+' / 66',301,60,20,gold);
        this.button('home',1045,35,175,46,'返回营地   Esc',false,17);
        for(let j=0;j<4;j++)this.button('tab'+j,60+295*j,103,277,50,(j===3?'EX':'0'+(j+1))+'     '+regions[j],i===j,19)
        c.save();this.box(60,178,497,485,ink,'#9b865b',11);c.clip();
        const im=this.img[['canopy','cavern','inferno','wood'][i]];
        c.drawImage(im,-124,178,860,485);
        this.rect(60,178,497,485,this.grad(0,178,0,485,'#041423df','#05081c12','#080d1aed'));
        this.txt(i===3?'番外  /  旧日回声':'第'+['一','二','三'][i]+'章',88,219,18,co);
        this.txt(regions[i],87,261,37,ivory,'left',850,true);
        c.translate(312,565);c.scale(1.49,1.49);
        beast(c,this.img,66+i,{action:'idle',phase:g.time/2.4%1,time:g.time,skeleton:g.bones});
        c.restore();
        this.txt('首领   ·   '+enemyName(66+i),309,619,23,gold,'center',750,true);
        for(let j=0;j<(i===3?1:7);j++){
            const id=i*7+j,y=178+j*70,lock=id>s.unlocked,on=s.stage===id,hot=this.reg('level'+id,586,y,635,62);
            this.box(586,y,635,62,on?'#473724':hot?'#213858':'#101b2ce8',on?gold:hot?co:'#394459',6);
            this.txt(stageCode(id),608,y+31,20,co,'left',700);
            this.txt(titles[id],688,y+20,21,lock?'#9eabc2':ivory,'left',700,true);
            this.txt(isArena(id)?enemyName(66+i):routeHints[j],689,y+44,14,lock?'#93a0b4':gray);
            this.txt(routeType(id),963,y+31,17,isArena(id)?gold:gray,'center');
            if(lock)this.txt('未解锁',1186,y+31,17,'#94a0b6','right');
            else for(let k=0;k<3;k++)this.star(1081+39*k,y+31,12,k<s.stars[id]);
        }
        if(i===3)this.txt('击败熔冠君王后，挑战沉睡的巢核。',610,301,21,gray);
    }
    private mixers=new WeakMap<Battle,PoseMixer>();
    hero(b: Battle, ghost = false) {
        const c = this.ctx, id = b.save.hero, air = b.ground < 0;
        const stride = b.stride/tau%1, airborne=air?clamp((b.vy+824)/1740,0,1):-1;
        const k = (b.time-b.poseStart)/b.poseDuration;
        let action:Action = 'idle', phase = (b.time%2.4)/2.4;
        if(ghost||b.dash>0){action='dodge';phase=ghost?.45:clamp(1-b.dash/.19,0,1)}
        else if(k<1){action=b.lastPose;phase=k}
        else if(air){action='jump';phase=airborne}
        else if(b.run>.04){action='run';phase=stride}
        c.save();
        if(!ghost){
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
        if(!ghost&&!this.mixers.has(b))this.mixers.set(b,new PoseMixer());
        puppet(c,this.img,id,{action,phase,time:b.time,speed:air?0:b.run,stride,airborne,
            land:b.landing,injury:clamp(b.hurt/.17,0,1),variant:b.chain,skeleton:!ghost&&this.game.bones,fx:!ghost},ghost?undefined:this.mixers.get(b));
        c.restore();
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
            if (l.type === 'coin') {
                this.coin(l.x, y, 13, .32 + .68 * Math.abs(Math.cos(t * 2.25 + l.x / 160)));
                continue;
            }
            if(l.type==='rune'){
                if(l.room!==b.barrier?.room)continue;
                this.light(l.x,y,79,'#64ffefac');
                stamp(c,this.img,6,l.x,y,86,86,t*.56,.97);
                stamp(c,this.img,154,l.x,l.y+55,159,34,0,.91);
                this.diamond(l.x,y,21,'#9cffe6');this.diamond(l.x,y,17,'#102d45');
                this.txt('印',l.x,y,19,'#c9fff8','center',800,true);
                continue;
            }
            this.light(l.x, y, 55, l.type === 'star' ? '#ffd042aa' : '#7fffd794');
            if (l.type === 'star') {
                this.star(l.x, y, 25);
                this.diamond(l.x + 19, y - 18, 3 + 2 * Math.cos(t * 4), '#fffbe3');
            }
            else {
                this.oval(l.x, y, 16, 16, '#32b97e', '#f2ffcb', 2);
                this.txt('+', l.x, y - 1, 26, 'white', 'center', 900);
            }
        }
        const cp = b.map.checkpoint, y = b.map.checkY;
        this.rect(cp - 2, y - 167, 5, 167, '#d6b275');
        this.diamond(cp, y - 170, 8);
        this.poly([cp + 2, y - 157, cp + 78, y - 149, cp + 64, y - 128, cp + 78, y - 103, cp + 2, y - 109], b.lit ? '#2dba9b' : '#263967', gold);
        this.star(cp + 34, y - 132, 14, b.lit);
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
        if (b.stage % 7 === 4)
            this.fillScreen(this.grad(0, 0, 0, H, ...[['#23254b83', '#7053aa27'], ['#510c5c85', '#7e3ab315'], ['#6c1a3699', '#db492420']][b.region]));
        this.motes(57, colors[b.region], t, b.cam * .46);
        c.save();
        c.translate(-Math.round(b.cam) + Math.sin(t * 120) * b.shake, Math.cos(t * 157) * b.shake * .6 + Math.round(b.camY));
        if (!b.map.arena)
            this.deck(b);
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
            forecast(c,this.img,h.channel,x,498,r,['slam','pool','root'].includes(h.kind)?101:232,p,h.kind);
            this.rect(x-r,493,2*r,4,'#ff6f55ac');
            this.rect(x-r*p,493,2*r*p,4,'#fff4cb');
            this.txt('!', x, 385, 29, '#ffc58c', 'center', 900);c.restore();
        }
        for (const m of b.mobs) {
            if (m.x < b.cam+this.v.x - 205 || m.x > b.cam+this.v.x+this.v.w+205 || (m.hp <= 0 && m.death <= 0))
                continue;
            const x = m.x, y = m.y, h = m.height;
            if(!b.active(m))continue;
            if(m.mark>0)stamp(c,this.img,40,x,y-h-58,43,43);
            if(m.wind>0){
                const [,pattern,,r]=moveOf(m.id);
                const phase=1-m.wind/windTime(m.id),to=pattern==='rush'?m.x+m.face*r:m.aim;
                if(['pulse','guard','echo','drain'].includes(pattern)){
                    stamp(c,this.img,153,x,y-8,r*2,54)
                    stamp(c,this.img,153,x,y-8,r*2*phase,55*phase,0,.72,true)
                }else if(['rush','lance','pounce','blink'].includes(pattern)){
                    const len=pattern==='lance'?m.face*580:to-x,py=y-(pattern==='lance'?73:6);
                    stamp(c,this.img,156,x+len*.5,py,len,42,0,.8)
                    stamp(c,this.img,159,x+len*phase,py,44,42,0,.93,true)
                }
            }
            c.save();
            c.translate(x, y);
            if (m.hp <= 0) {
                c.globalAlpha = m.death / .48;
                c.translate(0, (.48 - m.death) * -55);
                c.rotate(.48 - m.death);
            }
            if (m.mode !== 'fly' && m.move <= 0)
                this.oval(0, 1, h * .42, h * .07, '#0708198f');
            c.scale(-m.face, 1);

            c.translate(Math.max(0, m.flash) * 74, 0);
            c.rotate(m.stun>0?.12*Math.sin(m.stun*16):0);
            if (m.boss && m.hp < m.max * .48)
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
            const wind=m.boss?.58:windTime(m.id);
            const charge=m.boss?m.cd:m.wind, casting=charge>0&&charge<=wind||m.anim>0;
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
                    this.txt('精英 · '+enemyName(m.id),x,py-16,16,'#ffd78a','center',800);
                else if (Math.abs(x - b.x) < 300)
                    this.txt(enemyName(m.id), x, py - 14, 14, '#ffefe1', 'center', 600);
            }
        }
        for (const f of b.fx)
            if (f.kind === 'trail') {
                c.save();
                c.globalAlpha = f.life * 1.7;
                c.translate(f.x, f.y);
                c.scale(f.dx, 1);
                this.hero(b,true);
                c.restore();
            }
        if (b.hp > 0)
            this.hero(b);
        for (const s of b.shots) {
            c.save();
            c.translate(s.x,s.y);
            c.rotate(Math.atan2(s.vy,s.vx));
            projectile(c,this.img,s.channel,s.r,t,s.kind==='wave',g.save.hero);
            c.restore();
        }
        for (const f of b.fx) {
            if(f.kind==='text'||f.kind==='trail')continue;
            const {kind,x,y,r,dx,dy,label}=f,k=f.life/f.dur,p=1-k;
            c.save();
            c.globalAlpha=Math.min(1,k*2.4);
            c.translate(x,y);
            if(kind==='signature'||kind==='landmark'||kind==='slipstream'){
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
            if(f.kind!=='text')continue;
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
        this.hud(b);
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
        c.restore();
        if (b.training&&!b.boss) {
            this.txt('自由训练',640,44,26,ivory,'center',800,true);
            this.line(510,73,260);
        }else if (!b.boss) {
            for (let k = 0; k < 3; k++)
                this.star(163 + k * 32-this.v.inset, 122, 13, k < b.stars);
            this.txt(stageCode(i) + '   ' + titles[i], 640, 38, 23, ivory, 'center', 800, true);
            const v = clamp((b.x - 165) / (b.map.gate - 165), 0, 1);
            this.rect(485, 68, 310, 6, '#091027aa');
            this.rect(485, 68, v * 310, 6, gold);
            this.diamond(485 + 310 * (b.map.checkpoint - 165) / (b.map.gate - 165), 71, 7, b.lit ? '#87ffd4' : '#ddd5c5');
            for(const seal of b.map.seals.slice(0,-1))
                this.diamond(485+310*(seal.end-165)/(b.map.gate-165),71,4,seal.clear?'#97ffdd':'#e99073');
            if(!b.barrier)for(const m of b.mobs)if(m.elite)
                this.diamond(485+310*(b.map.decks[m.deck].x+575-165)/(b.map.gate-165),71,6,m.hp?'#ff9a5d':'#86ffe6');
            this.diamond(485 + 310 * v, 71, 8, '#fff3bf');
            this.star(799, 70, 11);
        }
        else {
            const m = b.boss;
            if(m.cd>0&&m.cd<=.58)this.txt(['散射弹幕',moveOf(m.id)[0],'跃击'][m.pattern%3],664,110,19,'#ffc787','center',700);
            this.txt(enemyName(m.id), 662, 39, 25, ivory, 'center', 850, true);
            this.box(407, 62, 510, 19, '#270d18', '#eeaf80');
            this.rect(412, 66, 500 * m.hp / m.max, 11, this.grad(0, 66, 0, 11, '#ff875b', '#b52c3f'));
            if(!b.training)for(const frac of [.3,.48,.72]){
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
        if (b.labelTime > 0) {
            c.save();
            c.globalAlpha = clamp(b.labelTime * 2, 0, 1);
            this.rect(385, 146, 510, 62, this.grad(385, 146, 510, 0, '#07142700', '#071427de', '#07142700'));
            this.txt(b.banner, 640, 177, 28, gold, 'center', 850, true);
            c.restore();
        }
        // Compact desktop controls leave the middle of the field unobstructed.
        this.rect(v.x,563,v.w,157-v.y,this.grad(0,563,0,157,'#04081200','#030919e8'));
        if(b.training){
            this.button('opponent-',29,171,45,38,'‹',false,24);
            this.button('opponent+',261,171,45,38,'›',false,24);
            this.txt(enemyName(g.target),167,191,18,ivory,'center',750,true);
            this.txt(moveOf(g.target)[0]+'  ·  '+moveOf(g.target)[5],30,232,15,gold,'left',650,true);
            this.button('slomo',28,259,137,39,g.slowMotion?'正常速度 Z':'慢放   Z',false,15);
            this.button('home',179,259,128,39,'结束训练',false,16);
            this.txt('训练   /   全技能开放   ·   冷却 1.25 秒',640,b.boss?141:116,16,'#abf5e8','center',650);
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
            this.txt(b.combo,1227,181,47,gold,'right',900,true);
            this.txt('连  击',1224,220,17,ivory,'right',800);
            this.rect(1226-109*b.chainTime/2,239,109*b.chainTime/2,3,gold)
        }
        if(b.snare>0||b.reflect>0||b.dodgeReward>0)this.txt(b.dodgeReward>0?'反击就绪':b.reflect>0?'弹体反射':'减速',276,123,16,'#bcf5ee','center',700);
        this.txt('←  →   移动     ↑   跳跃 / 二段跳',38,644,16,ivory,'left',650);
        this.txt('J   普攻     Shift   闪避'+(b.cool[5]>0?'  '+b.cool[5].toFixed(1):''),38,678,16,gray);
        this.txt('B   骨架     F   自动普攻',1240,643,16,ivory,'right',650);
        this.txt(b.training?'[  /  ]   切换训练对手':'Esc    暂停冒险',1240,677,16,gray,'right');
        for(let j=0;j<5;j++){
            const [name,icon]=b.cfg.skills[j],r=b.rank(j),px=416+j*112,py=637,cd=b.cool[j];
            const hot=this.reg('pad'+keysPC[j].toLowerCase(),px-47,py-42,94,106);
            this.oval(px,py,35,35,'#080f20ef',hot?'#fff2a1':r?gold:'#5b6374',2);
            c.save();if(!r)c.globalAlpha=.26;
            this.icon(icon,px-31,py-31,62,true);c.restore();
            if(cd>0||!r){
                this.oval(px,py,31,31,'#040812b8');
                if(cd){
                    c.beginPath();c.arc(px,py,33,-pi/2,-pi/2+tau*(1-cd/(b.training?1.25:cooldown(s.hero,j,r))));
                    c.strokeStyle=spells[s.hero*5+j].edge;c.lineWidth=3;c.stroke();
                }
                this.txt(cd?cd.toFixed(1):'未学',px,py,cd?18:15,ivory,'center',750)
            }
            this.box(px-42,py-37,26,24,'#111729',r?gold:'#657a96',4);
            this.txt(keysPC[j],px-29,py-25,15,r?gold:gray,'center',800);
            this.txt(name,px,691,16,r?ivory:'#a0abbb','center',700,true);
            if(hot){
                this.box(439,536,402,39,'#081428ef','#a78859');
                this.txt(r?b.cfg.skills[j][4]:'在营地按 H 学习此技能',640,556,17,ivory,'center');
            }
        }
    }
    modal() {
        const g = this.game, s = g.save, b = g.battle;
        this.fillScreen('#030918bd');
        this.box(307, 100, 666, 520, this.grad(0, 100, 0, 520, '#1a2d49', '#0a1123'), '#e7c180', 18);
        this.box(314, 107, 652, 506, null, '#a18b6b88', 15);
        this.line(381, 203, 518);
        if (g.screen === 'help') {
            this.txt('冒险指南', 640, 161, 34, ivory, 'center', 850, true);
            const rows = [['移动','← → 移动，↑ 跳跃，空中再按 ↑ 二段跳'],['战斗','按住 J 连击，Q E R T Y 或 1 – 5 施放战技'],['反击','Shift 闪避躲开攻击，短时间内下一击伤害提升'],['破阵','清场后落到符印上。出现红圈时跳跃或闪避'],['突围','击败两名金标精英。弹跳台自动起跳，可接二段跳'],['养成','营地按 H 学习技能，消耗金币强化武器'],['难度','营地按 V 切换强敌模式，按 G 进入训练场']];
            rows.forEach(([title, desc], i) => { this.txt(title, 364, 240 + i * 40, 19, gold, 'left', 700); this.txt(desc, 453, 240 + i * 40, 18, gray); });
            this.button('home', 480, 530, 320, 55, '我知道了', true);
        }
        else if (g.screen === 'pause') {
            this.txt('暂停冒险', 640, 159, 36, ivory, 'center', 850, true);
            this.txt(b?.training?'训练场  ·  '+enemyName(g.target):stageCode(s.stage) + '    ' + titles[s.stage], 640, 248, 22, gold, 'center', 700);
            this.button('resume', 435, 300, 410, 65, '继续冒险', true);
            (['musicOn','effectsOn','voicesOn'] as const).forEach((k,i)=>{
                this.button(k,353+i*194,389,184,55,['音乐','音效','英文语音'][i]+'  '+(s.sound&&s[k]?'开':'关'),false,19);
            });
            this.button('home', 435, 468, 410, 55, '返回营地');
            this.txt('返回营地将放弃本关未结算的奖励', 640, 566, 16, gray, 'center');
        }
        else if (b) {
            const win = b.finished === 1, stage = s.stage, lv = stats(s).lv;
            this.txt(win ? (stage === 20 ? '王冠陨落 · 三章通关' : stage === 21 ? '旧巢已平定' : '关卡胜利') : '挑战失败', 640, 162, 35, gold, 'center', 900, true);
            this.txt((b.veteran?'强敌   ·   ':'')+stageCode(stage) + '    ' + titles[stage], 640, 243, 22, ivory, 'center', 700);
            if (win) {
                for (let j = 0; j < 3; j++)
                    this.star(556 + j * 84, 312 - (j === 1 ? 10 : 0), j === 1 ? 40 : 33, b.stars > j);
            }
            else
                this.txt(b.boss ? '看准红色预警，跳起或闪避重击' : '沿金币路线二段跳，利用绿球恢复生命', 640, 305, 21, gray, 'center');
            this.txt('击败  ' + b.kills + '       金币  +' + b.coins + '       经验  +' + b.xp, 640, 389, 21, ivory, 'center', 600);
            this.txt(b.cfg.name + '   Lv. ' + g.lastLevel + (lv > g.lastLevel ? '   →   Lv. ' + lv + '    升级！' : ''), 640, 442, 24, lv > g.lastLevel ? '#99ffcf' : gold, 'center', 700, true);
            if(points(s)>0)this.txt('可分配 '+points(s)+' 点战技  ·  返回营地按 H 学习',640,484,17,'#9af6d6','center',650);
            this.button('home', 353, 516, 173, 60, '返回营地');
            if (win && stage < 21) {
                this.button('play', 545, 516, 146, 60, '重玩');
                this.button('next', 710, 516, 216, 60, stage === 20 ? '隐藏挑战' : '下一关', true);
            }
            else
                this.button('play', 560, 516, 366, 60, '再次挑战', true);
        }
    }
    background() {
        const b = this.game.battle, g = this.game;
        const {x,y,w,h}=this.v;
        if (!b || g.screen === 'home' || g.screen === 'help' || g.screen === 'journey')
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
        c.scale(w/v.w,h/v.h);
        c.translate(-v.x,-v.y);
        g.controls.length=0;
        const bg=this.background();
        if(bg.name==='hall') this.hall();
        else if(withBackground) c.drawImage(this.img[bg.name],bg.x,bg.y,bg.w,bg.h);
        if (g.screen === 'home' || g.screen === 'help')this.home();
        else if(g.screen==='book')this.book();
        else if (g.screen === 'journey')
            this.journey();
        else if (g.battle)
            this.world(g.battle);
        if (['pause', 'help', 'result'].includes(g.screen)) {
            g.controls.length = 0;
            this.modal();
        }
        if (g.ttl > 0) {
            this.box(405, 100, 470, 53, '#081426ef', '#b89a66');
            this.txt(g.notice, 640, 126, 18, ivory, 'center', 650);
        }
        if (v.portrait) {
            this.fillScreen('#030816ed');
            this.txt('请旋转设备，横屏冒险', 640, 360, 58, gold, 'center', 800, true);
            g.controls.length = 0;
        }
        c.restore();
    }
}
