# Local lattice problem. Neighbour at offset v=(dr, r cos i dphi): gap=|k v1^2+v2^2|/sqrt(k^2 v1^2+v2^2), k=(di/dln r)/tan i.
# Delta(k) = smallest area of a lattice whose nonzero vectors all have gap>=1.  Also N(law)=int 2 pi r cos i dr/Delta(k), constant=sqrt N.
import numpy as np
from scipy.optimize import minimize
from scipy.interpolate import interp1d
def rad(t,k): c,s=np.cos(t)**2,np.sin(t)**2; return np.sqrt(k*k*c+s)/(k*c+s)
IJ=np.array([(i,j) for i in range(0,13) for j in range(-12,13) if (i>0 or j>0)])
def area(a,b,k):
    """scale the lattice spanned by unit direction a and b=(length ratio, angle) until all gaps>=1"""
    u=np.array([np.cos(a),np.sin(a)]); w=b[0]*np.array([np.cos(a+b[1]),np.sin(a+b[1])])
    V=IJ[:,:1]*u+IJ[:,1:]*w; g=(k*V[:,0]**2+V[:,1]**2)/np.sqrt(k*k*V[:,0]**2+V[:,1]**2)
    if not(.3<b[0]<3.4 and abs(np.sin(b[1]))>.25): return 9. # flat bases are other bases of lattices already covered
    return abs(b[0]*np.sin(b[1]))/g.min()**2
def Delta(k):
    best=(9e9,None)
    for a in np.linspace(0,np.pi,25)[:-1]:
        for ph in(.8,1.047,1.4):
            for q in(.8,1.,1.3):
                r=minimize(lambda x:area(x[0],(abs(x[1])+1e-9,x[2]),k),[a,q,ph],method='Nelder-Mead',options=dict(xatol=1e-9,fatol=1e-12,maxiter=900))
                if r.fun<best[0]: best=(r.fun,tuple(r.x))
    return best
if __name__=='__main__':
    ks=[1,.95,.9,.8,.7,.6,.5,.4,.3,.2,.1,.05,.02,.01]; D=[]
    for k in ks: d,x=Delta(k); D.append(d); print('k=%.2f Delta=%.5f ratio to hexagon %.5f  first angle %.1f deg, ratio %.4f, angle %.2f'%(k,d,d/(.75**.5),np.degrees(x[0])%180,x[1],np.degrees(x[2])),flush=True)
    np.savetxt('delta.txt',np.c_[ks,D],fmt='%.8f')
