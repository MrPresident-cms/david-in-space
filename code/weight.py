"""Group weight: sums for the open points 14.6, 3.7, 3.8, 6.6/11.3, 4.7, 4.6/4.10. SI units.
Run: python3 weight.py . It reads the book numbers and prints every value used in weight.json.
Ranges marked G are our guesses. Book values come from calc.json, calc45.py, calc67.py, mission_calc.py."""
import sys,json,math,io,contextlib
import numpy as np
from scipy.linalg import eigh
from scipy.optimize import brentq
sys.path.insert(0,'./old_245m')   # the collector of 245 m, for which this was made
with contextlib.redirect_stdout(io.StringIO()):
    import mission_calc as mc, calc45 as c45, calc67 as c67
C,M=mc.C,mc.C['mass']; g0=9.80665; pi=math.pi; rng=np.random.default_rng(7); O={}
U=lambda a,b,n=1: rng.uniform(a,b,n)
def show(t): print('\n===',t)
def pct(x): return round(100*float(np.mean(x)))
def q3(x): return [round(float(v),2) for v in np.percentile(x,(5,50,95))]

# =====================================================================================================
show('A. SWAY (3.7). Frame of upright beams: lowest swing, foot held still, same method and weights as mission_calc.py')
def frame(beams,joints,lumps,base):
    """beams: list of (name,z0,z1,EI(z),GA(z)); joints: (nameA,zA,nameB,zB,k_turn or None); lumps: (name,z,m,I)"""
    h0=.1; nodes={}; nd=0; K=[]; 
    segs=[]
    for n,z0,z1,EI,GA in beams:
        N=max(1,int(round((z1-z0)/h0))); zs=np.linspace(z0,z1,N+1); nodes[n]=(zs,nd); segs.append((n,zs,nd,EI,GA)); nd+=N+1
    KK=np.zeros((2*nd,2*nd)); MM=np.zeros((2*nd,2*nd))
    for n,zs,o,EI,GA in segs:
        for e in range(len(zs)-1):
            h=zs[e+1]-zs[e]; zm=(zs[e]+zs[e+1])/2; ei,ga=EI(zm),GA(zm); ph=12*ei/(ga*h*h)
            k=ei/((1+ph)*h**3)*np.array([[12,6*h,-12,6*h],[6*h,(4+ph)*h*h,-6*h,(2-ph)*h*h],[-12,-6*h,12,-6*h],[6*h,(2-ph)*h*h,-6*h,(4+ph)*h*h]]); d=[2*(o+e),2*(o+e)+1,2*(o+e)+2,2*(o+e)+3]; KK[np.ix_(d,d)]+=k
    idx=lambda n,z: nodes[n][1]+int(np.argmin(abs(nodes[n][0]-z)))
    for a,za,b,zb,kt in joints:
        i,j=idx(a,za),idx(b,zb)
        for d,kv in((0,1e12),(1,kt or 1e13)):
            KK[2*i+d,2*i+d]+=kv; KK[2*j+d,2*j+d]+=kv; KK[2*i+d,2*j+d]-=kv; KK[2*j+d,2*i+d]-=kv
    for n,z,m,I in lumps: i=idx(n,z); MM[2*i,2*i]+=m; MM[2*i+1,2*i+1]+=I
    MM[np.diag_indices(2*nd)]+=1e-3
    fx=[]; 
    for n,z in base: i=idx(n,z); fx+=[2*i,2*i+1]
    fr=[i for i in range(2*nd) if i not in fx]; w=eigh(KK[np.ix_(fr,fr)],MM[np.ix_(fr,fr)],subset_by_index=[0,0],eigvals_only=True)[0]
    return math.sqrt(max(w,0))/2/pi
SPR={'Film, small lasers, wiring on 4 spools':(.55,1.9,2.39),'4 booms with drums':(.62,1.38,2.56),'Core and rings':(.5,4,1.5),'88 engines with power units':(2,4,2.67),'Cooling panels':(2,4,2),'Laser frame and fibres':(4.05,4.85,1.2),'Control':(3.6,3.9,1),'2 empty argon balls':(1.42,3.06,.7),'Argon':(1.42,3.06,0)}
def coll_l(beam,b):
    o=[(beam,b,400,0)]
    for n,m,_ in mc.coll()[0]:
        a,bb,r=SPR[n]; k=8
        for i in range(k): o.append((beam,b+a+(bb-a)*(i+.5)/k,m*1e3/k,m*1e3/k*r*r/2))
    return o
Al,Ga=68.9e9,26e9
shell=lambda E,G,r,t:(E*pi*r**3*t,G*pi*r*t)
def csec(z,b,t,skE=1.,skirt=True):
    u=z-b
    if u<.5: r=2.2-.7*u/.5; return shell(Al,Ga,r,t)
    if u<4.: return shell(Al,Ga,1.5,t)
    return (60e9*pi*2.17**3*.003*skE,20e9*pi*2.17*.003*skE) if skirt else shell(Al,Ga,1.5,t)
kring=lambda kl: 2*kl*2.2**2 if kl else None
def stack(n,t=.004,kl=1.2e9,kst=1.,stage=True,rst=2.0,skE=1.):
    """as the book: one on the other. stage=False: the rocket itself carries them up, only a 0.4 m ring below"""
    H=3.2 if stage else .4; beams=[('s',0,H,*[ (lambda z,i=i: shell(Al,Ga,rst if stage else 2.2,.005)[i]*kst) for i in(0,1)])]; joints=[]; L=[]
    f=(mc.dS+(mc.R['fuel1'] if n==1 else mc.R['fuel2']))*1e3
    if stage: L+=[('s',.7+2.*(i+.5)/12,f/12,f/12*1.2) for i in range(12)]
    pr=('s',H)
    for c in range(n):
        b=H+4.9*c; nm=f'c{c}'; beams.append((nm,b,b+4.9,*[(lambda z,b=b,i=i: csec(z,b,t,skE)[i]) for i in(0,1)])); joints.append((pr[0],pr[1],nm,b,kring(kl))); L+=coll_l(nm,b); pr=(nm,b+4.9)
    return frame(beams,joints,L,[('s',0)])
def tube(t=.0026,kl=1.2e9,stage=True,kst=1.,rst=2.0,rt=3.53,tt=.0024,Et=55e9,Hc=5.4,mt=1300.,rb=None):
    """each collector carries only itself. A wide tube round the lower one carries the upper one"""
    H=3.2 if stage else .4; f=(mc.dS+mc.R['fuel2'])*1e3; r0=rb or (rst if stage else 2.2)
    beams=[('s',0,H,*[(lambda z,i=i: shell(Al,Ga,r0,.005)[i]*kst) for i in(0,1)])]; L=[('s',.7+2.*(i+.5)/12,f/12,f/12*1.2) for i in range(12)] if stage else []
    def ts(z):       # tube, then a cone of 0.8 m in to the ring of 4,400
        u=z-H; r=rt if u<Hc-.8 else rt+(2.2-rt)*(u-Hc+.8)/.8
        if u<.4: r=max(r0,2.2)+(rt-max(r0,2.2))*u/.4
        return shell(Et,Et*.36,r,tt*(1.3 if(u<.4 or u>Hc-.8) else 1))
    beams.append(('t',H,H+Hc,*[(lambda z,i=i: ts(z)[i]) for i in(0,1)])); beams.append(('c0',H,H+4.9,*[(lambda z,i=i: csec(z,H,t,1,False)[i]) for i in(0,1)])); beams.append(('c1',H+Hc,H+Hc+4.9,*[(lambda z,i=i: csec(z,H+Hc,t,1,False)[i]) for i in(0,1)]))
    J=[('s',H,'t',H,None),('s',H,'c0',H,kring(kl)),('t',H+Hc,'c1',H+Hc,kring(kl))]; L+=coll_l('c0',H)+coll_l('c1',H+Hc)+[('t',H+Hc*(i+.5)/10,mt/10,mt/10*rt*rt/2) for i in range(10)]
    return frame(beams,J,L,[('s',0)])
chk=(stack(1),stack(2)); print('check against the book (9.19 and 3.59 Hz):',[round(x,2) for x in chk])
soft=dict(t=.0032,kl=4e8,kst=.6); 
S={}
S['book']=stack(2); S['wall x3']=stack(2,t=.012); S['four arms on the diagonals, skirt 1/3 as stiff']=stack(2,skE=.33)
S['no kick stage below']=stack(2,stage=False); S['no kick stage, wall 8, stiff hooks']=stack(2,stage=False,t=.008,kl=6e9)
S['stage Ø6.4 shell instead of Ø4']=stack(2,rst=3.2)
S['tube, stage as drawn']=tube(); S['tube, stage with shell Ø6.4']=tube(rst=3.2); S['tube, no kick stage, foot Ø4.4']=tube(stage=False); S['tube, no kick stage, foot Ø6.4']=tube(stage=False,rb=3.2)
for k,v in S.items(): print(f'  {k:55s} {v:5.2f} Hz')
one_light=stack(1,t=.0026); print('  one collector with the light core (2.6 mm):',round(one_light,2)); O['one_light']=one_light
def mcs(fn,n=160):
    o=[]
    for _ in range(n): o.append(fn(kl=10**rng.uniform(8.6,9.6),kst=rng.uniform(.6,2.)))
    return np.array(o)
E1={}
for nm,fn in (('book stack',lambda **k: stack(2,t=rng.uniform(.0032,.0055),**k)),('stage shell Ø6.4, stacked',lambda **k: stack(2,t=rng.uniform(.0032,.0055),rst=3.2,**k)),('no kick stage, stacked',lambda **k: stack(2,t=rng.uniform(.0032,.0055),stage=False,**k)),('tube + stage as drawn',lambda **k: tube(t=rng.uniform(.0020,.0032),tt=rng.uniform(.0018,.0032),mt=rng.uniform(1000,1900),**k)),('tube + stage shell Ø6.4',lambda **k: tube(t=rng.uniform(.0020,.0032),tt=rng.uniform(.0018,.0032),mt=rng.uniform(1000,1900),rst=3.2,**k)),('tube, no kick stage, foot Ø4.4',lambda **k: tube(t=rng.uniform(.0020,.0032),tt=rng.uniform(.0018,.0032),mt=rng.uniform(1000,1900),stage=False,**k)),('tube, no kick stage, foot Ø6.4',lambda **k: tube(t=rng.uniform(.0020,.0032),tt=rng.uniform(.0018,.0032),mt=rng.uniform(1000,1900),stage=False,rb=3.2,**k)),('tube + stage shell Ø6.4, 8 mm',lambda kl,kst: tube(t=rng.uniform(.0020,.0032),tt=rng.uniform(.0018,.0032),mt=rng.uniform(1000,1900),rst=3.2,kl=kl,kst=rng.uniform(1.3,2.))),('tube, no kick stage, foot Ø3.17 as sold',lambda **k: tube(t=rng.uniform(.0020,.0032),tt=rng.uniform(.0018,.0032),mt=rng.uniform(1000,1900),stage=False,rb=1.585,**k)),('one collector, light core',lambda **k: stack(1,t=rng.uniform(.0020,.0032),**k))):
    x=mcs(fn); E1[nm]=(q3(x),pct(x>=6),pct(x>=10)); print(f'  many cases {nm:32s} 5/50/95%: {q3(x)}  >=6 Hz {pct(x>=6)}%  >=10 Hz {pct(x>=10)}%')
O['sway']=E1

show('A2. weight and strength of the tube round the lower collector')
m1=C['wet']*1e3
N=m1*g0*6.4; 
def line(r,arm,m=m1): return 1.4*(m*g0*6.4/(2*pi*r)+m*g0*2*arm/(pi*r*r))/1e3      # N/mm, factor 1.4
rt=3.53; q_top=line(2.2,2.1); q_foot=line(rt,2.1+5.4); print(' line load, factor 1.4: top ring Ø4.4 %.0f, foot of the tube Ø7.06 %.0f N/mm'%(q_top,q_foot))
def tubemass(ts=1.0e-3,core=.04,fac=1.25,cone=.8):
    skin=2*ts*1600+core*50+.6; A=2*pi*rt*(5.4-cone); sl=math.hypot(cone,rt-2.2); Ac=pi*(rt+2.2)*sl; H=q_top*1e3*(rt-2.2)/cone*2.2; hoops=2*H/500e6*1600*2*pi*(rt+2.2)/2
    return fac*(A*skin+Ac*skin*1.6+hoops)+100
D=lambda ts,core:70e9*.7*0+55e9*ts*core**2/2; Ncr=lambda ts,core: .65*2*55e9*ts*core/rt/1e3*1.0      # sandwich tube: N = 2 E ts h / R, cut down 0.65
for ts,co in((.7e-3,.03),(1.0e-3,.04),(1.2e-3,.04)): print(f'  skins {ts*1e3} mm, core {co*1e3:.0f}: {tubemass(ts,co):.0f} kg, wrinkles at {Ncr(ts,co):.0f} N/mm, skin stress {q_foot/2/ts/1e3:.0f} MPa')
A_sp=pi*5.4*5.6+pi*(2.7+1.3)*math.hypot(1.3,1.4); print('  check: Speltra 820 kg on about %.0f m2 = %.1f kg/m2; ours has %.0f m2'%(A_sp,820/A_sp,2*pi*rt*4.6+pi*(rt+2.2)*math.hypot(.8,rt-2.2)))

show('A3. can the rocket itself bring two collectors to 2,000 km, without our kick stage? (70 t to low orbit is the maker\'s number, the empty weight of its upper stage is G)')
n=20000; sd=U(22e3,38e3,n); isp=U(435,452,n); pl=70e3*U(.85,1.,n); up,dn=C['up']+U(0,100,n),C['dn']; ve=isp*g0; res_=U(1000,3000,n)
mf=(pl+sd)/np.exp(up/ve); fdn=(sd+1600)*(np.exp(dn/ve)-1); cap=mf-sd-fdn-res_; print('  load to 2,000 km with the way down kept, t: ',q3(cap/1e3)); 
n7=(45e3*U(.85,1.,n)+sd)/np.exp(up/ve)-sd-fdn-res_; print('  one collector on the 45 t version, no kick stage: ',q3(n7/1e3),'t, needed 19.8:',pct(n7>19.8e3),'%'); O['cap7']=(q3(n7/1e3),pct(n7>19.8e3))
vk=mc.vk; W2=(2*C['wet']+.8+(mc.dS+1.3)*math.exp(C['dn']/vk))*math.exp(C['up']/vk); print('  package with tube and kick stage %.1f t, with tube and no kick stage %.1f t, book %.1f t. Old adapter of 2018: 37.2 t'%(W2,2*C['wet']+.8+1.3,mc.R['p2'])); O['W2']=W2
need_=2*19.42+.8+1.5; O['cap']=(q3(cap/1e3),pct(cap>need_*1e3)); print('  needed %.1f t: %d%% of cases'%(need_,O['cap'][1]))

# =====================================================================================================
show('B. PANELS (3.8)')
ro={}
for np_ in(42,40,38,36,34):
    A=8*np_*2.5; T1=c67.wingT(c67.Qh,A)-273.15; T2=c67.wingT(c67.Qh,A,False)-273.15
    n=20000; th=20+U(-.1,.5,n); gap=U(.8,2.2,n); clamp=U(10,30,n); fit=np_*th+(np_-1)*gap+clamp<=850
    th18=18+U(-.1,.5,n); fit18=np_*th18+(np_-1)*gap+clamp<=850
    ro[np_]=(A,T1,T2,pct(fit),pct(fit18)); print(f'  {np_} panels: {A:.0f} m2, wings {T1:.0f} C (pairs) {T2:.0f} C (single). fits with 20 mm: {pct(fit)}%, with 18 mm: {pct(fit18)}%')
O['panels']=ro
print('  thin panels of 13 mm (idea of group heat, they count 63):')
for np_ in(63,60,57,55,53):
    n=20000; f_=pct(np_*(13+U(-.1,.4,n))+(np_-1)*U(.8,2.2,n)+U(10,30,n)<=850); O[f'thin{np_}']=f_; print(f'    {np_} panels, {8*np_*2.5:.0f} m2: fits {f_}%')

# =====================================================================================================
show('C. ROLL (6.6, 11.3)')
t_=c45.lay; Hh=122.5
def roll(ri,A=c45.Abig,w=1.25,inner=24.5,lay=None,n=6001):
    lay=lay or c45.lay; area=A*lay/w; ro=math.sqrt(ri*ri+area/pi); x=np.linspace(0,Hh,n); st=np.minimum((Hh-inner)/w,(Hh-x)/w); T=st*lay; k=area/2/np.trapezoid(T,x); cum=np.concatenate([[0],np.cumsum((T[1:]+T[:-1])/2*np.diff(x))])*k; r=np.sqrt(ri*ri+2/pi*cum); phi=np.concatenate([[0],np.cumsum((1/r[1:]+1/r[:-1])/2*np.diff(x))])
    tot=float(np.trapezoid(T/r,x)); return dict(ro=ro,phi=float(phi[-1]),turns=float(phi[-1]/2/pi),slip_mm=lay*phi[-1]*1e3,slip_mean=float(np.trapezoid(lay*phi*st,x)/np.trapezoid(st,x))*1e3,tot_mm=tot*1e3,first_pct=float(T[0]/ri*100),inner_mm=2*pi*float(T[0])*1e3)
b=roll(.1476); print('  the roll as drawn:',{k:round(v,2) for k,v in b.items()})
for ri in(.25,.40,.60): r_=roll(ri); print(f'  drum Ø{2*ri*1e3:.0f}: outside Ø{2*r_["ro"]*1e3:.0f}, inner layer too long {r_["first_pct"]:.1f}% of the first turn, slide between neighbours at most {r_["slip_mm"]:.1f} mm')
hub=dict(area=6.5*0+c45.Abig*4*c45.lay); hub['ro']=math.sqrt(1.55**2+hub['area']/pi/1.35); print('  wound round the core Ø3,100, 1,350 high: outside Ø%.0f, turns %.0f, first turn too long %.2f%%'%(2e3*hub['ro'],122.5/2/pi/((1.55+hub['ro'])/2),c45.R['packmid']/1550*100))
O['roll']=b
print('  strain in a crease of radius 0.05 mm for a 17 um sheet: %.0f%%; plain polyester 12.5 um: %.0f%%'%(17.26e-6/2/50e-6*100,12.5/2/50*100))
# ways: welded fold / ties. n random rolls: packing 15..30% and winding
n=20000; lay=c45.lay*U(.85,1.35,n); phi=b['phi']*(1/np.sqrt(lay/c45.lay)); slip=lay*phi*1e3; Ltie=60.; back=29.   # tie 60 mm long, glued 29 mm behind each edge, so 2 mm gap when open
free=Ltie-U(2,6,n); ok=slip<free*.85; O['tie']=(q3(slip),pct(ok)); print('  largest slide, mm:',q3(slip),' tie of 60 mm long enough in',pct(ok),'% of cases'); 
seam=4*sum(245-2.5*i for i in range(1,78)); ties=seam/1.0; mt=ties*(.070*.006*50e-6*1440*1e3)/1e3; near=8*20/.1*20; print(f'  seams {seam:.0f} m, a tie each metre: {ties:.0f} ties, {mt:.2f} kg; pull on one tie {c45.R["Tn"]:.2f} N in the middle, {27.2*.1:.1f} N near a corner if they stand 100 mm apart; tie strength {6*.05*2500:.0f} N (aramid, 6 x 0.05 mm, usual value)')
print('  time: %.0f h at 3 s for one tie, one machine; the welding it replaces: %.0f h'%(ties*3/3600,seam/5/60))
print('  light lost by a gap of 2 mm at each seam: %.2f%%; at 30 mm %.1f%%'%(seam*.002/57525*100,seam*.03/57525*100))
# friction while winding on the ground, one strip against the next: lying flat, standing on edge, on an air cushion
sg=c45.film*1.0/245**2; W=sg*g0*1.25*Hh; print('  force to slide one strip (friction 0.4): lying flat under 40 others %.0f N, standing on edge %.0f N, on air (0.01) %.1f N. One strip holds %.0f N at 30 MPa'%(.4*W*40,.4*W,.01*W*40,30e6*1.25*17e-6))
print('  in orbit: pull of 6 N on each arm shared by 78 layers = %.0f mN each; sticking may take at most %.2f mPa'%(6/78*1e3,6/78/(1.25*Hh)*1e3))
tip=c45.R['mspool']*4*(1/8)*2; print('  eight half rolls that ride on the booms: %.0f kg on each boom tip at the start; swing of such a boom at full length %.3f mHz'%(tip,math.sqrt(3*c45.EI/173.2**3/tip)/2/pi*1e3))
# separate sheets
ns=57525/25; print('  separate sheets of 5 x 5 m: %d sheets; at 0.108 mm each (25%% packed) and folded in four a pile %.1f m high, 2.5 x 2.5 m; at 30 minutes for each sheet a robot needs %.0f days'%(ns,ns*c45.lay*4,ns*.5/24))

# =====================================================================================================
show('D. SMALL SAIL (4.7) and FORCE RULE (4.10)')
s=49.; Ls=s/2**.5; r=.08; tw=.3e-3; Es=90e9; EIs=Es*pi*r**3*tw; Ps=pi**2*EIs/4/Ls**2; ms=2*pi*r*tw*1600*1.2+4*.02*tw*1600; print('  own booms: Ø160, wall 0.3: EI %.1f kN m2, bends away at %.0f N, %.2f kg/m, %.1f kg for four'%(EIs/1e3,Ps,ms,4*ms*Ls))
flat=pi*r+2*.02; coil=2*math.sqrt(.06**2+Ls*2*tw/.8/pi); print('  strip %.0f mm wide flat, coil Ø%.0f; room under the large spools 340 high'%(flat*1e3,coil*1e3)); mown=4*ms*Ls+4*U(8,16,5000); O['own_kg']=q3(mown); print('  weight with four drives (8 to 16 kg each, G), kg:',q3(mown))
ov=(1-2*(2**.5-1))*s*s; print('  small sail turned by 45 degrees: %.0f m2 of the light is lost, %.2f%%'%(ov,ov/59625*100))
# collar design: the collar must hold the sail (10 N) but slide on the moving boom, clutch 40 N
n=40000; best=max(((F0,float(np.mean((F0*f>10*1.0)&(F0*f+w<40)))) for F0 in range(12,30) for f,w in [(rng.lognormal(0,.45,n),12+U(3,12,n))]),key=lambda a:a[1]); O['collar']=best; print('  collar: best friction setting %d N works in %.0f%% of cases for one boom, all four %.0f%%'%(best[0],best[1]*100,best[1]**4*100))
# gap between the small sail and the folded large film that slides past, own booms
def gap(cone,n=40000):
    r_=np.sqrt(U(2.4**2,34.6**2,n)); g=.27+r_*math.sin(math.radians(cone)); bow=.5*U(.2e-6,1.2e-6,n)*U(10,60,n)/.16*r_**2; err=np.radians(rng.normal(0,.3,n))*r_; belly=U(.005,.05,n)+U(0,.05,n); swing=np.minimum(r_/20,1)*np.abs(rng.normal(0,.08,n)); return g-bow+err-belly-swing
for cne in(0,1,2): x=gap(cne); O[f'gap{cne}']=(q3(x),pct(x>.05)); print(f'  own booms leaning {cne} degrees to the Sun: gap m {q3(x)}, more than 50 mm in {pct(x>.05)}%')
# worst place of each opening, not one random place: one case = one set of errors, whole length checked
def gapcase(cone,n=20000):
    al,dT,e,be,sw=U(.2e-6,1.2e-6,n),U(10,60,n),np.radians(rng.normal(0,.3,n)),U(.005,.05,n)+U(0,.05,n),np.abs(rng.normal(0,.08,n)); m=np.full(n,9.)
    for r_ in np.linspace(2.4,34.6,30): m=np.minimum(m,.27+r_*math.sin(math.radians(cone))-.5*al*dT/.16*r_**2+e*r_-be-min(r_/20,1)*sw)
    return m
for cne in(0,1,2): x=gapcase(cne); O[f'case{cne}']=(q3(x),pct(x>.05)); print(f'    whole openings, {cne} degrees: smallest gap m {q3(x)}, over 50 mm all the way in {pct(x>.05)}%')
rule=lambda fr,load,f=3.: 2*f*fr+1.25*load
Pc=lambda L: pi**2*c45.EI/4/L**2
print('  force rule, end of the boom: with collar %.0f N, without %.0f N; friction measured (x1.5): %.0f and %.0f N'%(rule(16,12),rule(6,12),rule(16,12,1.5),rule(6,12,1.5)))
print('  boom bends away at %.0f N full length, %.0f N at 100 m'%(Pc(C['boom']),Pc(100.)))
# clutch: allowed = half of the bending load (which already counts a cut down factor 0.8), at most 200 N
lim=lambda L: min(200.,.8*Pc(L)/1.7)
for L in(35,60,100,140,173.24): print(f'    length {L:.0f}: clutch may be set to {lim(L):.0f} N, needed without collar 51 N')
n=40000; fr=U(3,14,n); E_=U(.75,1.1,n); kd=U(.7,1.,n); need=2*3*fr*0+1.25*12+2*1.5*fr; real=12+fr; Pcr=E_*kd*Pc(C['boom']); 
for nm,extra in(('with collar',U(10,25,n)),('without',0*fr)):
    print(f'    {nm}: clutch 58 N covers the rule with measured friction in {pct(1.25*12+3*(fr+extra)<=58)}%, with guessed friction {pct(1.25*12+6*(fr+extra)<=58)}%; boom holds 58 N in {pct(Pcr>58)}%, with 1.25 to spare {pct(Pcr>58*1.25)}%; holds 40 N in {pct(Pcr>40*1.25)}%')
O['rule']={'with':pct(1.25*12+3*(fr+U(10,25,n))<=58),'without':pct(1.25*12+3*fr<=58),'holds':pct(Pcr>58)}
print('  small booms: pull 10 N, guide 4 N: rule asks %.0f N, boom bends away at %.0f N'%(rule(4,10),Ps))

# =====================================================================================================
show('E. BOOM GUIDE (4.6): how long must it really be?')
h0,b0=.22,.25; tb=.5e-3; Eb=90e9
def cap(f,kn=.5):     # moment that wrinkles the half open section, N m; f = share of the full height
    h=h0*f; R=1/(h*(pi/2/b0)**2); return .6*kn*Eb*tb/R*c45.I_x*f*f/h
def fr_(x,Lt): u=min(1,max(0,(x-.35)/Lt)); return u*u*(3-2*u)
def pcr(xg,Lt=2.2,EI0=c45.R['EIsmall']):     # push that bends the boom away; held stiffly up to xg, soft part after it. Fixed point on y''=-P(d-y)/EI
    x=np.concatenate([np.linspace(xg,Lt+.36,400),np.linspace(Lt+.37,C['boom'],1500)]); f=np.array([max(fr_(q,Lt),1e-3) for q in x]); EI=EI0*f**2; L=x[-1]-x[0]; y=1-np.cos(pi*(x-x[0])/2/L)
    for _ in range(60):
        M_=(y[-1]-y); k=M_/EI; s1=np.concatenate([[0],np.cumsum((k[1:]+k[:-1])/2*np.diff(x))]); yy=np.concatenate([[0],np.cumsum((s1[1:]+s1[:-1])/2*np.diff(x))]); P=y[-1]/yy[-1]; y=yy/yy[-1]
    return P
full=pcr(2.5); 
for xg in(.54,.70,.85,1.0,1.2,1.5): print(f'  guide to {xg*1e3:.0f} mm: section open {fr_(xg,2.2)*100:.0f}%, wrinkles at {cap(fr_(xg,2.2)):.0f} N m, bends away at {pcr(xg):.0f} N (whole guide {full:.0f} N)')
n=1500; Lt=U(1.6,2.8,n); kn=U(.3,.6,n); Mo=U(8,60,n); Ef=U(.75,1.1,n)
G={}
for xg in(.54,.85,1.0,1.2,1.5):
    a=np.array([cap(fr_(xg,l),k)*e for l,k,e in zip(Lt,kn,Ef)])>1.5*Mo; p=np.array([pcr(xg,l)*e for l,e in zip(Lt[:300],Ef[:300])])*.8>58; G[xg]=(pct(a),pct(p),pct(a[:300]&p)); print(f'  many cases, guide to {xg*1e3:.0f}: wall holds (1.5 to spare) {G[xg][0]}%, boom holds 58 N {G[xg][1]}%, both {G[xg][2]}%')
O['guide']={str(k):v for k,v in G.items()}

# =====================================================================================================
show('F. WEIGHT (14.6)')
R45=c45.R; dry=C['dry']*1e3; res=C['dryM']*1e3-dry; print('  dry %.0f, reserve %.0f kg'%(dry,res))
# core that carries only its own collector
q1=1.4*(m1*g0*6.4/(2*pi*1.5)+4*m1*g0*2*1.6/(pi*9))/1e3; print('  line load at the foot of the core: %.0f N/mm alone, %.0f with a second one on top'%(q1,C['line']))
al=math.atan(1.4); H_=q1*1e3*math.tan(al)*1.5; hoop=H_/500e6*1600*2*pi*1.5+H_*.83/500e6*1600*2*pi*2.2; core1=dict(wall=(210,300),lower_cone=(80,120),hoops=(round(hoop),round(hoop*1.6)),light_shield=(20,40),frames=(120,207),brackets=(120,160),joints=(35,60),top_ring=(15,30)); print('  core alone, kg:',core1,'=',sum(a for a,_ in core1.values()),'to',sum(b_ for _,b_ in core1.values()))
w1=c45.wall(2.0e-3,3e-3,20e-3,pi*3/140,4e-3,24e-3,.25); print('  check: skin 2.0, 140 ribs 20 x 3: wrinkles at %.0f N/mm (cut down), skin %.0f and ribs %.0f MPa, stress %.0f MPa, %.0f kg'%(w1['Nd'],w1['skin'],w1['rib'],q1/w1['tax'],pi*3*3.5*w1['teq']*1e-3*2700))
n=40000; u=lambda a,b: U(a,b,n)
pp=pi*.032*.002*c67.Lp*2700*8; pp25=pi*.027*.002*c67.Lp*2700*8; print('  main pipes: wall 2 as written weighs %.0f kg, the book counts 224 kg, which is a wall of 1. Outside 34 mm, panel 20 mm: they do not fit in the panel'%pp); core2=R45['core_cf']; book=dict(wings=u((1207-843)*2.5,(1460-843)*2.5),fluid=u(950,1250)+pp-224.,core=u(950,1150),spools=u(60,140),fibres=u(80,110),gas=u(80,140),engines=u(0,695),lid=u(40,80),covers=u(40,90)); bt=sum(book.values()); O['w0']=(q3(bt),pct(bt<res)); print('  as the book stands: extra kg',q3(bt),'fits in the reserve in',pct(bt<res),'%')
base=c67.loop2(.03,985.,3750.,.75e-3); 
for dT,d in((25,.040),(25,.035),(50,.030),(50,.025)):
    l=c67.loop2(d,985.,3750.,.75e-3,dT); print(f'  water-glycol, {dT} K warmer on the way: pipe {d*1e3:.0f} mm, {l["m"]:.1f} kg/s, {l["v"]:.1f} m/s, {l["dp"]/1e5:.1f} bar, pumps {8*l["W"]/1e3:.1f} kW, fluid {8*l["fluid"]:.0f} kg in the main pipes')
own=float(np.mean(mown))
coreA=u(sum(a for a,_ in core1.values()),sum(b_ for _,b_ in core1.values()))-750.      # against the 0.75 t in the budget
cut=dict(core=coreA+230+u(-20,60),film9=-u(230,290),smallbooms=u(79,108),ties=u(5,30))
common=dict(spools=book['spools'],fibres=book['fibres'],gas=book['gas'],lid=book['lid'],covers=book['covers'])
eng=dict(sold=book['engines'],fewer=u(-150,470))      # 80 engines (74 at work, 6 spare) of 11 to 18.9 kg against 968 kp
kp=M['engines']*1e3/(4*344); e88=968*kp; fewer=80*u(11.,18.9)-e88; print('  engines and power units in the budget %.0f kg; 80 pieces instead of 88:'%e88,q3(fewer))
def tot(cool,eng_): return sum(cut.values())+sum(common.values())+cool+eng_
hotfl=425.*u(.95,1.1)+pp25*u(.95,1.1)+u(110,200); hot38=-u(150,210)
rows={}
rows['1 core alone, tube outside']=sum(v for k,v in book.items() if k!='core')+cut['core']
rows['2 also film sheet 9 um, own small booms, ties']=rows['1 core alone, tube outside']+cut['film9']+cut['smallbooms']+cut['ties']
rows['3 also wings stay at 336 panels, run at 116 C']=rows['2 also film sheet 9 um, own small booms, ties']-book['wings']
rows['4 also 304 panels, half the flow (50 K)']=rows['3 also wings stay at 336 panels, run at 116 C']+hot38-book['fluid']+hotfl
rows['5 also 80 engines, not 88']=rows['4 also 304 panels, half the flow (50 K)']-book['engines']+fewer
for k,v in rows.items():
    left=(res-v)/(dry+v)*100; O[k]=(q3(v),pct(v<res),q3(left)); print(f'  {k:52s} extra kg {q3(v)}, fits {pct(v<res)}%, reserve still free, % of dry {q3(left)}, 10% or more left in {pct(left>=10)}%')
# side of the film at which it closes when the wings may not run hotter
def close(side,v,keep=.10):
    a=(side/245)**2; area=(M['film']+M['tiles']+M['harness']+M['fibres'])*1e3*(a-1)+M['radiators']*1e3*(a-1); bo=M['booms']*1e3*(side/245-1); ex=np.array(v)+(a-1)*(XA); d=dry+area+bo+ex; return d*(1+keep)<=C['dryM']*1e3
XA=book['wings']+book['fluid']+book['fibres']-u(230,290)
for nm,k in(('wings at 79 C',2),('wings at 116 C, half the flow',4)):
    v=rows[list(rows)[k-1]]
    if k==4: XA=hotfl+hot38+book['fibres']-u(230,290)
    else: XA=book['wings']+book['fluid']+book['fibres']-u(230,290)
    for keep in(0,.10):
        sd_=next((s_ for s_ in np.arange(245,149,-1.) if np.mean(close(s_,v,keep))>=.9),None); print(f'  {nm}, {keep*100:.0f}% reserve kept free: side for 90% of cases {sd_} m, light {((sd_ or 0)/245)**2*100:.0f}%')
        O[f'side {nm} {keep}']=sd_
a_f,b_f=.012,.05; l=.5*1.215e6/8/3750/25/985./(a_f*b_f); dh=2*a_f*b_f/(a_f+b_f); Re=985*l*dh/.4e-3; dp=(.3164*Re**-.25*c67.Lp/dh+15)*.5*985*l*l*1.35; print('  flat channel 12 x 50 mm inside the panel, half flow: %.2f m/s, %.1f bar, water-glycol %.0f kg in all 8 loops'%(l,dp/1e5,a_f*b_f*c67.Lp*985*8))
# the same with the numbers that group heat found (heat.json): whole cooling 4.1 to 5.4 t (budget 2.1), calm zone 0.245, flaps on the pods 0.096, glass threads and fibres 360 to 720 kg (budget 85)
Tc=u(4100,5400); XH=Tc-M['radiators']*1e3+245+96+u(275,635); keepers=book['spools']+book['gas']+book['lid']+book['covers']+book['engines']
h0_=book['core']+keepers+XH; h2=sum(cut.values())+keepers+XH
for k,v in (('H0 book with the numbers of group heat',h0_),('H2 the same with core alone, film 9 um, own booms, ties',h2),('H5 also 80 engines',h2-book['engines']+fewer)): O[k]=(q3(v),pct(v<res)); print(f'  {k:58s} extra kg {q3(v)}, over the reserve {q3(v-res)}, fits {pct(v<res)}%')
XA=XH-u(230,290)
for keep in(0,.10):
    sd_=next((s_ for s_ in np.arange(245,120,-1.) if np.mean(close(s_,h2,keep))>=.9),None); O[f'side heat {keep}']=sd_; print(f'  with group heat, {keep*100:.0f}% reserve kept free: side for 90% of cases {sd_} m, light {(sd_/245)**2*100:.0f}%')
    sd_=next((s_ for s_ in np.arange(245,120,-1.) if np.mean(close(s_,h2,keep))>=.5),None); print(f'      half of the cases: {sd_} m')
gr=(C['s2'][0]-C['s1'][0])/(C['wet']+.4)*C['wet']/C['dryM']; print('  first flight with one, adapter 37.2 t: room for %.1f t more dry weight'%((37.2-28.8)/gr))
print('  dry kg saved gives argon saved too: factor %.2f'%(C['wet']/C['dryM']))
json.dump(O,open('./weight_out.json','w'),indent=1,default=float)
