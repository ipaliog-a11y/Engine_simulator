// ================================================================================================
// PHYSICS CORE — GAS DYNAMICS
// ------------------------------------------------------------------------------------------------
// Third v1.0 conversion, and the one that retires the most fitted numbers at once:
//   CAM.peakShift   asserted where the powerband sat        -> falls out of intake runner length
//   CAM.scav        asserted top-end bonus per cam          -> falls out of overlap x header timing
//   EXHAUST.topGain asserted top-end bonus per exhaust      -> the SAME effect as camScav; both go
//   EXHAUST.lowLoss asserted low-end penalty per exhaust    -> falls out of back-pressure + reversion
//   CAM.lowLoss     asserted low-end penalty per cam        -> same
// topGain and scav had to go together. They were two knobs describing one physical event: the
// rarefaction that comes back up the primary from the collector and, if both valves happen to be
// open when it arrives, pulls residuals out and fresh charge in. Deriving either alone would have
// left the other double-counting it.
//
// Two different mechanisms, because they really are different:
//
// INTAKE is a HELMHOLTZ resonator during the induction event — the runner is the neck, the cylinder
// is the volume. This is the textbook treatment of intake tuning and the one with published
// experimental backing (Engelman; Ohata & Ishida), and it is NOT the same as a standing wave in a
// pipe. The resonator completes n_H = f_H·theta/(6N) cycles while the valve is open, and filling
// peaks when that lands on a whole number, because the resonator is then handing back a pressure
// peak exactly as the valve shuts.
//
// EXHAUST is a reflection comb. The blowdown pulse leaves at EVO, reflects off the collector as a
// rarefaction (an area expansion inverts it), and comes back. Useful arrival is during overlap,
// (theta_ex/2 + 90) crank degrees later. A 500 mm primary at 8000 rpm has a round trip of only 72
// crank degrees against that 232 degree window, so the wave necessarily bounces about three times
// on the way — k = 3 is the normal tuning order for a real header, and solving the relation for
// length at k = 3 gives the 450-550 mm primaries people actually build.
//
// Neither wave is a free bonus. Both swing BOTH WAYS: -cos(pi·n) is +1 at the tuned orders and -1
// between them, so a badly matched pipe costs VE, which is the real reason an over-sized header
// guts the bottom end.
// CP_EXH is the mean specific heat of the exhaust over the rise it is used for, 300 K to ~1100 K.
// Checked against composition (build 101): stoichiometric petrol products are N2 72%, CO2 20%, H2O 8% by
// mass, with mean cp over that range ~1.08, ~1.13 and ~2.08 kJ/kgK, which gives ~1.16. Lean, it tends to
// air's ~1.08. 1150 stands.
const GAMMA_AIR=1.4, CP_EXH=1150;
const sonic=T=>20.05*Math.sqrt(Math.max(120,T));         // sqrt(gamma·R·T), m/s
// Pressure at the valve is not VE. Trapped mass follows DENSITY, and a charge that arrives rammed
// has been slightly heated by the ramming, so the conversion is isentropic. This is why a +35%
// pressure spike is not a +35% VE.
const densFromP=dp=>Math.pow(Math.max(0.05,1+dp),1/GAMMA_AIR)-1;
// Exhaust gas temperature, derived from the energy balance instead of assumed. Whatever the fuel
// released that the cycle did not turn into work or hand to the coolant goes out of the port, so
// EGT responds to mixture, compression and load the way it really does — rich runs cool, lean runs
// hot, and a high-compression engine sends less heat down the pipe because it extracted more work.
// rpm and lambda are optional. Without rpm there is no late-burn heat (see burnPhasing); without
// lambda the mixture is the one a calibrated engine runs at this load.
function exhaustGasT(load,rpm,lambda,retard){
  const e=engine;
  // Mixture at this load, not the live slider: full load runs rich for power and exhaust-temperature
  // control (lambda ~0.88), light load sits at stoich. A diesel is quality-governed and always lean,
  // which is exactly why diesel EGT is so much lower than petrol.
  const lam=lambda>0?lambda:e.ci?SMOKE_LAMBDA_CI+(2.25-SMOKE_LAMBDA_CI)*(1-clamp(load,0,1)):1-0.12*clamp(load,0,1);
  // Heat is released only by fuel that finds oxygen. Rich of stoichiometric the air runs out first,
  // and the excess leaves as CO and H2 — chemical energy, not heat — so the release is capped at the
  // stoichiometric amount. Without the cap a richer mixture came out HOTTER, the opposite of why a
  // turbo petrol ECU enriches under boost; it went unseen while this function was only ever called
  // at one assumed mixture per load.
  // Per kg of air: the gas heated is the air AND all the fuel supplied (it was the air alone until build 101, and the
  // fuel burned only until build 384), and the excess fuel's evaporation comes out of it (the burned share's is inside
  // the LHV, a liquid fuel's). That is how a rich mixture cools the exhaust beyond the cap (Heywood, Internal
  // Combustion Engine Fundamentals, ch. 4 on rich products and ch. 14 on exhaust temperature); the rest of the cooling
  // is the extra work rich (grossEtaReleased). The products are taken at CP_EXH (PROBABLE: rich products carry more H2O
  // and H2, whose cp is higher, so this errs warm).
  const st=e.stoichAFR||14.7, afr=Math.max(6,st*Math.max(1,lam)), heat=(e.fuelLHV||44)*1e6*exhaustHeatFrac(rpm,lam,retard)*clamp(load,0.35,1.1);
  // Active nitrous carries 36.4% O2 vs 23.2% in air (less inert N2 diluent) plus exothermic N2O
  // decomposition (-1.86 MJ/kg), raising EGT ~35 K per bar of nitrous IMEP (wet-kit measurements).
  const n2oDT=typeof nitrousImep==='function'?nitrousImep()*35:0;
  if(!(lam<1))return 300+heat/((afr+1)*CP_EXH)+n2oDT;
  const supplied=1/(st*Math.max(0.5,lam)), excess=supplied-1/st;   // kg of fuel per kg of air, and the part not burned
  return 300+(heat/st-(e.fuelHfg||350)*1e3*excess)/((1+supplied)*CP_EXH)+n2oDT;
}
// Share of the fuel's heat (the heat RELEASED: rich of stoich it is capped, see exhaustGasT) that
// leaves through the exhaust port, at the mixture lam.
//
// For a poppet-valve engine this is the energy balance, closed (build 101):
//     exhaust = 1 - gross indicated work - heat to the cylinder walls - heat to the exhaust port
// with each term the model's own: the work from the same efficiency the torque uses (grossEtaReleased),
// the wall heat from Woschni over a traced cycle (wallTrace, tabulated by rpm), and the port from Caton
// & Heywood's exhaust-port correlation (portLossShare). It replaces "roughly a third" (0.40 - 0.24 eta,
// on a brake efficiency of 0.36 x crFactor), two hand-set rules that were checked against measured EGT
// while the wall split did not conserve energy (build 98).
//
// Ported engines keep the old rule for now: a rotary's and a two-stroke's work still rests on a fitted
// type factor, so a balance against it would only move the fit into the exhaust.
// retard (build 307): degrees of spark behind best-torque spark. The work the late burn does not do
// (sparkPhaseFactor, the torque path's own) leaves through the port, so the gross work is charged at
// that phasing. The wall share is left at best-torque phasing: a later burn runs cooler and loses less
// to the walls, so the exhaust gains at least this much (Heywood, Internal Combustion Engine
// Fundamentals, on spark timing: exhaust temperature rises as the spark is retarded).
function exhaustHeatFrac(rpm,lam,retard){
  const e=engine;
  if(e.ports||!e.wallTab){
    const eta=clamp(0.36*(e.crFactor||1),0.20,0.46);
    let f=clamp(0.40-0.24*eta,0.24,0.36);
    if(rpm>0)f+=eta*(1-burnPhasing(rpm));
    if(e.rotaryLost)f+=eta*e.rotaryLost;   // a rotary's slow burn: see rotaryLostWork
    return f;
  }
  const n=rpm>0?rpm:e.wallRefRpm, l=lam>0?lam:(e.ci?SMOKE_LAMBDA_CI:1);
  const ph=!e.ci&&retard>0?sparkPhaseFactor(retard):1;
  const f0=1-grossEtaReleased(n,l)*ph-wallShareAt(n)-(e.ci?COMB_INEFF_CI:COMB_INEFF_SI);
  return clamp(f0-portLossShare(n,l,f0),0.05,0.80);
}
// Gross indicated work per unit of heat released, at speed n and mixture lam: what the torque path
// uses. Spark: 0.8 x fuel-air (sparkGrossImep) with its mixture curve, which is work per unit of AIR,
// so lean it is divided back by the fuel's share (x lam); rich the release is capped and it stands.
// Diesel: dieselGrossImep's efficiency, which is already per unit of fuel burned.
function grossEtaReleased(n,lam){
  const e=engine;
  if(e.ci)return ETA_GROSS_CI*otto(e.compression)/otto(CR_REF_CI)*faEta(1/lam)/faEta(1/LAMBDA_REF_CI)*burnPhasing(n)*wallImepFactor(n);
  return REAL_TO_FUELAIR*(1-Math.pow(Math.max(1.5,e.compression),1-GAMMA_FA))*(e.typeImep||1)*wallImepFactor(n)
        *sparkMixture(lam)*Math.max(1,lam);
}
// Heat to the cylinder walls at full load, as a share of the heat released, from the traced cycle.
function wallShareAt(rpm){
  const t=engine.wallTab;
  if(!t)return 0;
  const f=clamp(rpm/100,3,t.length-1.001),i=Math.floor(f);
  return t[i]+(t[i+1]-t[i])*(f-i);
}
// Heat to the exhaust port, as a share of the heat released. Caton & Heywood (Int. J. Heat Mass
// Transfer 24, 1981) measured it on a running engine and fitted Nu = 0.0483 Re^0.783, with Re on the
// mean flow while the valve is open. Port size from the head's own valves: exhaust valve heads 0.83 of
// the intake (the usual design ratio, Heywood ch. 5; a designed head's own since build 286), the port bore its throat (THROAT_RATIO), and the
// port one bore long, valve seat to manifold face. The gas is at the temperature the balance before
// this term gives it; properties are air's (Sutherland viscosity, Pr 0.7), which the products are close
// to at these temperatures.
const EV_RATIO=0.83;
function portLossShare(n,lam,f0){
  const e=engine;
  if(!e.ivDia_mm)return 0;
  const nEx=Math.max(1,(e.valves||4)-e.ivCount), D=(e.evOwn?(e.throatRatio||THROAT_RATIO)*e.evDia_mm:(e.throatRatio||THROAT_RATIO)*EV_RATIO*e.ivDia_mm)/1000, L=e.bore_mm/1000;
  const st=e.stoichAFR||14.7, afr=st*Math.max(1,lam);
  const rho=(1+(e.intake==='na'?0:(e.boost_bar||0)))*1e5/(287*313);
  const air=rho*(e.dispCyl_L/1000)*refFill(n)*n/60*(e.chargesPerRev||0.5);   // kg/s per cylinder
  const open=clamp((e.camDur||240)/720,0.2,1), mdot=air*(1+1/afr)/open/nEx;         // per port, while open
  const Tg=300+(e.fuelLHV||44)*1e6*f0/((afr+1)*CP_EXH);
  const mu=1.716e-5*Math.pow(Tg/273,1.5)*(273+111)/(Tg+111), k=mu*CP_EXH/0.7;
  const Re=mdot/(Math.PI/4*D*D)*D/mu, h=0.0483*Math.pow(Re,0.783)*k/D;
  const q=h*Math.PI*D*L*nEx*(Tg-T_WALL)*open;                                       // W per cylinder
  return q/Math.max(1e-6,air/afr*(e.fuelLHV||44)*1e6);
}
// The gas at the turbine inlet (build 384): the port's gas cooled along the manifold runner to the turbine flange,
// T = T_w + (T_port - T_w) exp(-h A / (m cp)), with h from the same Caton & Heywood correlation as the port (a runner is
// the port's flow carried on; PROBABLE), the runner the port's bore and MANIFOLD_L long, its flow the port's while the
// valve is open (portLossShare), at this manifold pressure. MANIFOLD_L 0.30 m: port face to turbine flange on a
// production turbo manifold, 0.2-0.4 m (PROBABLE). MANIFOLD_TW: an uninsulated cast manifold's wall at full load, glowing
// dull red, ~700 C (PROBABLE). The ECU's turbine limit reads this (egtEnrichLambda).
const MANIFOLD_L=0.30, MANIFOLD_TW=700+273.15;
function turbineInletT(rpm,map,lam,Tp){
  const e=engine;
  if(!e.ivDia_mm||!(Tp>MANIFOLD_TW))return Tp;
  const nEx=Math.max(1,(e.valves||4)-e.ivCount), D=(e.evOwn?(e.throatRatio||THROAT_RATIO)*e.evDia_mm:(e.throatRatio||THROAT_RATIO)*EV_RATIO*e.ivDia_mm)/1000;
  const afr=(e.stoichAFR||14.7)*lam, rho=Math.max(0.3,map)*1e5/(287*313);
  const air=rho*(e.dispCyl_L/1000)*refFill(rpm)*rpm/60*(e.chargesPerRev||0.5);
  const open=clamp((e.camDur||240)/720,0.2,1), mdot=air*(1+1/afr)/open/nEx;
  const mu=1.716e-5*Math.pow(Tp/273,1.5)*(273+111)/(Tp+111), k=mu*CP_EXH/0.7;
  const Re=mdot/(Math.PI/4*D*D)*D/mu, h=0.0483*Math.pow(Re,0.783)*k/D;
  return MANIFOLD_TW+(Tp-MANIFOLD_TW)*Math.exp(-h*Math.PI*D*MANIFOLD_L/(mdot*CP_EXH));
}
// Share of the fuel's heat the walls take at this speed BEYOND what they take at the anchor speed
// (wallRefRpm): positive below it (a slow cycle gives the walls longer), negative above.
function wallHeatExtra(rpm){
  return engine.wallTab?wallShareAt(rpm)-engine.wallRefShare:0;
}
// What that heat costs the work depends on WHEN in the cycle the walls take it. A joule lost at crank
// angle theta, had it stayed in the gas, would have been expanded from V(theta) to exhaust-valve
// opening and earned 1 - (V/V_EVO)^(gamma-1) of itself as work; a joule lost after EVO, in blowdown or
// on the exhaust stroke, earns nothing and would only have left in the exhaust. So the work's share
// of the extra wall heat is the flux-weighted average of that, kappa (wallWorkShare), and
//     W = W_ref - kappa dQ_wall   ->   gross IMEP factor 1 - kappa dQ_wall / (eta_i Q_fuel)
// with the exhaust taking the other 1 - kappa (exhaustHeatFrac). Energy is conserved by construction.
// Normalised where each engine type's efficiency anchor was measured, so the anchor still holds there:
// a spark engine's 0.8 x fuel-air at the reference engines' rated speed (WALL_BSP_REF), a diesel's
// ETA_GROSS_CI at 2000 rpm on a passenger-car DI diesel (BURN_REF_RPM). Since build 101 the wall share at
// each speed is Woschni's own, traced (wallTrace), not a (B Sp)^-0.2 scaling about a reference.
// Cooled EGR (build 204) takes egrWall (negative) off the share at its full rate, in proportion at a lower one.
const wallImepFactor=(rpm,egr=0)=>engine.wallK>0&&engine.wallTab?1-engine.wallK*(wallHeatExtra(rpm)+(engine.egrMax>0?egr/engine.egrMax*engine.egrWall:0))/engine.wallEtaI:1;
const WALL_BSP_REF=1234;   // mm.m/s: bore x piston speed at rated power of the reference spark engines
// kappa, from one full-load cycle at the anchor speed: intake BDC -> compression -> Wiebe heat release
// (this model's own burn: SI_BURN_DEG / SI_CA50, or the diesel's fixed-time burn from SOC_CI) ->
// expansion -> EVO, then blowdown to exhaust pressure by BDC and the exhaust stroke at that state. The
// trace is the first law with ideal gas (gamma 1.3, the value wiebePhasingEff uses); the flux at each
// angle is Woschni's h (B^-0.2 p^0.8 T^-0.55 w^0.8, w = C1 Sp + C2 Vd T1/(p1 V1) (p - p_motored); C1 2.28
// closed, 6.18 gas exchange; C2 3.24e-3 burning and expanding, 0 compressing) times (T - T_wall) times
// the wall the gas touches (head and crown plus the liner above the piston). Woschni's constants and
// the 450 K wall are his published values; only the SHAPE of the flux matters here, so his 3.26 cancels.
function wallTrace(e,rpm,map,egr=0){
  const g=1.30,R=287,cv=R/(g-1),cr=e.compression,B=e.bore_mm/1000,S=e.stroke_mm/1000,Sp=2*S*rpm/60;
  // egr: the share of the charge that is cooled exhaust (build 204), at the intake's temperature: the same fuel in more gas
  const lam=e.ci?LAMBDA_REF_CI:0.9, q=(1-egr)*(e.fuelLHV||43)*1e6/(Math.max(1,lam)*(e.stoichAFR||14.7));   // J per kg of charge, released
  const burn=e.ci?6*rpm*BURN_T_CI:siBurnDeg(e), soc=e.ci?SOC_CI:SI_CA50-wiebeX50()*burn;
  const evo=360-e.camLSA-e.camDur/2, Vt=th=>pistonVol(th,cr), Vevo=Vt(evo);
  const T1=330,p1=map*1e5,v1=R*T1/p1, Vd=Math.PI/4*B*B*S, hc=S/(cr-1), V1=Vd*cr/(cr-1), m=p1*V1/(R*T1);
  const xb=th=>th<=soc?0:1-Math.exp(-WIEBE_A*Math.pow(Math.min(1,(th-soc)/burn),WIEBE_M+1));
  // The wall the gas touches: the head, the piston crown and the liner above the piston. Neither end is a
  // flat disc. A pent-roof head's two faces sit square to the valve stems, so each is tilted by half the
  // included valve angle (~45 deg on a 4-valve head): 1/cos(22.5) = 1.08 of the bore area. A DI diesel's
  // head is flat, but its piston carries the combustion bowl, ~0.55 bore across and ~0.17 bore deep (the
  // usual proportions), whose side wall adds pi x 0.55 x 0.17 B^2.
  const disc=Math.PI/4*B*B, head=e.ci?disc:disc/Math.cos(SI_ROOF_DEG*Math.PI/180);
  const crown=e.ci?disc+Math.PI*0.55*0.17*B*B:disc;
  const area=V=>head+crown+Math.PI*B*hc*V;
  // Woschni's coefficient in W/m2K, with B in m, p in kPa, T in K, w in m/s: his published 3.26.
  const hW=(p,T,w)=>WOSCHNI_C*Math.pow(B,-0.2)*Math.pow(Math.max(1e-3,p/1000),0.8)*Math.pow(Math.max(1,T),-0.55)*Math.pow(Math.max(1e-3,w),0.8);
  const d=0.5, dt=d/(6*Math.max(300,rpm));               // seconds per step
  let T=T1,num=0,den=0,pE=0,TE=0,pMax=p1;
  for(let th=-180;th<evo;th+=d){                       // closed: compression, burn, expansion
    const V0=Vt(th),Vn=Vt(th+d),v0=v1*V0/cr,dv=v1*(Vn-V0)/cr;
    const p=Math.max(1,R*T/v0), pm=p1*Math.pow(cr/V0,g), burning=th>=soc;
    if(p>pMax)pMax=p;
    const w=Math.max(0.1,2.28*Sp+(burning?3.24e-3*Vd*T1/(p1*V1)*(p-pm):0));
    const Q=hW(p,T,w)*area(V0)*(T-T_WALL)*dt;           // J lost this step
    num+=Q*(1-Math.pow(V0/Vevo,g-1));den+=Q;
    T=Math.max(50,T+(q*(xb(th+d)-xb(th))-p*dv-Q/m)/cv);
    pE=Math.max(1,R*T/(v1*Vn/cr));TE=T;
  }
  const pX=Math.max(1.05e5,p1), TX=TE*Math.pow(pX/pE,(g-1)/g);
  for(let th=evo;th<360;th+=d){                        // blowdown to BDC, then the exhaust stroke
    const s=th<180?(th-evo)/Math.max(1,180-evo):1;
    const p=Math.max(1,pE+(pX-pE)*s), T=Math.max(50,TE+(TX-TE)*s);
    den+=hW(p,T,6.18*Sp)*area(Vt(th))*(T-T_WALL)*dt;
  }
  return {k:den>0?num/den:0, share:den/(m*q), Tres:TX, pMax:pMax/1e5, pE, TE};
}
const WOSCHNI_C=3.26, T_WALL=450, SI_ROOF_DEG=22.5;
// Cylinder wall temperature coupled to coolant (Heywood §12.4: gas-side liner/head sits ~90 K above
// coolant at full load, anchored at 450 K when coolant = 90 °C so stock builds at 90 °C stay put).
const wallTempK=coolantC=>360+clamp(coolantC!=null?coolantC:90,50,140);
// Fuel that leaves unburned (HC, CO, H2), as a share of what is supplied up to stoichiometric: Heywood
// fig. 3-9 puts a spark engine at 2-5% and a diesel near 2% when not rich. Midpoints. Rich of stoich the
// release is already capped (exhaustGasT); this is what is lost even with oxygen to spare.
const COMB_INEFF_SI=0.035, COMB_INEFF_CI=0.02;
const wallWorkShare=(e,rpm,map)=>wallTrace(e,rpm,map).k;
// EGT AT AN OPERATING POINT: its speed, its manifold pressure, and the mixture actually burned.
// Every steady-state reader goes through this, and so do the tests. Until build 88 the tests called
// exhaustGasT(1.0) — no rpm, an assumed mixture — which stopped being the number the engine used as
// soon as EGT gained its rpm terms, so they validated a temperature nothing ran at.
// retard (build 307): the spark's degrees behind best-torque spark; left out, the spark the ECU runs here.
function egtAt(rpm,map,lambda,retard){
  const lam=lambda>0?lambda:curAFR(rpm,map)/engine.stoichAFR;
  return exhaustGasT(clamp(map/Math.max(0.4,engine.mapMax),0.3,1.1),rpm,lam,retard!=null?retard:sparkRetardAt(rpm,map));
}
// The full-load mixture this hardware runs at: the factory ECU map where there is one (a turbo
// petrol enriches under boost precisely to hold this temperature down), the best-power mixture
// where the metering is mechanical, and never richer than a diesel's fuel floor.
function fullLoadLambda(rpm,map){
  let lam=engine.canAutoAFR?baseFuelLambda(rpm,map):bestPowerLambda();
  return engine.ci?Math.max(lam,dieselLambdaFloor(rpm)):lam;
}
// The hottest full-load point of the design, two ways (build 101):
//   · gas: the mass average, what the turbine works on and what its vanes are heated by. Metal is heated
//     through h ~ Re^0.8, weighted hard toward the high-flow blowdown, so its temperature follows the
//     mass average closely, and a creep limit is a metal temperature (VANE_T_LIMIT).
//   · probe: what a thermocouple reads (egtProbeRatio). A bead in cross-flow has h ~ Re^0.5 and reads
//     close to the TIME average, so measured full-load EGT figures are compared against this.
function peakEgts(){
  let gas=0,probe=0;
  for(let r=Math.max(1000,engine.idleRpmEff||800);r<=engine.redline;r+=100){
    const map=wotMapAt(r), T=egtAt(r,map,fullLoadLambda(r,map));
    gas=Math.max(gas,T);probe=Math.max(probe,T*egtProbeRatio(map,T));
  }
  return {gas,probe};
}
// WHAT A THERMOCOUPLE READS, against the temperature the energy balance gives (build 101).
// The balance gives the MASS-averaged exhaust temperature, the one that carries the enthalpy, and the
// turbine works on that. A probe in a pulsing exhaust reads close to the TIME average (Caton, SAE 820050,
// 1982), and the two differ because the hottest gas passes in the shortest time. Over one firing interval:
//   · blowdown: the valve opens on cylinder gas at p_EVO, and each parcel leaves at the cylinder's
//     temperature as it expands isentropically to manifold pressure. With x = p/p_exh, T = T_e x^k and
//     mass leaves as x^(1/gamma), so its mass average is T_e (r - 1)/(gamma (r^(1/gamma) - 1)), r = p_EVO/p_exh
//     (k + 1/gamma = 1 makes the integral exact). It carries 1 - r^(-1/gamma) of the gas, in the duty phi.
//   · displacement: the piston pushes out the rest at the expanded state T_e, for the remaining 1 - phi.
// So   T_mass  = T_e ((r - 1)/gamma + 1) / r^(1/gamma)
//      T_probe = T_e (phi (r - 1)/(gamma (r^(1/gamma) - 1)) + 1 - phi)
// phi and p_EVO as pulseShape has them (the cam's blowdown angle times the cylinders sharing the probe's
// pipe; p_EVO from the trapped charge at intake density), solved here on T_e. Manifold pressure is the
// full-load one: ~1.05 bar on an NA header, and near boost on a turbo, where a wastegated turbine holds
// it. Ported engines have no blowdown to time and read the mass average.
function egtProbeRatio(map,Tm){
  const e=engine;
  if(e.ports||!(e.camDur>0)||!(Tm>300))return 1;
  const share=e.intake==='turbo'?(e.turboConfig==='sequential'?(e.cylinders||1):(e.cylinders||1)/(e.turbUnits||1))
             :(e.layout==='inline'?(e.cylinders||1):(e.cylinders||1)/2);
  const phi=clamp(Math.max(10,e.camLSA+e.camDur/2-180)*share/720,0.02,1);
  if(phi>=1)return 1;                              // pulses merge: steady flow, the averages agree
  const g=GAMMA_EXH,k=K_EXH,pInt=Math.max(0.3,map||1),pExh=Math.max(1.05,pInt);
  let Te=Tm,ratio=1;
  for(let i=0;i<4;i++){
    const pEvo=Math.max(pExh*1.0001,Math.pow(pInt*(Te/313)*Math.pow(pExh,-k),1/(1-k))), r=pEvo/pExh, a=Math.pow(r,1/g);
    const mass=((r-1)/g+1)/a, blow=(r-1)/(g*(a-1));
    Te=Tm/mass;ratio=(phi*blow+1-phi)/mass;
  }
  return ratio;
}
// ---- intake: Helmholtz ----
// Q of an intake tract measured on a flow rig is 3-6. It sets how fast the resonance dies and
// therefore how much weaker each successive order is, so no separate order weighting is needed.
const Q_INTAKE=4.0;
const IVC_WINDOW=40;      // crank degrees over which the intake valve actually seats
const helmholtzHz=(A,L,V,T)=>sonic(T)/(2*Math.PI)*Math.sqrt(A/Math.max(1e-9,L*V));
// WHERE THE TUNING PEAK SITS. Engelman's tuned-intake experiments (the source of the vEffCyl formula
// above) put the main ram peak where the Helmholtz frequency is about TWICE the engine's rotational
// frequency: f_H / (N/60) ~ 2. A later SAE study measured 2.42 on its engine, inside his range.
// This model used to put the peak where exactly one oscillation fits in the intake event instead,
// f_H / (N/60) = 360/duration — 1.64 on the stock cam, 1.27 on the race cam — which tuned every
// runner 22-57% too high in rpm. That is why a 320 mm runner rang at the redline of every preset,
// and why removing the VE bell left their power peaking on the limiter (tests/proto/README.md).
// The ratio is published experiment, not a fit to these engines, and the headline value is used.
// It sets only the PHASE; the damping and the valve-window averaging below stay on the time the
// valve is actually open, because that is genuinely what sets them.
const ENGELMAN_K=2.0;
function intakeRamGain(rpm,chargeK){
  const e=engine;
  if(!e.runnerL||!e.ivDia_mm)return 0;
  const fH=helmholtzHz(e.runnerA,e.runnerL,e.vEffCyl,chargeK);
  const nH=fH*e.camDur/(6*Math.max(500,rpm));                    // oscillations while the valve is open
  const nT=fH/(ENGELMAN_K*Math.max(500,rpm)/60);                 // tuning order: 1 = Engelman's main peak
  const u=(2*(e.stroke_mm/1000)*rpm/60)*Math.pow(e.bore_mm/e.runnerD_mm,2);   // acoustic piston relation
  const A0=GAMMA_AIR*u/sonic(chargeK);
  const amp=A0*Math.exp(-Math.PI*nH/Q_INTAKE);
  // Trapping is not decided at a point: the valve takes IVC_WINDOW crank degrees to seat, and the
  // charge is being trapped throughout. Average the resonance over that.
  const dn=nH*IVC_WINDOW/Math.max(1,e.camDur);
  return densFromP(amp*aperture(dn)*Math.cos(2*Math.PI*(nT-Math.round(nT))));
}
// ---- intake: the charge's own momentum (build 121) ----
// The air in a runner has mass, so it does not stop when the piston does. It is drawn in through the
// stroke, is still moving at BDC, and keeps flowing in while the piston rises until the cylinder's
// pressure has stopped it; only then does the rising piston push charge back out, and only for what
// is left of the closing valve's window. That is why a race cam closes late, and why its engine makes
// power high: the faster it turns, the more of the late window the column fills.
// The model had the late-IVC loss as pure crank-slider geometry (everything displaced after BDC pushed
// back out: trappedFraction), repaid only by the tuned wave (intakeRamGain). The column's momentum,
// which grows with piston speed, was missing, so a long-duration cam lost the same charge at every
// speed: an LS7 trapped 77% at 6000 rpm and peaked 900 rpm early.
// Now the intake stroke is integrated from TDC (before it the exhaust valve takes the outflow) to IVC
// as a lumped column, valve and cylinder:
//     rho L du/dt = p0 - p_cyl - (rho/2) u|u| (A_r / A_v)^2 - R u        dm/dt = rho A_r u
// the runner's air (length L, area A_r) driven by the plenum against the cylinder; the valve curtain
// A_v = Cd n pi D lift(theta) (sin^2 lift, Cd 0.6) a Borda loss; the cylinder compressed and filled
// adiabatically. R damps the column to the Q a flow rig measures on an intake tract (Q_INTAKE): the
// same lumped column and cylinder are the Helmholtz resonator, so the tuning comes out of it too.
// The fresh charge at IVC over the displaced volume at plenum density is the fill. A cam phaser is
// set, at full load, where it fills best: the ECU's wide-open-throttle calibration.
// The curtain's discharge coefficient (build 122). It was a flat 0.6 at every lift, which cannot be squared
// with the mean inlet flow coefficient this model already takes from Taylor for the same valve (inletMachZ:
// Ci = min(0.42, 1.5 L/D), on the valve head's area): with the throat limiting at full lift, 0.6 averages
// barely 0.3 over the event. Now the coefficient is the one whose average over this cam's lift event, on the
// curtain-or-throat area, IS Taylor's Ci: one published figure for the valve, used the same way twice.
function intakeCd(){
  const e=engine,D=e.ivDia_mm,ref=Math.PI/4*D*D,N=90;
  let acc=0;
  for(let k=0;k<N;k++)acc+=valveFlowArea(D,e.ivLift_mm*Math.pow(Math.sin(Math.PI*(k+0.5)/N),2),e.throatRatio)/ref;
  return inletCi(e)/Math.max(1e-6,acc/N);
}
// Build 122: the charge is HEATED as it is drawn in, by the first law in the cylinder:
//     d(m cv T) = cp T_in dm_in + cp T dm_out - p dV + h A (T_wall - T) dt
// It starts as the residual the exhaust stroke left in the clearance volume, at the temperature the cycle
// trace gives it after blowdown (wallTrace, Tres: ~1000 K at full load), and mixes with the fresh air; the
// walls it touches (head, crown, the liner above the piston) at Woschni's 450 K, his gas-exchange flux
// (C1 6.18). A warmer charge holds less mass at the same pressure, and the hot residual's volume is space the
// fresh air does not get. Until build 122 the cylinder filled adiabatically with plenum-temperature air, and a
// flat 0.95 ceiling (veAmp) with a fitted cam bonus (CAM.ampMul, +4% sport, +8% race) stood in for all of it.
// Build 482 (G1, the top-end fade): the valve's flow is compressible. The Borda term above is the incompressible
// jet, rho0 (u A_r/A_v)^2 / 2 for the pressure across the valve; a real valve passes the nozzle's flow (Heywood eq.
// C.8-C.9, §6.3.2: the relation the exhaust stroke and the overlap already use), less by the expansion factor
// Y = psi(r) / sqrt(2 (1 - r)) at the pressure ratio r across it, and choked below the critical ratio (0.528). At low
// speed r stays near 1 and Y near 1 (0.97 at r 0.9); at the S2000's 8900 rpm the cylinder falls to 0.54 of the plenum
// mid-stroke, where the incompressible jet passed ~40% more than a nozzle can. The density is the column's (rho0),
// as in the Borda term; the discharge coefficient stays Taylor's (intakeCd), a low-pressure-drop flow-bench figure.
const nozzleY=r=>{
  if(!(r<0.9999))return 1;
  const g=GAMMA_AIR,q=Math.max(r,Math.pow(2/(g+1),g/(g-1)));
  return Math.sqrt(2*g/(g-1)*(Math.pow(q,2/g)-Math.pow(q,(g+1)/g)))/Math.sqrt(2*(1-r));
};
// The runner's own air is compressible (build 482). The column above is lumped: all its mass moves as one and only
// the cylinder springs, which holds while the runner's volume A L is small beside the cylinder's V. Here A L / V is
// 1.1 (S2000) to 2.5 (Cayman GT4). A tube open at the plenum and closed by the volume V resonates where
// x tan x = A L / V, f = x c / (2 pi L) (Kinsler et al., Fundamentals of Acoustics, §10.8; Winterbone & Pearson,
// Theory of Engine Manifold Design, ch. 4), 15-28% below the lumped Helmholtz frequency at those ratios. The column
// is given the inertance whose lumped frequency is that one, L A L / (V x^2), on the length with the open entry's
// end correction, 0.6 r (Levine & Schwinger, an unflanged pipe). V is Engelman's mean induction volume (vEffCyl).
// Check: the integrated fill now peaks at f_H/(N/60) 1.92-2.10 on the presets' single runners, against Engelman's
// measured ~2 (ENGELMAN_K); the lumped column put it at 1.56-1.95, longer runners further off.
function runnerLe(A,L,V){
  L+=0.6*Math.sqrt(A/Math.PI);
  const al=A*L/Math.max(1e-9,V);let x=Math.min(Math.sqrt(al),1.5);
  for(let i=0;i<20;i++){const t=Math.tan(x);x-=(x*t-al)/(t+x/(Math.cos(x)*Math.cos(x)));}
  return L*al/(x*x);
}
function intakeFill(rpm,adv,L,Tres,Cd){
  const e=engine,dur=e.camDur,abd=ivcAbdc(dur,e.camLSA,adv);
  Cd=Cd||intakeCd();
  const thO=180+abd-dur,th1=180+abd,th0=Math.max(0,thO);
  const B=e.bore_mm/1000,Vd=Math.PI/4*B*B*e.stroke_mm/1000,vc=2/Math.max(1.5,e.compression-1);
  const V=th=>Vd*(pistonX(th,1,ROD_STROKE*2)+vc)/2;
  const R=287,cv=R/(GAMMA_AIR-1),cp=cv+R,p0=101325,T0=313,rho0=p0/(R*T0),Ar=e.runnerA;
  const dth=0.25,dt=dth*Math.PI/180/(rpm*2*Math.PI/60),Sp=2*e.stroke_mm/1000*rpm/60;
  const disc=Math.PI/4*B*B,ends=disc*(e.ci?2+4*0.55*0.17:1+1/Math.cos(SI_ROOF_DEG*Math.PI/180));
  L=runnerLe(Ar,L,e.vEffCyl);   // the runner's own air springs too (build 482)
  const cR=2*Math.PI*helmholtzHz(Ar,L,e.vEffCyl,T0)*rho0*L/Q_INTAKE, a=rho0*L/dt+cR;
  const Tr=Tres>0?Tres:T0;
  let T=Tr,m=p0*V(th0)/(R*Tr),u=0,W=0;const m0=m;
  for(let th=th0;th<th1;th+=dth){
    const Av=Cd*e.ivCount*valveFlowArea(e.ivDia_mm,e.ivLift_mm*Math.pow(Math.sin(Math.PI*(th-thO)/dur),2),e.throatRatio)*1e-6;
    const Vc=V(th),pc=Math.max(1,m*R*T/Vc),k=0.5*rho0*Math.pow(Ar/Math.max(1e-9,Av),2);
    const rhs=p0-pc+rho0*L/dt*u,b=rho0*L/dt*u;   // implicit in u: (k/Y^2) u|u| + a u = rhs
    let ke=k;   // compressible through the valve (build 482): Y from the port's pressure p0 + b - a u, re-solved
    for(let it=0;it<8;it++){
      u=rhs>=0?(-a+Math.sqrt(a*a+4*ke*rhs))/(2*ke):(a-Math.sqrt(a*a-4*ke*rhs))/(2*ke);
      const pp=Math.max(1,p0+b-a*u),Y=nozzleY(u>=0?pc/pp:pp/pc);ke=k/(Y*Y);
    }
    const dm=(u>0?rho0:m/Vc)*Ar*u*dt, dV=V(th+dth)-Vc;
    const h=WOSCHNI_C*Math.pow(B,-0.2)*Math.pow(Math.max(1e-3,pc/1000),0.8)*Math.pow(Math.max(1,T),-0.55)*Math.pow(Math.max(1e-3,6.18*Sp),0.8);
    const Q=h*(ends+4*Vc/B)*(T_WALL-T)*dt;
    const U=cv*m*T+cp*(u>0?T0:T)*dm-pc*dV+Q;
    if(th<180)W+=(p0-pc)*dV;   // the intake stroke's pumping work, below the plenum (build 476)
    m=Math.max(1e-9,m+dm);T=Math.max(50,U/(cv*m));
  }
  intakeFill.pmep=W/Vd/1e5;
  return (m-m0)/(rho0*Vd);
}
// ---- the gas exchange's own pumping work through the valves (build 476, G1: the top-end fade) ----
// Pumping MEP is the intake and exhaust strokes' work, TDC to BDC and back (Heywood §5.4: gross IMEP is compression
// and expansion only). This model charged the throttle's vacuum and the mean back-pressure of the pipes and the turbine
// (pumpingMEP), but not the valves: the cylinder sits above the manifold while the piston pushes the gas out through
// the exhaust valve, and below the plenum while it draws the charge in. Both grow with the square of the gas speed
// through the valve, so with rpm, and that is what turns a real engine's power over short of its limiter (Heywood
// §13.3, fig. 13-11: pumping MEP at wide-open throttle rising with speed). Without them 32 real engines in test60 were
// still climbing at the limiter.
// The exhaust: a filling-and-emptying model of the cylinder (Heywood §14.2.2) from exhaust-valve opening to TDC. The gas
// starts at the cycle trace's state at EVO (wallTrace, full load), expands isentropically as it leaves (gamma 1.3, as
// the trace) through the exhaust valves' curtain-or-throat area, sin² lift over the cam's duration, as compressible
// flow through a nozzle (Heywood eq. C.8-C.9, choked below the critical ratio) into a manifold at 1 atm. Its work against
// the manifold from BDC to TDC is the loss. Exhaust lift is not carried per engine, so it has the intake's L/D; the
// discharge coefficient is the intake's (intakeCd, Taylor's Ci): Heywood §6.3.2 gives exhaust-valve coefficients close
// to the inlet's over the lifts that matter. The intake: the work below the plenum on the integrated intake stroke
// (intakeFill, above), TDC to BDC. Both tabulated per engine at 1 atm; pumpingMEP scales each by its own gas density
// (exhaust pressure, manifold pressure).
// The exhaust's work depends on the load as well (build 479): the gas at EVO is the trace of the charge actually
// trapped, so at part throttle it blows down from a lower pressure and less is left to push out (MX-5 NA at 5000 rpm:
// 0.12 bar at 0.3 bar manifold, 0.44 at full load). Build 476 took the full-load trace at every load, which charged a
// lap's part-throttle running 2.5-4x the exhaust work. Every pressure in the trace scales together (ideal gas; nozzle
// flow and trapped mass both in proportion to pressure), so at manifold pressure map and exhaust pressure pEx the work
// is pEx times the 1-atm trace's at map/pEx: tabulated over that ratio (EX_X) at each speed. Not in it: a diesel's
// part load is less fuel at the same manifold pressure, which the trace (full fuel) does not lower.
const EX_X=[0.2,0.4,0.6,0.8,1,1.5,2,3,4];
function exhaustStrokeMEP(e,rpm,x=1,prof=null){
  const g=1.30,R=287,cv=R/(g-1),cp=cv+R,px=101325,tr=wallTrace(e,rpm,x);
  const B=e.bore_mm/1000,Vd=Math.PI/4*B*B*e.stroke_mm/1000,vc=2/Math.max(1.5,e.compression-1);
  const V=th=>Vd*(pistonX(th,1,ROD_STROKE*2)+vc)/2;
  const dur=e.camDur,evo=360-e.camLSA-dur/2,nEx=Math.max(1,(e.valves||4)-e.ivCount);
  const D=e.evDia_mm,lift=e.ivLift_mm*D/e.ivDia_mm,Cd=e.intakeCd||intakeCd();
  const crit=Math.pow(2/(g+1),g/(g-1)),dth=0.25,dt=dth*Math.PI/180/(rpm*2*Math.PI/60);
  let Vc=V(evo),p=tr.pE,T=tr.TE,m=p*Vc/(R*T),W=0;
  for(let th=evo;th<360;th+=dth){
    const A=Cd*nEx*valveFlowArea(D,lift*Math.pow(Math.sin(Math.PI*(th-evo)/dur),2),e.throatRatio)*1e-6;
    const r=Math.max(px/p,crit);
    const mdot=p>px?A*p/Math.sqrt(R*T)*Math.sqrt(2*g/(g-1)*(Math.pow(r,2/g)-Math.pow(r,(g+1)/g))):0;
    const Vn=V(th+dth),dV=Vn-Vc,dm=Math.min(mdot*dt,0.5*m);
    if(prof)prof.push(dm);
    if(th>=180)W+=(p-px)*dV;
    const U=cv*m*T-cp*T*dm-p*dV;
    m-=dm;T=Math.max(300,U/(cv*m));Vc=Vn;p=m*R*T/Vc;
  }
  return -W/Vd/1e5;
}
// Charged whole: the 0.8 x fuel-air efficiency (REAL_TO_FUELAIR) is Heywood's on GROSS indicated work, compression
// and expansion only (§5.8, and Problem 5.20: "gross indicated values ... 0.8 times the fuel-air cycle values"), so no
// part of this is in it. It replaces the catalyst's fitted VE ramp (catRampTop), which stood in for it (build 322).
// Check: with the friction, mechanical efficiency at rated speed comes out ~77% (MX-5 NA 6500, EK9 8200), against
// Heywood's "decreasing to 75 percent at maximum rated speed" (§2.5).
const valvePumpTab=(tb,rpm,k)=>{
  if(rpm<=tb[0].rpm)return tb[0][k];
  for(let i=1;i<tb.length;i++)if(rpm<=tb[i].rpm){const a=tb[i-1],b=tb[i];return a[k]+(b[k]-a[k])*(rpm-a.rpm)/(b.rpm-a.rpm);}
  return tb[tb.length-1][k];
};
// The valves' pumping MEP (bar) at this speed: the exhaust's at exhaust pressure pEx, the intake's at manifold pressure.
function valvePumpMEP(rpm,map,pEx){
  const tb=engine.fillTable;if(!tb||!(tb[0].ex>=0))return 0;
  const pe=Math.max(0,pEx),ex=t=>exAtX(t.exX,map/Math.max(1e-3,pe));
  let exR;
  if(rpm<=tb[0].rpm)exR=ex(tb[0]);else if(rpm>=tb[tb.length-1].rpm)exR=ex(tb[tb.length-1]);
  else for(let i=1;i<tb.length;i++)if(rpm<=tb[i].rpm){const a=tb[i-1],b=tb[i];exR=ex(a)+(ex(b)-ex(a))*(rpm-a.rpm)/(b.rpm-a.rpm);break;}
  return exR*pe+valvePumpTab(tb,rpm,'pin')*Math.max(0,map);
}
// The 1-atm exhaust trace's work at the pressure ratio x, linear between the tabulated ratios (clamped at the ends).
function exAtX(row,x){
  const n=Math.min(row.length,EX_X.length);if(x<=EX_X[0])return row[0];
  for(let i=1;i<n;i++)if(x<=EX_X[i])return row[i-1]+(row[i]-row[i-1])*(x-EX_X[i-1])/(EX_X[i]-EX_X[i-1]);
  return row[n-1];
}
// The exhaust's pulsation (build 480). A pipe's turbulent losses go with the square of the gas speed, so over a cycle
// they are charged on the mean of u^2, not on the square of the mean flow: Phi = <u^2>/<u>^2 times the steady loss
// (quasi-steady pulsating flow: Benson, The Thermodynamics and Gas Dynamics of Internal Combustion Engines, vol. 1,
// ch. 7; Winterbone & Pearson, Theory of Engine Manifold Design, ch. 2). The flow is each cylinder's own, from the
// exhaust trace above (EVO to TDC at full load, mass per step, the gas's density taken as constant over the pulse).
// A primary carries one cylinder; a system pipe the cylinders that feed it (cylinders / pipes), fired evenly over the
// cycle (720 degrees, or 360 for a two-stroke) - a cross-plane V8's bank fires unevenly, which this leaves out.
function exhaustPulsation(e,rpm){
  const prof=[];exhaustStrokeMEP(e,rpm,1,prof);
  const dth=0.25,cyc=Math.round((e.chargesPerRev>0.75?360:720)/dth);
  const k=Math.max(1,Math.round(e.cylinders/(e.sysPipes||1)));
  const one=new Float64Array(cyc),sum=new Float64Array(cyc);
  for(let i=0;i<prof.length&&i<cyc;i++)one[i]=prof[i];
  for(let c=0;c<k;c++){const off=Math.round(c*cyc/k);for(let i=0;i<cyc;i++)sum[(i+off)%cyc]+=one[i];}
  const phi=a=>{let m=0,q=0;for(const v of a){m+=v;q+=v*v;}return m>0?q*a.length/(m*m):1;};
  // The flow's shape across the valve overlap (OV_N points, symmetric about TDC = 360 in the trace's frame, which
  // starts at EVO): u/<u> and u^2/<u^2> for the system pipe, u^2/<u^2> for this cylinder's own primary (build 481).
  const mean=a=>{let m=0;for(const v of a)m+=v;return m/a.length;},msq=a=>{let q=0;for(const v of a)q+=v*v;return q/a.length;};
  const mS=mean(sum),qS=msq(sum),qP=msq(one),ov=Math.max(0,e.overlap||0),evo=360-e.camLSA-e.camDur/2;
  const s1=[],s2=[],p2=[];
  for(let j=0;j<OV_N;j++){
    const th=360-ov/2+(j+0.5)/OV_N*ov,i=((Math.round((th-evo)/dth)%cyc)+cyc)%cyc;
    s1.push(mS>0?sum[i]/mS:1);s2.push(qS>0?sum[i]*sum[i]/qS:1);p2.push(qP>0?one[i]*one[i]/qP:1);
  }
  return {phiP:phi(one),phiS:phi(sum),ovS1:s1,ovS2:s2,ovP2:p2};
}
const OV_N=24;
// Tabulated per engine: the best of the cam phaser's range and of a variable runner's two lengths.
function buildFillTable(){
  const e=engine;e.fillTable=null;
  if(!e.ivDia_mm||!e.runnerL||!(e.runnerA>0))return;
  const Cd=intakeCd();e.intakeCd=Cd;
  const tb=[],lo=800,hi=e.redline+500,lens=e.runnerVariable?[e.runnerL,e.runnerLShort]:[e.runnerL];
  for(let r=lo;r<=hi;r+=250){
    let f=0,best=0,bestL=lens[0],pin=0;
    const Tres=wallTrace(e,r,1).Tres;
    const auth=e.vvt?(camSpec(e).vvtMax??VVT_AUTHORITY):0;   // an Atkinson cam's phaser is shorter (build 188)
    for(const L of lens)for(let adv=0;adv<=auth;adv+=5){
      const x=intakeFill(r,adv,L,Tres,Cd);if(x>f){f=x;best=adv;bestL=L;pin=intakeFill.pmep;}
    }
    const exX=[];for(const x of EX_X)if(x<=(e.intake==='na'?1.5:EX_X[EX_X.length-1]))exX.push(Math.max(0,exhaustStrokeMEP(e,r,x)));   // NA: map/pEx stays near 1
    const pu=exhaustPulsation(e,r);
    tb.push({rpm:r,f,adv:best,L:bestL,pin,ex:exX[EX_X.indexOf(1)],exX,phiP:pu.phiP,phiS:pu.phiS,ovS1:pu.ovS1,ovS2:pu.ovS2,ovP2:pu.ovP2});
  }
  e.fillTable=tb;
  let s=0,k=0;for(const t of tb)if(t.rpm>=1000&&t.rpm<=e.redline){s+=t.f;k++;}
  e.fillMean=k?s/k:0;
}
// The filling the airflow estimates use (the exhaust port's flow, a blowdown's mass, the compressor's demand): the
// engine's own integrated intake stroke at that speed, or its mean over the rev range where no speed is in scope
// (build 260). Until then a flat 0.95 times a cam grade's bonus (CAM.ampMul) stood here. A ported engine, with no
// integrated stroke yet, keeps that reference.
function refFill(rpm){
  const e=engine;if(!e.fillTable)return e.veAmp||0.95;
  return rpm>0?fillAt(rpm):e.fillMean;
}
// The intake phaser's advance at this rpm, as the fill table chose it (0 without VVT: the table never advances)
function camAdvAt(rpm){
  const tb=engine.fillTable;if(!tb||!engine.vvt)return 0;
  if(rpm<=tb[0].rpm)return tb[0].adv;
  for(let i=1;i<tb.length;i++)if(rpm<=tb[i].rpm){const a=tb[i-1],b=tb[i];return a.adv+(b.adv-a.adv)*(rpm-a.rpm)/(b.rpm-a.rpm);}
  return tb[tb.length-1].adv;
}
// Where the intake valve closes at full load, crank degrees after BDC: the phase the table chose (build 134).
function ivcAt(rpm){
  const e=engine;if(!e.fillTable)return null;
  return ivcAbdc(e.camDur,e.camLSA,camAdvAt(rpm));
}
function fillAt(rpm){
  const tb=engine.fillTable;if(!tb)return 1;
  if(rpm<=tb[0].rpm)return tb[0].f;
  for(let i=1;i<tb.length;i++)if(rpm<=tb[i].rpm){const a=tb[i-1],b=tb[i];return a.f+(b.f-a.f)*(rpm-a.rpm)/(b.rpm-a.rpm);}
  return tb[tb.length-1].f;
}
// Both waves were being sampled at a single INSTANT, and neither valve event is an instant. The
// pressure the cylinder actually sees is the wave averaged over the window the valve is open for,
// and averaging a cosine over a window of width dn multiplies it by sinc(pi·dn/2). This damps fast
// oscillations far more than slow ones, which is the correct behaviour and needs no new constant:
// it comes from the same crank angles the rest of the model already uses. It is also why wave
// effects fade at low rpm — a fixed crank window is a longer wave window when the engine is slow.
// Leaving it out let the ram and scavenge troughs coincide at 6000 rpm on the ITB screamer and dig
// a 15% hole in the VE curve, and pinned VE against its 1.2 clamp from 7500 rpm up.
const aperture=dn=>{
  const x=Math.PI*Math.abs(dn)/2;
  return x<1e-6?1:Math.sin(x)/x;
};
// ---- exhaust: reflection comb, then what the suction actually drags through ----
// Amplitude lost per metre of pipe to the viscous and thermal boundary layers (Kirchhoff):
//     alpha = sqrt(omega nu / 2) (1 + (gamma - 1)/sqrt(Pr)) / (r c)
// for a pipe of radius r, the gas at T (nu from Sutherland's viscosity, Pr 0.7, gamma 1.35 for exhaust),
// at the frequency of one round trip of the pipe, c/2L. Build 116: this was EX_ALPHA, a flat 0.35 per
// metre, ~20x what the boundary layers take from a 48 mm primary at 1000 K, so a tuned header's
// suction pulse was gone after a couple of round trips and no header could scavenge.
function exAlpha(T,r,L){
  const c=sonic(T),mu=1.716e-5*Math.pow(T/273,1.5)*(273+111)/(T+111),nu=mu/(101325/(287*T));
  const w=Math.PI*c/Math.max(0.05,L);
  return Math.sqrt(w*nu/2)*(1+0.35/Math.sqrt(0.7))/(Math.max(0.005,r)*c);
}
const EX_ROPEN=0.88;    // amplitude reflected at an open end; the rest radiates away as noise
const OVERLAP_CD=0.6;   // discharge coefficient of a valve curtain at low lift (Heywood)
// Mean over the overlap window of the smaller of the two valves' lifts, as a share of full lift: the
// intake opening from IVO, the exhaust closing to EVC, each ~ sin^2 over its own duration.
function overlapLiftShare(ov,dur){
  if(!(ov>0)||!(dur>0))return 0;
  let acc=0;const N=24;
  for(let k=0;k<N;k++){const ph=(k+0.5)/N*ov;
    acc+=Math.min(Math.pow(Math.sin(Math.PI*ph/dur),2),Math.pow(Math.sin(Math.PI*(ov-ph)/dur),2));}
  return acc/N;
}
const overlapDeg=(dur,lsa)=>dur-2*lsa;                   // symmetric in/ex duration
function exhaustWaveP(rpm,T){
  const e=engine;
  if(!e.primL)return 0;
  const n=(e.camDur/2+90)*sonic(T)/(12*Math.max(500,rpm)*e.primL);
  const vel=(e.dispCyl_L/1000)*(T/320)*(rpm/60*(e.chargesPerRev||0.5))/(Math.PI/4*e.primD*e.primD)*3;
  const A0=GAMMA_AIR*vel/sonic(T);
  const damp=Math.exp(-exAlpha(T,e.primD/2,e.primL)*2*e.primL*n)*Math.pow(EX_ROPEN,n)
            *Math.exp(-Math.pow(Math.PI*n*e.exhSigma,2)/2);
  // A turbine housing is a RESTRICTION, not an open end, so it reflects a compression instead of a
  // rarefaction. That is why turbo engines scavenge so poorly and are built with little overlap.
  const sign=e.intake==='turbo'?+1:-1;
  // The wave acts across the whole overlap window, not at TDC alone. Over that window the phase
  // advances by dn, so the cylinder sees the average, not the peak.
  const dn=n*Math.max(0,e.overlap)/Math.max(1,e.camDur/2+90);
  return A0*damp*aperture(dn)*sign*Math.cos(Math.PI*n);
}
// The returning suction pulls charge through the small curtain the valves have open near TDC, for
// as long as the overlap lasts. Measured against the cylinder's own volume, that is a VE bonus —
// or, if a compression comes back instead, reversion pushing burnt gas the wrong way.
function scavengeGain(rpm,T){
  const e=engine;
  if(!e.overlap||e.overlap<=0)return 0;
  // The pressure driving flow across the overlap window is the difference between the intake port
  // and the exhaust port, and the exhaust port does not sit at atmosphere — it sits at atmosphere
  // plus back-pressure, with the wave on top. Leaving the steady term out was an omission, and it
  // is the one that makes a big cam undriveable down low: at 1500 rpm the wave has nothing to give,
  // so all that is left is a small adverse pressure acting through a long overlap window, pushing
  // burnt gas back up the inlet. That is reversion, it is why a race cam lopes and will not pull
  // from idle, and it scales with overlap and with 1/N exactly as the lore says it does.
  // And the intake port does not sit at atmosphere either on a boosted engine: it sits at the boost.
  // Until build 116 that side was left out, so a turbo engine at 1.3 bar of boost, its turbine holding
  // a similar pressure in the exhaust manifold, read as 1.3 bar of reverse flow across the overlap and
  // lost a quarter of its charge (an Evo IX made 242 hp of its 286).
  // Build 481: the flow is integrated across the window at the pressures of each instant, not driven by their mean
  // through a square root (steep at zero, so a mean difference crossing zero swung the charge by a few percent within
  // a few hundred rpm). At each of OV_N points the exhaust port holds the wave (its window average, as before) and
  // the back pressure of the flow passing at that instant: each part of backPressureBar scaled by its flow's shape
  // there (exhaustPulsation: the system's u^2, the filter's u, the cylinder's own u^2 in its primary; the turbine's
  // held). The gas crosses as compressible flow through an orifice (Heywood eq. C.8-C.9, §6.3.2), from whichever side
  // is higher, at that side's state (intake 313 K, gamma 1.4; exhaust at T, gamma 1.3), through the curtain both
  // valves leave open at that instant (OVERLAP_CD). With a steady difference it gives the earlier result.
  const bp=backPressureBar(rpm,T),pts=e.bpParts||{prim:0,sysT:bp,lin:0,rest:0};
  const pIn=Math.max(0.3,e.boostNow||1),pW=exhaustWaveP(rpm,T),tb=e.fillTable;
  const row=tb&&tb[0]&&tb[0].ovS1?ovRow(tb,rpm):null;
  const D=e.ivDia_mm/1000,ov=e.overlap,dur=e.camDur,dt=ov/(6*Math.max(500,rpm))/OV_N;
  const flow=(p0,pd,T0,g)=>{const r=Math.max(pd/p0,Math.pow(2/(g+1),g/(g-1)));
    return p0/Math.sqrt(287*T0)*Math.sqrt(2*g/(g-1)*Math.max(0,Math.pow(r,2/g)-Math.pow(r,(g+1)/g)));};
  let m=0;
  for(let j=0;j<OV_N;j++){
    const ph=(j+0.5)/OV_N*ov,lift=Math.min(Math.pow(Math.sin(Math.PI*ph/dur),2),Math.pow(Math.sin(Math.PI*(ov-ph)/dur),2))*0.25*e.ivDia_mm;
    const A=OVERLAP_CD*e.ivCount*Math.PI*D*(lift/1000);
    const pEx=1-pW+(row?pts.prim*row.p2[j]+pts.sysT*row.s2[j]+pts.lin*row.s1[j]:pts.prim+pts.sysT+pts.lin)+pts.rest;
    const a=pIn*101325,b=pEx*101325;
    m+=(a>=b?A*flow(a,b,313,1.4):-A*flow(b,a,Math.max(300,T),1.3))*dt;
  }
  const rhoIn=pIn*101325/(287*313);
  return clamp(m/(rhoIn*e.dispCyl_L/1000),-0.25,1/Math.max(2,e.compression-1));
}
// The overlap-window shapes (exhaustPulsation) at this speed, linear between the fill table's rows.
function ovRow(tb,rpm){
  let a=tb[0],b=tb[0],w=0;
  if(rpm>=tb[tb.length-1].rpm)a=b=tb[tb.length-1];
  else for(let i=1;i<tb.length;i++)if(rpm<=tb[i].rpm){a=tb[i-1];b=tb[i];w=(rpm-a.rpm)/(b.rpm-a.rpm);break;}
  const mix=k=>a[k].map((v,j)=>v+(b[k][j]-v)*w);
  return {s1:mix('ovS1'),s2:mix('ovS2'),p2:mix('ovP2')};
}
// 2-stroke exhaust expansion-chamber resonant stuffing wave (Blair, Design and Simulation of Two-Stroke Engines,
// SAE R-161, ch. 4): a tuned expansion chamber of effective length L_pipe (piston face to baffle-cone reflection
// plane) resonates at fundamental frequency f = c / (2 * L_pipe), returning a positive plugging wave before exhaust
// port close (typical tuned port duration TWO_STROKE_EX_DUR ~ 170 deg) to stuff escaped fresh charge back into the
// cylinder, boosting trapped delivery ratio independent of 4-stroke valve overlap. Stock cast/box exhausts (sigma >= 0.35)
// have no coherent reflection cone and return 0.
const TWO_STROKE_EX_DUR=170;
function twoStrokePipeGain(rpm,e=engine,T){
  if(!e||e.type!=='twostroke'||e.intake==='turbo'||!(e.primL>0))return 0;
  const q=clamp(1-(e.exhSigma??0.35)/0.35,0,1);
  if(q<=0)return 0;
  const c=sonic(T>0?T:exhaustGasT(1.0,rpm));
  const f=c/(2*e.primL);                                     // fundamental round-trip frequency, Hz
  const rpmTune=f*TWO_STROKE_EX_DUR/6;                       // RPM where plugging wave arrives at exhaust port close
  const ratio=rpm/Math.max(500,rpmTune);
  const bw=0.18+0.6*(e.exhSigma??0.12);                      // sharper powerband for equal/race cones, broader for sport
  return 0.28*q*Math.exp(-Math.pow((ratio-1)/bw,2))-0.08*q*Math.exp(-Math.pow((ratio-0.55)/0.20,2));
}
// Particulate filter (DPF / GPF): Darcy flow through porous wall-flow cordierite/SiC substrate
// and accumulated soot cake (Konstandopoulos et al., SAE 2000-01-1016; Majewski & Khair, SAE 2006).
// Filter volume V_pf = 1.5*Vd (DPF, CI) or 0.8*Vd (GPF, SI); 200 cpsi wall thickness w_s = 0.30 mm,
// specific filtration area alpha = 1200 m^2/m^3, clean wall permeability k_w = 2.5e-13 m^2,
// soot cake packing density rho_soot = 80 kg/m^3, soot cake permeability k_soot = 0.8e-14 m^2.
function partFilterDpPa(m3sTotal,T_K,e){
  if(!e||!e.partFilter||!(m3sTotal>0))return 0;
  const vPfM3=(e.ci?1.5:0.8)*(e.displacement_L||1.6)*1e-3;
  const mu=1.82e-5*Math.pow(Math.max(250,T_K)/293,0.7);   // exhaust dynamic viscosity, Pa*s (Heywood §4.7)
  const rWall=3e-4/(1200*2.5e-13);                        // clean wall specific resistance, 1.0e6 m^-2
  const sootG=(typeof state!=='undefined'&&state&&state.pfSootG>0)?state.pfSootG:0;
  const sootGL=sootG/(vPfM3*1000);                        // g soot per litre of filter volume
  const rSoot=sootGL/(80*1200*1200*0.8e-14);              // soot cake resistance, ~1.09e6 * sootGL m^-2
  return mu*(m3sTotal/vPfM3)*(rWall+rSoot);
}
// Back-pressure: Darcy-Weisbach down the primary at the velocity actually flowing, plus everything
// after the collector, plus the cat as a porous plug, the silencer's chamber/baffle restriction,
// and any wall-flow particulate filter (DPF/GPF).
// Raises the pressure the piston works against AND leaves more residual in the cylinder, both of which cost VE.
// The burnt gas is not the air drawn in (build 480): the fuel adds its mass (1 + 1/14.7 = 1.068 at stoichiometric
// petrol) and its moles (C8H18 + 12.5 O2 + 47 N2 -> 8 CO2 + 9 H2O + 47 N2: 64 moles from 60.5, 1.058), so the gas runs
// 1.058 times the volume at 1.068/1.058 times the density. Past the pipes' own friction the system loses at its bends
// and at the tailpipe: the exit dumps one velocity head (Idelchik, diagram 11-1), and a road system turns about four
// 90-degree equivalents getting from the manifold under the floor and over the axle (probable: the down-pipe's turn,
// the kick-ups, the tail), each 14 f_T ~ 0.25 heads at a bend radius of 1.5 diameters (Crane TP-410, A-29).
const EXH_MOLES=64/60.5,EXH_MASS=1+1/14.7,EXH_BENDS_K=4*0.25,EXH_EXIT_K=1;
function backPressureBar(rpm,T){
  const e=engine;
  if(!e.primL)return 0;
  const rho=101325/(287*Math.max(300,T))*EXH_MASS/EXH_MOLES;
  // The pulse (exhaustPulsation): until build 480 the primary's loss took 3x its mean speed, (3u)^2 = 9 heads; it
  // now takes the traced Phi of one cylinder, and the system the Phi of the cylinders feeding it. An engine with no
  // trace (no fill table: ported engines) keeps the steady flow, Phi 1. The catalyst's fitted term is left as it was.
  const tb=e.fillTable,hasPhi=tb&&tb[0]&&tb[0].phiP>0;
  const phiP=hasPhi?valvePumpTab(tb,rpm,'phiP'):1,phiS=hasPhi?valvePumpTab(tb,rpm,'phiS'):1;
  const vP=EXH_MOLES*(e.dispCyl_L/1000)*(T/320)*(rpm/60*(e.chargesPerRev||0.5))/(Math.PI/4*e.primD*e.primD);
  const m3s=EXH_MOLES*(e.dispCyl_L/1000)*(T/320)*e.cylinders*(rpm/60*(e.chargesPerRev||0.5))/(e.sysPipes||1);
  const vS=m3s/(Math.PI/4*e.sysD*e.sysD);
  const silPa=typeof silencerDp==='function'?silencerDp(m3s,e.exhaustPart||factorySilencer(e),rho):0;
  const pfPa=partFilterDpPa(m3s*(e.sysPipes||1),Math.max(300,T),e);
  const bpP=phiP*0.02*(e.primL/e.primD)*0.5*rho*vP*vP,
        bpS=phiS*(0.02*(e.sysL/e.sysD)+EXH_BENDS_K+EXH_EXIT_K)*0.5*rho*vS*vS+e.catRestrict*0.5*rho*vS*vS*350+phiS*silPa;
  const pipe=(bpP+bpS+pfPa)/1e5;
  // its parts, for the overlap's instantaneous exhaust pressure (scavengeGain, build 481): the primary's own, the
  // system's (with u^2; the catalyst's fitted term counted there), the filter's laminar (with u), and the turbine's
  e.bpParts={prim:bpP/1e5,sysT:bpS/1e5,lin:pfPa/1e5,rest:0};
  // On a boosted engine the pipe is not what the piston is pushing against — the TURBINE is. It
  // sits upstream of all of it and restricts far harder, so manifold pressure is set there and the
  // pipe is a small addition downstream of it. Modelling only the pipe left every turbo engine in
  // this app missing most of its back-pressure, and therefore most of its residual-gas VE loss.
  if(e.turbineArea>0){
    const map=Math.max(1,e.boostNow||1);
    const mAir=(e.dispCyl_L/1000)*e.cylinders*(rpm/60*(e.chargesPerRev||0.5))*(101325*map/(287*313));
    const u=unitsAt(rpm), mEx=mAir*1.06/u, mA=mAir/u;
    // On a VGT the throat is whatever the vanes have been scheduled to; below target they are shut
    // and the piston pays the full nozzle pressure for it, which is the whole point of the device.
    //
    // The gate stays in the loop at the OPEN end. It was blamed on the throat convention (the throat
    // taken at the wheel's radius, 1.5-1.8x too small); build 133 takes it at the volute centroid,
    // and the presets' open rings still have power to spare from mid-range, so the surplus is still
    // dumped exactly as a fixed frame's is. A real VGT needs no gate because its ring, sized for the
    // engine, swallows the lot: these rings are the size class's, not the maker's.
    const rest=manifoldPR(mA,mEx,map,T,turbineThroatAt(rpm,map,T),e.compEff,compFlowFrac(rpm,mAir))-1;
    e.bpParts.rest=rest;
    return pipe+rest;
  }
  return pipe;
}
// ---- SEQUENTIAL turbos: one turbine down low, two up top ----
// A sequential pair (2JZ-GTE, 13B-REW) runs on its primary alone for early spool and brings the
// secondary in once one turbine would choke the exhaust. Until build 94 'sequential' was modelled as a
// single turbine for all the exhaust, with only a compressor-flow multiplier, which cost nothing while
// the turbine had a constant efficiency — and 1.58 x boost in back-pressure once it did not. WHERE it
// stages is a control law, and it is derived rather than asserted: at the lowest speed at which the
// pair can hold the boost target. Below it the primary alone holds boost and spools sooner; above it,
// two throats halve the back-pressure for the same boost.
function unitsAt(rpm){
  const e=engine;
  if(e.turboConfig==='sequential')return rpm>=e.seqStageRpm?2:1;
  return e.turbUnits||1;
}
// Where a compressor sits on its map: the flow through ONE active wheel over ONE wheel's choke flow.
function compFlowFrac(rpm,mAirTotal){
  const e=engine;
  return (mAirTotal/unitsAt(rpm))/Math.max(1e-9,e.chokeFlow_kgs/(e.turbUnits||1));
}
// The turbine throat in use at an operating point: fixed, or wherever the vanes are scheduled.
function turbineThroatAt(rpm,map,T){
  const e=engine;
  if(!(e.vgtShut>0))return e.turbineArea;
  const mAir=(e.dispCyl_L/1000)*e.cylinders*(rpm/60*(e.chargesPerRev||0.5))*(101325*Math.max(1,map)/(287*313));
  const u=unitsAt(rpm), mEx=mAir*1.06/u, mA=mAir/u;
  const Ut=turbineTipFor(1+boostTarget(rpm),compFlowFrac(rpm,mAir),298);
  return vgtThroat(mEx,compPowerAt(mA,1+boostTarget(rpm)+icDpBar(mAir,1+boostTarget(rpm)),313,e.compEff),T,e.turbineArea,e.vgtShut,map,Ut).area;
}
// ---- late intake valve closing: why a big cam guts the bottom end ----
// This is what CAM.lowLoss was standing in for, and it is pure geometry. A cam does not close the
// intake valve at BDC — it closes it well after, by which time the piston is already back up the
// bore on the compression stroke. At low rpm the charge has all the time it needs to be pushed
// straight back out of the still-open valve, so what gets trapped is the volume at IVC, not the
// volume at BDC. At high rpm the gas column's own inertia keeps it coming in and the loss is repaid
// — which is exactly the ram term above, and exactly why VVT exists.
//   trapped fraction = V(IVC) / V(BDC), from the crank-slider the engine already has
// WHERE IVC IS. The model defines overlap as dur - 2*lsa, and that fixes the convention: each lobe
// centre sits lsa degrees from TDC, so the intake closes at lsa + dur/2 after TDC, which is
//     IVC = lsa + dur/2 - 180   degrees after BDC.
// This used to take the lobe centre at 90 degrees ATDC instead (IVC = dur/2 - 90), contradicting the
// overlap calculation three lines from where it is called. That closed every intake 16-24 degrees
// early: stock 20 instead of 44 ABDC, race 52 instead of 68 — and a real B6 MX-5 closes at 51. It
// understated low-rpm backflow on every engine, and the fitted VE bell's low side was covering for
// it. A phaser ADVANCES the whole lobe, so it moves IVC by its full authority — not half of it, which
// is what subtracting it from duration did.
// Connecting-rod to crank-radius ratio L/r (Heywood §2.2: typical passenger-car engines sit at 3.0-3.5;
// L/r = 3.2 -> L/S = 1.6, matching engine-view.js). Shared by intakeFill, trappedFraction, and pistonVol.
const ROD_RATIO=3.2, ROD_STROKE=ROD_RATIO/2;
const VVT_AUTHORITY=45;   // crank degrees an intake cam phaser can advance the cam
function pistonX(thetaDeg,r,l){
  const t=thetaDeg*Math.PI/180;
  return r*(1-Math.cos(t))+l-Math.sqrt(Math.max(0,l*l-r*r*Math.sin(t)*Math.sin(t)));
}
const ivcAbdc=(dur,lsa,advance)=>Math.max(0,lsa+dur/2-180-(advance||0));
function trappedFraction(dur,lsa,cr,advance){
  const r=1,l=ROD_STROKE*2;                       // rod/crank from rod/stroke
  const abd=ivcAbdc(dur,lsa,advance);
  const vc=2/Math.max(1.5,cr-1);                  // clearance volume in the same units as x
  return (pistonX(180+abd,r,l)+vc)/(pistonX(180,r,l)+vc);
}
// ---- the turbine, as a nozzle ----
// A turbine is a restriction of fixed effective area: exhaust cannot leave the manifold except
// through it, so manifold pressure rises until the flow fits. Expansion ratio therefore comes from
// MASS FLOW AND AREA, not from whatever the compressor happens to be doing.
//
// Getting this wrong makes spool impossible by construction. Setting the turbine's expansion equal
// to the compressor's pressure ratio means a slow shaft gets no expansion, so no power, so it stays
// slow — a turbo could never start from rest. Even a stationary shaft has full manifold pressure
// available to turn it.
//
// Throat area from the A/R definition: A/R is the volute throat area over the radius to its
// centroid, so A_throat = (A/R) x R_wheel. No fudge factor — it is what the spec means.
const GAMMA_EXH=1.33;
const CRIT_RATIO=Math.pow(2/(GAMMA_EXH+1),GAMMA_EXH/(GAMMA_EXH-1));      // ~0.54
const TURB_ETA=0.70;       // turbine total-to-static efficiency; typical for an automotive radial
function nozzleFlux(prT){
  const rp=1/Math.max(1.0001,prT);
  if(rp<=CRIT_RATIO)
    return Math.sqrt(GAMMA_EXH/287)*Math.pow(2/(GAMMA_EXH+1),(GAMMA_EXH+1)/(2*(GAMMA_EXH-1)));
  return Math.sqrt(2*GAMMA_EXH/(287*(GAMMA_EXH-1))
    *(Math.pow(rp,2/GAMMA_EXH)-Math.pow(rp,(GAMMA_EXH+1)/GAMMA_EXH)));
}
// Manifold pressure ratio that passes mdot through the throat. Bracketed, so it cannot silently
// return a floor value the way an unbracketed solver does.
// Called several times per turbine evaluation since pulse energy (each pulse state is its own nozzle
// solve), so it is solved rather than bisected blindly. Choked, the flux is a constant and PR has a
// closed form; below choke, flow rises monotonically with PR, so a Newton step kept inside a
// shrinking bracket converges in a few iterations to the same root the old 60-step bisection found.
const CHOKED_FLUX=Math.sqrt(GAMMA_EXH/287)*Math.pow(2/(GAMMA_EXH+1),(GAMMA_EXH+1)/(2*(GAMMA_EXH-1)));
function turbineManifoldPR(mdot,area,T0){
  if(!(area>0)||!(mdot>0))return 1;
  const k=area*101325/Math.sqrt(Math.max(300,T0));
  const f=pr=>k*pr*nozzleFlux(pr)-mdot;
  let lo=1.0001,hi=8;
  if(f(hi)<0)return hi;
  if(f(lo)>0)return 1;
  const prChoked=mdot/(k*CHOKED_FLUX);
  if(prChoked>=1/CRIT_RATIO)return Math.min(hi,prChoked);
  hi=Math.min(hi,1/CRIT_RATIO);
  let x=Math.min(hi,Math.max(lo,prChoked));
  for(let i=0;i<30;i++){
    const fx=f(x);
    if(fx<0)lo=x;else hi=x;
    if(Math.abs(fx)<=mdot*1e-10||hi-lo<1e-12)break;
    const d=(f(x+1e-7)-fx)/1e-7;
    let xn=d>0?x-fx/d:(lo+hi)/2;
    if(!(xn>lo&&xn<hi))xn=(lo+hi)/2;          // keep the step inside the bracket
    x=xn;
  }
  return x;
}
// A turbine on its own would let manifold pressure run away — routing every gram of exhaust through
// a fixed throat gave 3.5-4.5 bar on the presets, against a real 0.5-1.5. What stops that is the
// WASTEGATE, and leaving it out is not a small omission: holding boost is the gate's entire job.
//
// The steady state is a power balance. The turbine only has to supply what the compressor draws;
// once it can supply more, the gate opens and dumps the surplus around it. Both paths see the same
// manifold pressure, so:
//     find PR such that  P_turbine(PR) = P_compressor
// and whatever exhaust the turbine does not swallow at that PR goes out of the gate. If the turbine
// cannot reach that power even swallowing everything, the gate stays shut, the engine is below its
// boost target, and manifold pressure is simply the nozzle solution for the full flow.
// ---- exhaust PULSE energy: the turbine is fed by blowdowns, not by a mean pressure ----
// The turbine here is a nozzle fed by the MEAN manifold flow. A real one is fed by each cylinder's
// blowdown pulse: a large share of the gas leaves in a short burst at high pressure, and nozzle work
// rises with pressure ratio, so the same mass does more work arriving in bursts than arriving
// steadily. Averaging that away under-credits the turbine exactly where it matters: at low flow,
// near the boost threshold. It is why turbine housing sizing could not find a housing that spooled
// early without choking the top end (tests/proto/housing.mjs, pulse.mjs).
//
// Two states over each firing interval, defined by MASS, so mass is conserved by construction and
// neither state can fall below ambient:
//   · BLOWDOWN carries the share f_b of the gas, in the duty phi of the interval;
//   · DISPLACEMENT, the piston pushing out the rest, carries 1 - f_b in the remaining 1 - phi.
// Each state's manifold pressure is simply the nozzle solution for its own flow rate. Nothing fitted:
//   · phi, from cam geometry. Overlap is dur - 2 lsa, so the exhaust valve cracks lsa + dur/2 BTDC and
//     blowdown runs from there to BDC: lsa + dur/2 - 180 crank degrees (44 on a stock cam), times the
//     cylinders sharing one turbine, over 720. When a scroll's pulses overlap (phi -> 1) they merge
//     into steady flow — which is why divided manifolds exist.
//   · f_b, from the cylinder at exhaust-valve opening. It still holds the trapped charge at about
//     intake density, so p_EVO ~ p_int T_EVO/T_int, and blowdown expands it isentropically to manifold
//     pressure, T3 = T_EVO (p_exh/p_EVO)^k. Together p_EVO^(1-k) = p_int (T3/T_int) p_exh^(-k), and the
//     gas left behind is (p_exh/p_EVO)^(1/gamma) of the charge. (The prototype assumed 0.5.)
//   · how much of the pulse SURVIVES to the turbine, from volumes: the manifold is a capacitance, and
//     a blowdown of volume V_b (at manifold conditions) into a manifold of volume V_m keeps the share
//     V_b/(V_b+V_m) of its excess. A tight manifold delivers the pulse; a big plenum smooths it to
//     the mean — constant-pressure turbocharging, which large marine diesels choose on purpose.
// Ported engines (rotary, two-stroke) have no cam to time a blowdown from, and are left on the mean.
const K_EXH=(GAMMA_EXH-1)/GAMMA_EXH;
// Specific work at a pressure ratio. With the turbine's tip speed Ut known, efficiency follows the
// BLADE SPEED RATIO U/C — tip speed over the isentropic jet speed C = sqrt(2 cp T3 (1 - PR^-k)). A
// radial turbine peaks near U/C = 0.7 and falls off either side, eta/eta_max = 2x - x^2 with
// x = (U/C)/0.7 (Watson & Janota). So eta C^2/2 = eta_max (Ut C/0.7 - Ut^2/0.98): a shaft spun
// faster than its gas can drive extracts nothing (floored at zero; it windmills).
// This is what was missing at the top end. With a constant efficiency, a wastegated turbine at high
// flow made its compressor's power from a tiny expansion — manifold pressure came out BELOW boost —
// so nothing rolled a turbo engine off before its limiter and `turboChoke` was fitted to do it. At
// high flow with the gate open, C is small while the shaft still spins fast enough to hold boost:
// U/C rises, efficiency falls, and back-pressure has to rise to make up the work.
const UC_OPT=0.7;
function turbineWorkMean(pr,T3,Ut){
  const iso=CP_EXH*Math.max(300,T3)*(1-Math.pow(Math.max(1.0001,pr),-K_EXH));   // C^2/2
  if(!(Ut>0))return TURB_ETA*iso;
  const C=Math.sqrt(2*iso);
  return Math.max(0,TURB_ETA*(Ut*C/UC_OPT-Ut*Ut/(2*UC_OPT*UC_OPT)));
}
// Turbine tip speed at the shaft speed the compressor needs for a pressure ratio at a flow — Euler's
// relation inverted, on the frame's own efficiency island. For the steady solves, where the shaft
// speed is not integrated but implied by the boost being held.
function turbineTipFor(pr,flowFrac,T01){
  const e=engine;
  if(!(e.compExd>0)||!(pr>1))return 0;
  const eta=compIslandEff(flowFrac,pr), Uc=Math.sqrt(1005*Math.max(200,T01)*(Math.pow(pr,0.286)-1)/(COMP_SLIP*eta));
  return e.turbK*Uc;
}
function pulseShape(mEx,area,T3,mapBar,prMean){
  const e=engine;
  if(e.ports||!(e.primL>0)||!(e.camDur>0))return null;
  const perTurbine=e.turboConfig==='sequential'?(e.cylinders||1):(e.cylinders||1)/(e.turbUnits||1);   // a sequential pair shares one manifold
  const phi=clamp(Math.max(10,e.camLSA+e.camDur/2-180)*perTurbine/720,0.02,1);
  if(phi>=1)return null;
  const T=Math.max(300,T3), Tint=313, pInt=Math.max(0.3,mapBar||1);
  const pExh=Math.max(1.0001,prMean>0?prMean:turbineManifoldPR(mEx,area,T));
  const pEvo=Math.max(pExh,Math.pow(pInt*(T/Tint)*Math.pow(pExh,-K_EXH),1/(1-K_EXH)));
  const fb=clamp(1-Math.pow(pExh/pEvo,1/GAMMA_EXH),0,1);
  const vCyl=(e.displacement_L/1000)/Math.max(1,e.cylinders);
  const vB=(pInt/pExh)*(T/Tint)*vCyl*refFill()*fb;       // one blowdown, at manifold conditions
  const vMan=Math.PI/4*e.primD*e.primD*e.primL*perTurbine;
  return {phi,fb,keep:vB/(vB+vMan),pExh};
}
// Turbine power (W) passing mEx through a throat, pulses included, and the mean manifold PR.
// prMean, when the caller already has it (the nozzle PR that passes exactly mEx), saves a solve.
// A vane ring pays for itself in efficiency (build 168): its vanes need running clearance at their ends, and the gas
// leaking through it and the vanes' own profile losses cost a VGT about 2 points against a fixed nozzle (Jiang et
// al. 2024, review), ~1 point as the vanes open and ~5 as they close (Gao et al. 2018, end-clearance leakage). So
// 5 points shut, 1 open, linear in the vane position between.
const VGT_LOSS_SHUT=0.05, VGT_LOSS_OPEN=0.01;
function vgtEtaFactor(area){
  const e=engine;if(!(e.vgtShut>0)||!(area>0))return 1;
  const f=clamp((area-e.vgtShut)/Math.max(1e-12,e.turbineArea-e.vgtShut),0,1);
  return (TURB_ETA-(VGT_LOSS_SHUT+(VGT_LOSS_OPEN-VGT_LOSS_SHUT)*f))/TURB_ETA;
}
function turbinePower(mEx,area,T3,mapBar,prMean,Ut){
  const pr=prMean>0?prMean:turbineManifoldPR(mEx,area,T3),kv=vgtEtaFactor(area);
  const s=mEx>0&&area>0?pulseShape(mEx,area,T3,mapBar,pr):null;
  if(!s)return{P:kv*mEx*turbineWorkMean(pr,T3,Ut),pr};
  const mHi=mEx*(1+s.keep*(s.fb/s.phi-1)), mLo=mEx*(1+s.keep*((1-s.fb)/(1-s.phi)-1));   // phi mHi + (1-phi) mLo = mEx
  const P=kv*(s.phi*mHi*turbineWorkMean(turbineManifoldPR(mHi,area,T3),T3,Ut)
        +(1-s.phi)*Math.max(0,mLo)*turbineWorkMean(turbineManifoldPR(Math.max(0,mLo),area,T3),T3,Ut));
  return{P,pr};
}
function manifoldPR(mAir,mEx,mapBar,T3,area,compEta,flowFrac){
  if(!(area>0))return 1;
  if(engine.lpExd>0)return compoundManifoldPR(mAir,mEx,mapBar,T3,compEta,flowFrac);
  const pComp=mAir*1005*298*(Math.pow(Math.max(1,mapBar),0.286)-1)/clamp(compEta||0.72,0.30,0.85);
  if(pComp<=0)return 1;
  const Ut=turbineTipFor(Math.max(1,mapBar),flowFrac>0?flowFrac:mAir/Math.max(1e-9,engine.chokeFlow_kgs),298);
  const tPower=pr=>{
    // pr never exceeds the gate-shut solution, so mT is the nozzle flow AT pr and its mean PR is pr
    const mT=Math.min(mEx,area*(pr*101325)/Math.sqrt(Math.max(300,T3))*nozzleFlux(pr));
    return turbinePower(mT,area,T3,mapBar,pr,Ut).P;
  };
  const full=turbineManifoldPR(mEx,area,T3);          // gate shut: everything through the throat
  if(tPower(full)<=pComp)return full;                 // cannot make target even wide open
  let lo=1.0001,hi=full;                              // gate opens: balance at lower manifold pressure
  for(let i=0;i<40;i++){const m=(lo+hi)/2;if(tPower(m)<pComp)lo=m;else hi=m;}
  return hi;
}
// A compound's manifold at boost mapBar (build 375): the split that balances both shafts (compoundSplit), then the HP
// turbine's share of the exhaust that supplies its compressor (the gate bypasses the rest).
function compoundManifoldPR(mAir,mEx,mapBar,T3,compEta,flowFrac){
  const e=engine, pr=Math.max(1,mapBar), ff=flowFrac>0?flowFrac:mAir/Math.max(1e-9,e.chokeFlow_kgs);
  if(pr<=1.0001)return compoundTurbine(mEx,mEx,T3,mapBar,0,0).p3;
  const sp=compoundSplit(mAir,mEx,pr,T3,298,ff);
  if(!(sp.Php>0))return sp.pMid;                     // the LP stage alone supplies it
  const at=m=>compoundTurbine(mEx,m,T3,mapBar,sp.UtL,sp.UtH);
  const full=at(mEx);
  if(full.Php<=sp.Php)return full.p3;               // gate shut
  let lo=0,hi=mEx;
  for(let i=0;i<30;i++){const m=(lo+hi)/2;if(at(m).Php<sp.Php)lo=m;else hi=m;}
  return at(hi).p3;
}
// ---- variable geometry: the throat as a control input instead of a casting decision ----
// A fixed housing has one throat, and that throat is a compromise nobody is happy with: tight
// enough to spool at 1700 rpm is far too tight to breathe at 4500. A VGT removes the compromise by
// putting a ring of pivoting nozzle vanes in the volute, so the ECU picks the throat at every
// operating point. It is the single piece of hardware that lets a 2.0 TDI hold full boost from
// 1750 rpm, and this model had no concept of it — which is why every diesel preset here spooled
// like a fixed-housing petrol turbo and the spool cliff could not be closed.
//
// GEOMETRY, NOT A MULTIPLIER. The throat of a vaned ring is the gap between neighbouring vanes.
// With Z vanes on a pitch circle of radius r2 and passage height h, the pitch is s = 2*pi*r2/Z and
// the throat of one passage is (s*sin(beta) - t), beta measured from tangential and t the vane
// thickness it loses to its own neighbour. So the ring passes
//     A(beta) = h * (2*pi*r2*sin(beta) - Z*t)
// and the actuator does nothing at all but rotate beta. Two things fall straight out of that and
// neither is fitted:
//   · the RANGE. Production vane rings sweep roughly 21 to 60 degrees from tangential, which with
//     the blockage term gives about 2.9:1 — the flow range a VGT is actually sold on.
//   · the TOP END: Z*t of circumference is vane, which a plain volute does not lose.
// Blockage is a fixed length of circumference, so it hurts a small frame more than a large one.
//
// THE RING'S OWN SIZE (build 168). The ring was sized off the frame's fixed-housing A/R: its throat at 60 degrees
// was taken to be that housing's volute throat, so h*2*pi*r2*sin(60) was set to whatever A/R implied. On a VGT the
// volute only feeds the ring; the throat is the vane passages, and their area is the formula above with the
// ring's own radius and height. Sized off the A/R, the 2.0 TDI's ring opened to 327 mm2, and wide open it still
// made 2.2x the power its compressor needed at the limiter: an expansion ratio of 5 and an exhaust manifold near
// 5 bar where TDI owners measure about 3. The ring now has its own proportions, scaled to the turbine wheel as the
// hardware is:
//   r2 = 1.22 x the wheel's tip radius: the vanes' trailing edges sit at 1.2-1.25 times it (a variable-geometry
//        turbine patent, US 12055050; the A/R volute was put at 1.05);
//   h  = 0.07 x the wheel's diameter: the nozzle height of radial turbines of this kind (0.07, GT2011-46148;
//        0.057, the ETN D1.8 radial-turbine design; rotor inlet widths of 0.07-0.1 of the diameter in the
//        design literature), the middle of the published range.
const VANE_Z=12, VANE_T=0.0015;                      // vanes, and their thickness (m)
const VANE_T_LIMIT=1100;                             // K — where nickel-alloy vanes start to creep
const VANE_BETA_MIN=21, VANE_BETA_MAX=60;            // degrees from tangential — the vane sweep
const VANE_R2=1.22, VANE_H=0.07;                     // ring radius over wheel tip radius, nozzle height over wheel diameter
const vanePitchR=(exd,k)=>VANE_R2*(k*exd/2);         // the vanes' trailing edges, outboard of the turbine wheel (k of the exducer)
// The ring's throat at vane angle `beta`, m2: h * (2 pi r2 sin(beta) - Z t).
function vaneThroatArea(exd,betaDeg,k){
  const h=VANE_H*k*exd;
  return h*Math.max(0.05*2*Math.PI*vanePitchR(exd,k),2*Math.PI*vanePitchR(exd,k)*Math.sin(betaDeg*Math.PI/180)-VANE_Z*VANE_T);
}
// The vanes ARE the boost control: a VGT diesel has no wastegate, because opening the vanes IS
// the gate. So the schedule is "the WIDEST throat that still supplies the compressor at TARGET
// boost" — widest, because every square millimetre closed past that is back-pressure the piston
// has to push against, and this model now charges for that in both PMEP and residual knock.
//
// Clamped to the vane sweep. Hitting the shut end is not a failure — it is the vanes doing all
// they can, which is the state a VGT spends every spool-up in.
//
// Returns the throat, the mean expansion ratio and the turbine POWER at that throat, and the caller
// uses that power rather than re-deriving it. That is not an optimisation. The whole boost search
// rests on the SIGN of (Pt - Pc), and at a modulating vane position that difference is zero by
// construction; recomputing it through another path would make it reliably -1e-12, and a frame
// holding its target would report as unable to. (Until pulse energy this inverted the turbine in
// closed form for PR; turbine power now has no closed-form inverse, so the area is bracketed.)
function vgtThroat(mEx,pComp,T3,aOpen,aShut,mapBar,Ut){
  const shut=a=>{const r=turbinePower(mEx,a,T3,mapBar,0,Ut);return{area:a,pr:r.pr,P:r.P};};
  if(!(aOpen>0))return{area:0,pr:1,P:0};
  if(!(mEx>0)||!(pComp>0))return shut(aOpen);
  // The widest throat whose turbine power supplies the compressor. With pulses the power is no
  // longer invertible in closed form, so the AREA is bracketed (power falls as the throat opens),
  // and the bracket end that still supplies it is returned with the power it makes: the sign of
  // (Pt - Pc) at a modulating vane position must come out >= 0 by construction, not be re-derived
  // through a second solver (see above).
  const Pof=a=>turbinePower(mEx,a,T3,mapBar,0,Ut);
  if(Pof(aOpen).P>=pComp){const r=Pof(aOpen);return{area:aOpen,pr:r.pr,P:r.P};}
  const sh=Pof(aShut);
  if(sh.P<pComp)return{area:aShut,pr:sh.pr,P:sh.P};          // not reachable even fully shut
  let lo=aShut,hi=aOpen;
  for(let i=0;i<30;i++){const m=(lo+hi)/2;if(Pof(m).P>=pComp)lo=m;else hi=m;}   // 1e-9 of the sweep
  const r=Pof(lo);
  return{area:lo,pr:r.pr,P:r.P};
}
// Compressor shaft power at a given pressure ratio — the demand the vanes are scheduled against.
const compPowerAt=(mA,prTgt,T01,eta)=>
  mA*1005*Math.max(200,T01)*(Math.pow(Math.max(1,prTgt),0.286)-1)/clamp(eta||0.72,0.30,0.85);
// ---- the compressor, and the shaft that drives it ----
// Boost is what the WHEEL IS DOING at the speed it is turning, not a curve fitted against engine
// rpm. Euler's turbomachinery relation: a compressor raises stagnation temperature by sigma.U^2/cp,
// and the pressure ratio that produces depends on how efficiently it was done.
const COMP_SLIP=0.90;      // backswept centrifugal wheel; standard turbomachinery value
const TIP_LIMIT=520;       // m/s — where a cast aluminium wheel lets go. Sets max shaft speed.
// The shaft's inertia is both its wheels' (build 290; it scaled with the compressor alone). J_REF is a measured GT2871R's
// whole rotating group: a 71 mm compressor wheel and a 53.9 mm turbine wheel (Garrett 743347-2, the maker's sheet). It is
// split between them by what each is made of, taking the two as similar in shape, so J ~ rho D^5: cast aluminium
// 2.71 g/cm3 and Inconel 713C 7.91 (the usual wheel alloys). That puts 41% of it in the turbine. Each wheel then scales
// as D^5 from its own reference.
const J_REF=3.2e-5, D_REF=0.071, DT_REF=0.0539, RHO_COMP=2710, RHO_TURB=7910;
const J_TURB=(RHO_TURB/RHO_COMP)*Math.pow(DT_REF/D_REF,5), J_TURB_SHARE=J_TURB/(1+J_TURB);
const wheelInertia=(exd,turbD)=>J_REF*((1-J_TURB_SHARE)*Math.pow(exd/D_REF,5)+J_TURB_SHARE*Math.pow(turbD/DT_REF,5));
const maxShaftRpm=exd=>TIP_LIMIT*60/(Math.PI*exd);
// Transient shaft losses the pure Pt−Pc balance omitted. Applied only in advanceShaft — not in the
// steady boost search — so a wastegated frame still holds its target once lit. Both were fitted until
// build 93 (BEAR_C ~5x published bearing loss with a borrowed D^5; FILL_E charged per bar of boost and
// attached to the compressor wheel instead of the charge system). Both are now derived.
//
// BEARINGS — Petroff's law for a lightly loaded journal: friction power P = 2 pi mu r^3 L w^2 / c per
// film. A turbo cartridge carries two floating-ring journals and a thrust bearing. The ring turns at a
// fraction rho of shaft speed, so the inner film shears at (1-rho)w and the outer (radius ~1.6 r) at
// rho w; the thrust bearing adds about half again. Every input is a published geometry or property:
// journal 0.11 x wheel diameter (a GT28: 7.9 mm on 71 mm), L/d 0.8, radial clearance 0.4% of r
// (~15 um), hot 5W-30 at ~110 C mu 0.010 Pa.s, ring speed ratio 0.3. That gives ~0.8 kW at 140k rpm on
// the reference cartridge against a published 0.2-0.8 kW at 100-150k, and it scales as D^3 — r^3 L/c
// with L and c both proportional to r — not the D^5 that was borrowed from the inertia scaling.
const BRG_D=0.11, BRG_LD=0.8, BRG_CR=0.004, BRG_MU=0.010, BRG_RING=0.3, BRG_THRUST=1.5;
const bearingCoeff=exd=>{                 // W per (rad/s)^2
  const r=BRG_D*exd/2, L=BRG_LD*2*r, c=BRG_CR*r;
  const films=Math.pow(1-BRG_RING,2)+Math.pow(1.6,3)*BRG_RING*BRG_RING;
  return 2*(2*Math.PI*BRG_MU*r*r*r*L/c)*films*BRG_THRUST;
};
// CHARGE-SYSTEM FILL — boost is pressure in a volume, and raising it means pushing in extra air
// beyond what the engine swallows: dm = V dp / (R T), each kilogram costing the compressor's
// specific work at that pressure ratio. V is the hardware between compressor and throttle: the outlet
// ducting (its bore follows the compressor outlet, ~0.72 of the exducer) and the intercooler core. That is
// what the old FILL_E was standing in for, attached to the wheel instead of the plumbing. (Substituting
// this was tried before build 90 and stalled spool above 1.0 bar; pulse energy and packaging-short
// turbo manifolds are what made the turbine able to fill a real charge system.)
// PR and efficiency are coupled — efficiency depends on where you sit on the map and where you sit
// depends on PR — so they are solved together rather than one being assumed alongside the other.
function compressorPR(exd,shaftRpm,flowFrac,T01){
  const U=Math.PI*exd*Math.max(0,shaftRpm)/60, work=COMP_SLIP*U*U/(1005*Math.max(200,T01));
  let eta=0.70,pr=1;
  for(let i=0;i<30;i++){
    pr=Math.pow(1+eta*work,3.5);
    const e2=compIslandEff(flowFrac,pr);
    if(Math.abs(e2-eta)<1e-6)break;
    eta+=(e2-eta)*0.5;
  }
  return{pr,eta};
}
// Net power on the shaft: turbine extract minus compressor absorb. Steady boost is solved from
// this balance alone (a real wastegated turbo holds target once lit; losses set HOW LONG it
// takes to get there, not whether it can). Transient losses live in shaftLossPower and are
// applied only by advanceShaft — putting them in the steady search collapsed high-boost power
// curves and put the rotary turbo back on the rev limiter.
function shaftNetPower(shaftRpm,mAir,T3,T01,rpm){
  const e=engine;
  if(!e.turbineArea)return 0;
  const units=unitsAt(rpm||0);
  if(e.lpExd>0)return compoundNet(shaftRpm,mAir,T3,T01,rpm);   // a compound: shaftRpm is the LP shaft's
  const {pr,eta}=compressorPR(e.compExd,shaftRpm,compFlowFrac(rpm||0,mAir),T01);
  // Report the RAW pressure ratio the wheel is producing as well as the wastegated one. The search
  // in steadyBoost asks "can the shaft reach this PR", and if it only ever sees the capped value it
  // can never answer yes at the cap itself — which silently reported a frame as unable to make a
  // boost it had 40 kW of turbine power spare to make.
  // The wheel delivers the manifold's pressure plus the intercooler's and the pipe's drop at this flow (build 256): the
  // wastegate holds the MANIFOLD at target, so the compressor works to target + drop, and what it reports is the
  // manifold's. The drop's density is taken at the manifold (at most the target).
  const tgt=1+boostTarget(rpm||0),dp=icDpBar(mAir,Math.min(Math.max(1,pr),tgt));
  const prCap=Math.min(pr,tgt+dp);
  const pMan=Math.max(1,prCap-dp);   // the intake manifold, which the exhaust pulses are shaped against
  const mEx=mAir*1.06/units, mA=mAir/units;
  const Ut=Math.PI*e.turbK*e.compExd*Math.max(0,shaftRpm)/60;   // turbine tip speed
  // VGT vanes schedule against the BOOST TARGET, not against what the compressor happens to be
  // drawing at this instant. That is both the real control law and the only one that works here:
  // scheduling to the instantaneous draw would balance the shaft at EVERY speed, net would be zero
  // everywhere, and the turbo would never accelerate. Below target the vanes sit shut, which is
  // what a spool-up is; at target they open just enough to hold it.
  // The vanes close until the target is HELD, which means covering the shaft's own bearing drag as
  // well as the compressor. Scheduling to the compressor alone left exactly zero surplus, so on the
  // live bench (which charges bearing drag) a VGT diesel settled at 1.05 bar against a 1.20 target,
  // while the steady solver (which does not) said it held 1.20. A wastegated frame never showed it,
  // because it always has surplus to dump.
  const t=e.vgtShut>0
    ? vgtThroat(mEx,compPowerAt(mA,tgt+dp,T01,eta)+shaftLossPower(shaftRpm)/units,T3,e.turbineArea,e.vgtShut,pMan,Ut)
    : turbinePower(mEx,e.turbineArea,T3,pMan,0,Ut);
  const area=t.area||e.turbineArea;
  const Pt=t.P;
  const Pc=compPowerAt(mA,prCap,T01,eta);
  return{net:Pt-Pc,pr:pMan,prRaw:pr-dp,eta,Pt,Pc,turbArea:area};
}
// ---- COMPOUND: two stages in series (build 294; the split off its design point, build 375) ----
// A large low-pressure (LP) turbo feeds a small high-pressure (HP) one; the frame the build chose is the HP stage, and
// the exhaust runs through the HP turbine, then the LP turbine. It was one frame with 2.30 of its flow.
// SIZING. A two-stage system is matched with the pressure ratio split equally between the stages (Watson & Janota,
// Turbocharging the Internal Combustion Engine, two-stage turbocharging), s = sqrt(PR) at the build's target, and both
// wheels choking at the same mass flow. A wheel's choke flow goes as D^2 p0/sqrt(T0) at its inlet, and the HP wheel's
// inlet is the LP stage's outlet (s, T1), so
//     D_LP / D_HP = (s / sqrt(T1/T0))^(1/2),   T1/T0 = 1 + (s^0.286 - 1)/eta,  eta the island's peak.
// The LP turbine and its housing scale with its wheel as a frame's do (A/R is a length, so the throat goes as D^2).
// OFF THE DESIGN POINT (build 375). Each shaft is its own: each stage's compressor runs on its own map (compressorPR,
// the HP one at the LP outlet's pressure and temperature, so its corrected flow is m sqrt(T1)/p1) and each turbine on
// its own nozzle (the HP one first, the LP one on what the HP one left). The LP shaft is the state; the HP shaft, about
// a third of its inertia (D^5), is taken as settled at its own balance at every point, turbine against compressor.
// So at low flow, where the exhaust's energy is small, the small HP stage makes most of the ratio and the large LP
// stage lags, as two-stage systems are measured to (Watson & Janota; Serrano et al., "Analysis of the capabilities of
// a two-stage turbocharging system", SAE 2008-01-0790: the HP stage does the work at low engine speed, the LP stage
// at high). Once the total reaches the target the gate bypasses the HP turbine: the HP stage then makes only what the
// LP one leaves of the target, and the LP turbine takes the energy the HP one no longer draws.
// Open: the HP shaft's own inertia and bearings (settled at once, so a spool counts the LP shaft's alone); the LP
// stage's own gate (it takes all the flow; above target the state's speed is not meaningful, as on a single); the
// exhaust pulses at the LP turbine (the HP turbine is taken to absorb them); and the vanes (a compound's HP stage
// runs its housing's throat, without a ring).
function compoundStage(e){
  const s=Math.sqrt(1+Math.max(0.05,e.boost_bar||0)), tr=1+(Math.pow(s,0.286)-1)/ISLAND_PEAK;
  e.lpTr=Math.sqrt(tr);                                       // sqrt(T1/T0) at the design point
  e.lpS=s;                                                    // the design stage ratio
  e.lpExd=e.compExd*Math.sqrt(s/e.lpTr);
  if(e.vgt){const v=e.vgt;e.vgt=false;setTurbineAR(turboFrame(e).ars[TURBINE_HOUSING[e.housing]??1]);e.vgt=v;}   // no ring
  e.lpArea=e.turbineArea*Math.pow(e.lpExd/e.compExd,2);
  e.shaftJ=wheelInertia(e.lpExd,e.turbK*e.lpExd);             // the LP shaft's own (the HP one settles at once)
  e.shaftMax=maxShaftRpm(e.lpExd);
}
// The HP wheel's flow fraction: the LP one's (both choke at the same flow at the design inlet), moved by its inlet,
// the LP outlet (s, T1), against the design one (lpS, lpTr^2 T0).
const compoundHpFrac=(ff,s,T1,T01)=>ff*(engine.lpS/Math.max(1,s))*Math.sqrt(T1/Math.max(200,T01))/engine.lpTr;
const stageT1=(T01,s,eta)=>T01*(1+(Math.pow(Math.max(1,s),0.286)-1)/clamp(eta||0.72,0.30,0.85));
// A stage's turbine tip speed at the compressor ratio s it makes (Euler, as turbineTipFor).
const stageTip=(s,ff,T01)=>s>1?engine.turbK*Math.sqrt(1005*Math.max(200,T01)*(Math.pow(s,0.286)-1)/(COMP_SLIP*compIslandEff(ff,s))):0;
// The HP stage at its own balance: the speed nH where its turbine (Php, at its tip speed) supplies its compressor,
// the HP wheel no faster than its tip limit. Returns its ratio, efficiency and power.
function compoundHP(mA,Php,T1,ffH){
  const e=engine, nMax=maxShaftRpm(e.compExd);
  const at=n=>{const c=compressorPR(e.compExd,n,ffH,T1);return{n,s:c.pr,eta:c.eta,P:compPowerAt(mA,c.pr,T1,c.eta)};};
  const top=at(nMax);if(top.P<=Php)return top;
  let lo=0,hi=nMax;
  for(let i=0;i<30;i++){const m=(lo+hi)/2;if(at(m).P<Php)lo=m;else hi=m;}
  return at(lo);
}
// Net power on the LP shaft at speed n (shaftNetPower's compound branch). The HP stage settles on the turbine power
// it gets with the gate shut; if the stages then pass the target, the gate holds it and the HP stage makes the rest.
function compoundNet(n,mAir,T3,T01,rpm){
  const e=engine, mEx=mAir*1.06, ff=compFlowFrac(rpm||0,mAir);
  const lp=compressorPR(e.lpExd,n,ff,T01), sL=lp.pr, T1=stageT1(T01,sL,lp.eta), ffH=compoundHpFrac(ff,sL,T1,T01);
  const UtL=Math.PI*e.turbK*e.lpExd*Math.max(0,n)/60;
  const tgt=1+boostTarget(rpm||0);
  let hp={s:1,eta:lp.eta,P:0,n:0},t=null,pMan=sL;
  for(let k=0;k<4;k++){                              // the HP tip speed and the manifold's pressure settle together
    t=compoundTurbine(mEx,mEx,T3,Math.max(1,pMan),UtL,Math.PI*e.turbK*e.compExd*hp.n/60);
    hp=compoundHP(mAir,t.Php,T1,ffH);
    const pr=sL*hp.s, dp=icDpBar(mAir,Math.min(Math.max(1,pr),tgt));pMan=Math.max(1,Math.min(pr,tgt+dp)-dp);
  }
  const prRaw=sL*hp.s, dp=icDpBar(mAir,Math.min(Math.max(1,prRaw),tgt)), cap=tgt+dp;
  let sH=hp.s, PcH=hp.P, PtL=hp.P<t.Php?compoundTurbine(mEx,0,T3,pMan,UtL,0,hp.P).Plp:t.Plp;   // tip-limited: the gate passes the rest
  if(prRaw>cap){                                     // the gate: the HP stage makes what the LP one leaves of the target
    sH=Math.max(1,cap/sL);
    PcH=sH>1?compPowerAt(mAir,sH,T1,compressorPR(e.compExd,hp.n,ffH,T1).eta):0;
    PtL=compoundTurbine(mEx,0,T3,pMan,UtL,0,PcH).Plp;   // the LP turbine on the gas the HP one left
  }
  const PcL=compPowerAt(mAir,sL,T01,lp.eta), prCap=Math.min(prRaw,cap);
  return{net:PtL-PcL,pr:Math.max(1,prCap-dp),prRaw:prRaw-dp,eta:lp.eta,Pt:PtL+PcH,Pc:PcL+PcH,turbArea:e.turbineArea,
    sLP:sL,sHP:sH,nHP:hp.n};
}
// The split that balances both shafts at a total ratio pr (steady, gated): sL from the LP shaft, Pt_LP = Pc_LP, with the
// HP stage making pr/sL and its turbine drawing that much off the gas first. The LP turbine's surplus falls as sL rises.
function compoundSplit(mAir,mEx,pr,T3,T01,ff){
  const e=engine;
  const at=sL=>{
    const etaL=compIslandEff(ff,sL), T1=stageT1(T01,sL,etaL), sH=pr/sL, ffH=compoundHpFrac(ff,sL,T1,T01);
    const Php=sH>1?compPowerAt(mAir,sH,T1,compIslandEff(ffH,sH)):0, UtL=stageTip(sL,ff,T01);
    const t=compoundTurbine(mEx,0,T3,pr,UtL,0,Php);
    return{sL,sH,Php,UtL,UtH:stageTip(sH,ffH,T1),pMid:t.pMid,R:t.Plp-compPowerAt(mAir,sL,T01,etaL)};
  };
  const sMax=Math.min(pr,compressorPR(e.lpExd,e.shaftMax,ff,T01).pr);   // the LP wheel no faster than its tip limit
  const top=at(sMax);if(top.R>=0)return top;         // the LP stage alone, or at its limit with the HP one making the rest
  let lo=1,hi=sMax;
  for(let i=0;i<30;i++){const m=(lo+hi)/2;if(at(m).R>=0)lo=m;else hi=m;}
  return at(lo);
}
// The turbines in series: mHP of the exhaust mEx through the HP throat (the rest bypasses it through the gate), all of it
// through the LP throat. The LP nozzle sets the pressure between them; the HP nozzle, with that pressure downstream, sets
// the manifold's (a nozzle's flow scales with its upstream pressure, so the HP stage is the one-bar solve at mHP/pMid,
// pulses included, scaled back by pMid). UtLP, UtHP: each turbine's tip speed. PhpSet, when given, is the HP turbine's
// power fixed by the gate (the gas it leaves the LP turbine is then known without the HP flow).
function compoundTurbine(mEx,mHP,T3,mapBar,UtLP,UtHP,PhpSet){
  const e=engine, pMid=turbineManifoldPR(mEx,e.lpArea,T3);
  let Php=0,p3=pMid;
  if(PhpSet!=null)Php=PhpSet;
  else if(mHP>0){const h=turbinePower(mHP/pMid,e.turbineArea,T3,mapBar/pMid,0,UtHP);Php=h.P*pMid;p3=h.pr*pMid;}
  const Tmid=Math.max(300,T3-Php/Math.max(1e-6,mEx*CP_EXH));
  const Plp=mEx*turbineWorkMean(pMid,Tmid,UtLP);
  return{P:Php+Plp,Php,Plp,p3,pMid};
}
// Bearing drag — the loss that makes spool take real time. Applied only on the transient path so a
// wastegated frame still holds its target once lit. (A housing heat-soak hook lived here with its
// scale set to zero; a term that always evaluates to nothing is not a placeholder, it is dead code
// that reads like modelled physics. Removed — heat soak goes in when it has a magnitude.)
function shaftLossPower(shaftRpm){
  const e=engine, n=Math.max(0,shaftRpm), omega=n*2*Math.PI/60;
  // Petroff journal and thrust bearing friction, ~ w^2 D^3 (see bearingCoeff).
  if(e.lpExd>0)return bearingCoeff(e.lpExd)*omega*omega;     // the LP shaft's (the HP one settles at once)
  return bearingCoeff(e.compExd||D_REF)*omega*omega;
}
// Air the engine swallows at a given speed and boost. Deliberately uses the DESIGN VE amplitude
// rather than the live computeVE: computeVE now depends on boost through effIAT and the residual
// term, and calling it from here would close a loop that does not converge.
function airFlowAt(rpm,pr){
  const e=engine;
  return (e.displacement_L/1000)*refFill(rpm)*(rpm/60*(e.chargesPerRev||0.5))*(pr*101325/(287*313));
}
// Steady boost: the shaft speed where turbine and compressor balance, found by bracketing on boost
// rather than by relaxation — the states switch discontinuously and a fixed point orbits them.
function steadyBoost(rpm){
  const e=engine;
  if(!e.turbineArea||rpm<200)return 0;
  // This is a WIDE-OPEN-THROTTLE solve, so the gas is full-load gas at this speed and mixture. It
  // used to take load = rpm/(0.8 x redline), which handed the turbine 550 K gas at 2000 rpm with the
  // throttle wide open, while the live shaft (advanceShaft, load = throttle) got ~950 K at the same
  // point — so the dyno and the bench spooled on different physics. What really does make low-rpm
  // gas cooler is the extra time the walls get per cycle, and exhaustHeatFrac now carries that.
  // A petrol engine's mixture is 1 here: rich of stoich cools it a little (exhaustGasT), which the shaft does not
  // see yet (named open in build 384).
  const T3=exhaustGasT(1.0,rpm,e.ci?dieselLambdaFloor(rpm):1);
  const nMax=e.shaftMax||maxShaftRpm(e.compExd);
  const canHold=pr=>{
    const mAir=airFlowAt(rpm,pr);
    // Could the shaft, spun to whatever speed this PR needs, still be gaining energy there?
    let lo=1000,hi=nMax,found=-1;
    for(let i=0;i<28;i++){
      const mid=(lo+hi)/2, r=shaftNetPower(mid,mAir,T3,313,rpm);
      if(r.prRaw>=pr){hi=mid;found=mid;}else lo=mid;
    }
    if(found<0)return false;                      // cannot reach this PR at any shaft speed
    return shaftNetPower(found,mAir,T3,313,rpm).net>=0;
  };
  const target=1+boostTarget(rpm);
  if(canHold(target))return target-1;           // wastegating
  if(!canHold(1.005))return 0;                    // not spooled
  let lo=1.005,hi=target;
  for(let i=0;i<24;i++){const m=(lo+hi)/2;if(canHold(m))lo=m;else hi=m;}
  return lo-1;
}
// Residual gas left behind because the cylinder never got below exhaust pressure. It occupies
// volume the fresh charge wanted, so VE falls by roughly that fraction scaled by the clearance
// volume it hides in.
// What decides how much burnt gas is left in the clearance volume is the ratio of exhaust pressure
// to INTAKE pressure, not exhaust pressure against atmosphere. That distinction does not matter on
// a naturally-aspirated engine and matters enormously on a boosted one: a turbo running 2 bar
// absolute intake against 3 bar absolute exhaust is nothing like an NA engine with 2 bar of
// back-pressure, though the old absolute-difference form treated them the same and would have
// charged the turbo a ~38% VE loss.
//   f_res = 1/(CR-1) . (p_exh/p_int)^(1/gamma),  and the loss is the excess over the balanced case.
const residualFrac=(pExhBar,pIntBar,cr)=>
  Math.pow(Math.max(0.2,pExhBar)/Math.max(0.2,pIntBar),1/GAMMA_EXH)/Math.max(1.5,cr-1);
// The VE loss is the EXCESS over the balanced case p_exh = p_int, where the fraction is 1/(CR-1).
// Algebraically identical to the form this replaces; split out so the knock model can read the
// fraction itself rather than only the loss.
const residualLoss=(pExhBar,pIntBar,cr)=>clamp(
  residualFrac(pExhBar,pIntBar,cr)-1/Math.max(1.5,cr-1),0,0.30);
// Derive every pipe on the engine. A header is CUT for a target speed: solve the tuning relation
// for length instead of for rpm, taking the lowest order that gives a primary you can physically
// route round an engine bay (350-900 mm). That is how a fabricator actually works.
function deriveGasDynamics(){
  const e=engine;
  // A designed exhaust (build 205, parts.js) gives its own dimensions; a factory one is sized to this engine below.
  const P=e.exhaustPart||null;
  const cam=camSpec(e), ex=P?null:(EXHAUST[e.exhaust]||EXHAUST.stock);
  e.camDur=cam.dur; e.camLSA=cam.lsa;
  e.overlap=e.ports?0:overlapDeg(cam.dur,cam.lsa);
  // The work's share of extra wall heat (wallWorkShare), at the anchor where it is zero-referenced, and
  // the gross indicated efficiency it is a share of there. Set here, from the cam just read and before
  // the first exhaust temperature below. Ported engines carry no wall term. (maxBoost is set later.)
  // Cooled EGR (build 204): the most the ECU recirculates, on a spark engine with the hardware; and what that dilution
  // takes off the walls' share of the fuel's heat at the anchor (the same trace with the charge diluted, the same fuel).
  e.egrMax=(e.egr==='cooled'||e.egr==='cooled-full')&&!e.ci&&!e.ports?EGR_COOLED_MAX:0;e.egrFull=e.egr==='cooled-full';e.egrWall=0;
  e.wallK=0;e.wallEtaI=1;e.wallTab=null;
  if(!e.ports){
    const n=e.ci?BURN_REF_RPM:WALL_BSP_REF*60/(e.bore_mm*2*e.stroke_mm/1000);
    const map=1+(e.intake==='na'?0:(e.boost_bar||0));
    e.wallK=wallWorkShare(e,n,map);
    // the absolute wall share by rpm, every 100, for the energy balance (exhaustHeatFrac)
    e.wallTab=[];for(let r=0;r<=e.redline*1.3+200;r+=100)e.wallTab.push(wallTrace(e,Math.max(300,r),map).share);
    e.wallRefRpm=n;e.wallRefShare=wallShareAt(n);
    if(e.egrMax>0)e.egrWall=wallTrace(e,n,map,e.egrMax).share-wallTrace(e,n,map).share;
    e.wallEtaI=e.ci?ETA_GROSS_CI*otto(e.compression)/otto(CR_REF_CI)
                   :REAL_TO_FUELAIR*(1-Math.pow(Math.max(1.5,e.compression),1-GAMMA_FA))*(e.typeImep||1);
  }
  // VVT advances the intake cam down low, which IS closing the valve earlier — so it is a
  // change of IVC timing, not a recovery percentage. Real intake phasers have 40-60 crank
  // degrees of authority.
  e.trapFrac=e.ports?1:trappedFraction(cam.dur,cam.lsa,e.compression,e.vvt?(cam.vvtMax??VVT_AUTHORITY):0);
  e.dispCyl_L=e.displacement_L/Math.max(1,e.cylinders);
  const Vd=e.dispCyl_L/1000;
  e.vEffCyl=Vd/Math.max(1.5,e.compression-1)+Vd/2;       // mean cylinder volume over induction
  // Runner bore matches the port behind it, which matches the valve throat it feeds.
  // A designed intake (build 206, parts.js) gives its own runners: length, bore, and a variable one's short length.
  const IP=e.intakePart||null;
  e.runnerD_mm=IP?IP.runnerD_mm:e.ivDia_mm?Math.sqrt(e.ivCount)*e.throatRatio*e.ivDia_mm:0.42*e.bore_mm;
  e.runnerA=Math.PI/4*Math.pow(e.runnerD_mm/1000,2);
  const rn=IP?null:(RUNNER[e.runner]||RUNNER.medium);
  e.runnerVariable=IP?!!IP.variable:(e.runner==='variable');
  const port=0.95*(e.bore_mm/1000);
  e.runnerL=(IP?IP.runnerL_mm/1000:rn.mm!=null?rn.mm/1000:RUNNER.long.mm/1000)+port;
  e.runnerLShort=(IP&&IP.variable?IP.shortL_mm:RUNNER.short.mm)/1000+port;   // the flap's other position
  // The header is cut for the gas that flows at its target speed, so take the temperature there.
  const tgtRpm=P?e.redline*0.90:(ex.targetRpm||e.redline*0.90);
  const T=exhaustGasT(1.0,tgtRpm);
  e.exhSigma=P?EXHAUST_BUILD[P.build].sigma:ex.sigma; e.sysL=P?P.sysL_m:ex.sysL;
  // Turbine throat, from the housing A/R and the turbine wheel it is wrapped around. Twin frames
  // split the exhaust between two turbines, so each sees half the flow.
  if(e.intake==='turbo'){
    const tb=turboFrame(e);
    // A vane ring replaces the fixed throat with a range. `turbineArea` stays the WIDEST the
    // turbine can be, so every existing call site reads the open position by default; `vgtShut`
    // is non-zero only on a VGT and is what tells the rest of the model there is anything to
    // schedule at all.
    e.compExd=tb.exd;e.turbK=tb.turbK;
    setTurbineAR(tb.ars[TURBINE_HOUSING[e.housing]??1]);   // the housing the build chose for this frame
    e.turbUnits=(TURBO_CONFIG[e.turboConfig]||TURBO_CONFIG.single).units;
    // ONE shaft (build 290): each turbo of a pair is its own, with this inertia, its own bearings and its share of the
    // exhaust, the air and the charge fill, so the pair is stepped as one of them (advanceShaft). It was the pair's two
    // wheels on one turbo's power, which spooled a twin at half the rate.
    e.shaftJ=wheelInertia(tb.exd,tb.turbK*tb.exd);
    e.seqStageRpm=0;                                               // set once the engine is built
    e.shaftMax=maxShaftRpm(tb.exd);
    e.lpExd=0;e.lpTr=1;e.lpArea=0;e.lpS=1;
    if(e.turboConfig==='compound')compoundStage(e);
  }else{e.turbineArea=0;e.vgtShut=0;e.turbUnits=1;e.compExd=0;e.turbK=0;e.shaftJ=0;e.shaftMax=0;e.lpExd=0;e.lpTr=1;e.lpArea=0;}
  // Size the system pipe from the engine's own flow at the power peak, not from a fixed number.
  const m3sPeak=(e.dispCyl_L/1000)*(T/320)*e.cylinders*(e.redline*0.9/60*(e.chargesPerRev||0.5));
  // One system per BANK: a V or a boxer has two heads pointing opposite ways and runs two pipes,
  // and so does a big inline six. That is why a V12 does not need a 140 mm tailpipe.
  if(P){e.sysPipes=P.pipes;e.sysD=P.sysD_mm/1000;e.primD=P.primD_mm/1000;}
  else{
  e.sysPipes=(e.layout==='v'||e.layout==='boxer')?2:(e.cylinders>=6&&e.displacement_L>3?2:1);
  e.sysD=clamp(Math.sqrt(4/Math.PI*(m3sPeak/e.sysPipes)/ex.sysV),0.030,0.110);
  e.primD=ex.dOverBore*(e.bore_mm/1000);
  }
  if(e.intake==='turbo'){
    // A turbo manifold is not tuned. Against a turbine the returning wave is a compression, which only
    // hurts (exhaustWaveP flips its sign), and every litre of manifold smooths away the blowdown pulse
    // the turbine lives on — so it is made as SHORT as packaging allows: runners reaching from each
    // port to a turbine at mid-bank, (n-1)/2 cylinder pitches plus the port exit.
    const perBank=(e.layout==='v'||e.layout==='boxer')?Math.ceil(e.cylinders/2):e.cylinders;
    e.primL=0.10+Math.max(0,perBank-1)/2*1.15*(e.bore_mm/1000);e.primK=0;
  }
  else if(P){
    // the length is the part's; the order is the one whose tuned speed lies nearest the speed it was cut for
    e.primL=P.primL_mm/1000;e.primK=0;
    if(P.build!=='cast'){
      if(e.type==='twostroke'){e.primK=1;}
      else{const n1=(cam.dur/2+90)*sonic(T)/(12*e.primL);let best=1e9;
        for(let k=1;k<=9;k+=2){const d=Math.abs(n1/k-tgtRpm);if(d<best){best=d;e.primK=k;}}}
    }
  }
  else if(ex.fixedL){e.primL=ex.fixedL;e.primK=0;}
  else if(e.type==='twostroke'){
    // Blair ch. 4: fundamental (k=1) 2-stroke expansion chamber tuned length L = theta_ex * c / (12 * N_tune).
    e.primL=clamp(TWO_STROKE_EX_DUR*sonic(T)/(12*Math.max(1500,tgtRpm)),0.50,1.35);
    e.primK=1;
  }
  else{
    const theta=cam.dur/2+90, tgt=tgtRpm;
    e.primL=0;e.primK=3;
    for(let k=1;k<=9;k+=2){
      const L=theta*sonic(T)/(12*tgt*k);
      if(L>=0.35&&L<=0.90){e.primL=L;e.primK=k;break;}
    }
    if(!e.primL)e.primL=clamp(theta*sonic(T)/(12*tgt*3),0.35,0.90);
  }
  // Where does this combination actually tune? Reported in the DESIGN panel, because it is the
  // number that decides where the engine makes its power and it used to be asserted by peakShift.
  let bestR=-9;e.ramPeakRpm=0;
  for(let n=Math.max(1200,e.idleRpmEff||1200);n<=e.redline;n+=25){
    let g=intakeRamGain(n,313);
    if(e.runnerVariable){                       // the flap takes whichever position is better
      const keep=e.runnerL;e.runnerL=e.runnerLShort;
      g=Math.max(g,intakeRamGain(n,313));e.runnerL=keep;
    }
    if(g>bestR){bestR=g;e.ramPeakRpm=n;}
  }
  e.ramPeakGain=bestR;
  // What the engine breathes with since build 121: the integrated intake stroke. The panel reports where
  // it fills best, and by how much over the slowest speed's fill (the geometric trapping).
  buildFillTable();
  if(e.fillTable){
    let bf=-9,f0=fillAt(Math.max(1200,e.idleRpmEff||1200));
    for(let n=Math.max(1200,e.idleRpmEff||1200);n<=e.redline;n+=25){const f=fillAt(n);if(f>bf){bf=f;e.ramPeakRpm=n;}}
    e.ramPeakGain=bf/Math.max(0.1,f0)-1;
  }
  let bestS=-9;e.scavPeakRpm=0;
  for(let n=Math.max(1200,e.idleRpmEff||1200);n<=e.redline;n+=25){
    const g=scavengeGain(n,T)+twoStrokePipeGain(n,e,T);
    if(g>bestS){bestS=g;e.scavPeakRpm=n;}
  }
  if(bestS<=0)e.scavPeakRpm=0;
  e.scavPeakGain=bestS;
  e.egtPeak=T-273;
}
