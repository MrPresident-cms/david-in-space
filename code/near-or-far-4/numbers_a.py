"""Every calculated number of 'Near or far?', draft 4. Needs ../model (MODEL's cell physics). One core, about 20 s."""
import os,sys,json; os.environ['OMP_NUM_THREADS']='1'
import numpy as np
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(H,'../model')); import model as M
L1=.98997
def K(x,g=.0022,T0=320.,Tm=450.): C=min(1/x**2,(Tm/T0)**4,(.8*(1+1/(g*T0)))**4); return C*(1-g*T0*(C**.25-1))
o={}
o['K_L1']=K(L1); o['eps_min']={f'{x} au, f={f}':[f/K(x),f/K(x,Tm=423.)] for x in (L1,.7233,.5) for f in (.95,.64,.99)}
o['K_423']=K(.3,Tm=423.); o['tilt starts at au, 450/423']=[(320/450)**2,(320/423)**2]
o['L1 band f .90 to .99']=[.90/K(L1),.99/K(L1)]
g=.0022; o['450 K, loss counted from 301 K']=.95/((450/320)**4*(1-g*(450-301.15))/(1-g*(320-301.15)))
s=.85*.90*.60*.91*.97*.85/.90; o['sender']=s; e=s*.645*.213; o['kept, relay as drawn']=e; o['G L1']=o['K_L1']*e/.95; o['G .5']=K(.5)*e/.95; o['ceiling with all light caught']=o['K_L1']*s*.213/.95
gp=.95*.70*.90*.95*.689; o['good parts']=[gp,o['K_L1']*gp/.95]; xs=np.linspace(.3,1,70001); o['good parts cross at au']=float(xs[np.array([K(x)*gp/.95 for x in xs[::50]]).repeat(50)[:70001]>1].max())
o['microwave sender x element']=.351*.82; o['laser: rest must keep, f .95 / .64']=[.95/K(L1)/.689,.64/K(L1)/.689]
o['Mars']=[1/1.5237**2*a for a in (.122,.235,.416,.801)]
# spacecraft
R=[('Dawn, design',3.0,10300,1300,.0022),('Dawn, early estimate',3.0,10500,1400,.0022),('Rosetta',3.4,7100,850,.0045),('Rosetta',5.25,7100,400,.0045),('Juno, early plan',5.5,9600,414,.0022),('Juno, 486 W',5.44,14000,486,.0022),('Juno, 435 W',5.44,14000,435,.0022)]
o['craft']=[(n,x,round(b/a,4),round(K(x,g),4),round(K(x,g)/(b/a)-1,3),round(1/x**2/(b/a)-1,3)) for n,x,a,b,g in R]; o['Rosetta with .22']=[K(3.4)/(850/7100)-1,K(5.25)/(400/7100)-1]
# receiver size at 0.5 au: Gaussian beam, share caught 0.645 by a round-equivalent plate of 616 m at 0.01003 au; own integral over the circle
ph=(np.arange(200000)+.5)*np.pi/200000; d=np.sqrt(1+.25-np.cos(ph)); d1=1-L1
f=lambda w: np.mean(1-(1-.645)**((w/616*d1/d)**2)); lo,hi=616.,1e6
for _ in range(80): m=(lo+hi)/2; lo,hi=(m,hi) if f(m)<.645 else (lo,m)
o['receiver at .5 au']=dict(width_km=hi/1e3,times=hi/616,area_km2=hi*hi/1e6,collectors=hi*hi/41881,catch_same_relay=f(616.),nearest_only_km=616*.5/d1/1e3,farthest_km=616*1.5/d1/1e3)
c=M.CELLS['space 3-layer']; t=M.CELLS['thin film']; q=[.5,.7233,L1]
o['cell model K']={n:M.K_physics(q,a,320.,T)['K'].tolist() for n,a,T in (('space 450',c,450.),('space 423',c,423.),('thin film',t,450.))}
o['cell model eps_min']={n:[.95/k for k in v] for n,v in o['cell model K'].items()}
json.dump(o,open(os.path.join(H,'numbers_a.json'),'w'),indent=1,default=float)
if __name__=='__main__': print(json.dumps(o,indent=1,default=float))
