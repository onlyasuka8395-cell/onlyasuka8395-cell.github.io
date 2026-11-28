/* 소리: 모두 Web Audio로 만든 소리 (파일 없음). makeSfx(ctx, out)로 어느 AudioContext에서도 쓸 수 있음 */
function makeSfx(ctx, out){
  const R=(a,b)=>a+Math.random()*(b-a);
  let nbuf=null;
  function noise(){
    if(nbuf) return nbuf;
    const n=ctx.sampleRate*1.5|0; nbuf=ctx.createBuffer(1,n,ctx.sampleRate);
    const d=nbuf.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; return nbuf;
  }
  function env(g,t,a,dur,peak){ // 부드러운 시작과 끝
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak,0.0002),t+a);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  }
  function ramp(p,t,dur,vals){ // 값 목록을 따라 부드럽게 변함
    p.setValueAtTime(vals[0],t); const s=dur/(vals.length-1);
    for(let i=1;i<vals.length;i++) p.linearRampToValueAtTime(vals[i],t+s*i);
  }
  function tone(t,o){
    const {f=[440],dur=.12,vol=.2,type='sine',a=.008,lp=0,vib=0,vibf=7}=o;
    const os=ctx.createOscillator(), g=ctx.createGain(); os.type=type;
    ramp(os.frequency,t,dur,f.length>1?f:[f[0],f[0]]);
    let node=os;
    if(lp){const b=ctx.createBiquadFilter(); b.type='lowpass'; b.frequency.value=lp; os.connect(b); node=b;}
    if(vib){const l=ctx.createOscillator(), lg=ctx.createGain(); l.frequency.value=vibf; lg.gain.value=vib; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t+dur+.05);}
    node.connect(g); g.connect(out); env(g,t,a,dur,vol); os.start(t); os.stop(t+dur+.05);
  }
  function nz(t,o){
    const {dur=.05,vol=.3,type='bandpass',f=[2500],q=1,a=.003,off=Math.random()}=o;
    const s=ctx.createBufferSource(); s.buffer=noise(); s.loop=true;
    const b=ctx.createBiquadFilter(); b.type=type; b.Q.value=q; ramp(b.frequency,t,dur,f.length>1?f:[f[0],f[0]]);
    const g=ctx.createGain(); s.connect(b); b.connect(g); g.connect(out); env(g,t,a,dur,vol);
    s.start(t,off*0.8); s.stop(t+dur+.05);
  }
  function voice(t,o){ // 아기 목소리 같은 소리(모음 소리 흉내)
    const {f0=[400,380],dur=.2,vol=.16,v1=[700,900],v2=[1200,1700],a=.02}=o;
    const os=ctx.createOscillator(); os.type='sawtooth'; ramp(os.frequency,t,dur,f0.length>1?f0:[f0[0],f0[0]]);
    const l=ctx.createOscillator(), lg=ctx.createGain(); l.frequency.value=6; lg.gain.value=f0[0]*0.012; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t+dur+.05);
    const g=ctx.createGain(); env(g,t,a,dur,vol);
    [[v1,5,1],[v2,7,.55]].forEach(([v,q,w])=>{
      const b=ctx.createBiquadFilter(); b.type='bandpass'; b.Q.value=q; ramp(b.frequency,t,dur,v.length>1?v:[v[0],v[0]]);
      const gg=ctx.createGain(); gg.gain.value=w*3; os.connect(b); b.connect(gg); gg.connect(g);
    });
    g.connect(out); os.start(t); os.stop(t+dur+.05);
  }
  const S={};
  S.tap=(t=ctx.currentTime)=>{tone(t,{f:[520,820],dur:.09,vol:.18,type:'triangle'});};
  S.pop=(t=ctx.currentTime)=>{tone(t,{f:[380,900],dur:.1,vol:.28,type:'sine'}); nz(t,{dur:.03,vol:.1,f:[3000],q:.8});};
  S.plop=(t=ctx.currentTime)=>{tone(t,{f:[300,120],dur:.14,vol:.3,type:'sine'}); nz(t,{dur:.05,vol:.12,f:[900],q:.6});};
  S.whoosh=(t=ctx.currentTime)=>{nz(t,{dur:.22,vol:.2,f:[500,1800,700],q:1.2,a:.06});};
  S.open=(t=ctx.currentTime)=>{voice(t,{f0:[330,420],dur:.18,vol:.1,v1:[500,850],v2:[1000,1300]});};
  S.nyam=(t=ctx.currentTime)=>{ // 냠
    const p=R(0.93,1.12);
    voice(t,{f0:[420*p,360*p],dur:.2,vol:.17,v1:[320,780,330],v2:[900,1300,950]});
  };
  S.yum=(t=ctx.currentTime)=>{ // 음~ 맛있어
    voice(t,{f0:[380,520,470],dur:.5,vol:.16,v1:[400,500,380],v2:[1000,1200,1000],a:.05});
    tone(t+.05,{f:[1300,1900],dur:.1,vol:.05,type:'sine'});
  };
  S.gulp=(t=ctx.currentTime)=>{
    tone(t,{f:[260,110],dur:.16,vol:.34,type:'sine',lp:700}); nz(t,{dur:.08,vol:.12,type:'lowpass',f:[500],q:.7});
    tone(t+.17,{f:[210,95],dur:.14,vol:.26,type:'sine',lp:600});
  };
  // 음식 소리 종류별 한 번 씹기
  const chew={
    crisp:(t,i)=>{ // 바삭
      const n=4+(i%2);
      for(let k=0;k<n;k++){const tt=t+k*R(.022,.04);
        nz(tt,{dur:R(.02,.045),vol:R(.35,.6),f:[R(3200,6500)],q:R(.8,1.6),a:.001});
        if(k%2==0) tone(tt,{f:[R(180,240),90],dur:.04,vol:.12,type:'triangle'});}
    },
    crunch:(t,i)=>{ // 아삭 (물기 있는 과일/채소)
      const n=3+(i%2);
      for(let k=0;k<n;k++){const tt=t+k*R(.03,.05);
        nz(tt,{dur:R(.03,.06),vol:R(.4,.65),f:[R(1800,3400),R(900,1500)],q:R(.9,1.4),a:.001});
        tone(tt+.01,{f:[R(900,1500),R(400,600)],dur:.045,vol:.07,type:'sine'});}
    },
    soft:(t,i)=>{ // 폭신
      nz(t,{dur:.16,vol:.3,type:'lowpass',f:[1200,500],q:.5,a:.02});
      tone(t,{f:[230,150],dur:.13,vol:.18,type:'sine',lp:500});
      if(i%2) nz(t+.1,{dur:.07,vol:.15,type:'lowpass',f:[900],q:.5});
    },
    melt:(t,i)=>{ // 사르르 (부드럽게)
      nz(t,{dur:.28,vol:.22,type:'bandpass',f:[900,2200,1200],q:.9,a:.05});
      tone(t+.02,{f:[R(500,700),R(300,400)],dur:.14,vol:.09,type:'sine',lp:900});
    },
    chewy:(t,i)=>{ // 쪽쪽 (쫄깃)
      for(let k=0;k<3;k++){const tt=t+k*.06;
        tone(tt,{f:[R(1000,1400),R(380,520)],dur:.055,vol:.2,type:'sine'});
        nz(tt,{dur:.03,vol:.15,f:[R(1500,2500)],q:2});}
    },
    slurp:(t,i)=>{ // 후루룩
      tone(t,{f:[260,520,900,1150],dur:.34,vol:.16,type:'sine',lp:1600,vib:20,vibf:15});
      nz(t,{dur:.34,vol:.22,f:[700,1700,2600],q:2.2,a:.04});
      nz(t+.33,{dur:.06,vol:.15,f:[2500],q:1.5});
    },
    juicy:(t,i)=>{ // 과즙
      for(let k=0;k<5;k++){const tt=t+k*R(.025,.04);
        tone(tt,{f:[R(500,800),R(1100,1700)],dur:.05,vol:.14,type:'sine'});}
      nz(t,{dur:.1,vol:.2,f:[2200,3500],q:1,a:.002});
    },
    tok:(t,i)=>{ // 톡
      tone(t,{f:[900,260],dur:.07,vol:.32,type:'triangle'}); nz(t,{dur:.025,vol:.3,f:[3500],q:1});
      if(i%2) tone(t+.09,{f:[1100,320],dur:.06,vol:.2,type:'triangle'});
    },
    gulp:(t,i)=>{ // 꿀꺽 마시기
      tone(t,{f:[R(300,360),130],dur:.15,vol:.3,type:'sine',lp:700});
      nz(t,{dur:.12,vol:.12,type:'lowpass',f:[700],q:.6});
    }
  };
  S.chew=(kind,i,t=ctx.currentTime)=>{(chew[kind]||chew.soft)(t,i);};
  S.bite=(kind,t=ctx.currentTime)=>{ // 한입 베어 무는 소리
    if(kind==='gulp'||kind==='slurp'){tone(t,{f:[420,160],dur:.1,vol:.22,type:'sine',lp:900}); return;}
    if(kind==='melt'||kind==='soft'){nz(t,{dur:.1,vol:.28,type:'lowpass',f:[1500,700],q:.5}); tone(t,{f:[260,120],dur:.1,vol:.2,type:'sine',lp:600}); return;}
    nz(t,{dur:.05,vol:.6,f:[R(3000,4200)],q:1.2,a:.001}); tone(t,{f:[260,100],dur:.06,vol:.22,type:'triangle'}); nz(t+.04,{dur:.04,vol:.35,f:[2200],q:1});
  };
  S.spicy=(t=ctx.currentTime)=>{ // 하~ 매워!
    nz(t,{dur:.5,vol:.32,f:[1200,2200,1000],q:1.1,a:.06});
    voice(t,{f0:[520,700,520],dur:.4,vol:.12,v1:[700,1100],v2:[1500,2400],a:.05});
    for(let k=0;k<6;k++) nz(t+.1+k*.07,{dur:.04,vol:.1,f:[R(3000,5000)],q:2});
  };
  S.brr=(t=ctx.currentTime)=>{ // 부르르 추워
    const os=ctx.createOscillator(), g=ctx.createGain(), l=ctx.createOscillator(), lg=ctx.createGain(), b=ctx.createBiquadFilter();
    os.type='square'; os.frequency.value=700; b.type='lowpass'; b.frequency.value=1500;
    l.frequency.value=13; lg.gain.value=.5; g.gain.value=.5; l.connect(lg); lg.connect(g.gain);
    const e=ctx.createGain(); env(e,t,.04,.7,.11);
    os.connect(b); b.connect(g); g.connect(e); e.connect(out); os.start(t); os.stop(t+.8); l.start(t); l.stop(t+.8);
    ramp(os.frequency,t,.7,[760,640,720,600]);
    nz(t,{dur:.6,vol:.08,f:[3500],q:1});
  };
  S.burp=(t=ctx.currentTime)=>{ // 꺼억 (귀엽게)
    const os=ctx.createOscillator(), g=ctx.createGain(), lp=ctx.createBiquadFilter(), l=ctx.createOscillator(), lg=ctx.createGain();
    os.type='sawtooth'; ramp(os.frequency,t,.55,[90,150,115,75]); lp.type='lowpass'; lp.frequency.value=520;
    l.frequency.value=32; lg.gain.value=18; l.connect(lg); lg.connect(os.frequency);
    os.connect(lp); lp.connect(g); g.connect(out); env(g,t,.04,.55,.38); os.start(t); os.stop(t+.6); l.start(t); l.stop(t+.6);
    nz(t,{dur:.5,vol:.1,type:'lowpass',f:[600],q:.5});
  };
  S.giggle=(t=ctx.currentTime)=>{ // 까르르
    for(let k=0;k<5;k++){const tt=t+k*.085, up=k%2?1:.86;
      voice(tt,{f0:[640*up,780*up],dur:.07,vol:.13,v1:[800,900],v2:[1800,2100],a:.01});}
  };
  S.shake=(t=ctx.currentTime)=>{ // 이제 배불러요
    voice(t,{f0:[300,260],dur:.16,vol:.12,v1:[400,500],v2:[900,1000]});
    voice(t+.2,{f0:[290,240],dur:.16,vol:.12,v1:[400,500],v2:[900,1000]});
  };
  S.star=(i=0,t=ctx.currentTime)=>{ // 별 하나 채워질 때
    const f=[784,880,988,1175,1319][Math.min(i,4)];
    tone(t,{f:[f,f],dur:.35,vol:.2,type:'triangle'}); tone(t,{f:[f*2,f*2],dur:.25,vol:.07,type:'sine'});
    nz(t,{dur:.1,vol:.06,f:[7000],q:2});
  };
  S.cheer=(t=ctx.currentTime)=>{ // 축하 팡파레
    [523,659,784,1047,1319,1568].forEach((f,k)=>{const tt=t+k*.11;
      tone(tt,{f:[f,f],dur:.5,vol:.17,type:'triangle'}); tone(tt,{f:[f*2,f*2],dur:.35,vol:.06,type:'sine'});});
    [523,659,784,1047].forEach(f=>tone(t+.75,{f:[f,f],dur:.9,vol:.1,type:'triangle'}));
    for(let k=0;k<12;k++) nz(t+.1+k*.09,{dur:.07,vol:R(.04,.1),f:[R(5000,9000)],q:3});
    voice(t+.8,{f0:[500,650],dur:.3,vol:.1,v1:[700,900],v2:[1400,1800]});
  };
  S.sparkle=(t=ctx.currentTime)=>{
    for(let k=0;k<4;k++) tone(t+k*.05,{f:[R(1500,2600)],dur:.18,vol:.06,type:'sine'});
  };
  // ---- 먹을 때 쓰는 짧은 비언어 소리 (말 없이 소리만) ----
  S.mmm=(p=1,t=ctx.currentTime)=>{ // 음~ 맛있다
    const v=R(.95,1.08)*p;
    voice(t,{f0:[330*v,430*v,390*v],dur:.5,vol:.15,v1:[350,450,380],v2:[900,1100,950],a:.06});
    tone(t,{f:[330*v,430*v,390*v],dur:.5,vol:.05,type:'sine',lp:700});
  };
  S.smack=(p=1,t=ctx.currentTime)=>{ // 쪽
    tone(t,{f:[R(500,700)*p,R(1300,1700)*p],dur:.055,vol:.2,type:'sine'}); nz(t,{dur:.025,vol:.2,f:[2800],q:2});
  };
  S.ahh=(p=1,t=ctx.currentTime)=>{ // 캬~ / 하아~
    voice(t,{f0:[520*p,380*p],dur:.34,vol:.12,v1:[800,700],v2:[1300,1200],a:.03}); nz(t,{dur:.3,vol:.08,f:[2500],q:.6});
  };
  S.sourSnd=(p=1,t=ctx.currentTime)=>{ // 으~ 시큼
    voice(t,{f0:[600*p,720*p,640*p],dur:.4,vol:.12,v1:[350,300],v2:[2100,2300],a:.03});
    for(let k=0;k<3;k++) tone(t+.05+k*.07,{f:[R(1800,2400),R(1000,1400)],dur:.04,vol:.07,type:'sine'});
  };
  S.munch=(p=1,t=ctx.currentTime)=>{ // 냠냠 우물우물
    for(let k=0;k<3;k++){const tt=t+k*.11;
      voice(tt,{f0:[R(300,380)*p,R(240,300)*p],dur:.1,vol:.12,v1:[330,700],v2:[900,1200],a:.01});
      nz(tt,{dur:.06,vol:.12,type:'lowpass',f:[900],q:.5});}
  };
  S.slurpEnd=(p=1,t=ctx.currentTime)=>{ // 후루룩 끝에 쪽
    tone(t,{f:[900,1500],dur:.07,vol:.14,type:'sine'}); nz(t,{dur:.05,vol:.12,f:[3000],q:2});
  };
  // 음식 종류에 맞는 곁들임 소리
  S.extra=(kind,i,p=1,t=ctx.currentTime)=>{
    switch(kind){
      case 'crunch': if(i%2) S.nyam(t); else tone(t,{f:[R(700,900),400],dur:.05,vol:.07,type:'sine'}); break;
      case 'crisp': if(i%2===0) S.nyam(t+.04); break;
      case 'slurp': if(i===2||i===4) S.slurpEnd(p,t+.3); else if(i===1) S.smack(p,t+.3); break;
      case 'chewy': S.smack(p,t+.1); if(i===2) S.munch(p,t+.15); break;
      case 'gulp': if(i===3) S.ahh(p*1.1,t+.3); break;
      case 'melt': if(i%2) S.mmm(p*.9,t+.1); break;
      case 'juicy': if(i%2) S.smack(p,t+.12); else S.nyam(t+.05); break;
      case 'tok': if(i%2) S.smack(p,t+.12); break;
      default: if(i%2) S.munch(p,t); break;
    }
  };
  return S;
}
