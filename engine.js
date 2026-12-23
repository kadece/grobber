// Odległości mierzymy w jednostkach planszy, czas w sekundach.
'use strict';
const Grobber = (() => {
  const towers = [
    {name:'Znicz', cost:50, range:153, power:15, delay:.58, color:'#ffb33a', text:'Strzela iskrami do jednej babci.'},
    {name:'Chryzantema', cost:60, range:132, power:8, delay:1.04, color:'#ffeb76', text:'Pyłek spowalnia grupę o 43% na 2 sekundy.'},
    {name:'Znicz XXL', cost:100, range:163, power:36, delay:1.55, color:'#ff6343', text:'Wybuch razi całą grupę w pobliżu celu.'},
    {name:'Kaktus', cost:75, range:122, power:10, delay:.64, color:'#72ffce', text:'Wypuszcza kolce we wszystkie babcie w zasięgu.'},
    {name:'Tuja bojowa', cost:95, range:188, power:10, delay:.21, color:'#98ff8f', text:'Błyskawicznie strzela igłami na duży dystans.'},
    {name:'Wieniec zagłady', cost:125, range:160, power:29, delay:1.65, color:'#ff98df', text:'Razem zadaje obrażenia i zatrzymuje grupę na pół sekundy.'}
  ];
  const foes = [
    {name:'Babcia z torebką',speed:52,hp:1,reward:6,loss:1},
    {name:'Babcia z balkonikiem',speed:34,hp:2.05,reward:10,loss:2},
    {name:'Sprinterka',speed:93,hp:.73,reward:5,loss:1},
    {name:'Królowa Cmentarza',speed:36,hp:9,reward:36,loss:5}
  ];
  // 0 – torebka, 1 – balkonik, 2 – sprinterka, 3 – królowa.
  const maps = [
    {name:'Wszystkich Świętych', cash:160,hp:71, boost:23, interval:1.35,
      way:[[-36,192],[231,192],[231,374],[485,374],[485,152],[709,152],[709,336],[859,336]],
      sites:[[100,122],[131,261],[301,146],[310,273],[163,363],[393,306],[557,381],[554,232],[624,104],[638,320],[790,176],[764,408]],
      waves:['0000000','002000200','10002000020','02001100220010']},
    {name:'Zaduszki',cash:205,hp:116,boost:29,interval:1.14,
      way:[[-36,356],[184,356],[184,154],[402,154],[402,346],[639,346],[639,166],[857,166]],
      sites:[[94,282],[110,160],[253,225],[308,102],[258,381],[330,306],[477,151],[479,266],[552,411],[566,191],[712,285],[758,100],[838,289]],
      waves:['000200020','00210000200','220010012200','00122010220001','1012200102212010']},
    {name:'Cmentarne oblężenie',cash:235,hp:158,boost:30,interval:1.02,
      way:[[-36,157],[185,157],[185,362],[392,362],[392,153],[607,153],[607,365],[857,365]],
      sites:[[106,234],[261,163],[257,282],[111,365],[313,420],[326,209],[465,294],[489,109],[537,220],[539,376],[682,137],[687,285],[788,209],[742,426]],
      waves:['0200002000','00011020200','2000221000122','012102021012210','02112100022100221','1022010213010220122']}
  ];
  function pathData(way) {
    const path = [{x:way[0][0],y:way[0][1],d:0}];
    for(const [x,y] of way.slice(1)){
      const p=path.at(-1);
      path.push({x,y,d:p.d+Math.hypot(x-p.x,y-p.y)});
    }
    return path;
  }
  function position(path,d) {
    for(let i=1;i<path.length;i++){
      const a=path[i-1], b=path[i];
      if(d<=b.d){
        const f=(d-a.d)/(b.d-a.d);
        return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
      }
    }
    return path.at(-1);
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const reach=t=>towers[t.id].range+10*(t.rank-1);
  const upgradePrice=t=>Math.round(towers[t.id].cost*(t.rank===1?.8:1.2));
  const refund=t=>Math.floor(t.spent*.75);
  class Level {
    constructor(index,emit=()=>{}){
      this.index=index;
      this.map=maps[index];
      this.path=pathData(this.map.way);
      this.end=this.path.at(-1);
      this.sites=this.map.sites.map(([x,y])=>({x,y,id:null}));
      this.cash=this.map.cash;
      this.emit=emit;
      this.life=5;
      this.wave=0;
      this.time=0;
      this.status='ready';
      this.enemies=[];
      this.kills=0;
      this.power=false;
      this.unlocked=2*(index+1);
    }
    build(i,id){
      if(!['active','ready'].includes(this.status))return false;
      const t=this.sites[i], b=towers[id];
      if(!b||id>=this.unlocked||!t||t.id!==null||this.cash<b.cost)return false;
      this.cash-=b.cost;
      Object.assign(t,{id,rank:1,spent:b.cost,cool:0});
      this.emit('build',t);
      return true;
    }
    upgrade(i){
      const t=this.sites[i];
      if(!t||t.id===null||t.rank>=3||this.cash<upgradePrice(t)||!['active','ready'].includes(this.status))return false;
      const price=upgradePrice(t);
      this.cash-=price;t.spent+=price;t.rank++;
      this.emit('build',t);
      return true;
    }
    sell(i){
      const t=this.sites[i];
      if(!t||t.id===null||!['active','ready'].includes(this.status))return false;
      this.cash+=refund(t); t.id=null;
      this.emit('sell',t);
      return true;
    }
    start(){
      if(this.status!=='ready')return;
      this.queue=Array.from(this.map.waves[this.wave++],Number);
      this.status='active';this.power=true;this.spawnIn=.25;
      this.emit('start');
    }
    repel(){
      if(this.status!=='active'||!this.power||!this.enemies.length)return false;
      this.power=false;
      for(const e of this.enemies){
        e.d=Math.max(0,e.d-(e.id===3?70:135));
        Object.assign(e,position(this.path,e.d));e.stop=1.15;
      }
      this.emit('repel');
      return true;
    }
    attack(t){
      const b=towers[t.id],r=reach(t);
      const near=this.enemies.filter(e=>e.hp>0 && distance(t,e)<=r);
      if(!near.length)return;
      const first=near.reduce((a,e)=>e.d>a.d?e:a);
      const radius=[0,68,85,0,0,94][t.id];
      const targets=t.id===3?near:radius?this.enemies.filter(e=>e.hp>0&&distance(e,first)<=radius):[first];
      t.cool+=b.delay;
      for(const e of targets){
        e.hp-=b.power*[1,1.67,2.7][t.rank-1];
        e.flash=.095;
        if(t.id===1)e.slow=2;
        if(t.id===5)e.stop=Math.max(e.stop,e.id===3?.24:.5);
      }
      this.emit('fire',t, t.id===3?targets:[first],radius);
    }
    step(dt){
      if(this.status!=='active')return;
      this.time+=dt;
      this.spawnIn-=dt;
      if(this.queue.length&&this.spawnIn<=0){
        const id=this.queue.shift(),f=foes[id];
        const max=(this.map.hp+this.map.boost*(this.wave-1))*f.hp;
        this.enemies.push({...position(this.path,0),d:0,id,hp:max,max,flash:0,slow:0,stop:0});
        this.spawnIn+=this.map.interval*(1-.033*(this.wave-1));
        if(id===3)this.emit('boss');
      }
      for(const e of this.enemies){
        e.flash-=dt;e.stop-=dt;e.slow-=dt;
        if(e.stop<=0)e.d+=dt*foes[e.id].speed*(1+this.index*.08)*(e.slow>0?.57:1);
        Object.assign(e,position(this.path,e.d));
        if(e.d>=this.end.d){
          this.life=Math.max(0,this.life-foes[e.id].loss);
          this.emit('leak',e);
          if(!this.life){this.status='lost';this.emit('lost');return;}
        }
      }
      this.enemies=this.enemies.filter(e=>e.d<this.end.d);
      for(const t of this.sites){
        if(t.id===null)continue;
        t.cool=Math.max(-dt,t.cool-dt);
        if(t.cool<=0)this.attack(t);
      }
      this.enemies=this.enemies.filter(e=>{
        if(e.hp>0)return true;
        this.cash+=foes[e.id].reward;this.kills++;this.emit('coin',e);
        return false;
      });
      if(!this.queue.length&&!this.enemies.length){
        this.power=false;
        if(this.wave===this.map.waves.length)this.status='won';
        else{this.status='ready';this.cash+=28+this.index*5;}
        this.emit(this.status);
      }
    }
  }
  return {Level,towers,foes,maps,position,distance,reach,upgradePrice,refund};
})();
if(typeof module!=='undefined')module.exports=Grobber;
