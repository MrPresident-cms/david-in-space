# Equal periods: tests the exact node gap (E1) and hunts for a pair below the lower bound (E2). About 2 minutes. Needs numpy, scipy.
import numpy as np
from scipy.optimize import minimize
rng=np.random.default_rng(5); z=np.array([0,0,1.])
def orb(n,F):
    e=F*np.cross(z,n); s=np.hypot(n[0],n[1]); N=np.cross(z,n)/s; M=np.cross(n,N); E=F*s
    return lambda t:(np.cos(t)-E)*N[:,None]*1+np.sqrt(1-E*E)*np.sin(t)*M[:,None], E
def nv(i,L): return np.array([np.sin(i)*np.cos(L),np.sin(i)*np.sin(L),np.cos(i)])
def dist(n1,n2,F):
    X,_=orb(n1,F);Y,_=orb(n2,F);t=np.linspace(0,2*np.pi,181)[:-1]
    A=X(t);B=Y(t);d=((A[:,:,None]-B[:,None,:])**2).sum(0);best=9
    for k in np.argsort(d.ravel())[:3]:
        a,b=np.unravel_index(k,d.shape)
        r=minimize(lambda q:((X(np.array([q[0]]))-Y(np.array([q[1]])))**2).sum(),[t[a],t[b]],method='BFGS',options=dict(gtol=1e-13))
        best=min(best,np.sqrt(r.fun))
    return best
mr=9;mg=0;mg9=9;worst=[]
for k in range(3000):
    F=rng.uniform(.01,1) ; Smax=min(1,1/(np.sqrt(2)*F)); I=np.arcsin(Smax*rng.uniform(.3,.9999))
    i1,i2=I*np.sqrt(rng.random(2)); 
    if k%3==0: i1=I*rng.uniform(.9,1); i2=i1*rng.uniform(.9,1)
    L=rng.uniform(0,2*np.pi)* (0.1 if k%2 else 1)
    n1=nv(i1,0);n2=nv(i2,L);C=n1@n2
    if 1-C<1e-7: continue
    S=max(np.sin(i1),np.sin(i2));ep=F*S;c=n1[2]+n2[2];th=np.arccos(C)
    d=np.cross(n1,n2);d/=np.linalg.norm(d)
    for u in(d,-d):
        w=[np.cross(z,n)@u for n in(n1,n2)];Y=u[2]
        r=[(1-F*F*(1-n[2]**2))/(1+F*np.cross(z,n)@u) for n in(n1,n2)]
        E1,E2=[1-F*F*(1-n[2]**2) for n in(n1,n2)]
        br=(1+F*w[0])*(1+F*w[1])-F*F*Y*Y
        ex=F*(w[0]-w[1])*br/(E1*E2)
        mg=max(mg,abs(ex-(1/r[0]-1/r[1]))); assert br>=(1-ep)*(1-2**.5*ep)-1e-12
        assert abs(abs(w[0]-w[1])-c*np.tan(th/2))<1e-7
    b=F*c*np.sin(th/2)*(1-ep)**2*(1-2**.5*ep)/((1+ep)*(1-ep*ep+F*np.sqrt(2*(1+ep*ep))))
    D=dist(n1,n2,F); worst.append((D/b,F,ep))
worst.sort(); print('formula err',mg,'min D/bound',worst[:5],'median',np.median([w[0] for w in worst]))
