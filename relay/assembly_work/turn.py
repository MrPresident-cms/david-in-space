import numpy as np, math
from scipy.optimize import minimize
from scipy.integrate import solve_ivp
N=360; tau=np.arange(N)/N*math.pi   # half a day is one period; psi = tau
K=30; k=np.arange(1,K+1); S=np.sin(2*np.outer(tau,k)); 
def al(c): return S@c
def dd(c): return -(S*(2*k)**2)@c
def pw(a): return np.abs(np.cos(a)*np.cos(a-tau))
def tq(c,g=1.5): a=al(c); return dd(c)-g*np.sin(2*(a-tau))
def meas(c,g=1.5): return float(pw(al(c)).mean()),float(np.abs(tq(c,g)).mean()),float(np.abs(tq(c,g)).max()),float(np.degrees(np.abs(al(c)).max()))
def opt(lam,c0,g=1.5):
    eps=1e-2
    def J(c):
        a=al(c); u=tq(c,g); s=np.sqrt(u*u+eps**2); q=np.cos(a)*np.cos(a-tau); r=np.sqrt(q*q+1e-6)
        f=-r.mean()+lam*s.mean(); dr=q/r*(-np.sin(2*a-tau)); du=-(S*(2*k)**2)-g*2*(np.cos(2*(a-tau))[:,None]*S); return f,-(dr[:,None]*S).mean(0)+lam*((u/s)[:,None]*du).mean(0)
    return minimize(J,c0,jac=True,method='L-BFGS-B',options=dict(maxiter=4000,maxfun=6000)).x
def curve():
    out=[]; c=np.zeros(K); c[0]=.3
    for lam in (1.,.3,.1,.05,.03,.02,.01,.005,.002): c=opt(lam,c); out.append((lam,)+meas(c)+(c.tolist(),))
    return out
def floquet(c):
    a=lambda t: float(np.sin(2*k*t)@c); M=[]
    for y0 in ((1,0),(0,1)): M.append(solve_ivp(lambda t,y:[y[1],3*math.cos(2*(a(t)-t))*y[0]],(0,math.pi),y0,rtol=1e-9,atol=1e-10).y[:,-1])
    return max(abs(np.linalg.eigvals(np.array(M).T)))
if __name__=='__main__':
    print('sun-facing',meas(np.zeros(K))); saw=np.where(tau<math.pi/2,tau/2,(tau-math.pi)/2); print('perfect sawtooth power',pw(saw).mean())
    for r in curve(): print([round(x,4) for x in r[:5]],'growth per half day',round(floquet(np.array(r[5])),2))
