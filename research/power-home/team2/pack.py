# best single-inclination arrangement: planes with equal (i,a-rate); free (q_j,x_j,y_j) in band |q|+|e|<=1; maximise min gap over pairs, both sides
import numpy as np, sys
from scipy.optimize import linprog
def pairs(K):
    I,Jj=np.triu_indices(K,1); return I,Jj
def G(q,x,y,O,ci):
    I,K2=pairs(len(q)); D=O[K2]-O[I]; # d ~ n_I x n_K ; u_I=pi/2-del(…) for D in (0,2pi)
    dl=np.arctan2(ci*np.sin(D/2),np.cos(D/2)) # in (0,pi)
    s=(y[I]-y[K2])*np.cos(dl)+(x[I]+x[K2])*np.sin(dl); dq=q[I]-q[K2]
    return dq,s,dl,I,K2
def solve(K,inc,rng,it=60,start=None):
    ci=np.cos(np.radians(inc)); O=2*np.pi*np.arange(K)/K
    if start is None: q,x,y=[rng.normal(size=K)*.5 for _ in range(3)]
    else: q,x,y=[s.copy()+rng.normal(size=K)*start[3] for s in start[:3]]
    A=np.linspace(0,2*np.pi,24,endpoint=False); best=0
    I,K2=pairs(K); M=len(I)
    for t in range(it):
        dq,s,dl,_,_=G(q,x,y,O,ci)
        s1=np.sign(dq+s); s2=np.sign(dq-s)   # fixed order pattern -> LP
        rows=[];b=[]
        P=np.zeros((2*M,3*K+1)); r=np.arange(M)
        for h,(sg,si) in enumerate(((1,s1),(-1,s2))):
            R=r+h*M
            P[R,I]-=si;P[R,K2]+=si
            P[R,K+I]-=si*sg*np.sin(dl);P[R,K+K2]-=si*sg*np.sin(dl)
            P[R,2*K+I]-=si*sg*np.cos(dl);P[R,2*K+K2]+=si*sg*np.cos(dl)
            P[R,-1]=1
        B=np.zeros((2*K*len(A),3*K+1)); n=0
        for a in A:
            for sg in(1,-1):
                k=np.arange(K);B[n+k,k]=sg;B[n+k,K+k]=np.cos(a);B[n+k,2*K+k]=np.sin(a);n+=K
        c=np.zeros(3*K+1);c[-1]=-1
        S=linprog(c,A_ub=np.vstack([P,B]),b_ub=np.r_[np.zeros(2*M),np.ones(len(B))],bounds=[(-1,1)]*(3*K)+[(0,None)],method='highs')
        if S.status: break
        g=S.x[-1]; 
        if g<=best*1.0001: break
        best=g;q,x,y=S.x[:K],S.x[K:2*K],S.x[2*K:3*K]
    return best,q,x,y
if __name__=='__main__':
    rng=np.random.default_rng(1)
    for inc in (40,53,63.4349,75):
        for K in (6,9,12):
            ci=np.cos(np.radians(inc)); z=np.zeros(K);o=np.ones(K)
            b0=0
            for tr in range(60): b0=max(b0,solve(K,inc,rng)[0])
            node=solve(K,inc,rng,start=(z,o,z,0.0))[0]
            for tr in range(15): node=max(node,solve(K,inc,rng,start=(z,o,z,.05))[0])
            # gap in units of band(=2)/K ; circles: K/(K-1)
            dq,s,dl,_,_=G(z,o,z,2*np.pi*np.arange(K)/K,ci)
            print(f"i={inc} K={K} gap*K/band: random start best {b0*K/2:.3f}  node rule improved {node*K/2:.3f}  pure node rule {np.abs(s).min()*K/2:.3f}  (pi cos i={np.pi*ci:.3f})  circles {K/(K-1):.3f}",flush=True)
