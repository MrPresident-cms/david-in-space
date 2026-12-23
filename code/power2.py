"""Group power: relay near Earth, field on the ground, light for the Moon, repairs, crawler rail, who pays. Run: python3 power2.py
Every range is our own assumption unless a source is named in power.json. Results go to power2_results.json"""
import json, math, numpy as np
from scipy.integrate import quad
HERE='./'; C=json.load(open('./calc.json')); J={}
pi=np.pi; S=5.670374e-8; c0=299792458.; g0=9.80665; MU=3.986004418e14; RE=6.378e6; AG=42164e3; N=200000; r=np.random.default_rng(20261223)
U=lambda a,b,n=N:r.uniform(a,b,n); LU=lambda a,b,n=N:np.exp(r.uniform(np.log(a),np.log(b),n)); q=lambda x:[float(f'{v:.3g}') for v in np.percentile(x,[5,50,95])]
def p(k,v,u=''):
    J[k]=v; print(f'{k:88s} '+(f'{v:.4g}' if isinstance(v,(int,float,np.floating)) else str(v))+' '+u)
def H(t): print('\n=== '+t)
# ------------------------------------------------------------------ the light link, same frame as the book (4 m, 19 units, steps 1 / 0.7 / 0.3)
lam=1.064e-6; RL=1.5e9; LV=(1,.7,.3); UN=[(a,b) for a in range(-2,3) for b in range(-2,3) if abs(a+b)<=2]; RING=np.array([max(abs(a),abs(b),abs(a+b)) for a,b in UN])
n_=300; Y_,X_=np.mgrid[-1:1:n_*1j,-1:1:n_*1j]*2.3; MK=[]
for a,b in UN: X=abs(X_-a*np.sqrt(3)/2); Y=abs(Y_-(b+a/2)); MK.append((Y<.495)&(X*np.sqrt(3)/2+Y/2<.495))
def share(W,D=4.,R=RL,dead=()):
    m=np.zeros((n_,n_))
    for i,k in enumerate(MK):
        if i not in dead: m[k]=np.sqrt(LV[RING[i]])
    dx=D/5*(4.6/(n_-1)); g=(np.arange(61)-30)/60*W; u=(np.arange(n_)-n_/2)*dx; A=np.exp(-2j*pi*np.outer(g,u)/(lam*R)); E=A@m@A.T
    return float((abs(E)**2).sum()*(W/60)**2*dx**4/(lam*R)**2/((m**2).sum()*dx**2))
H('A. light from one collector'); Afilm=245.**2; sent=1361*Afilm*.95*.2*.9*.6*.97*.85/1e6; p('light sent by one collector, MW',sent); full=share(1026.); K=.78/full; p('perfect share on 1,026 m',full); p('all losses together (from the book, 78% lands)',K)
# check of K: the 78% is the middle of 400,000 runs of the link team (research/solve/laserlink_calc.py), not a free choice. The parts: errors of the light wave 30 to 60 nm, shaking, optics
rk=np.random.default_rng(5); kn,kj,ko=rk.uniform(30,60,N),rk.uniform(1,7,N)*4.848e-9,rk.uniform(.96,.99,N); Kp=lambda nm:np.exp(-(2*pi*nm*1e-9/lam)**2)*np.exp(-(kj/(lam/4*.45))**2)*ko
p('  the same from its parts [5, 50, 95 of 100]',q(Kp(kn))); p('  share that lands if the correcting mirror fails (80 to 140 nm), %',q(100*full*Kp(rk.uniform(80,140,N))))
rel=lambda W:K*share(W)
# ------------------------------------------------------------------ day round of a relay: light comes from the Sun side, the ground is somewhere else each hour
psi=np.linspace(0,2*pi,1441)[:-1]          # angle between the direction of the light source and the direction of the Earth, seen from the relay
two=np.maximum(abs(np.sin(psi/2)),abs(np.cos(psi/2)))
one=abs(np.sin(psi/2))                       # one face catches, the other sends; best turn is half way
p('plate with one job on each face: light it still catches, mean of the day, %',float(one.mean()*100)); p('  and hours a day with less than half',float((one<.5).mean()*24)); p('plate with both jobs on both faces: mean / worst, %',[float(two.mean()*100),float(two.min()*100)])
# a turned plate is also a narrower antenna in one direction, so its radio beam gets wider there. Seen for the plate with both jobs on both faces
ga=lambda c:np.array([2*quad(lambda x:np.sinc(x)**2,0,v)[0] for v in np.atleast_1d(c)]); xs_=np.linspace(.6,1,81)
for z_,nm_ in((1.,'full field'),(.5,'field of half the width')): cut_=two*np.interp(two,xs_,ga(xs_*z_))/ga(z_)[0]; p(f'  with the narrower antenna counted, {nm_}: mean / worst, %',[float(cut_.mean()*100),float(cut_.min()*100)])
p('  middle of the radio beam, mean of the day against the best hour, %',float((two**2).mean()*100))
# ground field
f0=5.8e9; lr=c0/f0; lat=math.radians(35); Rs=math.sqrt(AG**2+RE**2-2*AG*RE*math.cos(lat)); el=math.degrees(math.asin((AG*math.cos(lat)-RE)/Rs)); p('distance relay to the field at 35 degrees north, km',Rs/1e3); p('height of the relay over the horizon there, degrees',el)
def cap(w,D): return (2*quad(lambda x:np.sinc(x)**2,0,D*w/2/(lr*Rs),limit=300)[0])**2
chainR=.5*.6; rows=[]
H('B. relay sizes for 24 collectors, light only (laser cells, no sunlight used)')
for n,W in((1,245.),(4,490.),(9,735.),(16,980.),(17.5,1026.),(25,1225.)):
    s=rel(W); land=24*sent*s; rf=land*chainR; null=2*lr*Rs/W; peak=rf*1e6*W*W/(lr*Rs)**2; a={}
    for z in(.5,1.): a[z]=(z*null,rf*cap(z*null,W)*.976*.74,(z*null)**2/math.sin(math.radians(el))/1e6)
    e_sun=1361*W*W*.95*.2/1e6; rf_sun=e_sun*.9*.6; rows.append([n,W,s*100,land,land*.5,rf,a[1.][1],null,a[1.][2],a[.5][1],a[.5][2],peak,land*1e6/W/W,e_sun,rf_sun*cap(null,W)*.976*.74,rf_sun*1e6*W*W/(lr*Rs)**2])
    print(f'{n:5} panels {W:6.0f} m: lands {s*100:4.1f}% = {land:5.1f} MW, {land*1e6/W/W:5.0f} W/m2 | grid {a[1.][1]:5.1f} MW on field {null/1e3:4.1f} km wide, {a[1.][2]:5.1f} km2 land (half wide: {a[.5][1]:4.1f} MW, {a[.5][2]:4.1f} km2) | middle {peak:5.1f} W/m2 || same plate with solar cells: {e_sun:5.0f} MW electric, grid {rows[-1][14]:5.1f} MW, middle {rows[-1][15]:5.1f} W/m2')
J['sizes']=dict(columns=['panels','width m','lands %','light on relay MW','electric MW','microwaves MW','grid MW full field','field width km','field land km2','grid MW half width field','land km2 half width','middle of beam W/m2','light W/m2 on relay','electric from sunlight on the same plate MW','grid from sunlight MW','middle of that beam W/m2'],rows=rows)
R16=next(x for x in rows if x[0]==16); per=sent*rel(980)*.5; p('one collector gives the 980 m relay, MW electric',per); p('sunlight on the same relay gives, MW electric',R16[13]); p('collectors needed before laser light beats sunlight on that relay',R16[13]/per); p('  sunlight / light of 24 collectors, electric',R16[13]/(24*per))
p('grid MW, all day mean with both jobs on both faces: 24 collectors / the relay alone in the Sun',[R16[6]*two.mean()*.975,R16[14]*two.mean()*.975])
# ------------------------------------------------------------------ weight of one panel of 245 m
H('C. weight, flights, way up'); A=59987.; M=C['mass']
cells=U(20,35)*2; rf_=U(25,70)*2; heat=U(5,15); st=(M['booms']+M['core']+M['control']+M['tanks'])*1e6/A*U(1.0,1.6); en=M['engines']*1e6/A*.5*U(1,1.6); dry=(cells+rf_+heat+st+en)*1.2*A/1e6
p('one panel, g/m2 with 20% reserve [5, 50, 95 of 100]',q(dry*1e6/A)); p('one panel, t dry with reserve',q(dry)); p('16 panels, t',q(16*dry)); p('for comparison NASA 2024 designs: kg for each kW at the grid',[5.9e6/2e6,1e7/2e6])
v0=math.sqrt(MU/(RE+2000e3)); v1=math.sqrt(MU/AG)
for di in(0,28.5): 
    dv=math.sqrt(v0*v0+v1*v1-2*v0*v1*math.cos(pi/2*math.radians(di))); ar=dry*(math.exp(dv/2500/g0)-1); wet=dry+ar; days=(dry+ar/2)*1e3*dv/(C['T']*.5)/86400; p(f'2,000 km to 35,786 km, change of tilt {di} deg: m/s',dv); p('  argon, t',q(ar)); p('  at lift-off without stage, t',q(wet)); p('  fits the 19.4 t place of a collector, share of runs %',float(np.mean(wet<=C['wet'])*100)); p('  days with 44 engines',q(days))
vol=7.4*4/4; p('room of the four film spools now, m3',4*pi*(.66**2-.15**2)*1.35); p('  layer that fits, mm',4*pi*(.66**2-.15**2)*1.35/A*1e3); room=4*pi*(.66**2-.15**2)*1.35+pi*2.015**2*.8+8*2.*.85*.8; p('  with the room of laser frame and wings too, m3 (layer in mm)',[room,room/A*1e3])
# ------------------------------------------------------------------ flying: push of light, turning, heat, Earth in the way
H('D. where it flies and what it feels'); W=980.; m16=np.median(16*dry)*1e3; F=4.56e-6*1.3*W*W*two.mean(); a=F/m16; p('push of sunlight, N',F); p('  speed change a year if fully held, m/s',a*3.156e7); p('  argon a year for that, t',m16*(1-math.exp(-a*3.156e7/2500/g0))/1e3); e=1.5*a/v1/(2*pi/3.156e7); p('  or let the orbit become a little oval that follows the Sun: ovalness',e); p('    then it swings east and west by, degrees',math.degrees(2*e)); p('    and up and down by, km',e*AG/1e3)
I=m16*W*W/12; 
for h in(1.,2.): tq=4*(pi/2)/(h*3600)**2*I; p(f'quarter turn in {h:g} h, twice a day: torque N m / push at the edge N',[tq,tq/W]); p('   argon a year, t',tq/W*h*3600*2*365/2500/g0/1e3)
eps=.85
T=lambda qin:(qin/(2*eps*S))**.25-273.15
p('relay heat, C: only laser light of 24, dark side',T(110*.7)); p('  sunlight and laser light, all cells of the dark colour .85, making power',T(1361*.85+110-(110*.5*.6))); p('  the same, solar cells work, 258 W/m2 out of which 60% leaves',T(1361*.85-258*.9*.6)); p('  nobody takes the power',T(1361*.85+110)); p('laser light is this share of the sunlight on the relay, %',R16[12]/1361*100)
def cross(inc,mar=1000e3,raan=0):
    t=np.linspace(0,2*pi,1440,endpoint=False); L=np.linspace(0,2*pi,366)[:-1]; ob=math.radians(23.44); i=math.radians(inc); u1=np.array([math.cos(raan),math.sin(raan),0]); u2=np.array([-math.sin(raan)*math.cos(i),math.cos(raan)*math.cos(i),math.sin(i)]); P=np.outer(np.cos(t),u1)+np.outer(np.sin(t),u2); f=[];dmax=0;days=0
    for l in L:
        s=np.array([math.cos(l),math.sin(l)*math.cos(ob),math.sin(l)*math.sin(ob)]); al=P@s; d=np.sqrt(np.maximum(0,1-al**2))*AG; b=d<RE+mar; f.append(b.mean()); days+=b.any(); dmax=max(dmax,b.sum()/1440*1436/2)
    return float(np.mean(f)*100),int(days),float(dmax)
for nm,i,ra in(('ring over the equator',0,0),('tilted 20 deg',20,0),('tilted 20 deg, turned a quarter',20,pi/2),('tilted 60 deg',60,0)): x=cross(i,raan=ra); p(f'light off, {nm}: % of the year / days / longest gap minutes',list(x))
hrs=cross(0)[2]/60; p('ground battery for the longest gap at 21 MW, with 10% loss, MWh',21.1*hrs/.9); p('energy lost in a year, GWh',21.1*cross(0)[0]/100*8.766)
sold_=21.1*two.mean()*.975*8766; p('24 collectors: energy sold in a year, GWh',sold_/1e3); p('  worth at $104 for a MWh, million $ a year',sold_*104/1e6); fld=R16[8]; p('  field alone at $30 to 100 for a m2, million $',[fld*30,fld*100]); p('  field: years of all sales to pay the field alone',[fld*30/(sold_*104/1e6),fld*100/(sold_*104/1e6)]); p('  mean power for each m2 of land, W (solar farm there about 8 to 12 day and night)',21.1e6*two.mean()/fld/1e6)
p('first small field, 300 x 300 m facing the beam, in the middle, MW to the grid',R16[11]*9e4*.74/1e6)
p('test panel 245 m on 1.5 million km link, one collector: light MW / W per m2 / electric kW',[sent*rel(245),sent*rel(245)*1e6/A,sent*rel(245)*500])
# ways, runs: MW at the grid (day mean) for each tonne dry at work
H('E. ways side by side, random runs'); et=U(.8,1.1); wl=C['dryM']*LU(1.0,1.35); w16=16*dry; gL=R16[6]*two.mean()*.975*U(.70,.83)/.78*U(.8,1.15); gS=R16[14]*two.mean()*.975*U(.75,1.15)
res={'24 collectors and 16 panels, light only':(gL,24*wl+w16,12+8),'24 collectors and 9 panels, light only':(gL*rows[2][6]/R16[6],24*wl+9*dry,12+5),'16 panels alone, sunlight, no collectors':(gS,w16*1.0,8),'24 collectors and 16 panels, both kinds of light':(gL+gS,24*wl+w16,20)}
for k,(g,w,fl) in res.items(): p(k+': grid MW',q(g)); p('   t dry',q(w)); p('   W for each kg',q(g*1e3/w)); p('   flights with two on each, MW a flight',[fl,float(np.median(g)/fl)])
p('16 panels alone beat 24 collectors with 16 panels in W for each kg, share of runs %',float(np.mean(gS/w16>gL/(24*wl+w16))*100))
two_ = (U(20,35)+U(5,15)+st+en)*1.2+(U(25,70)+U(5,15)+st+en)*1.2; p('two plates and a turning joint (one looks at the Sun, one at the Earth), t for 980 m',q(two_*980**2/1e6)); p('   grid MW all day from 24 collectors',R16[6]*.975); p('   against 16 double panels: W for each kg of relay',[float(np.median(R16[6]*.975e9/(two_*980**2/1e3))/1e3),float(np.median(R16[6]*two.mean()*.975e6/(w16*1e3)))])
p('one more collector adds at the grid MW / for each t dry kW',[R16[6]/24,R16[6]/24*1e3/C['dryM']]); p('one more double panel in the Sun adds MW / for each t dry kW',[R16[14]/16*two.mean(),float(np.median(R16[14]/16*two.mean()*1e3/dry))])
for x in rows[1:5]: p(f'collectors before laser light beats sunlight on a relay of {x[1]:.0f} m',x[13]/(x[4]/24))
t_=np.arange(0,4200,5.); Tc=320.; ch_=.269*900; EIR=240*(6378/42164)**2*.85
for _ in t_: Tc+=5*(EIR-2*eps*S*Tc**4)/ch_
p('film of the relay after 70 minutes in the shadow of the Earth, C',Tc-273.15)
p('four panels: first small field 300 x 300 m, sunlight, MW at 60% there',rows[1][15]*9e4*.6/1e6)
# ------------------------------------------------------------------ Moon
H('F. light for the Moon'); Rm=6e7; spot=lambda D,R=Rm:2*lam*R/D
for D in(1.,2.,4.): p(f'light spot from 60,000 km with a frame of {D:g} m, m',spot(D))
ch=.95*.2*.9*.6*.97*.85*1361; p('light out for each m2 of our film, W',ch)
def moon(kW,D=4.,n=N,bought=False):
    ld=U(.65,.80,n); ce=U(.40,.55,n); light=kW/ld/ce; side=np.sqrt(light*1e3/(ch*U(.85,1.05,n))) if not bought else np.sqrt(light/U(.35,.45,n)*1e3/(1361*.95*.2*.9)); a=side**2
    film=a*.0853; bo=4*side*.707*1.33*1.0+U(80,200,n); core=U(300,700,n); fr=760*U(1,1.6,n)*(D/4)**2; las=light*(U(3,8,n) if bought else U(.2,1.,n)); hot=light*(U(1.2,1.8,n) if bought else U(.15,.25,n)); wing=hot/1.45*U(2.5,5,n)*(1.3 if bought else 1); eng=U(300,600,n); con=U(245,500,n); dry=(film+bo+core+fr+las+wing+eng+con+U(100,250,n))*1.25; wet=dry*math.exp(7000/2500/g0)
    rs=U(1.2,1.6,n)*spot(D); rec=rs**2*U(.3,1.5,n)+kW*1e3/U(100,300,n); return dict(light=light,side=side,dry=dry,wet=wet,rs=rs,rec=rec,peak=light*1e3/(lam*Rm/D)**2,mean=light*ld*1e3/rs**2)
land=LU(1e5,1.2e6)
for kW in(10,30,100):
    for b in(False,True):
        x=moon(kW,bought=b); print(f'-- {kW} kW,','bought lasers' if b else 'our film with small lasers'); T_=f'{kW} kW {"bought" if b else "film"}: '
        for k in('light','side','dry','wet','rs','rec','peak','mean'): p(T_+dict(light='light sent kW',side='sail width m',dry='sender dry t',wet='sender at 2,000 km t',rs='receiver width m',rec='receiver landed t',peak='strongest light W/m2',mean='mean light W/m2')[k],q(x[k]/(1e3 if k in('dry','wet','rec') else 1)))
    bt=lambda h:h*kW/U(180,280)/U(.75,.9); fc=lambda h:h*kW/LU(300,700)+kW*U(.02,.06)*1
    p(f'{kW} kW: battery for the whole night 354 h, t',q(bt(354))); p('   gas fuel cells and tanks for 354 h, t',q(fc(354))); p('   battery for 100 h (a high place near the pole), t',q(bt(100)))
    rx={10:U(1.5,4),30:U(3,7),100:U(10,15)}[kW]; p('   small reactor, t (assumed)',q(rx)); rc=moon(kW)['rec']/1e3; p('   receiver lighter than reactor / fuel cells / battery 100 h, share of runs %',[float(np.mean(rc<rx)*100),float(np.mean(rc<fc(354))*100),float(np.mean(rc<bt(100))*100)])
    k0=2*(moon(kW)['wet']*(LU(2e4,1e5)+LU(3e3,2e4)))/1e9+moon(kW)['rec']*(land+LU(5e3,3e4))/1e9+U(.3,1.); p('   two senders, one receiver, development, billion $',q(k0)); rcst=LU(1.,4)*(kW/100)**.4+rx*1e3*land/1e9; p('   reactor with development, billion $',q(rcst)); p('   beam cheaper than reactor, % of runs',float(np.mean(k0<rcst)*100))
p('small sail of the book 49 m: light it could send, kW',49**2*ch/1e3); p('   power on the Moon from it, kW',q(49**2*ch/1e3*U(.65,.8)*U(.4,.55)*U(.85,1.05)))
p('light on 2 m2 of a small lander in the spot of the 30 kW light craft, W electric',q(moon(10)['mean']*2*U(.3,.5))); p('NASA 2023 study: from 800 km, 3 kW laser, 1.6 m receiver, W on the lander',640)
for la in(0,30,60,75,90): R=1737.; d=58000.; b=math.radians(la); el_=math.degrees(math.atan2(d*math.cos(b)+R*math.cos(b)-R if False else (d+R)*math.cos(b)-R,(d+R)*math.sin(b))); p(f'craft between Earth and Moon seen from {la} deg latitude: degrees over the horizon',el_)
p('receiver for 100 kW under the 3 t of one Blue Moon Mark 1, share of runs %',float(np.mean(moon(100)['rec']<3000)*100)); p('two senders for 100 kW from 2,000 km, t: our film / bought lasers',[q(2*moon(100)['wet']/1e3),q(2*moon(100,bought=True)['wet']/1e3)])
# polar loop, simple ellipse, far end over the south pole
ra,rp=71000.,3250.; ax=(ra+rp)/2; ec=(ra-rp)/(ra+rp); Mn=np.linspace(0,2*pi,200001); Ec=Mn.copy()
for _ in range(60): Ec=Mn+ec*np.sin(Ec)
x=ax*(np.cos(Ec)-ec); y=ax*math.sqrt(1-ec*ec)*np.sin(Ec); hgt=-x-1737.; elv=np.degrees(np.arctan2(hgt,abs(y))); P=6.56*24; ok=elv>20; p('long loop over the south pole, one craft higher than 20 deg, % of time',float(ok.mean()*100)); p('   gap each loop of 6.56 days, hours',float((1-ok.mean())*P)); p('   battery for that gap at 100 kW, t',q((1-ok.mean())*P*100/U(180,280)/U(.75,.9)))
# ------------------------------------------------------------------ repairs
H('G. repairs: 24 collectors, ten years'); rg=np.random.default_rng(4); idx={k:[i for i in range(19) if RING[i]==k] for k in(0,1,2)}; TAB=np.zeros((2,5,13)); w=np.array([LV[k] for k in RING]); base=share(1026.)
for c in range(2):
    for i in range(5):
        for e_ in range(13):
            if e_>6 : TAB[c,i,e_]=TAB[c,i,6]*(1-(e_-6)*.3/8.8) ; continue
            v=[]
            for _ in range(1 if i+e_==0 else 5): dd=([idx[0][0]] if c else [])+list(rg.choice(idx[1],i,False))+list(rg.choice(idx[2],e_,False)); v.append(share(1026.,dead=dd)/base*(1-w[dd].sum()/w.sum()))
            TAB[c,i,e_]=np.mean(v)
p('light that still lands, % of new: 1, 2, 3, 4, 6 edge units dead',[float(TAB[0,0,k]*100) for k in(1,2,3,4,6)]); p('   1, 2, 3 inner units dead',[float(TAB[0,k,0]*100) for k in(1,2,3)]); p('   centre dead / centre and 2 edge',[float(TAB[1,0,0]*100),float(TAB[1,0,2]*100)])
def sim(rule,npump=2,ncomp=3,npow=4,twin=False,spread=0.,k=1.,Nr=1000,fixed=None,years=10,shared=False,robot=True,crawler=False,seed=3,lasf=1.):
    g=np.random.default_rng(seed); n=Nr*24; dt=.05; f=np.repeat(np.exp(g.normal(0,spread,Nr)) if spread else np.ones(Nr),24)*k
    P_=np.full((n,8),npump); pool=np.full(n,8*npump); cp=np.full(n,ncomp); pw=np.full(n,npow); L0=np.full(n,2 if twin else 1); L1=np.full(n,6); L2=np.full(n,12); vis=np.zeros(n); lit=np.zeros(n); off=np.zeros(n); used=np.zeros(4); used_c=np.zeros(n); dark=np.zeros(n,bool)
    bi=lambda x,l:g.binomial(x,1-np.exp(-l*dt*(f if x.ndim==1 else f[:,None])))
    for s_ in range(int(years/dt)):
        P_=P_-bi(P_,.03); cp=cp-bi(cp,.02); pw=pw-bi(pw,.015); L0=L0-(g.random(n)<(1-np.exp(-.01*lasf*dt*f)))*(L0>0); L1=L1-bi(L1,.01*lasf); L2=L2-bi(L2,.01*lasf)
        wings=np.minimum(8,P_.sum(1)) if shared else (P_>0).sum(1); la=TAB[np.where(L0<=0,1,0),np.minimum(4,6-L1),12-L2]; sentf=np.where(L0<=0,1-1/8.8,1)-(6-L1)*.7/8.8-(12-L2)*.3/8.8; light=la*np.minimum(1,wings/8/np.maximum(.01,sentf)); dead=(cp<1)|(pw<2); light=np.where(dead|dark,0,light*np.minimum(1,pw/3))
        if rule=='book': go=((P_<=0).any(1))|(cp<=1)|(pw<=3)|(L0<=0)|(L1<=5)|(L2<=10)
        elif rule is None: go=np.zeros(n,bool)
        else: go=(light<rule)|(cp<=1)|(pw<=2)
        if fixed: go=go|(abs((s_+1)*dt-fixed)<dt/2)
        if not robot: go[:]=False; dark|=cp<1
        if crawler:   # the crawler on board swaps boxes and pumps by itself, 4 pumps and 2 boxes of each kind on board
            fix=(wings<8)|(cp<=1)|(pw<=2); fix&=used_c<8; used_c[fix]+=1; P_[fix]=npump; cp[fix]=ncomp; pw[fix]=npow; go=(light<rule)&~fix if rule!='book' else ((L0<=0)|(L1<=5)|(L2<=10))
        vis+=go; off+=go*18/365.25; lit+=light*dt
        if go.any(): used+=np.array([(8*npump-P_[go].sum(1)).sum(),(ncomp-cp[go]).sum(),(npow-pw[go]).sum(),((2 if twin else 1)-L0[go]+18-L1[go]-L2[go]).sum()]); P_[go]=npump; cp[go]=ncomp; pw[go]=npow; L0[go]=2 if twin else 1; L1[go]=6; L2[go]=12
    v=vis.reshape(Nr,24).sum(1); m=(lit-off).reshape(Nr,24).mean(1)/years*100; return dict(visits=float(v.mean()),lo=float(np.percentile(v,5)),hi=float(np.percentile(v,95)),light=float(m.mean()),lightlo=float(np.percentile(m,5)),end=float(np.mean(light>=.5)*100),used=(used/Nr).round(1).tolist())
DES=[('Book rule: 46 visits',dict(rule='book'),0),('Only change the rule: go when less than 75% of the light lands',dict(rule=.75),0),('Only change the rule: go below 60%',dict(rule=.60),0),('Rule 60%, any pump can serve any wing',dict(rule=.60,shared=True),25),('Rule 60%, 4 computers and 5 power boxes',dict(rule=.60,ncomp=4,npow=5),21),('Rule 60%, both, and two units behind the centre lens',dict(rule=.60,shared=True,ncomp=4,npow=5,twin=True),21+25+20),('The same, rule 70%',dict(rule=.70,shared=True,ncomp=4,npow=5,twin=True),66),('No visits at all, only 4 computers and 5 power boxes',dict(rule=None,robot=False,ncomp=4,npow=5),21),('No visits at all, book design',dict(rule=None,robot=False),0),('No visits at all, all changes',dict(rule=None,robot=False,shared=True,ncomp=4,npow=5,twin=True),66),('Book design, crawler on a rail swaps boxes and pumps',dict(rule='book',crawler=True),42+120),('Rule 60% and crawler on a rail',dict(rule=.60,crawler=True),162)]
RE_=[]
JOB=[(i,ex_) for i in range(len(DES)) for ex_ in ({},dict(k=3.),dict(spread=.67),dict(lasf=10.))]
def one_job(j): return sim(**{**DES[j[0]][1],**j[1]})
import multiprocessing as mp
with mp.get_context('fork').Pool() as po: OUT=po.map(one_job,JOB,chunksize=1)
for i,(nm,kw,kg) in enumerate(DES):
    x,y,z,l10=OUT[4*i:4*i+4]; RE_.append([nm,kg,x,y,z,l10]); print(f"{nm:62s} +{kg:3d} kg | visits {x['visits']:5.1f} ({x['lo']:.0f} to {x['hi']:.0f}) light {x['light']:.1f}% parts {x['used']} | rates x3: {y['visits']:5.1f}, {y['light']:.1f}% | rates unsure: {z['visits']:.1f} ({z['lo']:.0f} to {z['hi']:.0f}), light worst 5% {z['lightlo']:.1f}% | laser units fail 10x: {l10['visits']:.0f}, {l10['light']:.1f}% | still over half at year 10: {x['end']:.1f}%")
J['repairs']=RE_
rob=2*1564+2*445*1.0+3900; nov=next(x for x in RE_ if x[0].startswith('No visits at all, all')); bk_=RE_[0]; p('light lost by planning no visits, in whole collectors of 24',(bk_[2]['light']-nov[2]['light'])/100*24)
p('two robots, their extra argon and all spares, kg at lift-off class',rob); p('   in collectors (19.4 t each)',rob/19420); p('   as share of the light of 24 collectors, %',rob/19420/24*100)
# fibre plug
p('light in one fibre end, kW for each cm2 (0.87 kW in 0.2 mm)',.87/(pi*.01**2)); 
for d in(3,10): p(f'   the same light made {d} mm wide at the joint, kW for each cm2 / times weaker',[.87/(pi*(d/20)**2),(d/.2)**2])
for d in(10,): 
    for nm,k in(('centre',1091),('inner',764),('edge',327)): p(f'   plate for {nm}: width if {k} windows of {d} mm sit side by side, mm',math.sqrt(k*(d*1.15)**2/.907*4/pi))
p('   dust grain of 0.05 mm covers this share of a 0.2 mm fibre end / of a 10 mm window, %',[(.05/.2)**2*100,(.05/10)**2*100])
# rail
H('H. rail for the crawler'); rho=1600.; Et=70e9; Lb=[1.4,3.0]
for L in Lb:
    d,t=.04,.0015; I_=pi/8*d**3*t; m=2*pi*d*t*L*rho; k_=3*Et*2*I_/L**3; p(f'bridge {L} m, two tubes of 40 mm: kg / bends under a 0.5 N push mm / sways with 31 kg on it, Hz',[m,.5/k_*1e3,math.sqrt(k_/31)/2/pi])
p('rail as in the book, kg on board (rail 14, bridges 8, robot 15, parking 5)',42); p('release ring as rail: only 4 bridges with hinges, parking, robot, kg',4*(3.0+1.5)+5+15)
# money
H('I. steps and stop rule'); n=N
first=LU(250,1400); lc=lambda a,b_,x=.85:sum(k**(math.log(x)/math.log(2)) for k in range(a,b_+1)); mo=moon(100); pan=first*U(.6,1.0)
cost={'1 table and laboratory':LU(2,10),'2 small sail in orbit':LU(40,200),'3 light craft for the Moon, 49 m sail':(mo['wet']*(LU(2e4,1e5)+LU(3e3,2e4))+mo['rec']*(land+LU(5e3,3e4)))/1e6+U(200,700),'4 one relay panel near Earth':pan+U(20,80),'5 first full collector sends to it':first+U(50,200),'6 sixteen panels as a power station in the Sun':pan*lc(2,16)*U(.7,1.)+fld*U(30,100),'7 23 more collectors':first*lc(2,24)*U(.7,1.)}
odds=[(.4,.8),(.4,.7),(.3,.6),(.4,.7),(.2,.5),(.2,.5),(.05,.2)]
reach=np.ones(n); ex=np.zeros(n); allin=np.zeros(n); LAD=[]
for (k,v),o in zip(cost.items(),odds): p(k+': million $',q(v)); ex+=reach*v; allin+=v; p('   chance to get to this step, %',q(reach*100)); LAD.append([k,q(v),q(reach*100)]); reach=reach*U(*o)
J['ladder']=LAD
p('all seven without stopping, million $',q(allin)); p('money expected to be spent with a stop after each step, million $',q(ex)); p('   share of it',q(ex/allin*100))
sales=R16[14]*two.mean()*.975*8766*104/1e6; p('16 panels in the Sun: sales a year at $104, million $',sales); p('   ten years of sales against cost of the 16 panels, %',float(np.median(sales*10/(cost['4 one relay panel near Earth']+cost['6 sixteen panels as a power station in the Sun']))*100)); mk=100*8766*.9/1e3
p('Moon: the same sum for the reactor in F, $',q((LU(1.,4)+U(10,15)*1e3*land/1e9)*1e9/(100*8766*.9*10)))
p('Moon: price for a kWh if 100 kW is sold for 10 years without interest, $',q(cost['3 light craft for the Moon, 49 m sail']*1e6/(100*8766*.9*10)))
json.dump(J,open(HERE+'power2_results.json','w'),indent=1,default=float)
