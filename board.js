'use strict';
const scenery=new Image(), atlas=new Image();
scenery.src='art/cmentarz.webp';
atlas.src='art/postacie.webp';

// Grywalna plansza ma 1,5 piksela na jednostkę. Skaluj ikonę tylko raz na wariant.
const sprites=new Map();
function paintSprite(ctx,id,x,y,size,flash=false){
  if(!atlas.naturalWidth)return;
  const key=id*1000+size*2+Number(flash);
  if(!sprites.has(key)){
    const c=document.createElement('canvas');
    c.width=c.height=Math.round(size*1.5);
    const g=c.getContext('2d');
    if(flash)g.filter='brightness(1.7)';
    g.drawImage(atlas,(id%4)*192,Math.floor(id/4)*192,192,192,0,0,c.width,c.height);
    sprites.set(key,c);
  }
  ctx.drawImage(sprites.get(key),Math.round(x-size/2),Math.round(y-size/2),size,size);
}

function terrain(level){
  const bg=document.createElement('canvas');
  bg.width=1440;bg.height=750;
  const g=bg.getContext('2d');
  if(!scenery.naturalWidth)return null;
  g.filter=['none','hue-rotate(26deg) brightness(.84) saturate(.91)','hue-rotate(-19deg) brightness(.8)'][level.index];
  g.drawImage(scenery,0,0,bg.width,bg.height);
  g.filter='none';
  g.scale(1.5,1.5);
  // Jedna warstwa bruku, cieniowane kamienie ułożone w nieregularne rzędy.
  let seed=68;
  function roll(){seed=seed*16807%2147483647;return seed/2147483647}
  const colors=['#b79a83','#a78b7a','#b29886','#a98e7e','#b19987','#ac9183'];
  function trace(){
    g.beginPath();
    for(const [x,y] of level.map.way)g.lineTo(x,y);
  }
  g.lineJoin='round';g.lineCap='round';
  trace();
  for(const [w,c] of [[69,'#1c102556'],[63,'#533f42'],[58,'#b49980'],[51,'#796256']]){
    g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function road(x,y){
    return level.path.slice(1).some((b,i)=>{
      const a=level.path[i];
      const dx=Math.max(Math.min(a.x,b.x)-x,x-Math.max(a.x,b.x),0);
      const dy=Math.max(Math.min(a.y,b.y)-y,y-Math.max(a.y,b.y),0);
      return dx*dx+dy*dy<21*21;
    });
  }
  for(let y=81;y<425;y+=12){
    for(let x=-15;x<960;){
      const w=15+Math.floor(roll()*13);
      if(road(x+w/2,y+5)){
        g.fillStyle=colors[Math.floor(roll()*colors.length)];
        g.fillRect(x+1,y+1,w-1,11);
        g.fillStyle='#ffdeab50';g.fillRect(x+2,y+1,w-4,2);
        g.fillStyle='#5e454729';g.fillRect(x+1,y+10,w-2,2);
        if(roll()<.18)g.fillRect(x+3,y+4,4,2);
      }
      x+=w;
    }
  }
  for(let i=0;i<680;i++){
    const d=roll()*level.end.d,p=Grobber.position(level.path,d);
    const x=p.x+(roll()-.5)*95,y=p.y+(roll()-.5)*95;
    if(road(x,y)&&roll()>.1)continue;
    g.fillStyle=['#a6552c','#cd783b','#fca339','#a43719','#c5944e'][i%5];
    g.fillRect(x|0,y|0,5,3);
    if(i%3)g.fillRect((x|0)+1,(y|0)-2,2,6);
  }
  return bg;
}

function renderBoard(g,level,fx,focus,selection,chosen,t,anita,shake){
  const {towers,position,reach}=Grobber;
  const bg=level.background??=terrain(level);
  if(bg)g.drawImage(bg,0,0);
  g.save();
  g.scale(1.5,1.5);
  if(shake>0)g.translate(Math.round(2*Math.sin(91*t)),Math.round(2*Math.cos(88*t)));
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w,h)};
  const sprite=(...a)=>paintSprite(g,...a);
  function circle(x,y,r,fill,edge,width=2){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);
    if(fill){g.fillStyle=fill;g.fill()}
    if(edge){g.lineWidth=width;g.strokeStyle=edge;g.stroke()}
  }
  function glow(x,y,r,color){
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,'#ff760000');
    box(x-r,y-r,2*r,2*r,light);
  }
  function shadow(x,y,w){
    g.fillStyle='#100c1e80';g.beginPath();g.ellipse(x,y,w,w*.31,0,0,Math.PI*2);g.fill();
  }
  function text(str,x,y,fill,size=20){
    g.font=size+'px Piksel,monospace';g.textAlign='center';g.textBaseline='middle';
    g.lineWidth=4;g.lineJoin='round';g.strokeStyle='#160d20';g.strokeText(str,x,y);
    g.fillStyle=fill;g.fillText(str,x,y);
  }
  const id=selection??focus,preview=level.sites[id];
  if(preview){
    const r=preview.id===null?towers[chosen].range:reach(preview);
    g.setLineDash([6,5]);
    circle(preview.x,preview.y,r,'#fff78a1c','#ffdf77dc');
    g.setLineDash([]);
  }
  if(level.status==='ready'){
    for(let d=(t*65)%154;d<level.end.d-78;d+=154){
      const p=position(level.path,d),q=position(level.path,d+1);
      g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(q.y-p.y,q.x-p.x));
      for(let j=0;j<4;j++)box(j*3-5,-10+j*3,5,20-6*j,'#ffedb181');
      g.restore();
    }
  }
  for(const [i,s] of level.sites.entries()){
    const {x,y}=s;shadow(x,y+21,32);
    if(i===id)glow(x,y,51,'#ffde6fbb');
    if(s.id===null){
      sprite(14,x,y-5,66);
      if(focus===i&&selection===null){
        g.globalAlpha=.87;sprite(8+chosen,x,y-14,57);g.globalAlpha=1;
      }else{
        const ay=y+13;
        box(x-11,ay-11,22,22,'#1c1424');box(x-9,ay-9,18,18,'#704631');
        box(x-7,ay-2,14,4,'#ffe885');box(x-2,ay-7,4,14,'#ffe885');
      }
    }else{
      box(x-27,y+6,54,18,'#312036');box(x-25,y+6,50,15,'#796177');box(x-25,y+5,50,9,'#c7af9c');
      if([0,2].includes(s.id))glow(x,y-10,46+Math.sin(7*t+i)*3,'#ff961a99');
      sprite(8+s.id,x,y-14,56+(s.rank-1)*6);
      for(let j=0;j<s.rank;j++){
        const xx=x+10*j-5*(s.rank-1);
        box(xx-4,y+14,9,9,'#2c1631');box(xx-2,y+16,5,5,'#ffcb42');
      }
    }
  }
  const {x,y}=level.end;
  shadow(x+24,y+17,48);
  glow(x+21,y,78,'#ffc34766');
  sprite(15,x+26,y-28,109);
  shadow(x-18,y+28,28);
  sprite(level.status==='won'?5:level.status==='lost'?6:4,x-18-anita*22,y-9+Math.round(Math.sin(3*t)*1.6)-anita*12,86);
  for(const e of level.enemies){
    const size=[58,64,54,85][e.id];
    const bob=e.stop>0?0:Math.abs(Math.sin(e.d*.104))*4;
    const px=e.x,py=e.y-8-bob;
    shadow(px,e.y+15,size*.36);
    if(e.slow>0)circle(px,e.y+8,18,'#ffd95745','#ffce46aa');
    sprite(e.id,px,py,size,e.flash>0);
    const bar=py-size*.54;
    box(px-size*.37,bar,size*.74,7,'#1f1426');
    box(px-size*.37+1.5,bar+1.5,(size*.74-3)*e.hp/e.max,4,e.stop>0?'#99e4ff':e.hp>e.max*.33?'#92df67':'#ff6549');
    if(e.stop>0)text('+',px,bar-9,'#cfedff');
  }
  for(const v of fx){
    const f=v.age/v.life;
    g.globalAlpha=Math.min(1,(1-f)*2);
    if(v.type==='shot'){
      const u=Math.min(1,f*1.6);
      for(let k=4;k>=0;k--){
        const a=Math.max(0,u-k*.06);
        const px=v.x+(v.tx-v.x)*a,py=v.y+(v.ty-v.y)*a-Math.sin(a*Math.PI)*18;
        box(px-4+k/2,py-4+k/2,9-k,9-k,v.color);
        if(!k)box(px-2,py-2,5,5,'#fff6ca');
      }
      if(v.radius && f>.48)circle(v.tx,v.ty,v.radius*(f-.48)*2,v.color+'30',v.color,3);
    }else if(v.type==='star'){
      const x=v.x+v.vx*f,y=v.y+v.vy*f+38*f*f;
      box(x,y,5,5,v.color);
    }else if(v.type==='wave'){
      circle(v.x,v.y,55+1050*f,'#ffb32d1d','#ffef988f',9);
    }else text(v.text,v.x,v.y-42*f,v.color,22);
    g.globalAlpha=1;
  }
  g.restore();
}
