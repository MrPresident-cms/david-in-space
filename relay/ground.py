#!/usr/bin/env python3
"""Ground station of the relay: the receiving field. Runs alone (numpy). Labels: D documented (link in SRC), C calculated here,
G our guess, H known from memory or handbook, page not opened, P other project file (power.json). Writes ground.json."""
import numpy as np, json, math, os
HERE=os.path.dirname(os.path.abspath(__file__)); OUT={}; pi=math.pi
def rd(v):
    if isinstance(v,(float,np.floating)): return float(f'{v:.4g}')
    if isinstance(v,(list,tuple)): return [rd(x) for x in v]
    if isinstance(v,dict): return {k:rd(x) for k,x in v.items()}
    return v
def put(k,v,lab,unit=''): OUT[k]={'value':rd(v),'unit':unit,'label':lab}; print(f'  {k}: {rd(v)} {unit} [{lab[:28]}]')
def H(t): print('\n== '+t)
SRC={'icnirp':'https://modgov.sefton.gov.uk/documents/s125303/ICNIRPrfgdl2020.pdf (copy of ICNIRP 2020)','goldstone':'https://ntrs.nasa.gov/citations/19760004119',
'rodenbeck':'https://alert5.com/wp-content/uploads/2021/04/09318744.pdf','classF':'https://arxiv.org/pdf/2512.00954','ma4e':'https://www.mdpi.com/2076-3417/11/5/2295',
'boulder2020':'https://www.colorado.edu/faculty/popovic-zoya/sites/default/files/attached-files/Kwiatkowski2020.pdf','hagerty':'https://apps.dtic.mil/sti/tr/pdf/ADP017228.pdf',
'nasa2024':'https://www.nasa.gov/wp-content/uploads/2024/01/otps-sbsp-report-final-tagged-approved-1-8-24-tagged-v2.pdf','nrl':'https://www.nrl.navy.mil/Media/News/Article/3004608/nrl-conducts-successful-terrestrial-microwave-power-beaming-demonstration/',
'hawaii':'https://spacenews.com/?p=450665','skku':'https://arxiv.org/pdf/2110.02509','pacemaker':'https://cdn.standards.iteh.ai/samples/73915/4058bd4cddd74c5ca265bece2ce55588/ISO-14117-2019.pdf',
'diode_shop':'https://www.digikey.de/en/products/detail/macom-technology-solutions/MA4E1317/4429528','hsms_gone':'https://www.digikey.com/en/products/detail/broadcom-limited/HSMS-286B-TR2G/1234916','sms_gone':'https://www.digikey.de/en/products/detail/skyworks-solutions-inc/SMS7621-040LF/2349591',
'planes':'https://ecfr.io/Title-14/Part-25/Appendix-appendix-l-to-part-25','crops':'https://link.springer.com/article/10.1007/s13593-022-00783-7','bees':'https://www.osti.gov/biblio/6600584','birds':'https://ssi.org/wp-content/fbs/ssisp_v06n02_1986/3','irena2025':'https://greentechlead.com/solar/solar-pv-installation-costs-fall-88-since-2010-as-global-capacity-surpasses-2393-gw-in-2025-irena-54058',
'hailnet':'https://extension.umn.edu/commercial-fruit-growing-guides/hail-netting-apple-orchards','maple':'https://arxiv.org/html/2401.15267v1 (read by the project earlier)','battery':'https://www.energy-storage.news/global-energy-storage-cost-reductions-slow-sharply-in-2026-as-lithium-ion-prices-rise-bnef/ (world 109 USD/kWh, China 75, Europe about double China)'}
# ------------------------------------------------------------------ 0 beam at two places
H('0. beam at the two places'); F=5.8e9; lam=299792458/F; RE=6378.137e3; AG=42164.17e3
P0=dict(rf=38.0349,W=615.,mid=3.9078,best=21.328,mean=16.4075)        # power.json, hoped parts, 3x3
OLD=dict(share_half=.5986,share_full=.8151)
GEO={}
for la in (45,35):
    c=math.cos(math.radians(la)); R=math.sqrt(AG**2+RE**2-2*AG*RE*c); el=math.degrees(math.asin((AG*c-RE)/R)); w=2*lam*R/P0['W']; mid=P0['rf']*1e6*P0['W']**2/(lam*R)**2
    GEO[la]=dict(el=el,tilt=90-el,R=R/1e3,width=w,length=w/math.sin(math.radians(el)),land=w*w/math.sin(math.radians(el))/1e6,ant=w*w/1e6,mid=mid)
    put(f'{la} N: relay above the horizon deg, tilt of net from flat deg, way km, field east-west m, north-south m, land km2, net area km2, middle W/m2',list(GEO[la].values()),'C')
# ------------------------------------------------------------------ 1 cell and diode
H('1. antenna, diode'); DJ=json.load(open(HERE+'/ground_work/diode.json')); HS=DJ['HSMS-286 (silicon)']
GA='MA4E1317 (gallium arsenide)'       # the only one of the four that the shop still lists as active; HSMS-286 and SMS7621 are obsolete
def eta(dbm,k=GA,q='eff'): return np.interp(dbm,DJ[k]['dbm'],DJ[k][q])
CAP=dict(caught=.93,feed=.95)      # caught: 3% leak through reflector (C), 4% mismatch and own loss (G); feed: 16 dipoles to one diode (C 0.2 dB)
pitch=.036; ncell=4; cell=pitch*ncell; Ac=cell**2
def pin(S,A=Ac,feed=CAP['feed']): return 10*np.log10(np.maximum(S,1e-9)*A*CAP['caught']*feed*1e3)
def net_eff(S): return CAP['caught']*CAP['feed']*eta(pin(S))
rows=[]
for S in (.05,.1,.3,1,2,3.9): rows.append([S]+[round(float(eta(pin(S,(pitch*m)**2,1. if m==1 else .97 if m==2 else .95 if m==4 else .88))),3) for m in (1,2,4,8)])
put('diode efficiency at beam W/m2, with 1, 4, 16, 64 dipoles for one diode (36 mm pitch)',rows,'C, MA4E1317, own time step model; its tuning loss is fitted to one measured point of another diode (72.1% at 15 dBm, D classF)')
put('check of the model with another diode: MA4E1317 at 18.3 dBm, model / measured',[66.1,71.3],'C / D ma4e','%')
put('other diodes at 0.3, 1, 3.9 W/m2 with 16 dipoles',{k:[round(float(eta(pin(S),k)),2) for S in (.3,1,3.9)] for k in DJ if k!='Qu'},'C')
put('peak back voltage on the diode in the middle (limit 7 V)',2*float(eta(pin(3.9),q='V')),'C, two times the direct voltage','V')
put('power into one diode at 0.3, 1, 3.9 W/m2',[round(float(10**(pin(s)/10)),1) for s in (.3,1,3.9)],'C','mW')
put('cell volt at 0.3, 1, 3.9 W/m2',[round(float(eta(pin(s),q='V')),2) for s in (.3,1,3.9)],'C','V')
put('beam to direct current at the diode, whole net, 0.3, 1, 3.9 W/m2',[round(float(net_eff(s))*100,1) for s in (.3,1,3.9)],'C','%')
put('half width of what one cell of 144 mm sees / loss when a cell leans 2, 5 deg',[math.degrees(.886*lam/cell)]+[100*(1-np.sinc(cell*math.sin(math.radians(a))/lam)**2) for a in (2,5)],'C','deg, %, %')
put('dipoles / diodes for each m2',[1/pitch**2,1/Ac],'C')
def leak(a,d): return (2*a/lam*math.log(a/(pi*d)))**2
put('power that leaks through reflector: wires 0.4 mm each 4 mm / 0.5 each 5 / 0.65 each 6.4',[100*leak(.004,.0004),100*leak(.005,.0005),100*leak(.0064,.00065)],'C, grid formula from memory','%')
# solidity and light
s_net=1-(1-4/36)*(1-5/36); s_ref=1-(1-.4/4)*(1-1/50); s_all=1-(1-s_net)*(1-s_ref); put('closed part: antenna net, reflector, both',[s_net,s_ref,s_all],'C')
g_net=125e-6*1390e3*s_net+9e-6*2700e3*.35*s_net+4; g_ref=pi/4*(.4e-3**2*250+1e-3**2*20)*7.85e6; put('weight antenna net / reflector mat',[g_net,g_ref],'C','g/m2')
# ------------------------------------------------------------------ 2 module, wind, snow, steel
H('2. module, wind, snow, steel'); L=.144*21; put('module side, cells, dipoles, m2',[L,21*21,21*21*16,L*L],'C')
def table(la,qb=.40,sk=1.5,clr=2.0,span=2,verbose=True):
    t=math.radians(GEO[la]['tilt']); ztop=clr+L*math.sin(t); z=ztop; cr=.19*math.log(z/.05); ce=(1+7/math.log(z/.05))*cr**2; qp=qb*ce
    cn=1.3*s_all; w1=qp*cn; w2=.5*qp*1.4                        # normal net, all wires in air; net closed by ice, half the wind
    mu=max(0,min(.8,.8*(60-math.degrees(t))/30)); snow=mu*sk; w=max(w1,w2)*1.5; sp=span*L; pitchNS=L/math.sin(math.radians(GEO[la]['el'])); dep=L*math.cos(t)
    FN=w*L*sp; hz=FN*math.sin(t); hm=clr+L*math.sin(t)/2; arm=dep*.90; ax=hz*hm/arm+FN*math.cos(t)/2
    wp=w*L/2; Mp=.1*wp*sp**2; ax_snow=snow*1.5*dep*sp
    def cprof(h,b,l,tt):   # C profile mm: section modulus cm3, kg/m
        A=(h+2*b+2*l)*tt; I=tt*h**3/12+2*b*tt*(h/2)**2+2*(l*tt*(h/2-l/2)**2); return I/(h/2)/1e3,A*7.85e-3
    W1,m1=cprof(100,50,15,1.5); W2,m2=cprof(100,50,15,1.0); W3,m3=cprof(100,50,15,2.0); W1,m1p=cprof(120,50,15,1.5); s_p=Mp*1e3/W1; s_e=Mp/2*1e3/W2
    # kg for one frame every sp: posts front, back (with 1.6 m in the ground), brace, rafter
    Wb,mb=cprof(120,60,20,2.0); lb=clr+L*math.sin(t)*.95; post=(clr+2.0)*m3+(lb+2.0)*mb     # front post C100x50x15x2, back post C120x60x20x2, both 2.0 m in the ground
    def buckle(b,sec,l,tt,Lf):   # sideways, EN 1993 curve b, S350, lipped C, thin wall centre line
        h=sec; A=h*tt+2*b*tt+2*l*tt; xc=(b*b*tt+2*l*tt*b)/A; Iz=h*tt*xc**2+2*(tt*b**3/12+b*tt*(b/2-xc)**2)+2*l*tt*(b-xc)**2; la_=math.sqrt(A*350/(pi**2*210e3*Iz/Lf**2)); ph=.5*(1+.34*(la_-.2)+la_**2); return A*350/(ph+math.sqrt(ph*ph-la_*la_))/1e3
    bk=buckle(60,120,20,2.0,lb*1e3); bk_old=buckle(50,100,15,2.0,lb*1e3); brace=math.hypot(arm,hm)*m1; raf=3.1*m3
    pur=(m1p+2*m2)*sp; strut=3*span*3.0*.8; mesh=g_ref/1e3*L*sp; scr=1.05
    kg=dict(posts=post*scr,brace=brace*scr,rafter=raf*scr,purlins=pur*scr,struts=strut*scr,reflector=mesh)
    A=L*sp; kgm={k:v/A for k,v in kg.items()}
    r=dict(tilt=math.degrees(t),lower=clr,upper=ztop,row_step=pitchNS,row_depth=dep,lane=pitchNS-dep,qp=qp,wind_net=w1,wind_iced=w2,snow_flat=sk,snow_net=snow,design=w,push_module_kN=max(w1,w2)*L*L,purlin_middle_MPa=s_p,purlin_edge_MPa=s_e,post_pull_kN=ax,back_post_can_carry_kN=bk,back_post_smaller_C100_kN=bk_old,ground_grip_needed_kPa=ax/(2*(.12+.06)*2.0),post_snow_kN=ax_snow,kg_m2=kgm,steel=sum(kgm.values()),solid_wind=1.4*qp)
    return r
TB={la:table(la) for la in (45,35)}
for la in TB:
    for k,v in TB[la].items(): put(f'{la} N: {k}',v,'C, Eurocode formulas from memory (H); qb 0.40 kPa, snow 1.5 kPa for the Cluj area H, check with the national annex')
kg_net=g_net/1e3; kg_all={la:TB[la]['steel']+kg_net+.10 for la in TB}; put('weight of everything above and in the ground, kg for each m2 of net, 45 N / 35 N',[kg_all[45],kg_all[35]],'C')
# light and rain on the ground
def light(la,sunel,az=0.):
    t=math.radians(GEO[la]['tilt']); T=TB[la]; e=math.radians(sunel); a=math.radians(az)
    # shadow of a row in the north-south direction on the ground, sun in the south at az
    cot=math.cos(e)*math.cos(a)/math.sin(e); s=abs(L*math.cos(t)+L*math.sin(t)*cot)/T['row_step']; cosi=abs(math.cos(e)*math.cos(a)*math.sin(t)+math.sin(e)*math.cos(t)); 
    thru=1-min(.95,s_all*(1+.15*(1/max(cosi,.2)-1))); return 1-min(s,1)*(1-thru) if s<=1 else thru**s
put('light under the net at 45 N, sun in the south, 65 / 45 / 21 deg high (June, March, December noon)',[100*light(45,x) for x in (65.,45.,21.6)],'C, PET parts counted as dark','%')
put('rain that falls straight past the net without touching it',100*(1-TB[45]['row_depth']/TB[45]['row_step']*s_all),'C','%')
# ------------------------------------------------------------------ 3 block and grid
H('3. block'); nm,nr=96,60
Q=[(21.2,4),(20.8,4),(20.1,4),(18.9,4),(17.2,4),(1.3,4)]; q=[(a/21.328,b/24) for a,b in Q]; YR=.768952/sum(a*b for a,b in q)
CH=dict(air=.98,alleys=.97,dirt_and_wet=.97,dead_cells=.99,dc_wires=.98,inverter=.97,transformers=.985,cables=.99); chain=math.prod(CH.values()); put('chain without antenna and diode',CH|{'all':chain},'C and G')
v=float(eta(pin(3.9),q='V')); i=float(eta(pin(3.9),q='mA')); put('middle, one module: volt, ampere, watt; open circuit volt at most (breakdown 7 V / 2 holds it)',[21*v,21*i/1e3,L*L*3.9*net_eff(3.9),21*3.5],'C')
put('string of 16 modules: volt at work in the middle, at 1, 0.3 and 0.1 W/m2, open at most',[16*21*v]+[16*21*float(eta(pin(x),q='V')) for x in (1.,.3,.1)]+[16*21*3.5],'C','V')
def block(S,la=45):
    A=nm*nr*L*L; dc=A*S*float(net_eff(S))*.97*.97*.99; V=16*21*float(eta(pin(S),q='V')); I=dc/nr/V
    rho=2.9e-8; Lr=nm*L/2; r1=2*I/2*rho*Lr/6e-6*(I/2)/3*2     # row bus aluminium 6 mm2, fed evenly, both halves
    It=dc/V/2; Lt=nr*TB[la]['row_step']/2; r2=2*2*It**2*rho*Lt/3/70e-6
    return dict(beam=S,net_m2=A,rf_kW=A*S/1e3,dc_kW=dc/1e3,volt=V,row_A=I,row_loss_pct=100*r1/(dc/nr),trunk_loss_pct=100*r2/dc)
BL=[block(s) for s in (3.5,1.,.3,.1)]; put('blocks',BL,'C'); put('block size east-west, north-south (45 N) m',[nm*L,nr*TB[45]['row_step']],'C')
# ------------------------------------------------------------------ 4 whole field
H('4. field')
def field(la,z,n=401,zy=None):
    """square cut of the beam, z = share of the full width between the first dark lines"""
    g=GEO[la]; x=(np.arange(n)+.5)/n*z; X,Y=np.meshgrid(x,x); S=g['mid']*(np.sinc(X)*np.sinc(Y))**2; ant=(g['width']*z)**2; dA=ant/S.size
    best=(S*net_eff(S)).sum()*dA*chain/1e6; mean=sum(b*(S*a*net_eff(S*a)).sum()*dA for a,b in q)*chain/1e6*YR*(1. if z==1 else .7488/.7693);   # small cut: beam gets wider when the plate looks slantwise (power.json)
    return dict(rf_on_net=S.sum()*dA/1e6,best=best,mean=mean,ant=ant,land=ant/math.sin(math.radians(g['el'])),edge=float(g['mid']*np.sinc(z)**2))
EUR=dict(steel_kg=1.6,net=3.0,diodes=48.2*.04,plugs_wires=1.5,power_electronics=.6,work=6.0,roads_fence_drains=1.0)
def cost(la,A,land,fixed=9.5e6,mult=1.):
    m2=TB[la]['steel']*EUR['steel_kg']+sum(v for k,v in EUR.items() if k!='steel_kg'); return dict(m2=m2*mult,parts=m2*A*mult,land=land*1.0,fixed=fixed,total=(m2*A*mult+fixed)*1.12+land*1.0)
put('price of 1 m2 of net, euro, parts (big field)',{**{k:round(v,2) for k,v in EUR.items()},'steel_45N':TB[45]['steel']*1.6,'sum_45N':cost(45,1,1)['m2'],'sum_35N':cost(35,1,1)['m2']},'G, all prices ours; steel weight C')
FL={}; PR=80.; MEAS=.42/(CAP['caught']*CAP['feed']*float(eta(pin(3.))))   # Hyogo 2015: 42% whole receiver, measured
DSHOP=3.862
put('fixed parts, MEUR',{'guide station':1.5,'control building, fences gates, software':1.5,'110 kV station':3.5,'line to the grid and permits':3.0},'G')
for la in (45,35):
    for nmz,z in (('full',1.),('half',.5),('quarter',.25)):
        f=field(la,z); c=cost(la,f['ant'],f['land']); mwh=f['mean']*8766; inc=mwh*PR; om=.015*c['total']; net=inc-om
        FL[f'{la}N {nmz}']=dict(width_km=GEO[la]['width']*z/1e3,length_km=GEO[la]['length']*z/1e3,land_km2=f['land']/1e6,net_km2=f['ant']/1e6,edge_W_m2=f['edge'],rf_MW=f['rf_on_net'],best_MW=f['best'],mean_MW=f['mean'],GWh_year=mwh/1e3,modules=f['ant']/L**2,dipoles_1e9=f['ant']/pitch**2/1e9,diodes_1e6=f['ant']/Ac/1e6,blocks=f['ant']/(nm*nr*L*L),tonnes=f['ant']*kg_all[la]/1e3,price_MEUR=c['total']/1e6,income_MEUR=inc/1e6,upkeep_MEUR=om/1e6,years_income_only=c['total']/inc,years_with_upkeep=(c['total']/net if net>0 else 'never'),eur_per_mean_W=c['total']/f['mean']/1e6,
            mean_MW_if_42pct=f['rf_on_net']*.42*chain*f['mean']/f['best'],diodes_at_shop_price_MEUR=f['ant']/Ac*DSHOP/1e6)
        put(f'field {la} N {nmz}',FL[f'{la}N {nmz}'],'C, prices G')
put('DESIGN.md says best / mean MW at the socket for the full field; this sum gives (35 N)',[21.3,16.4,FL['35N full']['best_MW'],FL['35N full']['mean_MW']],'P / C')
f=field(35,1.); put('same power if diodes had the 78% x 90% of NASA 2024 at every strength',f['rf_on_net']*.98*.78*.9,'D nasa2024','MW')
# small fields in the middle
TS={}
for nmz,(mm,rr,mult,fix) in {'1 module':(1,1,40,0),'row of 12 modules':(12,1,20,1e4),'100 x 100 m':(32,20,5,2.5e5)}.items():
    A=mm*rr*L*L; g=GEO[45]; T=TB[45]; d={}
    for tag,S in (('3x3 relay',g['mid']),('one 205 m panel',g['mid']/81)):
        d[tag]=dict(beam=S,best_W=A*S*float(net_eff(S))*chain/.97,mean_W=sum(b*A*S*a*float(net_eff(S*a)) for a,b in q)*chain/.97*YR)
    c=((cost(45,A,1,0,mult)['m2'])*A+A/Ac*DSHOP+fix)*1.12;
    S1=GEO[45]['mid']/81; big=10*np.log10(S1*(.288**2)*CAP['caught']*.88*1e3); d['one panel, net with 64 dipoles to a diode']=dict(best_W=A*S1*CAP['caught']*.88*float(eta(big))*chain/.97,diodes=A/.288**2)
    TS[nmz]=dict(size_m=[mm*L,rr*T['row_step'] if rr>1 else T['row_depth']],net_m2=A,diodes=A/Ac,dipoles=A/pitch**2,kg=A*kg_all[45],price_EUR=c,price_of_diodes_EUR=A/Ac*DSHOP,**d); put(f'test {nmz}',TS[nmz],'C, price G')
put('sender for a ground test of one module at 1 / 4 W/m2: microwave W that must land on it',[L*L,4*L*L],'C','W')
# best net alone: where would it equal solar cells
H('8. solar panels on the same land'); BAT=150*.88*1.2; PV=dict(eur_W=823*.88/1000,yield_=1200.,mw_ha=1.0,module=.22)
pvm=PV['eur_W']/(PV['yield_']/8766); put('solar plant Europe, euro for each W / for each W of year mean',[PV['eur_W'],pvm],'D irena2025 (823 USD/kW), 0.88 euro a dollar G, 1,200 kWh each kW a year G')
mfac=sum(a*b for a,b in q)*YR
for S in (3.7,8,10,15,27): 
    c=cost(45,1,1)['m2']*1.12; put(f'net alone at {S} W/m2 in the best hour: euro for each W of year mean',c/(S*float(net_eff(S))*chain*mfac),'C, prices G')
put('solar plus battery for 14 hours of its mean power, euro for each W of year mean',pvm+14*BAT/1000,'C from D and G')
CMP={}
for k in ('45N full','45N half','35N full','35N half'):
    x=FL[k]; mwp=x['land_km2']*100*PV['mw_ha']; CMP[k]=dict(solar_MWp=mwp,solar_mean_MW=mwp*PV['yield_']/8766,times=mwp*PV['yield_']/8766/x['mean_MW'],solar_price_MEUR=mwp*PV['eur_W'],same_energy_land_ha=x['mean_MW']*8766/PV['yield_'],same_energy_price_MEUR=x['mean_MW']*8766/PV['yield_']*PV['eur_W'],solar_under_the_net_mean_MW=mwp*PV['yield_']/8766*.70)
    put(f'solar on the land of {k}',CMP[k],'C')
# ------------------------------------------------------------------ 6 safety
H('6. limits'); S=GEO[35]['mid']; E=math.sqrt(376.73*S)
put('middle W/m2, volt/m; mean if the load is off and all is thrown back; highest spots in front of the net then',[S,E,2*S,4*S],'C','W/m2, V/m, W/m2, W/m2')
put('under the net, middle',S*leak(.004,.0004)*1.0,'C','W/m2'); put('strongest side beam outside the fence',.0472*S,'P power.json','W/m2'); put('  volt/m there',math.sqrt(376.73*.0472*S),'C','V/m')
put('limits: public whole body 30 min, public on one spot 6 min (2 to 6 GHz), workers whole body, workers spot',[10,40,50,200],'D icnirp','W/m2')
put('planes: big planes are tested for a mean of V/m at 4 to 6 GHz (environment II / I) against ours',[160,200,E],'D planes / C','V/m')
put('lightning strikes in a year at 45 N, 2.5 each km2, full / half field',[2.5*FL['45N full']['land_km2'],2.5*FL['45N half']['land_km2']],'C, 2.5 G'); put('fence 45 N, 50 m outside, full / half',[2*(FL[k]['width_km']+FL[k]['length_km']+.2) for k in ('45N full','45N half')],'C','km')
# ------------------------------------------------------------------ 7 battery
H('7. battery'); gap=3.667/2; bat={}
for k in ('45N full','45N half','35N full','35N half'):
    m=FL[k]['mean_MW']; b=FL[k]['best_MW']; need=m*gap/.93/.90; sh=b*.9*1.2/.93/.90
    bat[k]=dict(turn_out_MWh=m*gap,shadow_out_MWh=b*.9*1.2,installed_MWh=max(need,sh),price_MEUR=max(need,sh)*1e3*BAT/1e6); put(f'battery {k}',bat[k],'C; Europe 150 USD/kWh (D battery: double of China 75), 0.88 euro a dollar and 20% for building G')
put('time from "stop" to the end of the beam on the ground',2*GEO[45]['R']*1e3/299792458,'C','s')
OUT['guide station']={'value':dict(dish_mm=3700,mast_mm=6000,spare_dishes=1,distance_between_mm=30000,hut_mm=[6058,2438,2896],price_EUR=1.5e6),'label':'G, dish class sold today for satellite ground stations'}
OUT['control']={'value':dict(building_mm=[30000,12000,4500],battery_box_mm=[6058,2438,2896],battery_box_MWh=5,transformer='20/110 kV, 20 MVA, two of them',people_at_work=3),'label':'G; battery box class 5 MWh H'}
OUT['built rectennas']={'columns':['place, year','size','distance','result','label'],'value':[['Goldstone, California, 1975','24 m2 (NASA; a later review also says 26.8)','1.54 km','30.4 kW direct current, over 80%, 2.388 GHz, up to 1,700 W/m2','D goldstone, rodenbeck'],
['Maui to Hawaii, 2008','not on the page','up to 148 km','link shown; under 0.001% of the beam caught','D hawaii, rodenbeck'],['Kobe, Japan, 1994','3.2 x 3.54 m, 2,304 antennas','42 m','2.45 GHz, 74% of the beam caught','D rodenbeck'],['Kobe airship, 1995','about 3 x 3 m, 1,200 antennas','50 m','2.8 kW, 81% per part, 2.45 GHz','D rodenbeck'],
['Hyogo, Japan, March 2015','2.6 x 2.3 m, 36 modules','55 m','about 335 W, 5.8 GHz, 59% rectifier, 42% whole receiver','D rodenbeck'],['Kobe pier, Mitsubishi Heavy, 2015','8 x 8 m','500 m','lit a sign, 2.45 GHz','D rodenbeck'],['NRL SCOPE-M, Maryland, 2022','tens of thousands of antennas','1 km','1.6 kW, 10 GHz','D nrl'],
['Korea, 2021 (arXiv 2110.02509)','4 x 4 antennas','25 m','3.7 mW, 5.8 GHz','D skku'],['Boulder, 2020','6 x 6 cm, 16 antennas','laboratory','near 20% at 1 W/m2, 10 GHz','D boulder2020']]}
lbk=int(round((2.0+L*math.sin(math.radians(GEO[45]['tilt']))*.95+2.0)*1e3))
OUT['parts of one bay, 2 modules, 45 N']={'columns':['part','size mm','number','state'],'label':'C sizes, state from memory (H) unless sources says more','value':[
['front post, lipped C, steel S350, zinc magnesium','100 x 50 x 15 x 2.0, 4,000 long, 2,000 in the ground',1,'sold today'],['back post, lipped C','120 x 60 x 20 x 2.0, %d long, 2,000 in the ground'%lbk,1,'sold today'],
['brace, lipped C','100 x 50 x 15 x 1.5, about 3,600 long',1,'sold today'],['rafter, lipped C','100 x 50 x 15 x 2.0, 3,100 long',1,'sold today'],['middle purlin','120 x 50 x 15 x 1.5, 6,048 long',1,'sold today'],['edge purlin','100 x 50 x 15 x 1.0, 6,048 long',2,'sold today'],
['cross strut','3,000 long, 0.8 kg/m',6,'sold today'],['reflector mat, welded wire, zinc','3,024 x 3,024, wire 0.4 each 4.0, stiffer wire 1.0 each 50',2,'sold in this class, size to order'],['antenna net, aluminium 0.009 on PET 0.125, strips 4 and 5 wide','3,024 x 3,024, 13 in front of the mat',2,'method sold for radio labels, this net must be invented'],
['diode, class MA4E1317, gallium arsenide, 7 V',  'chip under 1 x 1',882,'sold today, 3.86 euro each at 1,000 pieces']]}
OUT['drawing sheets']={'columns':['sheet','content','true size mm'],'label':'C','value':[['G1','field from above, half and full, 45 N','3,187,000 x 5,157,000; 6,375,000 x 10,310,000'],['G2','one block','290,300 x 293,600; station box 6,058 x 2,438'],['G3','rows from the side','row step 4,893; lane 3,024; lower edge 2,000; upper edge 4,377; tilt 51.8 degrees'],
['G4','one bay of 2 modules','6,048 x 3,024'],['G5','one cell','144 x 144, 16 dipoles, step 36, one diode'],['G6','cut through net and mat','13 gap, film 0.125, wire 0.4 each 4.0'],['G7','posts and ground','posts 2,000 deep'],['G8','electric path','cell 2.8 V, module 59 V, string 940 V, 20 kV, 110 kV'],['G9','guide station','dish 3,700, mast 6,000, hut 6,058 x 2,438 x 2,896'],['G10','control building','30,000 x 12,000 x 4,500; battery boxes 6,058 x 2,438 x 2,896'],['G11','test field','96,770 x 97,860']]}
OUT['sources']=SRC; json.dump(OUT,open(HERE+'/ground.json','w'),indent=1)
