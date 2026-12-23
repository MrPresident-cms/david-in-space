"""Python side of trip2.c. Concept sums only."""
import ctypes as ct,numpy as np,math,json,os,subprocess
H='./'; W=H+'trip_work/'; so=W+'trip2.so'
if not os.path.exists(so): os.makedirs(W,exist_ok=True); subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',so,H+'trip2.c','-lm'])
L=ct.CDLL(so); dp=ct.POINTER(ct.c_double); P=lambda a:a.ctypes.data_as(dp); d_=ct.c_double; i_=ct.c_int; l_=ct.c_long
L.init.argtypes=[d_,l_]; L.bodies.argtypes=[d_,dp]; L.sw.argtypes=[i_]*4; L.optics.argtypes=[d_,d_]
L.spiral.argtypes=[dp,dp,dp,l_,l_,dp]; L.spiral.restype=l_
L.fly.argtypes=[dp,d_,d_,i_,dp,d_,d_,d_,d_,d_,d_,dp,l_]; L.fly.restype=l_
L.many.argtypes=[dp,i_,d_,d_,i_,dp,d_,d_,d_,d_,d_,d_]; L.grad.argtypes=[dp,d_,d_,i_,dp,d_,d_,d_,d_,d_,dp,dp,dp]
D=86400.; GM=3.986004418e14; RE=6378137.; AU=1.495978707e11; GS=1.32712440018e20; VE=2500*9.80665
C=json.load(open('./calc.json')); DRY=C['dryM']*1e3; F74=C['T']; NEED=443.
EPOCH=10227.5  # days after 1 Jan 2000 12h: 1 Jan 2028 0h
L.init(EPOCH,24*365*14)
def bodies(t): o=np.zeros(6); L.bodies(t,P(o)); return o[:3],o[3:]
def sail_kw(S): return .2406*(S*S-144)          # 543 kW for 49 m, book 6.5
LOSS={3:(.09,.22),5:(.06,.15),10:(.04,.10)}     # share of power lost in 32 belt days, expected and three times stronger (book calc67; 10 um from radiation.json)
def spiral(S=55,arg=5000.,t0=0.,inc=28.5,raan=0.,u0=0.,lam=(.5,.5,.5,.5),w=0.,two=0,tilt=80.,stopapo=1e13,stopday=400.,loss=.06,F=F74,every=10**9,n=200000,dtf=.08,r0=RE+2e6,x0=None,m0=None,minlit=.9,rate=.15,k=None,stopr=1e13):
    q=np.array([t0,math.radians(inc),math.radians(raan),math.radians(u0),r0,m0 or DRY+arg,F,VE,k if k else sail_kw(S)/NEED*F74/F,S*S-144,loss,*lam,w,two,math.radians(tilt),stopapo,stopday,dtf,minlit,math.radians(rate),stopr]); out=np.zeros((n if every<10**9 else 3,14)); s=np.zeros(10)
    m=L.spiral(None if x0 is None else P(np.asarray(x0,float).copy()),P(q),P(out),len(out),every,P(s)); return out[:m],dict(belt=s[0],shadow_h=s[1],eng_h=s[2],turns=s[3],slew=s[4],slewacc=s[5],why=int(s[6]),dv=s[7],shadow_max=s[8],t=s[9])
_sp=spiral
def spiral(pause=None,**k):   # pause = (day, length): engines silent for some days, then the rule goes on
    if not pause: return _sp(**k)
    e=k.get('every',10**9); a=dict(k,stopday=pause[0],every=min(e,10**8) if e<10**9 else e); o,s=_sp(**a)
    if s['why']!=2: return _sp(**k)
    y=fly(o[-1][1:8],o[-1][0],pause[1]*D,A=k.get('S',55)**2-144.); t1=o[-1][0]+pause[1]*D; b=dict(k); b.pop('lam',0); kn=o[-1][12]
    o2,s2=_sp(**dict(k,x0=y[:6],m0=y[6],t0=t1,k=kn,stopday=k.get('stopday',400.)-pause[0]-pause[1])); 
    for q in ('belt','shadow_h','eng_h','turns','dv'): s2[q]+=s[q]
    return np.vstack([o[:-1],o2]),s2
def fly(y,t,T,u=None,N=None,F=F74,A=0.,fz=0.,dtf=.03,dtmax=7200.,out=0):
    y=np.array(y,float); y=np.r_[y,DRY] if len(y)==6 else y; o=np.zeros((max(out,1),8)); u=None if u is None else np.ascontiguousarray(u,float).ravel(); N=N or (len(u)//3 if u is not None else 1)
    n=L.fly(P(y),t,T,N,None if u is None else P(u),F,VE,A,fz,dtf,dtmax,P(o) if out else None,out); return (y,o[:n]) if out else y
def grad(y,t,T,u,F=F74,A=0.,dtf=.03,dtmax=7200.):
    u=np.ascontiguousarray(u,float).ravel(); N=len(u)//3; yN=np.zeros(7);Ju=np.zeros((7,3*N));Jy=np.zeros((7,7)); y=np.array(y,float); L.grad(P(y),t,T,N,P(u),F,VE,A,dtf,dtmax,P(yN),P(Ju),P(Jy)); return yN,Ju,Jy
def rot(t,r):   # place in the frame that turns with Earth and Sun: x towards the Sun, y along the ecliptic, z north
    S,_=bodies(t); a=math.atan2(S[1],S[0]); c,s=math.cos(a),math.sin(a); return np.array([c*r[0]+s*r[1],-s*r[0]+c*r[1],r[2]])
def frame(t):
    S,_=bodies(t); S2,_=bodies(t+600); S1,_=bodies(t-600); R=np.linalg.norm(S[:2]); a=math.atan2(S[1],S[0]); w=((S2[1]-S1[1])*S[0]-(S2[0]-S1[0])*S[1])/1200/R**2; dR=(np.linalg.norm(S2)-np.linalg.norm(S1))/1200; c,s=math.cos(a),math.sin(a); return np.array([[c,s,0],[-s,c,0],[0,0,1.]]),w,R,dR
def to_rot(t,y): M,w,R,dR=frame(t); r=M@y[:3]; v=M@y[3:6]-np.array([-w*r[1],w*r[0],0]); return r,v
def from_rot(t,r,v): M,w,R,dR=frame(t); return np.r_[M.T@r,M.T@(np.asarray(v)+np.array([-w*r[1],w*r[0],0]))]
L.driftmany.argtypes=[dp,i_,dp,d_,d_,d_,d_,d_,d_,dp,l_,dp]
def drift(Y,A,t0,days,skip=0.,dtf=.05,dtmax=43200.,rd=30.):
    Y=np.ascontiguousarray(np.array(Y,float)); k=len(Y); nr=int(days/rd)+2; rec=np.full((k,nr,3),np.nan); ret=np.zeros((k,6)); A=np.ascontiguousarray(np.broadcast_to(A,k),float); L.driftmany(P(Y),k,P(A),t0,days,skip,dtf,dtmax,rd,P(rec),nr,P(ret)); return rec,ret,Y
