// ---- Turbo spool: how much of the target boost is available at a given RPM ----
// A turbo needs exhaust energy to spool, so boost builds with RPM along a logistic
// curve. Smaller turbos spool early (strong midrange) but choke the top end; larger
// turbos are laggy down low but flow more up top.
function spoolFrac(rpm){
  return 1/(1+Math.exp(-(rpm-engine.spool50)/engine.spoolWidth));
}
// Steady compressor pressure ratio above atmosphere at an RPM (turbo spools with RPM;
// a supercharger is crank-driven so it makes boost almost from idle).
function boostAvail(rpm){
  if(engine.intake==='turbo'){
    if(state.turboBlown)return 0;   // failed cartridge: compressor no longer builds boost
    // Steady boost is now SOLVED from the shaft power balance, not read off a logistic curve in
    // rpm. spool50 and spoolWidth are gone: where a turbo comes on song is where its turbine can
    // finally supply what its compressor is drawing, which depends on the wheel, the housing A/R,
    // the exhaust energy available and the engine's own swallowing capacity.
    const tb=engine.boostTable;
    if(!tb||!tb.length)return engine.boost_bar*spoolFrac(rpm);
    if(rpm<=tb[0].rpm)return tb[0].bar;
    for(let i=1;i<tb.length;i++)if(rpm<=tb[i].rpm){
      const a=tb[i-1],b=tb[i];return a.bar+(b.bar-a.bar)*(rpm-a.rpm)/(b.rpm-a.rpm);
    }
    return tb[tb.length-1].bar;
  }
  if(engine.intake==='supercharger'){
    const sc=SC_TYPE[engine.scType]||SC_TYPE.roots;
    return Math.min(engine.boost_bar*boostTaperFrac(rpm)*clamp(sc.lo+(sc.hi-sc.lo)*Math.pow(rpm/engine.redline,sc.exp),0,1),tqLimitBoost(rpm),knockLimitBoost(rpm));   // the bypass valve holds the taper, the torque limit and the knock limit
  }
  return 0;
}
// Where the solved boost first reaches half the setting (build 290; the readout showed the logistic fallback's point).
function boostHalfRpm(){
  const tb=engine.boostTable,h=engine.boost_bar/2;
  if(!tb||!tb.length||!(h>0))return engine.spool50;
  if(tb[0].bar>=h)return tb[0].rpm;
  for(let i=1;i<tb.length;i++)if(tb[i].bar>=h){const a=tb[i-1],b=tb[i];return a.rpm+(b.rpm-a.rpm)*(h-a.bar)/(b.bar-a.bar);}
  return engine.redline;
}
// Extra IMEP (bar) from an active nitrous shot (WOT only, while the bottle has charge).
function nitrousImep(){return state.nitrousActive&&state.nitrousCharge>0&&state.throttle>0.5?engine.nitrousBar||0:0;}   // ||0: unset mid-build (build 505)
// Wide-open-throttle manifold pressure at an RPM (used for the dyno sweep).
function wotMapAt(rpm){return 1.0+boostAvail(rpm);}
// Live manifold pressure is now an integrated state variable (see stepEngine).
function liveMap(){return state.map;}

// ---- Physics (all derived from the engine spec + live state) ----
// The intercooler's effectiveness at a charge flow: it rises as the flow falls, each kilogram meeting the same surface
// for longer (build 136). Since build 256 it is the core's own, from its fins on both sides (icEps in src/js/parts.js);
// it was the factory cores' quoted 0.62 and 0.82 at the redline flow at 1 bar, with an NTU law around it.
// Standstill / low-speed intercooler face velocity (m/s): at v = 0 without ram air, only
// cooling-fan pull-through / convection (~2.0 m/s, SAE cooling-module pull-through) crosses an
// air-to-air core, ramping linearly with road speed to freeway IC_FACE_V (11 m/s) by 25 m/s (90 km/h).
// Dyno sweeps and build-time tables leave state.icFaceV null (nominal IC_FACE_V dyno fan airflow).
const IC_FACE_V_IDLE=2.0;
function icFaceVel(v_ms){
  if(v_ms==null)return IC_FACE_V;
  return clamp(IC_FACE_V_IDLE+(IC_FACE_V-IC_FACE_V_IDLE)*(Math.max(0,v_ms)/25),IC_FACE_V_IDLE,IC_FACE_V);
}
function icEffAt(m,faceV){
  const v=faceV!=null?faceV:(state.icFaceV!=null?state.icFaceV:IC_FACE_V);
  return icEps(icGeom(engine),m,v);
}
function wmActiveFrac(map){
  if(!engine||engine.intake==='na'||!engine.waterMeth||engine.waterMeth==='none'||!(state.wmCharge>0))return 0;
  return clamp((map-WM_ONSET_MAP)/(WM_FULL_MAP-WM_ONSET_MAP),0,1);
}
function wmCoolingC(map){
  const wf=wmActiveFrac(map);if(!(wf>0))return 0;
  const spec=WATER_METH[engine.waterMeth];if(!spec)return 0;
  // ΔT = η_evap * (m_inj / m_air) * h_fg / c_p,air
  return wf*WM_EVAP_EFF*(spec.flowRatio*spec.hfg)/CP_AIR_KJ;
}
function wmOctaneBonus(map){
  const wf=wmActiveFrac(map);if(!(wf>0))return 0;
  const spec=WATER_METH[engine.waterMeth];if(!spec||!(spec.methFrac>0))return 0;
  // Methanol (RON 109) blended at ~15% of fuel mass raises effective octane linearly toward 109 RON
  const methFuelShare=0.15*wf*(spec.methFrac/0.5);
  return Math.max(0,109-(engine.effOctane||95))*methFuelShare;
}
function wmPumpA(map){
  return wmActiveFrac(map)*WM_PUMP_AMPS;
}
function effIAT(map,rpm){
  // Forced induction heats the charge; an intercooler removes most of it. High-enthalpy
  // fuels (ethanol/methanol) evaporatively cool the charge — denser air and less knock.
  let t=state.iat;
  if(engine.intake!=='na'){
    // Real compression heating, not a per-bar constant. Squeezing air heats it by
    // T1·(PR^((γ−1)/γ) − 1) if the compressor were perfect, and by that divided by the
    // compressor's efficiency in the real world — so the term grows faster than linearly with
    // boost, and grows again as efficiency falls off the map. The intercooler then gives back
    // its effectiveness times that rise. This is the term that punishes over-boosting a small
    // frame: at PR 3.5 on a frame running 0.59 efficient, the charge arrives ~240 °C before the
    // core and still ~70 °C after it, where a flat 5 °C/bar said 38 °C.
    const PR=Math.max(1,map);
    // At the efficiency the compressor has AT THIS FLOW, not one design figure for the whole map: near
    // choke at the top end a frame runs well off its island and the charge arrives hotter — a real
    // part of why a turbo engine rolls off before its limiter. (Turbos use the wheel island map;
    // superchargers use their blower-type efficiency law scAdiabaticEff.)
    const rise=compOutletT(map,rpm)-t;
    t+=rise*(1-(rpm>0?icEffAt(airFlowAt(rpm,PR)):(engine.icEff||0)));
  }
  t-=engine.chargeCool*(engine.injector==='direct'?1.15:1.0);   // DI cools the charge slightly more
  t-=wmCoolingC(map);
  return t;
}
function mbtAdvance(rpm,map){
  // Simplified "minimum advance for best torque": more at speed, less under load.
  return clamp(18+(rpm/engine.redline)*14-(map-1)*6,8,40);
}
function computeVE(rpm,map){
  // backPressureBar reads engine.boostNow, and the overlap term (scavengeGain) calls it below. This was
  // only set further down, AFTER scavengeGain had run, so every turbo VE was computed with the PREVIOUS
  // call's boost: within a sweep the point 100 rpm earlier, and at the start of a sweep whatever ran
  // last — often the last sweep's redline. On a 2.0 turbo that was a 16% torque error at 1200 rpm,
  // and the dyno, the design curve and the live bench could disagree depending on call order.
  engine.boostNow=map;
  const peak=engine.vePeakRpm;
  // Asymmetric generalized-bell (Cauchy/Lorentzian-family) curve: flat plateau around
  // the peak; the low-rpm side is narrower (torque builds later) and the high-rpm side
  // wider (shoulders fall off far more gently than a Gaussian, so power holds up top).
  const w=rpm<peak?engine.veWidthLo:engine.veWidthHi;
  // Where the engine's own breathing physics is modelled, there is no bell: the shape comes out of
  // late-IVC backflow (low end), wave action (structure) and port Mach / valve float (top end), with
  // veAmp as a flat ceiling. Where it is not, the fitted bell remains — see engine.veBell.
  // Build 122: where the intake stroke is integrated (fillTable) it carries the whole of the filling, heated and
  // cam-shaped, so the flat ceiling and the cam bonus are not applied on top of it.
  let ve=engine.veBell?engine.veAmp/(1+Math.pow(Math.abs((rpm-peak)/w),2*engine.veShoulder)):engine.fillTable?1:engine.veAmp;
  // ---- derived gas dynamics (see PHYSICS CORE) ----
  // These four lines replace EXHAUST{topGain,lowLoss} and CAM{scav,lowLoss} — four fitted numbers
  // for two physical effects. Both waves swing both ways, so a badly matched pipe COSTS VE here.
  if(engine.primL){
    const chargeK=effIAT(map,rpm)+273.15, Tex=egtAt(rpm,map,_veLam);   // _veLam: the burned mixture, inside the VE loop
    // The intake stroke, integrated (build 121, intakeFill): the late-IVC loss, the column's momentum and
    // the runner's tuning in one. Until build 121 the geometric trapping loss and a ram wave that could
    // only repay it.
    ve*=fillAt(rpm);
    ve*=1+scavengeGain(rpm,Tex)+twoStrokePipeGain(rpm,engine,Tex);
    engine.boostNow=map;
    ve*=1-residualLoss(1+backPressureBar(rpm,Tex),Math.max(0.3,map),engine.compression);
  }
  // What makes a turbo fall off up top, all derived now:
  //   · CHOKE — the compressor cannot pass more air past the inducer's sonic limit (below, from the
  //     same inducer area as the flow rating, so the rating and the limit cannot disagree);
  //   · the compressor off its island near choke, so the charge arrives hotter (effIAT, per point);
  //   · the turbine off its best blade-speed ratio at high flow, so back-pressure rises to make the
  //     compressor's work (turbineWorkMean), costing pumping work and residual knock.
  // `turboChoke` — a fitted VE taper of 2.5-10% per frame from the VE peak to the redline — stood in for
  // all of this until build 94. It came out once a fitted knock step stopped deciding whether turbo
  // engines collapsed at the top (knockAt).
  if(engine.chokeFlow_kgs>0){
    const rho=map*101325/(287*(effIAT(map,rpm)+273.15));
    const demand=(engine.displacement_L/1000)*ve*(rpm/60*engine.chargesPerRev)*rho;
    if(demand>engine.chokeFlow_kgs)ve*=engine.chokeFlow_kgs/demand;
  }
  // The air filter (build 210) and a carburettor's venturi (build 244): the pressure each drops at the flow it passes
  // leaves the charge that much thinner.
  const Q=airFlowM3s(rpm,map,ve);
  ve*=Math.max(0.05,1-(filterDp(Q)+carbDp(Q))/101325);
  ve*=(0.97+0.03*clamp(map/engine.mapMax,0,1.2));
  // ---- derived valvetrain limits (see PHYSICS CORE) ----
  // These replace a valve-float term that only fired ABOVE the redline and so never ran inside the
  // engine's own rev range — which is why four presets made peak power exactly at the limiter,
  // something no real engine does. Port choking and valve float now come out of the head's own
  // geometry and the spring's own rate.
  if(engine.ivDia_mm){
    ve*=veMachLoss(inletMachZ(rpm,effIAT(map,rpm)+273.15));
    ve*=veFloatLoss(rpm);
  }
  return clamp(ve,0.2,1.2);
}
// ---- ECU fuel map: the AFR target as a 3D function of load (MAP) and RPM ----
// A real ECU doesn't hold one AFR everywhere — its map runs near stoich at light load for
// economy/emissions and enriches under load & boost for power and exhaust-temperature control.
// baseFuelLambda() is the factory curve (λ); the editable grid (fuelMap) overrides it cell by
// cell. In AUTO mode the mixture is looked up here; in MANUAL mode the AFR slider is used.
function baseFuelLambda(rpm,map){
  if(engine.ci){
    // Diesel: quality-governed fuelling — very lean at light load, to the smoke limit at full pedal.
    // LOAD is the share of the air available AT THIS RPM, not of the engine's best-case boost. It used
    // to be map / mapMax, so a diesel floored at 2000 rpm, before its turbo had lit, read as 29% load
    // and was fuelled at lambda 2.7 — about 40% of the torque a full rack gives. A real diesel at full
    // pedal injects up to the smoke limit for whatever air it has, at every speed.
    const l=clamp((map/Math.max(0.3,wotMapAt(rpm))-0.45)/0.55,0,1);
    return 3.4-(3.4-SMOKE_LAMBDA_CI)*l;
  }
  // Petrol (build 202). A road ECU runs closed loop at stoichiometric over almost all of its map, because the
  // three-way catalyst only converts all three pollutants there; it leaves it only near full load, and only to cool the
  // exhaust (the fuel's evaporation and the part that cannot burn carry heat away from the catalyst and the turbine).
  // Until build 202 this map began enriching at 35% manifold pressure and reached lambda 0.93 by 70%: every point a
  // hybrid holds its engine at burned 5-10% more fuel than its ECU would give it. Now: slightly lean at light load as
  // before, lambda 1 to 85% of the full-load line, and the old full-load enrichment above it only on an engine whose
  // exhaust at lambda 1 would pass the catalyst's limit (wotNeedsEnrichment). An Atkinson hybrid engine's never does.
  // The top band is 85-100% of the full-load pressure at this speed (wotMapAt: a turbo's boost tapers at the top end,
  // where its exhaust is hottest, and its ECU enriches at full throttle there too), so a turbo at part boost is closed
  // loop; at full load each term is what it was before build 202. mappedAFR reads this curve itself while the map is
  // the factory's: the 6 x 8 grid, interpolated, smears a band this narrow back into part load.
  const boost=Math.max(0,map-1.0),rich=engine.wotRich!==false,mx=Math.max(1,wotMapAt(rpm));
  let lam=1.02-0.02*clamp((map-0.35)/0.15,0,1);                          // light load a little lean, then lambda 1
  if(rich){
    const top=clamp((map/mx-0.85)/0.15,0,1);                              // the band the ECU enriches in
    lam-=top*(0.14+0.07*clamp(boost/1.2,0,1.1)                            // full-load enrichment → ~λ0.86, more under boost
      +0.015*clamp((rpm-engine.redline*0.85)/(engine.redline*0.2),0,1)); // and a little at the top end
  }
  return clamp(lam,0.78,1.05);
}
// Whether the engine's exhaust at lambda 1 on its full-load line passes the catalyst's limit anywhere in its range:
// then the ECU enriches there. CAT_T_LIMIT is a three-way catalyst's continuous ceiling, ~950 C (above it the washcoat
// sinters and the precious metal grows), applied here to the gas at the port, with no allowance for the pipe's cooling
// on the way. Diesels are lean and carry no catalyst limit of this kind; carburetted engines have no ECU to enrich.
// A ported engine (rotary, two-stroke) keeps it whatever its exhaust: its ECU enriches against detonation as much as
// heat (a boosted rotary famously runs rich for it), and its knock here is the points score that reads the enrichment
// (KNOCK_RICH), not the end-gas integral. Rich of stoichiometric the exhaust cools (exhaustGasT, build 384), but only by
// ~20-45 K from lambda 1 to 0.78: the heat released is capped there, and only the extra mass and evaporation are new.
const CAT_T_LIMIT=950+273.15;
function wotNeedsEnrichment(){
  if(engine.ci||!engine.canAutoAFR||engine.ports)return true;
  for(let r=Math.max(1000,engine.idleRpmEff||800);r<=engine.redline;r+=250)if(egtAt(r,wotMapAt(r),1.0,0)>CAT_T_LIMIT)return true;   // at best-torque spark: the mixture it decides sets the knock limit
  return false;
}
// Live pedal load override for unthrottled quality-governed CI diesels on the LIVE bench (Heywood §1.5):
// WOT dyno / fuel-map / vehicle-accel callers leave _ciLiveLoad = null so they read the WOT/MAP-relative schedule.
let _ciLiveLoad=null;
function withCiLoad(load,fn){
  const prev=_ciLiveLoad;
  _ciLiveLoad=engine.ci?clamp(load,0,1):null;
  try{return fn();}finally{_ciLiveLoad=prev;}
}
function mappedAFR(rpm,map){
  const st=engine.stoichAFR;
  // A petrol engine's factory map is its curve, read exactly (build 202): the grid is what the player sees and edits,
  // and interpolated it smeared the full-load enrichment into part load. A diesel's load-relative rows do not.
  if(fuelMap&&(fuelMapCustom||engine.ci)){   // bilinear-interpolate the (editable) λ grid over its breakpoints
    const fc=clamp((rpm-1000)/Math.max(1,engine.redline-1000)*(FM_COLS-1),0,FM_COLS-1);
    const fr=fmRowOf(rpm,map);
    const c0=Math.floor(fc),c1=Math.min(c0+1,FM_COLS-1),tc=fc-c0;
    const r0=Math.floor(fr),r1=Math.min(r0+1,FM_ROWS-1),trr=fr-r0;
    let lam=(fuelMap[r0][c0]*(1-tc)+fuelMap[r0][c1]*tc)*(1-trr)+(fuelMap[r1][c0]*(1-tc)+fuelMap[r1][c1]*tc)*trr;
    // Below 45% pedal on an unthrottled CI diesel, fuel rack leans out toward idle (λ ~ 5–15, Heywood §1.5)
    // so load is governed by fuel quantity at atmospheric/boosted MAP rather than by a throttle plate.
    if(engine.ci&&_ciLiveLoad!=null&&_ciLiveLoad<0.45)lam*=0.45/Math.max(0.05,_ciLiveLoad);
    return st*lam;
  }
  if(_lamTrial!=null)return st*_lamTrial;   // the knock control trying a mixture (knockEnrichLambda)
  let lam=egtEnrichLambda(rpm,map,knockEnrichLambda(rpm,map,baseFuelLambda(rpm,map)));
  if(engine.ci&&_ciLiveLoad!=null&&_ciLiveLoad<0.45)lam*=0.45/Math.max(0.05,_ciLiveLoad);
  return st*lam;
}
// The AFR actually run at an operating point: the ECU map (AUTO) or the fixed slider (MANUAL).
// The mixture actually burned. A diesel's injection system will not fuel past its full-load floor
// (smoke, turbine temperature), whatever the map or the slider asks for.
let o2Trim=1;   // the closed loop's live trim, set only while the live bench steps (updatePhysics)
// A FIXED diesel (mechanical pump, or EFI set to manual) has no map to lean it: its slider is the full-rack mixture,
// and the pedal moves the rack. Fuel per stroke goes with rack travel while the unthrottled air stays, so λ rises as
// 1/pedal (Heywood §1.5, quality governing), the same law the AUTO map applies below its 45% row.
function curAFR(rpm,map){
  let afr=engine.afrMode==='auto'?veMeteredAFR(rpm,map,mappedAFR(rpm,map))*o2Trim:state.afr;
  if(engine.ci&&engine.afrMode!=='auto'&&_ciLiveLoad!=null)afr/=Math.max(0.05,_ciLiveLoad);
  return engine.ci?Math.max(afr,engine.stoichAFR*dieselLambdaFloor(rpm)):afr;
}
// ---- Fuel-map visualiser: a load×RPM grid of the target AFR (shown when the mixture is AUTO) ----
const FM_COLS=8, FM_ROWS=6;
const fmRpmAt=c=>Math.round(lerp(1000,engine.redline,c/(FM_COLS-1)));
const fmMapAt=r=>lerp(0.3,engine.mapMax,r/(FM_ROWS-1));   // r=0 light load … r=ROWS-1 full load
// A DIESEL's rows are load — the share of the air available at that rpm, 15% to full pedal — not an
// absolute manifold pressure. A diesel's full-load line moves with boost, so on absolute-MAP rows a
// floored diesel crossed rows as its turbo lit and the interpolation smeared it to lambda 1.2-1.43
// at 1600-1800 rpm where the map itself said 1.05. A petrol ECU really does schedule on MAP, so its
// rows stay as they were.
const FM_LOAD0=0.15;
const fmLoadAt=r=>lerp(FM_LOAD0,1,r/(FM_ROWS-1));
const fmMapAtRC=(r,c)=>engine.ci?fmLoadAt(r)*wotMapAt(fmRpmAt(c)):fmMapAt(r);
const fmRowOf=(rpm,map)=>engine.ci
  ?clamp(((_ciLiveLoad!=null?_ciLiveLoad:map/Math.max(0.3,wotMapAt(rpm)))-FM_LOAD0)/(1-FM_LOAD0)*(FM_ROWS-1),0,FM_ROWS-1)
  :clamp((map-0.3)/Math.max(0.1,engine.mapMax-0.3)*(FM_ROWS-1),0,FM_ROWS-1);
// Fill a fresh λ grid from the factory curve at each breakpoint.
function generateFuelMap(){
  const g=[];for(let r=0;r<FM_ROWS;r++){const row=[];for(let c=0;c<FM_COLS;c++)row.push(baseFuelLambda(fmRpmAt(c),fmMapAtRC(r,c)));g.push(row);}
  return g;
}
// Keep the map in sync with the engine: regenerate (discarding edits) when the map-relevant
// params change or there's no map yet; keep the user's custom grid otherwise.
function manageFuelMap(){
  const key=engine.mapMax.toFixed(2)+'|'+engine.redline+'|'+engine.stoichAFR.toFixed(1)+'|'+(engine.ci?'d':'p');
  const dimsOk=Array.isArray(fuelMap)&&fuelMap.length===FM_ROWS&&fuelMap[0]&&fuelMap[0].length===FM_COLS;
  if(!dimsOk||!fuelMapCustom||fuelMapKey!==key){fuelMap=generateFuelMap();fuelMapKey=key;fuelMapCustom=false;fmSel=null;}
}
const FM_LMIN=0.72,FM_LMAX=1.10,FM_LMIN_CI=1.0,FM_LMAX_CI=3.8;   // editable λ bounds
function selectFmCell(c,r){fmSel={c:clamp(c,0,FM_COLS-1),r:clamp(r,0,FM_ROWS-1)};renderFuelMap();}
function adjustFmCell(delta){
  if(!fmSel||!fuelMap)return;
  const lo=engine.ci?FM_LMIN_CI:FM_LMIN,hi=engine.ci?FM_LMAX_CI:FM_LMAX;
  fuelMap[fmSel.r][fmSel.c]=clamp(fuelMap[fmSel.r][fmSel.c]+delta,lo,hi);
  fuelMapCustom=true;dynoCache=null;renderFuelMap();
}
function resetFuelMap(){fuelMap=generateFuelMap();fuelMapCustom=false;fmSel=null;dynoCache=null;renderFuelMap();flash(tr('FUEL MAP RESET TO FACTORY'));}
function renderFuelMap(){
  const box=document.getElementById('fuelMapBox'),hdr=document.getElementById('fuelMapHdr');
  if(!box||!hdr)return;
  const show=engine.afrMode==='auto';
  box.style.display=show?'block':'none';hdr.style.display=show?'':'none';
  const edHide=document.getElementById('fuelMapEdit');if(edHide&&!show)edHide.style.display='none';
  if(!show){box.innerHTML='';return;}
  const st=engine.stoichAFR;
  let h='<table class="fuelmap"><tr><th>'+(engine.ci?tr('load').toUpperCase():'MAP')+'\\RPM</th>';
  for(let c=0;c<FM_COLS;c++){const rp=fmRpmAt(c);h+='<th>'+(rp>=1000?(rp/1000).toFixed(1)+'k':rp)+'</th>';}
  h+='</tr>';
  for(let r=FM_ROWS-1;r>=0;r--){
    const mp=fmMapAt(r);
    h+='<tr><th>'+(engine.ci?Math.round(fmLoadAt(r)*100)+'%':(mp>1.001?'+'+(mp-1).toFixed(1):mp.toFixed(1)))+'</th>';
    for(let c=0;c<FM_COLS;c++){
      const afr=mappedAFR(fmRpmAt(c),fmMapAtRC(r,c)),lam=afr/st;
      const rr=clamp((1.12-lam)/0.34,0,1),hue=Math.round(lerp(210,12,rr));
      const selCls=fmSel&&fmSel.c===c&&fmSel.r===r?' sel':'';
      h+='<td class="fm-cell'+selCls+'" data-c="'+c+'" data-r="'+r+'" style="background:hsl('+hue+',60%,40%)">'+(engine.ci?lam.toFixed(1):afr.toFixed(1))+'</td>';
    }
    h+='</tr>';
  }
  h+='</table><div class="fuelmap-note">'+tr(engine.ci?'Rows = load (share of the air available at that rpm, top = full pedal) · Columns = RPM · cell = target':'Rows = load (MAP bar, top = full) · Columns = RPM · cell = target')+' '+(engine.ci?'λ':'AFR')+'. '+tr('Warm = rich, blue = lean. Tap a cell to tune it; outlined = live point.')+(fuelMapCustom?' <b style="color:#ffcc00">'+tr('CUSTOM MAP')+'</b>':'')+'</div>';
  box.innerHTML=h;
  // Edit controls
  const ed=document.getElementById('fuelMapEdit');
  if(ed){
    ed.style.display='flex';
    const info=document.getElementById('fmSelInfo');
    if(fmSel){const afr=mappedAFR(fmRpmAt(fmSel.c),fmMapAtRC(fmSel.r,fmSel.c)),mp=fmMapAt(fmSel.r);
      info.textContent=Math.round(fmRpmAt(fmSel.c))+'rpm • '+(engine.ci?Math.round(fmLoadAt(fmSel.r)*100)+'% '+tr('load'):(mp>1.001?'+'+(mp-1).toFixed(1):mp.toFixed(1))+'bar')+' → '+(engine.ci?'λ'+(afr/st).toFixed(2):afr.toFixed(1)+' AFR');
    }else info.textContent=tr('Tap a cell to select');
  }
  updateFuelMapMarker();
}
function updateFuelMapMarker(){
  const c=clamp(Math.round((state.rpm-1000)/(engine.redline-1000)*(FM_COLS-1)),0,FM_COLS-1);
  for(const id of ['fuelMapBox','sparkMapBox','veMapBox']){   // the spark and VE tables share the fuel map's breakpoints (builds 304-305)
    const box=document.getElementById(id);
    if(!box||box.style.display==='none'||!box.firstChild)continue;
    const r=Math.round(withCiLoad(state.throttle,()=>fmRowOf(state.rpm,state.map)));
    const prev=box.querySelector('td.live');if(prev)prev.classList.remove('live');
    const cell=box.querySelector('td[data-c="'+c+'"][data-r="'+r+'"]');if(cell)cell.classList.add('live');
  }
}
// MIXTURE -> TORQUE, from the fuel-air cycle rather than a fitted bell.
// This was a Gaussian 0.19 wide in lambda, centred on 0.86. It got best power right and nothing else:
// at stoichiometric it said a petrol engine makes 41% less torque than at best power (real engines:
// about 3% less), and at lambda 1.10 it had already hit its floor. That made rich the most economical
// mixture in the model, and it ran every light-load point of the AUTO fuel map — which sits at
// stoich, where a catalyst works — 37% weak. The diesel side was as steep the other way.
//
// What actually happens: torque follows the fuel that BURNS times how efficiently it burns.
//   · Lean of stoich every gram burns, so heat release goes as fuel, phi = 1/lambda, and the
//     indicated efficiency RISES as the mixture leans out (higher gamma, less dissociation, cooler
//     gas) — from Heywood's fuel-air cycle results, about +12% from phi 1.0 to 0.8, flattening by
//     phi 0.25.
//   · Rich of stoich the oxygen runs out first, so the extra fuel cannot all burn and efficiency
//     falls: about -14% at phi 1.2 and -28% at phi 1.4 in the same tables.
// imep is proportional to phi * eta(phi), which gives a maximum near phi 1.2 (lambda 0.83) about 3%
// above stoich, 4% down at lambda 1.10 and 9% down at 1.20 — the shape a real SI engine shows.
// The two roll-offs that limit a real engine at the extremes stay as they were: lean-limit burn
// deterioration past lambda 1.12, and rich misfire below 0.75.
//
// ANCHORED, so the scorecard does not move: the curve is scaled to equal the old one's value at the
// mixture the scorecard rates peak power at (lambda 0.86 spark, 1.05 diesel). Only the shape away
// from best power changes. (The acceleration curve is built at 0.88, where this reads 0.2% under
// the new curve's own value at 0.86 and 1.0% over the old curve's — the one figure set that shifts.)
const faEta=phi=>phi<=1?1+0.6*(1-phi)-0.4*(1-phi)*(1-phi):Math.max(0.3,1-0.71*(phi-1));
const imepRel=lam=>{const phi=1/Math.max(0.3,lam);return phi*faEta(phi);};
// Homogeneous SI flammability / misfire limits (Heywood §9.4.3; Bosch Automotive Handbook):
// below lambda 0.72 (rich) or above 1.20 (lean) flame propagation breaks down into partial burns
// and misfire, extinguishing ~0.15 lambda past either limit. Shared with obdMisfire().
const MIX_RICH_LIM=0.72, MIX_LEAN_LIM=1.20, MIX_EXT_SPAN=0.15;
function mixtureMisfireFrac(lam){
  if(lam<MIX_RICH_LIM)return clamp((MIX_RICH_LIM-lam)/MIX_EXT_SPAN,0,1);
  if(lam>MIX_LEAN_LIM)return clamp((lam-MIX_LEAN_LIM)/MIX_EXT_SPAN,0,1);
  return 0;
}
// Work per unit of stoichiometric fuel energy, by mixture: phi x faEta(phi), with the two roll-offs a
// real spark engine has at the extremes (rich misfire, lean-limit burn deterioration) plus flammability
// misfire roll-off outside [MIX_RICH_LIM, MIX_LEAN_LIM].
function sparkMixture(lam){
  let f=imepRel(lam);
  if(lam<0.75)f*=0.85+0.6*(lam-0.68);   // very rich: burn deteriorates
  if(lam>1.12)f*=1.0-1.5*(lam-1.12);    // very lean: burn deteriorates toward the lean limit
  const mf=mixtureMisfireFrac(lam);
  if(mf>0)f*=1-0.95*mf;                 // flammability misfire past lambda < 0.72 or > 1.20
  return Math.max(0.03,f);
}
// ---- A spark engine's torque, from the fuel it burns (build 95) ----
// Spark engines took IMEP from AIR: IMEP_K (13.2) x typeImep x map x VE x a mixture factor anchored at
// lambda 0.86 x crFactor. Air density times phi x faEta(phi) IS fuel times an efficiency, so the shape
// was already right; what was fitted was the constant that carried the efficiency, and every fuel was
// handed the same energy per kg of air. Now, as for the diesel (dieselGrossImep):
//     gross IMEP = eta x (m_air / AFR_st) x LHV x sparkMixture(lambda)
// with the efficiency from Heywood's rule that a real engine reaches ~0.8 of the FUEL-AIR cycle, whose
// efficiency at phi 1 follows 1 - CR^-(gamma-1) with an effective gamma ~1.28 (0.47 at CR 10, Heywood
// fig. 5-9). Spark timing (ignF), ignition health, coolant, engine health and nitrous stay as they were.
// The model's old constant implied 0.383 at CR 9.4 and lambda 1; this gives 0.373, so spark torque
// falls ~2.7% across the board — the honest cost of replacing the fit. Methanol now carries the 3% more
// energy per kg of air it really does. Rotary and two-stroke keep their measured type factors
// (typeImep 0.70 / 0.60), still fitted and labelled.
const REAL_TO_FUELAIR=0.80, GAMMA_FA=1.28;
// ---- Cooled EGR (build 204) ----
// Exhaust taken after the catalyst, cooled to near the intake's temperature and mixed into the charge (Toyota's 2ZR-FXE,
// Hyundai's Kappa 1.6 GDi hybrid engines). The ECU recirculates none at light load, where the burn is too slow to take
// dilution, up to its most from mid load, and holds it to full load: Toyota runs it at maximum output to keep the
// engine at stoichiometric everywhere (COOLED, TO FULL LOAD); most makers take it out near full load for the power
// (COOLED, OFF AT FULL LOAD: from 85% of full load to none at it). 25%: Toyota's published maximum for the 2016 2ZR-FXE (18% on the engine before;
// Hyundai's Kappa "over 20%"). What it changes here, derived: the trapped charge is that much exhaust, so the air and
// fuel, and the torque, are (1 - rate) of it at the same manifold pressure, and the same torque is made with the throttle
// wider open (less pumping, from the pumping loop already modelled); and the walls take less of the fuel's heat (the
// wall trace, the same fuel in more, cooler gas). Left out: the dilution's effect on the gas's specific heats (no
// published ratio to the lean case's), and on knock.
const EGR_COOLED_MAX=0.25;
function egrRate(rpm,map){
  if(!(engine.egrMax>0))return 0;
  const load=map/Math.max(0.5,wotMapAt(rpm));
  return engine.egrMax*clamp((load-0.3)/0.2,0,1)*(engine.egrFull?1:clamp((1-load)/0.15,0,1));
}
// Top-land crevice trapping (Heywood §6.4, Namazian & Heywood SAE 820088): piston crevice volume is fixed by the
// ring pack while clearance volume Vc = Vd/(rc-1) shrinks with CR, so the trapped unburned share grows with (rc-1).
// Anchored at COMB_INEFF_SI (0.035) at rc = 10 where REAL_TO_FUELAIR sits, so road engines stay put while extreme CR
// rolls SI brake efficiency over ~15-17:1 alongside wall heat and ring friction (Caris & Nelson SAE 1959; Heywood fig. 15-4).
const CR_CREV_REF=10;
function creviceEta(cr){
  const f=clamp(COMB_INEFF_SI*(Math.max(1.5,cr)-1)/(CR_CREV_REF-1),0,0.35);
  return (1-f)/(1-COMB_INEFF_SI);
}
function sparkGrossImep(rpm,map,ve){
  const e=engine,st=e.stoichAFR||14.7;
  const x=egrRate(rpm,map),air=map*1e5/(287*(effIAT(map,rpm)+273.15))*ve*(1-x);   // kg of trapped air per m3 swept (less the EGR)
  const cr=crAt(rpm,map);   // the ratio at this point: the build's own, or VC-T's (crAt)
  const eta=REAL_TO_FUELAIR*(1-Math.pow(Math.max(1.5,cr),1-GAMMA_FA))*wallImepFactor(rpm,x)*(e.ports?1:creviceEta(cr));
  return eta*e.typeImep*air/st*(e.fuelLHV||44)*1e6*sparkMixture(curAFR(rpm,map)/st)/1e5;   // bar
}
function tempFactors(coolant,oil){
  let coolF=1.0-0.00045*Math.pow(coolant-91,2);
  if(coolant>108)coolF-=0.10*((coolant-108)/22);
  if(coolant<55)coolF-=0.04;
  coolF=clamp(coolF,0.75,1.04);
  let oilFrictionMult=1.0;
  if(oil<80)oilFrictionMult=1.0+0.65*(1-oil/80);
  else if(oil>115)oilFrictionMult=1.0+0.35*((oil-115)/35);
  oilFrictionMult=clamp(oilFrictionMult,1.0,1.70);
  return{coolF,oilFrictionMult};
}
function ignBonus(){return {distributor:-2,wasted:0,coil:2}[engine.ignitionType]||0;}
// ---- Knock: the end gas's own chemistry (build 131) ----
// Knock is the unburned gas ahead of the flame igniting on its own before the flame reaches it. The gas is
// compressed by the piston and then by the burning charge behind it, and it ignites when the integral of
// dt / tau over its life reaches 1 (Livengood & Wu), tau being its ignition delay at the pressure and
// temperature it is at. The delay is Douaud & Eyzat's correlation for a fuel of octane number ON:
//     tau [ms] = 17.68 (ON/100)^3.402 p[atm]^-1.7 exp(3800 / T)
// The gas is traced on this model's own cycle (the trace wallTrace runs): from BDC, compressed and then
// heated by the Wiebe burn phased at CA50, the unburned part following the pressure isentropically
// (gamma 1.35, an unburned mixture), until 90% of the charge has burned and there is no end gas left.
// Where it starts: the fresh charge at the intake temperature (effIAT), mixed by enthalpy at the intake
// pressure with the residual the exhaust left in the clearance volume (residualFrac, the residual at the
// exhaust temperature expanded back to intake pressure): T = (1 + f) / (1/T_fresh + f/T_res). With direct
// injection the fuel evaporates in the cylinder and takes its latent heat from the charge,
// dT = h_fg (F/A) / cp (gasoline 350 kJ/kg). A port-injected engine's fuel evaporates mostly off the port
// walls and cools the charge little.
// Until build 131 this was a points score: 30 a bar of boost, 8 a unit of compression, 0.8 a degree of charge
// temperature, -2.2 an octane, -12 for direct injection, more for rpm, coolant and alcohol, each set by hand.
// It left a 10:1 engine at 2.4 bar on 98 RON at its best spark, which no real one is.
// Kept from the score: the measured trend that knock-limited spark gains ~3 degrees per 0.1 of enrichment
// below lambda 0.95 and loses about as much leaner (end-gas chemistry Douaud & Eyzat do not carry), applied to
// the phasing the gas sees; the ignition system's margin (ignBonus); nitrous's extra cylinder pressure, as
// before. The score the rest of the model reads is KNOCK_TARGET x the integral: 40 is knock onset.
function ignBonus(){return {distributor:-2,wasted:0,coil:2}[engine.ignitionType]||0;}
const DE_A=17.68,DE_ON=3.402,DE_P=1.7,DE_T=3800, HFG={gasoline:350e3,race:350e3,e85:840e3,methanol:1100e3};
// Octane sensitivity S = RON - MON (build 132). Douaud & Eyzat fitted their delay on primary reference fuels (iso-octane
// and n-heptane), which have none; a real fuel autoignites like the reference fuel of its OCTANE INDEX,
// OI = RON - K S (Kalghatgi, SAE 2005-01-0239), K set by how hot the unburned gas is at a given pressure:
// K = 0.0056 T_comp15 - 4.68, T_comp15 the unburned temperature when compression reaches 15 bar (0 at the RON test's
// ~836 K, 1 at the MON test's hotter ~1014 K). A boosted engine compresses colder gas to high pressure, so its K is
// negative (Kalghatgi measures -0.4 to -0.74 on DI engines at 2000 rpm) and a sensitive fuel resists better than its
// RON says. S: pump gasoline 10 (EN 228's RON 95 / MON 85 minimums), E85 17, methanol 20 (RON 108.7 / MON 88.6);
// race fuel taken at gasoline's 10, its MON not being specified.
const OCT_SENS={gasoline:10,race:10,e85:17,methanol:20};
let _knockCache=null;
// The cycle the end gas lives on: a Wankel chamber's volume, slow burn and late best-torque phasing for a rotary
// (rotaryLostWork's), the crank-slider's for everything else.
function burnCycle(){
  return engine.type==='rotary'?{vol:wankelVol,burn:ROTARY_BURN_DEG,ca50:ROTARY_CA50,bdc:-270}
                               :{vol:pistonVol,burn:siBurnDeg(engine),ca50:SI_CA50,bdc:-180};
}
// retard: the spark's degrees behind best-torque spark. The exhaust (residual and back pressure) is read at it, a later
// burn sending a hotter exhaust (build 307).
function endGasTrace(rpm,map,ca50,retard){
  const prevR=_retardNow;_retardNow=Math.max(0,retard||0);
  try{return endGasTraceAt(rpm,map,ca50);}finally{_retardNow=prevR;}
}
function endGasIntegral(rpm,map,ca50,retard){return endGasTrace(rpm,map,ca50,retard).I;}
function endGasTraceAt(rpm,map,ca50){
  const e=engine,cr=Math.max(1.5,_crTrace!=null?_crTrace:e.compression),R=287,g=1.30,cv=R/(g-1),k=(1.35-1)/1.35;
  const st=e.stoichAFR||14.7,lam=curAFR(rpm,map)/st,xEgr=egrRate(rpm,map);
  // Cooled EGR dilutes the trapped charge by (1 - xEgr) (Heywood §9.3, §9.6), lowering bulk burn
  // temperature and pressure and holding off end-gas autoignition.
  let q=(1-xEgr)*(e.fuelLHV||44)*1e6/(Math.max(1,lam)*st);
  const Tf=effIAT(map,rpm)+273.15-(e.injector==='direct'?(1-xEgr)*(HFG[e.fuel]||350e3)/(lam*st)/1005:0);
  const Tex=egtAt(rpm,map),prev=e.boostNow;e.boostNow=map;
  const pExh=1+backPressureBar(rpm,Tex);e.boostNow=prev;
  const pInt=Math.max(0.3,map),f=Math.min(0.5,residualFrac(pExh,pInt,cr));
  const Tres=Math.max(Tf,Tex*Math.pow(Math.min(1,pInt/pExh),(GAMMA_EXH-1)/GAMMA_EXH));
  const T1=(1+f)/(1/Tf+f/Tres);
  const cyc=burnCycle(),burn=cyc.burn,soc=ca50-wiebeX50()*burn,d=0.5,dt=d/(6*Math.max(300,rpm));
  const B=e.bore_mm/1000,Sp=2*e.stroke_mm/1000*rpm/60,disc=Math.PI/4*B*B,Vd=disc*e.stroke_mm/1000,Vc=Vd/(cr-1);
  // Compression starts where the intake valve closes, on the charge the intake stroke trapped (build 134). It
  // started at BDC with the cylinder full at intake pressure, whatever the engine had breathed: at low speed a
  // late-closing valve has let part of it back out, and at the tuned peak the column has packed in more. Now the
  // gas is computeVE's (the fresh charge the torque is made from) plus the residual mixed into it, and it is
  // compressed from the volume at IVC. Ported engines and the rotary keep BDC and a full cylinder.
  const ivc=cyc.bdc===-180&&!e.ports?ivcAt(rpm):null;
  let th0=cyc.bdc,mTot=pInt*1e5*Vc*cr/(R*T1);
  if(ivc!=null){
    const prevB=e.boostNow,ve=computeVE(rpm,map);e.boostNow=prevB;
    const mF=ve*Vd*pInt*1e5/(R*(effIAT(map,rpm)+273.15));
    th0=cyc.bdc+ivc;mTot=mF*(1+f*Tf/Tres);
  }
  // Active nitrous adds chemical heat release per kg of trapped charge proportional to nitrousImep()/eta_i,
  // raising peak cylinder pressure (cylPmax), end-gas temperature, knock integral, and pre-ignition risk.
  const nImep=nitrousImep();
  if(nImep>0&&mTot>0){
    const etaN=REAL_TO_FUELAIR*(1-Math.pow(cr,1-GAMMA_FA))*(e.typeImep||1);
    q+=(nImep*1e5/Math.max(0.2,etaN))/(mTot/Vd);
  }
  const V00=cyc.vol(th0,cr),v1=Vc*cr/mTot,p1=mTot*R*T1/(Vc*V00);
  const xb=th=>th<=soc?0:1-Math.exp(-WIEBE_A*Math.pow(Math.min(1,(th-soc)/burn),WIEBE_M+1));
  // the octane index: the reference fuel this fuel autoignites like, at this engine's T_comp15
  const T15=T1*Math.pow(15e5/p1,k),Kk=0.0056*T15-4.68;
  const OI=(e.effOctane||95)+wmOctaneBonus(map)-Kk*(OCT_SENS[e.fuel]??10);
  const onF=DE_A*Math.pow(Math.max(50,OI)/100,DE_ON);
  // Below ~5 bar the delay is seconds (exp(3800/T) at the gas's few hundred kelvin), so the integral only counts
  // once compression has the pressure there; the trace still runs from IVC so the gas's state is right.
  // Heat to the walls (build 132), at Woschni's flux and coolant-coupled wall temp (anchored at 450 K at 90 °C):
  // hotter coolant reduces wall heat loss and raises end-gas temperature and knock sensitivity.
  const Tw=wallTempK(state.coolant);
  const ends=disc*(e.type==='rotary'?2:1+1/Math.cos(SI_ROOF_DEG*Math.PI/180));
  const hW=(p,TT,w)=>WOSCHNI_C*Math.pow(B,-0.2)*Math.pow(Math.max(1e-3,p/1000),0.8)*Math.pow(Math.max(1,TT),-0.55)*Math.pow(Math.max(1e-3,w),0.8);
  let T=Math.max(50,T1),Tu=Math.max(50,T1),I=0,Ipre=0,V0=V00,x0=0,pPrev=Math.max(1,p1),pMax=pPrev;
  const c1=dt*1000/onF,pRef=5e5;
  for(let th=th0;th<soc+burn;th+=d){
    if(x0>=0.9)break;
    const Vn=cyc.vol(th+d,cr),p=Math.max(1,R*T*cr/(v1*V0)),xn=xb(th+d),A=ends+4*Vc*V0/B;
    if(p>pMax)pMax=p;
    const w=Math.max(0.1,2.28*Sp+(th>=soc?3.24e-3*Vd*T1/(p1*Vc*V00)*(p-p1*Math.pow(V00/V0,g)):0));
    Tu=Math.max(50,Tu*Math.pow(p/pPrev,k)-hW(p,Tu,w)*A*(Tu-Tw)*dt/(mTot*cv));pPrev=p;
    if(p>pRef){
      const dI=c1*Math.pow(p/101325,DE_P)*Math.exp(-DE_T/Tu);
      I+=dI;
      if(th<soc)Ipre+=dI;   // compression-only autoignition before spark (pre-ignition): retarding spark cannot stop it
    }
    T=Math.max(50,T+(q*(xn-x0)-p*v1*(Vn-V0)/cr-hW(p,T,w)*A*(T-Tw)*dt/mTot)/cv);
    V0=Vn;x0=xn;
  }
  return {I,Ipre,pMax:pMax/1e5};
}
// Rotaries and two-strokes keep the points score this replaced (knockScorePorted, below, as it was in build 122):
// the end-gas integral above is a four-stroke poppet engine's cycle, and a Wankel's end gas (a thin trailing pocket
// against a cool housing) or a two-stroke's scavenged charge is not that gas. Retire it when their cycles are
// derived, as their VE bell and type factors will be.
function knockScorePorted(rpm,map,adv){
  if(engine.ci)return 0;   // compression ignition — no spark knock (limited by smoke/EGT instead)
  const mbt=mbtAdvance(rpm,map);
  let k=0;
  k+=Math.max(0,map-1.0)*30;                            // boost
  k+=Math.max(0,engine.compression-9)*8;                // static compression
  k+=Math.max(0,effIAT(map,rpm)-30)*0.8;                    // hot intake charge
  k+=Math.max(0,state.coolant-95)*1.0;                  // hot chamber
  k+=Math.max(0,rpm-engine.redline*0.8)/60;             // less time = more heat soak
  k+=(adv-mbt-ignBonus())*2.5;                          // spark timing vs MBT (signed)
  const lam=curAFR(rpm,map)/engine.stoichAFR;
  k+=Math.max(0,(lam-0.95))*60;                         // lean burns hotter
  // Rich suppresses knock — continuously. This was `if (lam < 0.87) k *= 0.5`: a step that halved the
  // whole score, so lambda 0.86 and 0.88 differed by up to 40 points, and at high boost the design curve
  // (rated at 0.88) collapsed into knock retard while the scorecard (0.86) did not — a 33% torque
  // disagreement between two views of one engine, from a 2% mixture change. It is not evaporative
  // cooling: the extra fuel at 0.86 cools the charge by ~1 K after port-wall losses. It is end-gas
  // chemistry, which this points-based score does not represent, so the replacement is the measured
  // TREND, labelled as such: knock-limited spark advance gains ~3 degrees per 0.1 of enrichment below
  // ~0.95, and this score prices a degree of timing at 2.5 points. (The real derivation is an end-gas
  // autoignition integral, Livengood-Wu — a conversion of its own.)
  const KNOCK_RICH=75;                                  // points per unit lambda: 3 deg/0.1 x 2.5 pts/deg
  k-=Math.max(0,(0.95-lam))*KNOCK_RICH;
  k-=(engine.effOctane+wmOctaneBonus(map)-90)*2.2;                         // fuel octane resists knock
  k-=engine.fuelKnockBonus;                             // alcohol extra knock margin
  if(engine.injector==='direct')k-=12;                  // DI charge cooling
  k+=nitrousImep()*4;                                   // nitrous raises cylinder pressure → more knock
  k+=residualKnockPorted(rpm,map);                            // hot burnt gas the exhaust could not push out
  return clamp(k,0,100);
}
function residualKnockPorted(rpm,map){
  const e=engine;
  if(!(e.compression>1))return 0;
  const Tfresh=effIAT(map,rpm)+273.15;
  const Tex=egtAt(rpm,map);
  const prev=e.boostNow;e.boostNow=map;                 // backPressureBar reads it for the turbine
  const pExh=1+backPressureBar(rpm,Tex);
  e.boostNow=prev;
  const pInt=Math.max(0.3,map);
  // The trapped gas does not arrive at port temperature: it expands back into the cylinder as the
  // piston descends, and cools doing it.
  const Tres=Math.max(Tfresh,Tex*Math.pow(Math.min(1,pInt/pExh),(GAMMA_EXH-1)/GAMMA_EXH));
  const dF=clamp(residualFrac(pExh,pInt,e.compression)-1/Math.max(1.5,e.compression-1),0,0.30);
  return dF*(Tres-Tfresh)*0.8;                          // same per-degree sensitivity as above
}
// The phasing the end gas sees at a spark advance: CA50 moves with the spark, degree for degree, about the
// model's best-torque phasing (SI_CA50 at mbtAdvance); enrichment and a stronger spark act as that much retard.
function knockCa50(rpm,map,adv){
  const lam=curAFR(rpm,map)/(engine.stoichAFR||14.7);
  const mix=lam<0.95?30*(0.95-lam):-30*(lam-0.95);     // ~3 deg per 0.1 lambda, the measured trend
  return burnCycle().ca50+mbtAdvance(rpm,map)+ignBonus()+mix-adv;
}
// Peak cylinder pressure structural ceiling (bar): modern high-output turbo DI petrols (Audi 2.5 TFSI,
// GR Yaris G16E-GTS) are designed up to ~130-140 bar; modern DI diesels up to ~180-200 bar (Bosch
// Automotive Handbook; Heywood).
const PMAX_LIMIT_SI=140, PMAX_LIMIT_CI=200;
const cylPmaxLimit=()=>engine.ci?PMAX_LIMIT_CI:PMAX_LIMIT_SI;
// Closed-cycle peak cylinder pressure (bar) for CI diesels (Dual / Limited-Pressure cycle, Heywood §5.4, §10.4;
// Bosch Automotive Handbook) and ported SI engines (2-stroke & Wankel rotary). Polytropic compression from
// trapped IVC/BDC charge (n_c = 1.33 DI diesel, 1.30 ported/rotary due to higher surface-to-volume heat loss)
// plus near-TDC constant-volume combustion rise: dP = alpha_v * (gamma_b - 1) * (cr - 1) * q_vol.
const NC_CI=1.33, NC_PORTED=1.30, GAMMA_BURN=1.30;
const CI_CV_FRAC=0.25, TWOSTROKE_CV_FRAC=0.55, ROTARY_CV_FRAC=0.48;
let _ciPmaxParts=null;   // the last diesel call's compression and combustion rise, read by dieselImepLimit
function ciPortedPmax(rpm,map,adv){
  const e=engine,cr=Math.max(1.5,e.compression),pInt=Math.max(0.3,map);
  const prevB=e.boostNow,ve=computeVE(rpm,map);e.boostNow=prevB;
  const Tchg=effIAT(map,rpm)+273.15;
  const st=e.stoichAFR||(e.ci?14.5:14.7),lam=Math.max(0.5,curAFR(rpm,map)/st);
  const air=pInt*1e5/(287*Tchg)*ve;                               // kg trapped air per m³ swept
  const lhv=(e.fuelLHV||(e.ci?42.8:44))*1e6;
  const nImep=nitrousImep();
  const etaN=e.ci?ETA_GROSS_CI*otto(cr)/otto(CR_REF_CI):REAL_TO_FUELAIR*(1-Math.pow(cr,1-GAMMA_FA))*(e.typeImep||1);
  const qVol=air/(Math.max(1,lam)*st)*lhv/1e5+(nImep>0?nImep/Math.max(0.2,etaN):0);   // burned fuel + nitrous energy per m³ swept (bar)
  if(e.ci){
    const vIvc=Math.max(1.5,pistonVol(-180+ivcAt(rpm),cr));       // V_ivc / V_c
    const p1=pInt*ve*(cr-1)/vIvc;                                 // trapped pressure at IVC (bar)
    const pComp=p1*Math.pow(vIvc,NC_CI);                          // polytropic compression to TDC (bar)
    const dP=CI_CV_FRAC*(GAMMA_BURN-1)*(cr-1)*qVol*burnPhasing(rpm);
    _ciPmaxParts={pComp,dP};
    return pComp+dP;
  }
  const pComp=pInt*ve*Math.pow(cr,NC_PORTED);
  const cvFrac=e.type==='rotary'?ROTARY_CV_FRAC:TWOSTROKE_CV_FRAC;
  const phF=clamp(1-0.015*(mbtAdvance(rpm,map)-adv),0.4,1.25);    // spark retard shifts burn into expansion (Heywood §9.2)
  return pComp+cvFrac*(GAMMA_BURN-1)*(cr-1)*qVol*phF;
}
function cylTraceAt(rpm,map,adv){
  const e=engine;
  if(e.ci||e.ports)return {I:0,Ipre:0,pMax:ciPortedPmax(rpm,map,adv)};
  if(!_knockCache||_knockCache.score!==e.score)_knockCache={score:e.score,m:new Map()};
  const lam=curAFR(rpm,map)/(e.stoichAFR||14.7),tc=Math.round(state.coolant!=null?state.coolant:90),cr=crAt(rpm,map);
  const key=cr.toFixed(2)+'|'+Math.round(rpm/10)+'|'+map.toFixed(3)+'|'+adv.toFixed(2)+'|'+effIAT(map,rpm).toFixed(1)+'|'+lam.toFixed(3)+'|'+e.effOctane+'|'+e.ignitionType+'|'+tc+'|'+nitrousImep()+'|'+(e.waterMeth||'none')+'|'+wmActiveFrac(map).toFixed(2);
  let tr=_knockCache.m.get(key);
  if(tr==null){
    const prev=_crTrace;_crTrace=cr;
    try{tr=endGasTrace(rpm,map,knockCa50(rpm,map,adv),mbtAdvance(rpm,map)-adv);}finally{_crTrace=prev;}
    if(_knockCache.m.size>20000)_knockCache.m.clear();
    _knockCache.m.set(key,tr);
  }
  return tr;
}
// ---- Variable compression, VC-T (build 484) ----
// Nissan's VC-T multi-link moves the piston's top dead centre, so the compression ratio runs continuously from 14:1 at
// light load, for thermal efficiency, to 8:1 at full boost, for torque (Kiga, Moteki & Kojima, "The New Nissan
// VC-Turbo with Variable Compression Ratio", MTZ worldwide 78(10), 2017; Nissan, "Development of a New 2L Gasoline
// VC-Turbo Engine with the World's First Variable Compression Ratio Technology", TRID 1560784). No CR-vs-load table is
// published, so none is copied here: the ratio follows the rule the schedule serves, the HIGHEST ratio whose end gas
// survives best-torque spark (the knock trace at MBT within KNOCK_TARGET), solved on this model's own trace. Where even
// the lowest ratio knocks, the spark retards from there as on any engine.
// The span is a clearance volume: 14:1 -> 8:1 adds Vd x (1/7 - 1/13) = 0.066 Vd above the piston. A custom build's
// VC-T adds the same below its own (top) ratio, so 14:1 reaches 8:1 and 11:1 reaches 6.9:1.
// Still read at the top ratio: the residual in the VE, the wall heat, the trapped fraction and the spark-phasing work.
const VCR_DVC=1/7-1/13;
const vcrMin=cr=>1+1/(1/(Math.max(1.5,cr)-1)+VCR_DVC);
let _crTrace=null,_vcrSolving=false;
function crAt(rpm,map){
  const e=engine;
  if(_vcrSolving)return _crTrace!=null?_crTrace:e.compression;
  if(!e.vcr||e.ci||e.ports||!(e.compression>1))return e.compression;
  if(!_knockCache||_knockCache.score!==e.score)_knockCache={score:e.score,m:new Map()};
  const tc=Math.round(state.coolant!=null?state.coolant:90);
  const key='V|'+Math.round(rpm/10)+'|'+map.toFixed(3)+'|'+effIAT(map,rpm).toFixed(1)+'|'+(curAFR(rpm,map)/(e.stoichAFR||14.7)).toFixed(3)+'|'+e.effOctane+'|'+e.ignitionType+'|'+tc+'|'+nitrousImep()+'|'+(e.waterMeth||'none')+'|'+wmActiveFrac(map).toFixed(2);
  const hit=_knockCache.m.get(key);if(hit!=null)return hit;
  const prev=_crTrace;_vcrSolving=true;
  let cr;
  try{
    const ca=knockCa50(rpm,map,mbtAdvance(rpm,map)),n4=nitrousImep()*4;
    const ok=c=>{_crTrace=c;return KNOCK_TARGET*endGasTrace(rpm,map,ca,0).I+n4<=KNOCK_TARGET;};
    let hi=e.compression,lo=vcrMin(hi);
    if(ok(hi))cr=hi;
    else if(!ok(lo))cr=lo;
    else{for(let i=0;i<7;i++){const m=(lo+hi)/2;if(ok(m))lo=m;else hi=m;}cr=lo;}   // to ~0.05 of a ratio
  }finally{_crTrace=prev;_vcrSolving=false;}
  if(_knockCache.m.size>20000)_knockCache.m.clear();
  _knockCache.m.set(key,cr);
  return cr;
}
function knockAt(rpm,map,adv){
  const e=engine;
  if(e.ci)return 0;   // compression ignition — no spark knock (limited by smoke/EGT instead)
  if(e.ports)return knockScorePorted(rpm,map,adv);
  const tr=cylTraceAt(rpm,map,adv);
  return clamp(KNOCK_TARGET*tr.I+nitrousImep()*4,0,100);   // nitrous raises cylinder pressure → more knock
}
// Worst peak cylinder pressure (bar) and pre-ignition integral across WOT, once per build.
function peakCylLoads(){
  const e=engine;
  const sv={iat:state.iat,afr:state.afr,coolant:state.coolant,nitrousActive:state.nitrousActive,icFaceV:state.icFaceV};
  state.iat=25;state.afr=e.stoichAFR||14.7;state.coolant=90;state.nitrousActive=false;state.icFaceV=null;
  let pMax=0,preIgn=0;
  try{
    for(let r=1000;r<=e.redline;r+=400){
      const m=wotMapAt(r),adv=activeAdvance(r,m);
      const tr=cylTraceAt(r,m,adv);
      if(tr.pMax>pMax)pMax=tr.pMax;
      if(tr.Ipre>preIgn)preIgn=tr.Ipre;
    }
  }finally{Object.assign(state,sv);}
  return {pMax,preIgn};
}
// Summary of how much boost the ECU's knock limiter pulled below the engine's target curve.
function knockBoostCutInfo(){
  const e=engine,tb=e.knockLimTable;
  if(!tb||!(e.maxBoost>0))return null;
  let maxCut=0,minLim=e.maxBoost;
  for(const p of tb){
    const ask=Math.min(e.maxBoost*boostTaperFrac(p.rpm)*govBoostFrac(p.rpm),tqLimitBoost(p.rpm));
    const cut=ask-p.bar;
    if(cut>maxCut){maxCut=cut;minLim=p.bar;}
  }
  return maxCut>0.05?{maxCut,minLim}:null;
}
// The spark advance actually run at an operating point. FIXED = the designed value; AUTO = an ECU that runs
// best-torque spark where the end gas survives it, and otherwise the most advance at which it just does
// (the knock limit), never more than CA50_RETARD past the cycle's own best-torque phasing.
const KNOCK_TARGET=40, CA50_RETARD=37;   // the furthest retard past best-torque phasing: CA50 ~45 deg ATDC on a piston
function activeAdvance(rpm,map){
  const mbt=mbtAdvance(rpm,map);
  if(engine.ci)return mbt;   // diesel: no spark timing (injection-timed); treat as on-MBT
  if(engine.timingMode!=='auto')return engine.ignitionAdv;
  if(sparkMapCustom&&sparkMap)return sparkTableAt(rpm,map);   // a hand-edited table: the advance it holds, knock or not
  if(engine.ports){                                      // the ported engines' score, as in build 122
    const k0=knockAt(rpm,map,mbt);
    return k0<=KNOCK_TARGET?mbt:clamp(mbt-(k0-KNOCK_TARGET)/2.5,6,mbt);
  }
  // the same operating point is asked for several times per torque figure: remember the answer
  if(!_knockCache||_knockCache.score!==engine.score)_knockCache={score:engine.score,m:new Map()};
  const tc=Math.round(state.coolant!=null?state.coolant:90);
  const key='A|'+Math.round(rpm/10)+'|'+map.toFixed(3)+'|'+effIAT(map,rpm).toFixed(1)+'|'+(curAFR(rpm,map)/(engine.stoichAFR||14.7)).toFixed(3)+'|'+engine.effOctane+'|'+engine.ignitionType+'|'+tc+'|'+nitrousImep()+'|'+(engine.waterMeth||'none')+'|'+wmActiveFrac(map).toFixed(2);
  const hit=_knockCache.m.get(key);if(hit!=null)return hit;
  let adv=mbt;
  if(knockAt(rpm,map,mbt)>KNOCK_TARGET){
    // As far back as an ECU will go: a piston's burn phased ~45 deg after TDC, where it turns unstable and the
    // exhaust too hot to go further, the same distance past best-torque phasing on a rotary (build 131; it stopped
    // at a fitted 6 deg BTDC, which at full load under ~2000 rpm left the end gas knocking at any spark).
    let lo=knockFloorAdv(rpm,map),hi=mbt;
    if(knockAt(rpm,map,lo)>KNOCK_TARGET)adv=lo;            // knocks even fully retarded: the floor
    else{for(let i=0;i<9;i++){const m=(lo+hi)/2;if(knockAt(rpm,map,m)>KNOCK_TARGET)hi=m;else lo=m;}adv=lo;}   // to ~0.06 deg
  }
  _knockCache.m.set(key,adv);
  return adv;
}
// The furthest an ECU retards: the burn phased CA50_RETARD past best-torque phasing.
function knockFloorAdv(rpm,map){return Math.min(mbtAdvance(rpm,map),knockCa50(rpm,map,0)-(burnCycle().ca50+CA50_RETARD));}
// ---- When the retard runs out (build 307) ----
// An ECU whose end gas still knocks at its furthest retard does what production calibrations do next: it enriches,
// then it lowers the boost. Richer cools the end gas (the measured ~3 deg of knock-limited spark per 0.1 of lambda
// knockCa50 carries, and a direct injector's extra evaporation), down to LAMBDA_KNOCK_MIN, the richest any factory
// curve here runs (baseFuelLambda's own floor; a rich misfire limit sits near 0.7). It takes the leanest mixture
// that clears the knock at the retard floor. Then the boost (knockLimitBoost, src/js/engine-constants-boost.js).
// Only an ECU in charge of both: AUTO timing on its derived table, AUTO mixture on the factory fuel map. A hand-edited
// fuel or spark table is the player's, as with the knock correction off.
const LAMBDA_KNOCK_MIN=0.78;
let _lamTrial=null;
function ecuFuelsKnock(){
  const e=engine;
  return !e.ci&&!e.ports&&e.timingMode==='auto'&&!sparkMapCustom&&e.canAutoAFR&&e.afrMode==='auto'&&!fuelMapCustom;
}
function knockEnrichLambda(rpm,map,base){
  if(!ecuFuelsKnock()||!(base>LAMBDA_KNOCK_MIN))return base;
  if(!_knockCache||_knockCache.score!==engine.score)_knockCache={score:engine.score,m:new Map()};
  const tc=Math.round(state.coolant!=null?state.coolant:90);
  const key='L|'+Math.round(rpm/10)+'|'+map.toFixed(3)+'|'+effIAT(map,rpm).toFixed(1)+'|'+base.toFixed(4)+'|'+engine.effOctane+'|'+engine.ignitionType+'|'+tc+'|'+nitrousImep()+'|'+(engine.waterMeth||'none')+'|'+wmActiveFrac(map).toFixed(2);
  const hit=_knockCache.m.get(key);if(hit!=null)return hit;
  const over=(l,floor)=>{_lamTrial=l;try{return knockAt(rpm,map,floor?knockFloorAdv(rpm,map):mbtAdvance(rpm,map))>KNOCK_TARGET;}finally{_lamTrial=null;}};
  let lam=base;
  if(over(base,false)&&over(base,true)){
    if(over(LAMBDA_KNOCK_MIN,true))lam=LAMBDA_KNOCK_MIN;
    else{let lo=LAMBDA_KNOCK_MIN,hi=base;for(let i=0;i<8;i++){const m=(lo+hi)/2;if(over(m,true))hi=m;else lo=m;}lam=hi;}   // to ~0.001
  }
  _knockCache.m.set(key,lam);
  return lam;
}
// ---- The turbine's temperature limit (build 384) ----
// A turbo petrol ECU models the exhaust at the turbine and protects it: it enriches (the excess fuel's evaporation and
// mass, and the extra work, cool the gas: exhaustGasT), down to LAMBDA_KNOCK_MIN. TURB_T_LIMIT is the owner's 950 C, a
// cast turbine housing's usual continuous rating (PROBABLE: makers rate Ni-resist and cast-steel housings ~950-1050 C),
// read at the turbine inlet (turbineInletT). The exhaust is read at the spark the ECU runs at each trial mixture. Only
// the ECU that fuels the knock (ecuFuelsKnock), and only with a turbine. Owner's decision: no boost cut yet (EGT's load
// factor, map/mapMax, is not derived, and would make the cut, not the mixture, do the cooling).
const TURB_T_LIMIT=950+273.15;
const ecuGuardsTurbine=()=>engine.intake==='turbo'&&ecuFuelsKnock();
function egtOverAt(rpm,map,l){
  _lamTrial=l;
  try{return turbineInletT(rpm,map,l,egtAt(rpm,map,l,Math.max(0,mbtAdvance(rpm,map)-activeAdvance(rpm,map))))>TURB_T_LIMIT;}finally{_lamTrial=null;}
}
function egtEnrichLambda(rpm,map,base){
  if(!ecuGuardsTurbine()||!(base>LAMBDA_KNOCK_MIN))return base;
  if(!_knockCache||_knockCache.score!==engine.score)_knockCache={score:engine.score,m:new Map()};
  const tc=Math.round(state.coolant!=null?state.coolant:90);
  const key='E|'+Math.round(rpm/10)+'|'+map.toFixed(3)+'|'+effIAT(map,rpm).toFixed(1)+'|'+base.toFixed(4)+'|'+engine.effOctane+'|'+engine.ignitionType+'|'+tc+'|'+nitrousImep();
  const hit=_knockCache.m.get(key);if(hit!=null)return hit;
  let lam=base;
  if(egtOverAt(rpm,map,base)){
    if(egtOverAt(rpm,map,LAMBDA_KNOCK_MIN))lam=LAMBDA_KNOCK_MIN;
    else{let lo=LAMBDA_KNOCK_MIN,hi=base;for(let i=0;i<8;i++){const m=(lo+hi)/2;if(egtOverAt(rpm,map,m))hi=m;else lo=m;}lam=lo;}   // the leanest that holds, to ~0.001
  }
  _knockCache.m.set(key,lam);
  return lam;
}
// ---- The ECU's spark table (build 304) ----
// An rpm x load grid of spark advance on the fuel map's breakpoints, shown when the ignition is AUTO. Untouched, it is
// what activeAdvance derives (best-torque spark, or the knock limit where the end gas will not survive it) and the
// engine reads that directly, so an untouched table moves no number. Once a cell is edited the engine runs the table,
// interpolated, with no knock control: too little advance loses torque (sparkTimingFactor), past the knock limit the
// end gas knocks (knockAt), as on a real ECU with its knock sensor's correction turned off.
const SK_MIN=-10,SK_MAX=60;   // editable bounds, deg BTDC: past these no real table goes
function sparkTableAt(rpm,map){
  const fc=clamp((rpm-1000)/Math.max(1,engine.redline-1000)*(FM_COLS-1),0,FM_COLS-1),fr=fmRowOf(rpm,map);
  const c0=Math.floor(fc),c1=Math.min(c0+1,FM_COLS-1),tc=fc-c0,r0=Math.floor(fr),r1=Math.min(r0+1,FM_ROWS-1),t=fr-r0,g=sparkMap;
  return (g[r0][c0]*(1-tc)+g[r0][c1]*tc)*(1-t)+(g[r1][c0]*(1-tc)+g[r1][c1]*tc)*t;
}
// The derived table: activeAdvance at each breakpoint, read with the table itself switched off.
function generateSparkMap(){
  const was=sparkMapCustom;sparkMapCustom=false;
  try{const g=[];for(let r=0;r<FM_ROWS;r++){const row=[];for(let c=0;c<FM_COLS;c++)row.push(+activeAdvance(fmRpmAt(c),fmMapAt(r)).toFixed(1));g.push(row);}return g;}
  finally{sparkMapCustom=was;}
}
// A hand-edited table survives a rebuild unless the grid's breakpoints move (boost range or redline), as the fuel map does.
function manageSparkMap(){
  const key=engine.mapMax.toFixed(2)+'|'+engine.redline;
  const ok=Array.isArray(sparkMap)&&sparkMap.length===FM_ROWS&&sparkMap[0]&&sparkMap[0].length===FM_COLS;
  if(engine.ci||!ok||!sparkMapCustom||sparkMapKey!==key){sparkMap=null;sparkMapCustom=false;sparkMapKey=key;skSel=null;}
}
function selectSkCell(c,r){skSel={c:clamp(c,0,FM_COLS-1),r:clamp(r,0,FM_ROWS-1)};renderSparkMap();}
function adjustSkCell(delta){
  if(!skSel)return;
  if(!sparkMapCustom||!sparkMap){sparkMap=generateSparkMap();sparkMapCustom=true;}
  sparkMap[skSel.r][skSel.c]=clamp(Math.round(sparkMap[skSel.r][skSel.c]+delta),SK_MIN,SK_MAX);
  dynoCache=null;renderSparkMap();
}
function resetSparkMap(){sparkMap=null;sparkMapCustom=false;skSel=null;dynoCache=null;renderSparkMap();flash(tr('SPARK MAP RESET TO DERIVED'));}
function renderSparkMap(){
  const box=document.getElementById('sparkMapBox'),hdr=document.getElementById('sparkMapHdr'),ed=document.getElementById('sparkMapEdit');
  if(!box||!hdr)return;
  const show=!engine.ci&&engine.timingMode==='auto';
  box.style.display=show?'block':'none';hdr.style.display=show?'':'none';if(ed)ed.style.display=show?'flex':'none';
  if(!show){box.innerHTML='';return;}
  let h='<table class="fuelmap"><tr><th>MAP\\RPM</th>';
  for(let c=0;c<FM_COLS;c++){const rp=fmRpmAt(c);h+='<th>'+(rp/1000).toFixed(1)+'k</th>';}
  h+='</tr>';
  for(let r=FM_ROWS-1;r>=0;r--){
    const mp=fmMapAt(r);
    h+='<tr><th>'+(mp>1.001?'+'+(mp-1).toFixed(1):mp.toFixed(1))+'</th>';
    for(let c=0;c<FM_COLS;c++){
      const rpm=fmRpmAt(c),adv=activeAdvance(rpm,mp),kn=knockAt(rpm,mp,adv)>KNOCK_TARGET+0.5;
      const hue=Math.round(lerp(210,40,clamp(adv/45,0,1))),sel=skSel&&skSel.c===c&&skSel.r===r?' sel':'';
      h+='<td class="fm-cell'+sel+(kn?' knk':'')+'" data-c="'+c+'" data-r="'+r+'" style="background:hsl('+hue+',55%,36%)">'+Math.round(adv)+'</td>';
    }
    h+='</tr>';
  }
  h+='</table><div class="fuelmap-note">'+tr('Rows = load (MAP bar) · Columns = RPM · cell = spark advance, ° BTDC. Red = knocks. Tap a cell to tune it.')+(sparkMapCustom?' <b style="color:#ffcc00">'+tr('CUSTOM MAP')+'</b>':'')+'</div>';
  box.innerHTML=h;
  const info=document.getElementById('skSelInfo');
  if(info){
    if(skSel){const rpm=fmRpmAt(skSel.c),mp=fmMapAt(skSel.r),adv=activeAdvance(rpm,mp);
      info.textContent=rpm+'rpm • '+(mp>1.001?'+'+(mp-1).toFixed(1):mp.toFixed(1))+'bar → '+adv.toFixed(0)+'° • '+tr('best torque')+' '+mbtAdvance(rpm,mp).toFixed(0)+'°';
    }else info.textContent=tr('Tap a cell to select');
  }
  updateFuelMapMarker();
}
// ---- The ECU's VE table (build 305) ----
// A speed-density ECU meters fuel from the air it estimates: MAP and intake temperature it measures, the volumetric
// efficiency it reads from a table. Here that table is only the ECU's estimate. The engine's real VE stays computeVE's,
// derived from its cam, ports, runners and plenum, and is never edited. Fuel injected = estimated air / target AFR, air
// burned = real air, so the burned AFR = target AFR x real VE / table VE: a cell set too low runs lean, too high rich,
// and the torque, exhaust temperature and knock follow from the mixture models already there. Untouched, the table is
// computeVE at each breakpoint and the engine reads no table at all, so it moves no number. Diesels meter fuel by
// quantity, not by an air estimate, and show no table. (The owner's choice, November 2026; plans/road-to-v1.md, G.)
const VE_TMIN=0.20,VE_TMAX=1.60;   // editable bounds of the table's VE: past these no real engine breathes
// computeVE sets boostNow, and its scavenging and residual terms read the exhaust's temperature, which reads the mixture.
// Build 305 read it at the target's, so the loop closed once. Now (build 389, plans/small-physics.md 14) the mixture is the
// one burned: lambda_b = target x VE(T_ex(lambda_b)) / table VE, iterated from the target until a step moves lambda by
// less than VE_LOOP_TOL. A leaner mixture runs a hotter exhaust, which scavenges and leaves residual differently, so the
// real VE (and the mixture) moves by ~0.1-1%; the loop contracts fast (2-4 iterations: veLoopLast holds the count).
let _veIn=false,_veLam=null,veLoopLast=null;
const VE_LOOP_TOL=1e-6,VE_LOOP_MAX=30;
const veTrue=(rpm,map,lam)=>{const b=engine.boostNow,l=_veLam;_veIn=true;_veLam=lam>0?lam:null;try{return computeVE(rpm,map);}finally{_veIn=false;_veLam=l;engine.boostNow=b;}};
function veTableAt(rpm,map){
  const fc=clamp((rpm-1000)/Math.max(1,engine.redline-1000)*(FM_COLS-1),0,FM_COLS-1),fr=fmRowOf(rpm,map);
  const c0=Math.floor(fc),c1=Math.min(c0+1,FM_COLS-1),tc=fc-c0,r0=Math.floor(fr),r1=Math.min(r0+1,FM_ROWS-1),t=fr-r0,g=veMap;
  return (g[r0][c0]*(1-tc)+g[r0][c1]*tc)*(1-t)+(g[r1][c0]*(1-tc)+g[r1][c1]*tc)*t;
}
function veMeteredAFR(rpm,map,afr){
  if(!veMapCustom||!veMap||engine.ci||_veIn)return afr;
  const st=engine.stoichAFR,k=afr/st/Math.max(0.05,veTableAt(rpm,map));
  let lam=afr/st,d=Infinity,n=0;
  while(n<VE_LOOP_MAX&&d>=VE_LOOP_TOL){const nx=k*veTrue(rpm,map,lam);d=Math.abs(nx-lam);lam=nx;n++;}
  veLoopLast={iters:n,dLam:d,converged:d<VE_LOOP_TOL};
  return lam*st;
}
function generateVeMap(){
  const g=[];for(let r=0;r<FM_ROWS;r++){const row=[];for(let c=0;c<FM_COLS;c++)row.push(+veTrue(fmRpmAt(c),fmMapAt(r)).toFixed(3));g.push(row);}
  return g;
}
function manageVeMap(){
  const key=engine.mapMax.toFixed(2)+'|'+engine.redline;
  const ok=Array.isArray(veMap)&&veMap.length===FM_ROWS&&veMap[0]&&veMap[0].length===FM_COLS;
  if(engine.ci||!ok||!veMapCustom||veMapKey!==key){veMap=null;veMapCustom=false;veMapKey=key;veSel=null;}
}
function selectVeCell(c,r){veSel={c:clamp(c,0,FM_COLS-1),r:clamp(r,0,FM_ROWS-1)};renderVeMap();}
function adjustVeCell(delta){   // delta in points of VE (%)
  if(!veSel)return;
  if(!veMapCustom||!veMap){veMap=generateVeMap();veMapCustom=true;}
  // By exactly delta points: snapping the derived value to a whole percent moved an untouched cell's mixture by up to
  // 0.5% (build 479; VE 1.003 read as 1.00 burned AFR 12.64 for 12.60). The table shows whole points either way.
  veMap[veSel.r][veSel.c]=clamp(+(veMap[veSel.r][veSel.c]+delta/100).toFixed(3),VE_TMIN,VE_TMAX);
  dynoCache=null;renderVeMap();
}
function resetVeMap(){veMap=null;veMapCustom=false;veSel=null;dynoCache=null;renderVeMap();flash(tr('VE TABLE RESET TO DERIVED'));}
function renderVeMap(){
  const box=document.getElementById('veMapBox'),hdr=document.getElementById('veMapHdr'),ed=document.getElementById('veMapEdit');
  if(!box||!hdr)return;
  const show=!engine.ci&&engine.afrMode==='auto';
  box.style.display=show?'block':'none';hdr.style.display=show?'':'none';if(ed)ed.style.display=show?'flex':'none';
  if(!show){box.innerHTML='';return;}
  const g=veMapCustom&&veMap?veMap:generateVeMap();
  let h='<table class="fuelmap"><tr><th>MAP\\RPM</th>';
  for(let c=0;c<FM_COLS;c++)h+='<th>'+(fmRpmAt(c)/1000).toFixed(1)+'k</th>';
  h+='</tr>';
  for(let r=FM_ROWS-1;r>=0;r--){
    const mp=fmMapAt(r);
    h+='<tr><th>'+(mp>1.001?'+'+(mp-1).toFixed(1):mp.toFixed(1))+'</th>';
    for(let c=0;c<FM_COLS;c++){
      const v=g[r][c],off=veMapCustom?veTrue(fmRpmAt(c),mp)/v:1;   // burned AFR / target AFR at the breakpoint
      const hue=Math.round(lerp(210,40,clamp((v-0.5)/0.7,0,1))),sel=veSel&&veSel.c===c&&veSel.r===r?' sel':'';
      h+='<td class="fm-cell'+sel+(Math.abs(off-1)>0.05?' knk':'')+'" data-c="'+c+'" data-r="'+r+'" style="background:hsl('+hue+',55%,36%)">'+Math.round(v*100)+'</td>';
    }
    h+='</tr>';
  }
  h+='</table><div class="fuelmap-note">'+tr('Rows = load (MAP bar) · Columns = RPM · cell = the VE the ECU assumes, %. It meters fuel by it; the engine breathes what its parts give. Red = mixture more than 5% off target. Tap a cell to tune it.')+(veMapCustom?' <b style="color:#ffcc00">'+tr('CUSTOM MAP')+'</b>':'')+'</div>';
  box.innerHTML=h;
  const info=document.getElementById('veSelInfo');
  if(info){
    if(veSel){const rpm=fmRpmAt(veSel.c),mp=fmMapAt(veSel.r),tgt=mappedAFR(rpm,mp);
      info.textContent=rpm+'rpm • '+(mp>1.001?'+'+(mp-1).toFixed(1):mp.toFixed(1))+'bar → '+tr('table')+' '+Math.round(g[veSel.r][veSel.c]*100)+'% • '+tr('engine')+' '+Math.round(veTrue(rpm,mp)*100)+'% • AFR '+veMeteredAFR(rpm,mp,tgt).toFixed(1)+' ('+tr('target')+' '+tgt.toFixed(1)+')';
    }else info.textContent=tr('Tap a cell to select');
  }
  updateFuelMapMarker();
}
function computeKnockRisk(rpm,map){return knockAt(rpm,map,activeAdvance(rpm,map));}
// What a spark advance costs in work (build 131): the cycle efficiency of the Wiebe burn at the phasing it
// gives, against best-torque phasing (wiebePhasingEff), replacing a fitted 1 - 0.004 x (degrees off MBT)^2.
function sparkTimingFactor(rpm,map){
  if(engine.ports)return clamp(1-0.004*Math.pow(activeAdvance(rpm,map)-mbtAdvance(rpm,map),2),0.72,1.0);   // as in build 122
  return sparkPhaseFactor(mbtAdvance(rpm,map)-activeAdvance(rpm,map));
}
// The gross work at `off` degrees of spark behind best-torque spark, over the work at it. Shared by the torque and by the
// exhaust (exhaustHeatFrac), which takes the rest. Remembered per engine (compression and burn), as the solves repeat it.
let _phCache=null;
function sparkPhaseFactor(off){
  const cr=engine.compression,x50=wiebeX50(),cyc=burnCycle(),k=cr+'|'+cyc.burn+'|'+x50;
  if(!_phCache||_phCache.k!==k)_phCache={k,m:new Map()};
  let f=_phCache.m.get(off);
  if(f==null){
    const eff=c=>wiebePhasingEff(cyc.burn,c-x50*cyc.burn,cr,cyc.vol);
    f=clamp(eff(cyc.ca50+off)/eff(cyc.ca50),0.3,1);
    if(_phCache.m.size>20000)_phCache.m.clear();
    _phCache.m.set(off,f);
  }
  return f;
}
// The spark's degrees behind best-torque spark at an operating point, for the exhaust (build 307). While the knock
// control is solving the spark, the exhaust is read at the spark it is trying (_retardNow), which also stops the
// solve from asking for itself.
let _retardNow=null;
function sparkRetardAt(rpm,map){
  if(_retardNow!=null)return _retardNow;
  if(engine.ci||engine.ports)return 0;
  _retardNow=0;
  try{return Math.max(0,mbtAdvance(rpm,map)-activeAdvance(rpm,map));}finally{_retardNow=null;}
}
// The pumping loop: PMEP = p_exhaust - p_intake, both absolute. Charged in two halves, because
// only one of them is honestly derived here.
//
//   EXHAUST side, (p_exh - 1). Fully derived, and it was missing ENTIRELY. The old term charged
//   only for intake depression against atmosphere — i.e. the pumping loop with p_exhaust ASSUMED to
//   be 1 bar. On a boosted engine the piston is not pushing against the atmosphere, it is pushing
//   against the turbine, and backPressureBar already computes that. Leaving it out meant a tight
//   turbine housing cost nothing at the top end, so nothing in the model pushed back on making one
//   tighter — which is precisely why turbine housing sizing could not be derived.
//
//   INTAKE side, (1 - map). Throttling on SI engines. CI diesels are unthrottled (quality-governed:
//   mapTarget() holds intake at ambient+boost and load is governed by fuel quantity), so they pay
//   no intake throttle vacuum loss.
//
// Deliberately NOT granting negative PMEP when boost exceeds back-pressure, even though positive
// pumping work is real: this model's imep is a lumped correlation proportional to map, so it
// already carries some of the pressure-level effect. Handing a supercharged engine +0.5 bar on top
// of that would be a much larger claim than the missing exhaust term this change is fixing.
// Cylinder deactivation (VW ACT / GM AFM): on 4-stroke SI engines with >= 4 even cylinders,
// when warm (coolant >= 60 C for oil-actuated lifters/cam lobes), in the 1100-4000 rpm
// light-load window (MAP <= 0.75 * pAmbAtm(), i.e. <= ~35-40% full-load torque, never WOT),
// half the cylinders close their valves (zero fuel, zero pumping, halved valvetrain/gas-ring friction).
// Sources: Middendorf et al., MTZ Worldwide 73(4), 2012 (VW 1.4 TSI ACT: 1400-4000 rpm, <=100 Nm);
// GM Active Fuel Management (SAE 2005-01-0762, ~800-3500 rpm light load, warm oil/coolant).
function cylDeactActive(rpm,map){
  const e=engine;
  if(!e.cylDeact||e.ports||e.ci||e.cylinders<4||e.cylinders%2!==0)return false;
  if(state.nitrousActive||state.coolant<60)return false;
  return rpm>=1100&&rpm<=4000&&map<=0.75*pAmbAtm();
}
function pumpingMEP(rpm,map,actFrac=1){
  const Tex=egtAt(rpm,map);
  const prev=engine.boostNow;engine.boostNow=map;                  // backPressureBar reads it for the turbine
  const pExh=1+backPressureBar(rpm,Tex);
  engine.boostNow=prev;
  // A diesel's IMEP is gross (fuel-based), so its gas exchange is the whole loop, signed: the piston
  // pushes out against p_exh and is pushed down by p_int. CI diesels are unthrottled (quality-governed),
  // so there is no intake throttle plate vacuum loss (Heywood §13.3).
  const valves=valvePumpMEP(rpm,map,pExh);                          // through the valves themselves (build 476)
  if(engine.ci)return pExh-Math.max(1,map)+valves;
  return (Math.max(0,pExh-1)+PUMP_K*Math.max(0,1.0-map)+valves)*actFrac;
}
// Friction + pumping mean effective pressure.
function pumpFrictionMEP(rpm,map,oilFrictionMult,actFrac=1){
  let fmep=mechFrictionMEP(rpm,map,actFrac)*oilFrictionMult;       // rubbing + auxiliary, derived (src/js/friction.js)
  if(engine.intake==='supercharger'){
    const sc=SC_TYPE[engine.scType]||SC_TYPE.roots;
    const dP=Math.max(SC_BYPASS_FRAC*Math.max(0.2,engine.maxBoost),map-1.0+icDpBar(airFlowAt(rpm,map),map));
    fmep+=0.18*sc.drag*dP*(0.4+0.6*rpm/engine.redline);            // parasitic drive (by type), off-boost bypass floor (Eaton TVS) + intercooler drop
  }
  fmep+=pumpingMEP(rpm,map,actFrac);
  fmep+=engine.altDragMEP;                                         // alternator belt drag (baseline)
  return fmep;
}
// ---- Electrical: alternator, battery and ignition health ----
function altOutputA(rpm){         // ~35% of rated at idle, full by ~2500 rpm
  if(rpm<FIRE_RPM||(state.firing===false&&!isHybrid()))return 0;   // a stopped or cranking engine charges nothing (build 265)
  return engine.altMaxA*clamp((rpm-500)/2000,0.35,1);
}
function elecDemandA(map){           // ECU/pump baseline + accessories + electric fan (when hot) + WMI pump
  if(state.ignOn===false&&!isHybrid())return 0;   // switched off: nothing draws (build 265)
  return ELEC_BASE_A+state.elecLoad*ELEC_ACC_A+(engine.fan==='electric'&&state.coolant>92?ELEC_FAN_A:0)+wmPumpA(map!=null?map:liveMap());
}
// Parasitic crank torque (Nm) to spin the alternator for the current actually generated —
// significant at idle (low RPM), negligible up top.
function electricalDragTorque(rpm,map){
  const genA=Math.min(altOutputA(rpm),elecDemandA(map));
  const watts=genA*14.0/0.55;     // electrical power / alternator efficiency
  return watts/(Math.max(rpm,500)*2*Math.PI/60);
}
// Spark strength falls with low system voltage; combined with the dwell limit this sets the
// misfire onset RPM. Weak battery + a distributor = early top-end misfire.
function ignVFactor(){return clamp((state.systemVoltage-9.5)/(13-9.5),0.35,1);}
function ignitionHealth(rpm){
  if(engine.ci)return 1;   // compression ignition — no spark dwell limit
  const lim=engine.dwellLimit*ignVFactor();
  return rpm<=lim?1:clamp(1-(rpm-lim)/(engine.dwellLimit*0.45),0.5,1);
}
// A diesel has no knock ceiling; what caps its fuel at full boost is the smoke limit, which curAFR already holds (the
// lambda floor), and the peak cylinder pressure the block, head and gasket are built for. Until build 514 a fitted
// tanh softly held IMEP near 24 bar ("production diesels top out at 22-24 bar BMEP"), which production engines refute:
// the Cummins 6.7 HO makes 25.4 bar BMEP (1356 Nm from 6.7 L, Ram 2019 press kit), Audi's 4.0 TDI 28.6 (900 Nm from
// 3.956 L), BMW's B57 quad-turbo 31.9 (760 Nm from 2.993 L). So the cap is now the peak-pressure limit itself: past
// PMAX_LIMIT_CI the ECU takes fuel out until the cycle's peak (ciPortedPmax: compression plus a combustion rise
// linear in the fuel) sits at it, so the combustion share of IMEP scales by (P_lim - p_comp) / dP.
function dieselImepLimit(imep,rpm,map){
  if(!engine.ci||!(rpm>0))return imep;
  const pm=ciPortedPmax(rpm,map,0),pt=_ciPmaxParts,lim=PMAX_LIMIT_CI;
  if(!(pm>lim)||!pt||!(pt.dP>0))return imep;
  return imep*clamp((lim-pt.pComp)/pt.dP,0,1);
}
// ---- Combustion takes TIME, and a diesel cannot buy it back with rpm ----
// This replaces the diesel's fitted VE bell, which was what made its torque fall above 3000 rpm.
// That fall is not a breathing problem: with the bell removed the derived breathing holds VE at
// 0.77-0.85 to the redline, and the torque stays flat to 4800 rpm (214 hp from an engine sold at 150).
//
// In a spark engine the flame front is carried by in-cylinder turbulence, and turbulence scales
// with piston speed, so the burn takes roughly the same number of CRANK DEGREES at every rpm. Its
// phasing loss is the same everywhere and already lives in typeImep. A diesel's burn is set by how
// fast the injector can deliver fuel and the spray can find air: a fixed TIME. At 2000 rpm 2.5 ms
// is 30 crank degrees; at 4800 it is 72, and the heat released late into the expansion stroke does
// less work. Each increment of heat is worth the Otto efficiency of the expansion still ahead of it,
//     eta(theta) = 1 - (V_bdc/V(theta))^(1-gamma),
// weighted by a Wiebe burn x = 1 - exp(-a (t/t_burn)^(m+1)) (Heywood's a = 5, m = 2).
//
// Why the ECU does not simply inject earlier to recentre the burn: that recovers almost all of the
// loss on paper (a free start of combustion leaves 96% at 4800 rpm), but a full-load diesel is
// already at its peak-pressure and NOx limits, so production calibrations hold the start of
// combustion a few degrees before TDC. That limit is a calibration constant, stated here, not fitted.
//
// What is NOT burned into work goes down the exhaust (exhaustGasT), and that is the second half: it
// pushes the exhaust toward the turbine's material limit, and the ECU stops adding fuel there
// (dieselLambdaFloor). Neither half needs a shape asserted.
//
// Anchored at 2000 rpm, where the diesel type constants (ENGINE_TYPE.diesel.imep) were calibrated,
// so the low-speed figures do not move: the factor is efficiency relative to that point.
const BURN_T_CI=0.0025;     // s — DI diesel full-load burn, injection + mixing-controlled (Heywood ch. 10)
const SOC_CI=-6;            // crank degrees — start of combustion, held near TDC by peak pressure / NOx
const WIEBE_A=5, WIEBE_M=2;
const BURN_REF_RPM=2000;
// Chamber volume in clearance volumes, against degrees after TDC (ROD_RATIO unified in gas-dynamics.js).
// A piston follows the crank-slider; a Wankel chamber goes TDC to BDC over 270 degrees of eccentric shaft, near-sinusoidally.
const pistonVol=(th,cr)=>{const t=th*Math.PI/180,s=Math.sin(t);
  return 1+(cr-1)*((1-Math.cos(t))+ROD_RATIO-Math.sqrt(ROD_RATIO*ROD_RATIO-s*s))/2;};
const wankelVol=(th,cr)=>1+(cr-1)*(1-Math.cos(Math.PI*clamp(th,-270,270)/270))/2;
function wiebePhasingEff(durDeg,socDeg,cr,volFn){
  const g=1.30, Vt=th=>(volFn||pistonVol)(th,cr);
  const N=120;let e=0,xp=0;
  for(let i=1;i<=N;i++){
    const x=1-Math.exp(-WIEBE_A*Math.pow(i/N,WIEBE_M+1));
    e+=(x-xp)*(1-Math.pow(cr/Vt(socDeg+durDeg*(i-0.5)/N),1-g));xp=x;
  }
  return e/(1-Math.pow(cr,1-g));   // relative to all the heat released at TDC
}
// Tabulated per build (it depends only on rpm and compression ratio), since calcAtRpm is hot.
// ---- the rotary's slow burn, and where its heat goes ----
// A Wankel chamber is long and thin and moving, and its flame has to cross it: published combustion
// runs 120-140 degrees of eccentric shaft, roughly constant from 3000 to 6000 rpm (a turbulent flame,
// like a piston SI engine's — so a fixed ANGLE, not a fixed time), with best torque at CA50 35-40
// degrees after TDC. A piston SI engine burns in ~50 crank degrees with CA50 near 8 ATDC (Heywood).
// On their own volume curves that phasing is worth 0.86 of the ideal expansion work on the rotary
// against 0.96 on the piston: about a tenth of the cycle's work is never done.
//
// The rotary's torque already carries that loss — it is part of what its measured type constant
// (ENGINE_TYPE.rotary.imep 0.70) absorbs. What was missing is where the heat GOES: work not done in
// expansion is still in the gas when the port opens. So the difference is routed to the exhaust, as
// the diesel's late burn is (exhaustHeatFrac). None of the burn outlasts exhaust-port opening (195
// ATDC on a 13B peripheral port), so this is late phasing, not burning in the port.
// Sources: Vorraro, Turner & Akehurst, SAE 2022-01-0591 (burn duration); hydrogen dual-spark Wankel
// study, MBT at CA50 35-40 ATDC. Rotary CA50 taken mid-range, 37.5; burn 130.
const ROTARY_BURN_DEG=130, ROTARY_CA50=37.5, SI_BURN_DEG=50, SI_CA50=8, SI_BORE_REF=82.55;
// SI flame-travel burn duration scales with bore (Heywood §9.3: flame travel distance ~ B/2 while
// turbulent flame speed scales sublinearly with bore, giving ~B^0.35 crank-degree burn growth;
// anchored at B = 82.55 mm = 3.25 in ASTM CFR reference knock cylinder = SI_BURN_DEG = 50 deg).
const siBurnDeg=e=>SI_BURN_DEG*Math.pow(Math.max(40,e&&e.bore_mm||SI_BORE_REF)/SI_BORE_REF,0.35);
const wiebeX50=()=>Math.pow(Math.log(2)/WIEBE_A,1/(WIEBE_M+1));   // fraction of the burn at 50% mass
function rotaryLostWork(cr){
  const x50=wiebeX50();
  const rot=wiebePhasingEff(ROTARY_BURN_DEG,ROTARY_CA50-x50*ROTARY_BURN_DEG,cr,wankelVol);
  const pis=wiebePhasingEff(SI_BURN_DEG,SI_CA50-x50*SI_BURN_DEG,cr,pistonVol);
  return Math.max(0,1-rot/pis);       // share of the piston-referenced work the rotary does not do
}
// Diesel common-rail & glow-plug physics (Bosch Automotive Handbook: rail pressures 1600-2500 bar,
// injector orifice flow m_dot ~ sqrt(dp), glow-plug power ~100-150 W/cyl cold-crank preheat).
const CR_REF_BAR=1350, GLOW_W_PER_CYL=120;
function dieselRailBar(e){
  if(!e||!e.ci||!e.railPress||e.railPress==='stock')return 0;
  const p=+e.railPress;return Number.isFinite(p)&&p>0?p:0;
}
function dieselBurnTimeFactor(e){
  const p=dieselRailBar(e);
  return p>0?Math.pow(CR_REF_BAR/p,0.20):1;
}
function dieselIgnDelayFactor(e){
  if(!e||!e.ci)return 1;
  let f=1;
  const p=dieselRailBar(e);
  if(p>0)f*=Math.pow(CR_REF_BAR/p,0.35);
  if(e.pilotSplit)f*=0.65;
  return clamp(f,0.45,1.0);
}
function dieselCombNoiseDbDelta(e){
  const f=dieselIgnDelayFactor(e);
  return f<1?20*Math.log10(f):0;
}
function glowPreheatTime(tempC,e){
  if(!e||!e.ci||!e.glowPlugs||!(tempC<40))return 0;
  return clamp((40-tempC)/8.5,0.5,10.0);
}
function glowPreheatEnergyJ(tempC,e){
  const t=glowPreheatTime(tempC,e);
  return t>0?(e.cylinders||4)*GLOW_W_PER_CYL*t:0;
}
function buildBurnTable(){
  const e=engine;
  e.burnTab=null;
  e.rotaryLost=e.type==='rotary'?rotaryLostWork(e.compression):0;
  if(!e.ci)return;
  const ref=wiebePhasingEff(6*BURN_REF_RPM*BURN_T_CI,SOC_CI,e.compression),tab=[];
  const burnT=BURN_T_CI*dieselBurnTimeFactor(e);
  for(let r=0;r<=e.redline*1.3+200;r+=100)tab.push(wiebePhasingEff(6*Math.max(r,300)*burnT,SOC_CI,e.compression)/ref);
  e.burnTab=tab;
}
function burnPhasing(rpm){
  const t=engine.burnTab;
  if(!t)return 1;
  const f=clamp(rpm/100,0,t.length-1.001),i=Math.floor(f);
  return t[i]+(t[i+1]-t[i])*(f-i);
}
// The ECU's full-load fuel limit. Richer than the smoke limit the extra fuel only makes soot, and on
// a turbo diesel it may not push the gas at the turbine past what the vanes (or wheel) survive —
// VANE_T_LIMIT, the same figure the reliability score already warns on. Solved from the exhaust
// energy balance in closed form: T = 300 + LHV/(AFR cp) * f_exh at full load, so
//     lambda_min = LHV f_exh / (AFR_stoich cp (T_lim - 300)).
// At low rpm this sits below the smoke limit and changes nothing; at high rpm the late burn raises
// f_exh, and the floor rises with it.
// The smoke limit: the richest a diesel can be fuelled before the fuel cannot find air in the time it
// has, and comes out as soot. A modern common-rail engine at full load sits at lambda 1.15-1.25
// (Bosch, Diesel-Engine Management). This used to be 1.02, which only worked because torque was taken
// from AIR times a fitted constant: the model needed 20% more fuel than a real engine to make a real
// engine's torque, and its exhaust-temperature model (which assumed a realistic lambda) never agreed
// with the mixture actually burned.
const SMOKE_LAMBDA_CI=1.20;
// The governor (build 172). A diesel has no throttle on its air and nothing in its combustion that stops it short of
// the speed at which friction eats its fuel, so every diesel carries a governor: from its RATED speed (the breakpoint,
// where it makes its rated power) to its governed maximum (high idle, the most it will turn with no load) the fuel at
// full pedal is taken away in proportion to the speed, until at the maximum it is only what holds the engine there
// unloaded (Bosch, Governors for Inline Injection Pumps; Cummins: the breakpoint is where the governor 'begins to
// reduce torque below the rated power value', the span to high idle its droop). An electronic diesel does the same in
// its fuel map. The rated speed is the maker's (GM's L5P: 2800 rpm rated, 3450 maximum powered speed) and the governed
// maximum is the engine's own limit, its redline here. Without it this model fuelled a diesel at its smoke limit to
// the redline and made peak power there, which a diesel never does: the Cummins's 400 hp at 2800 came out as 550 at
// 3500, and every other diesel carried a boost taper, solved to its rating, in its place.
//     q(N) = q_full x (1 - x (1 - phi0)),   x = (N - N_rated) / (N_max - N_rated)
// phi0 is the share of the full fuel whose work only meets friction, pumping and the alternator at N_max: the engine's
// own brake torque there is zero. Solved on the torque itself (the leaner mixture burns a little more efficiently, so
// work is not quite in proportion to fuel), by bisection, once per build.
function govPhi0(){
  const e=engine;
  if(e.govPhi0>0)return e.govPhi0;
  if(e.govSolving)return 1;
  const rl=e.redline;let lo=0.002,hi=1,ok=true;
  e.govSolving=true;
  try{
    for(let i=0;i<32;i++){
      e.govPhi0=(lo+hi)/2;
      const T=brakeTorqueRaw(rl,wotMapAt(rl),false);
      if(!Number.isFinite(T)){ok=false;break;}
      if(T>0)hi=e.govPhi0;else lo=e.govPhi0;
    }
  }catch(err){ok=false;}finally{e.govSolving=false;}
  // early in buildEngine the engine is half set: no governor until it is whole, and nothing cached
  if(!ok){e.govPhi0=null;return 1;}
  e.govPhi0=(lo+hi)/2;return e.govPhi0;
}
function govFuelFrac(rpm){
  const e=engine,g0=e.govRpm||0;
  if(!e.ci||!(g0>0)||g0>=e.redline||rpm<=g0||e.govBusy)return 1;
  if(!(e.govPhi0>0)&&e.govSolving)return 1;
  const x=clamp((rpm-g0)/(e.redline-g0),0,1);
  return 1-x*(1-govPhi0());
}
function dieselLambdaFloor(rpm){
  const e=engine;
  if(!e.ci)return 0;
  return dieselLambdaFull(rpm)/govFuelFrac(rpm);   // less fuel in the same air: a leaner mixture
}
// the leanest a diesel is fuelled at full pedal before the governor: its smoke limit, or its turbine's
function dieselLambdaFull(rpm){
  const e=engine;
  if(e.intake!=='turbo')return SMOKE_LAMBDA_CI;
  // T = 300 + LHV f / ((AFR_st lam + 1) cp), and f itself moves with lam (a leaner diesel works its
  // fuel harder), so solve by fixed point from the smoke limit: three steps settle it to <0.1%.
  let lam=SMOKE_LAMBDA_CI;
  for(let i=0;i<4;i++){
    // against the GAS temperature, not the probe's: see peakEgt for why the vanes follow the mass average
    const f=exhaustHeatFrac(rpm,lam);
    lam=Math.max(SMOKE_LAMBDA_CI,((e.fuelLHV||44)*1e6*f/(CP_EXH*(VANE_T_LIMIT-300))-1)/(e.stoichAFR||14.5));
  }
  return lam;
}
// ---- A diesel's torque, from the fuel it burns ----
// Every other engine here takes IMEP from AIR: IMEP_K x typeImep x map x VE x a mixture factor, a
// correlation calibrated on spark engines. A diesel used it too, with typeImep = 1.02 and its own
// mixture anchor, and that is what forced the lambda 1.02 above: to make 320 Nm from the air a real
// TDI has, the correlation needed the fuel of lambda 1.05.
//
// A diesel is quality-governed — torque IS fuel quantity — so here it is computed as exactly that:
//     gross IMEP = eta_gross x (m_fuel x LHV) / V_d,     m_fuel = m_air / (lambda x AFR_st)
// with m_air the charge the cylinder actually traps (density at the valve x VE), the same mass the
// fuel-flow readout meters. The efficiency is built from the pieces this model already derives:
//   · compression ratio — the Otto efficiency ratio, as crFactor does for the spark engines;
//   · mixture — the fuel-air cycle (faEta): leaner burns more efficiently;
//   · burn phasing — the fixed-time diesel burn (burnPhasing).
// One reference figure: ETA_GROSS_CI, the gross indicated efficiency of a passenger-car DI diesel at
// full load (CR 17, lambda 1.2, 2000 rpm). Production engines run 200-210 g/kWh there, i.e. ~0.40
// brake; with ~0.88 mechanical efficiency and a little pumping work that is 0.45-0.47 gross. Taken as
// 0.46, from those published figures, not fitted to any engine in this file.
//
// GROSS, because the gas exchange is now charged separately and with its sign (pumpingMEP): the
// textbook split of the cycle, which the air correlation could not use.
const ETA_GROSS_CI=0.46, CR_REF_CI=17, LAMBDA_REF_CI=1.20;
function dieselGrossImep(rpm,map,ve){
  const e=engine,st=e.stoichAFR||14.5;
  const air=map*1e5/(287*(effIAT(map,rpm)+273.15))*ve;                 // kg of trapped air per m3 swept
  const lam=curAFR(rpm,map)/st;
  const eta=ETA_GROSS_CI*otto(e.compression)/otto(CR_REF_CI)
           *faEta(1/lam)/faEta(1/LAMBDA_REF_CI)*burnPhasing(rpm)*wallImepFactor(rpm);
  return eta*air/(lam*st)*(e.fuelLHV||42.8)*1e6/1e5;               // bar
}
// ---- E13: Piston ring blow-by, crankcase pressure & oil consumption ----
// Compressible orifice flow through the piston ring end gap (Heywood, Internal Combustion Engine
// Fundamentals §13.3; Namazian & Heywood SAE 820088). Healthy 4-stroke blow-by is ~0.5–1.0% of
// intake air mass flow at rated speed/load; radial ring/bore wear widens the end gap and raises
// crankcase pressure against the PCV/breather orifice.
const BLOWBY_CD=0.85;           // sharp-edged rectangular ring-gap orifice discharge coeff (Namazian & Heywood)
const BLOWBY_GAMMA=1.35;        // burned/crevice gas specific heat ratio
const BLOWBY_T_CREV=450;        // crevice gas temperature cooled by piston/wall (K)
const BLOWBY_PSI=Math.sqrt(BLOWBY_GAMMA)*Math.pow(2/(BLOWBY_GAMMA+1),(BLOWBY_GAMMA+1)/(2*(BLOWBY_GAMMA-1)));
const BLOWBY_R_CRIT=Math.pow(2/(BLOWBY_GAMMA+1),BLOWBY_GAMMA/(BLOWBY_GAMMA-1));
function blowbyOrificeKgS(rpm,map,imepBar,health,ringsKey,e=engine){
  if(!e||e.type==='electric'||!(rpm>0))return 0;
  const B=(e.bore_mm||81)/1000, S=(e.stroke_mm||78)/1000, nc=e.cylinders||4;
  // Nominal hot ring-gap x top-land clearance area scales with B^2 (0.0022*B gap x 0.003*B radial land)
  const area1=e.type==='rotary'?(1.35e-5*B*S):(9.0e-6*B*B);
  const ringMult=(typeof RING_SPEC!=='undefined'&&ringsKey&&RING_SPEC[ringsKey])?RING_SPEC[ringsKey].gapMult:1;
  const wear=clamp(1-(health!=null?health:1),0,1);
  const wearMult=1+1.5*wear+4.5*wear*wear;
  const cdA=BLOWBY_CD*nc*area1*ringMult*wearMult;
  // Effective driving pressure over the high-pressure window (compression + combustion/expansion)
  const pComp=Math.max(0.2,map)*Math.pow(Math.max(4,e.compression||10),1.32);
  const pPeak=pComp+Math.max(0,imepBar||0)*3.2;
  const p1=Math.max(map,0.28*pPeak)*1e5;   // Pa
  const p2=1.013e5;                        // crankcase ~1 atm (Pa)
  if(p1<=p2)return 0;
  if(p2/p1<=BLOWBY_R_CRIT){
    return cdA*p1*BLOWBY_PSI/Math.sqrt(287*BLOWBY_T_CREV);
  }
  const pr=p2/p1, rho1=p1/(287*BLOWBY_T_CREV);
  const term=(2*BLOWBY_GAMMA/(BLOWBY_GAMMA-1))*(Math.pow(pr,2/BLOWBY_GAMMA)-Math.pow(pr,(BLOWBY_GAMMA+1)/BLOWBY_GAMMA));
  return cdA*Math.sqrt(Math.max(0,2*rho1*p1*term));
}
function blowbyIntakeKgS(rpm,map,ve,e=engine){
  const T_k=(typeof effIAT==='function'?effIAT(map,rpm):25)+273.15;
  const Vd=(e.displacement_L||1.6)/1000;
  return (map*1e5*Vd*(rpm/60)*(e.chargesPerRev||0.5)*(ve||0.85))/(287*T_k);
}
function blowbyTrappedFactor(rpm,map,ve,imepBar){
  const h=state.engineHealth!=null?state.engineHealth:1;
  const rk=engine.rings||'stock';
  if(h>=1&&rk==='stock')return 1;
  const mActual=blowbyOrificeKgS(rpm,map,imepBar,h,rk,engine);
  const mBase=blowbyOrificeKgS(rpm,map,imepBar,1,'stock',engine);
  const mAir=Math.max(1e-4,blowbyIntakeKgS(rpm,map,ve,engine));
  return clamp(1-(mActual-mBase)/mAir,0.70,1.02);
}
function blowbyAt(rpm,map,imepBar,health,e=engine){
  if(!e||e.type==='electric'||!(rpm>0))return {kgS:0,lpm:0,crankcaseKpa:0,oilMlh:0};
  const kgS=blowbyOrificeKgS(rpm,map,imepBar,health,e.rings||'stock',e);
  const lpm=(kgS/1.204)*60000;   // volumetric flow at STP (1.204 kg/m3)
  let crankcaseKpa=0;
  if(e.type!=='twostroke'){
    const nc=e.cylinders||4;
    const pcvCap=map<0.95?nc*1.8e-4*clamp((0.95-map)/0.6,0,1):0;
    const mNet=Math.max(0,kgS-pcvCap);
    const cdABreather=0.65*nc*1.5e-5;
    const dpPa=0.5*Math.pow(mNet/cdABreather,2)/1.0;
    const vacKpa=pcvCap>0?-2.5*clamp(1-kgS/Math.max(1e-9,pcvCap),0,1):0;
    crankcaseKpa=vacKpa+dpPa/1000;
  }
  const B=(e.bore_mm||81)/1000, S=(e.stroke_mm||78)/1000, nc=e.cylinders||4;
  const Sp=2*S*rpm/60;
  const ringOil=(typeof RING_SPEC!=='undefined'&&e.rings&&RING_SPEC[e.rings])?RING_SPEC[e.rings].oilMult:1;
  const wear=clamp(1-(health!=null?health:1),0,1);
  const wearOil=1+4*wear+8*wear*wear;
  // Healthy 4-stroke oil consumption: ring scraping (~B*nc*Sp) + blow-by mist carryover + crankcase seal push
  const oilBaseMlh=e.type==='twostroke'?0:(1.4*nc*B*Sp+18000*kgS+1.2*Math.max(0,crankcaseKpa));
  const oilMlh=oilBaseMlh*ringOil*wearOil;
  return {kgS,lpm,crankcaseKpa,oilMlh};
}
// mapOverride lets the live view pass the integrated manifold pressure; the dyno omits
// it and uses wide-open throttle (steady state) at each RPM.
function calcAtRpm(rpm,mapOverride){
  const map=mapOverride!=null?mapOverride:wotMapAt(rpm);
  const {coolF,oilFrictionMult}=tempFactors(state.coolant,state.oil);
  const ve=computeVE(rpm,map);
  let imep;
  if(engine.ci){
    imep=(dieselGrossImep(rpm,map,ve)*coolF+nitrousImep())*healthFactor();
  }else{
    const ignF=sparkTimingFactor(rpm,map);
    imep=(sparkGrossImep(rpm,map,ve)*coolF*ignF*ignitionHealth(rpm)+nitrousImep())*healthFactor();
  }
  const actFrac=cylDeactActive(rpm,map)?0.5:1;
  imep=dieselImepLimit(imep,rpm,map)*actFrac;  // diesel peak-cylinder-pressure / smoke ceiling; half cylinders if CDA active
  imep*=blowbyTrappedFactor(rpm,map,ve,imep);

  let bmep=Math.max(0.05,imep-pumpFrictionMEP(rpm,map,oilFrictionMult,actFrac));

  const Vd=engine.displacement_L/1000;
  let torque=Math.max(0,(bmep*1e5*Vd)/engine.strokeDiv-electricalDragTorque(rpm,map));   // power strokes/rev per type, minus alternator load
  let powerKW=Math.max(0,torque*rpm*2*Math.PI/60/1000);
  let powerHP=Math.max(0,powerKW/0.7457);

  const knock=computeKnockRisk(rpm,map);
  if(knock>60){const derate=1-0.32*((knock-60)/40);powerKW*=derate;powerHP*=derate;torque*=derate;}
  return {rpm,torque,powerHP,powerKW,bmep,ve,knock,map};
}
// Raw brake torque (Nm) at an operating point — NOT floored, so it goes negative under
// vacuum (engine braking). fuelCut zeroes combustion for the rev limiter / overrun.
function brakeTorqueRaw(rpm,map,fuelCut){
  const {coolF,oilFrictionMult}=tempFactors(state.coolant,state.oil);
  const actFrac=(!fuelCut&&cylDeactActive(rpm,map))?0.5:1;
  let imep=0;
  if(!fuelCut){
    const ve=computeVE(rpm,map);
    if(engine.ci)imep=(dieselGrossImep(rpm,map,ve)*coolF+nitrousImep())*healthFactor();
    else{
      const ignF=sparkTimingFactor(rpm,map);
      imep=(sparkGrossImep(rpm,map,ve)*coolF*ignF*ignitionHealth(rpm)+nitrousImep())*healthFactor();
    }
    imep=dieselImepLimit(imep,rpm,map)*actFrac;
    imep*=blowbyTrappedFactor(rpm,map,ve,imep);
    const knock=computeKnockRisk(rpm,map);
    if(knock>60)imep*=1-0.32*((knock-60)/40);
  }
  const bmep=imep-pumpFrictionMEP(rpm,map,oilFrictionMult,actFrac);
  return (bmep*1e5*(engine.displacement_L/1000))/engine.strokeDiv-electricalDragTorque(rpm,map);
}
// Advance the turbo's actual boost toward what it can make at the current RPM (spool lag).
// Spool is the shaft equation of motion, integrated as ENERGY rather than angular velocity.
// dw/dt = P/(J.w) is singular at rest — at 500 shaft rpm a 5 kW imbalance is 3e6 rad/s^2, which no
// explicit integrator survives. E = 1/2.J.w^2 gives dE/dt = P_net and w = sqrt(2E/J), with no
// division by w anywhere: a stationary shaft simply has E = 0 and gains energy. That formulation
// replaces spoolK, the fitted lag rate.
// One step of the turbo shaft, as a pure function of its own state. Shared by the live engine and
// by simulateAccel, so the two cannot drift apart — the acceleration solver having its own idea of
// spool is exactly the kind of divergence that took two bugs to find last time.
function advanceShaft(shaftE,rpm,boostNow,throttle,dt,hMax=0.002){
  const J=engine.shaftJ;
  if(!J)return{shaftE:0,boost:boostAvail(rpm)};
  const wMax=engine.shaftMax*2*Math.PI/60, Emax=0.5*J*wMax*wMax;
  const th=clamp(throttle,0,1);
  // Load for exhaust TEMPERATURE is throttle, not manifold pressure over its boosted maximum.
  // map/mapMax made a turbo at wide open throttle that has not spooled read as 29% load — cold
  // exhaust, weak turbine, never spools. Same bootstrap shape as taking the turbine's expansion
  // ratio from the compressor's: the thing needed to start the process derived from the process
  // having started.
  const T3=exhaustGasT(clamp(th,0.3,1.1),rpm);
  const sub=Math.max(1,Math.ceil(dt/hMax));   // the shaft is faster than the vehicle; sub-step it
  const h=dt/sub;
  let E=clamp(shaftE,0,Emax), b=clamp(boostNow,0,boostTarget(rpm)), overspeed=false, surge=false;
  // Charge-system fill (see bearingCoeff's neighbour): only while boost is climbing, so a lit launch
  // pays nothing; the air to raise the charge volume from b to b2 costs the compressor's work per kg.
  const V=engine.chargeVol||0, T01=(state.iat!=null?state.iat:20)+273.15;
  const et=engine.intake==='turbo'?E_TURBO[engine.eTurbo]:null;
  const etActive=!!(et&&et.maxW>0);
  let eElSum=0;
  for(let k=0;k<sub;k++){
    const w=Math.sqrt(2*E/J), n=w*60/(2*Math.PI);
    // Closing the throttle throttles BOTH sides. Cooling the exhaust while leaving the compressor
    // swallowing full airflow makes a lift actively BRAKE the shaft rather than let it coast.
    // The compressor draws AMBIENT air. This passed the charge temperature after the compressor and the
    // intercooler as its inlet, so a build with no intercooler paid ~25% extra compressor work on every
    // spool — enough to hide the larger fill a front-mount core really costs.
    const mAirStep=airFlowAt(rpm,1+b)*Math.max(0.08,th);
    const r=shaftNetPower(n,mAirStep,T3,T01,rpm);
    const loss=shaftLossPower(n);
    // Boost is the pressure in the charge volume, so it is a STATE, not a readout of shaft speed. It
    // rises when the shaft supports more, and pays the fill energy below for the air that takes. It
    // FALLS only as fast as the engine empties the volume: tau = (air held) / (air swallowed). Letting
    // it fall instantly with every dip in shaft speed, and charging the refill each time, burned
    // energy in a loop — with a real-sized charge volume that stalled spool above 1 bar.
    const tgtB=boostTarget(rpm), rawB=(r.prRaw!=null?r.prRaw:r.pr)-1;
    const bShaft=clamp(r.pr-1,0,tgtB);
    let b2=bShaft;
    if(bShaft<b){
      const Tch=effIAT(1+b,rpm)+273.15, held=V*(1+b)*1e5/(287*Tch), swallow=Math.max(1e-4,mAirStep);
      b2=bShaft+(b-bShaft)*Math.exp(-h*swallow/Math.max(1e-6,held));
    }
    const dB=Math.max(0,b2-b);
    const pr=1+0.5*(b+b2), dm=V*dB*1e5/(287*(effIAT(pr,rpm)+273.15));
    // one shaft's share of it: the active turbos fill the volume together (build 290)
    const units=unitsAt(rpm);
    const fill=dm*1005*T01*(Math.pow(pr,0.286)-1)/clamp(r.eta||0.7,0.3,0.85)/units;
    // E5: Electric turbo / MGU-H motoring (spool assist off-boost) & generating (exhaust recovery at full load).
    // Motor torque is capped at T_max = maxW / (baseFrac * wMax) so low-speed torque stays physical;
    // generation only absorbs surplus turbine power above compressor + bearing loss so boost never sags.
    let pEm=0, pEl=0;
    if(etActive&&th>0.25){
      const wBase=et.baseFrac*wMax, tMax=et.maxW/Math.max(1,wBase);
      const pCap=Math.min(et.maxW,tMax*Math.max(w,200))/units;
      if(rawB<tgtB-0.01&&E<Emax){
        const assistFrac=clamp((tgtB-rawB)/0.15,0,1);
        pEm=pCap*assistFrac;
        pEl=-(pEm*units)/et.eta;
      }else if((r.net-loss)>0&&(rawB>=tgtB-0.01||E>=Emax*0.98)){
        const pGen=Math.min(pCap,r.net-loss);
        pEm=-pGen;
        pEl=(pGen*units)*et.eta;
      }
    }
    eElSum+=pEl*h;
    const Enext=E+(r.net-loss+pEm)*h-fill;
    // Wastegated turbos dump excess exhaust once r.prRaw reaches 1+boostTarget; only flag overspeed
    // when the wheel hits TIP_LIMIT (520 m/s) while still trying to meet boostTarget.
    if(Enext>=Emax&&Emax>0&&(r.net-loss+pEm)>0&&rawB<=tgtB+0.01)overspeed=true;
    E=clamp(Enext,0,Emax);
    b=b2;
    if(isCompSurge(compFlowFrac(rpm,mAirStep),1+b))surge=true;
  }
  return{shaftE:E,boost:b,overspeed,surge,eGenW:dt>0?eElSum/dt:0};
}
function stepBoost(dt){
  if(engine.intake!=='turbo'||!engine.shaftJ){state.boostActual=boostAvail(state.rpm);state.turboSurge=false;state.turboOverspeed=false;state.eTurboW=0;return;}
  if(state.turboBlown){state.shaftE=0;state.boostActual=0;state.turboSurge=false;state.turboOverspeed=false;state.eTurboW=0;return;}
  if(state.shaftE==null)state.shaftE=0;
  const r=advanceShaft(state.shaftE,state.rpm,state.boostActual,
                       state.throttle!=null?state.throttle:1,dt);
  state.shaftE=r.shaftE;state.boostActual=r.boost;
  state.turboSurge=!!r.surge;state.turboOverspeed=!!r.overspeed;
  state.eTurboW=r.eGenW||0;
}
// Upstream pressure (atm abs) in the air ENV sets (ISO 2533, engine-constants-boost.js), as buildTorqueGrid has read it
// since build 456: a supercharger multiplies the air it draws, a turbo's boost adds to it. pAmbAtm() is exactly 1 at sea
// level. The scorecard (wotMapAt) stays at one standard atmosphere, as a rating is corrected to standard air (SAE J1349).
const upstreamAtm=b=>{const p=pAmbAtm();return engine.intake==='supercharger'?p*(1+b):p+b;};
// Target manifold pressure from throttle opening, RPM and available boost.
function mapTarget(){
  const Pup=upstreamAtm(state.boostActual);              // upstream pressure (atmo + boost)
  if(engine.ci)return Pup;                               // CI diesel: unthrottled (quality-governed), intake stays at atmo + boost (Heywood §1.5)
  const tArea=IDLE_AIR+(1-IDLE_AIR)*Math.pow(state.throttle,1.2);
  const frac=tArea/(tArea+THR_K*(state.rpm/1000)*(1-tArea));
  return clamp(Pup*frac,0.12,Pup);
}
// Steady manifold pressure (bar abs) at an rpm and a share of full-throttle torque, for the live-timing
// boost gauge (build 112). The charge, and so the torque, scales with manifold pressure, so a share thr
// of full-throttle drive wants thr of the full-throttle pressure, 1 + boostAvail(rpm). It cannot fall
// below what a closed throttle holds against the engine's pumping (mapTarget's own throttle law, with
// the turbo's blow-off open: atmosphere upstream). A diesel has no throttle plate: its manifold stays at
// atmosphere and only the boost follows the fuelling. Steady boost: simulateLap caps it with the boost
// the turbo's shaft has actually built at each point (build 118).
function steadyMapAt(rpm,thr){
  const b=boostAvail(rpm),t=clamp(thr,0,1);
  if(engine.ci)return upstreamAtm(b*t);
  const p=pAmbAtm(),closed=Math.max(0.12,p*IDLE_AIR/(IDLE_AIR+THR_K*(rpm/1000)*(1-IDLE_AIR)));   // mapTarget's floor
  return Math.max(closed,t*upstreamAtm(b));
}
// Deceleration (overrun) fuel cut-off: on a closed throttle above idle, an injection system
// cuts fuel entirely (no combustion, zero fuel flow) — saves fuel and adds engine braking.
function overrunFuelCut(){
  return engine.canDFCO&&state.throttle<0.03&&state.rpm>engine.idleRpmEff+150;
}
// LOAD as a dyno brake targeting a hold-RPM: it only resists ABOVE that target, so the
// engine can always rev up to it (no getting trapped below a torque valley). load 0 →
// target = redline (free-rev to the limiter); load 1 → target = idle.
function brakeTorque(){
  if(state.load<=0.001)return 0;
  const target=engine.redline-state.load*(engine.redline-engine.idleRpmEff);
  const over=state.rpm-target;
  return over>0?Math.min(over*engine.brakeGain,engine.loadRefTq*3):0;
}
// STALLING AND STARTING (build 265). Until then the bench held the engine at its idle speed whatever was asked of it.
//   Firing     an engine burns only with the ignition on and while it turns fast enough to draw and compress a
//              charge: FIRE_RPM, the speed a starter is specified to reach (150-250 rpm; probable), and from rest only
//              after one whole cycle at that speed. Below it the
//              burning stops and the engine is only its own friction and pumping, which bring it to rest.
//   Idle       off the pedal the idle valve lets in the air that holds the idle speed, up to what the valve can pass
//              (IDLE_VALVE_MAP of manifold pressure: a bypass passes a small share of the throttle's air; probable).
//              Ask for more than that and the speed falls.
//   Starter    a series-wound motor on the ring gear: its torque falls in a line from its stall torque to nothing
//              at its free cranking speed (STARTER_FREE_RPM). Sized as makers size them, by the engine: about 0.5 kW
//              a litre for petrol and 1 kW a litre for a diesel's compression (Bosch Automotive Handbook, starter
//              selection; probable), with the peak of a straight torque line at half the free speed, P = T0 w0 / 4.
//              It draws from the 12 V battery in proportion to its torque, at 60% efficiency, from a 45 Ah battery,
//              and a battery under a fifth of its charge cannot supply it.
const FIRE_RPM=200, IDLE_VALVE_MAP=0.45, STARTER_FREE_RPM=300, STARTER_SECONDS=3, STARTER_EFF=0.6, BATTERY_AH=45;
function starterStallTorque(){
  const kw=(engine.ci?1.0:0.5)*engine.displacement_L;
  return 4*kw*1000/(STARTER_FREE_RPM*Math.PI/30);
}
function starterTorque(rpm){
  if(!(state.crank>0))return 0;
  return starterStallTorque()*Math.max(0,1-rpm/STARTER_FREE_RPM)*clamp(state.batterySOC/0.2,0,1);
}
function starterAmps(rpm){
  const T=starterTorque(rpm),v=11.4+1.6*state.batterySOC;
  return T>0?T*Math.max(rpm,STARTER_FREE_RPM/2)*Math.PI/30/(STARTER_EFF*v):0;   // at a stall it still draws its half-speed current
}
// Warm start-stop restart mechanical crank work (J) to recharge the 12 V AGM battery via the alternator.
// Derived from the 12 V starter above: P_mech = (0.5 kW/L SI, 1.0 kW/L CI), eta_starter = STARTER_EFF (0.6),
// warm restart crank time 0.5 s (Bosch Start-Stop spec: 0.4-0.6 s), alternator efficiency 0.55
// (electricalDragTorque), and AGM battery charge acceptance efficiency 0.90.
const START_STOP_CRANK_S=0.5, START_STOP_WARM_C=50, ALT_EFF=0.55, AGM_CHG_EFF=0.90;
function starterCrankMechJ(e){
  const kw=(e.ci?1.0:0.5)*e.displacement_L;
  return (kw*1000/STARTER_EFF)*START_STOP_CRANK_S/(ALT_EFF*AGM_CHG_EFF);
}
function engineStart(){state.ignOn=true;if(!state.firing)state.crank=STARTER_SECONDS;}
function engineOff(){state.ignOn=false;state.crank=0;}
// Integrate the dynamic engine: spool → manifold fill → net torque → RPM via inertia.
function stepEngine(dt){
  if(isElectric())return stepMotorBench(dt);
  if(isHybrid())return stepHybridBench(dt);   // the motor, the pack and the controller with the engine (build 190)
  // The dyno brake is a stiff spring on the speed: brakeGain Nm per rpm over the hold target, against the engine's
  // inertia. One explicit step of h takes brakeGain*(30/pi)/inertia*h of the overshoot out; past 2 the speed is thrown
  // further each step than it was, and the RPM jumps for good. At 60 frames a second that figure is 1.1-2.0, so the
  // bench was steady only there: at 30 frames an RS3 swung 660 rpm, an MX-5 1700 (build 327). Steps no longer than
  // inertia/(brakeGain*30/pi) take the overshoot out exactly once, at any frame rate.
  const hMax=engine.inertia/Math.max(1e-9,engine.brakeGain*30/Math.PI),n=Math.min(40,Math.max(1,Math.ceil(dt/hMax-1e-9)));
  // The frame's burned share is the mean over its steps (build 336). Read at the frame's end alone, an even count of
  // steps on the limiter ends every frame on the same half of the burn-and-cut pair: always at the redline, where the
  // fuel reads as cut, so a free-revving engine made no heat at all.
  let b=0;
  for(let i=0;i<n;i++){stepEngineOnce(dt/n);b+=state.burnShare;}
  state.burnFrac=b/n;
}
function stepEngineOnce(dt){
  stepBoost(dt);
  state.map+=(mapTarget()-state.map)*(1-Math.exp(-mapRateK(state.rpm)*dt));
  if(state.nitrousActive){   // deplete the bottle while spraying at WOT (~14 s per fill)
    if(state.throttle>0.5&&state.nitrousCharge>0)state.nitrousCharge=Math.max(0,state.nitrousCharge-0.07*dt);
    if(state.nitrousCharge<=0)state.nitrousActive=false;
  }
  {
    const wf=wmActiveFrac(state.map);
    if(wf>0&&state.firing!==false&&!overrunFuelCut()&&state.rpm<engine.redline){
      const spec=WATER_METH[engine.waterMeth],Vd=engine.displacement_L/1000,Tk=effIAT(state.map,state.rpm)+273.15;
      const airMass=(state.map*1e5*Vd*(state.rpm/60)*engine.chargesPerRev*Math.max(0.05,state.ve||0.85))/(287*Tk)*(1-egrRate(state.rpm,state.map));
      const wmVolLs=(airMass*spec.flowRatio*wf)/spec.density;
      state.wmCharge=Math.max(0,state.wmCharge-(wmVolLs/spec.tankL)*dt);
    }
  }
  if(state.firing==null){state.firing=true;state.ignOn=true;state.crank=0;}   // a state set up before build 265: running
  if(state.firing&&(!state.ignOn||state.blown||state.rpm<0.8*FIRE_RPM))state.firing=false;
  else if(!state.firing){
    // A stopped engine has no charge in it: it must turn one whole cycle above the firing speed (two turns of a
    // four-stroke, one of a two-stroke or a rotary's shaft) to draw one in and compress it before anything burns.
    state.turns=state.rpm>=FIRE_RPM&&state.ignOn&&!state.blown?(state.turns||0)+state.rpm/60*dt:0;
    if(state.turns>=1/(engine.chargesPerRev||0.5)){state.firing=true;state.crank=0;state.turns=0;}
  }
  if(state.crank>0){state.crank=Math.max(0,state.crank-dt);state.batterySOC=clamp(state.batterySOC-starterAmps(state.rpm)*dt/(BATTERY_AH*3600),0,1);}
  const cut=!state.firing||state.rpm>=engine.redline||overrunFuelCut();
  // On a closed throttle with the fuel cut this is the engine braking itself: friction and pumping against the
  // vacuum the plate holds (build 149). A fitted 0.14-0.44 x the reference torque was subtracted on top of it, 2-6
  // times the engine's own figure, and on a turbo engine it scaled with the boosted torque: a 2.0 turbo was
  // braking with ~14 bar, which a closed throttle cannot hold.
  let tq=withCiLoad(state.throttle,()=>brakeTorqueRaw(state.rpm,state.map,cut));
  tq-=brakeTorque();
  tq+=starterTorque(state.rpm);
  const wIdle=engine.idleRpmEff*2*Math.PI/60;
  if(state.firing&&state.rpm<=engine.idleRpmEff){      // the idle valve (SI) or idle fuel rack (CI): holds idle speed
    const able=(engine.ci
      ?withCiLoad(0.25,()=>brakeTorqueRaw(Math.max(state.rpm,FIRE_RPM),state.map,false))
      :brakeTorqueRaw(Math.max(state.rpm,FIRE_RPM),Math.max(state.map,IDLE_VALVE_MAP),false))-brakeTorque();
    tq=Math.max(tq,Math.min(able,(wIdle-state.rpm*2*Math.PI/60)*engine.inertia/0.25));
  }
  const omega=Math.max(0,state.rpm*2*Math.PI/60+tq/engine.inertia*dt);
  // The share of this step's firing the engine needed (build 235). Off the limiter a firing step adds a full charge's
  // work, and the clamp below throws away whatever overshoots the redline, so the bench bounced off it burning and
  // cutting in turn and burned about half its full-power fuel to hold a speed that, unloaded, needs only its friction.
  // A real limiter cuts just enough firing events to hold the speed. The rpm is unchanged; limFrac, the share of the
  // step whose work was used (a burn of limFrac against a cut of 1-limFrac lands exactly on the redline), scales the
  // fuel the cooling system sees (state.heatFuelLph).
  const w0=state.rpm*2*Math.PI/60,wRed=engine.redline*2*Math.PI/60;
  if(!cut&&omega>wRed){
    const tqCut=brakeTorqueRaw(state.rpm,state.map,true)-brakeTorque(),need=(wRed-w0)*engine.inertia/dt;
    state.limFrac=clamp((need-tqCut)/Math.max(1e-9,tq-tqCut),0,1);
  }else if(!cut)state.limFrac=1;
  state.burnShare=cut?0:state.limFrac;
  state.rpm=clamp(omega*60/(2*Math.PI),0,engine.redline);
}
// Integrate the battery: charge when the alternator out-supplies demand, drain otherwise.
// System voltage tracks state of charge; a flat battery weakens the spark (see ignVFactor).
function stepElectrical(dt){
  if(isElectric()||isHybrid())return;   // no alternator: the traction pack is the bench's (stepMotorBench, stepHybridBench)
  const eTurboA=(state.eTurboW||0)/14.0;   // E-Turbo / MGU-H net current onto 12 V / 48 V bus via DC-DC (+ charging, - drawing)
  const netA=altOutputA(state.rpm)-elecDemandA()+eTurboA;
  state.batterySOC=clamp(state.batterySOC+netA*dt*0.0004,0,1);
  const charging=netA>0&&state.batterySOC<0.999;
  state.systemVoltage=clamp(11.4+1.6*state.batterySOC+(charging?0.6:0),10.5,14.4);
}
// ---- Reliability / wear ----
// A worn engine makes less power (down on compression, more friction). Health drops fast
// under detonation, overheat and lean-under-boost — the things that really kill engines.
// A clean tune barely wears. At zero health the engine lets go (rebuild = BUILD).
//
// Not the limiter (build 233). Running at the redline was charged 0.006 a second from 98.5% of it, so every engine
// held on its limiter was blown in under three minutes: an Aygo, a GT3 and a 458 alike. A redline is the speed the
// maker rates the engine to run at, with margin to its mechanical limit, and that is how engines are validated: the
// NATO-style durability test is 400 hours at full load and wide-open throttle, passed on 95% of the starting power
// (Banks Power's account of it), and a marine type test 240 hours at rated load and speed (CIFT). The limiter
// exists so the engine cannot pass the redline, and on this bench it cannot: stepEngine clamps the speed to it. What
// over-revving kills is the engine forced past it, or a redline set past what the valvetrain holds (valve float).
// The first cannot happen here. The second can, on a design whose redline is past its own float speed (build 234):
// the valve stops following the cam and can meet the piston, so running past floatRpm wears the engine, from 0.004 a
// second at the float speed and 0.01 more for each 10% past it. Those rates are game rules, like the others here.
function healthFactor(){return state.blown?0:(0.5+0.5*state.engineHealth);}
// Wankel trochoid mean apex-seal sliding speed limit (m/s): Yamamoto, Rotary Engine (Mazda) / SAE
// apex-seal lubrication & chatter limit ~36 m/s (2*pi*R*(rpm/3)/60 = 35.9 m/s at 9800 rpm on a 13B R=105 mm,
// matching share-scoring.js's 9800 rpm rotary reliability threshold while keeping stock 9000 rpm RX-8 clean).
const APEX_SPEED_LIMIT=36;
// Oil pressure model (Bosch Automotive Handbook, "Lubrication"; viscosity temperature law from Sandoval & Heywood
// SAE 2003-01-0725 Vogel equation for SAE 10W-30 anchored at 100 °C): positive-displacement pump flow (~N) against
// laminar journal-bearing clearance leakage (~P / mu(T)), clamped by a spring-loaded pressure relief valve (~4.8–5.2 bar).
// 2-strokes use premix/total-loss crankcase lubrication (no pressurized oil gallery).
// Wet-sump oil pickup starvation under sustained lateral g: oil surface tilt tan(theta) = |ay|/g.
// For a typical baffled street wet-sump pan (pickup submergence h0 ~ 95 mm, pickup-to-baffle half-span b ~ 90 mm),
// the free surface reaches the pickup at tan(theta) = h0/b ~ 1.05 g. Sustained cornering drains the baffled pocket
// (tau ~ 1.2 s; refill ~ 0.4 s) and drops gallery pressure; a dry sump is immune.
const WET_SUMP_G_THRESH=1.05;
function stepSumpStarve(starve,latG,dt,e=engine){
  if(!e||e.drySump||e.type==='twostroke')return 0;
  const ay=Math.abs(latG||0);
  const target=ay>WET_SUMP_G_THRESH?clamp((ay-WET_SUMP_G_THRESH)/0.35,0,1):0;
  const tau=target>starve?1.2:0.4;
  return clamp(starve+(target-starve)*(1-Math.exp(-dt/tau)),0,1);
}
function oilPressureBar(rpm,oilTempC,e=engine,starve=0){
  if(!(rpm>0)||(e&&e.type==='twostroke'))return 0;
  const T=clamp(oilTempC!=null?oilTempC:100,-20,220);
  const muRel=Math.exp(1050/(T+110)-1050/210);                   // Vogel SAE 10W-30 relative viscosity (1.0 at 100 °C)
  const pRelief=(e&&(e.redline>=7500||e.ci))?5.2:4.8;            // relief valve cracking/regulation pressure (bar)
  const pBase=Math.min(pRelief,0.0018*muRel*rpm);
  const s=(e&&e.drySump)?0:clamp(starve,0,1);
  return pBase*(1-0.85*s);
}
function stepWear(dt){
  if(isElectric())return stepMotorWear(dt);
  if(!wearEnabled){state.engineHealth=1;state.blown=false;state.wearCause='';state.turboHealth=1;state.turboBlown=false;state.turboWearCause='';return;}  // invincible
  if(state.blown)return;   // stays dead until rebuilt; keep the cause that killed it
  // Turbo cartridge health (E14): sustained overspeed past TIP_LIMIT (520 m/s, cast Al wheel burst limit)
  // or compressor surge (stall / thrust-bearing load) degrades the cartridge independently of the engine block.
  if(engine.intake==='turbo'&&!state.turboBlown){
    let tw=0,tWorst=0,tCause='';
    const addT=(a,label)=>{if(a>0){tw+=a;if(a>tWorst){tWorst=a;tCause=label;}}};
    addT(state.turboOverspeed?0.025:0,'TURBO OVERSPEED');
    addT(state.turboSurge?0.008:0,'TURBO SURGE');
    if(tw>0){
      state.turboHealth=clamp((state.turboHealth!=null?state.turboHealth:1)-tw*dt,0,1);
      state.turboWearCause=tCause;
      if(state.turboHealth<=0){state.turboBlown=true;state.turboHealth=0;state.turboWearCause=tCause||'TURBO FAILED';}
    }else{
      state.turboWearCause='';
    }
  }else if(engine.intake!=='turbo'){
    state.turboHealth=1;state.turboBlown=false;state.turboWearCause='';
  }
  const lam=state.afr/engine.stoichAFR;
  let w=0,worst=0,cause='';
  const add=(a,label)=>{if(a>0){w+=a;if(a>worst){worst=a;cause=label;}}};
  add(state.knockRisk>55?(state.knockRisk-55)/45*0.060:0,'DETONATION');          // knock is the big killer
  add(state.preIgn>=1.0?(state.preIgn-0.9)*0.12:0,'PRE-IGNITION');               // autoignition before spark: spark retard cannot stop it
  {const pLim=cylPmaxLimit();add(state.cylPmax>pLim?(state.cylPmax-pLim)/40*0.055:0,'OVER-PRESSURE');}   // head gasket / conrod limit
  add(state.coolant>112?(state.coolant-112)/18*0.030:0,'OVERHEAT');
  add(state.oil>OIL_WEAR_C?(state.oil-OIL_WEAR_C)/22*0.025:0,'OIL TEMP');   // the line is sourced (corners-thermal.js); the rate is a game rule
  // Low oil pressure under load: hydrodynamic bearing starvation (Bosch Automotive Handbook: ~0.6 bar floor + 0.35 bar/1000 rpm, capped at 3.0 bar).
  {state.sumpStarve=stepSumpStarve(state.sumpStarve||0,state.latG||0,dt,engine);
   const oilP=oilPressureBar(state.rpm,state.oil,engine,state.sumpStarve);state.oilP=oilP;
   if(engine.type!=='twostroke'&&state.firing!==false&&state.rpm>=FIRE_RPM){
     const oilMin=Math.min(3.0,0.6+0.35*(state.rpm/1000));
     if(oilP<oilMin&&(state.powerHP>10||state.bmep>1.5||oilP<0.55))add((oilMin-oilP)/Math.max(0.5,oilMin)*0.045,state.sumpStarve>0.1?'OIL STARVATION':'LOW OIL PRESSURE');
   }}
  if(engine.floatRpm>0&&state.rpm>engine.floatRpm)add(0.004+0.1*(state.rpm/engine.floatRpm-1),'VALVE FLOAT');
  // Reciprocating inertial limit above PISTON_SPEED_LIMIT (26.9 m/s, Audi's 5.2 V10 at its limiter; share-scoring.js) and Wankel apex-seal sliding limit.
  if(engine.type==='rotary'){
    const vApex=2*Math.PI*(engine.bore_mm/1000)*(state.rpm/3)/60;
    add(vApex>APEX_SPEED_LIMIT?(vApex-APEX_SPEED_LIMIT)*0.012:0,'APEX SEAL');
  }else{
    const mps=2*(engine.stroke_mm/1000)*state.rpm/60;
    add(mps>PISTON_SPEED_LIMIT?(mps-PISTON_SPEED_LIMIT)*0.012:0,'PISTON SPEED');
  }
  if(engine.torsional&&engine.torsional.applicable&&!engine.torsional.dampedOk&&state.firing!==false&&state.rpm>=FIRE_RPM){
    let torsW=0;
    for(const c of engine.torsional.criticalRpms){
      if(!(c.stress>1.0))continue;
      const rel=Math.abs(state.rpm-c.rpm)/c.rpm;
      if(rel<0.08)torsW=Math.max(torsW,Math.min(0.05,0.015*(c.stress-1.0))*(1-(rel/0.08)*(rel/0.08)));
    }
    add(torsW,'TORSIONAL RESONANCE');
  }
  if(!engine.ci)add(Math.max(0,lam-1.05)*Math.max(0,state.map-0.9)*0.14,'LEAN/BOOST');  // burnt pistons (diesels run lean by design)
  // Diesel soot wear: emission index g PM / kg fuel. ~2.5 g/kg is where smoke is obvious near
  // the smoke limit (Heywood ch.11 diesel PM order); was a dimensionless analyser index before build 257.
  {const fkg=(state.fuelFlowLph/3600)*(engine.fuelDensity||0.83),ei=fkg>1e-6?state.emPM/fkg:0;
   if(engine.ci)add(ei>2.5?(ei-2.5)/8*0.020:0,'OVER-FUEL/EGT');}
  add(state.oil<55&&state.powerHP>15?0.004:0,'COLD-OIL');
  add(nitrousImep()>0?0.011:0,'NITROUS');                                        // nitrous stresses everything
  add(engine.antilag&&state.rpm>2500?0.004:0,'ANTI-LAG');                        // ALS cooks the turbo/exhaust
  w+=0.000006;   // baseline fatigue (negligible — hours of clean running)
  state.engineHealth=clamp(state.engineHealth-w*dt,0,1);
  state.wearCause=worst>0.001?cause:'';
  if(state.engineHealth<=0){state.blown=true;state.engineHealth=0;state.wearCause=cause||'FAILURE';}
}
// ---- Exhaust-pipe emissions (build 257) ----
// Major species (CO2, H2O, O2, N2, and rich CO/H2) from fuel C/H/O atom balance + λ.
// Rich products use a fixed water-gas constant K=(nCO·nH2O)/(nCO2·nH2)=3.5 (Heywood §4.9,
// burned-gas order at ~1700 K). HC / residual lean CO / NOx / PM keep the pre-257 trend
// shapes vs λ and temperature, scaled to g/s via fuel mass and cited emission-index anchors.
// Aftertreatment: three-way cat (SI) or DOC+DPF(+SCR) (CI), same λ-window as before.
const AIR_N2_PER_O2=3.773;           // moles N2 per mole O2 in dry air
const WGS_K=3.5;                     // water-gas shift K (Heywood §4.9, ~1700 K)
const MW_C=12.011,MW_H=1.008,MW_O=16.00,MW_CO2=44.01,MW_CO=28.01,MW_H2O=18.015,MW_O2=32.00,MW_NO=30.01;
// Emission-index anchors (g pollutant / kg fuel) at the correlation's unity point.
// NOx ~15 g/kg near SI peak (Heywood ch.11 order); diesel PM ~4 g/kg near smoke without a DPF.
const EI_NOX_REF=15,EI_PM_REF=4;
function zeroEmissions(){
  state.emCO=0;state.emHC=0;state.emNOx=0;state.emPM=0;state.emDEF=0;state.pfSootRate=0;state.emCO2=0;state.emO2=0;state.emRating=100;
}
// Fuel as CH_y O_z (y=fuelHC, z=fuelOC). Returns moles of each product per mole of fuel-C,
// then mass rates in g/s from burn kg/s.
function pipeProducts(y,z,lam,burn_kg_s){
  const aS=1+y/4-z/2;                          // stoich O2 moles per mole fuel-C
  const nO2air=Math.max(0,lam)*aS;
  const MWf=MW_C+y*MW_H+z*MW_O;                // g per mole fuel-C
  const nFuel=burn_kg_s*1000/MWf;              // mol fuel-C / s
  let nCO2,nCO,nH2O,nH2,nO2;
  if(lam>=1-1e-9){
    nCO2=1;nCO=0;nH2O=y/2;nH2=0;nO2=(lam-1)*aS;
  }else{
    // Rich: no free O2. Solve WGS + atom balances for nCO2 (Heywood §4.3 / §4.9).
    const rhs=z+2*nO2air-1;                    // nCO2 + nH2O from oxygen balance
    // K nCO2 (y/2 - rhs + nCO2) = (1-nCO2)(rhs - nCO2)
    // → (K+1) n² + (K(y/2-rhs) - rhs - 1) n + rhs = 0
    const A=WGS_K+1,B=WGS_K*(y/2-rhs)-rhs-1,C=rhs;
    const disc=Math.max(0,B*B-4*A*C),n=(-B+Math.sqrt(disc))/(2*A);
    nCO2=clamp(n,0,1);nCO=1-nCO2;nH2O=rhs-nCO2;nH2=y/2-nH2O;nO2=0;
    if(nH2O<0){nH2O=0;nH2=y/2;nCO2=clamp(rhs,0,1);nCO=1-nCO2;}
    if(nH2<0){nH2=0;nH2O=y/2;nCO2=clamp(rhs-nH2O,0,1);nCO=1-nCO2;}
  }
  const nN2=AIR_N2_PER_O2*nO2air;
  return{
    co2:nFuel*nCO2*MW_CO2, co:nFuel*nCO*MW_CO, h2o:nFuel*nH2O*MW_H2O,
    o2:nFuel*nO2*MW_O2, n2:nFuel*nN2*28.014, burn:burn_kg_s, MWf
  };
}
// ---- Catalyst brick thermal & light-off model (E9) ----
// Three-way catalyst light-off (T50): ~250-300 °C for Pt/Pd/Rh washcoat (Heywood §11.6;
// Eastwood, "Critical Topics in Exhaust Gas Aftertreatment", 2000). Below light-off,
// conversion is ~0; it rises smoothly around T50 = 275 °C to full activity by ~380-400 °C.
// Cordierite monolith substrate (400 cpsi, ~0.75 void): cp ≈ 950 J/(kg·K) (900-1000 J/(kg·K),
// Corning Celcor), bulk density ~500 kg/m³ (~0.5 kg/L of brick), brick volume ≈ 1× swept
// displacement (same basis as CAT_OSC_G_PER_L below).
const CAT_T50_C=275;           // °C, 50% conversion light-off temperature
const CAT_LIGHT_SPAN_C=22;     // °C, logistic width (~0 at 23 °C, 0.5 at 275 °C, >0.99 at 390 °C)
const CAT_CP_J_KGK=950;        // J/(kg·K), cordierite substrate specific heat
const CAT_MASS_KG_PER_L=0.50;  // kg/L brick, 400 cpsi cordierite monolith
const CAT_EXH_CP=1100;         // J/(kg·K), exhaust gas specific heat at ~600 K (Heywood §4.7)
function catLightOff(tCatC){
  const t=tCatC!=null?tCatC:450;
  return 1/(1+Math.exp(-(t-CAT_T50_C)/CAT_LIGHT_SPAN_C));
}
// Exact exponential thermal step for the catalyst brick over dt seconds.
function stepCatTemp(tCatC,gasTempC,exhFlowKgS,ambC,dt){
  if(!engine||engine.cat==='none'||!(dt>0))return ambC;
  const vd=Math.max(0.2,engine.displacement_L||2.0);
  const scale=engine.cat==='sport'?0.7:1.0;
  const Ccat=CAT_MASS_KG_PER_L*vd*scale*CAT_CP_J_KGK;   // J/K
  const eps=0.90;                                       // 400-600 cpsi monolith NTU effectiveness at light-off flow
  const Ggas=Math.max(0,exhFlowKgS||0)*CAT_EXH_CP*eps;  // W/K from exhaust gas
  const Gamb=0.15*vd;                                   // W/K insulated shell loss to ambient
  const Gtot=Ggas+Gamb;
  const Teq=(Ggas*gasTempC+Gamb*ambC)/Gtot;
  return Teq+(tCatC-Teq)*Math.exp(-Gtot/Ccat*dt);
}
function calcPipeEmissions(rpm,map,lam,burn,shortHC,coolantC,tCatC,liveOsc){
  const y=engine.fuelHC!=null?engine.fuelHC:1.87,z=engine.fuelOC!=null?engine.fuelOC:0;
  const prod=pipeProducts(y,z,lam,burn);

  // Unburned HC fraction of the trapped charge (Heywood fig. 3-9 midpoints via COMB_INEFF_*),
  // plus cold / overlap / metering / lean-misfire / rotary leakage. Carbon removed from CO2/CO.
  const cold=coolantC<60?(60-coolantC)/60:0,meterSlop=1-engine.meteringEff;
  let phiHC=(engine.ci?COMB_INEFF_CI:COMB_INEFF_SI);
  if(engine.type==='twostroke')phiHC+=0.08;
  else if(engine.type==='rotary')phiHC+=0.05+Math.max(0,lam-1.06)*0.12;
  else{
    phiHC+=Math.max(0,engine.overlap||0)/90*0.04+meterSlop*0.05+cold*0.08;
    phiHC+=Math.max(0,lam-1.06)*0.15+Math.max(0,1.0-lam)*0.02;
  }
  if(engine.ci){const fuelling=clamp((1.7-lam)/1.0,0,1);phiHC+=fuelling*0.02+cold*0.04*(engine.glowPlugs?0.65:1);}
  phiHC=clamp(phiHC,0,0.45);
  let mHC=(phiHC*burn+shortHC)*1000;                // g/s as fuel mass
  const cFrac=MW_C/(MW_C+y*MW_H+z*MW_O);
  // Pull carbon out of CO2 first, then CO, so atom balance still closes.
  let cNeed=mHC*cFrac,cFromCO2=Math.min(prod.co2*(MW_C/MW_CO2),cNeed);
  prod.co2-=cFromCO2*(MW_CO2/MW_C);cNeed-=cFromCO2;
  if(cNeed>0){const cFromCO=Math.min(prod.co*(MW_C/MW_CO),cNeed);prod.co-=cFromCO*(MW_CO/MW_C);}

  // Residual lean/stoich CO beyond the rich WGS path: part of combustion inefficiency as CO.
  let mCO=prod.co;
  if(lam>=1){
    const phiCO=clamp((engine.ci?COMB_INEFF_CI:COMB_INEFF_SI)*0.4+meterSlop*0.03,0,0.08);
    const addCO=phiCO*burn*1000*(MW_CO/prod.MWf);
    const cTake=Math.min(prod.co2*(MW_C/MW_CO2),addCO*(MW_C/MW_CO));
    prod.co2-=cTake*(MW_CO2/MW_C);mCO+=cTake*(MW_CO/MW_C);
  }

  // NOx / PM: prior correlation shapes, scaled to g/s. NOx as NO (MW 30).
  const load=clamp((rpm-800)/(engine.redline-800),0,1)*0.5+clamp((map-0.3)/(engine.mapMax-0.3),0,1)*0.5;
  const adv=activeAdvance(rpm,map),mbt=mbtAdvance(rpm,map);
  const tempF=clamp(0.4+load*0.9+Math.max(0,engine.compression-9)*0.05
    +Math.max(0,effIAT(map,rpm)-30)*0.006+Math.max(0,adv-mbt+8)*0.010
    +Math.max(0,coolantC-90)*0.004+nitrousImep()*0.08,0.2,2.6);
  let noxIdx,pmIdx=0;
  if(engine.ci){
    const fuelling=clamp((1.7-lam)/1.0,0,1);
    const pRail=dieselRailBar(engine);
    // Common-rail NOx/soot trade-off (Bosch Automotive Handbook): finer atomization cuts PM (~(p_ref/p)^1.1)
    // while higher peak local flame T raises NOx (~(p/p_ref)^0.35); pilot split softens premixed spike (-12% NOx, +8% PM).
    const railPmMul=pRail>0?Math.pow(CR_REF_BAR/pRail,1.1):1;
    const railNoxMul=pRail>0?Math.pow(pRail/CR_REF_BAR,0.35):1;
    const pilotNoxMul=engine.pilotSplit?0.88:1, pilotPmMul=engine.pilotSplit?1.08:1;
    noxIdx=(8+130*clamp(tempF*0.62,0,1.4))*railNoxMul*pilotNoxMul;
    pmIdx=(2+Math.pow(fuelling,1.6)*80+meterSlop*30)*railPmMul*pilotPmMul;
    mCO+=(3+fuelling*9)/300*burn*1000*0.15;         // small diesel CO EI on top of majors
  }else if(engine.type==='twostroke')noxIdx=2+42*Math.exp(-Math.pow((lam-1.08)/0.13,2))*tempF;
  else if(engine.type==='rotary')noxIdx=2+55*Math.exp(-Math.pow((lam-1.08)/0.12,2))*tempF;
  else noxIdx=2+100*Math.exp(-Math.pow((lam-1.08)/0.11,2))*tempF;
  let mNOx=(noxIdx/100)*EI_NOX_REF*burn;             // g/s (EI_NOX_REF g/kg × kg/s)
  let mPM=(pmIdx/80)*EI_PM_REF*burn;

  // Aftertreatment on the regulated species; oxidised CO/HC become extra CO2.
  const litoff=catLightOff(tCatC);
  let oxEff,redEff,pmEff=0;
  if(engine.ci){   // a diesel's catalyst is a DOC (build 520): CO/HC, and only the soluble share of the PM; no NOx
    oxEff=engine.catConv*litoff;pmEff=DOC_SOF_FRAC*engine.catConv*litoff;redEff=0;
  }else{
    const lc=liveOsc?catStoreLambda(lam,burn,y,z):lam;   // the mixture the converter acts on, after its oxygen storage
    const w=Math.exp(-Math.pow((lc-1.0)/0.02,2));
    const leanO2=clamp((lc-1.0)/0.05,0,1),richRed=clamp((1.0-lc)/0.05,0,1);
    oxEff=engine.catConv*litoff*Math.max(w,leanO2*0.85);
    redEff=engine.catConv*litoff*Math.max(w,richRed*0.85);
  }
  const dCO=mCO*oxEff,dHC=mHC*oxEff;
  mCO-=dCO;mHC-=dHC;mNOx*=(1-redEff);mPM*=(1-pmEff);
  // Urea SCR (build 520): reduces the NOx left, when its brick is hot enough to dose; AdBlue follows the NO converted.
  let def=0;
  if(engine.ci&&engine.scr){
    const tS=engine.cat==='none'?egtAt(rpm,map,lam)-273.15:(tCatC!=null?tCatC:450);   // decat: no brick model, the gas itself
    const dN=mNOx*scrEff(tS);mNOx-=dN;def=dN*ADBLUE_G_PER_G_NO;
  }
  // Wall-flow DPF/GPF (E10): 96% mechanical PM trapping (Majewski & Khair 2006), independent of cat light-off.
  const gdiSoot=(!engine.ci&&engine.injector==='direct'&&mPM===0)?0.02*burn:0;
  const pmTrapped=engine.partFilter?(mPM+gdiSoot)*PF_TRAP_EFF:0;
  if(engine.partFilter)mPM*=(1-PF_TRAP_EFF);
  const mCO2=prod.co2+dCO*(MW_CO2/MW_CO)+dHC*cFrac*(MW_CO2/MW_C);
  // Oxidation consumes O2 when lean/stoich spare O2 is present.
  const mO2=Math.max(0,prod.o2-dCO*(0.5*MW_O2/MW_CO)-dHC*cFrac*(MW_O2/MW_C));
  return{co:mCO,hc:mHC,nox:mNOx,pm:mPM,pmTrapped,co2:mCO2,o2:mO2,def};
}
// ---- Diesel aftertreatment: oxidation catalyst and urea SCR (build 520) ----
// A diesel's catalyst is an oxidation catalyst (DOC). With ~10% O2 in the gas it oxidises CO and HC but cannot reduce
// NOx, and of the particulate it burns only the soluble organic fraction (SOF), not the carbon soot. SOF is ~25% of a
// modern diesel's PM mass (10-40% by load; Majewski & Khair, "Diesel Emissions and Their Control", SAE 2006), so a DOC
// cuts PM by ~20-30% (DieselNet, "Diesel Oxidation Catalyst"). The soot is the DPF's to trap (PF_TRAP_EFF below).
const DOC_SOF_FRAC=0.25;
// Urea SCR with AdBlue (AUS 32, ISO 22241: 32.5% urea by mass, 1.087-1.093 kg/L). Standard SCR, 4NO+4NH3+O2 -> 4N2+6H2O,
// takes one NH3 per NO, and (NH2)2CO+H2O -> 2NH3+CO2 gives two per urea: 60.06/(2x30.01)/0.325 = 3.08 g AdBlue per g of
// NO converted (NOx counted as NO here). Cu-zeolite SCR converts >90% of NOx from ~250 to 450 C (Johnson, SAE 2009-01-0121;
// DieselNet, "Selective Catalytic Reduction"); 0.90 taken. Below ~200 C urea decomposes too slowly and leaves deposits,
// so dosing stops (Koebel, Elsener & Kleemann, Catal. Today 59, 2000). The brick is taken at the oxidation catalyst's
// temperature (no separate SCR thermal model), and its fall-off above ~500 C from NH3 oxidation is not modelled.
const SCR_ETA=0.90,SCR_DOSE_MIN_C=200,SCR_T50_C=225,SCR_SPAN_C=12;
const ADBLUE_G_PER_G_NO=60.06/(2*30.01)/0.325,ADBLUE_KG_L=1.09;
function scrEff(tC){
  if(!(tC>=SCR_DOSE_MIN_C))return 0;
  return SCR_ETA/(1+Math.exp(-(tC-SCR_T50_C)/SCR_SPAN_C));
}
// ---- Particulate filter (DPF / GPF) soot loading & regeneration (E10) ----
// Wall-flow filtration efficiency ~96% (Majewski & Khair, SAE 2006). Active regen triggers at
// ~6 g/L soot loading and burns down to ~0.5 g/L via post-injection (+8% fuel penalty, raising
// brick temp to ~620 °C). Soot-O2 oxidation follows Arrhenius kinetics (Ea/R ≈ 18000 K,
// ~150 kJ/mol; Stanmore et al., Carbon 2001) around 550–600 °C.
const PF_TRAP_EFF=0.96,PF_REGEN_FUEL_PENALTY=0.08,PF_REGEN_TARGET_C=620;
const pfVolL=()=>((engine&&engine.ci)?1.5:0.8)*((engine&&engine.displacement_L)||1.6);
const pfMaxSootG=()=>6.0*pfVolL();
function stepPartFilter(dt){
  if(!engine||engine.type==='electric'||!engine.partFilter){
    state.pfSootG=0;state.pfRegen=false;state.pfSootRate=0;return;
  }
  if(!(dt>0))return;
  const vL=pfVolL(),sHi=6.0*vL,sLo=0.5*vL,sCap=12.0*vL;
  let soot=Math.max(0,state.pfSootG||0);
  if(state.firing!==false&&state.rpm>=FIRE_RPM&&!state.fuelCut){
    soot=Math.min(sCap,soot+(state.pfSootRate||0)*dt);
  }
  if(!state.pfRegen&&soot>=sHi&&state.coolant>=65&&state.firing!==false&&state.rpm>=FIRE_RPM){
    state.pfRegen=true;
  }
  if(state.pfRegen&&(state.firing===false||state.rpm<FIRE_RPM)){
    state.pfRegen=false;
  }
  const map=liveMap(),lam=state.afr/engine.stoichAFR;
  const tGasC=state.firing!==false&&state.rpm>=FIRE_RPM&&!state.fuelCut?(egtAt(state.rpm,map)-273.15):state.coolant;
  let tPfC=autoThermal?(state.tCat!=null?state.tCat:tGasC):Math.max(state.tCat!=null?state.tCat:450,tGasC);
  if(state.pfRegen)tPfC=Math.max(tPfC,PF_REGEN_TARGET_C);
  const o2Avail=engine.ci?1:(state.fuelCut?1:clamp((lam-0.98)/0.05,0.15,1));
  const arrh=Math.exp(18000*(1/873.15-1/Math.max(300,tPfC+273.15)));
  const burnGs=soot*0.08*arrh*o2Avail;
  soot=Math.max(0,soot-burnGs*dt);
  if(state.pfRegen&&soot<=sLo)state.pfRegen=false;
  state.pfSootG=soot;
}
function computeEmissions(){
  if(!engine||engine.type==='electric'){zeroEmissions();return state.emRating;}
  if(state.fuelCut){zeroEmissions();return state.emRating;}
  const map=liveMap(),lam=state.afr/engine.stoichAFR;
  const T_k=effIAT(map,state.rpm)+273.15,MAP_pa=map*1e5,Vd=engine.displacement_L/1000;
  const airMass=(MAP_pa*Vd*(state.rpm/60)*engine.chargesPerRev*Math.max(0.05,state.ve))/(287*T_k)*(1-egrRate(state.rpm,map));
  const afr=Math.max(3,curAFR(state.rpm,map));
  const metered=(airMass/afr)/engine.meteringEff*engine.typeBsfc+nitrousFuelKgS(state.rpm);   // kg/s delivered (incl. nitrous fuel)
  const burn=metered/Math.max(1,engine.typeBsfc);                   // kg/s trapped / burned
  const shortHC=Math.max(0,metered-burn);                           // 2-stroke short-circuit etc.
  if(burn<1e-9&&shortHC<1e-9){zeroEmissions();return state.emRating;}
  const em=calcPipeEmissions(state.rpm,map,lam,burn,shortHC,state.coolant,state.tCat,true);
  state.emCO=em.co;state.emHC=em.hc;state.emNOx=em.nox;state.emPM=em.pm;state.emDEF=em.def||0;state.pfSootRate=em.pmTrapped||0;state.emCO2=em.co2;state.emO2=em.o2;
  // Cleanliness from emission indices (g/kg fuel) so large and small engines share a scale.
  // Denominators: cruise-dirty references after a failed/decat tune (g/kg).
  const fkg=Math.max(burn,1e-9);
  const coBad=clamp((em.co/fkg)/40,0,1),hcBad=clamp((em.hc/fkg)/25,0,1);
  const noxBad=clamp((em.nox/fkg)/20,0,1),pmBad=clamp((em.pm/fkg)/8,0,1);
  if(engine.ci)state.emRating=Math.round(clamp(100-(coBad*14+hcBad*12+noxBad*36+pmBad*34),0,100));
  else state.emRating=Math.round(clamp(100-(coBad*38+hcBad*30+noxBad*32),0,100));
  return state.emRating;
}
// The catalyst's oxygen storage (trial). Its ceria gives up oxygen (2 CeO2 -> Ce2O3 + 1/2 O2) when the gas is rich and
// takes it back when lean, so a converter fed a mixture swinging a few % about lambda 1 sees close to lambda 1 until the
// store runs full or empty. Storage and release go as the free and the filled share of the store (Brandt, Wang &
// Grizzle, IEEE TCST 8(5), 2000). Capacity: ~30 g of CeO2 per litre of brick (probable: a 150-200 g/L washcoat, about
// a fifth of it ceria), at most 0.25 mol O2 per mol CeO2 (1.39 g/L), of which ~30% takes part at a 1-3 Hz swing
// (probable); a brick of the engine's swept volume (probable), scaled by the cat's conversion against the stock one's.
// Only the live bench, where the closed loop swings the mixture, steps it; everywhere else it is lambda itself.
const CAT_OSC_G_PER_L=30*(0.25*32/172.1)*0.3;   // ~0.42 g O2 per litre
const CAT_OSC_CELLS=5;   // the brick in slices along the flow: it fills from the front, as a real one does
function catStoreLambda(lam,burn,y,z){
  const L=typeof o2Loop!=='undefined'?o2Loop:null;
  if(!L||!L.live||!(L.dt>0)||!(engine.catConv>0)||(state.tCat!=null?state.tCat:450)<CAT_T50_C)return lam;
  if(!Array.isArray(L.osc))L.osc=new Array(CAT_OSC_CELLS).fill(0.5);
  const capMol=CAT_OSC_G_PER_L*engine.displacement_L*engine.catConv/0.97/32/CAT_OSC_CELLS;
  const nC=burn*1000/(MW_C+y*MW_H+z*MW_O),aS=1+y/4-z/2;
  let flux=(lam-1)*aS*nC;                                                 // mol/s of O2 over (+) or short of (-) stoichiometric
  for(let i=0;i<CAT_OSC_CELLS;i++){
    const share=flux>0?1-L.osc[i]:L.osc[i];                               // what this slice can still take, or still give
    const take=flux*share;
    L.osc[i]=clamp(L.osc[i]+take*L.dt/capMol,0,1);
    flux-=take;
  }
  return 1+flux/(aS*nC);
}
function updatePhysics(){
  if(isElectric())return;   // the bench step does it (stepMotorBench)
  o2Trim=o2LoopFactor();
  try{
    if(isHybrid())return hybUpdatePhysics(updateEnginePhysics);   // at the engine's own throttle, or off (build 190)
    updateEnginePhysics();
  }finally{o2Trim=1;}
}
// Extra fuel mass flow (kg/s) injected for an active nitrous shot: N2O supplies extra O2
// (stoichiometric ~9.6:1 N2O:petrol; wet kits jet ~6.4:1 rich for knock safety), requiring
// fuel proportional to extra indicated power P_ind = nitrousImep * 1e5 * Vd * (rpm/60) * chargesPerRev / eta_i.
function nitrousFuelKgS(rpm){
  const nImep=nitrousImep();
  if(!(nImep>0)||!(rpm>0))return 0;
  const e=engine,Vd=e.displacement_L/1000,cr=Math.max(1.5,e.compression);
  const etaN=e.ci?ETA_GROSS_CI*otto(cr)/otto(CR_REF_CI):REAL_TO_FUELAIR*(1-Math.pow(cr,1-GAMMA_FA))*(e.typeImep||1);
  const pInd=nImep*1e5*Vd*(rpm/60)*e.chargesPerRev;
  return pInd/(Math.max(0.15,etaN)*(e.fuelLHV||44)*1e6)/Math.max(0.5,e.meteringEff||1);
}
// The fuel metered at the live speed and manifold pressure, kg/s (state.ve must be current).
function meteredFuelKgS(map){
  const T_k=effIAT(map,state.rpm)+273.15,MAP_pa=map*1e5,Vd=engine.displacement_L/1000;
  const actFrac=cylDeactActive(state.rpm,map)?0.5:1;
  const airMass_kg_s=(MAP_pa*Vd*(state.rpm/60)*engine.chargesPerRev*state.ve)/(287*T_k)*(1-egrRate(state.rpm,map))*actFrac;
  return (airMass_kg_s/curAFR(state.rpm,map))/engine.meteringEff*engine.typeBsfc+nitrousFuelKgS(state.rpm);
}
function updateEnginePhysics(){
  const map=liveMap();
  state.oilP=oilPressureBar(state.rpm,state.oil,engine,state.sumpStarve||0);
  withCiLoad(state.throttle,()=>{
    // AUTO (ECU MAP) mode: the ECU sets the live mixture from its load×rpm map, so the AFR
    // readout, fuel flow, emissions and wear all reflect the mapped value.
    if(engine.afrMode==='auto')state.afr=veMeteredAFR(state.rpm,map,mappedAFR(state.rpm,map))*o2Trim;
    if(state.firing===false&&!isHybrid()){      // stopped, coasting down or cranking: nothing burns
      state.fuelCut=true;state.torque=0;state.powerKW=0;state.powerHP=0;state.bmep=0;state.knockRisk=0;state.cylPmax=0;state.preIgn=0;
      state.fuelFlowLph=0;state.heatFuelLph=0;state.bsfc=999;state.thermalEff=0;
      const bb=state.rpm>50?blowbyAt(state.rpm,map,0,state.engineHealth,engine):{kgS:0,lpm:0,crankcaseKpa:0,oilMlh:0};
      state.blowbyKgS=bb.kgS;state.blowbyLpm=bb.lpm;state.crankcaseKpa=bb.crankcaseKpa;state.oilConsMlh=bb.oilMlh;
      computeEmissions();return;
    }
    state.fuelCut=overrunFuelCut()||state.rpm>=engine.redline;
    const r=calcAtRpm(state.rpm,map);
    state.torque=r.torque;state.powerKW=r.powerKW;state.powerHP=r.powerHP;
    state.bmep=r.bmep;state.ve=r.ve;state.knockRisk=r.knock;
    {const bb=blowbyAt(state.rpm,map,state.fuelCut?0:r.bmep,state.engineHealth,engine);
     state.blowbyKgS=bb.kgS;state.blowbyLpm=bb.lpm;state.crankcaseKpa=bb.crankcaseKpa;state.oilConsMlh=bb.oilMlh;}
    if(state.fuelCut){state.cylPmax=0;state.preIgn=0;}
    else{const tr=cylTraceAt(state.rpm,map,activeAdvance(state.rpm,map));state.cylPmax=tr.pMax;state.preIgn=tr.Ipre;}

    if(state.fuelCut){   // overrun / limiter fuel cut → no fuel burned, engine braking
      state.fuelFlowLph=0;state.bsfc=999;state.thermalEff=0;
      // at the redline the frame may still have burned on the way there: the cooling system sees that share (build 336)
      state.heatFuelLph=state.rpm>=engine.redline&&state.burnFrac>0&&!overrunFuelCut()?meteredFuelKgS(map)*3600/engine.fuelDensity*state.burnFrac:0;
      if(state.rpm<engine.redline){state.torque=Math.min(0,brakeTorqueRaw(state.rpm,map,true));state.powerKW=state.torque*state.rpm*2*Math.PI/60/1000;state.powerHP=state.powerKW/0.7457;}
      computeEmissions();   // zeros the analyser (fuelCut)
      return;
    }
    // Imprecise metering (carbs / mechanical injection) wastes fuel; the cycle's thirst factor
    // (typeBsfc) captures combustion/scavenging losses — a 2-stroke short-circuits fresh charge
    // out the exhaust (>1, thirsty). A diesel is 1: its torque is computed from this same fuel.
    const regenMult=(engine.partFilter&&state.pfRegen)?(1+PF_REGEN_FUEL_PENALTY):1;
    const meteredFuel=meteredFuelKgS(map)*regenMult;
    state.fuelFlowLph=(meteredFuel*3600)/engine.fuelDensity;
    state.heatFuelLph=state.fuelFlowLph*(state.burnFrac!=null?state.burnFrac:1);   // what was burned, on the limiter too (build 235)
    const fuelPower=meteredFuel*engine.fuelLHV*1e6/1000;
    state.thermalEff=fuelPower>0.1?clamp((state.powerKW/fuelPower)*100,0,46):0;
    state.bsfc=state.powerKW>0.5?(meteredFuel*3600*1000)/state.powerKW:999;
    computeEmissions();
  });
}
function getDynoData(){
  if(isElectric())return motorDynoData();
  const key=[buildRev,engine.afrMode==='auto'?'auto':state.afr.toFixed(1),state.iat,Math.round(state.coolant),Math.round(state.oil),state.turboBlown?1:0,engine.partFilter?(state.pfSootG||0).toFixed(1):0].join('|');
  if(dynoCache&&dynoCacheKey===key)return dynoCache;
  const pts=[],rMax=engine.redline,step=Math.max(50,Math.round((rMax-1000)/70/50)*50);
  for(let rpm=1000;rpm<=rMax;rpm+=step)pts.push(calcAtRpm(rpm));
  dynoCache=pts;dynoCacheKey=key;return pts;
}

