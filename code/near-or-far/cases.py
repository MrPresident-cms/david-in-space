"""Two published plans under the law of model.py. Inputs of the plans are the authors' own numbers."""
import json
S=1361.; LSUN=3.828e26; YEAR=3.156e7
out={}
# Smith 2022, Phys. Scr. 97 122001 (arXiv 2109.11443), sections 3.4 and 4.1: swarm in orbit around Mars, power sent to Earth
aM=1.5237; light=1/aM**2
link={'mean distance 1.5 au':(0.122,0.235),'closest approach 0.36 au':(0.416,0.801)}
total={'mean distance 1.5 au':(0.0074,0.0277),'closest approach 0.36 au':(0.0254,0.0944)}
out['smith']={'sunlight at Mars / at Earth':light}
for k,(a,b) in link.items():
    lo,hi=light*a,light*b
    out['smith'][k]={'link kept':(a,b),'G':(lo,hi),'near gives more, times':(1/hi,1/lo),'total sunlight to Earth, author':total[k]}
# the same collectors round the Earth: same night share and same chain in orbit, so both cancel. Only light and the long link differ.
# size of his swarm for 18.35 TW, collector 314 m2
A=314.16*5.51e9/1e6; out['smith']['collector area, km2']=A
# Kennedy, Roy, Fields 2013: >300 EJ a year from about 100,000 km2 of cells just sunward of L1
P=300e18/YEAR; q=P/1e11; out['dots']={'mean power, TW':P/1e12,'delivered per m2 of cells, W':q,'sunlight to ground':q/(S/0.99**2)}
# what the same cells would give near the Earth, for any chain: 1/G with only the light link in between
from importlib.util import spec_from_file_location as s, module_from_spec as mk
sp=s('m','model.py'); m=mk(sp); sp.loader.exec_module(m)
o=json.load(open('model_out.json'))
for name,eps in (('our design',0.1435),('good parts',0.3926)):
    g=float(m.G_area(0.99,eps)); out['dots']['near / far, '+name]=1/g
json.dump(out,open('cases_out.json','w'),indent=1,default=float); print(json.dumps(out,indent=1,default=float))
