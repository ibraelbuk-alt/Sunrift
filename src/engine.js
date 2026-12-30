'use strict';
window.SR = {solid:id=>id>0 && id<=17 && id!==11};
(function(S){
  const EPS = .00001, WIDTH = .301;
  const clamp = S.clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
  // Fixed small simulation steps keep collisions reliable during slow frames.
  S.loop = game=>{
    let last=performance.now(), acc=0, sample=last, frames=0;
    function frame(now){
      const dt=clamp((now-last)/1000,0,.12);
      last=now;
      if (!document.hidden){
        if(game.mode==='play'){
          acc+=dt;
          while(acc>=1/90 && game.mode==='play'){
            game.simulate(1/90);
            acc-=1/90;
          }
        }else acc=0;
        game.draw(dt);
        frames++;
        if(now-sample>=500){
          game.fps=Math.round(frames*1000/(now-sample));
          frames=0;
          sample=now;
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
  // Visit cells in increasing distance, remembering which face the ray entered.
  S.cast=(world,p,d,reach=6)=>{
    let x=Math.floor(p.x), y=Math.floor(p.y), z=Math.floor(p.z);
    const sx=Math.sign(d.x), sy=Math.sign(d.y), sz=Math.sign(d.z);
    const dx=Math.abs(1/d.x), dy=Math.abs(1/d.y), dz=Math.abs(1/d.z);
    let tx=sx?(sx>0?x+1-p.x:p.x-x)*dx:Infinity;
    let ty=sy?(sy>0?y+1-p.y:p.y-y)*dy:Infinity;
    let tz=sz?(sz>0?z+1-p.z:p.z-z)*dz:Infinity;
    let dist=0, nx=0, ny=0, nz=0;
    while(dist<=reach){
      const id=world.get(x,y,z);
      if(id && id!==11) return {id,x,y,z,nx,ny,nz,dist};
      nx=ny=nz=0;
      if(tx<ty && tx<tz){ x+=sx; dist=tx; tx+=dx; nx=-sx; }
      else if(ty<tz){ y+=sy; dist=ty; ty+=dy; ny=-sy; }
      else { z+=sz; dist=tz; tz+=dz; nz=-sz; }
    }
    return null;
  };

  S.Player=class Player{
    constructor(world,data,hooks){
      this.world=world;
      this.hooks=hooks;
      const start=data||world.spawn;
      this.pos=new THREE.Vector3(start.x,start.y,start.z);
      this.vel=new THREE.Vector3();
      this.yaw=start.yaw||0;
      this.pitch=start.pitch??-.15;
      this.health=start.health??20;
      this.hunger=start.hunger??20;
      this.air=12;
      this.height=1.79;
      this.eye=1.6;
      this.grounded=this.swimming=this.immersed=this.crouching=this.sprinting=false;
      this.invulnerable=1;
      this.coyote=this.jumpBuffer=this.stepDistance=this.walk=this.bob=this.regen=this.starve=this.drown=0;
      this.rescue();
    }
    save(){
      const {x,y,z}=this.pos,{yaw,pitch,health,hunger}=this;
      return {x,y,z,yaw,pitch,health,hunger};
    }
    rescue(){
      while(this.blocked(this.pos.x,this.pos.y,this.pos.z) && this.pos.y<S.HEIGHT+1) this.pos.y=Math.floor(this.pos.y)+1;
    }
    aim(){
      const cp=Math.cos(this.pitch);
      return new THREE.Vector3(-Math.sin(this.yaw)*cp,Math.sin(this.pitch),-Math.cos(this.yaw)*cp);
    }
    eyes(){return this.pos.clone().add(new THREE.Vector3(0,this.eye+this.bob,0));}
    overlaps(x,y,z){
      const p=this.pos;
      return p.x+WIDTH>x && p.x-WIDTH<x+1 && p.z+WIDTH>z && p.z-WIDTH<z+1 && p.y+this.height>y && p.y<y+1;
    }
    blocked(x,y,z,h=this.height){
      for(let a=Math.floor(x-WIDTH+EPS); a<=Math.floor(x+WIDTH-EPS); a++)
        for(let b=Math.floor(y+EPS); b<=Math.floor(y+h-EPS); b++)
          for(let c=Math.floor(z-WIDTH+EPS); c<=Math.floor(z+WIDTH-EPS); c++)
            if(S.solid(this.world.get(a,b,c))) return true;
      return false;
    }
    move(axis,delta,guard){
      if(!delta) return;
      const p=this.pos, before=p[axis];
      p[axis]+=delta;
      if(guard && !this.blocked(p.x,p.y-.09,p.z)){p[axis]=before; this.vel[axis]=0; return;}
      if(!this.blocked(p.x,p.y,p.z)) return;
      // Substeps are shorter than a block. Snap the leading edge to the contact plane.
      const hi=axis==='y'?this.height:WIDTH, lo=axis==='y'?0:WIDTH;
      p[axis]=delta>0? Math.floor(p[axis]+hi-EPS)-hi : Math.floor(p[axis]-lo+EPS)+1+lo;
      if(axis==='y' && delta<0){
        this.grounded=true;
        if(this.vel.y< -13.9 && !this.swimming) this.hurt(Math.max(1,Math.floor(this.vel.y*this.vel.y/49-3)),'a long fall');
      }
      this.vel[axis]=0;
    }
    hurt(amount,source){
      if(this.invulnerable>0 || this.health<=0) return;
      this.health=Math.max(0,this.health-amount);
      this.invulnerable=.65;
      this.hooks.hurt(source);
    }
    update(dt,k){
      const p=this.pos,v=this.vel;
      this.invulnerable-=dt;
      this.crouching=!!(k.ShiftLeft||k.ShiftRight||this.blocked(p.x,p.y,p.z,1.79));
      this.height=this.crouching?1.44:1.79;
      this.eye+=((this.crouching?1.24:1.6)-this.eye)*Math.min(1,18*dt);
      const feetWet=this.world.get(p.x,p.y+.18,p.z)===11;
      this.swimming=feetWet || this.world.get(p.x,p.y-.04,p.z)===11;
      this.immersed=this.world.get(p.x,p.y+this.eye+.12,p.z)===11;
      const u=(k.KeyW?1:0)-(k.KeyS?1:0), r=(k.KeyD?1:0)-(k.KeyA?1:0);
      const moving=u||r;
      this.sprinting=!!(u>0 && (k.ControlLeft||k.ControlRight||k.KeyR) && this.hunger>3 && !this.crouching && !this.swimming);
      const speed=(this.swimming?3.1:this.crouching?1.85:this.sprinting?7.1:4.65)/(Math.hypot(u,r)||1);
      const t=1-Math.exp(-dt*(this.swimming?6:this.grounded?22:6.4));
      v.x+=((r*Math.cos(this.yaw)-u*Math.sin(this.yaw))*speed-v.x)*t;
      v.z+=((-u*Math.cos(this.yaw)-r*Math.sin(this.yaw))*speed-v.z)*t;
      this.coyote=this.grounded?.085:this.coyote-dt;
      this.jumpBuffer-=dt;
      if(this.swimming){
        v.y+=((k.Space?4.9:this.crouching?-4.5:-1.1)-v.y)*(1-Math.exp(-dt*8));
        // At the surface, let a swimmer pull up onto a one-block bank.
        if(k.Space && moving && !feetWet && this.blocked(p.x+v.x*.08,p.y+.25,p.z+v.z*.08)) v.y=8.4;
      }else{
        if((k.Space||this.jumpBuffer>0) && this.coyote>0){
          v.y=8.4;
          this.coyote=this.jumpBuffer=0;
          this.hunger=Math.max(0,this.hunger-.033);
        }
        v.y=Math.max(-42,v.y-25*dt);
      }
      const guard=this.crouching && this.grounded && v.y<=0 && !this.swimming;
      this.move('x',v.x*dt,guard);
      this.move('z',v.z*dt,guard);
      this.grounded=false;
      this.move('y',v.y*dt,false);
      if(p.y< -5) this.hurt(20,'the depths');
      const dist=moving?Math.hypot(v.x,v.z)*dt:0;
      this.hunger=Math.max(0,this.hunger-dt*.009-dist*(this.sprinting?.009:.002));
      if(this.grounded||this.swimming){
        this.stepDistance+=dist;
        this.walk+=dist*1.98;
        if(this.stepDistance>(this.swimming?2.5:1.6)){
          this.stepDistance=0;
          this.hooks.step(this.swimming?11:this.world.get(p.x,p.y-.06,p.z));
        }
      }
      this.bob+=((this.grounded && dist?Math.sin(this.walk*2)*.026:0)-this.bob)*dt*16;
      this.air=clamp(this.air+dt*(this.immersed?-1:5),0,12);
      if(this.air>0) this.drown=0;
      else if((this.drown+=dt)>1){this.drown=0; this.hurt(2,'drowning');}
      if(this.health>0 && this.hunger>=15 && this.health<20){
        if((this.regen+=dt)>4){this.regen=0; this.health++; this.hunger-=.45;}
      }else this.regen=0;
      if(this.hunger>0) this.starve=0;
      else if((this.starve+=dt)>5){this.starve=0; this.hurt(1,'starvation');}
    }
  };
})(SR);
