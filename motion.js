// Animation layers are transparent and decorative. All links work without them.
(() => {
  const html=document.documentElement;
  const hero=document.querySelector('.hero');
  const scene=hero.querySelector('.landscape');
  const sky=scene.querySelector('canvas');
  const playSwitch=document.querySelector('#change-motion');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=v=>Math.max(0,Math.min(1,v));
  const tau=Math.PI*2;
  let seed=9377;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const make=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const r=Math.round;
  const key='aditya-portfolio-';
  function read(pref){try{return localStorage.getItem(key+pref)==='1'}catch{return false}}
  function save(pref,v){try{localStorage.setItem(key+pref,v?'1':'0')}catch{}}
  let paused=reduced.matches||read('paused');
  const boston=BostonSky.create(hero);
  scene.style.setProperty('--night',boston.state.phase==='night'?1:0);
  const stars=make(132,()=>[492+random()*912,8+random()*166,random()*tau,.6+random()*1.8]);
  const lamps=make(93,()=>[680+random()*770,random(),random()*tau]);
  const lights=make(74,()=>[1168+Math.floor(random()*11)*6,127+Math.floor(random()*22)*7,random()*tau]);
  const reflections=make(255,()=>{
    const band=[556,645,736,798,848,873,880,881,893,927,1029,1108,1177,1184,1210,1384,1420][Math.floor(random()*17)];
    return [band+(random()-.5)*42,370+random()*107,random()*tau,2+random()*17,random()*.8+1];
  });
  function rect(c,x,y,w,h,color,alpha=1){
    c.fillStyle=color;c.globalAlpha=clamp(alpha);c.fillRect(r(x),r(y),r(w),r(h));
  }
  function glow(c,x,y,radius,rgb,alpha){
    if(alpha<.01)return;
    const g=c.createRadialGradient(x,y,0,x,y,radius);
    g.addColorStop(0,'rgba('+rgb+',1)');
    g.addColorStop(.3,'rgba('+rgb+',.38)');
    g.addColorStop(1,'rgba('+rgb+',0)');
    c.globalAlpha=clamp(alpha);c.fillStyle=g;c.fillRect(x-radius,y-radius,2*radius,2*radius);
  }
  function sparkle(c,x,y,arm,a,color='#fff2d1'){
    rect(c,x-1,y-1,3,3,color,a);
    rect(c,x-arm,y,2*arm+1,1,color,a*.8);
    rect(c,x,y-arm,1,2*arm+1,color,a*.8);
  }
  function meteor(c,time,originX,originY,period){
    let f=(time%period)/1.5;
    if(f>=1)return;
    const x=originX-f*268,y=originY+f*92;
    const a=clamp(f*6)*clamp((1-f)*5);
    for(let i=0;i<44;i++){
      let b=(1-i/44)**2;
      rect(c,x+2*i,y-i*.69,3,i<9?2:1,i<10?'#ffefc3':'#ffbcbd',a*b);
      if(i%5===1)rect(c,x+i*2,y-i*.69+(i%4)*2,2,1,'#ffc388',b*a);
    }
    glow(c,x,y,20,'255,180,143',.58*a);
    sparkle(c,x,y,5,a);
  }
  // The bridge curves toward the riverbank. A train passes behind the two towers.
  function train(c,t){
    const second=(t+1.75)%14;
    if(second>7.4)return;
    const nose=1458-65*second;
    const deck=x=>317+.000258*(1453-x)**2;
    c.save();
    c.beginPath();
    for(const [x,w] of [[1087,196],[1308,96],[1427,30]])c.rect(x,290,w,65);
    c.clip();
    for(let j=0;j<4;j++){
      const x=nose+j*34,y=deck(x);
      if(x>1456||x<1051)continue;
      c.save();c.translate(r(x),r(y));c.rotate(.000516*(x-1453));
      rect(c,0,-10,33,10,'#201627');
      rect(c,1,-11,31,2,'#c5b4b6');
      rect(c,1,-9,31,7,'#ba4652');
      rect(c,1,-8,31,5,'#342338');
      for(let k=0;k<7;k++)rect(c,2+k*4.35,-8,3,4,k%3===1?'#ffd18c':'#ffe8bc',.95);
      rect(c,1,-3,31,1,'#fa6f5e');
      if(j===0){rect(c,0,-4,2,2,'#fffddf');glow(c,0,-3,11,'255,192,94',.85)}
      if(j===3)rect(c,31,-4,2,2,'#ff4c55');
      c.restore();
    }
    c.restore();
  }
  function moon(c,f){
    const x=938;
    // Keep the moon clear of the introduction on phones and the top edge on ultra-wide screens.
    const baseline=matchMedia('(max-width:650px)').matches?139:Math.max(75,55-map.y/map.sy);
    const y=Math.min(174,baseline+40*(1-f));
    glow(c,x,y,82,'133,167,255',f*.47);
    glow(c,x,y,41,'180,215,255',f*.68);
    // One contour avoids seams between pixels at fractional display scales.
    c.save();c.translate(x,y);
    c.beginPath();
    for(let row=-11;row<=11;row++)for(let col=-11;col<=11;col++){
      if(row*row+col*col<=120&&(row+3)**2+(col-5)**2>96)
        c.rect(col*2,row*2,2,2);
    }
    c.globalAlpha=f;c.fillStyle='#fff7df';c.fill();
    c.clip();
    rect(c,-22,11,44,11,'#c6d7ff',f*.8);
    rect(c,-14,5,4,4,'#b4c0ed',f*.65);
    rect(c,-17,1,2,2,'#b4c0ed',f*.5);
    c.restore();
    sparkle(c,x+18,y-8,5,f);
  }
  const ripples=[];
  hero.addEventListener('pointerdown',e=>{
    if(paused||e.target.closest('.intro,.scene-controls'))return;
    const box=sky.getBoundingClientRect();
    const x=(e.clientX-box.left-map.x)/map.sx,y=(e.clientY-box.top-map.y)/map.sy;
    if(y>360){
      ripples.push({x,y,at:seconds});
      if(ripples.length>5)ripples.shift();
    }else if(y<200)comet={x,y,at:seconds};
  });
  let comet=null;
  function city(c,t){
    // Lights are placed in a single 1452 x 484 coordinate system for the artwork.
    const {phase,weather}=boston.state;
    const night=phase==='night'?1:0;
    const evening=night||phase==='sunset';
    const clear=weather==='clear'||weather==='partly';
    const dim=weather==='partly' ? .42 : 1;
    boston.paint(c,t);
    if(night&&clear)moon(c,night*dim);
    if(evening&&clear){
      for(const [x,y,p,s] of stars){
        if(y>(x>1145?79:x>1000?123:165)||x>1340&&y>38)continue;
        const v=(.5+.5*Math.sin(t*s+p))**3;
        const a=clamp((x-517)/150)*(.47+.53*night)*dim;
        rect(c,x,y,2,2,'#e6ecff',(.28+.68*v)*a);
        if(s>1.97&&v>.42){
          glow(c,x,y,11,'174,207,255',v*a*.6);
          sparkle(c,x,y,r(5*v),v*a);
        }
      }
      meteor(c,t+.22,1098,9,9.2);
      meteor(c,t+5.1,933,6,13.7);
    }
    if(comet)meteor(c,Math.min(2,t-comet.at),comet.x+111,comet.y-39,10);
    const beacon=.5+.5*Math.cos(t*2.45);
    glow(c,1204,31,14,'255,53,84',beacon*.9);
    rect(c,1203,30,3,3,'#ffe1ab',beacon);
    if(evening){
      for(const [x,y,p] of lights){
        const v=clamp((Math.sin(t*.54+p+x)+.2)*1.6);
        rect(c,x,y-(x-1167)*.13,3,2,'#ffda8c',v*(.56+night*.4));
      }
      for(const [x,h,p] of lamps){
        const y=x>1090?317+.000258*(1453-x)**2-5:335+h*16;
        const v=.5+.5*Math.sin(p+t*1.8);
        if(h<.3)glow(c,x,y,8,'255,152,70',(.2+night*.45)*v);
        rect(c,x,y,2,2,'#ffe998',v*(.6+.4*night));
      }
    }
    train(c,t);
    for(const [x,y,p,size,speed] of reflections){
      const v=.5+.5*Math.sin(t*speed*2.35+p);
      const color=!evening||!clear?'#e3f7ff':night>.55&&x>810&&x<945?'#c7c9ff':x>985&&x<1080?'#82baff':p<2?'#ff9262':'#ffe395';
      const a=(1-(y-370)/157)*clamp((x-525)/165);
      rect(c,x+Math.cos(t*speed+p)*6,y,size*v+1,1+p%1,color,a*v*.77);
      if(p<.48&&v>.76)sparkle(c,x,y,3,(v-.76)*3*a,color);
    }
    for(const wave of ripples){
      const dt=t-wave.at;
      if(dt>2)continue;
      for(let offset of [0,.26,.55]){
        const f=clamp((dt-offset)/1.4);
        for(let i=0;i<42&&f>0&&f<1;i++){
          const angle=tau*i/42;
          const y=wave.y+Math.sin(angle)*f*17;
          if(y>368)rect(c,wave.x+Math.cos(angle)*f*77,y,5,1,'#fff3cd',(1-f)*(.55+.34*Math.sin(i*5)));
        }
      }
    }
    boston.precipitation(c,t,map);
  }
  // Each project cover is one square from the three-panel illustration.
  function monitor(c,t){
    const pulse=.5+.5*Math.sin(t*2.5);
    glow(c,259,232,97,'212,79,255',.06+pulse*.14);
    const scan=193+((t*29)%81);
    rect(c,206,scan,108,2,'#f3c0ff',.38);
    rect(c,207,scan-4,106,3,'#ebadff',.10);
    rect(c,184,323,7,7,'#fff5c1',pulse);
    glow(c,188,326,15,'255,129,211',pulse*.7);
    for(let i=0;i<9;i++){
      const f=(t*.27+i*.37)%1;
      rect(c,98+i*10+Math.sin(f*5+i)*11,161+f*108,2,2,'#ffe6af',Math.sin(f*Math.PI)*.72);
    }
    glow(c,182,162,58,'255,152,144',.14+.1*pulse);
  }
  function circuit(c,t){
    for(let direction of [-1,1]){
      const a=(t*.72+(direction===1 ? .5 : 0))%1;
      for(let j=0;j<7;j++){
        const f=clamp(a-j*.03);
        let x=direction===1?309+62*f:115+60*f;
        let y=direction===1?238+19*f:258-20*f;
        rect(c,x-3,y-3,6,6,'#f2fff1',1-j/7);
        if(j===0)glow(c,x,y,22,'159,255,204',.99);
      }
      const x=242+direction*160;
      glow(c,x,243,68,'20,255,149',.16+.28*Math.cos(a*Math.PI)**6);
    }
    glow(c,241,202,126,'80,255,194',.14+.11*Math.sin(t*4.5));
    for(let i=0;i<11;i++){
      const a=(t*.32+i*.23)%1;
      const x=191+(i*37)%107, y=185-112*a;
      rect(c,x,y,4,4,'#9bffdc',Math.sin(a*Math.PI)*.95);
    }
  }
  function tutorScene(c,t){
    const f=t%5.6;
    const blink=clamp(1-Math.abs(f-2.2)/.155);
    if(blink>0){
      for(const x of [214,256]){
        rect(c,x-11,236,22,13*blink,'#341708');
        rect(c,x-11,262-12*blink,22,12*blink,'#341708');
      }
    }
    for(const x of [61,440])glow(c,x,123,64,'255,168,72',.3+.18*Math.sin(t*3+x));
    for(let i=0;i<6;i++){
      const a=(t*(.115+i*.007)+i*.21)%1;
      const x=411-a*235+Math.sin(a*14+i)*25;
      const y=50+350*a;
      if(x<329&&x>160&&y>170&&y<380)continue;
      c.save();c.translate(r(x),r(y));c.rotate(r((Math.sin(a*10+i)*1.1+a*6)*8)/8);
      const color=i%2===0?'#ff7336':'#f94c24';
      const opacity=clamp(a*7)*clamp((1-a)*9);
      rect(c,-5,-2,10,5,color,opacity);
      rect(c,-3,-4,6,9,color,opacity);
      rect(c,-1,-6,2,13,'#ffae50',opacity);
      rect(c,-6,-4,3,3,color,opacity);
      rect(c,3,-4,3,3,color,opacity);
      c.restore();
    }
  }
  const artists={bytescroll:monitor,somethingai:circuit,algosensei:tutorScene};
  const surfaces=new Map();
  const map={};
  function resize(layer){
    const {host,canvas,view}=layer;
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const cityLayer=canvas===sky;
    const width=w*(cityLayer?1:1.02),height=h*(cityLayer?1:1.02);
    const dpr=Math.min(devicePixelRatio,cityLayer?1.5:2);
    canvas.width=r(width*dpr);canvas.height=r(height*dpr);
    const style=getComputedStyle(host);
    if(cityLayer){
      const cover=style.backgroundSize.includes('cover');
      const ratio=Math.max(w/1452,h/484);
      view.width=w;
      view.sx=cover?ratio:w/1452;view.sy=cover?ratio:h/484;
      const align=str=>parseFloat(str.split(',').pop())/100;
      view.x=(w-1452*view.sx)*align(style.backgroundPositionX);
      view.y=(h-484*view.sy)*align(style.backgroundPositionY);
    }else{
      const anchor=parseFloat(style.getPropertyValue('--height')||'62%')/100;
      view.sx=view.sy=width/484;view.x=0;view.y=(height-width)*anchor;
    }
    const {sx,sy,x,y}=view;
    layer.ctx.setTransform(sx*dpr,0,0,sy*dpr,x*dpr,y*dpr);
    render(layer);
  }
  function render(layer){
    const {ctx,paint,host}=layer;
    ctx.save();ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();
    if(paused&&host!==scene)return;
    ctx.save();
    paint(ctx,seconds);ctx.restore();
  }
  let frame=0,last=0,seconds=0;
  function request(){
    if(!frame&&!paused&&!document.hidden&&Array.from(surfaces.values()).some(l=>l.inView))
      frame=requestAnimationFrame(loop);
  }
  function loop(now){
    frame=0;
    if(paused||document.hidden)return;
    if(now-last>=1000/26){
      const dt=Math.min(.08,(now-last)/1000);
      last=now;seconds+=dt;
      for(const layer of surfaces.values())if(layer.inView)render(layer);
    }
    request();
  }
  const visibility=new IntersectionObserver(entries=>{
    for(const e of entries)surfaces.get(e.target).inView=e.isIntersecting;
    request();
  });
  const sizes=new ResizeObserver(entries=>entries.forEach(e=>resize(surfaces.get(e.target))));
  function register(host,canvas,view,paint){
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const layer={host,canvas,ctx,view,paint,inView:false};
    surfaces.set(host,layer);
    resize(layer);visibility.observe(host);sizes.observe(host);
  }
  function initCards(){
    const covers=document.querySelectorAll('.cover[data-try]');
    if(!covers.length)return;
    for(const cover of covers){
      if(surfaces.has(cover)||!artists[cover.dataset.try])continue;
      const canvas=document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');cover.prepend(canvas);
      register(cover,canvas,{},artists[cover.dataset.try]);
    }
    cardsReady.disconnect();
  }
  const cardsReady=new MutationObserver(initCards);
  cardsReady.observe(document.querySelector('#features'),{childList:true});
  register(scene,sky,map,city);
  initCards();
  document.addEventListener('visibilitychange',request);
  function label(button,txt){
    button.hidden=false;button.title=txt;button.setAttribute('aria-label',txt);
  }
  let oldScene=null;
  boston.onChange(()=>{
    const layer=surfaces.get(scene);
    if(!layer)return;
    oldScene?.remove();
    if(!paused&&!reduced.matches&&layer.inView&&scene.animate){
      const copy=scene.cloneNode(true);
      copy.querySelector('canvas').getContext('2d').drawImage(sky,0,0);
      scene.after(copy);
      oldScene=copy;
      const fade=copy.animate([{opacity:1},{opacity:0}],{duration:520,easing:'ease-in-out'});
      fade.onfinish=fade.oncancel=()=>{copy.remove();if(oldScene===copy)oldScene=null};
    }
    scene.style.setProperty('--night',boston.state.phase==='night'?1:0);
    render(layer);
    request();
  });
  function setMotion(){
    html.classList.toggle('still',paused);
    html.classList.toggle('moving',!paused);
    label(playSwitch,paused?'Play animations':'Pause animations');
    if(paused){
      cancelAnimationFrame(frame);frame=0;
      for(const anim of document.getAnimations())if(anim.id==='scene-entry')anim.finish();
      // Keep the skyline frozen on its current frame when a visitor pauses.
      oldScene?.remove();
    }else request();
    scrollUpdate();
  }
  playSwitch.onclick=()=>{paused=!paused;save('paused',paused);setMotion()};
  reduced.addEventListener('change',()=>{paused=reduced.matches||read('paused');setMotion()});

  // A connected path fills as the milestones reach the reading area.
  const marks=[...document.querySelectorAll('.milestone')];
  for(const mark of marks.slice(0,-1)){
    for(const cls of ['trail','spark']){
      const part=document.createElement('i');part.className=cls;mark.append(part);
    }
  }
  const anchors=['projects','skills','writing','experience','about','contact'].map(id=>[
    document.getElementById(id),document.querySelector(id==='writing'?'nav a[href*="/blog/"]':'nav a[href="#'+id+'"]')
  ]);
  let pending=false;
  function scrollUpdate(){
    pending=false;
    const y=innerHeight*.64;
    let active=null;
    const reading=document.querySelector('#reading:not([hidden])');
    if(!reading){
      for(const [section,link] of anchors){
        const b=section.getBoundingClientRect();
        if(b.top<=innerHeight*.34&&b.bottom>innerHeight*.34)active=link;
      }
      if(scrollY+innerHeight>=document.documentElement.scrollHeight-4)active=anchors.at(-1)[1];
    }
    for(const [,link] of anchors)link?.classList.toggle('in-view',link===active);
    if(reduced.matches||paused||reading)return;
    const boxes=marks.map(mark=>mark.getBoundingClientRect());
    for(let i=0;i<marks.length;i++){
      const box=boxes[i],node=marks[i];
      const travel=clamp((y-box.top-box.width)/Math.max(1,box.height-box.width));
      node.parentElement.classList.toggle('passed',box.top+box.width/2<y);
      if(i<marks.length-1){
        node.style.setProperty('--travel',travel.toFixed(3));
        node.style.setProperty('--traveling',travel>0&&travel<1?1:0);
      }
    }
  }
  const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(scrollUpdate)}};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);addEventListener('hashchange',schedule);
  new ResizeObserver(schedule).observe(document.body);
  if(!paused&&!reduced.matches&&scrollY<10){
    hero.classList.add('intro-ready');
    setTimeout(()=>hero.classList.remove('intro-ready'),1150);
  }
  setMotion();

  // Play only on entry. Content is visible even if scripts or observers are blocked.
  function arrive(el,delay=0){
    if(paused||reduced.matches||el.matches(':focus-within'))return;
    el.animate([{opacity:.4,transform:'translateY(13px)'},{opacity:1,transform:'none'}],
      {duration:480,delay,easing:'cubic-bezier(.15,.85,.25,1)',fill:'backwards',id:'scene-entry'});
  }
  const enter=new IntersectionObserver(entries=>{
    let sequence=0;
    for(const row of entries){
      if(!row.isIntersecting)continue;
      enter.unobserve(row.target);
      if(row.boundingClientRect.top>0)arrive(row.target,Math.min(sequence++,3)*72);
    }
  },{threshold:.06});
  document.querySelectorAll('.block>.heading,#writing .entry,.milestone-copy,.about>img,.about>div,#contact>div,.toolbox-inner').forEach(el=>enter.observe(el));
  function animateCards(){
    document.querySelectorAll('.feature').forEach(el=>enter.observe(el));
  }
  new MutationObserver(animateCards).observe(document.querySelector('#features'),{childList:true});
  animateCards();
  document.querySelector('.filters').addEventListener('click',e=>{
    if(e.target.closest('button'))document.querySelectorAll('.tool:not([hidden])').forEach((el,i)=>arrive(el,i%6*28));
  });
})();
