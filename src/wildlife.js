// The three species share their geometry. Each animated part is a single draw call,
// with its little blocks baked into a vertex-colored mesh in sixteenths of a tile.
(function (S, T) {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const V = T.Vector3;

  function buildModels() {
    const box = new T.BoxGeometry();
    const {position, normal} = box.attributes;
    function part(key, x, y, z, blocks, glow = false) {
      const pos = [], norm = [], color = [], ix = [];
      for (const [u,v,w, sx,sy,sz, tint] of blocks) {
        const c = new T.Color(tint);
        const offset = pos.length / 3;
        for (let n = 0; n < position.count; n++) {
          pos.push((u + sx*position.getX(n))/16, (v + sy*position.getY(n))/16, (w + sz*position.getZ(n))/16);
          norm.push(normal.getX(n), normal.getY(n), normal.getZ(n));
          color.push(c.r, c.g, c.b);
        }
        for (const i of box.index.array) ix.push(i + offset);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
      geo.setIndex(ix);
      geo.computeBoundingSphere();
      return { key, pivot: [x/16, y/16, z/16], geo, glow };
    }

    const ink = 0x251d29, cream = 0xffebc6, ivory = 0xfff7e0, spice = 0xd68738;
    const both = fn => [-1, 1].flatMap(fn);
    function feet(fox) {
      const h = fox ? 4 : 6, w = fox ? 2.2 : 2.8;
      return both(i => [-1, 1].map(j => part('leg', i*(fox ? 2.1 : 3), h, j*(fox ? 3.7 : 4.3), [
        [0,-h/2+0.6,0, w,h-0.6,w, fox ? 0xad4322 : 0xb36732],
        [0,-h+1,0.14, w+0.2,2,w+0.2, fox ? 0x47272c : 0x583332]
      ])));
    }

    const ram = {
      name: 'Honey ram', health: 10, width: 0.36, height: 1.22, speed: 1.09, voice: 'bleat',
      parts: [
        part('body', 0,0,0, [
          [0,9,0, 10,8,14, 0xffcc69], [0,12.4,-0.3, 9,3.5,12.8, 0xffe297],
          [0,7,5, 8,5.8,5, cream], [0,12,-5, 8,5,4, 0xffdf87],
          ...both(i => [[i*4.7,9,-3, 2,5.7,6, 0xffdd82],[i*4.75,10,2, 2,5,5.5,0xffd373],
                         [i*4.65,12.6,-1.4, 1.4,2.7,3.4, 0xffedab]])
        ]),
        part('head', 0,13,5.8, [
          [0,0,1.6, 8.4,7.7,7.7, spice], [0,-2,5.5, 6,3.6,2.7, cream],
          [0,-1.6,6.9, 2,1.3,0.6, 0x5c3031], [0,2.9,2, 9,3.3,8, 0xffea9a],
          [0,4,3, 4,2.7,5, 0xffefa9], [0,-4,4.9, 2.5,2.3,2.2, ivory],
          ...both(i => [[i*2.6,0.2,5.52, 1.35,2,0.5, ink],[i*2.78,0.66,5.83, 0.62,0.62,0.3,ivory],
            [i*4.9,-0.2,2, 3.2,1.9,2.8, 0xad5b2e], [i*5.8,1.7,-0.3, 2.8,4,3, 0x75402c],
            [i*5.2,4.1,0.6, 3,2.9,4,0x995633], [i*5.1,4.9,2.7, 2.7,2.8,2.9,0xc37742],
            [i*5.5,3.72,4.4, 2.5,2.7,2,0x8d492e], [i*5.5,2.1,4.65, 2.2,2,1.6,0x67382e]])
        ]),
        part('tail', 0,10,-6.8, [[0,0,-1, 3.7,3.8,3.4, cream]]), ...feet(false)
      ]
    };

    const red = 0xef6121, amber = 0xff8d30;
    const fox = {
      name: 'Ember fox', health: 7, width: 0.31, height: 0.95, speed: 1.49, voice: 'chirp',
      parts: [
        part('body', 0,0,0, [[0,6,0, 6.5,5.8,11.5, red],[0,4.5,3.2, 5.6,4,6,cream],[0,8,0, 5.5,2.3,10,amber]]),
        part('head', 0,9,5.6, [
          [0,0,0, 8,6.6,6.6, red],[0,-1.85,2.1, 8.7,2.8,3,cream],
          [0,-1.9,4, 4,2.4,2.4,ivory],[0,-1.2,5.2, 1.6,1.25,0.9,ink],
          ...both(i => [[i*2.44,0.2,3.42, 1.35,1.8,0.6, ink],[i*2.2,0.58,3.78,0.5,0.5,0.3,ivory],
            [i*2.63,4.2,-0.4, 2.55,3.9,2.7,0xba3d1e],[i*2.9,5.8,-0.4, 2,1.55,2.7,0x4f2924],
            [i*2.63,4.16,1, 1.5,2,0.4,0xffcd99],[i*1.6,2.1,3.21, 1.3,1,0.4,amber]])
        ]),
        part('tail', 0,6,-5.3, [[0,0,-2.5, 3.7,3.7,5,red],[0,0.3,-5, 4.8,4.8,4.5,amber],
                                [0,0.3,-8.2, 4.2,4.2,2.4,cream],[0,0.3,-10, 3.1,3.1,1.6,ivory]]),
        ...feet(true)
      ]
    };

    const shell = 0x423065, carapace = 0x281d47, claw = 0x6962a9;
    const scarab = {
      name: 'Dusk scarab', health: 13, width: 0.39, height: 0.9, speed: 2.35, voice: 'hiss',
      parts: [
        part('body', 0,0,0, [[0,5,-1, 11,5,13,carapace], [0,8.3,-2, 7,4,10,shell],
          ...both(i=>[[i*3.6,7.3,-2, 4.4,4.6,10.6,0x574380],[i*2.7,10.1,-2.2, 4.4,1.5,8, claw],
                     [i*4.8,9,-5, 2.1,1.3,2,0x9584ce]])]),
        part('head', 0,5.3,5.3, [[0,0,0, 9,6,5.5,0x211732], [0,3.2,0,7,1.3,4.5,shell],
          ...both(i=>[[i*3,-2.3,3.5, 1.7,1.6,3.6,claw],[i*2.55,-1.8,5.3,1.35,2,1.5,0xbd9ae6],
                      [i*3.4,4,-0.3, 1,3.6,1,claw],[i*3.9,5.8,-0.3,1.8,1,1,0xa080cf]])]),
        part('eyes', 0,5.3,5.3, both(i=>[[i*2.15,0.25,2.8, 2.4,1.45,0.36,0xff596d],
                    [i*1.73,0.25,3,1,1,0.3,0xffedaf],[i*3.2,1.75,2.8,1.1,0.9,0.3,0xff7589]]), true),
        part('markings', 0,0,0, both(i=>[[i*5.85,7.3,-2,0.4,1,2.4,0xd981eb],[i*5.85,7.3,1,0.4,1,1.4,0xff657a],
          [i*2.7,10.9,-1,1.1,0.3,3.2,0xff747e]]), true),
        ...both(i=>[-1,0,1].map(j=>part('leg', i*4.6,4.6,j*4.2, [
          [i*1.7,-0.6,j*0.4, 4,1.8,1.8, shell], [i*3,-2.9,j*0.7, 1.5,3.4,1.5,carapace]
        ])))
      ]
    };
    box.dispose();
    return {ram, fox, scarab};
  }

  class Wildlife {
    constructor(scene, world, hooks) {
      this.scene = scene;
      this.world = world;
      this.hooks = hooks;
      this.models = buildModels();
      this.mobs = [];
      this.normal = new T.MeshLambertMaterial({vertexColors:true});
      this.flash = new T.MeshBasicMaterial({color:0xff856e});
      this.glow = new T.MeshBasicMaterial({vertexColors:true});
      this.shade = new T.MeshBasicMaterial({color:0x2f1637,transparent:true,opacity:0.22,depthWrite:false});
      this.disc = new T.CircleGeometry(1, 10).rotateX(-Math.PI/2);
      this.seed = 231111;
      for (const c of String(world.seed || 'Sunrift')) this.seed = (this.seed*31 + c.charCodeAt(0)) >>> 0;
      this.firstSpawn = true;
      this.nextAnimal = this.nextScarab = 0;
    }

    random() {
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
      return this.seed / 4294967296;
    }

    // Short visibility tests stop attacks through walls and help pick good first encounters.
    clear(x, y, z, u, v, w) {
      const count = Math.ceil(Math.hypot(u-x, v-y, w-z) * 5);
      for (let i=1; i<count; i++) {
        const t=i/count;
        if (S.solid(this.world.get(x+(u-x)*t, y+(v-y)*t, z+(w-z)*t))) return false;
      }
      return true;
    }

    spawn(type, player, first = false) {
      const model = this.models[type], enemy = type === 'scarab';
      const yaw = this.world.spawn?.yaw || 0;
      const {x:px, y:py, z:pz} = player;
      for (let i=0; i<(first ? 28 : 12); i++) {
        const near = first && i < 22;
        const bearing = near ? yaw + (type === 'ram' ? 1 : -1) * (0.16+this.random()*0.45) : this.random()*TAU;
        const radius = near ? 4.6+this.random()*4.5 : enemy ? 10+this.random()*6 : 11+this.random()*12;
        const x = Math.floor(px - Math.sin(bearing)*radius)+0.5;
        const z = Math.floor(pz - Math.cos(bearing)*radius)+0.5;
        let y = this.world.ground(x,z)+1;
        if (enemy) {
          // Look near the player's elevation so scarabs can hunt underground as well.
          let found = false;
          for (const offset of [0,-1,1,-2,2,-3,3,-4,4]) {
            const fy = Math.floor(py)+offset;
            if (fy < 1 || !S.solid(this.world.get(x,fy-1,z)) || S.solid(this.world.get(x,fy,z))) continue;
            y = fy; found = true; break;
          }
          if (!found) continue;
        }
        const support = this.world.get(x,y-1,z);
        if (!S.solid(support) || support===7 || support===8 || this.world.get(x,y,z) === 11) continue;
        if (S.solid(this.world.get(x,y,z)) || S.solid(this.world.get(x,y+1,z))) continue;
        if (near && (Math.abs(y-py)>3 || !this.clear(px,py+1.6,pz,x,y+0.64,z))) continue;
        if (this.mobs.some(m=>Math.hypot(x-m.pos.x,z-m.pos.z)<2.5)) continue;

        const root = new T.Group(), parts = [];
        root.name = model.name;
        root.position.set(x,y,z);
        const shadow = new T.Mesh(this.disc, this.shade);
        shadow.scale.set(model.width*1.2,1,model.width*1.7);
        shadow.position.y=0.016;
        root.add(shadow);
        for (const p of model.parts) {
          const mesh = new T.Mesh(p.geo, p.glow ? this.glow : this.normal);
          mesh.position.set(...p.pivot);
          mesh.castShadow = true;
          root.add(mesh);
          parts.push(mesh);
        }
        const angle = Math.atan2(px-x,pz-z) + (enemy ? 0 : this.random()*1.7-0.85);
        root.rotation.y = angle;
        this.scene.add(root);
        this.mobs.push({type, name:model.name, model, root, parts, shadow, pos:root.position,
          hp:model.health, maxHp:model.health, hostile:enemy, angle, stride:this.random()*TAU,
          target:angle, speed:0, vy:0, pushX:0, pushZ:0, grounded:true, bias:this.random()<0.5?1:-1,
          voiceTimer:3+this.random()*18, attack:0, stunned:0, flee:0, turn:0, action:first?3.2:0.4});
        return true;
      }
      return false;
    }

    blocked(m,x,y,z) {
      const r=m.model.width, top=Math.floor(y+m.model.height-0.001);
      for (let i=Math.floor(x-r); i<=Math.floor(x+r); i++)
        for (let k=Math.floor(z-r); k<=Math.floor(z+r); k++)
          for (let j=Math.floor(y+0.001); j<=top; j++)
            if (S.solid(this.world.get(i,j,k))) return true;
      return false;
    }

    move(m, dt, player) {
      const p=m.pos;
      let vx = Math.sin(m.angle)*m.speed + m.pushX;
      let vz = Math.cos(m.angle)*m.speed + m.pushZ;
      // Steer apart when swarming. Apply the result before terrain checks so a
      // crowd cannot push a small animal through the wall of a shelter.
      for (const other of this.mobs) {
        if (other===m || Math.abs(p.y-other.pos.y)>0.9) continue;
        const x=p.x-other.pos.x, z=p.z-other.pos.z;
        const distance=Math.sqrt(x*x+z*z);
        const gap=m.model.width+other.model.width+0.2-distance;
        if (gap<=0) continue;
        const force=gap*7/Math.max(0.01,distance);
        vx+=x*force; vz+=z*force;
      }
      const ox=p.x-player.x, oz=p.z-player.z, d=Math.hypot(ox,oz);
      if (d<0.9 && Math.abs(p.y-player.y)<1.1) {
        const force=(0.9-d)*9/Math.max(0.01,d);
        vx+=ox*force; vz+=oz*force;
      }
      const dx=clamp(vx,-12,12)*dt, dz=clamp(vz,-12,12)*dt;
      m.pushX *= Math.exp(-8*dt);
      m.pushZ *= Math.exp(-8*dt);
      let stuck = false;
      for (const axis of ['x','z']) {
        const shift = axis==='x' ? dx : dz;
        if (Math.abs(shift)<0.00001) continue;
        const x = p.x + (axis==='x' ? shift : 0), z = p.z + (axis==='z' ? shift : 0);
        if (this.blocked(m,x,p.y,z)) {
          if (m.grounded && !this.blocked(m,x,p.y+1.02,z) && !this.blocked(m,p.x,p.y+1.02,p.z)) {
            m.vy=7.4; m.grounded=false;
          } else if (m.grounded) stuck = true;
          continue;
        }
        if (m.grounded && (this.world.get(x,p.y-0.1,z)===11 ||
            !(this.blocked(m,x,p.y-0.1,z) || this.blocked(m,x,p.y-1.1,z) || this.blocked(m,x,p.y-2.1,z)))) {
          stuck=true; continue;
        }
        p[axis] += shift;
      }
      if (stuck && m.turn<=0) {
        m.turn=0.6+this.random()*0.45;
        m.target=m.angle + m.bias*(1.35+this.random()*0.5);
        if (this.random()<0.2) m.bias*=-1;
      }
      m.vy = Math.max(-15,m.vy-22*dt);
      const newY = p.y+m.vy*dt;
      if (this.blocked(m,p.x,newY,p.z)) {
        m.grounded=m.vy<0;
        p.y=m.grounded ? Math.floor(p.y+0.01) : Math.ceil(p.y+m.model.height-0.001)-m.model.height;
        m.vy=0;
      } else {
        p.y=newY; m.grounded=false;
      }
      m.shadow.visible=m.grounded;
    }

    animate(m, dt, face) {
      m.stride += m.speed*dt*6.5;
      const swing = Math.min(m.speed*0.35, 0.65)*Math.sin(m.stride);
      const bounce = Math.abs(swing)*0.055 + (m.attack>1.02 ? 0.08 : 0);
      const bob = Math.sin(m.voiceTimer*2.2);
      m.root.rotation.y = m.angle;
      for (let i=0;i<m.parts.length;i++) {
        const part=m.model.parts[i], mesh=m.parts[i];
        mesh.material = m.stunned>0 ? this.flash : part.glow ? this.glow : this.normal;
        mesh.position.y=part.pivot[1]+bounce;
        switch(part.key) {
          case 'head': case 'eyes':
            mesh.rotation.y=clamp(wrap(face-m.angle),-0.55,0.55);
            mesh.rotation.x=bob*0.07+(m.attack>1.02 ? -0.26 : 0); break;
          case 'tail':
            mesh.rotation.x=0.3+bob*0.16;
            mesh.rotation.y=Math.sin(m.voiceTimer*3.25)*0.33; break;
          case 'leg':
            mesh.rotation.x=swing*(part.pivot[0]<0?-1:1)*(part.pivot[2]===0 || (!m.hostile && part.pivot[2]<0)?-1:1); break;
        }
      }
    }

    step(m, dt, player, dist) {
      const p=m.pos, face=Math.atan2(player.x-p.x,player.z-p.z);
      m.action-=dt; m.voiceTimer-=dt; m.stunned-=dt; m.turn-=dt; m.flee-=dt; m.attack-=dt;
      if (m.voiceTimer<=0) {
        if (dist<13) this.hooks.sound(m.model.voice, dist);
        m.voiceTimer=11+this.random()*18;
      }
      if (m.hostile && dist<23) {
        if (m.turn<=0) m.target=face;
        m.speed = dist<1.1 ? 0 : m.model.speed;
        if (dist<1.65 && m.attack<=0 && m.stunned<=0 && Math.abs(player.y-p.y)<1.45 &&
            this.clear(p.x,p.y+0.5,p.z,player.x,player.y+0.82,player.z)) {
          m.attack=1.2;
          this.hooks.sound('hiss', dist);
          this.hooks.damage(2,m.name);
        }
      } else if (m.flee>0 || dist<1.3) {
        if (m.turn<=0) m.target=face+Math.PI;
        m.speed=m.model.speed*2.3;
        m.action=0;
      } else if (m.action<=0 && m.turn<=0) {
        m.target=this.random()*TAU;
        m.speed=m.speed>0 ? 0 : m.model.speed;
        m.action=1.6+this.random()*2.5;
      }
      if (m.stunned>0) m.speed=0;
      m.angle += clamp(wrap(m.target-m.angle),-dt*5.5,dt*5.5);
      this.move(m,dt,player);
      this.animate(m,dt, dist<6 || m.hostile ? face : m.angle);
    }

    update(dt, player, night) {
      if (this.firstSpawn) {
        this.firstSpawn=false;
        this.spawn('ram',player,true);
        this.spawn('fox',player,true);
      }
      let animals=0, enemies=0;
      dt=clamp(dt,0,0.12);
      for (let i=this.mobs.length-1; i>=0; i--) {
        const m=this.mobs[i], p=m.pos, dist=Math.hypot(p.x-player.x,p.z-player.z);
        if (dist>31 || Math.abs(p.y-player.y)>28 || p.y<-1 || (m.hostile && !night)) {
          this.remove(i); continue;
        }
        if (m.hostile) enemies++; else animals++;
        // Substeps keep high knockback speeds from crossing solid block faces.
        for (let left=dt; left>0; left-=1/30) this.step(m,Math.min(left,1/30),player,dist);
      }
      this.nextAnimal-=dt;
      if (animals<6 && this.nextAnimal<=0) {
        this.spawn(this.random()<0.53?'ram':'fox',player);
        this.nextAnimal=animals<3?1.5:5.5;
      }
      this.nextScarab-=dt;
      if (night && enemies<4 && this.nextScarab<=0) {
        const added = this.spawn('scarab',player);
        this.nextScarab=added ? 6.5 : 1.5;
      }
    }

    raycast(origin, direction, maxDistance) {
      let closest=null;
      const ray=new T.Ray(origin,direction), box=new T.Box3(), point=new V();
      for (const m of this.mobs) {
        const p=m.pos, r=m.model.width + 0.12;
        const a=r+Math.abs(Math.sin(m.angle))*0.19, b=r+Math.abs(Math.cos(m.angle))*0.19;
        box.min.set(p.x-a,p.y,p.z-b);
        box.max.set(p.x+a,p.y+m.model.height,p.z+b);
        if (ray.intersectBox(box,point)) {
          const distance=origin.distanceTo(point);
          if (distance<=maxDistance && (!closest || distance<closest.distance)) closest={mob:m,distance};
        }
      }
      return closest;
    }

    hit(m, damage, dir) {
      const i=this.mobs.indexOf(m);
      if (i<0) return;
      m.hp=Math.max(0,m.hp-damage);
      if (m.hp===0) {
        this.hooks.sound('defeat',1);
        const id=m.hostile ? (this.random()<0.7?13:14) : 26;
        this.hooks.drop(id,m.type==='ram'?2:1,m.pos.x,m.pos.y+0.45,m.pos.z);
        this.remove(i);
      } else {
        this.hooks.sound('hit',1);
        m.stunned=0.14;
        m.flee=3.5;
        m.pushX=dir.x*8; m.pushZ=dir.z*8; m.vy=3.6; m.grounded=false;
      }
    }

    remove(i) {
      this.scene.remove(this.mobs[i].root);
      this.mobs.splice(i,1);
    }

    dispose() {
      while (this.mobs.length) this.remove(0);
      for (const model of Object.values(this.models)) for (const part of model.parts) part.geo.dispose();
      for (const resource of [this.disc,this.normal,this.flash,this.shade,this.glow]) resource.dispose();
    }
  }

  S.Wildlife = Wildlife;
})(window.SR, THREE);
