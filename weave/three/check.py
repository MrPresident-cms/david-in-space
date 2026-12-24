# second method for the mixing step: the same small problem solved as a linear program by scipy (HiGHS). python3 check.py mixtest.txt
import numpy as np,sys
from scipy.optimize import linprog
T=[];L=[];C=[]
for l in open(sys.argv[1]):
    w=l.split(); (T if w[0]=='T' else L if w[0]=='L' else C).append([float(x) for x in w[1:]])
C=np.array(C);T=np.array(T);L=np.array(L);g=C[:,0].astype(int);ns=g.max()+1
n=0;feas=0;dP=[];dR=[];miss=[];falsebad=0
for t,l in zip(T,L):
    hs,hc,b,F,P=t[0],t[1],t[2:8],t[8:14],t[14]
    ct=C[:,3];f=hs*np.where((C[:,1]==1)&(ct>hc),hc/np.maximum(ct,1e-9),1);w=C[:,2]*l[g]*f
    A=(C[:,5:11]*w[:,None]).T;G=np.zeros((ns,len(g)));G[g,np.arange(len(g))]=1
    r=linprog(-w*C[:,4],A_eq=np.r_[A,G],b_eq=np.r_[b,np.ones(ns)],bounds=(0,None),method='highs')
    res=np.abs(F-b).max();n+=1
    if r.status==0: feas+=1;dP.append(P+r.fun);dR.append(res)
    else:
        # smallest possible largest miss
        m=len(g);c=np.r_[np.zeros(m),1];Au=np.r_[np.c_[A,-np.ones(6)],np.c_[-A,-np.ones(6)]]
        q=linprog(c,A_ub=Au,b_ub=np.r_[b,-b],A_eq=np.c_[G,np.zeros(ns)],b_eq=np.ones(ns),bounds=(0,None),method='highs')
        miss.append((q.fun,res));
dP=np.array(dP);dR=np.array(dR);miss=np.array(miss)
print(f"{n} random cases, {feas} can be met exactly by the linear program")
print(f"in these: our largest miss of any of the 6 demands {dR.max():.4f} (mean {dR.mean():.4f}); power minus best power: mean {dP.mean():.4f}, worst {dP.min():.4f} .. {dP.max():.4f}")
print(f"in the {n-feas} others: best possible largest miss {miss[:,0].mean():.4f} on average, ours {miss[:,1].mean():.4f}")
