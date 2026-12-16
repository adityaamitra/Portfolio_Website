// Fixed Boston coordinates. This module never requests a visitor's location.
const BostonSky=(()=>{
  const zone='America/New_York';
  const url='https://api.open-meteo.com/v1/forecast?latitude=42.3601&longitude=-71.0589&current=temperature_2m,weather_code&daily=sunrise,sunset&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=2&timeformat=unixtime';
  const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:zone,month:'2-digit',day:'2-digit',year:'numeric',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit'});
  function parts(ms){
    const a=Object.fromEntries(formatter.formatToParts(ms).map(p=>[p.type,p.value]));
    return {date:a.year+'-'+a.month+'-'+a.day,minute:+a.hour*60+Number(a.minute),month:+a.month};
  }
  function phaseAt(ms,solar){
    const now=parts(ms);
    // Seasonal estimates for a cold start with no network or saved sunrise data.
    let rise=[431,403,416,364,319,307,320,350,384,419,398,425][now.month-1];
    let set=[997,1042,1132,1166,1201,1224,1220,1183,1132,1060,979,974][now.month-1];
    for(const [am,pm] of solar||[]){
      const dawn=parts(am);
      if(dawn.date!==now.date)continue;
      rise=dawn.minute;set=parts(pm).minute;
      break;
    }
    if(now.minute<rise-25||now.minute>=set+30)return 'night';
    if(now.minute>=set-45)return 'sunset';
    return now.minute<Math.min(660,rise+210)?'morning':'day';
  }
  function kind(code){
    if(code===0||code===1)return 'clear';
    if(code===2)return 'partly';
    if(code===3)return 'cloudy';
    if(code===45||code===48)return 'fog';
    if([51,53,55,56,57].includes(code))return 'drizzle';
    if([61,63,65,66,67,80,81,82].includes(code))return 'rain';
    if([71,73,75,77,85,86].includes(code))return 'snow';
    if([95,96,99].includes(code))return 'storm';
    return null;
  }
  const phases={auto:'Auto',morning:'Morning',day:'Day',sunset:'Sunset',night:'Night'};
  const conditions={auto:'Auto',clear:'Sunny',partly:'Partly',cloudy:'Cloudy',fog:'Fog',drizzle:'Drizzle',rain:'Rain',snow:'Snow',storm:'Storm'};
  const cloud='M6 17a4 4 0 0 1-.6-8 6 6 0 0 1 11.7.1A4 4 0 1 1 18 17Z';
  const sun='M7 12a5 5 0 1 0 10 0 5 5 0 0 0-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2';
  const icons={
    auto:'M21 10A9 9 0 0 0 5 6L3 9m0-6v6h6M3 14a9 9 0 0 0 16 4l2-3m0 6v-6h-6',
    morning:'M2 17h20M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2m14 0 2-2M6 21h12',
    day:sun,sunset:'M2 16h20M6 16a6 6 0 0 1 12 0M12 1v6m-3-3 3 3 3-3M4 20h16',
    night:'M21 15A10 10 0 0 1 9 3a9.5 9.5 0 1 0 12 12M18 3v5m-2.5-2.5h5',
    clear:sun,partly:'M6 20a4 4 0 0 1-.1-8 6 6 0 0 1 11.6 0 4 4 0 0 1 .5 8ZM5 9a5 5 0 1 1 10-2M10 1V0M3 3l2 2M0 9h2',
    cloudy:cloud,fog:'M2 5h15M6 10h16M2 15h17M7 20h14',
    drizzle:cloud+'M7 20v1m5-1v1m5-1v1',rain:cloud+'M7 19l-2 4m7-4-2 4m7-4-2 4',
    storm:cloud+'M14 11l-4 6h5l-4 6',snow:'M12 1v22M3 6l18 12M3 18 21 6M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1'
  };
  const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
  const minute=60000,cacheKey='aditya-boston-forecast-v1';
  function parse(data,at){
    const {weather_code:code,temperature_2m:f,time}=data?.current||{};
    if(!kind(code)||!Number.isFinite(f)||!Number.isFinite(time)||Math.abs(at-time*1000)>60*minute)return null;
    const daily=data.daily;
    const solar=[];
    if(Array.isArray(daily?.sunrise))daily.sunrise.forEach((a,i)=>{
      const b=daily.sunset?.[i];
      if(Number.isFinite(a)&&Number.isFinite(b)&&b>a&&b-a<86400&&Math.abs(at-a*1000)<3*86400000)
        solar.push([a*1000,b*1000]);
    });
    return {at,f:Math.round(f),kind:kind(code),solar,observed:time*1000};
  }
  function create(hero){
    const $=s=>hero.querySelector(s);
    const toggle=$('#change-sky'),menu=$('#scene-menu'),caption=$('#conditions');
    const state={phase:'',weather:''};
    let chosenTime='auto',chosenWeather='auto',change=()=>{},report=null;
    let pending=false,failed=false,nextTry=0;
    try{
      const cache=JSON.parse(localStorage.getItem(cacheKey));
      if(cache&&cache.at<=Date.now()&&Date.now()-cache.at<86400000)
        report=parse(cache.data,cache.at);
    }catch{}
    const art=makeArtwork(hero,state,()=>change());
    function options(container,items,select){
      for(const [value,name] of Object.entries(items)){
        const b=document.createElement('button');
        b.type='button';b.dataset.option=value;
        b.innerHTML=icon(value)+'<span>'+name+'</span>';
        b.onclick=()=>{select(value);update();};
        container.append(b);
      }
    }
    options($('.time-options'),phases,v=>chosenTime=v);
    options($('.weather-options'),conditions,v=>chosenWeather=v);
    function update(){
      const now=Date.now();
      const fresh=report&&now>=report.at-60000&&now-report.at<60*minute&&now-report.observed<75*minute;
      const cached=fresh&&(failed||now-report.at>20*minute||now-report.observed>35*minute);
      const phase=chosenTime==='auto'?phaseAt(now,report?.solar):chosenTime;
      const weather=chosenWeather==='auto'?(fresh?report.kind:'clear'):chosenWeather;
      const manual=chosenTime!=='auto'||chosenWeather!=='auto';
      const live=!manual&&fresh&&!cached;
      const night=phase==='night';
      const symbol=weather==='clear'?phase:weather;
      const weatherName=weather==='clear'&&night?'Clear':weather==='partly'?'Partly cloudy':conditions[weather];
      const text=manual?'Manual':fresh?(cached?'Saved':('Live · '+report.f+'°F')):pending?'Boston':'Time only';
      $('#sky-label').textContent=text;
      $('#weather-glyph').innerHTML=icon(symbol);
      toggle.hidden=false;
      toggle.dataset.live=live?'yes':'no';
      toggle.setAttribute('aria-label','Boston scene settings, '+text+', '+phases[phase]+(fresh||chosenWeather!=='auto'?', '+weatherName:''));
      toggle.title='Choose time and weather';
      const note=manual?'Manual preview':cached?'Saved · '+clock.format(report.observed):fresh?'Boston · '+report.f+'°F':'Boston time';
      const description=note+' · '+phases[phase]+(fresh||chosenWeather!=='auto'?' · '+weatherName:pending?' · Checking weather…':' · Weather unavailable');
      if(caption.textContent!==description)caption.textContent=description;
      for(const b of menu.querySelectorAll('[data-option]')){
        const selected=b.closest('.time-options')?chosenTime:chosenWeather;
        b.setAttribute('aria-pressed',String(b.dataset.option===selected));
      }
      const clear=$('.weather-options [data-option="clear"]');
      clear.innerHTML=icon(night?'night':'clear')+'<span>'+(night?'Clear':'Sunny')+'</span>';
      if(state.phase!==phase||state.weather!==weather){
        Object.assign(state,{phase,weather});
        hero.dataset.phase=phase;hero.dataset.weather=weather;
        hero.classList.toggle('after-dark',night);
        art.prepare();
        change();
      }
    }
    async function refresh(){
      const now=Date.now();
      if(document.hidden||pending||now<nextTry||report&&now-report.at<15*minute&&now>=report.at)return;
      pending=true;update();
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),7500);
      try{
        const res=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
        if(!res.ok)throw Error();
        const data=await res.json(),at=Date.now();
        const result=parse(data,at);
        if(!result)throw Error();
        report=result;failed=false;
        try{localStorage.setItem(cacheKey,JSON.stringify({data,at}))}catch{}
      }catch{failed=true;nextTry=Date.now()+5*minute}
      finally{clearTimeout(timer);pending=false;update()}
    }
    function placeMenu(){
      if(menu.hidden)return;
      const space=hero.clientHeight-menu.offsetHeight-22;
      menu.style.setProperty('--sky-offset',Math.min(200,space)+'px');
    }
    window.addEventListener('resize',placeMenu);
    function openMenu(show,focus=false){
      menu.hidden=!show;
      toggle.setAttribute('aria-expanded',String(show));
      if(show){
        update();refresh();placeMenu();
        const top=menu.getBoundingClientRect().top;
        if(top<82)window.scrollBy({top:top-82,behavior:'instant'});
        $('.time-options [aria-pressed="true"]').focus({preventScroll:true});
      }else if(focus)toggle.focus({preventScroll:true});
    }
    toggle.onclick=()=>openMenu(menu.hidden);
    $('#sky-close').onclick=()=>openMenu(false,true);
    $('#sky-live').onclick=()=>{
      chosenTime=chosenWeather='auto';nextTry=0;refresh();update();openMenu(false,true);
    };
    document.addEventListener('click',e=>{
      const path=e.composedPath();
      if(!menu.hidden&&!path.includes(toggle)&&!path.includes(menu))openMenu(false);
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!menu.hidden){openMenu(false,true);e.preventDefault()}
    });
    document.addEventListener('focusin',e=>{
      if(!menu.hidden&&e.target!==toggle&&!menu.contains(e.target))openMenu(false);
    });
    const tick=()=>{if(!document.hidden){update();refresh()}};
    setInterval(tick,minute);
    document.addEventListener('visibilitychange',tick);
    window.addEventListener('pageshow',tick);
    window.addEventListener('online',()=>{nextTry=0;tick()});
    update();refresh();
    return {state,onChange:cb=>{change=cb},paint:art.paint,precipitation:art.precipitation};
  }

  // Daylight fills the sky behind the buildings. The bridge, skyline and boat
  // share the same coordinates as the train and the reflections in motion.js.
  const horizon=[[0,357],[330,348],[455,326],[499,323],[508,316],[553,317],[565,307],[584,307],[584,312],[601,310],[601,306],[623,306],[623,302],[642,303],[642,293],[662,293],[662,300],[675,300],[675,289],[685,289],[685,285],[697,285],[697,289],[705,289],[705,296],[733,295],[733,280],[744,280],[744,277],[759,277],[759,280],[773,280],[773,295],[785,295],[785,290],[796,290],[796,294],[809,294],[809,289],[820,286],[825,282],[830,286],[838,285],[840,292],[853,292],[854,286],[861,286],[861,289],[874,289],[874,282],[880,282],[880,287],[888,287],[888,282],[892,282],[892,288],[899,288],[902,281],[909,281],[909,286],[917,286],[917,265],[928,264],[928,260],[943,259],[943,263],[954,264],[954,274],[963,271],[974,274],[978,255],[983,221],[987,257],[992,279],[1000,276],[1009,278],[1009,149],[1055,135],[1072,138],[1072,252],[1086,252],[1086,239],[1095,239],[1095,231],[1121,227],[1145,231],[1145,237],[1157,239],[1157,255],[1163,255],[1163,122],[1168,121],[1168,102],[1165,100],[1178,97],[1179,70],[1180,96],[1186,95],[1186,89],[1201,85],[1204,29],[1207,85],[1218,88],[1229,93],[1230,73],[1231,96],[1242,101],[1242,117],[1246,121],[1246,244],[1255,244],[1255,225],[1264,224],[1264,207],[1269,205],[1272,198],[1285,189],[1299,198],[1302,205],[1307,207],[1307,217],[1312,218],[1312,226],[1316,226],[1316,256],[1328,256],[1328,235],[1350,234],[1350,226],[1363,224],[1368,222],[1382,226],[1383,258],[1399,257],[1399,252],[1407,252],[1407,240],[1417,230],[1428,241],[1428,251],[1436,252],[1436,257],[1452,257]];
  const palettes={
    morning:['#6489cf','#ffb99a','#ffefad','#f4f2fc','#f9a79f'],
    day:['#2071ba','#56b3e9','#b6edff','#fffdf4','#b5dcf6'],
    sunset:['#261848','#ec7189','#ffbd74','#ffd4ab','#c66b89'],
    night:['#080d25','#18265b','#4e4580','#565180','#302d5a']
  };
  const mix=(a,b,f)=>a+(b-a)*f;
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const blend=(a,b,f)=>'rgb('+rgb(a).map((n,i)=>Math.round(mix(n,rgb(b)[i],f))).join(',')+')';
  const mod=(n,m)=>(n%m+m)%m;
  function makeArtwork(hero,state,repaint){
    const width=1452,height=484;
    const narrow=matchMedia('(max-width:650px)'),medium=matchMedia('(max-width:850px)');
    const layer=()=>Object.assign(document.createElement('canvas'),{width,height});
    const front=layer(),back=layer();
    const city=front.getContext('2d'),sky=back.getContext('2d');
    const art=new Image();
    let pixels,phase,weather,daylight,overcast,wet,clouds,night,clear,snow;
    let seed=6521;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const particles=Array.from({length:525},()=>[rand()*width,rand()*height,rand(),rand()*6.28]);
    const puffs=Array.from({length:20},(_,i)=>({
      x:(i%5)*350+rand()*110+(i%3)*96,y:28+Math.floor(i/5)*58+rand()*40,
      s:1.15-rand()*.44,speed:1.8+rand()*4,
      lobes:Array.from({length:12},(_,j)=>[j*15,12+rand()*24,(6+rand()*32)*Math.sin((j+1)/13*Math.PI)])
    }));
    const line=new Float32Array(width);
    for(let i=1;i<horizon.length;i++){
      const [a,b]=horizon[i-1],[x,y]=horizon[i];
      for(let col=a;col<x;col++)line[col]=mix(b,y,(col-a)/(x-a));
    }
    function prepare(){
      ({phase,weather}=state);
      night=phase==='night';
      daylight=phase==='morning'||phase==='day';
      clear=weather==='clear'||weather==='partly';
      wet=['rain','storm','drizzle'].includes(weather);
      snow=weather==='snow';
      overcast=({clear:0,partly:.14,cloudy:.68,snow:.88,rain:.88,drizzle:.78,storm:1,fog:.79})[weather];
      const dusk=phase==='sunset',morning=phase==='morning';
      const base=palettes[phase];
      const storm=weather==='storm';
      const grays=night?['#10162b','#252e4b','#414669','#525b81','#313851']:
        storm?['#1c2944','#394763','#8e90a5','#67789a','#354664']:
        snow?['#536e98','#9ab5d1','#e0eefb','#deedff','#9fb8d4']:
        ['#334465','#6a88a8','#bccfda','#b4c7db','#6988a7'];
      const colors=base.map((h,i)=>{
        const warm=(morning||dusk)&&!storm&&!snow&&(i===2||i===1);
        return blend(h,grays[i],overcast*(warm ? .67:1));
      });
      clouds=colors.slice(3);
      for(const p of puffs)buildCloud(p);
      // Preserve the authored sunset and night illustration on clear evenings.
      const keep=!daylight&&clear;
      sky.clearRect(0,0,width,height);
      if(!keep){
        const g=sky.createLinearGradient(0,0,0,330);
        g.addColorStop(0,colors[0]);g.addColorStop(.55,colors[1]);g.addColorStop(1,colors[2]);
        sky.fillStyle=g;sky.fillRect(0,0,width,height);
        // Stepped, backlit bands follow the illustrated horizon.
        for(let i=0;i<118;i++){
          const [x,y,f]=particles[i];
          sky.fillStyle=colors[3];sky.globalAlpha=.07+f*.13;
          const h=Math.floor(100+y*.4);
          sky.fillRect(x,h,12+f*118,1+Math.floor(3*f));
          sky.fillRect(x+45,h-2,10+f*50,2);
        }
        sky.globalAlpha=1;
        if(clear)drawSun(sky,morning?871:907,morning?222:112,morning);
      }
      city.clearRect(0,0,width,height);
      if(!pixels)return;
      const result=city.createImageData(width,height),dst=result.data;
      // A palette pass runs only on scene changes, never for each particle frame.
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const k=(y*width+x)*4,R=pixels[k],G=pixels[k+1],B=pixels[k+2];
        const tree=x>1299&&R<35&&G<32&&B<57;
        const birds=y>174&&y<210&&x>870&&x<924&&R<120&&G<79&&B<104;
        if(y<line[x]&&!tree&&!birds)continue;
        const water=y>368&&!(x>1235&&x<1283&&y<414);
        const light=.3*R+.55*G+.15*B;
        const value=Math.sqrt(light/255);
        let red=R,green=G,blue=B;
        if(!keep){
          if(water){
            const w=night ? .34:dusk ? .68:morning ? .9:1;
            const gleam=Math.max(0,1-Math.abs(x-(morning?871:907))/115)*value;
            red=w*(18+value*93+light*.35+gleam*(morning?130:65));
            green=w*(37+value*143+light*.28+gleam*52);
            blue=w*(65+value*155+light*.16);
            if(morning||dusk){red+=49*value;blue-=17*value}
            if(wet){red*=.66;green*=.66;blue*=.74}
          }else if(!tree&&!birds){
            const skyLight=night ? .18:daylight ? .98:.47;
            const gain=skyLight*(1-overcast*.48);
            const warm=R>G*1.16&&G>B*1.16&&R>135;
            const glass=x>1007&&x<1248&&y<282;
            const window=warm&&glass;
            red=mix(R,light,.24*overcast)+gain*(14+value*30);
            green=G+gain*(21+value*43);
            blue=B+gain*(23+value*49);
            if(morning){red+=21*value;green+=8}
            if(window&&daylight){
              red=83+light*.29;green=107+light*.37;blue=153+light*.34;
            }
            if(warm&&!glass&&daylight)red*=.91;
            if(night){red*=.65;green*=.74;blue*=.86}
            if(snow&&y<360&&y>=line[x]&&y<line[x]+2&&x<1405){
              red=194;green=213;blue=238;
            }
          }
        }
        dst[k]=red;dst[k+1]=green;dst[k+2]=blue;dst[k+3]=255;
      }
      city.putImageData(result,0,0);
    }
    const source=getComputedStyle(hero.querySelector('.landscape')).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
    art.onload=()=>{
      try{
        const original=layer().getContext('2d',{willReadFrequently:true});
        original.drawImage(art,0,0,width,height);
        pixels=original.getImageData(0,0,width,height).data;
        prepare();repaint();
      }catch{pixels=null}
    };
    if(source)art.src=source[1];
    function drawSun(c,x,y,morning){
      const glow=c.createRadialGradient(x,y,16,x,y,morning?152:108);
      glow.addColorStop(0,'#fffde3');glow.addColorStop(.22,'rgba(255,246,186,.48)');glow.addColorStop(1,'rgba(255,250,201,0)');
      c.fillStyle=glow;c.fillRect(x-155,y-155,310,310);
      c.fillStyle=morning?'#fff6af':'#fffef0';
      for(let i=-13;i<=13;i++){
        const span=Math.round(Math.sqrt(13.5*13.5-i*i))*2;
        c.fillRect(x-span,y+2*i,span*2,2);
      }
    }
    // Sprites are built from stepped bands, so the cloud edges stay pixel-sharp.
    function buildCloud(p){
      const sprite=p.sprite||(p.sprite=document.createElement('canvas'));
      const scale=p.s*(clear ? .85:1.55);
      sprite.width=Math.ceil(255*scale);sprite.height=Math.ceil(59*scale);
      const ctx=sprite.getContext('2d');
      ctx.translate(Math.round(45*scale),Math.floor(49*scale));
      // Layer the shaded base and a sunlit rim, with a stepped silhouette.
      for(let j=0;j<3;j++){
        ctx.fillStyle=clouds[j===1?1:0];
        for(const [off,w,h] of p.lobes){
          const radius=w*scale*(j===0?1.12:1);
          const high=h*scale*(j===0?1:j===1 ? .85:.24);
          const x=off*scale+(j===1?5:0);
          for(let row=0;row<high;row+=3){
            const span=radius*Math.sqrt(1-(row/high)**2);
            ctx.fillRect(Math.round(x-span),-row-3,Math.round(span*2),3);
          }
        }
      }
    }
    function drawCloud(c,p,t){
      const x=Math.floor(mod(p.x+t*p.speed*(wet?3:1),1900))-404;
      if(x+p.sprite.width<0||x>width)return;
      c.save();
      c.globalAlpha=clear?(weather==='partly' ? .83:.68):.6;
      c.drawImage(p.sprite,x,Math.floor(p.y)-p.sprite.height+10);
      c.restore();
    }
    function paint(c,t){
      const keep=!daylight&&clear;
      if(!pixels)return;
      c.save();
      if(!keep){
        c.drawImage(back,0,0);
        const limit=weather==='clear'?6:weather==='partly'?13:20;
        for(let i=0;i<limit;i++)drawCloud(c,puffs[i],t);
        c.drawImage(front,0,0);
        if(weather==='fog'||wet||snow){
          const fog=weather==='fog';
          const haze=c.createLinearGradient(0,100,0,425);
          const hue=night?'133,156,190':snow?'212,231,253':'171,196,210';
          haze.addColorStop(0,'rgba('+hue+',0)');
          haze.addColorStop(.74,'rgba('+hue+','+(fog ? .64:snow ? .25:.14)+')');
          haze.addColorStop(1,'rgba('+hue+',0)');
          c.fillStyle=haze;c.fillRect(0,102,width,340);
          if(fog)for(let i=0;i<14;i++){
            const [x,y]=particles[i];
            const left=mod(x+t*7,1910)-360;
            const band=c.createLinearGradient(left,0,left+310,0);
            band.addColorStop(0,'transparent');band.addColorStop(.5,'#dbeafa');band.addColorStop(1,'transparent');
            c.fillStyle=band;c.globalAlpha=.18;c.fillRect(left,220+y*.31,310,4+i%5*2);
          }
        }
      }else if(night){
        const shade=c.createRadialGradient(876,281,24,876,281,87);
        shade.addColorStop(0,'#523267');
        shade.addColorStop(.35,'rgba(72,46,105,.75)');
        shade.addColorStop(1,'rgba(49,35,92,0)');
        c.fillStyle=shade;c.fillRect(783,190,186,96);
      }
      if(keep&&weather==='partly'){
        for(let i=0;i<10;i++)drawCloud(c,puffs[i],t);
      }
      c.restore();
    }
    function precipitation(c,t,map){
      const mobile=narrow.matches;
      c.save();
      if(wet||snow){
        const drizzle=weather==='drizzle',storm=weather==='storm';
        const count=snow?430:drizzle?183:storm?525:365;
        c.fillStyle=snow?'#f7fbff':'#d6edff';
        for(let i=0;i<count;i++){
          const [x0,y0,v,a]=particles[i];
          if(snow){
            const x=Math.floor(mod(x0-t*15+Math.sin(t*.94+a)*(10+v*14),width));
            const y=Math.floor(mod(y0+t*(19+v*49),height));
            const s=v>.91?4:v>.54?3:2;
            c.globalAlpha=.38+v*.52;
            c.fillRect(x,y,s,s);
            if(v>.955){c.fillRect(x-2,y+1,s+4,2);c.fillRect(x+1,y-2,2,s+4)}
          }else{
            const speed=(drizzle?260:storm?620:420)*(1+v*.85);
            const slant=storm ? .40:.19;
            const x=mod(x0-t*speed*slant,width),y=mod(y0+t*speed,height);
            const length=(drizzle?5:storm?19:11)*(.6+v);
            c.globalAlpha=(drizzle ? .22:.4)*(.4+v);
            for(let h=0;h<length;h+=3)c.fillRect(Math.round(x-h*slant),Math.floor(y+h),v>.92?2:1,3);
            if(i<109){
              const k=mod(t*1.8+a,1);
              c.globalAlpha=.47*(1-k);
              c.fillRect(x0-6*k,370+y0*.22,13*k,1);
            }
          }
        }
      }
      if(pixels&&(daylight||!clear)&&!mobile){
        const tablet=medium.matches;
        const left=-map.x/map.sx;
        const scale=map.width/map.sx;
        const veil=c.createLinearGradient(left,0,left+scale,0);
        veil.addColorStop(0,'#090c20');
        veil.addColorStop(tablet ? .42:.27,'rgba(9,12,32,.93)');
        veil.addColorStop(tablet ? .515:.41,'rgba(9,12,32,.72)');
        veil.addColorStop(tablet ? .64:.59,'rgba(9,12,32,0)');
        c.globalAlpha=1;c.fillStyle=veil;c.fillRect(0,0,width,height);
      }
      c.restore();
    }
    return {prepare,paint,precipitation};
  }
  return {create};
})();
