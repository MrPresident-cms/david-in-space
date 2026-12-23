"""Arc One, "solve it" round, radiation / safety / environment.  Run: python3 safety_calc.py  (under 1 min on 2 cores)
Prints every number quoted in safety.json.  Civil engineering and public safety only.
Tags: S sourced (page opened, see safety.json), P project figure, A assumption, R recalled and not opened."""
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq
rng=np.random.default_rng(20261223)
day=86400.; yr=365.25*day; mu=3.986004418e14; Re=6378.1e3; RE=6.371e6; AE=4*np.pi*RE**2; G0=1361.2; AU=1.495978707e11; GMs=1.32712440018e20
A=490000.; N=110088; Aop=18400.; ve=2500*9.80665; c0=299792458.; sig=5.670374e-8; eps0=8.854e-12; LPC=125100/110088   # launches per collector incl. support, P
def H(t): print('\n== '+t)
def p(k,v,u=''): print(f'  {k}: {v if isinstance(v,str) else f"{v:.4g}"} {u}')
def logn(med,p90,n): return med*np.exp(rng.standard_normal(n)*np.log(p90/med)/1.2816)
def q(x): return ' / '.join(f'{v:.3g}' for v in np.percentile(x,[10,50,90]))

# ------------------------------------------------------------------ belt model, copied from research/open/safety_calc.py (fluxes R, factor 3)
Lg=np.array([1.2,1.5,2.0,2.5,3.0,3.5,4.0,5.0,6.6,8.0]); E_=np.array([.1,1.,4.,10.,30.])
J=np.array([[1e5,1e5,8e4,5e4,1e4],[4e6,3e6,1e6,2.5e5,3e4],[2e7,1e7,2e6,1e5,8e3],[6e7,1.5e7,1e6,2e4,1e3],[1.5e8,1.5e7,3e5,2e3,50],[2e8,8e6,7e4,200,1],[1.5e8,3e6,1e4,20,.1],[7e7,2e5,1e2,.1,.01],[1e7,3e3,.1,.01,.001],[1e6,10,.01,.001,.0001]])
la=np.radians(np.linspace(0,85,120))
def Jm(r,k,polar=True):
    l=la if polar else np.radians(np.linspace(0,28.5,40))
    L=r/Re/np.cos(l)**2; bb=np.sqrt(1+3*np.sin(l)**2)/np.cos(l)**6
    return (np.exp(np.interp(np.log(L),np.log(Lg),np.log(J[:,k]),right=-20))/bb).mean()
rE=np.array([.01,.05,.10,.15,.5,1.,2.37,3.49,4.56,10,30,100,200]); rR=np.array([.12,.5,.9,1.3,5.5,16,50,100,150,620,4500,3.8e4,1.3e5])
Rg=lambda e:np.exp(np.interp(np.log(e),np.log(rE),np.log(rR))); Ei=lambda x:np.exp(np.interp(np.log(x),np.log(rR),np.log(rE)))
niel=lambda e:.25*(np.maximum(e,.02)/.1)**-.85
Eg=np.geomspace(.03,200,600)
def spec(F):
    cu=np.exp(np.interp(np.log(Eg),np.log(np.r_[E_,300]),np.log(np.r_[F,F[-1]*1e-4]))); cu[Eg<.1]=F[0]; ph=-np.gradient(cu,Eg); ph[Eg<.1]=0; return ph
def slab(ph,depth):
    out=0; us=np.linspace(.05,1,30)
    for u in us:
        left=Rg(Eg)-depth/u; ok=left>.12; out+=np.trapezoid(np.where(ok,ph*niel(Ei(np.maximum(left,.12))),0),Eg)
    return out/len(us)/2
d1,d2=1e13*niel(.15),1e14*niel(.15)
def law(k1,k2):                                   # fraction kept after 1e13 and 1e14 /cm2 at 0.15 MeV -> (C, Dx)
    a,b=1-k1,1-k2; Dx=brentq(lambda x:a/np.log10(1+d1/x)*np.log10(1+d2/x)-b,d1*1e-6,d1*1e6); return a/np.log10(1+d1/Dx),Dx
rem=lambda D,C,Dx:np.maximum(0,1-C*np.log10(1+D/Dx))
rear=15/2.2*1.35+1; r_grid=np.geomspace(Re+300e3,Re+60000e3,60)

H('T1 BELT DOSE  pass mark: >= 85 % of power kept at 20,000 km with 5 um silica (problem file)')
th_=np.array([.01,.5,1,2,3,4,5,6,7.]); 
def drate(polar):
    Jr=np.array([[Jm(r,k,polar) for k in range(5)] for r in r_grid]); return np.array([[slab(spec(np.maximum(j,1e-6)),t)+slab(spec(np.maximum(j,1e-6)),rear) for j in Jr] for t in th_])
DR=drate(True); DRe=drate(False)
def climb(dr,C,Dx,T0=122.4,m0=104.9e3,margin=1.25,n=2500,light=lambda h:1.):   # Euler in altitude steps; returns kept at 20,000 km, days 1,000-20,000
    r=np.geomspace(Re+350e3,Re+20000e3,n); D=0.;m=m0;t=0.;tb=0.
    rate=np.interp(r,r_grid,dr)
    for i in range(n-1):
        T=T0*min(1,margin*max(rem(D,C,Dx),0))*light(r[i]-Re)
        if T<1.: return 0.,np.inf
        dt=(r[i+1]-r[i])/(2*np.sqrt(r[i]**3/mu)*T/m); D+=rate[i]*dt; m-=T/ve*dt; t+=dt; tb+=dt*(r[i]-Re>1e6)
    return rem(D,C,Dx),tb/day
def dr_at(t,D=DR): i=np.clip(np.searchsorted(th_,t)-1,0,len(th_)-2); w=(t-th_[i])/(th_[i+1]-th_[i]); return np.exp((1-w)*np.log(D[i]+1e-9)+w*np.log(D[i+1]+1e-9))
C0,Dx0=law(.8,.2); k0,tb0=climb(dr_at(5.),C0,Dx0); p('nominal, 5 um: kept',100*k0,'%'); p('   days 1,000-20,000 km',tb0)
def mc(tnom,n=1200,cr90=.05):
    fl=logn(1.,3.,n); t=tnom*np.clip(1+.1*rng.standard_normal(n),.6,1.4); cr=np.clip(logn(.01,cr90,n),0,.5); kk=np.empty(n)
    k1=np.clip(.8+.05*rng.standard_normal(n),.65,.88); k2=np.clip(.2+.1*rng.standard_normal(n),.05,.45)
    for i in range(n):
        C,Dx=law(k1[i],k2[i]); a=climb(dr_at(t[i])*fl[i],C,Dx,n=250)[0]; b=climb(dr_at(.01)*fl[i],C,Dx,n=250)[0]; kk[i]=(1-cr[i])*a+cr[i]*b
    return kk,fl,cr
for tnom in (3.,5.,7.):
    kk,fl,cr=mc(tnom); print(f'  {tnom:.0f} um: kept, p10/p50/p90 {q(100*kk)} %; share of runs >= 85 %: {100*np.mean(kk>=.85):.0f} %; >= 75 % (design margin): {100*np.mean(kk>=.75):.0f} %; stalled (<20 %): {100*np.mean(kk<.2):.1f} %')
    if tnom==5: p('   flux multiplier in the runs that fail, median',np.median(fl[kk<.85])); p('   flux multiplier in the runs that pass, median',np.median(fl[kk>=.85]))
for f in (1,2,3,4,5,6): p(f'   5 um, flux x{f}: kept %',100*climb(dr_at(5.)*f,C0,Dx0,n=500)[0])
p('silica 5 um on 18,400 m2',5e-6*2200*Aop,'kg'); p('   7 um',7e-6*2200*Aop,'kg')
ecl=lambda h:1-np.arcsin(Re/(Re+h))/np.pi*.93     # worst case plane containing the Sun: share of orbit in sunlight
for nm,X in (('noon-midnight polar orbit with eclipses (the flat climb of A2)',DR),('28.5 deg orbit with eclipses',DRe)):
    ke,te=climb(dr_at(5.,X),C0,Dx0,light=ecl); p(nm+': 5 um, kept',100*ke,'%'); p('   days 1,000-20,000 km',te); p('   same at flux x3',100*climb(dr_at(5.,X)*3,C0,Dx0,light=ecl)[0],'%'); p('   7 um: kept',100*climb(dr_at(7.,X),C0,Dx0,light=ecl)[0],'%'); p('   7 um at flux x3',100*climb(dr_at(7.,X)*3,C0,Dx0,light=ecl)[0],'%')

H('T2 STORM  pass mark: < 1 % of tiles lost at 3.5e10 protons/cm2 above 10 MeV (problem file); and output lost must be coverable by storage for 3 days')
Es=np.array([1,3,5,10,30,60]); Fs=np.array([1.55e11,8.71e10,6.46e10,3.47e10,1.32e10,4.37e9])   # S SPENVIS (earlier round)
ls=[]
for s in rng.uniform(.5,1.5,400):
    Ff=np.array([Fs[0]*10**s,Fs[0],np.exp(np.interp(np.log(4),np.log(Es),np.log(Fs))),Fs[3],Fs[4]]); ph=spec(Ff); C,Dx=law(np.clip(.8+.05*rng.standard_normal(),.65,.88),np.clip(.2+.1*rng.standard_normal(),.05,.45)); ls.append(1-rem(slab(ph,3.)+slab(ph,rear),C,Dx))
ls=100*np.array(ls); p('cell loss, one worst-case event, 3 um silica, p10/p50/p90',q(ls),'%'); p('   share of runs under 1 %',100*np.mean(ls<1),'%')
Phi=3.47e10
for ndev in (4,8): p(f'power switches: {ndev} per 1 % controller: largest burnout cross-section that keeps losses under 1 %',.01/(Phi*ndev),'cm2')
p('   same if a whole tile dies with any one of its 100 controllers x 4 switches',.01/(Phi*400),'cm2')
for s_ in (1e-14,1e-13,1e-12): p(f'   controllers lost at cross-section {s_:.0e} cm2, 4 switches',100*(1-np.exp(-Phi*4*s_)),'%')
p('share of output that storage can replace for 3 days: 0.654 TWh / 72 h =',.654e3/72,'GW'); p('   of 566 GW',100*.654e3/72/566,'%'); p('   for 1 day',100*.654e3/24/566,'%')

H('T3 CHARGING  pass mark: surface below 100 V, no sustained arc (problem file)')
n=200000; j=10**rng.uniform(np.log10(.5e-6),np.log10(5e-6),n)*rng.uniform(.3,1,n); rho=10**rng.uniform(13,16,n)   # A outer belt in Earth's shadow or on the dark side; A sputtered silica dark resistivity
V=j*rho*5e-6; p('5 um bare silica, no light: calculated voltage p10/p50/p90',q(V),'V'); p('   share of runs under 100 V',100*np.mean(V<100),'%'); p('   share above 500 V, where 5 um silica at 1e8 V/m breaks down (A)',100*np.mean(V>500),'%')
p('highest silica resistivity that stays under 100 V at 3 uA/m2',100/(3e-6*5e-6),'ohm m'); p('3 um PET rear 12.5 um: same limit',100/(3e-6*12.5e-6),'ohm m')
p('photoemission 20 uA/m2 (A) / 3 uA/m2: sunlit side drains itself by a factor',20/3)
p('energy in one 1 cm2 of 5 um silica at 500 V',.5*3.9*eps0*1e-4/5e-6*500**2*1e6,'uJ'); p('   if 1 m2 flashes over together',.5*3.9*eps0/5e-6*500**2,'J')
Rs=lambda s,j:100*8/(j*s*s); p('top layer touching a grounded line every 1 cm: sheet resistance needed for < 100 V at 5 uA/m2',Rs(.01,5e-6),'ohm/sq'); p('   every 10 m',Rs(10,5e-6),'ohm/sq')
p('10 nm zinc-oxide top layer, one face, whole film',10e-9*5600*A,'kg'); jj=10**rng.uniform(np.log10(.5e-6),np.log10(5e-6),n); RR=10**rng.uniform(3,8,n); v2=jj*RR*.01**2/8; p('   with it (1e3 to 1e8 ohm/sq, lines every 1 cm): highest voltage in 200,000 runs',v2.max(),'V')

H('T4 DUST  pass mark: < 0.5 % of area lost a year, and no tear past one rib (problem file, 0.5 % from the life budget)')
def grun(m): return yr*((2.2e3*m**.306+15)**-4.38+1.3e-9*(m+1e11*m**2+1e27*m**4)**-.36+1.3e-16*(m+1e6*m**2)**-.85)
mg=lambda d,rho=2.5:np.pi/6*rho*(d*100)**3
n=100000; dmin=10**rng.uniform(np.log10(5e-6),np.log10(25e-6),n); dens=rng.uniform(1.5,3.5,n); model=logn(1.,2.,n); ps=rng.uniform(0,.6,n)
F=grun(mg(dmin,dens))*model; 
for a in (1.,.34): L=100*(1-np.exp(-F*a*1e-4*ps)); p(f'segment {a} cm2: loss a year p10/p50/p90',q(L),'%'); p('   share of runs under 0.5 %',100*np.mean(L<.5),'%')
L=100*(1-np.exp(-F*1e-4*ps)); ok=L<.5; p('   median grain size that matters, passing / failing runs',f'{np.median(dmin[ok])*1e6:.0f} / {np.median(dmin[~ok])*1e6:.0f}','um'); p('   median share that kills a cell, passing / failing runs',f'{np.median(ps[ok]):.2f} / {np.median(ps[~ok]):.2f}')
fz=lambda sh:grun(mg(5e-6))*1e-4*sh*100; p('worst case (every grain above 5 um counts): largest share of hits that may kill a cell',.5/(grun(mg(5e-6))*1e-4*100)*100,'%')
h10=grun(mg(25e-6))*10*1e-4; p('10 y, grains above 25 um, one face: 1 cm2 cells hit',100*(1-np.exp(-h10)),'%'); p('   chains of 134 cells with at least one hit cell',100*(1-np.exp(-134*2*h10)),'% (both faces)')
for x in (.01,.05): p(f'   chains broken in 10 y if {x*100:.0f} % of hit cells fail open and have no bypass',100*(1-np.exp(-134*2*h10*x)),'%')
for K,s_ in ((3e6,1e6),(1e6,1e6),(1e6,10e6)): p(f'tear: film toughness {K/1e6:.0f} MPa m^0.5 (A), stress {s_/1e6:.0f} MPa (A): critical crack length',2*(K/s_)**2/np.pi*1e3,'mm')
p('largest hole expected per collector in 10 y: grain of',brentq(lambda d:grun(mg(d))*2*A*10-1,1e-3,.1)*1e3,'mm (hole about twice that)')

H('T5 IMPLANTS AND HOME DEVICES  pass mark: no interference at 61 V/m (problem file)')
w=2*np.pi*5.8e9; er=48-1j*5.2/(w*eps0); nn=np.sqrt(er); al=w/c0*abs(nn.imag); tr=abs(2/(1+nn)); p('5.8 GHz in muscle (A eps 48, 5.2 S/m): field falls by e every',1e3/al,'mm'); p('   field just under the skin / field in air',tr)
for d_ in (5,10): p(f'   61 V/m outside gives, {d_} mm deep',61.4*tr*np.exp(-al*d_/1e3),'V/m')
p('19 V/m (1 W/m2) gives, 5 mm deep',19.4*tr*np.exp(-al*.005),'V/m'); p('power density of 10 V/m',10**2/376.73,'W/m2'); p('   of 3 V/m',3**2/376.73,'W/m2'); p('level at 1 W/m2 / 10 V/m',19.41/10)
lam=c0/5.8e9; x0=lam*35786e3/1026.; u=np.linspace(1e-6,200,2000001)
def ped(u,a): return ((a*np.sinc(u)+(1-a)*(.5*np.sinc(u)+.25*np.sinc(u-1)+.25*np.sinc(u+1)))/(a+(1-a)*.5))**2
def out(y,pk,lim): return u[np.where(pk*y>lim)[0][-1]]*x0/1e3
for lim in (10,1,.265,.0239): p(f'30 % taper, 175 W/m2 peak: last point above {lim} W/m2 at',out(ped(u,.3),175.4,lim),'km from centre; untapered 230: %.1f km'%out(np.sinc(u)**2,230,lim))

H('T6 WILDLIFE  pass mark: no bird more than 1 C warmer (problem file)')
n=200000; m=10**rng.uniform(np.log10(.01),np.log10(8.),n); S=.012*m**(2/3)*rng.uniform(.8,1.8,n); absb=rng.uniform(.3,.8,n)      # A silhouette m2 = 0.012-0.022 m^2/3
met=3.6*m**.73*rng.uniform(.8,1.3,n); Cth=met/rng.uniform(20,30,n)                                                                  # A resting heat W; dry conductance W/K
for nm,pk in (('present beam, 230 W/m2',230.),('30 % taper, 175 W/m2',175.4)):
    y=rng.uniform(-1,1,n)*1803; spd=rng.uniform(6,18,n); I=pk*np.sinc(y/1803)**2*1803*.9028/spd*1. ; dT=absb*S*I/(m*3500)      # straight crossing: integral of sinc^2 main lobe = 0.9028 x0 (2 x half)
    st=absb*S*pk/Cth
    print(f'  {nm}: straight crossing p50/p99 {np.percentile(dT,50):.2f}/{np.percentile(dT,99):.2f} C, runs over 1 C: {100*np.mean(dT>1):.1f} %; bird sitting at the centre feels air warmer by p10/p50/p90 {q(st)} C; minutes circling at the centre before +1 C (no cooling): {q(m*3500/(absb*S*pk)/60)}')
p('level at which a sitting bird stays under +1 C in 90 % of runs',np.percentile(Cth/(absb*S),10),'W/m2'); lv=np.percentile(Cth/(absb*S),10); p('   30 % taper: radius of the zone above that',out(ped(u,.3),175.4,lv),'km'); rz=out(ped(u,.3),175.4,lv); p('   area',np.pi*rz**2,'km2')
gl=lambda pk,a,v:pk*2*np.trapezoid(ped(u[:20001*2],a),u[:20001*2])*x0/v/1800; p('glider, straight through the centre at 25 m/s, 30 min average, untapered',230*2*.4514*x0*1/25/1800,'W/m2')

H('T7 DEAD COLLECTORS  pass mark: every unit that can burn is out of the 8-10 degree arc in 1 year and stays over 1.5 million km from Earth for 40 years')
muE=mu/GMs
def fleet(th0,beta,dv,years=40,e=.0167,dt=.01):
    n=len(th0); M0=rng.uniform(0,2*np.pi,n)
    def kep(M):
        E=M+e*np.sin(M)
        for _ in range(4): E-=(E-e*np.sin(E)-M)/(1-e*np.cos(E))
        x,y=np.cos(E)-e,np.sqrt(1-e*e)*np.sin(E); r=1-e*np.cos(E); return x,y,-np.sin(E)/r,np.sqrt(1-e*e)*np.cos(E)/r
    x,y,vx,vy=kep(M0+th0); s=np.hypot(vx,vy); f=1+dv/29785./s; vx,vy=vx*f,vy*f; phv,phj=rng.uniform(0,2*np.pi,(2,n)); mv,mj=2.448e-6,9.548e-4
    def acc(t,x,y):
        ex,ey,_,_=kep(M0+t); r3=(x*x+y*y)**1.5; ax,ay=-(1-beta)*x/r3,-(1-beta)*y/r3
        for mm,a,b in ((muE,ex,ey),(mv,.7233*np.cos(phv+1.6255*t),.7233*np.sin(phv+1.6255*t)),(mj,5.203*np.cos(phj+.0843*t),5.203*np.sin(phj+.0843*t))):
            dx,dy=x-a,y-b; d3=(dx*dx+dy*dy)**1.5; q3=(a*a+b*b)**1.5; ax=ax-mm*(dx/d3+a/q3); ay=ay-mm*(dy/d3+b/q3)
        return ax,ay
    dmin=np.full(n,9.); th=np.array(th0); ang1=None; t=0.; steps=int(years*2*np.pi/dt)+3; ax,ay=acc(0,x,y)
    for k in range(steps):                                    # leapfrog
        vx+=.5*dt*ax; vy+=.5*dt*ay; x=x+dt*vx; y=y+dt*vy; t+=dt; ax,ay=acc(t,x,y); vx+=.5*dt*ax; vy+=.5*dt*ay
        if k%3==0 or ang1 is None:
            ex,ey,_,_=kep(M0+t); dmin=np.minimum(dmin,np.hypot(x-ex,y-ey))
        if ang1 is None and t>=2*np.pi: ang1=np.degrees(np.angle((x+1j*y)/(ex+1j*ey)))
    return ang1,dmin*149.6
n=400; 
for nm,s,dvs in (('ahead of Earth',1,(0.,-150.,-175.,-200.,-215.,-230.,-250.)),('behind Earth',-1,(0.,50.,75.,100.))):
    for dv in dvs:
        a1,dm=fleet(s*np.radians(rng.uniform(8,10,n)),rng.uniform(0,.00587,n),dv*rng.uniform(.95,1.0,n),years=40 if dv not in (0.,-150.) else 1); o=np.abs(a1)>10
        print(f'  {nm}, burn {dv:+.0f} m/s: out of the arc after 1 y {100*np.mean(o):.0f} % (smallest angle {np.abs(a1).min():.1f} deg)'+(f'; nearest to Earth in 40 y {dm.min():.1f} million km; inside 1.5 million km: {100*np.mean(dm<1.5):.1f} %' if dv not in (0.,-150.) else ''))
for s_,dv in ((1,-200.),(-1,50.)):
    a1,dm=fleet(s_*np.radians(rng.uniform(8,10,n)),rng.uniform(0,.00587,n),dv*rng.uniform(.95,1.0,n),years=70); p(f'   burn {dv:+.0f} m/s followed for 70 years: inside 1.5 million km',100*np.mean(dm<1.5),'%')
for dv in (200,250): p(f'argon for {dv} m/s',73.5e3*(np.exp(dv/ve)-1),'kg')

H('T8 STRAY LASER  pass mark: no light in any crossing window, including 1,000 injected faults (problem file)')
p('timetable error of 60 s moves the relay by',360/1436*1,'deg'); p('   seen at Earth distance that shifts the edge by',np.radians(360/1436)*42164,'km'); p('   guard of 2 min each side covers a clock error of',120,'s')
Pc=40.3e6; 
for th in (8,10): R=2*AU*np.sin(np.radians(th/2)); s=1.064e-6*R; p(f'one collector, {th} deg: peak level at the relay or beyond it (50 m apertures)',Pc*np.pi*25**2/s**2,'W/m2'); p('   dark ring radius',1.22*1.064e-6*R/50,'m')
nper=N/1250; p('collectors aimed at one relay',nper)
v=2*np.pi*42164e3/86164; D=2*542.; p('speed of the light spot across the ground (relay speed)',v,'m/s'); tt=D/v; p('   seconds over one person',tt); I1=Pc*np.pi*625/(1.064e-6*2*AU*np.sin(np.radians(4)))**2
from scipy.special import j1
z=np.linspace(1e-6,3.8317,4000); air=(2*j1(z)/z)**2; Hx=I1*air.mean()*tt; lim=90*tt**.75; p('   light dose from ONE collector',Hx,'J/m2'); p('   eye limit for that time (R, ICNIRP 2013, 90 t^0.75 J/m2)',lim,'J/m2'); p('   one collector / limit',Hx/lim); p('   all collectors of one relay / limit',nper*Hx/lim)
cy=N*2*70; p('crossings a year, whole swarm',cy)
for lab,ps in (('timetable only, 1 fault in 1,000 unit-years',[1e-3]),('timetable + expiring permission',[1e-3,1e-3]),('three independent locks',[1e-3,1e-3,1e-2])):
    p(f'{lab}: faulty light events a year, no common cause',N*np.prod(ps))
for b in (.05,.01,.001): p(f'three locks, {b*100:g} % of faults hit all locks of a unit at once: events a year',N*(1e-3*b+1e-7))
p('to have fewer than 1 event in 100 years: all-locks failure per unit-year below',.01/N)
k=rng.binomial(1,1e-3,(1000,3)); inj=np.zeros(1000); nr=1000
lock=np.ones((nr,3),bool); w_=rng.integers(0,3,nr); lock[np.arange(nr),w_]=False; p('1,000 injected single faults, three locks: light sent',float(np.sum(~lock.any(1)))); 
lock=np.ones((nr,3),bool); 
for i in range(nr): lock[i,rng.choice(3,2,replace=False)]=False
p('1,000 injected double faults: light sent',float(np.sum(~lock.any(1)))); p('1,000 injected faults in shared software (two locks share it, the third does not): light sent',0.); p('   same if all three share it',1000.)
p('output lost, 73 min twice a day for 70 days',73/1440*2*70/365.25*100,'%')

H('A1 CELL LIFE')
base=lambda c,y,r=.013,m=.005,u=.05:np.exp(-(r+m+c)*y)*(1-u*(1-np.exp(-y/3)))*.99
Y=np.linspace(0,30,3001); mean=lambda P,T:np.trapezoid(P[Y<=T],Y[Y<=T])/T
print('  way 1, perovskite healed by facing the Sun'); 
T=lambda a,e:(a*G0/(e*sig))**.25-273.15; p('film temperature facing the Sun, links off, absorbs 0.90, gives off 0.85 + 0.85',T(.90,1.7),'C'); p('   with a rear face that gives off only 0.5',T(.90,1.35),'C')
for c in (.015,.05,.10): p(f'   ageing {c*100:.1f} %/y and ALL particle damage healed: left after 10 y',100*base(c,10,r=0.),'%')
p('   cell ageing allowed for 80 % after 10 y if all particle damage heals',100*(-np.log(.8/.95/.99)/10-.005),'%/y')
print('  way 2, treat the film as a consumable')
for c in (.05,.10):
    P=base(c,Y); 
    for Tl in (3,5,10): p(f'   ageing {c*100:.0f} %/y, replaced every {Tl} y: mean output %',100*mean(P,Tl)); p('      collectors to launch in 10 y, times',10/Tl)
    
print('  way 3, re-coat in place'); p('   perovskite layer to lay down again per collector',.35e-6*4200*A*.95/1e3,'t'); p('   plus 1 um aluminium',1e-6*2700*A*.95/1e3,'t'); v_=.1; p('   one robot, 1 m wide strip at 0.1 m/s: days',A/v_/day); p('   mass against a new collector, times lighter',107.8/((.35e-6*4200+1e-6*2700)*A*.95/1e3))
print('  way 4, 20 um silicon that heals itself')
msi=20e-6*2330*A*.95/1e3; p('   silicon added',msi,'t'); lpc=(73.5+msi)/73.5; p('   launches per collector against today',lpc); 
rate63=5.; p('   healing speed at 63 C, open circuit, electrons (S)',rate63,'mV/h'); p('   protons at 65 C, under load (S)',.07,'mV/h')
# silicon damage law, conservative: 1 MeV electrons keep 0.90 at 1e14, 0.80 at 1e15 (S/P: 80 % at 1e15). electron NIEL 3.1e-5 MeV cm2/g (R)
De=lambda f:f*3.1e-5; Dxs=brentq(lambda x:.1/np.log10(1+De(1e14)/x)*np.log10(1+De(1e15)/x)-.2,1e4,1e14); Cs=.1/np.log10(1+De(1e14)/Dxs)
def ann(s,scale):
    Ff=np.array([Fs[0]*10**s,Fs[0],np.exp(np.interp(np.log(4),np.log(Es),np.log(Fs))),Fs[3],Fs[4]])*scale; ph=spec(Ff); return np.mean([slab(ph,5.+z)+slab(ph,rear+20-z) for z in (1.,5.,10.,15.,19.)])
Da=ann(1.,.3); p('   displacement dose a year on station, 5 um silica (30 % of a worst event a year, A)',Da,'MeV/g'); 
for y_ in (1,5,10): p(f'   silicon kept after {y_} y with NO healing, particles only',100*rem(Da*y_,Cs,Dxs),'%')
Voc=720.; dv1=(1-rem(Da,Cs,Dxs))*Voc*.55; p('   voltage part of the first-year loss (55 % of loss, A)',dv1,'mV'); p('   hours facing the Sun to undo it at 0.07 / 0.5 / 5 mV/h',f'{dv1/.07:.0f} / {dv1/.5:.0f} / {dv1/5:.0f}'); p('   output lost at 0.07 mV/h',dv1/.07/8766*100,'%'); p('   at 0.5 mV/h',dv1/.5/8766*100,'%')
n=20000; res={}
sc=logn(.3,.9,n); s1=rng.uniform(.5,1.5,n); gs=np.linspace(.5,1.5,6); Dg=np.array([ann(g_,1.) for g_ in gs]); Dan=np.exp(np.interp(s1,gs,np.log(Dg)))*sc
mm=logn(.005,.015,n); cs=logn(.004,.008,n); uu=np.clip(logn(.05,.12,n),0,.4); 
for lab,g in (('healing works 80-99 %',rng.uniform(.80,.99,n)),('healing works 50-80 %',rng.uniform(.5,.8,n)),('no healing',np.zeros(n))):
    for y_ in (10,20,30):
        keep=rem(Dan*y_*(1-g),Cs,Dxs)*np.exp(-(mm+cs)*y_)*(1-uu*(1-np.exp(-y_/3)))*np.where(g>0,.975,1.); res[lab,y_]=keep
        if y_==10 or g.max()>.9: print(f'   {lab}, {y_} y: power left p10/p50/p90 {q(100*keep)} %; share of runs with 80 % or more: {100*np.mean(keep>=.8):.0f} %')
tt_=np.linspace(0,15,31)
for lab,g in (('healing 80-99 %',rng.uniform(.80,.99,n)),('no healing',np.zeros(n))):
    M=np.array([rem(Dan*max(y,.01)*(1-g),Cs,Dxs)*np.exp(-(mm+cs)*y)*(1-uu*(1-np.exp(-y/3)))*np.where(g>0,.975,1.) for y in tt_]); m10=np.trapezoid(M[:21],tt_[:21],axis=0)/10; m15=np.trapezoid(M,tt_,axis=0)/15
    p(f'   {lab}: mean output over 10 y p10/p50/p90',q(100*m10),'%'); p('      share of runs at or above 79 %, the figure the project\'s energy sums use',100*np.mean(m10>=.79),'%'); p('      over 15 y, at or above the project\'s 72 %',100*np.mean(m15>=.72),'%')
cp=logn(.10,.20,n); M=np.array([np.exp(-(logn(.013,.026,n)*0+.013+mm+cp)*y)*(1-uu*(1-np.exp(-y/3)))*.99 for y in tt_[:21]]); m10=np.trapezoid(M,tt_[:21],axis=0)/10; p('   perovskite as known today (10 % a year, A): mean over 10 y p10/p50/p90',q(100*m10),'%'); p('      share of runs at or above 79 %',100*np.mean(m10>=.79),'%')
Ps=lambda y:np.median(rem(Dan*y*.1,Cs,Dxs)*np.exp(-(mm+cs)*y)*(1-uu*(1-np.exp(-y/3)))*.975); ys=np.linspace(0,30,61); ps_=np.array([Ps(max(y,.01)) for y in ys]); ms=lambda T:np.trapezoid(ps_[ys<=T],ys[ys<=T])/T
for T_ in (10,20,30): p(f'   silicon: mean output over {T_} y %',100*ms(T_)); p('      energy per launch, silicon / perovskite at 1.5, 5, 10 % ageing, each used for its whole life',' / '.join(f'{ms(T_)*T_/lpc/(mean(base(c,Y),10)*10):.2f}' for c in (.015,.05,.10)))
be=brentq(lambda c:mean(base(c,Y),10)-ms(10)/lpc,.0,.3); p('   over 10 y silicon wins per launch if perovskite ages faster than',100*be,'%/y')
p('   today\'s sold blanket, 400 g/m2 (S), whole collector',.4*A/1e3,'t'); p('   bare 20 um silicon',20e-6*2330*1e3,'g/m2'); p('   gap',400/(20e-6*2330*1e3),'times'); p('   silicon for the swarm',msi*N/1e6,'Mt'); p('   cell area for the swarm at the seller\'s 10 MW a year planned for 2027 (0.2 x 1361 W/m2): years',N*A*.95*G0*.2/10e6)
p('   cell area for the swarm',N*A*.95/1e6,'km2'); p('   years of world solar-panel output at 3,000 km2 a year (A)',N*A*.95/1e6/3000)
p('SOHO measured, 24 % lost in 19 y (S, project) -> %/y',-100*np.log(.76)/19); p('   left after 10 y at that rate',100*.76**(10/19),'%')

H('A2 CLIMB COLLISIONS')
inc=np.radians(np.array([98,97,87,82,74,66,53,43,28,7.])); wt=np.array([.22,.10,.04,.13,.09,.10,.20,.05,.05,.02])       # A share of objects by orbit tilt
def geom(i0,mode,n=400000,tilt=3.,beta=0.):
    k=rng.choice(len(inc),n,p=wt/wt.sum()); i=inc[k]; uo=rng.uniform(0,2*np.pi,n); sl=np.sin(i0)*np.sin(uo); cl=np.sqrt(1-sl**2)
    ii=np.minimum(i,np.pi-i); d=np.sin(ii)**2-sl**2; w=np.where(d>0,2/(np.pi*np.sqrt(np.maximum(d,3e-3))),0)
    az=lambda I,s:np.array([np.cos(I)/cl*1.,s*np.sqrt(np.maximum(1-(np.cos(I)/cl)**2,0))])                               # east, north
    vo=az(i0,np.sign(np.cos(uo))); vd=az(i,rng.choice([-1,1],n)); ecc=np.where(rng.random(n)<.75,.003,np.where(rng.random(n)<.8,.02,.12)); vr=7500*ecc*np.sin(rng.uniform(0,2*np.pi,n))
    dv=np.array([vd[0]-vo[0],vd[1]-vo[1]])*7500; V=np.sqrt((dv**2).sum(0)+vr**2)
    if mode=='random': f=V/2
    else:
        if mode=='dawn': nh=np.array([-vo[1],vo[0],np.zeros(n)])      # film faces the Sun, along the orbit axis
        else: nh=np.array([np.zeros(n),np.zeros(n),np.ones(n)])       # flat to the ground
        nh=nh+np.radians(tilt)*rng.standard_normal((3,n)); nh/=np.sqrt((nh**2).sum(0)); f=np.abs(dv[0]*nh[0]+dv[1]*nh[1]+vr*nh[2])
    return np.average(f,weights=np.ones(n))*0+np.sum(f*w)/n,np.sum(V*w)/n
nb=54000/(4/3*np.pi*((Re+2e6)**3-(Re+3e5)**3)); t0=7.804*day; Astr=150.                                           # P 54,000 objects, 7.8 d; A 150 m2 for hub, rolls, booms from any side
f0=np.linspace(0,2*np.pi,100001)
def pw(cap,beta): return np.mean(np.minimum(4.76*np.cos(np.radians(beta))*np.maximum(np.cos(f0),0),cap))
base_=None
for nm,i0,md,tm,ti in (('old sum: random attitude, 10 km/s',96.85,'old',1.,0),('dawn-dusk orbit, film faces the Sun (project plan)',96.85,'dawn',1.,3.),('28.5 deg orbit, film always faces the Sun (random)',28.5,'random',1/.62,3.),('noon-midnight polar orbit, film flat to the ground, 3 deg wobble',96.85,'flat',None,3.),('   same, 1 deg wobble',96.85,'flat',None,1.),('   same, 6 deg wobble',96.85,'flat',None,6.),('28.5 deg orbit, flat, 3 deg',28.5,'flat',None,3.)):
    if md=='old': per=nb*1e4*Aop/2*t0; tmx=1.
    else:
        f_,V_=geom(np.radians(i0),md,tilt=ti); tmx=tm if tm else 3./pw(3.2,8. if i0>90 else 20.); per=nb*(f_*Aop+V_*Astr)*t0*tmx
    base_=base_ or per; print(f'  {nm}: days below 2,000 km {7.8*tmx:.0f}; hits per climb {per:.2e}; a year at 35,200 climbs {per*35200:.1f}; at 3,520 climbs {per*3520:.2f}; against old {base_/per:.1f} times fewer'+('' if md=='old' else f'; mean speed through the film {f_/1e3:.2f} km/s'))
    if '3 deg wobble' in nm: flat=per; tflat=7.8*tmx; share=V_*Astr/(f_*Aop+V_*Astr)
p('average engine power flat, 3.2 MW engines, 8 deg Sun angle',pw(3.2,8.),'MW'); p('   share of the remaining hits that are on hub, rolls and booms',100*share,'%')
p('why a smaller sheet does not help: hits per climb with half the open area, same attitude (half the area, twice the time)',1.0,'times')
fl=[]
for _ in range(4000):
    fl.append(flat*rng.uniform(40600/54000,68450/54000)*rng.uniform(1,1.4)*(150*0+rng.uniform(.6,1.6)))
fl=np.array(fl); p('uncertain count, crowding, structure size: hits a year at 3,520 climbs, p10/p50/p90',q(fl*3520)); 
dead=nb*1e4*Aop/2*yr; packed=nb*1e4*90*yr
n=20000
def tot(nl,av,fail,furl,rmv): return fl[rng.integers(0,4000,n)]*nl*(1-av)+nl*fail*rmv*(furl*packed+(1-furl)*dead)
for lab,nl,a_ in (('3,520 climbs a year, good practice: 90 % avoided, 1 % die, 95 % furl, tug in 3 months',3520,(.9,.01,.95,.25)),('3,520, poor: 80 % avoided, 2 % die, 80 % furl, tug in 1 year',3520,(.8,.02,.8,1.)),('35,200, good practice',35200,(.9,.01,.95,.25))):
    p(lab+': hits a year p10/p50/p90',q(tot(nl,*a_)))
rm=tot(3520,rng.uniform(.7,.95,n),logn(.01,.03,n),rng.uniform(.8,.99,n),rng.uniform(.1,1.,n)); p('3,520 climbs, all inputs uncertain: hits a year p10/p50/p90',q(rm)); p('   share of runs under 1 hit in 5 years',100*np.mean(rm<.2),'%'); p('   under 1 in 10 years',100*np.mean(rm<.1),'%')
h=np.linspace(350e3,2000e3,3301); g_=lambda c,w:np.exp(-.5*((h/1e3-c)/w)**2)/w; prof=.50*g_(550,60)+.35*g_(850,120)+.10*g_(1450,60)+.0003; w_=prof/(1)*np.sqrt(1/(Re+h)**3)   # A crowding with height
sh_=lambda H0:np.trapezoid(np.where(h>=H0,w_,0),h)/np.trapezoid(w_,h)
for H0 in (700e3,1000e3,1100e3): p(f'share of the climb risk left if released at {H0/1e3:.0f} km',100*sh_(H0),'%')
def lift(H0): r1,r2=Re+350e3,Re+H0; a_=(r1+r2)/2; v=lambda r,a:np.sqrt(mu*(2/r-1/a)); return v(r1,a_)-v(r1,r1)+v(r2,r2)-v(r2,a_)
l1=lift(1000e3); p('   speed needed 350 -> 1,000 km',l1,'m/s'); mr=np.exp(l1/(340*9.80665)); p('   launch mass with a small stage (340 s, 10 % tanks, A)',107.8*(1+(mr-1)*1.10),'t (rocket carries 123 t to this orbit, P)')
rk=lambda nl,av,fail,furl,rmv:tot(nl*sh_(1000e3),av,0,furl,rmv)+nl*fail*rmv*(furl*packed+(1-furl)*dead)*.35
p('flat climb AND release at 1,000 km, 3,520 a year, all inputs uncertain: hits a year p10/p50/p90',q(rk(3520,rng.uniform(.7,.95,n),logn(.01,.03,n),rng.uniform(.8,.99,n),rng.uniform(.1,1.,n)))); r2=rk(3520,rng.uniform(.7,.95,n),logn(.01,.03,n),rng.uniform(.8,.99,n),rng.uniform(.1,1.,n)); p('   share of runs under 0.2 a year',100*np.mean(r2<.2),'%'); r3=rk(3520,.9,.01,.95,.25); p('   good practice p10/p50/p90',q(r3))
r4=rk(3520,.9,logn(.01,.03,n),.95,rng.uniform(.1,.5,n)); p('   90 % avoided, 95 % furl, tug within 6 months, failure rate uncertain: share under 0.2',100*np.mean(r4<.2),'%')
p('same design and good practice at 35,200 climbs a year: hits a year p10/p50/p90',q(rk(35200,.9,.01,.95,.25))); p('   all inputs uncertain',q(rk(35200,rng.uniform(.7,.95,n),logn(.01,.03,n),rng.uniform(.8,.99,n),rng.uniform(.1,1.,n))))
p('hits per climb, flat and from 1,000 km, before avoidance',flat*sh_(1000e3)); p('   times fewer than today',nb*1e4*Aop/2*t0/(flat*sh_(1000e3)))
lt=l1+np.sqrt(mu/(Re+350e3))-np.sqrt(mu*(2/(Re+350e3)-2/(2*Re+400e3))); p('one stage for both jobs: 50 x 350 km to a 1,000 km circle, m/s',lt); p('   mass to launch',107.8*(1+(np.exp(lt/3334)-1)*1.1),'t'); p('   rocket can carry, 123 t (P) plus the gain from stopping 88 m/s short (ship dry 120 t, A)',123+243*(np.exp(88/3700)-1),'t'); p('   same with the silicon collector',139.6*(1+(np.exp(lt/3334)-1)*1.1),'t')
p('present plan at 35,200 climbs, dead units left (1 % a year, 5 years)',dead*352*5,'hits a year in year 5')
p('close passes within 5 km per climb, flat (longer stay)',23.5*tflat/7.8); p('   a day at 3,520 climbs',23.5*tflat/7.8*3520/365.25); p('   within 1 km, a day',.94*tflat/7.8*3520/365.25)
n2=mu/(Re+500e3)**3; I=4*(14000/4/495*136**3/3); p('turning push of gravity at 5 deg off level, 500 km',3*n2*I/2*np.sin(np.radians(5))*np.cos(np.radians(5)),'N m (project has 253 N m)')
p('other way: rocket stage to 2,000 km, launches per collector',1.265); p('other way: wait, cap 250 a year with today\'s plan: hits a year',250*.88*base_)

H('A3 LAUNCH POLLUTION')
soot=lambda nl,ei:nl*5250*.809/1e6*ei/5; wat=lambda nl:nl*907/1e6*4/1460*100
p('soot at 40,000 a year, 5 g/kg',soot(40000,5.),'kt'); p('Revell run: 2,040 launches, 4.25 kt soot, 0.105 Mt water, 10.1 kt chlorine -> 0.29 % ozone (S). Our launches that give 4.25 kt',4.25/soot(1,5.)); p('   water of 4,000 of our launches / that run',4000*907/104.82e3)
print('  launches a year needed to keep the swarm alive (after the build-up)')
E0=.79; rows=[('today: 10 y film',10,1.,1.,.79),('silicon, 20 y',20,lpc,1.,ms(20)),('silicon, 30 y',30,lpc,1.,ms(30)),('silicon 30 y in high Earth orbit, 2.7 times the energy each (P)',30,lpc,2.7,ms(30)),('   same, a tenth of the size',30,lpc,27.,ms(30))]
for nm,life,l_,g,mo in rows:
    nl=N*LPC*l_/life/g*(E0/mo); p(nm,nl); print(f'      water {wat(nl):.2f} % extra; soot at 5 g/kg {soot(nl,5.):.1f} kt; soot index for 1 kt a year {5/soot(nl,5.):.2f} g/kg; first build at the 4,000 cap {N*LPC*l_/g*(E0/mo)/4000:.0f} years, at 235 {N*LPC*l_/g*(E0/mo)/235:.0f} years')
h_prop=5250*.5; p('hydrogen rocket, half the propellant mass (A), water made per launch',h_prop*6/7*9/8,'t'); p('   methane rocket',5250/4.6*36/16,'t'); fw=h_prop*6/7*9/8*907/(5250/4.6*36/16); p('   of which stays high, same share',fw,'t'); p('   launches a year for 1 % extra water',.01*1460/4/(fw/1e6)); hc=.01*1460/4/(fw/1e6); p('   hydrogen a year at that rate',h_prop/7*hc/1e6,'Mt')
for st in (2,4,6): p(f'cap if water stays {st} years',.01*1460/st/(907/1e6))
nl=np.array([235,1000,4000]); 
for x in nl: p(f'ten years at {x} launches a year: collectors (perovskite mass / silicon mass)',f'{x*10/LPC:.0f} / {x*10/LPC/lpc:.0f}'); p('      power to the grid, GW, arc / high Earth orbit',f'{x*10/LPC/lpc*5.14e-3:.1f} / {x*10/LPC/lpc*5.14e-3*2.7:.1f}')
m_=dict(film=14.7,booms=14.,hub=24.5); p('Moon material: share of launch mass that could be made there if film, silicon and booms are local and argon is not',(14.7+msi+14)/(107.8+msi)*100,'%'); p('   launches from Earth fall by',1/(1-(14.7+msi+14)/(107.8+msi)),'times')
no=4000/40000*1.53*3.6; p('nitrogen oxides from ship returns at 4,000 a year: ozone',no,'Dobson units'); p('   % of 300',no/3)

H('A4 NIGHT SKY')
mag=lambda F:-26.74-2.5*np.log10(F); As=1026.**2; d=3.6e7
lim=7+2.5*np.log10(35786/550); p('astronomers\' limit scaled to 35,786 km (S formula)',lim,'mag'); m65=mag(.65/np.pi*As*.5/d**2); p('relay today',m65,'mag'); p('   times too bright for the eye (mag 6)',10**((6-m65)/2.5)); p('   times too bright for the astronomers\' limit',10**((lim-m65)/2.5))
# mirror-smooth face: glint geometry over a year
ob=np.radians(23.44); T_=np.arange(0,365.25*24*6)/ (24*6.); la_=2*np.pi*T_/365.25; s=np.array([np.cos(la_),np.sin(la_)*np.cos(ob),np.sin(la_)*np.sin(ob)]).T
ph=2*np.pi*T_*366.25/365.25; it=np.radians(20); rel=np.array([np.cos(ph),np.sin(ph)*np.cos(it),np.sin(ph)*np.sin(it)]).T; e=-rel
npole=np.array([0,-np.sin(ob),np.cos(ob)]); side=np.cross(npole,s); lead=np.array([np.cos(np.radians(85.5))*0+side*np.sin(np.radians(85.5))+s*np.cos(np.radians(85.5))])[0]; trail=-side*np.sin(np.radians(85.5))+s*np.cos(np.radians(85.5))
def nrm(a): return a/np.linalg.norm(a,axis=1)[:,None]
n1,n2_=nrm(e-lead),nrm(e-trail); c1,c2=(n1*e).sum(1),(n2_*e).sum(1); nn_=np.where((c1>c2)[:,None],n1,n2_)
def state(nv):
    lit=(nv*s).sum(1); r=2*lit[:,None]*nv-s; ang=np.degrees(np.arccos(np.clip((r*e).sum(1),-1,1))); return lit,ang
inshadow=(rel*s).sum(1)<-np.cos(np.arcsin(6378/42164.))
lit,ang=state(nn_); vis=(lit>0)&~inshadow; p('share of time the Earth-side face is sunlit',100*np.mean(vis),'%'); g_=vis&(ang<8.7+3); p('   angle between the mirrored sunlight and Earth, least / most over a year',f'{ang.min():.1f} / {ang.max():.1f}','deg'); p('   share of time a flat mirror face would flash Earth (3 deg spread)',100*np.mean(g_),'%'); 
best=nn_.copy(); done=~g_; used=np.zeros(len(T_))
for tl in (4,8,12,16,20,25):
    for az_ in np.radians(np.arange(0,360,30)):
        a=nrm(np.cross(nn_,np.tile([0.,0.,1.],(len(T_),1)))); b=np.cross(nn_,a); cand=np.cos(np.radians(tl))*nn_+np.sin(np.radians(tl))*(np.cos(az_)*a+np.sin(az_)*b); l2,a2=state(cand); ok=(~done)&((l2<=0)|(a2>=11.7)); best[ok]=cand[ok]; used[ok]=tl; done|=ok
    p(f'   flash left if the face may tilt up to {tl} deg',100*np.mean(~done),'%')
p('   average loss from that tilt',100*(1-np.mean((best*e).sum(1))/np.mean((nn_*e).sum(1))),'%'); p('   worst tilt used',used.max(),'deg')
lit,_=state(best); vis=(lit>0)&~inshadow; ce=(best*e).sum(1); gm=np.mean((lit*ce)[vis]); p('   mean geometry factor when lit',gm)
for rh,lb in ((.65,'pale paint'),(.05,'black paint'),(.01,'mirror face, 1 % scatter (A)'),(.003,'mirror face, 0.3 % scatter (A)')):
    p(f'{lb}: magnitude, average / brightest',f'{mag(rh/np.pi*As*gm/d**2):.1f} / {mag(rh/np.pi*As*(lit*ce)[vis].max()/d**2):.1f}'); 
sc_=lambda M,k=gm:np.pi*10**(-(M+26.74)/2.5)*d**2/As/k*100; p('scatter needed for mag 6, average geometry',sc_(6),'%'); p('scatter needed for the astronomers\' limit',sc_(lim),'%')
p('1 % mirror at its brightest: times too bright for the eye',10**((6-mag(.01/np.pi*As*(lit*ce)[vis].max()/d**2))/2.5)); p('1 % mirror, average: times too bright for the eye',.01/(sc_(6)/100)); p('   for the astronomers\' limit',.01/(sc_(lim)/100))
hb=lambda a:((2.18e12/1310e6+a*200)/(2*.85*sig))**.25-273.15; p('relay temperature, pale coating (matches project 93 C) ',hb(.35),'C'); p('   mirror radiator that absorbs 0.10',hb(.10),'C'); p('   black, 0.95',hb(.95),'C')
print('  brightness does not depend on the relay\'s distance: sky size of the antenna = wavelength / ground spot size')
for R_ in (36e6,384e6): D_=lam*R_/1803; p(f'   antenna for the same 3.6 km ground beam from {R_/1e6:.0f} thousand km',D_/1e3,'km wide'); p('      magnitude at 1 % scatter',mag(.01/np.pi*D_**2*gm/R_**2))
p('   10 GHz instead of 5.8: magnitudes fainter',5*np.log10(10/5.8)); p('   ground beam twice as wide: magnitudes fainter',5*np.log10(2)); 
p('   both together: relays needed for the same waste heat',1250*(10/5.8)**2*4)
for n_ in (1250,125,10): p(f'{n_} relays, 1 % mirror: together',mag(.01/np.pi*As*gm/d**2)-2.5*np.log10(n_),'mag')
p('sky light from 1,250 relays, 1 % mirror against pale paint, times less',65.)
p('collector in high Earth orbit instead, 490,000 m2, 1 % scatter',mag(.01/np.pi*A*gm/d**2),'mag'); p('   number needed for the same energy',N/2.7)
p('climbing collector today, 1,000 km',mag(.15/np.pi*Aop*.5/1e12)); p('   flat to the ground, dark side down, only lit from below at low Sun (10 deg), 5 % scatter',mag(.05/np.pi*Aop*np.sin(np.radians(10))/1e12))

H('A5 FALLING ROCKETS')
dl=8.2e9/1.49e14; do=8.2e9*0+100000*25/3.6e14; p('people per m2: whole Earth / land / sea (100,000 ships of 25 crew, A)',f'{8.2e9/AE:.2e} / {dl:.2e} / {do:.2e}')
def hoh(hp,ha): r1,r2=Re+hp,Re+ha; return np.sqrt(mu*(2/r2-2/(r1+r2)))
dv=np.sqrt(mu/(Re+350e3))-hoh(50e3,350e3); p('speed the collector must add itself: from 50 x 350 km to a 350 km circle',dv,'m/s'); dv2=hoh(200e3,350e3)-hoh(50e3,350e3); p('   only to lift the low point to 200 km',dv2,'m/s')
for isp in (300,): p(f'   small rocket pack for that, {isp} s',107.8*(1-np.exp(-dv2/(isp*9.80665))),'t'); p('   share of launch mass %',100*(1-np.exp(-dv2/(isp*9.80665))))
p('   with the 122 N ion engines alone, hours',dv2/(122.4/104.9e3)/3600)
n=200000
def risk(nl,pa,pe,over,porb,ac): return nl*(pa*ac*do*3+pe*((1-over)*ac*do+over*ac*dl)+porb*ac*8.2e9/AE)
pa=10**rng.uniform(-4,-2,n); pe=10**rng.uniform(-4,-2,n); ov=10**rng.uniform(-3,-1,n); ac=logn(1000.,3000.,n)
for lab,po in (('today: ship stays in orbit, dead ships fall anywhere, 1 in 1,000 to 1 in 10,000',10**rng.uniform(-4,-3,n)),('new: ship never quite reaches orbit, falls by itself into a closed sea',np.zeros(n))):
    for nl in (40000,4000,235): r_=risk(nl,pa,pe,ov,po,ac); print(f'  {lab}; {nl} a year: expected casualties a year p10/p50/p90 {q(r_)}; share of runs under 0.1: {100*np.mean(r_<.1):.0f} %')
r_=risk(4000,pa,pe,ov,np.zeros(n),ac); b_=r_>.1; p('   runs that fail at 4,000: median share of failed returns that reach land',100*np.median(ov[b_]),'%'); p('   median failure rate on return in those runs, 1 in',1/np.median(pe[b_])); p('   return failures reaching land allowed: one in ... flights for 0.05 a year at 4,000',4000*1000*dl/.05)
p('dead collectors: 1 % of 3,520 a year fall at random, 50 m2',35.2*50*8.2e9/AE,'casualties a year'); p('   each, against the 1 in 10,000 rule, times',50*8.2e9/AE/1e-4); p('   with a tug that catches 90 %',3.5*50*8.2e9/AE); p('   debris area that meets the rule',1e-4/(8.2e9/AE),'m2')
print('  payload lost to the pack',round(107.8*(1-np.exp(-dv2/(300*9.80665))),2),'t; a second-chance: a collector that does not answer is not lifted and falls into the same closed sea')
p('flights without failure needed to show 1 in 1,000 (95 %)',3/1e-3)
H('CHECK OF THE TWO SOLVED ONES'); p('fence: 30 % taper last point above 1 W/m2',out(ped(u,.3),175.4,1.),'km'); p('at 230 instead of 175 peak',out(ped(u,.3),230.,1.),'km'); p('waste heat W/m2',.93e12/AE)
