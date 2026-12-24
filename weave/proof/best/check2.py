# (1) local gap formula against exact line distances for random laws; (2) weight identity int w ds=1 and int w dV=pi R^2; (3) disjoint-cylinder count by Monte Carlo;
# (4) square lattice has gap>=1 for every k
import numpy as np
rng=np.random.default_rng(1); w=0
def L(r,p,f): i=f(r); return np.array([np.sin(i)*-np.sin(p),np.sin(i)*np.cos(p),np.cos(i)]),r*np.array([np.cos(p),np.sin(p),0])
for t in range(2000):
    a,b,m=rng.uniform(.05,.9),rng.uniform(0,.5),rng.integers(2,9); f=lambda r:a*r+b*r**m; r=rng.uniform(.1,.95); h=1e-5; th=rng.uniform(0,2*np.pi)
    v1,v2=h*np.cos(th),h*np.sin(th); i=f(r); k=(a+b*m*r**(m-1))*r/np.tan(i)
    n1,e1=L(r-v1/2,0,f); n2,e2=L(r+v1/2,v2/r/np.cos(i),f); c=np.cross(n1,n2); g=(e1-e2)@c/np.linalg.norm(c); w=max(w,abs(g/((k*v1*v1+v2*v2)/np.hypot(k*v1,v2))-1))
print('(1) worst relative error of the local formula at step 1e-5: %.1e'%w)
R=1.3; print('(2) chord integrals',[round(float(np.mean(1/np.pi/np.sqrt(R*R-e*e-(np.sqrt(R*R-e*e)*np.sin(x))**2)*np.sqrt(R*R-e*e)*np.cos(x))*np.pi),6) for e in(0,.5,1,1.29) for x in[(np.arange(1000)+.5)/1000*np.pi-np.pi/2]], 'ball',round(float(np.mean(4*R*R*np.sin(y)**2)*np.pi/2),6) if (y:=(np.arange(1000)+.5)/1000*np.pi/2) is not None else 0,'pi R^2',round(np.pi*R*R,6))
import sys
d=np.loadtxt(sys.argv[1]); n,e=d[:,:3],d[:,3:]; K=len(n); g=min((abs(((e[k]-e[k+1:])*(c:=np.cross(n[k],n[k+1:]))).sum(1))/np.linalg.norm(c,axis=1)).min() for k in range(K-1)); R=1+g/2
x=rng.normal(size=(400000,4)); x=R*x[:,:3]/np.linalg.norm(x,axis=1)[:,None]  # projection of the 3-sphere: density proportional to 1/sqrt(R^2-r^2)
q=((x**2).sum(1)[:,None]-2*x@e.T+(e**2).sum(1)-(x@n.T)**2)<g*g/4; print('(3) K=%d lines: weighted share of the ball inside cylinders %.4f (exact K(g/2)^2/R^2=%.4f), largest number of cylinders at one point %d'%(K,q.any(1).mean(),K*g*g/4/R/R,q.sum(1).max()))
A,B=np.mgrid[-60:61,-60:61]; A,B=A.ravel(),B.ravel(); o=(A!=0)|(B!=0); print('(4) smallest gap of the square lattice:',min(((k*A[o]**2+B[o]**2)/np.hypot(k*A[o],B[o])).min() for k in np.geomspace(1e-4,1e4,201)))
