from orb import *
O={}
for nm,e,i,am in (('hoped, from its oval',.040,7.3,3.82),('hoped, from a round path',0.,7.3,3.82),('hoped, flat round',0.,.01,3.82),('heavy 1 m2/kg',0.,.01,1.),('graveyard + 235+1000CrA/m',.040,7.3,3.82)):
    a=AG+(235+1000*1.3*3.82)*1e3 if 'grave' in nm else AG
    o,s=run(start(e,i,0,20,a=a),40*365.25,dt=600,am=am,law=3,every=6); A,ev,h,rr=elem(o); l=lon(o); em=np.linalg.norm(ev,axis=1); inc=np.degrees(np.arccos(h[:,2])); t=o[:,0]/86400
    d=np.hypot(np.hypot(o[:,1],o[:,2])-AG,o[:,3])/1e3; rv={}
    d0=l-l[0]; first=lambda x: float(t[np.argmax(np.abs(d0)>x)]) if (np.abs(d0)>x).any() else None
    m=24*7; 
    O[nm]=dict(days_to_leave_01=first(.1),days_1=first(1.),days_10=first(10.),e_max=float(em.max()),low_km=float((rr.min()-AG)/1e3),high_km=float((rr.max()-AG)/1e3),low_year=float(t[rr.argmin()]/365.25),inc_max=float(inc.max()),inc_max_year=float(t[inc.argmax()]/365.25),rounds_or_lib_deg=[float(d0.min()),float(d0.max())],lowest_height_km=float(rr.min()/1e3-6378))
    # yearly picture
    O[nm]['ring_cross_first_year']=int((d[:24*365]<200).sum())
    print(nm,O[nm])
json.dump(O,open('dead.json','w'),indent=1)
