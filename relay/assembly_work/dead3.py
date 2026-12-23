from orb import *
import json
am=42025/13700.; e0=.0105*am; O={}
up=235+1300*am
for nm,e,i,Om,a,law in (('own oval, lean 3, tumbling',e0,3,180,AG,3),('own oval, lean 3, face to Sun',e0,3,180,AG,0),('round, tumbling',0.,.01,0,AG,3),('graveyard rule, tumbling',0,3,180,AG+up*1e3,3),('graveyard rule, face to Sun',0,3,180,AG+up*1e3,0),('graveyard rule, kept oval, tumbling',e0,3,180,AG+up*1e3,3)):
    yr=100 if 'grave' in nm else 40
    o,s=run(start(e,i,Om,20,a=a),yr*365.25,dt=900,am=am,law=law,every=4); A,ev,h,rr=elem(o); l=lon(o); em=np.linalg.norm(ev,axis=1); inc=np.degrees(np.arccos(h[:,2])); t=o[:,0]/86400; d0=np.abs(l-l[0]); k=24
    m=np.convolve(l,np.ones(k)/k,'valid'); mm=np.abs(m-m[0]); fi=lambda x: float(t[np.argmax(mm>x)]) if (mm>x).any() else None
    O[nm]=dict(low_km=float((rr.min()-AG)/1e3),high_km=float((rr.max()-AG)/1e3),e_max=float(em.max()),lean_max=float(inc.max()),mean_01_deg_days=fi(.1),mean_1=fi(1.),mean_10=fi(10.),wander_deg=float(np.ptp(m))); print(nm,{q:(round(v,3) if v is not None else v) for q,v in O[nm].items()},flush=True)
o,s=run(start(0,3,180,20),365,am=am,law=4); A,ev,h,rr=elem(o); O['sail']=float((A[-24:].mean()-A[:24].mean())/1e3); print('sail km/y',O['sail'],'up',up,'dv',math.sqrt(GM/AG)-math.sqrt(GM/(AG+up*1e3)))
json.dump(O,open('dead3.json','w'),indent=1)
