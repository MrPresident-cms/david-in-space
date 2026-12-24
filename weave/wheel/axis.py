# From zero. (a) forces in the turning frame, (b) elastic tension, (c) axis stability map. Units: lap/2pi, wheel size a=1 orbit.
# Rigid thin disc: A=1 (about a diameter), C=2 (about the axis). s = spin, turns per lap.
import numpy as np, json
def kep(M,e):
    E=M
    for _ in range(30):E-=(E-e*np.sin(E)-M)/(1-e*np.cos(E))
    r=1-e*np.cos(E);return r,2*np.arctan2(np.sqrt(1+e)*np.sin(E/2),np.sqrt(1-e)*np.cos(E/2)),np.sqrt(1-e*e)/r**2
# state in the frame that turns with the Sun line: a,b = axis off the Sun line along the path / to the north, and their rates.
# push: torque C s nu' fixed in that frame (blind picture stands still as seen from the Sun; strength follows light ~1/r^2 ~ nu').
Z=np.array([0,0,1.])
def acc(t,n,v,s,e,g,k):
    r,nu,nd=kep(t,e);R=np.array([np.cos(nu),np.sin(nu),0]);Y=np.cross(Z,R)
    T=2*s*nd*Y+3/r**3*(R@n)*np.cross(R,n)
    if g:
        want=nd*np.cross(Z,n)+g*(R-n);T=T+2*s*g*(R-n)-k*np.cross(n,v-want)
    return -(v@v)*n+np.cross(T-2*s*v,n)
def step(t,n,v,dt,*p):
    f=lambda t,n,v:(v,acc(t,n,v,*p));a=f(t,n,v);b=f(t+dt/2,n+dt/2*a[0],v+dt/2*a[1]);c=f(t+dt/2,n+dt/2*b[0],v+dt/2*b[1]);d=f(t+dt,n+dt*c[0],v+dt*c[1])
    return n+dt/6*(a[0]+2*b[0]+2*c[0]+d[0]),v+dt/6*(a[1]+2*b[1]+2*c[1]+d[1])
def floquet(s,e,g=0,k=0,N=None):
    N=N or int(200+60*s);dt=2*np.pi/N;d=1e-5;c=[]
    def end(q):
        r,nu,nd=kep(0.,e);n=np.array([1,q[0],q[1]]);n/=np.linalg.norm(n);v=np.array([0,nd+q[2],q[3]]);v-=n*(v@n)
        for i in range(N):
            n,v=step(i*dt,n,v,dt,s,e,g,k);n/=np.linalg.norm(n);v-=n*(v@n)
        return np.array([n[1],n[2],v[1],v[2]])
    M=np.array([(end(d*np.eye(4)[i])-end(-d*np.eye(4)[i]))/(2*d) for i in range(4)]).T
    return max(abs(np.linalg.eigvals(M)))
def tension(s):
    # elastic isotropic disc (poisson 1/3 = triangular net), outward load a y, b z, a=s^2,b=s^2-1. smallest main stress / (R^2 s^2)
    # energy method with polynomials in the unit disc, plane stress, E=1
    from numpy.polynomial.legendre import leggauss
    p=1/3;g,w=leggauss(12);rr=(g+1)/2;wr=w/2*rr;th=np.arange(24)*2*np.pi/24;Y=np.outer(rr,np.cos(th)).ravel();ZZ=np.outer(rr,np.sin(th)).ravel();W=np.outer(wr,np.ones(24)).ravel()
    pw=[(i,j) for i in range(6) for j in range(6-i) if (i+j)%2==1];B=[]
    dd=lambda x,y,i,j:((i*x**(i-1)*y**j if i else 0*x),(j*x**i*y**(j-1) if j else 0*x))
    def rows(y,z):
        o=[]
        for c in (0,1):
            for i,j in pw:
                a,b=dd(y,z,i,j);o.append((a,0*a,b) if c==0 else (0*a,b,a))
        return np.array(o)
    D=np.array([[1,p,0],[p,1,0],[0,0,(1-p)/2]])/(1-p*p);G=rows(Y,ZZ);K=np.einsum('aiq,ij,bjq,q->ab',G,D,G,W)
    F=np.array([(W*s*s*Y*Y**i*ZZ**j).sum() for i,j in pw]+[(W*(s*s-1)*ZZ*Y**i*ZZ**j).sum() for i,j in pw])
    u=np.linalg.lstsq(K,F,rcond=1e-10)[0];q=np.linspace(0,.97,40);t=np.linspace(0,np.pi/2,31);y=np.outer(q,np.cos(t)).ravel();z=np.outer(q,np.sin(t)).ravel()
    S=np.einsum('ij,ajq,a->iq',D,rows(y,z),u);m=(S[0]+S[1])/2;d=np.hypot((S[0]-S[1])/2,S[2]);return (m-d).min()/s**2,(m+d).max()/s**2
if __name__=="__main__":
    J={}
    print("tension: spin, smallest and largest main stress /(density s^2 R^2)")
    for s in (1.05,1.2,1.4,1.5,1.6,1.8,2,3,5,10,20):
        a,b=tension(s);J.setdefault("tension",{})[s]=[a,b];print("  %5.2f %8.4f %8.4f"%(s,a,b))
    es=(0,.02,.05,.1,.15,.2);print("growth of a small error per lap, no feedback (1.00 = keeps its size)");print("  spin  "+" ".join("e=%-6.2f"%e for e in es))
    for s in (1.05,1.2,1.4,1.6,1.8,2,2.2,2.5,2.75,3,3.5,4,5,7,10,20):
        g=[floquet(s,e) for e in es];J.setdefault("growth",{})[s]=g;print("  %5.2f "%s+" ".join("%-8.3f"%x for x in g),flush=True)
    print("same with weak correcting push g=2 (axis comes back in 1/12 lap), nutation damping 4")
    for s in (1.05,1.2,1.5,2,3,5,10,20):
        g=[floquet(s,e,2.,4.) for e in es];J.setdefault("growth_fb",{})[s]=g;print("  %5.2f "%s+" ".join("%-8.1e"%x for x in g),flush=True)
    json.dump(J,open("axis.json","w"),indent=1)
