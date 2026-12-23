"""One of a kind department. Part A: parking place rebuilt from scratch. Part B: first calculations that try to kill each idea.
Run: python3 unique_calc.py            Nothing here is copied from novelty_calc.py. 'ASSUMED' marks unsourced inputs."""
import math, json, sys
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import brentq, fsolve
GMS=1.32712440018e20; GME=3.986004418e14+4.9048695e12; AU=1.495978707e11; C=299792458.; G0=1361.; YR=365.25*86400
D2R=math.pi/180
n0=math.sqrt((GMS+GME)/AU**3)
BASE=dict(sigma=75000/490000,af=.95,eta=.09,rho=.15,shine=0.,tilt=45.,beam=1.,delta=0.,full=False)

def light(r,th,p):
    """Light and beam accelerations (outward, ahead) in m/s2. Written with vectors, no small-angle steps.
    th = angle of the collector ahead of Earth (th>0). x axis = outward, y axis = ahead."""
    q=dict(BASE,**p); a=q['tilt']*D2R; ca,sa=math.cos(a),math.sin(a)
    s=np.array([1.,0.])                      # sunlight travels outward
    m=np.array([ca,-sa])                     # rear normal: outward and towards Earth
    P=G0*(AU/r)**2/C*ca/q['sigma']           # momentum of the sunlight caught, per kg of collector
    A=P*q['af']; AL=P*(1. if q['full'] else q['af'])
    rs=q['rho']*q['shine']; rd=q['rho']-rs; eb=q['eta']*q['beam']
    F=AL*s                                   # all caught light stops here first (absorbed, or about to be reflected)
    F=F+AL*rs*(2*ca*m-s)                     # mirror part leaves in direction s-2(s.m)m, recoil is the opposite
    F=F+AL*rd*(2/3)*m                        # matte part leaves around the front normal -m, mean cosine 2/3
    F=F+A*(1-q['rho']-eb)*(2/3)*q['delta']*m # heat glow, only if front and rear glow differently
    dx=AU*math.cos(th)-r; dy=-AU*math.sin(th); d=math.hypot(dx,dy)  # vector to Earth
    B=-A*eb*np.array([dx,dy])/d              # beam recoil: straight away from Earth
    return F,B
def net(r,th,p={}):
    """Net acceleration of a collector standing still in the frame that turns with Earth: (outward, ahead)."""
    F,B=light(r,th,p)
    dx=AU*math.cos(th)-r; dy=-AU*math.sin(th); d3=math.hypot(dx,dy)**3
    ax=n0**2*r-GMS/r**2+GME*(dx/d3-math.cos(th)/AU**2)+F[0]+B[0]
    ay=               GME*(dy/d3+math.sin(th)/AU**2)+F[1]+B[1]
    return ax,ay
def rbal(th,p={}): return brentq(lambda x:net(AU*(1+x),th,p)[0],-.02,.004,xtol=1e-14)*AU+AU
def along(th,p={}): return net(rbal(th,p),th,p)[1]
def balances(p={},lo=2.,hi=100.,step=.25):
    g=np.arange(lo,hi,step); f=[along(x*D2R,p) for x in g]
    return [(brentq(lambda t:along(t*D2R,p),g[i],g[i+1]),f[i]<f[i+1]) for i in range(len(g)-1) if f[i]*f[i+1]<0]
def exists(p): 
    b=balances(p,2,60,1.); return b[0][0] if b else None
def rhs(t,y,p,age=None):
    r,th,vr,w=y; q=dict(p)
    if age: q['beam']=p.get('beam',1.)*age(t/YR)
    ax,ay=net(r,th,q)
    return [vr,w,ax+2*r*n0*w+r*w*w,(ay-2*vr*(n0+w))/r]
def fly(th0,years,p={},age=None,r0=None,ev=None):
    y0=[r0 or rbal(th0*D2R,p),th0*D2R,0,0]
    return solve_ivp(rhs,(0,years*YR),y0,args=(p,age),method='DOP853',rtol=1e-10,atol=[1e1,1e-11,1e-9,1e-17],dense_output=True,events=ev)
def ageing(t): return float(np.interp(t,[0,5,10,15],[.99,.78,.64,.52]))/.99   # project's median curve, relative to new

def web(r,th,vr,w,k=1.,sh=0.,rho=.15,al=45*D2R,sig=75000/490000,D=0.):
    """The scalar form given to the web page. Same physics, typed out separately."""
    d=math.sqrt(AU*AU+r*r-2*AU*r*math.cos(th)); P=G0/C*(AU/r)**2*math.cos(al)/sig*.95; rs=rho*sh; rd=rho-rs; b=.09*k
    B=P*b; Lo=P*(1+rs*math.cos(2*al)+2/3*rd*math.cos(al)+2/3*(1-rho-b)*D*math.cos(al)); La=-P*math.sin(al)*(2*rs*math.cos(al)+2/3*rd+2/3*(1-rho-b)*D)
    ao=n0**2*r-GMS/r**2+GME*((AU*math.cos(th)-r)/d**3-math.cos(th)/AU**2)+Lo+B*(r-AU*math.cos(th))/d
    aa=GME*math.sin(th)*(1/AU**2-AU/d**3)+La+B*AU*math.sin(th)/d
    return ao,aa,ao+2*r*n0*w+r*w*w,(aa-2*vr*(n0+w))/r
def parking():
    out={}
    print('=== A. Parking place, rebuilt in the turning frame')
    F,B=light(AU,12.5*D2R,{}); print(f'at 1 au: sunlight outward {F[0]:.3e}, sunlight sideways {F[1]:.3e}, beam recoil {np.hypot(*B):.3e} m/s2; Sun gravity {GMS/AU**2:.3e}; optical power {np.hypot(*B)*75000*C/1e6:.1f} MW')
    bs=balances(); 
    for a,s in bs: print(f'balance at {a:.2f} deg, {"slow swing, does not run away" if s else "unstable"}; orbit radius {(rbal(a*D2R)-AU)/1e6:.0f} thousand km from 1 au')
    th=bs[0][0]*D2R; r=rbal(th); out['balance']=bs; out['r']=r
    # linear stability from numerical derivatives of the full equations, no hand algebra
    y0=np.array([r,th,0,0]); J=np.zeros((4,4)); h=[1e4,1e-7,1e-3,1e-12]
    for i in range(4):
        d=np.zeros(4); d[i]=h[i]; J[:,i]=(np.array(rhs(0,y0+d,{}))-np.array(rhs(0,y0-d,{})))/(2*h[i])
    ev=np.linalg.eigvals(J)
    for e in ev:
        if e.imag>0: print(f'  eigenvalue: period {2*math.pi/e.imag/YR:.3f} years, e-folding time {1/e.real/YR:+.0f} years')
    out['ev']=[(2*math.pi/e.imag/YR,1/e.real/YR) for e in ev if e.imag>0]
    th=bs[1][0]*D2R; y0=np.array([rbal(th),th,0,0])
    for i in range(4):
        d=np.zeros(4); d[i]=h[i]; J[:,i]=(np.array(rhs(0,y0+d,{}))-np.array(rhs(0,y0-d,{})))/(2*h[i])
    print('  outer balance growth time',round(1/max(np.linalg.eigvals(J).real)/YR,1),'years')
    print('released at rest (new film, no thrusters): angle after 1, 3, 5, 10, 15 years')
    for a in (6,8,10,11.5,12.5,13.5,15,20):
        s=fly(a,15); print(f'  {a:5.1f}:',[round(float(s.sol(t*YR)[1]/D2R),2) for t in (1,3,5,10,15)],f'range {s.y[1].min()/D2R:.1f} to {s.y[1].max()/D2R:.1f}')
    print('same, beam ages on the project curve:')
    for a in (8,10,12.5):
        s=fly(a,15,{},ageing); print(f'  {a:5.1f}:',[round(float(s.sol(t*YR)[1]/D2R),2) for t in (1,3,5,10,15)])
    print('beam switched off at 12.5 deg:'); s=fly(bs[0][0],15,{'beam':0.},r0=r); print('       ',[round(float(s.sol(t*YR)[1]/D2R),2) for t in (.0833,.25,.5,1,3,5)])
    s=fly(bs[0][0],1,{'beam':0.},r0=r); print('        off for 30 days: moved',round(float((s.sol(30*86400)[1]/D2R-bs[0][0])),4),'deg')
    print('sideways net push, and thruster need to stand still (m/s a year):')
    for a in (4,6,8,10,12,12.5,14,16,20,30): f=along(a*D2R); print(f'  {a:5.1f} deg {f:+.3e} m/s2 = {abs(f)*YR:.1f}')
    print('limits:')
    lb=brentq(lambda x:1. if exists({'beam':x}) else -1.,.7,1.,xtol=1e-4); print(f'  beam must stay above {lb*100:.1f}% of new = {40.3*lb:.1f} MW; reached after {brentq(lambda t:ageing(t)-lb,0,10):.1f} years on the median curve')
    ls=brentq(lambda x:-1. if exists({'shine':x}) else 1.,0,.5,xtol=1e-4); print(f'  mirror share of the reflected light must stay below {ls*100:.1f}%')
    for b in (.95,.9): print(f'    with beam at {b*100:.0f}%: {brentq(lambda x:-1. if exists(dict(shine=x,beam=b)) else 1.,0,.5,xtol=1e-4)*100:.1f}%')
    lr=brentq(lambda x:-1. if exists({'rho':x}) else 1.,.15,.25,xtol=1e-4); print(f'  total matte reflection must stay below {lr*100:.1f}% (project assumes 15%)')
    print('  balance by mirror share 0,5,10,15%:',[exists({'shine':s}) for s in (0,.05,.1,.15)])
    print('  balance by reflectivity 13,14,15,16,17,18%:',[exists({'rho':s}) for s in (.13,.14,.15,.16,.17,.18)])
    print('  balance by tilt 43,44,45,46,47,48:',[exists({'tilt':s}) for s in (43,44,45,46,47,48)])
    print('  if the 5% of the film without cells also catches light:',exists({'full':True}),' beam limit',round(brentq(lambda x:1. if exists({'beam':x,'full':True}) else -1.,.7,1.05,xtol=1e-4),3))
    print('  tilt that brings the balance back to 12.5 deg as the beam ages:')
    for b in (.9,.8,.65,.53):
        t=brentq(lambda t:along(bs[0][0]*D2R,{'beam':b,'tilt':t}),1,60); print(f'    beam {b*100:.0f}%: tilt {t:.1f} deg, beam leaves {90-t+bs[0][0]/2:.0f} deg off the rear normal')
    rng=np.random.default_rng(1); N=3000; ok=[]
    for _ in range(N):
        e=exists(dict(rho=rng.normal(.15,.02),shine=rng.uniform(0,.30),beam=rng.normal(1,.05),sigma=75000/490000*rng.normal(1,.05),tilt=rng.normal(45,1)))
        ok.append(e if e else np.nan)
    ok=np.array(ok); print(f'  ASSUMED build spread (reflectivity 15+-2 points, mirror share 0-30%, beam and mass +-5%, tilt +-1 deg): a balance exists in {np.isfinite(ok).mean()*100:.0f}% of {N} new films; middle 80% sit at {np.nanpercentile(ok,10):.1f} to {np.nanpercentile(ok,90):.1f} deg')
    pr=G0/C*math.cos(math.pi/4)*.95/BASE['sigma']*n0*AU/C; print(f'  ignored: Poynting-Robertson drag {pr:.1e} m/s2, moves the balance by about {pr/((along(12.6*D2R)-along(12.4*D2R))/(.2)):.2f} deg')
    # second route: plain inertial integration with Earth on its real oval orbit
    e=.0167
    def kep(M):
        E=M
        for _ in range(8): E=E-(E-e*math.sin(E)-M)/(1-e*math.cos(E))
        return E
    def earth(t):
        E=kep(n0*t); x=AU*(math.cos(E)-e); y=AU*math.sqrt(1-e*e)*math.sin(E); return np.array([x,y])
    def ine(t,y):
        R=y[:2]; r=np.hypot(*R); E=earth(t); re=np.hypot(*E); d=E-R; dd=np.hypot(*d); u=R/r; v=np.array([-u[1],u[0]])
        F,_=light(r,0.2,{}); B=np.hypot(*_)
        a=-GMS*R/r**3+GME*(d/dd**3-E/re**3)+F[0]*u+F[1]*v-B*d/dd; return [y[2],y[3],a[0],a[1]]
    def ang(y,t): E=earth(t); return ((math.atan2(y[1],y[0])-math.atan2(E[1],E[0])+math.pi)%(2*math.pi)-math.pi)/D2R
    th=bs[0][0]*D2R; h_=1.; E0=earth(0); V0=(earth(h_)-earth(-h_))/(2*h_); k=r/AU; c,s_=math.cos(th),math.sin(th); Rm=np.array([[c,-s_],[s_,c]])
    # same oval, turned by the balance angle: perihelion turned too. Light forces scale the same way as gravity, so this is the matching start
    s=solve_ivp(ine,(0,15*YR),np.concatenate([Rm@E0*k,Rm@V0*k]),method='DOP853',rtol=1e-10,atol=1e-3,dense_output=True)
    a=[ang(s.sol(t*YR),t*YR) for t in np.linspace(0,15,600)]; print(f'  second route, separate code, oval Earth orbit, 15 years, no thrust: angle stays between {min(a):.2f} and {max(a):.2f} deg, mean {np.mean(a):.2f}')
    worst=max(abs(x-y) for a in range(4,95,3) for sh in (0,.1,.3) for k in (.6,1.) for x,y in zip(web(AU*.9988,a*D2R,0,0,k,sh)[:2],net(AU*.9988,a*D2R,{'beam':k,'shine':sh})))
    print(f'  scalar form for the web page against the vector form: largest difference {worst:.1e} m/s2')
    print('test values (at rest; radius = 1 au exactly, then radius that cancels the outward push):')
    tv=[]
    for a in (4,6,8,10,bs[0][0],14,16,20,30,45,60,bs[1][0],90):
        x,y=net(AU,a*D2R); rb=rbal(a*D2R); tv.append(dict(theta_deg=round(a,3),net_along_track_m_s2=float(f'{y:.5g}'),net_radial_m_s2=float(f'{x:.5g}'),radius_where_radial_is_zero_au=round(rb/AU,8),net_along_track_at_that_radius_m_s2=float(f'{along(a*D2R):.5g}') if abs(along(a*D2R))>1e-13 else 0.)); print(' ',tv[-1])
    out['tv']=tv
    print('  mirror share against the lowest beam that still has a balance, and the age when that comes:')
    for sh in (0,.05,.10,.15):
        l=brentq(lambda x:1. if exists({'beam':x,'shine':sh}) else -1.,.7,1.,xtol=1e-4); print(f'    share {sh*100:.0f}%: beam limit {l*100:.1f}%, age {brentq(lambda t:ageing(t)-l,0,10):.1f} years')
    print('  thruster total to stand still for 10 and 15 years while the beam ages (m/s):')
    for a in (8,10,12.5,15,20):
        q=[sum(abs(along(a*D2R,{'beam':ageing(t)}))*YR*.25 for t in np.arange(.125,Y,.25)) for Y in (10,15)]; print(f'    {a} deg: {q[0]:.0f}, {q[1]:.0f}')
    # simple slow equation for a web page: th'' = -3 f(th)/a
    s=fly(8,15); b=np.hypot(*light(AU,.2,{})[1]); T=-light(AU,.2,{})[0][1]; gp=GME/AU**2
    fs=lambda t:b*math.cos(t/2)-T-gp*(math.cos(t/2)/(4*math.sin(t/2)**2)-math.sin(t))
    z=solve_ivp(lambda t,y:[y[1],-3*fs(y[0])/AU],(0,15*YR),[8*D2R,0],rtol=1e-9,atol=1e-14,dense_output=True)
    print(f'  slow equation: b={b:.4e} T={T:.4e} g_p={gp:.4e}; root {brentq(fs,.1,.4)/D2R:.2f} deg; from 8 deg after 5,10,15 y:',[round(float(z.sol(t*YR)[0]/D2R),2) for t in (5,10,15)],'full equations:',[round(float(s.sol(t*YR)[1]/D2R),2) for t in (5,10,15)])
    return out

def dead(years=120,verbose=True):
    print('\n=== B1. What does a dead collector do? Beam off, nobody steers, start from its working place at 9 deg')
    out={}
    def go(name,p,th0,fr=None):
        r0=rbal(th0*D2R); q=dict(p,beam=0.)
        def f(t,y):
            r,th,vr,w=y
            if fr is None: ax,ay=net(r,th,q)
            else:
                dx=AU*math.cos(th)-r; dy=-AU*math.sin(th); d3=math.hypot(dx,dy)**3
                ax=n0**2*r-GMS/r**2+GME*(dx/d3-math.cos(th)/AU**2)+fr*(AU/r)**2; ay=GME*(dy/d3+math.sin(th)/AU**2)
            return [vr,w,ax+2*r*n0*w+r*w*w,(ay-2*vr*(n0+w))/r]
        near=lambda t,y: math.hypot(AU*math.cos(y[1])-y[0],AU*math.sin(y[1]))-1.5e9; near.terminal=True   # 1.5 million km, Earth's sphere of influence is 0.9
        s=solve_ivp(f,(0,years*YR),[r0,th0*D2R,0,0],method='DOP853',rtol=1e-9,atol=[1e2,1e-10,1e-8,1e-16],events=near,max_step=40*86400)
        a=s.y[1]/D2R; t=s.t/YR; d=np.hypot(AU*np.cos(s.y[1])-s.y[0],AU*np.sin(s.y[1]))/1e9
        w=a%360; w=np.minimum(w,360-w); k=t>1; first=t[k][np.argmax(w[k]<5)] if (w[k]<5).any() else None
        out[name]=(a[-1],t[-1],d.min(),first)
        at=lambda T: f'{float(np.interp(T,t,a)):.0f}' if T<=t[-1] else 'end'
        print(f'  {name:46s} angle after 1,2,5,10,20,50 y: {[at(T) for T in (1,2,5,10,20,50)]}; back within 5 deg of Earth: {"no, in "+str(years)+" years" if first is None else f"year {first:.0f}"}; closest {d.min():.1f} million km')
    P=G0/C/BASE['sigma']
    for th0 in (9,):
        go('keeps its 45 deg tilt',{},th0); go('turns face-on to the Sun',{'tilt':1e-6},th0); go('turns edge-on (no light push)',{'sigma':1e9},th0)
        go('tumbles (average light push straight outward)',{},th0,P*(.5+.15*2/3/3))
        go('tilt flipped the other way',{'tilt':-45.},th0)
    r0=rbal(9*D2R); print(f'  steady sideways light push {-light(AU,.2,{})[0][1]:.2e} m/s2 = {-light(AU,.2,{})[0][1]*YR:.0f} m/s a year without fuel; simple time to go round: {math.sqrt(2*(2*math.pi-.3)*AU/(3*1.409e-6))/YR:.0f} years')
    print('  spread: start 8 to 10 deg, tilt 45 +- 10 deg, year of return within 5 deg of Earth:')
    for th0 in (8,10):
        for tl in (35,55): go(f'   start {th0}, tilt {tl}',{'tilt':tl},th0)
    return out
def star():
    print('\n=== B2. Arc One seen from another star')
    N=110088; A=490000.; Rs=6.957e8; Ls=3.828e26
    print(f'  covers {N*A/(4*math.pi*AU**2):.1e} of the sky around the Sun; if a tenth of it crossed the Sun at once: dip {.1*N*A/(math.pi*Rs**2):.1e}; all of it: {N*A/(math.pi*Rs**2):.1e}; best space telescope dips about 1e-5 (recalled)')
    lam,D=1.064e-6,70.; Om=(lam/D)**2; I=.30*40.3e6/Om; Isun=Ls/(4*math.pi)
    print(f'  laser light that misses the relay: 30% of 40.3 MW from one collector, patch 70 m, beam {lam/D:.1e} rad: {I:.1e} W per steradian against the Sun {Isun:.1e}: {I/Isun*100:.2f}% of sunlight, all colours')
    x=6.626e-34*C/(lam*1.381e-23*5772); B=2*6.626e-34*C**2/lam**5/(math.exp(x)-1)*math.pi/(5.670374e-8*5772**4)*1e-9
    print(f'  in a 1 nm slice at 1064 nm the Sun has {B:.1e} of its light, so one beam is {I/Isun/B:.1f} x the Sun there')
    sweep=lam/D/(2*math.pi/YR); print(f'  the beam direction turns once a year, so a flash lasts {sweep:.2f} s'); half=42164e3/(23.5e9)
    n=N*(lam/D)/(2*half); print(f'  relays spread the beams {half/D2R:.2f} deg above and below the plane; a star inside that strip gets about {n:.1f} flashes a year; share of all stars inside: {math.sin(half)*100:.2f}%')
    prf=454e6/.74/.84; f=5.8e9; lm=C/f; G=4*math.pi*1026.**2*math.pi/4/lm**2
    tot=prf*1250; print(f'  radio: each relay sends about {prf/1e6:.0f} MW at 5.8 GHz (from 454 MW, 74% ground share and 84% main beam), {tot/1e9:.0f} GW in all; main beams hit Earth')
    for iso in (0,-10,-20): 
        e=tot*10**(iso/10); print(f'    if stray level is {iso} dBi: {e:.1e} W equivalent, seen by a 1e13 W at 50 pc search out to {50*math.sqrt(e/1e13)*3.2616:.0f} light years')
    e=.16*prf*0+454e6; print('    a random stray level near 0 dBi is ASSUMED; a clean round dish at the edge of the Earth disc would give',f'{G*8/math.pi/(math.pi*1026*.15/lm)**3:.1e} x isotropic')
def silence():
    print('\n=== B3. One-day silence test: the parking place as a film gauge')
    T=-light(AU,.2,{})[0][1]; day=86400.
    print(f'  beam off for one day: film slides {.5*T*day**2/1e3:.1f} km along the line to Earth; 1 point of matte reflection changes the push by {T/15:.2e} m/s2 = {.5*T/15*day**2:.0f} m a day; 1 point of mirror reflection by {light(AU,.2,{"rho":.01,"shine":1.})[0][1]:.2e}')
    rng=np.random.default_rng(3); t=np.linspace(0,day,25); X=np.vstack([np.ones_like(t),t,t**2/2]).T
    for sg in (1,10,100):
        est=[np.linalg.lstsq(X/[1,1e4,1e9],3+.01*t+.5*T*t**2+rng.normal(0,sg,25),rcond=None)[0][2]/1e9 for _ in range(4000)]
        e=np.std(est); print(f'    range error {sg:3d} m, one reading an hour: push known to {e:.1e} m/s2 = {e/(T/15):.2f} points of reflection')
    for dt in (.05,.2,1.):
        F=lambda tl:light(AU,.2,{'tilt':tl})[0]; a0,a1=F(45),F(45+dt); los=np.array([-math.sin(.1),-math.cos(.1)]); print(f'    tilt wrong by {dt} deg: false reading {abs((a1-a0)@los)/(T/15):.2f} points')
    print(f'    while the beam is on, 1% doubt in beam power hides {.01*1.793e-6/(T/15):.2f} points; cost of one silent day a year {100/365.25:.2f}% of the energy')
def glass():
    print('\n=== B4. Black glass test')
    def fr(n,a): 
        a*=D2R; b=math.asin(math.sin(a)/n); rs=((math.cos(a)-n*math.cos(b))/(math.cos(a)+n*math.cos(b)))**2; rp=((math.cos(b)-n*math.cos(a))/(math.cos(b)+n*math.cos(a)))**2; return rs,rp,(rs+rp)/2
    s,p,g=fr(1.52,45); print(f'  window glass, back painted black, 45 deg: mirror reflection {g*100:.2f}% (one polarisation {s*100:.1f}%, other {p*100:.2f}%)')
    for sh,l in ((.17,'limit, new film'),(.10,'project pass mark'),(.061,'limit at 90% beam'),(.05,'5% share')): print(f'    {l}: {sh*15:.2f}% of the light = {sh*.15/g:.2f} of the black glass')
    a=2.; d=.1275*math.sin(a*D2R)**2*math.cos(45*D2R)/.0255; print(f'    matte haze under a lamp of 2 deg half-width: {d*100:.1f}% of the limit signal')
    rng=np.random.default_rng(5); 
    for tr in (.05,.10,.14,.17,.20,.25,.30):
        m=tr*.15/g*rng.normal(1,.15,20000)*1; print(f'    true mirror share {tr*100:.0f}%: phone with 15% error says "fail" in {np.mean(m>.17*.15/g)*100:.0f}% of single tries, {np.mean(np.mean(tr*.15/g*rng.normal(1,.15,(20000,9)),axis=1)>.17*.15/g)*100:.0f}% with nine tries')
    print('    if the light is one polarisation only, the glass gives',f'{s/g:.1f} or {p/g:.2f} x the value: use a plain bulb, not a phone screen')
def ledger():
    print('\n=== B5. Prediction ledger: how many forecasts before skill shows?')
    rng=np.random.default_rng(7)
    for noise,l in ((.10,'good forecaster (off by about 10 points)'),(.20,'fair (20 points)')):
        for N in (10,20,40,80,160):
            w=0
            R=4000; p=rng.beta(1.2,1.2,(R,N)); q=np.clip(p+rng.normal(0,noise,(R,N)),.02,.98); o=rng.random((R,N))<p
            d=(.5-o)**2-(q-o)**2; z=d.mean(1)/(d.std(1,ddof=1)/math.sqrt(N)); print(f'    {l}, {N} forecasts: beats "always 50%" clearly in {np.mean(z>1.7)*100:.0f}% of runs')
    from math import comb
def answer():
    print('\n=== B6. Pay for the answer: what paying only for a pass does')
    from math import erf
    Phi=lambda z:.5*(1+erf(z/math.sqrt(2)))
    for true in (.19,.20,.21):
        p=Phi((.17-true)/.02); print(f'    film really at {true*100:.0f}% mirror share, limit 17%, measuring error 2 points: false pass {p*100:.0f}% in one try, {(1-(1-p)**3)*100:.0f}% best of three, {(1-(1-p)**5)*100:.0f}% best of five')
    print('    cost: five desk and lab tests at EUR 500 to 6,000 =',5*500,'to',5*6000,'euro; expected repeat cost of a false pass at the next step (large ground test, millions): 1 million x 0.29 =',290000)
def stop():
    print('\n=== B7. Who may stop the beams? 100 members in 5 regions (all chances ASSUMED)')
    n=100; p=.01; q=1-(1-p)**n; print(f'    any one member, each with a 1% chance a year: world-wide stop in {q*100:.0f}% of years')
    print(f'    any two within the same week, acting alone: {(1-(1-(1-(1-p/52)**n-n*(p/52)*(1-p/52)**(n-1)))**52)*100:.1f}% of years')
    b=.05; print(f'    but friends act together. If each region has a 5% yearly chance of a joint walk-out: any two members {(1-(1-b)**5)*100:.0f}% of years; two regions in the same month {(1-(1-(1-(1-b/12)**5-5*(b/12)*(1-b/12)**4))**12)*100:.2f}%')
    for c in (.95,.8,.6):
        f=lambda k:sum(math.comb(5,i)*c**i*(1-c)**(5-i) for i in range(k,6)); print(f'    a real emergency, each region answers in ten minutes with chance {c}: one of five {f(1)*100:.2f}%, two of five {f(2)*100:.2f}%, three of five {f(3)*100:.1f}%')
    print(f'    a full stop takes away 566 GW at once; 2025 world average about 3,600 GW, so {566/3600*100:.0f}%')
def survey():
    print('\n=== B8. Ask the 1979 questions again')
    print(f'    1979: 227 answers from about 3,000 = {227/3000*100:.1f}%; error on a 50% answer +-{1.96*math.sqrt(.25/227)*100:.1f} points')
    n=(1.96+.8416)**2*(.45*.55+.55*.45)/.1**2; print(f'    to see a 10 point gap between two versions (45 v 55%), 80% chance: {math.ceil(n)} per version, {3*math.ceil(n)} for three; invitations at 7.5%: {3*math.ceil(n)/.075:.0f}, at 20%: {3*math.ceil(n)/.2:.0f}')
    n2=(1.96+.8416)**2*(.425*.575*2)/.15**2; print(f'    two versions, 15 point gap: {math.ceil(n2)} each')
    for r in (1.5,2,3): print(f'    if supporters answer {r} x as often, a true 30% looks like {.3*r/(.3*r+.7)*100:.0f}%')
def rejects():
    print('\n=== C. Quick kills')
    F=25.2e6/490000; hr=F*100/8766; print(f'  dust counter: {hr:.2f} hits per 100 m2 tile an hour; one broken string of 7,463 is a step of {1/7463:.1e}; a hole that breaks nothing changes one cell by about 1e-4 and the tile by {1e-4/7463:.0e}')
    m=4/3*math.pi*(12.5e-6)**3*2500; Q=.7*m**1.02*20**3.48; Cp=100*3.2*8.854e-12/12.5e-6; print(f'    charge pulse from a 25 um grain at 20 km/s (formula recalled): {Q:.1e} C on {Cp:.1e} F = {Q/Cp*1e3:.1f} mV on a 120 V tile')
    print(f'  early solar storm view from 10 deg behind Earth: {10/13.2:.2f} days of early sight; from L5 at 60 deg {60/13.2:.1f} days')
    print(f'  fuel-free parking by spilling beam sideways at 8 deg: needs {5.41e-7/1.793e-6*100:.0f}% of the beam to save {17.1:.0f} m/s a year = {17.1/1332*100:.1f}% of the propellant')
    print(f'  shade for Earth: swarm area {110088*.49:.0f} km2, but at 8 to 10 deg none of it is in front of the Sun; at L1 it would dim sunlight by {110088*490000/(math.pi*6.371e6**2)*100:.3f}%')
    e=454e6*8766*.9*.79/1e6; print(f'  host-town dividend: one station {e/1e3:.0f} GWh a year, US${e*95/1e6:.0f} million at US$95; 1% for 20,000 people = US${e*95*.01/20000:.0f} each a year')
    print(f'  pooled student satellite: 40 m film test at a few hundred million euro / 100 universities = EUR {300e6/100/1e6:.0f} million each')
    print(f'  crowd money: 1 million people x EUR 10 = 0.01 billion against the US$20 to 89 billion of the gated plan')
if __name__=='__main__':
    parking(); dead(); star(); silence(); glass(); ledger(); answer(); stop(); survey(); rejects()
