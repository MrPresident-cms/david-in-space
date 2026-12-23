import numpy as np, math
from scipy.linalg import eigh
def plate(N,missing=(),EI=1.018e6,GJ=2e5,S=205.,m=11000.,mhub=2400.,Ktheta=1.0):
    """N x N panels. Every boom is a beam from the middle of a panel to a corner node. Corner nodes pass bending. returns K,M,nodes"""
    nod={}; P=[]
    def nd(k,x,y):
        if k not in nod: nod[k]=len(P); P.append((x,y))
        return nod[k]
    el=[]; ms={}
    ne=2
    for i in range(N):
        for j in range(N):
            if (i,j) in missing: continue
            h=nd(('h',i,j),(i+.5)*S,(j+.5)*S); film=m-mhub-4*1.175*145-20; ms[h]=ms.get(h,0)+mhub+film/3
            for a in (0,1):
                for b in (0,1):
                    c=nd(('c',i+a,j+b),(i+a)*S,(j+b)*S); mid=nd(('m',i,j,a,b),(i+.25+a*.5)*S,(j+.25+b*.5)*S); el+=[(h,mid),(mid,c)]; ms[mid]=film/12+1.175*72.5; ms[c]=ms.get(c,0)+film/12+5+1.175*36; ms[h]+=1.175*36
    n=len(P); K=np.zeros((3*n,3*n)); 
    for a,b in el:
        d=np.subtract(P[b],P[a]); L=math.hypot(*d); c,s=d/L; k=EI/L**3*np.array([[12,6*L,-12,6*L],[6*L,4*L*L,-6*L,2*L*L],[-12,-6*L,12,-6*L],[6*L,2*L*L,-6*L,4*L*L]]); T=np.zeros((4,6)); T[0,0]=1;T[1,1]=c;T[1,2]=s;T[2,3]=1;T[3,4]=c;T[3,5]=s   # slope along the beam from slopes in x and y
        ix=[3*a,3*a+1,3*a+2,3*b,3*b+1,3*b+2]; Kt=T.T@k@T; t=np.array([0,-s,c,0,s,-c])*1.; Kt=Kt+GJ/L*np.outer(t,t); K[np.ix_(ix,ix)]+=Kt
    M=np.zeros(3*n); 
    for q in range(n): M[3*q]=ms[q]; M[3*q+1:3*q+3]=ms[q]*4.
    return K,M,np.array(P),nod,el
def modes(*a,**k):
    K,M,P,nod,el=plate(*a,**k); w2=eigh(K,np.diag(M),eigvals_only=True,subset_by_index=[0,8]); return np.sqrt(np.abs(w2))/2/math.pi*1e3
def flip(N,acc,**k):
    """bending of the plate while it is turned with angular push acc (rad/s2) by engines in the two outer rows of panel middles: greatest bend, and greatest moment in a boom"""
    K,M,P,nod,el=plate(N,**k); S=205.; x=P[:,0]-N*S/2; f=np.zeros(len(M)); f[::3]=-M[::3]*acc*x; Mt=(M[::3]*x*x).sum()*acc; hub=[(q,x[q]) for kk,q in nod.items() if kk[0]=='h' and abs(abs(x[q])-(N-1)/2*S)<1]; r=(N-1)/2*S
    if N==1: return None
    for q,xx in hub: f[3*q]+=Mt/(len(hub)*r)*np.sign(xx)
    R=np.zeros((len(M),3)); R[::3,0]=1;R[::3,1]=P[:,0]-N*S/2;R[1::3,1]=1;R[::3,2]=P[:,1]-N*S/2;R[2::3,2]=1; w=1/np.sqrt((R*R*M[:,None]).sum(0)); R=R*w; A=K+ (M[:,None]*R)@(M[:,None]*R).T; u=np.linalg.solve(A,f); mm=0
    for a,b in el:
        d=np.subtract(P[b],P[a]);L=math.hypot(*d);c,s=d/L; q=[u[3*a],c*u[3*a+1]+s*u[3*a+2],u[3*b],c*u[3*b+1]+s*u[3*b+2]]; EI=1.018e6; mm=max(mm,abs(EI/L**2*(-6*q[0]-4*L*q[1]+6*q[2]-2*L*q[3])),abs(EI/L**2*(6*q[0]+2*L*q[1]-6*q[2]+4*L*q[3])))
    return dict(edge_bend_m=float(np.ptp(u[::3])/2),boom_moment_Nm=float(mm),thrust_each_side_N=Mt/2/r*1.,torque=Mt)
if __name__=='__main__':
    for N in (1,2,3,4,5): print(N,modes(N).round(4))
    print('5x5 middle missing',modes(5,missing=((2,2),)).round(4)); print('GJ 1e4',modes(5,GJ=1e4).round(4),'GJ 5e5',modes(5,GJ=5e5).round(4))
    for h in (2,4,6): a=4*(math.pi/2)/(h*3600)**2; print(h,'h',[(N,flip(N,a)) for N in (3,4,5)])
