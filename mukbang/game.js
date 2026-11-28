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
 F('milk','음료','gulp'),F('orange_juice','음료','gulp',{emo:'sour'}),F('strawberry_milk','음료','gulp',{emo:'sweet',colorTag:'red'}),F('choco_milk','음료','gulp',{emo:'sweet'}),
 /* 2차 추가 20가지 */
 F('apple','과일','crunch',{plate:true,emo:'sweet',colorTag:'red',isNew:1}),F('peach','과일','juicy',{plate:true,emo:'sweet',isNew:1}),F('mango','과일','juicy',{plate:true,emo:'sweet',isNew:1}),
 F('pineapple','과일','juicy',{plate:true,emo:'sour',isNew:1}),F('cherry','과일','tok',{plate:true,emo:'sweet',colorTag:'red',isNew:1}),F('kiwi','과일','juicy',{plate:true,emo:'sour',isNew:1}),
 F('corn','채소','crunch',{plate:true,isNew:1}),F('sweet_potato','채소','soft',{plate:true,emo:'sweet',isNew:1}),
 F('mandu','한식','chewy',{plate:true,isNew:1}),F('jajangmyeon','한식','slurp',{isNew:1}),F('jumeokbap','한식','chewy',{plate:true,isNew:1}),F('fried_egg','한식','soft',{plate:true,isNew:1}),
 F('sandwich','양식','soft',{plate:true,isNew:1}),F('waffle','디저트','crisp',{plate:true,emo:'sweet',isNew:1}),F('cupcake','디저트','soft',{plate:true,emo:'sweet',isNew:1}),
 F('cotton_candy','간식','melt',{emo:'sweet',isNew:1}),F('chocolate','간식','crisp',{plate:true,emo:'sweet',isNew:1}),
 F('yogurt','디저트','melt',{emo:'sour',isNew:1}),F('banana_milk','음료','gulp',{emo:'sweet',isNew:1}),F('lemonade','음료','gulp',{react:'cold',emo:'cold',isNew:1})];
const FOOD=Object.fromEntries(FOODS.map(f=>[f.id,f]));
const FRAMES=['base','open','chew1','chew2','yummy','full','spicy','cold'];
const MOUTH={saeromi:[360.7,492.9],daumi:[359.8,489.9]};
const TABLE_TOP={235:588,300:577,1300:577,1365:588};
const MAXFOOD=9, STARS=5, FOODBOX=150;
/* 식탁 위 자리: 뒷줄 5, 앞줄 4 (중앙부터 채움) */
const SLOTS=[[330,722],[565,722],[800,722],[1035,722],[1270,722],[440,852],[680,852],[920,852],[1160,852],[800,868]];
const SLOT_ORDER=[2,5,3,6,1,7,4,8,0];
const LAYOUT={
  start:{solo:{cx:420,s:.84,b:652}},
  setup:{solo:{cx:520,s:.70,b:668}},
  feed:{solo:{cx:800,s:.86,b:688}},
  kitchen:{solo:{cx:460,s:.60,b:700}}
};
const chosen='saeromi'; // 캐릭터는 새로미 한 명만
const FAV={saeromi:['strawberry_cake','donut','strawberry','macaron','cupcake','cotton_candy']};
/* v7: 새로미 한 명. 아이 고르기·다우미·바꾸기 버튼 없음. 예전 저장의 다우미 선택은 쓰지 않아요 */
const SAVEKEY='mukbang-save-v7';
let yumSinceVoice=99, viewers=0;
function loadSave(){ /* 캐릭터 선택은 더 이상 저장하지 않아요 */ }
function saveSave(){ try{localStorage.setItem(SAVEKEY,JSON.stringify({v:7}));}catch(e){} }
function unlockedFoods(){ return new Set(); }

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
  if($('#ktray')) $('#ktray').style.left=Math.min(1010,SW-p-390)+'px';
  if(!layoutReady) return;
  hudViewers(); hudChat();
  if($('#kitbtn')){ const vw=$('#viewers'); const vwW=(vw&&vw.style.display!=='none')?(vw.getBoundingClientRect().width/Math.max(K,.01)):0; $('#kitbtn').style.left=(p+20+(vwW||210)+12)+'px'; }
  if(screen==='setup'||screen==='feed'){
    placeChars(screen,false);
    const pan=$('#panel');
    if(pan){ pan.style.left='800px'; pan.style.width='580px'; pan.style.top='30px'; pan.style.height='540px'; }
  } else if(screen==='kbuild'){ placeChars('kitchen',false);
  } else if(screen==='start'){ placeChars('start',false); }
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
  const L=LAYOUT.start.solo;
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
  const c=chars.saeromi; if(!c) return;
  const L=LAYOUT[mode]&&LAYOUT[mode].solo; if(!L) return;
  c.el.style.display='block';
  let cx=L.cx, sc=L.s, b=L.b;
  const chatR=CAMX+16+214, half=360*sc;
  if(mode==='setup'||mode==='kitchen'){
    cx=Math.max(cx, chatR+half+10);
    if(mode==='setup') cx=Math.min(cx, 800-half-16);
    if(mode==='kitchen') cx=Math.min(cx, 560);
  }
  c.tcx=cx;c.ts=sc;c.tb=b; if(snap){c.cx=cx;c.s=sc;c.b=b;}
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
  if(typeof LOWFX!=='undefined'&&LOWFX) n=Math.ceil(n*.6);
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
  if(typeof LOWFX!=='undefined'&&LOWFX) n=Math.ceil(n*.5);
  const cols=['#ffd93b','#ff7aa9','#6cc4ff','#7de27f','#ffa24a','#c490ff'];
  for(let i=0;i<n;i++){const s=R(30,64), x=R(0,1560), e=shape(i%4===0?'heart':'star',cols[i%cols.length],s);
    run(e,[{transform:`translate3d(${x}px,-80px,0) rotate(0)`,opacity:1},{transform:`translate3d(${x+R(-120,120)}px,${R(500,980)}px,0) rotate(${R(-360,360)}deg)`,opacity:1,offset:.85},{transform:`translate3d(${x+R(-140,140)}px,1000px,0) rotate(${R(-400,400)}deg)`,opacity:0}],{duration:R(2400,4200),delay:R(0,1800),easing:'cubic-bezier(.3,.5,.6,1)'});}
}

/* ---------- 식탁 위 음식 ---------- */
const items=[]; let uid=0;
const plates=$('#plates'), foodsL=$('#foods');
async function makeItem(id){
  const def=FOOD[id];
  const imgs=await Promise.all((def.srcs?def.srcs.map((_,i)=>i):[0,1,2]).map(i=>getImg(def.srcs?def.srcs[i]:`img/f/${id}${i?'_bite'+i:''}.webp`)));
  const nw=imgs[0].naturalWidth,nh=imgs[0].naturalHeight, sc=(def.box||FOODBOX)/Math.max(nw,nh);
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
  S.plop(); if(it.pl){putPlate(it,1);} chatBurst('topping',1);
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
  clearFeedHint();
  if(c.busy||c.lock){ await goHome(it); return; }
  if(c.full){ c.shake=1; S.shake(); setFrame(c,'full'); await goHome(it); return; }
  c.busy=true; it.busy=true; it.dragging=false; it.el.classList.add('air'); it.el.classList.remove('hint');
  setFrame(c,'open'); c.tlean=1; if(!c._opened){S.open();c._opened=true;}
  const [mx,my]=mouth(c); const x0=it.x,y0=it.y,s0=it.s; const big=!!it.def.custom;
  const p=1.08;
  S.whoosh();
  await anim(240,(e)=>put(it,x0+(mx-x0)*e,y0+(my+8-y0)*e,s0+((big?.55:.4)-s0)*e,e*-10),ease.in);
  it.el.style.opacity=0; it.el.classList.remove('air');
  const kind=it.def.snd;
  ring(mx,my,'rgba(255,255,255,.9)'); crumbs(mx,my+10,it.color,big?14:10);
  S.bite(kind); squash(c,big?2:1.6);
  const N=it.ims.length, next=it.stage+1; const last=next>=N;
  const cycles=kind==='gulp'?4:5;
  for(let i=0;i<cycles;i++){
    setFrame(c,i%2===0?'chew1':'chew2'); c.tlean=.3; squash(c,i===0?1.2:1);
    S.chew(kind,i); S.extra(kind,i,p);
    if(i===1 && !last){ setStage(it,next); popBack(it,big?.5:.4).then(()=>{it.busy=false;}); S.pop(); }
    if(i===1 && last){ if(it.pl){ anim(500,(e)=>{putPlate(it,1-e,1-e*.3)},ease.in);} }
    await wait(i===0?190:160);
  }
  S.gulp(); c.tlean=0; squash(c,1.5); await wait(200);
  const fav=(FAV[c.key]||[]).includes(it.id);
  const emo=it.def.react||it.def.emo||'yum';
  if(emo==='spicy'){
    setFrame(c,'spicy'); S.spicy(); c.shake=1; flame(mx+20,my,1); chatBurst('spicy',LOWFX?2:4);
    speak(c.key,'spicy',true); await wait(1400);
  }else if(emo==='cold'){
    setFrame(c,'cold'); S.brr(); c.shake=1.6; snow(mx,my);
    chatBurst('cold',LOWFX?2:4);
    await wait(1300);
  }else{
    setFrame(c,'yummy'); S.yum(); c.happy=fav?0.8:0.55; squash(c,fav?1.8:1.2);
    const hearts=fav?10:(big?8:6); floaters(mx,my-110,'heart',['#ff6f9d','#ffa0c0','#ff8fb5'],LOWFX?Math.ceil(hearts*.6):hearts,fav?160:120,fav?220:180,1200,[40,64]);
    if(fav||big) floaters(mx,my-160,'star',['#ffe45c','#fff'],LOWFX?3:6,120,180,1000,[24,40]);
    sparkleMouth(mx,my); chatBurst('eat',LOWFX?1:3);
    if(it.def.silly&&last){ S.giggle(); c.shake=.6; floaters(mx,my-140,'star',['#c490ff','#6cc4ff','#ffe45c'],6,140,160,900,[22,36]); }
    speak(c.key, emo==='sour'?'sour':(emo==='sweet'||fav?'sweet':'yum'), emo==='sour'||emo==='sweet'||fav||big);
    await wait(fav?900:700); c.happy=0;
  }
  c.fed++;
  viewersGain((last?4:2)+(it.def.silly?2:0));
  if(last){ miniCheer(c,mx,my); }
  if(c.fed>=STARS){ setFrame(c,'full'); S.burp(); c.shake=.8; squash(c,2); floaters(c.cx,c.b-380,'star',['#ffd93b','#fff'],8,160,170,1100); await wait(800); c.fed=0; }
  else setFrame(c,'base');
  c.tlean=0; c._opened=false; c.busy=false;
  if(last){ removeItem(it); } else { it.busy=false; }
  if(last && it.def.custom){ await mukbangFinish(c,mx,my); return; }
  if(items.length===0 && screen==='feed'){ await wait(500); if(items.length===0&&screen==='feed'){ if(fromKitchen) goKitchen(); else goSetup(); } }
}
// 다 먹으면 작은 축하 잔치, 그리고 다음 음식 만들기로
async function mukbangFinish(c,mx,my){
  if(screen!=='feed') return;
  c.lock=true; setFrame(c,'yummy'); c.happy=1; squash(c,2.2);
  S.cheer(); confetti(LOWFX?18:30); viewersGain(12); chatBurst('done',LOWFX?4:8);
  floaters(mx,my-120,'heart',['#ff6f9d','#ffb0c8','#ff8fb5'],LOWFX?7:12,260,260,1400,[44,72]);
  floaters(c.cx,c.b-360,'star',['#ffd93b','#fff','#ff9ec4'],LOWFX?6:10,300,230,1300,[28,48]);
  ring(mx,my,'#ffd24a'); setTimeout(()=>{ if(screen==='feed') ring(mx,my-40,'#ff9ec4'); },260);
  await wait(900); S.sparkle(); sparkleMouth(mx,my);
  await wait(900);
  c.happy=0; c.lock=false; setFrame(c,'base');
  if(screen==='feed') goKitchen();
}
let fhint=null;
function clearFeedHint(){ if(fhint){ try{fhint.remove();}catch(e){} fhint=null; } items.forEach(i=>i.el.classList.remove('hint')); }
function showFeedHint(it){
  clearFeedHint(); it.el.classList.add('hint');
  const c=activeChar(); const [mx,my]=mouth(c);
  const d=document.createElement('div'); d.className='khand'; d.innerHTML=HAND_SVG; $('#fx').appendChild(d); fhint=d;
  const x0=it.x-10, y0=it.y+it.h*.1;
  d.animate([{transform:`translate3d(${x0}px,${y0}px,0) scale(1)`,opacity:0},{transform:`translate3d(${x0}px,${y0}px,0) scale(.9)`,opacity:1,offset:.15},{transform:`translate3d(${mx-20}px,${my+10}px,0) scale(.9)`,opacity:1,offset:.7},{transform:`translate3d(${mx-20}px,${my+10}px,0) scale(1)`,opacity:0}],{duration:2100,iterations:Infinity,easing:'ease-in-out'});
}
const HAND_SVG='<svg viewBox="0 0 64 64"><circle cx="32" cy="16" r="13" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/><path d="M27 18v22l-5-5c-3-3-8 1-5 5l11 13c2 3 5 4 9 4h6c6 0 10-5 10-11V34c0-3-4-4-6-2v-2c0-3-4-4-6-2v-2c0-3-5-4-6-1V18c0-4-8-4-8 0z" fill="#fff" stroke="#ff8fb5" stroke-width="3" stroke-linejoin="round"/></svg>';
async function goHome(it){
  it.busy=true; const [hx,hy]=homeOf(it); const x0=it.x,y0=it.y,s0=it.s,r0=it.rot;
  await anim(380,(e)=>put(it,x0+(hx-x0)*e,y0+(hy-y0)*e,s0+(1-s0)*e,r0*(1-e)),ease.back);
  it.el.classList.remove('air'); it.busy=false; it.dragging=false;
}

/* ---------- 끌기 / 누르기 ---------- */
let drag=null;
foodsL.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.food'); if(!el||screen!=='feed') return; const it=el._it; if(!it||it.busy) return;
  e.preventDefault(); clearFeedHint(); foodsL.setPointerCapture(e.pointerId);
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
  if(!c||c.busy||c.lock) return; if(screen==='setup' || screen==='feed' || screen==='kbuild') giggle(c);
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
function show(id,on){ const e=$(id); if(e) e.classList.toggle('show',on); }
function goSetup(){
  $('#scroll').scrollTop=0; screen='setup'; placeChars('setup',true); applyHUD();
  $('#panel').classList.remove('hide'); show('#back',false); show('#go',false); refreshTiles();
  ['#starsL','#starsR'].forEach(s=>$(s).style.opacity=0);
  show('#kitbtn',true); hideKitchen(); fromKitchen=false;
  S.pop();
  Object.values(chars).forEach(c=>{if(!c.busy){setFrame(c,'base');c.tlean=0;c.full=false;}});
}
function goFeed(){
  if(!items.length) return; screen='feed'; placeChars('feed',false); applyHUD();
  $('#panel').classList.add('hide'); show('#go',false); show('#back',true);
  show('#kitbtn',!fromKitchen);
  S.tap();
}
$('#go').addEventListener('pointerup',()=>{ if(screen==='kbuild') finishBuild(); else goFeed(); });
$('#back').addEventListener('pointerup',()=>{ S.tap(); if(screen==='feed'){ if(fromKitchen){ while(items.length) removeItem(items[0]); goKitchen(); } else goSetup(); } else if(screen==='kbuild') goKitchen(); });
$('#play').addEventListener('pointerup',async()=>{ if(screen!=='start') return; tryFullscreen(); S.pop(); $('#start').animate([{opacity:1},{opacity:0}],{duration:350,fill:'forwards'}); await wait(150); startDecoStop(); goKitchen(); setTimeout(()=>{$('#start').style.display='none';},400); });


/* ---------- 목소리 (미리 만든 mp3, 오프라인) ---------- */
/* 대사(목소리) 없이 효과음과 표정으로만: 음~, 냠냠, 쪽, 캬~, 으~ 같은 짧은 소리 */
function speak(who,kind,force){
  if(muted||!who) return;
  const p=1.08;
  if(kind==='yum'||kind==='sweet'||!kind){
    if(kind!=='sweet'&&!force){ yumSinceVoice++; if(yumSinceVoice<2) return; }
    yumSinceVoice=0; S.mmm(kind==='sweet'?p*1.12:p);
  } else if(kind==='spicy'){ yumSinceVoice=0; S.ahh(p*1.25); }
  else if(kind==='sour'){ yumSinceVoice=0; S.sourSnd(p); }
}

/* ---------- 시청자 수 + 왼쪽 채팅 (글자 없이 동물 얼굴과 이모지) ---------- */
let vShown=0, vTimer=0;
function viewersGain(n){
  if(!n) return; viewers+=n;
  clearInterval(vTimer);
  vTimer=setInterval(()=>{ const d=viewers-vShown; if(d<=0){clearInterval(vTimer);return;} vShown+=Math.max(1,Math.ceil(d/6)); const e=$('#vnum'); if(e) e.textContent=vShown; },50);
  const v=$('#viewers'); if(v){ v.classList.remove('pop'); void v.offsetWidth; v.classList.add('pop'); }
  const x=CAMX+16+70; floaters(x,96,'heart',['#ff6f9d','#ffb0c8','#ffe45c'],LOWFX?1:Math.min(4,1+(n>>1)),50,110,900,[22,34]);
}
function hudViewers(){ const v=$('#viewers'); if(!v) return; v.style.display=['kchoose','kbuild','feed','setup'].includes(screen)?'flex':'none'; v.style.left=(CAMX+16)+'px'; }
function hudChat(){
  const el=$('#chat'); if(!el) return;
  const on=['kchoose','kbuild','feed','setup'].includes(screen);
  el.style.display=on?'block':'none';
  el.style.left=(CAMX+16)+'px'; el.style.top='108px'; el.style.height='540px';
  if(on) startChat(); else stopChat();
}
const AVAS=[
  {bg:'#ffd6a8', svg:'<circle cx="24" cy="26" r="14" fill="#ffb577"/><circle cx="10" cy="12" r="8" fill="#ffb577"/><circle cx="38" cy="12" r="8" fill="#ffb577"/><circle cx="10" cy="12" r="4" fill="#ffd6a8"/><circle cx="38" cy="12" r="4" fill="#ffd6a8"/><circle cx="19" cy="24" r="2.2" fill="#3a2a20"/><circle cx="29" cy="24" r="2.2" fill="#3a2a20"/><ellipse cx="24" cy="29" rx="3" ry="2" fill="#e8896a"/><path d="M20 33c2 2 6 2 8 0" fill="none" stroke="#3a2a20" stroke-width="1.4" stroke-linecap="round"/>'},
  {bg:'#ffe0ef', svg:'<circle cx="24" cy="28" r="13" fill="#fff"/><path d="M12 18l-2-10 10 6M36 18l2-10-10 6" fill="#fff"/><path d="M12 18l-2-10 10 6M36 18l2-10-10 6" fill="none" stroke="#f5b4d0" stroke-width="2"/><circle cx="19" cy="26" r="2" fill="#3a2a20"/><circle cx="29" cy="26" r="2" fill="#3a2a20"/><ellipse cx="24" cy="30" rx="2.4" ry="1.6" fill="#ff8fb5"/><path d="M20 34c2.4 2 6 2 8 0" fill="none" stroke="#3a2a20" stroke-width="1.3" stroke-linecap="round"/>'},
  {bg:'#d9f0ff', svg:'<ellipse cx="24" cy="28" r="13" ry="12" fill="#8fd3ff"/><ellipse cx="24" cy="31" r="8" ry="6" fill="#fff"/><circle cx="9" cy="22" r="5" fill="#8fd3ff"/><circle cx="39" cy="22" r="5" fill="#8fd3ff"/><circle cx="19" cy="26" r="2" fill="#3a2a20"/><circle cx="29" cy="26" r="2" fill="#3a2a20"/><ellipse cx="24" cy="31" rx="3.5" ry="2.4" fill="#ffb0c8"/>'},
  {bg:'#fff4c8', svg:'<circle cx="24" cy="26" r="13" fill="#ffe45c"/><path d="M14 16l-8 2 8 4M34 16l8 2-8 4" fill="#ffe45c" stroke="#f0c830" stroke-width="1"/><circle cx="19" cy="24" r="2" fill="#3a2a20"/><circle cx="29" cy="24" r="2" fill="#3a2a20"/><ellipse cx="24" cy="30" rx="3" ry="2.2" fill="#f0a020"/><path d="M20 34c2 2 6 2 8 0" fill="none" stroke="#3a2a20" stroke-width="1.3" stroke-linecap="round"/>'},
  {bg:'#e8e8e8', svg:'<circle cx="11" cy="14" r="6" fill="#3a2a20"/><circle cx="37" cy="14" r="6" fill="#3a2a20"/><circle cx="11" cy="14" r="3" fill="#fff"/><circle cx="37" cy="14" r="3" fill="#fff"/><circle cx="24" cy="26" r="13" fill="#fff"/><circle cx="19" cy="24" r="2.2" fill="#3a2a20"/><circle cx="29" cy="24" r="2.2" fill="#3a2a20"/><ellipse cx="24" cy="29" rx="2.6" ry="2" fill="#3a2a20"/><path d="M20 33c2 2 6 2 8 0" fill="none" stroke="#3a2a20" stroke-width="1.3" stroke-linecap="round"/>'},
  {bg:'#ffe3c8', svg:'<ellipse cx="24" cy="28" r="13" ry="12" fill="#ffb15a"/><path d="M8 16l8 8M40 16l-8 8" stroke="#ffb15a" stroke-width="7" stroke-linecap="round"/><circle cx="19" cy="26" r="2" fill="#3a2a20"/><circle cx="29" cy="26" r="2" fill="#3a2a20"/><ellipse cx="24" cy="31" rx="3.2" ry="2" fill="#3a2a20"/><path d="M16 22c2-4 14-4 16 0" fill="none" stroke="#3a2a20" stroke-width="1.2"/>'},
  {bg:'#e6f7e4', svg:'<circle cx="24" cy="28" r="13" fill="#8fd98a"/><ellipse cx="12" cy="14" rx="5" ry="7" fill="#8fd98a"/><ellipse cx="36" cy="14" rx="5" ry="7" fill="#8fd98a"/><circle cx="19" cy="26" r="2.4" fill="#fff"/><circle cx="29" cy="26" r="2.4" fill="#fff"/><circle cx="19.4" cy="26.4" r="1.2" fill="#3a2a20"/><circle cx="29.4" cy="26.4" r="1.2" fill="#3a2a20"/><ellipse cx="24" cy="32" rx="3" ry="2" fill="#e8896a"/>'},
  {bg:'#ffd9e4', svg:'<circle cx="24" cy="27" r="13" fill="#ffb0c8"/><ellipse cx="12" cy="16" rx="6" ry="7" fill="#ffb0c8"/><ellipse cx="36" cy="16" rx="6" ry="7" fill="#ffb0c8"/><circle cx="19" cy="26" r="2" fill="#3a2a20"/><circle cx="29" cy="26" r="2" fill="#3a2a20"/><ellipse cx="24" cy="31" rx="3.4" ry="2.4" fill="#e8896a"/><path d="M20 35c2 1.6 6 1.6 8 0" fill="none" stroke="#3a2a20" stroke-width="1.2" stroke-linecap="round"/>'}
];
const CHAT_EMO={
  idle:['❤️','👍','⭐','👏','🍓','😋'],
  topping:['👀','✨','😍','👏','❤️'],
  eat:['😋','🤤','❤️','👍','⭐'],
  spicy:['🔥','🥵','😅'],
  cold:['🥶','🍦','😮'],
  done:['🎉','👏','❤️','⭐','😋','🥳']
};
let chatOn=false, chatLines=0, chatNext=0, chatMood='idle';
function startChat(){ if(chatOn) return; chatOn=true; chatNext=performance.now()+400; }
function stopChat(){ chatOn=false; const el=$('#chat'); if(el) el.innerHTML=''; chatLines=0; }
function chatBurst(kind,n){
  if(!['kchoose','kbuild','feed','setup'].includes(screen)) return;
  if(!chatOn) startChat(); chatMood=kind;
  const c=LOWFX?Math.min(n,2):n;
  for(let i=0;i<c;i++) setTimeout(()=>pushChat(kind), i*160);
  if(kind!=='idle') setTimeout(()=>{ if(chatMood===kind) chatMood='idle'; }, 2600);
}
function pushChat(kind){
  const box=$('#chat'); if(!box) return;
  if(!chatOn && !['kchoose','kbuild','feed','setup'].includes(screen)) return;
  const cap=LOWFX?3:6; if(chatLines>=cap) return;
  const av=AVAS[(Math.random()*AVAS.length)|0];
  const pool=CHAT_EMO[kind]||CHAT_EMO.idle;
  const emo=pool[(Math.random()*pool.length)|0];
  const row=document.createElement('div'); row.className='cline';
  row.innerHTML=`<div class="cav" style="background:${av.bg}"><svg viewBox="0 0 48 48">${av.svg}</svg></div><div class="cbub">${emo}</div>`;
  const y0=460+Math.random()*40, drift=(Math.random()-.5)*16;
  row.style.top=y0+'px'; row.style.opacity='0';
  box.appendChild(row); chatLines++;
  const dur=LOWFX?3800:R(4600,6200);
  const rise=380+Math.random()*80;
  row.animate([
    {transform:`translate3d(${drift}px,0,0) scale(.86)`,opacity:0},
    {transform:`translate3d(${drift}px,-40px,0) scale(1)`,opacity:1,offset:.12},
    {transform:`translate3d(${drift}px,-${rise*.7}px,0) scale(1)`,opacity:1,offset:.72},
    {transform:`translate3d(${drift}px,-${rise}px,0) scale(.94)`,opacity:0}
  ],{duration:dur,easing:'linear',fill:'forwards'});
  setTimeout(()=>{ row.remove(); chatLines=Math.max(0,chatLines-1); },dur);
}
function chatTick(now){
  if(!chatOn) return;
  if(now>=chatNext){
    pushChat(chatMood==='idle'?'idle':chatMood);
    chatNext=now+(LOWFX?R(1600,2200):R(1000,1500));
  }
}

function goMap(){ goKitchen(); }
function enterPantry(){
  while(items.length) removeItem(items[0]);
  const c=chars.saeromi; if(c){c.fed=0;c.full=false;c.lock=false;c.busy=false;c.happy=0;setFrame(c,'base');}
  hideKitchen(); buildPanel(); goSetup();
}
$('#chars').style.pointerEvents='auto';




/* ---------- 만족 효과 보강 ---------- */
const LOWFX=((navigator.hardwareConcurrency||8)<=4)||((navigator.deviceMemory||8)<=3);
function sparkleMouth(x,y){
  const n=LOWFX?4:7;
  for(let i=0;i<n;i++){const s=R(18,34), a=R(0,Math.PI*2), d=R(70,130);
    const e=fxEl(`<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" fill="${['#fff7b0','#ffffff','#ffd6ec'][i%3]}" stroke="#ffd24a" stroke-width=".8"/></svg>`,s,s);
    const px=x+Math.cos(a)*d-s/2, py=y+Math.sin(a)*d*.7-s/2-20;
    run(e,[{transform:`translate3d(${px}px,${py}px,0) scale(0) rotate(0)`,opacity:0},{transform:`translate3d(${px}px,${py}px,0) scale(1.2) rotate(45deg)`,opacity:1,offset:.4},{transform:`translate3d(${px}px,${py-24}px,0) scale(0) rotate(90deg)`,opacity:0}],{duration:R(650,900),delay:i*70,easing:'ease-out'});}
}
function miniCheer(c,mx,my){
  S.sparkle(); ring(mx,my,'#ffd24a'); floaters(mx,my-60,'star',['#ffd93b','#fff','#7de27f'],LOWFX?4:7,150,190,950,[22,38]);
  c.happy=Math.max(c.happy,.9); setTimeout(()=>{ if(c.happy>.85) c.happy=0; },650);
}
function hideKitchen(){ const k=$('#kitchen'); if(k){ k.classList.remove('show'); $('#kchoose').classList.remove('show'); $('#kbuild').classList.remove('show'); } }

/* ---------- 만들기 부엌 : 바탕 고르고 → 토핑을 끌어서 놓고 → 완성하면 먹방! (글자·실패·타이머 없음) ---------- */
const TOP_SRC=id=>id.startsWith('f:')?`img/f/${id.slice(2)}.webp`:`img/b/t_${id}.webp`;
const BUILDERS=[
  {id:'parfait',reach:150,emo:'sweet',snd:'melt',plate:false,size:104,
   tops:['scoop','choco','f:strawberry','banana','syrup','sprinkles','f:cherry','cream','wafer'],silly:['f:french_fries','f:broccoli']},
  {id:'cake',reach:100,emo:'sweet',snd:'soft',plate:true,size:100,
   tops:['cream','f:strawberry','candle','choco','blueberry','f:cherry','f:macaron','sprinkles'],silly:['f:broccoli']},
  {id:'pizza',reach:100,emo:'yum',snd:'chewy',plate:false,size:96,
   tops:['mozza','pepperoni','mushroom','olive','pepper','pineapple','corn'],silly:['gummy','f:strawberry']},
  {id:'sandwich',reach:120,emo:'yum',snd:'soft',plate:true,size:150,
   tops:['lettuce','tomato','cheese','ham','egg','cucumber','bread'],silly:['f:strawberry','gummy']},
  {id:'taco',reach:100,emo:'yum',snd:'crisp',plate:true,size:100,
   tops:['meat','cheese_shred','lettuce','tomato','avocado','corn'],silly:['gummy','f:banana','scoop']},
  {id:'salad',reach:100,emo:'yum',snd:'crunch',plate:false,size:96,
   tops:['cherry_tomato','cucumber','corn','boiled_egg','f:carrot','f:broccoli','avocado'],silly:['candle','f:donut']}
];
const BMAP=Object.fromEntries(BUILDERS.map(b=>[b.id,b]));
const KB={w:420,cx:780,bottom:800};
const MAXTOP=24, LIFT=40;
let kcur=null, ktops=[], kbaseBox=null, kbaseImg=null, customN=0, fromKitchen=false, kbusy=false, khand=null, khandShown=false;
function kitchenEl(){return $('#kitchen');}
function buildKChoose(){
  const box=$('#kchoose'); box.innerHTML='';
  const visL=CAMX+16+214+12, visR=SW-CAMX-20;
  const avail=Math.max(700,visR-visL);
  const cols=avail>=(232*4+24*3)?4:3;
  const tw=Math.min(250,Math.floor((avail-14*(cols-1))/cols));
  const gap=Math.max(10, Math.floor((avail-tw*cols)/Math.max(1,cols-1)));
  const pos=i=>{ const r=Math.floor(i/cols), c=i%cols;
    const first=Math.min(cols,7), rest=7-first;
    const count=r===0?first:(r===1?Math.min(cols,rest):Math.max(1,rest-cols));
    const rowW=count*tw+(count-1)*gap;
    const ox=visL+Math.max(0,(avail-rowW)/2);
    return [ox+c*(tw+gap), 150+r*(tw+28)];
  };
  BUILDERS.forEach((b,i)=>{
    const t=document.createElement('div'); t.className='ktile'; const [x,y]=pos(i); t.style.left=x+'px'; t.style.top=y+'px'; t.style.width=tw+'px'; t.style.height=tw+'px';
    t.style.animationDelay=(i*0.18)+'s';
    const im=new Image(); im.src=`img/b/base_${b.id}.webp`; im.alt=''; t.appendChild(im);
    b.tops.slice(0,3).forEach((tp,k)=>{const s=new Image(); s.src=TOP_SRC(tp); s.className='kmini'; s.style.left=(18+k*70)+'px'; t.appendChild(s);});
    t.addEventListener('pointerup',()=>{ if(screen==='kchoose') startBuild(b.id); });
    box.appendChild(t);
  });
  // 보조 모드: 완성된 음식 50가지 그대로 먹이기
  const p=document.createElement('div'); p.className='ktile pantry'; const [x,y]=pos(6); p.style.left=x+'px'; p.style.top=y+'px'; p.style.width=tw+'px'; p.style.height=tw+'px'; p.style.animationDelay='1.2s';
  [['hamburger',16,34],['donut',130,26],['ice_cream',72,118]].forEach(([id,l,tp])=>{const im=new Image(); im.src=`img/f/${id}.webp`; im.className='pi'; im.style.left=l+'px'; im.style.top=tp+'px'; im.style.maxWidth='84px'; im.style.maxHeight='84px'; p.appendChild(im);});
  p.addEventListener('pointerup',()=>{ if(screen==='kchoose') enterPantry(); });
  box.appendChild(p);
}
function goKitchen(){
  screen='kchoose'; fromKitchen=false; kcur=null; kbusy=false; clearFeedHint(); cancelKdrag();
  while(items.length) removeItem(items[0]);
  $('#panel').classList.add('hide'); show('#go',false);
  show('#kitbtn',false); show('#back',false);
  if(chars.saeromi) chars.saeromi.el.style.display='none';
  kitchenEl().classList.add('show'); $('#kchoose').classList.add('show'); $('#kbuild').classList.remove('show');
  buildKChoose(); applyHUD(); S.pop();
}
async function startBuild(id){
  const b=BMAP[id]; kcur=b; ktops=[]; screen='kbuild'; cancelKdrag(); khandShown=false;
  $('#kchoose').classList.remove('show'); $('#kbuild').classList.add('show'); show('#go',false); show('#back',true);
  const lay=$('#klayer'); lay.innerHTML='';
  const im=await getImg(`img/b/base_${id}.webp`); kbaseImg=im;
  const sc=KB.w/Math.max(im.naturalWidth,im.naturalHeight); const w=im.naturalWidth*sc,h=im.naturalHeight*sc;
  kbaseBox={x:KB.cx-w/2,y:KB.bottom-h,w,h};
  if(b.plate){ const pl=new Image(); pl.src='img/f/plate.webp'; pl.className='kplate'; const pw=Math.max(w,h)*1.25, ph=pw*514/652;
    pl.style.cssText=`left:${KB.cx-pw/2}px;top:${KB.bottom-ph*.62}px;width:${pw}px;height:${ph}px`; lay.appendChild(pl); }
  const be=new Image(); be.src=im.src; be.className='kbase'; be.style.cssText=`left:${kbaseBox.x}px;top:${kbaseBox.y}px;width:${w}px;height:${h}px`;
  lay.appendChild(be);
  be.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'scale(1)'}],{duration:520,easing:'cubic-bezier(.3,1.5,.5,1)'});
  S.plop();
  const g=$('#kgrid'); g.innerHTML='';
  [...b.tops,...b.silly].forEach(tp=>{
    const t=document.createElement('div'); t.className='ktop'+(b.silly.includes(tp)?' silly':''); t.dataset.tp=tp;
    const ti=new Image(); ti.src=TOP_SRC(tp); ti.alt=''; t.appendChild(ti); g.appendChild(t);
  });
  const c=activeChar(); if(c){ c.el.style.display='block'; placeChars('kitchen',true); setFrame(c,'yummy'); c.happy=.6; squash(c,1.4); setTimeout(()=>{c.happy=0; if(screen==='kbuild')setFrame(c,'base');},700); }
  applyHUD();
  setTimeout(showKHand,900);
}
// 처음에는 손가락이 "끌어서 놓아요"를 알려줘요 (한 번 끌면 사라짐)
function showKHand(){
  if(screen!=='kbuild'||khandShown||ktops.length) return;
  const cell=$('#kgrid .ktop'); if(!cell||!kbaseBox) return;
  const r=cell.getBoundingClientRect(); const [x0,y0]=toStage(r.left+r.width/2,r.top+r.height/2);
  const x1=kbaseBox.x+kbaseBox.w*.5, y1=kbaseBox.y+kbaseBox.h*.45;
  const d=document.createElement('div'); d.className='khand'; d.innerHTML=HAND_SVG; $('#klayer').appendChild(d); khand=d;
  d.animate([{transform:`translate3d(${x0-20}px,${y0-6}px,0)`,opacity:0},{transform:`translate3d(${x0-20}px,${y0-6}px,0) scale(.88)`,opacity:1,offset:.15},{transform:`translate3d(${x1-20}px,${y1-6}px,0) scale(.88)`,opacity:1,offset:.7},{transform:`translate3d(${x1-20}px,${y1-6}px,0) scale(1)`,opacity:0}],{duration:2200,iterations:Infinity,easing:'ease-in-out'});
}
function hideKHand(){ khandShown=true; if(khand){ khand.remove(); khand=null; } }

/* --- 끌어서 놓기: 놓은 그 자리에 올라가요. 가까운 표면에 살짝 자석처럼 붙고, 바깥에 놓으면 통통 튀며 돌아가요 --- */
function topSize(tp){
  const b=kcur; let size=b.size*(tp.startsWith('f:')?1.05:1); if(tp==='bread') size=kbaseBox.w*.8; if(tp==='candle') size*=1.15; return size;
}
function maskFn(excl){
  const K=.25, W=400, H=225; const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d',{willReadFrequently:true}); g.scale(K,K);
  g.drawImage(kbaseImg,kbaseBox.x,kbaseBox.y,kbaseBox.w,kbaseBox.h);
  for(const t of ktops){ if(t===excl) continue; g.save(); g.translate(t.x,t.y); g.rotate(t.rot*Math.PI/180); g.drawImage(t.im,-t.w/2,-t.h/2,t.w,t.h); g.restore(); }
  const d=g.getImageData(0,0,W,H).data;
  return (x,y)=>{ const ix=Math.round(x*K), iy=Math.round(y*K); return ix>=0&&iy>=0&&ix<W&&iy<H&&d[(iy*W+ix)*4+3]>40; };
}
function magnet(px,py,excl){
  const hit=maskFn(excl); if(hit(px,py)) return [px,py];
  const R=kcur.reach||100;
  for(let r=6;r<=R;r+=6){ for(let a=0;a<28;a++){ const an=a*Math.PI/14+r*.3; const x=px+Math.cos(an)*r, y=py+Math.sin(an)*r; if(hit(x,y)) return [x,y]; } }
  return null;
}
let kd=null;
function cancelKdrag(){ if(kd){ if(kd.ghost) kd.ghost.remove(); if(kd.placed&&kd.placed.el) kd.placed.el.style.opacity=1; kd=null; } }
const kb=$('#kbuild');
function trayCellCenter(tp){ const c=[...$$('#kgrid .ktop')].find(e=>e.dataset.tp===tp); if(!c) return [1200,400]; const r=c.getBoundingClientRect(); return toStage(r.left+r.width/2,r.top+r.height/2); }
kb.addEventListener('pointerdown',e=>{
  if(screen!=='kbuild'||kbusy||kd||!kcur) return;
  const [px,py]=toStage(e.clientX,e.clientY);
  let tp=null, placed=null, cell=e.target.closest&&e.target.closest('.ktop');
  if(cell) tp=cell.dataset.tp;
  else { // 이미 올린 토핑 집기 (손가락이 굵으니 넉넉하게)
    for(let i=ktops.length-1;i>=0;i--){ const t=ktops[i]; if(Math.abs(px-t.x)<t.w/2+26&&Math.abs(py-t.y)<t.h/2+26){ placed=t; break; } }
    if(!placed) return; tp=placed.tp;
  }
  e.preventDefault(); hideKHand();
  try{kb.setPointerCapture(e.pointerId);}catch(err){}
  const size=topSize(tp);
  kd={tp,placed,pid:e.pointerId,cell,size,ghost:null,ox:0,oy:-LIFT,px,py,vx:0,lastx:px,t0:performance.now(),moved:false,sx:px,sy:py};
  if(placed){ kd.ox=Math.max(-50,Math.min(50,placed.x-px)); kd.oy=Math.max(-50,Math.min(50,placed.y-py)); }
  getImg(TOP_SRC(tp)).then(im=>{
    if(!kd||kd.pid!==e.pointerId) return;
    const sc=size/Math.max(im.naturalWidth,im.naturalHeight); const w=im.naturalWidth*sc,h=im.naturalHeight*sc;
    const g=new Image(); g.src=im.src; g.className='kghost'; g.style.width=w+'px'; g.style.height=h+'px'; $('#klayer').appendChild(g);
    kd.ghost=g; kd.gw=w; kd.gh=h; kd.im=im; if(placed){ placed.el.style.opacity=0; }
    moveGhost(); S.tap();
    g.animate([{opacity:0,scale:'.8'},{opacity:1,scale:'1'}],{duration:120});
  });
  if(cell) cell.animate([{transform:'scale(1)'},{transform:'scale(.9)'},{transform:'scale(1)'}],{duration:200});
});
function moveGhost(){
  if(!kd||!kd.ghost) return; const x=kd.px+kd.ox, y=kd.py+kd.oy; kd.gx=x; kd.gy=y;
  const rot=Math.max(-18,Math.min(18,kd.vx*.6));
  kd.ghost.style.transform=`translate3d(${x-kd.gw/2}px,${y-kd.gh/2}px,0) scale(1.14) rotate(${rot}deg)`;
}
kb.addEventListener('pointermove',e=>{
  if(!kd||e.pointerId!==kd.pid) return; e.preventDefault();
  const [px,py]=toStage(e.clientX,e.clientY); kd.vx=kd.vx*.7+(px-kd.lastx)*.3; kd.lastx=px; kd.px=px; kd.py=py;
  if(Math.hypot(px-kd.sx,py-kd.sy)>8) kd.moved=true;
  moveGhost();
});
document.addEventListener('touchmove',e=>{ if(kd) e.preventDefault(); },{passive:false});
async function kEnd(e){
  if(!kd||e.pointerId!==kd.pid) return; const d=kd; kd=null;
  try{kb.releasePointerCapture(e.pointerId);}catch(err){}
  if(!d.ghost){ if(d.placed&&d.placed.el) d.placed.el.style.opacity=1; return; }
  const gx=d.gx, gy=d.gy;
  const cancelled=e.type==='pointercancel';
  const full=!d.placed&&ktops.length>=MAXTOP;
  const snap=(cancelled||(!d.moved&&!d.placed))?null:(full?null:magnet(gx,gy,d.placed||null));
  if(snap){ await dropTopping(d,snap); }
  else { await bounceBack(d,full); }
}
kb.addEventListener('pointerup',kEnd); kb.addEventListener('pointercancel',kEnd);
async function bounceBack(d,full){
  // 바깥에 놓으면 통통 튀며 트레이로 돌아가요 (이미 올린 토핑이면 트레이로 돌아가며 치워져요)
  const g=d.ghost, w=d.gw, h=d.gh; const [tx,ty]=trayCellCenter(d.tp); const x0=d.gx, y0=d.gy;
  if(d.placed){ const i=ktops.indexOf(d.placed); if(i>=0) ktops.splice(i,1); d.placed.el.remove(); if(!ktops.length) show('#go',false); }
  if(full){ S.shake(); } else S.pop();
  g.style.filter='drop-shadow(0 6px 5px rgba(90,40,10,.3))';
  await anim(520,(e)=>{ const x=x0+(tx-x0)*e, hop=Math.abs(Math.sin(e*Math.PI*2.5))*(1-e)*90; const y=y0+(ty-y0)*e-hop; const sq=1+Math.sin(e*Math.PI*5)*(1-e)*.12;
    g.style.transform=`translate3d(${x-w/2}px,${y-h/2}px,0) scale(${(1.14-.2*e)*sq},${(1.14-.2*e)/sq}) rotate(${Math.sin(e*20)*(1-e)*10}deg)`; },t=>t);
  g.remove(); if(d.cell) d.cell.animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:240}); S.plop();
}
async function dropTopping(d,[x,y]){
  const b=kcur, tp=d.tp, g=d.ghost, w=d.gw, h=d.gh; const gx=d.gx, gy=d.gy;
  let t=d.placed;
  const rot=tp==='candle'?R(-4,4):(tp==='bread'?-9+R(-3,3):(t?t.rot:R(-25,25)));
  if(t){ ktops.splice(ktops.indexOf(t),1); } 
  else { const el=new Image(); el.src=d.im.src; el.className='ktopping'; el.style.width=w+'px'; el.style.height=h+'px'; t={tp,x,y,w,h,rot,el,im:d.im,silly:b.silly.includes(tp)}; }
  t.x=x; t.y=y; t.rot=rot; t.el.style.opacity=0; $('#klayer').appendChild(t.el); ktops.push(t);
  const el=t.el; el.style.transform=`translate3d(${x-w/2}px,${y-h/2}px,0) rotate(${rot}deg)`;
  S.whoosh();
  await anim(150,(e)=>{ const xx=gx+(x-gx)*e, yy=gy+(y-gy)*e; g.style.transform=`translate3d(${xx-w/2}px,${yy-h/2}px,0) scale(${1.14-.14*e}) rotate(${rot*e}deg)`; },ease.in);
  g.remove(); el.style.opacity=1;
  S.pop(); S.plop();
  floaters(x,y-h/3,'star',['#ffe45c','#fff','#ff9ec4'],LOWFX?2:4,60,70,620,[14,26]);
  viewersGain(t.silly?3:1); chatBurst('topping',t.silly?(LOWFX?1:2):1);
  const be=$('#klayer .kbase'); if(be) be.animate([{transform:'scale(1,1)'},{transform:'scale(1.03,.96)'},{transform:'scale(1,1)'}],{duration:260});
  const c=activeChar();
  if(c&&!c.busy&&screen==='kbuild'){
    if(t.silly){ setFrame(c,'yummy'); S.giggle(); c.shake=.5; squash(c,1.8); floaters(c.cx,c.b-430,'heart',['#ffb0c8','#ffe45c'],3,70,90,700); setTimeout(()=>{if(screen==='kbuild')setFrame(c,'base');},650); }
    else if(Math.random()<.45){ setFrame(c,'open'); c.happy=.4; setTimeout(()=>{c.happy=0; if(screen==='kbuild')setFrame(c,'base');},420); }
  }
  show('#go',true);
  await anim(420,(e)=>{const q=Math.sin(e*Math.PI*2.2)*(1-e)*.26; el.style.transform=`translate3d(${x-w/2}px,${y-h/2}px,0) rotate(${rot}deg) scale(${1+q},${1-q})`;},t2=>t2);
}
// 테스트·호환용: 좌표에 바로 올리기 (손가락 끌기와 같은 길을 지나요)
async function addTopping(tp,from,dropAt){
  if(!kcur||screen!=='kbuild') return; const im=await getImg(TOP_SRC(tp)); const size=topSize(tp);
  const sc=size/Math.max(im.naturalWidth,im.naturalHeight); const w=im.naturalWidth*sc,h=im.naturalHeight*sc;
  const g=new Image(); g.src=im.src; g.className='kghost'; g.style.width=w+'px'; g.style.height=h+'px'; $('#klayer').appendChild(g);
  const at=dropAt||[kbaseBox.x+kbaseBox.w/2,kbaseBox.y+kbaseBox.h/2]; const snap=magnet(at[0],at[1],null);
  const d={tp,placed:null,ghost:g,gw:w,gh:h,gx:at[0],gy:at[1],im,cell:null};
  if(snap) await dropTopping(d,snap); else await bounceBack(d,false);
}

/* 완성! 그림을 한 장으로 합쳐서 한 입씩 먹을 수 있게 */
function biteCanvas(src,bites){
  const c=document.createElement('canvas'); c.width=src.width; c.height=src.height; const x=c.getContext('2d'); x.drawImage(src,0,0);
  const d=x.getImageData(0,0,c.width,c.height).data; let sx=0,sy=0,n=0;
  for(let yy=0;yy<c.height;yy+=4)for(let xx=0;xx<c.width;xx+=4){ if(d[(yy*c.width+xx)*4+3]>128){sx+=xx;sy+=yy;n++;} }
  const cx=n?sx/n:c.width/2, cy=n?sy/n:c.height/2, S0=1.25*Math.sqrt(n*16);
  x.globalCompositeOperation='destination-out';
  for(const [deg,rf] of bites){
    const a=deg*Math.PI/180; let t=0;
    for(let k=0;k<Math.max(c.width,c.height);k++){const px=Math.round(cx+Math.cos(a)*k), py=Math.round(cy+Math.sin(a)*k);
      if(px<0||py<0||px>=c.width||py>=c.height) break; if(d[(py*c.width+px)*4+3]>128) t=k;}
    const px=cx+Math.cos(a)*t*.93, py=cy+Math.sin(a)*t*.93, r=rf*S0, tx=-Math.sin(a), ty=Math.cos(a);
    for(const [off,rr] of [[0,1],[-.95,.72],[.95,.72],[-1.7,.5],[1.7,.5]]){ x.beginPath(); x.arc(px+tx*off*r,py+ty*off*r,r*rr,0,Math.PI*2); x.fill(); }
  }
  return c;
}
async function finishBuild(){
  if(screen!=='kbuild'||!ktops.length||kbusy||kd) return; kbusy=true; S.tap(); show('#go',false); hideKHand();
  const b=kcur, B=kbaseBox;
  let x0=B.x,y0=B.y,x1=B.x+B.w,y1=B.y+B.h;
  ktops.forEach(t=>{x0=Math.min(x0,t.x-t.w*.75);y0=Math.min(y0,t.y-t.h*.75);x1=Math.max(x1,t.x+t.w*.75);y1=Math.max(y1,t.y+t.h*.75);});
  const pad=6, W=Math.ceil(x1-x0+pad*2), H=Math.ceil(y1-y0+pad*2);
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const g=cv.getContext('2d');
  const bimg=await getImg(`img/b/base_${b.id}.webp`); g.drawImage(bimg,B.x-x0+pad,B.y-y0+pad,B.w,B.h);
  for(const t of ktops){ const im=await getImg(TOP_SRC(t.tp)); g.save(); g.translate(t.x-x0+pad,t.y-y0+pad); g.rotate(t.rot*Math.PI/180); g.drawImage(im,-t.w/2,-t.h/2,t.w,t.h); g.restore(); }
  const dd=g.getImageData(0,0,W,H).data; let a0=W,b0=H,a1=0,b1=0;
  for(let yy=0;yy<H;yy+=2)for(let xx=0;xx<W;xx+=2){ if(dd[(yy*W+xx)*4+3]>10){a0=Math.min(a0,xx);b0=Math.min(b0,yy);a1=Math.max(a1,xx);b1=Math.max(b1,yy);} }
  const cw=Math.max(8,a1-a0+4), ch=Math.max(8,b1-b0+4); const out=document.createElement('canvas'); out.width=cw; out.height=ch; out.getContext('2d').drawImage(cv,a0-2,b0-2,cw,ch,0,0,cw,ch);
  // 크게 한입씩 4번 (큰 한입 → 더 큰 한입 …)
  const f1=biteCanvas(out,[[-38,.2]]), f2=biteCanvas(f1,[[-142,.24]]), f3=biteCanvas(f2,[[40,.26],[200,.22]]);
  const srcs=[out,f1,f2,f3].map(c=>c.toDataURL('image/png'));
  const id='custom_'+(++customN);
  const def={id,kind:'커스텀',snd:b.snd,plate:b.plate,emo:b.emo,custom:true,builder:b.id,srcs,silly:ktops.some(t=>t.silly),box:cw>ch*1.25?460:(cw>ch?400:380)};
  FOOD[id]=def;
  S.cheer(); confetti(LOWFX?10:18); floaters(KB.cx,B.y,'star',['#ffd93b','#fff','#ff9ec4'],10,200,200,1000,[26,44]); viewersGain(6);
  const c=activeChar(); if(c){ setFrame(c,'yummy'); c.happy=1; squash(c,2); }
  await wait(900);
  $('#klayer').innerHTML=''; ktops=[]; kitchenEl().classList.remove('show'); $('#kbuild').classList.remove('show');
  if(c) c.happy=0;
  while(items.length) removeItem(items[0]);
  const it=await makeItem(id); it.slot=9; items.push(it);
  const [hx,hy]=homeOf(it); put(it,KB.cx,B.y+B.h/2,.9,0,1); if(it.pl) putPlate(it,0);
  fromKitchen=true; screen='feed'; placeChars('feed',false); applyHUD();
  $('#panel').classList.add('hide'); show('#back',true); show('#kitbtn',false);
  await anim(520,(e)=>put(it,KB.cx+(hx-KB.cx)*e,(B.y+B.h/2)+(hy-B.y-B.h/2)*e-Math.sin(e*Math.PI)*90,.9+.1*e,0),ease.inOut);
  S.plop(); if(it.pl) putPlate(it,1); floaters(hx,hy-it.h/2,'star',['#ffe45c','#fff'],5,80,80,600,[16,28]);
  if(c) setFrame(c,'base');
  kbusy=false; showFeedHint(it);
}
$('#kitbtn').addEventListener('pointerup',()=>{ if(screen==='pick'||screen==='start') return; S.tap(); goKitchen(); });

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
  chatTick(now);
  if(decoOn) for(const o of decos){const t=now/1000, j=Math.abs(Math.sin(t*2.6+o.ph))*-26; const sq=1+(j===0?0:0);
    o.d.style.transform=`translate3d(${o.x-o.w/2}px,${o.y-o.h+j}px,0) rotate(${Math.sin(t*2.6+o.ph)*4}deg)`;}
  requestAnimationFrame(decoTick);
}

/* ---------- 시작 ---------- */
async function boot(){
  buildStars();
  const need=[getImg('img/bg/bg.webp'),getImg('img/bg/table_front.webp'),...FRAMES.map(f=>getImg(`img/c/saeromi_${f}.webp`)),getImg('img/f/plate.webp')];
  let got=0; const bar=$('#load .bar'); need.forEach(p=>p.then(()=>{ got++; if(bar) bar.style.setProperty('--p',Math.round(100*got/need.length)+'%'); }));
  await Promise.all(need);
  makeChar('saeromi'); layoutReady=true; loadSave(); placeChars('start',true); applyHUD();
  { const ki=$('#kitbtn img'); if(ki) ki.src='img/b/base_parfait.webp'; }
  await buildPanel(); await startDeco();
  $('#panel').classList.add('hide'); show('#kitbtn',false);
  stage.style.visibility='visible';
  requestAnimationFrame(tick); requestAnimationFrame(decoTick);
  const l=$('#load'); l.style.opacity=0; setTimeout(()=>l.remove(),500);
  // 나머지 음식 그림은 뒤에서 미리 불러오기
  setTimeout(()=>FOODS.forEach(f=>[0,1,2].forEach(i=>getImg(`img/f/${f.id}${i?'_bite'+i:''}.webp`))),400);
  const bg=await getImg('img/bg/bg.webp');
  const u=$('#under'); if(u&&bg&&bg.src) u.style.backgroundImage='url('+bg.src+')';
  if('serviceWorker' in navigator && location.protocol.startsWith('http')){
    const hadCtl=!!navigator.serviceWorker.controller; // 처음 방문이면 이미 최신이라 다시 불러올 필요 없어요
    navigator.serviceWorker.register('sw.js').catch(()=>{});
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(!hadCtl||sessionStorage.getItem('swv')==='v7'||screen!=='start') return; // 놀고 있을 땐 다시 불러오지 않아요
      sessionStorage.setItem('swv','v7'); location.reload();
    });
  }
  fit();
}
window.__g={items,chars,FOODS,addFood,feed,goSetup,goFeed,goKitchen,goMap,enterPantry,get screen(){return screen;},set screen(v){screen=v;},get chosen(){return chosen;},get viewers(){return viewers;},get kbaseBox(){return kbaseBox;},magnet,makeSfx,get AC(){return AC;},mouth,K:()=>K,toStage,get CAMX(){return CAMX;},SW,SH,fit,speak,goKitchen,startBuild,addTopping,finishBuild,get ktops(){return ktops;},FOOD,BUILDERS};
boot();
})();
