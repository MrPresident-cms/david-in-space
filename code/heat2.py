"""Group heat: sums for the open points of chapters 6, 7 and 9. SI units inside. python3 heat2.py writes heat2_out.json
Needs heat_rays.py (temperatures ray by ray). Ranges marked 'range' are our assumptions, not measured."""
import json,math,sys
import numpy as np
from scipy.optimize import brentq
from scipy.linalg import solve_banded
from scipy.stats import binom
sys.path.insert(0,'.')
from heat_rays import Plate,film,solve,SRC,OUT,GL,A_FILM
sg=5.670374e-8; K0=273.15; pi=math.pi; O={}; rng=np.random.default_rng(3)
C=json.load(open('./calc.json')); RAD_BUDGET=C['mass']['radiators']*1e3
def say(k,v): O[k]=v; print(f'{k}:',v if not isinstance(v,float) else round(v,3))
AT_FRAME=8.076e6; INTO=8.326e6; Q0=1.2114e6            # W, book chapter 6
# =============================================================== 1. geometry of the wings
WG=lambda i,x,a,b,e=.88: Plate(f'wing{i}',(x,a),(x,b),(e,e))
def arm(Q,L,h=((-1.25,1.1,3.1),(1.25,1.1,3.1)),stripe=0,back=.85,alpha=.13,e=.88,shield=(),eb=.85,seed=1,lasers=True,nray=6000):
    """four arms, each L long. stripe: half width of a strip of film with no cells and a mirror on the Sun side"""
    src=lambda x: alpha*GL if abs(x)<stripe else SRC-(OUT if lasers else 0)
    if stripe:
        w=stripe; ed=np.r_[0,np.cumsum([.5,.5,1,1,2,3,5,10,20])]; ed=np.r_[ed/(122.5-w),1]
        F=[Plate('film',(122.5,0),(w,0),(.85,eb),edges=1-ed[::-1]),Plate('film',(w,0),(-w,0),(.85,back),n=8,spec=back<.5),Plate('film',(-w,0),(-122.5,0),(.85,eb),edges=ed)]
    else: F=[film(eb)]
    r=solve(F+[WG(i,*x,e) for i,x in enumerate(h)]+list(shield),Q/(4*L),film_src=src,seed=seed,nray=nray); m=np.abs(r['film_x'])<stripe; r['cells']=float(r['film_T'][~m].max()); return r
SH=lambda pts,e=.05:[Plate('shield',a,b,(e,e),n=6,spec=True) for a,b in zip(pts,pts[1:])]
T4=lambda x:(max(x,1)/sg)**.25-K0
pair=((-1.25,1.1,3.1),(1.25,1.1,3.1)); tiers=((-1.25,1.1,3.1),(1.25,3.1,5.1)); flat=None
G=[]
def geo(name,area,L=52.5,**k):
    r=arm(1.215e6,L,**k); i=arm(0,L,lasers=False,**k); s=k.get('stripe',0); G.append(dict(name=name,area=area,wing=r['wing'],idle=i['wing'],cells=r['cells'],cells_idle=i['cells'],light_lost=2*s*L*4/A_FILM*100)); print(f"  {name:58s} {area:6.0f} m2  wing {r['wing']:6.1f}  lasers off {i['wing']:6.1f}  hottest film with cells {r['cells']:5.1f} / {i['cells']:5.1f}  light lost {G[-1]['light_lost']:.1f}%")
print('GEOMETRY, 1.215 MW, perfect skins')
geo('as drawn: pairs 2.5 m apart',840); geo('longer wings, 73 panels each',1460,L=91.25); geo('pairs 10 m apart',840,h=((-5,1.1,3.1),(5,1.1,3.1))); geo('two tiers: one wing under the other',840,h=tiers)
geo('thin shield 10 m wide over the wings, cells above stay',840,shield=SH([(-5,.8),(0,.8),(5,.8)])); 
for w in(2.5,3,4,6): geo(f'mirror strip {2*w:g} m wide in the film, back radiates',840,stripe=w)
for w in(2.5,3,4,6): geo(f'mirror strip {2*w:g} m wide in the film, back shiny',840,stripe=w,back=.05)
geo('63 panels each and mirror strip 5 m',1260,L=78.75,stripe=2.5); geo('63 panels each, no strip',1260,L=78.75)
O['geometry']=G; O['flat_panel_facing_away_840m2']=T4(1.215e6/840/.88); O['flat_panel_area_for_79']=1.215e6/(.88*sg*(79+K0)**4)
print('flat panels that look only away from the film:',O['flat_panel_facing_away_840m2'],O['flat_panel_area_for_79'])
r4=[arm(1.215e6,52.5,seed=s)['cells'] for s in(2,3,4)]; say('hottest film above the wings as drawn, 3 more seeds',[round(x,1) for x in r4])
# =============================================================== 2. from the wing face back to the laser units
def fin(T,half=.05,skin=.25e-3,k=170.,eps=.88):          # one skin, radiates outwards only
    h=4*eps*sg*(T+K0)**3; m=math.sqrt(h/(k*skin)); return math.tanh(m*half)/(m*half)
say('skin efficiency at 116 C, 0.25 mm aluminium, pipe every 100 mm',fin(116)); say('  with pipes every 70 mm',fin(116,half=.035)); say('  with 0.4 mm skins',fin(116,skin=.4e-3)); say('  0.3 mm of heat-carrying carbon skin, k 400',fin(116,skin=.3e-3,k=400))
TAB={}                                                   # sg*T^4 of the wing = b + a * W per metre of arm
for st in(0,2.5,3,4,6):
    for e in(.80,.88): r=arm(1e6,50,stripe=st,e=e,nray=9000); TAB[(st,e)]=(r['a'],r['b'])
def ab(st,e): u=(e-.80)/.08; p,q=TAB[(st,.80)],TAB[(st,.88)]; return p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u
def wing(Q,L,st=0,e=.88,eta=1.,filmheat=0.): a,b=ab(st,e); return T4(b+a*Q/eta/(4*L))
RH,CP,MU=985.,3750.,.75e-3
def loop(Q8,L,d,dT,run=1.35):                            # one of 8 loops: there and back
    m=Q8/CP/dT; v=m/RH/(pi/4*d*d); Re=RH*v*d/MU; f=.3164*Re**-.25 if Re<1e5 else .184*Re**-.2; Lp=2*(L+2.5); dp=(f*Lp/d+15)*.5*RH*v*v*run; return dict(m=m,v=v,dp=dp,W=dp*m/RH/.35,fluid=pi/4*d*d*Lp*RH,Lp=Lp)
WALL,BUMP,GAP=1.5e-3,.3e-3,.04
def loopmass(Q,L,d,dT):
    l=loop(Q/8,L,d,dT); od=d+2*WALL; pipe=8*l['Lp']*pi*(d+WALL)*WALL*2700; b=8*l['Lp']*pi*(od+2*GAP)*BUMP*2700*1.15; return dict(fluid=8*l['fluid']*1.1,pipe=pipe*1.25,shield=b,pumps=16*5.,power=8*l['W']/1e3*20,kW=8*l['W']/1e3,dp=l['dp']/1e5)
def chain(Q,L,st,e,eta,dT,joint,plate): 
    tw=wing(Q,L,st,e,eta); return tw,tw+joint+dT/2,tw+joint+dT/2+plate   # face at the pipes, hottest fluid, cold plate under the units
eta=fin(116); t=chain(Q0,52.5,0,.88,eta,25,10,10); say('as drawn, with real skins: wing root, hottest liquid, cold plate',[round(x) for x in t])
lm=loopmass(Q0,52.5,.030,25); say('as drawn: parts missing in the 2.11 t (fluid, pipes, stone shield, pumps, their power), kg',{k:round(v,1) for k,v in lm.items()}); add=sum(lm[k] for k in('fluid','pipe','shield','pumps')); say('  together kg',add); say('  panels at 2.5 / 3.0 / 3.5 kg per m2, kg',[840*x for x in(2.5,3.,3.5)])
def panelmass(half=.05,skin=.25e-3,D=.0127,w=.7e-3): pipe=(pi*(D-w)*w*4430+pi/4*(D-2*w)**2*960*.18)/(2*half); return 2*skin*2700+pipe+.15*2+.25
say('panel from parts: skins, titanium water pipes, paint, hinges, kg per m2',panelmass())
# cheapest cooling for each temperature of the cold plate
def best(Tgoal,Q,kgm=3.5,e=.86,eta=None,st=2.5,joint=10,plate=10):
    o=None
    for n in range(24,150,2):
        L=n*1.25
        for dT in(15,20,25,30,40,50):
            tw=Tgoal-plate-joint-dT/2
            if tw<20: continue
            et=fin(tw)*.96
            if wing(Q,L,st,e,et)>tw: continue
            for d in(.018,.020,.022,.025,.028,.032,.036,.04):
                m=loopmass(Q,L,d,dT)
                if m['dp']>6: continue
                M=n*8*2.5*kgm+sum(m[k] for k in('fluid','pipe','shield','pumps','power'))
                if o is None or M<o['kg']: o=dict(kg=M,panels=n,area=n*20,dT=dT,d=d*1e3,wing=wing(Q,L,st,e,et),kW=m['kW'],dp=m['dp'],loop=M-n*20*kgm)
    return o
print('CHEAPEST COOLING for a cold plate of ... (3.5 kg per m2, mirror strip 5 m)'); O['curve']={}
for q,n in((Q0,'1.21 MW, book'),(Q0*.92,'1.11 MW, after a gathering loss of 8%'),(Q0*.92*10/15,'0.74 MW, frame loses 10% and not 15%'),(Q0*.5,'0.61 MW, half light')):
    O['curve'][n]={}
    for T in(80,90,100,110,120,130,145,160):
        b=best(T,q); O['curve'][n][T]=b; print(f'  {n:40s} plate {T}: '+(f"{b['kg']/1e3:.2f} t, {b['area']} m2, wing {b['wing']:.0f}, dT {b['dT']}, pipe {b['d']:.0f}, {b['kW']:.1f} kW" if b else 'not found'))
# =============================================================== 3. loop that boils and condenses (methanol, usual values from memory: 100 C, 3.5 bar, 1.0 MJ/kg, 4 kg/m3 as gas)
def loop2p(Q,L,d=.040):
    m=Q/8/1.01e6; v=m/4/(pi/4*d*d); f=.184*(4*v*d/1.2e-5)**-.2; dp=f*(L+2.5)/d*.5*4*v*v/3+10*.5*4*v*v; n=8*(L+2.5)
    return dict(kg=n*(pi*(d+WALL)*WALL*2700+pi*.0115*WALL*2700)*1.25+n*pi*(d+2*WALL+2*GAP)*BUMP*2700*1.3+2*n*pi/4*.01**2*714+60+20*.5,dp_kPa=dp/1e3,v=v)
say('boiling loop, as drawn length: kg, pressure loss, speed',loop2p(Q0,52.5))
# =============================================================== 4. many random cases. Limit on the cold plate under the laser units
NN=20000
def mc(L,st,light=1.,twoph=False,loss=(.13,.18),e=(.80,.89),skin=.25e-3,dT=25.,seed=7,gather=(.05,.13),share=1.):
    r=np.random.default_rng(seed); U=lambda a,b:r.uniform(a,b,NN); ee=U(*e); Q=AT_FRAME*(1-U(*gather))*(1-2*st*L*4/A_FILM)*light*U(*loss)*share; dead=U(.02,.12); a=np.array([TAB[(st,.80)],TAB[(st,.88)]]); u=(ee-.8)/.08; A_=a[0,0]+(a[1,0]-a[0,0])*u; B_=a[0,1]+(a[1,1]-a[0,1])*u
    T=np.full(NN,100.)
    for _ in range(25):
        h=4*ee*sg*(T+K0)**3; mm=np.sqrt(h/(170*skin))*.05; T=((B_+A_*Q/(np.tanh(mm)/mm)/(1-dead)/(4*L))/sg)**.25-K0
    j=U(8,20); p=U(8,15); d=U(1,5) if twoph else dT/2; return T,T+j+d+p,Q
def level(L,st,lim,want=.9,**k): # how much light may be sent so that 9 of 10 cases stay under the limit
    f=lambda x:float((mc(L,st,light=x,**k)[1]<=lim).mean())-want
    if f(1.)>=0: return 1.
    if f(.02)<0: return 0.
    return brentq(f,.02,1.,xtol=.003)
print('RANDOM CASES'); O['mc']={}
def kg(L,st,kgm,two,Q=Q0*.91): n=L*16; b=loopmass(Q,L,.028,25); return n*kgm+(loop2p(Q,L)['kg'] if two else sum(b[k] for k in('fluid','pipe','shield','pumps','power')))
DES=[('A as drawn',52.5,0,{},0),('A + mirror strip',52.5,2.5,{},0),('A + strip + boiling loop',52.5,2.5,dict(twoph=True),1),('B 63 thinner panels',78.75,0,{},0),('B + mirror strip',78.75,2.5,{},0),('B + strip + boiling loop',78.75,2.5,dict(twoph=True),1),('C 73 panels + strip',91.25,2.5,{},0),('C + boiling loop',91.25,2.5,dict(twoph=True),1),('B + strip + boiling loop, frame loses 9 to 12%',78.75,2.5,dict(twoph=True,loss=(.09,.12)),1),('A + strip + boiling loop, frame loses 9 to 12%',52.5,2.5,dict(twoph=True,loss=(.09,.12)),1)]
for n,L,st,k,two in DES:
    w,t,Q=mc(L,st,**k); d=dict(area=L*16,wing=[float(x) for x in np.percentile(w,[5,50,95])],plate=[float(x) for x in np.percentile(t,[5,50,95])],pass120=float((t<=120).mean()*100),pass145=float((t<=145).mean()*100),light120=level(L,st,120,**k)*100,light145=level(L,st,145,**k)*100,light100=level(L,st,100,**k)*100,kg25=kg(L,st,2.5,two,float(np.median(Q))),kg35=kg(L,st,3.5,two,float(np.median(Q))),lost=2*st*L*4/A_FILM*100); O['mc'][n]=d
    print(f"  {n:48s} {d['area']:5.0f} m2 wing {np.round(d['wing'])} plate {np.round(d['plate'])} <=120: {d['pass120']:.0f}% <=145: {d['pass145']:.0f}%  light for 9 of 10 at 100/120/145: {d['light100']:.0f}/{d['light120']:.0f}/{d['light145']:.0f}%  {d['kg25']/1e3:.1f} to {d['kg35']/1e3:.1f} t")
# =============================================================== 5. other ways to lose 1.1 MW
Q1=Q0*.91; tf=lambda out:(((.85*GL-out)/(1.7*sg))**.25-K0)
say('film with lasers on, C',tf(OUT)); say('each MW more heat left on the film warms it by, degrees',tf(OUT-1e6/A_FILM)-tf(OUT)); say('wings needed per MW at 79 C, m2 of the drawn kind',1460/1.215)
say('last step moved to the film (heat stays there), frame keeps 3% of the light as heat, MW',AT_FRAME*.03/1e6); Qp=AT_FRAME*.03
for T in(100,120): b=best(T,Qp,st=0); say(f'   cooling then for a plate of {T} C: t, m2',[round(b['kg']/1e3,2),b['area']])
def heatpump(Tc,Th,Q,eff=.45): W=Q/((Tc+K0)/((Th-Tc))*eff); return W
for Th in(120,140): W=heatpump(35,Th+20,Q1); n=brentq(lambda L:wing(Q1+W,L,2.5,.86,fin(Th)*.93)-Th,10,400); say(f'heat pump 35 C to wings at {Th} C: power MW, wing m2, wing t at 3.5, machine t at 3 to 6 kg per kW',[W/1e6,n*16,n*16*3.5/1e3,Q1*3e-6,Q1*6e-6])
F1=lambda T,e:2*e*sg*(T+K0)**4-.98*e*sg*322.3**4; A_drop=Q1/F1(95,.6); m=Q1/1800/30.; say('sheet of oil drops at 95 C: area m2, oil in flight kg, flow kg/s, lost in ten years kg if 1 drop in a million misses',[A_drop,A_drop*.67*950*2e-4,m,m*3.156e8*1e-6])
say('belt: contact area m2 needed at 300 to 1000 W/m2K and 20 degrees',[Q1/(300*20),Q1/(1000*20)])
say('light cut: wing area m2 and t at plate 120 for 70% light',(lambda b:[b['area'],b['kg']/1e3])(best(120,Q1*.7)))
# =============================================================== 6. calm zone at 45 C
hot=408.; cold=318.; Af=pi*2.015**2; Ab_=.88*sg*cold**4; mli=.03*sg*(hot**4-cold**4)*Af*1.3; feet=57*1e-4*7/.05*90; say('heat that leaks from the hot zone into the calm zone, W: blanket, 57 feet',[mli,feet])
for s in(.001,.003,.005): q=6.87e6*s+mli+feet; say(f'  light soaked up by the lenses {s*100:.1f}%: heat W, own radiator m2 at 40 C that looks only away from the film',[q,q/(.88*sg*313**4*.9)])
# =============================================================== 7. small stones (Gruen flux at 1 AU, 2.5 g/cm3)
yr=3.15576e7
def grun(m): return yr*((2.2e3*m**.306+15)**-4.38+1.3e-9*(m+1e11*m**2+1e27*m**4)**-.36+1.3e-16*(m+1e6*m**2)**-.85)
mg=lambda d:pi/6*2.5*(d*100)**3
def bare(t_mm,v): return brentq(lambda d:1.8*5.24*d**(19/18)*95**-.25*(2.5/2.7)**.5*(v/5.1)**(2/3)-t_mm/10,1e-4,3)*1e-2
def whipple(tw_mm,S_mm,v,sig=35.): return 3.918*(tw_mm/10)**(2/3)*2.5**(-1/3)*2.7**(-1/9)*(v*math.cos(pi/6))**(-2/3)*(S_mm/10)**(1/3)*(sig/70)**(1/3)*1e-2
r7=np.random.default_rng(11); n7=3000; vv=r7.uniform(15,25,n7); ff=np.exp(r7.normal(0,math.log(2)/1.28,n7)); O['stones']={}
def holes(A,crit): return np.array([ff[i]*grun(mg(crit(vv[i])))*A*10 for i in range(n7)])
def seven(l): p=np.exp(-l/8); return float(np.mean(p**8+8*p**7*(1-p)))*100
for n,L,od,cr in(('bare pipe, wall 1.5, wings as drawn',52.5,.033,lambda v:bare(1.5,v)),('bare pipe, wall 3',52.5,.036,lambda v:bare(3,v)),('bare pipe, wall 5',52.5,.040,lambda v:bare(5,v)),('wall 1.5 and thin sheet 0.3 at 20 mm',52.5,.033,lambda v:whipple(1.5,20,v)*.8),('wall 1.5 and thin sheet 0.3 at 40 mm',52.5,.033,lambda v:whipple(1.5,40,v)*.8),('same, wings of 78.75 m, boiling loop (one gas pipe 43 and one small pipe)',78.75,.028,lambda v:whipple(1.5,40,v)*.8)):
    A=8*2*(L+2.5)*pi*od; h=holes(A,cr); O['stones'][n]=dict(holes=[float(x) for x in np.percentile(h,[5,50,95])],none=float(np.exp(-h).mean()*100),seven=seven(h)); print(f"  {n:74s} holes in ten years {np.round(np.percentile(h,[5,50,95]),2)}  no hole at all {np.exp(-h).mean()*100:.0f}%  at least 7 of 8 loops left {seven(h):.0f}%")
for w_al in(1.2,1.6,2.2):
    h=np.array([ff[i]*grun(mg(bare(w_al,vv[i])))*pi*.0127*2*10 for i in range(n7)]); d=1-np.exp(-h); say(f'share of the small sealed pipes lost in ten years, wall and skin together like {w_al} mm of aluminium, % [5,50,95]',[round(float(x)*100,1) for x in np.percentile(d,[5,50,95])])
hp=8*2*41; say('hoses at the hinges, wings as drawn: for 95% chance that at most one loop leaks, a hose may leak with a chance of 1 in',[hp,1/(1-(1-brentq(lambda p:binom.cdf(1,8,p)-.95,1e-4,.5))**(1/82))])
say('same for 62 hinges',1/(1-(1-brentq(lambda p:binom.cdf(1,8,p)-.95,1e-4,.5))**(1/124)))
# =============================================================== 8. freezing
def idle(L,st,Thold=None,e=.88):
    a,b=(lambda r:(r['a'],r['b']))(arm(0,L,stripe=st,e=e,lasers=False)); 
    return T4(b) if Thold is None else (sg*(Thold+K0)**4-b)/a*4*L
for L,st in((52.5,0),(78.75,2.5)): say(f'lasers off, film in the Sun, wings {L} m, strip half width {st}: they settle at C; heat to hold them at -20 C, kW',[idle(L,st),max(0,idle(L,st,-20)/1e3)])
def cooltime(L,st,T0,Tend,mc_):
    a,b=(lambda r:(r['a'],r['b']))(arm(0,L,stripe=st,lasers=False)); T=T0+K0; t=0
    while T>Tend+K0 and t<864000: T-=(sg*T**4-b)/a*4*L*.85/mc_*10; t+=10
    return t/3600
say('hours from 110 C down to -20 C after the light stops: as drawn (never) ; 78.75 m wings with strip, 1.0 t of water and glycol',cooltime(78.75,2.5,110,-20,1000*3500+4400*900)); say('film gone dark (turned from the Sun): wings alone in the cold lose, kW at -20 C',2*840*.88*sg*253**4/1e3)
# =============================================================== 9. power units of the engines on the climb
r9=np.random.default_rng(12); N9=20000; U9=lambda a,b:r9.uniform(a,b,N9)
def plate9(T,P): F=U9(.25,.5); e=U9(.80,.88); fw=U9(.75,.92); return P/(sg*e*fw*(2*(T+K0)**4-2*F*(U9(45,62)+K0)**4))
for n,P,T in(('book: 6% stays as heat, 60 C',5904,60),('80 C',5904,80),('95 C',5904,95),('sold units 97%, 80 C',98.4e3*(1/.97-1)*1.12,80),('direct drive 98 to 99.2%, 60 C',98.4e3*.014*1.12,60)): A=plate9(T,P); say(f'fold-out plate for each pod, two faces, {n}: m2 [5,50,95], kg for all four at 3 kg/m2 (95)',[round(float(x),1) for x in np.percentile(A,[5,50,95])]+[round(float(np.percentile(A,95))*4*3)])
say('same heat of all pods spread over the small sail, degrees warmer',(lambda x:x/(4*1.7*sg*320**3))(4*5904/2100))
# =============================================================== 10. gathering 9,984 threads
r10=np.random.default_rng(13); st1=r10.uniform(.015,.045,(40000,3)); tot=1-np.prod(1-st1,1); O['gather_loss']=[float(x) for x in np.percentile(tot,[5,50,95])]; print('three steps of about 22 to 1, each losing 1.5 to 4.5%: total loss [5,50,95] %',np.round(np.percentile(tot,[5,50,95])*100,1),' one step measured by others: 1.9% at low power, 4.1% at 2.1 kW')
S1=872.7; 
for l,n in((.03,'last of three steps, 3%'),(.045,'last step, 4.5%'),(.10,'all in one box, 10%')): 
    P=S1*l; say(f'   {n}: heat of one box W, plate m2 at 95 C on a stand (film behind it), g',(lambda A:[P,A,A*.4e-3*2700*1e3])(P/(sg*.85*.85*(2*368**4-1.0*322**4))))
def disc(P,R,t,k=1500,Tm=322.3,cell=6.25,n=900): # same heat glued on the film through a graphite disc
    Rr=math.sqrt(cell/pi); re=np.linspace(0,Rr,n+1); rc=(re[1:]+re[:-1])/2; ar=pi*(re[1:]**2-re[:-1]**2); src=np.where(rc<.02,ar,0.); src*=P/src.sum(); g=(np.where(re[1:-1]<R,k*t,0)+7.5e-3)*2*pi*re[1:-1]/np.diff(rc); T=np.full(n,Tm); q=1.7*sg*Tm**4
    for _ in range(80):
        h=6.8*sg*T**3; b=src+ar*(q-1.7*sg*T**4+h*T); D=h*ar; D[:-1]+=g; D[1:]+=g; a=np.zeros((3,n)); a[0,1:]=-g; a[1]=D; a[2,:-1]=-g; Tn=solve_banded((1,1),a,b)
        if abs(Tn-T).max()<1e-6: break
        T=Tn
    return float(T[0]-Tm)
for P in(1.2,13,26,39,87): say(f'   {P} W glued on the film: degrees hotter on discs of 0.12 m x 25 um, 0.2 m x 100 um, 0.3 m x 200 um (radius)',[round(disc(P,R,t),0) for R,t in((.06,25e-6),(.2,100e-6),(.3,200e-6))])
modes=(2*pi*100e-6*.22/.976e-6)**2/4; say('separate beams that one 0.2 mm fibre can hold at the very most (one / both directions of swing)',[modes,2*modes]); say('threads for each strip',9984); say('glass weight if every strip needs 2 / 3 / 4 fibres, kg',[180*x for x in(2,3,4)])
for g in(.05,.08,.13): e=1-g; say(f'gathering loss {g*100:.0f}%: light sent MW, grid MW, heat in frame MW, film warmer by',[6.865*e,.88*e,Q0*e/1e6,tf(OUT-8.326e6*g/A_FILM)-tf(OUT)])
# =============================================================== 11. centre unit
lam=1.064e-6; W=1026.
def hexshare(lv,R,size=4.,dead=(),half=None,W=W,n=300):
    y,x=np.mgrid[-1:1:n*1j,-1:1:n*1j]*2.3; m=np.zeros((n,n)); e=.5*.99; i=0
    for q in range(-2,3):
        for s in range(-2,3):
            if abs(q+s)<=2:
                ring=max(abs(q),abs(s),abs(q+s)); X=abs(x-q*np.sqrt(3)/2); Y=abs(y-(s+q/2)); m[(Y<e)&(X*np.sqrt(3)/2+Y/2<e)]=0 if i in dead else np.sqrt(lv[ring]); i+=1
    dx=size/5*(4.6/(n-1)); g=(np.arange(61)-30)/60*W; u=(np.arange(n)-n/2)*dx; A=np.exp(-2j*pi*np.outer(g,u)/(lam*R)); E=A@m@A.T; return float((abs(E)**2).sum()*(W/60)**2*dx**4/(lam*R)**2/((m**2).sum()*dx**2))
Rs=np.linspace(1.3e9,1.8e9,6); r11=np.random.default_rng(5); Z=60000; RR=r11.uniform(1.3e9,1.8e9,Z); jj=r11.uniform(1,7,Z)*4.848e-9; ns=r11.uniform(30,60,Z); lo=r11.uniform(.96,.99,Z)
def link(lv,dead=(),W=1026.,goal=.70): c=[hexshare(lv,x,dead=dead,W=W) for x in Rs]; x=np.interp(RR,Rs,c)*np.exp(-(2*pi*ns*1e-9/lam)**2)*np.exp(-(jj/(lam/4.*.45))**2)*lo; return [round(float((x>=goal).mean()*100),1)]+[round(float(v),1) for v in np.percentile(x,[5,50,95])*100]
O['centre']={}
for n,a,rel in(('all work',dict(lv=(1,.7,.3)),1+4.2+3.6),('centre dead (check: book says 22%)',dict(lv=(0,.7,.3)),7.8),('centre has two halves, one is dead',dict(lv=(.5,.7,.3)),8.3),('centre dead, inner ring up to 1.0, outer stays',dict(lv=(0,1,.3)),9.6),('centre dead, outer ring lowered to 0.1',dict(lv=(0,.7,.1)),5.4),('centre dead, outer ring off',dict(lv=(0,.7,0)),4.2),('centre dead, inner 0.5, outer 0.35',dict(lv=(0,.5,.35)),7.2),('centre dead, relay 1,150 m wide',dict(lv=(0,.7,.3),W=1150.),7.8),('centre dead, goal 60% and not 70%',dict(lv=(0,.7,.3),goal=.60),7.8),('robot moved an outer unit to the centre: one outer gap',dict(lv=(1,.7,.3),dead=(0,)),8.5),('two outer gaps, opposite',dict(lv=(1,.7,.3),dead=(0,18)),8.2),('two outer gaps, side by side',dict(lv=(1,.7,.3),dead=(0,1)),8.2),('one inner unit dead',dict(lv=(1,.7,.3),dead=(4,)),8.1)):
    v=link(**a); O['centre'][n]=v+[round(rel/8.8*100)]; print(f'  {n:58s} pass {v[0]:5.1f}%  lands {v[1:]}  light sent {rel/8.8*100:.0f}% of full')
for p in(.90,.95,.99): say(f'unit lives ten years with chance {p}: centre lives, one unit / two halves / one unit and a robot swap that works in 8 of 10 cases',[p,1-(1-p)**2,p+(1-p)*.8])
# =============================================================== 12. what the choice does to the rest
n=63; say('63 panels in the old space of 850 mm: thickness of one, mm',850/63); say('turning weight of the wings against the film: old, new',[2100*(1.5**2+1.5*54+54**2)/3/2*1.0/(5120*245**2/6/2),4400*(80**2)/3/2/(5120*245**2/6/2)])
say('small sail loses to the strip, m2 and kW of 543; side it then needs, m',[4*(23.75-6.25)*5,4*(23.75-6.25)*5*.2586*.95/.95,math.sqrt(49**2+4*(23.75-6.25)*5)])
# =============================================================== 13. shares that pass and what the rocket feels
A411=(RAD_BUDGET-loop2p(Q0*.3,26)['kg'])/3.5; say('the 2.11 t of the budget, honest weights and boiling loop: m2 of wing left, light it can cool at 120 C, %',[A411,level(A411/16,2.5,120,twoph=True)*100])
for T in(60,80,95): A=plate9(T,5904); say(f'two flaps of 2 x 2 m on each pod are enough with the plate at {T} C, share %',float((A<=8).mean()*100))
for T in(60,80,95): A=plate9(T,5904)*0+5904/(sg*U9(.80,.88)*U9(.75,.92)*((T+K0)**4-U9(.0,.25)*(U9(45,62)+K0)**4)); say(f'only the bare outside of the pod, one face of 4 m2, plate at {T} C, share %',float((A<=4).mean()*100))
s=U9(.0005,.005); front=.88*sg*318**4*Af; 
for A in(0,20,40,70): say(f'calm zone at 45 C: own panel of {A} m2 plus the front plate itself is enough, share %',float((6.87e6*s+mli+feet<=A*.9*.88*sg*313**4+front).mean()*100))
r13=np.random.default_rng(14)
for n in(1,2,4): cap=n*10029; use=9984/cap; say(f'{n} fibre(s) for a strip: share of the greatest possible filling, %',use*100)
for lim in(.5,.3): need=r13.uniform(.15,.6,20000); say('   share of cases in which 1, 2, 4 fibres are enough if real gathering can use 15 to 60% of the limit',[float((9984/(k*10029)<=need).mean()*100) for k in(1,2,4)]); break
say('film above the wings with small lasers on it (4 degrees more), as drawn / with strip and 63 panels',[G[0]['cells']+4,62.6+4])
def heatglycol(): return 1-(.5*(1+math.erf((-30.6+34)/(6*math.sqrt(2)))))
say('water and glycol stays liquid without heaters behind a mirror strip (6 degrees of spread), share %',(1-heatglycol())*100)
try:
    sys.path.insert(0,'./old_245m'); import mission_calc as mcz
    f=C['wet']/C['dryM']
    for add in(0,.7,1.5,2.0,3.3): say(f'cooling {add} t heavier than its budget (plus 20% reserve): package for one and for two collectors, t',[round(float(mcz.stg((C['dryM']+add*1.2)*f*n+.4*n)),1) for n in(1,2)])
except Exception as ex: print('mission_calc not used:',ex)
json.dump(O,open('./heat2_out.json','w'),indent=1,default=float)
