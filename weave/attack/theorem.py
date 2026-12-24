# REFEREE: attack on THEOREM.md. Points of the ellipses are built as x,y,z curves from Kepler elements by turning matrices, so the formula of the proof is not used.
import numpy as np, math
from scipy.optimize import brentq
rng=np.random.default_rng(11); D=math.pi/180
def Rz(a):c,s=math.cos(a),math.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def Rx(a):c,s=math.cos(a),math.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def rot(om,i,w):return Rz(om)@Rx(i)@Rz(w)               # node, tilt, angle from node to the nearest point
def rad(M,e,d):q=M.T@d;return 1/(1+e*q[0]/np.linalg.norm(q))  # p=1; direction d in the plane
def gap(i1,o1,e1,w1,i2,o2,e2,w2):
    A,B=rot(o1,i1,w1),rot(o2,i2,w2);d=np.cross(A[:,2],B[:,2]);d/=np.linalg.norm(d);return 1/rad(A,e1,d)-1/rad(B,e2,d),1/rad(A,e1,-d)-1/rad(B,e2,-d),rad(A,e1,d)-rad(B,e2,d)
# T1
m=0;sw=0;n=0
for _ in range(60000):
    i1,i2=np.arccos(rng.uniform(0,1,2));o1,o2=rng.uniform(0,2*math.pi,2);F=rng.uniform(.01,.99);w=rng.uniform(-math.pi,math.pi)
    a=gap(i1,o1,F*math.sin(i1),w,i2,o2,F*math.sin(i2),w);b=gap(i1,o1,F*math.sin(i1),0,i2,o2,F*math.sin(i2),0)
    m=max(m,abs(a[0]-math.cos(w)*b[0]));n+=1;sw+=(abs(w)<math.pi/2)and(a[0]*b[0]<=0 or a[0]*a[1]>=0)
print(f'Theorem 1: {n} random pairs, all eccentricities to 0.99: largest error of "gap = cos w x old gap" {m:.1e}; pairs with |w|<90 deg that cross or are not linked: {sw}')
# T2: random smooth rules e(i), w(i). condition kept -> look for crossings; condition broken -> crossing must exist
def rule():
    c=rng.normal(size=3);k=rng.uniform(.3,1.5);s=rng.uniform(.02,.5);b=rng.normal(size=3)*rng.uniform(0,1.2)
    e=lambda i:s*np.sin(i/2)**1*(1+.3*np.tanh(c[0]*i)+.2*np.sin(c[1]*i)**2);w=lambda i:b[0]+b[1]*i**2+b[2]*i**4*.3
    return e,w
ok=bad=0;fail=0;miss=0
I=80*D;G=np.linspace(1e-3,I,1500);h=1e-5
for _ in range(700):
    e,w=rule();g=lambda i:e(i)*np.cos(w(i));q=lambda i:e(i)*np.sin(w(i))
    if e(G).max()>=.95:continue
    gp=(g(G+h)-g(G-h))/2/h;qp=(q(G+h)-q(G-h))/2/h;ct=1/np.tan(G);disc=4*gp*g(G)*ct-(qp-q(G)*ct)**2
    holds=(gp>0).all()and(g(G)>0).all()and(disc>0).all()
    if holds:
        ok+=1
        for _ in range(400):
            i1=rng.uniform(1e-3,I);i2=min(I,max(1e-3,i1+rng.normal()*rng.choice([1e-3,.05,.5])));db=rng.normal()*rng.choice([1e-3,.05,1.]);r=gap(i1,0,e(i1),w(i1),i2,db,e(i2),w(i2));s=np.sign(r[0]*np.sign(1))
            # the common sign: compare with a pair close by
            if r[0]*r[1]>=0:fail+=1
            r2=gap(i1,0,e(i1),w(i1),i1,db if db else .1,e(i1),w(i1))
        S=set()
        for _ in range(300):
            i1,i2=rng.uniform(1e-3,I,2);o2=rng.uniform(0,2*math.pi);S.add(np.sign(gap(i1,0,e(i1),w(i1),i2,o2,e(i2),w(i2))[0]))
        if len(S)>1:fail+=1
    elif (disc<-1e-4).any()and(g(G)>0).all():
        bad+=1;j=np.argmin(disc);i0=G[j];r=1e-4;S=set()
        for c in np.linspace(0,2*math.pi,721):S.add(np.sign(gap(i0,0,e(i0),w(i0),i0+r*math.cos(c),r*math.sin(c)/math.sin(i0),e(i0+r*math.cos(c)),w(i0+r*math.cos(c)))[0]))
        miss+=len(S)<2
print(f'Theorem 2: {ok} random rules that keep the condition: failures {fail}; {bad} rules that break it: no crossing found in {miss}')
# T2 corollary, other rules
for name,e in(('e~sin(i/2), 84 deg',lambda i:.18*math.sin(i/2)/math.sin(42*D)),('e~i, 60 deg',lambda i:.2*i),('e~tan(i/2), 70 deg',lambda i:.3*math.tan(i/2))):
    I=float(name.split(', ')[1].split()[0])*D;G=np.linspace(1e-3,I,3000);x=np.array([(e(i+1e-6)-e(i-1e-6))/2e-6/e(i) for i in G]);y=1/np.tan(G);W=2*math.atan(math.sqrt(np.minimum(x/y,y/x).min()))
    def cross(w):
        for i in G[::-60]:
            v=[gap(i,0,e(i),w,i+1e-5*math.cos(c),1e-5*math.sin(c)/math.sin(i),e(i+1e-5*math.cos(c)),w)[0] for c in np.linspace(0,2*math.pi,180)]
            if min(v)*max(v)<0:return True
        return False
    a,b=0,1.56
    for _ in range(14):
        c=(a+b)/2
        if cross(c):b=c
        else:a=c
    print(f'Corollary, {name}: formula {W/D:.1f} deg, found by search {b/D:.1f} deg')
