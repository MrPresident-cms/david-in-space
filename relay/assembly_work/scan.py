from orb import *
import json
f=lambda r:' '.join(f'{k}={v:.3g}' if isinstance(v,float) else f'{k}={v}' for k,v in r.items()); O={}
O['flat, e held 0 impossible; free from e=0']=report(0,.01,0,20,3.82)
O['flat, free oval .040']=report(.040,.01,0,20,3.82)
for Om in range(0,360,30): O[f'tilt 20, node {Om}, oval .040']=report(.040,20,Om,20,3.82)
for am in (2.,1.,.5): O[f'tilt 7.3, node 0, A/m {am}, own oval']=report(.0105*am,7.3,0,20,am)
O['tilt 7.3, A/m 3.82, plate always to the Sun']=report(.044,7.3,0,20,3.82,law=0)
for k,v in O.items(): print(k,'|',f(v))
json.dump(O,open('scan.json','w'),indent=1)
