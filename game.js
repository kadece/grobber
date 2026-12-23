'use strict';
(()=>{
const $=id=>document.getElementById(id);
const {Level,towers,maps,reach,refund,upgradePrice}=Grobber;
const board=$('board').getContext('2d'),embers=$('embers').getContext('2d');
const gfx={
  play:'M3 1h2v1h2v2h3v2h3v1h2v2h-2v1h-3v2H7v2H5v1H3z',
  book:'M1 3h4V2H0v11h5v1h2v1h2v-1h2v-1h5V2h-5v1h4v8h-5v1H9V5h2V3H9v1H7V3H5v2h2v7H6v-1H1Z',
  pause:'M3 2h4v12H3zM10 2h4v12h-4z',
  full:'M1 1h6v2H3v4H1zM9 1h6v6h-2V3H9zM1 9h2v4h4v2H1zM13 9h2v6H9v-2h4z',
  sound:'M0 6h3V5h1V4h1V3h2V2h1v12H7v-1H5v-1H4v-1H3v-1H0ZM10 5h1v1h1v4h-1v1h-1ZM12 2h1v1h1v2h1v6h-1v2h-1v1h-1v-3h1V5h-1Z',
  mute:'M0 6h3V5h1V4h1V3h2V2h1v12H7v-1H5v-1H4v-1H3v-1H0ZM10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2Z',
};
function icon(id){
  const inner=id==='coin'?'<path fill="#d77620" d="M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2Z"/><path fill="#ffdb48" d="M5 1h6v1h2v2h1v7h-2v2H4v-2H2V4h1V2h2Z"/><path fill="#fff5b4" d="M5 2h6v1H5v2H3V3h2z"/><path fill="#e98c22" d="M7 4h3v7H7z"/>':
  id==='heart'?'<path fill="#ae2e50" d="M2 2h4v1h1v1h2V3h1V2h4v2h2v6h-2v1h-1v1h-2v2H9v1H7v-1H5v-2H3v-1H2v-1H0V4h2z"/><path fill="#ff565d" d="M2 2h4v1h1v1h2V3h1V2h4v2h1v4h-2v2h-2v1H9v2H7v-2H5v-1H3V8H1V4h1Z"/><path fill="#ffdb9a" d="M3 4h3v1H4v2H3z"/>':
  '<path fill="currentColor" d="'+gfx[id]+'"/>';
  return '<svg aria-hidden="true" viewBox="0 0 16 16">'+inner+'</svg>';
}
const sprite=n=>'<span aria-hidden="true" class="sprite" style="background-position:'+n%4*100/3+'% '+Math.floor(n/4)*100/3+'%"></span>';
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
function read(key,fallback){try{return localStorage.getItem('grobber-'+key)??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem('grobber-'+key,value)}catch{}}
let unlocked=Math.min(3,Math.max(1,Number(read('levels',1))||1));
let game=null,speed=1,choice=0,hover=null,selected=null,fx=[],shake=0,push=0,toast=0,last=0,clock=0,acc=0;
let audio, audible=read('sound','on')==='on',lastShot=0;
const modal=$('dialog');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function tone(freq,duration=.09,volume=.05,kind='square',when=0,end=freq){
  if(!audible||!audio)return;
  const osc=audio.createOscillator(),v=audio.createGain(),now=audio.currentTime+when;
  osc.type=kind;osc.frequency.setValueAtTime(freq,now);
  osc.frequency.exponentialRampToValueAtTime(end,now+duration);
  v.gain.setValueAtTime(volume,now);v.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(v).connect(audio.destination);osc.start(now);osc.stop(now+duration);
}
function notes(...list){list.forEach((v,i)=>tone(v,.23,.048,'triangle',i*.102))}
function unlockAudio(){
  if(!window.AudioContext||!audible)return;
  try {audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}
}
document.addEventListener('click',e=>{
  if(!e.target.closest('button'))return;
  unlockAudio();if(!game||!e.target.closest('.spot'))tone(530,.066,.025);
},true);
function soundUI(){
  $('sound').innerHTML=icon(audible?'sound':'mute');
  $('sound').setAttribute('aria-pressed',String(audible));
  $('sound').title=audible?'Wycisz dźwięk':'Włącz dźwięk';
}
function toggleSound(){audible=!audible;write('sound',audible?'on':'off');unlockAudio();soundUI();if(audible)notes(440,660)}
$('sound').onclick=toggleSound;
soundUI();
$('full').innerHTML=icon('full');
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}
};
document.addEventListener('fullscreenchange',()=>{$('full').title=document.fullscreenElement?'Wyjdź z pełnego ekranu':'Pełny ekran'});
function dialog(title,graphic,explain,options,back){
  $('message').innerHTML=graphic!=null?sprite(graphic):'';
  $('heading').textContent=title;
  $('explain').innerHTML=explain;
  $('decide').replaceChildren();
  options.forEach(([label,action],i)=>{
    const b=document.createElement('button');b.textContent=label;
    b.className='pixel '+(i===0?'gold':'dark');
    b.onclick=()=>{modal.close();last=0;action?.()};
    $('decide').append(b);
  });
  modal.oncancel=e=>{e.preventDefault();if(back){modal.close();last=0;back()}};
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;last=0;
}
const line=(id,desc)=>'<div class="line">'+sprite(id)+'<div>'+desc+'</div></div>';
function help(inGame=false){
  const back=()=>{if(inGame)pause()};
  dialog('Jak grać?',null,
    line(14,'Wybierz obronę na dole i dotknij <b>nagrobka z plusem</b>. Zacznij od dwóch zniczy i chryzantemy na zakręcie.')+
    line(8,'Kliknij <b>Start fali</b>. Za każdą zawróconą babcię dostaniesz monety. Kliknij budowlę, by ją ulepszyć lub sprzedać.')+
    line(4,'Raz na falę użyj <b>Odepchnij!</b> Anita cofnie wszystkie babcie. Poczekaj, aż podejdą bliżej.')+
    line(3,'Masz <b>5 serc</b>. Babcia z balkonikiem zabiera 2, Królowa aż 5. Broń grobu przez trzy poziomy!'),
    [['Rozumiem',back]],back);
}
$('help').onclick=()=>help();
function menu(){
  game=null;modal.close();$('home').hidden=false;$('game').hidden=true;
  document.body.classList.remove('playing');$('play').focus({preventScroll:true});last=0;
}
$('play').onclick=()=>{
  if(unlocked===1)return loadLevel(0);
  dialog('Wybierz poziom',null,'',[
    ...maps.slice(0,unlocked).map((m,i)=>[(i+1)+'. '+m.name,()=>loadLevel(i)]),['Wróć',null]
  ],()=>{});
};
function pause(){
  if(!game||['won','lost'].includes(game.status))return;
  dialog('Pauza',null,'<p>Muzyka · <b>'+Chip.songs[game.index].title+'</b></p>',[
    ['Wznów grę',()=>{}],['Jak grać?',()=>help(true)],
    [audible?'Wycisz dźwięk':'Włącz dźwięk',()=>{toggleSound();pause()}],
    [musicOn&&audible?'Wyłącz muzykę':'Włącz muzykę',()=>{if(!audible)musicOn=false;toggleMusic();pause()}],
    ['Od nowa',()=>confirmLeave(()=>loadLevel(game.index))],['Menu główne',()=>confirmLeave(menu)]
  ],()=>{});
}
function confirmLeave(action){
  dialog('Przerwać obronę?',null,'Postęp na tej planszy przepadnie. Odblokowane poziomy zostaną.',[['Wróć do pauzy',pause],['Tak, przerwij',action]],pause);
}
$('pause').onclick=pause;
$('speed').onclick=()=>{speed=speed===1?2:1;$('speed').textContent=speed+'×'};
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden&&game?.status==='active'&&!modal.open)pause()});
function finish(win){
  const n=game.index+1,done=n===3;
  const result='<p>Powstrzymane babcie <b>'+game.kills+'</b> · Serca <b>'+game.life+'/5</b></p>';
  if(win&&n<3){
    unlocked=Math.max(unlocked,n+1);write('levels',unlocked);
    dialog('Grób obroniony!',5,result+'<p>Na kolejnym poziomie Anita dostanie dwie nowe budowle.</p>'+
      [n*2,n*2+1].map(id=>line(8+id,'<b>'+towers[id].name+'</b><br>'+towers[id].text)).join(''),
      [['Dalej',()=>loadLevel(n)],['Menu główne',menu]]);
  }else if(win&&done){
    dialog('Anita zwycięża!',5,'<p>Królowa zawróciła, znicze płoną. Na cmentarzu znowu święty spokój!</p>'+result,
      [['Zagraj od początku',()=>loadLevel(0)],['Menu główne',menu]]);
  }else{
    dialog('Babcie przy grobie!',6,'<p>Spróbuj ustawić znicze przy zakrętach. Gdy babcie podejdą za blisko, użyj mocy Anity.</p>'+result,
      [['Spróbuj ponownie',()=>loadLevel(n-1)],['Menu główne',menu]]);
  }
}

// Szybkość symulacji nie zmienia tempa utworu.
const tracks=[];
let music=null, musicOn=read('music','on')==='on',offset=0;
function quiet(reset=false){
  if(music){
    const {node,volume,started}=music;
    offset=(offset+audio.currentTime-started)%node.buffer.duration;
    volume.gain.setTargetAtTime(0,audio.currentTime,.015);
    node.stop(audio.currentTime+.08);
    music=null;
  }
  if(reset)offset=0;
}
function soundtrack(){
  if(!game||!audio||!audible||!musicOn||modal.open||document.hidden||['won','lost'].includes(game.status)){
    if(music)quiet();
    return;
  }
  if(music)return;
  const index=game.index;
  if(!tracks[index]){
    const pcm=Chip.render(index);
    const buf=audio.createBuffer(1,pcm.length,Chip.rate);
    buf.getChannelData(0).set(pcm);tracks[index]=buf;
  }
  const node=audio.createBufferSource(),volume=audio.createGain();
  volume.gain.value=0;volume.gain.setTargetAtTime(.32,audio.currentTime,.12);
  node.buffer=tracks[index];node.loop=true;node.connect(volume).connect(audio.destination);
  music={node,volume,started:audio.currentTime};node.start(0,offset);
}
function toggleMusic(){musicOn=!musicOn;write('music',musicOn?'on':'off');if(musicOn&&!audible)toggleSound()}
function notify(msg,time=2.2){
  $('notice').textContent=msg;$('notice').hidden=false;toast=time;
}
function sparks(x,y,color,n=8){
  if(reduced)return;
  for(let i=0;i<n;i++)fx.push({type:'star',x,y,vx:Math.random()*90-45,vy:-Math.random()*80,age:0,life:.45,color});
}
function event(kind,t,targets,radius){
  switch(kind){
    case 'fire':{
      const color=towers[t.id].color;
      for(const e of targets)fx.push({type:'shot',age:0,life:.23,color,radius,x:t.x,y:t.y-18,tx:e.x,ty:e.y-10});
      if(audio&&audio.currentTime-lastShot>.126){
        lastShot=audio.currentTime;tone([830,680,200,770,970,470][t.id],.11,.018,'triangle',0,150);
      }
      return;
    }
    case 'coin':
      sparks(t.x,t.y,'#ffb334');
      fx.push({x:t.x,y:t.y-25,type:'reward',text:'+'+Grobber.foes[t.id].reward,color:'#ffdb5b',age:0,life:.64});
      tone(1130,.115,.018,'sine',0,1570);break;
    case 'build':case 'sell':
      sparks(t.x,t.y,'#ffcf52',13);notes(392,523,659);$('notice').hidden=true;break;
    case 'repel':
      push=1;fx.push({type:'wave',age:0,life:.58,x:game.end.x,y:game.end.y});
      tone(120,.4,.055,'triangle',0,1020);notify('Wracać do bramy!',1.35);break;
    case 'leak':
      shake=.28;tone(220,.34,.06,'square',0,72);
      notify('Babcia przy grobie!  -'+Grobber.foes[t.id].loss,1.7);break;
    case 'start':
      notify('Fala '+game.wave+' / '+game.map.waves.length,1.25);notes(330,440);break;
    case 'ready':
      notify('Fala odparta!  +'+(28+game.index*5)+' monet');notes(440,554,660);break;
    case 'boss':
      notify('Nadchodzi Królowa Cmentarza!',2.6);notes(196,147,98);break;
    case 'won':case 'lost':
      quiet(true);
      if(kind==='won')notes(523,659,784,1046,784,1046);else notes(392,349,311,262);
      finish(kind==='won');break;
  }
  update();
}
function update(){
  $('cash').textContent=game.cash;
  $('wave').textContent='Fala '+game.wave+'/'+game.map.waves.length;
  $('lives').innerHTML=Array.from({length:5},(_,i)=>'<span class="'+(i>=game.life?'spent':'')+'">'+icon('heart')+'</span>').join('');
  $('lives').setAttribute('aria-label','Serca '+game.life+' z 5');
  for(const [id,b] of [...$('inventory').children].entries()){
    b.setAttribute('aria-pressed',String(choice===id&&selected===null));
    b.classList.toggle('poor',game.cash<towers[id].cost);
  }
  for(const [i,s] of game.sites.entries()){
    const b=$('spots').children[i];
    b.setAttribute('aria-label',s.id===null?'Wolny nagrobek '+(i+1):towers[s.id].name+' stopnia '+s.rank+', nagrobek '+(i+1));
  }
  const s=game.sites[selected],d=towers[s?s.id:choice];
  $('manage').hidden=!s;
  if(s){
    $('what').textContent=d.name+' '+['','I','II','III'][s.rank];
    $('up').textContent=s.rank===3?'Maks.':'Ulepsz '+upgradePrice(s);
    $('up').disabled=s.rank===3||game.cash<upgradePrice(s);
    $('sell').textContent='Sprzedaj +'+refund(s);
  }
  $('tip').innerHTML='<b>'+d.name+'</b> · '+d.text+(s?' Zasięg '+reach(s)+'.':'');
  if(game.status==='ready'){
    $('action').innerHTML=icon('play')+(game.wave?'Następna fala':'Start fali');
    $('action').disabled=false;
  }else{
    $('action').innerHTML=sprite(7)+(game.power?'Odepchnij!':'Moc zużyta');
    $('action').disabled=!game.power;
  }
}
function select(id){
  selected=null;hover=null;choice=id;
  $('notice').hidden=true;update();
}
function use(i){
  if(modal.open)return;
  const s=game.sites[i];
  if(s.id!==null){selected=i===selected?null:i;update();return}
  selected=null;
  if(!game.build(i,choice))notify('Brakuje '+(towers[choice].cost-game.cash)+' monet');
  update();
}
$('board').onclick=()=>{selected=null;hover=null;update()};
$('up').onclick=()=>game.upgrade(selected);
$('sell').onclick=()=>{const i=selected;selected=null;game.sell(i)};
$('close').onclick=()=>{selected=null;hover=null;update()};
function loadLevel(index){
  quiet(true);game=new Level(index,event);
  $('game').hidden=false;$('home').hidden=true;document.body.classList.add('playing');
  speed=1;last=0;acc=0;choice=0;selected=null;hover=null;fx=[];push=0;shake=0;
  $('level').textContent='POZIOM '+(index+1)+' / 3';$('stage').textContent=game.map.name;
  $('speed').textContent='1×';$('inventory').replaceChildren();$('spots').replaceChildren();
  towers.forEach((d,id)=>{
    const b=document.createElement('button'),locked=id>=game.unlocked;
    b.className='card'+(locked?' locked':'');
    const req=Math.floor(id/2)+1;
    b.title=d.name+' · '+d.text;
    b.disabled=locked;
    b.innerHTML=sprite(8+id)+'<span>'+d.name+'</span>'+(locked?
      '<span>Poziom '+req+'</span>':'<span class="money">'+icon('coin')+d.cost+'</span>');
    b.onclick=()=>select(id);$('inventory').append(b);
  });
  game.sites.forEach((s,i)=>{
    const b=document.createElement('button');b.className='spot';
    b.style.left=s.x/9.6+'%';b.style.top=s.y/5+'%';
    b.onclick=()=>use(i);
    b.onpointerenter=e=>{if(e.pointerType==='mouse')hover=i};
    b.onpointerleave=b.onblur=()=>hover=null;
    b.onfocus=()=>{if(b.matches(':focus-visible'))hover=i};
    $('spots').append(b);
  });
  notify(index===0?'Postaw obronę na nagrobkach z plusem.':'Nowość! '+towers[index*2].name+' i '+towers[index*2+1].name,4.2);
  update();notes(330,440,523);
}
$('action').onclick=()=>{
  if(game.status==='active'){
    if(!game.repel())notify('Poczekaj na pierwszą babcię!',1.3);
  }else if(!game.sites.some(t=>t.id!==null)){
    notify('Najpierw postaw znicz lub roślinkę!');
  }else{selected=null;last=0;game.start()}
};
document.addEventListener('keydown',e=>{
  if(e.repeat||modal.open)return;
  if(e.key.toLowerCase()==='m')toggleSound();
  if(!game)return;
  if(e.key==='Escape'){
    if(selected!==null){selected=null;update()}else pause();
  }
  if(/^[1-6]$/.test(e.key)&&Number(e.key)<=game.unlocked)select(Number(e.key)-1);
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();$('action').click()}
});
function animateHome(){
  const cvs=embers.canvas,w=Math.round(innerWidth/3),h=Math.round(innerHeight/3);
  if(cvs.width!==w||cvs.height!==h){cvs.width=w;cvs.height=h}
  embers.clearRect(0,0,w,h);
  for(let i=1;i<=38;i++){
    const u=(clock*(.045+.006*(i%9))+i*.618)%1;
    const x=Math.floor(w*((i*.3951)%1)+6*Math.sin(i+u*6)),y=Math.floor(h*(1-u*.86));
    embers.globalAlpha=(.46+.33*Math.sin(clock*3+i))*Math.sin(u*Math.PI);
    embers.fillStyle=i%3?'#ff8b38':'#ffce65';embers.fillRect(x,y,1+i%2,1);
  }
  embers.globalAlpha=1;
}
function frame(ms){
  // Zachowaj rytm fali przy wolniejszym odświeżaniu, bez nadrabiania pauzy.
  const dt=last&&!document.hidden?Math.min(1,(ms-last)/1000):0;
  last=ms;soundtrack();
  if(!modal.open){
    clock+=dt;
    if(!game){if(!reduced)animateHome()}
    else{
      acc+=dt*speed;
      while(acc>=1/60&&!modal.open){
        game.step(1/60);acc-=1/60;
        for(const v of fx)v.age+=1/60;
        fx=fx.filter(v=>v.age<v.life);
      }
      shake=Math.max(0,shake-dt);push=Math.max(0,push-dt*2.7);
      if((toast-=dt)<=0)$('notice').hidden=true;
      renderBoard(board,game,fx,hover,selected,choice,reduced?0:clock,reduced?0:push,reduced?0:shake);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
