"""What the flattening of the Earth (J2,J3,J4) does. No Sun, Moon, drag, light pressure, tesserals. One core, ~2 min."""
import numpy as np
from scipy.integrate import solve_ivp
mu,R,J2,J3,J4=398600.4418,6378.137,1.08262668e-3,-2.5327e-6,-1.6196e-6
def rate(a,i,J=J2,Rb=R,m=mu,e=0): # apsidal drift, rad/day
    return .75*J*(Rb/(a*(1-e*e)))**2*np.sqrt(m/a**3)*86400*(5*np.cos(i)**2-1)
def tbreak(a,T,J=J2,Rb=R,m=mu):
    """days until neighbouring rings of the full same-size weave e=F sin t (all tilts to T) first touch:
       1+10 s^2 k t tan(w)-25 s^4 k^2 t^2 = 0, w=k t(4-5 s^2), k=.75 J2 (R/a)^2 n  (Theorem 7, form loses definiteness)"""
    k=.75*J*(Rb/a)**2*np.sqrt(m/a**3)*86400; s=np.sin(np.linspace(1e-3,T,400))
    x=np.linspace(0,1.5,30001)[:,None]; w=x*(4-5*s*s); f=1+10*s*s*x*np.tan(w)-25*s**4*x*x
    hit=(f<=0)|(np.abs(w)>=np.pi/2); return x[np.argmax(hit.any(1)),0]/k
print("apsidal drift (deg/day) and dv to cancel it for e=0.005 (m/s/yr, tangential, .5 v e dw):")
for name,h in (("550 km",550),("1200 km",1200),("GPS height 20200 km",20200),("GEO 35786 km",35786)):
    a=R+h; v=np.sqrt(mu/a)*1e3
    print("  %-20s"%name," ".join("i=%d: %+.3f / %.1f"%(i,np.degrees(rate(a,np.radians(i))),.5*v*.005*abs(rate(a,np.radians(i)))*365.25) for i in (0,30,53,98)),
          "| full weave to 80 deg touches after %.1f days"%tbreak(a,np.radians(80)), "| to 20 deg: %.1f"%tbreak(a,np.radians(20)))
mM,RM,JM=4902.8,1737.4,2.033e-4
print("  Moon 100 km (J2 only, mass lumps are worse): %.0f days"%tbreak(RM+100,np.radians(80),JM,RM,mM))
def acc(t,y):
    x,yy,z=y[:3]; r2=x*x+yy*yy+z*z; r=np.sqrt(r2); s=z/r; m=-mu/r2/r; q=R/r
    # zonal potential U=-(mu/r) sum J_n q^n P_n(s): a = radial + z part
    P=[0,0,.5*(3*s*s-1),.5*(5*s**3-3*s),.125*(35*s**4-30*s*s+3)]; dP=[0,0,3*s,.5*(15*s*s-3),.5*(35*s**3-15*s)]
    ar=0;az=0
    for n,J in ((2,J2),(3,J3),(4,J4)):
        c=mu/r2*J*q**n; ar+=c*((n+1)*P[n]+s*dP[n]); az-=c*dP[n]
    return [y[3],y[4],y[5],m*x+ar*x/r,m*yy+ar*yy/r,m*z+ar*z/r+az]
def run(i,e,a,O,days):
    n=np.array([np.sin(i)*np.sin(O),-np.sin(i)*np.cos(O),np.cos(i)]);N=np.array([np.cos(O),np.sin(O),0]);M=np.cross(n,N)
    r=a*(1-e); v=np.sqrt(mu/a*(1+e)/(1-e)); y=np.r_[r*N,v*M]; T=2*np.pi*np.sqrt(a**3/mu); out=[]
    for d in np.linspace(0,days,7):
        if d>0: y=solve_ivp(acc,(0,days/6*86400),y,method='DOP853',rtol=1e-9,atol=1e-7).y[:,-1]
        S=solve_ivp(acc,(0,2.2*T),y,method='DOP853',rtol=1e-10,atol=1e-8,dense_output=True); tt=np.linspace(0,2.2*T,20000); Y=S.sol(tt)
        # radius at climbing and sinking node: r_sink - r_climb = 2 a e cos w (the weave gap at the node line)
        z=Y[2]; k=np.where(z[:-1]*z[1:]<0)[0]; rr=np.linalg.norm(Y[:3,k],axis=0); up=z[k+1]>0
        out.append((d,rr[~up].mean()-rr[up].mean()))
    return out
a=R+1200
for i in (63.435,53.): print("  1200 km, e=.005, tilt %.1f: (day, r_sink-r_climb in km):"%i,[(round(d),round(g,1)) for d,g in run(np.radians(i),.005,a,0.,180)])
print("ring layer, one tilt 63.4 deg, a=7578 km, node gap of neighbouring planes 2 e cos(i) sin(pi/K)... exact 2F cos i tan(th/2), F=e/sin i:")
i=np.radians(63.435)
for e in (.005,.01,.02):
    for K in (12,24,48):
        th=2*np.arcsin(np.sin(i)*np.sin(np.pi/K*np.arange(1,K))); print("   e=%.3f K=%d: smallest %.1f km"%(e,K,7578*2*e/np.sin(i)*np.cos(i)*np.tan(th/2).min()),end=";")
    print()
a=R+650; w=abs(rate(a,np.radians(97.99))); nn=np.sqrt(mu/a**3)
print("cluster 650 km sun-synchronous: relative e/i phase drift %.2f deg/day; dv %.1f m/s/yr per km of a*delta_e"%(np.degrees(w),.5*nn*1000*w*365.25))
print("81 bodies in a disc of radius 1 km (radial/normal plane): hexagonal spacing about %.0f m"%(1000*np.sqrt(2*np.pi/np.sqrt(3)/81)))
