"""Assembly and orbit of the relay station, 3 x 3 panels of 13.7 t (DESIGN.md, 23 Dec 2026). Run: python3 assembly.py (about 2 minutes, needs gcc).
Prints the numbers, writes assembly.json. Labels: documented (link) / project (file) / calculated / guess / memory (known, page not opened). Models: assembly_work/dock3.c, orbit.c, turn3.py, field3.py.
The first version (panels of 11 t, 5 x 5) is kept in assembly_work/old_11t_5x5.py."""
import os,sys,json,math,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); W=H+'/assembly_work/'; sys.path.insert(0,W)
for a in (['-o',W+'dock3',W+'dock3.c','-lm'],['-shared','-fPIC','-o',W+'orbit.so',W+'orbit.c','-lm']): subprocess.run(['gcc','-O3','-march=native','-ffast-math','-w']+a,check=True)
import orb,turn3,field3
J={}; g0=9.80665; GM=3.986004418e14; AG=42164170.; w0=7.2921e-5; ve=2500*g0; YR=3.15576e7; S=205.; A=S*S; m=13700.; N=3; M=N*N*m; AM=A/m
def num(v):
    if isinstance(v,(bool,str,int)) or v is None: return v
    if isinstance(v,(float,np.floating,np.integer)): return float(f'{float(v):.4g}')
    if isinstance(v,dict): return {k:num(x) for k,x in v.items()}
    return [num(x) for x in v]
def put(sec,k,v,label='calculated'): v=num(v); J.setdefault(sec,{})[k]=dict(value=v,source=label); print(f'  {k}: {v}   [{label[:110]}]')
def head(t): print('\n== '+t)
argon=lambda dv,mm=m: mm*(1-math.exp(-dv/ve))
# ---------------------------------------------------------------- 1 trip and weight
head('1 getting there'); BO='documented https://www.blueorigin.com/news/new-glenn-upgraded-engines-subcooled-components-drive-enhanced-performance'
put('trip','New Glenn 9x4 straight to 36,000 km, t (more than; planned, no date)',14.,BO); put('trip','New Glenn 9x4 nose cone, m',8.7,BO)
put('trip','Falcon Heavy to the transfer orbit, t',26.7,'documented https://www.airandspaceforces.com/weapons/falcon-heavy/'); put('trip','Falcon Heavy straight up, t: from 14.9 t to escape / from 26.7 t to the transfer orbit',[9.72,(26.7+4.5)/math.exp(1800/(348*g0))-4.5],'calculated, empty stage 4.5 t is a guess; first number structure.py')
put('trip','heaviest satellite Falcon Heavy brought straight up so far, t','about 6 (ViaSat-3 F3, April 2026)','documented, title only https://spaceflightnow.com/2026/04/29/spacex-launches-6-ton-viasat-3-f3-satellite-on-falcon-heavy-r')
b=1.1; f_=26.7*(1-1/math.exp(1800/(320*g0))); put('trip','Falcon Heavy and a chemical stage: what arrives, t',26.7-f_-.1*f_,'calculated: 1,800 m/s, 320 s, stage weighs 10% of its fuel (guess)')
for P,mt in ((60,3.5),(100,4.5),(200,6.5)):
    F=2*.5*P*1e3/ve; dv=2500.; dry=(m/1e3+mt)*1e3; ar=dry*(math.exp(dv/ve)-1); put('trip',f'electric tug of {P} kW, {mt} t: push N, argon t, start weight t, days from the transfer orbit',[F,ar/1e3,(dry+ar)/1e3,ve*ar/F/86400/.92],'calculated; tug weight, 2.5 km/s, half of the power into push are guesses')
put('trip','Eutelsat 172B, 3.55 t, climb with electric engines, months',4,'documented https://www.airbus.com/en/newsroom/press-releases/2017-10-airbus-built-full-electric-eutelsat-172b-satellite-reaches')
MRV='documented https://www.darpa.mil/news/2026/robotic-servicing-of-geosynchronous-satellites-lifts-off'; put('trip','Mission Robotic Vehicle, climb with electric engines, months','about 12, started 21 July 2026',MRV)
sheet=.2*A; frame=2037; eng=1600; put('trip','panel: sheet, frame, engines and argon and computers, reserve 15%, sum, kg',[sheet,frame,eng,.15*(sheet+frame+eng),1.15*(sheet+frame+eng)],'project structure.json, power.json')
# ---------------------------------------------------------------- 2 docking
head('2 two soft sheets touch (3D, 2 x 289 points; neighbour held still unless noted)')
put('dock','boom gives way when pushed along: new / shell 30% flatter after storage, N; it already carries N',[103,47,43],'project structure.md (2.4 times and 1.1 times 43 N)'); put('dock','boom root may bend, N m',1138,'project structure.json')
soft='k=0 c=400 stop=9 '
C=[(f'corner heads touch in the plane at {v} mm/s, coil of 100 mm',f'v={v/1e3} T=1500') for v in (2,5,7,8,10,20,50)]+[(f'touch from above at {v} mm/s',f'v={v/1e3} dir=0 T=1500') for v in (2,5,10,50,100)]
C+=[(f'rope with winch that slips at {c} N stops {v} mm/s',f'v={v/1e3} {soft}cap={c} T=2500') for c in (2,5) for v in (20,50)]
C+=[(f'both corners {d} m wrong along the edge, one each way, pulled shut',f'v=.002 dy1={d} dy2={-d} T=1500') for d in (.1,.15,.2,.3,.55,-.1,-.15,-.2)]
C+=[('0.55 m wrong along the edge, rope of 5 N, ring stays open','v=.002 dy1=.55 dy2=-.55 k=20 stop=9 cap=5 T=1500'),('one corner 1.1 m further away','v=.002 dx1=1.1 T=1500'),('one corner 3 m too high','v=.002 dz1=3 T=1500'),('tips swing by 1 m before the touch, 5 mm/s','v=.005 sw=1 T=1500'),('only one corner catches, 5 mm/s','v=.005 one=1 T=600'),('only one corner catches, 2 mm/s','v=.002 one=1 T=600'),('sheet still rolled up, 5 mm/s','v=.005 roll=1 T=1500'),('booms half as stiff, 5 mm/s','v=.005 ei=.5 T=1500'),('first two panels, both free, 5 mm/s','v=.005 free=1 T=1500'),('after joining: engine of 0.2 N stuck on, up, 30 min','v=0 fz=.2 T=1800'),('check: nothing moves','v=0 T=600'),('check: 5 mm/s with half the time step','v=.005 T=1500 dt=.0015')]
def one(c): return c[0],[float(q) for q in subprocess.run([W+'dock3']+c[1].split(),capture_output=True,text=True).stdout.split('\n')[-2].split()]
with ThreadPoolExecutor(2) as ex: res=list(ex.map(one,C))
for nm,r in res:
    p,bm=r[3],r[2]; v='breaks' if p>103 or bm>1138 else 'springs at their stop' if r[4]>5 else 'only with a new boom' if p>47 else 'holds'
    put('dock',nm,dict(grab_N=r[0],coil_mm=r[1]*1e3,boom_bend_Nm=bm,boom_push_N=p,strip_pull_times_normal=r[4],middle_moves_up_m=r[7],loose_corner_moves_m=r[9],verdict=v))
put('dock','check: two coils by hand, 5 mm/s without damping, N each',.005*math.sqrt(20*m/2)); put('dock','check: rope of 2 N by hand, 50 mm/s, m',.5*m*.05**2/4)
put('dock','drift: sideways push at 205 m from the round path, N',3*w0**2*S*m); put('dock','drift: one sheet 10% heavier, N; m in 3 h',[.1*4.54e-6*1.1*AM*m,.05*4.54e-6*1.1*AM*(3*3600)**2])
aa=.1/m; put('dock','stop from 2 / 5 mm/s with 0.1 N sideways: seconds, m',[[v/aa,v*v/2/aa] for v in (.002,.005)],'calculated: engine of 0.2 N leaned 30 degrees off straight up')
put('dock','keep away: gas of 0.2 N electric engine / 22 N chemical engine pushes harder than ten Suns nearer than, m',[math.sqrt(q/(math.pi*10*4.54e-6)) for q in (.204,22)],'calculated, gas evenly in a cone of 45 degrees')
put('dock','electric engine at 10 m: film worn away, micrometres an hour',(.204/ve*1.602e-19/6.634e-26)/(math.pi*100)*.03e-9*3600*1e6,'guess: 0.03 mm3 for each coulomb')
put('dock','lone panel: quarter turn with two engines of 0.2 N, 2 m from the middle, h',math.sqrt(2*math.pi*m*S*S/12/.8)/3600)
put('dock','MEV stops before the touch, m',[80,15,3,1],'documented https://www.nasaspaceflight.com/2021/05/mev-success-ng-future-servicing/'); put('dock','ETS-VII 1998: docking by itself from 2 m; one later try flew off to 12 km before it worked','2.5 t to 0.41 t','documented https://eoportal.org/satellite-missions/ets-vii')
put('dock','AERCam Sprint, free flying camera ball: kg, mm, minutes in free flight',[16,360,30],'documented https://en.wikipedia.org/wiki/AERCam_Sprint')
st=[('A 50 km to 1 km, in steps, from the outer side',49000,300,4.),('B 1 km to 100 m',900,50,1.),('C 100 m to 10 m',90,10,1.),('D 10 m to 5 m, hold, measure tips, trim booms',5,5,4.),('E helper ball carries two ropes over',5,10,1.),('F both winches, 5 m to 1 m',4,5,0.),('G last metre',.5,2,0.),('H wait until the swing has died, hooks',0,0,2.),('I plugs, checks',0,0,12.)]; tot=0
for n,d,v,w in st: h=(d/v*1e3/3600 if v else 0)+w; tot+=h; put('dock','step '+n,dict(way_m=d,speed_mm_s=v,hours=h),'our plan; waits are guesses')
put('dock','all steps, h',tot)
# ---------------------------------------------------------------- 3 order
head('3 order of building')
for n in (1,2,3): sh,pk=field3.share(n); s3,p3=field3.share(3); sent=3.9/p3/1e6*(n*n/9); put('build',f'{n} x {n}',dict(panels=n*n,weight_t=n*n*m/1e3,sends_MW=sent,lands_on_same_field_MW=sent*sh,share_on_6200_m_field=sh,middle_W_m2=sent*1e6*pk),'calculated from 3.9 W/m2 of power.md; flat square plate, 5.8 GHz')
put('build','months: test panel alone 6, then one flight every 2 months',{'1 panel':0,'2 panels':6,'2 x 2':10,'3 x 3':20,'argon and spare parts':22,'spare panel':24},'guess')
# ---------------------------------------------------------------- 4 orbit
head('4 one year with Sun, Moon, uneven Earth, sunlight on the plate; nobody steers'); e0=.0105*AM; put('orbit','area for each kg, m2/kg; own oval',[AM,e0])
R={}
for nm,a in (('flat ring, starts round',(0,.01,0)),('flat ring, own oval',(e0,.01,0)),('CHOICE: leaned 3 deg, fewer shadows',(e0,3,180)),('leaned 3 deg, other way',(e0,3,0)),('leaned 7.3 deg, the lazy ring',(e0,7.3,0)),('leaned 7.3 deg, few shadows',(e0,7.3,180))):
    r=orb.report(*a,20,AM); R[nm]=r; put('orbit',nm,dict(oval=[r['e_min'],r['e_max']],east_west_deg=r['lon_day_swing'],height_km=[r['r_low'],r['r_high']],days_within_100km_of_the_others_ring=r['days_ring_100'],shadows=r['dark_days'],shadow_h=r['dark_h'],longest_min=r['dark_max_min'],to_hold_the_lean_m_s=r['NS_ms_y'],argon_for_that_kg_panel=argon(r['NS_ms_y']),drift_in_a_year_deg=r['lon_mean_end']))
c=R['CHOICE: leaned 3 deg, fewer shadows']; put('orbit','push of sunlight on the plate, N; speed a year, m/s',[c['srp_ms_y']/YR*M,c['srp_ms_y']])
put('orbit','3 x 3: argon a year to stay round against the light, t',argon(c['srp_ms_y'],M)/1e3,'calculated, upper value'); put('orbit','to get into the oval once, m/s, kg a panel',[e0*3074.7/2,argon(e0*3074.7/2)])
head('4b quarter turns')
for Hh in (1,2,3,4,6): p,ar,pk,off,hold,T=turn3.day(Hh); put('turn',f'two swings of 90 deg a day, {Hh} h each',dict(argon_t_a_year=ar,push_of_an_outer_panel_N=pk,turning_force_Nm=T,no_beam_h=off,power_against_instant_turn=p/.818),'calculated; gravity counted; no beam beyond 50 deg')
g=turn3.gravonly(50); put('turn','gravity alone, no argon: power against instant turn; hours without beam',[g[0]/.818,g[1]],'calculated; needs a very exact start, see "lost"')
put('turn','engines stop: hours until the field is out of reach (just after noon / 2 h later / in the middle of a turn)',[turn3.lost('free',0),turn3.lost('free',2),turn3.lost('turn',6)])
yr=dict(turns_and_rocking=turn3.day(2)[1]*1e3/9,lean=argon(c['NS_ms_y']),place_and_spare=argon(5)); sy=sum(yr.values()); once=argon(e0*1537)+argon(10); up=235+1300*AM; dv=math.sqrt(GM/AG)-math.sqrt(GM/(AG+up*1e3)); end=argon(dv)
put('argon','one panel, kg a year',yr); put('argon','sum a year for one panel / 3 x 3, kg',[sy,9*sy]); put('argon','once: into the oval and joining; at the end: graveyard, kg',[once,end])
for y in (3,5,10,15): put('argon',f'{y} years without refuelling: argon and its bottles (20% more), kg',1.2*(y*sy+once+end),'calculated; bottles are a guess')
kit=600.; ad=300.
for y in (3,5,10,15): w=(sheet+frame+kit+1.2*(y*sy+once+end))*1.15+ad; put('argon',f'argon for {y} years: weight on the rocket, kg (engines and computers 600, holder 300)',w,'calculated with 15% reserve; 600 and 300 are guesses')
put('argon','same, 3 years, lacquer 25 um (+22 g/m2) / sheet of 180 g/m2 with 10 years, kg',[(sheet+.022*A+frame+kit+1.2*(3*sy+once+end))*1.15+ad,(.18*A+frame+kit+1.2*(10*sy+once+end))*1.15+ad])
head('4c nobody steers any more')
def far(el,yrs,law): o,s=orb.run(el,yrs*365.25,dt=900,am=AM,law=law,every=4); q,ev,h,rr=orb.elem(o); l=np.convolve(orb.lon(o),np.ones(24)/24,'valid'); d=abs(l-l[0]); t=o[:,0]/86400; return (rr.min()-AG)/1e3,(rr.max()-AG)/1e3,np.degrees(np.arccos(h[:,2])).max(),np.ptp(l),[t[np.argmax(d>x)] for x in (.1,1,10)]
for nm,law in (('tumbling',3),('face to the Sun',0)): r=far(orb.start(e0,3,180,20),40,law); put('orbit',f'engines dead for 40 years, {nm}',dict(height_km=r[:2],lean_deg=r[2],wanders_deg=r[3],days_until_0p1_1_10_deg_away=r[4]),'calculated, place 20 deg east')
nob=1500; put('orbit','chance that a dead satellite hits the plate in 10 years if it never steps aside, %',100*nob/(2*math.pi*42164*300*11000)*(.615**2)*.5*.8*.15*YR*10,'guess of the traffic: 1,500 bodies, 0.8 km/s, plate in that layer 15% of the time')
# ---------------------------------------------------------------- 5 shadow
head('5 shadow of the Earth'); put('shadow','coldest, C; longest, min',[-188,72],'project power.md, structure.md'); put('shadow','shadows in 10 / 15 years, choice against flat ring',[[c['dark_days']*y,R['flat ring, own oval']['dark_days']*y] for y in (10,15)]); put('shadow','battery for one panel, 2 kW for 80 min, 150 Wh/kg, 60% used, kg',2000*80/60/150/.6,'guess of the 2 kW')
# ---------------------------------------------------------------- 6 stones
head('6 stones and spare parts')
def grun(mg): return ((2.2e3*mg**.306+15)**-4.38+1.3e-9*(mg+1e11*mg**2+1e27*mg**4)**-.36+1.3e-16*(mg+1e6*mg**2)**-.85)*YR
for d in (1e-3,1e-2): put('stones',f'stones of {d*1e3:g} mm or more on 3 x 3, both faces, a year',grun(2.5*math.pi/6*(d*100)**3)*9*A*2,'calculated, formula https://spenvis.oma.be/ecss/e_st_10_04c/ecss_10_02_04.htm')
put('stones','stones of 1 mm or more through one of the 36 booms, a year',grun(2.5*math.pi/6*.1**3)*36*2*145*.44)
for f in (.01,.03): put('stones',f'panels that fail in ten years if {f*100:g}% fail a year',9*(1-(1-f)**10),'guess of the rate')
put('stones','refuelling flight every 3 years, argon t',3*9*sy/1e3); put('stones','Orbital Express 2007: hydrazine moved in one test kg, and a battery put in by a robot arm',31.97*.4536,'documented https://boeing.mediaroom.com/2007-04-17-Boeing-Orbital-Express-Conducts-First-Autonomous-Spacecraft-to-Spacecraft-Fluid-and-Component-Transfer?asPDF=1')
put('stones','Shijian-21 and 25 at 36,000 km','seen merged as one point, 2 to 6 July 2025; fuel transfer not confirmed','documented https://www.scmp.com/news/china/science/article/3318050/chinas-shijian-satellite-pair-appears-dock-orbit-historic-refuelling-mission'); put('stones','Mission Robotic Vehicle: two arms of seven joints for satellites at 36,000 km','launched 21 July 2026, work starts in about a year',MRV)
put('stones','Canadarm2: m, kg, load kg',[17.6,1800,116000],'documented https://rdataspace.github.io/station_iss/tech/canadarm2-dextre.html'); put('stones','BlueBird 6 flat antenna, m2, unfolded February 2026',2400*.0929,'documented https://www.satellitetoday.com/connectivity/2026/02/11/ast-spacemobiles-bluebird-6-array-successfully-unfolds-in-leo/')
# ---------------------------------------------------------------- 7 end
head('7 the end'); IT='documented https://www.unoosa.org/documents/pdf/spacelaw/sd/R-REC-S1003-2-201012-IPDF-E.pdf'
put('end','rule: lift by 235 km + 1,000 x Cr x area / weight',up,IT+' ; Cr 1.3 is a guess'); put('end','speed m/s; argon kg a panel; 3 x 3 t',[dv,end,9*end/1e3]); put('end','same rule for a normal satellite of 0.02 m2/kg, km',235+1300*.02,IT)
for nm,law in (('tumbling',3),('face always to the Sun, worst',0)): put('end',f'after the lift, 100 years, {nm}: lowest km over the ring',far(orb.start(0,3,180,20,a=AG+up*1e3),100,law)[0])
o,s=orb.run(orb.start(0,3,180,20),365,am=AM,law=4); a=orb.elem(o)[0]; put('end','sailing up without argon: face to the Sun only while flying away from it, km higher in a year',(a[-24:].mean()-a[:24].mean())/1e3)
json.dump(J,open(H+'/assembly.json','w'),indent=1)
