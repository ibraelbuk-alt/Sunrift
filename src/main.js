(function(S,T){
  'use strict';
  const $=id=>document.getElementById(id);
  const optionKey='sunrift.options.v1',worldKey='sunrift.world.v1.',listKey='sunrift.list.v1';
  const defaults={radius:5,fov:72,volume:.58,sensitivity:100,fps:true,position:true,sound:true,music:false};
  function read(key,otherwise){
    try{return JSON.parse(localStorage.getItem(key))??otherwise;}catch{return otherwise;}
  }
  function write(key,value){
    try{localStorage.setItem(key,JSON.stringify(value)); return true;}
    catch{return false;}
  }
  const timeOfDay=.085, pick={23:1,24:2,27:3,28:4};
  const placeable=id=>id>0 && id<=20 && id!==11 && id!==12;
  const toolTier=id=>id===16||id===15?3:id===14?2:id===13?1:0;
  const hardness=[0,.32,.27,1.18,1.12,.23,.35,.79,.18,.51,.22,0,Infinity,1.45,1.76,2,2.14,.75,.055,.055,.055];
  const screens=['home','pause','death','options','controls','worlds','inventory'];
  class Game{
    constructor(){
      this.mode='loading'; this.atHome=true;
      this.options={...defaults,...read(optionKey,{})};
      this.list=read(listKey,{seed:'Amberfall',seeds:['Amberfall']});
      this.keys={};this.fps=0;this.toastTimer=0;
      this.view=new S.View(); this.audio=new S.Audio();
      if(this.view.software && !read(optionKey,null))this.options.radius=3;
      this.audio.settings(this.options);
      this.bind(); this.configure();
      $('worldPic').src=S.icon(1);
      this.load(this.list.seed);
      $('boot').hidden=true;
      $('playtext').textContent='Play'; $('play').disabled=false;
      this.show('home'); S.loop(this);
    }
    load(seed){
      this.wild?.dispose();this.world?.dispose();
      this.view.bits.length=0;
      this.seed=this.list.seed=seed;
      if(!this.list.seeds.includes(seed)) this.list.seeds.unshift(seed);
      write(listKey,this.list);
      $('worldName').textContent=seed;
      const data=read(worldKey+seed,{});
      this.world=new S.World(this.view.scene,seed,data.edits||{});
      const sp=this.world.spawn;
      this.world.preload(sp.x,sp.z,Math.min(5,this.options.radius));
      this.time=data.time??timeOfDay;this.day=data.day||1;this.night=this.time>.51 && this.time<.99;
      this.slot=data.slot||0;
      this.inv=new S.Inventory(data.slots,()=>this.changed(),()=>this.play());
      this.player=this.makePlayer(data.player);
      this.wild=new S.Wildlife(this.view.scene,this.world,{
        damage:(amount,name)=>this.player.hurt(amount,name),
        drop:(id,n,x,y,z)=>{
          this.view.burst(x,y,z,id,9);
          const left=this.inv.add(id,n);
          if(left)this.notify('Pack full'); else this.notify('+'+n+' '+S.names[id]);
        },
        sound:(name,d)=>this.audio.play(name,0,d)
      });
      this.changed(); this.resetInput(); this.savedAt=performance.now();
    }
    makePlayer(data){
      return new S.Player(this.world,data,{
        step:id=>this.audio.play('step',id),
        hurt:source=>{
          this.audio.play('hurt');
          $('ouch').animate([{opacity:1},{opacity:0}],{duration:450});
          if(this.player.health<=0){
            $('cause').textContent='Lost to '+source+' on day '+this.day+'.';
            this.show('death');this.save();
          }
        }
      });
    }
    save(){
      const ok=write(worldKey+this.seed,{time:this.time,day:this.day,slot:this.slot,
        slots:this.inv.snapshot(),edits:this.world.edits,player:this.player.save()});
      this.savedAt=performance.now();
      if(!ok)this.notify('Save failed. Check browser storage or free up space.',6000);
      return ok;
    }
    changed(){this.view.belt(this.inv,this.slot);}
    notify(text,ms=1800){
      clearTimeout(this.toastTimer);
      $('toast').textContent=text; $('toast').hidden=false;
      this.toastTimer=setTimeout(()=>$('toast').hidden=true,ms);
    }
    resetInput(){
      this.keys={};this.left=this.right=false;
      this.mineKey=null;this.progress=0;this.attackDelay=this.useDelay=0;
      this.prey=this.target=null;
      if(this.player)this.player.jumpBuffer=0;
    }
    show(mode){
      if(this.mode==='inventory' && mode!=='inventory')this.inv.close();
      this.mode=mode;this.resetInput();
      for(const id of screens)$(id).hidden=id!==mode;
      $('toast').hidden=true;
      $('hud').hidden=mode!=='play';
      document.body.classList.toggle('playing',mode==='play');
      if(mode==='pause') $('pauseWorld').textContent=this.seed+'  •  Day '+this.day;
      if(mode!=='play' && document.pointerLockElement)document.exitPointerLock();
      if(mode==='home'){
        this.atHome=true;
        this.wild.mobs.forEach(m=>m.root.visible=false);
        this.view.bits.length=0;
      }
    }
    lock(){
      if(document.pointerLockElement || this.locking || this.mode!=='play') return;
      if(!$('game').requestPointerLock){this.fallback();return;}
      this.locking=true;
      try{
        const r=$('game').requestPointerLock();
        if(r?.catch) r.catch(()=>this.fallback());
      }catch{this.fallback();}
    }
    fallback(){
      this.locking=false;
      if(this.mode==='play' && !document.pointerLockElement){
        this.freeLook=true;
        this.notify('Click the landscape to capture the mouse. Arrow keys also look around.',3200);
      }
    }
    play(){
      this.audio.wake();
      const fresh=this.atHome;
      this.atHome=false;
      if(this.player.health<=0){this.show('death');return;}
      this.show('play'); $('game').focus({preventScroll:true});
      this.freeLook=false;this.lock();
      const p=this.player.pos;
      if(fresh){
        this.hint=9;
        this.world.preload(p.x,p.z,Math.min(this.options.radius,5));
        this.wild.mobs.forEach(m=>m.root.visible=true);
      }
      this.findTarget();
    }
    pause(){if(this.mode==='play'){this.show('pause');this.save();}}
    openInv(table=false){this.show('inventory');this.inv.open(table);}
    select(i){
      this.slot=(i+9)%9;
      this.audio.play('select'); this.changed(); this.progress=0;
    }
    findTarget(){
      const pos=this.player.eyes(),dir=this.player.aim();
      this.target=S.cast(this.world,pos,dir,5.7);
      this.prey=this.wild.raycast(pos,dir,Math.min(3.7,this.target?.dist??Infinity));
    }
    get held(){return this.inv.slots[this.slot]?.id||0;}
    wearTool(){
      const id=this.held;
      if(!S.durability[id])return;
      if(this.inv.wear(this.slot)){
        this.audio.play('break',10);
        this.notify(S.names[id]+' broke');
        this.left=false;
      }else if(this.inv.slots[this.slot].d===5){
        this.notify(S.names[id]+' • 5 uses left');
      }
    }
    attack(dt){
      const b=this.target,m=this.prey?.mob,p=this.player,id=this.held;
      if(m){
        this.progress=0;
        if(this.attackDelay<=0){
          this.wild.hit(m,id===25?7:id===29?6:pick[id]?4:id===30?3:2,p.aim());
          this.wearTool();
          this.attackDelay=.38;this.view.swing=1;this.audio.play('swing');
        }
        return;
      }
      if(!b || b.id===12){
        this.progress=0;
        if(this.attackDelay<=0){this.attackDelay=.36;this.view.swing=1;this.audio.play('swing');}
        return;
      }
      const key=b.x+','+b.y+','+b.z;
      if(key!==this.mineKey){this.progress=0;this.mineKey=key;}
      const level=pick[id]||0;
      if(level<toolTier(b.id)){
        if(this.attackDelay<=0){this.attackDelay=1.35; this.notify('Requires a '+S.names[[0,23,24,27][toolTier(b.id)]].toLowerCase()+' or better');}
        return;
      }
      if(this.attackDelay>0)return;
      const hard=b.id===3||b.id===4||b.id>=13&&b.id<=16;
      const wood=b.id===7||b.id===8||b.id===9||b.id===17;
      const soil=b.id===1||b.id===2||b.id===5||b.id===6;
      const speed=hard?1+level*1.25:(wood && id===29)||(soil && id===30)?3.5:1;
      this.progress+=dt*speed/hardness[b.id];
      if(this.view.swing<=0)this.view.swing=1;
      if(this.progress<1)return;
      this.progress=0;
      const loot=b.id===3?4:b.id===8 && Math.random()<.24?22:b.id;
      if(this.inv.add(loot)){
        this.notify('Pack full. Make space in your inventory.');this.left=false;return;
      }
      this.world.set(b.x,b.y,b.z,0);
      if(this.world.get(b.x,b.y+1,b.z)>=18) this.world.set(b.x,b.y+1,b.z,0);
      this.view.burst(b.x+.5,b.y+.5,b.z+.5,b.id);
      this.audio.play('break',b.id);this.attackDelay=.115;
      this.player.hunger=Math.max(0,this.player.hunger-.02);
      if(loot===22)this.notify('+1 Berries');
      this.wearTool();
      this.findTarget();
    }
    use(){
      this.findTarget();
      const b=this.target,p=this.player,id=this.held;
      this.useDelay=.24;
      if(b?.id===17 && !p.crouching && !this.keys.ShiftLeft && !this.keys.ShiftRight){this.openInv(true);return;}
      if(id===22||id===26){
        this.right=false;
        if(p.hunger>19.85){this.notify('Already full');return;}
        p.hunger=Math.min(20,p.hunger+(id===22?4:8));
        this.inv.take(this.slot);this.audio.play('eat');this.view.swing=1;return;
      }
      if(!placeable(id)||!b)return;
      const plant=b.id>=18;
      const x=b.x+(plant?0:b.nx),y=b.y+(plant?0:b.ny),z=b.z+(plant?0:b.nz);
      if(y>=S.HEIGHT){this.notify('Build height reached');return;}
      if(y<1 || S.solid(this.world.get(x,y,z)))return;
      if(id>=18 && ![1,2,5].includes(this.world.get(x,y-1,z))){this.notify('Plant on grass, dirt or sand');return;}
      if(S.solid(id)){
        if(p.overlaps(x,y,z))return;
        for(const m of this.wild.mobs){
          const r=m.model.width,a=m.pos;
          if(Math.abs(a.x-x-.5)<r+.5 && Math.abs(a.z-z-.5)<r+.5 && a.y<y+1 && a.y+m.model.height>y)return;
        }
      }
      if(this.world.set(x,y,z,id)){
        this.inv.take(this.slot);this.audio.play('place',id);this.view.swing=1;
        this.findTarget();
      }
    }
    simulate(dt){
      const p=this.player,k=this.keys;
      this.hint-=dt;
      this.time+=dt/540;
      if(this.time>=1){this.day++;this.time-=1;}
      this.night=this.time>.51 && this.time<.99;
      p.yaw+=((k.ArrowLeft?1:0)-(k.ArrowRight?1:0))*dt*2;
      p.pitch=S.clamp(p.pitch+((k.ArrowUp?1:0)-(k.ArrowDown?1:0))*dt*1.65,-1.56,1.56);
      p.update(dt,k);
      if(this.mode!=='play')return;
      this.wild.update(dt,p.pos,this.night);
      if(this.mode!=='play')return;
      this.useDelay-=dt;this.attackDelay-=dt;
      if(this.left){this.findTarget();this.attack(dt);}
      else this.progress=0;
      if(this.right && this.useDelay<=0)this.use();
    }
    draw(dt){
      const live=this.mode==='play';
      const anchor=this.atHome?this.world.spawn:this.player.pos;
      const radius=this.atHome?5:this.options.radius;
      this.world.update(anchor.x,anchor.z,radius,live||this.atHome?dt:0);
      if(live){
        this.findTarget();
        if(performance.now()-this.savedAt>9000)this.save();
      }
      this.audio.update(dt,this.night,this.player.swimming,live);
      // Menu animation is intentionally gentle. Paused views only need a fresh
      // paint after a resize, a panel change or a chunk update.
      const now=performance.now();
      if(!live && this.lastMode===this.mode && !this.world.queue.length &&
          this.lastW===innerWidth && this.lastH===innerHeight &&
          now-this.lastPaint<(this.mode==='home'?(this.view.software?240:33):650))return;
      this.lastMode=this.mode;this.lastPaint=now;this.lastW=innerWidth;this.lastH=innerHeight;
      this.view.render(this,dt);
    }
    configure(){
      const o=this.options;
      this.audio.settings(o);
      $('sound').innerHTML=S.glyph(o.sound?'sound':'mute');
      $('sound').setAttribute('aria-pressed',o.sound);
      $('sound').title=o.sound?'Mute sound':'Enable sound';
      for(const [key,id] of [['sound','audioSwitch'],['music','musicSwitch'],['fps','fpsSwitch'],['position','posSwitch']]) $(id).setAttribute('aria-pressed',o[key]);
      for(const [key,suffix] of [['radius',' chunks'],['fov','°'],['sensitivity','%'],['volume','%']]){
        const val=key==='volume'?Math.round(o[key]*100):o[key];
        $(key).value=val;$(key+'Val').textContent=val+suffix;
      }
      write(optionKey,o);
    }
    pickWorld(){
      this.show('worlds');$('seed').value=''; $('worldList').replaceChildren();
      for(const seed of this.list.seeds){
        const b=document.createElement('button'),name=document.createElement('b'),meta=document.createElement('small');
        b.className='world-row'+(seed===this.seed?' active':'');
        name.textContent=seed;meta.textContent=seed===this.seed?'Selected':'Day '+(read(worldKey+seed,{}).day||1);
        b.append(name,meta);b.onclick=()=>this.switchWorld(seed);$('worldList').append(b);
      }
    }
    switchWorld(seed){
      if(this.seed!==seed)this.load(seed);
      this.show('home');
    }
    back(){
      if(this.mode==='play')this.pause();
      else if(this.mode==='inventory'||this.mode==='pause')this.play();
      else if(this.mode==='controls'){
        if(this.helpParent==='play')this.play();else this.show(this.helpParent);
      }else if(this.mode==='options')this.show(this.optionsParent);
      else if(this.mode==='worlds')this.show('home');
    }
    bind(){
      const on=(id,fn)=>$(id).onclick=fn;
      document.addEventListener('click',ev=>{
        if(ev.target.closest('button')){this.audio.wake();this.audio.play('click');}
      },true);
      on('play',()=>this.play());on('resume',()=>this.play());
      on('respawn',()=>{
        this.player=this.makePlayer(null);this.player.invulnerable=4;
        const {x,z}=this.player.pos;
        this.world.preload(x,z,Math.min(this.options.radius,4));
        this.play();this.save();
      });
      on('exit',()=>{const ok=this.save();this.show('home');if(!ok)this.notify('Could not save. Browser storage is full or unavailable.',5000);});
      const options=()=>{this.optionsParent=this.mode;this.show('options');};
      const controls=()=>{this.helpParent=this.mode;this.show('controls');};
      on('settings',options);on('pauseSettings',options);on('done',()=>this.back());
      on('howto',controls);on('optionsHelp',controls);on('backHelp',()=>this.back());
      on('chooseWorld',()=>this.pickWorld());on('backWorlds',()=>this.show('home'));
      $('newWorld').onsubmit=ev=>{
        ev.preventDefault();const seed=$('seed').value.trim();
        if(!seed){this.notify('Enter a world seed');return;}
        if(this.list.seeds.includes(seed)){this.notify('This world already exists. Select it above.');return;}
        this.switchWorld(seed);this.save();
      };
      on('fullscreen',async()=>{
        try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
        catch{this.notify('Full screen unavailable in this browser window');}
      });
      for(const [key,id] of [['sound','audioSwitch'],['sound','sound'],['music','musicSwitch'],['fps','fpsSwitch'],['position','posSwitch']]){
        on(id,()=>{this.options[key]=!this.options[key];this.configure();});
      }
      for(const key of ['radius','sensitivity','fov','volume']) $(key).oninput=()=>{
        this.options[key]=Number($(key).value)/(key==='volume'?100:1);this.configure();
      };
      document.addEventListener('pointerlockchange',()=>{
        this.locking=false;
        if(document.pointerLockElement===$('game')){
          this.freeLook=false;
          if(this.mode!=='play')document.exitPointerLock();
        }else if(this.mode==='play' && !this.freeLook)this.pause();
      });
      document.addEventListener('pointerlockerror',()=>this.fallback());
      window.addEventListener('blur',()=>this.pause());
      document.addEventListener('visibilitychange',()=>{if(document.hidden){this.pause();this.audio.update(.1,false,false,false);}});
      window.addEventListener('pagehide',()=>{if(!this.atHome)this.save();});
      document.addEventListener('keydown',ev=>{
        const code=ev.code;
        if(ev.key==='Escape'){
          if(!ev.repeat){ev.preventDefault();this.back();}return;
        }
        if(this.mode==='inventory' && code==='KeyE' && !ev.repeat){this.play();return;}
        if(this.mode==='controls' && code==='KeyH' && !ev.repeat){this.back();return;}
        if(this.mode!=='play')return;
        if(!ev.metaKey && !ev.altKey)ev.preventDefault();
        if(ev.repeat)return;
        this.keys[code]=true;
        if(code==='KeyE')this.openInv();
        else if(code==='KeyH')controls();
        else if(code==='Space')this.player.jumpBuffer=.13;
        else if(/^Digit[1-9]$/.test(code))this.select(Number(code[5])-1);
      });
      document.addEventListener('keyup',ev=>{this.keys[ev.code]=false;});
      document.addEventListener('mousemove',ev=>{
        if(this.mode!=='play' || (!document.pointerLockElement && !this.freeLook))return;
        const s=.000021*this.options.sensitivity,p=this.player;
        p.yaw-=ev.movementX*s;p.pitch=S.clamp(p.pitch-ev.movementY*s,-1.56,1.56);
      });
      $('game').addEventListener('wheel',ev=>{
        if(this.mode!=='play')return;
        ev.preventDefault();if(ev.deltaY)this.select(this.slot+Math.sign(ev.deltaY));
      },{passive:false});
      $('game').oncontextmenu=ev=>ev.preventDefault();
      $('game').addEventListener('mousedown',ev=>{
        if(this.mode!=='play')return;
        ev.preventDefault();this.audio.wake();
        if(!document.pointerLockElement)this.lock();
        this.findTarget();
        if(ev.button===0){this.left=true;this.attack(0);}
        else if(ev.button===2){this.right=true;this.use();}
        else if(ev.button===1 && this.target){
          const i=this.inv.slots.findIndex((s,j)=>j<9 && s?.id===this.target.id);
          if(i>=0)this.select(i);
        }
      });
      document.addEventListener('mouseup',ev=>{
        if(ev.button===0){this.left=false;this.progress=0;}
        if(ev.button===2)this.right=false;
      });
    }
  }
  try{S.game=new Game();}
  catch(error){
    console.error(error);
    $('loading').textContent='Could not start the 3D scene. Open in a browser with WebGL enabled. '+error.message;
  }
})(SR,THREE);
