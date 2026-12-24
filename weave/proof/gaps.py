# smallest node gap p|1/r1-1/r2| over all pairs, in units of e_max*p/sqrt(K); and radial gap |r1-r2| in km
import numpy as np
G=np.pi*(3-5**.5); P=.565*1.495978707e8; EM=.18; T=np.radians(84)
def fam(K,rule):
    k=np.arange(K)+.5
    if rule=='A': s=np.sin(T)*np.sqrt(k/K); t=np.arcsin(s); e=EM*np.sin(t/2)/np.sin(T/2)
    else: c=np.cbrt(1-(1-np.cos(T)**3)*k/K); t=np.arccos(c); e=EM*np.sin(t)/np.sin(T)
    b=np.arange(K)*G; n=np.c_[np.sin(t)*np.cos(b),np.sin(t)*np.sin(b),np.cos(t)]; E=e[:,None]*np.c_[-np.sin(b),np.cos(b),0*b]
    return n,E
def gaps(n,E,p):
    K=len(n); g=km=9e99
    for i in range(K-1):
        d=np.cross(n[i],n[i+1:]); d/=np.linalg.norm(d,axis=1)[:,None]
        x=d@E[i]; y=np.einsum('ij,ij->i',d,E[i+1:]); g=min(g,abs(x-y).min())
        for s in(1,-1): km=min(km,abs(p/(1+s*x)-p/(1+s*y)).min())
        # sign test: all pairs linked means always the same sign
        assert (np.sign(x-y)==np.sign((x-y)[0])).all()
    return g,km
if __name__=='__main__':
    for K in(12,100,300,1200,5000,10000):
        out=[K]
        for r in'AB':
            g,km=gaps(*fam(K,r),P); out+=[round(g*K**.5/EM,3),round(km)]
        out.append(round(2*EM/(1-EM**2)*P/(K-1))); print(*out,flush=True)
