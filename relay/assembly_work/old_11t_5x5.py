"""Assembly and orbit of the relay station. Run: python3 assembly.py  (about 3 minutes, needs gcc). Prints the numbers, writes assembly.json.
Labels: documented (link), calculated, guess, memory (known from memory, page not opened). SI units inside."""
import os,sys,json,math,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); W=H+'/assembly_work/'; sys.path.insert(0,W)
subprocess.run(['gcc','-O3','-march=native','-ffast-math','-o',W+'dock2',W+'dock.c','-lm'],check=True); subprocess.run(['gcc','-O3','-march=native','-shared','-fPIC','-o',W+'orbit.so',W+'orbit.c','-lm'],check=True)
import orb,turn,plate,extra
J={}; g0=9.80665; GM=3.986004418e14; AG=42164170.; w0=7.2921e-5; ve=2500*g0; YR=3.15576e7; S=205.; A=S*S; m=11000.
def put(sec,k,v,label='calculated'):
    v=round(v,6) if isinstance(v,float) and abs(v)<1 else (float(f'{v:.5g}') if isinstance(v,(float,np.floating)) else v); J.setdefault(sec,{})[k]=dict(value=v,source=label); print(f'  {k}: {v}   [{label}]' if len(str(v))<230 else f'  {k}: {str(v)[:230]}...')
def head(t): print('\n== '+t)
# ------------------------------------------------------------------ 1 way up
head('1 getting there'); BO='documented https://www.blueorigin.com/news/new-glenn-upgraded-engines-subcooled-components-drive-enhanced-performance'
put('trip','New Glenn 9x4 straight to 36,000 km, t (planned, no date)',14.,BO); put('trip','New Glenn 9x4 nose cone, m',8.7,BO)
put('trip','Falcon Heavy straight to 36,000 km: heaviest flown, t','about 6 (ViaSat-3 F3, April 2026)','documented, title of the report only https://spaceflightnow.com/2026/04/29/spacex-launches-6-ton-viasat-3-f3-satellite-on-falcon-heavy-r')
gto=26.7; sd=4.5; put('trip','Falcon Heavy, all parts thrown away, to the transfer orbit, t',gto,'memory'); put('trip','Falcon Heavy straight up, ceiling by the rocket equation, t (no reserve)',(gto+sd)/math.exp(1800/(348*g0))-sd,'calculated from two remembered numbers: 26.7 t and an empty stage of 4.5 t')
put('trip','heaviest panel for one New Glenn 9x4, with 0.5 t of adapter, g/m2',13500/A*1e3); put('trip','package across, m (book) / free width in the Falcon nose cone, m',[5.84,4.6],'project file book/design.json')
for nm,P,mt in (('tug 60 kW',60,3.5),('tug 100 kW',100,4.5),('tug 200 kW',200,6.5)):
    F=2*.5*P*1e3/ve; dv=2500.; dry=(11+mt)*1e3; ar=dry*(math.exp(dv/ve)-1); put('trip',f'{nm}, weight {mt} t: push N, argon t, days from transfer orbit',[round(F,2),round(ar/1e3,2),round(ve*ar/F/86400/.92)],'calculated; tug weight, 2.5 km/s and 50% engine are guesses')
AB='documented https://www.airbus.com/en/newsroom/press-releases/2017-10-airbus-built-full-electric-eutelsat-172b-satellite-reaches'; put('trip','Eutelsat 172B, 3.55 t, climb with electric engines, months',4,AB)
put('trip','loss of solar cells on such a climb, up to 200 days: quiet % / after a storm %',['1 to 3','up to 8'],'documented https://phys.org/news/2019-07-space-weather-years-satellites-electric.html')
# ------------------------------------------------------------------ 2 docking
head('2 two soft sheets touch (3D points and springs, 2 x 322 points)')
Mlim=.3*90e9*.0005/.195*math.pi*.195**2*.0005; put('dock','boom folds at its root above, N m',Mlim); put('dock','boom gives way when pushed along above, N',119.5,'project file book/design.json'); put('dock','film pulled before the touch, N/m; pull of each corner rope, N',[3.1,36.1])
Et=68e3; G=2*.07/25e-6; put('dock','film of 17 um with a slit of 1 m tears further above, N/m',math.sqrt(4e9*G/(math.pi*.5))*17e-6,'calculated from the tear force of Kapton, 0.07 N at 25 um (memory, maker\'s sheet not opened)')
cases=[]
for v in (.002,.005,.01,.02,.05,.1,.2):
    cases+=[(f'from above, soft grab, {v*1e3:g} mm/s',f'{v} 0 0 0 0 0 0 0 20 100 0 20000 400 .004 1 0 1 0 0'),(f'in the plane, hard grab, {v*1e3:g} mm/s',f'{v} 1 0 0 0 0 0 0 2e5 400 0 20000 200 .002 1 0 1 0 0')]
for d in (.1,.3,1.,3.): cases.append((f'tips {d:g} m too far apart, pulled shut in 300 s',f'.002 0 0 {d/2} 0 0 {-d/2} 0 2e5 400 0 20000 400 .002 1 0 1 0 300'))
for d in (.3,1.,3.): cases.append((f'one tip {d:g} m too high, pulled shut in 300 s',f'.002 0 0 0 {d} 0 0 0 2e5 400 0 20000 400 .002 1 0 1 0 300'))
cases+=[(f'tips swing by {d:g} m before the touch, soft grab, 5 mm/s',f'.005 0 0 0 0 0 0 0 20 100 0 20000 400 .004 1 {d} 1 0 0') for d in (.1,.3,1.)]
cases+=[(f'in the plane, soft grab, {v*1e3:g} mm/s',f'{v} 1 0 0 0 0 0 0 20 100 0 20000 400 .004 1 0 1 0 0') for v in (.01,.02,.05,.1)]
cases+=[('film still rolled up, soft grab from above, 10 mm/s','.01 0 0 0 0 0 0 0 20 100 0 20000 400 .004 0 0 1 0 0'),('stiffer film (68 kN/m), hard grab in the plane, 50 mm/s','.05 1 0 0 0 0 0 0 2e5 400 0 68000 200 .002 1 0 1 0 0')]
def one(c): return c[0],[float(q) for q in subprocess.run([W+'dock2']+c[1].split(),capture_output=True,text=True).stdout.split('\n')[-2].split()]
with ThreadPoolExecutor(2) as ex: res=list(ex.map(one,cases))
print('  other side is held still (the heavy plate, careful side). columns: grab N, boom bending N m, boom push N, film pull N/m, tip swing m, verdict')
for nm,r in res:
    F,Mb,N,T,d=max(r[0],r[1]),r[3],r[4],r[5],r[7]; ver='breaks' if (N>119 or Mb>Mlim or T>64) else ('too close to the limit' if (N>80 or T>10) else ('holds, but swings far if no engine stops it' if d>4 else 'holds')); put('dock',nm,dict(grab_N=F,boom_bend_Nm=Mb,boom_push_N=N,film_N_per_m=T,tip_swing_m=d,verdict=ver))
kt=3*1.018e6/145**3; put('dock','a boom tip gives by 1 m for, N',kt); put('dock','real boom, hard knock along it: N for each mm/s (the model boom is 16 times softer along its length)',math.sqrt(62.8e6*1.175)/1e3); put('dock','a tip that slides over the neighbour film at 10 mm/s pushes after 1,000 s with, N',kt*10)
put('dock','drift apart from the round path: sideways push at 205 m, N on 11 t',3*w0**2*S*m); put('dock','drift by light, if one sheet is 10% heavier: m in 3 h without engines',.5*.1*4.54e-6*1.1*A/m*(3*3600)**2)
r22=math.sqrt(22/(math.pi*10*4.54e-6)); put('dock','chemical engine of 22 N: its gas pushes a sheet harder than ten Suns nearer than, m',r22,'calculated, gas spread over a cone of 45 degrees')
put('dock','electric engine 0.2 N: the same, m',math.sqrt(.204/(math.pi*10*4.54e-6))); I=.204/ve*1.602e-19/6.634e-26; put('dock','electric engine at 10 m: film worn away, micrometres an hour',I/(math.pi*100)*.03e-9*3600*1e6,'guess: 0.03 mm3 for each coulomb')
CA='documented https://rdataspace.github.io/station_iss/tech/canadarm2-dextre.html'; put('dock','Canadarm2: length m, weight kg, load kg, speed with load mm/s',[17.6,1800,116000,'12 to 20'],CA)
ME='documented https://www.nasaspaceflight.com/2021/05/mev-success-ng-future-servicing/'; put('dock','MEV-1 and MEV-2 stops before the touch, m',[80,15,3,1],ME); put('dock','ETS-VII: first docking of a craft without crew by itself from 2 m, chaser 2.5 t, target 0.41 t, 7 July 1998','one later try flew off to 12 km before it worked','documented https://eoportal.org/satellite-missions/ets-vii')
st=[('5 km to 300 m',4700,100,.0),('300 m to 100 m, above the empty place',200,20,1.),('100 m to 10 m',90,10,2.),('10 m to 1 m, on two guide lines',9,5,2.),('1 m to touch',1,2,0.),('wait until the swing has died',0,0,3.),('pull shut, four locks',.3,1,1.),('cables, checks',0,0,24.)]; tot=0
for n,d,v,w in st: h=(d/v*1e3/3600 if v else 0)+w; tot+=h; put('dock','step '+n,dict(way_m=d,speed_mm_s=v,hours=round(h,1)),'our plan; waits are guesses')
put('dock','all steps together, h',tot)
# ------------------------------------------------------------------ 3 order of building
head('3 order of building')
for N in (1,2,3,4,5):
    w=N*S; put('build',f'{N} x {N}',dict(width_m=w,panels=N*N,new_panels=N*N-(N-1)**2,weight_t=11*N*N,middle_of_beam_W_m2=round(35*(w/980)**4,2),ground_field_km=round(3.9*980/w,1),slowest_swing_min=round(1e3/plate.modes(N)[3]/60,1),months_at_one_flight_a_month=[N*N,'plus 6 for the test panel']), 'scaled from research/solve2/power.json (980 m, sunlight only: 35 W/m2, field 3.9 km); swings calculated; one flight a month is a guess')
put('build','5 x 5 with the middle panel taken out, slowest swing min',1e3/plate.modes(5,missing=((2,2),))[3]/60)
# ------------------------------------------------------------------ 4 orbit
head('4 orbit, one year with Sun, Moon, uneven Earth and sunlight on a two-faced plate')
keep=('e_min','e_max','NS_ms_y','pole_drift_deg_y','lon_day_swing','r_low','r_high','days_ring_100','ring_min_km','dark_h','dark_days','dark_max_min','srp_ms_y')
def o(nm,*a,**k): r=orb.report(*a,**k); put('orbit',nm,{q:(round(float(r[q]),4) if not isinstance(r[q],int) else r[q]) for q in keep}); return r
o('flat ring, starts round, nobody steers',0,.01,0,20,3.82); fl=o('flat ring, own oval',.04,.01,0,20,3.82); be=o('CHOICE ring leaned 7.3 deg the natural way, own oval',.04,7.3,0,20,3.82)
for Om in (0,90,180,270): o(f'ring leaned 20 deg, crossing point at {Om} deg',.04,20,Om,20,3.82)
for am in (2.,1.,.5): o(f'choice, but a panel of {A/am/A*1:.2g} kg/m2 (own oval)',.0105*am,7.3,0,20,am)
M25=25*m; hold=be['srp_ms_y']/.9+56; put('orbit','5 x 5: argon a year to hold it like a normal satellite, t',M25*(1-math.exp(-hold/ve))/1e3); put('orbit','5 x 5: argon a year in its own oval, 25 m/s for all corrections, t',M25*(1-math.exp(-25/ve))/1e3,'calculated; 25 m/s: 11 for the lean, 2 for east-west, rest reserve (guess)')
put('orbit','push of sunlight on 5 x 5, N, and area for each kg, m2/kg',[be['srp_ms_y']/YR*M25,A/m])
o_,s_=orb.run(orb.start(0,.01,0,20,a=orb.tune(.04,.01,0,20,3.82)),30,am=3.82,law=1,every=12); L=orb.lon(o_); A_,ev,h_,rr=orb.elem(o_); e_=np.linalg.norm(ev,axis=1); t=o_[:,0]/86400; put('orbit','engines stop on a round path: days until the daily swing is wider than 0.1 deg / 1 deg',[float(t[np.argmax(2*e_>math.radians(q))]) for q in (.1,1.)])
o_,s_=orb.run(orb.start(.04,7.3,0,20),40*365.25,dt=600,am=3.82,law=3,every=6); A_,ev,h_,rr=orb.elem(o_); L=orb.lon(o_); t=o_[:,0]/86400; put('orbit','engines stop in its own oval, 40 years, tumbling: lowest km under the ring, east-west wander deg, greatest lean deg',[float((rr.min()-AG)/1e3),float(np.ptp(L)),float(np.degrees(np.arccos(h_[:,2])).max())]); put('orbit','  days until it is 10 deg from its place',float(t[np.argmax(abs(L-L[0])>10)]),'calculated for a place at 20 deg east')
nobj=1500; dens=nobj/(2*math.pi*42164*300*11000); put('orbit','chance that a dead satellite hits a 5 x 5 plate in 10 years without stepping aside, %',100*dens*1.05*.5*.8*.15*YR*10,'our guess of the traffic: 1,500 bodies, 300 km thick, 11,000 km high, 0.8 km/s, plate in that layer 15% of the time')
head('4b turning')
I5=M25*1025**2/12; T1=w0**2*I5; F1=2*T1/820; put('turn','5 x 5: one unit of turning force (w0^2 I), N m; pushes at 410 m, N in all',[T1,2*F1/2])
for r in turn.curve():
    if r[0] in (.3,.05,.03,.01,.002): put('turn',f'power {r[1]*100:.1f}% of a plate that could look both ways',dict(greatest_lean_deg=round(r[4],1),argon_t_a_year=round(r[2]*F1*YR/ve/1e3,2),largest_push_N=round(r[3]*F1,1)),'calculated; best turning plan, gravity counted')
put('turn','plate that always looks at the Sun, %',100*float(turn.meas(np.zeros(turn.K))[0])); put('turn','perfect plate that jumps by 90 deg in no time, %',81.8)
for h in (2,4,6): a=4*(math.pi/2)/(h*3600)**2; f=plate.flip(5,a); put('turn',f'full quarter turn in {h} h, twice a day, no help from gravity',dict(turning_force_Nm=round(f['torque']),push_N=round(f['torque']/410,2),argon_t_a_year=round(f['torque']/410*h*3600*730.5/ve/1e3,2),edge_bends_m=round(f['edge_bend_m'],2),boom_bend_Nm=round(f['boom_moment_Nm'],1)))
q=[extra.swing(200,ctrl=True),extra.swing(200,ctrl=True,torque=.0044*100)]; put('turn','gravity swing in the oval, held by engines (simple rule, 200 days): power %, argon t a year',[round(q[0][0]*100,1),round(q[0][2]*F1*YR/ve/1e3,2)]); put('turn','  the same when the light pushes 1% (10 m) beside the middle of weight',[round(q[1][0]*100,1),round(q[1][2]*F1*YR/ve/1e3,2)]); put('turn','  not held at all, lost after about, days','some days: the swing grows')
# ------------------------------------------------------------------ 5 shadow
head('5 shadow of the Earth'); sb=5.670374e-8; T=338.; tt=0; out={}
for k in range(75*6): T+=10*(-2*.85*sb*T**4+12.)/(.262*900.); tt+=10; out[tt]=T-273.15
put('shadow','film goes from +65 C after 10, 30, 75 minutes to, C',[round(out[x*60]) for x in (10,30,75)],'calculated: 262 g/m2, 900 J/kg K, both faces, a little warmth of the Earth'); put('shadow','first minute: falls by, C a minute',(338-(out[60]+273.15))); put('shadow','battery for one panel, 2 kW for 80 min at 150 Wh/kg and 60% used, kg',2000*80/60/150/.6,'guess of the 2 kW')
# ------------------------------------------------------------------ 6 stones, spares
head('6 stones and spare parts')
def grun(mg): F=(2.2e3*mg**.306+15)**-4.38+1.3e-9*(mg+1e11*mg**2+1e27*mg**4)**-.36+1.3e-16*(mg+1e6*mg**2)**-.85; return F*YR   # ECSS formula, per m2 a year on one face
for d in (1e-4,1e-3,1e-2): put('stones',f'stones of {d*1e3:g} mm or more on 5 x 5, both faces, a year',grun(2.5*math.pi/6*(d*100)**3)*25*A*2,'calculated, formula https://spenvis.oma.be/ecss/e_st_10_04c/ecss_10_02_04.htm (opened by the project)')
put('stones','holes of a stone of 1 mm or more through one of the 100 booms, a year',grun(2.5*math.pi/6*.1**3)*100*2*145*.44)
put('stones','argon for one panel in ten years, oval and gravity swing with 1% offset, kg',10*(M25*(1-math.exp(-25/ve))+q[1][2]*F1*YR/ve)/25)
for f in (.01,.03): put('stones',f'panels that fail in ten years if {f*100:g}% fail a year',25*(1-(1-f)**10),'guess of the rate')
# ------------------------------------------------------------------ 7 end
head('7 the end'); IT='documented https://www.unoosa.org/documents/pdf/spacelaw/sd/R-REC-S1003-2-201012-IPDF-E.pdf'
Cr=1.3; up=235+1000*Cr*A/m; put('end','rule: lift by 235 km + 1,000 x Cr x area / weight, low point, oval below 0.003',up,IT+' ; Cr 1.3 is our guess'); dv=math.sqrt(GM/AG)-math.sqrt(GM/(AG+up*1e3)); put('end','speed change m/s, argon for 5 x 5 t',[dv,M25*(1-math.exp(-dv/ve))/1e3])
put('end','the same rule for a normal satellite of 0.02 m2/kg, km',235+1000*Cr*.02,IT)
for nm,law in (('face always to the Sun (worst)',0),('tumbling',3)): o_,s_=orb.run(orb.start(0,7.3,0,20,a=AG+up*1e3),100*365.25,dt=900,am=A/m,law=law,every=4); put('end',f'after that lift, 100 years, {nm}: lowest km over the ring',float((orb.elem(o_)[3].min()-AG)/1e3))
o_,s_=orb.run(orb.start(0,7.3,0,20),365,am=A/m,law=4); A_,ev,h_,rr=orb.elem(o_); put('end','sailing away without argon, face to the Sun only on the way out: km higher after one year',float((A_[-24:].mean()-A_[:24].mean())/1e3))
json.dump(J,open(H+'/assembly.json','w'),indent=1)
