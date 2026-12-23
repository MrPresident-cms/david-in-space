"""The three old results, worked out again from scratch. Shares no code with test/theory. python3 old3.py"""
import math, json, numpy as np
from scipy.optimize import brentq
from scipy.integrate import solve_ivp
c=299792458.; AU=1.495978707e11; S0=1361.; GS=1.32712440018e20; GE=3.986004418e14; GEM=4.0350323e14; G=6.6743e-11; SB=5.670374e-8; YR=3.15576e7
O={}
# ---------- 1. THE PUSH OF ITS OWN BEAM
# 1a. first plan: 700 m, 75 t, film tilted 45 deg, 9% of the light on the cells leaves as a beam towards the Earth, 15% dull reflection, both faces glow the same
def push(sig,tilt,eta,rho=.15,fill=.95):
    f=S0/c*math.cos(tilt)*fill/sig                     # sunlight caught, as acceleration
    return f*eta, f*(2/3*rho)*math.sin(tilt)           # beam push; dull reflection pushes along the film normal, its part along the orbit points to the Earth
def along(p,b,T):                                       # sum of pushes along the orbit, p = angle from the Earth. Gravity straight from vectors, no series
    s=np.array([math.cos(p),math.sin(p)]); u=np.array([-math.sin(p),math.cos(p)]); d=s-np.array([1.,0]); q=np.linalg.norm(d)
    g=-GEM/AU**2*(d/q**3+np.array([1.,0])); return float((g+b*d/q)@u-T)
def bal(sig,tilt=math.pi/4,eta=.09,rho=.15):
    b,T=push(sig,tilt,eta,rho); g=np.radians(np.arange(1,89,.25)); v=[along(x,b,T) for x in g]
    r=[math.degrees(brentq(along,g[i],g[i+1],args=(b,T))) for i in range(len(g)-1) if v[i]<0<v[i+1]]; return b,T,(r[0] if r else None)
sig=75e3/4.9e5; b,T,r=bal(sig); K=.95*math.cos(math.pi/4)*(.09-math.sin(math.pi/4)*2/3*.15); sc=S0*AU**2/GS/c
short=math.degrees(math.sqrt(GEM/GS*sig/sc/K)); lim=brentq(lambda x:x*b-T-math.sqrt(x*b*GEM/AU**2/2),.5,1.)
# fly it: 60 years in the turning frame, start 0.3 deg off the balance, look where the slow swing is centred and how long it takes
def fly(p0,years=72):
    n=math.sqrt((GS+GEM)/AU**3); a=S0/c*math.cos(math.pi/4)*.95/sig; rad=a*(1+2/3*.15*math.cos(math.pi/4)); R0=AU*(1-rad/(GS/AU**2))**(1/3)
    def f(t,y):
        r=y[:2]; R=math.hypot(*r); d=r-np.array([AU,0]); q=np.linalg.norm(d); k=(AU/R)**2; s=r/R; u=np.array([-s[1],s[0]])
        A=-GS*r/R**3+k*rad*s-GEM*d/q**3-GEM/AU**2*np.array([1.,0])+n*n*r+k*(b*d/q-T*u); return [y[2],y[3],A[0]+2*n*y[3],A[1]-2*n*y[2]]
    so=solve_ivp(f,(0,years*YR),[R0*math.cos(p0),R0*math.sin(p0),0,0],method='DOP853',rtol=1e-11,atol=1,max_step=YR/12,dense_output=True); t=np.linspace(0,years*YR,years*400+1); y=so.sol(t); a_=np.degrees(np.arctan2(y[1],y[0]))
    m=np.convolve(a_,np.ones(400)/400,'valid'); return m
m=fly(math.radians(r+.3)); mid=(m.max()+m.min())/2; z=np.flatnonzero(np.diff(np.sign(m-mid))); per=2*np.mean(np.diff(z))/400
O['balance_first_plan']=dict(beam_push=b,light_push=T,angle_exact_deg=round(r,2),angle_short_formula_deg=round(short,2),angle_flown_deg=round(float(mid),2),swing_years=round(float(per),1),needs_share_of_beam=round(lim,3),K=round(K,4),sigma_c_g_m2=round(sc*1e3,3))
O['balance_mass_per_m2']={s:round(bal(s)[2],1) for s in (.05,.10,.153,.20,.298,.4)}
# today's film (298 g/m2) put on the old place, today's laser: 3.63 MW out of 57 MW, facing the Sun more or less -> how far must it lean?
P=3.6317e6; m0=14.4e3; A=41881.; 
O['today_on_the_arc']={'lean 30 deg, 15% reflection':bal(m0/A,math.radians(30),P/57e6/.95)[2],'lean 45 deg':bal(m0/A,math.radians(45),P/57e6/.95)[2]}
# 1b. today: balance point sunward. Its own beam pushes it towards the Sun, sunlight pushes it towards the Earth
n2=(GS+GEM)/AU**3
def L1(acc): return brentq(lambda x:(GS)/(AU-x)**2-GEM/x**2-n2*(AU*GS/(GS+GEM)-x)-acc*(AU/(AU-x))**2,1.0e9,3e9)     # x = distance from the Earth; acc = push away from the Sun at 1 au
light=S0/c*A/m0*1.10; beam=P/c/m0
O['today_balance_point']=dict(point_without_light_km=round(L1(0)/1e3),with_light_km=round(L1(light)/1e3),with_light_and_beam_km=round(L1(light-beam)/1e3),light_push_N=round(light*m0,3),beam_push_N=round(P/c,4),beam_share_of_light_pct=round(P/c/(light*m0)*100,1),beam_moves_it_km=round((L1(light)-L1(light-beam))/1e3))
# ---------- 2. ARRIVALS x LIFE
rng=np.random.default_rng(5)
def crowd(rate,life,kind,years=200):
    n=int(rate*years); t=np.sort(rng.uniform(0,years,n)); L={'all live exactly this long':np.full(n,life),'random deaths':rng.exponential(life,n),'many early, some very old':rng.weibull(.7,n)*life/math.gamma(1+1/.7)}[kind]
    q=np.linspace(years*.6,years,400); return float(np.mean([((t<=x)&(t+L>x)).sum() for x in q]))
O['ceiling_check_235_a_year_10_years']={k:round(crowd(235,10,k)) for k in ('all live exactly this long','random deaths','many early, some very old')}
def D(t): return float(np.exp(np.interp(t,[0,5,10,15],np.log([.99,.77,.61,.49]))))       # film power left, project curve (maintenance.json)
def out(t,share=.85): return min(1.,D(t)/share)                                            # power on the ground against new: the frame takes at most 85% of a new film
def mean(f,L): x=np.linspace(0,L,4001); return float(np.trapezoid([f(q) for q in x],x)/L)
O['ageing']=dict(film_after_10=round(D(10),3),ground_after_10=round(out(10),3),flat_years=round(brentq(lambda t:D(t)-.85,0,10),2),mean_film_10y=round(mean(D,10),3),mean_ground_10y=round(mean(out,10),3))
p0=.4958
O['ceiling_today']=dict(launched_a_year=235,number_if_none_is_lost=2350,number_if_12_of_100_are_lost=round(2350*.88),GW_as_the_site_says_all_new=round(2350*p0/1e3,2),GW_with_age=round(2350*p0*mean(out,10)/1e3,2),GW_with_age_and_losses=round(2350*.88*p0*mean(out,10)/1e3,2),share_of_world_electricity_pct=round(2350*.88*p0*mean(out,10)/3.62e6*100,3))
O['ceiling_first_plan']=dict(rate=35200,number=352000,TW=round(35200*5.14e-6*sum((lambda a:np.exp(np.interp(a,[0,5,10],np.log([.99,.78,.64]))))(np.linspace(0,10,2001)))/2001*10,3))
lay=lambda s,au:4*math.pi*(au*AU)**2*s
O['ceiling_share_of_sphere']=dict(first_plan=35200*10*4.9e5/(4*math.pi*AU**2),today=2350*41881/(4*math.pi*AU**2))
# ---------- 3. INDUSTRY THAT BUILDS ITSELF
def Td(k,Tp,lk,lc): x=1-k/lk-Tp/lc; return math.log(2)*(k+Tp)/x if x>0 else None
def sim(k,Tp,lk,lc,dt=.002,T=40.):          # two piles: factory K, collectors M. Work done = the smaller of K/k and M/Tp. New work goes to the pile that is behind
    K,M=k,Tp; lg=[]; n=int(T/dt)
    for i in range(n):
        Q=min(K/k,M/Tp); lg.append(math.log(Q)); dK=-K/lk; dM=-M/lc; K+=dK*dt; M+=dM*dt; w=Q*dt; need=K/k-M/Tp
        give=max(0,min(w,(need)/(1/k+1/Tp)+w*Tp/(k+Tp))); M+=give; K+=w-give
    h=n//2; return math.log(2)/((lg[-1]-lg[h])/((n-1-h)*dt))
O['growth']={nm:dict(formula=round(Td(*a),2),simulated=round(sim(*a),2),wear_share=round(a[0]/a[2]+a[1]/a[3],3)) for nm,a in {'fast case':(1,.33,10,10),'slow case':(5,2.3,10,10)}.items()}
O['growth']['doublings from the old arc to one layer']=round(math.log2(1/4.2e-14),1)
f=1e-6; dt=.0005; Tp=.33; t=0
while f<.5: m_=-math.log(1-f); f=1-math.exp(-(m_+f/Tp*dt)); t+=dt
O['growth']['time to half, stepped / logistic law']=[round(t,3),round(Tp*math.log(1e6-1),3)]
M,rho=3.301e23,5427.; R=(3*M/(4*math.pi*rho))**(1/3); SUN=9083*(1-.068)/4      # Mercury: mean sunlight 9,083 W/m2, dark ground keeps about 93%
def take(T,chi,sun=0.,extra=0.,n=4000,part=1.):    # shell by shell, years for the outer part (share of the mass) of the body. extra = J per kg on top of lifting off
    t=0.; w=1-(1-part)**(1/3)
    for i in range(n):
        r=R*(1-w*(i+.5)/n); mm=4/3*math.pi*rho*r**3; t+=chi*(G*mm/r+extra)*4*math.pi*rho*r*r*(R*w/n)/(4*math.pi*r*r*(SB*T**4-sun))
    return t/YR
# after lift-off the cargo must still go from the path of Mercury (0.387 au) to 2.13 au: speed that is left far from Mercury on the cheapest half ellipse
r1,r2=.3871*AU,2.13*AU; vp=math.sqrt(2*GS*(1/r1-1/(r1+r2))); vinf=vp-math.sqrt(GS/r1); E1=G*M/R; E2=vinf**2/2
layer=lay(.15,2.13)
form=lambda T,chi,sun=0.:M*chi*G*rho/(3*(SB*T**4-sun))/YR
O['mercury']=dict(sunlight_kept_W_m2=round(SUN),glow_600K_W_m2=round(SB*600**4),coldest_that_can_work_K=round((SUN/SB)**.25),
 whole_no_sun=[round(take(600,.1)),round(form(600,.1))],whole_with_sun=[round(take(600,.1,SUN)),round(form(600,.1,SUN))],one_layer_kg=float(f'{layer:.3g}'),one_layer_no_sun=round(form(600,.1)*layer/M),one_layer_with_sun=round(form(600,.1,SUN)*layer/M),one_layer_1000K_with_sun=round(form(1000,.1,SUN)*layer/M),
 lift_off_MJ_kg=round(E1/1e6,2),speed_left_km_s=round(vinf/1e3,1),trip_MJ_kg=round(E2/1e6,1),times_more_if_the_launcher_does_all=round((E1+E2)/E1,1),one_layer_with_sun_shells=round(take(600,.1,SUN,0,4000,layer/M)),one_layer_with_sun_and_trip=round(take(600,.1,SUN,E2,4000,layer/M)),whole_with_sun_and_trip=round(take(600,.1,SUN,E2)))
# numbers for the sliders: heat rule by hand
if __name__=='__main__': json.dump(O,open('old3_out.json','w'),indent=1,default=float); print(json.dumps(O,indent=1,default=float))
