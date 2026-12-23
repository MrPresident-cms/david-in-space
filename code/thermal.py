"""Temperatures of every main part in every step of the trip. SI inside, °C out. Kind: C calculated here, S from an earlier study in this project, U usual value for such parts, A our assumption."""
import json,math
sg=5.670374e-8; G=1361.; J=lambda T:T-273.15
path=json.load(open('./path.json'))['s']   # t s, height km, speed incl. Earth turning km/s, g
def rho(h):   # kg/m3, simple exponential layers (US standard atmosphere values at the nodes)
    tab=[(0,1.225),(5,.7364),(10,.4135),(15,.1948),(20,.0889),(30,.01841),(40,.003996),(50,.001027),(60,3.097e-4),(70,8.283e-5),(80,1.846e-5),(90,3.416e-6),(100,5.604e-7),(110,9.708e-8),(120,2.222e-8),(150,2.076e-9),(200,2.541e-10)]
    for (a,x),(b,y) in zip(tab,tab[1:]):
        if h<=b: return x*(y/x)**((max(h,a)-a)/(b-a))
    return 0
# 1. nose cone tip: Sutton-Graves heating into a 5 kg/m2 outer layer (cork and skin), radiating
T=293.; mx=T; hist=[]; fm=[]
import bisect
ts=[r[0] for r in path]
def at(t):
    i=min(len(path)-2,max(0,bisect.bisect(ts,t)-1)); a,b=path[i],path[i+1]; u=(t-a[0])/(b[0]-a[0]); return [x+(y-x)*u for x,y in zip(a,b)]
t=0.
while t<230:
    _,h,v,_g=at(t); va=max(0,(v**2-.383**2))**.5*1e3; r=rho(h); Rn=1.5
    Tair=max(200,288-6.5*min(h,11)); rec=Tair*(1+.18*(va/(20.05*Tair**.5))**2)
    q=1.74e-4*math.sqrt(r/Rn)*va**3 if h>25 else 0
    hc=min(120,.03*(r*va)**.8*.2) if h<=25 else 0
    T+=(.9*q+hc*(rec-T)-.85*sg*T**4*(1 if h>25 else .2)+(0 if h>25 else .2*.85*sg*288**4))/(5*1100)*.1; t+=.1; hist.append((t,h,J(T),q)); fm.append((h,.5*r*va**3))
tipQ=max(x[2] for x in hist if x[0]<70); tipM=max(x[2] for x in hist); fm120=min(fm,key=lambda x:abs(x[0]-115))[1]
# 2. film: absorbs 85%, both faces radiate (sum of emissivities 1.70); power that leaves as light or goes to the engines is taken off
def film(sun=G,out=0,ir=0,alb=0): return ((.85*(sun+alb)+.85*ir-out)/(1.70*sg))**.25
ir2000=237*(6371/8371)**2
CH=json.load(open('./design.json')); K=CH['chain']; A=CH['cells']; station=film(G*(1/.99)**2,K['gathered']*1e6/A); idle=film(G*(1/.99)**2,0)
small=film(G,.19*1361*443/1144,ir2000*.35); shadow=film(0,0,ir2000*.5)
# laser points on the film: heat of the small lasers, 1,600 or 400 graphite discs per m2 (10 g/m2 of graphite, about 5 um, 1500 W/mK) 
heat=(K['used']-K['gathered'])*1e6/A
def rise(n,kt=7.5e-3,r0=.5e-3): q=heat/n; return q/2/math.pi/kt*math.log(math.sqrt(1/n/math.pi)/r0)
# 3. parts behind the film see its back on one side and space on the other
behind=lambda F,Tf: (F*Tf**4)**.25
boom=behind(.5,station); wingoff=behind(.25,station); cover=behind(.09,station)
wing=273.15+CH['hot']['wing']; wingoff=273.15-30   # from the one model (sizemodel.js, heat): cold strip above the wings, 85% of the light. Idle: b=196 W/m2, about -31 C
out=dict(tip_maxq=tipQ,tip_max=tipM,free_molecular_at_115km=fm120,film_station_lasers_on=J(station),film_station_idle=J(idle),film_small_sail=J(small),film_in_shadow=J(shadow),heat_of_small_lasers_W_m2=heat,rise_400=rise(400),rise_1600=rise(1600),boom_behind_film=J(boom),wings_lasers_off=J(wingoff),wings_lasers_on=J(wing),cover=J(cover))
r=lambda x:int(round(x))
# part: [temperature per step], steps in the order of the simulator
S=['On the pad','Lift-off','Strongest air push','First stage falls away','Lid opens','Out of the rocket','Higher orbit','Engines out','Small sail','Let go','Slow climb','Whole film','Cooling wings','Laser cover']
sm,st,sl=r(J(small)),r(J(station)),r(J(idle)); hot=r(J(station)+rise(1600))
P=dict(
 cone=dict(name='Nose cone, tip',T=[20,20,r(tipQ),r(tipM),r(tipM),None,None,None,None,None,None,None,None,None],kind='C'),
 film=dict(name='Film',T=[20,20,20,20,18,10,5,0,sm,sm,sm,sl,sl,st],kind='C'),
 spot=dict(name='Small lasers on the film',T=[None]*13+[hot],kind='C'),
 boom=dict(name='Booms',T=[20,20,20,20,20,15,10,5,r(J(behind(.5,small))),r(J(behind(.5,small))),r(J(behind(.5,small))),r(J(boom)),r(J(boom)),r(J(boom))],kind='C'),
 core=dict(name='Core with computers',T=[20,20,20,21,21,20,20,20,20,20,22,20,20,24],kind='A'),
 argon=dict(name='Argon balls',T=[-185,-185,-185,-185,-185,-184,-184,-183,-182,-182,-178,-175,-175,-175],kind='S'),
 pod=dict(name='Argon engines',T=[20,20,20,20,18,12,8,5,10,10,420,20,20,15],kind='S'),
 wing=dict(name='Cooling wings',T=[20,20,20,20,18,10,5,0,-5,-5,-10,r(J(wingoff)),r(J(wingoff)),r(J(wing))],kind='C'),
 frame=dict(name='Laser frame',T=[20,20,20,20,19,15,12,10,5,5,5,5,5,45],kind='A'),
 cover=dict(name='Laser cover',T=[20,20,20,20,17,5,-10,-20,-40,-60,r(J(cover)),r(J(cover)),r(J(cover)),r(J(cover))],kind='C'),
 stage=dict(name='Kick stage engine',T=[20,20,20,20,20,15,1100,300,120,60,None,None,None,None],kind='U'),
 first=dict(name='First stage engines',T=[20,1000,1000,1000]+[None]*10,kind='U'),
 second=dict(name='Second stage engine',T=[20,20,20,1000,1000,200]+[None]*8,kind='U'))
json.dump(dict(steps=S,parts=P,results=out,note='C calculated, S earlier study in this project, U usual value for such parts, A assumption. Steady values except the nose cone tip.'),open('thermal.json','w'),indent=1,ensure_ascii=False)
for k,v in out.items(): print(k,round(v,2))
