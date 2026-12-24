# smallest gap where two planes cut each other, over all pairs of K orbits. Order A or B, equal size p or equal lap time (equal a).
# prints: K, order, mode, linear gap |r1-r2| in km, gap |1/r1-1/r2|*L in units of eps/sqrt(K) (L = p or a), pairs with the wrong sign (not linked)
import numpy as np
G=np.pi*(3-5**.5); L=.565*1.495978707e8; EM=.18; T=np.radians(84)
def fam(K,rule):
    k=np.arange(K)+.5
    if rule=='A': t=np.arcsin(np.sin(T)*np.sqrt(k/K)); e=EM*np.sin(t/2)/np.sin(T/2)
    else: t=np.arccos(np.cbrt(1-(1-np.cos(T)**3)*k/K)); e=EM*np.sin(t)/np.sin(T)
    b=np.arange(K)*G; n=np.c_[np.sin(t)*np.cos(b),np.sin(t)*np.sin(b),np.cos(t)]
    return n,e[:,None]*np.c_[-np.sin(b),np.cos(b),0*b]
def gaps(n,E,clock):
    K=len(n); q=1/(1-(E**2).sum(1)) if clock else np.ones(K); g=km=9e99; bad=0; k=E*q[:,None]
    for i in range(K-1):
        d=np.cross(n[i],n[i+1:]); d/=np.linalg.norm(d,axis=1)[:,None]
        w=d@k[i]-np.einsum('ij,ij->i',d,k[i+1:]); u=q[i]-q[i+1:]; bad+=int((abs(w)<=abs(u)).sum())
        g=min(g,(abs(w)-abs(u)).min()); x=d@k[i]; y=np.einsum('ij,ij->i',d,k[i+1:])
        for s in(1,-1): km=min(km,abs(L/(q[i]+s*x)-L/(q[i+1:]+s*y)).min())
    return km,g*K**.5/EM,bad
if __name__=='__main__':
    for K in(100,1200,5000,10000):
        print(K,'circles',round(2*EM/(1-EM**2)*L/(K-1)))
        for r in'AB':
            for c in(0,1): km,g,b=gaps(*fam(K,r),c); print(K,r,'equal a' if c else 'equal p',round(km),round(g,3),b,flush=True)
