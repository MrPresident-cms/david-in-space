"""A break-even law for sending starlight power home. Arc One paper round, 23 December 2026.
Our own sums. Seeded, runs in seconds. python3 law.py  ->  law_out.json
Civil power only. The beam is one number: the share of the sent power that the receiver catches.
Labels: [D] document or textbook value, [P] our project files, [G] our guess, [M] from memory, source not opened tonight."""
import json, math, os
import numpy as np
from scipy.special import j0, j1
HERE=os.path.dirname(os.path.abspath(__file__)); rng=np.random.default_rng(20261223)
S0=1361.; AU=1.495979e11; RE=6.371e6; LS=3.828e26; SB=5.670374e-8; GM=1.327124e20      # [D]
O={}
def r(v,n=3):
    if isinstance(v,dict): return {k:r(x,n) for k,x in v.items()}
    if isinstance(v,(list,tuple,np.ndarray)): return [r(x,n) for x in v]
    if isinstance(v,(bool,np.bool_)): return bool(v)
    if isinstance(v,(int,np.integer,str)) or v is None: return v
    return float(f'{float(v):.{n}g}')
def put(k,**d): O[k]=r(d); print('\n##',k); [print('  ',a,b) for a,b in O[k].items()]

# ---------- the law ----------
def h(C,T0,gam): return np.maximum(0,1-gam*T0*(C**.25-1))                    # cells lose with heat, straight line, T = T0 C^(1/4)
def used(x,T0,gam,Tmax):                                                     # sunlight the film may take, in units of the Sun at home
    Cbest=(.8*(1+1/(gam*T0)))**4                                             # above this, more light gives less power: tilt the film
    return np.minimum(x**-2.,np.minimum((Tmax/T0)**4,Cbest))
def K(x,T0,gam,Tmax): C=used(x,T0,gam,Tmax); return C*h(C,T0,gam)            # power for each m2 of film, home = 1
def ceiling(T0,gam): g=gam*T0; return .08192*(1+g)**5/g**4                   # best K of all, any distance
def G(x,eps,f,T0=320.,gam=.0022,Tmax=450.,M=1.): return K(x,T0,gam,Tmax)*eps*M/f
def capture(DtDr,lam,d): return 1-np.exp(-((math.pi/4)*DtDr/(lam*d))**2)     # Goubau type, best case
def xstar(eps,f,T0,gam,Tmax,M=1.):                                           # largest x < 1 with G = 1, nan if none
    X=np.linspace(.999,.05,1900); need=f/(eps*M)
    k=K(X[:,None],np.atleast_1d(T0),np.atleast_1d(gam),np.atleast_1d(Tmax)); ok=k>=need
    i=ok.argmax(0); return np.where(ok.any(0),X[i],np.nan)

# ---------- 0. tests of the formulas ----------
t=np.linspace(0,2*np.pi,200001)[:-1]; x=.5
num=np.mean(1/(1+x*x-2*x*np.cos(t))); 
C=np.linspace(1,400,4000001); gt=.0022*320; numk=(C*np.maximum(0,1-gt*(C**.25-1))).max()
v=1.21967*math.pi; airy=1-j0(v)**2-j1(v)**2
far_small=capture(1e3,1e-6,AU*.5)/((math.pi/4)**2*(1e3/(1e-6*AU*.5))**2)
# direct count of N collectors and a receiver, against the closed form
def direct(N,Gm,w,ArA,s): far=N*Gm*(1+s); near=N*(1+s)+w*ArA; return far/near
N=24; Gm=.12; w=1.; ArA=18.75; s=.6; closed=Gm*N/(N+w*ArA/(1+s))
put('0_tests',mean_of_1_over_d2_numeric=num,mean_formula_1_over_1_minus_x2=1/(1-x*x),best_K_numeric=numk,best_K_formula=ceiling(320,.0022),
    airy_share_in_first_dark_ring=airy,capture_small_limit_over_friis=far_small,N_direct=direct(N,Gm,w,ArA,s),N_closed=closed)
assert abs(num*(1-x*x)-1)<1e-9 and abs(numk/ceiling(320,.0022)-1)<1e-6 and abs(airy-.838)<.001 and abs(far_small-1)<1e-3 and abs(direct(N,Gm,w,ArA,s)-closed)<1e-12

# ---------- 1. our own project, book/design.json chain [P] ----------
eta_t=.85*.90*.60*.91*.97*.85; cap=.75; eta_r=.50; base=.90                  # near panel also has power electronics
eps=eta_t*cap*eta_r/base; L1=1.02; lit=41881.; Ar=math.pi*500**2; lands=2.7238e6
g_flat,g_turn=L1*eps/.64,L1*eps/.99
nf=json.load(open(os.path.join(HERE,'..','research/night/near_far.json')))['near / far for the same film']
put('1_project',beam_efficiency_el_to_el=eps,G_home_panel_fixed_64pct=g_flat,G_home_panel_turning_99pct=g_turn,near_over_far=[1/g_flat,1/g_turn],earlier_file_near_far=nf,
    relay_area_over_film_area=Ar/lit,sunlight_over_beam_24=S0*Ar/(24*lands),N_beam_light_equals_sunlight=S0*Ar/lands,
    N_same_electricity_as_a_panel_of_relay_size=[Ar/lit/g_flat,Ar/lit/g_turn],N_half_of_ceiling=Ar/lit,G24_with_relay=g_turn*24/(24+Ar/lit),needed_x_at_no_heat_loss=[math.sqrt(eps/.64),math.sqrt(eps/.99)])

# ---------- 2. break-even distance and thermal ceiling ----------
tab={}
for name,e in (('project 0.14',eps),('middle 0.20',.20),('good 0.35',.35),('dream 0.50',.50),('perfect beam 1.00',1.)):
    row={}
    for cn,gam,Tm in (('space cell 0.22%/K, film up to 450 K',.0022,450.),('silicon type 0.45%/K, up to 450 K',.0045,450.)):
        xs=float(xstar(e,.95,320.,gam,Tm)[0]); best=float(K(np.array(.05),320.,gam,Tm))*e/.95
        row[cn]=dict(best_G_at_any_distance=best,break_even_x=None if math.isnan(xs) else xs)
    row['no heat loss at all']=dict(break_even_x=math.sqrt(e/.95)); tab[name]=row
put('2_break_even_distance',home_share_f=.95,table=tab)
put('2_ceiling',best_K_space_cell=ceiling(320,.0022),best_K_silicon_type=ceiling(320,.0045),at_T_K=[.8*(1+1/(.0022*320))*320,.8*(1+1/(.0045*320))*320],
    K_at_450K_space_cell=float(K(np.array(.05),320,.0022,450.)),x_where_flat_film_is_450K=(320/450)**2,
    smallest_beam_efficiency_that_can_ever_pay=dict(space_cell_450K=.95/float(K(np.array(.05),320,.0022,450.)),space_cell_no_material_limit=.95/ceiling(320,.0022),silicon_type=.95/ceiling(320,.0045)))
# size of sender and receiver: product of the two widths for 84% (first dark ring) at a distance d
put('2_width_product',per_AU_at_1um_m2=2.44*1e-6*AU,L1_to_Earth_1p5Mkm_m2=2.44*1e-6*1.5e9,x05_worst_1p5au_m2=2.44*1e-6*1.5*AU,sender_m_if_receiver_1km_worst=2.44*1e-6*1.5*AU/1e3,
    microwave_5cm_half_au_equal_widths_km=math.sqrt(2.44*.05*.5*AU)/1e3)
# thermal limit of a shared receiver, flat plate, both sides radiate
def recv(T,er,em=.85): H=2*em*SB*T**4; F=H/(1-er); return F,er*F
F,E=recv(350.,.5); panel=.20*S0*.9*.95
put('2_receiver_limit',T_K=350,beam_W_m2=F,suns=F/S0,electricity_W_m2=E,solar_panel_W_m2=panel,gain_per_receiver_area=E/panel,collectors_to_fill_1km=F*Ar/lands,GW_electric_1km=E*Ar/1e9,
    gain_if_receiver_69pct=recv(350.,.689)[1]/panel)

# ---------- 3. heat on the planet ----------
def planet(R,a_au,Lsun,A=.30,loss=.65):
    a=a_au*AU; S=Lsun*LS/(4*math.pi*a*a); area=4*math.pi*R*R
    q=lambda F:F*area
    return dict(S_W_m2=S,R_over_a_sq=(R/a)**2,share_0p1=(R/a)**2*.1/S/(1+loss),share_1=(R/a)**2/S/(1+loss),TW_el_0p1=q(.1)/(1+loss)/1e12,TW_el_1=q(1)/(1+loss)/1e12,
        hard_cap_share=(R/a)**2*(1-A)/4,hard_cap_TW=(1-A)/4*S*area/1e12,rms_free_width_product_1um_m2=2.44e-6*a)
P=dict(earth=planet(RE,1,1),trappist_1e=planet(.920*RE,.02925,5.53e-4),proxima_b_radius_guess=planet(1.07*RE,.0485,1.55e-3))    # [M] Agol 2021; Proxima radius is a guess
put('3_planets',**P)
put('3_any_star_same_sunlight',note='planet of Earth size with the sunlight of Earth, a = sqrt(L) au',table={f'L={l}':dict(a_au=math.sqrt(l),hard_cap=(RE/AU)**2/l*.175,share_1W=(RE/AU)**2/l/S0/1.65) for l in (1,.1,.01,.001)})
A4=4*math.pi*RE*RE; Pw=3.6e12; gw=.4958e6
rec=S0*0+180*.05*.7                                                         # [G] field 5 points darker, 180 W/m2 mean light at the ground, 70% of it counts at the top
put('3_earth',heat_per_W_delivered_from_losses=1/(.82*.74)-1,world_electricity_TW=3.6,forcing_if_all_beamed_W_m2=Pw*1.65/A4,collectors_for_0p1=.1*A4/1.65/gw,collectors_for_1=A4/1.65/gw,
    warming_K_1W=1/1.16,runaway_room_W_m2=[282-240],share_at_runaway_room=(RE/AU)**2*42/S0,
    field_albedo_heat_per_W=dict(at_6_W_m2=rec/6,at_70_W_m2=rec/70),
    ground_solar_heat_per_W=dict(desert=.7*(.35-.10)/.20,grass=.7*(.20-.10)/.20,dark_roof=.7*0/.20))
# is there room near the planet? film for the 1 W/m2 limit against the Hill disc
rH=AU*(5.9722e24/(3*1.98847e30))**(1/3); film=A4/1.65/(S0*.20*.9*.95*.6*.82*.74)
put('3_room',film_area_m2=film,ring_width_at_36000km_in_km=film/(2*math.pi*4.2164e7)/1e3,share_of_disc_of_third_Hill_radius=film/(math.pi*(rH/3)**2))
f_swarm=1e-2
put('3_astronomers',swarm_share_seen=f_swarm,most_that_can_go_home=P['earth']['hard_cap_share']/(f_swarm*.2),same_trappist_1e=P['trappist_1e']['hard_cap_share']/(f_swarm*.2),
    first_customer_change_share=P['earth']['share_1'])

# ---------- 4. where far wins ----------
e4=.20
put('4a_nearer_the_star',formula='K(x) eps M > f',x_at_eps_0p20=tab['middle 0.20'],x_at_eps_0p35=tab['good 0.35'])
eb=[.10,.15,.25]; mb=[5.,10.,30.]                                           # kWh/kg battery system [G], kg/kW of a beam from the nearest lit place [G]
put('4b_night',battery_kg_per_kW_354h=[354/v for v in eb],beam_kg_per_kW=mb,break_even_night_h=[eb[0]*mb[0],eb[1]*mb[1],eb[2]*mb[2]],
    film_only_kg_per_kW=.30/(S0*.2*.9*e4)*1e3,shade_share_f_at_which_beam_wins=dict(eps_0p2=.2,eps_0p35=.35))
put('4c_deep_space',u_break_even_AU={str(e):math.sqrt(1/e) for e in (.14,.2,.35,.5)},with_mass_s_0p6={str(e):math.sqrt(1.6/e) for e in (.14,.2,.35,.5)},
    width_product_needed_any_distance_m2=4/math.pi*1e-6*AU/math.sqrt(.4*.5),width_product_AU_worst=2.44e-6*AU*10)
def Ebit(Dt,Dr,d,lam=1.55e-6,ph=1.,wall=.1): return ph*6.626e-34*2.998e8/lam/((math.pi/4*Dt*Dr/(lam*d))**2)/wall
e_=Ebit(.22,5.,AU); e2=Ebit(.22,5.,1.5e9)
put('4d_information',J_per_bit_1au=e_,J_per_bit_L1=e2,bits_per_J_for_10pct=[.1/e_,.1/e2],Mbit_s_per_MW_at_10pct_1au=1e5/e_/1e6,G_information=dict(x_1=1/.95,x_0p72=float(K(np.array(.723),320,.0022,450))/.95,x_0p5=float(K(np.array(.5),320,.0022,450))/.95))

# real link as a check: Psyche test, 267 Mbit/s over 31 million km with 4 W of light [P, outsider.md]
real=4/267e6*(AU/3.1e10)**2/.1; O['4d_information']['real_link_scaled_to_1au_J_per_bit']=r(real); O['4d_information']['bits_per_J_for_10pct_1au_real_link']=r(.1/real); print('   real link',real,.1/real)
# far user, share of the star that one of our beams looks like (Friis): beam wins on the receiver if N x EIRP > L x cells/receiver
eirp=4*math.pi*3.6317e6*math.pi*(4.03/2)**2/(1.07e-6)**2
put('4c_star_test',rule='N EIRP > L eta_c/eta_r, at any distance',one_of_our_beams_over_Sun=eirp/LS,needed=.2/.5)
# the customer's own sunlight S: same formulas, T0 and the room for more light change
row={}
for nm,S in (('Earth',1.),('TRAPPIST-1 e',.647),('Mars',1/1.5237**2),('Jupiter distance',1/5.2**2)):
    t0=320*S**.25; k=float(K(np.array(.01),t0,.0022,450.)); row[nm]=dict(sunlight=S,best_K=k,smallest_beam_efficiency=.95/k,with_1p6_times_mass=.95*1.6/k)
put('4e_other_customers',**row)
# plain mirrors: the picture of the star is at least this wide
put('4f_mirrors',picture_width_km_from_L1=2*6.957e8*1.5e9/(.99*AU)/1e3,picture_width_km_from_half_au=2*6.957e8*.5/(.5)/1e3)

# ---------- 5. Monte Carlo ----------
n=200000; tri=lambda a,b,c: rng.triangular(a,b,c,n)
I=dict(sender=tri(.20,.38,.60),capture=tri(.50,.80,.97),receiver=tri(.35,.50,.65),home_share=tri(.64,.95,.99),cell_loss_per_K=tri(.0012,.0022,.0045),film_limit_K=tri(370,450,550),
       sun_heat=tri(.60,.70,.80),emit=tri(1.3,1.6,1.8),sender_mass=tri(.2,.6,2.),exhaust_km_s=tri(15,25,40),mirror_mass=tri(.05,.2,1.))
T0=(I['sun_heat']*S0/(I['emit']*SB))**.25; ep=I['sender']*I['capture']*I['receiver']; f=I['home_share']; g=I['cell_loss_per_K']; Tm=I['film_limit_K']; s=I['sender_mass']
def mu(x): return np.exp(-29.785*(x**-.5-1)/I['exhaust_km_s'])               # slow spiral from 1 au to x, against staying near home
q=lambda v:[float(np.quantile(v,p)) for p in (.1,.5,.9)]
MC=dict(beam_efficiency=q(ep),T0=q(T0))
for nm,x in (('0.99 (balance point)',.99),('0.72 (Venus)',.723),('0.50',.5),('0.39 (Mercury)',.387)):
    ga=K(x,T0,g,Tm)*ep/f; gm=ga*mu(x)/(1+s)
    MC['x='+nm]=dict(G_film=q(ga),chance_film=float((ga>1).mean()),G_mass=q(gm),chance_mass=float((gm>1).mean()),film_must_be_cheaper_there_by=q((1+s)/ga))
gb=K(np.full(n,.05),T0,g,Tm)*ep/f
X=np.linspace(.99,.1,90); gmb=np.max([K(x,T0,g,Tm)*ep/f*mu(x)/(1+s) for x in X],0)
MC['best distance']=dict(G_film=q(gb),chance_film=float((gb>1).mean()),G_mass=q(gmb),chance_mass=float((gmb>1).mean()))
xs=np.sqrt(1/used(np.full(n,.05),T0,g,Tm)); MC['x where film is at its limit']=q(xs)
Cs=used(np.full(n,.05),T0,g,Tm); gmir=ep/f/(1+s)*(1+Cs*I['mirror_mass']/.85); MC['against a home film with light mirrors, by mass']=dict(G=q(gmir),chance=float((gmir>1).mean()))
edge=float(K(np.array(.05),(.6*S0/(1.8*SB))**.25,.0012,550.))*.60*.97*.65/.64; MC['every input at its best end']=dict(G_film=edge,G_mass_no_transport=edge/1.2,at_balance_point=.99**-2*.60*.97*.65/.64)
for nm,S in (('TRAPPIST-1 e',.647),('Mars',1/1.5237**2)):
    z=K(np.full(n,.01),T0*S**.25,g,Tm)*ep/f; MC['best distance, customer at '+nm]=dict(G_film=q(z),chance_film=float((z>1).mean()),chance_mass_no_transport=float((z/(1+s)>1).mean()))
def rank(v): o=np.empty(n); o[np.argsort(v)]=np.arange(n); return o
rg=rank(gb); MC['what matters most (rank correlation with G_film at best distance)']={k:float(np.corrcoef(rank(v),rg)[0,1]) for k,v in I.items() if k not in('sender_mass','exhaust_km_s','mirror_mass')}
sub=slice(0,20000); xb=xstar(ep[sub],f[sub],T0[sub],g[sub],Tm[sub]); MC['break-even x, only in the tries that have one']=dict(share=float(np.isfinite(xb).mean()),x=q(xb[np.isfinite(xb)]))
# planet heat
loss=1/(tri(.78,.82,.90)*tri(.65,.76,.90))-1; dF=1.; MC['TW of electricity for 1 W/m2']=q(A4/(1+loss)/1e12); MC['share of the Sun for 1 W/m2']=q(A4/(1+loss)/LS)
put('5_monte_carlo',tries=n,**MC)
# ---------- 6. added by referee 1, 23 December 2026 [R1]. Nothing above was changed except the key name with_1p6_times_mass (it said double) ----------
best={}
for N_ in (1,24,1000,100000):                                               # share caught and receiver cost both grow with the receiver: pick the best size for each N
    ra=np.geomspace(.01,3e4,4000); c_=1-np.exp(math.log(1-cap)*ra/(Ar/lit)); best[str(N_)]=float((g_turn*c_/cap*N_/(N_+ra)).max())
on=(2*RE/(2*6.957e8*1.5e9/(.99*AU)))**2; gW=gw/lit; shade=S0*L1*on*.7       # W/m2 of film: light kept from the Earth if the film stands on the Sun-Earth line
put('6_referee1',best_G_if_receiver_size_is_chosen_for_N=best,ceiling_all_light_caught=g_turn/cap,ground_W_per_m2_far_film=gW,heat_W_per_m2_far_film=1.65*gW,shade_W_per_m2_on_axis=shade,shade_over_heat=shade/(1.65*gW),
    TW_for_1W_by_extra_heat={str(l):A4/(1+l)/1e12 for l in (0,.15,.25,.65)},share_for_1W_by_extra_heat={str(l):A4/(1+l)/LS for l in (0,.15,.25,.65)},land_million_km2_for_309TW={str(d):309/d for d in (6,30,70)},
    smallest_beam_by_film_limit_K={str(T_):.95/float(K(np.array(.05),320,.0022,T_)) for T_ in (400.,450.,500.,550.)})
json.dump(O,open(os.path.join(HERE,'law_out.json'),'w'),indent=1)
