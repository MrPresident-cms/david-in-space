"""Numeric attacks with float arithmetic. They can only FIND errors, not prove. One core, a few minutes."""
import numpy as np
from scipy.optimize import minimize
rng=np.random.default_rng(20261224); z=np.array([0,0,1.])
def nrm(t,O): return np.stack([np.sin(t)*np.sin(O),-np.sin(t)*np.cos(O),np.cos(t)],-1)
def basis(n):
    a=np.cross(z,n); l=np.linalg.norm(a); a=a/l if l>1e-12 else np.array([1.,0,0]); return a,np.cross(n,a)
def pts(n,e,p,f):
    a,b=basis(n); u=np.outer(np.cos(f),a)+np.outer(np.sin(f),b); return u*(p/(1+u@e))[:,None]
G=np.linspace(0,2*np.pi,181)[:-1]
def moid(o1,o2,full=False):
    A=pts(*o1,G);B=pts(*o2,G); D=((A[:,None]-B[None])**2).sum(-1); best=9
    idx=np.argsort(D,axis=None)[:200]; seen=[]
    for k in idx:
        i,j=divmod(k,180)
        if all(min(abs(i-a),180-abs(i-a))+min(abs(j-b),180-abs(j-b))>20 for a,b in seen):
            seen.append((i,j)); fn=lambda q:((pts(*o1,q[:1])[0]-pts(*o2,q[1:])[0])**2).sum()*1e4
            r=minimize(fn,[G[i],G[j]],method='Nelder-Mead',options=dict(xatol=1e-9,fatol=1e-16,maxiter=600)); best=min(best,np.sqrt(max(r.fun,0)/1e4))
    return best
# 1. exact node gap + rigorous lower bound for the true distance, same p
print("1. same p, e=F z x n"); worst=9; err=0
for k in range(200):
    F=rng.uniform(.02,.98); t=np.arccos(rng.uniform(.02,1,2)); O=rng.uniform(0,2*np.pi,2)
    if k%2: O[1]=O[0]+rng.normal()*.05; t[1]=np.clip(t[0]+rng.normal()*.05,.01,1.55)
    n=nrm(t,O); e=F*np.cross(z,n); d=np.cross(n[0],n[1]); d/=np.linalg.norm(d); th=np.arccos(np.clip(n[0]@n[1],-1,1))
    gap=F*(np.cos(t[0])+np.cos(t[1]))*np.tan(th/2); err=max(err,abs(abs((e[0]-e[1])@d)-gap),abs(abs((e[1]-e[0])@-d)-gap))
    s=np.sin(th/2); lb=F*(np.cos(t).sum())*s/((1+F)*np.sqrt(np.cos(th/2)**2+F*F)*np.sqrt(1+(1+F)**2))
    D=moid((n[0],e[0],1.),(n[1],e[1],1.)); worst=min(worst,D/lb)
print("   node gap formula, largest error %.1e ; true distance / proven lower bound, smallest: %.2f (must be >= 1)"%(err,worst))
# 2. optimiser hunts for a crossing: minimise gap / size of normal difference over all pairs
def hunt(E,p,tmax,N=14):
    """relative node difference |r1-r2|/theta, minimised; E(t) eccentricity, p(t) semi-latus."""
    b=9;arg=None
    def fn(q):
        t=tmax/(1+np.exp(-np.clip(q[:2],-40,40))); n=nrm(t,np.array([0,q[2]])); d=np.cross(n[0],n[1]); l=np.linalg.norm(d)
        if l<1e-7: return 9.
        d/=l; r=[]
        for sg in (1,-1):
            v=[(1+sg*(E(tt)*np.cross(z,nn)/max(np.sin(tt),1e-12))@d)/p(tt) for tt,nn in zip(t,n)]; r.append(v[0]-v[1])
        return (min(abs(r[0]),abs(r[1])) if r[0]*r[1]<0 else -min(abs(r[0]),abs(r[1])))/l     # negative = not linked: a crossing lies between
    for _ in range(N):
        r=minimize(fn,rng.normal(size=3)*2,method='Nelder-Mead',options=dict(maxiter=600,xatol=1e-8,fatol=1e-11))
        if r.fun<b: b=r.fun; arg=np.degrees(tmax/(1+np.exp(-np.clip(r.x[:2],-40,40))))
    return "%+.5f at tilts %.2f, %.2f"%(b,*arg)
deg=np.radians
print("2. optimiser (positive = no crossing found, negative = crossing)")
F=.5; print("   same p, F sin t, up to 85 deg      :",hunt(lambda t:F*np.sin(t),lambda t:1,deg(85)), " bound F cos85 =%.4f"%(F*np.cos(deg(85))))
print("   same p, sin(t/2) rule, up to 84 deg:",hunt(lambda t:.18*np.sin(t/2)/np.sin(deg(42)),lambda t:1,deg(84)))
for F_,tm in ((.7,89),(.8,60),(.8,64),(1.,44),(1.,46)):
    print("   same a, F=%.1f up to %d deg (exact limit %.2f):"%(F_,tm,np.degrees(np.arcsin(min(1,1/(F_*2**.5))))),hunt(lambda t:F_*np.sin(t),lambda t:1-(F_*np.sin(t))**2,deg(tm)))
def dJ(t): # tan t = d/(1-d^2)
    T=np.tan(t); return (-1+np.sqrt(1+4*T*T))/(2*T) if T>1e-9 else T
for tm in (54.6,54.9,58): print("   Jenkins up to %.1f deg (exact limit 54.7356):"%tm,hunt(lambda t:dJ(t)*np.sqrt(1-dJ(t)**2),lambda t:1-dJ(t)**2*(1-dJ(t)**2),deg(tm)))
# 3. full shell: random points lie on exactly one orbit
bad=0
for _ in range(20000):
    b=np.arcsin(rng.uniform(-1,1)); c=rng.uniform(-1,1)*np.cos(b); al=np.arcsin(c/np.cos(b)); bad+=not np.cos(b)*np.cos(al)>0
print("3. 20,000 points of the shell without an orbit:",bad)
# 4. K law
print("4. golden-angle weave, same p, normals equal-area up to 80 deg, e=.2 sin t: smallest node gap*sqrt(K)/(F p)")
for K in (100,400,1600):
    k=np.arange(K)+.5; t=np.arccos(1-k/K*(1-np.cos(deg(80)))); n=nrm(t,k*np.radians(137.50776)); C=np.clip(n@n.T,-1,1); th=np.arccos(C)
    g=(np.cos(t)[:,None]+np.cos(t))*np.tan(th/2); np.fill_diagonal(g,9); print("   K=%5d: %.3f"%(K,g.min()*np.sqrt(K)))
print("   upper bound for ANY same-p family with e<=F: 2.63 (large K); best local lattice with density ~cos^2 t: 1.555")
for K in (100,400,1600): # density ~ cos^2 t : cos^3 t uniform
    k=np.arange(K)+.5; t=np.arccos((1-k/K)**(1/3)); n=nrm(t,k*np.radians(137.50776)); C=np.clip(n@n.T,-1,1); th=np.arccos(C)
    g=(np.cos(t)[:,None]+np.cos(t))*np.tan(th/2); np.fill_diagonal(g,9); print("   density cos^2 t, K=%5d: %.3f (largest tilt %.1f deg)"%(K,g.min()*np.sqrt(K),np.degrees(t.max())))
