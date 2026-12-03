// ====== ELECTRIC PRESETS: the three Teslas (build 183, step 2.5b of plans/hybrid-electric/) ======
// Decision 10: the Model 3 RWD (one motor), the Model Y Long Range (two: a magnet motor at the rear, an induction motor
// at the front) and the Model S Plaid (three: two at the rear, one per wheel, and one at the front), as factory engines
// and real cars. They live in their own tables, joined to the combustion ones only where a player picks a car or an
// engine (FACTORY_ENGINES, FACTORY_CARS): the suite's sweeps over VEHICLE_PRESETS and PRESETS are combustion checks.
//
// What is matched, as the combustion cars are matched (tests/test41.mjs): mass, drag, frontal area, tyres, the
// reduction and the governed top speed, the pack (chemistry, cells in series, capacity, year) and each motor's
// torque or power, set from the published figures: the Model 3 RWD's 420 Nm, the Model Y's 326 Nm rear and 219 Nm front,
// the Plaid's 295 kW a motor (the inverter's current is what matches a torque: build 293, with the stator sized from the
// flux, took the Model 3's from 1000 to 950 A and the Model Y rear's from 720 to 700; build 302, the circuit solved under load,
// to 850 and 640 A). What is derived and checked against the published figures
// (tests/test101.mjs): the 0-100 and the top speed. The rear magnet motor is the Model 3's as MotorXP measured it
// (src/js/electric.js); the front induction unit of the Model 3 and Model Y is sized to its published 219 Nm and
// 137 kW at 6380 rpm on 320 V; the Plaid's three are carbon-sleeved magnet motors (the sleeve is what lets a rotor this
// size reach 20,000 rpm), each sized to its rated 295 kW with the turns for the ~1,420 Nm the three are credited with
// together. The Plaid's rear has no differential: a motor per wheel gives each its own torque, modelled with independent
// dual-rear active torque vectoring (v.dualRearTV / evRearTorqueVector in src/js/electric-car.js).
// The stator's outside diameter (build 314): the Model 3's 225 mm is MotorXP's teardown, and the Model Y and the Plaid's
// magnet motors are taken to share its lamination (PROBABLE). The others are unpublished and carry the bore over 0.67 they
// had until then (PROBABLE): the Model Y's front induction motor 210, and the hybrids' motors 226-301 (HYB_ENGINE_PRESETS).
const EV_ENGINE_PRESETS=[
  {cat:'Electric',name:'Tesla Model 3 RWD drive (2021, LFP)',engine:{type:'electric',evMotorType:'pm',evRotorD:150,evStatorOD:225,evStack:134,evPoles:6,evTurns:12,
    evMagnet:'ndfeb',evRetention:'bridges',evCooling:'spray',evMaxRpm:18000,evInverter:'sic',evAmps:850,evRearCount:1,evFront:'none',
    evChem:'lfp',evSeries:106,evKWh:60,evYear:2021,evMaker:'tesla'}},
  {cat:'Electric',name:'Tesla Model Y Long Range drive (2022, dual motor)',engine:{type:'electric',evMotorType:'pm',evRotorD:150,evStatorOD:225,evStack:134,evPoles:6,evTurns:12,
    evMagnet:'ndfeb',evRetention:'bridges',evCooling:'spray',evMaxRpm:18000,evInverter:'sic',evAmps:640,evRearCount:1,
    evFront:'im',evFrontD:140,evFrontOD:210,evFrontStack:110,evFrontPoles:4,evFrontTurns:20,evFrontAmps:520,
    evChem:'nca',evSeries:96,evKWh:78,evYear:2022,evMaker:'tesla'}},
  {cat:'Electric',name:'Tesla Model S Plaid drive (2021, three motors)',engine:{type:'electric',evMotorType:'pm',evRotorD:150,evStatorOD:225,evStack:134,evPoles:6,evTurns:16,
    evMagnet:'ndfebDy',evRetention:'sleeve',evCooling:'spray',evMaxRpm:20000,evInverter:'sic',evAmps:900,evRearCount:2,
    evFront:'pm',evFrontD:150,evFrontOD:225,evFrontStack:134,evFrontPoles:6,evFrontTurns:16,evFrontAmps:900,
    evChem:'ncaP',evSeries:110,evKWh:100,evYear:2021,evMaker:'tesla-plaid'}}
];
// real: the maker's 0-100 (s) and top speed (km/h, governed on all three). fit.fd is the published reduction (the owner's
// manuals: 9.03 the Model 3 and Y, 7.56 on all three of the Plaid's units, each of its motors rated 295 kW).
const EV_VEHICLE_PRESETS=[
  {cat:'Electric',name:'Tesla Model 3 RWD (2021)',engine:'Tesla Model 3 RWD drive (2021, LFP)',chassis:'sedan',
   body:{kg:1701,cd:0.23,area:2.22,wb:2.875,fWt:0.47},fit:{drive:'rwd',tire:'premium',tw:235,ta:45,wheel:18,brake:'steel',rotor:320,susp:'comfort',diff:'open',fd:9.03},
   real:{t100:6.1,top:225,limited:true},unsure:['fWt']},
  {cat:'Electric',name:'Tesla Model Y Long Range (2022)',engine:'Tesla Model Y Long Range drive (2022, dual motor)',chassis:'suv',
   body:{kg:1979,cd:0.23,area:2.56,wb:2.89,fWt:0.49},fit:{drive:'awd',tire:'premium',tw:255,ta:45,wheel:19,brake:'steel',rotor:335,susp:'comfort',diff:'open',fd:9.03},
   real:{t100:5.0,top:217,limited:true},unsure:['area','fWt']},
  // rollout: Tesla's 2.1 s 0-100 km/h has the 1 ft rollout subtracted (EV Database, ev-database.org/car/1405; InsideEVs.de 505650)
  {cat:'Electric',name:'Tesla Model S Plaid (2021)',engine:'Tesla Model S Plaid drive (2021, three motors)',chassis:'sedan',
   body:{kg:2162,cd:0.208,area:2.34,wb:2.96,fWt:0.48},fit:{drive:'awd',tire:'sport',tw:295,twF:265,ta:30,wheel:21,brake:'big',rotor:380,susp:'sport',diff:'clsd',fd:7.56},
   real:{t100:2.1,top:322,limited:true,rollout:true},note:'0-100 is Tesla\'s figure, which takes a one-foot rollout off the start',unsure:['area','fWt']}
];
// Hybrids (build 186, step 3 of the plan; decision 14). The Hyundai Ioniq Hybrid (2016): a 1.6 GDi Atkinson-cycle four
// (Kappa, 72 x 97 mm, 13:1, 105 PS at 5700 rpm, 147 Nm) with a 32 kW / 170 Nm P2 motor between its clutch and its
// six-speed DCT, and a 1.56 kWh, 240 V lithium-polymer pack: 104 kW and 265 Nm together. The motor is sized to those
// figures (src/js/hybrid.js, HYB_DEFAULT; the motors' turns are not published: each is the count that gives the published
// torque, re-matched in build 292 when the magnets' flux became derived, and in build 293 when the teeth and yoke were sized from
// it, and in build 302 when the circuit was solved under load: the Ioniq's 28 -> 33 -> 30, the Prius's MG2 100 -> 95 ->
// 103 -> 92, the Qashqai's 26 -> 24 -> 26 -> 23, the 330e's 48 -> 46 -> 55 -> 50);
// the engine is its geometry, which on the model's cams (none is an Atkinson
// cam yet) makes ~116 hp, not 104 (tests/test103.mjs checks the car both as built and matched to the published power).
const HYB_ENGINE_PRESETS=[
  {cat:'Hybrid',name:'Hyundai Kappa 1.6 GDi + P2 (Ioniq Hybrid)',real:{hp:103.6,hpRpm:5700,tq:147,tqRpm:4000,motorKW:32,motorNm:170,sysKW:104,sysNm:265},
   unsure:['stator','redline','cam'],engine:{type:'petrol4',radiator:'large',oilCooler:true,cylinders:4,bore_mm:72,stroke_mm:97,compression:13,redline:6250,intake:'na',injector:'direct',vvt:true,
    egr:'cooled',cam:'stock',valves:4,octane:95,airFilter:'stock',exhaust:'stock',cat:'stock',intakeSys:'efi',hyMode:'p2',hyDeploy:'eco',
    evMotorType:'pm',evRotorD:200,evStatorOD:301,evStack:40,evPoles:12,evTurns:30,evMagnet:'ndfeb',evRetention:'bridges',evCooling:'jacket',evMaxRpm:8000,
    evInverter:'igbt',evAmps:400,evRearCount:1,evFront:'none',evChem:'liHEV',evSeries:64,evKWh:1.56,evYear:2016}},
  // The Toyota Prius, 4th generation (2016; build 189, step 3.3): the 2ZR-FXE, a 1.8 port-injected Atkinson-cycle four
  // (80.5 x 88.3 mm, 13.0:1, 72 kW at 5200 rpm, 142 Nm at 3600), in the P610 power-split transaxle (src/js/power-split.js)
  // with a 53 kW / 163 Nm MG2 and a 1.31 kWh NiMH pack of 28 modules (201.6 V): 90 kW together (Toyota GB's
  // technical specification).
  {cat:'Hybrid',name:'Toyota 2ZR-FXE 1.8 + power-split (Prius)',real:{hp:96.6,hpRpm:5200,tq:142,tqRpm:3600,motorKW:53,motorNm:163,sysKW:90},
   unsure:['stator','valvetrain','redline'],engine:{valvetrain:'dohc-roller',type:'petrol4',radiator:'large',oilCooler:true,cylinders:4,bore_mm:80.5,stroke_mm:88.3,compression:13,redline:5500,intake:'na',injector:'port',vvt:true,
    egr:'cooled-full',cam:'atkinson',valves:4,octane:95,airFilter:'stock',exhaust:'stock',cat:'stock',intakeSys:'efi',hyMode:'ps',hyDeploy:'full',
    evMotorType:'pm',evRotorD:150,evStatorOD:226,evStack:60,evPoles:8,evTurns:92,evMagnet:'ndfeb',evRetention:'bridges',evCooling:'jacket',evMaxRpm:17000,
    evInverter:'igbt',evAmps:100,evRearCount:1,evFront:'none',evChem:'nimhHEV',evSeries:168,evKWh:1.31,evYear:2016}},
  // The Nissan Qashqai e-POWER (2022; build 193, step 3.4): a series hybrid. The KR15DDT, a 1.5 turbo three (84 x 90.1 mm,
  // variable compression 8-14:1: compression 14 with the VC-T part, build 484), 116 kW (158 PS), drives a generator only; a 140 kW /
  // 330 Nm motor drives the front wheels through one reduction, with a 2.1 kWh pack (Nissan; UK press release).
  {cat:'Hybrid',name:'Nissan KR15DDT 1.5 VC-T + series (Qashqai e-POWER)',real:{hp:155.6,hpRpm:5000,tq:250,tqRpm:2400,motorKW:140,motorNm:330},
   unsure:['stator','redline','boost'],engine:{type:'petrol4',radiator:'large',oilCooler:true,cylinders:3,bore_mm:84,stroke_mm:90.1,compression:14,vcr:true,redline:5600,intake:'turbo',boost_bar:0.4,turboSize:'small',
    injector:'direct',vvt:true,cam:'stock',valves:4,octane:95,airFilter:'stock',exhaust:'stock',cat:'stock',intakeSys:'efi',hyMode:'series',hyDeploy:'full',
    evMotorType:'pm',evRotorD:160,evStatorOD:241,evStack:100,evPoles:8,evTurns:23,evMagnet:'ndfeb',evRetention:'bridges',evCooling:'jacket',evMaxRpm:14000,
    evInverter:'igbt',evAmps:450,evRearCount:1,evFront:'none',evChem:'liHEV',evSeries:96,evKWh:2.1,evYear:2021}},
  // The BMW 330e (G20, 2020; build 194, step 3.5a): a plug-in P2. The B48, a 2.0 turbo four (82 x 94.6 mm, 10.2:1, 135 kW,
  // 300 Nm), with an 80 kW / 265 Nm motor in its eight-speed automatic's bellhousing (XtraBoost: the motor's full 80 kW,
  // 215 kW together), and a 12 kWh pack under the rear seat. The tune holds the charge between 12% and 95% (~10 kWh
  // usable, BMW's net figure ~10.4) and sustains it at 15%.
  {cat:'Hybrid',name:'BMW B48 2.0 turbo + P2 plug-in (330e)',real:{hp:181.5,hpRpm:5000,tq:300,tqRpm:1350,motorKW:80,motorNm:265,sysKW:215},
   unsure:['stator','redline','boost','pack'],engine:{valvetrain:'dohc-roller',type:'petrol4',radiator:'large',oilCooler:true,cylinders:4,bore_mm:82,stroke_mm:94.6,compression:10.2,redline:6500,intake:'turbo',boost_bar:0.4,turboSize:'small',
    injector:'direct',vvt:true,cam:'stock',valves:4,octane:95,airFilter:'stock',exhaust:'stock',cat:'stock',intakeSys:'efi',hyMode:'p2',hyDeploy:'full',hyPlug:true,
    hyTune:{rpm:4000,map:Array(20).fill(100),regen:'high',lps:true,evKmh:0,evKw:0,socLo:12,socT:15,socHi:95},
    evMotorType:'pm',evRotorD:200,evStatorOD:301,evStack:60,evPoles:12,evTurns:50,evMagnet:'ndfeb',evRetention:'bridges',evCooling:'jacket',evMaxRpm:7500,
    evInverter:'igbt',evAmps:250,evRearCount:1,evFront:'none',evChem:'ncaP',evSeries:96,evKWh:12,evYear:2020}},
  // The Porsche 918 Spyder (2013; build 195, step 3.5b): a plug-in with a motor at each end. The 4.6 V8 (95 x 81 mm, 447 kW
  // at 8700 rpm, 540 Nm at 6700, to 9150), a 115 kW motor between it and the seven-speed PDK, a 95 kW motor driving the
  // front axle through its own reduction (declutched past its top speed), and a 6.8 kWh pack of 312 cells: 652 kW and 1280
  // Nm together (Porsche). Neither motor's torque, nor the front's reduction, is published. Its fit's drive is the
  // axle the PDK turns, the rear (build 279); the front motor makes the car all-wheel drive.
  {cat:'Hybrid',name:'Porsche 4.6 V8 + P2 + front motor (918 Spyder)',real:{hp:599.4,hpRpm:8700,tq:540,tqRpm:6700,motorKW:115,frontKW:95,sysKW:652,sysNm:1280},
   unsure:['silencer','stator','compression','cam','motor torques','front reduction','pack cooling'],engine:{type:'petrol4',radiator:'large',oilCooler:true,cylinders:8,layout:'v',bore_mm:95,stroke_mm:81,compression:13.0,redline:9150,intake:'na',
    injector:'direct',vvt:true,cam:'race',valves:4,valveMat:'titanium',valveSpring:'race',octane:98,airFilter:'perf',exhaust:'race',silencer:'absorptive',cat:'stock',intakeSys:'efi',runner:'variable',
    hyMode:'p2',hyDeploy:'full',hyPlug:true,hyTune:{rpm:4000,map:Array(20).fill(100),regen:'high',lps:true,evKmh:0,evKw:0,socLo:15,socT:20,socHi:95},
    evMotorType:'pm',evRotorD:150,evStatorOD:226,evStack:80,evPoles:8,evTurns:30,evMagnet:'ndfeb',evRetention:'bridges',evCooling:'jacket',evMaxRpm:16000,
    evInverter:'igbt',evAmps:350,evRearCount:1,evFront:'pm',evFrontD:150,evFrontOD:226,evFrontStack:100,evFrontPoles:8,evFrontTurns:30,evFrontAmps:250,evFrontFd:0,
    evChem:'liHEV',evSeries:104,evKWh:6.8,evYear:2013,evPackCool:'liquid_hev'}}
];
const HYB_VEHICLE_PRESETS=[
  {cat:'Hybrid',name:'Hyundai Ioniq Hybrid (2016)',engine:'Hyundai Kappa 1.6 GDi + P2 (Ioniq Hybrid)',chassis:'hatch',
   body:{kg:1370,cd:0.24,area:2.22,wb:2.70,fWt:0.60},fit:{drive:'fwd',tire:'eco',tw:195,ta:65,wheel:15,brake:'steel',rotor:280,susp:'comfort',gears:6,gearbox:'dct',diff:'open'},
   real:{t100:10.8,top:185,limited:true},unsure:['kg','fWt']},
  // MG2 to the wheels 10.84:1 (65:17 to the counter gear, 2.834 differential), 195/65 R15 tyres, Cd 0.24, 1375 kg;
  // 0-100 km/h 10.6 s and 180 km/h (Toyota GB).
  {cat:'Hybrid',name:'Toyota Prius (2016)',engine:'Toyota 2ZR-FXE 1.8 + power-split (Prius)',chassis:'hatch',
   body:{kg:1375,cd:0.24,area:2.18,wb:2.70,fWt:0.60},fit:{drive:'fwd',tire:'eco',tw:195,ta:65,wheel:15,brake:'steel',rotor:255,susp:'comfort',diff:'open',fd:10.84},
   real:{t100:10.6,top:180,limited:true},unsure:['area','fWt']},
  // 1612 kg, Cd 0.32; 0-100 km/h 7.9 s and 170 km/h governed (Nissan UK); its reduction is not published, so it is matched.
  {cat:'Hybrid',name:'Nissan Qashqai e-POWER (2022)',engine:'Nissan KR15DDT 1.5 VC-T + series (Qashqai e-POWER)',chassis:'hatch',
   body:{kg:1612,cd:0.32,area:2.50,wb:2.67,fWt:0.60},fit:{drive:'fwd',tire:'premium',tw:235,ta:55,wheel:18,brake:'steel',rotor:320,susp:'comfort',diff:'open'},
   real:{t100:7.9,top:170,limited:true},unsure:['area','fWt','tyres']},
  // 1740 kg (EU, without driver), rear-drive, 8-speed automatic; 0-100 km/h 5.9 s with XtraBoost, 230 km/h governed; WLTP
  // electric range 59-66 km and 1.6-1.9 L/100 km weighted (BMW, by trim).
  {cat:'Hybrid',name:'BMW 330e (2020)',engine:'BMW B48 2.0 turbo + P2 plug-in (330e)',chassis:'sedan',
   body:{kg:1740,cd:0.26,area:2.20,wb:2.85,fWt:0.50},fit:{drive:'rwd',tire:'sport',tw:225,ta:45,wheel:18,brake:'steel',rotor:330,susp:'comfort',gears:8,gearbox:'auto',diff:'open'},
   real:{t100:5.9,top:230,limited:true},unsure:['area','fWt','cd']},
  // 1674 kg (DIN), all-wheel drive through the front motor, seven-speed PDK; 0-100 km/h 2.6 s, 0-200 7.2 s, 0-300 19.9 s,
  // 345 km/h (Porsche); Nordschleife 6:57 (Weissach package, 2013).
  {cat:'Hybrid',name:'Porsche 918 Spyder (2013)',engine:'Porsche 4.6 V8 + P2 + front motor (918 Spyder)',chassis:'hyper',
   body:{kg:1674,cd:0.35,area:1.95,wb:2.73,fWt:0.43},fit:{drive:'rwd',tire:'semi',tw:325,ta:30,wheel:21,twF:265,brake:'carbon',rotor:410,susp:'race',gears:7,gearbox:'dct',diff:'clsd'},
   real:{t100:2.6,t200:7.2,top:345,limited:false},unsure:['cd','area','fWt','tyres']}
];
// What a player picks from: the combustion tables, then the electric and hybrid ones.
const FACTORY_ENGINES=PRESETS.concat(EV_ENGINE_PRESETS,HYB_ENGINE_PRESETS), FACTORY_CARS=VEHICLE_PRESETS.concat(EV_VEHICLE_PRESETS,HYB_VEHICLE_PRESETS);
// The editor's redline range per type admits every factory engine of that type (build 501, Q10): a range narrower than a
// maker's own redline clamped the Radical (10,500 rpm) to 9,500 and the Trabant (4,500) to 5,500 when they loaded.
for(const p of PRESETS){const t=ENGINE_TYPE[p.engine.type||'petrol4'],r=p.engine.redline;
  if(t&&r>0){t.redMin=Math.min(t.redMin,r);t.redMax=Math.max(t.redMax,r);}}
// A real engine's STOCK radiator is its maker's, sized for the engine's rated power (build 219). The reliability index
// reads it as engine.radHp; it travels with the design, so a modified factory engine is judged against its own radiator.
for(const p of FACTORY_ENGINES)if(p.real&&p.real.hp>0&&p.engine.radHp==null)p.engine.radHp=p.real.hp;
// Its springs, likewise, are its maker's, sized for its own redline (build 234; see SPRING_FLOAT_MARGIN).
for(const p of FACTORY_ENGINES)if(p.real&&p.engine.springRpm==null)p.engine.springRpm=p.engine.redline||DEFAULT_ENGINE.redline;
// Its valves are its maker's too, where a source gives them (build 287: ENGINE_VALVES, engine-options-presets.js).
for(const p of FACTORY_ENGINES){const v=ENGINE_VALVES[p.name];if(v&&p.engine.ivValve_mm==null){p.engine.ivValve_mm=v.iv;p.engine.evValve_mm=v.ev;}}
// And its cam, where a full card is found (build 427: ENGINE_CAMS).
for(const p of FACTORY_ENGINES){const c=ENGINE_CAMS[p.name];if(c&&p.engine.camDur_deg==null){p.engine.camDur_deg=+camCardDur(c).toFixed(1);p.engine.camLsa_deg=c.lsa;p.engine.camLift_mm=+(c.lift*25.4).toFixed(2);}}
// And its water-to-air charge cooler, where the maker fits one (build 478: ENGINE_W2A).
for(const p of FACTORY_ENGINES)if(ENGINE_W2A[p.name]&&!p.engine.icPart)p.engine.icPart=normPart({id:'w2a',kind:'intercooler',type:'water',name:'WATER-TO-AIR',...W2A_START});
const FACTORY_ENGINE_CATS=PRESET_CATS.concat(['Electric','Hybrid']), FACTORY_CAR_CATS=VEHICLE_CATS.concat(['Electric','Hybrid']);
