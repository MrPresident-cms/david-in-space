import csv,subprocess,json,math,statistics as st,os
H=os.path.dirname(os.path.abspath(__file__)); A=math.pi*100**2
def parks():
    r=list(csv.DictReader(open(H+'/parks.csv')))
    d=[float(p['MW'])/float(p['km2']) for p in r if p['km2'] and 'Khavda' not in p['name']]; med=st.median(d)
    o=[]
    for p in r:
        km=float(p['km2']) if p['km2'] else float(p['MW'])/med
        o.append((p['name'],float(p['lat']),float(p['lon']),math.sqrt(km/math.pi),float(p['MW'])/km,km))
    return o,med,d
P,MED,DENS=parks()
def ssoinc(h):
    a=6378.137+h; n=math.sqrt(398600.4418/a**3); c=-(2*math.pi/(365.2422*86400))/(1.5*1.08262668e-3*(6378.137/a)**2*n)
    return math.degrees(math.acos(c)) if abs(c)<=1 else None
def run(h,inc,node,lon=0,step=20,dead=180,elmin=30,sunmax=10,area=A,pk=None):
    pk=pk or P; s=f'{len(pk)}\n'+''.join(f'{p[1]} {p[2]} {p[3]} {p[4]}\n' for p in pk)
    return json.loads(subprocess.run(['nice','-n','10',H+'/pass']+[str(x) for x in (h,inc,node,lon,step,dead,elmin,sunmax,area)],input=s,capture_output=True,text=True,check=True).stdout)
if __name__=='__main__':
    print(MED,sorted(round(x,1) for x in DENS))
    cases=[('600 dawn-dusk',600,ssoinc(600),90),('800 dawn-dusk',800,ssoinc(800),90),('1000 dawn-dusk',1000,ssoinc(1000),90),('1000 noon-midnight',1000,ssoinc(1000),0),('1000 tilt 53',1000,53,90),('1000 tilt 40',1000,40,90),('1400 dawn-dusk',1400,ssoinc(1400),90),('2000 dawn-dusk',2000,ssoinc(2000),90),('3000 dawn-dusk',3000,ssoinc(3000),90),('5000 dawn-dusk',5000,ssoinc(5000),90),('5000 tilt 40',5000,40,90),('10000 tilt 40',10000,40,90),('20200 tilt 40',20200,40,90)]
    cases+=[('GEO at %dE'%l,35786,0,999,l) for l in (60,80,100)]
    R={}
    for c in cases:
        r=run(c[1],c[2],c[3],lon=c[4] if len(c)>4 else 0,step=10 if c[1]<1500 else 30); r['h']=c[1]; r['inc']=c[2]; R[c[0]]=r
        print(f"{c[0]:20s} i={c[2]:.1f} lit {r['lit_share']:.2f} serve {r['serve_h_per_day']:.2f} h/d refl {r['refl_MWh']:.0f} land {r['on_parks_MWh']:.1f} DC {r['dc_MWh']:.2f} (no gap {r['dc_MWh_no_gap']:.2f}) MWh/y  W {r['mean_W_m2']:.3f}/{r['best_W_m2']:.3f} min/pass {r['min_per_pass']:.1f}/{r['max_min_per_pass']:.1f} parks/d {r['parks_per_day']:.1f} even {r['evening_share']:.2f}",flush=True)
    json.dump(R,open(H+'/orbits.json','w'),indent=1)
