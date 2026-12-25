# Independent check: other integrator (scipy DOP853), other force code (potential in spherical form, legendre from numpy), other geometry
# (true smallest distance of the two space curves and Gauss linking integral, not radius on the common line).
import numpy as np
from scipy.integrate import solve_ivp
from numpy.polynomial import legendre as L
MU,RE=398600.4418,6378.1363
J={2:1.08262668e-3,3:-2.5326566e-6,4:-1.6196216e-6,5:-2.2729608e-7,6:5.4068124e-7,7:-3.5235990e-7,8:-2.0479947e-7,9:-1.2061691e-7}
def mk(N):
    c=[(n,J[n],L.Legendre.basis(n),L.Legendre.basis(n).deriv()) for n in range(2,N+1)]
    def f(t,y):
        x=y[:3];r=np.sqrt(x@x);s=x[2]/r;cp=np.sqrt(1-s*s)
        dr=-MU/r**2;dphi=0.
        for n,j,P,D in c:
            k=j*(RE/r)**n; dr+=MU/r**2*k*(n+1)*P(s); dphi-=MU/r*k*D(s)*cp      # dU/dr , dU/dphi
        er=x/r;ephi=np.array([-s*x[0]/r/cp,-s*x[1]/r/cp,cp])
        return np.r_[y[3:],dr*er+dphi/r*ephi]
    return f
def start(a,ex,i,O):
    p=a*(1-ex*ex);r=p/(1+ex);v=np.sqrt(MU/p)*(1+ex);c,s=np.cos(i),np.sin(i)
    P=np.array([np.cos(O),np.sin(O),0]);Q=np.array([-np.sin(O)*c,np.cos(O)*c,s]);return np.r_[r*P,v*Q]
def curve(f,y,T,M=1200):   # cut to exactly one turn in argument of latitude
    S=solve_ivp(f,(0,T*1.01),y,method='DOP853',rtol=1e-11,atol=1e-9,dense_output=True).sol
    t=np.linspace(0,T,M,endpoint=False);return S(t)[:3].T
def dist(A,B):
    d=np.linalg.norm(A[:,None]-B[None],axis=2);out=[]
    k=np.unravel_index(d.argmin(),d.shape)
    # refine on straight segments around the best few local minima
    best=d.min(); loc=np.argwhere(d<best+60)
    for a,b in loc[np.argsort(d[tuple(loc.T)])][:400]:
        for a0 in(a-1,a):
            for b0 in(b-1,b):
                P,U=A[a0],A[(a0+1)%len(A)]-A[a0];Q,V=B[b0],B[(b0+1)%len(B)]-B[b0];W=P-Q
                m=np.array([[U@U,-U@V],[-U@V,V@V]]);
                if abs(np.linalg.det(m))<1e-9: continue
                st=np.clip(np.linalg.solve(m,[-U@W,V@W]),0,1);best=min(best,np.linalg.norm(W+st[0]*U-st[1]*V))
    return best
def link(A,B):
    dA=np.roll(A,-1,0)-A;dB=np.roll(B,-1,0)-B;a=A+dA/2;b=B+dB/2;r=a[:,None]-b[None]
    return (np.einsum('ijk,ijk->ij',r,np.cross(dA[:,None],dB[None]))/np.linalg.norm(r,axis=2)**3).sum()/(4*np.pi)
def run(N,inc,ex,days,a=6928.,O=60):
    f=mk(N);T=2*np.pi*np.sqrt(a**3/MU);Y=[start(a,ex,np.radians(inc),np.radians(o)) for o in(0,O)];t=0
    print(f"J2..J{N} i={inc} e={ex} a={a} planes {O} deg apart")
    for d in days:
        if d>t: Y=[solve_ivp(f,(0,(d-t)*86400),y,method='DOP853',rtol=1e-10,atol=1e-9).y[:,-1] for y in Y];t=d
        A,B=[curve(f,y,T) for y in Y];r=np.linalg.norm(A,axis=1);print(f"  day {d:5.0f}  distance of the paths {dist(A,B):8.3f} km  linking number {link(A,B):+.3f}  height {r.min()-RE:.1f} to {r.max()-RE:.1f} km",flush=True)
run(3,53,.01,[0,15,25,28,29,30,31,35,60])
run(9,63.4349,.01,[0,120,240,365])
run(9,63.4349,-.01,[0,300,540,580,620,660])
