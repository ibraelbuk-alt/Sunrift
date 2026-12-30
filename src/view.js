(function(S,T){
  'use strict';
  const $=id=>document.getElementById(id);
  const particles=[0,0x8cac39,0x996747,0x7f818c,0x858994,0xffdf93,0xa39b92,0x8b5428,0x7a9e32,0xc38448,0xb3efff,0x3aa5bd,0x242238,0x2a3140,0xd18764,0xffcc44,0x4af2ff,0xbc7532,0x93bd37,0xff8439,0xfffee3];
  function spriteMesh(id){
    const group=new T.Group(),img=new Image();
    img.onload=()=>{
      // Extrude the nontransparent pixels of the inventory drawing into a held model.
      const c=document.createElement('canvas'); c.width=c.height=16;
      const ctx=c.getContext('2d'); ctx.imageSmoothingEnabled=false; ctx.drawImage(img,0,0,16,16);
      const data=ctx.getImageData(0,0,16,16).data;
      const mesh=new T.InstancedMesh(new T.BoxGeometry(1.002,1.002,1.7),new T.MeshLambertMaterial(),256);
      const m=new T.Matrix4(),color=new T.Color();
      let count=0;
      for(let i=0;i<256;i++) if(data[4*i+3]>120){
        mesh.setMatrixAt(count,m.makeTranslation((i%16)-7.5,7.5-(i>>4),0));
        mesh.setColorAt(count++,color.setRGB(data[i*4]/255,data[i*4+1]/255,data[i*4+2]/255,T.SRGBColorSpace));
      }
      mesh.count=count; mesh.scale.setScalar(1/16); group.add(mesh);
    };
    img.src=S.itemIcon(id);
    return group;
  }
  S.View=class View{
    constructor(){
      const canvas=$('game');
      this.renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
      this.renderer.autoClear=false;
      const gl=this.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
      this.software=!!info&&/swiftshader|llvmpipe|software|basic render driver/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      this.frustum=new T.Frustum();this.clip=new T.Matrix4();this.bounds=new T.Box3();
      this.scene=new T.Scene();
      this.camera=new T.PerspectiveCamera(72,1,.038,370);
      this.sky=new S.Sky(this.scene);
      this.handScene=new T.Scene();
      this.handCamera=new T.OrthographicCamera(-1,1,1,-1,.01,8);
      this.handCamera.position.z=3;
      const lamp=new T.DirectionalLight(0xfff3d9,1.95); lamp.position.set(-1,2,1);
      this.handAmbient=new T.HemisphereLight(0xffffff,0xffe0c3,1.9);
      this.handScene.add(this.handAmbient,lamp);
      this.swing=0; this.modelCache={}; this.hand=null;
      this.frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.009,1.009,1.009)),new T.LineBasicMaterial({color:0xfff2bb,transparent:true,opacity:.96}));
      this.frame.visible=false; this.scene.add(this.frame);
      this.fx=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),96);
      this.fx.frustumCulled=false; this.fx.count=0;
      this.scene.add(this.fx); this.bits=[];
      this.mat=new T.Matrix4();this.fov=72;this.age=0;this.clock='';
      this.resize(); window.addEventListener('resize',()=>this.resize());
    }
    resize(){
      const a=innerWidth/innerHeight;
      const budget=this.software && this.inWorld?240000:2600000;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(budget/(innerWidth*innerHeight))));
      this.renderer.setSize(innerWidth,innerHeight,false);
      this.camera.aspect=a; this.camera.updateProjectionMatrix();
      this.handCamera.left=-a; this.handCamera.right=a; this.handCamera.updateProjectionMatrix();
    }
    equip(id){
      if(id===this.item) return;
      if(this.hand) this.handScene.remove(this.hand);
      this.item=id;
      if(id){
        this.hand=this.modelCache[id]||=(id<=17?S.cube(id):spriteMesh(id));
      }else{
        this.hand=this.modelCache[0]||=new T.Mesh(new T.BoxGeometry(.32,.85,.33),new T.MeshLambertMaterial({color:0xd89564}));
      }
      this.handScene.add(this.hand);
      this.drawIn=1;
    }
    belt(inv,slot){
      for(let i=0;i<9;i++){
        const cell=$('slots').children[i],item=inv.slots[i];
        cell.classList.toggle('active',i===slot);
        const icon=cell.children[1];
        if(item && icon.dataset.item!==String(item.id)){
          icon.src=S.itemIcon(item.id);icon.dataset.item=item.id;
        }else if(!item){icon.removeAttribute('src');delete icon.dataset.item;}
        const max=S.durability[item?.id];
        cell.classList.toggle('tool',!!max);
        if(max){
          const fraction=(item.d??max)/max;
          cell.style.setProperty('--wear',(fraction*100)+'%');
          cell.style.setProperty('--condition',fraction>.5?'#64df7c':fraction>.2?'#ffd348':'#ff6951');
        }
        cell.lastElementChild.textContent=item && item.n>1?item.n:'';
      }
      const id=inv.slots[slot]?.id||0;
      const max=S.durability[id];
      $('selected').textContent=(id?S.names[id]:'Empty hand')+(max?'  ·  '+(inv.slots[slot].d??max)+'/'+max:'');
      this.equip(id);
    }
    meter(which,num){
      if(this[which+'Val']===num)return;
      this[which+'Val']=num;
      const row=$(which);
      for(let i=0;i<10;i++) row.children[i].lastElementChild.style.width=S.clamp((num-i*2)*50,0,100)+'%';
    }
    hud(g){
      const p=g.player,pos=p.pos;
      this.meter('health',p.health);this.meter('hunger',Math.ceil(p.hunger));
      $('air').hidden=p.air>=12;
      if(p.air<12) $('air').style.width=(p.air/12*100)+'%';
      const stamp=g.day+'|'+Math.floor(g.time*1440)+'|'+g.night;
      if(this.clock!==stamp){
        const minutes=(Math.floor(g.time*1440)+360)%1440;
        $('day').innerHTML=S.glyph(g.night?'moon':'sun')+' Day '+g.day+' &nbsp; '+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
        this.clock=stamp;
      }
      const put=(key,value)=>{const el=$(key); if(el.textContent!==value) el.textContent=value;};
      put('coords','X '+Math.floor(pos.x)+'   Y '+Math.floor(pos.y)+'   Z '+Math.floor(pos.z));
      put('fps',g.fps+' FPS');
      $('coords').hidden=!g.options.position;
      $('fps').hidden=!g.options.fps;
      $('tips').hidden=g.hint<=0;
      const mob=g.prey?.mob,b=g.target;
      $('target').hidden=!(mob||b);
      if(mob) put('target',mob.name+'   '+mob.hp+' / '+mob.maxHp);
      else if(b) put('target',S.names[b.id]+(b.id===17?'  •  Right-click to craft':b.id===12?'  •  Unbreakable':''));
      this.frame.visible=!!b&&!mob;
      if(b) this.frame.position.set(b.x+.5,b.y+.5,b.z+.5);
      $('mine').hidden=!g.progress;
      if(g.progress) $('mine').firstElementChild.style.transform='scaleX('+g.progress+')';
    }
    burst(x,y,z,id,n=18){
      for(let i=0;i<n;i++){
        const pos=new T.Vector3(x+Math.random()*.6-.3,y+Math.random()*.6-.3,z+Math.random()*.6-.3);
        const vel=new T.Vector3((Math.random()-.5)*3.9,.65+Math.random()*3.2,(Math.random()-.5)*3.9);
        const color=new T.Color(particles[id]||0xeab23a).multiplyScalar(.6+Math.random()*.78);
        this.bits.push({pos,vel,color,size:.045+Math.random()*.093,life:.29+Math.random()*.23});
      }
      if(this.bits.length>96) this.bits.splice(0,this.bits.length-96);
    }
    animateBits(dt){
      let i=0;
      this.bits=this.bits.filter(b=>{
        if((b.life-=dt)<=0)return false;
        b.pos.addScaledVector(b.vel,dt); b.vel.y-=12*dt;
        const s=b.size*Math.min(1,b.life*6);
        this.mat.makeRotationX(7*b.life).scale(new T.Vector3(s,s,s)).setPosition(b.pos);
        this.fx.setMatrixAt(i,this.mat);this.fx.setColorAt(i++,b.color);return true;
      });
      this.fx.count=i;
      if(i){this.fx.instanceMatrix.needsUpdate=this.fx.instanceColor.needsUpdate=true;}
    }
    render(g,dt){
      const c=this.camera,p=g.player,menu=g.atHome,live=g.mode==='play';
      if(this.software && this.inWorld!==!menu){this.inWorld=!menu;this.resize();}
      const sp=g.world.spawn;
      this.age+=dt;
      let fov;
      if(menu){
        this.frame.visible=false;
        c.position.set(sp.x+.45*Math.sin(this.age*.075),sp.y+3.95,sp.z+.7);
        c.rotation.set(-.142,sp.yaw+.025*Math.sin(this.age*.052),0,'YXZ');
        fov=71;
      }else{
        c.position.copy(p.eyes());
        c.rotation.set(p.pitch,p.yaw,0,'YXZ');
        fov=g.options.fov+(p.sprinting?6:0);
      }
      if(Math.abs(c.fov-fov)>.02){c.fov+=menu?fov-c.fov:(fov-c.fov)*Math.min(1,dt*11);c.updateProjectionMatrix();}
      const underwater=!menu && p.immersed;
      $('water').hidden=!underwater;
      this.sky.update(dt,c,menu?.061:g.time,menu?5:g.options.radius,underwater);
      // Test the actual chunk bounds as well as Three's bounding sphere. A tall
      // hillside otherwise submits many entire chunks behind the player.
      c.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
      for(const chunk of g.world.chunks.values())if(chunk.meshes){
        for(const mesh of chunk.meshes){
          this.bounds.copy(mesh.geometry.boundingBox).translate(mesh.position);
          mesh.visible=this.frustum.intersectsBox(this.bounds) && this.bounds.distanceToPoint(c.position)<this.sky.scene.fog.far+3;
        }
      }
      if(live)this.hud(g);
      if(live||menu)this.animateBits(dt);
      this.renderer.clear(); this.renderer.render(this.scene,c);
      if(!menu && this.hand && g.mode!=='death'){
        this.drawIn=Math.max(0,this.drawIn-dt*6);
        this.swing=Math.max(0,this.swing-dt*4.6);
        const swing=Math.sin(Math.PI*this.swing),h=this.hand,tool=this.item>=18;
        const w=Math.min(1,c.aspect/1.5),size=(tool?.81:this.item?.49:.91)*w;
        h.scale.setScalar(size);
        h.position.set(c.aspect*.70+.034*Math.cos(p.walk)-swing*.29,-.69+Math.sin(p.walk*2)*.017-swing*.08-this.drawIn*.42,0);
        if(tool) h.rotation.set(-.12,-.49,.32+swing*1.13,'ZXY');
        else h.rotation.set(.32,.58,.08+swing*.88,'ZXY');
        this.handAmbient.intensity=.57+this.sky.vars.day.value*1.28;
        this.renderer.clearDepth(); this.renderer.render(this.handScene,this.handCamera);
      }
    }
  };
})(SR,THREE);
