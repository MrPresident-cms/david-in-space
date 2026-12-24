# constants of laws e(i) with the best local lattice, tilt up to I. Delta(k) from delta.txt (local.py), symmetric k->1/k
import numpy as np
from scipy.interpolate import interp1d
from scipy.optimize import brentq
from scipy.integrate import solve_ivp,quad
k,D=np.loadtxt('delta.txt').T; F=interp1d(np.r_[0,k[::-1]],np.r_[1,D[::-1]]); Del=lambda x:float(F(min(x,1/x)))
def const(r_i,I):
    r=np.linspace(0,1,200001); r=(r[1:]+r[:-1])/2; i,ip=r_i(r); ka=ip*r/np.tan(i); ka=np.minimum(ka,1/ka)
    w=2*np.pi*r*np.cos(i); h=1/len(r); return ((w/F(ka)).sum()*h)**.5,(w.sum()*h)**.5
for I in(10,30,45,60,75,84,90):
    J=np.radians(I); print('I=%d sine law + hexagonal: %.4f ; straight hex bundle 1.9046cos I=%.4f'%(I,(2/3**.5*2*np.pi*(1-np.cos(J)**3)/3/np.sin(J)**2)**.5,1.90463*np.cos(J)),end=' ')
    # equal density of normals on the cap: u=r^2, u'/(2 tan i)=Delta(k), k=2u/(u' tan i)
    def rhs(i,u):
        t=np.tan(i); f=lambda up: up/(2*t)-Del(2*u[0]/(up*t)); return [brentq(f,1e-12,2.1*t)]
    if I<90:
        i0=1e-3; s=solve_ivp(rhs,(i0,J),[3**.5/2*i0*i0],rtol=1e-8,atol=1e-14,max_step=.01); U=s.y[0,-1]; print('; normals uniform on the cap: %.4f'%((2*np.pi*(1-np.cos(J))/U)**.5))
    else: print()
I=np.radians(84)
for a,m in((.3,8),(.1,20),(.03,60),(.01,200),(.003,1000)):
    c,sq=const(lambda r:(a*r+(I-a)*r**m,a+(I-a)*m*r**(m-1)),I); print('law i=%g r+(84deg-%g) r^%d : constant %.4f, with square lattices only %.4f'%(a,a,m,c,sq))
