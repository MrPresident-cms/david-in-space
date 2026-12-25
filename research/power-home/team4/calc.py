# Team 4, small sums. No web, no files read. python3 calc.py
import numpy as np, json
out={}
yr=3.156e7; TW=600e18/yr/1e12
absorbed=240*5.1e14/1e12  # TW of sunlight the Earth keeps
f=lambda a,b,r: np.log(b/a)/np.log(1+r)
out['energy_now_TW']=round(TW,1); out['share_of_sun_percent']=round(100*TW/absorbed,4)
out['years_until']={f'{100*r:.1f}%':{'heat=1% of sunlight':round(f(TW,.01*absorbed,r)),'heat=all absorbed sunlight':round(f(TW,absorbed,r)),'whole Sun':round(f(TW,3.828e14,r))} for r in (.01,.017,.023)}
need=10e9*8.8e3/1e12; out['ten_billion_at_US_level_TW']=need; out['that_share_percent']=round(100*need/absorbed,3)
out['panels_land_million_km2 (all of it as electricity, 11 W/m2)']=round(need*1e12/11/1e12,1)
# rocket fuel of one 200 m wheel (7 t, 6.6 MW near Earth): 1,000 t methane lifts 100 t to low orbit; x6 for tankers to a high orbit
E=1e6*55.5e6/1e5*7000; out['launch_fuel_payback_days']={'low orbit':round(E/6.6e6/86400,1),'x6 with tankers':round(6*E/6.6e6/86400,1)}
# can heat ageing be made faster? Arrhenius from 200 C, activation energy is a guess
k=8.617e-5; out['faster_than_200C']={f'{Ea} eV':{T:round(float(np.exp(Ea/k*(1/473.15-1/(T+273.15)))),1) for T in (230,260,280)} for Ea in (.8,1.,1.2,1.5)}
# does the weave hold round the Earth? node drift from the flattened Earth
J2=1.08263e-3;Re=6378.137;mu=398600.4418
nd=lambda a,i,e=0: np.degrees(-1.5*np.sqrt(mu/a**3)*J2*(Re/(a*(1-e*e)))**2*np.cos(np.radians(i)))*86400
pd=lambda a,i,e=0: np.degrees(.75*np.sqrt(mu/a**3)*J2*(Re/(a*(1-e*e)))**2*(5*np.cos(np.radians(i))**2-1))*86400
for h in (550,1200,35786):
    a=Re+h; out[f'earth {h} km']={'node 50 deg (deg/day)':round(nd(a,50),3),'node 60 deg':round(nd(a,60),3),'closest point moves, 50 deg':round(pd(a,50),3),'days until closest point is 30 deg off':round(30/abs(pd(a,50)),1)}
# light curve of one ring
R=695700.;au=1.495979e8;a=.565*au;N=7708;s=2*np.pi*a/N;v=np.sqrt(1.32712e11/a);r=25000.;A=.866
P=2*np.pi*a/v; h=1000.
u1,u2=.40,.26; tot=np.pi*R*R*(1-u1/3-u2/6)
def I(x,y):
    m2=1-(x*x+y*y)/R/R; m=np.sqrt(np.clip(m2,0,1)); return np.where(m2>0,1-u1*(1-m)-u2*(1-m)**2,0)
def one(b,h=1000.):
    # loss from one wheel at x, on a fine grid; wheel = ellipse, short along the path (A) 
    x=np.arange(-R-2*r,R+2*r,h); c=np.arange(-r,r,h)+h/2; col=np.zeros_like(x)
    ker=[]
    L=np.zeros_like(x)
    for y in c:
        w=A*np.sqrt(r*r-y*y); row=I(x,b*R+y); C=np.concatenate([[0],np.cumsum(row)*h]); g=np.concatenate([x-h/2,[x[-1]+h/2]])
        L+= (np.interp(x+w,g,C)-np.interp(x-w,g,C))*h
    return x,L/tot
lc={}
for b in (0,.5,.9):
    for hh in (1000.,500.):
        x,L=one(b,hh); ph=np.arange(0,s,s/200); F=np.zeros_like(ph)
        for j in range(-20,21): F+=np.interp(ph+j*s,x,L,left=0,right=0)
        lc[f'b={b} h={hh:.0f}']={'one wheel ppm':round(1e6*L.max(),0),'full ring dip %':round(100*F.mean(),2),'ripple half height ppm':round(1e6*(F.max()-F.min())/2,2)}
out['ring']={'lap days':round(P/86400,1),'beat minutes':round(s/v/60,1),'one wheel crosses in hours':round(2*R/v/3600,1),'chance one ring is seen edge on %':round(100*R/a,2)}
out['light_curve']=lc
# the same for an unfinished ring: which share of rings of random tilt cross the star, seen from a random place
n=10000; i=np.arange(n)+.5; ct=1-(1-np.cos(np.radians(84)))*i/n; st=np.sqrt(1-ct**2); g=i*2.399963
nn=np.stack([st*np.cos(g),st*np.sin(g),ct],1); rng=np.random.default_rng(1); o=rng.normal(size=(2000,3)); o/=np.linalg.norm(o,axis=1)[:,None]
def sees(K):
    m=nn[np.linspace(0,n-1,K).astype(int)]; return round(100*float(np.mean((np.abs(o@m.T)<R/a).any(1))),1)
out['chance to see at least one ring cross, %']={K:sees(K) for K in (1,10,60,100,300,1000)}
# search: Kepler-like noise 30 ppm in 6 h, 4 years; TESS-like 200 ppm in 1 h, 27 days
se=lambda ppm,h0,H: round(ppm*np.sqrt(2*h0/H),2)
out['smallest ripple at 1 sigma, ppm']={'Kepler 4 yr, bright':se(30,6,4*8766),'TESS 27 days':se(200,1,27*24)}
json.dump(out,open('ground/team4/result.json','w'),indent=1); print(json.dumps(out,indent=1))
