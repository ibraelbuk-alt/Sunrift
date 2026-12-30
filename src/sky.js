// A camera-centred skydome, square sun and moon, layered banks of clouds and migrating birds.
(function(S,T){
  'use strict';
  const V=T.Vector3, C=T.Color, tau=Math.PI*2;
  const randGen=s=>()=>{s=Math.imul(s,1664525)+1013904223|0;return (s>>>0)/4294967296;};
  S.Sky=class Sky{
    constructor(scene){
      this.scene=scene;
      this.elapsed=0;
      scene.fog=new T.Fog(0xc1e9fd,36,84);
      this.hemi=new T.HemisphereLight(0xe0f3ff,0xffd9bb,1.65);
      this.sun=new T.DirectionalLight(0xfff1cc,2.1);
      scene.add(this.hemi,this.sun);
      this.vars={horizon:{value:new C()},top:{value:new C()},light:{value:new V()},day:{value:1},dusk:{value:0}};
      this.sky=new T.Mesh(new T.SphereGeometry(310,40,24),new T.ShaderMaterial({
        depthWrite:false,side:T.BackSide,uniforms:this.vars,
        vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
        'varying vec3 v; uniform vec3 horizon,top,light; uniform float day,dusk;\n'+
        'void main(){vec3 d=normalize(v);float t=clamp(d.y*1.45+0.015,0.,1.);\n'+
        'vec3 c=mix(horizon,top,pow(t,.65));vec3 s=light.y>-.085?light:-light;\n'+
        'float g=distance(s,d);float facing=max(0.,dot(s,d));vec3 u=normalize(cross(vec3(0.,1.,0.),s));\n'+
        'vec2 q=vec2(dot(d,u),dot(d,cross(u,s)));float b=max(abs(q.x),abs(q.y));\n'+
        'vec3 tint=light.y>-.085?mix(vec3(1.,.91,.53),vec3(1.,.37,.08),dusk):vec3(.5,.68,1.);\n'+
        'c+=tint*exp(-g*5.8)*(.26+.72*day+.48*dusk);\n'+
        'if(facing>.85){float r=light.y>-.085?.050:.037; if(b<r*1.66)c+=tint*.085;if(b<r*1.26)c+=tint*.23;\n'+
        'if(b<r)c=light.y>-.085?vec3(1.,1.,.84):vec3(.81,.92,1.);}\n'+
        'gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'
      }));
      this.sky.renderOrder=-200;
      scene.add(this.sky);
      const rnd=randGen(955), points=[];
      for(let i=0;i<1750;i++){
        const a=rnd()*tau, b=Math.acos(rnd());
        points.push(235*Math.sin(b)*Math.cos(a),235*Math.cos(b),235*Math.sin(b)*Math.sin(a));
      }
      const stars=new T.BufferGeometry(); stars.setAttribute('position',new T.Float32BufferAttribute(points,3));
      this.stars=new T.Points(stars,new T.PointsMaterial({size:1.9,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false}));
      this.stars.renderOrder=-140;
      scene.add(this.stars);
      const box=new T.BoxGeometry(), col=[];
      const n=box.getAttribute('normal');
      for(let i=0;i<n.count;i++){
        const c=new C(n.getY(i)<0?0xc7e4f1:n.getZ(i)>.5?0xf5fdff:n.getX(i)<0?0xe2f5ff:0xffffff);
        col.push(c.r,c.g,c.b);
      }
      box.setAttribute('color',new T.Float32BufferAttribute(col,3));
      const cm=new T.MeshBasicMaterial({vertexColors:true,fog:false});
      this.clouds=new T.InstancedMesh(box,cm,420);
      this.clouds.frustumCulled=false;
      let j=0;
      const m=new T.Matrix4();
      const add=(x,y,z,w,h,l)=>this.clouds.setMatrixAt(j++,m.makeScale(w,h,l).setPosition(x,y,z));
      for(let i=0;i<76;i++){
        const r=59+rnd()*135,a=i*2.39996;
        const x=Math.cos(a)*r,z=Math.sin(a)*r,y=22+Math.floor(rnd()*27);
        const w=7+Math.floor(rnd()*21),h=1+Math.floor(rnd()*3),l=4+Math.floor(rnd()*7);
        add(x,y,z,w,h,l);
        for(let k=0;k<2+(i%3);k++){
          const w2=(.23+rnd()*.6)*w, dy=Math.floor(rnd()*4);
          add(x+(rnd()-.5)*w*1.45,y+dy/2,z+(rnd()-.5)*l*1.4,w2,h+dy,l*(.35+rnd()*.8));
        }
      }
      this.clouds.count=j;
      scene.add(this.clouds);
      this.birds=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x334867,fog:false}),24);
      this.birds.frustumCulled=false;
      scene.add(this.birds);
    }
    update(dt,camera,time,radius,underwater){
      this.elapsed+=dt;
      const a=time*tau, v=this.vars;
      const sy=Math.sin(a),sun=v.light.value.set(Math.cos(a),sy,-.98).normalize();
      const daylight=v.day.value=T.MathUtils.smoothstep(sy,-.19,.32);
      const dusk=v.dusk.value=1-T.MathUtils.smoothstep(Math.abs(sy),.02,.42);
      const fog=this.scene.fog;
      v.horizon.value.set(0x263961).lerp(new C(0xb9e8ff),daylight).lerp(new C(0xffac78),dusk*.87);
      v.top.value.set(0x070f2b).lerp(new C(0x2382df),daylight).lerp(new C(0x735698),dusk*.42);
      fog.color.copy(v.horizon.value);
      fog.far=radius*16+2;
      fog.near=fog.far*.43;
      if(underwater){fog.color.set(0x17789b); fog.near=.45; fog.far=16;}
      this.hemi.color.set(0x839bfa).lerp(new C(0xe4f3ff),daylight);
      this.hemi.groundColor.set(0x897ac1).lerp(new C(0xffdec9),daylight);
      this.hemi.intensity=.64+1.04*daylight;
      this.sun.color.set(0xbed5ff).lerp(new C(0xfff4d9),daylight).lerp(new C(0xffaa65),dusk);
      this.sun.intensity=.34+1.84*daylight;
      this.sun.position.set(sun.x, Math.max(.26,Math.abs(sun.y))*1.6,sun.z*.55);
      this.sky.position.copy(camera.position);
      this.stars.position.copy(camera.position);
      this.stars.visible=daylight<.9;
      this.stars.material.opacity=.88*(1-daylight);
      this.clouds.material.color.set(0x263355).lerp(new C(0xffffff),daylight).lerp(new C(0xffb28a),dusk*.86);
      this.clouds.position.copy(camera.position);
      this.clouds.rotation.y=this.elapsed*.0024;
      this.birds.position.copy(camera.position);
      this.birds.visible=daylight>.46;
      const m=new T.Matrix4(),scale=new V(1.35,.23,.34);
      for(let i=0;i<12;i++){
        const age=this.elapsed, f=i%4, flock=i>>2, phase=age*(.016+flock*.002)-.84+flock*1.71+f*.051;
        const x=100*Math.sin(phase),y=29+flock*8+Math.sin(i*32)*2+Math.sin(age*.58+i)*.84,z=-100*Math.cos(phase)+f%2*4;
        const flap=.14+Math.sin(age*3.5+i*81)*.37;
        for(let side=-1;side<=1;side+=2){
          m.makeRotationZ(flap*side).scale(scale).setPosition(x+side*.6,y+flap*.6,z);
          this.birds.setMatrixAt(i*2+(side+1)/2,m);
        }
      }
      this.birds.instanceMatrix.needsUpdate=true;
    }
  };
})(SR,THREE);
