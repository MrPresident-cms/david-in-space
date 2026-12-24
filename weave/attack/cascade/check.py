# Independent check of swarm.c: other language, other coordinates (plain Sun-centred x,y,z), other integrator (DOP853), no code shared.
# A dead wheel and its neighbours on plan, light = one constant mean share (no shadows, no planets), circular ring. Also the hand formula (Hill).
import numpy as np
from scipy.integrate import solve_ivp
GM=1.32712440018e11; AU=1.495978707e8; r=.565*AU; R=25000.; SP=62500.; day=86400.
B0=4.54e-6/.1*1e-3*AU**2; L=.64
def light(rr): return B0*L/rr**2
n=np.sqrt((GM-B0*L*.65)/r**3)
def fly(cdead,days=200,mode='face'):
    # mode face: always faces the Sun with push cdead. mode fixed: black both sides, axis fixed among the stars
    v=n*r
    def f(t,y):
        q=y[:2]; rr=np.hypot(*q); u=q/rr
        c=cdead if mode=='face' else cdead*abs(u[0]*1+u[1]*0)
        return [y[2],y[3],*(-GM/rr**2*u+light(rr)*c*u)]
    ts=np.arange(0,days*day,3600.)
    s=solve_ivp(f,(0,ts[-1]),[r,0,0,v],method='DOP853',rtol=1e-11,atol=1e-3,t_eval=ts)
    x,y=s.y[0],s.y[1]; rad=np.hypot(x,y); th=np.unwrap(np.arctan2(y,x))-n*ts
    return ts/day, rad-r, r*th, np.arctan2(y,x)
def touch(t,x,y,ang,mode,H=1000.):
    # first time the dead disc and a neighbour disc share a place. 2D cut through the ring plane is enough: discs are bars there
    prev={}
    for i in range(len(t)):
        tilt=ang[i] if mode=='fixed' else 0. # angle between dead axis and its sunline
        s=np.linspace(-R,R,201); px=x[i]-s*np.sin(tilt); py=y[i]+s*np.cos(tilt)
        k0=int(round(y[i]/SP))
        for k in range(k0-2,k0+3):
            if k==0: continue
            m=abs(py-k*SP)<R
            if not m.any(): prev[k]=0; continue
            lo,hi=px[m].min(),px[m].max()
            if lo<H and hi>-H: return t[i],k
            sd=1 if lo>0 else -1
            if prev.get(k,0)==-sd: return t[i],k
            prev[k]=sd
    return None,None
print('A/n^2 for push difference 1:',light(r)/n**2,'km; n per day',n*day)
for c,mode in [(.65,'face'),(.45,'face'),(.85,'face'),(1.,'face'),(.1,'face'),(1.6,'face'),(1.,'fixed'),(.1,'fixed')]:
    t,x,y,a=fly(c,mode=mode); i5,i10=5*24,10*24
    A=light(r)*(c-.65); tt=t*day; xh=A/n**2*(1-np.cos(n*tt)); yh=-2*A/n**2*(n*tt-np.sin(n*tt))
    j=np.argmax(abs(y)>12500) if (abs(y)>12500).any() else -1
    print(f'{mode} push {c}: 5 d {x[i5]:.0f}/{y[i5]:.0f} km, 10 d {x[i10]:.0f}/{y[i10]:.0f} (hand {xh[i10]:.0f}/{yh[i10]:.0f}) | rims overlap from day {t[j]:.1f}, then {x[j]:.0f} km in or out | farthest in/out {x.min():.0f}/{x.max():.0f} | first touch {touch(t,x,y,a,mode)}')
