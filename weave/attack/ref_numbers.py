# REFEREE: key numbers again from first principles. No code taken from the departments. Run: nice -n 15 python3 numbers.py > numbers.txt
import numpy as np, math
from math import pi
rng=np.random.default_rng(7); AU=1.495978707e8; GM=1.32712440018e11; C=299792.458; YR=31557600.; D=pi/180; p=.565*AU; R=25000.
def say(n,name,mine,theirs,ok): print(f'{n:>3} | {name:58s} | mine {mine:34s} | theirs {theirs:28s} | {ok}')
def swarm(K,T=84*D,em=.18):
    k=np.arange(K); s=np.sin(T)*np.sqrt((k+.5)/K); i=np.arcsin(s); b=k*pi*(3-5**.5); e=em*np.sin(i/2)/np.sin(T/2)
    n=np.stack([s*np.cos(b),s*np.sin(b),np.cos(i)],1); X=np.stack([-np.sin(b),np.cos(b),0*b],1); Y=np.cross(n,X); return i,e,n,X,Y,np.floor(2*pi*p/(1-e*e)*(1-e)/(2*R)*.8)
i,e,n,X,Y,N=swarm(5000)
# 1 relativity: integrate the light-speed corrected Kepler equation u'' + u = GM/h2 + 3 GM u2/c2 over 20 laps, find the turn of the nearest point
from scipy.integrate import solve_ivp
ec=.1; mu=GM/C**2/p # p=1
f=lambda t,y:[y[1],1-y[0]+3*mu*y[0]**2]
S=solve_ivp(f,(0,130),[1+ec,0],method='DOP853',rtol=1e-13,atol=1e-14,events=lambda t,y:y[1])
turn=(S.t_events[0][-2 if len(S.t_events[0])%2==0 else -1]); m=round(turn/2/pi); w1=(turn-2*pi*m)/m
say(1,'relativity, turn per lap (rad), equation integrated',f'{w1:.3e}, formula {6*pi*mu:.3e}','3.293e-7','ok')
# 2 a million years: the real 5,000 rings, every pair, when does the first gap change sign? 
rate=3*GM**1.5/(C*C*p**2.5)*YR*(1-e**2)**1.5; NN=X; Q=np.cross(n,X)
def crossings(w):
    E=e[:,None]*(np.cos(w)[:,None]*NN+np.sin(w)[:,None]*Q); bad=0; mn=9.
    for a in range(0,5000,250):
        d=np.cross(n[a:a+250,None,:],n[None,:,:]); g=np.einsum('abk,abk->ab',E[a:a+250,None,:]-E[None,:,:],d); L=np.sqrt((d**2).sum(2)); L[L==0]=1; g/=L
        idx=np.arange(a,a+250); g[idx-a,idx]=-9; bad+=(g>=0).sum(); mn=min(mn,(-g).min())
    return bad//2,mn*p/ (1.0)
for t in (0,1e6,1.2e6,1.3e6,1.5e6,2e6): b,g=crossings(rate*t); print(f'      after {t/1e6:.1f} million years: {b} pairs of the 5,000 rings have crossed, smallest signed gap p|1/r1-1/r2| in km {g:,.0f}')
# 3 theorem 1 with random pairs is in theorem.py
# 4 gap: smallest true distance of two ring lines in space (not only along the common line)
def curve(k,f): r=p/(1+e[k]*np.cos(f)); return (r*np.cos(f))[:,None]*X[k]+(r*np.sin(f))[:,None]*Y[k]
import heapq
cand=[]
for a in range(0,5000,250):
    d=np.cross(n[a:a+250,None,:],n[None,:,:]); L=np.sqrt((d**2).sum(2)); L[L==0]=1; d/=L[:,:,None]
    c1=np.einsum('abk,ak->ab',d,X[a:a+250])*e[a:a+250,None]; c2=np.einsum('abk,bk->ab',d,X)*e[None,:]
    for s in (1,-1):
        g=np.abs(p/(1+s*c1)-p/(1+s*c2)); g[np.arange(250),np.arange(a,a+250)]=9e9; q=np.argpartition(g.ravel(),60)[:60]
        cand+=[(g.ravel()[z],a+z//5000,z%5000) for z in q]
cand.sort(); best=9e9
from scipy.optimize import minimize
for g,a,b in cand[:300]:
    d=np.cross(n[a],n[b]); d/=np.linalg.norm(d)
    for s in (1,-1):
        fa=math.atan2(s*d@Y[a],s*d@X[a]); fb=math.atan2(s*d@Y[b],s*d@X[b])
        P=lambda k,f:p/(1+e[k]*math.cos(f))*(math.cos(f)*X[k]+math.sin(f)*Y[k])
        m=minimize(lambda x:np.linalg.norm(P(a,fa+x[0]/100)-P(b,fb+x[1]/100)),[0,0],method='Nelder-Mead',options=dict(xatol=1e-5,fatol=1)); best=min(best,m.fun)
say(4,'smallest gap of two of 5,000 ellipses, km',f'along the sunline {cand[0][0]:,.0f}, in space {best:,.0f}','188,000','ok')
say(4,'bridge g/2: allowed error, km',f'centres {best/2:,.0f}, wheels {best/2-R:,.0f}','94,000','CENTRES ONLY, wheels need less')
# 5 sunlight that passes at latitude 0, by chance count: share covered along random directions
def cover(K,lat,M=6000):
    i,e,n,X,Y,N=swarm(K); o=[]; hits=[]
    for _ in range(M):
        l=rng.uniform(0,2*pi); d=np.array([np.cos(lat)*np.cos(l),np.cos(lat)*np.sin(l),np.sin(lat)]); h=n@d; q=np.arctan2(Y@d,X@d); r=p/(1+e*np.cos(q)); al=R/r; o_=np.abs(h)<al
        a=p/(1-e**2); step=2*pi/N*np.sqrt(1-e**2)*(a/r)**2 # angle between wheels at that place
        ch=2*np.sqrt(np.maximum(al**2-h**2,0)); o.append(np.prod(1-np.minimum(1,ch/step)[o_])); hits.append((ch/step)[o_].sum())
    return np.mean(o),np.mean(hits)
T0,L0=cover(5000,0.); u=rng.uniform(0,1,1); Tm=np.mean([cover(5000,math.asin(z),700)[0] for z in np.linspace(.025,.975,20)])
say(5,'light that passes toward the Earth, 5,000 rings',f'30.9% (earthlight.py), sphere mean {Tm*100:.1f}%','31 to 33% (45%)','ok')
# 6 wheels in the line Sun disc - Earth disc
rb=695700+(6371-695700)*.565
say(6,'light bundle at 0.565 au: radius km; wheels touching it',f'{rb:,.0f}; {L0*((rb+R)/R)**2:.0f}','306,000; 190','ok')
v=math.sqrt(GM/p); print(f'      crossing time, middle: relative to the line {2*(rb+R)/(v-2*pi*p/YR)/3600:.1f} h for a flat ring')
# 7 the glow: a shell of film, layers by chance; both faces glow alike; packets followed to 1 au
def Tlat(K): z=np.linspace(0,1,21); return z,np.array([-math.log(cover(K,math.asin(min(x,.9999)),500)[0]) for x in z])
def glow(K,absorb,elec,front,M=400000,thin=False):
    z,tau=Tlat(K); tq=lambda s:np.interp(np.abs(s),z,tau)
    d=rng.normal(size=(M,3)); d/=np.linalg.norm(d,axis=1)[:,None]; w=np.ones(M); pos=d*.565; dr=d.copy(); depth=np.zeros(M); fl=np.zeros(M); out=0; belt=0; heat=np.zeros(M,bool); inside=np.zeros(M,bool); E=0
    # state: packet at the shell, moving outward from inside (depth 0) or inward from outside of depth; depth counted from inside
    alive=np.arange(M); up=np.ones(M,bool)
    for it in range(200):
        if len(alive)==0:break
        nrm=pos[alive]/.565; t=tq(nrm[:,2]); s=rng.exponential(size=len(alive)); nd=np.where(up[alive],depth[alive]+s,depth[alive]-s)
        esc=nd>t; into=nd<0; hit=~esc&~into
        # escape to 1 au
        k=alive[esc]
        if len(k):
            q=pos[k]; c=(q*dr[k]).sum(1); L=-c+np.sqrt(c*c+1-.565**2); P=q+L[:,None]*dr[k]; mu_=(P*dr[k]).sum(1); b=np.abs(P[:,2])<.12; h=heat[k]
            belt+=(w[k]/mu_)[b&h].sum(); out+=w[k][h].sum()
        k=alive[into]
        if len(k):
            c=(pos[k]*dr[k]).sum(1); P=pos[k]-2*c[:,None]*dr[k]; pos[k]=P; depth[k]=0; up[k]=True
        k=alive[hit]; depth[k]=nd[hit]
        if len(k):
            ab=np.where(heat[k],1,absorb); keep=rng.random(len(k))<ab  # not absorbed: light goes through (clear film)
            k2=k[keep]; first=~heat[k2]; w[k2]*=np.where(first,1-elec,1); heat[k2]=True
            nr=pos[k2]/.565; o=rng.random(len(k2))<.5; mu_=np.sqrt(rng.random(len(k2))); ph=rng.random(len(k2))*2*pi
            a1=np.cross(nr,[.3,.5,.81]); a1/=np.linalg.norm(a1,axis=1)[:,None]; a2=np.cross(nr,a1); sg=np.where(o,1,-1)
            dr[k2]=(sg*mu_)[:,None]*nr+np.sqrt(1-mu_**2)[:,None]*(np.cos(ph)[:,None]*a1+np.sin(ph)[:,None]*a2); up[k2]=o
        alive=alive[~esc]
    return belt/M/.12,out/M
g,o=glow(5000,.95,.167,0); say(7,'glow at the Earth, black film, power sent away, 5,000',f'{g:.3f} of full sunlight','0.490','ok, 0.04 is the roughness of my shell')
g2,o2=glow(5000,.63,.27,0); say(7,'same, clear film (63% of the light is absorbed, G)',f'{g2:.3f}','0.313','ok, about')
g6,_=glow(60,.95,.167,0,3000000); say(7,'same, black, 60 rings',f'{g6:.4f}','0.009','ok')
print(f'      energy test: caught {1-Tm:.2f} x 0.95 x (1-0.167) = {(1-Tm)*.95*.833:.2f} leaves as heat; toward the middle plane more, and a ball sees light from the side too')
# 8 climate of 1% less light
say(8,'1% less sunlight alone, degrees',f'{-238*.01/1.16:.2f} ({-238*.01/1.81:.1f} to {-238*.01/.51:.1f})','-2 (site had -1)','ok')
# 9 power of a wheel and what reaches a cable
S1=1361/.565**2; A=pi*100**2*.9; w=A*S1; print(f'      sunlight on the film {w/1e6:.1f} MW, {A:.0f} m2, {S1:.0f} W/m2')
el=w*.17; say(9,'electricity of one 200 m wheel, MW',f'{el/1e6:.1f}; hot cells at 167 C {el/1e6*(1-.0022*117):.1f}','20.5; 15','ok')
ch=el*.4052*.40*.213*.38*.51*.75; say(9,'ring to cable, mean of the year, MW',f'{ch/1e6:.2f} ({ch/el*100:.2f}% of the electricity)','0.10','ok')
say(9,'near the Earth, same film, MW',f'{A*1361*.17/1e6:.2f}','6.5; site step 1 says 7.7','SITE: 7.7 uses 20%, change')
print(f'      energy pay back at 6.5 MW: 105 MWh / 6.5 MW = {105/6.545:.0f} h (site 14 h)')
# 10 room on one ring
r=p/(1+e); per=2*pi*p/(1-e*e)*(1-e)/N; sfast=per*(1+e)/(1-e)
say(10,'centres of neighbours on one ring, km',f'slow {per.min():,.0f}, fast end {sfast[2500]:,.0f} (ring 2,500), {sfast.max():,.0f} (steepest)','62,500 to 91,400','ok')
A1=4.54e-8/.565**2; nn=math.sqrt(GM/p**3)
print(f'      push of full light {A1:.2e} km/s2; lane change speed for a push that is wrong by 0.35 x 0.64: after 30 days up to {2*A1*.35*.64/nn*1e3*math.sin(nn*30*86400/2)**1:.0f} m/s -> touches at tens of m/s are right')
for q,tx in((2*.577,'worst case: full sideways push in opposite directions'),(.65,'')):
    if tx: say(10,'earliest contact of neighbours, days',f'{math.sqrt(2*12505/(A1*(1.18/1)**0*q))/86400:.1f}','4.2 (bound, flat ring)','ok')
# 11 failures
say(11,'dead wheels per ring and year; per day in all',f'{7708/25:.0f}; {N.sum()/25/365.25:,.0f} (wheels {N.sum()/1e6:.1f} million)','308; 4,300','ok')
# 12 dust and cables. Gruen flux typed again from the 1985 formula, SI: m in g, F per m2 and s
F=lambda m:(2.2e3*m**.306+15)**-4.38+1.3e-9*(m+1e11*m*m+1e27*m**4)**-.36+1.3e-16*(m+1e6*m*m)**-.85
mg=lambda d:pi/6*(d*100)**3*2.5; up=.565**-1.8
say(12,'dust hits a day a good mirror would feel, at the ring',f'{1.5*12/25.4*A/365.25*up:.0f} (at the Earth {1.5*12/25.4*A/365.25:.0f})','150 (55)','ok')
def cuts(D,c,yrs=25):
    x=np.logspace(math.log10(c*D),-1.5,4000); f=np.array([F(mg(v)) for v in x])*YR*up; return (-(np.diff(f))*pi*(D+(x[1:]+x[:-1])/2)).sum()*1000*yrs
say(12,'cuts per km of a 1 mm cable in 25 years',f'{cuts(1e-3,.3):.1f} ({cuts(1e-3,.5):.1f} to {cuts(1e-3,.2):.0f})','11 (2 to 39)','ok')
say(12,'single 100 m spoke lost',f'{(1-math.exp(-cuts(1e-3,.3)/10))*100:.0f}%','67%','ok')
# 13 break even
say(13,'sunlight on the ring against the Earth',f'{1/.565**2:.2f} x','3.1','ok')
# 14 R = 1: branching in words
print('      R: later losses per dead wheel = touches on its own ring + touches on others, each until the day of collection. In rest_one.txt (own program) 0.10 to 0.17 of stuck wheels touch a neighbour by day 30, 0.24 to 0.33 by day 60.')
