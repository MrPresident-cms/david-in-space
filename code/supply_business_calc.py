"""Arc One "solve it" department: supply chain and business. Prints every number quoted in supply_business.json.
Run: python3 supply_business_calc.py  (about 10 s, numpy only). Reads nothing, edits nothing, fixed random seed.
Tags: P = project file, S = outside page opened (see "sources"), A = assumption made here. Money in 2026 US$. "Leaf" = one 700 m collector.
PASS MARKS were written down before the sums and stand at the head of each test."""
import math, numpy as np
R=np.random.default_rng(7); M=100_000
U=lambda a,b,n=M:R.uniform(a,b,n)
LU=lambda a,b,n=M:np.exp(R.uniform(math.log(a),math.log(b),n))
pc=lambda x:f'{100*float(np.mean(x)):.0f}%'
q=lambda x,d=3:' / '.join(f'{v:,.{d}g}' if abs(v)<1000 else f'{v:,.0f}' for v in np.percentile(x,[5,50,95]))
def h(t): print('\n=== '+t)
def drivers(ok,**v):                                   # which input decides: rank correlation of each input with pass/fail
    c={k:np.corrcoef(np.argsort(np.argsort(x)),ok)[0,1] for k,x in v.items()} if 0<np.mean(ok)<1 else {k:0 for k in v}
    return ', '.join(f'{k} {c[k]:+.2f}' for k in sorted(c,key=lambda k:-abs(c[k])))
# ------------------------------------------------------------------ base (P)
N=110088; PEAK=35200; FLAT=11244; SUP=.88; H=8766; AF=490000*.95
CAP=4000*SUP; SOOT=235*SUP; PADS=(44+76)*SUP            # Leaves a year at: 4,000 flights, 235 flights, two pads already reviewed (44 P, 76 S)
RATES=(('crash',PEAK),('15-y flat',FLAT),('4,000 flights',CAP),('235 flights',SOOT))
PUMP=490000*1361*math.cos(math.pi/4)*.95*.20*.90*.50/.85 # W of pump light per Leaf
RFL=PUMP*.85*.70*.5*.6                                   # W of microwaves on the relay per Leaf
GRID=5.14*.90*.90*.975                                   # MW mean to the grid per new Leaf in Arc One, all pauses counted
GEO=41.5; DUTY=1/3                                       # MW while sending from high Earth orbit, share of the day (P)
pts=[(0,.99),(5,.78),(10,.64),(15,.52)]; kk=math.log(.64/.52)/5
def age(t):
    for (a,x),(b,y) in zip(pts,pts[1:]):
        if t<=b: return x*(y/x)**((t-a)/(b-a))
    return .52*math.exp(-kk*(t-15))
mean=lambda L:sum(age(i+.5) for i in range(int(L)))/int(L)

h('0 THE RATE x LIFE RULE: a fleet can never be larger than yearly launches x life')
print(f'Leaves a year: 4,000 flights {CAP:,.0f}; 235 flights {SOOT:,.0f}; two US pads at 44 + 76 flights {PADS:,.0f}. The 15-year flat rate of {FLAT:,} needs {FLAT/SUP:,.0f} flights, {FLAT/SUP/4000:.1f} times the 4,000 cap')
for nm,r in RATES[1:]+(('120 flights',PADS),):
    for L in(10,15,30): 
        n=min(r*L,N); print(f'  {nm:14s} life {L:2d} y: fleet {n:8,.0f} ({n/N:.1%}), mean output Arc One {n*GRID*mean(L)/1e3:6.2f} GW = {n*GRID*mean(L)*H/1e6:6.0f} TWh/y = {n*GRID*mean(L)*H/1e6/31750:.2%} of world; same number in Earth orbit {n*GEO*DUTY*.9*mean(L)/1e3:6.2f} GW')
h('0b NEED AS A SHARE OF WORLD OUTPUT AT FOUR BUILD RATES (P needs, P/S world figures)')
print(' '*24+''.join(f'{a:>15s}' for a,_ in RATES))
rows=[('aramid (para)',2.420,108400),('carbon fibre, booked',12.2,326080),('carbon fibre, deep boom',8.7,326080),('argon 8.3 Mt',33,8.3e6),('polyimide 1%',.0908,20529),('iodine',.407,34000),('gallium, 85% rec.',.0104,900),('gallium, 0% rec.',.0484,900),('boron nitride',.455,25000),('oxygen',4110/SUP,400e6),('solar film km2/3,070',AF/1e6,3070),('solar film km2/80 thin',AF/1e6,80),('pump diodes GW/5',PUMP/1e9,5),('converters 9 MW/706 GW',.00896,706)]
for n_,k,w in rows: print(f'  {n_:22s}'+''.join(f'{k*r/w:15.1%}' for _,r in RATES))

# ================================================================== PART 1
h('1 CARBON FIBRE. Pass: in 80% of runs the need fits into spare capacity in year 7, half of the spare left for others')
use=U(.5,1); dem=U(148500,224510); gc=U(.05,.15); gd=U(.05,.15); cut=U(0,.38); need1=(10100-8400*cut)*1.1/1e3+U(0,1.1)
spare=(326080*(1+gc)**7-dem*(1+gd)**7)*use
for nm,r in RATES[:3]: ok=need1*r<=.5*spare; print(f'  {nm}: need {q(need1*r)} t; passes {pc(ok)}; decided by',drivers(ok,fibre_growth=gc,other_users_growth=gd,boom_saving=cut,grade=use,demand_today=dem))
print(f'  {CAP:,.0f} a year: 8.7 t x = {8.7*CAP:,.0f} t = {8.7*CAP/(326080-224510):.0%} of 2025 idle capacity; at 15-y flat {8.7*FLAT/(326080-224510):.0%}')

h('2 HEAT-SHIELD TILES. Pass: yearly need under half of world output in 80% of runs')
rep=LU(.0005,.05); wt=LU(2000,15000)
for nm,r in RATES[1:3]:
    fl=r/SUP; nd=fl/100*14+fl*14*rep; ok=nd<=.5*wt; print(f'  {nm}: {q(nd)} t; passes {pc(ok)}; at 0.2% or less per flight {pc(ok[rep<=.002])}, above 1% {pc(ok[rep>.01])};',drivers(ok,replacement=rep,world=wt))
    print('   highest replacement per flight that still fits 5,000 t:',f'{(2500-fl/100*14)/(fl*14):.2%}')

h('3 HALL THRUSTERS. Pass: 95% of collectors arrive with 90% of thrusters alive')
T=2*.5*3e6/(2500*9.80665); burn=31400*2500*9.80665/T/3600; print(f'  thrust {T:.0f} N, full-power burn {burn:,.0f} h, so a 3,000 h test covers {3000/burn:.1f} times the need')
from math import comb
def surv(n,pf,k): return sum(comb(n,i)*pf**i*(1-pf)**(n-i) for i in range(k+1))
for n in(40,150,250):
    k=int(n*.1); lo,hi=0,.5
    for _ in range(50): m=(lo+hi)/2; lo,hi=(m,hi) if surv(n,m,k)>.95 else (lo,m)
    print(f'  {n} units, {k} may fail: each unit may fail with chance up to {lo:.1%} in {burn:,.0f} h; yearly units at 15-y flat {n*FLAT/1e6:.2f} M, at 4,000 flights {n*CAP/1e6:.2f} M')
eta=LU(2000,12000); sh=U(1.5,4); pf=1-np.exp(-(burn/eta)**sh); print('  characteristic life 2,000-12,000 h (A), wear shape 1.5-4 (A): passes',pc(pf<=.063),'; needs a characteristic life of',f'{burn/(-math.log(1-.063))**(1/3):,.0f} h at shape 3')

h('4 POWER CONVERTERS. Pass: mass 2.0 t or less and need under 25% of 2025 solar output')
reg=U(.05,.35); kk_=U(4,11); m=89.6e3*reg/kk_/1e3; g=89.6*reg*FLAT/1e3/706; ok=(m<=2)&(g<=.25)
print(f'  mass {q(m)} t; share {q(g)}; passes {pc(ok)}; if 10% or less regulated {pc(ok[reg<=.1])};',drivers(ok,regulated=reg,kW_per_kg=kk_)); print(f'  largest regulated share at 4.5 / 11 kW/kg: {2*4.5/89.6:.0%} / {2*11/89.6:.0%}')

h('5 RELAY COATINGS. Pass: hottest point 100 C or less at end of life in 90% of runs')
def Tr(a,e,w=1657.): 
    th=np.radians(np.arange(0,45.1,1))[:,None]; return ((w*np.cos(th)+a*1361*np.sin(th)).max(0)/(2*e*5.67e-8))**.25-273.15
a_=U(.35,.75); e_=U(.75,.90); t_=Tr(a_,e_); ok=t_<=100; print(f'  {q(t_)} C; passes {pc(ok)};',drivers(ok,absorbs=a_,emits=e_),f'; worst alpha at e=.85: {Tr(np.array([.65]),.85)[0]:.0f} C at .65; e=.80, alpha .5: {Tr(np.array([.5]),.80)[0]:.0f} C')
P0=2369; w=P0*(1-.5*.75); t2=Tr(a_,e_,w); print(f'  if it still emits 85%+: passes {pc(ok[e_>=.85])}; if it absorbs 50% or less: {pc(ok[a_<=.5])}; both {pc(ok[(e_>=.85)&(a_<=.5)])}')
print(f'  with 75% amplifiers instead of 60%: waste {P0*(1-.3):,.0f} -> {w:,.0f} W/m2, passes {pc(t2<=100)}, median {np.median(t2):.0f} C; coating mass 13-33 kt against 1.62 - 1.34 = 0.28 Mt spare lift (1.87/1.4 P)')

h('6 GALLIUM. Pass: 25% of world output or less in 80% of runs')
rec=U(0,.9); wd=U(2.5,7); waf=PUMP/(wd*1e6)*.9e-3*5320/.7*.482; kg=waf*(1-rec)+3.7
for nm,r in RATES[1:3]: ok=kg*r/1e3<=225; print(f'  {nm}: {q(kg*r/1e3)} t; passes {pc(ok)}; with 50%+ recovery {pc(ok[rec>=.5])};',drivers(ok,recovery=rec,watts_per_chip_area=wd))

h('7 RELAY LASER CELLS. Pass: 5% of world gallium or less, and the wafer is still 200 um thick at its last use')
reuse=LU(5,200); pol=LU(.5,10); lay=3.; cellA=PUMP*.85*.7/115e3
ga=cellA*(lay*1e-6*.35*2+ (350e-6/reuse))*5320*.482   # kg per Leaf
for nm,r in RATES[1:3]:
    ok=(ga*r/1e3<=45)&(reuse*pol<=150); print(f'  {nm}: passes {pc(ok)};',drivers(ok,reuses=reuse,polish_um=pol)); need=cellA*r*350e-6*5320*.482/1e3/45; print(f'    reuses needed about {need:.0f}, so each polish may remove at most {150/need:.1f} um')

h('8 BORON NITRIDE. Pass: 25% of world output or less in 80% of runs')
wb=LU(10000,50000); mix=U(.6,1)
for nm,r in RATES[1:3]: ok=455*mix*r/1e3<=.25*wb; print(f'  {nm}: need {q(455*mix*r/1e3)} t; passes {pc(ok)};',drivers(ok,world=wb,ceramic_share=mix))
print(f'  world output must be at least {455*FLAT/1e3/.25:,.0f} t (15-y flat) or {455*CAP/1e3/.25:,.0f} t (4,000 flights)')

h('9 RECTIFIER DIODES. Pass: 0.1 trillion a year or less at the flat rate, no diode above its rating')
gw=5.14e-3*FLAT; print(f'  new grid power {gw:.0f} GW a year; one diode per watt = {gw*1e9/1e12:.3f} trillion; at 0.5 W {gw*2e9/1e12:.3f}; at 87 mW {gw*1e9/.087/1e12:.2f}; at 4,000 flights and 1 W {5.14e-3*CAP*1e9/1e12:.3f}')
r_=np.linspace(0,1,2001)[1:]; s=1/math.sqrt(4.88); I=np.exp(-(r_/s)**2*1.0); I=I/(np.sum(I*r_)/np.sum(r_)); peak=I[0]; avg=1e9/28.7e6
for wmax in(.5,1,2):
    d=np.maximum(avg*I/wmax,8); print(f'  bell-shaped beam, peak {peak:.1f}x mean ({peak*avg:.0f} W/m2 DC): at most {wmax} W each and at least 8 per m2 (A): mean {np.sum(d*r_)/np.sum(r_):.0f} per m2, {np.sum(d*r_)/np.sum(r_)*28.7e6*gw/1e12:.3f} trillion a year; centre {d[0]:.0f}, edge {d[-1]:.0f} per m2')

h('10 COUNTRY RISK DRILL. Largest supplier gone for 24 months. Pass: 70% of planned output kept. Programme may buy 25% of what is left (A)')
it=[('gallium, 2-y stock',900+9,.99,.0104,2),('gallium, no stock',909,.99,.0104,0),('iodine, 2-y stock',33768,.68,.407,2),('iodine, no stock',33768,.68,.407,0),('carbon fibre, deep boom',326080,.525,8.7,0),('argon',8.3e6,.22,33,0),('solar cells, ground type km2',3070,.80,AF/1e6,0),('boron nitride (share unknown, 60% A)',25000,.60,.455,0)]
for n_,w,s_,k,st in it: print(f'  {n_:38s}'+'  '.join(f'{nm}: {min(1,.25*w*(1-s_)/(k*r)+st/2):.0%}' for nm,r in RATES[1:]))

h('11 ENERGY PAYBACK. Pass: paid back in half the ten-year life in 90% of runs')
tj=LU(203,538); cell=U(.015,.10); y1=5.14*H*.9*.9*.975*3.6e-3
def pay(t,y,a): 
    x=1-t*a/(y*.95); return np.where(x>0,-np.log(np.maximum(x,1e-9))/a,99)
a_=cell+.018; p=pay(tj,y1,a_); ok=p<=5; print(f'  Arc One: {q(p)} y; passes {pc(ok)}; never pays back within 10 y {pc(p>10)};',drivers(ok,energy_spent=tj,cell_ageing=cell)); 
for c in(.015,.05,.10): s_=(cell>c-.007)&(cell<c+.007); print(f'   cell ageing near {c:.1%} a year: passes {pc(ok[s_])}, median {np.median(p[s_]):.1f} y')
p2=pay(tj*U(.75,1.0),GEO*DUTY*.9*H*3.6e-3,a_); print(f'  largest energy bill that pays back in 5 y at 5% cell ageing {y1*.95*(1-math.exp(-.068*5))/.068:.0f} TJ; same hardware in high Earth orbit: {q(p2)} y; passes {pc(p2<=5)}')

h('12 STAGE GATES. Pass: in 95% of runs, spending before the first large vote stays under US$250 bn, and the mean is under half of the no-stop plan')
c0,c1,c2,c3=U(.3,1),LU(5,20),LU(40,160),LU(30,200); p1,p2_,p3=U(.5,.95),U(.2,.7),U(.2,.7); u=R.random((3,M))
sp=c0+(u[0]<p1)*(c1+(u[1]<p2_)*(c2+(u[2]<p3)*c3)); full=c0+c1+c2+c3
print(f'  spent {q(sp)} bn, mean {sp.mean():.0f}; no-stop plan {q(full)}, mean {full.mean():.0f}; under 250: {pc(sp<250)}; mean ratio {sp.mean()/full.mean():.2f}; stops before gate 2 money {pc(sp<=c0+c1)}')

h('13 WHO OWNS. Pass: no member can block alone (under 33.3% of the money) and nobody above the 25% cap, in 90% of membership cases')
big=np.array([20,15.8,18.4,5.9,2.8]); names=('US','EU','China','India','Russia'); j=R.random((M,5))<.5; oth=U(.2,1)*37.1; tot=(big*j).sum(1)+oth; mx=(big*j).max(1)/tot
print(f'  each big member joins by coin toss, others 20-100%: no lone blocker {pc(mx<1/3)}, cap kept {pc(mx<=.25)};',drivers(mx<1/3,others=oth,big_members=j.sum(1).astype(float)))
for f_ in(.3,.5,.7,1.): s_=abs(oth/37.1-f_)<.05; print(f'   other countries joining at {f_:.0%}: no lone blocker {pc(mx[s_]<1/3)}, 25% cap kept {pc(mx[s_]<=.25)}')
cp=np.minimum((big*j)/tot[:,None],.25); ren=cp/(cp.sum(1)+oth/tot)[:,None]; print('   with votes capped at 25% whatever is paid, shares then rescaled to 100%: no lone blocker',pc(ren.max(1)<1/3)); ren2=np.minimum((big*j)/tot[:,None],.20); ren2=ren2/(ren2.sum(1)+oth/tot)[:,None]; print('   votes capped at 20%: no lone blocker',pc(ren2.max(1)<1/3))

h('14 BEAM SWITCH. Pass: wrongful world-wide stop 2% a year or less in 95% of runs')
n_=R.integers(30,101,M); w_=LU(.001,.05); cor=LU(.001,.2); pr=1-np.exp(-(n_*(n_-1)/2*(w_/52)**2*52+n_*w_*cor)); ok=pr<=.02
print(f'  {q(pr*100)} % a year; passes {pc(ok)};',drivers(ok,members=n_.astype(float),yearly_error=w_,copying=cor)); ind=1-np.exp(-(n_*(n_-1)/2*(w_/52)**2*52)); print('  if stops were independent: passes',pc(ind<=.02))
three=1-np.exp(-(n_**3/6*(w_/52)**3*52+n_*w_*cor**2)); print('  if three members are needed instead of two: passes',pc(three<=.02)); print(f'   100 members, 1% each, 5% copied, three needed: {1-math.exp(-(100**3/6*(.01/52)**3*52+100*.01*.05**2)):.2%} a year')
print(f'  100 members, 1% each, 5% of stops copied by an ally: {1-math.exp(-(100*99/2*(.01/52)**2*52+100*.01*.05)):.1%} a year; copying must stay under {.0101/(100*.01):.1%} for 1% extra')
print(f'  a drill with 100 clean stops out of 100 only shows a failure rate below {1-.05**(1/100):.1%} (95% sure); below 0.1% needs {math.log(.05)/math.log(.999):,.0f} clean stops')

h('15 INSURANCE. Pass: levy US$5/MWh or less and the fund stays solvent for 10 years in 99% of cases')
mw=3110e6
for F,pf in((40000,.0005),(40000,.001),(40000,.002),(40000,.01),(12510,.0005),(12510,.001),(12510,.002),(12510,.01)):
    n=20000; k=R.poisson(F*pf,(n,10)); unit=R.uniform(123,225,(n,1))/1e3; big_=R.poisson(F*pf*.01,(n,10))*np.exp(R.uniform(0,math.log(30),(n,10)))   # 1 loss in 100 hurts others: US$1-30 bn (A)
    loss=k*unit+big_; cum=np.cumsum(loss,1); yr=np.arange(1,11); lv=np.percentile((cum/yr)[:,2:].max(1),99); print(f'  {F:,} flights a year, 1 failure in {1/pf:,.0f}: mean loss US${loss.mean():.1f} bn/y, safe levy US${lv:.1f} bn/y = US${lv*1e9/mw:.1f}/MWh = US${lv*1e9/F/1e6:.2f} M a flight')

h('16 MOON. Pass: Moon-made metal cheaper than launching it from Earth in 50% of runs')
e=LU(74,1000); hw=LU(5000,20000); yld=LU(1,30); run=U(.05,.20); L=U(5,15); crf=.05/(1-1.05**-L); moon=(hw+8.6*e)*(crf+run)/yld; gain=e-moon; ok=gain>0
print(f'  passes {pc(ok)}; at 10+ kg per kg a year {pc(ok[yld>=10])}; at launch under US$278/kg {pc(ok[e<278])}; both {pc(ok[(e<278)&(yld>=10)])}; launch above US$500/kg and 10+ kg {pc(ok[(e>500)&(yld>=10)])};',drivers(ok,launch_price=e,plant_yield=yld,plant_price=hw,running=run))
print(f'  under a 4,000-flight cap 39% Moon-made mass lifts {CAP:,.0f} to {4000*SUP*107.8/(107.8-28.7):,.0f} Leaves a year whatever it costs')

h('17 FIRST CUSTOMERS, a 1 MW unit. Pass: income covers cost in 50% of runs at US$100/MWh or more')
ma=LU(.3,2); kgp=LU(3000,20000); la=LU(300,3000); mass=4225*ma+1500; crf=.05/(1-1.05**-10); E=1*H*.9*mean(10); cost=mass*(kgp+la)*1.25*(crf+.03)/E
own=LU(300,1000)/1e-6/1e6  # US$ per W of a satellite's own array (A)
val=own*1e6*(crf)/(H*.9*mean(10)); ok=cost<val
print(f'  1 MW unit: {q(mass/1e3)} t, cost on board US$ {q(cost)}/MWh; a satellite\'s own panels at US$300-1,000 per W (A) cost US$ {q(val)}/MWh; hosted payloads pass {pc(ok)}; at US$100/MWh {pc(cost<=100)}, below 1,000 {pc(cost<=1000)}')
b=cost/(.5*.7*.5*.6); print(f'  sent by laser to other satellites (17.5% arrives, 60% of the time): US$ {q(b)}/MWh, passes {pc(b<val)};',drivers(b<val,unit_kg_price=kgp,area_mass=ma,own_panel_price=own))
print(f'  computing on board (A): chips and servers US$30 M per MW; five years of ground power at US$100/MWh = US${5*H*100/1e6:.1f} M per MW; lifting 13.7 t per MW at US$280-930/kg = US${13.7*.28:.1f}-{13.7*.93:.1f} M; break-even launch price US${5*H*100/13700:.0f}/kg')
print(f'  100 MW of satellites x US$1,000/MWh x {H} h = US${100*H*1000/1e9:.2f} bn a year at most')

h('18 KEY MATERIALS. Pass: 40 t of gallium a year from two countries outside China, neither above 60%')
al=U(45e6,65e6); ppm=U(35,70); bx=U(2.2,2.8); recv=U(.2,.5); perMt=1e6*bx*ppm*1e-6*recv; pot=al*bx*ppm*1e-6*recv
print(f'  gallium in one 1 Mt/y refinery {q(perMt)} t (A: ore 35-70 g/t, 20-50% caught); all refineries outside China {q(pot)} t; 40 t needs {q(40/perMt)} Mt/y of refining, {np.median(40/pot):.1%} of it; passes with two plants of 1 Mt/y {pc(2*perMt>=40)}, two of 2 Mt/y {pc(4*perMt>=40)}')

# ================================================================== PART 2
h('A THE CHIP ROUTE FOR MICROWAVES (replaces tubes)')
print(f'  microwaves per Leaf {RFL/1e6:.2f} MW')
for nm,r in RATES[:3]:
    n7=RFL*r/7; print(f'  {nm}: {n7/1e9:.1f} billion chips of 7 W; at 1 mm2 (A) {n7*1e-6:,.0f} m2 of wafer = {n7*1e-6/(12973e6*.0254**2):.2%} of 8.37 km2 made in 2025 (S); at 4 mm2 {4*n7*1e-6/(12973e6*.0254**2):.2%}; 200 mm wafers {n7*1e-6/.8/.0314/1e3:,.0f} thousand; gallium in a 3 um layer {n7*1e-6*3e-6*6150*.833/1e3:.2f} t, {n7*1e-6*3e-6*6150*.833/.2/1e3:.1f} t bought at 20% use (A)')
print(f'  world silicon wafers {12973e6*.0254**2/1e6:.2f} km2; one relay {88*RFL/1026**2:.0f} W/m2 = {88*RFL/1026**2/7:.0f} chips per m2, {100/math.sqrt(88*RFL/1026**2/7):.1f} cm apart')
print(f'  heat of one 7 W chip at 60 / 70 / 78.9%: {7/.6-7:.1f} / {3:.1f} / {7/.789-7:.1f} W; one 1 kW tube 667 W; chip bill at US$1-3 (A): US${RFL/7/1e6:.1f}-{3*RFL/7/1e6:.1f} M per Leaf')
geoRF=1361*AF*.2*.9*.6; print(f'  Earth-orbit collector: {geoRF/1e6:.1f} MW of microwaves, {geoRF/490000:.0f} W/m2, {geoRF/490000/7:.0f} chips per m2, {geoRF/7/1e6:.1f} M chips; 24 collectors {24*geoRF/7/1e6:.0f} M chips')
el=1/(3e8/5.8e9/(1+math.sin(math.radians(60))))**2; print(f'  Earth-orbit collectors must steer 60 degrees: antennas every {100/math.sqrt(el):.1f} cm, {el:,.0f} per m2, {geoRF/490000/el:.2f} W each, {el*490000/1e6:.0f} M channels per collector, {24*el*490000/1e9:.0f} billion for 24; at 0.2 mm2 each (A) {24*el*490000*.2e-6:,.0f} m2 = {24*el*490000*.2e-6/(12973e6*.0254**2):.3%} of a year of wafers')
for d in(.04,.10): y=math.pi*d*5.8e9/3e8*math.sin(math.radians(8.7)); print(f'  {d*100:.0f} cm between chips: power kept when steering 8.7 degrees (edge of the Earth) {(math.sin(y)/y)**2:.0%}')

h('B PUMP DIODES')
need=PUMP*CAP/1e9; print(f'  at 4,000 flights {need:.0f} GW a year = {need/5:.0f}x of 5 GW; at 235 flights {PUMP*SOOT/1e9:.1f} GW = {PUMP*SOOT/5e9:.1f}x; 1,670 GW was {PUMP*PEAK/5e9:.0f}x')
cum={2003:1.557,2004:2.688,2008:14.53,2013:138.2,2014:178.2,2009:22.73,2007:7.97,2021:945.7,2022:1183,2010:39.76,2023:1581}
ad=lambda y:cum[y]-cum[y-1]; print(f'  solar (S): added {ad(2004):.2f} GW in 2004 and {ad(2014):.0f} GW in 2014 = {ad(2014)/ad(2004):.0f}x in 10 years; {ad(2008):.1f} GW in 2008 and {ad(2022):.0f} GW in 2022 = {ad(2022)/ad(2008):.0f}x in 14 years')
b5=LU(1,20); g_=U(.10,.40); yrs=np.log((b5+need)/b5)/np.log(1+g_); print(f'  years until diode makers can add {need:.0f} GW a year: {q(yrs)}; within 20 years {pc(yrs<=20)}, within 30 {pc(yrs<=30)};',drivers(yrs<=20,growth=g_,base=b5))
print(f'  sunlight-pumped laser at an assumed 5% sun-to-laser against {.2*.9*.5:.0%} through cells: no diodes, {.09/.05:.1f}x more collectors, needs lenses not film')
print(f'  diode light per watt of grid power: now {PUMP/5.14e6:.1f} W; without fibre stage {PUMP*.85/5.14e6:.1f}; with better relay chips and cells (0.60 x 0.75) {PUMP*.85/(5.14e6*.45/.30):.1f} W: {PUMP/5.14e6/(PUMP*.85/(5.14e6*.45/.30)):.2f}x less')
print(f'  infrared straight to ground solar farms (link .70, air .80, cells .50): {.70*.8*.5/(.7*.5*.6*.82*.74):.2f}x more grid power per diode watt in clear sky')
print(f'  Earth-orbit microwaves: 0 GW of pump diodes')

h('C SLOWER RAMP OVER 40-60 YEARS')
def ramp(g,base,cap,L,Y=70):
    f=[];
    for y in range(Y): f.append(min(cap,(base*(1+g)**y-base)*1e9/PUMP))
    return [sum(f[max(0,y-L+1):y+1]) for y in range(Y)],f
for g,L in((.27,30),(.27,15),(.27,10),(.15,30)):
    fl,f=ramp(g,5,CAP,L); print(f'  diodes +{g:.0%} a year, {L}-y life, 4,000 flights: full rate in year {next((i for i,x in enumerate(f) if x>=CAP-1),None)}; fleet year 20/30/45/60: '+' / '.join(f'{fl[y]:,.0f}' for y in(20,30,45,60)))
g=U(.10,.35);L=U(10,30);cp_=LU(235,4000)*SUP; mxf=cp_*L; print('  largest fleet ever, any growth: '+q(mxf)+f'; reaches 110,088 in {pc(mxf>=N)}, 50,000 in {pc(mxf>=50000)}, 10,000 in {pc(mxf>=10000)};',drivers(mxf>=50000,flights=cp_,life=L))
print(f'  full 110,088 needs rate x life = {N:,}: {N/CAP:.0f} years of life at 4,000 flights, {N/SOOT:.0f} years at 235')

h('D SOLAR FILM')
for nm,r in RATES[1:]: print(f'  {nm}: {r*AF/1e6:,.0f} km2 a year = {r*AF/1e6/3070:.0%} of all solar modules of 2025, {r*AF/1e6/80:.1f}x thin film')
A24=24*AF/1e6; print(f'  24 collectors: {A24:.1f} km2 in all, {A24/5:.1f} km2 a year over 5 years = {A24/5/80:.1%} of thin film, {A24/5/3070:.2%} of all solar, {A24*1e6*1361*.17/1e6/5:,.0f} MW a year of space silicon against a 1 MW a year space line planned for 2025 (S): {A24*1e6*1361*.17/1e6/5:,.0f}x')
print(f'  20 um silicon: {AF*20e-6*2330/1e3:.1f} t per collector; at 4,000 flights {AF*20e-6*2330/1e3*CAP/1e3:.0f} kt a year; launch {107.8+21.7:.0f} t = {129.5/107.8:.2f} flights, so {CAP/1.2:,.0f} Leaves a year; output at 17% instead of 20% cells: {17/20:.0%}')
c1=AF/20*2e-6*5320*.482; print(f'  mirrors 20x with gallium arsenide cells 2 um: {c1:.0f} kg gallium per collector; 24 in 5 years {c1*24/5/1e3:.2f} t a year = {c1*24/5/1e3/900:.2%}; at 4,000 flights {c1*CAP/1e3/900:.0%} of world output (before wafer losses)')
print(f'  CIGS, 1.17 t indium per collector (P): 24 in 5 years {1.17*24/5:.1f} t = {1.17*24/5/1100:.1%}; at 4,000 flights {1.17*CAP/1100:.1f}x world output')

h('E COST: "ARC ONE SMALL", microwaves from high Earth orbit. Monte Carlo')
ma=LU(.15,.525); c1=LU(2000,20000); lr=U(.10,.22); la0=LU(280,1500); lafl=LU(75,300); pw=GEO*U(.7,1.4); du=U(.30,.60); L=U(10,30); ag=U(.025,.06); r=U(.03,.08); op=U(.01,.03); ov=U(1.1,1.3); rect=U(30,100); gr=U(300,1000); prop=1.23
b=np.log2(1-lr); aa=(1-ag)/(1+r); disc=.95*aa**.5*(1-aa**L)/(1-aa); disc=disc
V=dict(mass=ma,first_kg_price=c1,learning=lr,launch_start=la0,launch_floor=lafl,watts=pw,duty=du,life=L,ageing=ag,interest=r,upkeep=op,ground=rect)
def lcoe(n,avg=False,parts=False):
    f=n**b/(1+b if avg else 1); hw=490000*ma*c1*f; ln=490000*ma*prop*np.maximum(la0*n**np.log2(.9),lafl); sp=(hw+ln)*ov
    gd=pw*1e6*(28.7e6/1e9*rect+gr/1e3)*ov; af=(1-(1+r)**-L)/r; E1=pw*du*.9*H; Ed=E1*disc
    crfg=r/(1-(1+r)**-30); out=(sp*(1+op*af)+gd*(crfg+op)*af)/Ed
    return (out,sp,gd,E1,Ed) if parts else out
for n in(24,240,2400,8640):
    x,sp_,gd,E1,Ed=lcoe(n,parts=True); xa=lcoe(n,True); tot=n*(lcoe(n,True,True)[1]+gd)/1e9
    print(f'  n={n:5d}: newest unit US$ {q(x)}/MWh; average so far {q(xa)}; below 104 {pc(x<=104)}, below 255 {pc(x<=255)}, below 610 (NASA 2024) {pc(x<=610)}; all built so far US$ {q(tot)} bn; output {np.median(n*E1*disc*r/(1-(1+r)**-L))/1e6:,.1f} TWh/y')
x=lcoe(8640); ok=x<=104; print('  what decides at 8,640:',drivers(ok,**V))
print('  medians: all runs / passing runs: '+'; '.join(f'{k} {np.median(v):.3g} / {np.median(v[ok]):.3g}' for k,v in V.items()))
full_={'learning 18%+':lr>=.18,'first unit under US$6,000/kg':c1<=6000,'mass under 250 g/m2':ma<=.25,'life 20 y+':L>=20,'sending 45%+ of the day':du>=.45}; c=np.ones(M,bool)
for k,v in full_.items(): c&=v; print(f'   + {k}: {pc(c)} of runs, of these below 104 {pc(ok[c])}, below 255 {pc(x[c]<=255)}')
print(f'  floor: ground station and grid alone US$ {q(gd*(r/(1-(1+r)**-30)+op)/(E1*.70))}/MWh at 70% mean output')
full2={'ground under US$45/m2':rect<=45,'learning 18%+':lr>=.18,'first unit under US$5,000/kg':c1<=5000,'sending 50%+ of the day':du>=.5,'interest under 5%':r<=.05}; c=np.ones(M,bool)
for k,v in full2.items(): c&=v; print(f'   ++ {k}: {pc(c)} of runs, of these below 104 {pc(ok[c])}, below 150 {pc(x[c]<=150)}')
c=c&(ma<=.2)&(ag<=.04)&(gr<=600); print(f'   ++ and mass under 200 g/m2, ageing under 4%, cable under US$600/kW: {np.mean(c):.2%} of runs, of these below 104 {pc(ok[c])}')
w_=[math.cos(math.radians(max(0,a-60))) for a in np.arange(.5,105,1)]; print(f'  tilting up to 45 degrees off the Sun each day: sending 8 h -> {2*105/15:.0f} h ({105/180:.0%} of the day), power averaged over those hours {np.mean(w_):.0%}, energy {sum(w_)/60:.2f}x')
print(f'  Arc One as designed (P): US$342-1,650, improved US$137-697; share below 104: 0% of 20,000 runs')
def arc(late):                                       # P cost lines in US$ trn; independent second build of the project's own Monte Carlo
    lines=[(1.21,4.85),(1.33,8.88),(1.0,3.75),(.55,2.2),(.0454,.182),(.486,1.62),(.17,.566),(2,6)]; c=[LU(*z) for z in lines]; gg=2.16 if late else 1; lx=1.8 if late else 1
    t=(c[0]+c[1]*lx+c[2]+c[4]+c[7]+(c[3]+c[5]+c[6])*gg)*U(1.2,1.4)*1.05; LL=30 if late else 10; d_=sum(age(i+.5)*1.05**-(i+.5) for i in range(LL)); return t*1e12/(N*GRID*H*gg*d_)
for l_ in(0,1): z=arc(l_); print('   rebuilt here:','improved' if l_ else 'today',q(z),'US$/MWh, below 104',pc(z<=104),', below 255',pc(z<=255))
# price needed / subsidy path
h('E2 LEARNING BY BUILDING, like solar: years 10-60')
gro=U(.15,.35); price=104; n=np.full(M,2.); rate=np.full(M,2.); sub=np.zeros(M); hit=np.full(M,np.inf); subhit=np.full(M,np.nan); Ycap=SOOT/ (ma/.15)
hit255=np.full(M,np.inf); s255=np.full(M,np.nan)
subp=np.zeros(M)
for y in range(11,61):
    rate=np.minimum(rate*(1+gro),Ycap); n=np.minimum(n+rate,8640); x,_,_,_,Ed=lcoe(n,parts=True); live=n<8640
    for tgt,hh,ss,acc in((104,hit,subhit,sub),(255,hit255,s255,subp)):
        nw=(x<=tgt)&np.isinf(hh); hh[nw]=y; ss[nw]=acc[nw]; go=np.isinf(hh)&live; acc[go]+=(np.maximum(x-tgt,0)*Ed*rate)[go]/1e9
for t,hh,ss in((104,hit,subhit),(255,hit255,s255)):
    k=np.isfinite(hh); print(f'  235 flights a year, up to 8,640 collectors: new units reach US${t}/MWh by year 60 in {pc(k)} of runs; year {q(hh[k])}; public top-up until then US$ {q(ss[k])} bn')
print(f'  fleet built by year 60: {q(n)}; reached 8,640 in {pc(n>=8640)}')
capn=Ycap*L; print(f'  largest live fleet at 235 flights: {q(capn)}; output {q(capn*pw*du*.9*.7*H/1e6)} TWh a year')

h('F ORBITING MIRRORS over existing solar farms: no cells, no lasers, no tubes')
alt=U(800,1500); sl=alt*U(1.0,1.5); spot=.0093*sl; farm=U(5,12); capt=np.minimum(1,(farm/spot)**2); mam=LU(.02,.08); serve=U(.03,.15)
pm=490000*1361*.88*U(.6,.9)*U(.55,.75)*capt*U(.10,.18)/1e6; mw_=pm*serve; Em=mw_*H; x=490000*mam*(c1*np.maximum(300,1)**b+la0)*ov*(r/(1-(1+r)**-L)+op)/Em
print(f'  one 700 m mirror: spot {q(spot)} km wide, {q(pm)} MW extra while aimed, {q(mw_)} MW mean; {q(490000*mam/1e3)} t; US$ {q(x)}/MWh at the 300th; below 104 {pc(x<=104)}')
print(f'  mean kW per tonne: mirror {q(mw_/(490000*mam/1e6))}; Arc One {GRID*.79/73.5*1e3:.0f}; Earth-orbit microwave {GEO*DUTY*.9*.79/73.5*1e3:.0f}')
print(f'  mirrors over one farm for full sunlight: {np.median((math.pi/4*(spot*1e3)**2)/(490000*.88*.75)):.0f}; one gives {np.median(490000*.88*.75/(math.pi/4*(spot*1e3)**2))*100:.2f}% of sunlight = {np.median(490000*.88*.75/(math.pi/4*(spot*1e3)**2))*4e5:,.0f} times full moonlight (400,000th of the Sun)')

h('G LAUNCH LICENCE')
for f_ in(12,120,235,4000,12777,40000): print(f'  {f_:6,d} flights a year: one every {8766/f_:7.1f} h; pads at 76 a year {math.ceil(f_/76)}; expected casualties at the legal limit, launch + return {2*f_*1e-4:.3f} a year; soot {f_*4.25:,.0f} t; 110,088 collectors take {N/SUP/f_:,.0f} years')
print(f'  24 collectors at 150 g/m2: {24/SUP:.0f} flights; at 525 g/m2: {24/SUP*3.5:.0f}; over 5 years {24/SUP/5:.0f}-{24/SUP*3.5/5:.0f} a year')

h('H WHO PAYS: a small first plan')
n=24; _,_,gd,E1,_=lcoe(n,parts=True); tot=n*(lcoe(n,True,True)[1]+gd)/1e9; dev=LU(8,30); al_=tot+dev
print(f'  24 collectors + 1 GW station US$ {q(tot)} bn; development US$8-30 bn (A); together {q(al_)} bn; over 20 years {q(al_/20)} bn a year; US${np.median(al_)/20/8.2:.2f} per person a year; share of 2025 carbon-price income {np.median(al_)/20/107:.1%}')
g01=10.; print(f'  first ten years: gates 0 and 1, US${g01} bn = US$1 bn a year = {1/107:.1%} of carbon-price income, {1/686:.2%} of the space economy; US 20% = US$0.20 bn; with US and China out the others pay {100/61.6:.2f}x')
print(f'  against the old low case of US$856 bn a year: {856/1:.0f}x smaller; whole small plan {8560/np.median(al_):.0f}x smaller than US$8.56 trn; runs under US$5 bn a year: {pc(al_/20<=5)}, under 2.5: {pc(al_/20<=2.5)}')
print(f'  after the first US$10 bn, the rest over ten more years: US$ {q((al_-10)/10)} bn a year')
print(f'  output of 24 collectors: {24*GEO/1e3:.2f} GW while sending, {24*GEO*DUTY*.9/1e3:.2f} GW mean new, {24*GEO*DUTY*.9*mean(10)*H/1e6:.1f} TWh a year over ten years = {24*GEO*DUTY*.9*mean(10)*H/1e6/31750:.4%} of world')

h('I REPLACEMENT')
low=446*10/N*1e3; cc=(LU(1.21,4.85)+LU(1.33,8.88)*1+LU(1.0,3.75))*1.05*U(1.2,1.4)*1e12/N; ccl=(LU(1.21,4.85)+LU(1.33,8.88)*1.8+LU(1.0,3.75))*1.05*U(1.2,1.4)*1e12/N; Lc=U(10,30); ml=np.array([mean(k) for k in range(0,31) if k] )[(Lc-1).astype(int)]; pr_=U(47.5,95)
for nm,c_,g_ in(('today\'s chain',cc,1),('better chain',ccl,2.16)): z=GRID*g_*H*ml*Lc*pr_/c_; print(f'  Arc One, all costs, life 10-30 y, US$47.5-95: sales over next set {q(z)}; covered {pc(z>=1)}; life 25+ {pc(z[Lc>=25]>=1)}')
print(f'  Arc One low case: US${low:.1f} M per Leaf each time')
for L_ in(10,15,20,30):
    for pr in(95,175): 
        s1=GRID*H*mean(L_)*L_*pr/1e6; print(f'   life {L_} y, US${pr}/MWh: sales cover {s1/low:.0%}; with the better chain (x2.16 output, dearer lasers) {s1*2.16/(low*(1+.8*1.33/(1.21+1.33+1.0))):.0%}',end=';')
    print()
for n in(24,2400,8640):
    _,sp_,_,E1,_=lcoe(n,parts=True); S=E1*.95*(1-(1-ag)**L)/ag
    for pr in(95,175,255): c=S*pr/sp_; print(f'   Earth orbit n={n}, US${pr}/MWh: lifetime sales over cost of the next set, no interest: {q(c)}; covered in {pc(c>=1)}, with 2% upkeep and 30% for the ground {pc(c>=1.6)}',end=';')
    print()
_,sp_,_,E1,_=lcoe(8640,parts=True); S=E1*.95*(1-(1-ag)**L)/ag; ok=S*95/sp_>=1.6; print('   renewing only film and tiles (assumed 60% of the bill) at 8,640 and US$95:',pc(S*95/(.6*sp_)>=1.6)); print('   decides at 8,640 and US$95:',drivers(ok,**V)); 
for a,z in((10,15),(15,20),(20,25),(25,30)): s_=(L>=a)&(L<z); print(f'    life {a}-{z} y: covered in {pc(ok[s_])}')

h('J CLIMATE')
for n in(24,2400,8640):
    x=lcoe(n); print(f'  n={n}: extra cost per tonne avoided against wholesale US$95, grid at 0.45 t/MWh: US$ {q((x-95)/.45)}; at 0.10 t/MWh (a mostly clean grid, A): {q((x-95)/.10)}; under US$100 a tonne {pc((x-95)/.45<=100)} / {pc((x-95)/.10<=100)}; cheaper than a US$250/MWh firm gap {pc(x<=250)}')
print(f'  US$1 bn a year of ground solar with batteries at US$104/MWh makes {1e9/104/1e6:.1f} TWh and avoids {1e9/104*.45/1e6:.1f} Mt a year')

h('K QUICK STRESS OF THE FIVE "SOLVED ON PAPER" ITEMS at the 15-year flat rate')
w=LU(2.5e6,8.3e6); print('  argon under 25% of world output:',pc(33*FLAT/w<=.25),'; recovery from the oxygen plants needed 12.7% against 30% asked')
use=U(.4,.95); print('  iodine under 25%:',pc(.370*FLAT/use/34000<=.25),'; lowest coating use that passes',f'{.370*FLAT/34000/.25:.0%}')
frac=U(.01,.05); print('  polyimide under 25%:',pc(.454*frac/.05*FLAT/20529<=.25)); 
print('  aramid under 25% of para capacity:',pc(LU(431,2200)*1.1*FLAT/1e3/108400<=.25),'; glass yarn removes it'); print(f'  oxygen {4.11e6*FLAT/SUP/1e9/400:.0%} of 400 Mt; if world output is only 250 Mt {4.11e6*FLAT/SUP/1e9/250:.0%}')
