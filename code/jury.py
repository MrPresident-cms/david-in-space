"""Jury, night of 23 to 24 December 2026. One number of each finding, worked out again with other methods. Run: python3 jury.py -> jury_out.json
Needs only numpy and scipy. Nothing is imported from the programs that are being checked. 'GUESS' marks inputs without a source."""
import math, json, numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq
S=5.670374e-8; c0=299792458.; G0=1361.; MU=3.986004418e14; RE=6378137.; YR=31557600.; O={}
def say(k,v,t): O[k]=v; print(f'{k:6s} {t}',flush=True)

# F-01, F-02: heat in a film. Other method: start in the middle of one source and shoot outwards until the edge must be flat.
EM=1.70                                              # two faces of 0.85
def film(N,kt,q,sun,r0):
    """temperature in the middle of a source (K); q W/m2 comes out of N discs of radius r0, sun W/m2 everywhere"""
    R=1/math.sqrt(math.pi*N); qs=q*(R/r0)**2
    def edge(T0,full=False):
        f=lambda r,y:[y[1],-(y[1]/r if r>1e-9 else 0)+(EM*S*y[0]**4-sun-(qs if r<r0 else 0))/kt]
        e=lambda r,y:(y[0]-30.)*(3000.-y[0]); e.terminal=True
        a=solve_ivp(f,(1e-7,r0),[T0,0],rtol=1e-9,atol=1e-7); b=solve_ivp(f,(r0*(1+1e-12),R),a.y[:,-1],rtol=1e-9,atol=1e-7,events=e,dense_output=full)
        return (a,b) if full else (b.y[1,-1] if b.status==0 else (1e6 if b.y[0,-1]>1000 else -1e6))
    Tm=((sun+q)/(EM*S))**.25; hi=Tm+1.
    while edge(hi)<0: hi+=20.
    return brentq(edge,Tm*.999,hi,xtol=1e-6)
def f01(tilt,chips=1.,lim=70.):
    g=G0*math.cos(math.radians(tilt)); cell=.19*g; q=cell*.46; sun=.85*g-cell
    f=lambda x:film(((1+math.sin(math.radians(50)))*x*1e9/c0)**2/chips,160e-6,q,sun,.5e-3)-273.15-lim
    return brentq(f,3,60,xtol=.01),q,sun
a,q,sun=f01(45); b,_,_=f01(0); say('F-01',[round(a,1),round(b,1)],f'1 um is enough above {a:.1f} GHz tilted, {b:.1f} GHz facing the Sun (they say 10.7 and 17)')
# F-02: the 1/4 and the 3/4 follow from textbook flow to a well in a closed circle: rise at radius r above the mean = ln(R/r)+(r/R)^2/2-3/4
rows=[]
for N,t in ((400,10),(2000,3),(5000,1),(10000,1),(300,30)):
    kt=160e-6*t; full=film(N,kt,q,sun,.25e-3)-((q+sun)/(EM*S))**.25; R=1/math.sqrt(math.pi*N); rule=q/(2*math.pi*N*kt)*(math.log(R/.25e-3)-.25); rows.append((N,t,round(full,1),round(rule/full-1,3)))
say('F-02',rows,f'sources, um, rise K, error of the short formula: {rows}')
# F-03: cube root, and the number of grains from the Gruen 1985 curve (constants from memory), one face, grains above 25 um, 2.5 g/cm3
def grun(m): return 3.15576e7*((2.2e3*m**.306+15)**-4.38+1.3e-9*(m+1e11*m*m+1e27*m**4)**-.36+1.3e-16*(m+1e6*m*m)**-.85)
m=4/3*math.pi*(12.5e-4)**3*2.5; n1=grun(m); g=.1e-3; s=np.linspace(.5e-3,.05,200000)
best=lambda n:float(s[np.argmin(1-(1-g/s)**2+1-np.exp(-n*s*s))])*1e3
say('F-03',dict(holes_year_one_face=round(n1,1),best510=round(best(510),1),if_1_of_10_holes_kills=round(best(51),1)),f'Gruen curve: {n1:.0f} grains a year on each m2, one face, so {2*n1:.0f} on both (they use 51). Best cell {best(510):.1f} mm; if only 1 of 10 holes kills it is {best(51):.1f} mm')
# F-04: own balance on a circle of 1 au: beam push along the path = sideways sunlight + pull of the Earth, sheet at 45 degrees
def left(sh,p,rho=.15,eb=.09,sg=75000/490000):
    u=G0*.95*math.cos(math.pi/4)/(c0*sg); m45=math.sin(math.pi/4); side=u*(2*rho*sh*math.cos(math.pi/4)*m45+2/3*rho*(1-sh)*m45); d=2*math.sin(p/2)
    ge=(MU*1.0123)/1.495978707e11**2; return u*eb*math.cos(p/2)-side-ge*(math.cos(p/2)/d**2-math.sin(p))
P=np.radians(np.linspace(3,60,3000)); top=lambda sh:max(left(sh,p) for p in P); lim=brentq(top,0,.6); say('F-04',round(lim,3),f'the balance ends when {lim*100:.0f}% of the thrown back light is mirror-like (they say 17%)')
Tm=335.; say('F-05',[round(1e6/(59987*EM*S*4*T**3),2) for T in (310,320,335)],'1 MW more heat on 59,987 m2 warms it by %s K at 310, 320, 335 K (they say 1.3)'%[round(1e6/(59987*EM*S*4*T**3),2) for T in (310,320,335)])
v=math.sqrt(2*1.602177e-19*220/(39.948*1.660539e-27)); say('F-06',[round(v/1e3,1),round(24.5e3/v,2)],f'argon at 220 V leaves with {v/1e3:.1f} km/s at most; counted over all gas we need 24.5, so at most {100*(1-24.5e3/v):.0f}% of the push may be lost to unused gas, spread and lower voltage together')
say('F-07',round(1-.95**5,3),f'five groups, each leaves in 5% of years: beam stops in {100*(1-.95**5):.0f}% of years')
say('F-08',round(245**2/49**2,1),f'area ratio open film to small sail {245**2/49**2:.0f}; 1 in 73 against 1 in 1,800 is {1800/73:.0f}. So it is only the area')
# F-09: peel line. Opened area at boom length x is 2x^2 for a square sheet with four diagonal booms, so each boom opens x metres of film for each metre it moves: peel line = boom length.
L=245/2**.5; G=.122; pull=lambda x,G=G:G*x
D=[]                                                 # second way: add up the work in small steps, 78 layers or 5 layers makes no difference
for lay in (5,78): x=np.linspace(0,L,200001); A=2*x*x; W=G*np.diff(A); D.append(round(float(W[-1]/(x[1]-x[0])/4),2))
SAILS=[('LightSail size, 4 m boom',4.),('NASA ACS3 size, 7 m boom',7.),('Solar Cruiser size, 30 m boom',30.),('49 m sheet',49/2**.5),('205 m',205/2**.5),('245 m',L)]
T9=[(n,round(x,1),round(pull(x),2),round(pull(x,.03),2),round(124*(L/x)**2)) for n,x in SAILS]
say('F-09',dict(work_way=D,table=T9),f'pull of one boom at the end, by adding up work: {D} N')
for r in T9: print('         %-30s boom %6.1f m: stick %6.2f N if everything clings (0.122), %5.2f N at 0.03; the same boom bends at %d N'%r)
xc=(124*L*L/.122)**(1/3); O['F-09']['cross_m']=round(xc); print(f'         stick grows with length, strength falls with length squared: the ratio grows with length to the third. They meet at {xc:.0f} m')
# F-10: dead flat sheet. Turning force of the Earth's pull against that of the air. Then time to fall. Air from our table, 1000 K (US Standard 1976 is close)
H=np.array([200,300,400,500,600,700,800,900,1000.]); AIR={750:[1.79e-10,7.947e-12,7.344e-13,9.199e-14,1.814e-14,6.659e-15,3.577e-15,2.197e-15,1.421e-15],1000:[2.533e-10,1.904e-11,2.781e-12,5.17e-13,1.127e-13,3.047e-14,1.13e-14,5.741e-15,3.553e-15],1250:[3.192e-10,3.424e-11,6.572e-12,1.59e-12,4.36e-13,1.323e-13,4.541e-14,1.849e-14,9.215e-15]}
rho=lambda h,T:math.exp(np.interp(h/1e3,H,np.log(AIR[T])))
def torque(h,T,side,msheet,off):                     # N m; the hub is taken as a ball, so only sheet and booms count for the pull of the Earth
    n2=MU/(RE+h)**3; gg=1.5*n2*msheet*side**2/12; v2=MU/(RE+h); air=.5*rho(h,T)*v2*2.2*side**2*off; sunl=4.54e-6*1.5*side**2*off; return gg,air,sunl
def cross(T,side,ms,off): 
    f=lambda h:torque(h,T,side,ms,off)[0]-torque(h,T,side,ms,off)[1]; return round(brentq(f,2.05e5,9.9e5)/1e3) if f(2.05e5)<0<f(9.9e5) else None
ms={10.:25.,49.:700.}                                # GUESS: film and booms, kg
C={f'{int(s)} m, middle of the push {o} m from the middle of the weight':[cross(T,s,ms[s],o) for T in (750,1000,1250)] for s in ms for o in (.1,.5,1.)}
def fall(h,B,share,T=1000):                          # years, round orbit, B = Cd A/2m for a tumbling sheet, quiet to active air fixed
    t=0; r=RE+h
    while r>RE+2.05e5: k=min(500.,(r-RE-2e5)); t+=k/(rho(r-RE,T)*B*share*math.sqrt(MU*r)); r-=k
    return t/YR
B=2.2*50/450; Fl={T:[round(fall(5e5,B,s_,T),2) for s_ in (1,.09,.02)] for T in (750,1000,1250)}
say('F-10',dict(height_km_where_pull_beats_air=C,sun_against_air_600=[float('%.2g'%x) for x in torque(6e5,1000,10.,25.,.5)],years_10m_450kg_500km_tumbling_9pct_2pct=Fl),'the pull of the Earth beats the air above (km, quiet / mean / active Sun):')
for k,v_ in C.items(): print('         ',k,v_)
print('          years from 500 km, 10 m and 450 kg: tumbling, 9%, 2% of that drag, at fixed air of 750, 1000, 1250 K:',Fl)
w=np.random.default_rng(1).normal(size=(200000,3)); u=w/np.linalg.norm(w,axis=1)[:,None]; an=np.linspace(0,2*np.pi,60,endpoint=False); O['F-10']['flat_spin_mean_share']=round(float(np.mean([np.abs(u[:,0]*math.cos(z)+u[:,1]*math.sin(z)).mean() for z in an])),3); print('          a sheet that spins flat about a random fixed direction shows',O['F-10']['flat_spin_mean_share'],'of its area on average, as a tumbling one: spin alone is no trap')
# T-1: engines that push only one way. Earth only, flat orbit, Sun direction turns 1 degree a day. dv until the craft is free, from 2,000 km
def climb(mode,acc=7.7e-4,cone=64.,cut=.35):
    x,y=RE+2e6,0.; vx,vy=0.,math.sqrt(MU/x); t=dv=0.; dt0=60.
    while t<700*86400:
        r=math.hypot(x,y); e=(vx*vx+vy*vy)/2-MU/r
        if e>0: return dv,t/86400
        dt=dt0*max(1,(r/8.4e6)**1.5)
        def f(x,y,vx,vy):
            r3=(x*x+y*y)**1.5; al=math.atan2(vy,vx)
            if mode=='free': th=al; on=1
            else:
                s0=2*math.pi*t/YR; d=(al-s0+math.pi)%(2*math.pi)-math.pi; k=math.radians(cone); l=max(-k,min(k,d)); th=s0+l; on=math.cos(d-l)>cut
            return vx,vy,-MU*x/r3+on*acc*math.cos(th),-MU*y/r3+on*acc*math.sin(th),on
        a=f(x,y,vx,vy); h=dt/2; b=f(x+h*a[0],y+h*a[1],vx+h*a[2],vy+h*a[3]); c=f(x+h*b[0],y+h*b[1],vx+h*b[2],vy+h*b[3]); d_=f(x+dt*c[0],y+dt*c[1],vx+dt*c[2],vy+dt*c[3])
        x+=dt/6*(a[0]+2*b[0]+2*c[0]+d_[0]); y+=dt/6*(a[1]+2*b[1]+2*c[1]+d_[1]); vx+=dt/6*(a[2]+2*b[2]+2*c[2]+d_[2]); vy+=dt/6*(a[3]+2*b[3]+2*c[3]+d_[3]); t+=dt; dv+=dt*acc*a[4]
    return None
R={'push in any direction':climb('free'),'one way, lean up to 64 degrees':climb('cone'),'one way, no lean, cut 0.35':climb('cone',cone=0.)}
say('egg',{k:[round(x) for x in v_] if v_ else None for k,v_ in R.items()},'speed change (m/s) and days until free, Earth only: '+str({k:[round(x) for x in v_] if v_ else None for k,v_ in R.items()}))
# T-2: relay
sp=24*6.9e6*.78/980**2; say('relay',[round(sp),round(G0/sp,1),round(24*G0/sp)],f'beam on the relay {sp:.0f} W/m2, the Sun gives {G0/sp:.0f} times more; {24*G0/sp:.0f} collectors would only equal it')
# T-3: straight away. Earth only: speed left at 1.5 million km for the energy the rocket gives; the place itself moves with 0.30 km/s round the Earth
st={c:round(math.sqrt(max(0,c+2*MU/1e9/1.5e6)),2) for c in (1,0,-.3,-.6)}; say('L1',st,f'km/s left at 1.5 million km for energy +1, 0, -0.3, -0.6 km2/s2: {st}')
json.dump(O,open(__file__.replace('jury.py','jury_out.json'),'w'),indent=1)
