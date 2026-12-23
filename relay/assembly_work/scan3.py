from orb import *
import json
am=42025/13700.; e0=.0105*am; O={}
f=lambda r:' '.join(f'{k}={v:.3g}' if isinstance(v,float) else f'{k}={v}' for k,v in r.items())
for nm,a in (('flat, starts round, nobody steers',(0,.01,0)),('flat, own oval',(e0,.01,0)),('lean 7.3, natural side, own oval',(e0,7.3,0)),('lean 3, natural side',(e0,3,0)),('lean 7.3, other side',(e0,7.3,180)),('lean 3, other side',(e0,3,180))):
    O[nm]=report(*a,20,am); print(nm,'|',f(O[nm]),flush=True)
O['lean 7.3, cell face always to the Sun']=report(e0,7.3,0,20,am,law=0); print(f(O['lean 7.3, cell face always to the Sun']))
json.dump(O,open('scan3.json','w'),indent=1)
