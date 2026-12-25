"""Team 1: where does a task belong? Energy balance and money only.
Marks: D = published (link in sources), H = from memory, G = our guess, C = calculated here."""
import json, math, random
SIG=5.670374e-8; S1=1361.; H_YEAR=8766.
R={}
# ---- inputs
p=.104          # D Ember: panels+battery, 97% of hours, Las Vegas, $/kWh
fuel=8.         # D Google paper: rocket fuel floor $/kg
price=dict(today=3600., target=200.)   # D Google paper
eps=.9; Tchip=350.
# ---- 1. law of the ticket:  c/Y + c/e + d*g < p   ->  c_max = (p - d*g)/(1/Y+1/e)
def Y(w_machine, years, w_pv=100., w_rad=None):   # kWh made per launched kg of power plant + cooler + machine
    s=1/w_pv+1/w_machine+(1/w_rad if w_rad else 0)
    return years*H_YEAR/1000/s
def ticket(Y_,e=math.inf,g=0.,d=.01,p_=p):       # d $/GB, g GB per kWh
    return max(0,(p_-d*g))/(1/Y_+1/e)
flux=2*eps*SIG*Tchip**4            # W per m2 of wing, both sides, cold sky, no sunlight on it
w_rad=flux/5.                      # 5 kg/m2 D (2604.27197 base case)
Yc=Y(200.,5,w_rad=w_rad)           # computer: 200 W/kg stripped servers G
R['computer']=dict(wing_W_per_m2=flux,wing_m2_per_MW=1e6/flux,wing_W_per_kg=w_rad,all_in_W_per_kg=1000*Yc/5/H_YEAR,Y=Yc,
  launch_only_price={k:v/Yc for k,v in price.items()}, starlink_Y=28000/575*5*H_YEAR/1000, starlink_price={k:v/(28000/575*5*H_YEAR/1000) for k,v in price.items()})
R['never_line_kWh_per_kg']=fuel/p
R['exchange_kWh_per_kg']={k:v/p for k,v in price.items()}
# tasks: energy kWh per unit, kg moved per unit (up+down), GB moved per unit, machine W/kg, years, slowest wait allowed (s)
wafer=math.pi*.15**2*775e-6*2330
T=[ # name, kWh, kg, GB, W/kg machine, years, wait s, mark
 ('chat answer',3e-4,0,4e-6,None,5,5,'0.3 Wh H, 4 kB G'),
 ('train a big model',310e6,0,1e5,None,5,3e6,'310 GWh D (Epoch), 100 TB in and out G'),
 ('make a picture',1e-3,0,1e-3,None,5,60,'1 Wh, 1 MB G'),
 ('make a video clip',.1,0,5e-3,None,5,600,'0.1 kWh, 5 MB G'),
 ('bitcoin',150e9,0,80,None,5,30,'150 TWh, 80 GB a year H; blocks every 600 s'),
 ('climate model',1e6,0,1e6,None,5,3e6,'1 kWh per GB G'),
 ('stream a film',.01,0,1,None,5,5,'0.01 kWh per GB at the server G'),
 ('aluminium',14,3,0,10,15,1e9,'14 kWh/kg H, 2 kg alumina up, 1 down; machine G'),
 ('steel',4,2.6,0,10,15,1e9,'H/G'),
 ('pure silicon',60,2.2,0,10,15,1e9,'60 kWh/kg H'),
 ('hydrogen from water',52,10,0,200,15,1e9,'H'),
 ('lettuce under lamps',15,1.3,0,10,15,1e6,'G'),
 ('diamond, press',36*5000,2,0,1,15,1e9,'36 kWh/carat D; press 1 W/kg G'),
 ('diamond, plasma',215*5000,3,0,6,15,1e9,'215 kWh/carat D (worst machine); reactor 6 W/kg G'),
 ('chip wafer',1000,wafer*2+20,0,7,15,1e9,'1000 kWh D; 20 kg of chemicals G (real: more)'),
]
rows=[]
for n,E,kg,GB,wm,yr,wait,m in T:
    y=Yc if wm is None else Y(wm,yr); e=E/kg if kg else math.inf; g=GB/E
    c=ticket(y,e,g); c_grid=ticket(y,e,g,p_=.06)
    v='never' if c<fuel else 'today' if c>price['today'] else 'at $200' if c>price['target'] else 'not even at $200'
    rows.append(dict(task=n,kWh_per_kg=None if kg==0 else e,kWh_per_GB=None if GB==0 else 1/g,Y=y,ticket=c,ticket_cheap_grid=c_grid,verdict=v,wait_ok_wheel=wait>=2*234e9/299792458.,mark=m))
rows.sort(key=lambda r:-r['ticket']); R['tasks']=rows
# how firm: 20000 draws, each input wrong by up to x2 (machine, plant, life x1.5, energy, kg)
random.seed(1); N=20000; u=lambda f:math.exp(random.uniform(-math.log(f),math.log(f))); firm={}
for n,E,kg,GB,wm,yr,wait,m in T:
    a=[]
    for _ in range(N):
        y=(Y(200*u(2),5*u(1.5),100*u(2),w_rad*u(2)) if wm is None else Y(wm*u(2),yr*u(1.5),100*u(2)))
        a.append(ticket(y,E/kg*u(2) if kg else math.inf,GB/E*u(3),p_=p*u(1.5)))
    a.sort(); firm[n]=dict(p5=a[N//20],p50=a[N//2],p95=a[-N//20],over200=sum(x>200 for x in a)/N,over3600=sum(x>3600 for x in a)/N,under8=sum(x<8 for x in a)/N)
R['firm']=firm
# ---- 2. address law: flat black sheet, sun on one side, both sides cool. T(r)=T0/sqrt(r); r=(T0/T)^2
T0=(S1/(2*SIG))**.25; R['T0_K']=T0
R['address_AU']={k:(T0/t)**2 for k,t in {'people 20C':293,'chips 77C':350,'chips 100C':373,'solar cells 125C':398,'hot electronics 300C':573,'electronics 500C':773,'melt aluminium 660C':933,'melt silicon 1414C':1687}.items()}
R['sheet_K']={str(a):T0/math.sqrt(a) for a in (.43,.6,1,1.56)}
# ---- 3. what is gained nearer the Sun for a computer? cells (max 125C, may tilt away) + wing + servers
def cells_m2_per_W(r,Tmax=398.):
    # returns electric W per m2, tilting the sheet when it would get too hot
    lo,hi=0,S1/r**2
    f=lambda q:cellT(q)
    if f(hi)<=Tmax: q=hi
    else:
        for _ in range(60):
            m=(lo+hi)/2
            if f(m)>Tmax: hi=m
            else: lo=m
        q=lo
    t=f(q); return 1/(q*eta(t)),t,q
eta=lambda t:.30*(1-.002*(t-298))
def cellT(q):
    a,b=50.,2000.
    for _ in range(60):
        m=(a+b)/2
        if .92*q-eta(m)*q-2*eps*SIG*m**4>0: a=m
        else: b=m
    return a
def kg_per_kW(r,sheet=1.,wing=5.,serv=200.):
    return 1000*(cells_m2_per_W(r)[0]*sheet + wing/flux + 1/serv)
near={}
for name,(sh,wi,se) in dict(base=(1,5,200),heavy_sheet=(3.0,5,200),light_rest=(3.0,2,400)).items():
    rs=[.2+.01*i for i in range(90)]; v=[kg_per_kW(r,sh,wi,se) for r in rs]; i=min(range(len(v)),key=v.__getitem__); one=kg_per_kW(1,sh,wi,se)
    near[name]=dict(at_1AU=one,best=v[i],best_r=max(r for r,x in zip(rs,v) if x<v[i]*1.001),gain=one/v[i],ceiling_if_cells_weigh_nothing=one/(1000*(wi/flux+1/se)))
near['cells_W_per_m2']={str(r):round(1/cells_m2_per_W(r)[0]) for r in (1,.8,.7,.6,.43,.3)}
near['paper_2604_ceiling']=[59/(59-10),34/(34-10)]   # PV 100 W/kg = 10 kg/kW out of 34 to 59 kg/kW D
near['ticket_factor_GTO_only']=500/200               # D Google: $500/kg to GTO ~ $200/kg to LEO
R['near_sun']=near
# ---- 4. the computer of one wheel (20.5 MW)
P=20.5e6; A=math.pi*100**2
R['one_wheel']=dict(film_m2=A,wing_m2=P/flux,wing_share_of_film=P/flux/A,wing_t=P/flux*5/1000,servers_t=P/200/1000,
 kWh_per_GB_needed={k:P/1000/3600/(b/8e9) for k,b in {'267 Mbit/s at 53 M km':267e6,'6.25 Mbit/s at 390 M km':6.25e6}.items()}, wait_min=[2*d/299792458/60 for d in (65e9,234e9)])
# ---- 5. how much of the world can come home as results?
R['share']=dict(data_centres_2030_of_electricity=1000/33000, power_share_of_Grok4=310e6*.06/490e6, power_share_at_p=310e6*p/490e6, gpu_opex_share=.21/2.37)
json.dump(R,open('ground/team1/result.json','w'),indent=1,default=float)
print(json.dumps({k:v for k,v in R.items() if k not in('tasks','firm')},indent=0,default=lambda x:x))
for r in rows:
    f=firm[r['task']]; print(f"{r['task']:22s} e={r['kWh_per_kg'] or 0:9.1f} kWh/GB={r['kWh_per_GB'] or 0:10.3g} Y={r['Y']:7.0f} ticket={r['ticket']:8.2f} grid={r['ticket_cheap_grid']:7.2f} {r['verdict']:18s} [{f['p5']:.2g}..{f['p95']:.3g}] >200:{f['over200']:.2f} >3600:{f['over3600']:.3f} <8:{f['under8']:.2f} wheel:{r['wait_ok_wheel']}")
