import ctypes,numpy as np,math,json,sys
L=ctypes.CDLL('./assembly_work/orbit.so'); dp=ctypes.POINTER(ctypes.c_double); L.run.restype=ctypes.c_long
P=lambda a:a.ctypes.data_as(dp); GM=3.986004418e14; AG=42164170.; T0=9861.5+365  # 1 Jan 2028 or so, days after J2000 (2028-01-01 = 10226.5)
T0=10226.5
def run(el,days=366,dt=300.,am=3.82,law=1,every=12,t0=T0):
    n=int(days*86400/dt/every)+3; o=np.zeros(9*n); s=np.zeros(4); k=L.run(ctypes.c_double(t0),P(np.array(el,float)),ctypes.c_double(days),ctypes.c_double(dt),ctypes.c_double(am),law,P(o),ctypes.c_long(every),P(s)); return o[:9*k].reshape(k,9),s
def sun(t0=T0): s=np.zeros(3); L.sundir(ctypes.c_double(t0),P(s)); return s
def elem(o):
    r=o[:,1:4]; v=o[:,4:7]; rr=np.linalg.norm(r,axis=1); h=np.cross(r,v); hh=np.linalg.norm(h,axis=1); ev=np.cross(v,h)/GM-r/rr[:,None]; a=1/(2/rr-(v*v).sum(1)/GM); return a,ev,h/hh[:,None],rr
def lon(o): return np.unwrap(np.arctan2(o[:,2],o[:,1])-o[:,8])*180/math.pi
def start(e,i,Om,lam,t0=T0,a=AG):
    """perigee towards the Sun, mean longitude over the ground = lam (deg)"""
    i,Om=math.radians(i),math.radians(Om); s=sun(t0); N=np.array([math.cos(Om),math.sin(Om),0]); H=np.array([math.sin(Om)*math.sin(i),-math.cos(Om)*math.sin(i),math.cos(i)]); M=np.cross(H,N); w=math.atan2(s@M,s@N)
    g=math.radians((280.46061837+360.98564736629*t0)%360); Mm=math.radians(lam)+g-Om-w; Mm=(Mm+math.pi)%(2*math.pi)-math.pi; E=Mm
    for _ in range(50): E=E-(E-e*math.sin(E)-Mm)/(1-e*math.cos(E))
    nu=2*math.atan2(math.sqrt(1+e)*math.sin(E/2),math.sqrt(1-e)*math.cos(E/2)); return [a,e,i,Om,w,nu]
def tune(e,i,Om,lam,am,law=1,days=60,t0=T0):
    a=AG
    for _ in range(4):
        o,_s=run(start(e,i,Om,lam,t0,a),days,am=am,law=law,t0=t0); L_=lon(o); w=24; d1=L_[:w*2].mean(); d2=L_[-w*2:].mean(); rate=(d2-d1)/(days-2); a+=rate/360*AG*2/3   # east drift: go higher
    return a
def report(e,i,Om,lam,am,law=1,days=366,tn=True):
    a=tune(e,i,Om,lam,am,law) if tn else AG; o,s=run(start(e,i,Om,lam,a=a),days,am=am,law=law); A,ev,h,rr=elem(o); l=lon(o); d=24; k=len(l)//d; ld=l[:k*d].reshape(k,d); mid=ld.mean(1); rho=np.hypot(o[:,1],o[:,2]); 
    # fine distance to the ring of other satellites: 5-minute rows
    o2,s=run(start(e,i,Om,lam,a=a),days,am=am,law=law,every=1,dt=60.); rh=np.hypot(o2[:,1],o2[:,2]); dist=np.hypot(rh-AG,o2[:,3])/1e3; kk=len(dist)//1440; dm=dist[:kk*1440].reshape(kk,1440).min(1)
    z=o2[:,3]; c=np.where(z[:-1]*z[1:]<0)[0]; w=z[c]/(z[c]-z[c+1]); cr=np.abs(rh[c]*(1-w)+rh[c+1]*w-AG)/1e3; dy=np.minimum(c//1440,kk-1); np.minimum.at(dm,dy,cr)
    pole=math.degrees(math.acos(min(1,h[0]@h[-1]))); em=np.linalg.norm(ev,axis=1)
    return dict(a0_km=(a-AG)/1e3,e_start=e,e_min=float(em.min()),e_max=float(em.max()),inc_end=float(math.degrees(math.acos(h[-1][2]))),pole_drift_deg_y=pole,NS_ms_y=3074.7*math.radians(pole),lon_day_swing=float((ld.max(1)-ld.min(1)).max()/2),lon_mean_end=float(mid[-1]-mid[0]),lon_mean_range=float(mid.max()-mid.min()),r_low=float((rr.min()-AG)/1e3),r_high=float((rr.max()-AG)/1e3),ring_min_km=float(dm.min()),days_ring_100=int((dm<100).sum()),days_ring_500=int((dm<500).sum()),dark_h=s[0]/3600,dark_days=int(s[2]),dark_max_min=s[1]/60,srp_ms_y=s[3]*365.25/days)
if __name__=='__main__':
    f=lambda r:' '.join(f'{k}={v:.3g}' if isinstance(v,float) else f'{k}={v}' for k,v in r.items())
    a0=run(start(0,0.01,0,20),10)[1]
    for e in (0,.03,.036,.042): print('e',e,f(report(e,7.3,0,20,3.82)))
