"""Relay station: STRUCTURE AND MECHANISM. Runs alone (numpy, scipy), prints the numbers, writes structure.json next to it.
SI units inside. Labels: D = documented (link in SRC), C = calculated here, G = our guess, P = project file of the collector.
Main sheet lies in x,y. w = movement out of the plate. Own finite element model at the end (beams + strings + springs), checked against known formulas."""
import json, math, os
import numpy as np
from scipy.linalg import eigh, eigvalsh
from scipy.integrate import quad
pi=math.pi; OUT={}; SRC={}
def put(sec,k,v,lab,how=''):
    if isinstance(v,(np.floating,np.integer)): v=float(v)
    r=lambda x: float(f'{x:.4g}') if isinstance(x,float) else ([r(y) for y in x] if isinstance(x,(list,tuple,np.ndarray)) else x)
    OUT.setdefault(sec,{})[k]=dict(value=r(v),label=lab,how=how); print(f'  {k:66s} {r(v)}  [{lab}] {how}')
def H(t): print('\n== '+t)
S=205.; L=S/2**.5; A=S*S-12*12; SB=5.670374e-8; n0=7.2921e-5; lam=299792458./5.8e9; yr=3.15576e7
SRC.update(nasa_booms='https://ntrs.nasa.gov/api/citations/20170001569/downloads/20170001569.pdf', dlr_boom='https://scispace.com/pdf/lightweight-deployable-booms-design-manufacture-verification-3mngcu5x3w.pdf',
 dlr_sail='https://elib.dlr.de/130802/1/ISSS_SolarSailConcept_Hillebrandt.pdf', nasa_creep='https://ntrs.nasa.gov/api/citations/20210021369/downloads/NASA-TM-20210021369%20Jan2022.pdf',
 kapton='https://static.elitesecurity.org/uploads/4/0/4056124/DEC-Kapton-summary-of-properties.pdf', vectran='https://ntrs.nasa.gov/api/citations/20050040773/downloads/20050040773.pdf',
 m55j='https://compositesworld.com/articles/designing-for-dimensional-stability-in-space', caltech_160='https://authors.library.caltech.edu/records/v5pac-cwn85', caltech_dolce='https://www.its.caltech.edu/~sslab/PUBLICATIONS/Gdoutos-SciTech2022-SSPD_1_and_DOLCE.pdf',
 nrl_tile='https://drum.lib.umd.edu/handle/1903/14811', irosa='https://spaceflightnow.com/2021/06/02/new-solar-arrays-ready-to-upgrade-international-space-stations-power-grid/', iss_truss='https://en.wikipedia.org/wiki/Integrated_Truss_Structure',
 trusselator='https://www.engr.washington.edu/files/facresearch/docs/ccam-jan2016/CCAM-Aerosapce-TethersUnlimited-Hoyt.pdf', meteoroids='https://arxiv.org/pdf/1510.06374')

# ------------------------------------------------------------ 1. boom
H('1. BOOM: two bonded half shells, 440 x 390 mm, lips 45 mm, wall 0.5 mm (same as the collector)')
b_,hh,lip,t=.22,.195,.045,.5e-3; E1=90e9; rho=1600.
ds=lambda x:math.sqrt(1+(hh*pi/2/b_*math.sin(pi*x/2/b_))**2); Y=lambda x:hh*math.cos(pi*x/2/b_)
arc=quad(ds,-b_,b_)[0]
def Ix(q): h=hh*q; d=lambda x:math.sqrt(1+(h*pi/2/b_*math.sin(pi*x/2/b_))**2); return 2*quad(lambda x:(h*math.cos(pi*x/2/b_))**2*d(x)*t,-b_,b_)[0]
Iy=2*quad(lambda x:x*x*ds(x)*t,-b_,b_)[0]+4*t*lip*(b_+lip/2)**2; Acs=2*arc*t+4*t*lip
EIx,EIy=E1*Ix(1),E1*Iy; kgm=1.175
put('boom','length_m',L,'C','205 / root 2'); put('boom','flat_width_mm',(arc+2*lip)*1e3,'C'); put('boom','EI_small_axis_Nm2',EIx,'C','E 90 GPa: between 71.7 and 101 GPa of the NASA laminates')
put('boom','EI_big_axis_Nm2',EIy,'C'); put('boom','bare_kg_per_m',Acs*rho,'C'); put('boom','kg_per_m',kgm,'P','book/calc45.py, with glue and coating')
# local buckling of the wall: M = .6 pi E r t^2 (thin tube, times a knock-down). Test on the DLR boom: EI 5298, find r,t from EI and 100 g/m
Ed=70e9; m_d=.100/1.15; f=lambda r:Ed*pi*r**3*(m_d/1600/(2*pi*r)); rd=math.sqrt(5298*2*1600/Ed/m_d); td=m_d/1600/(2*pi*rd); Md=.6*pi*Ed*rd*td**2
put('boom','check_DLR_tube_radius_mm / wall_mm',[rd*1e3,td*1e3],'C','round tube with the EI (5,298) and weight (100 g/m) of the DLR boom, E 70 GPa assumed')
put('boom','check_DLR_kink_moment_formula_Nm',Md,'C','tests of DLR: 51.5 to 83.9'); kd=51.5/Md; put('boom','knock_down_from_test',kd,'C','lowest test / formula')
Mk=.6*pi*E1*hh*t*t; Mall=Mk*min(kd,.6)/2; put('boom','kink_moment_ours_Nm (formula, allowed with safety 2)',[Mk,Mall],'C','knock-down not above 0.6')
put('boom','longest_built',[14.,16.5],'D/M','14 m DLR (read). 16.5 m NASA is from the title words of a search, not read'); put('boom','times_longer_than_14_m',L/14,'C')
coil=lambda ri:math.sqrt(ri**2+L*2*t/.85/pi); put('boom','coil_outer_diameter_mm for hub 600 / 1200 mm',[2e3*coil(.3),2e3*coil(.6)],'C')
put('boom','wall_strain_flattening_% / rolling on 600 mm_%',[t/2*hh*(pi/2/b_)**2*100,t/.6*100],'C','breaking strain in pressure about 1.0% (NASA table)')
put('boom','4_booms_kg',4*L*kgm,'C')

# ------------------------------------------------------------ 2. sheet, spool, room, weight
H('2. SHEET: strips 2.5 m wide, rolled on four spools')
W=2.5; ns=int(S/2/W); put('sheet','strips_per_quarter / panel',[ns,4*ns],'C')
strip_len=A/W; tape=2*strip_len*10e-3*.1e-3*1600; batt=strip_len/W*W*30e-3*.15e-3*1600
put('sheet','strip_length_total_m',strip_len,'C'); put('sheet','edge_tapes_kg (carbon 10 x 0.1 mm, two on each strip)',tape,'C'); put('sheet','battens_kg (carbon lens 30 x 0.15 mm, 2.5 m, one each 2.5 m)',batt,'C')
def room(free,core,w,ri,pf):
    """four spools round a core: outer radius of a spool, sheet thickness that fits"""
    ro=min((free-core)/4,(free+core)/4*math.sin(pi/4)-.02)-.03; V=4*pi*(ro**2-ri**2)*w; return ro,V,V*pf/A
rows=[]
for nm,free,core in(('Falcon cone, 4.6 m free',4.6,1.2),('7 m cone, 6.3 m free',6.3,1.6),('8.7 m cone, 7.9 m free',7.9,2.0)):
    for pf in(.25,.40,.55):
        ro,V,th=room(free,core,W,.25,pf); rows.append([nm,round(ro*1e3),round(V,1),pf,round(th*1e3,3)]); print('   ',rows[-1])
put('sheet','room [cone, spool radius mm, room m3, share filled, sheet mm that fits]',rows,'C','spool tube radius 250 mm. Share filled: 0.25 is the plan of the collector, 0.4 is our guess for flat strips')
ro,V,th7=room(6.3,1.6,W,.25,.40); TH=.20e-3
def wind(th,pf,ri=.25,n=4000):
    """one quarter, two arms wound together. returns outer radius, turns, slip between two neighbour strips at the far end, slip of the whole pack"""
    lay=th/pf; x=np.linspace(0,S/2,n); st=np.minimum(ns,(S/2-x)/W); tk=st*lay; c=np.concatenate([[0],np.cumsum((tk[1:]+tk[:-1])/2*np.diff(x))]); k=(A/4*lay/W)/(2*c[-1]); r=np.sqrt(ri**2+2/pi*c*k); ang=np.trapezoid(1/r,x)
    return r[-1],ang/2/pi,ang*lay,tk.max()
rw,tu,sl,pk=wind(TH,.40); put('sheet','chosen_mean_thickness_mm',TH*1e3,'G','weight decides, not room'); put('sheet','spool_outer_radius_mm / turns',[rw*1e3,tu],'C'); put('sheet','pack_thickness_in_the_middle_mm',pk*1e3,'C')
put('sheet','slip_between_two_neighbour_strips_at_the_end_mm',sl*1e3,'C','turning angle x layer. A glued fold cannot slip, so strips hang together with loose ties'); put('sheet','cell_strain_on_250_mm_tube_%',TH/2/.25*100,'C')
B=(2.5e9*(50e-6)**3/12); put('sheet','thickness_and_weight: 0.5 mm sheet at 1 g/cm3 weighs_t',.5e-3*1000*A/1e3,'C','more than the 14 t rocket. So 0.5 mm would fit in an 8.7 m cone but cannot fly')
Tl=.3; put('sheet','pull_N_per_m',Tl,'G','DLR sail: 69 kPa x 5 micrometres = 0.35 N/m'); put('sheet','pull_of_one_strip_N',Tl*W,'C'); P0=Tl*L; put('sheet','push_in_boom_at_root_N',P0,'C','pull x boom length')
psun=4.56e-6*1.3; sag=psun*S**2/8/Tl; put('sheet','sag_of_longest_strip_by_sunlight_mm / slope_mrad',[sag*1e3,4*sag/S*1e3],'C')
# weights
rng=np.random.default_rng(7)
other=1600.; core=900.; drives=4*45.; heads=4*4.; springs=8*ns*.02+12.; ropes=4*L*10e-3*.3e-3*1600+3; roof=4*L*2*.9*.020
fixed=4*L*kgm+tape+batt+core+drives+heads+springs+ropes+roof+other
lim=(14000/1.15-fixed)/A*1e3; put('weight','structure_kg [booms, tapes, battens, core, drives, heads, springs, boom lines, roofs]',[4*L*kgm,tape,batt,core,drives,heads,springs,ropes,roof],'C/G','core 900, drives 45 each, heads 4 each are guesses')
put('weight','place_kept_for_engines_argon_computers_kg',other,'G','other specialists decide'); put('weight','heaviest_sheet_with_cells_and_antennas_g_per_m2',lim,'C','14 t rocket, 15% reserve'); SIG=.160
tot=(fixed+SIG*A)*1.15; put('weight','panel_with_160_g_per_m2_sheet_t (reserve in)',tot/1e3,'C','160 g/m2 = Caltech paper design, never built'); put('weight','panel_g_per_m2',tot/S**2*1e3,'C')
put('weight','reserve_kg',.15*(fixed+SIG*A),'G'); fh=(14900+4500)/math.exp(1060/348/9.80665)-4500; put('weight','Falcon Heavy thrown away, straight to 35,786 km_t',fh/1e3,'C','from 14.9 t at C3 0.26 (project file), 1,060 m/s more, empty stage 4.5 t is our guess. Launch engineer decides'); put('weight','  heaviest sheet then_g_per_m2',(fh/1.15-fixed)/A*1e3,'C')
st=(fixed-other)*1.15; put('weight','structure_only_g_per_m2',st/S**2*1e3,'C')
today={'NRL tile, sunlight in, microwaves out, tested in vacuum':21.9,'iROSA wing with its box, electricity only':690/(19*6.),'old ISS wing, electricity only':1100/(34*12.)}
for k_,v in today.items(): put('today',k_,[v,v*A/1e3,v*A/14000,v/SIG],'D/C','kg/m2, t for one 205 m panel, flights of 14 t, times heavier than 160 g/m2')

# ------------------------------------------------------------ 3. heat
H('3. HEAT AND COLD')
def cool(C,T0,eps=.85,qe=5.4,pen=128.,qsun=None):
    q0=2*eps*SB*T0**4; T=T0; o={}; dt=.25; 
    for i in range(int(70*60/dt)):
        tt=i*dt; q=max(0,1-tt/pen)*(q0-eps*qe)+eps*qe; T+=dt*(q-2*eps*SB*T**4)/C
        for m in(120,180,300,600,4199): 
            if abs(tt-m)<dt/2: o[m]=T-273.15
    return o
pen=2*math.radians(.533)/2/(2*pi/86164)*1.0; put('heat','half_shadow_seconds',pen,'C','the Sun is 0.533 degrees wide, the relay moves 360 degrees a day')
cs=cool(SIG*1000,333.,pen=pen); cb=cool(t*1600*900,300.,pen=pen); put('heat','sheet_C after 2,3,5,10,70 min',[cs[k] for k in(120,180,300,600,4199)],'C','160 J/m2K, start 60 C, earth glow 5.4 W/m2'); put('heat','boom_wall_C after 2,3,5,10,70 min',[cb[k] for k in(120,180,300,600,4199)],'C')
dT=333.-273.15-cs[4199]+0; put('heat','sheet_drop_K',dT,'C')
mats={'Polyimide film (Kapton HN)':20e-6,'Vectran rope':-4.8e-6,'NASA boom laminate [45PW/0]':-.07e-6,'M55J cyanate ester, quasi-isotropic':-.14e-6,'Aluminium (text book)':23e-6,'Titanium (text book)':8.6e-6}
put('heat','stretch of 205 m, mm [part: change over the drop]',[[k,round(-v*dT*S*1e3,1)] for k,v in mats.items()],'D/C','minus = gets longer in the cold'); put('heat','slack_for_one_tile_of_2.5_m_mm',20e-6*dT*W*1e3,'C')
Tr=(.35*1361/(.63*SB))**.25; ql=.03*SB*(Tr**4-280**4); put('heat','heat that reaches the boom under a silver roof_W/m2 (bare boom)',[ql,.85*1361],'C','roof: takes 35% of the sunlight, glows 0.6 outside and 0.03 inside (typical values, not looked up). Edges leak, so we count 10 degrees, not 1')
def kap(a,dTs): return a*dTs/(2*hh)
G=53.; put('heat','boom_bend_at_tip_mm for 0.5 / 0.1 ppm',[kap(.5e-6,G)*L*L/2*1e3,kap(.1e-6,G)*L*L/2*1e3],'C','53 degrees between the two shells in the sun (P, calc45)')
ang=2*math.degrees(math.asin(6378/42164)); put('heat','earth_shadow_longest_min (full / with half shadow)',[ang/360*1436.07,(ang+.533)/360*1436.07],'C','power.json says 81 minutes, twice a day. A plate 35,786 km up passes the shadow once a day')
dl=math.radians(ang/2+.267); dd=math.degrees(math.asin(math.sin(dl)/math.sin(math.radians(23.44))))/360*365.25*4; put('heat','days_with_shadow_a_year',dd,'C'); put('heat','cold_rounds_in_10 / 15 years',[10*dd,15*dd],'C')

# ------------------------------------------------------------ 4. straightness, creep, dust
H('4. STRAIGHTNESS, CREEP, DUST')
k7=2*.01/49; put('misfit','boom of 7 m that is 10 mm crooked: same bend all along 145 m gives_m',k7*L*L/2,'C','NASA: 125 mm on 7 m with metal moulds, below 10 mm with better ones')
seg=np.arange(7,L,7); put('misfit','same but each 7 m piece bends another way_m (1 sigma)',math.sqrt(((L-seg)**2).sum())*k7*7,'C'); ktip=3*EIx/L**3; put('misfit','tip_stiffness_N_per_m',ktip,'C'); put('misfit','force_to_pull_a_tip_1.1_m_N',1.1*ktip,'C')
rel={'width loss 15%':.85,'width loss 30% (NASA, months of storage, small boom)':.70}
put('creep','EI left',[[k,round(Ix(v)/Ix(1),3)] for k,v in rel.items()],'C','lower shell height, same wall'); put('creep','resin_softening_in_one_year_%',[49,15],'D','PMT-F7 / best NASA resin, forecast at 20 C, not measured for a year')
F1=lambda m:(2.2e3*m**.306+15.)**-4.38*yr                       # more than m grams, for each m2 of one side and year
dm=lambda d:pi/6*(d*100)**3*2.5                                   # d in m -> grams, 2.5 g/cm3 assumed
Y15=15*2*A; put('dust','hits_on_the_sheet_in_15_years, bigger than 0.05 / 0.1 / 0.5 / 1 mm',[F1(dm(d))*Y15 for d in(5e-5,1e-4,5e-4,1e-3)],'C','Gruen model, both faces. Man-made pieces not counted')
d=np.geomspace(5e-6*2,5e-3,600); N=np.array([F1(max(dm(x),1e-9)) for x in d]); hole=np.sum(-np.diff(N)*pi/4*((d[1:]*d[:-1])**.5*4)**2); put('dust','area_lost_as_holes_in_15_years_% (hole 4 x the grain, guess)',hole*2*15*100,'C')
Lt=2*strip_len; cut=F1(dm(3e-3))*Lt*.013*2*15; put('dust','tapes_cut_in_15_years (grain above 3 mm or a third of the 10 mm tape)',cut,'C'); cr=F1(dm(3e-3))*4*L*.013*2*15; put('dust','boom_lines_cut_in_15_years (carbon tape 10 x 0.3 mm)',cr,'C','grain above 3 mm')
put('dust','holes_through_a_boom_wall (grain above 0.2 mm), 4 booms',F1(dm(2e-4))*4*L*(2*arc)*15,'C'); put('dust','one_torn_tile_loses_%',W*W/A*100,'C')

# ------------------------------------------------------------ 5. flatness
H('5. FLATNESS')
put('flat','wave_length_mm',lam*1e3,'C'); put('flat','no phase correction: allowed rms_mm for 1 / 5 / 10% loss',[lam/2/pi*math.sqrt(-math.log(1-q))*1e3 for q in(.01,.05,.10)],'C','loss = 1 - exp(-(2 pi e / wave)^2)')
til=lambda d,q:math.sqrt(3*q)*lam/pi/d; put('flat','with correction: allowed tilt of one tile_mrad for 1% loss [0.25, 0.5, 2.5 m tile]',[til(d,.01)*1e3 for d in(.25,.5,2.5)],'C','one axis. loss = (pi d a / wave)^2 / 3'); THL=til(.5,.01); put('flat','that is, over one panel of 205 m_m',THL*S,'C')

# ------------------------------------------------------------ 6. finite element model
H('6. MODEL: beams (booms), strings (strips), springs (ties)')
class Plate:
    def __init__(s,N,kz=2e3,kth=3e3,n=8,EI=EIx,GJ=.2*EIx,Tl=Tl,sig=SIG+(tape+batt)/A,mcore=None,ties=True):
        s.N,s.n=N,n; h=S/n; q=n//2; s.h=h; mcore=mcore or (core+drives+other)*1.15; s.dof={}; s.K=[];s.G=[]; s.xy=[]; s.M=[]
        def D(key,x,y,rot):
            if key not in s.dof: s.dof[key]=len(s.xy); s.xy+= [(x,y,0)]+([(x,y,1),(x,y,2)] if rot else []); s.M+=[0.]+([5.,5.] if rot else [])
            return s.dof[key]
        s.hub=[]; s.boom=[]; s.X=[]; sg=sig*1.15; s.tip={}; s.panel_nodes=[]
        for a in range(N):
            for b in range(N):
                cx,cy=(a-(N-1)/2)*S,(b-(N-1)/2)*S; no={}
                for i in range(-q,q+1):
                    for j in range(-q,q+1):
                        no[i,j]=D((a,b,i,j),cx+i*h,cy+j*h,abs(i)==abs(j)); s.M[no[i,j]]+=sg*h*h*(1 if abs(i)<q else .5)*(1 if abs(j)<q else .5)
                s.panel_nodes.append(list(no.values())); o=no[0,0]; s.hub.append(o); s.X.append((cx,cy)); s.M[o]+=mcore; s.M[o+1]+=mcore*1.2**2; s.M[o+2]+=mcore*1.2**2
                Ti=[0]+[Tl*h*(1 if k<q else .5)+(Tl*h*.5 if k==1 else 0)*0 for k in range(1,q+1)]
                for r in range(1,q+1):
                    for u in range(-r,r):
                        for (p1,p2) in (((r,u),(r,u+1)),((-r,u),(-r,u+1)),((u,r),(u+1,r)),((u,-r),(u+1,-r))): s.spring(s.G,no[p1],no[p2],Ti[r]/h)
                for dx,dy in((1,1),(1,-1),(-1,1),(-1,-1)):
                    for r in range(1,q+1):
                        P=sum(2*Ti[k]/2**.5 for k in range(r,q+1)); n1,n2=no[dx*(r-1),dy*(r-1)],no[dx*r,dy*r]; le=h*2**.5; c,z=dx/2**.5,dy/2**.5
                        s.beam(n1,n2,le,c,z,EI,GJ,P); mb=kgm*1.15*le/2; s.M[n1]+=mb; s.M[n2]+=mb; s.boom.append((n1,n2,c,z,EI))
                    s.M[no[dx*q,dy*q]]+=8.; s.tip.setdefault((2*a+dx,2*b+dy),[]).append(no[dx*q,dy*q])
        s.stars=[]
        if ties:
            for key,tp in s.tip.items():
                if len(tp)<2: continue
                x,y,_=s.xy[tp[0]]; m=D(('star',)+key,x,y,True); s.M[m]+=4.; s.M[m+1]+=.5; s.M[m+2]+=.5; s.stars.append((m,tp))
                for g in tp: s.spring(s.K,m,g,kz); s.spring(s.K,m+1,g+1,kth); s.spring(s.K,m+2,g+2,kth)
        s.kz,s.kth=kz,kth; nd=len(s.xy); s.nd=nd; s.Ke=s.asm(s.K); s.Kg=s.asm(s.G); s.m=np.array(s.M); s.xy=np.array(s.xy)
        s.w=s.xy[:,2]==0; s.R=np.zeros((nd,3)); s.R[s.w,0]=1; s.R[s.w,1]=s.xy[s.w,1]; s.R[s.w,2]=s.xy[s.w,0]; s.R[s.xy[:,2]==1,1]=1; s.R[s.xy[:,2]==2,2]=1   # dof 1 = dw/dy, dof 2 = dw/dx
    def spring(s,L_,i,j,k): L_.append(((i,j),k*np.array([[1,-1],[-1,1.]])))
    def beam(s,n1,n2,l,c,z,EI,GJ,P):
        k=EI/l**3*np.array([[12,6*l,-12,6*l],[6*l,4*l*l,-6*l,2*l*l],[-12,-6*l,12,-6*l],[6*l,2*l*l,-6*l,4*l*l]]); g=-P/30/l*np.array([[36,3*l,-36,3*l],[3*l,4*l*l,-3*l,-l*l],[-36,-3*l,36,-3*l],[3*l,-l*l,-3*l,4*l*l]])
        T=np.zeros((4,6)); T[0,0]=1; T[1,1]=z; T[1,2]=c; T[2,3]=1; T[3,4]=z; T[3,5]=c; q=np.zeros((1,6)); q[0]=[0,c,-z,0,-c,z]; ix=(n1,n1+1,n1+2,n2,n2+1,n2+2)
        s.K.append((ix,T.T@k@T+GJ/l*q.T@q)); s.G.append((ix,T.T@g@T))
    def asm(s,L_):
        K=np.zeros((s_:=len(s.xy),s_))
        for ix,k in L_: K[np.ix_(ix,ix)]+=k
        return K
    def modes(s,nm=None):
        d=1/np.sqrt(s.m); K=(s.Ke+s.Kg)*d[:,None]*d; w2,V=eigh(K,subset_by_index=[0,(nm or s.nd)-1]); return w2,V*d[:,None]
    def heat(s,k):
        f=np.zeros(s.nd)
        for n1,n2,c,z,EI in s.boom: M=EI*k; f[n1+1]-=M*z; f[n1+2]-=M*c; f[n2+1]+=M*z; f[n2+2]+=M*c
        return f
    def flat(s,u):
        """take the best flat plane off; returns largest and rms distance, largest strip and boom slope"""
        w=np.where(s.w)[0]; Aa=np.c_[np.ones(len(w)),s.xy[w,0],s.xy[w,1]]; e=u[w]-Aa@np.linalg.lstsq(Aa,u[w],rcond=None)[0]; return abs(e).max(),math.sqrt((e**2).mean())
    def panel_tilt(s,u):
        o=[]
        for nl in s.panel_nodes:
            nl=np.array(nl); Aa=np.c_[np.ones(len(nl)),s.xy[nl,0],s.xy[nl,1]]; o.append(np.linalg.lstsq(Aa,u[nl],rcond=None)[0][1:])
        o=np.array(o); return np.hypot(*(o-o.mean(0)).T).max()
    def tie(s,u):
        f=[0,0]
        for m,tp in s.stars:
            for g in tp: f[0]=max(f[0],abs(u[m]-u[g])*s.kz); f[1]=max(f[1],math.hypot(u[m+1]-u[g+1],u[m+2]-u[g+2])*s.kth)
        return f
# ---- checks
def check():
    p=Plate(1,n=16,Tl=1e-4,sig=1e-12,mcore=1e9); w2,_=p.modes(12); mt=np.sort(np.sqrt(np.abs(w2)))/2/pi
    f_c=3.516/2/pi*math.sqrt(EIx/(kgm*1.15*L**4)); mtip=8.; f_t=math.sqrt(3*EIx/L**3/(mtip+.2427*kgm*1.15*L))/2/pi
    f_m=[x for x in mt if x>1e-3][0]; put('model','check 1: one boom held at the core, mHz (model / formula)',[f_m*1e3,f_t*1e3],'C','sqrt(3EI/L3/(tip+0.2427 mL))')
    # push that folds a boom, load spread evenly along it, no film: 7.837 EI/L2
    q=Plate(1,n=16,Tl=1.); fix=q.hub[0]; bn=sorted({n1 for n1,*_ in q.boom}|{n2 for _,n2,*_ in q.boom}); 
    K=q.Ke; 
    G=np.zeros_like(K); 
    for ix,k in q.G:
        if len(ix)==6: G[np.ix_(ix,ix)]+=k
    free=[i for n in bn if n!=fix for i in(n,n+1,n+2)]; lam_=eigh(-G[np.ix_(free,free)],K[np.ix_(free,free)],eigvals_only=True)[-1]; put('model','check 2: push that folds a boom, spread along it, N (model / formula)',[L/lam_,7.837*EIx/L**2],'C','7.837 EI / L2')
    # real: with strips that hold it back
    ev=eigh(-q.Kg,q.Ke+1e-6*np.diag(q.m)*0+1e-3*np.eye(q.nd),eigvals_only=True); 
    r=Plate(3,ties=True,kth=1.); w2,_=r.modes(12); put('model','check 3: 3 x 3 with free hinges: swings slower than 4 h with almost free hinges (model / theory)',[int((np.sqrt(np.abs(w2))/2/pi<1/15000).sum()),3+2*2],'C','3 for the whole plate and 2(n-1) fold lines')
    s1=Plate(1); p=Plate(1,n=16,Tl=.3,EI=1e12,GJ=1e12); w2,_=p.modes(6); f_=1/2/(S)*math.sqrt(.3/((SIG+(tape+batt)/A)*1.15)); put('model','check 5: longest strip alone, mHz (model / formula)',[math.sqrt(w2[3])/2/pi*1e3,f_*1e3],'C','sqrt(T/m)/2S. Strips of all lengths, the longest swings first')
    put('model','check 4: turning the whole plate costs (must be 0)',float(abs((s1.Ke+s1.Kg)@s1.R).max()/abs(s1.Ke).max()),'C')
check()
# buckling of a whole free panel: raise the pull until the first swing stops
def first(T,EI=EIx):
    p=Plate(1,Tl=T,EI=EI,GJ=.2*EI); w2,_=p.modes(8); return w2[3]
def crit(EI):
    lo,hi=.1,60.
    for _ in range(24):
        m=(lo+hi)/2; w2,_v=Plate(1,Tl=m,EI=EI,GJ=.2*EI).modes(4); lo,hi=(m,hi) if w2[0]>-1e-9 else (lo,m)
    return lo
T1=crit(EIx); put('panel','pull at which the free panel folds_N_per_m / push at boom root_N',[T1,T1*L],'C'); put('panel','safety_now / with 30% creep of the shell',[T1/Tl,crit(EIx*Ix(.7)/Ix(1))/Tl],'C')
put('panel','careful sum: boom alone, all push at the tip_N',pi**2*EIx/4/L**2,'C','pi2 EI / 4L2'); put('panel','  safety with it, new / after 30% creep',[pi**2*EIx/4/L**2/P0,pi**2*EIx/4/L**2/P0*Ix(.7)/Ix(1)],'C')
p1=Plate(1); w2,V1=p1.modes(12); f1=np.sqrt(np.maximum(w2,0))/2/pi; put('panel','first swings of one panel_mHz',[x*1e3 for x in f1[3:9]],'C'); put('panel','  as time for one swing_s',[1/x for x in f1[3:6]],'C'); put('panel','weight in model_t',float(p1.m[p1.w].sum()/1e3),'C')

# ---- plate cases
Th=7200.
def march(p,w2,V,load,shape,tend,dt=6.,z=.01):
    """swinging parts, exact step for each mode, load constant inside a step. returns the largest values over time"""
    k=np.arange(3,len(w2)); w=np.sqrt(np.maximum(w2[k],1e-12)); g=V[:,k].T@load; q=np.zeros(len(k)); v=np.zeros(len(k)); wd=w*math.sqrt(1-z*z); e=np.exp(-z*w*dt); C_,S_=np.cos(wd*dt),np.sin(wd*dt); best=[0]*5
    for i in range(int(tend/dt)):
        qs=g*shape((i+.5)*dt)/w**2; a=q-qs; b=(v+z*w*a)/wd; q,v=qs+e*(a*C_+b*S_), e*((b*wd-z*w*a)*C_-(a*wd+z*w*b)*S_)
        if i%5==0: u=V[:,k]@q; m,r=p.flat(u); ti=p.tie(u); best=[max(x,y) for x,y in zip(best,(m,r,p.panel_tilt(u),ti[0],ti[1]))]
    return best
def study(N,kth,kz=2e3,Th=7200.):
    bang=lambda t:1. if t<Th/2 else (-1. if t<Th else 0.)
    soft=lambda t:pi/2*math.sin(2*pi*t/Th) if t<Th else 0.
    p=Plate(N,kz=kz,kth=kth); w2,V=p.modes(220 if N>3 else 180); f=np.sqrt(np.maximum(w2,0))/2/pi; al=4*(pi/2)/Th**2; acc=al*p.R[:,2]; X=np.array(p.X)[:,0]; mp=p.m[p.w].sum()/N**2
    r=dict(first_swings_s=[1/x for x in f[3:7]])
    I_p=[(p.m[np.array(nl)]*(p.xy[np.array(nl),0]-x)**2).sum() for nl,x in zip(p.panel_nodes,X)]
    def hubs(fac,rim=False):
        F=np.zeros(p.nd)
        if rim: out=abs(X)>X.max()-1; T=(p.m*p.R[:,2]**2).sum()*al; F[np.array(p.hub)[out]]=np.sign(X[out])*T/(abs(X[out]).sum()); return F
        for hb,x,Ip,q in zip(p.hub,X,I_p,fac): F[hb]+=mp*x*al*q; F[hb+2]+=Ip*al*q
        return F
    rg=np.random.default_rng(3); er=[1+.1*rg.standard_normal(N*N) for _ in range(6)]
    cases={'each panel pushes itself, no error, soft start':(hubs(np.ones(N*N)),soft),'same, hard start':(hubs(np.ones(N*N)),bang)}
    if N>1: cases['only the two outer rows push, soft start']=(hubs(0,True),soft); one=np.ones(N*N); one[N//2]=0; cases['one outer panel is dead, soft start']=(hubs(one),soft)
    for nm,(F,sh) in cases.items(): r[nm]=march(p,w2,V,F,sh,Th*1.25)
    mm_=np.array([march(p,w2,V,hubs(q),soft,Th*1.25) for q in er]); r['each panel pushes itself, 10% error, soft start, worst of 6 draws']=list(mm_.max(0))
    if Th>7200: return r,p
    for nm,a_,g_ in(('bare boom 0.5 ppm, 53 degrees',.5e-6,G),('bare boom 0.1 ppm, 53 degrees',.1e-6,G),('boom under a silver roof, 0.1 ppm, 10 degrees',.1e-6,10.)):
        r['Earth shadow, '+nm]=march(p,w2,V,p.heat(kap(a_,g_)),lambda t:min(1,t/240.),4200.)
    cr=[]
    for _ in range(6):                                               # crooked booms: 10 mm on 7 m, sign by chance, about 5 pieces in one beam element
        f=np.zeros(p.nd)
        for n1,n2,c,z,EI in p.boom: M=EI*k7*rg.standard_normal()/math.sqrt(p.h*2**.5/7); f[n1+1]-=M*z; f[n1+2]-=M*c; f[n2+1]+=M*z; f[n2+2]+=M*c
        k=np.arange(3,len(w2)); u=V[:,k]@((V[:,k].T@f)/np.maximum(w2[k],1e-12)); cr.append([*p.flat(u),p.panel_tilt(u),*p.tie(u)])
    r['crooked booms (10 mm on 7 m, by chance), standing still, mean of 6']=list(np.mean(cr,0))
    fs=np.zeros(p.nd); fs[p.w]=0; 
    for nl in p.panel_nodes: nl=np.array(nl); mm=p.m[nl].copy(); mm[mm>800]=SIG*p.h**2; fs[nl]+=psun*S*S*mm/mm.sum(); 
    for hb in p.hub: fs[hb]-=psun*S*S
    k=np.arange(3,len(w2)); u=V[:,k]@((V[:,k].T@fs)/np.maximum(w2[k],1e-12)); r['sunlight on the sheet, engines at the cores']=[*p.flat(u),p.panel_tilt(u),*p.tie(u)]
    return r,p
OUT['plate']={}
JO={'free hinge ball (1 Nm/rad)':1.,'very soft tie (300 Nm/rad)':3e2,'soft tie (3 000 Nm/rad)':3e3,'stiff joint (1 000 000 Nm/rad)':1e6}
for N in(3,4,5):
    for nm,kt in JO.items():
        r,p=study(N,kt); mt=p.m[p.w].sum(); key=f'{N} x {N}, {nm}'; OUT['plate'][key]={k:[float(f'{x:.3g}') for x in v] for k,v in r.items()}; print('\n  '+key+f'  {mt/1e3:.0f} t'); [print(f'     {k:58s}',OUT['plate'][key][k]) for k in r]
for N in(4,5):
    r,p=study(N,3e3,Th=21600.); key=f'{N} x {N}, soft tie, quarter turn in 6 h'; OUT['plate'][key]={k:[float(f'{x:.3g}') for x in v] for k,v in r.items()}; print('\n  '+key); [print(f'     {k:58s}',OUT['plate'][key][k]) for k in r]
print('     (columns: largest distance from the best flat plane m, rms m, largest tilt between panels rad, force in one tie N, moment in one tie Nm)')
OUT['plate']['columns']=['largest distance from best flat plane, m','rms, m','largest tilt of a panel against the mean, rad','force in one tie, N','turning force in one tie, Nm']

# ------------------------------------------------------------ 7. ties and free flying
H('7. TIES, GRAVITY, FREE FLYING')
mp=tot; 
for N in(3,4,5):
    Wd=N*S; M=N*N*mp; I=M*Wd**2/12; al=2*pi/Th**2; om=al*Th/2
    rim=2*2*I*om/Wd; X=np.abs((np.arange(N)-(N-1)/2)*S); own=2*om*N*mp*(X+S/6*0).sum(); selfp=2*om*N*N*mp*S*S/12/(S/2)
    put('turn',f'{N} x {N}: argon a year for two quarter turns a day in 2 h, t [push at the rim / each panel itself]',[730*rim/24517/1e3,730*(own+selfp)/24517/1e3],'C','power2.py counts only one of the two edges, so its 0.5 t must be about 1 t')
    put('turn',f'{N} x {N}: push of one outermost panel_N (hard start / soft peak)',[mp*al*X.max(),mp*al*X.max()*pi/2],'C')
    put('gravity',f'{N} x {N}: turning force of gravity difference, plate at 45 degrees_Nm / pull across the middle_N',[1.5*n0**2*I,mp/S**2*3*n0**2*(Wd/2)**2/2*Wd],'C','it grows evenly with the distance, so it turns the plate but does not bend it')
put('tie','time_for_a_swing_of_3x3_to_fade_to_a_third_h (1% damping, guess)',1720/(2*pi*.01)/3600,'C'); put('tie','damper needed in a tie to be of use_Nms/rad',3e3*1720/2/pi,'C','far too big for a small part: the engines must calm the slow swings')
put('tie','root trim of a boom by 1.5 degrees moves its tip_m',math.radians(1.5)*L,'C'); put('tie','boom line stretch under full pull_mm (carbon tape 10 x 0.3 mm, 120 GPa)',P0*L/2/(3e-6*120e9)*1e3,'C'); put('tie','strip spring travel needed_mm: 0.5 ppm wrong between tape and boom over 205 m, 250 degrees',.5e-6*250*S*1e3,'C')
v=.02; mr=mp/2; put('tie','two panels meet at 20 mm/s: push_N / travel of the boom tips_m',[v*math.sqrt(mr*ktip/2),v*math.sqrt(mr/(ktip/2))],'C','the soft booms are the buffer'); put('tie','  turning force at the boom root_Nm (allowed %.0f)'%Mall,v*math.sqrt(mr*ktip/2)*L,'C')
a3=3*n0**2*2*S; tr=2*om*2*S; put('free','5 x 5 without ties: speed change a year of an outer panel_m/s [gravity difference, turns]',[a3*yr*.5,tr*730],'C','half of the time for the first'); put('free','  argon a year for it_kg',mp*(1-math.exp(-(a3*yr*.5+tr*730)/24517)),'C')
gp=20.; put('free','gap of 20 m: share of the plate that is filled_%',(S/(S+gp))**2*100,'C','20 m is a guess: tips move up to 1 m and engines can fail'); put('free','drift if an engine sticks at 0.2 N: minutes to cross 20 m',math.sqrt(2*gp*mp/.204)/60,'C')

# ------------------------------------------------------------ 8. second road
H('8. SECOND ROAD: only parts of today')
Ar=S*S; a1=2*pi*15e-3*1.5e-3; I4=4*a1*.5**2; tr_kg=4*a1*2700*1.6*1.3; put('road2','aluminium truss 1 x 1 m, four tubes 30 x 1.5 mm: kg/m / EI_Nm2',[tr_kg,I4*69e9],'C','60% more for cross rods, 30% for knots and motors (guess)'); put('road2','ISS truss piece S1 with its machines_kg/m',14124/13.7,'D')
put('road2','carbon truss made by a machine (Trusselator, ground sample 10 m)_g/m',34.,'D','340 g for 10 m')
frame=(6+2)*S; tf=frame*tr_kg; nw=math.ceil(Ar/(19*6)); put('road2','frame for 205 x 205 m: truss length_m / t',[frame,tf/1e3],'C','six long beams and two cross beams')
for nm,s2 in(('iROSA wings, electricity only, one face',690/114.),('NRL tiles, both jobs, one face to each side',21.9)): put('road2',nm+' [kg/m2 with frame, t, flights of 14 t for 205 m square, for 3 x 3]',[s2+tf/Ar,(s2*Ar+tf)/1e3,(s2*Ar+tf)/14000,9*(s2*Ar+tf)/14000],'C')
put('road2','number of iROSA wings on 205 x 205 m',nw,'C','ISS crews mounted them one by one by hand'); put('road2','aluminium frame shrinks over 205 m in the shadow_mm',23e-6*220*S*1e3,'C')
w1=1.875**2/2/pi/(S/2)**2*math.sqrt(I4*69e9/(tr_kg+6.05*S/6)); put('road2','one long beam with its wings, half length held in the middle: swing time_s',1/w1,'C')
OUT['sources']=SRC
json.dump(OUT,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'structure.json'),'w'),indent=1,ensure_ascii=False)
