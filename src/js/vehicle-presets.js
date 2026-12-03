// ====== VEHICLE LAYER (feature A) ======
// Chassis archetypes: mass is the rolling platform WITHOUT the engine (kg); the engine's mass
// is estimated from its spec and added. area = frontal area (m²), cd = base drag coefficient,
// wb = wheelbase (m), cg = centre-of-gravity height (m), fWt = static front weight fraction,
// track = track width (m: how far apart the wheels on an axle are, which sets the lateral load
// transfer — build 109, in place of a fitted mechanical-grip factor), drive = default driven layout, aero = how much downforce the
// body can carry (a formula car a lot, a truck little), cost = chassis price.
// Each chassis carries a `fit`: the coherent factory-spec parts it ships with (tyres, wheels,
// brakes, suspension, aero, weight, gearbox). Selecting a chassis applies its fit so every car is
// a believable whole — a kei car on skinny eco tyres & steel discs, a hypercar on wide tyres and
// carbon-ceramics — which the user can then tune from.
// Since build 223 a class is the median real car of that class, not a hand-set guess: tools/class-medians.mjs reads
// every real combustion car in VEHICLE_PRESETS as the sim builds it with its own engine, and gives each class the
// median of its cars' platform mass (curb mass less the factory engine), Cd, frontal area, wheelbase and front weight
// share, and the most common of their drive, tyres, brakes, suspension, gearbox, diff and aero (none: a real car's Cd
// carries its factory spoilers, so no real car is fitted a kit, and neither is its class). test134 checks the table
// still matches its cars. Kept by hand: CG height, track width, the aero factor, the price, the default gearing and the
// geometry (not published car by car), and three classes with fewer than 3 real cars — GT, prototype, open-wheeler.
const CHASSIS={
  kei:      {label:'KEI CAR',          mass:700,area:1.8,cd:0.36,wb:2.292,cg:0.52,fWt:0.605,track:1.30,drive:'fwd',aero:0.4,cost:5000,
             fit:{tire:'eco',  tw:165,ta:60,wheel:15,brake:'steel',  rotor:250,susp:'comfort', aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:5,gearing:44,gearbox:'manual',diff:'open',geoF:'strut',geoR:'twist'}},
  hatch:    {label:'HOT HATCH',        mass:983,area:2.12,cd:0.33,wb:2.62,cg:0.52,fWt:0.62,track:1.53,drive:'fwd',aero:0.6,cost:8000,
             fit:{tire:'sport',tw:195,ta:45,wheel:16,brake:'slotted',rotor:280,susp:'sport',   aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:6,gearing:50,gearbox:'manual',diff:'open',geoF:'strut',geoR:'twist'}},
  roadster: {label:'LIGHT ROADSTER',   mass:735,area:1.585,cd:0.37,wb:2.305,cg:0.46,fWt:0.51,track:1.42,drive:'rwd',aero:0.6,cost:9000,
             fit:{tire:'sport',tw:205,ta:55,wheel:16,brake:'slotted',rotor:280,susp:'sport',   aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:6,gearing:52,gearbox:'manual',diff:'open',geoF:'wishbone',geoR:'wishbone'}},
  coupe:    {label:'SPORTS COUPE',     mass:1222,area:1.94,cd:0.32,wb:2.575,cg:0.48,fWt:0.53,track:1.55,drive:'rwd',aero:0.8,cost:11000,
             fit:{tire:'sport',tw:245,ta:45,wheel:17,brake:'slotted',rotor:320,susp:'sport',   aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:6,gearing:52,gearbox:'manual',diff:'clsd',geoF:'strut',geoR:'multilink'}},
  sedan:    {label:'SPORTS SEDAN',     mass:1397,area:2.17,cd:0.31,wb:2.81,cg:0.52,fWt:0.521,track:1.56,drive:'rwd',aero:0.7,cost:12000,
             fit:{tire:'sport',tw:255,ta:40,wheel:18,brake:'slotted',rotor:345,susp:'sport',   aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:6,gearing:56,gearbox:'manual',diff:'clsd',geoF:'strut',geoR:'multilink'}},
  muscle:   {label:'MUSCLE CAR',       mass:1455,area:2.175,cd:0.39,wb:2.744,cg:0.50,fWt:0.545,track:1.60,drive:'rwd',aero:0.5,cost:13000,
             fit:{tire:'sport',tw:275,ta:40,wheel:19,brake:'big',    rotor:370,susp:'sport',   aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:6,gearing:48,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'solid'}},
  rally:    {label:'RALLY AWD HATCH',  mass:1338,area:2.1,cd:0.34,wb:2.56,cg:0.52,fWt:0.6,track:1.52,drive:'awd',aero:0.7,cost:14000,
             fit:{tire:'sport',tw:225,ta:45,wheel:17,brake:'big',    rotor:330,susp:'sport',   aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:6,gearing:50,gearbox:'manual',diff:'clsd',geoF:'strut',geoR:'strut'}},
  gt:       {label:'GRAND TOURER',      mass:1580,area:2.15,cd:0.30,wb:2.90,cg:0.48,fWt:0.52,track:1.63,drive:'rwd',aero:0.9,cost:20000,
             fit:{tire:'sport',tw:265,ta:35,wheel:19,brake:'big',    rotor:350,susp:'coilover',aF:'splitter',aR:'lip', aFl:'none',     weight:'none',  gears:7,gearing:58,gearbox:'dct',diff:'clsd',geoF:'wishbone',geoR:'multilink'}},
  super:    {label:'MID-ENGINE SUPER', mass:1259,area:1.95,cd:0.348,wb:2.575,cg:0.44,fWt:0.42,track:1.67,drive:'rwd',aero:1.2,cost:30000,
             fit:{tire:'sport',tw:305,ta:30,wheel:20,brake:'big',    rotor:375,susp:'sport',   aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:6,gearing:54,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'}},
  hyper:    {label:'CARBON HYPERCAR',  mass:1144,area:1.825,cd:0.35,wb:2.684,cg:0.44,fWt:0.42,track:1.70,drive:'rwd',aero:1.6,cost:60000,
             fit:{tire:'sport',tw:335,ta:35,wheel:18,brake:'carbon', rotor:355,susp:'coilover',aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:6,gearing:56,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'}},
  proto:    {label:'TRACK PROTOTYPE',   mass:620, area:1.55,cd:0.60,wb:2.80,cg:0.32,fWt:0.46,track:1.75,drive:'rwd',aero:3.0,cost:45000,
             fit:{tire:'slick',tw:305,ta:30,wheel:18,brake:'carbon', rotor:380,susp:'race',    aF:'wing',    aR:'wing',aFl:'diffuser', weight:'race',  gears:6,gearing:50,gearbox:'sequential',diff:'spool',geoF:'wishbone',geoR:'wishbone',
               // its rear wing (build 415, kitWing): an LMP2-sized two-element wing, ~1.6 m wide (the 2017 cars' box) and
               // ~450 mm main plane and flap together. PROBABLE: read from the cars, not from the ACO's text; angle and camber
               // are a high-downforce setting, unsourced. The front kit wing is the PARTS page's starting wing.
               wingR:{span_mm:1600,chord_mm:450,angle_deg:10,camber_pct:8,plate_mm:300}}},
  pickup:   {label:'PICKUP TRUCK',     mass:2392,area:3.5,cd:0.42,wb:3.683,cg:0.68,fWt:0.57,track:1.75,drive:'rwd',aero:0.2,cost:11000,
             fit:{tire:'eco',  tw:265,ta:70,wheel:18,brake:'hd',     rotor:350,susp:'comfort', aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:8,gearing:42,gearbox:'auto',diff:'open',geoF:'wishbone',geoR:'solid'}},
  suv:      {label:'PERFORMANCE SUV',  mass:2105,area:2.93,cd:0.38,wb:2.916,cg:0.66,fWt:0.55,track:1.65,drive:'awd',aero:0.4,cost:16000,
             fit:{tire:'sport',tw:295,ta:45,wheel:20,brake:'big',    rotor:390,susp:'sport',   aF:'none',    aR:'none',aFl:'none',     weight:'none',  gears:8,gearing:48,gearbox:'auto',diff:'clsd',geoF:'wishbone',geoR:'multilink'}},
  // build 199: a narrow open-wheeler with little aero (the BAC Mono), which neither the winged prototype nor a roadster is
  openwheel:{label:'OPEN-WHEELER',      mass:430, area:1.15,cd:0.55,wb:2.60,cg:0.30,fWt:0.42,track:1.45,drive:'rwd',aero:1.0,cost:40000,
             fit:{tire:'slick',tw:240,ta:40,wheel:15,brake:'big',    rotor:300,susp:'race',    aF:'none',    aR:'none',aFl:'undertray',weight:'race',  gears:6,gearing:50,gearbox:'sequential',diff:'clsd',geoF:'wishbone',geoR:'wishbone'}}
};
// Real cars, paired with their factory engine from PRESETS. A chassis archetype is a class; a real car
// is one member of it with its own BODY: curb mass (kg, with the engine and fluids), the measured
// drag coefficient of the car as sold (its factory spoilers are part of that number, so the fit
// carries no extra aero parts), frontal area (m²), wheelbase (m) and static front weight share. The
// archetype still supplies what is not published car by car: its mechanical grip, and the CG height of a car without
// h, its overall height in m (build 251: the CG is CG_ROOF_RATIO × h, from NHTSA's measured cars).
// h source (build 251): the maker's overall height as each car's English Wikipedia spec box gives it. Where it gives
// only a range over trims or a generation-wide figure, h is the lowest (the sporting trims sit lowest) and is unsure.
// tf, tr (build 252): the front and rear track, in m, of a car SUSP_REAL does not list, from auto-data.net (each car's
// own page) and Wikipedia; a sibling trim's or a disputed figure is unsure. Batch 2 (build 252): the NA Sports, Kei &
// City and Compact Turbo cars. Batch 3 (build 253): the rest, auto-data.net only. No h (class CG): Ferrari Dino 246,
// Buick GNX, Sierra RS Cosworth, F-150 Raptor (no verified figure: the Raptor's page was the plain F-150's); never the
// roofless Atom, Mono and SR3, whose height is a roll hoop's (no published track either).
// Fit is the factory fitment, driven-axle tyre for staggered setups; omitted fields take the
// archetype's. real = the maker's 0-100 km/h (s) and top speed (km/h); limited = the top speed is a
// governor, which the model does not have. unsure = inputs from secondary sources, worth checking.
const VEHICLE_PRESETS=[
  {cat:'Kei & City',name:'Suzuki Alto Works (HA36S, 2015)',engine:'Suzuki K6A turbo (Alto Works)',chassis:'kei',
   body:{kg:670,cd:0.36,area:1.80,wb:2.46,fWt:0.62,h:1.500},fit:{drive:'fwd',tire:'eco',tw:165,ta:55,wheel:15,brake:'steel',rotor:250,susp:'comfort',gears:5,gearbox:'manual',diff:'open'},
   real:{t100:11.0,top:140,limited:true},note:'0-100 is a road-test midpoint, not a factory figure',unsure:['cd','area','fWt']},
  {cat:'Kei & City',name:'Toyota Aygo 1.0 (2014)',engine:'Toyota 1KR-FE (Aygo 1.0)',chassis:'kei',
   body:{kg:840,cd:0.30,area:2.00,wb:2.34,fWt:0.63,h:1.460},fit:{drive:'fwd',tire:'eco',tw:165,ta:65,wheel:14,brake:'steel',rotor:250,susp:'comfort',gears:5,gearbox:'manual',diff:'open'},
   // t100 14.2 s, top 160 km/h (99 mph): Toyota UK launch press release (2014) and Toyota France tech sheet 06/2014,
   // 5-speed manual column; the x-shift AMT is 15.5 s. The model's 10.9 s is the open C5 gap, not the data (Q9).
   real:{t100:14.2,top:160},unsure:['cd','area','fWt']},
  {cat:'Kei & City',name:'Fiat 500 TwinAir 85 (2011)',engine:'Fiat 0.9 TwinAir turbo',chassis:'kei',
   body:{kg:930,cd:0.32,area:2.10,wb:2.30,fWt:0.64,h:1.488},fit:{drive:'fwd',tire:'eco',tw:185,ta:55,wheel:15,brake:'steel',rotor:260,susp:'comfort',gears:5,gearbox:'manual',diff:'open'},
   real:{t100:11.0,top:173},unsure:['area','fWt']},
  {cat:'Compact Turbo',name:'Ford Fiesta 1.0 EcoBoost 125 (2013)',engine:'Ford 1.0 EcoBoost (Fiesta 125)',chassis:'hatch',
   body:{kg:1091,cd:0.33,area:2.12,wb:2.49,fWt:0.63,h:1.453},fit:{drive:'fwd',tire:'eco',tw:195,ta:45,wheel:16,brake:'steel',rotor:260,susp:'comfort',gears:5,gearbox:'manual',diff:'open'},
   real:{t100:9.4,top:196},unsure:['h','area','fWt']},
  {cat:'Compact Turbo',name:'VW Golf GTI (Mk7, 2013)',engine:'VW EA888 2.0 TSI (Golf GTI Mk7)',chassis:'hatch',
   body:{kg:1351,cd:0.32,area:2.19,wb:2.637,fWt:0.61,h:1.435},fit:{drive:'fwd',tire:'sport',tw:225,ta:45,wheel:17,brake:'slotted',rotor:310,susp:'sport',gears:6,gearbox:'manual',diff:'open'},
   real:{t100:6.5,top:246,limited:true},unsure:['h']},
  {cat:'Compact Turbo',name:'Toyota GR Yaris (2020)',engine:'Toyota G16E-GTS (GR Yaris)',chassis:'rally',
   body:{kg:1280,cd:0.34,area:2.10,wb:2.56,fWt:0.60,h:1.455},fit:{drive:'awd',tire:'sport',tw:225,ta:40,wheel:18,brake:'big',rotor:360,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:5.5,top:230,limited:true},unsure:['cd','area','fWt']},
  {cat:'Compact Turbo',name:'Honda Civic Type R (FK8, 2017)',engine:'Honda K20C1 (Civic Type R FK8)',chassis:'hatch',
   body:{kg:1380,cd:0.33,area:2.20,wb:2.70,fWt:0.62,h:1.434},fit:{drive:'fwd',tire:'sport',tw:245,ta:30,wheel:20,brake:'big',rotor:350,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:5.8,top:272},unsure:['cd','area']},
  {cat:'NA Sports',name:'Mazda MX-5 1.6 (NA, 1989)',engine:'Mazda B6-ZE (MX-5 NA)',chassis:'roadster',
   body:{kg:955,cd:0.38,area:1.72,wb:2.265,fWt:0.52,h:1.230},fit:{tc:false,drive:'rwd',tire:'eco',tw:185,ta:60,wheel:14,brake:'steel',rotor:250,susp:'sport',gears:5,gearbox:'manual',diff:'open'},
   real:{t100:8.8,top:195},unsure:['h']},
  {cat:'NA Sports',name:'Toyota Corolla Levin GT-APEX (AE86)',engine:'Toyota 4A-GE (AE86)',chassis:'coupe',
   body:{kg:940,cd:0.38,area:1.75,wb:2.40,fWt:0.53,h:1.335},fit:{tc:false,drive:'rwd',tire:'eco',tw:185,ta:70,wheel:13,brake:'steel',rotor:250,susp:'sport',gears:5,gearbox:'manual',diff:'open'},
   real:{t100:8.5,top:200},unsure:['cd','area','t100','top']},
  {cat:'NA Sports',name:'Honda S2000 (AP1, 2000)',engine:'Honda F20C (S2000 AP1)',chassis:'roadster',
   body:{kg:1250,cd:0.33,area:1.80,wb:2.40,fWt:0.50,h:1.285},fit:{tc:false,drive:'rwd',tire:'sport',tw:225,twF:205,ta:50,wheel:16,brake:'slotted',rotor:300,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:6.2,top:240},unsure:['area']},
  {cat:'NA Sports',name:'BMW M3 (E46, 2000)',engine:'BMW S54 (M3 E46)',chassis:'coupe',
   body:{kg:1495,cd:0.32,area:2.07,wb:2.73,fWt:0.51,h:1.370},fit:{drive:'rwd',tire:'sport',tw:255,twF:225,ta:40,wheel:18,brake:'slotted',rotor:330,susp:'sport',gears:6,gearbox:'manual',diff:'visc'},
   real:{t100:5.2,top:250,limited:true}},
  {cat:'NA Sports',name:'Porsche 911 GT3 (991.2, 2017)',engine:'Porsche 4.0 flat-six (911 GT3 991.2)',chassis:'super',
   body:{kg:1430,cd:0.34,area:2.05,wb:2.457,fWt:0.39,engPos:'rear',h:1.269},fit:{drive:'rwd',tire:'semi',tw:305,twF:245,ta:30,wheel:20,brake:'big',rotor:380,susp:'coilover',gears:7,gearbox:'dct',diff:'clsd',aF:'splitter',aR:'lip'},
   real:{t100:3.4,top:318},unsure:['h','cd','area','aero'],note:'the real car has a fixed rear wing and a front lip; a splitter and lip are the closest parts'},
  {cat:'Turbo Performance',name:'Toyota Supra RZ (A80, 1993)',engine:'Toyota 2JZ-GTE (Supra A80)',chassis:'coupe',
   body:{kg:1570,cd:0.31,area:1.94,wb:2.55,fWt:0.53,h:1.275},fit:{tc:false,drive:'rwd',tire:'sport',tw:255,twF:235,ta:40,wheel:17,brake:'slotted',rotor:320,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:4.9,top:250,limited:true},unsure:['tc','area']},
  {cat:'Turbo Performance',name:'Nissan Skyline GT-R V-spec (R34, 1999)',engine:'Nissan RB26DETT (Skyline GT-R R34)',chassis:'coupe',
   body:{kg:1560,cd:0.36,area:2.00,wb:2.665,fWt:0.56,h:1.360},fit:{tc:false,drive:'awd',tire:'sport',tw:245,ta:40,wheel:18,brake:'big',rotor:320,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:5.0,top:250,limited:true},note:'rated at the JDM 280 PS; road-test cars made more',unsure:['cd','area','fWt','t100']},
  {cat:'Turbo Performance',name:'Subaru Impreza WRX STI (GD, 2004)',engine:'Subaru EJ257 (Impreza WRX STI)',chassis:'rally',
   body:{kg:1495,cd:0.33,area:2.10,wb:2.525,fWt:0.59,h:1.425},fit:{tc:false,drive:'awd',tire:'sport',tw:225,ta:45,wheel:17,brake:'big',rotor:330,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:5.0,top:250,limited:true},unsure:['cd','area','t100','top']},
  {cat:'Turbo Performance',name:'Mitsubishi Lancer Evolution IX (2006)',engine:'Mitsubishi 4G63T (Lancer Evo IX)',chassis:'rally',
   body:{kg:1490,cd:0.34,area:2.10,wb:2.625,fWt:0.61,h:1.450},fit:{tc:false,drive:'awd',tire:'sport',tw:235,ta:45,wheel:17,brake:'big',rotor:320,susp:'sport',gears:5,gearbox:'manual',diff:'clsd'},
   real:{t100:5.0,top:250,limited:true},unsure:['cd','area','t100','top']},
  {cat:'Turbo Performance',name:'Audi RS3 Sportback (8V, 2017)',engine:'Audi 2.5 TFSI (RS3 8V)',chassis:'rally',
   body:{kg:1510,cd:0.34,area:2.15,wb:2.63,fWt:0.60,h:1.411},fit:{drive:'awd',tire:'sport',tw:235,ta:35,wheel:19,brake:'big',rotor:370,susp:'sport',gears:7,gearbox:'dct',diff:'visc'},
   real:{t100:4.1,top:250,limited:true},unsure:['cd','area']},
  {cat:'American V8',name:'Chevrolet Corvette (C6, LS3, 2008)',engine:'GM LS3 (Corvette C6)',chassis:'coupe',
   body:{kg:1450,cd:0.28,area:2.00,wb:2.685,fWt:0.51,h:1.245},fit:{drive:'rwd',tire:'sport',tw:285,twF:245,ta:35,wheel:19,brake:'slotted',rotor:330,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:4.2,top:306},unsure:['area']},
  {cat:'American V8',name:'Chevrolet Corvette Z06 (C6, 2006)',engine:'GM LS7 (Corvette Z06 C6)',chassis:'coupe',
   body:{kg:1420,cd:0.34,area:2.05,wb:2.686,fWt:0.52,h:1.245},fit:{drive:'rwd',tire:'sport',tw:325,twF:275,ta:30,wheel:19,brake:'big',rotor:360,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:3.7,top:318},unsure:['area']},
  {cat:'American V8',name:'Ford Mustang GT (2018)',engine:'Ford Coyote 5.0 (Mustang GT 2018)',chassis:'muscle',
   body:{kg:1705,cd:0.35,area:2.20,wb:2.72,fWt:0.53,h:1.379},fit:{drive:'rwd',tire:'sport',tw:275,twF:255,ta:40,wheel:19,brake:'big',rotor:380,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:4.6,top:250,limited:true},unsure:['h','cd','area','t100']},
  {cat:'American V8',name:'Dodge Challenger SRT Hellcat (2015)',engine:'Dodge 6.2 Hellcat (Challenger SRT)',chassis:'muscle',
   body:{kg:2020,cd:0.38,area:2.40,wb:2.95,fWt:0.57,h:1.450},fit:{drive:'rwd',tire:'sport',tw:275,ta:40,wheel:20,brake:'big',rotor:390,susp:'sport',gears:8,gearbox:'auto',diff:'clsd'},
   real:{t100:3.9,top:320},unsure:['h','cd','area']},
  // Ferrari quoted 1350 kg dry; the body carries a curb mass with fluids
  {cat:'Supercar',era:'1990s',name:'Ferrari F355 Berlinetta (1994)',engine:'Ferrari F129B V8 (F355)',chassis:'super',
   body:{kg:1440,cd:0.33,area:1.85,wb:2.45,fWt:0.42,h:1.171},fit:{tc:false,drive:'rwd',tire:'sport',tw:265,twF:225,ta:40,wheel:18,brake:'slotted',rotor:284,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:4.7,top:295},unsure:['kg','area','fWt']},
  {cat:'Supercar',era:'1990s',name:'Lamborghini Diablo VT (1993)',engine:'Lamborghini 5.7 V12 (Diablo VT)',chassis:'super',
   body:{kg:1700,cd:0.31,area:1.90,wb:2.65,fWt:0.41,h:1.105},fit:{tc:false,drive:'awd',tire:'sport',tw:335,twF:235,ta:35,wheel:17,brake:'big',rotor:330,susp:'sport',gears:5,gearbox:'manual',diff:'visc'},
   real:{t100:4.1,top:325},unsure:['h','kg','area','fWt','t100']},
  // 1138 kg dry; 386 km/h is the production car, 391 with the limiter raised
  {cat:'Supercar',era:'1990s',name:'McLaren F1 (1994)',engine:'BMW S70/2 V12 (McLaren F1)',chassis:'hyper',
   body:{kg:1200,cd:0.32,area:1.79,wb:2.718,fWt:0.42,h:1.140},fit:{tc:false,drive:'rwd',tire:'sport',tw:315,twF:235,ta:45,wheel:17,brake:'big',rotor:332,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:3.2,top:386},unsure:['kg','fWt']},
  {cat:'Supercar',era:'1990s',name:'Porsche 911 Turbo (993, 1995)',engine:'Porsche M64/60 twin-turbo flat-six (911 Turbo 993)',chassis:'super',
   body:{kg:1500,cd:0.34,area:1.95,wb:2.272,fWt:0.38,engPos:'rear',h:1.311},fit:{tc:false,drive:'awd',tire:'sport',tw:285,twF:225,ta:30,wheel:18,brake:'big',rotor:322,susp:'sport',gears:6,gearbox:'manual',diff:'visc'},
   real:{t100:4.5,top:290},unsure:['h','area']},
  // 1365 kg dry
  {cat:'Supercar',era:'2000s',name:'Ferrari Enzo (2002)',engine:'Ferrari F140B V12 (Enzo)',chassis:'hyper',
   body:{kg:1480,cd:0.36,area:1.95,wb:2.65,fWt:0.44,h:1.147},fit:{drive:'rwd',tire:'sport',tw:345,twF:245,ta:35,wheel:19,brake:'carbon',rotor:380,susp:'coilover',gears:6,gearbox:'sequential',diff:'clsd'},
   real:{t100:3.65,top:350},unsure:['kg','cd','area','fWt']},
  // 1380 kg dry
  {cat:'Supercar',era:'2000s',name:'Porsche Carrera GT (2004)',engine:'Porsche 5.7 V10 (Carrera GT)',chassis:'hyper',
   body:{kg:1472,cd:0.40,area:1.86,wb:2.73,fWt:0.42,h:1.166},fit:{drive:'rwd',tire:'sport',tw:335,twF:265,ta:30,wheel:20,brake:'carbon',rotor:380,susp:'coilover',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:3.9,top:330},unsure:['area','fWt']},
  {cat:'Supercar',era:'2000s',name:'Ford GT (2005)',engine:'Ford 5.4 supercharged V8 (Ford GT)',chassis:'super',
   body:{kg:1520,cd:0.355,area:1.90,wb:2.71,fWt:0.43,h:1.125},fit:{drive:'rwd',tire:'sport',tw:315,twF:235,ta:40,wheel:19,brake:'big',rotor:355,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:3.9,top:330},unsure:['area','fWt']},
  // 1665 kg dry
  {cat:'Supercar',era:'2000s',name:'Lamborghini Murciélago LP640 (2006)',engine:'Lamborghini 6.5 V12 (Murciélago LP640)',chassis:'super',
   body:{kg:1750,cd:0.33,area:2.00,wb:2.665,fWt:0.42,h:1.135},fit:{tc:false,drive:'awd',tire:'sport',tw:335,twF:245,ta:30,wheel:18,brake:'big',rotor:380,susp:'sport',gears:6,gearbox:'sequential',diff:'visc'},
   real:{t100:3.4,top:340},unsure:['h','tc','kg','cd','area','fWt']},
  {cat:'Supercar',era:'2010s',name:'Ferrari 458 Italia (2010)',engine:'Ferrari F136 FB V8 (458 Italia)',chassis:'super',
   body:{kg:1485,cd:0.33,area:1.95,wb:2.65,fWt:0.42,h:1.213},fit:{drive:'rwd',tire:'sport',tw:295,twF:235,ta:35,wheel:20,brake:'carbon',rotor:398,susp:'sport',gears:7,gearbox:'dct',diff:'clsd'},
   real:{t100:3.4,top:325},unsure:['area','fWt']},
  {cat:'Supercar',era:'2010s',name:'Lamborghini Huracán LP610-4 (2014)',engine:'Lamborghini 5.2 V10 (Huracán LP610-4)',chassis:'super',
   body:{kg:1550,cd:0.39,area:1.95,wb:2.62,fWt:0.43,h:1.165},fit:{drive:'awd',tire:'sport',tw:305,twF:245,ta:30,wheel:20,brake:'carbon',rotor:380,susp:'sport',gears:7,gearbox:'dct',diff:'clsd'},
   real:{t100:3.2,top:325},unsure:['h','cd','area','kg']},
  {cat:'Supercar',era:'2010s',name:'McLaren 720S (2017)',engine:'McLaren M840T twin-turbo V8 (720S)',chassis:'super',
   body:{kg:1419,cd:0.38,area:1.95,wb:2.67,fWt:0.42,h:1.196},fit:{drive:'rwd',tire:'semi',tw:305,twF:245,ta:30,wheel:20,brake:'carbon',rotor:390,susp:'sport',gears:7,gearbox:'dct',diff:'clsd'},
   real:{t100:2.9,top:341},unsure:['cd','area','fWt']},
  {cat:'Supercar',era:'2010s',name:'Ferrari 812 Superfast (2017)',engine:'Ferrari F140 V12 (812 Superfast)',chassis:'gt',
   body:{kg:1745,cd:0.37,area:2.05,wb:2.72,fWt:0.47,h:1.276},fit:{drive:'rwd',tire:'sport',tw:315,twF:275,ta:35,wheel:20,brake:'carbon',rotor:400,susp:'sport',gears:7,gearbox:'dct',diff:'clsd'},
   real:{t100:2.9,top:340},unsure:['cd','area','kg']},
  {cat:'Supercar',era:'2020s',name:'Porsche 911 Turbo S (992, 2020)',engine:'Porsche 3.7 twin-turbo flat-six (911 Turbo S 992)',chassis:'super',
   body:{kg:1640,cd:0.33,area:2.10,wb:2.45,fWt:0.39,engPos:'rear',h:1.289},fit:{drive:'awd',tire:'sport',tw:315,twF:255,ta:30,wheel:21,brake:'carbon',rotor:420,susp:'sport',gears:8,gearbox:'dct',diff:'clsd'},
   real:{t100:2.7,top:330},unsure:['h','area','fWt']},
  // 1339 kg dry; its fixed wing and splitter are part of the measured drag
  // Its rear wing (build 415): a slotted two-element wing (Lamborghini), ~1600 mm wide and ~350 mm deep with its flap,
  // read from photos against the car's 1945 mm width (PROBABLE); angle and camber the PARTS page's starting wing. Lamborghini
  // quotes 324-420 kg of downforce at 280 km/h by the flap's setting (evo, 2021); the model reads ~350 (see CHANGELOG).
  {cat:'Supercar',era:'2020s',name:'Lamborghini Huracán STO (2021)',engine:'Lamborghini 5.2 V10 (Huracán STO)',chassis:'super',
   body:{kg:1450,cd:0.40,area:1.95,wb:2.62,fWt:0.41,h:1.165},fit:{drive:'rwd',tire:'semi',tw:305,twF:245,ta:30,wheel:20,brake:'carbon',rotor:390,susp:'coilover',gears:7,gearbox:'dct',diff:'clsd',aF:'splitter',aR:'wing',
     wingR:{span_mm:1600,chord_mm:350,angle_deg:8,camber_pct:6,plate_mm:200}},
   real:{t100:3.0,top:310},unsure:['h','kg','cd','area','fWt','wing']},
  // GM quotes 0-60 mph in 2.6 s
  // t100 2.8 is unsure: it reads as GM's 0-60 mph claim, timed with a 1 ft rollout as US magazines do (Car and Driver
  // measured 0-60 2.6 s with a 0.2 s rollout). The one rollout-free 0-100 km/h found is AutoTopNL's 3.54 s on the road
  // (build 153 tyre review). rollout:true: the comparison takes the model's first foot off (build 493).
  {cat:'Supercar',era:'2020s',name:'Chevrolet Corvette Z06 (C8, 2023)',engine:'GM LT6 flat-plane V8 (Corvette Z06 C8)',chassis:'super',
   body:{kg:1561,cd:0.37,area:2.05,wb:2.72,fWt:0.40,h:1.234},fit:{drive:'rwd',tire:'sport',tw:345,twF:275,ta:25,wheel:21,brake:'big',rotor:370,susp:'sport',gears:8,gearbox:'dct',diff:'clsd'},
   real:{t100:2.8,top:312,rollout:true},unsure:['h','cd','area','t100','top']},
  {cat:'Supercar',era:'2020s',name:'McLaren 750S (2023)',engine:'McLaren M840T twin-turbo V8 (750S)',chassis:'super',
   body:{kg:1389,cd:0.38,area:1.95,wb:2.67,fWt:0.42,h:1.196},fit:{drive:'rwd',tire:'semi',tw:305,twF:245,ta:30,wheel:20,brake:'carbon',rotor:390,susp:'sport',gears:7,gearbox:'dct',diff:'clsd'},
   real:{t100:2.8,top:332},unsure:['cd','area','fWt']},
  {cat:'Rotary',name:'Mazda RX-7 (FD, 1993)',engine:'Mazda 13B-REW (RX-7 FD)',chassis:'coupe',
   body:{kg:1280,cd:0.29,area:1.80,wb:2.425,fWt:0.50,h:1.230},fit:{tc:false,drive:'rwd',tire:'sport',tw:225,ta:50,wheel:16,brake:'slotted',rotor:290,susp:'sport',gears:5,gearbox:'manual',diff:'clsd'},
   real:{t100:5.3,top:250,limited:true},unsure:['area','t100','top']},
  {cat:'Rotary',name:'Mazda RX-8 (2004)',engine:'Mazda 13B-MSP Renesis (RX-8)',chassis:'coupe',
   body:{kg:1310,cd:0.30,area:2.05,wb:2.70,fWt:0.50,h:1.340},fit:{drive:'rwd',tire:'sport',tw:225,ta:45,wheel:18,brake:'slotted',rotor:320,susp:'sport',gears:6,gearbox:'manual',diff:'clsd'},
   real:{t100:6.4,top:235},unsure:['area','top']},
  {cat:'Diesel',name:'VW Golf 2.0 TDI 150 (Mk7, 2013)',engine:'VW EA288 2.0 TDI (Golf 150)',chassis:'hatch',
   body:{kg:1375,cd:0.30,area:2.19,wb:2.637,fWt:0.62,h:1.435},fit:{drive:'fwd',tire:'eco',tw:205,ta:55,wheel:16,brake:'slotted',rotor:290,susp:'comfort',gears:6,gearbox:'manual',diff:'open'},
   real:{t100:8.6,top:216},unsure:['h']},
  {cat:'Diesel',name:'BMW 330d (F30, 2012)',engine:'BMW N57 3.0d (330d F30)',chassis:'sedan',
   body:{kg:1570,cd:0.26,area:2.20,wb:2.81,fWt:0.52,h:1.429},fit:{drive:'rwd',tire:'sport',tw:225,ta:50,wheel:17,brake:'slotted',rotor:330,susp:'sport',gears:8,gearbox:'auto',diff:'open'},
   real:{t100:5.6,top:250,limited:true},unsure:['h','area']},
  {cat:'Diesel',name:'Chevrolet Silverado 2500HD Duramax (2020)',engine:'GM Duramax L5P 6.6 (Silverado HD)',chassis:'pickup',
   body:{kg:3400,cd:0.50,area:3.80,wb:4.08,fWt:0.62,h:2.027},fit:{drive:'rwd',tire:'eco',tw:265,ta:70,wheel:18,brake:'hd',rotor:360,susp:'comfort',gears:10,gearbox:'auto',diff:'open'},
   real:{t100:8.0,top:160,limited:true},unsure:['kg','cd','area','fWt','t100','top']},
  // Batch 1 (build 199): 50 combustion cars from research/vehicles-batch-1 (its README: why these, the sources, what is
  // estimated). confidence is the research's own grade; a low one is not a car to score the model against yet. Appended
  // last, so the fingerprint's picks by name still find the cars they always did.
  {cat:'Performance SUV',era:'2010s',name:'BMW X5 M (F85, 2015)',engine:'BMW S63B44 4.4 TT V8 (X5 M F85)',chassis:'suv',body:{kg:2386,cd:0.38,area:2.96,wb:2.933,fWt:0.54,h:1.754},fit:{drive:'awd',tire:'sport',tw:325,twF:285,ta:35,wheel:20,brake:'big',rotor:395,susp:'sport',gears:8,gearbox:'auto',diff:'clsd',tc:true,geoF:'wishbone',geoR:'multilink'},real:{t100:4.2,top:250,limited:true},confidence:'medium',unsure:['kg','cd','area','fWt','rotor','boost_bar','redline']},
  {cat:'Performance SUV',era:'2010s',name:'Porsche Cayenne Turbo (958.2, 2014)',engine:'Porsche 4.8 TT V8 (Cayenne Turbo 958)',chassis:'suv',body:{kg:2185,cd:0.36,area:2.8,wb:2.895,fWt:0.55,tf:1.643,tr:1.657,h:1.702},fit:{drive:'awd',tire:'sport',tw:265,ta:50,wheel:19,brake:'big',rotor:390,susp:'sport',gears:8,gearbox:'auto',diff:'visc',tc:true,geoF:'wishbone',geoR:'multilink'},real:{t100:4.5,top:279,limited:false},confidence:'high',unsure:['h','fWt','boost_bar']},
  {cat:'Performance SUV',era:'2010s',name:'Lamborghini Urus (2018)',engine:'Lamborghini 4.0 TT V8 (Urus)',chassis:'suv',body:{kg:2197,cd:0.36,area:2.81,wb:3.003,fWt:0.58,tf:1.695,tr:1.710,h:1.638},fit:{drive:'awd',tire:'sport',tw:315,twF:285,ta:40,wheel:21,brake:'carbon',rotor:440,susp:'sport',gears:8,gearbox:'auto',diff:'clsd',tc:true,geoF:'wishbone',geoR:'multilink'},real:{t100:3.6,top:305,limited:false},confidence:'medium',unsure:['cd','area','fWt','compression','boost_bar','gearset']},
  {cat:'Performance SUV',era:'2010s',name:'Jeep Grand Cherokee SRT (WK2, 2014)',engine:'Chrysler 6.4 Hemi (Grand Cherokee SRT)',chassis:'suv',body:{kg:2336,cd:0.39,area:2.93,wb:2.916,fWt:0.55,tf:1.617,tr:1.633,h:1.756},fit:{drive:'awd',tire:'sport',tw:295,ta:45,wheel:20,brake:'big',rotor:380,caliperF:[40,40,40],susp:'sport',gears:8,gearbox:'auto',diff:'clsd',tc:true,geoF:'wishbone',geoR:'multilink'},real:{t100:4.9,top:257,limited:false},confidence:'high',unsure:['h','fWt','t100','top','stroke_mm','tw','ta','rotor','caliperF']},   // caliperF (build 211): Chrysler's Brembo six-piston front; 40 mm pistons from a rebuild kit's listing, not a factory figure
  {cat:'Diesel',era:'2010s',name:'Toyota Land Cruiser 200 VX 4.5 D-4D (2015)',engine:'Toyota 1VD-FTV 4.5 V8 diesel (Land Cruiser 200)',chassis:'suv',body:{kg:2740,cd:0.38,area:3.14,wb:2.85,fWt:0.52,tf:1.640,tr:1.635,h:1.945},fit:{drive:'awd',tire:'eco',tw:285,ta:60,wheel:18,brake:'hd',rotor:354,susp:'comfort',gears:6,gearbox:'auto',diff:'clsd',tc:true,geoF:'wishbone',geoR:'solid'},real:{t100:8.7,top:210,limited:false},confidence:'medium',unsure:['tf','tr','h','cd','area','fWt','t100','top','boost_bar','redline','vgt']},
  // build 201: the Radical's aero factor is its own (body.aero), fitted to Radical's claim of up to 2 g sustained at high
  // speed (2.0 g at 180 km/h): the TRACK PROTOTYPE class's 3.0 is an LMP car's and gave it 6.45 m2 of ClA. Radical
  // publishes no downforce figure. The Huracán STO's splitter and wing: 420 kg at 280 km/h is ClA 1.11; these give 1.20.
  // Its rear wing (build 415): 1555 mm wide, a 283 mm main plane and a 130 mm flap (a Radical high-downforce wing in
  // a used-parts listing, racecarsdirect.com advert 76925; PROBABLE for the RSX's). Angle, camber and plates are the PARTS
  // page's starting wing, unsourced; its front wing is that starting wing too.
  {cat:'Track',era:'2010s',name:'Radical SR3 RSX 1500 (2015)',engine:'Radical RPE 1500 Suzuki-based I4 (SR3 RSX)',chassis:'proto',body:{kg:580,cd:0.45,area:1.4,wb:2.37,fWt:0.46,aero:1.09},fit:{drive:'rwd',tire:'slick',tw:275,twF:200,ta:50,wheel:15,brake:'big',rotor:280,susp:'race',gears:6,gearbox:'sequential',diff:'spool',tc:false,aF:'wing',aR:'wing',aFl:'diffuser',geoF:'wishbone',geoR:'wishbone',wingR:{span_mm:1555,chord_mm:413,angle_deg:8,camber_pct:6,plate_mm:250}},real:{t100:3.2,top:240,limited:false},confidence:'low',unsure:['aero','wing','kg','cd','area','wb','fWt','t100','top','tw','twF','ta','rotor','bore_mm','stroke_mm','compression','redline','hp','tq','gearset']},
  // build 201: a street-legal car in Track runs on semi-slicks (the Mono's road tyres are Pirelli P Zero Trofeo R); the
  // pack fitted slicks. The Radical SR3 RSX is a race car, not road legal, and keeps them.
  {cat:'Track',era:'2010s',name:'BAC Mono 2.3 (2011)',engine:'Ford Duratec 2.3 Cosworth (BAC Mono)',chassis:'openwheel',body:{kg:540,cd:0.55,area:1.15,wb:2.56,fWt:0.45,engPos:'mid'},fit:{drive:'rwd',tire:'semi',tw:255,twF:205,ta:40,wheel:17,brake:'big',rotor:295,susp:'race',gears:6,gearbox:'sequential',diff:'spool',tc:false,aF:'none',aR:'none',aFl:'diffuser',geoF:'wishbone',geoR:'wishbone'},real:{t100:3,top:274,limited:false},confidence:'low',unsure:['kg','cd','area','wb','fWt','t100','top','tw','twF','rotor','compression','hpRpm','tq','tqRpm','gearset']},
  {cat:'NA Sports',era:'2000s',name:'Nissan 370Z (Z34, 2009)',engine:'Nissan VQ37VHR (370Z)',chassis:'coupe',body:{kg:1466,cd:0.3,area:1.86,wb:2.55,fWt:0.54,tf:1.540,tr:1.565,h:1.310},fit:{drive:'rwd',tire:'sport',tw:245,twF:225,ta:45,wheel:18,brake:'slotted',rotor:320,susp:'sport',gears:6,gearbox:'manual',diff:'visc',tc:true,geoF:'wishbone',geoR:'multilink'},real:{t100:5.1,top:250,limited:true},confidence:'high',unsure:['tf','tr','h','area','t100','top']},
  // 370Z: 250 km/h is the European cars' electronic limit (autodata1 370Z 3.7 V6; Top Gear UK spec 155 mph), not drag.
  {cat:'Supercar',era:'1990s',name:'Honda NSX (NA1, 1991)',engine:'Honda C30A V6 (NSX NA1)',chassis:'super',body:{kg:1370,cd:0.32,area:1.72,wb:2.53,fWt:0.42,tf:1.510,tr:1.530,h:1.170},fit:{tc:false,drive:'rwd',tire:'sport',tw:225,twF:205,ta:50,wheel:15,brake:'slotted',rotor:282,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'},real:{t100:5.9,top:270,limited:false},confidence:'high',unsure:['kg','cd','area','fWt','t100','top']},
  {cat:'Pickup',era:'2010s',name:'Ford F-150 Raptor (2017)',engine:'Ford 3.5 EcoBoost HO V6 (F-150 Raptor 2017)',chassis:'pickup',body:{kg:2585,cd:0.42,area:3.5,wb:3.683,fWt:0.57},fit:{drive:'awd',tire:'street',tw:315,ta:70,wheel:17,brake:'hd',rotor:350,susp:'comfort',gears:10,gearbox:'auto',diff:'clsd',tc:true,geoF:'wishbone',geoR:'solid'},real:{t100:5.4,top:180,limited:true},confidence:'medium',unsure:['kg','cd','area','wb','fWt','t100','top','rotor','boost_bar','hpRpm','tqRpm','bore_mm','gearset','tire']},
  {cat:'Turbo Performance',era:'2010s',name:'Nissan GT-R (R35, 2017)',engine:'Nissan VR38DETT (GT-R R35 2017)',chassis:'coupe',body:{kg:1782,cd:0.26,area:2.05,wb:2.779,fWt:0.54,tf:1.590,tr:1.600,h:1.370},fit:{drive:'awd',tire:'sport',tw:285,twF:255,ta:35,wheel:20,brake:'big',rotor:390,susp:'sport',gears:6,gearbox:'dct',diff:'clsd',tc:true,geoF:'wishbone',geoR:'multilink'},real:{t100:2.9,top:315,limited:false},confidence:'high',unsure:['area','t100','top','boost_bar']},
  {cat:'Turbo Performance',era:'2010s',name:'Alfa Romeo Giulia Quadrifoglio (2017)',engine:'Alfa Romeo 690T 2.9 V6 (Giulia Quadrifoglio)',chassis:'sedan',body:{kg:1580,cd:0.32,area:2.16,wb:2.82,fWt:0.5,tf:1.555,tr:1.607,h:1.426},fit:{drive:'rwd',tire:'sport',tw:285,twF:245,ta:30,wheel:19,brake:'big',rotor:360,susp:'sport',gears:6,gearbox:'manual',diff:'clsd',tc:true,geoF:'wishbone',geoR:'multilink'},real:{t100:3.9,top:307,limited:false},confidence:'high',unsure:['area','fWt','boost_bar','redline']},
  {cat:'Turbo Performance',era:'1990s',name:'Nissan 300ZX Twin Turbo (Z32, 1990)',engine:'Nissan VG30DETT (300ZX Z32)',chassis:'coupe',body:{kg:1605,cd:0.32,area:1.83,wb:2.57,fWt:0.53,tf:1.495,tr:1.555,h:1.255},fit:{tc:false,drive:'rwd',tire:'sport',tw:245,twF:225,ta:45,wheel:16,brake:'slotted',rotor:280,susp:'sport',gears:5,gearbox:'manual',diff:'visc',geoF:'wishbone',geoR:'multilink'},real:{t100:5.9,top:250,limited:true},confidence:'high',unsure:['area','fWt','rotor','boost_bar','gearset']},
  {cat:'Turbo Performance',era:'1980s',name:'Buick GNX (1987)',engine:'Buick LC2 turbo V6 (GNX)',chassis:'muscle',body:{kg:1608,cd:0.4,area:2.15,wb:2.746,fWt:0.56},fit:{tc:false,drive:'rwd',tire:'sport',tw:255,twF:245,ta:50,wheel:16,brake:'steel',rotor:267,caliperF:[63.5],susp:'sport',gears:4,gearbox:'auto',diff:'clsd',geoF:'wishbone',geoR:'solid'},real:{t100:5,top:200,limited:true},confidence:'high',unsure:['cd','area','fWt','t100','redline']},   // caliperF (build 211): GM's single-piston front, 2.5 in (owners' measurements, 4.91 in2)
  {cat:'Supercar',era:'1960s',name:'Ferrari Dino 246 GT (1969)',engine:'Ferrari Dino 135 CS 2.4 V6 (246 GT)',chassis:'super',body:{kg:1200,cd:0.4,area:1.56,wb:2.34,fWt:0.43},fit:{tc:false,drive:'rwd',tire:'street',tw:205,ta:70,wheel:14,brake:'steel',rotor:270,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'},real:{t100:7.1,top:235,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','rotor','tq','tqRpm','intakeSys','gearset']},
  {cat:'Supercar',era:'1980s',name:'Ferrari F40 (1987)',engine:'Ferrari F120A V8 TT (F40)',chassis:'hyper',body:{kg:1254,cd:0.34,area:1.79,wb:2.45,fWt:0.42,tf:1.594,tr:1.606,h:1.124},fit:{tc:false,drive:'rwd',tire:'sport',tw:335,twF:245,ta:35,wheel:17,brake:'big',rotor:330,susp:'coilover',gears:5,gearbox:'manual',diff:'clsd',aF:'none',aR:'none',aFl:'none',geoF:'wishbone',geoR:'wishbone'},real:{t100:4.1,top:324,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','rotor','boost_bar','redline','gearset']},
  {cat:'NA Sports',era:'1960s',name:'Jaguar E-Type 3.8 FHC (Series 1, 1961)',engine:'Jaguar XK 3.8 I6 (E-Type S1)',chassis:'coupe',body:{kg:1315,cd:0.4,area:1.64,wb:2.438,fWt:0.51,tf:1.270,tr:1.270,h:1.222},fit:{tc:false,drive:'rwd',tire:'street',tw:185,ta:80,wheel:15,brake:'steel',rotor:279,susp:'sport',gears:4,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'},real:{t100:7.3,top:241,limited:false},confidence:'medium',unsure:['tf','tr','h','kg','cd','area','fWt','t100','tw','ta','hp','tq']},
  {cat:'American V8',era:'1960s',name:'Ford Mustang Fastback 289 (1965)',engine:'Ford Windsor 289 4-bbl (Mustang 1965)',chassis:'muscle',body:{kg:1180,cd:0.45,area:1.94,wb:2.743,fWt:0.55,tf:1.422,tr:1.422,h:1.298},fit:{tc:false,drive:'rwd',tire:'street',tw:175,ta:80,wheel:14,brake:'steel',rotor:260,susp:'comfort',gears:4,gearbox:'manual',diff:'open',geoF:'wishbone',geoR:'solid'},real:{t100:8.8,top:180,limited:false},confidence:'medium',unsure:['h','kg','cd','area','fWt','t100','top','tw','ta','brake','rotor','hp','tq','redline']},
  {cat:'NA Sports',era:'1970s',name:'Porsche 911 Carrera RS 2.7 Sport (1973)',engine:'Porsche 911/83 2.7 flat-six (Carrera RS)',chassis:'super',body:{kg:960,cd:0.39,area:1.73,wb:2.271,fWt:0.4,engPos:'rear',tf:1.372,tr:1.380,h:1.320},fit:{tc:false,drive:'rwd',tire:'street',tw:215,twF:185,ta:60,wheel:15,brake:'slotted',rotor:282,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',aF:'none',aR:'none',aFl:'none',geoF:'strut',geoR:'wishbone'},real:{t100:5.8,top:245,limited:false},confidence:'high',unsure:['tf','tr','h','cd','area','fWt','rotor','gearset']},
  {cat:'NA Sports',era:'1980s',name:'BMW M3 (E30, 1986)',engine:'BMW S14B23 (M3 E30)',chassis:'coupe',body:{kg:1200,cd:0.33,area:1.85,wb:2.562,fWt:0.52,tf:1.412,tr:1.434,h:1.370},fit:{tc:false,drive:'rwd',tire:'sport',tw:205,ta:55,wheel:15,brake:'slotted',rotor:284,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',aF:'none',aR:'none',aFl:'none',geoF:'strut',geoR:'wishbone'},real:{t100:6.7,top:235,limited:false},confidence:'high',unsure:['area','fWt','redline']},
  {cat:'NA Sports',era:'1970s',name:'Volkswagen Golf GTI (Mk1, 1976)',engine:'VW EA827 1.6 K-Jetronic (Golf GTI Mk1)',chassis:'hatch',body:{kg:810,cd:0.4,area:1.83,wb:2.4,fWt:0.62,tf:1.405,tr:1.372,h:1.410},fit:{tc:false,drive:'fwd',tire:'street',tw:175,ta:70,wheel:13,brake:'steel',rotor:240,susp:'comfort',gears:4,gearbox:'manual',diff:'open',geoF:'strut',geoR:'twist'},real:{t100:9,top:182,limited:false},confidence:'high',unsure:['h','cd','area','fWt','rotor','redline']},
  {cat:'Supercar',era:'1960s',name:'Ferrari 365 GTB/4 Daytona (1968)',engine:'Ferrari Colombo 4.4 V12 (365 GTB/4)',chassis:'gt',body:{kg:1600,cd:0.4,area:1.77,wb:2.4,fWt:0.48,tf:1.440,tr:1.453,h:1.245},fit:{tc:false,drive:'rwd',tire:'street',tw:215,ta:70,wheel:15,brake:'slotted',rotor:280,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'},real:{t100:5.4,top:280,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','rotor','intakeSys','redline','gearset']},
  {cat:'Supercar',era:'1970s',name:'Lamborghini Countach LP400 (1974)',engine:'Lamborghini 3.9 V12 (Countach LP400)',chassis:'super',body:{kg:1300,cd:0.42,area:1.55,wb:2.45,fWt:0.42,tf:1.500,tr:1.520,h:1.070},fit:{tc:false,drive:'rwd',tire:'street',tw:215,twF:205,ta:70,wheel:14,brake:'steel',rotor:280,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'},real:{t100:5.6,top:290,limited:false},confidence:'low',unsure:['kg','cd','area','fWt','t100','top','rotor','bore_mm','stroke_mm','compression','tq','tqRpm','gearset']},
  {cat:'Turbo Performance',era:'1980s',name:'Audi Sport quattro (1984)',engine:'Audi 2.1 20V turbo I5 (Sport quattro)',chassis:'rally',body:{kg:1300,cd:0.4,area:1.9,wb:2.224,fWt:0.58,tf:1.487,tr:1.485,h:1.345},fit:{tc:false,drive:'awd',tire:'sport',tw:225,ta:50,wheel:15,brake:'slotted',rotor:280,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'strut',geoR:'strut'},real:{t100:4.9,top:250,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','top','rotor','bore_mm','stroke_mm','compression','boost_bar','gearset']},
  {cat:'NA Sports',era:'1980s',name:'Mercedes-Benz 190E 2.3-16 (1984)',engine:'Mercedes M102 2.3-16 (190E)',chassis:'sedan',body:{kg:1260,cd:0.34,area:1.9,wb:2.665,fWt:0.54,tf:1.445,tr:1.429,h:1.361},fit:{tc:false,drive:'rwd',tire:'sport',tw:205,ta:55,wheel:15,brake:'slotted',rotor:284,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'strut',geoR:'multilink'},real:{t100:7.6,top:230,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','rotor','compression','bore_mm','stroke_mm','gearset']},
  {cat:'NA Sports',era:'1980s',name:'Peugeot 205 GTI 1.9 (1986)',engine:'Peugeot XU9JA 1.9 (205 GTI)',chassis:'hatch',body:{kg:875,cd:0.35,area:1.74,wb:2.42,fWt:0.62,tf:1.350,tr:1.300,h:1.354},fit:{tc:false,drive:'fwd',tire:'sport',tw:185,ta:55,wheel:15,brake:'slotted',rotor:266,susp:'sport',gears:5,gearbox:'manual',diff:'open',geoF:'strut',geoR:'twist'},real:{t100:7.8,top:198,limited:false},confidence:'high',unsure:['h','cd','area','fWt','tw','ta','rotor','compression','bore_mm','stroke_mm','gearset']},
  {cat:'Turbo Performance',era:'1980s',name:'Ford Sierra RS Cosworth (1986)',engine:'Ford Cosworth YBB 2.0 turbo (Sierra RS)',chassis:'coupe',body:{kg:1220,cd:0.35,area:1.95,wb:2.608,fWt:0.55},fit:{tc:false,drive:'rwd',tire:'sport',tw:205,ta:50,wheel:15,brake:'slotted',rotor:260,susp:'sport',gears:5,gearbox:'manual',diff:'visc',aF:'none',aR:'none',aFl:'none',geoF:'strut',geoR:'wishbone'},real:{t100:6.2,top:240,limited:false},confidence:'medium',unsure:['cd','area','wb','fWt','rotor','gearset']},
  {cat:'Turbo Performance',era:'1990s',name:'Lancia Delta HF Integrale Evoluzione (1992)',engine:'Lancia 831 2.0 16V turbo (Delta Integrale Evo)',chassis:'rally',body:{kg:1340,cd:0.4,area:1.9,wb:2.48,fWt:0.53,tf:1.506,tr:1.504,h:1.365},fit:{tc:false,drive:'awd',tire:'sport',tw:205,ta:50,wheel:15,brake:'slotted',rotor:281,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'strut',geoR:'strut'},real:{t100:5.7,top:220,limited:false},confidence:'medium',unsure:['tf','tr','h','kg','cd','area','fWt','t100','top','rotor','boost_bar','hpRpm','tq','tqRpm','compression','gearset']},
  {cat:'NA Sports',era:'1990s',name:'Honda Integra Type R (DC2, 1995)',engine:'Honda B18C spec R (Integra Type R DC2)',chassis:'coupe',body:{kg:1060,cd:0.33,area:1.85,wb:2.57,fWt:0.62,tf:1.475,tr:1.465,h:1.320},fit:{tc:false,drive:'fwd',tire:'sport',tw:195,ta:55,wheel:15,brake:'slotted',rotor:282,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'},real:{t100:6.2,top:230,limited:false},confidence:'medium',unsure:['tf','tr','h','kg','cd','area','fWt','t100','top','rotor','compression','gearset']},
  {cat:'NA Sports',era:'1990s',name:'Lotus Elise (S1, 1996)',engine:'Rover K-series 1.8 (Elise S1)',chassis:'roadster',body:{kg:731,cd:0.36,area:1.45,wb:2.3,fWt:0.4,engPos:'mid',tf:1.440,tr:1.453,h:1.202},fit:{tc:false,drive:'rwd',tire:'sport',tw:205,twF:185,ta:55,wheel:15,brake:'steel',rotor:282,susp:'sport',gears:5,gearbox:'manual',diff:'open',geoF:'wishbone',geoR:'wishbone'},real:{t100:6.5,top:202,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','tw','twF','rotor','compression','bore_mm','stroke_mm','gearset']},
  {cat:'NA Sports',era:'2000s',name:'BMW M5 (E39, 2000)',engine:'BMW S62 4.9 V8 (M5 E39)',chassis:'sedan',body:{kg:1825,cd:0.31,area:2.17,wb:2.83,fWt:0.521,tf:1.515,tr:1.527,h:1.437},fit:{drive:'rwd',tire:'sport',tw:275,twF:245,ta:40,wheel:18,brake:'slotted',rotor:345,susp:'sport',gears:6,gearbox:'manual',diff:'clsd',tc:true,geoF:'strut',geoR:'multilink'},real:{t100:5.3,top:250,limited:true},confidence:'high',unsure:['h','area','t100','rotor']},
  {cat:'Two-Stroke',era:'1980s',name:'Trabant 601 S (1988)',engine:'Trabant P65 0.6 2-stroke twin (601)',chassis:'kei',body:{kg:615,cd:0.48,area:1.8,wb:2.02,fWt:0.59,h:1.440},fit:{tc:false,drive:'fwd',tire:'eco',tw:145,ta:80,wheel:13,brake:'steel',rotor:200,susp:'comfort',gears:4,gearbox:'manual',diff:'open',geoF:'wishbone',geoR:'wishbone'},real:{t100:24,top:100,limited:false},confidence:'medium',unsure:['h','cd','area','t100','tw','ta','brake','rotor','redline']},
  {cat:'Kei & City',era:'2010s',name:'Honda S660 (2015)',engine:'Honda S07A turbo (S660)',chassis:'kei',body:{kg:830,cd:0.36,area:1.41,wb:2.285,fWt:0.44,engPos:'mid',tf:1.300,tr:1.275,h:1.180},fit:{drive:'rwd',tire:'eco',tw:195,twF:165,ta:45,wheel:15,brake:'steel',rotor:260,susp:'sport',gears:6,gearbox:'manual',diff:'open',tc:true,geoF:'strut',geoR:'strut'},real:{t100:11.5,top:140,limited:true},confidence:'high',unsure:['cd','area','fWt','t100','top','rotor','boost_bar','redline']},
  // S660, Beat, Cappuccino: Japan's makers hold kei cars to a voluntary 140 km/h limit (JAMA self-regulation, as the
  // Kei car article on Wikipedia summarises it; no JAMA document found, so 'top' stays unsure).
  {cat:'Kei & City',era:'1990s',name:'Honda Beat (1991)',engine:'Honda E07A MTREC (Beat)',chassis:'kei',body:{kg:760,cd:0.38,area:1.33,wb:2.28,fWt:0.43,engPos:'mid',h:1.175},fit:{tc:false,drive:'rwd',tire:'eco',tw:165,twF:155,ta:60,wheel:14,brake:'steel',rotor:230,susp:'sport',gears:5,gearbox:'manual',diff:'open',geoF:'strut',geoR:'strut'},real:{t100:11.5,top:140,limited:true},confidence:'high',unsure:['cd','area','fWt','t100','top','rotor','redline']},
  {cat:'Kei & City',era:'1990s',name:'Suzuki Cappuccino (EA11R, 1991)',engine:'Suzuki F6A turbo (Cappuccino EA11R)',chassis:'roadster',body:{kg:700,cd:0.4,area:1.34,wb:2.06,fWt:0.54,tf:1.210,tr:1.210,h:1.185},fit:{tc:false,drive:'rwd',tire:'eco',tw:165,ta:65,wheel:14,brake:'steel',rotor:230,susp:'sport',gears:5,gearbox:'manual',diff:'open',geoF:'wishbone',geoR:'wishbone'},real:{t100:9.5,top:140,limited:true},confidence:'medium',unsure:['cd','area','fWt','t100','top','rotor','boost_bar','redline','gearset']},
  // Cappuccino top 140 km/h (was 150, unsourced): encycarpedia's EA11R sheet gives 87 mph, the kei limit.
  {cat:'Compact Turbo',era:'2010s',name:'Ford Focus RS (Mk3, 2016)',engine:'Ford 2.3 EcoBoost (Focus RS Mk3)',chassis:'rally',body:{kg:1524,cd:0.36,area:2.22,wb:2.647,fWt:0.6,tf:1.564,tr:1.539,h:1.472},fit:{drive:'awd',tire:'sport',tw:235,ta:35,wheel:19,brake:'big',rotor:350,susp:'sport',gears:6,gearbox:'manual',diff:'clsd',tc:true,geoF:'strut',geoR:'multilink'},real:{t100:4.7,top:266,limited:false},confidence:'high',unsure:['cd','area','fWt','boost_bar','redline','gearset']},
  {cat:'Compact Turbo',era:'2010s',name:'Renault Mégane R.S. Trophy (2018)',engine:'Renault M5Pt 1.8 turbo (Mégane R.S. Trophy)',chassis:'hatch',body:{kg:1447,cd:0.36,area:2.16,wb:2.669,fWt:0.62,tf:1.615,tr:1.596,h:1.445},fit:{drive:'fwd',tire:'sport',tw:245,ta:35,wheel:19,brake:'big',rotor:355,susp:'sport',gears:6,gearbox:'dct',diff:'clsd',tc:true,geoF:'strut',geoR:'twist'},real:{t100:5.7,top:255,limited:false},confidence:'high',unsure:['cd','area','wb','fWt','compression','boost_bar','redline','tqRpm','gearset']},
  {cat:'Compact Turbo',era:'2010s',name:'Suzuki Swift Sport (ZC33S, 2018)',engine:'Suzuki K14C Boosterjet (Swift Sport ZC33S)',chassis:'hatch',body:{kg:970,cd:0.33,area:2.05,wb:2.45,fWt:0.62,tf:1.510,tr:1.510,h:1.495},fit:{drive:'fwd',tire:'sport',tw:195,ta:45,wheel:17,brake:'slotted',rotor:280,susp:'sport',gears:6,gearbox:'manual',diff:'open',tc:true,geoF:'strut',geoR:'twist'},real:{t100:8.1,top:210,limited:false},confidence:'medium',unsure:['h','kg','cd','area','wb','fWt','t100','top','rotor','bore_mm','stroke_mm','compression','boost_bar','redline','gearset']},
  {cat:'NA Sports',era:'1990s',name:'Honda Civic Type R (EK9, 1997)',engine:'Honda B16B (Civic Type R EK9)',chassis:'hatch',body:{kg:1090,cd:0.33,area:1.9,wb:2.62,fWt:0.63,tf:1.480,tr:1.480,h:1.360},fit:{tc:false,drive:'fwd',tire:'sport',tw:195,ta:55,wheel:15,brake:'slotted',rotor:282,susp:'sport',gears:5,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'},real:{t100:6.7,top:235,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','top','rotor','compression','gearset']},
  {cat:'NA Sports',era:'2020s',name:'Toyota GR86 (2022)',engine:'Toyota FA24D 2.4 boxer (GR86)',chassis:'coupe',body:{kg:1275,cd:0.276,area:1.88,wb:2.575,fWt:0.53,tf:1.520,tr:1.550,h:1.310},fit:{drive:'rwd',tire:'sport',tw:215,ta:45,wheel:17,brake:'slotted',rotor:295,susp:'sport',gears:6,gearbox:'manual',diff:'clsd',tc:true,geoF:'strut',geoR:'multilink'},real:{t100:6.4,top:225,limited:true},confidence:'high',unsure:['kg','area','fWt','t100','top','rotor','redline']},
  // GR86 225 km/h (140 mph, manual; Toyota UK quotes 226): Toyota USA 2022 eBrochure. Governed, by derivation: the GT86 (200 PS, Cd 0.27) was
  // quoted at the same 140 mph (226 km/h), while a drag-limited top speed would rise with power^(1/3), +5% for the GR86's +17%;
  // the 6th-gear redline speed is ~283 km/h. 'top' stays unsure: Toyota does not say 'limited'.
  {cat:'NA Sports',era:'2020s',name:'Porsche 718 Cayman GT4 (2020)',engine:'Porsche 4.0 flat-six (718 Cayman GT4)',chassis:'super',body:{kg:1420,cd:0.34,area:2,wb:2.475,fWt:0.45,tf:1.538,tr:1.534,h:1.269},fit:{drive:'rwd',tire:'semi',tw:295,twF:245,ta:30,wheel:20,brake:'big',rotor:380,susp:'coilover',gears:6,gearbox:'manual',diff:'clsd',aF:'none',aR:'none',aFl:'none',geoF:'strut',geoR:'strut'},real:{t100:4.4,top:304,limited:false},confidence:'medium',unsure:['kg','cd','area','wb','fWt','rotor','compression','bore_mm','stroke_mm','gearset']},
  {cat:'Turbo Performance',era:'2010s',name:'BMW M2 Competition (F87, 2018)',engine:'BMW S55 3.0 TT I6 (M2 Competition)',chassis:'coupe',body:{kg:1550,cd:0.36,area:2.15,wb:2.693,fWt:0.52,tf:1.579,tr:1.601,h:1.410},fit:{drive:'rwd',tire:'sport',tw:265,twF:245,ta:35,wheel:19,brake:'big',rotor:380,susp:'sport',gears:6,gearbox:'manual',diff:'clsd',tc:true,geoF:'strut',geoR:'multilink'},real:{t100:4.4,top:250,limited:true},confidence:'medium',unsure:['kg','cd','area','fWt','rotor','boost_bar','compression','bore_mm','stroke_mm','redline','gearset']},
  {cat:'NA Sports',era:'2010s',name:'Ariel Atom 3.5 (2013)',engine:'Honda K20A tuned (Ariel Atom 3.5)',chassis:'roadster',body:{kg:520,cd:0.55,area:1.2,wb:2.345,fWt:0.42,engPos:'mid'},fit:{tc:false,drive:'rwd',tire:'sport',tw:225,twF:195,ta:45,wheel:16,brake:'slotted',rotor:280,susp:'coilover',gears:6,gearbox:'manual',diff:'clsd',aF:'none',aR:'none',aFl:'none',geoF:'wishbone',geoR:'wishbone'},real:{t100:3.2,top:241,limited:false},confidence:'low',unsure:['kg','cd','area','wb','fWt','t100','tw','twF','rotor','compression','tq','gearset']},
  {cat:'NA Sports',era:'2010s',name:'Mazda MX-5 2.0 (ND, 2015)',engine:'Mazda Skyactiv-G 2.0 (MX-5 ND)',chassis:'roadster',body:{kg:1025,cd:0.33,area:1.75,wb:2.31,fWt:0.52,tf:1.495,tr:1.505,h:1.230},fit:{drive:'rwd',tire:'sport',tw:205,ta:45,wheel:17,brake:'slotted',rotor:280,susp:'sport',gears:6,gearbox:'manual',diff:'open',tc:true,geoF:'wishbone',geoR:'multilink'},real:{t100:7.3,top:214,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','top','rotor','bore_mm','stroke_mm','gearset']},
  {cat:'Supercar',era:'2000s',name:'Dodge Viper SRT-10 (2008)',engine:'Dodge Viper 8.4 V10 (SRT-10)',chassis:'muscle',body:{kg:1565,cd:0.4,area:1.9,wb:2.51,fWt:0.5,tf:1.565,tr:1.547,h:1.210},fit:{tc:true,drive:'rwd',tire:'sport',tw:345,twF:275,ta:30,wheel:19,brake:'big',rotor:355,susp:'sport',gears:6,gearbox:'manual',diff:'clsd',geoF:'wishbone',geoR:'wishbone'},real:{t100:3.9,top:325,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','top','rotor','bore_mm','stroke_mm','compression','gearset']},
  {cat:'NA Sports',era:'2000s',name:'Mercedes-AMG C63 (W204, 2008)',engine:'Mercedes-AMG M156 6.2 V8 (C63 W204)',chassis:'sedan',body:{kg:1730,cd:0.31,area:2.2,wb:2.76,fWt:0.54,tf:1.568,tr:1.525,h:1.438},fit:{drive:'rwd',tire:'sport',tw:255,twF:235,ta:35,wheel:18,brake:'big',rotor:360,susp:'sport',gears:7,gearbox:'auto',diff:'clsd',tc:true,geoF:'strut',geoR:'multilink'},real:{t100:4.5,top:250,limited:true},confidence:'medium',unsure:['kg','cd','area','fWt','rotor','bore_mm','stroke_mm','compression','gearset']},
  {cat:'Diesel',era:'2010s',name:'Ram 2500 HO Cummins (2019)',engine:'Cummins 6.7 (Ram HD 2019 HO)',chassis:'pickup',body:{kg:3450,cd:0.48,area:3.6,wb:3.79,fWt:0.58,tf:1.745,tr:1.729,h:1.987},fit:{drive:'rwd',tire:'eco',tw:275,ta:70,wheel:18,brake:'hd',rotor:360,susp:'comfort',gears:6,gearbox:'auto',diff:'open',tc:true,geoF:'wishbone',geoR:'solid'},real:{t100:7.5,top:170,limited:true},confidence:'low',unsure:['tf','tr','h','kg','cd','area','wb','fWt','t100','top','tw','ta','rotor','gearset']},
  {cat:'Diesel',era:'2010s',name:'Toyota Hilux 2.8 D-4D (2016)',engine:'Toyota 1GD-FTV 2.8 diesel (Hilux)',chassis:'pickup',body:{kg:2100,cd:0.4,area:2.85,wb:3.085,fWt:0.55,tf:1.535,tr:1.550,h:1.815},fit:{drive:'rwd',tire:'eco',tw:265,ta:65,wheel:17,brake:'hd',rotor:320,susp:'comfort',gears:6,gearbox:'auto',diff:'open',tc:true,geoF:'wishbone',geoR:'solid'},real:{t100:9.5,top:185,limited:false},confidence:'medium',unsure:['tf','tr','h','cd','area','wb','fWt','rotor','boost_bar','redline','gearset','brake']},
  {cat:'Diesel',era:'2010s',name:'Volkswagen Amarok 3.0 V6 TDI (2018)',engine:'VW 3.0 V6 TDI (Amarok)',chassis:'pickup',body:{kg:2165,cd:0.4,area:2.9,wb:3.095,fWt:0.55,h:1.834},fit:{drive:'awd',tire:'eco',tw:255,ta:55,wheel:19,brake:'hd',rotor:330,susp:'comfort',gears:8,gearbox:'auto',diff:'clsd',tc:true,geoF:'wishbone',geoR:'solid'},real:{t100:7.9,top:193,limited:false},confidence:'medium',unsure:['kg','cd','area','wb','fWt','t100','top','rotor','bore_mm','stroke_mm','compression','boost_bar','hpRpm','redline','gearset']},
  {cat:'American V8',era:'2010s',name:'Chevrolet Camaro ZL1 (2017)',engine:'GM LT4 6.2 supercharged (Camaro ZL1)',chassis:'muscle',body:{kg:1761,cd:0.37,area:2.25,wb:2.811,fWt:0.54,tf:1.610,tr:1.591,h:1.330},fit:{drive:'rwd',tire:'sport',tw:305,twF:285,ta:30,wheel:20,brake:'big',rotor:390,susp:'sport',gears:6,gearbox:'manual',diff:'clsd',tc:true,geoF:'strut',geoR:'multilink'},real:{t100:3.7,top:319,limited:false},confidence:'medium',unsure:['kg','cd','area','fWt','t100','top','rotor','boost_bar','compression','gearset']}
];
// The real cars' gearboxes (build 169): the published gear ratios and final drive, so a Golf and a 911 no longer
// share one generic set. Ratios are gear by gear, 1st first; fd is the final drive, null where it was not found (the
// final drive is then matched to the engine, as for an archetype). Where a box drives through two final drives (one
// for some gears, one for the others, as on a dual-clutch or a transaxle with two output shafts) each gear is stated
// against the first, so gear x fd is still the overall ratio. A car with no published set is not here: it takes the
// average spacing of the published boxes in its own family (stockGearset). src says where each number came from.
const GEARSETS={
  'Suzuki Alto Works (HA36S, 2015)':{r:[3.545,2.105,1.521,1.148,0.900],fd:4.705,
    src:'1st-4th and final: carfromjapan DBA-HA36S 5MT; 5th from Suzuki Works Kurume (100 km/h at 4000 rpm in 5th on the stock gear)'},
  'Toyota Aygo 1.0 (2014)':{r:[3.545,1.913,1.310,1.027,0.850],fd:3.550,src:'Toyota technical specification sheet (manual column)'},
  'Fiat 500 TwinAir 85 (2011)':{r:[3.909,2.158,1.345,0.974,0.766],fd:null,
    src:'the C514 five-speed\'s ratios as Fiat USA lists them for the 1.4 (the TwinAir 85 has the C514); final drive not found'},
  'Toyota GR Yaris (2020)':{r:[3.538,2.238,1.535,1.162,1.081*3.350/3.941,0.902*3.350/3.941],fd:3.941,
    src:'Toyota UK / AU spec sheets: 3.941 final for 1st-4th, 3.350 for 5th-6th'},
  'Honda Civic Type R (FK8, 2017)':{r:[3.625,2.115,1.529,1.125,0.911,0.734],fd:4.111,
    src:'1st-4th: carfromjapan (FK2, same box); 4th 1.125 confirmed for the FK8; 5th-6th unconfirmed; final 4.11 (owners\' forum)'},
  'Mazda MX-5 1.6 (NA, 1989)':{r:[3.136,1.888,1.330,1.000,0.814],fd:4.300,src:'miata.net (NA6A); Bofi Racing'},
  'Toyota Corolla Levin GT-APEX (AE86)':{r:[3.587,2.022,1.384,1.000,0.861],fd:4.300,src:'T50 gearbox, aeu86.org; T282 diff 4.300'},
  'Honda S2000 (AP1, 2000)':{r:[3.133,2.045,1.481,1.161,0.971,0.811],fd:4.100,src:'Honda press site (MY03 US) via s2ki'},
  'BMW M3 (E46, 2000)':{r:[4.227,2.528,1.669,1.226,1.000,0.828],fd:3.620,src:'Getrag Type D; BMW ST041 training manual; australiancar.reviews'},
  'Toyota Supra RZ (A80, 1993)':{r:[3.827,2.360,1.685,1.312,1.000,0.793],fd:3.266,src:'V160 (5/93-8/97), mkivsupra.net; 3.266 is the JDM final'},
  'Nissan Skyline GT-R V-spec (R34, 1999)':{r:[3.827,2.360,1.685,1.312,1.000,0.793],fd:3.545,
    src:'Getrag six-speed shared with the V160; final 3.545 (SAU forum)'},
  'Subaru Impreza WRX STI (GD, 2004)':{r:[3.636,2.375,1.761,1.346,1.062,0.842],fd:3.900,
    src:'1st-4th and final: carfromjapan GDB; 5th-6th: TY856 gearbox listing'},
  'Mitsubishi Lancer Evolution IX (2006)':{r:[2.785,1.950,1.444,1.096,0.761],fd:4.529,
    src:'1st-4th: carfromjapan Evo IX 5MT; final: GoAuto road test; 5th unconfirmed (Mitsubishi made it taller for 2006)'},
  'Audi RS3 Sportback (8V, 2017)':{r:[3.563,2.526*3.450/4.059,1.679*3.450/4.059,1.022,0.788,0.761*3.450/4.059,0.635*3.450/4.059],fd:4.059,
    src:'Audi technical data: 4.059 final for 1st, 4th, 5th; 3.450 for 2nd, 3rd, 6th, 7th'},
  'Chevrolet Corvette (C6, LS3, 2008)':{r:[2.66,1.78,1.30,1.00,0.74,0.50],fd:3.42,src:'Tremec TR-6060 (2008-13 Corvette); 3.42 axle'},
  'Chevrolet Corvette Z06 (C6, 2006)':{r:[2.66,1.78,1.30,1.00,0.74,0.50],fd:3.42,src:'the same TR-6060 set and 3.42 axle'},
  'Dodge Challenger SRT Hellcat (2015)':{r:[4.71,3.14,2.11,1.67,1.28,1.00,0.84,0.67],fd:2.62,src:'ZF 8HP90; auto123 spec'},
  'Ferrari F355 Berlinetta (1994)':{r:[3.07,2.16,1.61,1.27,1.03,0.84],fd:4.35,src:'supercars.net (the final is disputed on FerrariChat)'},
  'Lamborghini Diablo VT (1993)':{r:[2.31,1.52,1.12,0.88,0.68],fd:2.41*1.59,src:'lambocars.com: 2.41 rear axle behind a 1.59 transfer gear'},
  // 2.37 is quoted for the final drive, but Autocar's measured 8.71 mph per 1000 rpm in 1st on the F1's
  // 315/45 R17 needs 2.98 overall per unit of gear: the quoted figure leaves out a drop gear
  'McLaren F1 (1994)':{r:[3.23,2.19,1.71,1.39,1.16,0.93],fd:2.98,src:'ratios: McLaren via Wikipedia; final from Autocar\'s 8.71 mph/1000 rpm in 1st'},
  'Ferrari Enzo (2002)':{r:[3.15,2.18,1.57,1.19,0.94,0.76],fd:4.10,src:'Wikipedia; supercars.net'},
  'Porsche Carrera GT (2004)':{r:[3.20,1.87,1.36,1.07,0.90,0.75],fd:4.44,src:'conceptcarz; autobytel'},
  'Ford GT (2005)':{r:[2.61,1.71,1.23,0.94,0.77,0.63],fd:3.36,src:'Ricardo M7003GT, autobytel; Ford spec 3.36'},
  'Lamborghini Murciélago LP640 (2006)':{r:[3.091,2.105,1.565,1.241,1.065,0.939],fd:2.95,src:'lambocars.com; final: uniquecarsandparts'},
  'Ferrari 458 Italia (2010)':{r:[3.08,2.19,1.63,1.29,1.03,0.84,0.69],fd:5.14,src:'Wikipedia'},
  'McLaren 720S (2017)':{r:[3.98,2.61,1.91,1.48,1.16,0.91,0.69],fd:3.31,src:'autobytel'},
  'Porsche 911 Turbo S (992, 2020)':{r:[4.89,3.17,2.15,1.56,1.18,0.94,0.76,0.61],fd:3.02,src:'Porsche US technical specifications 2021 (rear axle; the front is 3.33)'},
  'Chevrolet Corvette Z06 (C8, 2023)':{r:[2.91,1.76,1.22,0.97,0.81,0.67,0.53,0.45],fd:5.56,src:'Tremec TR-9080 (GM); 5.56 final, Motor Authority'},
  'McLaren 750S (2023)':{r:[3.98,2.61,1.91,1.48,1.16,0.91,0.69],fd:3.31*1.15,src:'the 720S box with a final drive 15% shorter (McLaren, via designboom)'},
  'Mazda RX-7 (FD, 1993)':{r:[3.483,2.015,1.391,1.000,0.806],fd:4.100,src:'OS Giken (stock ratios); carfromjapan FD3S'},
  'Mazda RX-8 (2004)':{r:[3.760,2.269,1.645,1.187,1.000,0.843],fd:4.444,src:'final 4.444 (40:9); gears unconfirmed'},
  'BMW 330d (F30, 2012)':{r:[4.714,3.143,2.106,1.667,1.285,1.000,0.839,0.667],fd:null,src:'ZF 8HP, BMW media sheet; final drive not found'},
  'Chevrolet Silverado 2500HD Duramax (2020)':{r:[4.541,2.866,2.064,1.719,1.484,1.260,1.000,0.850,0.687,0.631],fd:3.42,
    src:'Allison 10L1000, dieselhub; 3.42 axle with the L5P (GM)'},
  // batch 1 (build 199): the boxes research/vehicles-batch-1 found published. batch:1 holds them out of the spacing law
  // and the family averages, which stay fitted on the boxes above (gearsFitted): they are its out-of-sample check (test91).
  'BMW X5 M (F85, 2015)':{batch:1,r:[5,3.2,2.14,1.72,1.31,1,0.82,0.64],fd:3.15,src:'US spec compilation of the ZF 8HP ratios and 3.15 axle (autobytel 2015 X5 M). BMW\'s later F95 sheet uses essentially the same 8HP set with a 3.154 axle.'},
  'Porsche Cayenne Turbo (958.2, 2014)':{batch:1,r:[4.92,2.81,1.84,1.43,1.21,1,0.83,0.69],fd:2.92,src:'Porsche press kit for the 958 Cayenne Turbo: eight-speed Tiptronic S, rear-axle final 2.92 (front axle is 2.58). Overall ratio uses the rear final, as the 992 Turbo S gearset does.'},
  'Jeep Grand Cherokee SRT (WK2, 2014)':{batch:1,r:[4.7,3.13,2.1,1.67,1.28,1,0.84,0.67],fd:3.7,src:'2014 Jeep Grand Cherokee SRT specifications, media.chrysler.com PDF: 8HP70 ratios and 3.70 axle.'},
  'Toyota Land Cruiser 200 VX 4.5 D-4D (2015)':{batch:1,r:[3.333,1.96,1.353,1,0.728,0.588],fd:3.909,src:'Toyota Australia LandCruiser 200 specification sheet for the 1VD-FTV: AB60F ratios and 3.909 differential. Transfer high range is 1:1 and is not part of the gearset.'},
  'Nissan 370Z (Z34, 2009)':{batch:1,r:[3.794,2.324,1.624,1.271,1,0.794],fd:3.692,src:'2009 Nissan 370Z specifications PDF, 6-speed manual column, final 3.692.'},
  'Honda NSX (NA1, 1991)':{batch:1,r:[3.071,1.727,1.23,0.967,0.771],fd:4.062,src:'1991 Acura NSX specifications, 5-speed column, Honda newsroom.'},
  'Ford F-150 Raptor (2017)':{batch:1,r:[4.696,2.985,2.146,1.769,1.52,1.275,1,0.854,0.689,0.636],fd:4.1,src:'Ford 10R80 ratio set as published for the 2017 F-150, with the Raptor\'s 4.10 axle. Marked unsure because the ratio table was not on the Raptor key-messages PDF captured here.'},
  'Nissan GT-R (R35, 2017)':{batch:1,r:[4.056,2.301,1.595,1.248,1.001,0.796],fd:3.7,src:'2017 Nissan GT-R press kit. Rear final 3.700; the front axle is 2.937. Ratios are stated against the rear final, same convention as the 992 Turbo S.'},
  'Alfa Romeo Giulia Quadrifoglio (2017)':{batch:1,r:[4.055,2.396,1.582,1.192,1,0.872],fd:3.09,src:'FCA Giulia technical specifications, 2.9 V6 BiTurbo manual column.'},
  'Nissan 300ZX Twin Turbo (Z32, 1990)':{batch:1,r:[3.214,1.925,1.302,1,0.752],fd:3.692,src:'1990 Nissan 300ZX Dutch brochure, manual column, final 3.692. Third gear is printed like 1.102 in the scan; 1.302 is the FS5R30A ratio and matches the rest of the column.'},
  'Buick GNX (1987)':{batch:1,r:[2.74,1.57,1,0.67],fd:3.42,src:'THM 200-4R ratios and 3.42 axle as listed by Buick Turbo Regal registries and Hemmings. Hemmings\' table mislabels 4th as reverse; 4th is 0.67 and reverse is about 2.07.'},
  'Jaguar E-Type 3.8 FHC (Series 1, 1961)':{batch:1,r:[3.378,1.861,1.284,1],fd:3.31,src:'Overall ratios 11.18, 6.16, 4.25, 3.31 with the standard 3.31 axle, as listed for the 3.8 fixed-head. Gear ratios are overall divided by 3.31.'},
  'Ford Mustang Fastback 289 (1965)':{batch:1,r:[3.16,2.21,1.41,1],fd:3,src:'1965 Mustang fact sheet (Over-Drive Magazine, from the period specifications): four-speed 3.16/2.21/1.41/1.00, and the 225 hp V8\'s 3.00 axle. Confirmed by the AMA sheet\'s axle column.'},
  'Porsche 911 Carrera RS 2.7 Sport (1973)':{batch:1,r:[3.18,1.83,1.26,0.925,0.724],fd:4.43,src:'Ratios and 4.43 final as compiled by Stuttcars for the RS 2.7. Not re-read from a 1973 Porsche technical sheet in this pass, so the gearset stays unsure.'},
  'BMW M3 (E30, 1986)':{batch:1,r:[3.72,2.4,1.77,1.26,1],fd:3.25,src:'BMW M3 E30 200 PS data sheet (s14motorsport.de, from the BMW brochure): 3.72/2.40/1.77/1.26/1.00 and 3.25 axle. A 3.15 axle was also used.'},
  'Volkswagen Golf GTI (Mk1, 1976)':{batch:1,r:[3.45,1.94,1.29,0.969],fd:3.7,src:'Golf 1 GTI 020 gearbox code GE, 1976-1979, as listed by passiongolfgti: 3.45/1.94/1.29/0.969 and 3.70 final, for 175/70R13.'},
  'Honda Integra Type R (DC2, 1995)':{batch:1,r:[3.23,2.105,1.458,1.034,0.787],fd:4.4,src:'JDM DC2 Type R close-ratio 5-speed as published in Honda brochures and owner references (S80 gearbox). Not re-opened as a Honda PDF in this pass, so the gearset is unsure.'},
  'BMW M5 (E39, 2000)':{batch:1,r:[4.23,2.53,1.67,1.23,1,0.83],fd:2.81,src:'BMW USA 2000 M5 specifications: Getrag Type D, 4.23/2.53/1.67/1.23/1.00/0.83, final 2.81. Some European references quote 3.15; the US press sheet says 2.81 and that is what is used.'},
  'Trabant 601 S (1988)':{batch:1,r:[4.08,2.32,1.53,1.103],fd:3.947,src:'Hungarian Trabant 601 technical compilation (users.atw.hu/trabi601): post-1974 gearbox, 4th 29/32 = 1.103, differential 19/75 = 3.947. Earlier cars used 4th 1.03 and final 4.33.'},
  'Honda S660 (2015)':{batch:1,r:[3.571,2.227,1.529,1.15,0.869,0.686],fd:5.176,src:'Honda S660 main specifications PDF, 6MT column, final 5.176.'},
  'Honda Beat (1991)':{batch:1,r:[3.428,2.166,1.576,1.172,0.941],fd:5.714,src:'Honda Beat fact book, May 1991, 5-speed, final 5.714.'},
  'Suzuki Cappuccino (EA11R, 1991)':{batch:1,r:[3.478,2.021,1.352,1,0.79],fd:5.125,src:'Suzuki CAXF factory ratios as summarised by a buyer\'s guide that quotes the Japanese specification sheet: 3.478/2.021/1.352/1.000/0.790, final 5.125.'},
  'Honda Civic Type R (EK9, 1997)':{batch:1,r:[3.23,2.105,1.458,1.107,0.848],fd:4.4,src:'JDM EK9 Type R 5-speed as published in Honda brochures and the S4C gearbox references: 3.230/2.105/1.458/1.107/0.848, final 4.400. Not re-opened as a PDF here.'},
  'Toyota GR86 (2022)':{batch:1,r:[3.626,2.189,1.541,1.213,1,0.767],fd:4.1,src:'Toyota USA 2022 GR86 eBrochure, manual TL70: 3.626/2.189/1.541/1.213/1.000/0.767, axle 4.100.'},
  'Dodge Viper SRT-10 (2008)':{batch:1,r:[2.66,1.78,1.3,1,0.74,0.5],fd:3.42,src:'The 2008-2010 Viper uses a Tremec TR6060. The ratio set here is the same TR6060 set already used for the C6 Corvette in this repo (2.66/1.78/1.30/1.00/0.74/0.50) with a 3.42 axle. Viper-specific confirmation was not opened, so the gearset is unsure.'},
  'Ram 2500 HO Cummins (2019)':{batch:1,r:[3.75,2,1.34,1,0.77,0.63],fd:3.73,src:'Aisin AS69RC ratios from the 2020 Ram heavy-duty specifications (3.75/2.00/1.34/1.00/0.77/0.63) and a 3.73 axle. The 2019 press release says the high-output Cummins, including the 2500, uses this Aisin 6-speed rather than the 68RFE. The 2020 PDF titles the ratio block as 3500 HO; the 2500 HO uses the same transmission.'},
  'Toyota Hilux 2.8 D-4D (2016)':{batch:1,r:[3.6,2.09,1.488,1,0.687,0.58],fd:3.909,src:'Toyota UK Hilux technical specification, 1GD-FTV 6AT column: 3.600/2.090/1.488/1.000/0.687/0.580, final 3.909. The sheet is a later model year of the same gearbox; the 2016 ratios are marked unsure.'},
  'Volkswagen Amarok 3.0 V6 TDI (2018)':{batch:1,r:[4.714,3.143,2.106,1.667,1.285,1,0.839,0.667],src:'ZF 8HP ratio set, the same family as the existing BMW 330d gearset. The Amarok\'s final drive was not found, so fd is null and the ratios are the generic 8HP set, marked unsure.'},
  'Chevrolet Camaro ZL1 (2017)':{batch:1,r:[2.66,1.78,1.3,1,0.74,0.5],fd:3.73,src:'Tremec TR-6060 ratios shared with the C6 Corvette set already in the repo, with the ZL1 manual\'s 3.73 axle. ZL1-specific confirmation was not opened, so the gearset is unsure.'}
};
const VEHICLE_CATS=PRESET_CATS.filter(c=>VEHICLE_PRESETS.some(p=>p.cat===c));
// The form-shaped vehicle a preset stands for. The body is a fresh copy, so a later edit cannot reach
// back into the table; its platform mass is filled in by buildVehicle, from the engine actually fitted.
// Tyres are bought rated for the car's top speed, the lowest rating that covers it, and one above
// that on a governed car, which could run past its governor if it were removed.
function vehicleFromPreset(p){
  const ch=CHASSIS[p.chassis];
  const fit=Object.assign({},ch.fit,{aF:'none',aR:'none',aFl:'none',weight:'none',gearing:52,
    gov:p.real.limited?p.real.top:0},p.fit);
  const keys=Object.keys(SPEED_RATING), i=keys.findIndex(k=>SPEED_RATING[k].kmh>=p.real.top);
  const rating=keys[Math.min(keys.length-1,(i<0?keys.length-1:i)+(p.real.limited?1:0))];
  return {chassis:p.chassis,drive:fit.drive,gearbox:fit.gearbox,diff:fit.diff,gears:fit.gears,gearing:fit.gearing,
    tireType:fit.tire,tireWidth:fit.tw,tireWidthF:fit.twF||0,tireAspect:fit.ta,wheelDia:fit.wheel,
    aeroFront:fit.aF,aeroRear:fit.aR,aeroFloor:fit.aFl,weightRed:fit.weight,
    brakeType:fit.brake,rotor:fit.rotor,suspension:fit.susp,speedRating:rating,governor:fit.gov,limitKmh:fit.gov||250,
    tc:fit.tc!==false,spacing:'stock',suspFront:(SUSP_REAL[p.name]||{}).f||fit.geoF,suspRear:(SUSP_REAL[p.name]||{}).r||fit.geoR,
    body:Object.assign({name:p.name,fit},p.body)};
}
