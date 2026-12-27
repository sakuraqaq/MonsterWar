// All packaged samples are mono PCM16 with a standard 44-byte WAV header.
// Creator and offline use the JSON bank. The mini-game reads the same WAVs from subpackages.
type Pending = { key:string, voice:boolean, stop:()=>void };
export class Cues {
    ctx:any = null;
    bank: Record<string,string> = {};
    read: ((key:string)=>Uint8Array) | null = null;
    private decoded: Record<string,AudioBuffer> = {};
    private active = new Set<Pending>();
    private last: Record<string,number> = {};
    private ready = false;
    private effects = false;
    private voices = false;
    constructor(private open:()=>any = () => {
        const C = window.AudioContext || (window as any).webkitAudioContext;
        return C ? new C() : null;
    }, private fallback?: (name:string, done:()=>void)=>()=>void) {}
    configure(active:boolean, voices:boolean, effects:boolean) {
        this.voices=active && voices;
        this.effects=active && effects;
        for (const s of this.active) if (s.voice ? !this.voices : !this.effects) s.stop();
        if (!active) { this.last={}; return; }
        if (!(voices || effects)) return;
        if (!this.ready) {
            try { this.ctx=this.open(); } catch { this.ctx=null; }
            this.ready=true;
        }
        if (this.ctx?.state==='suspended' || this.ctx?.state==='interrupted') {
            try { this.ctx.resume()?.catch?.(()=>{}); } catch {}
        }
    }
    private buffer(name:string):AudioBuffer {
        if (this.decoded[name]) return this.decoded[name];
        let bytes:Uint8Array;
        if (this.read) bytes=this.read(name);
        else {
            const raw=atob(this.bank[name]);
            bytes=new Uint8Array(raw.length);
            for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
        }
        const pcm=new Int16Array(bytes.buffer,bytes.byteOffset+44,(bytes.length-44)/2);
        const b=this.ctx.createBuffer(1,pcm.length,22050);
        const data=b.getChannelData(0);
        for(let i=0;i<pcm.length;i++) data[i]=pcm[i]/32768;
        this.decoded[name]=b;
        return b;
    }
    play = (key:string) => {
        const voice=/^v\d+_/.test(key), now=Date.now();
        if(voice ? !this.voices : !this.effects) return;
        const cooldown=key==='coin'?65:key==='kill'||key==='boom'||key==='rush'?105:42;
        if(this.last[key] && now-this.last[key]<cooldown) return;
        // Skills interrupt ordinary attacks. Never layer two calls on top of one another.
        if(voice) {
            for(const c of this.active) if(c.voice) {
                if(/_[01]$/.test(key)) return;
                c.stop();
            }
        }
        if(this.active.size>=14) {
            const oldest=Array.from(this.active).find(c=>!c.voice);
            if(oldest) oldest.stop();
        }
        this.last[key]=now;
        const cue:Pending={key,voice,stop:()=>{}};
        const done=()=>{this.active.delete(cue);};
        this.active.add(cue);
        try {
            const ctx=this.ctx;
            if(!ctx) throw Error('WebAudio unavailable');
            const buffer=this.buffer(key);
            const node=ctx.createBufferSource();
            node.buffer=buffer;
            if (!voice && node.playbackRate) node.playbackRate.value=.962+Math.random()*.076;
            const gain=ctx.createGain();
            gain.gain.value=.88;
            node.connect(gain);gain.connect(ctx.destination);
            node.onended=()=>{done();node.disconnect?.();gain.disconnect?.();};
            cue.stop=()=>{
                done();
                try {
                    const t=ctx.currentTime;
                    gain.gain.setValueAtTime(.88,t);
                    gain.gain.linearRampToValueAtTime(0,t+.018);
                    node.stop(t+.019);
                } catch { try { node.stop(); } catch {} }
            };
            node.start(0);
        } catch (err) {
            if (this.fallback) {
                try { cue.stop=this.fallback(key,done); return; } catch {}
            }
            done();
            console.warn('音频无法播放',key,err);
        }
    };
    dispose() {
        this.configure(false,false,false);
        try { this.ctx?.close?.(); } catch {}
        this.ctx=null; this.decoded={}; this.ready=false;
    }
}
