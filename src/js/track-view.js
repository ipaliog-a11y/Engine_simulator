// ---- TRACK map: the circuit drawn from the same sampled centreline the lap solver used, with
// the racing line coloured by what is limiting the car at each point. ----
const LIMC={corner:'#ffcc00',brake:'#ff5555',power:'#55dd66',traction:'#4aa3ff'};
const LIMLBL={corner:'CORNERING (grip)',brake:'BRAKING',power:'POWER',traction:'TRACTION (diff/tyres)'};
// Track map view: zoom (1 = fitted) and pan (canvas units), reset whenever the circuit changes.
const trackView={key:'',z:1,x:0,y:0,mcx:320,mcy:210,camMode:'chase',lastCarCam:'chase'};
const TRACK_ZMAX=16;
// Below 1 the camera lifts off the car: at TRACK_ZMIN it shows the whole circuit, north up (build 280).
const TRACK_ZMIN=0.4;
function trackZoomOut(z){return clamp((1-z)/(1-TRACK_ZMIN),0,1);}
function syncTrackCamUI(){
  const m=trackView.camMode==='overview'||trackView.z<=TRACK_ZMIN+0.02?'overview':trackView.camMode;
  ['trackCamMode','raceCamMode'].forEach(id=>{const el=document.getElementById(id);if(el&&el.value!==m)el.value=m;});
}
function setTrackCamMode(mode){
  if(mode==='overview'){trackView.camMode='overview';trackView.z=TRACK_ZMIN;trackView.x=0;trackView.y=0;}
  else{trackView.camMode=mode==='follow'?'follow':'chase';trackView.lastCarCam=trackView.camMode;if(trackView.z<1){trackView.z=1;trackView.x=0;trackView.y=0;}}
  syncTrackCamUI();
}
function trackMapToggle(){
  const out=trackView.camMode==='overview'||trackView.z<1;
  if(out){trackView.camMode=trackView.lastCarCam||'chase';trackViewReset();}
  else{trackView.camMode='overview';trackView.z=TRACK_ZMIN;trackView.x=0;trackView.y=0;syncTrackCamUI();}
}
// Zoom by factor f about the canvas point (vx,vy), keeping the map point under it fixed.
function trackZoomAt(vx,vy,f){
  const z0=trackView.z, z1=clamp(z0*f,TRACK_ZMIN,TRACK_ZMAX);
  if(z1===z0)return;
  // map-space point under the cursor, in base (unzoomed) canvas coordinates
  const bx=trackView.mcx+(vx-trackView.mcx-trackView.x)/z0, by=trackView.mcy+(vy-trackView.mcy-trackView.y)/z0;
  trackView.z=z1;
  trackView.x=vx-trackView.mcx-(bx-trackView.mcx)*z1;
  trackView.y=vy-trackView.mcy-(by-trackView.mcy)*z1;
  if(z1<=1.0001){trackView.x=0;trackView.y=0;}
  if(trackView.camMode==='overview'&&z1>TRACK_ZMIN+0.02)trackView.camMode=trackView.lastCarCam||'chase';
  syncTrackCamUI();
}
function trackViewReset(){trackView.z=1;trackView.x=0;trackView.y=0;if(trackView.camMode==='overview')trackView.camMode=trackView.lastCarCam||'chase';syncTrackCamUI();}
function bindTrackZoom(){
  // canvas CSS pixels -> the 640x420 drawing space
  const toViz=e=>{const r=canvas.getBoundingClientRect();
    // the full-screen track view may be turned a quarter clockwise (a phone held upright): its x runs down
    // the screen and its y from right to left
    if(trackPage.open&&trackPage.rot)return {x:(e.clientY-r.top)*vizW/r.height,y:(r.right-e.clientX)*vizH/r.width};
    return {x:(e.clientX-r.left)*vizW/r.width,y:(e.clientY-r.top)*vizH/r.height};};
  const active=()=>(vizMode==='track'&&trackUI.phase==='live'&&!!lapResult)||(vizMode==='race'&&!!raceUI.run&&raceUI.phase==='live');
  canvas.addEventListener('wheel',e=>{
    if(!active())return;
    e.preventDefault();
    const p=toViz(e);trackZoomAt(p.x,p.y,Math.exp(-e.deltaY*0.0015));
  },{passive:false});
  canvas.addEventListener('dblclick',e=>{if(active())trackViewReset();});
  // Pointer events cover mouse, pen and touch: one pointer drags, two pinch.
  const ptrs=new Map();let last=null,pinch=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!active())return;
    canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,toViz(e));
    if(ptrs.size===1)last=toViz(e);
    if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)};}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!active()||!ptrs.has(e.pointerId))return;
    const p=toViz(e);ptrs.set(e.pointerId,p);
    if(ptrs.size>=2&&pinch){
      const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
      if(pinch.d>1)trackZoomAt((a.x+b.x)/2,(a.y+b.y)/2,d/pinch.d);
      pinch.d=d;
    }else if(last&&trackView.z>1.0001){
      trackView.x+=p.x-last.x;trackView.y+=p.y-last.y;last=p;
    }
  });
  const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;last=ptrs.size===1?[...ptrs.values()][0]:null;};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
}
// ---- live timing: the solved lap, replayed against the clock (build 104) ----
// No new physics: simulateLap already knows the speed, gear, limit and pedals at every point of the
// racing line (its .replay), so this only runs a clock along it and reads them off.
const lapReplay={playing:true,t:0,speed:1,src:null,laps:0,gauges:'digital'};
try{if(localStorage.getItem('pes.gauges')==='analog')lapReplay.gauges='analog';}catch(e){}
function stepReplay(dt){
  const L=lapResult;if(!L||!L.replay)return;
  if(lapReplay.src!==L){lapReplay.src=L;lapReplay.t=0;lapReplay.laps=0;}
  if(!lapReplay.playing)return;
  lapReplay.t+=dt*lapReplay.speed;
  if(lapReplay.t>=L.lap){lapReplay.t-=L.lap;lapReplay.laps++;}
}
// Everything the car is doing at time t into the lap, interpolated between the solver's points.
function replayAt(L,t){
  const R=L.replay,line=L.track.line,n=line.length,tt=R.tAt;
  let lo=0,hi=n-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(tt[mid]<=t)lo=mid;else hi=mid;}
  const i=t>=tt[n-1]?n-1:lo,j=(i+1)%n,tEnd=j?tt[j]:L.lap;
  const f=clamp((t-tt[i])/Math.max(1e-6,tEnd-tt[i]),0,1),mix=(a,b)=>a+(b-a)*f;
  const third=L.lineLength/3,sAt=mix(line[i].s,j?line[j].s:L.lineLength);
  return {i,f,t,x:mix(line[i].x,line[j].x),y:mix(line[i].y,line[j].y),
    hd:Math.atan2(line[j].y-line[i].y,line[j].x-line[i].x),
    v:mix(L.v[i],L.v[j])*3.6,gear:L.gears[i]+1,rpm:mix(R.rpm[i],R.rpm[j]),map:R.map?mix(R.map[i],R.map[j]):1,
    thr:R.thr[i],brk:R.brk[i],gLat:mix(R.gLat[i],R.gLat[j]),gLong:mix(R.gLong[i],R.gLong[j]),
    tF:R.tF?mix(R.tF[i],R.tF[j]):null,tR:R.tR?mix(R.tR[i],R.tR[j]):null,fade:R.fade?R.fade[i]:1,
    steer:R.steer?mix(R.steer[i],R.steer[j])*180/Math.PI:0,pwr:R.pwr?mix(R.pwr[i],R.pwr[j]):0,
    sector:Math.min(2,Math.floor(sAt/third))};
}
// The clock at which each sector ends, from the same recording (equal thirds of the line, as L.sectors).
function sectorEnds(L){
  if(L._sectorEnds)return L._sectorEnds;
  const line=L.track.line,third=L.lineLength/3,out=[];
  for(const b of [third,2*third]){let i=0;while(i<line.length-1&&line[i].s<b)i++;out.push(L.replay.tAt[i]);}
  out.push(L.lap);
  return (L._sectorEnds=out);
}
// The instruments, drawn over the map: speed, gear, rpm, the two pedals and a g-meter.
const REPLAY_HUD_W=184;
// Brake temperature colour: blue cold, green working, yellow near the pads' onset, red past it (fading).
function brakeTempColour(T,onset){
  if(T>=onset)return '#ff4444';
  if(T>=0.85*onset)return '#ffcc00';
  if(T>=150)return '#00ff88';
  return '#00ccff';
}
// Steering and power (build 130). The wheel in the driver's hands is the road wheels' angle times the
// steering ratio set on VEHICLE; power is the crank's, against the engine's peak.
function drawSteerWheel(cx,cy,R,deg){
  ctx.save();ctx.translate(cx,cy);ctx.rotate(deg*Math.PI/180);
  ctx.strokeStyle='#bbc';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.stroke();
  ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-R,0);ctx.lineTo(R,0);ctx.moveTo(0,0);ctx.lineTo(0,R);ctx.stroke();
  ctx.fillStyle='#ff5555';ctx.fillRect(-2,-R-2,4,4);   // the top-dead-centre stripe
  ctx.fillStyle='#ccccd8';ctx.fillRect(-3,-3,6,6);
  ctx.restore();ctx.lineWidth=1;
}
function steerText(st){
  const wd=st.steer*(vehicle.steerRatio||15),side=Math.abs(wd)<0.5?'':(wd>0?' R':' L');
  return {wheel:wd,txt:Math.round(Math.abs(wd))+'°'+side,road:'δ '+Math.abs(st.steer).toFixed(1)+'°'};
}
function powerReadout(st,L){
  const hp=st.pwr/1000/0.7457,peak=Math.max(1,L&&L.pwrPeak?L.pwrPeak/745.7:(engine.score?engine.score.peakHP:1));
  return {hp,kW:st.pwr/1000,frac:clamp(hp/peak,0,1)};
}
function drawShiftLights(x,y,rpm,redline){
  const still=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const f=clamp((rpm||0)/Math.max(1,redline||1),0,1);
  for(let i=0;i<8;i++){
    const on=f>(i+1)/9;
    ctx.fillStyle=!on?'#1a1a22':i>=6?(still||Math.floor(performance.now()/120)%2?'#ff4444':'#00e8ff'):i>=4?'#ffcc00':'#00ff88';
    ctx.fillRect(x+i*12,y,10,6);
  }
}
function drawReplayHud(L,st,W,y0){
  const w=REPLAY_HUD_W,h=232,x0=W-w-10,PS='"Press Start 2P"';
  ctx.fillStyle='rgba(10,10,18,0.86)';ctx.fillRect(x0,y0,w,h);
  ctx.strokeStyle='#33334a';ctx.lineWidth=2;ctx.strokeRect(x0,y0,w,h);
  ctx.fillStyle=C.green;ctx.font='16px '+PS;ctx.fillText(String(Math.round(st.v)),x0+10,y0+26);
  ctx.fillStyle='#778';ctx.font='7px '+PS;ctx.fillText('km/h',x0+12+ctx.measureText(String(Math.round(st.v))).width*16/7,y0+26);
  ctx.fillStyle=C.yellow;ctx.font='12px '+PS;ctx.fillText('G'+st.gear,x0+10,y0+48);
  ctx.fillStyle='#99a';ctx.font='7px '+PS;ctx.fillText(Math.round(st.rpm)+' rpm',x0+48,y0+46);
  // rev bar to the redline
  const rf=clamp(st.rpm/Math.max(1,engine.redline),0,1);
  ctx.fillStyle='#1d1d2b';ctx.fillRect(x0+10,y0+52,96,5);
  ctx.fillStyle=rf>0.92?'#ff5555':rf>0.8?C.yellow:'#00ccff';ctx.fillRect(x0+10,y0+52,96*rf,5);
  drawShiftLights(x0+10,y0+60,st.rpm,engine.redline);
  if((st.tF||0)>450||(st.tR||0)>450){
    ctx.fillStyle='#ff4422';ctx.fillRect(x0+120,y0+15,7,7);
    ctx.font='6px '+PS;ctx.fillText(tr('HOT BRK'),x0+130,y0+22);
  }
  // pedals
  const bar=(lbl,val,col,yy)=>{ctx.fillStyle='#778';ctx.font='6px '+PS;ctx.fillText(lbl,x0+10,yy+6);
    ctx.fillStyle='#1d1d2b';ctx.fillRect(x0+40,yy,66,7);ctx.fillStyle=col;ctx.fillRect(x0+40,yy,66*clamp(val,0,1),7);};
  bar('THR',st.thr,'#00ff88',y0+72);bar('BRK',st.brk,st.fade<0.999?'#ff8800':'#ff5555',y0+86);
  ctx.fillStyle='#667';ctx.font='6px '+PS;
  ctx.fillText(Math.round(st.thr*100)+'% / '+Math.round(st.brk*100)+'%',x0+10,y0+107);
  if(engine.intake!=='na'){const b=st.map-1;ctx.fillStyle=b>0.02?'#ff8800':'#99a';
    ctx.fillText(tr('BOOST')+' '+(b>=0?'+':'')+b.toFixed(2)+' bar',x0+10,y0+123);}
  drawGMeter(st,x0+146,y0+86,30,y0+128);
  // engine power now, as a bar against the peak
  const pw=powerReadout(st,L);
  bar(tr('PWR'),pw.frac,'#ffaa00',y0+136);
  ctx.fillStyle='#99a';ctx.font='6px '+PS;ctx.fillText(Math.round(pw.hp)+' hp • '+Math.round(pw.kW)+' kW',x0+10,y0+156);
  // steering wheel
  const sw=steerText(st);
  drawSteerWheel(x0+150,y0+168,16,sw.wheel);
  ctx.fillStyle='#778';ctx.font='6px '+PS;ctx.fillText(tr('STEER'),x0+10,y0+174);
  ctx.fillStyle=C.yellow;ctx.font='8px '+PS;ctx.fillText(sw.txt,x0+50,y0+175);
  ctx.fillStyle='#667';ctx.font='6px '+PS;ctx.fillText(sw.road,x0+10,y0+188);
  drawBrakeCells(L,st,x0,y0+h-30);
}
// g-meter: lateral across, longitudinal up for braking (the way a driver is thrown), rings at 1 g
// and at the tyre's grip. Shared by both instrument sets.
function drawGMeter(st,cx,cy,R,yTxt){
  const PS='"Press Start 2P"',gMax=Math.max(1.5,vehicle.mu*1.2),sc=R/gMax;
  ctx.strokeStyle='#26263a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-R,cy);ctx.lineTo(cx+R,cy);ctx.moveTo(cx,cy-R);ctx.lineTo(cx,cy+R);ctx.stroke();
  ctx.strokeStyle='#44445e';ctx.beginPath();ctx.arc(cx,cy,sc,0,Math.PI*2);ctx.stroke();
  ctx.setLineDash([2,3]);ctx.strokeStyle='#886622';ctx.beginPath();ctx.arc(cx,cy,vehicle.mu*sc,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  const gx=cx+clamp(st.gLat,-gMax,gMax)*sc,gy=cy-clamp(-st.gLong,-gMax,gMax)*sc;
  ctx.fillStyle=C.yellow;ctx.fillRect(gx-3,gy-3,6,6);
  ctx.fillStyle='#99a';ctx.font='6px '+PS;ctx.textAlign='center';
  ctx.fillText(Math.hypot(st.gLat,st.gLong).toFixed(2)+' g',cx,yTxt);ctx.textAlign='left';
  ctx.fillStyle='#556';ctx.fillText('1g',cx+sc*0.72+2,cy-sc*0.72);
}
// Brake temperatures, front and rear, with the pads' fade showing when the fronts pass their onset.
function drawBrakeCells(L,st,x0,yb){
  if(st.tF!=null){
    const on=L.brakeOnset,PS2='6px "Press Start 2P"';
    const cell=(lbl,T,xx)=>{ctx.fillStyle='#778';ctx.font=PS2;ctx.fillText(lbl,xx,yb);
      ctx.fillStyle=brakeTempColour(T,on);ctx.fillRect(xx+8,yb-7,8,8);
      ctx.font='8px "Press Start 2P"';ctx.fillText(Math.round(T)+'°',xx+20,yb+1);};
    cell('F',st.tF,x0+10);cell('R',st.tR,x0+80);
    ctx.font=PS2;
    if(st.fade<0.999){ctx.fillStyle='#ff4444';ctx.fillText(tr('BRAKE FADE')+' −'+Math.round((1-st.fade)*100)+'%',x0+10,yb+14);}
    else{ctx.fillStyle='#556';ctx.fillText(tr('BRAKES')+' • '+tr('fade from')+' '+on+'°C',x0+10,yb+14);}
  }
}
// Analog instruments (build 112): a rev counter, a speedometer and, on a turbo or supercharged engine, a
// boost gauge reading manifold pressure against atmosphere (vacuum below zero), the way a dashboard does.
// Same readings as the digital set, from the same replay.
const niceStep=(span,n)=>{const raw=span/n;for(const s of [0.25,0.5,1,2,5,10,20,25,40,50,100])if(s>=raw)return s;return 100;};
// One dial: value v on a scale lo..hi swept over 270 degrees from bottom-left; red from `red` up.
function drawDial(cx,cy,R,lo,hi,v,step,lbl,red,fmt){
  const PS='"Press Start 2P"',a0=0.75*Math.PI,sw=1.5*Math.PI,ang=x=>a0+sw*clamp((x-lo)/(hi-lo),0,1);
  ctx.fillStyle='#0c0c14';ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#44445e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();
  if(red!=null&&red<hi){ctx.strokeStyle='#aa2222';ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,R-4,ang(red),ang(hi));ctx.stroke();}
  ctx.lineWidth=1;ctx.font='5px '+PS;ctx.textAlign='center';ctx.textBaseline='middle';
  const nT=Math.round((hi-lo)/step),every=nT>8?2:1;
  for(let k=0;k<=nT;k++){
    const x=lo+k*step,a=ang(x),c=Math.cos(a),sn=Math.sin(a),big=k%every===0;
    ctx.strokeStyle=red!=null&&x>=red?'#ff5555':'#99a';
    ctx.beginPath();ctx.moveTo(cx+c*(R-2),cy+sn*(R-2));ctx.lineTo(cx+c*(R-(big?8:5)),cy+sn*(R-(big?8:5)));ctx.stroke();
    if(big){ctx.fillStyle='#bbc';ctx.fillText(fmt(x),cx+c*(R-14),cy+sn*(R-14));}
  }
  ctx.fillStyle='#667';ctx.fillText(lbl,cx,cy+R*0.38);
  const a=ang(v);
  ctx.strokeStyle='#ff6633';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx-Math.cos(a)*4,cy-Math.sin(a)*4);
  ctx.lineTo(cx+Math.cos(a)*(R-6),cy+Math.sin(a)*(R-6));ctx.stroke();
  ctx.fillStyle='#ccccd8';ctx.fillRect(cx-2,cy-2,4,4);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.lineWidth=1;
}
function drawAnalogHud(L,st,W,y0){
  const w=REPLAY_HUD_W,h=250,x0=W-w-10,PS='"Press Start 2P"';
  ctx.fillStyle='rgba(10,10,18,0.86)';ctx.fillRect(x0,y0,w,h);
  ctx.strokeStyle='#33334a';ctx.lineWidth=2;ctx.strokeRect(x0,y0,w,h);
  // rev counter in thousands, red from the redline; the gear in its face
  const rl=Math.max(1000,engine.redline),rMax=Math.ceil(rl/1000+0.5)*1000;
  drawDial(x0+47,y0+47,40,0,rMax,st.rpm,1000,'x1000',rl,x=>String(x/1000));
  ctx.fillStyle=C.yellow;ctx.font='8px '+PS;ctx.textAlign='center';ctx.fillText(String(st.gear),x0+47,y0+79);
  // speedometer to the car's top speed with some room above it
  const top=Math.max(160,(perf&&perf.topSpeed)||L.vMax||160),vMax=Math.ceil(top*1.1/20)*20,vs=niceStep(vMax,7);
  drawDial(x0+137,y0+47,40,0,Math.ceil(vMax/vs)*vs,st.v,vs,'km/h',null,x=>String(x));
  ctx.fillStyle=C.green;ctx.font='7px '+PS;ctx.textAlign='center';ctx.fillText(String(Math.round(st.v)),x0+137,y0+80);
  ctx.textAlign='left';
  // boost gauge on a forced engine; the pedals beside it either way
  const yb=y0+126;
  if(engine.intake!=='na'){
    const peak=Math.max(0.5,...(L.replay.map||[1]).map(x=>x-1)),bHi=Math.ceil((peak+0.25)*2)/2;
    drawDial(x0+34,yb,26,-1,bHi,st.map-1,0.5,'bar',null,x=>x===0?'0':(Math.abs(x%1)<1e-9?String(x):''));
    ctx.fillStyle='#778';ctx.font='5px '+PS;ctx.textAlign='center';ctx.fillText(tr('BOOST'),x0+34,yb+33);ctx.textAlign='left';
  }
  const pedal=(xx,val,col,lbl)=>{ctx.fillStyle='#1d1d2b';ctx.fillRect(xx,yb-26,10,52);
    const hh=52*clamp(val,0,1);ctx.fillStyle=col;ctx.fillRect(xx,yb+26-hh,10,hh);
    ctx.fillStyle='#778';ctx.font='5px '+PS;ctx.fillText(lbl,xx-1,yb+34);};
  const px0=engine.intake!=='na'?x0+70:x0+40;
  pedal(px0,st.thr,'#00ff88','T');pedal(px0+16,st.brk,st.fade<0.999?'#ff8800':'#ff5555','B');
  drawGMeter(st,x0+148,yb,26,yb+36);
  // power bar and steering wheel, in a strip above the brakes
  const pw=powerReadout(st,L),sw=steerText(st),ys=y0+182;
  ctx.fillStyle='#778';ctx.font='5px '+PS;ctx.fillText(tr('PWR'),x0+10,ys+6);
  ctx.fillStyle='#1d1d2b';ctx.fillRect(x0+34,ys,74,7);ctx.fillStyle='#ffaa00';ctx.fillRect(x0+34,ys,74*pw.frac,7);
  ctx.fillStyle='#99a';ctx.font='6px '+PS;ctx.fillText(Math.round(pw.hp)+' hp',x0+10,ys+22);
  ctx.fillStyle=C.yellow;ctx.fillText(sw.txt,x0+70,ys+22);
  ctx.fillStyle='#667';ctx.font='5px '+PS;ctx.fillText(sw.road,x0+70,ys+34);
  drawSteerWheel(x0+150,ys+16,15,sw.wheel);
  drawBrakeCells(L,st,x0,y0+h-22);
}
// On a phone the page's 640-wide drawing was squeezed into about 360 pixels and the instruments' 6-pixel text
// came out near 3. There the TRACK view draws on a grid of the screen's own width, taller than wide, so a unit is
// a pixel again: the instruments keep their size and the map gets the room under them (build 280).
function trackGrid(){
  if(trackPage.open||racePage.open)return;
  const tall=vizMode==='track'&&innerWidth<=600,w=tall?clamp(Math.round(canvas.getBoundingClientRect().width)||360,340,420):640,h=tall?520:420;
  if(vizW!==w||vizH!==h){vizW=w;vizH=h;sizeCanvas();}
}
// Words on as many rows as they need, broken between items.
function wrapItems(items,x,y,maxW,lh,gap){
  let cx=x;
  for(const it of items){
    const w=ctx.measureText(it.txt).width+(it.col?12:0);
    if(cx>x&&cx+w>x+maxW){cx=x;y+=lh;}
    if(it.col){ctx.fillStyle=it.col;ctx.fillRect(cx,y-7,8,8);}
    ctx.fillStyle=it.fg;ctx.fillText(it.txt,cx+(it.col?12:0),y);
    cx+=w+gap;
  }
  return y;
}
const trackUI={phase:'setup',weather:'dry',air:22,tyre:'own'};
function trackWetness(wx){
  if(wx==='wet')return RACE.wetFull;
  if(wx==='damp'||wx==='drying')return 0.4*RACE.wetFull;
  return 0;
}
function trackWeatherLabel(wx){
  const m={dry:'DRY',damp:'DAMP',wet:'WET',rain:'RAIN LATER',drying:'DRYING'};
  return tr(m[wx]||'DRY');
}
function syncTrackPanel(){
  const s=document.getElementById('trackSetup'),l=document.getElementById('trackLive');
  const live=trackUI.phase==='live'&&!!lapResult;
  if(s)s.hidden=live;
  if(l)l.hidden=!live;
}
function renderTrackSetup(){
  syncTrackPanel();
  const head=document.getElementById('trkPreviewHead'),note=document.getElementById('trkPreviewNote');
  const T=TRACKS[trackKey]?buildTrack(trackKey):null;
  if(!T){if(head)head.textContent='—';if(note)note.textContent='';return;}
  let zMin=Infinity,zMax=-Infinity;
  for(const q of T.line||T.pts||[]){const z=q.z||0;if(z<zMin)zMin=z;if(z>zMax)zMax=z;}
  const elev=isFinite(zMin)?Math.round(zMax-zMin):0;
  if(head)head.innerHTML='<b>'+esc(T.label)+'</b> • '+(T.length/1000).toFixed(2)+' km • '+T.corners+' '+tr('corners')+' • '+elev+' m '+tr('elevation');
  if(note)note.textContent=tr(T.blurb||'');
}
// Shared circuit map preview for the Drive landing pages (TRACK, RACE, CHAMP).
function drawTrackPreview(key,opts){
  const W=vizW,H=vizH,o=opts||{};
  ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
  const T=TRACKS[key]?buildTrack(key):null;
  if(!T){
    drawPixelRect(0,0,W,28,'#12121c');
    ctx.fillStyle=C.yellow;ctx.font='10px "Press Start 2P"';ctx.fillText(o.title||tr('TEST TRACK'),12,19);
    return;
  }
  const wx=o.weather||'dry',w=o.wet!=null?o.wet:trackWetness(wx);
  const topBar=34,botLines=(o.sub&&o.sub.length)?o.sub.length:1,botBar=26+botLines*13;
  sceneBind(T);
  sceneWeather(wx==='rain'?'dry':wx==='drying'?'damp':wx,w);
  const cam=sceneOverview(W,H,{t:topBar,b:botBar,l:12,r:12});
  scenePaint(ctx,cam,{cars:[]});
  ctx.fillStyle='rgba(13,13,24,0.82)';ctx.fillRect(0,H-botBar,W,botBar);
  drawPixelRect(0,0,W,28,'#12121c');
  ctx.fillStyle=C.yellow;ctx.font='10px "Press Start 2P"';
  ctx.fillText((o.title||tr('TEST TRACK'))+' • '+T.label,12,19);
  if(o.air!=null||o.weather){
    ctx.textAlign='right';ctx.font='7px "Press Start 2P"';ctx.fillStyle=w>0?'#66ccff':'#88aacc';
    const tag=trackWeatherLabel(wx)+(o.air!=null?'  '+o.air+'°C':'');
    ctx.fillText(tag,W-12,19);ctx.textAlign='left';
  }
  let zMin=Infinity,zMax=-Infinity;
  for(const q of T.line||T.pts||[]){const z=q.z||0;if(z<zMin)zMin=z;if(z>zMax)zMax=z;}
  const elev=isFinite(zMin)?Math.round(zMax-zMin):0;
  ctx.font='7px "Press Start 2P"';
  wrapItems([(T.length/1000).toFixed(2)+' km',T.wLabel+' '+tr('wide'),T.corners+' '+tr('corners'),elev+'m '+tr('elevation')]
    .map((t,k)=>({fg:'#99a',txt:(k?'• ':'')+t})),12,H-botBar+14,W-24,12,7);
  if(o.sub&&o.sub.length){
    ctx.font='7px "Press Start 2P"';
    o.sub.forEach((line,i)=>{ctx.fillStyle=i===0?C.green:'#889';ctx.fillText(line,12,H-botBar+30+i*13);});
  }
}
function drawTrack(){
  trackGrid();
  const W=vizW,H=vizH,narrow=W<560;
  const L=lapResult;
  if(trackUI.phase!=='live'||!L){
    drawTrackPreview(trackKey,{weather:trackUI.weather,air:trackUI.air,title:tr('TEST TRACK'),
      sub:[!powertrain().ready()||!vehicle.mass?tr('BUILD AN ENGINE FIRST'):tr('Select a circuit and conditions, then press START LAP.')]});
    return;
  }
  ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
  const live=L.replay?replayAt(L,lapReplay.t):null;
  const T=L.track,topBar=narrow?74:62,botBar=narrow?58:52;
  if(trackView.key!==T.label){trackView.key=T.label;trackView.z=1;trackView.x=0;trackView.y=0;}
  const z=trackView.z||1;
  const cond=L.cond||{weather:'dry',wet:0,air:22,tyre:'own'};
  sceneBind(T);
  sceneWeather(cond.weather,cond.wet);
  let car=null;
  if(live){
    const vMs=(live.v||0)/3.6;
    const slip=Math.max(-0.18,Math.min(0.18,(live.gLat||0)*(cond.wet>0.1?0.095:0.065)));
    car=Object.assign(scenePose(T.line,live.i+live.f),{name:vehicle.chLabel,col:carLivery(vehicle),brk:live.brk||0,steer:(live.steer||0)*Math.PI/180,pos:1,speed:vMs,latG:live.gLat||0,longG:live.gLong||0,slip,gear:live.gear});   // a smooth place and heading
  }
  // The zoom scales the picture about the car and the pan slides it, both in screen units, so the point
  // under the cursor stays put (trackZoomAt). With no car to sit behind, the whole circuit is shown.
  const isFollow=trackView.camMode==='follow'&&typeof sceneFollow==='function',isOv=trackView.camMode==='overview';
  const frac=isFollow?0.52:0.70;
  trackView.mcx=W/2;trackView.mcy=car&&!isOv?H*frac:H/2;
  const ovOpts={t:topBar,b:botBar+6,r:narrow?0:REPLAY_HUD_W+14};
  let cam=(car&&!isOv)?(isFollow?sceneFollow(car,W,H,18.5*Math.max(1,z),frac):sceneChase(car,W,H,18.5*Math.max(1,z),frac)):sceneOverview(W,H,ovOpts);
  if(!car||isOv)cam.scale*=Math.max(1,z);
  else if(z<1)cam=sceneBlend(cam,sceneOverview(W,H,ovOpts),trackZoomOut(z));
  scenePan(cam,trackView.x||0,trackView.y||0);
  scenePaint(ctx,cam,{cars:car?[car]:[],lap:L});
  ctx.fillStyle='rgba(13,13,24,0.72)';ctx.fillRect(0,28,W,topBar-32);ctx.fillRect(0,H-botBar-6,W,botBar+6);   // the text keeps a dark ground
  drawPixelRect(0,0,W,28,'#12121c');
  ctx.fillStyle=C.yellow;ctx.font='10px "Press Start 2P"';
  ctx.fillText(tr('TEST TRACK')+' • '+L.track.label,12,19);
  ctx.textAlign='right';ctx.font='7px "Press Start 2P"';ctx.fillStyle=cond.wet>0?'#66ccff':'#88aacc';
  ctx.fillText(trackWeatherLabel(cond.weather)+'  '+cond.air+'°C',W-12,19);ctx.textAlign='left';
  ctx.fillStyle=C.green;ctx.font='14px "Press Start 2P"';ctx.fillText(fmtLap(live?lapReplay.t:L.lap),12,50);
  ctx.font='7px "Press Start 2P"';ctx.fillStyle='#778';
  let lx0=narrow?12:14+ctx.measureText(fmtLap(L.lap)).width*2;
  const ly0=narrow?64:50;   // on a narrow grid the lap and its sectors take a row of their own
  ctx.fillText(live?tr('LAP')+' '+fmtLap(L.lap):tr('LAP TIME'),lx0,ly0);
  if(live){
    const ends=sectorEnds(L);lx0+=ctx.measureText(tr('LAP')+' '+fmtLap(L.lap)).width+16;
    for(let k=0;k<3;k++){
      const done=k<live.sector,cur=k===live.sector;
      ctx.fillStyle=done?C.yellow:cur?'#00ccff':'#556';
      const txt='S'+(k+1)+' '+(done?L.sectors[k].toFixed(2):cur?(lapReplay.t-(k?ends[k-1]:0)).toFixed(1):'—');
      ctx.fillText(txt,lx0,ly0);lx0+=ctx.measureText(txt).width+12;
    }
  }
  // on a phone the instruments would cover the map: they give way to it
  if(live&&!(narrow&&trackZoomOut(z)>0.5))(lapReplay.gauges==='analog'?drawAnalogHud:drawReplayHud)(L,live,W,topBar);
  // how to drive the view, and where it is (a phone has the MAP button, and no room for the line)
  ctx.font='6px "Press Start 2P"';ctx.fillStyle='#556';ctx.textAlign='right';
  if(!narrow)ctx.fillText((z>1.01?tr('ZOOM')+' '+z.toFixed(1)+'×  •  ':'')+tr('scroll or pinch to zoom • drag to pan • double-click to reset'),W-12,H-botBar+4);
  ctx.textAlign='left';
  // Legend along the bottom: how much of the lap distance each limit accounts for.
  ctx.font='7px "Press Start 2P"';
  const yl=wrapItems(['power','traction','corner','brake'].map(k=>({col:LIMC[k],fg:'#99a',txt:tr(LIMLBL[k])+' '+Math.round(L.counts[k]/L.lineLength*100)+'%'})),14,narrow?H-botBar+8:H-29,W-28,12,narrow?12:18);
  wrapItems([(T.length/1000).toFixed(2)+' km',T.wLabel+' '+tr('wide'),T.corners+' '+tr('corners'),Math.round(L.zMax-L.zMin)+'m '+tr('elevation'),tr('avg')+' '+Math.round(L.avg)+' km/h']
    .map((t,k)=>({fg:'#778',txt:(k?'• ':'')+t})),14,narrow?yl+13:H-12,W-28,12,7);
}
function renderLap(){
  const head=document.getElementById('lapHead'),grid=document.getElementById('lapGrid'),note=document.getElementById('lapNote');
  if(!head||!grid)return;
  const L=lapResult;
  if(!L){head.textContent='—';grid.innerHTML='';if(note)note.textContent='';return;}
  const cond=L.cond||{weather:'dry',wet:0,air:22,tyre:'own'};
  const tyreTag=cond.tyre==='inter'?' • '+tr('INTERS'):cond.tyre==='wet'?' • '+tr('FULL WET'):'';
  head.innerHTML='<b>'+L.track.label+'</b> • '+trackWeatherLabel(cond.weather)+' '+cond.air+'°C'+tyreTag+' • '+(L.length/1000).toFixed(2)+' km • '+L.corners+' '+tr('corners')+' • '+Math.round(L.zMax-L.zMin)+' m '+tr('elevation');
  const cell=(k,v,u,cls)=>'<div class="perf-cell '+(cls||'')+'"><span class="k">'+k+'</span><div class="v">'+v+'</div><span class="u">'+(u||'')+'</span></div>';
  grid.innerHTML=
    cell(tr('LAP TIME'),fmtLap(L.lap),'','hero wide')+
    cell(tr('AVG SPEED'),Math.round(L.avg),'km/h')+
    cell(tr('SECTOR 1'),L.sectors[0].toFixed(2),'s')+
    cell(tr('SECTOR 2'),L.sectors[1].toFixed(2),'s')+
    cell(tr('SECTOR 3'),L.sectors[2].toFixed(2),'s')+
    cell(tr('SLOWEST'),Math.round(L.vMin),'km/h')+
    cell(tr('FASTEST'),Math.round(L.vMax),'km/h')+
    cell(tr('SHIFTS'),L.shifts,'−'+L.shiftLoss.toFixed(2)+'s')+
    (L.balance&&L.balance.under+L.balance.over>0?(()=>{const b=L.balance,us=b.under/(b.under+b.over),mg=Math.abs(b.margin)*100;
      const w=mg<1.5?tr('NEUTRAL'):us>=0.5?tr('UNDERSTEER'):tr('OVERSTEER');
      return cell(tr('BALANCE'),w,mg<1.5?'':(us>=0.5?tr('front'):tr('rear'))+' '+tr('limits')+' · '+mg.toFixed(0)+'%');})():'')+
    (L.brakeMaxF!=null?cell(tr('BRAKE TEMP'),'<span style="color:'+brakeTempColour(L.brakeMaxF,L.brakeOnset)+'">'+Math.round(L.brakeMaxF)+'°C</span>',
      L.brakeMaxF>=L.brakeOnset?tr('BRAKE FADE')+' −'+Math.round((1-Math.min(...L.replay.fade))*100)+'%':tr('fade from')+' '+L.brakeOnset+'°C'):'')+
    (L.ev?evLapCells(L.ev,cell):'');   // the electric drive's heat and energy (build 180)
  if(note)note.textContent=tr(L.track.blurb);
}
