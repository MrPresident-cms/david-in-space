"""Novelty study: numbers behind the six proposed ideas. Run: python3 novelty_calc.py
Project inputs come from test/blueprints/calc.py, research/heat/heat.py, theory.json, radiation.json. 'ASSUMED' marks unsourced inputs."""
import math, json, numpy as np
from scipy.linalg import solve_banded
from scipy.optimize import brentq
S=5.670374e-8; G0=1361.; c0=299792458.; EM=1.70; C=lambda T:T-273.15
GN=G0*math.cos(math.radians(45)); AL=.85; ETA=.95*.20; out={}

print('=== 1. Heat spreading rule for a freestanding film cooled only by radiation')
def peak(N,kt,q,sun,r0,n=1500):
    """Hottest point (K). q W/m2 is released in N discs of radius r0 per m2; 'sun' W/m2 is absorbed evenly; both faces radiate."""
    R=1/math.sqrt(math.pi*N); r0=min(r0,R)
    re=np.concatenate([np.linspace(0,r0,60),np.geomspace(r0,R,n)[1:]]) if r0<R*.999 else np.linspace(0,R,n)
    rc=(re[1:]+re[:-1])/2; ar=np.pi*np.diff(re**2); m=len(rc)
    src=np.where(rc<r0,ar,0); src=q/N*src/src.sum()
    T=np.full(m,((sun+q)/(EM*S))**.25); g=kt*2*np.pi*re[1:-1]/np.diff(rc)
    for _ in range(200):
        h=4*EM*S*T**3; b=src+ar*(sun-EM*S*T**4+h*T); d=h*ar; d[:-1]+=g; d[1:]+=g
        a=np.zeros((3,m)); a[0,1:]=-g; a[1]=d; a[2,:-1]=-g
        Tn=solve_banded((1,1),a,b); e=abs(Tn-T).max(); T=T+np.clip(Tn-T,-150,150)
        if e<1e-7: break
    return T[0]
def rule(N,kt,q,r0): return q/(2*math.pi*N*kt)*(math.log(1/math.sqrt(math.pi*N)/r0)-.25)   # K above mean film temperature, for small rises
def need(lim,kt,q,sun,r0f):
    f=lambda x: C(peak(math.exp(x),kt,q,sun,r0f(math.exp(x))))-lim
    return math.exp(brentq(f,math.log(5),math.log(3e6),xtol=1e-3))
q=GN*ETA*.55; sun_ok=AL*GN-GN*ETA; sun_dbl=AL*GN-GN*ETA*.45
print(f'heat at emitters q = {q:.1f} W/m2; even load without it {sun_ok:.1f}; total {q+sun_ok:.1f} W/m2 -> mean film {C(((q+sun_ok)/(EM*S))**.25):.1f} C')
print(f'heat.py adds q on top of a balance that already holds it: load {q+sun_dbl:.1f} W/m2, floor {C(((q+sun_dbl)/(EM*S))**.25):.1f} C, i.e. counted twice')
proj=lambda N: min(.005,max(.0005,.12/math.sqrt(math.pi*N)))
a=[round(need(L,200*1e-6,q,sun_dbl,proj)) for L in (60,70)]; b=[round(need(L,200*1e-6,q,sun_ok,proj)) for L in (60,70)]
print('emitters/m2 for 60, 70 C, 1 um Al: as in spots.py',a,' double count removed',b)
out['spots_repro']=a; out['spots_fixed']=b
print('same, foil 1..50 um, 70 C, fixed: N, N*t(um), pitch mm')
for t in (1,3,6,12,25,50):
    N=need(70,200*t*1e-6,q,sun_ok,proj); print(f'  {t:3d} um  N={N:7.0f}  N*t={N*t:6.0f}  pitch={1000/math.sqrt(N):5.1f} mm')
print('real chips are smaller than the assumed heat disc, and 1 um film conducts less than bulk:')
for k,r0 in ((200,.5e-3),(160,.5e-3),(160,.25e-3),(160,.1e-3)):
    N=need(70,k*1e-6,q,sun_ok,lambda _:r0); d=rule(N,k*1e-6,q,r0)
    print(f'  k={k} W/mK, chip radius {r0*1e3:.2f} mm: N={N:.0f}/m2, pitch {1000/math.sqrt(N):.1f} mm, {q/N*1e3:.0f} mW each; rule gives a rise of {d:.1f} K, full solution {C(peak(N,k*1e-6,q,sun_ok,r0))-22.4:.1f} K')
    out[f'N_{k}_{r0*1e3:.2f}']=round(N)
print(f'first drawing, 1 emitter per m2, 12 um: {C(peak(1,200*12e-6,q,sun_ok,.005)):.0f} C')
print('worst rule error for rises under 60 K:',end=' ')
er=[]
for t in (1,3,10,30):
    for N in np.geomspace(100,1e5,16):
        for r0 in (.1e-3,.25e-3,.5e-3,1e-3):
            if 1/math.sqrt(math.pi*N)<3*r0: continue
            full=C(peak(N,160*t*1e-6,q,sun_ok,r0))-22.35
            if 3<full<60: er.append(rule(N,160*t*1e-6,q,r0)/full-1)
print(f'{min(er)*100:.0f}% to {max(er)*100:.0f}% over {len(er)} cases'); out['rule_err']=[round(min(er)*100),round(max(er)*100)]
kt=160e-6; print('bench test on 1 um Al, 10 x 10 cm, 25 C room, chip radius 0.25 mm: rise at centre for 1 W total')
for n in (4,16,36): print(f'  {n:2d} heaters, {1000/n:.0f} mW each: {peak(n*100,kt,100,EM*S*298.15**4,.25e-3)-((EM*S*298.15**4+100)/(EM*S))**.25:.0f} K above film average')

print('\n=== 2. Antenna grid as its own heat spreader (microwave tiles)')
qrf=GN*ETA*(1-.90*.60); sunrf=AL*GN-GN*ETA
print(f'heat at chips with 90% regulation and 60% amplifier: {qrf:.0f} W/m2; mean film {C(((qrf+sunrf)/(EM*S))**.25):.0f} C')
out['rf']={}
for f in (2.45,5.8,10.,24.):
    lam=c0/(f*1e9); d=lam/(1+math.sin(math.radians(50))); N=1/d**2
    row=[]
    for lim in (70,100):
        t=math.exp(brentq(lambda x:C(peak(N,160*math.exp(x),qrf,sunrf,.5e-3))-lim,math.log(1e-8),math.log(3e-3))); row.append(t*1e6)
    out['rf'][f]=[round(N),round(row[0],2),round(row[1],2)]
    print(f'  {f:5.2f} GHz: pitch {d*1e3:5.1f} mm, {N:6.0f} chips/m2, {qrf/N*1e3:6.1f} mW each; Al needed {row[0]:6.2f} um ({row[0]*2.7:5.1f} g/m2) for 70 C, {row[1]:6.2f} um ({row[1]*2.7:5.1f} g/m2) for 100 C')
def fstar(t,lim): return brentq(lambda f:C(peak(((1+math.sin(math.radians(50)))*f*1e9/c0)**2,160*t,qrf,sunrf,.5e-3))-lim,1,60)
out['fstar']=[round(fstar(1e-6,70),1),round(fstar(1e-6,100),1)]; print(f'  frequency above which the 1 um electrode alone is enough: {out["fstar"][0]} GHz (70 C), {out["fstar"][1]} GHz (100 C)')
print(f'  bench check, 1 um film: rise at the 10 GHz pitch {C(peak(3470,160e-6,qrf,sunrf,.5e-3))-21:.0f} K, at the 5.8 GHz pitch {C(peak(1167,160e-6,qrf,sunrf,.5e-3))-21:.0f} K')
# second route: Caltech 2022 case, 110 W/m2, 0.5 W per chip, 5 um Al, radiating from one hemisphere
N=110/.5; print(f'  check on Caltech case: 0.5 W chips, 110 W/m2, 5 um: rule gives {rule(N,200*5e-6,110,.5e-3):.0f} K above the film average, so over 100 C, as the paper reports')

print('\n=== 3. One patch of cells per emitter, no converter')
M,Mc_alloc,P=73.5,2.0,89.6; mc=P/5
star=.90*(M-Mc_alloc+.5)/(M-Mc_alloc+mc); out['direct_break']=round(star,3)
print(f'converter at 5 kW/kg: {mc:.1f} t against {Mc_alloc} t allocated. Direct drive with 0.5 t of links wins per kg if it keeps more than {star*100:.1f}% of the best power')
# cell: Vmp .90, Voc 1.12 at 25 C; -1.7 mV/K ASSUMED. Laser: turn-on 1.30 V, total 1.60 V at rated current, -1.0 mV/K, threshold 15% of rated, T0 150 K, T1 300 K. ALL ASSUMED
def pv(V,T,L):
    nVt=1.6*8.617e-5*T; Voc=1.12-1.7e-3*(T-298)+nVt*math.log(max(L,1e-6)); return L*1.06*(1-math.exp((V-Voc)/nVt))
def best(T,L):
    v=np.linspace(.3,1.2,1800); return max(x*pv(x,T,L) for x in v)
def las(I,T): return 1.30-1.0e-3*(T-298)+.30*I
def lit(I,T): return max(0,(I-.15*math.exp((T-298)/150)))*math.exp(-(T-298)/300)
def direct(T,L,ns):
    top=L*1.06*(1-1e-13); f=lambda I:ns*vat(I,T,L)-las(I,T); return top if f(top)>0 else brentq(f,1e-9,top)   # cells cannot push more than their own photocurrent
def vat(I,T,L): nVt=1.6*8.617e-5*T; Voc=1.12-1.7e-3*(T-298)+nVt*math.log(L); return Voc+nVt*math.log(1-I/(L*1.06))
out['direct']={}
for ns in (1.5,16/9,2):
    print(f'  {ns:.2f} cells in series per laser in series (1.5 = three cells, two lasers):')
    for lab,T,L in (('new, 22 C',295.5,1.),('new, hot spot 70 C',343,1.),('cold start -100 C',173,1.),('aged to 78%',295.5,.78),('aged to 52%',295.5,.52)):
        I=direct(T,L,ns); pd=I*las(I,T); pm=ns*best(T,L); k=pd/pm
        # converter case: same cells at best point, 90% passed on, same laser
        Ic=brentq(lambda x:x*las(x,T)-.9*pm,1e-6,5); r=lit(I,T)/lit(Ic,T)
        out['direct'][f'{ns:.2f} {lab}']=[round(k,3),round(r,3)]
        print(f'    {lab:20s} keeps {k*100:5.1f}% of best cell power; laser light {r:4.2f} x the converter design; per kg {r*(M-Mc_alloc+mc)/(M-Mc_alloc+.5):4.2f} x; current at most {1.06*L:.2f} of rated')

print('\n=== 4. Gloss limit: how mirror-like may a beaming film be?')
sig=.153; gp=1.80e-8; af=.95
def bal(share,rho=.15,eb=.09,D=0.,al=45,full=False):
    A=math.radians(al); u=G0*af*math.cos(A)/(c0*sig); b=u*eb; rs=rho*share; rd=rho-rs
    T=u*math.sin(A)*(2/3*rd+2/3*(1-rho-eb)*D+2*rs*math.cos(A))
    f=lambda p:b*math.cos(p/2)-T-gp*(math.cos(p/2)/(4*math.sin(p/2)**2)-math.sin(p))
    x=np.radians(np.linspace(1,59,5801)); y=[f(i) for i in x]
    for i in range(len(x)-1):
        if y[i]<0<=y[i+1]: return math.degrees(brentq(f,x[i],x[i+1])),b,T
    return None,b,T
r0,b,T=bal(0); print(f'new film, fully diffuse 15% reflection: balance {r0:.1f} deg; beam recoil {b:.2e}, sideways light push {T:.2e} m/s2 (theory.json: 12.5 deg)')
def lim(**k):
    lo,hi=0.,1.
    if bal(0,**k)[0] is None: return None
    if bal(1,**k)[0] is not None: return 1.
    for _ in range(40): m=(lo+hi)/2; lo,hi=(m,hi) if bal(m,**k)[0] else (lo,m)
    return lo
out['gloss']=round(lim(),3); print(f'largest mirror-like share of the reflected light: {lim()*100:.1f}% new')
for s in (0,.05,.10,.14): print(f'  share {s*100:3.0f}%: balance at {bal(s)[0]:.1f} deg')
for e in (.95,.90,.84): x=lim(eb=.09*e); print(f'  beam at {e*100:.0f}% of new: limit {"none, no balance" if x is None else f"{x*100:.1f}%"}')
out['gloss_rho']={rr:round(lim(rho=rr),3) for rr in (.05,.08,.10,.12,.15)}; print('  limit for total reflection 5, 8, 10, 12, 15%:',[f'{v*100:.0f}%' for v in out['gloss_rho'].values()])
rf=brentq(lambda r:(1 if bal(1,rho=r)[0] else -1),.05,.15,xtol=1e-4); out['rho_free']=round(rf,3); print(f'  below {rf*100:.1f}% total reflection even a perfect mirror finish keeps a balance')
n=1.46; a=math.radians(45); b_=math.asin(math.sin(a)/n); Fr=.5*(((math.cos(a)-n*math.cos(b_))/(math.cos(a)+n*math.cos(b_)))**2+((math.cos(b_)-n*math.cos(a))/(math.cos(b_)+n*math.cos(a)))**2)
out['fresnel']=[round(Fr,4),round(Fr/.15,2)]; print(f'  a smooth silica face alone reflects {Fr*100:.1f}% like a mirror at 45 deg = {Fr/.15*100:.0f}% of the 15% -> balance {bal(Fr/.15)[0]}')
for s in (Fr/.15,.5,1.):
    D=brentq(lambda D:(2/3*.15*(1-s)+2/3*.76*D+2*.15*s*math.cos(math.pi/4))-.1,-1,1); out[f'contrast_{s:.2f}']=round(D,3); print(f'  share {s*100:.0f}% is repaired by emissivity contrast (front-rear)/(front+rear) = {D:.3f}, i.e. front/rear = {(1+D)/(1-D):.2f}; balance back at {bal(s,D=D)[0]:.1f} deg')

print('\n=== 5. Pinholes: does one hit kill one cell or one string?')
F=25.2e6/490000; ten=F*10; hit=1-math.exp(-ten*1e-4); st=1-math.exp(-ten*1e-4*134)
out['pin']=dict(per_m2_10y=round(ten),cell=round(hit,4),string=round(st,4))
print(f'{F:.0f} hits/m2 a year from grains over 25 um, {ten:.0f} in ten years; cells of 1 cm2 hit at least once: {hit*100:.1f}%; strings of 134 with at least one hit: {st*100:.1f}%')
g=.1e-3; loss=lambda s:2*g/s+1-math.exp(-ten*s*s); so=(g/ten)**(1/3)
print(f'if each hit cell dies but is bypassed, with 0.1 mm gaps (ASSUMED): best cell side (gap/hits)^(1/3) = {so*1e3:.1f} mm, loss {loss(so)*100:.1f}%; at 10 mm {loss(.01)*100:.1f}%; at 20 mm {loss(.02)*100:.1f}%; at 100 mm {loss(.1)*100:.0f}%')
out['pin'].update(best_mm=round(so*1e3,1),loss_best=round(loss(so),3),loss_10=round(loss(.01),3))
sgrid=np.linspace(.001,.03,30000); print(f'  direct search: {sgrid[np.argmin([loss(x) for x in sgrid])]*1e3:.1f} mm')
from math import comb
for n,kk in ((60,0),(60,3)):
    up=brentq(lambda p:sum(comb(n,i)*p**i*(1-p)**(n-i) for i in range(kk+1))-.05,1e-6,.9); print(f'  bench: {kk} failures in {n} punctured cells means true failure share under {up*100:.1f}% (95% one-sided)')

print('\n=== 6. Kill numbers: what would each input have to be for the answer to flip?')
P0=5.14e6; av=P0*.90*.975*.79; E=av*8766*10/1e6; rev=E*104
print(f'average delivered {av/1e6:.2f} MW; {E/1e3:.0f} GWh in 10 years; worth US${rev/1e6:.1f} million at US$104/MWh')
out['kill']=dict(usd_per_kg=round(rev/107800),gwh=round(E/1e3),musd=round(rev/1e6,1))
print(f'so everything (hardware, launch, relays, ground, staff) must cost under US${rev/107800:.0f} per kg launched, undiscounted')
for r in (.03,.07):
    a=(1-math.exp(-r*10))/(r*10); print(f'  with {r*100:.0f}% interest: US${rev*a/107800:.0f} per kg'); out['kill'][f'r{r}']=round(rev*a/107800)
def ci(k,n):
    B=lambda p,lo,hi:sum(comb(n,i)*p**i*(1-p)**(n-i) for i in range(lo,hi+1))
    return brentq(lambda p:B(p,k,n)-.025,1e-9,1-1e-9),brentq(lambda p:B(p,0,k)-.025,1e-9,1-1e-9)
for k,n in ((16,20),(32,40)): l,h=ci(k,n); print(f'  planted-error test: {k} of {n} found = 80%, 95% interval {l*100:.0f} to {h*100:.0f}%')

print('\n=== Rejected: self-limiting emitters')
print('laser share 50%: if a hot emitter stops lasing, its heat rises at most from 0.55 to 1.00 of its input, x',round(1/.55,2),'so the rise over the film at most x1.8: 48 K becomes',round(48/.55),'K. Bounded, but ordinary feedback theory.')
print('Rejected: weighing the recoil. 1 W absorbed gives',round(1/c0*1e9,2),'nN; one Leaf 40.3 MW gives',round(40.3e6/c0,3),'N')
json.dump(out,open('./novelty_calc.json','w'),indent=1)
