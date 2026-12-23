"""OLD: sums of the dropped collector of 245 m (Rev D). Kept so that weight.py and heat2.py still give their published numbers. The plan of today (205 m) is in mission_calc.py.
Sums for chapters 1 to 3. SI inside. Run it to see the numbers."""
import json,math,bisect
import numpy as np
from scipy.linalg import eigh
from scipy.optimize import brentq
C=json.load(open('./calc.json')); PATH=json.load(open('./path.json'))['s']
g0=9.80665; pi=math.pi; GM=3.986004418e14; Re=6378137.; R={}
M=C['mass']; RES=1.2
def rho(h):
    tab=[(0,1.225),(5,.7364),(10,.4135),(15,.1948),(20,.0889),(30,.01841),(40,.003996),(50,.001027),(60,3.097e-4),(70,8.283e-5),(80,1.846e-5),(90,3.416e-6),(100,5.604e-7),(110,9.708e-8),(120,2.222e-8),(150,2.076e-9),(200,2.541e-10)]
    for (a,x),(b,y) in zip(tab,tab[1:]):
        if h<=b: return x*(y/x)**((max(h,a)-a)/(b-a))
    return 0
def pres(h):   # Pa, standard atmosphere values at the nodes
    tab=[(0,101325),(5,54020),(10,26436),(15,12045),(20,5475),(25,2511),(30,1172),(40,277.5),(50,75.9),(60,20.3),(80,.89),(110,.0071)]
    for (a,x),(b,y) in zip(tab,tab[1:]):
        if h<=b: return x*(y/x)**((h-a)/(b-a))
    return 0
ts=[r[0] for r in PATH]
def at(t):
    i=min(len(PATH)-2,max(0,bisect.bisect(ts,t)-1)); a,b=PATH[i],PATH[i+1]; u=(t-a[0])/(b[0]-a[0]); return [x+(y-x)*u for x,y in zip(a,b)]
def air(t): _,h,v,_g=at(t); return math.sqrt(max(0,v*v-.383**2))*1e3   # speed against the air, first guess
T=[i*.5 for i in range(0,1021)]
q=[(t,.5*rho(at(t)[1])*air(t)**2) for t in T]; R['maxq']=max(q,key=lambda x:x[1])
fm=[(t,at(t)[1],.5*rho(at(t)[1])*air(t)**3) for t in T if t>60]
for lim in(1009,1135): R[f'fm{lim}']=next(x for x in fm if x[1]>70 and x[2]<lim)
dp=[(t,(pres(at(t-1)[1])-pres(at(t+1)[1]))/2) for t in T if 1<t<200]; R['dpmax']=max(dp,key=lambda x:x[1])
# ---------- centre of weight of one folded collector. z above its release ring, r out from the axis. t, with 20% reserve
def coll(res=RES,argon=C['argon']):
    m=M; sp=(m['film']+m['tiles']+m['harness'])
    L=[('Film, small lasers, wiring on 4 spools',sp,1.225),('4 booms with drums',m['booms'],1.0),('Core and rings',m['core'],2.1),('88 engines with power units',m['engines'],3.0),('Cooling panels',m['radiators'],3.0),('Laser frame and fibres',m['frame']+m['fibres'],4.45),('Control',m['control'],3.75),('2 empty argon balls',m['tanks'],2.24)]
    L=[(n,a*res,z) for n,a,z in L]+[('Argon',argon,2.24)]; W=sum(a for _,a,_ in L); return L,W,sum(a*z for _,a,z in L)/W
R['cg1']=coll(); Wc,zc=R['cg1'][1:]
dry1=coll(argon=0); R['cg1_dry']=dry1[1:]
# kick stage: the same stage for one and two collectors (one empty weight)
vk=370*g0; dS=C['s2'][1]
def stg(pay,d=dS): return (pay+d*math.exp(C['dn']/vk))*math.exp(C['up']/vk)
R['p2']=stg(2*C['wet']+.8); R['p1']=stg(C['wet']+.4); R['fuel1']=R['p1']-dS-C['wet']-.4; R['fuel2']=R['p2']-dS-2*C['wet']-.8
R['growth']=(stg(C['wet']+.4+.001*(1+C['argon']/C['dryM']))-R['p1'])/.001   # t of package for each t of collector
HS=3.2; ZS=1.75
def pack(n):
    f=R['fuel1'] if n==1 else R['fuel2']; it=[(dS+f,ZS)]+[(Wc+.4,HS+4.9*i+zc) for i in range(n)]; W=sum(a for a,_ in it); return W,sum(a*z for a,z in it)/W
R['pack1'],R['pack2']=pack(1),pack(2)
# ---------- sway: beam with bending and shear, fixed at the rocket
E,G=68.9e9,26e9
def sect(z,n,t,kstage=1.,skE=1.):
    """EI, GA at height z (m) in the package. t = smeared wall of the core, m. Shells: EI = E pi r^3 t; GA = G pi r t"""
    if z<HS:
        r,tt=(2.0,.005); return E*pi*r**3*tt*kstage,G*pi*r*tt*kstage
    u=(z-HS)%4.9
    if u<.5: r=2.2-.7*u/.5; return E*pi*r**3*t,G*pi*r*t
    if u<4.0: return E*pi*1.5**3*t,G*pi*1.5*t
    return 60e9*pi*2.17**3*.003*skE,20e9*pi*2.17*.003*skE
def sway(n,t=.004,kl=1.2e9,kstage=1.,rigidtop=True,Dm=None,rt=0,skE=1.):
    """n collectors; kl = a quarter of the stiffness of the whole ring, N/m: 24 hooks of 200 kN/mm give 1.2e9; None = no give"""
    L=HS+4.9*n; N=int(L*20); h=L/N; nd=N+1; joints=[int(round((HS+4.9*i)/h)) for i in range(n)]
    nj=len(joints); dof=2*nd+nj; K=np.zeros((dof,dof)); Ms=np.zeros((dof,dof)); extra={j:2*nd+i for i,j in enumerate(joints)}
    for e in range(N):
        EI,GA=sect((e+.5)*h,n,t,kstage,skE)
        if Dm and (e+.5)*h>HS and .5<=((e+.5)*h-HS)%4.9<4.0: EI*=(Dm/3)**3; GA*=Dm/3
        ph=12*EI/(GA*h*h); k=EI/((1+ph)*h**3)*np.array([[12,6*h,-12,6*h],[6*h,(4+ph)*h*h,-6*h,(2-ph)*h*h],[-12,-6*h,12,-6*h],[6*h,(2-ph)*h*h,-6*h,(4+ph)*h*h]])
        d=[2*e,extra.get(e,2*e+1),2*e+2,2*e+3]   # above a joint the slope is a separate number
        K[np.ix_(d,d)]+=k
    for j,x in extra.items():
        kt=2*kl*2.2**2 if kl else 1e14
        for a,b,s in((2*j+1,2*j+1,1),(x,x,1),(2*j+1,x,-1),(x,2*j+1,-1)): K[a,b]+=s*kt
    def lump(m,z,I=0):
        i=min(N,int(round(z/h))); Ms[2*i,2*i]+=m; Ms[2*i+1,2*i+1]+=I
    f=R['fuel1'] if n==1 else R['fuel2']
    for i in range(12): z=.7+2.0*(i+.5)/12; lump((dS+f)*1e3/12,z,(dS+f)*1e3/12*1.2)
    for c in range(n):
        b=HS+4.9*c; lump(400,b)
        spread={'Film, small lasers, wiring on 4 spools':(.55,1.9,2.39),'4 booms with drums':(.62,1.38,2.56),'Core and rings':(.5,4,1.5),'88 engines with power units':(2,4,2.67),'Cooling panels':(2,4,2),'Laser frame and fibres':(4.05,4.85,1.2),'Control':(3.6,3.9,1),'2 empty argon balls':(1.42,3.06,.7),'Argon':(1.42,3.06,0)}
        for nme,m,_ in coll()[0]:
            a,bb,r=spread[nme]; k_=2 if 'rgon' in nme else 8
            for i in range(k_):
                z=a+(bb-a)*(i/(k_-1) if k_==2 else (i+.5)/k_); lump(m*1e3/k_,b+z,m*1e3/k_*r*r/2)
    for i in range(dof): Ms[i,i]+=1e-3
    fr=[i for i in range(dof) if i not in(0,1)]; A,B=K[np.ix_(fr,fr)],Ms[np.ix_(fr,fr)]; w,v=eigh(A,B,subset_by_index=[0,2]); hz=np.sqrt(w)/2/pi
    F=np.zeros(dof); F[:2*nd:2]=np.diag(Ms)[:2*nd:2]*g0; u=np.linalg.solve(A,F[fr]); U=np.zeros(dof); U[fr]=u; V=np.zeros(dof); V[fr]=v[:,0]
    return hz,[i*h for i in range(nd)],U[:2*nd:2],V[:2*nd:2]/V[2*nd-2]
R['sway']={}
for n in(1,2):
    for nm,a in dict(best=dict(t=.0055,kl=None,kstage=3.),middle=dict(),low=dict(t=.0032,kl=4e8,kstage=.6)).items():
        hz,z,U,V=sway(n,**a); R['sway'][f'{n}{nm}']=(float(hz[0]),float(hz[1]),float(U[-1]*1e3))
def need(n,f,**k): return brentq(lambda t: sway(n,t=t,**k)[0][0]-f,.001,.4)
# ---------- ring and latch loads. moment at the ring under n collectors
def ring(n,ax,lat):
    W=n*(Wc+.4)*1e3; zz=zc+4.9*(n-1)/2; Mb=W*g0*lat*zz; Nn=W*g0*ax; F=Mb/(4*2.2*math.cos(pi/4)); return Mb,Nn,F-Nn/4   # tension in the worst latch, latches on the diagonals
def hook(n,ax,lat,nh=24):   # pull on the worst of nh hooks spread evenly on 4 400, N
    Mb,Nn,_=ring(n,ax,lat); return 2*Mb/(nh*2.2)-Nn/nh
def wall(n,ax,lat):   # N/mm, foot of the lowest core (z=0.5)
    W=n*(Wc+.4)*1e3; zz=zc-.5+4.9*(n-1)/2; return W*g0*ax/(pi*3)/1e3,4*W*g0*lat*zz/(pi*9)/1e3
R['argon_boil']=(2*pi*(1.545)**2*.025*205/.025, 2*pi*(1.545)**2*.025*205/.025/161e3*86400)
# the trip after release, same sum as launchsim/trip.js: push along the path until the free flight just reaches 1.5 million km, then drift. Earth's pull only
def trip():
    MU=398600.4418; r=6371.+2000; th=vr=0.; vt=math.sqrt(MU/r); m=19420.; t=0.; F=15.09; md=F/(2500*g0); on=True; o=[(0.,2000.,0.)]; inf={}
    def f(r,vr,vt,a): v=math.hypot(vr,vt); return (vr,vt/r,vt*vt/r-MU/r/r+a*vr/v,-vr*vt/r+a*vt/v)
    while r<1.5e6+6371*0 and t<200*86400 and (on or vr>0):
        if on:
            e=(vr*vr+vt*vt)/2-MU/r
            if e>=0: hit=True
            else: A=-MU/2/e; ec=math.sqrt(max(0,1+2*e*(r*vt)**2/MU/MU)); hit=A*(1+ec)>=1.506e6
            if hit: on=False; inf=dict(off=t/86400,offh=r-6371,argon=(19420-m)/1e3)
        dt=min(7200,2*pi*math.sqrt(r**3/MU)/48); a=F/m/1e3 if on else 0
        k1=f(r,vr,vt,a); k2=f(r+k1[0]*dt/2,vr+k1[2]*dt/2,vt+k1[3]*dt/2,a); k3=f(r+k2[0]*dt/2,vr+k2[2]*dt/2,vt+k2[3]*dt/2,a); k4=f(r+k3[0]*dt,vr+k3[2]*dt,vt+k3[3]*dt,a)
        d=[(k1[q]+2*k2[q]+2*k3[q]+k4[q])*dt/6 for q in range(4)]; r+=d[0]; th+=d[1]; vr+=d[2]; vt+=d[3]; t+=dt
        if on: m-=md*dt
        o.append((t/86400,r-6371,th))
    inf.update(days=t/86400,turns=th/2/pi,vend=math.hypot(vr,vt)); return o,inf
SP,R['trip']=trip(); R['belt']=next(x[0] for x in SP if x[1]>20000); R['geo']=next(x[0] for x in SP if x[1]>35786)
CH_=[('Sunlight on the film',1.,'C'),('Part of the film with cells',.95*59625/60025,'A'),('Solar cells',.20,'A'),('Power electronics',.90,'A'),('Small lasers',.60,'A'),('Glass fibres',.97,'A'),('19 lasers in the frame',.85,'A'),('Lands on the relay',.78,'C'),('Laser light to electricity',.50,'A'),('Electricity to microwaves',.60,'A'),('Way down to the ground',.82,'A'),('Ground station to grid',.74,'A')]
if __name__=='__main__':
    for k,v in R.items(): print(k,v)
    for n in(1,2):
        for a in((6,.5),(3.5,2),(0,2),(-1,2),(6.4,2)): print(n,a,'ring MNm %.2f N %.2f latch kN %.0f'%tuple(x/s for x,s in zip(ring(n,*a),(1e6,1e6,1e3))),'wall',[round(x) for x in wall(n,*a)],'x1.4',round(1.4*sum(wall(n,*a))))
    print('two, wall mm to Hz', [(t,round(float(sway(2,t=t/1e3)[0][0]),2),round(float(sway(2,t=t/1e3,kl=1e9,kstage=3)[0][0]),2)) for t in(4,8,12,20,40)])
    print('kl none', [sway(n,kl=None)[0][0] for n in(1,2)],'rigid stage',[sway(n,kstage=100)[0][0] for n in(1,2)])
    print('core D 4.4 t8', sway(2,t=.008,Dm=4.4,kl=None,kstage=3,skE=3)[0][0]); print(SP[-1])
    p=81.7
    for n,e,k in CH_: p*=e; print(n,e,round(p,2))
