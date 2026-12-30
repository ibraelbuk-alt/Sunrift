// Sunrift's sounds are synthesized locally. No audio is loaded or started before a gesture.
(function (S) {
  'use strict';
  const rand = (lo, hi) => lo + Math.random() * (hi-lo);
  const choose = list => list[Math.floor(Math.random()*list.length)];
  const clamp = value => Math.max(0, Math.min(1, value));

  // Impact pitch, grit frequency, and material. Step, chip and placement sounds
  // use different envelopes and retain the block's underlying timbre.
  const rock = [260,2050,'stone'], brush = [108,3370,'brush'];
  const profiles = [rock, [112,1850,'brush'], [104,950,'earth'], rock,
    [218,1710,'stone'], [89,2900,'sand'], [133,2420,'gravel'], [155,670,'wood'],
    brush, [186,850,'wood'], [1160,4300,'glass'], [133,740,'water'],
    [197,1400,'stone'], [246,1760,'stone'], [282,2060,'stone'], [312,2360,'stone'],
    [340,2480,'stone'], [196,903,'wood'], brush, brush, brush];

  class Audio {
    constructor() {
      this.prefs = {sound:true, music:false, volume:0.65};
      this.ctx = null;
      this.playing = this.swimming = this.night = false;
      this.nextNature = this.nextPad = this.nextChime = 0;
      this.chord = [];
      this.steps = 0;
    }

    wake() {
      if (this.failed) return;
      try {
        if (!this.ctx) {
          const Context = window.AudioContext || window.webkitAudioContext;
          if (!Context) return;
          this.ctx = new Context();
          this.init();
        }
        if (this.ctx.state === 'suspended' && !this.ctx.startRendering) this.ctx.resume().catch(()=>{});
      } catch {
        // A browser with audio disabled can still run the simulation.
        this.failed = true;
        this.dispose();
      }
    }

    init() {
      const c = this.ctx;
      const limit = c.createDynamicsCompressor();
      limit.threshold.value = -12;
      limit.knee.value = 12;
      limit.ratio.value = 5;
      limit.attack.value = 0.004;
      limit.release.value = 0.19;
      limit.connect(c.destination);
      const bus = target => {
        const g=c.createGain();
        g.gain.value=0;
        g.connect(target);
        return g;
      };
      this.master = bus(limit);
      this.fx = bus(this.master);
      this.environment = bus(this.master);
      this.music = bus(this.master);

      this.noise = c.createBuffer(1, c.sampleRate*4, c.sampleRate);
      const data=this.noise.getChannelData(0);
      for (let i=0; i<data.length; i++) data[i]=rand(-1,1);

      // Two continuous filtered air currents, softly modulated at different rates.
      const current = (type,hz,amount,rate) => {
        const source=c.createBufferSource(), filter=c.createBiquadFilter();
        source.buffer=this.noise;
        source.loop=true;
        filter.type=type;
        filter.frequency.value=hz;
        filter.Q.value=0.45;
        const gain=bus(this.environment);
        source.connect(filter).connect(gain);
        source.start(0,rand(0,3));
        const motion = c.createOscillator(), depth = c.createGain();
        motion.frequency.value=rate;
        depth.gain.value=amount;
        motion.connect(depth).connect(filter.frequency);
        motion.start();
        return gain;
      };
      this.air = current('lowpass', 438, 136, 0.056);
      this.waves = current('bandpass', 590, 186, 0.25);
      this.mix(true);
    }

    settings(values) {
      const p=this.prefs;
      if (typeof values.sound==='boolean') p.sound=values.sound;
      if (typeof values.music==='boolean') p.music=values.music;
      if (Number.isFinite(values.volume)) p.volume=clamp(values.volume);
      this.mix();
    }

    mix(initial=false) {
      if (!this.ctx) return;
      const p=this.prefs, now=this.ctx.currentTime;
      const fade = (channel, value, duration=0.025) => {
        if (initial) channel.gain.value=value;
        else channel.gain.setTargetAtTime(value,now,duration);
      };
      fade(this.master,p.volume);
      fade(this.fx,p.sound ? 1 : 0);
      fade(this.music,this.playing && p.music ? 1 : 0,0.15);
      fade(this.environment,this.playing && p.sound ? 1 : 0,0.075);
      fade(this.air,this.swimming ? 0.035 : this.night ? 0.072 : 0.099,0.35);
      fade(this.waves,this.swimming ? 0.092 : 0,0.14);
    }

    // A finite voice stops itself, including when simulation time is paused.
    voice(node, bus, start, length, volume, attack) {
      const amp=this.ctx.createGain();
      const end=start+length;
      amp.gain.setValueAtTime(0,start);
      amp.gain.linearRampToValueAtTime(volume,start+Math.min(length*0.48,attack));
      amp.gain.exponentialRampToValueAtTime(0.00004,end);
      amp.gain.linearRampToValueAtTime(0,end+0.012);
      node.connect(amp).connect(bus);
      return end+0.015;
    }

    tone(hz, to, length, volume, delay=0, wave='sine', bus=this.fx, attack=0.006) {
      const c=this.ctx, start=c.currentTime+delay, o=c.createOscillator();
      o.type=wave;
      o.frequency.setValueAtTime(hz,start);
      o.frequency.exponentialRampToValueAtTime(to,start+length);
      const end=this.voice(o,bus,start,length,volume,attack);
      o.start(start);
      o.stop(end);
    }

    rush(hz, to, length, volume, delay=0, q=0.65, bus=this.fx, attack=0.004) {
      const c=this.ctx, start=c.currentTime+delay;
      const src=c.createBufferSource(), filter=c.createBiquadFilter();
      src.buffer=this.noise;
      filter.type='bandpass';
      filter.Q.value=q;
      filter.frequency.setValueAtTime(hz,start);
      filter.frequency.exponentialRampToValueAtTime(to,start+length);
      src.connect(filter);
      const end=this.voice(filter,bus,start,length,volume,attack);
      src.start(start,rand(0,2));
      src.stop(end);
    }

    impact(event, id, volume) {
      const [base, grit, kind]=profiles[id] || rock;
      const step=event==='step', chip=event==='break';
      const level=volume*(step ? 0.46 : chip ? 1 : 0.83);
      const pitch=rand(0.91,1.085)*(step && (this.steps++%2) ? 0.9 : 1);
      const f=base*pitch, g=grit*pitch;
      if (kind==='water') {
        this.rush(g,g*2.5,0.46,0.43*level,0,0.54,this.fx,0.04);
        for (let i=0; i<3; i++) this.tone(rand(250,540),rand(590,1060),0.15,0.055*level,i*0.045);
        return;
      }
      if (kind==='glass') {
        this.tone(f,f*0.99,0.32,0.076*level);
        this.tone(f*1.58,f*1.55,0.42,0.04*level,0.012);
        if (chip) for (let i=0;i<5;i++) {
          const shard=rand(1670,3330);
          this.tone(shard,shard*0.94,0.23,0.038*level,rand(0.018,0.145));
        }
      } else {
        const hard=kind==='wood' || kind==='stone';
        this.tone(f,hard ? f*0.48 : f*0.63, hard ? 0.14 : 0.18, level*(hard?0.17:0.12),0, hard?'triangle':'sine');
        if (kind==='wood') this.tone(f*1.56,f*1.17,0.2,0.073*level,0.009,'triangle');
        if (kind==='stone') this.tone(f*2.4,f,0.066,level*0.066);
      }
      const soft=kind==='brush'||kind==='sand'||kind==='earth';
      this.rush(g,g*0.48,soft ? 0.22 : 0.1,0.27*level,0,soft?0.58:1);
      const pieces=chip ? 4 : (kind==='brush'||kind==='gravel') ? 2 : 0;
      for (let i=0; i<pieces; i++) {
        const hz=g*rand(0.55,1.54);
        this.rush(hz,hz*0.54,rand(0.05,0.16),level*rand(0.1,0.23),0.023+i*0.028,rand(0.4,1.5));
      }
      if (!step && !chip) this.tone(110,68,0.13,0.16*level,0.008);
    }

    play(event, id=0, distance=1) {
      if (!this.ctx || !this.prefs.sound || this.prefs.volume===0 || !Number.isFinite(distance)) return;
      const v=1/(1+(distance/4.6)**2);
      if (v<0.01) return;
      switch (event) {
        case 'step': case 'place': case 'break': this.impact(event,id,v); break;
        case 'click': this.tone(470,315,0.082,0.105*v,0,'triangle'); break;
        case 'select': this.tone(385,490,0.064,0.069*v,0,'triangle'); break;
        case 'pickup':
          this.tone(550,697,0.115,0.075*v);
          this.tone(880,1050,0.18,0.058*v,0.048); break;
        case 'swing': this.rush(1180,290,0.21,0.37*v,0,0.7,this.fx,0.044); break;
        case 'eat':
          for (let i=0;i<3;i++) {
            this.rush(rand(1420,2580),400,0.17,0.32*v,i*0.097);
            this.tone(190,121,0.096,0.082*v,i*0.097);
          } break;
        case 'hurt':
          this.tone(191,57,0.31,0.23*v,0,'triangle');
          this.rush(465,120,0.38,0.53*v); break;
        case 'hit':
          this.rush(1840,380,0.23,0.37*v);
          this.tone(250,78,0.19,0.19*v,0,'triangle'); break;
        case 'defeat':
          this.rush(1120,175,0.39,0.35*v);
          this.tone(196,47,0.44,0.2*v,0,'triangle'); break;
        case 'bleat': {
          const hz=rand(304,364);
          for(let i=0;i<5;i++) {
            const a=hz*(1+0.1*Math.sin(i*1.1));
            this.tone(a,a*0.9,0.25,0.075*v,i*0.063,'triangle',this.fx,0.044);
            this.tone(a*1.99,a*1.79,0.21,0.031*v,i*0.063,'sine',this.fx,0.043);
          } break;
        }
        case 'chirp':
          this.tone(715,1240,0.125,0.068*v,0,'triangle',this.fx,0.04);
          this.tone(1145,360,0.225,0.057*v,0.07,'triangle'); break;
        case 'hiss':
          this.rush(1180,4750,0.43,0.25*v,0,1.45,this.fx,0.075);
          this.tone(113,70,0.4,0.08*v,0,'triangle'); break;
      }
    }

    nature(now) {
      if (now<this.nextNature) return;
      if (this.swimming) {
        this.rush(540,2070,0.68,0.12,0,1.2,this.environment,0.16);
        const hz=rand(270,690);
        this.tone(hz,hz*1.8,0.19,0.024,0,'sine',this.environment,0.036);
        this.nextNature=now+rand(0.35,1.1);
      } else {
        const f=this.night ? rand(3200,3800) : rand(1650,2490);
        const calls=this.night ? 5 : choose([2,3,4]);
        for (let i=0;i<calls;i++) {
          const hz=this.night ? f : f*rand(0.86,1.13);
          this.tone(hz,hz*(this.night ? 1.03 : i%2 ? 0.78 : 1.22),this.night ? 0.085 : 0.23,
            this.night?0.006:0.016,i*(this.night?0.084:0.163),'sine',this.environment,0.035);
        }
        this.nextNature=now+rand(4,11);
      }
    }

    // The score is an evolving set of overlapping, detuned pads. Bell notes are
    // selected from the active harmony with independent, irregular spacing.
    score(now) {
      if (now>=this.nextPad) {
        const palette=this.night ? [[-3,4,12,16],[2,9,14,17],[-5,2,10,16]] :
          [[0,7,14,21],[5,12,16,21],[-3,4,12,16],[-5,2,11,16]];
        this.chord=choose(palette).map(interval=>110*Math.pow(2,interval/12));
        for (const f of this.chord) {
          const delay=rand(0,1.15);
          this.tone(f,f*1.0008,14,0.049,delay,'sine',this.music,2.6);
          this.tone(f*1.0019,f*0.9988,12,0.022,delay+0.15,'triangle',this.music,3.4);
        }
        this.nextPad=now+rand(7.2,10.8);
      }
      if (now>=this.nextChime) {
        const f=choose(this.chord)*choose([2,2,4]);
        this.tone(f,f*0.999,3.8,0.038,0,'sine',this.music,0.028);
        this.tone(f*2.008,f*2,1.4,0.009,0.006,'sine',this.music,0.023);
        this.tone(f*0.998,f,3.1,0.012,0.42,'sine',this.music,0.14);
        this.nextChime=now+rand(1.1,4.6);
      }
    }

    update(dt, night, swimming, playing) {
      if (!this.ctx) return;
      const now=this.ctx.currentTime;
      if (night!==this.night || swimming!==this.swimming || playing!==this.playing) {
        this.night=night;
        this.swimming=swimming;
        this.playing=playing;
        this.nextNature=now+(swimming?0.05:rand(0.7,2.4));
        this.mix();
      }
      if (!playing || !this.prefs.volume) return;
      if (this.prefs.sound) this.nature(now);
      if (this.prefs.music) this.score(now);
    }

    dispose() {
      if (this.ctx?.close) this.ctx.close().catch(()=>{});
      this.ctx=this.noise=null;
      this.nextNature=this.nextPad=this.nextChime=0;
    }
  }

  S.Audio=Audio;
})(window.SR);
