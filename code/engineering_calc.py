"""Arc One, engineering 'solve it' team. Prints every number quoted in engineering.json. SI units. Run: python3 -I engineering_calc.py (under 3 minutes)."""
import math, sys, time
import numpy as np
from scipy.optimize import brentq, minimize_scalar, minimize
from scipy.integrate import quad
from scipy.linalg import solve_banded
rng=np.random.default_rng(20261223); t00=time.time()
S=5.670374e-8; G=1361.; c=2.998e8; AU=1.495978707e11; g0=9.80665; GMe=3.986004e14; GMs=1.32712e20; Re=6.371e6
A=490000.; k245=(700/245)**2; ve=2500*g0; rad=math.radians
def h(t): print('\n== '+t)
def p(k,v,u=''): print(f'  {k:<78s} {v:>11.4g} {u}' if not isinstance(v,str) else f'  {k:<78s} {v}')
def U(a,b,n): return rng.uniform(a,b,n)
def Tr(a,m,b,n): return rng.triangular(a,m,b,n)
def pct(x): return 100*float(np.mean(x))
T2=lambda q,e=1.7: (q/(e*S))**.25-273.15        # plate, total emissivity of both faces e, W/m2 -> degC

# ------------------------------------------------------------------ PART 1: TESTS
h('T1 tile-converter: direct drive, 134 solar cells in series against a string of laser diodes')
def run_drive(N,taps,vrad,seed=1):
    r=np.random.default_rng(seed); out=[]
    T=r.uniform(-20,60,N); f=r.uniform(.64,1.034,N); dVoc=r.uniform(-2.2e-3,-1.0e-3,N); a0=r.uniform(.055,.090,N)   # a0 = curve softness, V per cell
    vage=r.uniform(vrad,0,N); dVth=r.uniform(-1.6e-3,-.8e-3,N); vth=r.uniform(1.36,1.44,N); rs=r.uniform(.25,.45,N); mis=r.uniform(0,.02,N)
    for i in range(N):
        a=a0[i]*(T[i]+273.15)/295.15; Isc=160*f[i]; voc=1.12+vage[i]+dVoc[i]*(T[i]-22)+a*math.log(f[i])
        v=np.linspace(.4,1.4,1500); I=Isc*(1-np.exp((v-voc)/a)); P=v*134*I; pm=P.max()
        best=0
        for nd in taps:                     # diodes in series
            for ns in range(4,11):          # strings switched on, of 10
                # diode string voltage for current I: nd*(vth+dV*(T-22)+rs*I/ns/15.16)
                vs=nd*(vth[i]+dVth[i]*(T[i]-22)+rs[i]*np.maximum(I,0)/ns/15.16); d=vs-v*134; j=np.where(np.diff(np.sign(d))!=0)[0]
                if len(j): best=max(best,P[j[0]])
        out.append(best/pm*(1-mis[i])*(1-.006))     # 0.6% switch loss: two 10 mohm-class switches (assumption)
    return np.array(out)
for lab,taps,vr in [('fixed 69 diodes, solar voltage does not age',[69],0.),('fixed 69 diodes, voltage ages up to 8%',[69],-.09),('series taps 60 to 72, voltage ages up to 8%',[60,63,66,69,72],-.09)]:
    x=run_drive(1500,taps,vr); p(lab+': runs with >= 95% of best power',pct(x>=.95),f'%   median {np.median(x)*100:.1f}%, worst 1% {np.percentile(x,1)*100:.1f}%')
spec=Tr(3,8,11,20000); share=U(.05,.15,20000); mass=18.285*share/spec+.06     # kg per tile; .06 kg of switches (assumption)
p('electronics per tile, partial converters: median',float(np.median(mass)),'kg'); p('  runs at or below 0.41 kg',pct(mass<=.41),'%'); p('  95th percentile',float(np.percentile(mass,95)),'kg'); p('  converter needed for 0.41 kg at 10% of the power',1.8285/.35,'kW/kg')

h('T2 film-deployment: does a tear run, and how good must each crease be?')
t_f=12.5e-6; EPET=4e9; Gc=2000.     # J/m2, essential work of tearing a thin polyester film; assumption 2,000 to 20,000, low end used
crit=lambda N,a: (N/t_f)**2*math.pi*a/EPET
for N,lab in [(.41,'working tension 0.41 N/m'),(4.1,'10 times that, a snag'),(41.,'100 times that')]: p(f'tearing energy at a 1 m slit (half-length 0.5 m), {lab}',crit(N,.5),f'J/m2 against {Gc:.0f}')
Ncrit=t_f*math.sqrt(Gc*EPET/math.pi/.5); p('tension that would run a 1 m slit',Ncrit,'N/m'); p('  over working tension',Ncrit/.41,'x'); p('  pull that gives it over a 10 m front (snag limit for the motors)',Ncrit*10,'N')
for w in (1.25,2.5): cr=10/w; p(f'strip {w} m: creases per 10 m tile',cr); p('  largest open-circuit chance per crease for 95% of tiles alive, no by-pass',1-.95**(1/cr)); 
p('  with every conductor doubled, chance per conductor per crease',math.sqrt(1-.95**(1/8)))

h('T3 attitude-control: 700 m collector, 30 days, random runs')
def att(N,cap_frac,days=30,dt=20.,seed=3,omax=.02):
    r=np.random.default_rng(seed); Iw=2.35e9*r.uniform(.85,1.15,N); off=r.uniform(-omax,omax,N)*700; F=1.28; d0=F*off; f=r.uniform(2.9e-3,4.6e-3,N); W=2*np.pi*f; z=10**r.uniform(-3,-2,N); kap=r.uniform(.5,3,N)*np.where(r.random(N)<.5,-1,1)
    cap=G/c*.5*.6*A*cap_frac*350/1.0   # N m, edge panels at 350 m, reflectivity change 0.6
    wc=2*np.pi*2.9e-3/10*r.uniform(.8,1.0,N); Kp=Iw*wc**2; Kd=1.6*Iw*wc; Ki=Iw*wc**3*.2; wl=2*np.pi*2.9e-3/2.5
    th=r.uniform(-2,2,N)*math.pi/180; om=np.zeros(N); q=np.zeros(N); qd=np.zeros(N); I_=np.zeros(N); lp=np.zeros(N); rl=np.zeros(N); w0=2*np.pi/3.15576e7; mx=np.zeros(N); early=np.zeros(N); late=np.zeros(N); n=int(days*86400/dt); nd=np.zeros(N)
    E1=np.exp(-z*W*dt); wd=W*np.sqrt(1-z*z); C=np.cos(wd*dt); Sn=np.sin(wd*dt); aL=1-math.exp(-wl*dt)
    for k in range(n):
        ns=r.standard_normal((2,N)); m=th+kap*q+ns[0]*1.7e-4          # 0.01 deg sensor noise
        mr=om+kap*qd+ns[0]*1e-7; I_=np.clip(I_+m*dt,-cap/Ki,cap/Ki); u=-(Kp*m+Kd*mr+Ki*I_); lp+=aL*(u-lp); u=np.clip(lp,-cap,cap)
        nd+=dt/7200*(-nd)+math.sqrt(2*dt/7200)*.1*abs(d0)*ns[1]     # 10% slow wander of the sunlight twist
        T=d0*(1+0*th)+nd+u
        # target turns at 0.99 deg/day; error angle: constant rate is removed at start, sunlight torque does the rest
        om+=T/Iw*dt; th+=om*dt
        qs=u/Iw/W**2; q0=q-qs; q1=E1*(q0*(C+z*W/wd*Sn)+qd/wd*Sn); qd=E1*(qd*(C-z*W/wd*Sn)-q0*W*W/wd*Sn); q=q1+qs
        if k*dt>5*86400: mx=np.maximum(mx,abs(th))
        if 5*86400<k*dt<8*86400: early=np.maximum(early,abs(q))
        if k*dt>(days-3)*86400: late=np.maximum(late,abs(q))
    ok=(np.degrees(mx)<1)&(late<=2*early+1e-5); return pct(ok),float(np.median(np.degrees(mx))),pct(late>2*early+1e-5),cap
for cf in (.038,.06,.09):
    a_,b_,c_,d_=att(300,cf); print(f'  edge panels {cf*100:.1f}% of the film ({d_:.0f} N m): {a_:.0f}% of runs hold 1 deg for 30 days; median worst error {b_:.2f} deg; growing vibration in {c_:.0f}%')
a_,b_,c_,d_=att(300,.038,omax=.008); print(f'  3.8% panels, balance held within 0.8% of the side (5.6 m): {a_:.0f}% of runs pass; median worst error {b_:.2f} deg')
p('largest balance error the 3.8% panels can hold',G/c*.5*.6*A*.038*350/1.28,'m'); p('first mode that a pure twist excites / first mode of all (pinned-free against clamped-free beam)',(3.9266/1.8751)**2)

h('T4 hub-heat')
N=50000; q=U(35,65,N)*1e3; vf=U(.6,.9,N); eta=U(.8,.95,N); e_=U(.78,.88,N); cap=288*e_*S*330**4*vf*eta-U(0,.1,N)*G*.2*144
p('radiator margin (capacity / heat), median',float(np.median(cap/q))); p('  runs with margin >= 1.3',pct(cap/q>=1.3),'%'); p('  smallest 1%',float(np.percentile(cap/q,1)))
p('  same with ordinary power units, 226 kW: median',float(np.median(cap/226e3)))
ef=U(.80,.90,N); al=U(.80,.92,N)
for lo,hi in [(.35,.55),(.62,.75),(.75,.88)]: T=T2(G*al,ef+U(lo,hi,N)); p(f'film facing the Sun, idle, rear radiates {lo} to {hi}: runs at or below 70 C',pct(T<=70),f'%   median {np.median(T):.0f} C, 95% {np.percentile(T,95):.0f} C')
for ne,lab in [(1e12,'dense low orbit, 1e12 per m3'),(1e11,'1e11'),(1e10,'above about 2,000 km, 1e10')]:
    j=ne*1.602e-19*math.sqrt(8*1.381e-23*1500/math.pi/9.109e-31)/4; p(f'worst electron leak on fully bare film, {lab}',j*300/(G*.19)*100,'% of the power')

h('T5 hot-spots: graphite disc under each emitter')
def disc(tg,Rd,Nm,r0,Q,Tm,kg,foil=2e-4,n=350,Rc=0.,es=1.7):     # after research/heat/tab.py; Q heat W/m2, Tm film mean K, Rc pad resistance K/W
    R=math.sqrt(1/Nm/math.pi); re=np.linspace(0,1,n+1)**1.5*R; rc=(re[1:]+re[:-1])/2; ar=np.pi*(re[1:]**2-re[:-1]**2); src=np.where(rc<r0,ar,0.); src*=Q/Nm/src.sum()
    gg=np.where(re[1:-1]<Rd,foil+kg*tg,foil)*2*np.pi*re[1:-1]/np.diff(rc); T=np.full(n,Tm); qq=es*S*Tm**4-Q
    for _ in range(25):
        hh=4*es*S*T**3; b=src+ar*(qq-es*S*T**4+hh*T); D=hh*ar; D[:-1]+=gg; D[1:]+=gg; a=np.zeros((3,n)); a[0,1:]=-gg; a[1]=D; a[2,:-1]=-gg; Tn=solve_banded((1,1),a,b)
        if abs(Tn-T).max()<1e-4: break
        T=Tn
    return T[0]-273.15+Q/Nm*Rc
def hs(N,tilt,tg=10e-6,Rd=.025,Nm=200,kl=700,kh=1600,seed=5):
    r=np.random.default_rng(seed); o=[]
    for _ in range(N):
        W=G*math.cos(rad(tilt))*.19*.90/.90; las=r.uniform(.40,.50); light=W*.9*las; Q=W-light; rear=r.uniform(.65,.85); fr=r.uniform(.8,.9); absb=r.uniform(.80,.90)
        Tm=((G*math.cos(rad(tilt))*absb-light)/((fr+rear)*S))**.25
        o.append(disc(tg,Rd,Nm,r.uniform(.5e-3,2.5e-3),Q,Tm,r.uniform(kl,kh),Rc=r.uniform(0,10),es=fr+rear))
    return np.array(o)
g_m2=200*math.pi*.025**2*10e-6*2000*1e3; p('graphite',g_m2,'g/m2 (limit 10)'); p('  per collector',g_m2*A/1e6,'t')
x=hs(400,45); p('tilt 45, graphite conducts 700 to 1,600 W/mK: runs at or below 60 C',pct(x<=60),f'%   median {np.median(x):.0f} C, worst 1% {np.percentile(x,99):.0f} C')
p('  check against research/heat/tab.py (project: 50 C with 1 mm pads, 1,500 W/mK)',disc(10e-6,.025,200,.5e-3,100.6,295.55,1500.),'C')
for Nm in (400,800):
    Rd=.025*math.sqrt(200/Nm); x=hs(300,45,Rd=Rd,Nm=Nm); p(f'  {Nm} discs of {Rd*200:.1f} cm per m2, same graphite mass, tilt 45',pct(x<=60),f'%   median {np.median(x):.0f} C, worst 1% {np.percentile(x,99):.0f} C')
x=hs(400,45,kl=300,kh=700); p('  poor graphite, 300 to 700 W/mK',pct(x<=60),f'%   median {np.median(x):.0f} C')
x=hs(400,0); p('facing the Sun: runs at or below 70 C',pct(x<=70),f'%   median {np.median(x):.0f} C'); 
for Nm in (400,800,1600):
    Rd=.025*math.sqrt(200/Nm); x=hs(300,0,Rd=Rd,Nm=Nm); p(f'  facing the Sun, {Nm} discs of {Rd*200:.1f} cm',pct(x<=70),f'%   median {np.median(x):.0f} C')

h('T6 late-deployment-failure: opening yard at 1.5 million km, then drift out')
for pr in (.99,.97,.95,.90): p(f'chance of "10 open, at most 1 needing help" if each opens with {pr}',100*(pr**10+10*pr**9*(1-pr)),'%')
def drift(sign,dvtot,beta,days=365,frac=.5,a=5.44/80e3):   # planar two-body plus sunlight; burn, coast, opposite burn; returns separation in degrees and leftover drift per year
    mu=GMs*(1-beta); r=AU; vr=0.; w=math.sqrt(GMs/AU**3)*AU; th=0.; dt=3600.; tb=dvtot/2/a; n=int(days*86400/dt); s0=-sign
    y=np.array([AU,0.,0.,w]); t=0
    def acc(y,t):
        R=math.hypot(y[0],y[1]); v=math.hypot(y[2],y[3]); s=s0 if t<tb*2*frac else (-s0 if t>days*86400-tb*2*(1-frac) else 0); A_=-mu/R**3
        return np.array([y[2],y[3],A_*y[0]+s*a*y[2]/v,A_*y[1]+s*a*y[3]/v])
    dt=7200.
    for k in range(int(days*86400/dt)):
        k1=acc(y,t); k2=acc(y+dt/2*k1,t+dt/2); k3=acc(y+dt/2*k2,t+dt/2); k4=acc(y+dt*k3,t+dt); y=y+dt/6*(k1+2*k2+2*k3+k4); t+=dt
    R=math.hypot(y[0],y[1]); v2=y[2]**2+y[3]**2; a_=1/(2/R-v2/mu); n_=math.sqrt(mu/a_**3); nE=math.sqrt(GMs/AU**3)
    ang=math.degrees(math.atan2(y[1],y[0])-nE*t); ang=(ang+180)%360-180; return ang, math.degrees((n_-nE)*3.15576e7)
beta=9.08e-6*A*.5/(80e3)/ (GMs/AU**2)*1.0   # sunlight force along the Sun line at 45 deg, absorbing: P A cos45 * cos45... (P=4.54e-6, factor for part reflection inside)
beta=4.54e-6*A*math.cos(rad(45))*1.15/80e3/(GMs/AU**2); p('clean ground openings in a row that show 97% (95% sure)',3/.03); p('sunlight push as a share of the Sun\'s pull, open film at 45 deg',beta)
for sg,lab,bf in [(1,'ahead of Earth, dull film',1.),(1,'ahead of Earth, mirror-like film',1.6),(-1,'behind Earth, dull film',1.)]:
    best=None
    def miss(x): a1,d=drift(sg,x[0]*1e3,beta*bf,frac=x[1]); return (a1-sg*9)**2+(d/3)**2
    r_=min((minimize(miss,x0,method='Nelder-Mead',options=dict(maxfev=45,xatol=2e-3,fatol=1e-3)) for x0 in ([.65,.55],[.45,.45])),key=lambda z:z.fun); a1,d=drift(sg,r_.x[0]*1e3,beta*bf,frac=r_.x[1]); dv=r_.x[0]*1e3
    p(f'{lab}: speed change needed for 9 deg in a year (integrated path)',dv,f'm/s; ends {a1:.1f} deg, leftover drift {d:.1f} deg a year'); p('  argon over the project allowance of 444 m/s plus 190 m/s margin',max(0,80e3*(math.exp((dv-634)/ve)-1)),'kg')

h('T7 maintenance: one Steward, queue of calls')
def queue(ncol,rate,work,yrs=400,seed=7):
    r=np.random.default_rng(seed); lam=ncol*rate/100/365.25; n=int(lam*yrs*365.25); ar=np.cumsum(r.exponential(1/lam,n)); s=4.6+r.lognormal(math.log(work)-.08,.4,n); fin=0; w=np.empty(n)
    for i in range(n): st=max(fin,ar[i]); fin=st+s[i]; w[i]=fin-ar[i]
    return w, s.sum()/ar[-1]
for nc in (100,50):
    for rate in (5,10,20,30): 
        w,u=queue(nc,rate,21); print(f'  1 Steward per {nc}, {rate} calls per 100 a year: busy {min(u,9.99)*100:.0f}%, mean wait to repair {w.mean():.0f} days, 95% within {np.percentile(w,95):.0f} days')
lim=brentq(lambda x: queue(50,x,21)[0].mean()-60,8,28,xtol=.2); p('calls per 100 collectors a year at which the mean wait reaches 60 days, 1 per 50',lim)
p('chance of 10 swaps in a row if each works with 0.99 / 0.95 / 0.90',f'{.99**10*100:.0f}% / {.95**10*100:.0f}% / {.9**10*100:.0f}%')

h('T8 steward-failure: pairs with spares in the arc, 30-day replacement')
mt=U(2,8,200000)*365.25; rp=U(20,60,200000); bt=U(.02,.15,200000); u=rp/(mt+rp); both=(1-bt)**2*u*u+bt*u; p('time without cover, median',float(np.median(both))*100,'%'); p('  95% of runs below',float(np.percentile(both,95))*100,'%'); p('  runs under 1% uncovered',pct(both<.01),'%'); p('  independent failures only (old sum)',30**2/(1826+30)**2*100,'%'); p('  share of the risk that comes from shared faults',float(np.median(bt*u/both))*100,'%')
p('old sum, replacement from Earth, 425 days',(425/(1826+425))**2*100,'%')

h('T9 one-launch')
N=200000; cap_=Tr(50,100,150,N); gr=Tr(1.0,1.15,1.35,N); need=107.8*gr+34*gr
p('one 700 m unit: runs in which the rocket lifts it',pct(cap_>=need),'%'); u245=Tr(13.2,14.,18.,N); un=u245*gr*142/107.8
p('one 245 m unit on what has flown (52 t): runs that lift it',pct(un<=52),'%'); p('  units per flight at 52 t / 100 t / 150 t',f'{np.median(np.floor(52/un)):.0f} / {np.median(np.floor(100/un)):.0f} / {np.median(np.floor(150/un)):.0f}')
p('mass growth that breaks the 700 m unit on a full 150 t rocket',(150/141.8-1)*100,'%')

h('T10 relay-heat: at most 95 C and at least 30% out as microwaves')
def relay(cv0,cvs,N=100000,area=1.,amp=(.55,.65),al_=(.25,.50)):
    r=np.random.default_rng(10); cv=r.normal(cv0,cvs,N); am=r.uniform(*amp,N); a_=r.uniform(*al_,N); e=1.7*r.uniform(.95,1.03,N); refl=r.uniform(0,.04,N); E=2369/area
    out=(1-refl)*cv*am; q=np.hypot(E*((1-refl)-out),G*a_); T=T2(q,e); return pct(T<=95),pct(out>=.30),pct((T<=95)&(out>=.30)),np.median(T)
for lab,a in [('converters 50% (today\'s plan, 1,064 nm)',(.50,.02)),('converters 55%',(.55,.02)),('converters 57%',(.57,.02)),('converters 60% (850 nm)',(.60,.02))]:
    x=relay(*a); print(f'  {lab}: cool enough {x[0]:.0f}%, enough power {x[1]:.0f}%, both {x[2]:.0f}%; median {x[3]:.0f} C')
x=relay(.60,.02,area=1.15); print(f'  60% converters and 15% more area: both {x[2]:.0f}%; median {x[3]:.0f} C')
p('one part sent back as heat: each point of converter efficiency is worth',(T2(math.hypot(2369*.70,476))-T2(math.hypot(2369*.694,476))),'C')

h('T11 no-laser: microwaves from high Earth orbit')
N=100000; am=U(.50,.65,N); dcx=U(.85,.95,N); ph=U(.80,.95,N); out=am*dcx*ph; p('share of electricity leaving as radio power: runs at or above 35%',pct(out>=.35),f'%   median {np.median(out)*100:.0f}%')
m1=G*A*.95*.2*out*.82*.74/3/1e6; p('mean grid power per 700 m of film, median',float(np.median(m1)),'MW'); p('  runs above Arc One\'s 4.5 MW',pct(m1>4.51),'%')
MR=math.exp(8720/ve); MRg=math.exp(4700/ve); arc=4.51/107.8; dry0=73.5-24.5
for q in (13.8,): 
    x=(q/arc/MR-73.5+0)/A*1e6; xg=(q/arc/MRg-73.5)/A*1e6; p('extra rear-face mass at which it only equals Arc One per launched tonne (same argon)',x,'g/m2'); p('  with the shorter climb to high Earth orbit (4,700 m/s)',xg,'g/m2')
p('collector dry mass if the rear face weighs the pass mark of 1 kg/m2',(73.5-24.5)+A/1e3,'t'); p('  mean MW per launched tonne against Arc One',(13.8/(((73.5-24.5)+A/1e3)*MRg))/arc,'x')
p('film flatness needed for microwaves, 1/20 wave at 5.8 GHz',5.17e-2/20*1e3,'mm'); p('  against 1/15 wave of laser light',(5.17e-2/20)/(71e-9),'x easier')

h('T12 thruster-heat: radiation-cooled Hall units')
N=50000; hf=U(.10,.20,N); em=U(.6,.88,N)
for P,D,L_ in [(100e3,.50,.20),(20e3,.25,.12),(12e3,.24,.12),(5e3,.18,.10)]:
    ar=2*math.pi/4*D*D+math.pi*D*L_; T=(hf*P/(ar*em*S*U(.6,.85,N)))**.25-273.15; p(f'{P/1e3:.0f} kW, {D*100:.0f} cm: runs at or below 500 C',pct(T<=500),f'%   median {np.median(T):.0f} C; 3 MW needs {3e6/P:.0f} units')
p('argon through one 12 kW unit',12e3*.5*2/ve**2*1e6,'mg/s'); p('  argon for one 1,500 h test',12e3*.5*2/ve**2*1500*3600,'kg')

h('T13 first-demonstrator: 10 m patch to 1 m receiver at 3,270 km')
F=lambda D,W,R,lam: 2*quad(lambda x:(math.sin(math.pi*x)/(math.pi*x))**2 if x else 1,0,D*W/(2*lam*R),limit=300)[0]
id_=F(10,1,3270e3,1.064e-6)**2; N=100000; p('perfect optics',id_*100,'%')
for fl,wf,lab in [((.75,.9),(40,100),'fill 0.75 to 0.90, wave error 40 to 100 nm'),((.4,.7),(40,100),'fill 0.40 to 0.70'),((.75,.9),(100,250),'wave error 100 to 250 nm')]:
    x=id_*U(*fl,N)*np.exp(-(2*np.pi*U(*wf,N)/1064)**2)*np.exp(-U(0,.35,N)**2); p(f'{lab}: runs at or above 50%',pct(x>=.5),f'%   median {np.median(x)*100:.0f}%')
for fl in (.7,.8,.9): p(f'largest wave error for 50% at fill {fl}',1064/2/math.pi*math.sqrt(math.log(id_*fl/.5)),'nm')

# ------------------------------------------------------------------ PART 2: ATTEMPTS
h('A1 laser-link')
lam=1.064e-6; W=1026.; R9=2*AU*math.sin(rad(9)/2); x5=brentq(lambda x:(math.sin(math.pi*x)/(math.pi*x))**2-.95,.01,.5)
tip=2.781e-3; p('film slope for 1 m of boom-tip movement',tip*1e3,'mrad'); p('allowed slope of a fixed 1 m emitter',x5*lam*1e6,'microrad'); p('  gap',tip/(x5*lam),'x')
d=.07; tol=x5*lam/d; p('way 1: allowed slope of a 7 cm lens',tol*1e6,'microrad'); p('  gap with no steering',tip/tol,'x'); fo=2*d; p('  each lens steered by sliding its laser behind it: stroke for 3 mrad',3e-3*fo*1e3,'mm'); p('    accuracy of that slide',tol*fo*1e6,'micrometre'); p('  steered lenses per collector',200*A/1e6,'million')
ff=[.7*1.0]; 
for fl in (.5,.8,.95): p(f'  caught at fill {fl} (84% x fill x 0.95)',.84*fl*.95*100,'%')
vf=1.0*2*math.pi*3e-3; p('  film speed at 1 m, 3 mHz',vf*1e3,'mm/s'); p('  filled area needed for 0.70 caught',.70/.84/.95*100,'%'); p('  waves passing a second',vf/lam); p('  phase loop must answer within (1/20 wave)',lam/20/vf*1e6,'microseconds')
bw=1e5; ph_need=100*bw*6.626e-34*c/lam; p('  pilot light needed per 7 cm lens for 100 photons per loop step at 100 kHz',ph_need,'W'); ft=lam*R9/1.; p('  pilot laser on the relay, 1 m mirror',ph_need/(d*d)*ft**2/.5,'W')
p('way 2: colour 850 nm and 355 nm, stiff 6.5 m mirror, caught',f'{F(6.5,W,R9,.85e-6)**2*100:.0f}% / {F(6.5,W,R9,.355e-6)**2*100:.0f}%')
nl=R9/1.5e9; p('way 3: chain of re-focusing mirrors every 1.5 million km',nl,'hops'); p('  light left if each hop keeps 90%',.9**nl*100,'%')
Dn=1.5e9; rows=[]
print('  way 4: park at 1.5 million km (Sun-Earth L1) and use a stiff mirror')
for D_ in (3.3,5.,6.5,8.):
    for W_ in (1026.,2052.):
        v=[F(D_,W_,R_,lam)**2*100 for R_ in (1.3e9,1.5e9,1.8e9)]; print(f'    mirror {D_} m, relay {W_:.0f} m: caught {v[0]:.0f} / {v[1]:.0f} / {v[2]:.0f}% at 1.3 / 1.5 / 1.8 million km')
DM=3.3; id4=F(DM,W,1.5e9,lam)**2; id4w=F(DM,W,1.8e9,lam)**2; st=math.exp(-(2*math.pi*71e-9/lam)**2); p('  with 71 nm wave error',id4*st*100,'% at 1.5 million km'); link=id4w*st; p('  worst range, same error',link*100,'%')
p('  aiming needed, a tenth of the beam half-width',lam/DM/10*1e9,'nanorad'); p('    in milli-arcseconds',lam/DM/10*206265e3); p('  signal delay one way',1.5e9/c,'s')
A2=245**2; Pdc=G*A2*.95*.20; opt=Pdc*.90*.60*.97*.85; pump=Pdc*.9*.60*.97; p('  one 245 m collector facing the Sun: electricity',Pdc/1e6,'MW'); p('    pump light carried to the hub in glass fibre',pump/1e6,'MW'); p('    laser power leaving',opt/1e6,'MW'); p('    heat left in the hub',(pump-opt)/1e6,'MW')
qr=2*.85*S*350**4; ra=(pump-opt)/qr; p('    radiator at 350 K, both faces',ra,'m2'); p('    as a share of the film',ra/A2*100,'%'); p('    mass at 2.5 kg/m2 (assumption)',ra*2.5/1e3,'t')
nf=pump/1e3; p('    fibres of 0.2 mm at 1 kW each',nf); p('    their mass, 87 m average, 0.12 g/m glass and coating',nf*87*.12e-3,'kg'); mir=math.pi/4*DM**2; p('    mirror area',mir,'m2'); p('    light on the mirror',opt/mir/1e3,'kW/m2'); p('    heat in the mirror at 0.01% / 0.1% absorbed',f'{opt/mir*1e-4:.0f} / {opt/mir*1e-3:.0f} W/m2'); mt_=mir*60/1e3; p('    telescope mass at 60 kg/m2 all in (assumption)',mt_,'t')
u0=73.5/k245; u1=u0-14/k245+1.10+ra*2.5/1e3+mt_+nf*87*.12e-6+.25; p('    dry mass: plain 245 m unit / L1 unit',f'{u0:.1f} / {u1:.1f} t')
g_L1=opt*link*.30*.82*.74/1e6; g_arc=5.14/k245; p('    power to the grid, worst range',g_L1,'MW'); p('      against the same film in the arc',g_L1/g_arc,'x'); mrL=math.exp((6984+300+15*20)/ve); p('    launch mass / arc unit',f'{u1*mrL:.1f} / {u0*MR:.1f} t'); p('    grid power per launched tonne against Arc One',(g_L1/(u1*mrL))/(g_arc/(u0*MR)),'x'); p('    collectors (and mirrors) of 245 m for the 566 GW plan',566e3/g_L1); p('    if built at 700 m, one mirror each',566e3/g_L1/k245)
Tf=T2(G*.85-G*.19*.9*.60); p('    film temperature facing the Sun with pump light leaving',Tf,'C')
Er=2369*.7+476; p('  relay now has Sun and laser together: temperature',T2(Er),'C'); p('    extra relay area to stay at 93 C',(2369*.7/(1.7*S*(92.6+273.15)**4-476)-1)*100,'%'); p('  all film of 110,000 collectors seen against the disc of the Earth',A*110088/(math.pi*Re**2)*100,'%')
dA=.02*2369; p('  light just outside a full relay beam, 2% side lobe',dA,'W/m2 (must never point at the Earth: keep relays off the disc)')

h('A2 boom-stowage and E1 folding for launch')
Rb=3.95; Lbay=17.
sf=245/700; mfilm=(14.7+24.5+4.3)*1e3/k245/4; L2=245/math.sqrt(2); F245=1.28/k245; al_=F245*2.45/((73.5e3/k245-16e3/k245)*245**2/12); fmin=10/math.sqrt(2*rad(1)/al_); p('245 m: slowest bending allowed for under 1 deg of drift in one control loop',fmin*1e3,'mHz')
def beam(EI,ml,L,mf,Pt=None):      # clamped at the hub, film mass spread along the boom; Pt tip load = Euler/3
    m=ml+mf/L; f=1.8751**2/2/math.pi*math.sqrt(EI/(m*L**4)); Pe=math.pi**2*EI/4/L**2; return f*1e3, f*1e3*math.sqrt(2/3), Pe, Pe/3
def tube(r,t,L,E=90e9,ov=1.2,Rh=.3):   # rolled closed tube of two bonded shells; ov = seams, coating and tapes
    I=math.pi*r**3*t; ml=2*math.pi*r*t*1600*ov; wf=math.pi*r+.06; Ro=math.sqrt(Rh**2+L*2*t/.85/math.pi); return E*I,ml,wf,2*Ro,.6*.5*E*t/r,t/2/(r/2.),t/Rh
def show(lab,EI,ml,L,mf,size,n=4,extra=''):
    f0,f1,Pe,Pa=beam(EI,ml,L,mf); print(f'  {lab}: EI {EI:.3g} N m2, {ml:.2f} kg/m, {ml*L*n:.0f} kg for {n}; first bend {f0:.1f} mHz empty, {f1:.1f} under load; buckles at {Pe:.0f} N, use {Pa:.0f} N; stowed {size} {extra}'); return f0,f1,Pe,Pa
EIr,mlr,wfr,Do,sl,sb,sh_=tube(.22,.5e-3,L2); f_b=show('(b) 245 m, rolled tube 440 x 0.5 mm',EIr,mlr,L2,mfilm,f'coil {Do:.2f} m across, {wfr:.2f} m wide'); p('    wall wrinkles at',sl/1e6,'MPa'); 
bow=.5e-6*50/.44*L2**2/2; M=f_b[3]*(bow+.3); p('    bow in uneven sunlight (50 K across the tube)',bow,'m'); p('    wall stress with bow, 0.3 m offset and tip load',(M/(math.pi*.22**2*.5e-3)+f_b[3]/(2*math.pi*.22*.5e-3))/1e6,'MPa'); p('    strain when flattened / when coiled',f'{sb*100:.2f}% / {sh_*100:.2f}%')
p('    film tension at that tip load',f_b[3]/(245/math.sqrt(2)),'N/m'); sig=(14700+24500+4300)/A; p('    first film mode',math.sqrt(f_b[3]/L2/sig)/(2*L2)*math.sqrt(5)*1e3,'mHz')
Ar=math.pi/4*(.040**2-.036**2); Ad=math.pi/4*(.020**2-.017**2); EIl=120e9*Ar*.72; mll=3*Ar*1600+3*Ad*1600*(math.hypot(2.884,1.2)+1.2)/2.884+.8; nb=L2/2.884
show('(a) 245 m, folding lattice, rails 40 x 2 mm',EIl,mll,L2,mfilm,f'stack {nb*.04:.1f} to {nb*.08:.1f} m long, 1.4 m across'); p('    longest box when four lie in a pinwheel in the bay',Rb*math.sqrt(2)-1.4,'m'); p('    so the folded bay may be at most',(Rb*math.sqrt(2)-1.4)/nb*1e3,'mm thick'); p('    latches per boom',3*math.ceil(nb))
dr=.0096; Ac=math.pi/4*dr**2; EIc=140e9*Ac*1.04**2/2; mlc=3*Ac*1600+.35; show('(c) 245 m, coilable lattice, 1.2 m across, 9.6 mm rods',EIc,mlc,L2,mfilm,f'{L2*.02:.1f} to {L2*.03:.1f} m long, 1.3 m across'); p('    rod strain when coiled',dr/1.2*100,'%'); p('    one rod buckles at',math.pi**2*140e9*math.pi/64*dr**4/.7**2,'N')
ns=math.ceil(L2/6.3); r_=.15+np.arange(ns)*.0031; EIt=90e9*math.pi*.0006*(1/np.mean(1/r_**3)); mlt=2*math.pi*r_.mean()*.0006*1600*1.1*1.3; show('(d) 245 m, telescoping, 7 m tubes',EIt,mlt,L2,mfilm,f'7.2 m long, {2*r_[-1]+.05:.2f} m across',extra=f'; {ns} tubes, {4*(ns-1)} locks')
sa=.0888; Nneed=.19; om=math.sqrt(2*Nneed/(sa*(L2)**2)); Ip=sa*245**4/6; H=Ip*om; p('(e) spinning, no booms: turn rate for 0.19 N/m at the centre',om*60/2/math.pi,'turns a minute'); p('    spin stored',H,'N m s'); p('    twist to follow the Sun, 0.99 deg a day',H*rad(.9856)/86400,'N m'); p('    sunlight twist available from 3.8% edge panels, 122 m arm',G/c*.5*.6*A2*.038*122,'N m'); p('    boom mass saved per 245 m unit',14/k245,'t'); p('    same film at 700 m: turns a minute',math.sqrt(2*.41/(sa*495**2))*60/2/math.pi)
p('(f) tethers with corner weights, no spin: push needed at each corner',f_b[3],'N, all the time'); p('    argon for one year of that at four corners',4*f_b[3]*3.156e7/ve/1e3,'t')
nm=172*12*4; p('(g) Steward builds four 495 m lattices: tubes to place',nm); 
for mn in (2,10): p(f'    robot days per collector at {mn} minutes each',nm*mn/1440); p('    Stewards doing only this at 35,200 / 4,000 collectors a year',f'{35200*nm*mn/1440/330:.0f} / {4000*nm*mn/1440/330:.0f}')
EI7=6.0801e7; r7=.6; t7=EI7/90e9/math.pi/r7**3; EI7_,ml7,wf7,Do7,sl7,sb7,sh7=tube(r7,t7,494.97,Rh=.5); f_7=show(f'(h) 700 m, rolled tube 1,200 x {t7*1e3:.2f} mm',EI7_,ml7,494.97,43500/4,f'coil {Do7:.2f} m across, {wf7:.2f} m wide'); p('    against the 14 t boom budget',ml7*494.97*4/1e3,'t'); p('    length over the longest rolled boom flown (229 m)',494.97/229); p('    stiffness against a 13 mm antenna tube, 0.05 mm bronze',EI7/(130e9*math.pi*.0065**3*5e-5),'x'); p('  173 m over 229 m',L2/229); p('    173 m tube over the 30 m sail booms tested on the ground',L2/30)
four=lambda d: d/2*(1+math.sqrt(2)); p('largest four round coils side by side in the bay',2*Rb/(1+math.sqrt(2)),'m each')
def filmspool(side,w,tm=27e-6,pf=.25,Rc=.15): V=side**2*tm/pf/4; return V*4,2*math.sqrt(Rc**2+V/w/math.pi),w+.1
for side,w in [(700,3.0),(245,1.25)]: V,Df,hf_=filmspool(side,w); p(f'  film of {side} m, strips {w} m, 27 um solid, 25% packed: volume',V,'m3'); p('    each of four spools',f'{Df:.2f} m across, {hf_:.2f} m high')
V7,D7,h7=filmspool(700,3.0); p('700 m unit, length above the hub: film ring + boom ring + gaps',h7+wf7+.4,'m of 10.4')
xo=math.sqrt(Rb**2-1.75**2); p('pods under the hub: outer face may reach',xo*1e3,'mm'); p('  inner face (pod 1,500 deep)',(xo-1.5)*1e3,'mm, more than the 1,750 half-width, so four fit without touching'); print('  so package length for 700 m: pods 1.1 + hub 6.0 + film and booms %.1f = %.1f m of 17'%(h7+wf7+.4,7.1+h7+wf7+.4))
need_r=46*1.5; p('radiator with half the panels (72 m2), 0.75 view: capacity over 46 kW',82.4*.75/46,'x'); np_=3; so=3.5+np_*.08; p('  3 panels a wing instead of 6: stack corner radius',math.hypot(so,1.0)*1e3,'mm of 3,950'); p('  mass saved, 24 panels to 12',360.,'kg')
V2,D2,h2=filmspool(245,1.25); hm=h2+.10; p('245 m unit as a disc 7.9 m across: height',hm,'m'); p('  eight of them',8*hm,'m of 17'); p('  ring from 1.5 to 3.95 m at 2.7 m radius: length / needed by 4 film and 4 boom coils',f'{2*math.pi*2.7:.1f} / {4*D2+4*Do+8*.15:.1f} m'); a4=31.4e3/k245/4/1395/.88; d4=(6*a4/math.pi)**(1/3); p('  four argon balls in the core: inside diameter',d4,'m'); p('    core they need',2*four(d4+.06),'m of 3.0')
mb=4*(mlr*L2+45); p('  boom set with coils and motors (45 kg each, assumption)',mb,'kg against budget 1,715'); p('  weight saved on eight units',(1715-mb)*8/1e3,'t')

h('A3 traffic-700')
Vz=4/3*math.pi*(8371.**3-6671.**3); per=lambda nobj,ar,days: nobj/Vz*10*ar*1e-6*days*86400
for n_ in (40600,54000,68450): p(f'hits a year before dodging, {n_} objects, 35,200 climbs of 7.3 days, 9,200 m2',35200*per(n_,9200,7.3))
N=100000; nob=U(40600,68450,N); dead=Tr(.003,.01,.03,N); stay=U(14,90,N); ok_=U(.98,.999,N)
def yr(rate,ar=9200,days=7.3): live=rate*per(nob,ar,days)*(1-ok_); dd=rate*dead*per(nob,ar,stay); return live,dd
for rate in (35200,4000,1000,235):
    l_,d_=yr(rate); t_=l_+d_; print(f'  way 1/2, {rate} climbs a year with automatic dodging: live {np.median(l_):.2f}, dead units {np.median(d_):.2f}, together {np.median(t_):.2f} a year; under 1 in {pct(t_<1):.0f}% of runs')
l_,d_=yr(35200); p('dead units alone, if every live one dodges perfectly',float(np.median(d_)),'hits a year'); d2=35200*dead*per(nob,60,stay); p('  same if a dead unit furls its film to 60 m2',float(np.median(d2))); p('  live + furled dead under 1 a year',pct(l_+d2<1),'% of runs'); p('  live part alone',float(np.median(l_)))
v1=math.sqrt(GMe/(Re+350e3)); v2=math.sqrt(GMe/(Re+2000e3)); at=(2*Re+2350e3)/2; dvk=math.sqrt(GMe*(2/(Re+350e3)-1/at))-v1+v2-math.sqrt(GMe*(2/(Re+2000e3)-1/at)); adp=(2*Re+2050e3)/2; dvd=v2-math.sqrt(GMe*(2/(Re+2000e3)-1/adp)); vk=370*g0
p('way 4: methane kick stage, 350 to 2,000 km',dvk,'m/s'); p('  time in the crowded zone',math.pi*math.sqrt(at**3/GMe)/60,'minutes'); p('  its own return to burn up',dvd,'m/s')
MR2=math.exp((8720-(v1-v2))/ve); tot=107.8
def pack(tot):  # tot = lifted; find payload P (unit wet mass) so that P + stage = tot
    def f(P):
        dry=2.0+.08*(tot-P); pr2=dry*(math.exp(dvd/vk)-1); m1=P+dry+pr2; return m1*math.exp(dvk/vk)-tot
    return brentq(f,1,tot)
Pp=pack(tot); p('  collectors carried, wet, on a 107.8 t flight',Pp,'t'); dryp=(Pp-2.9)/MR2; p('  dry collector mass against 73.5 t',dryp,'t'); p('  extra launches for the same film',(73.5/dryp-1)*100,'%'); p('  245 m units per flight at 9.0 t dry',dryp/9.0)
fk=1/(1-0); cl=35200*73.5/dryp; hk=cl*per(nob,60,1/24.)+cl*.01*per(nob,60,30); p('  hits a year in the crowded zone, no dodging, folded packs (60 m2), 1% stranded a month',float(np.median(hk))); p('  under 1 in',pct(hk<1),'% of runs'); p('  improvement over the open climb',float(np.median(35200*per(nob,9200,7.3)/hk)),'x')
l4,d4_=yr(4000); d4f=4000*dead*per(nob,60,stay); p('  4,000 a year, dodging, dead units furled: hits a year',float(np.median(l4+d4f))); p('    under 1 in',pct(l4+d4f<1),'% of runs')
x4=4000*per(nob,60,1/24.)+40*per(nob,60,30); p('  4,000 a year with kick stage, no dodging',float(np.median(x4))); p('own traffic: a unit that stalls in one plane is hit by a follower, if nobody steers: chance per pass',(2*136*2)/(2*math.pi*8.0e6)*1.0,''); 
pas=96.4; hit=(2*136*2)/(2*math.pi*8.0e6)*pas*365; p('  hits a year for each unit stalled for a year in a stream of 96 a day',hit)
p('  whole fleet, 1% of 45,300 stalled for 30 days each, nobody steers',452*30/365*hit,'a year; needs 95% avoidance or many planes'); p('people-free decisions a day at 35,200 / 4,000 / with kick stage',f'{765:.0f} / {765*4000/35200:.0f} / {35200*73.5/dryp/365*per(54000,math.pi*9e6,1/24.)*1:.0f}')
p('object against film: energy per kg of a 10 cm, 1 kg object at 10 km/s through 89 g/m2',.5*(.0888*math.pi/4*.01)*1e8/1.0/1e3,'J/g; break-up is usually put near 40')

# ------------------------------------------------------------------ PART 3: BUILD STEPS
h('E2 hinge and latch')
a_=1.2; hgt=a_*math.sqrt(3)/2; M0=204*(.8+2.9); Fr=204/3+M0/hgt; p('largest rail force in service: tip load, 0.8 m offset, 2.9 m bow',Fr,'N'); p('  rail buckles at 39,477 N: over-strength',39477/Fr,'x'); Mk=(14.7+24.5+4.3)*1e3/4*.001*494.97/2; p('  a 0.001 m/s2 jerk during opening adds',Mk/hgt,'N')
Fd=39477.; dp=.012; tau=Fd/(2*math.pi/4*dp**2); p('pin 12 mm, two shear faces, at the full 39.5 kN: stress',tau/1e6,'MPa'); p('  margin on Ti-6Al-4V shear strength 550 MPa (recalled)',550e6/tau); p('  lug bearing stress, 2 lugs of 4 mm',Fd/(dp*.008)/1e6,'MPa'); p('  spring preload to keep it closed',2*Fr,'N')
nl=3*172*4; p('rail latches per 700 m collector',float(nl)); ma=.35; p('  mass at 0.35 kg each (titanium, bonded sleeve included; estimate)',nl*ma/1e3,'t'); p('  mass left for all nodes, hinges and tapes',2.427*494.97*4/1e3,'t')
for q in (1e-3,1e-4,1e-5): p(f'chance that at least one of {nl} sticks at {q:g} each',(1-(1-q)**nl)*100,f'%   with a second pawl, 10% shared faults: {(1-(1-(q*q*.9+.1*q))**nl)*100:.2f}%')
qn=1-.99**(1/nl); p('failure odds per latch for 99% clean openings',qn); p('  test cycles without a failure to show that (95% sure)',3/qn)
A1=703.7e-6; p('three rails, one open: bending stiffness left across the weak axis',2*120e9*math.pi/64*(.060**4-.052**4)/6.08e7*100,'% (a hinge: the boom folds there)')
As=3*A1/4; I4=As*a_*a_; pts=np.array([[-.6,-.6],[.6,-.6],[-.6,.6]]); cc=pts-pts.mean(0); Q_=As*cc.T@cc; Imin=np.linalg.eigvalsh(Q_)[0]; p('four rails, same mass: stiffness, whole boom',I4/(A1*a_*a_/2)*100,'% of today'); p('  with one of four rails open, in that bay',Imin/(A1*a_*a_/2)*100,'% of today')
pl=20e-6; kk=pl/hgt/2.884; p('free play of 0.02 mm per joint, all one way: tip moves',kk*494.97**2/2,'m; preload removes it'); p('latches on a rolled tube boom, per collector (root clamp, 2 per boom)',8.)

h('E3 argon tanks')
di=1.86; Vt=math.pi/6*di**3; p('inside volume, 8 balls of 1.86 m',8*Vt,'m3'); p('liquid at 87.3 K, 1,395 kg/m3: fill',31.4e3/(8*Vt*1395)*100,'%'); rho100=1395-6.1*(100-87.3)*1.03; p('  liquid at 100 K (about 3.2 bar)',rho100,'kg/m3'); p('  fill at 100 K',31.4e3/(8*Vt*rho100)*100,'%')
Pw=4e5; hd=1395*6*g0*di; Pt_=Pw+hd; p('relief pressure 4.0 bar; liquid weight at 6 g adds',hd/1e5,'bar'); 
for lab,Fu,rho in [('6061 as welded, 165 MPa',165e6,2700),('2219 as welded, 240 MPa (recalled)',240e6,2840)]:
    t=Pt_*di/2*2.0/(2*Fu); m=math.pi*di**2*t*rho*8; p(f'wall for 2.0 x burst: {lab}',t*1e3,'mm'); p('  bare shells, 8',m,'kg')
t=.0025; p('chosen wall 2.5 mm 2219, 5 mm at the weld line: 8 shells',math.pi*di**2*t*2840*8*1.12,'kg'); mliA=8*math.pi*1.95**2; p('  insulation 40 layers, 1.0 kg/m2',mliA*1.0,'kg'); mt3=math.pi*di**2*t*2840*8*1.12+mliA+8*15; p('  all tanks with struts (15 kg each)',mt3,'kg against 480 in the parts list'); p('burst margin at the chosen wall',240e6*2*t/(Pt_*di/2)); p('outside collapse: must hold at least 0.2 bar inside always',f'buckles near {.2*1.2*70e9*(t/(di/2))**2/1e5:.2f} bar outside')
for P_,rs_ in [(300e5,480.),(150e5,255.)]:
    V=31.4e3/rs_; m=1.5*P_*V*1600*1.5/900e6; p(f'warm high-pressure gas, 300 K, {P_/1e5:.0f} bar, {rs_:.0f} kg/m3 (recalled): volume',V,'m3'); p('  carbon-wound tank mass (1.5 x burst, laminate breaks at 900 MPa in all directions, assumed)',m/1e3,'t'); p('  eight balls of',(6*V/8/math.pi)**(1/3),'m')
for ql,lab in [(.5,'good'),(1.,'plan'),(2.,'poor')]:
    Q=ql*mliA+8*4; md_=Q/161e3*86400; p(f'heat leak, {lab} insulation {ql} W/m2 plus 4 W of struts and pipes per tank',Q,'W'); p('  boil-off',md_,f'kg a day; engines drink {31.4e3*.83/60:.0f} kg a day on the climb')
Q1=1.0*mliA/8+4; p('after the climb one full tank stays: heat leak',Q1,'W'); p('  argon lost in a year with no cooler',Q1/161e3*3.156e7/1e3,'t'); p('  cooler power at 8 / 16 W per W',f'{Q1*8:.0f} / {Q1*16:.0f} W'); md0=122/ve; p('heat the engines need to boil and warm their argon',md0*(161e3+520*(250-87))/1e3,'kW'); sk=73.5e3*(math.exp(1106/ve)-1); p('argon for 15 years on station',sk/1e3,'t'); p('  tank capacity, one ball at 90%',Vt*1395*.9/1e3,'t')

h('E4 hub shell and welds')
nx,ny=6.,2.; M_=107.8e3; R_=3.5; Hcg=5.5; Pax=M_*g0*nx; Mb=M_*g0*ny*Hcg; ax=Pax/(2*math.pi*R_); be=Mb/(math.pi*R_**2); p('assumed launch loads (recalled, to be confirmed by the rocket maker)','6 g along, 2 g across, at the same time'); p('push along / bending at the hub foot',f'{Pax/1e6:.2f} MN / {Mb/1e6:.1f} MN m'); p('line load',(ax+be)/1e3,'kN per m of rim')
Nu=(ax+be)*1.4; Ny=(ax+be)*1.25; p('  with 1.4 on strength',Nu/1e3,'kN/m'); tw=max(Nu/165e6,Ny/105e6); tb=max(Nu/290e6,Ny/240e6); p('wall in plain plate next to a weld (165 / 105 MPa)',tw*1e3,'mm'); p('wall away from welds, T6 (290 / 240 MPa)',tb*1e3,'mm')
mpl=2*math.pi*R_*6*tw*2700; p('plain shell at the weld thickness: mass',mpl/1e3,'t'); g_=1-.901*(1-math.exp(-math.sqrt(R_/tw)/16)); p('  but it wrinkles at',.6*g_*69e9*tw/R_*tw/1e3,'kN/m'); tp=brentq(lambda t:.6*(1-.901*(1-math.exp(-math.sqrt(R_/t)/16)))*69e9*t*t/R_-Nu,.002,.1); p('  plain wall that does not wrinkle',tp*1e3,'mm'); p('    mass',2*math.pi*R_*6*tp*2700/1e3,'t')
def iso(x):            # NASA isogrid handbook form (from memory): t skin, b rib width, d rib depth, h triangle height
    t,b,d,hh=np.exp(x); a=b*d/t/hh; de=d/t; B=math.sqrt(3*a*(1+de)**2+(1+a)*(1+a*de*de)); E_=69e9
    n1=.397*E_*t*t*B/R_; n2=10.2*E_*t*(1+a)*t*t/hh/hh; n3=.616*E_*t*(1+a)*b*b/d/d; s=Nu/(t*(1+a)); tb_=t*(1+3*a)
    pen=sum(max(0,Nu/v-1)**2 for v in (n1,n2,n3))+max(0,s/290e6-1)**2+max(0,b/.0025<1)*(1-b/.0025)**2*10+max(0,1.5e-3/t-1)**2*10; return tb_*1e3+200*pen, tb_,(t,b,d,hh),(n1,n2,n3),s
best=min((minimize(lambda x:iso(x)[0],np.log(x0),method='Nelder-Mead',options=dict(maxiter=6000,maxfev=9000,xatol=1e-6,fatol=1e-8)) for x0 in ([.002,.003,.03,.15],[.003,.004,.04,.2],[.0025,.003,.025,.12])),key=lambda z:z.fun); _,tb_,dm,nn,s_=iso(best.x)
p('ribbed (isogrid) wall: skin, rib width, rib depth, rib spacing',' / '.join(f'{v*1e3:.1f}' for v in dm)+' mm'); p('  strength against wrinkling, three ways',' / '.join(f'{v/1e3:.0f}' for v in nn)+' kN/m'); p('  stress',s_/1e6,'MPa'); msh=2*math.pi*R_*6*tb_*2700; p('  shell mass',msh/1e3,'t')
wl=6*6.+3*2*math.pi*R_; tl=tw; ml_=wl*.10*(tl-dm[0])*2700; p('weld lines: 6 seams along, 3 round',wl,'m'); p('  thick strip at each weld, 100 mm wide',f'{tl*1e3:.1f} mm, adds {ml_:.0f} kg'); mh=msh+ml_+2*300+mt3+250; p('hub: shell + weld strips + two end frames + tanks + docking ring',mh/1e3,'t of 5.0'); p('  left for computers mounts, floors and arms',5.0-mh/1e3,'t')
EIh=math.pi*R_**3*tb_*.45*69e9; ks=1/(6**3/3/EIh+6/(math.pi*R_*tb_*.4*26e9)); p('sideways shake rate of the stack on that shell',math.sqrt(ks/M_)/2/math.pi,'Hz')

h('E5 film folding')
ts=[('silica',3.,2200,70),('AZO',.41,5600,140),('perovskite',.35,4200,15),('aluminium',1.,2700,70),('PET',12.5,1390,4.5)]; z=0; EA=0; EZ=0; pos=[]
for n_,t,_,E_ in ts: pos.append((n_,z,z+t)); EA+=E_*t; EZ+=E_*t*(z+t/2); z+=t
na=EZ/EA; p('film thickness',z,'um'); p('neutral line, from the glass side',na,'um'); d_top=na; p('stiff glass coat pulls the neutral line to that depth; perovskite distance from it',abs(pos[2][1]+.175-na),'um')
for e_,lab in [(.003,'0.3%'),(.005,'0.5%'),(.01,'1.0%')]: p(f'glass coat must stay under {lab}: fold radius',na/e_/1e3,'mm (glass side outside)'); 
p('aluminium foil bus 50 um folded at 3 mm: strain',50/2/3000*100,'%'); Rf=3e-3; p('chosen fold radius',Rf*1e3,'mm'); p('  strain in the glass coat',na/3000*100,'%'); p('  silica on both sides of the fold line left off for 10 mm: area without cells, 1.25 m strips',10/1250*100,'%')
for side,w in [(700,3.0),(700,2.5),(245,1.25)]:
    V,D_,_=filmspool(side,w); nf_=4*(side/2/w-1); p(f'{side} m, strips {w} m: folds in all four quarters',nf_); p('    total fold length',side*side/w/1e3,'km'); p('    layers in the thickest part',side/2/w); p('    height of the loose fold loop against pressed film',f'{2*Rf*1e3:.0f} mm loop'); p('    volume / spools',f'{V:.1f} m3, 4 of {D_:.2f} m')
for pf in (.15,.25,.40): V,D_,_=filmspool(245,1.25,pf=pf); p(f'  245 m spool if only {pf*100:.0f}% packed',D_,'m')
p('rolled without any fold: roll length',245.,'m, 14 times the bay')
p('layers slide on each other per turn when a pack 5 mm thick is rolled',2*math.pi*5,'mm')

h('E6 film tensioner')
for nm_,L_,Fm in [('700 m',494.97,204.),('245 m',L2,f_b[3])]:
    sh=L_*20e-6*193; strk=sh*1.15; Fn=Fm*.85; s_w=900e6; E_=193e9; bt=Fn*6*E_/s_w**2; ms=bt*(strk+.8)*7900; p(f'{nm_}: shrink from +58 to -135 C',sh,'m'); p('  stroke with 15% spare',strk,'m'); p('  steady pull (85% of the limit, so friction of 10% stays inside)',Fn,'N'); p('  steel spring strip, total section',bt*1e6,'mm2'); p('  spring mass, two independent halves',ms,'kg'); p('  whole unit with drum, cord and guide (x 2.5)',ms*2.5,'kg each'); 
    Pj=.0039*4e9*17.25e-6*L_*math.sqrt(2)*.5; p('  if it jams: pull of a cooling film on the boom',Pj,'N'); p('    boom buckles at',3*Fm,'N')
TC=float(__import__('json').load(open('./heat_film.json'))['to_m100']); p('time for the film to fall to -100 C in full shadow (heat.py, about)',TC/60,'min'); p('  speed of the cord, 700 m',1.914e3/TC,'mm/s'); p('slip clutch on each corner, 700 m / 245 m, 1.25 x working limit',f'{1.25*204:.0f} / {1.25*f_b[3]:.0f} N')
p('\n  run time',time.time()-t00,'s')
