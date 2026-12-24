# independent checks (numpy only): all-pairs smallest signed distance of optimiser outputs; exact bound; twisted hexagonal bundle
import numpy as np,sys
def gap(n,e):
    m=9e9;s=set()
    for k in range(len(n)-1):
        c=np.cross(n[k],n[k+1:]); w=((e[k]-e[k+1:])*c).sum(1)/np.linalg.norm(c,axis=1); m=min(m,abs(w).min()); s|=set(np.sign(w))
    return m,s
def bundle(K,w):
    R=int(2+K**.5); a,b=np.mgrid[-R:R+1,-R:R+1]; x=(a+.5*b+.25).ravel(); y=(b*.75**.5+.1443).ravel(); o=np.argsort(np.hypot(x,y))[:K]; x,y=x[o],y[o]; r=np.hypot(x,y).max(); x/=r;y/=r
    n=np.c_[-w*y,w*x,0*x+1]; n/=np.linalg.norm(n,axis=1)[:,None]; return n,np.c_[x,y,0*x]
if __name__=='__main__':
    for f in sys.argv[1:]:
        d=np.loadtxt(f); n,e=d[:,:3],d[:,3:]; K=len(n); g,s=gap(n,e)
        print('%s K=%d gap*sqrtK=%.4f signs %s max|e|=%.6f max|e.n|=%.1e max tilt %.2f ceiling %.4f'%(f.split('/')[-1],K,g*K**.5,s,np.linalg.norm(e,axis=1).max(),abs((n*e).sum(1)).max(),np.degrees(np.arccos(n[:,2].min())),2*K**.5/(K**.5-1)))
    for K in(100,1000,10000):
        for w in(.05,np.tan(np.radians(10)),np.tan(np.radians(30))): n,e=bundle(K,w); g,s=gap(n,e); print('twisted hex bundle K=%d largest tilt %.1f: %.4f signs %s'%(K,np.degrees(np.arctan(w)),g*K**.5,s))
