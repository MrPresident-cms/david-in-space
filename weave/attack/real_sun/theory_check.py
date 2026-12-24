# checks: turning identity, quadratic form (exact limits), relativity times, secular formulas by hand, element-error inequality, blackout bound
import numpy as np, sympy as sp, math
rng=np.random.default_rng(1)
AU=1.495978707e8;GM=1.32712440018e11;c=299792.458;YR=31557600.;D=np.pi/180;p=.565*AU
z=np.array([0,0,1.])
def orb(i,b,e,w):
    n=np.array([np.sin(i)*np.cos(b),np.sin(i)*np.sin(b),np.cos(i)]);N=np.array([-np.sin(b),np.cos(b),0]);return n,e*(np.cos(w)*N+np.sin(w)*np.cross(n,N))
def G(o1,o2): # signed gap p(1/r1-1/r2) at d=n1 x n2
    d=np.cross(o1[0],o2[0]);d/=np.linalg.norm(d);return (o1[1]-o2[1])@d
# 1 identity: e=F sin i, common turn w -> gap times cos w
m=0
for _ in range(20000):
    i1,i2=rng.uniform(0.01,1.55,2);b1,b2=rng.uniform(0,6.283,2);w=rng.uniform(-3,3);F=.3
    m=max(m,abs(G(orb(i1,b1,F*np.sin(i1),w),orb(i2,b2,F*np.sin(i2),w))-np.cos(w)*G(orb(i1,b1,F*np.sin(i1),0),orb(i2,b2,F*np.sin(i2),0))))
print('1. identity gap(w)=cos(w) gap(0), largest error',m)
# symbolic
s=sp.symbols('a1 a2 b1 b2 c1 c2 F W',real=True);a1,a2,b1,b2,c1,c2,F,W=s
n1=sp.Matrix([a1,b1,c1]);n2=sp.Matrix([a2,b2,c2]);Z=sp.Matrix([0,0,1]);E=lambda n:F*(sp.cos(W)*Z.cross(n)+sp.sin(W)*(Z*n.dot(n)-n*n.dot(Z)))
ex=(E(n1)-E(n2)).dot(n1.cross(n2))-sp.cos(W)*F*(Z.cross(n1)-Z.cross(n2)).dot(n1.cross(n2))
ex=sp.expand(ex);r=sp.reduced(ex,[a1**2+b1**2+c1**2-1,a2**2+b2**2+c2**2-1],a1,b1,c1,a2,b2,c2)[1];print('   symbolic remainder',sp.simplify(r))
# 2 common turn, rule e(i): limit 2 arctan sqrt(min(x/y,y/x)), x=e'/e, y=cot i
def rA(i):return .18*np.sin(i/2)/np.sin(42*D)
def lim(e,I,n=4000):
    i=np.linspace(1e-3,I,n);h=1e-6;x=(e(i+h)-e(i-h))/(2*h)/e(i);y=1/np.tan(i);r=np.minimum(x/y,y/x);k=np.argmin(r);return 2*np.arctan(np.sqrt(r[k])),i[k]
L,ii=lim(rA,84*D);print('2. arrangement A: common turn allowed',L/D,'deg at tilt',ii/D)
for f in (.98,1.02):
    w=L*f;best=-9
    for _ in range(4000):
        chi=rng.uniform(0,6.283);t=1e-4;i1=84*D-t;di=t*np.cos(chi);db=t*np.sin(chi)/np.sin(i1);best=max(best,G(orb(i1,0,rA(i1),w),orb(i1+di,db,rA(i1+di),w))/t)
    print('   turn %.2f of the limit: largest signed gap/angle of near neighbours %.2e (must stay below 0)'%(f,best))
# 3 relativity: same clock time, different laps
kap=3*GM**1.5/(c*c*p**2.5)*YR
d=6*np.pi*GM/(c*c*p);print('3. turn per lap %.4e rad = %.5f arcsec; rates %.4e (flat) %.4e (steep) rad/y'%(d,d/D*3600,kap,kap*(1-.18**2)**1.5));print('   laps to 90 deg %.4e'%(np.pi/2/d))
def tstar(e,I):
    i=np.linspace(1e-3,I,6000);h=1e-5
    def ok(t):
        w=lambda j:kap*(1-e(j)**2)**1.5*t
        if max(w(i))>=np.pi/2:return False
        g=lambda j:e(j)*np.cos(w(j));q=lambda j:e(j)*np.sin(w(j));gp=(g(i+h)-g(i-h))/2/h;qp=(q(i+h)-q(i-h))/2/h;y=1/np.tan(i)
        return bool(np.all((gp>0)&(4*gp*g(i)*y>(qp-q(i)*y)**2)))
    lo,hi=0,5e6
    for _ in range(50):
        m=(lo+hi)/2
        if ok(m):lo=m
        else:hi=m
    return lo
print('   continuous family, time without crossing: A %.4e y, e~sin i %.4e y'%(tstar(rA,84*D),tstar(lambda i:.18*np.sin(i)/np.sin(84*D),84*D)))
# 4 J2 formulas
J=2.2e-7;R=695700.;n=np.sqrt(GM/p**3)*YR;print('4. J2 rates: node %.3e cos i, perihelion %.3e (5cos^2 i -1) rad/y'%(-1.5*n*J*(R/p)**2,.75*n*J*(R/p)**2))
# 5 element error -> displacement
def pos(n,e,pp,u):return pp*u/(1+e@u)
worst=0
for _ in range(100000):
    ec=rng.uniform(0,.18);n,e=orb(rng.uniform(0.01,1.4),rng.uniform(0,6.28),ec,rng.uniform(-3,3));eps=10**rng.uniform(-5,-2)
    ax=rng.normal(size=3);ax/=np.linalg.norm(ax);al=eps*rng.choice([-1,1]);
    rot=lambda v:v*np.cos(al)+np.cross(ax,v)*np.sin(al)+ax*(ax@v)*(1-np.cos(al))
    n2=rot(n);de=rng.normal(size=3);de-=n2*(de@n2);de*=eps/np.linalg.norm(de);e2=rot(e)+de;p2=1+eps*rng.choice([-1,1])
    f=rng.uniform(0,6.283);X=np.cross(n,[1,0,0.3]);X/=np.linalg.norm(X);u=X*np.cos(f)+np.cross(n,X)*np.sin(f);x=pos(n,e,1.,u);y=pos(n2,e2,p2,rot(u))
    Dn=1+e@u;r=1/Dn;bound=r*(eps+ (eps+eps/Dn)/(1-eps/Dn));worst=max(worst,np.linalg.norm(y-x)/bound)
print('5. true displacement / bound, largest of 100,000:',worst)
rmax=.565/.82*AU;B=rmax*(2+1/.82);print('   displacement <= %.3e km x epsilon; half of 188,000 km at epsilon = %.2e = %.2f arcmin'%(B,94000/B,94000/B/D*60))
# 6 blackout: earliest contact with next wheel on the same ring whatever the strips do. push of black film B0, strips: along the light up to 1.5, sideways up to .5774 of it
def tb(e,f,Lm,side,rad):
    r=p/(1+e*np.cos(f));A=4.54e-8*(AU/r)**2*Lm # km/s2
    a=p/(1-e*e);N=np.floor(2*np.pi*a*(1-e)/50000*.8);n=np.sqrt(GM/a**3);gap=2*np.pi/N/n*np.sqrt(GM*(2/r-1/a))-50000
    t=np.linspace(0,20,200001)*86400;y=.5*side*A*t*t+rad*A*n*t**3/3;return np.interp(gap,y,t)/86400,gap
for Lm,txt in((1,'full light'),(.64,'mean light 0.64')):
    for side,rad,t2 in((2*.577,1.5,'worst: opposite sideways push and 1.5 against 0'),(.577,0.65,'one sideways, one closed'),(0,1.5,'no sideways push, 1.5 against 0'),(0,.65,'plan push against closed')):
        q=min((tb(e,f,Lm,side,rad)[0],e,f/D,tb(e,f,Lm,side,rad)[1]) for e in(.001,.05,.1,.14,.18) for f in np.linspace(0,np.pi,37));print('6. %s, %s: first contact not before %.1f days (oval %.2f, place %.0f deg, gap %.0f km)'%(txt,t2,*q))
