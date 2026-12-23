#!/usr/bin/env python3
"""The receiving field in the Saudi desert, against 45 north. python3 desert.py -> desert.json
Runs the sums of ground.py (same text, same formulas) for a third latitude, then changes what a desert changes. ground.json is not touched.
Labels: D documented (SRC), C calculated here, G our guess, H known from memory or handbook, no page opened."""
import io, contextlib, json, math, os
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); LA=24.5; LON=48.5
# ------------------------------------------------------------------ ground.py with one more latitude
src=open(HERE+'/ground.py').read(); src=src[:src.rindex('json.dump(OUT')]
def sub(a,b,n):
    global src; assert src.count(a)==n,(a,src.count(a)); src=src.replace(a,b)
sub('in (45,35):',f'in (45,35,{LA}):',src.count('in (45,35):')); sub('for la in (45,35)}',f'for la in (45,35,{LA})}}',1)
# wind: terrain without trees and a net whose mat is partly closed by caked dust instead of ice
sub('span=2,verbose=True):','span=2,verbose=True,kr=.19,rough=.05,caked=None):',1)
sub('cr=.19*math.log(z/.05); ce=(1+7/math.log(z/.05))*cr**2','cr=kr*math.log(z/rough); ce=(1+7/math.log(z/rough))*cr**2',1)
sub('w1=qp*cn; w2=.5*qp*1.4','w1=qp*cn; w2=(.5*qp*1.4 if caked is None else qp*1.3*(1-(1-s_net)*(1-caked)))',1)
g={'__file__':HERE+'/ground.py','__name__':'ground'}
with contextlib.redirect_stdout(io.StringIO()): exec(compile(src,'ground.py','exec'),g)
OUT={}
def rd(v):
    if isinstance(v,(float,np.floating)): return float(f'{v:.4g}')
    if isinstance(v,(list,tuple)): return [rd(x) for x in v]
    if isinstance(v,dict): return {str(k):rd(x) for k,x in v.items()}
    return v
def put(k,v,lab,unit=''): OUT[k]={'value':rd(v),'unit':unit,'label':lab}; print(f'{k}: {rd(v)} {unit} [{lab}]')
SRC={'masdar':'https://masdar.ae/en/news/newsroom/masdar-reaches-financial-close-world-first-gigascale-clean-energy-project (title: 6.1 billion US dollars; seen in the search list, page not opened)','tariffs_round6':'https://taiyangnews.info/markets/saudi-arabia-concludes-nrep-round-6','battery_award':'https://taiyangnews.info/storage/saudi-arabia-awards-8-gwh-battery-storage-projects',
'dust_radio':'https://distantreader.org/stacks/journals/etasr/etasr-2972.pdf','soiling':'https://www.mdpi.com/1996-1073/15/21/8033','kaust_dust':'https://www.kaust.edu.sa/news/kaust-researchers-find-dust-clouds-are-three-times-larger-than-previously-thought',
'uk_2023':'https://www.gov.uk/government/news/business-secretary-in-talks-with-saudi-arabia-to-advance-commercial-collaboration-in-uk-space-based-solar','neom_2023':'https://www.arabianbusiness.com/gcc/saudi-arabia/saudi-arabias-neom-plans-solar-power-station-in-space',
'space_solar_now':'https://www.spacefrontier.org/sbsp-company-reports/space-solar-','plateau':'https://en.wikipedia.org/wiki/Geography_of_Saudi_Arabia','dahna':'https://saudipedia.com/en/article/986/geography/deserts/deserts-of-saudi-arabia'}
# ------------------------------------------------------------------ 1 place
def km(a,b): p=math.pi/180; return 6371*math.acos(math.sin(a[0]*p)*math.sin(b[0]*p)+math.cos(a[0]*p)*math.cos(b[0]*p)*math.cos((a[1]-b[1])*p))
P={'Riyadh':(24.71,46.68),'Al Kharj':(24.15,47.31),'Haradh':(24.24,49.07),'Hofuf':(25.38,49.59),'Medina':(24.47,39.61),'Mecca':(21.42,39.83)}
put('place',dict(north=LA,east=LON,km_to={k:km((LA,LON),v) for k,v in P.items()}),'G place; town positions H; distances C. No map service could be opened: check on a satellite picture')
# ------------------------------------------------------------------ 2 beam and frame
G=g['GEO']; T45=g['TB'][45]; QB=dict(old=.40,desert=.5*1.25*28**2/1e3); D=dict(qb=QB['desert'],sk=0.,kr=.17,rough=.01,caked=.5)
T=g['table'](LA,**D); put('beam',{str(k):G[k] for k in (45,LA)},'C')
keys=['tilt','lower','upper','row_step','row_depth','lane','qp','wind_net','wind_iced','design','push_module_kN','post_pull_kN','back_post_can_carry_kN','ground_grip_needed_kPa','snow_net','purlin_middle_MPa','steel']
put('frame 45 N / desert',{k:[T45[k],T[k]] for k in keys},'C; desert wind 28 m/s (10 minutes, 10 m up) H/G against 25.3 at Cluj; open flat ground; worst case: mat half closed by caked dust (G), no ice, no snow')
low=g['table'](LA,clr=1.2,**D); put('lower edge at 1.2 m instead of 2.0: steel kg/m2, post pull kN',[low['steel'],low['post_pull_kN']],'C')
# fault found: with the old purlins the steel would reach over 350 MPa in the desert wind. Thicker ones, 100 x 50 and 120 x 50 mm profiles
def prof(h,t): b,l=50,15; A=(h+2*b+2*l)*t; I=t*h**3/12+2*b*t*(h/2)**2+2*(l*t*(h/2-l/2)**2); return I/(h/2)/1e3,A*7.85e-3
wp=T['design']*g['L']/2; Mp=.1*wp*(2*g['L'])**2; TM,TE=2.2,1.5; more=(prof(120,TM)[1]-prof(120,1.5)[1]+2*(prof(100,TE)[1]-prof(100,1.)[1]))/g['L']*1.05
put('purlins: old stress MPa middle/edge, new thickness mm, new stress, limit, more steel kg/m2',[T['purlin_middle_MPa'],T['purlin_edge_MPa'],TM,TE,Mp*1e3/prof(120,TM)[0],Mp/2*1e3/prof(100,TE)[0],350,more],'C'); T['steel']+=more
put('steel with these purlins, 45 N / desert, kg/m2',[T45['steel'],T['steel']],'C')
put('sand blowing: height that holds most of the jumping grains, m',1.0,'H')
g['TB'][LA]=T; kg=T['steel']+g['kg_net']+.10; g['kg_all'][LA]=kg
# ------------------------------------------------------------------ 3 field
HOT=.99                                                                      # inverters get hot at 50 C: bigger ones, 1% more loss (G)
EXTRA=dict(film_for_strong_sun=1.0,brush_robots=.5); LINE=60*.15e6            # euro/m2; 60 km more line at 0.15 million euro a km. All G
RES={}
for nm,z in (('full',1.),('half',.5)):
    f=g['field'](LA,z); same=g['FL'][f'{LA}N {nm}']; c=g['cost'](LA,f['ant'],f['land']); tot=c['total']+(sum(EXTRA.values())*f['ant']+LINE)*1.12
    m=f['mean']*HOT; old=g['FL'][f'45N {nm}']; w=G[LA]['width']*z/1e3; l=G[LA]['length']*z/1e3
    RES[nm]=dict(width_km=w,length_km=l,land_km2=w*l,net_km2=f['ant']/1e6,best_MW=f['best']*HOT,mean_MW=m,modules=f['ant']/g['L']**2,blocks=f['ant']/(96*60*g['L']**2),dipoles_1e9=f['ant']/.036**2/1e9,tonnes=f['ant']*kg/1e3,price_same_rules_MEUR=c['total']/1e6,price_MEUR=tot/1e6,eur_per_mean_W=tot/m/1e6,edge_W_m2=f['edge'],GWh_year=m*8.766)
    put(f'{nm} field, desert',RES[nm],'C, prices G'); put(f'{nm} field, 45 N',{k:old[k] for k in ('width_km','length_km','land_km2','net_km2','best_MW','mean_MW','tonnes','price_MEUR','eur_per_mean_W')},'C, ground.py')
def ell(la,z):                                                              # only blocks inside the ellipse (what the 3D model draws when shape = ellipse)
    n=600; x=(np.arange(n)+.5)/n*z; X,Y=np.meshgrid(x,x); S=G[la]['mid']*(np.sinc(X)*np.sinc(Y))**2; on=(X/z)**2+(Y/z)**2<1; dA=(G[la]['width']*z)**2/S.size
    return [float((S*g['net_eff'](S)*on).sum()*dA*g['chain']/1e6)*HOT]
e=ell(LA,.5)[0]; h=RES['half']; put('half field as an ellipse: best, mean MW',[e,e*h['mean_MW']/h['best_MW']],'C')
b=g['block'](G[LA]['mid']*.95,LA); put('block in the middle: kW direct current / size m',[b['dc_kW'],96*g['L'],60*T['row_step']],'C')
put('module in the middle W',g['L']**2*G[LA]['mid']*float(g['net_eff'](G[LA]['mid'])),'C')
S=G[LA]['mid']; put('middle W/m2; volt a metre; side beam outside',[S,math.sqrt(376.73*S),.0472*S],'C')
put('stop signal to dark ground s',2*G[LA]['R']*1e3/299792458,'C')
# light under the net when the Sun stands high
ts=1-min(.95,g['s_all']); put('share of the sand seen from above that is covered by nets',T['row_depth']/T['row_step'],'C')
# ------------------------------------------------------------------ 4 dust: radio against light
lam=299792458/5.8e9; k0=2*math.pi/lam; eps=complex(4,-1); im=3*abs(eps.imag)/abs(eps+2)**2      # moist mineral dust, H
def radio_db_km(V,r): s=3.912/(V*1e3); fv=s*r/3; return k0*fv*3*im*1e3*4.343      # fv: dust volume in 1 m3 from the visibility (large grains stop twice their own shadow)
pub=.0526*5.8/3.9                                                            # D: 3.9 GHz, 0.6 km, grains 21 um, Riyadh. Taken as proportional to frequency
H_=3.; way=H_/math.sin(math.radians(G[LA]['el'])); ls=lambda db: 100*(1-10**(-db/10))
own=radio_db_km(.6,21.25e-6); put('dust, sight 600 m, layer 3 km thick (G): radio dB a km own / published; loss on the whole way %',[own,pub,ls(own*way),ls(pub*way)],'C / D dust_radio scaled')
wall=(50/600)**-1.07; wy=1.5/math.sin(math.radians(G[LA]['el'])); put('wall of dust, sight 50 m, 1.5 km thick: radio loss %, own / published scaled up',[ls(own*wall*wy),ls(pub*wall*wy)],'C, far outside what was measured')
def light(tau,mu=.8,w=.92,gg=.72):                                           # two-stream, desert ground 0.35
    # delta scaling, direct part and all light
    f=gg*gg; t=(1-w*f)*tau; ws=w*(1-f)/(1-w*f); gs=(gg-f)/(1-f); k=math.sqrt(3*(1-ws)*(1-ws*gs)); q=2/3*k/(1-ws); den=(1+q)**2*math.exp(k*t/1)-(q-1)**2*math.exp(-k*t); Tdiff=4*q/den; Tdir=math.exp(-tau/mu)
    return Tdir,min(1,max(Tdiff,math.exp(-t/mu)))
rows=[]
for tau in (.5,1,2,4):
    fvH=tau*21.25e-6/3; rows.append([tau]+[100*(1-x) for x in light(tau)]+[ls(k0*fvH*3*im*4.343/math.sin(math.radians(G[LA]['el']))),ls(k0*fvH*3*im*4.343*pub/own/math.sin(math.radians(G[LA]['el'])))])
put('same dust: optical depth / straight sunlight lost % / all sunlight lost % / radio lost % own / radio lost % published',rows,'C; optical depth of a strong storm 1 to 4 H')
# dust and water on the net, compared with the film that is there already: (eps-1) x thickness
put('load on the antennas, (e-1) x mm: film 0.125 mm / dry dust 5 g/m2 / dry dust 150 g/m2 / dew 0.02 mm',[2.2*.125,1.5*5/1300,1.5*150/1300,69*.02],'C, constants H. Dry dust does little; dew is five times the film')
# heat
put('film strip 5 mm in full Sun, warmer than the air by K',.25*1000/(2*22),'C, soaks up 25%, 22 W/m2K each face (G)'); put('sunlight in a year kWh/m2, desert / Cluj',[2250,1300],'H')
put('lightning strikes a year, half field',1.*h['land_km2'],'G 1 each km2')
# ------------------------------------------------------------------ 5 money: beam against solar and battery
usd=.88; crf=lambda r,n: r/(1-(1+r)**-n); R=.06
solar=[1.09682*10*usd,1.50686*10*usd]; bat_kwh=1160/8*usd                         # D tariffs; 4.35 billion riyal = 1.16 billion dollars for 8 GWh
st=bat_kwh*(crf(R,15)+.02)/(350*.9*.94)*1e3                                       # euro for each MWh that comes out of the battery
nightshare=.62; firm=[s*(1-nightshare+nightshare/.88)+st*nightshare for s in solar]
RZ=1.5; storm=[s*RZ*(1-nightshare+nightshare/.88)+st*nightshare for s in solar]
beam=lambda x,om=.02: x['price_MEUR']*1e6*(crf(R,25)+om)/(x['GWh_year']*1e3)
put('solar tariffs euro/MWh, Najran / Sufun',solar,'D tariffs_round6, 0.88 euro a dollar G'); put('battery: whole project euro/kWh; euro/MWh taken out',[bat_kwh,st],'D battery_award / C, 6%, 15 years, 350 days')
put('solar day and night euro/MWh; the same with half as many panels again for dusty days',[firm,storm],'C'); put('beam, field only, euro/MWh, half / full, 6% and 25 years, upkeep 2%',[beam(h),beam(RES['full'])],'C, prices G. Relay and rockets not counted'); old=g['FL']['45N half']; put('beam 45 N half, same rule, upkeep 1.5%',beam(old,.015),'C')
MAS=6.1*usd; put('Abu Dhabi, 1 GW day and night from 5.2 GW panels and 19 GWh battery: euro for each W / ours, field only',[MAS,h['eur_per_mean_W']],'D masdar / C')
put('times dearer than solar day and night',beam(h)/np.mean(storm),'C')
Y=2200.; mwp=h['land_km2']*100; put('same land full of panels: MW peak, MW mean, times more than the beam',[mwp,mwp*Y/8766,mwp*Y/8766/h['mean_MW']],'C; 2,200 kWh each kW H/G'); need=h['mean_MW']*8766/Y
put('same energy from panels: MW peak, hectares, share of the Najran park %',[need,need,100*need/1400],'C, 1 MW a hectare'); put('battery for one night, 14 h: MWh, million euro',[h['mean_MW']*14/.9,h['mean_MW']*14/.9*bat_kwh/1e3],'C')
net_only=lambda S: (T['steel']*1.6+g['cost'](LA,1,1)['m2']-T['steel']*1.6+sum(EXTRA.values()))*1.12/(S*float(g['net_eff'](S))*g['chain']*g['mfac'])
put('net alone euro for each W of mean power, at 4.3 / 10 W/m2',[net_only(4.3),net_only(10.)],'C')
OUT['sources']=SRC; json.dump(OUT,open(HERE+'/desert.json','w'),indent=1)
