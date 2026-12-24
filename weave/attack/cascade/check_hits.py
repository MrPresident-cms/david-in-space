# Independent check of the touches with OTHER rings: reads only the flight of 30 dead wheels (place every 6 h) and the list of rings, and looks for touches in its own way:
# spline of the flight, all plane crossings of all rings, then the two discs as clouds of 400 points in small time steps.
import numpy as np, sys
from scipy.interpolate import CubicSpline
R=25000.;H=1000.
D=np.loadtxt('rings_dump.txt');e,a,M0,n0,N=D[:,0],D[:,1],D[:,2],D[:,3],D[:,4];n=D[:,5:8];dv=D[:,8:]
b=np.arctan2(n[:,1],n[:,0]);X=np.stack([-np.sin(b),np.cos(b),0*b],1);Y=np.cross(n,X)
def place(k,M):
    E=M+e[k]*np.sin(M)
    for _ in range(12):E=E-(E-e[k]*np.sin(E)-M)/(1-e[k]*np.cos(E))
    x=a[k]*(np.cos(E)-e[k]);y=a[k]*np.sqrt(1-e[k]**2)*np.sin(E);f=np.arctan2(y,x)
    g=1+np.interp(np.abs(f),np.linspace(0,np.pi,37),dv[k])/np.hypot(x,y)
    return (g*x)[...,None]*X[k]+(g*y)[...,None]*Y[k]
T=np.loadtxt('trace.txt');own=int(sys.argv[1]);rng=np.random.default_rng(1)
q=np.sqrt(rng.random(400))*R;q[:120]=R;w=rng.random(400)*2*np.pi;px,py=q*np.cos(w),q*np.sin(w)
def frame(m):
    h=np.array([1.,0,0]) if abs(m[0])<.8 else np.array([0,1.,0]);x=np.cross(h,m);x/=np.linalg.norm(x);return x,np.cross(m,x)
for i in np.unique(T[:,0]).astype(int):
    t=T[T[:,0]==i];tt=t[:,7];S=CubicSpline(tt,t[:,8:11]);ax=t[0,11:14];x1,y1=frame(ax);pts=px[:,None]*x1+py[:,None]*y1
    ts=np.arange(tt[0],tt[-1],7200.);P=S(ts);h=P@n.T;I,J=np.nonzero(np.sign(h[1:])!=np.sign(h[:-1]));first=None
    order=np.argsort(I)
    for z in order:
        s,k=I[z],J[z]
        if k==own:continue
        u=h[s,k]/(h[s,k]-h[s+1,k]);tc=ts[s]+u*7200;rc=S(tc);f=np.arctan2(rc@Y[k],rc@X[k]);rk=a[k]*(1-e[k]**2)/(1+e[k]*np.cos(f))+np.interp(abs(f),np.linspace(0,np.pi,37),dv[k]);gap=np.linalg.norm(rc)-rk
        if abs(gap)>3e5:continue
        E=2*np.arctan(np.sqrt((1-e[k])/(1+e[k]))*np.tan(f/2));M=E-e[k]*np.sin(E);j0=round((M-M0[k]-n0[k]*tc)/(2*np.pi)*N[k])
        vr=S(tc,1)-(place(k,np.array(M+n0[k]*1000.))-place(k,np.array(M)))/1000.;W=2.2*R/np.linalg.norm(vr)
        for g in range(-3,4):
            tm=np.linspace(-W,W,121);Q=place(k,M0[k]+n0[k]*(tc+tm)+(j0+g)/N[k]*2*np.pi);C=S(tc+tm);prev=0;hit=False
            if np.min(np.linalg.norm(C-Q,axis=1))>2*R+1:continue
            for c,q_ in zip(C,Q):
                m=q_/np.linalg.norm(q_);d=c+pts-q_;zz=d@m;ok=(d*d).sum(1)-zz**2<R*R
                if not ok.any():prev=0;continue
                lo,hi=zz[ok].min(),zz[ok].max();sd=1 if lo>H else -1 if hi<-H else 2
                if sd==2 or sd==-prev:hit=True;break
                prev=sd
            if hit:first=((tc-tt[0])/86400,k,(j0+g)%int(N[k]),gap);break
        if hit:break
        hit=False
    print(i,'none' if first is None else f'day {first[0]:.2f} ring {first[1]} wheel {first[2]}')
