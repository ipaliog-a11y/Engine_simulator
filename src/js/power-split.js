// ====== POWER-SPLIT: the planetary eCVT (build 189, step 3.3 of plans/hybrid-electric/) ======
// Toyota's Hybrid Synergy Drive (the Prius since 1997, and its licensees) has no gearbox. One planetary gearset splits
// the engine's power: the engine drives the carrier, a small motor-generator (MG1) the sun, and the ring turns with the
// wheels, where the traction motor (MG2) also drives. Speeds and torques in a planetary are fixed by its teeth
// (Willis: Zs ns + Zr nr = (Zs + Zr) ne), so with rho = Zs/Zr
//   the sun's speed       ns = ((1 + rho) ne - nr) / rho: MG1 sets the engine's speed for any road speed (an eCVT);
//   the ring's torque     Tr = Te / (1 + rho): ~72% of the engine's torque goes to the wheels through the gears;
//   the sun's torque      Ts = rho Te / (1 + rho): MG1 holds it, generating while it turns forward, and its power
//                         goes to MG2 as electricity (the electrical path), with the pack's own on top.
// So the engine can sit at whatever speed burns least for the power asked of it, and stop altogether: MG2 then drives
// alone and MG1 spins backwards freely. What limits it: MG1's torque (it must hold the engine's reaction), MG1's speed,
// MG2's torque and speed, and the pack.
// What is derived: every speed and torque above, and the losses on the electrical path (motorLosses for each machine
// at its own speed and torque). What is a rule, and named:
//   the gears        the 4th-generation Prius's (P610 transaxle): 30 sun and 78 ring teeth, and MG2 geared 65:17 to
//                    the ring's counter gear (10.84:1 to the wheels with its 2.834 differential);
//   the bus          a boost converter raises the pack to 600 V for both machines (Toyota's since 2004); bidirectional
//                    DC-DC converter efficiency ~97% (Burress et al., ORNL/TM-2010/253, 2010 Prius THS-II);
//   MG1              the traction motor's design (the GEN-4 MG1 and MG2 share a stator diameter), its stack and
//                    current set for 110% of the engine's peak reaction torque and for 31% of the engine's peak power
//                    (22.5 kW against 72 kW on the 4th-generation Prius).
const PS={rho:30/78,k2:65/17,busV:600,boostEta:0.97,mg1Margin:1.1,mg1Share:22.5/72};
// Per-build power-split geometry and DC bus voltage (defaulting to Gen-4 Prius P610: 30/78, 65/17, 600 V).
function psParams(hy){
  const p=hy&&hy.ps;
  return {
    rho:p&&p.rho>0.1&&p.rho<1?p.rho:PS.rho,
    k2: p&&p.k2>0.5&&p.k2<10?p.k2:PS.k2,
    busV:p&&p.busV>=100&&p.busV<=1200?p.busV:PS.busV
  };
}
const psBoostEta=hy=>hy&&hy.mode==='ps'&&psParams(hy).busV>packOcv(hy.pack,HYB_SOC)*1.05?PS.boostEta:1;
const isPowerSplit=()=>isHybrid()&&engine.hy.mode==='ps';
// A hybrid with no gearbox, whose vehicle shaft is its traction motor's: a power-split, or a series hybrid (build 193).
const isDirectHybrid=()=>isHybrid()&&(engine.hy.mode==='ps'||engine.hy.mode==='series');
// A second machine from the traction motor's design, for a torque T1 (Nm) and a power P1 (W) on a bus V: with the winding
// kept, the torque goes with stack x current and the knee speed against the stack, so the stack sets the knee (the
// power over the torque) and the current the torque. maxRpm, if given, its own top speed.
function hybMachineFrom(mg2,T1,P1,V,maxRpm){
  const s=Object.assign({},mg2.s,maxRpm?{maxRpm}:{}),T2=motorMaxTorque(mg2,100,V,60);
  if(!(T2>0)||!(T1>0)||!(P1>0))return motorBuild(s);
  let k2=mg2.nMax;for(let r=100;r<=mg2.nMax;r+=100)if(motorMaxTorque(mg2,r,V,60)<T2*0.999){k2=r;break;}
  const knee1=P1/T1*30/Math.PI,stack=clamp(s.stackL*k2/Math.max(1,knee1),5,1000),maxA=Math.max(s.invAmps*10,5000);
  let amps=clamp(s.invAmps*(T1/T2)/(stack/s.stackL),1,maxA),m=null;
  for(let it=0;it<4;it++){   // saturation bends torque from current: settle the current on the torque
    m=motorBuild(Object.assign({},s,{stackL:stack,invAmps:amps}));
    const t=motorMaxTorque(m,100,V,60);
    if(!(t>0))break;
    amps=clamp(amps*(T1/t),1,maxA);
  }
  return motorBuild(Object.assign({},s,{stackL:stack,invAmps:amps}));
}
// MG1, for 110% of the engine's peak reaction torque and 31% of its peak power.
function psMg1Build(e,mg2,psCfg){
  const p=psCfg||PS,rho=p.rho||PS.rho,busV=p.busV||PS.busV;
  return hybMachineFrom(mg2,PS.mg1Margin*e.score.peakTQ*rho/(1+rho),PS.mg1Share*e.score.peakHP*745.7,busV);
}
// MG1 thermal node initialization and stepping (winding, core, rotor, inverter).
function psMg1TempInit(hy){
  const tc=hy&&hy.mg1?hy.mg1.cool.tCool:65;
  return {w:tc,c:tc,r:tc,inv:tc};
}
function psMg1Step(hy,Ts,ns,temp,dt){
  if(!hy||!hy.mg1)return {P1:0,L:null};
  const m=hy.mg1,tc=m.cool.tCool;
  if(!temp)temp={w:tc,c:tc,r:tc,inv:tc};
  const aT=Math.abs(Ts),aN=Math.max(Math.abs(ns),1);
  const L=aT>0?motorLosses(m,aT,aN,hybBusV(hy),temp):{cu:0,fe:0,feS:0,feR:0,mech:0,inv:0,I:0,total:0,rpm:Math.abs(ns)};
  if(dt>0)motorHeatStep(m,temp,L,dt);
  return {P1:Ts*ns*Math.PI/30-L.total,L};
}
// How the engine reaches the shaft (build 193): at an engine speed ne and the shaft's (MG2's) n2, the speed MG1 turns at
// (ns), its share of the engine's torque (ks: it holds ks Te) and the share that reaches the shaft mechanically (kr, at
// MG2's speed). A power-split's planetary (Willis); a series hybrid's generator on the crank, nothing mechanical.
function hybGear(hy,ne,n2){
  if(hy.mode==='series')return {ns:ne,ks:1,kr:0};
  const p=psParams(hy),rho=p.rho,nr=n2/p.k2;
  return {ns:((1+rho)*ne-nr)/rho,ks:rho/(1+rho),kr:1/(1+rho)/p.k2};
}
// The electrical power MG1 puts on the bus (W, negative drawing) holding the sun torque Ts at the sun speed ns.
function psMg1Elec(hy,Ts,ns,temp){
  const P=Ts*ns*Math.PI/30,tc=hy.mg1.cool.tCool,t=temp||hy.mg1T||{w:tc,c:tc,r:60,inv:tc};
  return P-motorLosses(hy.mg1,Math.abs(Ts),Math.max(Math.abs(ns),1),hybBusV(hy),t).total;
}
// MG2's most torque (Nm, negative braking) for the electrical power Pin it has (W): T w + losses(T) <= Pin, on its envelope.
function psMg2For(hy,n2,Pin,temp){
  const V=hybBusV(hy),m=hy.motor,Tm=motorMaxTorque(m,Math.max(n2,1),V,60),w=n2*Math.PI/30;
  const need=t=>t*w+motorLosses(m,Math.abs(t),Math.max(n2,1),V,temp).total;
  if(need(Tm)<=Pin)return Tm;
  if(need(-Tm)>Pin)return -Tm;
  let lo=-Tm,hi=Tm;for(let k=0;k<28;k++){const mid=(lo+hi)/2;if(need(mid)>Pin)hi=mid;else lo=mid;}
  return lo;
}
// The engine speeds MG1 allows at a ring speed (rpm): |ns| within MG1's top speed.
function psEngineRange(hy,nr){
  if(hy.mode==='series')return {lo:0,hi:Math.min(engine.redline,hy.mg1.nMax)};   // the generator turns with the crank
  const rho=psParams(hy).rho,n1=hy.mg1.nMax,e=engine;
  return {lo:Math.max(0,(nr-n1*rho)/(1+rho)),hi:Math.min(e.redline,(n1*rho+nr)/(1+rho))};
}
// Full throttle at an MG2 speed (rpm): the engine at the speed that gives the most at the wheels, its torque cut to
// what MG1 can hold, MG1's power through MG2, and the pack's Pb (W) on top. Returns the torque at the MG2 shaft (the
// powertrain's shaft: the ring's torque comes in through the k2 gear) and the engine's speed and power there.
function psFullLoad(n2,Pb,tqAt){
  const e=engine,hy=e.hy,nr=n2/psParams(hy).k2,R=psEngineRange(hy,nr),tc=hy.motor.cool.tCool,temp={w:tc,c:tc,r:60};
  let best={tq:psMg2For(hy,n2,Pb,temp),ne:0,Pe:0};   // the engine stopped: MG2 on the pack alone
  if(R.hi>R.lo){
    const N=24,r0=Math.max(R.lo,e.idleRpmEff||700);
    for(let k=0;k<=N;k++){
      const ne=r0+(R.hi-r0)*k/N;if(ne<=0)continue;
      const G=hybGear(hy,ne,n2),ns=G.ns;
      const T1=motorMaxTorque(hy.mg1,Math.max(Math.abs(ns),1),hybBusV(hy),60);
      const Te=Math.min(tqAt(ne),T1/G.ks);if(!(Te>0))continue;
      const Pe1=psMg1Elec(hy,Te*G.ks,ns,temp);
      const T2=psMg2For(hy,n2,Pe1+Pb,temp),tq=Te*G.kr+T2;
      if(tq>best.tq)best={tq,ne,Pe:Te*ne*Math.PI/30};
    }
  }
  return best;
}
// The curves the vehicle reads, on MG2's speed from rest to its top speed: the eCVT on the engine alone (eng), what the
// pack adds at full deploy (mot), and the share of the engine's power that reaches the shaft (eta: the electrical
// path's losses), which the lap's fuel uses.
function psCurves(){
  const e=engine,hy=e.hy,curve=buildTorqueCurve();
  const tqAt=rpm=>{if(rpm<=curve[0].rpm)return curve[0].tq;for(let i=1;i<curve.length;i++)if(rpm<=curve[i].rpm)return curve[i-1].tq+(curve[i].tq-curve[i-1].tq)*(rpm-curve[i-1].rpm)/(curve[i].rpm-curve[i-1].rpm);return 0;};
  const Pb=packMaxPower(hy.pack,HYB_SOC)*psBoostEta(hy),nMax=hy.motor.nMax,step=Math.max(50,Math.round(nMax/100/50)*50);
  const eng=[],mot=[],full=[],eta=[],ne=[];
  for(let r=0;r<=nMax+1;r+=step){
    const n=Math.min(r,nMax),a=psFullLoad(n,0,tqAt),b=psFullLoad(n,Pb,tqAt),w=Math.max(n,1)*Math.PI/30;
    eng.push({rpm:n,tq:Math.max(0,a.tq)});mot.push(Math.max(0,b.tq-Math.max(0,a.tq)));full.push(b.tq);ne.push(a.ne);
    eta.push(a.Pe>0?clamp(Math.max(0,a.tq)*w/a.Pe,0.5,1):0.9);
    if(n>=nMax)break;
  }
  return {eng,mot,full,eta,ne};
}
// The engine's best line (the optimal operating line): for each power, the speed that burns least, at the map's
// warm temperature. A power-split's controller holds the engine on it. Cached per build.
// PS_OOL_TQ: the line runs to 98% of full-load torque. MG1 sets the engine's speed, so there is no downshift to keep
// torque in hand for; the cycle's candidates (hybridCycle's psCands) take the same ceiling (build 488).
const PS_OOL_TQ=0.98;
function psOol(){
  const e=engine;
  if(e._ool&&e._ool.score===e.score&&e._ool.tqAt)return e._ool;
  const curve=buildTorqueCurve(),r0=Math.max(1000,e.idleRpmEff||800),r1=e.redline,NP=48,NR=36,P=[],ne=[],gs=[];
  let Pmax=0;for(const q of curve)Pmax=Math.max(Pmax,q.tq*q.rpm*Math.PI/30);
  const tqAt=rpm=>{if(rpm<=curve[0].rpm)return curve[0].tq;for(let i=1;i<curve.length;i++)if(rpm<=curve[i].rpm)return curve[i-1].tq+(curve[i].tq-curve[i-1].tq)*(rpm-curve[i-1].rpm)/(curve[i].rpm-curve[i-1].rpm);return 0;};
  for(let i=1;i<=NP;i++){
    const Pi=Pmax*i/NP;let b=null;
    for(let j=0;j<=NR;j++){
      const rpm=r0+(r1-r0)*j/NR,w=rpm*Math.PI/30,T=Pi/w;
      if(T>tqAt(rpm)*PS_OOL_TQ)continue;
      const f=engineFuelAt(rpm,T,95);if(isFinite(f)&&(!b||f<b.f))b={f,rpm};
    }
    if(b){P.push(Pi);ne.push(b.rpm);gs.push(b.f);}
  }
  e._ool={score:e.score,P,ne,gs,Pmax:P.length?P[P.length-1]:Pmax,tqAt};   // tqAt: the full-load torque, for the sound (build 297)
  return e._ool;
}
// The best line's engine speed and fuel (g/s) for an engine power (W).
function psOolAt(Pe){
  const O=psOol(),P=O.P;
  if(!P.length)return {ne:engine.idleRpmEff,gs:NaN};
  if(Pe<=P[0])return {ne:O.ne[0],gs:O.gs[0]*Pe/P[0]};
  for(let i=1;i<P.length;i++)if(Pe<=P[i]){const f=(Pe-P[i-1])/(P[i]-P[i-1]);return {ne:O.ne[i-1]+(O.ne[i]-O.ne[i-1])*f,gs:O.gs[i-1]+(O.gs[i]-O.gs[i-1])*f};}
  return {ne:O.ne[P.length-1],gs:O.gs[P.length-1]*Pe/P[P.length-1]};
}
// The driveline: one fixed reduction from MG2 to the wheels, as an electric car's (src/js/electric-car.js), matched so
// MG2's top speed falls where drag takes the system's peak power, or the car's published one.
function psDriveline(v){
  const gb=engine.hy.mode==='series'?SERIES_REDUCTION:PS_REDUCTION,pt=powertrain();
  v.gb=gb;v.gbLabel=gb.label;v.shiftTime=0;v.shiftCut=0;
  v.driveEff=EV_DRIVE_EFF[v.drive]||0.97;
  v.ratios=[1];v.gearsetApprox=false;
  const pub=v.body&&v.body.fit&&v.body.fit.fd>0?v.body.fit.fd:0;v.fdPublished=pub;
  let P=0;for(const q of pt.torqueCurve())P=Math.max(P,q.tq*q.rpm*Math.PI/30);
  const vMax=dragLimitedV(P/1000*v.driveEff,v.cdA,v.crr,v.mass),nMax=pt.maxRpm();
  const matched=vMax>1?nMax*2*Math.PI*v.rTire/60/vMax:11;
  v.reductionMatched=matched;
  v.finalDrive=v.finalDriveSet>0?clamp(v.finalDriveSet,EV_FD_MIN,EV_FD_MAX)
    :clamp((pub?pub/gearingBias(52):matched)*gearingBias(v.gearing),EV_FD_MIN,EV_FD_MAX);
}
const PS_GEAR_NOTE='A power-split hybrid has no gears: one reduction from its traction motor, set with GEARING on the VEHICLE tab.';
const PS_REDUCTION={label:'eCVT (POWER-SPLIT)',shift:0,powershift:true,eff:1,stall:0,mult:1,cost:900};
// The engine's power at a replay point (W): the shaft's power less what the pack gave, over the eCVT's path efficiency at
// that speed; 0 off the power, where the engine stops. The lap's fuel and its sound both read it (build 297).
function psEnginePower(L,i,c){
  const R=L.replay,R0=c.eng,rpm=R.rpm[i],Ps=R.pwr[i]-(L.hy?Math.max(0,L.hy.pm[i]):0);
  if(!(Ps>0))return 0;
  let eta=c.eta[c.eta.length-1];
  if(rpm<=R0[0].rpm)eta=c.eta[0];
  else for(let k=1;k<R0.length;k++)if(rpm<=R0[k].rpm){eta=c.eta[k-1]+(c.eta[k]-c.eta[k-1])*(rpm-R0[k-1].rpm)/(R0[k].rpm-R0[k-1].rpm);break;}
  return Ps/eta;
}
// The lap's and the race's fuel: per point, the engine's power (psEnginePower) burnt on the best line.
function psFuelRate(){
  const c=hybCurves();
  return L=>{const n=L.replay.rpm.length,out=new Float32Array(n);
    for(let i=0;i<n;i++){const Pe=psEnginePower(L,i,c);out[i]=Pe>0?psOolAt(Pe).gs:0;}
    return out;};
}
// What the engine does at a replay point, for the sound (build 297): null where the fuel has it stopped; else on the best
// line at its power, as the fuel burns it, and its manifold the share of full-load torque it makes there (steadyMapAt's law).
// t (build 401): the replay's clock. A start is spun up unfuelled from rest (or from where the last run-down had it) to
// idle, as hybStartStop integrates it, before the engine runs on its line; a stop runs down from the speed it ran at.
// Both are {spin:true}: heard, with the fuel cut. The lap's fuel and time still have it fire at once (named gap).
function psEngineSoundAt(L,i,t){
  const c=hybCurves(),Pe=psEnginePower(L,i,c);
  if(t!=null){
    const T=psStartStopTimes(L,c),S=hybStartStop();
    if(Pe>0){const el=t-T.t0[i],r=S.upAt(T.r0[i],el);if(el>=0&&r!=null)return {rpm:r,thr:0,map:1,spin:true};}
    else{const el=t-T.t0[i],r=el>=0?S.downAt(T.r0[i],el):0;return r>=1?{rpm:r,thr:0,map:1,spin:true}:null;}
  }
  if(!(Pe>0))return null;
  const ne=psOolAt(Pe).ne,Te=Pe/(Math.max(ne,1)*Math.PI/30),thr=clamp(Te/Math.max(1,psOol().tqAt(ne)),0,1);
  return {rpm:ne,thr,map:steadyMapAt(ne,thr)};
}
// Per replay point (build 401): when the engine was last started (on) or stopped (off) (t0, the lap's clock, a moment
// before the lap's start when it was the last lap's) and its speed then (r0: where the run-down had it, or the speed it ran at).
function psStartStopTimes(L,c){
  if(L._psSS)return L._psSS;
  const R=L.replay,n=R.tAt.length,S=hybStartStop(),on=new Uint8Array(n),ne=new Float32Array(n);
  for(let i=0;i<n;i++){const Pe=psEnginePower(L,i,c);on[i]=Pe>0?1:0;ne[i]=Pe>0?psOolAt(Pe).ne:0;}
  const t0=new Float64Array(n),r0=new Float32Array(n);
  let k=0;while(k<n&&on[k]===on[0])k++;
  if(k<n){   // walk twice round from a change, so the first points carry the last lap's
    let tc=0,rc=0,prevNe=0;
    for(let q=0;q<2*n;q++){const i=(k+q)%n,p=(i+n-1)%n;
      if(on[i]!==on[p]){tc=R.tAt[i];
        if(on[i]){let off=tc-t0[p];if(off<0)off+=L.lap;rc=S.downAt(r0[p],off);}else rc=prevNe;}
      if(on[i])prevNe=ne[i];
      t0[i]=tc;r0[i]=rc;
    }
  }else for(let i=0;i<n;i++)t0[i]=-1e9;
  // a change in the last lap: its clock a lap before this one's
  for(let i=0;i<n;i++)if(t0[i]>R.tAt[i])t0[i]-=L.lap;
  return (L._psSS={t0,r0});
}
// The driveline line of the VEHICLE summary.
function psDrivelineLine(v){
  const hy=engine.hy,V=psParams(hy).busV;
  return '<br>'+tr('eCVT (POWER-SPLIT)')+' • '+tr('Reduction')+' <b>'+v.finalDrive.toFixed(2)+':1</b> ('+tr('matched')+' '+v.reductionMatched.toFixed(2)+':1) • MG1 '+
    Math.round(motorMaxTorque(hy.mg1,100,V,60))+' Nm • MG2 '+Math.round(motorMaxTorque(hy.motor,100,V,60))+' Nm';
}
// The engine's speed at full throttle for an MG2 speed (rpm), off the curves: the bench's SPORT mode holds it there.
function psEngineRpmAt(n2){
  const c=hybCurves(),R=c.eng;
  if(n2<=R[0].rpm)return c.ne[0];
  for(let i=1;i<R.length;i++)if(n2<=R[i].rpm)return c.ne[i-1]+(c.ne[i]-c.ne[i-1])*(n2-R[i-1].rpm)/(R[i].rpm-R[i-1].rpm);
  return c.ne[c.ne.length-1];
}
