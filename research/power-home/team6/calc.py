#!/usr/bin/env python3
"""Team 6, the mirror. Energy balance, size of the light patch, size of torques, money. Nothing here steers anything.
Marks: D published (link in SRC), C calculated here, G our guess, H from memory, P project file.
Needs ./pass (gcc -O3 -march=native -ffast-math -o pass pass.c -lm). Writes result.json. About 3 minutes."""
import json,math
import numpy as np
import sim
from sim import A,run,ssoinc,P as PARKS,MED
pi=math.pi; RE=6378.137; MU=398600.4418; R0=100.
S0=1361.            # D W/m2
RHO=.90             # D Timpe 2026 uses 0.9 for aluminised film; Glasgow uses 1
SUN=.00465*2        # H Sun width 0.533 deg in rad
CLOUD=.70           # G share of the clear-sky beam that is left over a year at desert parks
PV=.21              # H panel efficiency
GRID=.94            # G/H inverter .96 x cables .98
COVER=MED/1000/PV   # D/C real parks: median 40 MW per km2 (19 parks, Wikipedia list + Glasgow) -> 19% of the land is panel
air=lambda el:.1283+.7559*math.exp(-.3878/math.sin(math.radians(el)))   # D Hottel 1976 as used by Celik and McInnes 2024
R={}
# ---- 1. balance, mirror straight above the park, dawn-dusk circle (tilt 45 deg), farm = circle of width W
H=[600,1000,2000,5000,10000,20200,35786]; W=[2,5,10,20]
patch=lambda s,ct=.7071:s*SUN+.2*math.sqrt(ct)
T=[]
for h in H:
    ct=math.sqrt(.5); D=patch(h); row=dict(height_km=h,patch_km=round(D,1),W_per_m2_one_wheel=S0*RHO*ct*A*air(90)/(pi*(D*500)**2))
    for w in W:
        c=min(1,(w/D)**2); full=100*RHO*ct*air(90)*CLOUD*c*PV*GRID; row[f'farm_{w}km']=dict(caught=round(c,4),share_if_all_land_is_panel=float(f'{full:.3g}'),share_real_park=float(f'{full*COVER:.3g}'))
    T.append(row)
R['1_overhead']=T
R['1_chain_1000km_10km_park']=dict(zip(['sunlight on wheel','after tilt 45 deg','after mirror','after clear air','after clouds','falls on the park','falls on panels','electricity','grid'],
  [round(float(x),3) for x in np.cumprod([100,math.sqrt(.5),RHO,air(90),CLOUD,min(1,(10/patch(1000))**2),COVER,PV,GRID])]))
R['1_compare']=dict(long_way_from_wheel_near_sun=.0853,round1_best_single_step=.43,station_near_earth_nasa=12.97,limit_everything_caught_all_panel=round(100*RHO*math.sqrt(.5)*air(90)*CLOUD*PV*GRID,1))
# ---- 2. one year, real parks
case={'600':(600,ssoinc(600),90),'800':(800,ssoinc(800),90),'1000':(1000,ssoinc(1000),90),'1000 noon-midnight circle':(1000,ssoinc(1000),0),'1000 tilt 40':(1000,40,90),'1400':(1400,ssoinc(1400),90),'2000':(2000,ssoinc(2000),90),'5000 tilt 40':(5000,40,90),'10000 tilt 40':(10000,40,90),'20200 tilt 40':(20200,40,90),'GEO 60 E':(35786,0,999)}
FACE=S0*A*8766/1e9*1.0   # MWh? -> GWh a year if always face to the Sun
Y={}
for k,(h,i,n) in case.items():
    r=run(h,i,n,lon=60 if n==999 else 0,step=10 if h<1500 else 30); g=r['dc_MWh']*CLOUD*GRID; used=r['refl_MWh']/RHO/max(r['mean_cos'],1e-9)
    Y[k]=dict(tilt_deg=round(i,1),MWh_year_grid=round(g,1),kWh_day=round(1000*g/365),MWh_year_no_turning_time=round(r['dc_MWh_no_gap']*CLOUD*GRID,1),hours_serving_per_day=round(r['serve_h_per_day'],2),min_per_pass=round(r['min_per_pass'],1),longest_pass_min=round(r['max_min_per_pass'],1),parks_per_day=round(r['parks_per_day'],1),passes_per_park_day=round(r['passes_per_park_day'],2),mean_W_m2=r['mean_W_m2'],best_W_m2=r['best_W_m2'],lit=r['lit_share'],
      share_while_serving=round(100*g/used,3),share_of_whole_year=round(100*g/(FACE*1000),4),per_park={p[0]:round(e*CLOUD*GRID,2) for p,e in zip(PARKS,r['per_park_MWh'])})
    print(k,{a:b for a,b in Y[k].items() if a!='per_park'},flush=True)
R['2_year']=Y
R['2_long_way_same_wheel_MWh_year']=round(.103*8766)
best=max(Y,key=lambda k:Y[k]['MWh_year_grid']); R['2_best']=best; B=Y['1000']['MWh_year_grid']
f=lambda r,c=CLOUD:round(r['dc_MWh']*c*GRID,1); a=(1000,ssoinc(1000),90)
big=[(p[0],p[1],p[2],10.,1000*PV,314.) for p in PARKS]
R['2_what_if_1000km']={'base':B,'6 min to turn':f(run(*a,step=10,dead=360)),'mirror allowed down to 15 deg':f(run(*a,step=10,elmin=15)),'only above 45 deg':f(run(*a,step=10,elmin=45)),'also when Sun is up to 20 deg high':f(run(*a,step=10,sunmax=20)),
  'only after sunset (Sun below 0)':f(run(*a,step=10,sunmax=0)),'the 25 parks all 20 km wide, all land panels':f(run(*a,step=10,pk=big)),'same, no time to turn, 80% clear':f(run(*a,step=10,pk=big,dead=0),.8)}
# ---- 3. how many wheels. Light measured facing the beam, clear air
R['3_wheels_in_view_at_once']={h:{w:round(w/Y[h]['mean_W_m2']) for w in (200,1000)} for h in ('600','1000','2000')}
one=[p for p in PARKS if 'Talatan' in p[0]]; N={}
for h in (600,1000,2000):
    r=run(h,ssoinc(h),90,step=10,dead=0,pk=one); e=r['mean_W_m2']*r['serve_h_per_day']*r['evening_share']; N[h]={w:round(w/e) for w in (200,1000)}
R['3_wheels_in_orbit_for_1_hour_each_evening_one_park']=N
R['3_mirror_must_fill_sky_like_the_Sun_km_at_1000km']=round(1000*SUN,1)
# ---- 5. torque. Pass straight above, Sun square to the orbit
def turn(h):
    a=RE+h; n=math.sqrt(MU/a**3); we=7.292e-5 if h<35000 else n; t=np.linspace(-900,900,36001)*(1 if h<3000 else 4); u=(n-we)*t if h<35000 else 0*t
    if h>35000: return n*math.sqrt(.5),0.   # the target stands still, only the direction to the Sun turns
    r=np.stack([a*np.sin(u),0*u,a*np.cos(u)],1); T=np.array([0,0,RE])-r; T/=np.linalg.norm(T,axis=1)[:,None]; m=T+np.array([0,1.,0]); m/=np.linalg.norm(m,axis=1)[:,None]
    d=np.gradient(m,t,axis=0); w=np.linalg.norm(d,axis=1); wv=np.cross(m,d); al=np.linalg.norm(np.gradient(wv,t,axis=0),axis=1); return w.max(),al.max()
# spinning film (every strip held only by its own pull). In the turning frame: d/dr(T Z')+s r O^2 Z = -2 s O w r^2 -> Z=r u, u=(w/2O) ln(1-x^3+b), b=1.5 f, f = rim weights / film
x=(np.arange(20000)+.5)/20000
def k_of(f):
    b=1.5*f; u=.5*np.log(1-x**3+b); du=-1.5*x**2/(1-x**3+b); zr=u+x*du; w=2*x/len(x); m=((zr+u)/2*w).sum()
    return math.sqrt((((zr-m)**2+(u-m)**2)/2*w).sum())
flat=math.radians(.533/4)    # G allowed bend of the film: a quarter of the Sun's width, it widens the patch by about half
fs=[.1,.3,1,3,10]; R['5_bend_factor']={f_:round(k_of(f_),3) for f_ in fs}; geo_={f_:(.5+f_)*k_of(f_) for f_ in fs}; R['5_torque_factor']={k:round(v,3) for k,v in geo_.items()}
f0=1.; m=.010*A; Tq={}
O02=2*pi*.2/60
for h in (600,1000,5000,35786):
    w,al=turn(h); I=m*R0**2*(.5+f0); need=k_of(f0)*w/flat
    Tq[h]=dict(turn_deg_per_s=round(math.degrees(w),4),stiff_not_spinning_Nm=float(f'{.25*m*R0**2*al:.3g}'),
      spin_0p2_rpm=dict(torque_Nm=float(f'{I*O02*w:.3g}'),film_bends_deg=float(f'{math.degrees(k_of(f0)*w/O02):.3g}')),
      flat_enough=dict(rpm=float(f'{need*60/2/pi:.3g}'),rim_speed_m_s=float(f'{need*R0:.3g}'),torque_Nm=float(f'{I*need*w:.3g}'),station_gyros=float(f'{I*need*w/258:.3g}')),
      floor_any_rim_weight_Nm=float(f'{min((.5+q)*k_of(q) for q in (.1,.3,1,3,10,30,100))*m*R0**2*w*w/flat:.3g}'),
      spin_costs_times_more=(float(f'{I*need*w/(.25*m*R0**2*al):.3g}') if al else None))
R['5_torque']=Tq; R['5_light_can_give_Nm']=round(S0/2.998e8*A*R0*4/(3*pi),1)   # upper limit: one half black and one half mirror: difference S/c on A/2, arm 4R/3pi, doubled for generosity
# drag and light
rho=dict([(500,6.0e-13),(600,1.4e-13),(700,4.0e-14),(800,1.5e-14),(900,7e-15),(1000,4e-15),(1500,6e-16),(2000,2e-16)])   # H middling Sun, up to 5x more or less (team2 table)
hs=np.array(list(rho)); lr=np.log(list(rho.values())); dens=lambda h:math.exp(np.interp(h,hs,lr)) if h>=500 else 6e-13*math.exp((500-h)/60)
def life(h,m_,face=.5,mult=1):
    t=0; x_=h
    while x_>300 and t<100*365.25*86400:
        a=(RE+x_)*1e3; v=math.sqrt(MU*1e9/a); d=dens(x_)*mult*v*2.2*A*face/m_*a; dt=min(5e2/d,3e6); x_-=d*dt/1e3; t+=dt
    return t/86400
M={g:g/1000*A+500 for g in (5,10,20)}   # G hub 500 kg. Compare: Eaerendil-1 142 kg in all for 324 m2 (D), Glasgow 3,052 kg for 162,000 m2 (D)
R['5_life_days_10g']={h:[round(life(h,M[10],mult=q),1) for q in (3,1,1/3)] for h in (600,800,1000,1400)}
R['5_push']={h:dict(air_mm_s2=float(f"{.5*dens(h)*(MU*1e6*1e3/((RE+h)*1e3))*2.2*A*.5/M[10]*1e3:.2g}"),light_mm_s2=round(2*S0/2.998e8*.5*A/M[10]*1e3,2)) for h in (600,800,1000)}
R['5_light_push_m_s_per_day']=round(2*S0/2.998e8*.5*A/M[10]*86400,1)
# ---- 4. money
pv=lambda y,r=.07:(1-(1+r)**-y)/r
hw=375.; mon={}
for g,m_ in M.items():
    mon[g]=dict(mass_kg=round(m_),**{f'{p} $/MWh':dict(earns_year=round(B*p),worth_per_kg_10y=round(B*p*pv(10)/m_,1),launch_price_break_even=round(B*p*pv(10)/m_-hw,1)) for p in (60,100,200)})
R['4_money']=mon
top=R['2_what_if_1000km']['same, no time to turn, 80% clear']
R['4_dream']=dict(MWh=top,mass_kg=round(M[5]),worth_per_kg_20y_200usd=round(top*200*pv(20)/M[5]),note='every kindness at once: 25 parks 20 km wide and all panel, no turning time, 5 g/m2, 20 years, 200 $/MWh')
kwh=1000*B/365
R['4_battery']=dict(job_kWh_each_day=round(kwh),battery_kWh=round(kwh/.9),battery_price_usd=round(kwh/.9*125),wheel_hardware_usd=round(M[10]*hw),wheel_launch_usd={'3,000 $/kg':round(M[10]*3000),'200 $/kg':round(M[10]*200)},stored_kWh_usd_per_MWh=65)
R['4_battery']['times_dearer_with_200_launch']=round((M[10]*(hw+200))/(kwh/.9*125),1); R['4_battery']['times_dearer_today']=round((M[10]*(hw+3000))/(kwh/.9*125))
# heat: all light sent down is extra light for the Earth
refl=B/(Y['1000']['share_while_serving']/100)*.72*RHO
R['6_heat_kWh_per_useful_kWh']=round(.7*refl/B)          # .7 kept by the Earth (H); coal 2.5, NASA station 1.48 (team 3)
R['6_warming_K_for_1TW']=round(.7*refl/B*.00233/1.48,2)
R['inputs']=dict(park_density_MW_km2=round(MED,1),cover=round(COVER,3),air_overhead=round(air(90),3),film_m2=round(A))
R['SRC']=dict(air_and_parks='https://eprints.gla.ac.uk/317607/2/317607.pdf',parks='https://en.wikipedia.org/wiki/List_of_photovoltaic_power_stations',khavda='https://en.wikipedia.org/wiki/Gujarat_Hybrid_Renewable_Energy_Park',mirror='https://arxiv.org/pdf/2612.16208',gyro='https://eprints.gla.ac.uk/253463/4/253463.pdf',hardware_price='https://eprints.gla.ac.uk/298815/1/298815.pdf',battery='https://ember-energy.org/latest-updates/batteries-now-cheap-enough-to-deliver-solar-when-it-is-needed/',battery2='https://www.energy-storage.news/global-energy-storage-cost-reductions-slow-sharply-in-2026-as-lithium-ion-prices-rise-bnef/',evening_price='https://thundersaidenergy.com/downloads/duck-curves-us-power-price-duckiness-over-time/',evening_price_de='https://modoenergy.com/research/en/european-solar-capture-rate-capture-price-summer-heatwave-q2-2026-price-spikes-evening-recovery-germany-italy-spain-france-poland',launch='https://beyondtmrw.org/article/launch-cost-per-kg-compared-which-numbers-are-real-prices',reflect_orbital='https://en.wikipedia.org/wiki/Reflect_Orbital')
json.dump(R,open(sim.H+'/result.json','w'),indent=1); print(json.dumps({k:v for k,v in R.items() if k not in('2_year','SRC')},indent=1))
