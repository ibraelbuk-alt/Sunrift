// A little pixel painter. Each 16 × 16 tile has an eight-texel extruded gutter on the atlas.
(() => {
  'use strict';
  const S=window.SR=window.SR||{}, T=THREE, tiles=[], variants={};
  function canvas(w) {
    const c=document.createElement('canvas');
    c.width=c.height=w;
    return c;
  }
  const sheet=canvas(256), atlasCtx=sheet.getContext('2d');
  atlasCtx.imageSmoothingEnabled=false;
  const palette=s=>s.split(' ').map(c=>'#'+c);
  let rng=5642, ctx;
  function rand(n) {
    rng=(Math.imul(rng,1664525)+1013904223)>>>0;
    return Math.floor(n*rng/4294967296);
  }
  function px(x,y,c,w=1,h=1) {ctx.fillStyle=c; ctx.fillRect(x,y,w,h);}
  function tile(paint) {
    const img=canvas(16), id=tiles.length;
    ctx=img.getContext('2d');
    paint(); tiles.push(img);
    const x=id%8*32,y=(id>>3)*32;
    for(let a=0;a<3;a++) for(let b=0;b<3;b++) {
      const src=[0,0,15], len=[1,16,1], dst=[0,8,24], span=[8,16,8];
      atlasCtx.drawImage(img,src[a],src[b],len[a],len[b],x+dst[a],y+dst[b],span[a],span[b]);
    }
    return id;
  }
  function scatter(p,n=100,w=2,h=2) {
    px(0,0,p[2],16,16);
    for(let i=0;i<n;i++) px(rand(16),rand(16),p[1+rand(3)],1+rand(w),1+rand(h));
    for(let i=0;i<n*.17;i++) px(rand(16),rand(16),p[rand(2)*4],1+rand(w));
  }
  const grass=palette('70ac49 82bc4a 8bc64e 95cd51 addd5d');
  const dirt=palette('775038 945b40 a66a45 b47a51 c48b61');
  const stone=palette('707784 838997 9097a0 999fa7 aeb3ba');
  const bark=palette('553823 6b442c 80512f 976039 b67b45');
  const pale=palette('ad723c c99455 d9a567 e5b677 f4c88f');
  const leaves=[palette('306237 407d3b 52953b 6eac3d 94c447'),
    palette('a34c29 cd6227 e78221 f6a62a ffcd49'),palette('1d5b44 296d47 348247 519745 70ac40')];
  function soil() {scatter(dirt,124); for(let i=0;i<5;i++) px(rand(16),rand(16),'#865340',2,1);}
  function rocks() {scatter(stone,66,3,2);}
  function planks() {
    for(let y=0;y<16;y+=4) {
      px(0,y,pale[2],16,4);
      px(0,y,pale[3],16);
      for(let i=0;i<8;i++) px(rand(16),y+1+rand(2),pale[1+rand(3)],rand(5)+1);
      px(0,y+3,'#a46b39',16);
      px(y%8?11:3,y,pale[0],1,3);
    }
  }
  function leaf(p) {
    scatter(p,130,3,3);
    for(let n=0;n<24;n++) {
      const x=rand(16),y=rand(16);
      px(x,y+1,p[1]); px(x+1,y+1,p[3]); px(x,y,p[3+rand(2)],2);
    }
  }
  function flower(color,bright,heart) {
    px(7,7,'#477739',2,9); px(7,7,'#71b53c',1,8);
    px(4,10,'#447e35',2,2); px(5,11,'#649836',2,2); px(4,10,'#8bcc47',2);
    px(9,12,'#3b8a35',2,2); px(10,11,'#66aa37',2,2); px(11,11,'#aae352',2);
    px(5,4,color,6,4); px(6,3,color,4,6); px(6,3,bright,3); px(5,4,bright,1,2);
    px(7,5,heart,2,2); px(7,5,'#fff7bc');
  }
  function ore(colors) {
    const p=palette(colors);
    return tile(()=>{
      rocks();
      for(const [x,y,n] of [[2,2,3],[8,1,2],[11,5,3],[5,7,3],[2,11,2],[9,12,3]]) {
        px(x,y,p[0],n,n); px(x,y,p[2],n-1,n-1); px(x,y,p[3],n-1); px(x+n-1,y+1,p[1]);
      }
    });
  }
  const dirtTex=tile(soil), grassTop=tile(()=>scatter(grass,80));
  const grassSide=tile(()=>{
    soil();
    for(let x=0;x<16;x++) {
      const y=3+rand(3);
      px(x,0,'#795336',1,y+2); px(x,0,'#557c32',1,y+1);
      px(x,0,grass[1+rand(3)],1,y); px(x,0,grass[3+rand(2)]);
      if(rand(2)) px(x,y-1,grass[rand(2)]);
    }
  });
  const cobble=tile(()=>{
    px(0,0,'#585e71',16,16);
    for(let y=0;y<16;y+=4) for(let x=y%8?-4:0;x<16;x+=8) {
      px(x,y,stone[1],7,3); px(x+1,y,stone[3],5,2); px(x+2,y,stone[4],3);
      px(x+1+rand(3),y+2,stone[2],3); px(x+6,y+2,stone[0]);
    }
  });
  const log=tile(()=>{
    scatter(bark,74,2,8);
    for(let i=0;i<7;i++) {const x=rand(16);px(x,rand(10),bark[0],1,rand(8)+2);}
    px(4,6,bark[0],3,5); px(5,7,bark[3],1,3);
  });
  const rings=tile(()=>{
    px(0,0,bark[1],16,16);
    for(let j=1;j<8;j++) px(j,j,pale[(j+2)%3],16-j*2,16-j*2);
    for(let i=0;i<7;i++) px(2+rand(12),2+rand(12),pale[2]);
  });
  const glass=tile(()=>{
    for(let i=0;i<16;i++) {
      px(i,0,'#defeff');px(0,i,'#c6f4fa');px(i,15,'#82cadd');px(15,i,'#99d2eb');
    }
    for(const [x,y,n] of [[3,7,5],[5,7,3],[10,13,4]]) for(let i=0;i<n;i++) px(x+i,y-i,'#e4fdff');
  });
  const tableTop=tile(()=>{
    planks();
    px(1,1,bark[0],14,14);
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
      px(2+i*4,2+j*4,'#ba7241',3,3);px(2+i*4,2+j*4,'#ecac65',3,1);
    }
  });
  const tableSide=tile(()=>{
    planks();
    px(0,0,bark[1],3,16); px(13,0,bark[1],3,16); px(0,0,bark[0],16,4);
    px(0,1,bark[3],16,2); px(2,0,'#dce8ef',2,2); px(12,0,'#dce8ef',2,2);
    px(5,5,bark[1],6,8); px(6,6,'#493336',4,6);
    px(7,7,'#ffc34e',2,3);px(7,7,'#fff4aa',2,1);
  });
  function set(id,side,top=side,bottom=top) {variants[id]=[[side,top,bottom]];}
  set(1,grassSide,grassTop,dirtTex); set(2,dirtTex); set(3,tile(rocks)); set(4,cobble);
  set(5,tile(()=>scatter(palette('d6ae70 e8c583 efd491 f6dc9c ffeab1'),66)));
  set(6,tile(()=>scatter(palette('635d65 817978 958987 b1a6a3 d2c2af'),200)));
  set(7,log,rings);
  variants[8]=leaves.map(p=>{const id=tile(()=>leaf(p));return [id,id,id];});
  set(9,tile(planks)); set(10,glass);
  set(11,tile(()=>scatter(palette('329dd1 3bb2d6 3db5d9 45bcdb 60cadd'),20,5,1)));
  set(12,tile(()=>scatter(palette('191d29 282e3c 393944 434452 565665'),160,3,3)));
  set(13,ore('191f2a 303239 303641 444850')); set(14,ore('844633 b26543 e39a73 ffcc9f'));
  set(15,ore('bb650a f09f16 ffd235 fff38f')); set(16,ore('178e94 18bbcd 49e9ea c3ffff'));
  set(17,tableSide,tableTop,variants[9][0][0]);
  variants[18]=[0,1,2].map(j=>[tile(()=>{
    const p=palette('46833a 659f39 87be35 a7d341 c8df62');
    for(let i=0;i<8;i++) {
      const x=3+rand(10),h=3+rand(4)+j*2,lean=rand(3)-1;
      for(let k=0;k<h;k++) px(x+Math.round(k*lean*.32),15-k,p[Math.min(4,Math.floor(k/h*4)+rand(2))]);
    }
  })]);
  variants[19]=[['#e64625','#ff7850','#ffcf24'],['#ff971e','#ffd44c','#da6325'],['#d53842','#ff6a59','#ffc44c']]
    .map(p=>[tile(()=>flower(...p))]);
  set(20,tile(()=>flower('#fff7d2','#ffffff','#ffb32d')));
  const atlas=S.atlas=new T.CanvasTexture(sheet);
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.magFilter=T.NearestFilter;
  atlas.minFilter=T.NearestMipmapLinearFilter;
  const coords=tiles.map((img,i)=>{
    const u=(i%8*32+8)/256,v=1-((i>>3)*32+24)/256;
    return [u,v,u+.0625,v,u+.0625,v+.0625,u,v+.0625];
  });
  S.tileUV=(id,side=0,tint=0)=>coords[(variants[id][tint]||variants[id][0])[side]];
  const icons={};
  S.icon=id=>{
    if(icons[id]) return icons[id];
    const c=canvas(64),g=c.getContext('2d');
    g.imageSmoothingEnabled=false;
    const [side,top]=variants[id][0];
    function face(tile,x1,y1,x2,y2,x,y,darken) {
      g.setTransform(x1,y1,x2,y2,x,y);
      g.drawImage(tiles[tile],0,0);
      if(darken && id!==10) {g.fillStyle='rgba(16,17,34,'+darken+')'; g.fillRect(0,0,16,16);}
    }
    if(id>=18) g.drawImage(tiles[side],0,0,64,64);
    else {
      face(top,1.75,.875,-1.75,.875,32,2,0);
      face(side,1.75,.875,0,2,4,16,.12);
      face(side,1.75,-.875,0,2,32,30,.32);
    }
    return icons[id]=c.toDataURL();
  };
  S.cube=id=>{
    const geo=new T.BoxGeometry(1,1,1),uv=geo.attributes.uv;
    for(let face=0;face<6;face++) {
      const uvset=S.tileUV(id,face===2?1:face===3?2:0,0);
      for(let i=face*4;i<face*4+4;i++) uv.setXY(i,uvset[0]+uv.getX(i)/16,uvset[1]+uv.getY(i)/16);
    }
    return new T.Mesh(geo,new T.MeshLambertMaterial({map:atlas,alphaTest:.45}));
  };
})();
