// Each column is a pure function of the seed and position. Edited cells persist independently.
(() => {
  'use strict';
  const S=window.SR=window.SR||{}, T=THREE;
  const H=S.HEIGHT=80, SEA=S.SEA=24;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=u=>u*u*(3-2*u);
  function seedCode(s) {
    let h=2166136261;
    for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619);
    return h>>>0;
  }
  function hash(x,z,seed) {
    let a=Math.imul(x,374761393)^Math.imul(z,668265263)^seed;
    a=Math.imul(a^(a>>>16),0x7feb352d);
    a=Math.imul(a^(a>>>15),0x846ca68b);
    return ((a^(a>>>16))>>>0)/4294967296;
  }
  function noise(x,z,scale,seed) {
    const u=x/scale,v=z/scale,ix=Math.floor(u),iz=Math.floor(v);
    const sx=smooth(u-ix),sz=smooth(v-iz);
    return mix(mix(hash(ix,iz,seed),hash(ix+1,iz,seed),sx),
               mix(hash(ix,iz+1,seed),hash(ix+1,iz+1,seed),sx),sz)*2-1;
  }
  const key=(x,z)=>x+','+z;
  const index=(x,y,z)=>(x&15)+(z&15)*16+y*256;
  const isRock=id=>id>0 && id<18 && id!==10 && id!==11;
  const canOpen=(x,z,h)=>h>SEA+2 && (Math.abs(x-8)>13 || Math.abs(z-8)>16);
  const upperLevel=(x,z,s,b)=>20+noise(x,z,27,s+44)*9+b*2;
  const upperWidth=(x,z,s)=>Math.max(0,3.2-Math.abs(noise(x,z,15,s+445))*8);
  class World {
    constructor(scene,seed,edits={}) {
      this.scene=scene;
      this.seed=String(seed);
      this.s=seedCode(this.seed);
      this.edits=edits||{};
      this.chunks=new Map();
      this.queue=[];
      this.dirty=new Set();
      this.timer={value:0};
      this.materials=createMaterials(this.timer);
      this.spawn={x:8.5,y:this.elevation(8,8)+1.001,z:8.5,yaw:0};
    }
    elevation(x,z) {
      const s=this.s;
      const bumps=noise(x,z,12,s+8)*2+noise(x,z,5,s+2)*.92+noise(x,z,2.6,s)*.48;
      const coast=2.6+noise(x,z,151,s+4)*15+noise(x,z,58,s+6)*10+noise(x,z,25,s+21)*4;
      const ridge=Math.max(0,noise(x,z,93,s+33)+.15)*Math.max(0,coast+6);
      let h=coast+(.74+noise(x,z,23,s+18)*.38)*ridge*1.45;
      // A sheltered first bay keeps even ocean-heavy seeds immediately playable.
      const u=x-8,v=8-z,d=Math.sqrt(u*u+(v-16)*(v-16));
      if(d<91) {
        const a=u+noise(x,z,18,s+15)*3, b=v+noise(x,z,22,s+63)*4;
        const meadow=7.6-.27*b-.008*b*b+noise(x,z,27,s+9)*2;
        const shore=Math.max(meadow,7-Math.hypot((a+23)*.72,(b-23)*.51),
          9-Math.hypot((a-33)*.74,(b-20)*.57),3-Math.hypot((a-13)*.5,(b-32)*.74));
        const rock=noise(x,z,9,s+25)*3+noise(x,z,4,s+18)*1.2;
        const peaks=Math.max(26-Math.hypot((a-31)*1.17,(b-54)*1.15),
          18-Math.hypot((a-14)*1.03,(b-62)*1.42),23-Math.hypot((a+37)*.9,(b-57)*1.2),
          15-Math.hypot((a+17)*1.21,(b-61)*1.07),8-Math.hypot((a+6)*.72,(b-66)*.8));
        h=mix(Math.max(shore,peaks+rock,-8+rock*.45),h,smooth(clamp((d-55)/36,0,1)));
      }
      return clamp(Math.floor(SEA+h+bumps),6,H-10);
    }
    ground(x,z) {
      x=Math.floor(x); z=Math.floor(z);
      const c=this.chunks.get(key(x>>4,z>>4));
      return c?c.height[index(x,0,z)]:this.elevation(x,z);
    }
    generate(cx,cz) {
      const name=key(cx,cz),cached=this.chunks.get(name);
      if(cached) return cached;
      const s=this.s,ax=cx*16,az=cz*16;
      const data=new Uint8Array(H*256),height=new Uint8Array(256),tint=new Uint8Array(256*H);
      const top=new Uint8Array(256),roof=new Uint8Array(256);
      const c={cx,cz,name,data,height,tint,top,roof,opening:false,meshes:null};
      for(let j=0;j<256;j++) {
        const x=ax+(j&15),z=az+(j>>4),h=height[j]=this.elevation(x,z);
        const r=hash(x,z,s+78);
        const surface=h<=SEA+(r<.83?1:0)?(h<SEA-3 && r<.3?6:5):
          h>SEA+17+noise(x,z,7,s+87)*3?(r<.12?6:3):1;
        // Two meandering levels of galleries, opening onto occasional hillsides.
        const a=noise(x,z,24,s+411),b=noise(x,z,17,s+613);
        const deep=9+a*5+noise(x,z,10,s+143)*1.7;
        const high=upperLevel(x,z,s,b);
        const widthA=Math.max(0,2.9-Math.abs(b)*6);
        const widthB=upperWidth(x,z,s);
        const mouth=canOpen(x,z,h);
        if(mouth && Math.abs(h-high)<widthB) c.opening=true;
        for(let y=0,i=j;y<=h;y++,i+=256) {
          if(y===0 || (y===1 && r<.35)) { data[i]=12; continue; }
          if(y>2 && (y<h-2 || mouth) && (Math.abs(y-deep)<widthA || Math.abs(y-high)<widthB)) continue;
          if(y===h) {data[i]=surface; continue;}
          if(y>h-4 && surface!==3) {data[i]=surface===1?2:surface; continue;}
          let id=3;
          const vein=hash(x>>1,z>>1,s+Math.imul(y>>1,536021));
          if(vein<.094 && hash(x,z,s+y*3127)<.59) {
            id=vein<.008 && y<=10?16:vein<.022 && y<=16?15:vein<.052 && y<=27?14:13;
          } else if(vein>.976 && r<.73) id=6;
          data[i]=id;
        }
        const i=j+(h+1)*256;
        if(h<SEA) {
          for(let y=h+1;y<=SEA;y++) data[j+y*256]=11;
        } else if(surface===1 && data[i-256] && (x!==8 || z!==8)) {
          const grove=noise(x,z,9,s+145),pick=hash(x,z,s+5143);
          const meadow=Math.abs(x-8)<10 && z<=8 && z>=-4;
          if(pick<(meadow ? .4 : .2)+grove*.13) {
            const flower=hash(x,z,s+74);
            data[i]=flower<(meadow ? .36 : .23)?19:flower>.9?20:18;
            tint[i]=Math.floor(hash(x,z,s+341)*3);
          }
        }
      }
      // Tree owners are sampled beyond all four boundaries for order-independent crowns.
      for(let z=az-2;z<az+18;z++) for(let x=ax-2;x<ax+18;x++) {
        const u=x-8,v=8-z,near=Math.abs(u)<13 && v>-5 && v<16;
        const frame=(u===-8 && v===8) || (u===9 && v===9);
        const r=hash(x,z,s+79);
        if(near && !frame) continue;
        if(!frame) {
          if(r>.06 || r>.023+noise(x,z,23,s+15)*.037) continue;
          let skip=false;
          for(let i=-2;i<=2 && !skip;i++) for(let j=-2;j<=2;j++) {
            if(hash(x+i,z+j,s+79)<r) {skip=true; break;}
          }
          if(skip) continue;
        }
        const inside=x>=ax && z>=az && x<ax+16 && z<az+16;
        const h=inside?height[index(x,0,z)]:this.elevation(x,z);
        if(h<SEA+2 || h>SEA+16) continue;
        if(canOpen(x,z,h) && Math.abs(h-upperLevel(x,z,s,noise(x,z,17,s+613)))<upperWidth(x,z,s)) continue;
        const variant=hash(x,z,s+80),crown=h+4+Math.floor(hash(x,z,s+81)*3);
        const leaf=frame?(u>0?1:0):variant<.2?1:variant<.41?2:0;
        if(inside) {
          const i=index(x,h,z);
          for(let y=1;y<=crown-h;y++) data[i+y*256]=7;
        }
        for(let dz=Math.max(-2,az-z);dz<=Math.min(2,az+15-z);dz++) {
          for(let dx=Math.max(-2,ax-x);dx<=Math.min(2,ax+15-x);dx++) {
            for(let dy=-1;dy<=2;dy++) {
              if(dx*dx+dz*dz>(dy===2?1:dy===1?4:5)) continue;
              if(dy===-1 && dx*dx+dz*dz>=4 && hash(x+dx,z+dz,s+3)<.32) continue;
              const i=index(x+dx,crown+dy,z+dz);
              if(!data[i] || data[i]>=18) {data[i]=8; tint[i]=leaf;}
            }
          }
        }
      }
      const changes=this.edits[name];
      if(changes) for(const i in changes) {data[i]=changes[i]; tint[i]=0;}
      for(let j=0;j<256;j++) this.scan(c,j);
      this.chunks.set(name,c);
      return c;
    }
    scan(c,j) {
      let y=H-1;
      while(y>0 && !c.data[y*256+j]) y--;
      c.top[j]=y;
      while(y>0 && !isRock(c.data[y*256+j])) y--;
      c.roof[j]=y;
    }
    get(x,y,z) {
      x=Math.floor(x); y=Math.floor(y); z=Math.floor(z);
      if(y<0) return 12;
      if(y>=H) return 0;
      return this.generate(x>>4,z>>4).data[index(x,y,z)];
    }
    set(x,y,z,id) {
      x=Math.floor(x); y=Math.floor(y); z=Math.floor(z);
      if(y<1 || y>=H || id<0 || id>20) return false;
      const c=this.generate(x>>4,z>>4),i=index(x,y,z);
      if(c.data[i]===12 || c.data[i]===id) return false;
      c.data[i]=id; c.tint[i]=0;
      (this.edits[c.name]||={})[i]=id;
      this.scan(c,i&255);
      for(let a=(x-1)>>4; a<=(x+1)>>4; a++) for(let b=(z-1)>>4; b<=(z+1)>>4; b++) {
        const n=this.chunks.get(key(a,b));
        if(n && n.meshes) this.dirty.add(n);
      }
      return true;
    }
    release(c) {
      if(c.meshes) for(const mesh of c.meshes) {
        this.scene.remove(mesh); mesh.geometry.dispose();
      }
      c.meshes=null; this.dirty.delete(c);
    }
    schedule(x,z,radius) {
      const cx=Math.floor(x/16),cz=Math.floor(z/16);
      if(this.cx===cx && this.cz===cz && this.radius===radius) return;
      this.cx=cx; this.cz=cz; this.radius=radius;
      this.queue.length=0;
      for(const [name,c] of this.chunks) {
        const r=Math.max(Math.abs(c.cx-cx),Math.abs(c.cz-cz));
        if(r>radius) this.release(c);
        if(r>radius+1) this.chunks.delete(name);
      }
      for(let a=-radius;a<=radius;a++) for(let b=-radius;b<=radius;b++) {
        if(!this.chunks.get(key(cx+a,cz+b))?.meshes) this.queue.push([cx+a,cz+b,a*a+b*b]);
      }
      this.queue.sort((a,b)=>b[2]-a[2]);
    }
    build(c) {
      this.release(c);
      c.meshes=meshChunk(this,c);
      for(const mesh of c.meshes) this.scene.add(mesh);
    }
    preload(x,z,radius) {
      this.schedule(x,z,radius);
      for(const c of this.dirty) this.build(c);
      while(this.queue.length) {
        const [a,b]=this.queue.pop();
        this.build(this.generate(a,b));
      }
    }
    update(x,z,radius,dt=0) {
      this.timer.value+=dt;
      this.schedule(x,z,radius);
      if(!this.dirty.size && !this.queue.length) return;
      const start=performance.now();
      for(const c of this.dirty) this.build(c);
      let count=0;
      while(this.queue.length && count++<4 && performance.now()-start<5) {
        const [a,b]=this.queue.pop();
        this.build(this.generate(a,b));
      }
    }
    dispose() {
      for(const c of this.chunks.values()) this.release(c);
      this.chunks.clear(); this.queue.length=0;
      for(const m of this.materials) m.dispose();
    }
  }
  S.World=World;

  function createMaterials(timer) {
    const fixed=new T.MeshLambertMaterial({map:S.atlas,alphaTest:.5,vertexColors:true});
    const water=new T.MeshLambertMaterial({map:S.atlas,vertexColors:true,transparent:true,
      opacity:.74,side:T.DoubleSide,depthWrite:false});
    water.forceSinglePass=true;
    water.onBeforeCompile=shader=>{
      shader.uniforms.tide=timer;
      const header='uniform float tide; varying vec3 vWaterPos;\n';
      shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n'+
        'vWaterPos=(modelMatrix*vec4(position,1.)).xyz;\n'+
        'if(fract(position.y)>.5) transformed.y+=.055*sin(vWaterPos.x*.62+tide*1.26)+.04*sin(vWaterPos.z*1.01+tide*1.45);');
      shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n'+
        'vec2 p=floor(vWaterPos.xz*vec2(6.,12.))/vec2(6.,12.);\n'+
        'float a=sin(p.y*9.+sin(p.x*2.4+tide)*1.65+tide*1.3)+sin(p.y*3.25-p.x*2.+tide);\n'+
        'float glint=smoothstep(1.75,1.97,a);\n'+
        'diffuseColor.rgb+=vec3(.42,.48,.51)*glint;\n'+
        'diffuseColor.a+=.17*glint;');
    };
    return [fixed,water];
  }
  // Shared scratch buffers. Only the written portion is uploaded per chunk.
  class Batch {
    constructor() {this.count=0;this.buried=0;this.allocate(1024);}
    allocate(capacity) {
      this.capacity=capacity;
      for(const [k,n,Type] of [['p',12,Float32Array],['uv',8,Float32Array],['n',12,Int8Array],
          ['col',12,Uint8Array],['idx',6,capacity>16384?Uint32Array:Uint16Array],
          ['hidden',6,capacity>16384?Uint32Array:Uint16Array]]) {
        const old=this[k]; this[k]=new Type(capacity*n); if(old) this[k].set(old);
      }
    }
    begin(uv) {
      const f=this.count++;
      if(f===this.capacity) this.allocate(f*2);
      this.uv.set(uv,f*8);
      return f*12;
    }
    end(reverse=false,buried=false) {
      const f=this.count-1,i=(buried?this.buried++:f-this.buried)*6,a=f*4,b=buried?this.hidden:this.idx;
      b[i]=a; b[i+1]=a+1; b[i+2]=a+(reverse?3:2);
      b[i+3]=a+(reverse?1:0); b[i+4]=a+2; b[i+5]=a+3;
    }
    finish(material,c,ymax,world) {
      const g=new T.BufferGeometry(),n=this.count;
      g.setAttribute('position',new T.BufferAttribute(this.p.slice(0,n*12),3));
      g.setAttribute('normal',new T.BufferAttribute(this.n.slice(0,n*12),3,true));
      g.setAttribute('uv',new T.BufferAttribute(this.uv.slice(0,n*8),2));
      g.setAttribute('color',new T.BufferAttribute(this.col.slice(0,n*12),3,true));
      const surface=(n-this.buried)*6;
      this.idx.set(this.hidden.subarray(0,this.buried*6),surface);
      g.setIndex(new T.BufferAttribute(this.idx.slice(0,n*6),1));
      g.boundingBox=new T.Box3(new T.Vector3(0,0,0),new T.Vector3(16,ymax+1,16));
      g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
      const mesh=new T.Mesh(g,material);
      mesh.position.set(c.cx*16,0,c.cz*16);
      mesh.matrixAutoUpdate=false; mesh.updateMatrix();
      mesh.castShadow=mesh.receiveShadow=!material.transparent;
      // Keep galleries last in the index buffer. Skip their triangles at a distance
      // while above ground, without rebuilding or uploading any geometry on entry.
      if(this.buried) mesh.onBeforeRender=(_renderer,_scene,camera)=>{
        const {x,y,z}=camera.position,dx=x-mesh.position.x-8,dz=z-mesh.position.z-8;
        const exterior=dx*dx+dz*dz>32*32 && y>SEA && y>world.ground(x,z);
        g.setDrawRange(0,exterior?surface:n*6);
      };
      this.count=this.buried=0;
      return mesh;
    }
  }
  const solidBatch=new Batch(),waterBatch=new Batch();
  // A one-cell halo gives the mesher branch-free access to neighbors and diagonal occluders.
  const ROW=18, SLAB=ROW*ROW, pad=new Uint8Array((H+2)*SLAB), roofs=new Uint8Array(SLAB);
  const ground=new Uint8Array(SLAB);
  const OCC=new Uint8Array(256);
  for(let i=0;i<256;i++) OCC[i]=isRock(i)?1:0;
  const ao=[1,.835,.68,.53],shades=new Float32Array(4);
  const stride=([x,y,z])=>x+y*SLAB+z*ROW;
  const axes=[
    [[1,0,0],[0,0,-1],[0,1,0]], [[-1,0,0],[0,0,1],[0,1,0]],
    [[0,1,0],[1,0,0],[0,0,-1]], [[0,-1,0],[1,0,0],[0,0,1]],
    [[0,0,1],[1,0,0],[0,1,0]], [[0,0,-1],[-1,0,0],[0,1,0]]
  ];
  const faces=axes.map(([normal,u,v])=>{
    const verts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
      const [x,y,z]=normal.map((value,k)=>(value+1+a*u[k]+b*v[k])/2);
      return {x,y,z,i:a*stride(u),j:b*stride(v)};
    });
    return {verts,dx:normal[0],dy:normal[1],dz:normal[2],step:stride(normal)};
  });
  const blades=[[[.08,.08],[.92,.92]],[[.92,.92],[.08,.08]],[[.08,.92],[.92,.08]],[[.92,.08],[.08,.92]]];
  function plant(x,y,z,id,tint,shade) {
    const b=solidBatch, uv=S.tileUV(id,0,tint);
    for(let k=0;k<4;k++) {
      let i=b.begin(uv);
      for(let n=0;n<4;n++) {
        const top=n>=2, p=blades[k][n===1||n===2?1:0];
        b.p[i]=x+p[0]; b.p[i+1]=y+(top ? (id===18 ? .78 : 1) : 0); b.p[i+2]=z+p[1];
        b.n[i]=0; b.n[i+1]=127; b.n[i+2]=0;
        b.col[i]=b.col[i+1]=b.col[i+2]=shade*(top?255:169);
        i+=3;
      }
      b.end();
    }
  }
  function meshChunk(world,c) {
    const {cx,cz,data,tint,top}=c;
    let ymax=0;
    const neighbors=[];
    for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++) neighbors.push(world.generate(cx+dx,cz+dz));
    // Keep the upper gallery visible near cave mouths and any player-made shafts.
    const hideBelow=neighbors.some(n=>n.opening || world.edits[n.name]) ? SEA-8 : H;
    for(let z=-1;z<=16;z++) for(let x=-1;x<=16;x++) {
      const n=neighbors[4+(x>>4)+(z>>4)*3], j=index(x,0,z), a=x+1+(z+1)*ROW;
      roofs[a]=n.roof[j]; ground[a]=n.height[j]; ymax=Math.max(ymax,n.top[j]);
      for(let i=j,k=a+SLAB;i<H*256;i+=256,k+=SLAB) pad[k]=n.data[i];
    }
    for(let j=0;j<256;j++) {
      const x=j&15,z=j>>4,column=x+1+(z+1)*ROW;
      const speckle=.92+hash(cx*16+x,cz*16+z,world.s+301)*.08;
      for(let y=0,i=j,p=column+SLAB;y<=top[j];y++,i+=256,p+=SLAB) {
        const id=data[i];
        if(!id) continue;
        if(id>=18) {plant(x,y,z,id,tint[i],roofs[column]>y?.63:1);continue;}
        const wet=id===11, batch=wet?waterBatch:solidBatch;
        const surface=wet && pad[p+SLAB]!==11;
        for(let side=0;side<6;side++) {
          const f=faces[side], plane=p+f.step, neighbor=pad[plane];
          if(neighbor===id || isRock(neighbor) || (neighbor===11 && id===10) || (side===3 && !y)) continue;
          const fx=f.dx,fy=f.dy,fz=f.dz;
          const near=column+fx+fz*ROW;
          const cover=roofs[near]-y-fy;
          // Light passing through a canopy is softer than the floor of a deep gallery.
          let sun=cover<0 ? 1 : pad[roofs[near]*SLAB+SLAB+near]===8 ? .57 : Math.max(.18,.74-.065*cover);
          if(cover>=0 && fy===0 && roofs[column]<=y+1) sun=Math.max(sun,.74);
          if(neighbor===11) sun*=Math.max(.27,1-(SEA-y)*.1);
          const light=sun*speckle*255;
          let offset=batch.begin(S.tileUV(id,side===2?1:side===3?2:0,tint[i]));
          for(let k=0;k<4;k++) {
            const v=f.verts[k];
            let occlusion=0;
            if(!wet) {
              const a=OCC[pad[plane+v.i]], b=OCC[pad[plane+v.j]];
              occlusion=a && b ? 3 : a+b+OCC[pad[plane+v.i+v.j]];
            }
            const col=shades[k]=light*ao[occlusion];
            batch.col[offset]=col;
            batch.col[offset+1]=col;
            batch.col[offset+2]=col;
            batch.p[offset]=x+v.x; batch.p[offset+1]=y+(surface?v.y*.86:v.y); batch.p[offset+2]=z+v.z;
            batch.n[offset]=fx*127; batch.n[offset+1]=fy*127; batch.n[offset+2]=fz*127;
            offset+=3;
          }
          const buried=!wet && y<hideBelow && cover>=3 && ground[near]-y>=3 && ground[column]-y>=3;
          batch.end(shades[0]+shades[2]>shades[1]+shades[3],buried);
        }
      }
    }
    const meshes=[];
    if(solidBatch.count) meshes.push(solidBatch.finish(world.materials[0],c,ymax,world));
    if(waterBatch.count) meshes.push(waterBatch.finish(world.materials[1],c,ymax));
    return meshes;
  }
})();
