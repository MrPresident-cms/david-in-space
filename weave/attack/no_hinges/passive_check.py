# SECOND METHOD for passive.c without shade: fine quadrature of the light force, adaptive ODE solver (scipy), plus the closed formula of the lean
import numpy as np
from scipy.integrate import solve_ivp
GM=1.32712440018e20;AU=1.495978707e11;p=.565*AU;sig=.1;R=2.5e7;phi=.9;Ia,It=.5,.25
def run(cone,s,ecc,laps,spin=2.):
    be=np.radians(cone);x,w=np.polynomial.legendre.leggauss(12);r=(x+1)/2;wr=w/2*2*r;az=np.arange(40)*2*np.pi/40
    P0=4.54e-6*AU**2/sig;beta=.64*P0/GM;a=p/(1-ecc**2);n0=np.sqrt(GM*(1-beta)/a**3);w0=spin*n0
    def sun(t):
        M=n0*t;E=M
        for _ in range(12):E=E-(E-ecc*np.sin(E)-M)/(1-ecc*np.cos(E))
        rr=a*(1-ecc*np.cos(E));f=2*np.arctan2(np.sqrt(1+ecc)*np.sin(E/2),np.sqrt(1-ecc)*np.cos(E/2));return rr,np.array([np.cos(f),np.sin(f),0]),n0*(a/rr)**2*np.sqrt(1-ecc**2)
    def rhs(t,y):
        n=y[:3]/np.linalg.norm(y[:3]);H=y[3:];rr,u,thd=sun(t);q=np.array([0,0,1.])-n[2]*n
        q/=np.linalg.norm(q);v=np.cross(n,q);er=np.cos(az)[:,None]*q+np.sin(az)[:,None]*v;m=np.cos(be)*n-np.sin(be)*er;mu=m@u
        f=(np.abs(mu)*(1-s))[:,None]*u+(2*s*mu*np.abs(mu))[:,None]*m;T=phi*np.sum(wr*r)*np.mean(np.cross(er,f),0)*P0/rr**2/R
        return np.r_[np.cross(H,n)/It,T+3*GM/rr**3*(Ia-It)*(n@u)*np.cross(u,n)]
    rr,u,thd=sun(0);H=Ia*w0*u+It*thd*np.array([0,0,1.]);L=laps*2*np.pi/n0
    o=solve_ivp(rhs,(0,L),np.r_[u,H],rtol=1e-8,atol=1e-10,max_step=86400);of=[np.degrees(np.arccos(np.clip(np.dot(o.y[:3,i]/np.linalg.norm(o.y[:3,i]),sun(t)[1]),-1,1))) for i,t in enumerate(o.t)]
    return max(of),np.sqrt(np.trapezoid(np.square(of),o.t)/L)
for c,s in((30,.9),(30,.5),(30,0),(20,.9)):
    b=np.radians(c);k=phi*np.sin(b)*((1-s)+4*s*np.cos(b)**2)/3 if s else phi*np.sin(b)/3
    print(f'cone {c} mirror {s}: slope by formula {k:.3f}, steady lean about {np.degrees(.0386/k):.1f} deg;',' | '.join('e=%.2f: max %.1f rms %.1f'%((e,)+run(c,s,e,3)) for e in(0,.1,.18)))
