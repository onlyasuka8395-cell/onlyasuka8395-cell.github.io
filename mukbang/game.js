'use strict';
/* 냠냠 먹방 - 4살용 시험판. 글자 없음, 실패 없음, 광고/추적/외부 연결 없음 */
(()=>{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const stage=$('#stage'), wait=ms=>new Promise(r=>setTimeout(r,ms));
const R=(a,b)=>a+Math.random()*(b-a);
const ease={out:t=>1-Math.pow(1-t,3),inOut:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,in:t=>t*t,
  back:t=>{const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);}};
function anim(dur,fn,ez=ease.out){return new Promise(res=>{const t0=performance.now();
  (function f(now){let t=Math.min(1,(now-t0)/dur); fn(ez(t),t); if(t<1)requestAnimationFrame(f); else res();})(t0);});}

/* ---------- 음식 목록 (기획서 순서) ---------- */
const KINDCOL={한식:'#ffd6cc',양식:'#ffe3b8',간식:'#fff1a8',디저트:'#ffd0e8',과일:'#d4f0b8',채소:'#bfebd3',음료:'#cfe6ff'};
const F=(id,kind,snd,extra={})=>Object.assign({id,kind,snd,plate:false,emo:'yum'},extra);
const FOODS=[
 F('kimbap','한식','chewy',{plate:true}),F('tteokbokki','한식','slurp',{react:'spicy',emo:'spicy',colorTag:'red'}),F('fried_chicken','한식','crisp',{plate:true}),
 F('bibimbap','한식','chewy'),F('ramen','한식','slurp'),
 F('pizza','양식','chewy',{plate:true}),F('hamburger','양식','soft',{plate:true}),F('spaghetti','양식','slurp'),F('hotdog','양식','soft',{plate:true}),
 F('french_fries','간식','crisp'),F('popcorn','간식','crisp'),F('snack_cookies','간식','crisp',{plate:true,emo:'sweet'}),
 F('ice_cream','디저트','melt',{react:'cold',emo:'cold'}),F('strawberry_cake','디저트','soft',{plate:true,emo:'sweet',colorTag:'red'}),F('donut','디저트','soft',{plate:true,emo:'sweet'}),
 F('macaron','디저트','crisp',{plate:true,emo:'sweet'}),F('pudding','디저트','melt',{emo:'sweet'}),
 F('watermelon','과일','crunch',{plate:true,emo:'sweet',colorTag:'red'}),F('banana','과일','melt',{plate:true,emo:'sweet'}),F('strawberry','과일','crunch',{plate:true,emo:'sweet',colorTag:'red'}),
 F('orange','과일','juicy',{plate:true,emo:'sour'}),F('grapes','과일','tok',{plate:true,emo:'sweet'}),
 F('carrot','채소','crunch',{plate:true}),F('broccoli','채소','crunch',{plate:true}),F('tomato','채소','juicy',{plate:true,emo:'sour',colorTag:'red'}),F('cucumber','채소','crunch',{plate:true}),
 F('milk','음료','gulp'),F('orange_juice','음료','gulp',{emo:'sour'}),F('strawberry_milk','음료','gulp',{emo:'sweet',colorTag:'red'}),F('choco_milk','음료','gulp',{emo:'sweet'})];
const FOOD=Object.fromEntries(FOODS.map(f=>[f.id,f]));
const FRAMES=['base','open','chew1','chew2','yummy','full','spicy','cold'];
const MOUTH={saeromi:[360.7,492.9],daumi:[359.8,489.9]};
const TABLE_TOP={235:588,300:577,1300:577,1365:588};
const MAXFOOD=9, STARS=5, FOODBOX=150;
/* 식탁 위 자리: 뒷줄 5, 앞줄 4 (중앙부터 채움) */
const SLOTS=[[330,722],[565,722],[800,722],[1035,722],[1270,722],[440,852],[680,852],[920,852],[1160,852]];
const SLOT_ORDER=[2,5,3,6,1,7,4,8,0];
const LAYOUT={
  start:{saeromi:{cx:300,s:.78,b:652},daumi:{cx:1300,s:.78,b:652}},
  pick:{saeromi:{cx:400,s:.90,b:705},daumi:{cx:1200,s:.90,b:705}},
  setup:{solo:{cx:430,s:.80,b:668}},
  feed:{solo:{cx:800,s:.86,b:688}}
};
let chosen=null; // 'saeromi' | 'daumi'
const FAV={saeromi:['strawberry_cake','donut','strawberry','macaron'],
           daumi:['hamburger','pizza','fried_chicken','hotdog']};
const RED=new Set(['tteokbokki','strawberry','tomato','strawberry_cake','strawberry_milk','watermelon','apple','cherry']);
/* 스테이지: 글자 없이 그림+칸. 실패·타이머 없음. */
const STAGES=[
  {unlock:['banana','milk','strawberry','donut','hamburger','watermelon','orange_juice','carrot'], goal:{type:'any',n:3}},
  {unlock:['orange','grapes','ice_cream','hotdog','kimbap','snack_cookies'], goal:{type:'list',ids:['banana','milk','strawberry']}},
  {unlock:['tomato','strawberry_cake','strawberry_milk','tteokbokki','pizza'], goal:{type:'color',n:3,tag:'red'}},
  {unlock:['fried_chicken','popcorn','french_fries','pudding','cucumber','macaron'], goal:{type:'any',n:5}},
  {unlock:['choco_milk','bibimbap','ramen'], goal:{type:'fav',n:2}},
  {unlock:['spaghetti','broccoli','pizza'], goal:{type:'react',ids:['tteokbokki','ice_cream'],n:1}},
  {unlock:['tomato','cucumber','broccoli','carrot'], goal:{type:'kind',kind:'채소',n:3}},
  {unlock:['pizza','hamburger','donut','ice_cream','fried_chicken','pudding'], goal:{type:'any',n:5}}
];
const SAVEKEY='mukbang-save-v3';
let unlockedStage=0, stageStars=Array(STAGES.length).fill(0), stageIdx=0, goalFill=[], yumSinceVoice=99;
function loadSave(){
  try{const d=JSON.parse(localStorage.getItem(SAVEKEY)||'{}');
    if(d.chosen==='saeromi'||d.chosen==='daumi') chosen=d.chosen;
    if(typeof d.unlockedStage==='number') unlockedStage=Math.max(0,Math.min(STAGES.length-1,d.unlockedStage));
    if(Array.isArray(d.stageStars)) stageStars=STAGES.map((_,i)=>d.stageStars[i]|0);
  }catch(e){}
}
function saveSave(){
  try{localStorage.setItem(SAVEKEY,JSON.stringify({chosen,unlockedStage,stageStars}));}catch(e){}
}
function unlockedFoods(){
  const set=new Set();
  for(let i=0;i<=Math.max(unlockedStage,stageIdx);i++) (STAGES[i].unlock||[]).forEach(id=>set.add(id));
  return set;
}

/* ---------- 화면 크기 맞춤 (16:9 무대 1600×900 = 1920×1080과 같은 비율) ---------- */
const SW=1600, SH=900, MAX_CAMX=200; // 4:3까지는 높이 꽉 채움, 옆은 장식만 조금 잘리고 아이들·버튼은 안쪽으로 옮김
let K=1, CAMX=0, CAMY=0, VIEW={w:0,h:0,ox:0,oy:0}, layoutReady=false;
function cssPx(name){return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name))||0;}
function viewBox(){
  const vv=window.visualViewport;
  let w=vv&&vv.width?vv.width:window.innerWidth;
  let h=vv&&vv.height?vv.height:window.innerHeight;
  let ox=vv?vv.offsetLeft:0, oy=vv?vv.offsetTop:0;
  const sl=cssPx('--sal'), sr=cssPx('--sar'), st=cssPx('--sat'), sb=cssPx('--sab');
  w=Math.max(1,w-sl-sr); h=Math.max(1,h-st-sb); ox+=sl; oy+=st;
  return {w,h,ox,oy};
}
function applyHUD(){
  const p=CAMX;
  $('#snd').style.left=(SW-p-84-14)+'px';
  $('#go').style.left=(SW-p-140-15)+'px';
  $('#back').style.left=(p+20)+'px';
  if($('#swap')) $('#swap').style.left=(p+20)+'px';
  if($('#mapbtn')){ $('#mapbtn').style.left=(p+114)+'px'; $('#mapbtn').style.top='14px'; }
  if(!layoutReady) return;
  if($('#goal')){
    if(screen==='setup'){ $('#goal').style.left='150px'; $('#goal').style.width='560px'; }
    else { $('#goal').style.left='420px'; $('#goal').style.width='760px'; }
  }
  if(screen==='setup'||screen==='feed'){
    placeChars(screen,false);
    const pan=$('#panel');
    if(pan){ pan.style.left='800px'; pan.style.width='580px'; pan.style.top='30px'; pan.style.height='540px'; }
  } else if(screen==='pick'||screen==='start'||screen==='map'){
    if(screen==='pick') placeChars('pick',false);
    if(screen==='start') placeChars('start',false);
  }
}
function fit(){
  try{window.scrollTo(0,0);}catch(e){}
  const v=viewBox(); VIEW=v; const {w,h,ox,oy}=v;
  const portrait=h>w*1.02;
  const rot=$('#rotate'); if(rot) rot.style.display=portrait?'flex':'none';
  CAMX=0; CAMY=0;
  if(!portrait && w/h < SW/SH-0.001){
    const coverK=h/SH, cam=(SW-w/coverK)/2;
    if(cam<=MAX_CAMX){ K=coverK; CAMX=cam; }
    else { CAMX=MAX_CAMX; K=w/(SW-2*MAX_CAMX); }
  } else {
    K=Math.min(w/SW,h/SH);
  }
  if(!(K>0)) K=1;
  const tx=ox - CAMX*K + (w-(SW-2*CAMX)*K)/2;
  const ty=oy - CAMY*K + (h-SH*K)/2;
  stage.style.transform=`translate(${tx}px,${ty}px) scale(${K})`;
  applyHUD();
}
addEventListener('resize',fit);
addEventListener('orientationchange',()=>{fit(); setTimeout(fit,80); setTimeout(fit,300);});
addEventListener('pageshow',fit);
addEventListener('visibilitychange',()=>{if(!document.hidden)fit();});
if(window.visualViewport){
  visualViewport.addEventListener('resize',fit);
  visualViewport.addEventListener('scroll',fit);
}
fit();
function toStage(cx,cy){
  const r=stage.getBoundingClientRect();
  const rw=r.width||SW*K, rh=r.height||SH*K;
  return [(cx-r.left)/rw*SW,(cy-r.top)/rh*SH];
}
function tryFullscreen(){
  const el=document.documentElement;
  const fn=el.requestFullscreen||el.webkitRequestFullscreen||el.webkitRequestFullScreen||el.mozRequestFullScreen||el.msRequestFullscreen;
  if(fn){ try{const p=fn.call(el); if(p&&p.catch)p.catch(()=>{});}catch(e){} }
  try{ if(screen.orientation&&screen.orientation.lock) screen.orientation.lock('landscape').catch(()=>{}); }catch(e){}
  setTimeout(fit,80); setTimeout(fit,300);
}
['contextmenu','gesturestart','gesturechange','gestureend','dblclick','selectstart','dragstart'].forEach(e=>document.addEventListener(e,ev=>ev.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(!e.target.closest('#scroll'))e.preventDefault();},{passive:false});
document.addEventListener('touchstart',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
document.addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault();},{passive:false});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&& (e.key==='+'||e.key==='-'||e.key==='='||e.key==='0')) e.preventDefault();
},{passive:false});

/* ---------- 소리 ---------- */
let AC=null,master=null,sfx=null,muted=false;
function audioInit(){
  if(AC) {if(AC.state==='suspended')AC.resume(); return;}
  const C=window.AudioContext||window.webkitAudioContext; if(!C) return;
  AC=new C(); master=AC.createGain(); master.gain.value=muted?0:1.5;
  const comp=AC.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=4;
  master.connect(comp); comp.connect(AC.destination); sfx=makeSfx(AC,master);
}
const S=new Proxy({}, {get:(_,k)=>(...a)=>{ if(sfx&&sfx[k]) try{sfx[k](...a);}catch(e){} }});
addEventListener('pointerdown',audioInit,{capture:true});
$('#snd').addEventListener('pointerdown',e=>{e.stopPropagation();audioInit();muted=!muted; if(master)master.gain.value=muted?0:1.5; if(muted&&voiceNow){try{voiceNow.pause();}catch(err){}}
  $('#sw').style.display=muted?'none':''; $('#sx').style.display=muted?'':'none'; if(!muted)S.tap();});

/* ---------- 이미지 불러오기 ---------- */
const IMG={};
function load(src){return new Promise(r=>{const i=new Image(); i.onload=()=>{(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(()=>r(i));}; i.onerror=()=>r(i); i.src=src;});}
const cache={};
function getImg(src){return cache[src]||(cache[src]=load(src));}
const avgColor={};
function colorOf(img){
  const c=document.createElement('canvas'); c.width=c.height=24; const x=c.getContext('2d'); x.drawImage(img,0,0,24,24);
  const d=x.getImageData(0,0,24,24).data; let r=0,g=0,b=0,n=0;
  for(let i=0;i<d.length;i+=4) if(d[i+3]>200){r+=d[i];g+=d[i+1];b+=d[i+2];n++;}
  return n?`rgb(${r/n|0},${g/n|0},${b/n|0})`:'#ffb';
}

/* ---------- 캐릭터 ---------- */
const chars={};
function makeChar(key){
  const el=document.createElement('div'); el.className='ch'; $('#chars').appendChild(el);
  const imgs={}; FRAMES.forEach(f=>{const i=document.createElement('img'); i.src=`img/c/${key}_${f}.webp`; i.alt=''; el.appendChild(i); imgs[f]=i;});
  imgs.base.classList.add('on');
  const L=LAYOUT.start[key];
  const c={key,el,imgs,frame:'base',cx:L.cx,s:L.s,b:L.b,tcx:L.cx,ts:L.s,tb:L.b,q:0,qv:0,lean:0,tlean:0,shake:0,rot:0,rotv:0,
    busy:false,fed:0,full:false,happy:0,phase:Math.random()*6,hold:null,lock:false,x:0,y:0};
  chars[key]=c; return c;
}
function setFrame(c,f){ if(c.frame===f) return; c.imgs[c.frame].classList.remove('on'); c.imgs[f].classList.add('on'); c.frame=f; }
function mouth(c){ const [mx,my]=MOUTH[c.key]; return [c.cx+(mx-360)*c.s, c.b+(my-800)*c.s]; }
let lastT=performance.now();
function tick(now){
  const dt=Math.min(.05,(now-lastT)/1000); lastT=now;
  for(const k in chars){const c=chars[k];
    const a=1-Math.exp(-dt*7);
    c.cx+=(c.tcx-c.cx)*a; c.s+=(c.ts-c.s)*a; c.b+=(c.tb-c.b)*a; c.lean+=(c.tlean-c.lean)*(1-Math.exp(-dt*14));
    c.qv+=(-380*c.q-15*c.qv)*dt; c.q+=c.qv*dt;
    c.rotv+=(-300*c.rot-12*c.rotv)*dt; c.rot+=c.rotv*dt;
    c.shake*=Math.exp(-dt*3.2);
    const t=now/1000, breathe=Math.sin(t*2.1+c.phase)*.006;
    let hop=0; if(c.happy>0){hop=Math.abs(Math.sin(t*9+c.phase))*-22*c.happy;}
    const sx=c.s*(1+c.q*.7-c.lean*.02+breathe*.5), sy=c.s*(1-c.q*.9+c.lean*.035+breathe);
    const dx=Math.sin(t*46)*c.shake*9;
    c.x=c.cx-360+dx; c.y=c.b-800+hop*c.s;
    c.el.style.transform=`translate3d(${c.x}px,${c.y}px,0) rotate(${c.rot*.6+Math.sin(t*38)*c.shake*.01}rad) scale(${sx},${sy})`;
  }
  requestAnimationFrame(tick);
}
function squash(c,amt=1){c.qv+=2.3*amt; c.rotv+=(Math.random()<.5?-1:1)*.6*amt;}
function placeChars(mode,snap){
  if(mode==='start'||mode==='pick'){
    for(const k of ['saeromi','daumi']){
      const L=LAYOUT[mode][k],c=chars[k]; if(!c||!L) continue;
      c.el.style.display='block';
      c.tcx=L.cx;c.ts=L.s;c.tb=L.b; if(snap){c.cx=L.cx;c.s=L.s;c.b=L.b;}
    }
    return;
  }
  const L=LAYOUT[mode]&&LAYOUT[mode].solo;
  for(const k of ['saeromi','daumi']){
    const c=chars[k]; if(!c) continue;
    if(!chosen||k!==chosen){ c.el.style.display='none'; continue; }
    c.el.style.display='block';
    let cx=L.cx, sc=L.s, b=L.b;
    if(mode==='setup'){ const half=360*sc; cx=Math.max(L.cx, CAMX+half+28); cx=Math.min(cx, 720-half); }
    c.tcx=cx;c.ts=sc;c.tb=b; if(snap){c.cx=cx;c.s=sc;c.b=b;}
  }
}

/* ---------- 별(배부름 게이지) ---------- */
const starPath='M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.2L12 17.6 5.6 21.2 7 14l-5.3-5 7.2-.9z';
function starSvg(fill){return `<path d="${starPath}" fill="${fill?'#ffc928':'rgba(255,255,255,.55)'}" stroke="${fill?'#fff':'#e6c9a8'}" stroke-width="1.4" stroke-linejoin="round"/>`;}
function buildStars(){
  ['#starsL','#starsR'].forEach(sel=>{const box=$(sel); if(!box) return; box.innerHTML=''; box.style.opacity=0;});
}
function fillStar(c){
  const box=$(c.key==='saeromi'?'#starsL':'#starsR'); const s=box.children[c.fed-1]; if(!s) return;
  s.innerHTML=starSvg(true); s.animate([{transform:'scale(.2) rotate(-90deg)'},{transform:'scale(1.6) rotate(15deg)'},{transform:'scale(1)'}],{duration:520,easing:'cubic-bezier(.3,1.5,.5,1)'});
  S.star(c.fed-1);
}
function resetStars(){buildStars();}

/* ---------- 효과 ---------- */
const fxl=$('#fx');
function fxEl(html,w,h){const d=document.createElement('div'); d.className='fxe'; d.style.width=w+'px'; d.style.height=h+'px'; d.innerHTML=html; fxl.appendChild(d); return d;}
function run(el,frames,opt){const a=el.animate(frames,Object.assign({fill:'both'},opt)); a.onfinish=()=>el.remove(); return a;}
function crumbs(x,y,color,n=9){
  for(let i=0;i<n;i++){const s=R(9,20), e=fxEl(`<div style="width:100%;height:100%;border-radius:50%;background:${color};box-shadow:inset -2px -2px 0 rgba(0,0,0,.12)"></div>`,s,s);
    const a=R(-Math.PI*.95,-Math.PI*.05), d=R(50,130), dx=Math.cos(a)*d, dy=Math.sin(a)*d;
    run(e,[{transform:`translate3d(${x}px,${y}px,0) scale(1)`,opacity:1},{transform:`translate3d(${x+dx}px,${y+dy-20}px,0) scale(.9)`,opacity:1,offset:.55},{transform:`translate3d(${x+dx*1.2}px,${y+dy+90}px,0) scale(.3)`,opacity:0}],{duration:R(550,800),easing:'cubic-bezier(.2,.6,.4,1)'});}
}
const heartP='M12 21s-7.5-4.6-9.6-9.2C.8 8 3 4.5 6.5 4.5c2 0 3.6 1 5.5 3 1.9-2 3.5-3 5.5-3 3.5 0 5.7 3.5 4.1 7.3C19.5 16.4 12 21 12 21z';
function shape(kind,col,sz){
  if(kind==='heart') return fxEl(`<svg viewBox="0 0 24 24" width="${sz}" height="${sz}"><path d="${heartP}" fill="${col}" stroke="#fff" stroke-width="1.6"/></svg>`,sz,sz);
  if(kind==='star') return fxEl(`<svg viewBox="0 0 24 24" width="${sz}" height="${sz}"><path d="${starPath}" fill="${col}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`,sz,sz);
  if(kind==='drop') return fxEl(`<svg viewBox="0 0 24 24" width="${sz}" height="${sz}"><path d="M12 2c4 6 7 9.5 7 13a7 7 0 0 1-14 0c0-3.500 3-7 7-13z" fill="${col}" stroke="#fff" stroke-width="1.5"/></svg>`,sz,sz);
  return fxEl(`<div style="width:100%;height:100%;border-radius:50%;background:${col}"></div>`,sz,sz);
}
function floaters(x,y,kind,cols,n,spread=120,rise=170,dur=1100,sz=[26,46]){
  for(let i=0;i<n;i++){const s=R(sz[0],sz[1]), e=shape(kind,cols[i%cols.length],s), dx=R(-spread,spread), delay=i*60;
    run(e,[{transform:`translate3d(${x+R(-30,30)}px,${y}px,0) scale(.2) rotate(0)`,opacity:0},{transform:`translate3d(${x+dx*.5}px,${y-rise*.5}px,0) scale(1.1) rotate(${R(-20,20)}deg)`,opacity:1,offset:.3},{transform:`translate3d(${x+dx}px,${y-rise}px,0) scale(.8) rotate(${R(-40,40)}deg)`,opacity:0}],{duration:dur,delay,easing:'ease-out'});}
}
function flame(x,y,dir){ // 매워서 불을 뿜어요
  for(let i=0;i<9;i++){const s=R(80,150), e=fxEl(`<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 40% 40%,#fff3a0,#ffb52e 45%,#ff5a2a 80%,rgba(255,60,30,0))"></div>`,s,s);
    run(e,[{transform:`translate3d(${x-40}px,${y-40}px,0) scale(.2)`,opacity:.95},{transform:`translate3d(${x-40+dir*R(120,260)}px,${y-40+R(-50,30)}px,0) scale(${R(1,1.5)})`,opacity:0}],{duration:R(550,850),delay:i*55,easing:'ease-out'});}
}
function snow(x,y){ for(let i=0;i<10;i++){const s=R(14,26), e=fxEl(`<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="M12 2v20M3.500 7l17 10M3.500 17l17-10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,s,s);
    run(e,[{transform:`translate3d(${x+R(-170,170)}px,${y-R(120,220)}px,0) rotate(0)`,opacity:0},{opacity:.95,offset:.2},{transform:`translate3d(${x+R(-190,190)}px,${y+R(20,130)}px,0) rotate(${R(90,260)}deg)`,opacity:0}],{duration:R(900,1300),delay:i*70});}}
function ring(x,y,col='#fff'){const e=fxEl(`<div style="width:100%;height:100%;border-radius:50%;border:8px solid ${col}"></div>`,120,120);
  run(e,[{transform:`translate3d(${x-60}px,${y-60}px,0) scale(.2)`,opacity:.9},{transform:`translate3d(${x-60}px,${y-60}px,0) scale(1.8)`,opacity:0}],{duration:500,easing:'ease-out'});}
function confetti(n=46){
  const cols=['#ffd93b','#ff7aa9','#6cc4ff','#7de27f','#ffa24a','#c490ff'];
  for(let i=0;i<n;i++){const s=R(30,64), x=R(0,1560), e=shape(i%4===0?'heart':'star',cols[i%cols.length],s);
    run(e,[{transform:`translate3d(${x}px,-80px,0) rotate(0)`,opacity:1},{transform:`translate3d(${x+R(-120,120)}px,${R(500,980)}px,0) rotate(${R(-360,360)}deg)`,opacity:1,offset:.85},{transform:`translate3d(${x+R(-140,140)}px,1000px,0) rotate(${R(-400,400)}deg)`,opacity:0}],{duration:R(2400,4200),delay:R(0,1800),easing:'cubic-bezier(.3,.5,.6,1)'});}
}

/* ---------- 식탁 위 음식 ---------- */
const items=[]; let uid=0;
const plates=$('#plates'), foodsL=$('#foods');
async function makeItem(id){
  const def=FOOD[id];
  const imgs=await Promise.all([0,1,2].map(i=>getImg(`img/f/${id}${i?'_bite'+i:''}.webp`)));
  const nw=imgs[0].naturalWidth,nh=imgs[0].naturalHeight, sc=FOODBOX/Math.max(nw,nh);
  const w=nw*sc,h=nh*sc;
  const el=document.createElement('div'); el.className='food'; el.style.width=w+'px'; el.style.height=h+'px';
  const ims=imgs.map((im,i)=>{const n=new Image(); n.src=im.src; n.alt=''; if(i===0)n.classList.add('on'); el.appendChild(n); return n;});
  foodsL.appendChild(el);
  let pl=null;
  if(def.plate){pl=document.createElement('div'); pl.className='plate'; const pw=Math.max(w,h)*1.42, ph=pw*514/652; pl.style.width=pw+'px'; pl.style.height=ph+'px';
    const pi=new Image(); pi.src='img/f/plate.webp'; pi.alt=''; pl.appendChild(pi); plates.appendChild(pl); pl._w=pw; pl._h=ph;}
  const it={uid:++uid,id,def,el,ims,w,h,pl,stage:0,slot:-1,x:0,y:0,s:1,rot:0,busy:false,dragging:false,color:colorOf(imgs[0])};
  el._it=it; return it;
}
function homeOf(it){const [sx,sy]=SLOTS[it.slot]; return [sx, sy-it.h/2-(it.pl?20:6)];}
function put(it,x,y,s=1,rot=0,op=1){
  it.x=x;it.y=y;it.s=s;it.rot=rot;
  it.el.style.transform=`translate3d(${x-it.w/2}px,${y-it.h/2}px,0) rotate(${rot}deg) scale(${s})`; it.el.style.opacity=op;
}
function putPlate(it,op=1,s=1){
  if(!it.pl) return; const [sx,sy]=SLOTS[it.slot];
  it.pl.style.transform=`translate3d(${sx-it.pl._w/2}px,${sy-it.pl._h*.68}px,0) scale(${s})`; it.pl.style.opacity=op;
}
function setStage(it,n){it.stage=n; it.ims.forEach((im,i)=>im.classList.toggle('on',i===n));}
function freeSlot(){const used=new Set(items.map(i=>i.slot)); for(const s of SLOT_ORDER) if(!used.has(s)) return s; return -1;}
function removeItem(it){const i=items.indexOf(it); if(i>=0)items.splice(i,1); it.el.remove(); if(it.pl)it.pl.remove(); refreshTiles();}
let screen='start';

async function addFood(id,fromRect){
  const slot=freeSlot(); if(slot<0){S.shake(); return false;}
  const it=await makeItem(id); it.slot=slot; items.push(it); refreshTiles();
  const [hx,hy]=homeOf(it); let sx=hx,sy=hy-200;
  if(fromRect){[sx,sy]=toStage(fromRect.left+fromRect.width/2,fromRect.top+fromRect.height/2);}
  put(it,sx,sy,.7,0,1); if(it.pl) putPlate(it,0); it.el.classList.add('air'); it.busy=true;
  S.whoosh();
  await anim(520,(e)=>{const x=sx+(hx-sx)*e, y=sy+(hy-sy)*e-Math.sin(e*Math.PI)*140; put(it,x,y,.7+.3*e,(1-e)*-14);}, ease.inOut);
  it.el.classList.remove('air'); put(it,hx,hy,1,0);
  S.plop(); if(it.pl){putPlate(it,1);}
  floaters(hx,hy-it.h/2,'star',['#ffe45c','#fff'],4,70,70,600,[16,26]);
  anim(380,(e)=>{const k=1+Math.sin(e*Math.PI)*.18*(1-e*.4); put(it,hx,hy,k,0);},t=>t);
  if(it.pl){const t0=performance.now(); anim(380,(e)=>putPlate(it,1,1+Math.sin(e*Math.PI)*.06),t=>t);}
  it.busy=false; return true;
}
async function dropItem(it){ // 식탁에서 내려보내기
  if(it.busy) return; it.busy=true; S.pop();
  const [x,y]=[it.x,it.y];
  await anim(260,(e)=>{put(it,x,y-e*60,1-e*.8,e*20,1-e);if(it.pl)putPlate(it,1-e,1-e*.5);},ease.in);
  removeItem(it);
}
async function popBack(it,fromScale=.5){ // 다음 단계 모양으로 식탁에 다시 나타남
  const [hx,hy]=homeOf(it); put(it,hx,hy,fromScale,0,1);
  await anim(420,(e)=>put(it,hx,hy,fromScale+(1-fromScale)*e,0),ease.back);
}
function refreshTiles(){
  const cnt={}; items.forEach(i=>cnt[i.id]=(cnt[i.id]||0)+1);
  $$('.tile').forEach(t=>t.classList.toggle('has',!!cnt[t.dataset.id]));
  $('#go').classList.toggle('show',screen==='setup'&&items.length>0);
}

/* ---------- 먹이기 ---------- */
function activeChar(){return (chosen&&chars[chosen])?chars[chosen]:chars.saeromi;}
function nearestChar(x,y){
  const c=activeChar(); if(!c||c.el.style.display==='none') return [null,1e9];
  const [mx,my]=mouth(c); let d=Math.hypot(x-mx,y-my); return [c,d];
}
function charAtX(x){return activeChar();}
function hold(c,f,ms){ // 표정을 잠깐 유지
  c.hold={f}; setFrame(c,f); return wait(ms);
}
function openMouthFor(c){ if(c.busy||c.lock) return; setFrame(c,c.full?'full':'open'); if(!c.full&&c.frame==='open'&&!c._opened){c._opened=true;S.open();} c.tlean=1; }
function closeMouthFor(c){ if(c.busy||c.lock) return; setFrame(c,c.full?'full':'base'); c.tlean=0; c._opened=false; }

async function feed(it,c){
  if(it.busy&&!it.dragging) return;
  if(c.busy||c.lock){ await goHome(it); return; }
  if(c.full){ c.shake=1; S.shake(); setFrame(c,'full'); await goHome(it); return; }
  c.busy=true; it.busy=true; it.dragging=false; it.el.classList.add('air');
  setFrame(c,'open'); c.tlean=1; if(!c._opened){S.open();c._opened=true;}
  const [mx,my]=mouth(c); const x0=it.x,y0=it.y,s0=it.s;
  S.whoosh();
  await anim(240,(e)=>put(it,x0+(mx-x0)*e,y0+(my+8-y0)*e,s0+(.4-s0)*e,e*-10),ease.in);
  it.el.style.opacity=0; it.el.classList.remove('air');
  const kind=it.def.snd;
  ring(mx,my,'rgba(255,255,255,.9)'); crumbs(mx,my+10,it.color,10);
  S.bite(kind); squash(c,1.6);
  const next=it.stage+1; const last=next>2;
  const cycles=kind==='gulp'?4:5;
  let returned=false;
  for(let i=0;i<cycles;i++){
    setFrame(c,i%2===0?'chew1':'chew2'); c.tlean=.3; squash(c,i===0?1.2:1);
    S.chew(kind,i); if(i===1||i===3||i===5) S.nyam();
    if(i===1 && !last){ setStage(it,next); popBack(it,.4).then(()=>{it.busy=false;}); returned=true; S.pop(); }
    if(i===1 && last){ if(it.pl){ const pl=it.pl; anim(500,(e)=>{putPlate(it,1-e,1-e*.3)},ease.in);} }
    await wait(i===0?190:160);
  }
  S.gulp(); c.tlean=0; squash(c,1.5); await wait(200);
  const fav=(FAV[c.key]||[]).includes(it.id);
  const emo=it.def.react||it.def.emo||'yum';
  if(emo==='spicy'){
    setFrame(c,'spicy'); S.spicy(); c.shake=1; const dir=c.key==='saeromi'?1:-1; flame(mx+dir*20,my,dir);
    speak(c.key,'spicy',true); await wait(1400);
  }else if(emo==='cold'){
    setFrame(c,'cold'); S.brr(); c.shake=1.6; snow(mx,my);
    speak(c.key,'cold',true); await wait(1300);
  }else{
    setFrame(c,'yummy'); S.yum(); c.happy=fav?0.8:0.55; squash(c,fav?1.8:1.2);
    const hearts=fav?10:6; floaters(mx,my-110,'heart',['#ff6f9d','#ffa0c0','#ff8fb5'],hearts,fav?160:110,fav?220:170,1200,[40,64]);
    if(fav) floaters(mx,my-160,'star',['#ffe45c','#fff'],6,120,180,1000,[24,40]);
    const always=(emo==='sour'||emo==='sweet'||fav);
    speak(c.key, fav?'sweet':emo, always);
    await wait(fav?900:700); c.happy=0;
  }
  c.fed++;
  const cleared=last?noteEaten(it):false;
  if(c.fed>=STARS){ setFrame(c,'full'); S.burp(); speak(c.key,'full',true); c.shake=.8; squash(c,2); floaters(c.cx,c.b-380,'star',['#ffd93b','#fff'],8,160,170,1100); await wait(800); c.fed=0; }
  else setFrame(c,'base');
  c.tlean=0; c._opened=false; c.busy=false;
  if(last){ removeItem(it); } else { it.busy=false; }
  if(cleared){ await celebrateNow(); return; }
  if(items.length===0 && screen==='feed'){ await wait(500); if(items.length===0&&screen==='feed') goSetup(); }
}
async function goHome(it){
  it.busy=true; const [hx,hy]=homeOf(it); const x0=it.x,y0=it.y,s0=it.s,r0=it.rot;
  await anim(380,(e)=>put(it,x0+(hx-x0)*e,y0+(hy-y0)*e,s0+(1-s0)*e,r0*(1-e)),ease.back);
  it.el.classList.remove('air'); it.busy=false; it.dragging=false;
}

/* ---------- 끌기 / 누르기 ---------- */
let drag=null;
foodsL.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.food'); if(!el||screen!=='feed') return; const it=el._it; if(!it||it.busy) return;
  e.preventDefault(); foodsL.setPointerCapture(e.pointerId);
  const [px,py]=toStage(e.clientX,e.clientY);
  drag={it,pid:e.pointerId,sx:px,sy:py,ox:it.x-px,oy:it.y-py,moved:false,near:null};
});
foodsL.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.pid) return; const [px,py]=toStage(e.clientX,e.clientY); const it=drag.it;
  if(!drag.moved && Math.hypot(px-drag.sx,py-drag.sy)>10){drag.moved=true; it.dragging=true; it.el.classList.add('air'); S.tap();}
  if(!drag.moved) return;
  const [c0,d0]=nearestChar(px+drag.ox*.5,py+drag.oy*.5-10);
  const near=Math.max(0,Math.min(1,(270-d0)/150));
  put(it,px+drag.ox*.5,py+drag.oy*.5-10,1.22-.5*near,(px-drag.sx)*.02);
  const [c,d]=[c0,d0];
  if(d<270){ if(drag.near!==c){ if(drag.near)closeMouthFor(drag.near); drag.near=c; } openMouthFor(c); }
  else if(drag.near){ closeMouthFor(drag.near); drag.near=null; }
});
function endDrag(e){
  if(!drag||e.pointerId!==drag.pid) return; const d0=drag; drag=null; const it=d0.it;
  if(!d0.moved){ const c=charAtX(it.x); feed(it,c); return; }
  const [c,d]=nearestChar(it.x,it.y);
  if(d<175) feed(it,c); else { if(d0.near)closeMouthFor(d0.near); goHome(it); }
}
foodsL.addEventListener('pointerup',endDrag); foodsL.addEventListener('pointercancel',endDrag);

/* 캐릭터 누르면 까르르 */
$('#chars').addEventListener('pointerdown',e=>{
  const el=e.target.closest('.ch'); if(!el) return; const c=Object.values(chars).find(c=>c.el===el);
  if(!c||c.busy||c.lock) return; if(screen==='setup' || screen==='feed') giggle(c);
  if(screen==='pick') selectChar(c.key);
});
async function giggle(c){
  if(c.busy) return; c.busy=true; setFrame(c,'yummy'); S.giggle(); squash(c,1.8); c.happy=.5;
  floaters(c.cx,c.b-420,'heart',['#ff6f9d','#ffb0c8'],3,70,100,800);
  await wait(700); c.happy=0; setFrame(c,c.full?'full':'base'); c.busy=false;
}

/* ---------- 식탁 차리기 패널 ---------- */
async function buildPanel(){
  const grid=$('#grid'); grid.innerHTML='';
  const allow=unlockedFoods();
  for(const f of FOODS){
    if(allow.size && !allow.has(f.id)) continue;
    const t=document.createElement('div'); t.className='tile'; t.dataset.id=f.id; t.style.background=KINDCOL[f.kind];
    const im=new Image(); im.src=`img/f/${f.id}.webp`; im.alt=''; t.appendChild(im);
    const d=document.createElement('div'); d.className='dot'; t.appendChild(d); grid.appendChild(t);
  }
  let down=null;
  grid.addEventListener('pointerdown',e=>{const t=e.target.closest('.tile'); down=t?{t,x:e.clientX,y:e.clientY,st:$('#scroll').scrollTop}:null;});
  grid.addEventListener('pointerup',e=>{
    if(!down) return; const t=e.target.closest('.tile'); const d=down; down=null;
    if(t!==d.t) return; if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>14||Math.abs($('#scroll').scrollTop-d.st)>4) return;
    S.tap(); addFood(t.dataset.id,t.getBoundingClientRect());
  });
}
/* 식탁 위 음식을 누르면 내려가요 (식탁 차리기 화면) */
foodsL.addEventListener('pointerup',e=>{ if(screen!=='setup') return; const el=e.target.closest('.food'); if(el&&el._it) dropItem(el._it); });

/* ---------- 화면 전환 ---------- */
function show(id,on){ $(id).classList.toggle('show',on); }
function goSetup(){
  $('#scroll').scrollTop=0; screen='setup'; placeChars('setup',true); applyHUD();
  $('#panel').classList.remove('hide'); show('#back',false); show('#go',false); refreshTiles();
  ['#starsL','#starsR'].forEach(s=>$(s).style.opacity=0);
  show('#cele',false); show('#pick',false); show('#map',false);
  show('#swap',true); show('#mapbtn',true); $('#goal').classList.add('show');
  S.pop();
  Object.values(chars).forEach(c=>{if(!c.busy){setFrame(c,'base');c.tlean=0;c.full=false;}});
}
function goFeed(){
  if(!items.length) return; screen='feed'; placeChars('feed',false); applyHUD();
  $('#panel').classList.add('hide'); show('#go',false); show('#back',true);
  show('#swap',true); show('#mapbtn',true); $('#goal').classList.add('show');
  S.tap();
}
async function celebrateNow(){
  screen='cele'; Object.values(chars).forEach(c=>{c.lock=true;}); 
  await wait(200);
  const c=activeChar(); if(c){setFrame(c,'yummy'); c.happy=1; squash(c,2);}
  show('#cele',true); $('#goal').classList.remove('show'); S.cheer(); speak(chosen||'saeromi','yum',true); confetti(); 
  $('#bigstar').animate([{transform:'scale(0) rotate(-180deg)'},{transform:'scale(1.25) rotate(12deg)'},{transform:'scale(1) rotate(0)'}],{duration:900,fill:'forwards',easing:'cubic-bezier(.3,1.4,.5,1)'});
  setTimeout(()=>{ $('#bigstar').animate([{transform:'scale(1) rotate(0)'},{transform:'scale(1.08) rotate(-4deg)'},{transform:'scale(1) rotate(0)'}],{duration:1200,iterations:Infinity}); },900);
  let n=0; const iv=setInterval(()=>{ if(screen!=='cele'){clearInterval(iv);return;} confetti(16); S.sparkle(); if(++n>3)clearInterval(iv); },1700);
  $$('.ch').forEach(()=>{});
}
async function replay(){
  S.tap(); show('#cele',false);
  $('#bigstar').getAnimations().forEach(a=>a.cancel()); $('#bigstar').style.transform='scale(0)';
  while(items.length) removeItem(items[0]);
  Object.values(chars).forEach(c=>{c.fed=0;c.full=false;c.lock=false;c.busy=false;c.happy=0;setFrame(c,'base');});
  goMap();
}
$('#replay').addEventListener('pointerup',replay);
$('#go').addEventListener('pointerup',goFeed);
$('#back').addEventListener('pointerup',()=>{ if(screen==='feed') goSetup(); });
$('#play').addEventListener('pointerup',async()=>{ if(screen!=='start') return; tryFullscreen(); S.pop(); $('#start').animate([{opacity:1},{opacity:0}],{duration:350,fill:'forwards'}); await wait(150); startDecoStop(); goPick(); setTimeout(()=>{$('#start').style.display='none';},400); });


/* ---------- 목소리 (미리 만든 mp3, 오프라인) ---------- */
const VKEYS={yum:['yum1','yum2','yum3'],spicy:['spicy1','spicy2'],cold:['cold1','cold2'],full:['full1','full2'],sour:['sour1','sour2'],sweet:['sweet1','sweet2'],pick:['pick']};
const voiceBuf={}; let voiceNow=null, voiceTok=0;
function voiceSrc(who,key){return `snd/v/${who}_${key}.mp3`;}
function preloadVoices(){
  for(const who of ['saeromi','daumi']) for(const arr of Object.values(VKEYS)) for(const k of arr){
    const a=new Audio(); a.preload='auto'; a.src=voiceSrc(who,k); voiceBuf[who+'_'+k]=a;
  }
}
function speak(who,kind,force){
  if(muted||!who) return;
  if(kind==='yum'||!kind){
    yumSinceVoice++;
    if(!force && yumSinceVoice<2) return; // 2~3입마다
    yumSinceVoice=0; kind='yum';
  } else {
    yumSinceVoice=0;
  }
  const pool=VKEYS[kind]||VKEYS.yum;
  const key=pool[(Math.random()*pool.length)|0];
  const id=who+'_'+key;
  const a=voiceBuf[id]; if(!a) return;
  if(voiceNow && !voiceNow.paused && !voiceNow.ended){
    if(!force) return; // 재생 중이면 일반 대사는 건너뜀
    try{voiceNow.pause();}catch(e){}
  }
  try{a.currentTime=0;}catch(e){}
  a.volume=0.88; voiceNow=a; a.play().catch(()=>{});
}

/* ---------- 스테이지 / 목표 / 지도 ---------- */
function goalSlots(st){
  const g=st.goal;
  if(g.type==='any'||g.type==='color'||g.type==='kind'||g.type==='fav'||g.type==='react') return Array(g.n).fill(null);
  if(g.type==='list') return g.ids.map(id=>id);
  return [null,null,null];
}
function renderGoal(){
  const box=$('#goal'); if(!box) return;
  box.innerHTML='';
  const st=STAGES[stageIdx]; const slots=goalSlots(st);
  slots.forEach((id,i)=>{
    const d=document.createElement('div'); d.className='gslot'+(goalFill[i]?' on':'');
    const im=new Image();
    let src='img/f/star';
    let show=false;
    if(goalFill[i]&&goalFill[i].id){ im.src=`img/f/${goalFill[i].id}.webp`; show=true; }
    else if(id){ im.src=`img/f/${id}.webp`; show=true; }
    else if(st.goal.type==='color'){ im.src='img/f/strawberry.webp'; show=true; }
    else if(st.goal.type==='kind'){ im.src='img/f/carrot.webp'; show=true; }
    else if(st.goal.type==='fav'){ const ids=FAV[chosen]||FAV.saeromi; im.src=`img/f/${ids[i%ids.length]}.webp`; show=true; }
    else if(st.goal.type==='react'){ im.src='img/f/'+(i%2?'ice_cream':'tteokbokki')+'.webp'; show=true; }
    if(show) d.appendChild(im);
    const chk=document.createElement('div'); chk.className='chk'; chk.innerHTML='<svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12l5 5 9-10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    d.appendChild(chk);
    box.appendChild(d);
  });
}
function matchesGoal(it,slotId,g){
  if(g.type==='any') return true;
  if(g.type==='list') return it.id===slotId;
  if(g.type==='color') return !!(it.def.colorTag==='red'||RED.has(it.id));
  if(g.type==='kind') return it.def.kind===g.kind;
  if(g.type==='fav') return (FAV[chosen]||[]).includes(it.id);
  if(g.type==='react') return (g.ids||[]).includes(it.id);
  return false;
}
function noteEaten(it){
  const st=STAGES[stageIdx], g=st.goal, slots=goalSlots(st);
  if(!goalFill.length) goalFill=slots.map(()=>null);
  // fill first matching empty slot
  for(let i=0;i<slots.length;i++){
    if(goalFill[i]) continue;
    if(matchesGoal(it,slots[i],g)){ goalFill[i]={id:it.id}; break; }
  }
  renderGoal();
  const done=goalFill.every(Boolean);
  if(done){
    const stars=3;
    stageStars[stageIdx]=Math.max(stageStars[stageIdx],stars);
    if(unlockedStage<stageIdx+1 && stageIdx+1<STAGES.length) unlockedStage=stageIdx+1;
    saveSave();
  }
  return done;
}

function goPick(){
  screen='pick';
  $('#panel').classList.add('hide'); show('#back',false); show('#go',false); show('#cele',false); show('#map',false);
  show('#swap',false); show('#mapbtn',false); $('#goal').classList.remove('show');
  show('#pick',true);
  placeChars('pick',true); applyHUD();
  Object.values(chars).forEach(c=>{c.el.style.display='block'; setFrame(c,'base'); c.tlean=0; c.lock=false; c.busy=false;});
}
let picking=false;
async function selectChar(key){
  if(screen!=='pick'||picking) return;
  picking=true; chosen=key; saveSave();
  const c=chars[key]; setFrame(c,'yummy'); S.giggle(); speak(key,'pick',true); squash(c,2); c.happy=1;
  floaters(c.cx,c.b-420,'heart',['#ff6f9d','#ffb0c8'],6,90,120,900);
  await wait(950);
  c.happy=0; setFrame(c,'base'); picking=false;
  show('#pick',false);
  updateSwapFace();
  goMap();
}
function updateSwapFace(){
  const btn=$('#swap'); if(!btn||!chosen) return;
  const other=chosen==='saeromi'?'daumi':'saeromi';
  btn.innerHTML=''; const im=new Image(); im.src=`img/c/${other}_base.webp`; im.alt=''; btn.appendChild(im);
}

const MAPPOS=[[260,700],[460,520],[700,700],[900,500],[1120,680],[1320,500],[1180,300],[860,260]];
function buildMap(){
  const svg=$('#map-path'), nodes=$('#map-nodes'); if(!svg||!nodes) return;
  let d=''; MAPPOS.forEach((p,i)=>{d+=(i?' L':'M')+p[0]+' '+p[1];});
  svg.innerHTML=`<path d="${d}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`+
    `<path d="${d}" fill="none" stroke="#ffc14a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0"/>`;
  nodes.innerHTML='';
  STAGES.forEach((st,i)=>{
    const [x,y]=MAPPOS[i];
    const el=document.createElement('div'); el.className='mnode';
    if(i>unlockedStage) el.classList.add('lock');
    if(i===unlockedStage) el.classList.add('cur');
    const icon= (st.goal.ids&&st.goal.ids[0]) || st.unlock[0] || 'donut';
    const im=new Image(); im.src=`img/f/${icon}.webp`; el.appendChild(im);
    if(i>unlockedStage){
      const lk=document.createElement('div'); lk.style.cssText='position:absolute;right:8px;top:8px;width:36px;height:36px;border-radius:50%;background:#7a7a88;border:3px solid #fff';
      lk.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20"><rect x="6" y="11" width="12" height="9" rx="2" fill="#fff"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
      el.appendChild(lk);
    }
    const stars=document.createElement('div'); stars.className='mstars';
    for(let k=0;k<3;k++){
      const fill=k<stageStars[i];
      stars.innerHTML+=`<svg viewBox="0 0 24 24"><path d="${starPath}" fill="${fill?'#ffc928':'rgba(255,255,255,.55)'}" stroke="${fill?'#fff':'#e6c9a8'}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    }
    el.appendChild(stars);
    el.style.left=x+'px'; el.style.top=y+'px';
    if(i<=unlockedStage) el.addEventListener('pointerup',()=>enterStage(i));
    nodes.appendChild(el);
  });
}
function goMap(){
  screen='map';
  $('#panel').classList.add('hide'); show('#back',false); show('#go',false); show('#cele',false); show('#pick',false);
  show('#swap',true); show('#mapbtn',false); $('#goal').classList.remove('show');
  show('#map',true);
  for(const k of ['saeromi','daumi']){ if(chars[k]) chars[k].el.style.display='none'; }
  buildMap(); updateSwapFace(); applyHUD(); S.pop();
}
function enterStage(i){
  if(i>unlockedStage) return;
  if(!chosen){ goPick(); return; }
  stageIdx=i; goalFill=goalSlots(STAGES[i]).map(()=>null);
  show('#map',false);
  while(items.length) removeItem(items[0]);
  Object.values(chars).forEach(c=>{c.fed=0;c.full=false;c.lock=false;c.busy=false;c.happy=0;setFrame(c,'base');});
  buildPanel(); renderGoal(); goSetup();
}

/* 고르기 / 바꾸기 / 잠금 / 지도 버튼 */
$$('.lock-card').forEach(el=>el.addEventListener('pointerup',()=>{ S.shake(); el.animate([{transform:'translateX(0)'},{transform:'translateX(-8px)'},{transform:'translateX(8px)'},{transform:'translateX(0)'}],{duration:320}); }));
$$('.pick-hit').forEach(el=>el.addEventListener('pointerup',()=>selectChar(el.dataset.who)));
$('#swap').addEventListener('pointerup',()=>{ if(screen==='cele') return; S.tap(); goPick(); });
$('#mapbtn').addEventListener('pointerup',()=>{ if(screen==='cele') return; S.tap(); while(items.length) removeItem(items[0]); goMap(); });
$('#chars').style.pointerEvents='auto';


/* 시작 화면 장식 (식탁 위에서 통통 튀는 음식) */
let decoOn=true; const decos=[];
async function startDeco(){
  const ids=['strawberry_cake','hamburger','ice_cream','pizza','watermelon','orange_juice'];
  const xs=[300,520,1080,1300,720,880], ys=[790,830,830,790,850,850];
  for(let i=0;i<ids.length;i++){
    const im=await getImg(`img/f/${ids[i]}.webp`); const sc=150/Math.max(im.naturalWidth,im.naturalHeight);
    const d=document.createElement('img'); d.src=im.src; d.className='deco'; d.style.width=im.naturalWidth*sc+'px'; d.style.height=im.naturalHeight*sc+'px';
    d.style.filter='drop-shadow(0 7px 6px rgba(120,60,20,.3))'; $('#start').appendChild(d); decos.push({d,x:xs[i],y:ys[i],ph:i*1.1,w:im.naturalWidth*sc,h:im.naturalHeight*sc});
  }
}
function startDecoStop(){decoOn=false; setTimeout(()=>decos.forEach(o=>o.d.remove()),400);}
function decoTick(now){
  if(decoOn) for(const o of decos){const t=now/1000, j=Math.abs(Math.sin(t*2.6+o.ph))*-26; const sq=1+(j===0?0:0);
    o.d.style.transform=`translate3d(${o.x-o.w/2}px,${o.y-o.h+j}px,0) rotate(${Math.sin(t*2.6+o.ph)*4}deg)`;}
  requestAnimationFrame(decoTick);
}

/* ---------- 시작 ---------- */
async function boot(){
  buildStars();
  await Promise.all([getImg('img/bg/bg.webp'),getImg('img/bg/table_front.webp'),...['saeromi','daumi'].flatMap(k=>FRAMES.map(f=>getImg(`img/c/${k}_${f}.webp`))),getImg('img/f/plate.webp')]);
  makeChar('saeromi'); makeChar('daumi'); layoutReady=true; loadSave(); placeChars('start',true); applyHUD();
  preloadVoices();
  await buildPanel(); await startDeco();
  $('#panel').classList.add('hide'); show('#swap',false); show('#mapbtn',false);
  stage.style.visibility='visible';
  requestAnimationFrame(tick); requestAnimationFrame(decoTick);
  const l=$('#load'); l.style.opacity=0; setTimeout(()=>l.remove(),500);
  // 나머지 음식 그림은 뒤에서 미리 불러오기
  setTimeout(()=>FOODS.forEach(f=>[0,1,2].forEach(i=>getImg(`img/f/${f.id}${i?'_bite'+i:''}.webp`))),400);
  const bg=await getImg('img/bg/bg.webp');
  const u=$('#under'); if(u&&bg&&bg.src) u.style.backgroundImage='url('+bg.src+')';
  if('serviceWorker' in navigator && location.protocol.startsWith('http')){
    navigator.serviceWorker.register('sw.js').catch(()=>{});
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(sessionStorage.getItem('swv')==='v4') return;
      sessionStorage.setItem('swv','v4'); location.reload();
    });
  }
  fit();
}
window.__g={items,chars,FOODS,addFood,feed,goSetup,goFeed,celebrateNow,replay,goPick,goMap,enterStage,selectChar,get screen(){return screen;},set screen(v){screen=v;},get chosen(){return chosen;},set chosen(v){chosen=v;},get stageIdx(){return stageIdx;},STAGES,makeSfx,get AC(){return AC;},mouth,K:()=>K,toStage,get CAMX(){return CAMX;},SW,SH,fit,speak};
boot();
})();
