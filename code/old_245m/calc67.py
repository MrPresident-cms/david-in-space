"""OLD: sums of the dropped collector of 245 m (Rev D). Kept so that weight.py and heat2.py still give their published numbers. The plan of today (205 m) is in mission_calc.py.
Sums for chapters 6 and 7. SI units. Run it to see every number."""
import json,math
import numpy as np
from scipy.optimize import brentq
from scipy.linalg import solve_banded
C=json.load(open('./calc.json')); TH=json.load(open('./old_245m/thermal.json'))
sg=5.670374e-8; G=1361.; pi=math.pi; R={}; K0=273.15
# ---------------- 6 film: count
S=245.; q=5.; hub=12.; n=49
# CHANGES.md item 8: two films. Small sail 49 x 49 with cells from 6.25 to 23.75 m of the middle; frame with cells from 25 to 122.5 m. Strips stay on the 1.25 m grid counted from the outer edge
Asail=47.5**2-12.5**2; Aframe=245**2-50**2; eq=round((Asail+Aframe)/25); diag=4*19; full=n*n-11*11-diag; R.update(Asail=Asail,Aframe=Aframe,n_sail=Asail/6.25,n_frame=Aframe/6.25)
R.update(full=full,diag=diag,ring5=40,eq=eq,lit=S*S-hub*hub,strip_each=(S/2)/1.25)
psq=G*q*q*.95*.20; R['psq']=psq; R['Pel']=eq*psq; R['psqL1']=psq*(1/.99)**2
# strip circuit: 204 narrow cells in series across the strip, each 5 m long
ns=204; Vc=.90; Voc=1.12; pit=1240/ns; V=ns*Vc; Ist=psq/4/V; R.update(pit=pit,Vstrip=V,Istrip=Ist,VocWarm=ns*Voc,VocCold=ns*(Voc+.0015*(50+116)))
J=Ist/(5.0*pit*1e-3*.95); Rs=5e-6/.41e-6     # clear electrode 5e-4 ohm cm (usual value for zinc oxide)
loss=lambda w,gap=1e-4: J*Rs*w*w/3/Vc+gap/w
R.update(J=J/10,Rs=Rs,loss6=loss(pit*1e-3)*100,loss10=loss(.010)*100,loss36=loss(.0365)*100)
# foil busbars on each strip: 40 x 0.02 aluminium each side, tapped in the middle by the power units along it
def bus(w,t,L,I): r=2.82e-8*L/(w*t); return I*I*r/3
R['busW']=4*bus(.04,20e-6,2.5,Ist/2); R['busG']=2*.04*20e-6*5*2700*4/25*1e3
# chain
el=R['Pel']; conv=.90; las=.60; fib=.97; amp=.85
R.update(conv_loss=el*(1-conv),las_loss=el*conv*(1-las),into_fibre=el*conv*las,fibre_loss=el*conv*las*(1-fib),at_frame=el*conv*las*fib,frame_heat=el*conv*las*fib*(1-amp),out=el*conv*las*fib*amp)
nl=104*96*4; R.update(lasers_sq=nl,lasers_m2=nl/25,las_heat_each=psq*conv*(1-las)/nl,las_light_each=psq*conv*las/nl,conv_heat_each=psq*(1-conv)/416,fibre_each=psq*conv*las/4)
# pigtails: small glass threads from every small laser to the coupler in the middle of its strip
x=np.linspace(-2.5,2.5,501); y=np.linspace(-.62,.62,125); X,Y=np.meshgrid(x,y); dm=float(np.hypot(X,Y).mean()); R['pig_m']=dm
R['pig_g']={d:nl*dm*pi/4*(d*1e-6)**2*2200*1e3/25 for d in(125,80,50)}
# ---------------- fibres: strip, then along the cut edge
N=eq*4; R['Nfib']=N
yy,xx=np.meshgrid(np.linspace(6,122.5,600),np.linspace(-122.5,122.5,1200),indexing='ij'); mk=(abs(xx)<yy)&((yy>25)|((yy>6.25)&(yy<23.75)))
Lf=(yy-abs(xx))+yy*math.sqrt(2); L=float(Lf[mk].mean()); Ls=float(np.hypot(xx,yy)[mk].mean()); R.update(Lpath=L,Lstraight=Ls,Lmax=122.5+0+122.5*math.sqrt(2)*0+0)
R['Lmax']=max(float(Lf[mk].max()),122.5*math.sqrt(2)); g_m=.12e-3
R.update(mfib_path=N*L*g_m,mfib_straight=N*Ls*g_m,mfib_old=C['mass']['fibres']*1e3)
R['bend']={k:72e9*1e-4/(.69e9*f)*1e3 for k,f in(('40 years',1/5),('4 hours',1/3),('1 second',1/2))}
R['stress_r3']=72e9*1e-4/.003/1e9; R['ribbon_mm']=N/8*.25     # 8 ribbons, one on each cut edge
lossm=R['fibre_loss']/N/L; q_=lossm*N/8; w=R['ribbon_mm']*1e-3; Tf=None; R['fib_W_m']=lossm; R['ribbon_W_m']=q_
R['db_km']=-10*math.log10(fib)/L*1e3
# ---------------- roll
Aq=(S*S-49.4**2)/4; per=Aq/1.25; ann=lambda D,d=.30:pi/4*(D*D-d*d)
R.update(per=per,layer_um=ann(1.32)/per*1e6,D8=math.sqrt(4*ann(1.32)/2/pi+.09)*1e3)
r_loop=.003; R['D_r3']=math.sqrt(4*per*r_loop/pi+.09); R['fold_r_um']=ann(1.32)/per*1e6/2
R['strain']=17.26/2/(R['fold_r_um'])*100
# ---------------- small sail
in72=Asail/25; P72=in72*psq; in112=11*11-9; need=C['P']/.84+2.5; R.update(P72=P72/1e3,P112=in112*psq/1e3,need=need,sail49=(49*49-144)*G*.19/1e3)
v2000=math.sqrt(3.986e14/(6378e3+2e6)); v20000=math.sqrt(3.986e14/(6378e3+2e7)); dv=v2000-v20000; m0=C['wet']*1e3; md=C['T']/(2500*9.80665); tb=m0/md*(1-math.exp(-dv/(2500*9.80665)))/86400; R['belt_days']=tb; R['belt']={'expected':1-.09*tb/32,'three times stronger':1-.22*tb/32}; R['belt5']={'expected':1-.06*tb/32,'three times stronger':1-.15*tb/32}; R['silica5_kg']=2e-6*2200*(49*49-144)
per_s=(49*49-144)/4/1.25; R['D_sail']=math.sqrt(4*per_s*R['layer_um']*1e-6/pi+.15**2)*1e3; R['sail_kg']=(49*49-144)*.0853
# ---------------- ageing (project model, radiation.json 'lifetime') plus laser wear, our assumption 1 % a year
base=lambda c,y,r=.013,m=.005,u=.05,l=.01:np.exp(-(r+m+c+l)*y)*(1-u*(1-np.exp(-y/3)))*.99
R['age10']={c:float(base(c,10)) for c in(.015,.05,.10)}; R['age10_nolaser']=float(base(.015,10,l=0))
yr=3.15576e7
def grun(m): return yr*((2.2e3*m**.306+15)**-4.38+1.3e-9*(m+1e11*m**2+1e27*m**4)**-.36+1.3e-16*(m+1e6*m**2)**-.85)
mg=lambda d,rho=2.5:pi/6*rho*(d*100)**3
R['hits']={d:2*grun(mg(d*1e-6)) for d in(5,25,50,100,1000)}      # per m2 and year, both faces
R['hits10mm']=2*grun(mg(1e-3))*S*S*10
rng=np.random.default_rng(1); p10=1-math.exp(-.005*10)            # share of 1 cm2 pieces dead after 10 y
def worst(npiece,T=4000): d=rng.binomial(npiece,p10*.6,size=(T,ns)); return float((1-d.max(1)/npiece).mean())
R['mismatch']={'0.5 m wide':worst(50),'5 m wide':worst(500),'plain loss':1-p10*.6}
# ---------------- 7 film temperature
A=eq*25.; GL=G*(1/.99)**2
film=lambda sun,out=0,ir=0:((.85*sun+.85*ir-out)/(1.70*sg))**.25
R['Tfilm_thermal_py']=film(GL,6.9e6/(S*S*.98))-K0; R['Tfilm_right']=film(GL,R['into_fibre']/A)-K0; R['Tfilm_idle']=film(GL)-K0; Tf=film(GL,R['into_fibre']/A)
# small laser spot: disc of graphite 5 um over the whole cell of each laser, exact with radiation
def spot(Nm,heat,kt=7.5e-3,r0=.5e-3,Tm=None,n=1200,eps=1.70):
    Tm=Tm or Tf; Rr=math.sqrt(1/Nm/pi); re=np.linspace(0,Rr,n+1); rc=(re[1:]+re[:-1])/2; ar=pi*(re[1:]**2-re[:-1]**2); src=np.where(rc<r0,ar,0.); src*=heat/Nm/src.sum(); g=kt*2*pi*re[1:-1]/np.diff(rc); T=np.full(n,Tm); qq=eps*sg*Tm**4-heat
    for _ in range(60):
        h=4*eps*sg*T**3; b=src+ar*(qq-eps*sg*T**4+h*T); D=h*ar; D[:-1]+=g; D[1:]+=g; a=np.zeros((3,n)); a[0,1:]=-g; a[1]=D; a[2,:-1]=-g; Tn=solve_banded((1,1),a,b)
        if abs(Tn-T).max()<1e-7: break
        T=Tn
    return T[0]
lh=R['las_loss']/A; ch=R['conv_loss']/A; R.update(lh=lh,ch=ch)
R['spot']={N_:(spot(N_,lh)-Tf) for N_ in(100,200,400,800,1600,3200)}; R['spot_old']={N_:(146.2/N_/2/pi/7.5e-3*math.log(math.sqrt(1/N_/pi)/.5e-3)) for N_ in(400,1600)}
R['unit_spot']={f'{k*1e6/1500:.0f}um':spot(16.64,ch,kt=k,r0=5e-3)-Tf for k in(7.5e-3,15e-3,37.5e-3)}
# spread of real values (assumed ranges)
def mc(N_,n=1500):
    o=[]
    for _ in range(n):
        al=rng.uniform(.82,.90); e=rng.uniform(1.5,1.72); eta=rng.uniform(.52,.64); lhx=el*conv*(1-eta)/A; outx=el*conv*eta/A; T=((al*GL-outx)/(e*sg))**.25; o.append(spot(N_,lhx,kt=5e-6*rng.uniform(700,1600)+2e-4,r0=rng.uniform(.25e-3,1e-3),Tm=T,n=300,eps=e)-K0)
    o=np.array(o); return [float(np.percentile(o,p)) for p in(5,50,95,99)]+[float((o<=70).mean()*100)]
R['mc']={N_:mc(N_) for N_ in(200,400,800,1600)}
R['mc_base']=mc(200000)
# ---------------- wings, design heat 1.215 MW (all 2,392 squares of the first count): two in parallel 2,500 apart, 2,000 wide, edge to the film
Qh=1.215e6; Aw=8*42*1.25*2; e=.88; F=.49
def wingT(Q,A_,pair=True,Tfm=Tf,fin=1.0):
    a_=math.sqrt(1+(2.5/2)**2)-2.5/2 if pair else 0
    out=(1)+(1-a_); inn=F+max(0,F-a_/2)
    return ((Q/A_/e/sg/fin+inn*Tfm**4)/out)**.25
R.update(Aw=Aw,Qh=Qh,pairF=math.sqrt(1+(1.25)**2)-1.25,wing_space=(Qh/(2*Aw*e*sg))**.25-K0,wing_pair=wingT(Qh,Aw)-K0,wing_single=wingT(Qh,Aw,False)-K0,wing_pair_fin=wingT(Qh,Aw,fin=.9)-K0,wing_idle=(wingT(0,Aw))-K0)
R['area_for_79']={'pair':brentq(lambda a:wingT(Qh,a)-K0-79,500,9000),'single':brentq(lambda a:wingT(Qh,a,False)-K0-79,500,9000)}
R['oneleak']={'7 of 8 wings, full light':wingT(Qh,Aw*7/8)-K0,'light cut to 7/8':wingT(Qh*7/8,Aw*7/8)-K0}
# loop: Syltherm XLT at 104 C (published table): 764 kg/m3, 1867 J/kgK, 0.54 mPas
rh,cp,mu=764.4,1867.,.54e-3; Lp=2*(52.5+2.5)
def loop(d,dT=25.):
    m=Qh/8/cp/dT; v=m/rh/(pi/4*d*d); Re=rh*v*d/mu; f=.3164*Re**-.25 if Re<1e5 else .184*Re**-.2; dp=(f*Lp/d+15)*.5*rh*v*v*1.35; return dict(m=m,v=v,Re=Re,dp=dp,W=dp*m/rh/.35,fluid=pi/4*d*d*Lp*rh,pipe=pi*d*1e-3*Lp*2700)
R['loop']={d:loop(d/1e3) for d in(20,25,30,32,40,50)}
# ---------------- argon
flow=C['T']/(2500*9.80665); R['flow']=flow; R['boilW']=flow*161e3; Ab=pi*1.545**2; R['Aball']=Ab
R['leak']={e_:2*(e_*sg*(295.**4-95**4)*Ab+8) for e_ in(.005,.01,.0125,.02,.03)}
R['vent_t']={e_:max(0,R['leak'][e_]-R['boilW'])/161e3*C['days']*86400/1e3 for e_ in R['leak']}
R['screen']={n_:sg*(693.**4-300**4)/((n_+1)*(2/.05-1)) for n_ in(1,5,10)}
# pod at 45 degrees, distances
P1,P2=(2803,3854),(4217,2440)
def dist(P,A_,B_): a_=np.array(A_,float); b_=np.array(B_,float); p_=np.array(P,float); t=np.clip(np.dot(p_-a_,b_-a_)/np.dot(b_-a_,b_-a_),0,1); return float(np.hypot(*(a_+t*(b_-a_)-p_)))
R['d_engine_ball']=dist((0,3060),P1,P2)-770; R['d_back_core']=2450-1500; R['pod_heat_kW']=(C['P']/4*.15,C['P']/4*(1/.94-1)); R['pod_rad_m2']=R['pod_heat_kW'][1]*1e3/(.85*sg*333**4)
# ---------------- shadow
def cool(T0,ir,c,eps=1.70,ab=.85,dt=.05,tmax=6000,sun=0):
    T=T0;t=0;o=[(0,T0-K0)]
    while t<tmax: T-=(eps*sg*T**4-ab*(ir+sun))/c*dt; t+=dt; o.append((t,T-K0))
    return o
ir=237*(6371/8371)**2*.5; cf=81.; o=cool(47+K0,ir,cf); R['t_m100']=next(t for t,T in o if T<=-100); R['film_end']=o[-1][1]; R['film_35min']=min(o,key=lambda a:abs(a[0]-2100))[1]
h=cool(-116+K0,ir,cf,sun=G); R['t_back']=next(t for t,T in h if T>=40); R['rate0']=(1.7*sg*(47+K0)**4-.85*ir)/cf
b=cool(-4+K0,ir,.5e-3*1600*850,eps=.85,ab=.85*.5); R['boom_35']=min(b,key=lambda a:abs(a[0]-2100))[1]
mu_=3.986e14; sh=lambda h_:2*math.asin(6378e3/(6378e3+h_))*math.sqrt((6378e3+h_)**3/mu_)/60; R['shadow_min']={h_:sh(h_*1e3) for h_ in(2000,10000,35786,100000,350000)}
R['shrink']={'film49':49e3*18e-6*163,'film245':245e3*18e-6*167,'film_tilt':None,'boom35':34.65e3*.5e-6*60,'boom173':173.24e3*.5e-6*60}
R['boom_bow']={L_:.5*.5e-6*20/.44*L_**2*1e3 for L_ in(34.65,173.24)}
R['CPV4bar']=None

# ---------------- more: power units on graphite discs of 100 mm x 25 um over the 5 um sheet
def spot2(Nm,heat,r0,Rd,tg,Tm,n=1600):
    Rr=math.sqrt(1/Nm/pi); re=np.linspace(0,Rr,n+1); rc=(re[1:]+re[:-1])/2; ar=pi*(re[1:]**2-re[:-1]**2); src=np.where(rc<r0,ar,0.); src*=heat/Nm/src.sum(); g=np.where(re[1:-1]<Rd,7.5e-3+1500*tg,7.5e-3)*2*pi*re[1:-1]/np.diff(rc); T=np.full(n,Tm); qq=1.7*sg*Tm**4-heat
    for _ in range(60):
        h=6.8*sg*T**3; b=src+ar*(qq-1.7*sg*T**4+h*T); D=h*ar; D[:-1]+=g; D[1:]+=g; a=np.zeros((3,n)); a[0,1:]=-g; a[1]=D; a[2,:-1]=-g; Tn=solve_banded((1,1),a,b)
        if abs(Tn-T).max()<1e-7: break
        T=Tn
    return T[0]
R['unit_disc']={t_:spot2(16.64,ch,5e-3,.06,t_*1e-6,Tf)-Tf for t_ in(0,10,25,50)}; R['unit_all_in_one']=psq*(1-conv)
R['budget']=[('Graphite sheet under the small lasers, 5 µm',5e-6*2200*1e3),('Graphite discs under the power units',16.64*pi*.06**2*25e-6*2200*1e3),('Small lasers with lens and mount, 0.5 mg each',nl*.5e-3/25),('Thin glass threads, 0.05 mm',R['pig_g'][50]),('4 couplers, 5 g each',.8),('416 power units',psq*.1/5200*1e3/25),('Foil busbars',R['busG']),('Insulating varnish, 3 µm',4.2),('Coat that radiates heat, 2 µm',2.8),('Switches, sensors, data line',1.5),('Glue',1.0)]
R['budget_sum']=sum(b for _,b in R['budget'])
# ribbon and bundle of 1,196 fibres at the hub end
wr=R['ribbon_mm']*1e-3; R['T_ribbon']=(q_/(2*wr*.85*sg)+.5*Tf**4)**.25-K0; db=math.sqrt(N/8*.25**2/.8)*1e-3; R['d_bundle_mm']=db*1e3; R['T_bundle']=(q_/(pi*db*.85*sg)+.5*Tf**4)**.25-K0
# glycol loop
def loop2(d,rh,cp,mu,dT=25.):
    m=Qh/8/cp/dT; v=m/rh/(pi/4*d*d); Re=rh*v*d/mu; f=.3164*Re**-.25 if Re<1e5 else .184*Re**-.2; dp=(f*Lp/d+15)*.5*rh*v*v*1.35; return dict(m=m,v=v,Re=Re,dp=dp,W=dp*m/rh/.35,fluid=pi/4*d*d*Lp*rh)
FL={'Silicone oil':(764.4,1867.,.54e-3),'Water and glycol':(985.,3750.,.75e-3)}
R['loop2']={k:{d:loop2(d/1e3,*v) for d in(20,25,30,35,40,50)} for k,v in FL.items()}
# a stone that makes a hole in an aluminium pipe wall (Cour-Palais single sheet, 20 km/s, 2.5 g/cm3)
def crit(t_mm,v=20.): return brentq(lambda d:1.8*5.24*d**(19/18)*95**-.25*(2.5/2.7)**.5*(v/5.1)**(2/3)-t_mm/10,1e-4,2)*1e-2
R['pipe']={t_:(crit(t_)*1e3,1-math.exp(-grun(mg(crit(t_)))*pi*.034*Lp*8*10)) for t_ in(1,2,3)}

# ---------------- argon with the trip of CHANGES.md: 80.2 days of push, then 39.2 days of drift (launchsim/trip.js)
PUSH,DRIFT,USED=80.15,39.17,4.263; LEFT=C['argon']-USED; R['left_kg']=LEFT*1e3
R['argon_table']={w_:dict(Q=2*(w_*Ab+4),climb=max(0,2*(w_*Ab+4)-R['boilW'])/161e3*PUSH*86400,drift=2*(w_*Ab+4)/161e3*DRIFT*86400,days=LEFT*1e3/(2*(w_*Ab+4)/161e3*86400)) for w_ in(.5,1,2,4)}
R['w_max_climb']=(R['boilW']/2-4)/Ab
R['pipeN']={t_:grun(mg(crit(t_)))*pi*.034*Lp*8*10 for t_ in(1,2,3)}
R['heaters']=[('Laser frame at 5 °C with the lasers off',38*.03*sg*278**4),('Four engine pods before they start',4*12*.05*sg*283**4),('Boom drums and film spools',240),('Argon valves and pipes',150),('Battery and locks',100)]
def spotprof(Nm,heat,kt=7.5e-3,r0=.5e-3,n=1500):
    Rr=math.sqrt(1/Nm/pi); r=np.linspace(1e-5,Rr,n); q=heat/Nm; g=np.where(r<r0,q*(r/r0)**2,q)-heat*pi*r*r; dT=-g/(2*pi*r*kt); T=np.concatenate([[0],np.cumsum((dT[1:]+dT[:-1])/2*np.diff(r))]); T-=np.trapezoid(T*2*pi*r,r)/(pi*Rr*Rr); return r*1e3,T
if __name__=='__main__':
    for a,b in R.items(): print(a,b)
