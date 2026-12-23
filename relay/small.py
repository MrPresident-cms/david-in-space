#!/usr/bin/env python3
"""Small versions of the relay: table, tile, CubeSat, first panels. Runs alone, prints and writes small.json.
Labels: D documented (link), C calculated here, G our guess (23 Dec 2026), P project file, M from memory, page not opened."""
import json, math, os
pi=math.pi; HERE=os.path.dirname(os.path.abspath(__file__)); OUT={}
def put(k,v,u,l,digits=3):
    r=lambda x: float(f'{x:.{digits}g}') if isinstance(x,float) else ([r(y) for y in x] if isinstance(x,(list,tuple)) else x)
    OUT[k]={'value':r(v),'unit':u,'label':l}; print(f'{k}: {r(v)} {u} [{l}]')
S0=1361.; c=2.998e8; lam=c/5.8e9; EUR=.86
P=json.load(open(HERE+'/power.json')); R3=P['sizes']['value']['hoped 3x3']; GR=P['air x field to direct current x grid']['value']
RF=R3['rf_sun']*1e6/615**2            # W/m2 of microwaves from sunlight, hoped parts
Rs=R3['field_km']*1e3*615/2/lam       # way to the field, from the project sum
put('dollar to euro',EUR,'EUR for 1 USD','G')

print('\n== A table')
A=.11*.06; steps=[('sunlight on cell 1 to electricity',.136),('electricity to red LED light',.85*.40),('LED light that lands on cell 2, 0.5 m, with lens',.40),
 ('light to electricity in cell 2',.18),('store and steady voltage',.60),('electricity to radio, module at 14 dBm',.025/.150)]
lr=c/869.5e6; d=.10; g=10**.2; fr=g*g*(lr/(4*pi*d))**2; steps+=[('radio over 10 cm, two simple antennas',fr),('radio to electricity in the harvest board',.45)]
w=1000*A; put('A light on cell 1 in full sun',w,'W','C'); chain=[]; radio=0
for n,e in steps:
    w*=e; chain.append([n,round(e*100,1),float(f'{w*1e3:.3g}')])
    if n.startswith('electricity to radio'): radio=w
    print(f'   {n:52s} {e*100:5.1f} %  leaves {w*1e3:.3g} mW')
OUT['A chain']={'value':chain,'unit':'step, % kept, mW left (mean)','label':'C from G efficiencies; radio step is the free space rule'}
put('A whole chain, Sun to last LED',w/(1000*A)*100,'%','C')
put('A radio may be on, share of time from energy / legal in 869.40 to 869.65 MHz',[radio/.025*100,10.],'%','C / M, EU rule 869.4-869.65 MHz: 500 mW, 10%')
put('A seconds of sending in an hour, from energy / legal',[radio/.025*3600,360.],'s','C')
put('A received while sending at 10 cm / 30 cm / 1 m',[25*g*g*(lr/(4*pi*x))**2 for x in(.1,.3,1.)],'mW','C')
put('A radio strength at 10 cm / public limit at 869 MHz',[.025*g/(4*pi*.01),869.5/200],'W/m2','C / M, ICNIRP 2020')
col=205**2*S0/1e6
put('big chain, collector to socket: sunlight to laser',3.63/col*100,'%','P')
put('big chain, collectors: Sun to socket, best hour / year mean',[R3['full']['las_best']/(24*col)*100,R3['full']['las_mean']/(24*col)*100],'%','C from power.json')
put('big chain, sunlight on the relay itself to socket, best hour / year mean',[R3['full']['sun_best']/R3['sun_light']*100,R3['full']['sun_mean']/R3['sun_light']*100],'%','C from power.json')
partsA1=[('2 solar cells 6 V, 1 W, about 110 x 60 mm',16),('red power LED with lens, resistor, heat plate, card tube',15),('charge board for small cells and a 5 to 10 F supercapacitor',20),
 ('2 LoRa boards for 868 MHz with antenna, CE marked, for example Seeed Wio-E5 or Dragino LA66',60),('2 simple multimeters',40),('breadboard, wire, clamps, black card for the light tube',25)]
A1=sum(x[1] for x in partsA1); ev=413.96; ant=60; A2=A1+ev+ant; rd=219.93*EUR*1.21
OUT['A parts']={'value':partsA1,'unit':'EUR with VAT','label':'G 23 Dec 2026'}
put('A1 signal version / A2 with Powercast harvest board and 2 antennas',[float(A1),A2],'EUR','G; board 413.96 with VAT is D https://www.digikey.at/en/products/detail/powercast-corporation/P21XXCSR-EVB/9385201')
put('A3 cheaper: UHF reader made for 865 to 868 MHz plus LED tags, with 21% VAT and 20 for tags',rd+20,'EUR','reader 219.93 USD D https://store.gototags.com/gototags-e310-uhf-rfid-desktop-usb-reader-eu/, rest G')
e310=10**((25+2)/10)/1e3; put('A3 reader 25 dBm + 2 dBi (round wave, half lost): tag gets at 0.3 m',e310*1e3*.5*1.64*(c/866.5e6/(4*pi*.3))**2,'mW','C'); put('A3 strength at 0.3 m',e310/(4*pi*.09),'W/m2','C')

print('\n== B tile')
for s,ar in(('60 mm',.0036),('100 mm',.01)):
    put(f'B weight of a {s} tile at 200 / 1000 / 1500 / 21900 g/m2',[ar*x for x in(200.,1000.,1500.,21900.)],'g','C')
cell=30.18e-4; pdc=2*cell*S0*.28*.9; put('B 100 mm tile, two space cells 80 x 40: electric / microwaves at 35%',[pdc,pdc*.35],'W','C')
put('B watts of microwaves for each kg: Jaffe tile / ours 100 mm at 1500 g/m2 / big design',[S0*.08/21.9,pdc*.35/.015,RF/.2],'W/kg','C')
put('B Sun to microwaves of the 100 mm tile',pdc*.35/(S0*.01)*100,'%','C')
put('B lamp needed: light on a 100 mm tile',S0*.01,'W','C')
costB=dict(boards=(1500,5000),cells=(600,2000),chips=(300,1500),lamp_and_measuring_days=(1000,6000),vacuum=(0,6000),travel=(500,2500)); OUT['B cost']={'value':costB,'unit':'EUR low, high','label':'G 23 Dec 2026, helpers at the university not paid'}
put('B sum',[float(sum(x[i] for x in costB.values())) for i in(0,1)],'EUR','G')

print('\n== C orbit')
tab=[(200,2.789e-10),(250,7.248e-11),(300,2.418e-11),(350,9.518e-12),(400,3.725e-12),(450,1.585e-12),(500,6.967e-13),(600,1.454e-13),(700,3.614e-14),(800,1.17e-14),(1000,3.019e-15)]
def rho(h):
    for (a,p),(b,q) in zip(tab,tab[1:]):
        if h<=b: return p*(q/p)**((h-a)/(b-a))
    return tab[-1][1]
def fall(h,am,f=1.,cd=2.2):
    t=0.
    while h>200:
        a=6378e3+h*1e3; v=rho(h)*f*cd*am*math.sqrt(3.986e14*a); dt=1000./v; t+=dt; h-=1.
        if t>86400*365*200: return 200.
    return t/86400/365.25
am_open=.5*50/22; am_shut=.08/22   # 50 m2 film turning, 22 kg; packed 16U
for h in(500,550,600,720): put(f'C falls from {h} km: film open, days (thin/mean/thick air) / film stuck, years',[[fall(h,am_open,f)*365.25 for f in(.3,1.,3.)],[fall(h,am_shut,f) for f in(.3,1.,3.)]],'days, years','C, air table M (Vallado)')
put('C check: the same sum for LightSail 2 (32 m2, 5 kg, 720 km), years thin/mean/thick air; it really took 3.4',[fall(720,.5*32/5,f) for f in(.3,1.,3.)],'years','C; mass M; dates D https://en.wikipedia.org/wiki/LightSail. So our days may be 4 or more times too short')
Pt=1.; At=.01*.7; Dd=1.2
for r in(550e3,1500e3):
    pr=Pt*4*pi*At/lam**2/(4*pi*r*r)*.55*pi*Dd**2/4; put(f'C 1 W from a 100 mm tile, dish 1.2 m, {r/1e3:.0f} km: received W / signal over noise dB in 10 kHz',[pr,10*math.log10(pr/(1.38e-23*500*1e4))],'W, dB','C, 500 K noise G')
pr=Pt*4*pi*At/lam**2/(4*pi*550e3**2)*.55*pi*Dd**2/4
put('C years to collect the energy of one AA battery (10 kJ) that way',1e4/pr/3.156e7,'years','C')
put('C spot on the ground from a 100 mm tile at 550 km, wide',2*lam*550e3/.1/1e3,'km','C')
kg=24.; put('C launch at SpaceX list price: smallest order (50 kg) / 24 kg by weight',[350e3*EUR,7000*kg*EUR],'EUR','C; 350,000 USD to 50 kg and 7,000 USD/kg D https://newspaceeconomy.ca/2026/02/27/spacex-rideshare-pricing-as-of-february-2026-what-it-costs-whats-included-and-how-buyers-budget-a-mission/')
C2=dict(platform=(600,1500),booms_film=(500,1500),cells_and_tile=(150,500),people_8_for_3_years=(1000,1700),tests=(100,300),launch_deployer_transport=(350,700),licences_law_insurance=(40,200),ground_and_control=(30,150))
C1=dict(platform=(150,350),booms_film=(100,300),cells_and_tile=(40,120),people_mostly_students=(150,500),tests=(20,100),launch_deployer_transport=(0,200),licences_law_insurance=(20,80),ground_and_control=(5,40))
for n,q in(('C1 small, 3U, 10 m2',C1),('C2 real, 16U, 50 m2',C2)):
    OUT[n+' cost parts']={'value':q,'unit':'thousand EUR low, high','label':'G 23 Dec 2026'}; lo,hi=(sum(x[i] for x in q.values()) for i in(0,1)); put(n+' with 30% reserve',[lo*1.3/1e3,hi*1.3/1e3],'million EUR','G')

print('\n== D panels')
rows=[]
for D,bus in((10,120),(20,200),(49,800),(205,5300)):
    A_=D*D; pf=RF*A_; low=[A_*x/1e3 for x in(200,1500)]
    peak=lambda R:pf*A_/(lam*R)**2
    rows.append([D,D/math.sqrt(2),low[0]+bus,low[1]+bus,pf/1e3,2*lam*Rs/D/1e3,peak(Rs),2*lam*550e3/D/1e3,peak(550e3),pf*.815*GR/1e3])
    print(f'  {D} m: boom {rows[-1][1]:.1f} m, {rows[-1][2]:.0f} kg hoped, {rows[-1][3]:.0f} kg at 1500 g/m2, microwaves {pf/1e3:.0f} kW | from 36,000 km: spot {rows[-1][5]:.0f} km, middle {rows[-1][6]:.2g} W/m2 | from 550 km: spot {rows[-1][7]:.2f} km, middle {rows[-1][8]:.2g} W/m2; socket at most {rows[-1][9]:.0f} kW')
OUT['D panels']={'value':[[float(f'{x:.3g}') for x in r] for r in rows],'columns':['side m','boom m','kg with 200 g/m2','kg with 1500 g/m2','microwaves kW','spot from 36,000 km, km','middle W/m2','spot from 550 km, km','middle W/m2 from 550 km','socket kW if the field catches the whole spot'],'label':'C, hoped cells and chips; weight of the rest is G, 205 m is P'}
put('D launch at 7,000 USD/kg: 10 m, 20 m hoped / 1500 g/m2',[[r[2]*7000*EUR/1e6,r[3]*7000*EUR/1e6] for r in rows[:2]],'million EUR','C')

m=[r[2:4] for r in rows]; perkg=[(100,200),(100,200),(50,100),(30,70)]
OUT['D cost']={'value':[[r[0],float(f'{a[0]*q[0]/1e3:.2g}'),float(f'{(a[1] if r[0]<205 else a[0])*q[1]/1e3:.2g}')] for r,a,q in zip(rows,m,perkg)],'columns':['side m','million EUR low','million EUR high'],'label':'G: weight x thousand EUR per kg '+str(perkg)+', CubeSat step is about 160 to 390'}; print(OUT['D cost'])
d20=rows[1][8]; put('20 m panel at 550 km: a dish 3.6 m gets / after a 50% rectifier',[d20*.55*pi*1.8**2,d20*.55*pi*1.8**2*.5],'W','C, dish 55% G'); put('one pass above 45 degrees, minutes',2*550/7.0/60,'min','C, straight overhead, 7.0 km/s over ground')
print('\n== never in small')
aim=[(.1,'tile 100 mm'),(7.,'CubeSat film 7 m, all antennas'),(20.,'panel 20 m'),(205.,'panel 205 m')]; nv=[]
for D,n in aim:
    pf=RF*D*D; dens=pf*D*D/(lam*Rs)**2; one=dens*.8*lam**2*.5; nv.append([n,pf,min(2*lam*Rs/D/1e3,1e9),dens,dens*pi*25,one]); print(f'  {n}: sends {pf:.3g} W, spot {2*lam*Rs/D/1e3:.4g} km (Earth 12,742), middle {dens:.2g} W/m2, a dish of 10 m gets {dens*pi*25:.2g} W, one ground antenna {one:.1g} W')
OUT['never']={'value':[[r[0]]+[float(f'{x:.3g}') for x in r[1:]] for r in nv],'columns':['what','sends W','spot km, flat sum','middle W/m2','10 m dish gets W','one ground antenna gets W'],'label':'C'}
put('how much the middle of the beam drops when the width halves','16 times (width to the power 4)','','C')
put('way to the field',Rs/1e3,'km','C'); put('microwaves from sunlight, hoped',RF,'W/m2','C from power.json')
json.dump(OUT,open(HERE+'/small.json','w'),indent=1)
