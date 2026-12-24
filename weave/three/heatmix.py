# 1. how far black cells must open to stay at 200 C with 10,000 / 5,000 rings (../heat/heat.py, read only) -> open10000_black.txt, open5000_black.txt
# 2. does the swarm get hotter when a share m of the open-and-close strips stands as mirrors instead of cells?
import sys,os,numpy as np
H='./';sys.path.insert(0,H);sys.dont_write_bytecode=True;sys.argv=['x']
from heat import *
here=os.path.dirname(os.path.abspath(__file__))+'/'
black=FILMS['black film, two-junction cells'];real=dict(ef=.8,eb=.8,V=(.92,.9,0),X=(.15,.15,.75),**CELL)
for K in(10000,5000):
    k=load(H+f'k{K}.txt');r=cap(k,200.,black);o=r['open'].reshape(10,8);np.savetxt(here+f'open{K}_black.txt',o,fmt='%.4f');print(K,'black cells: open mean %.2f max %.2f'%(np.average(r['open'],weights=r['a']),o.max()))
    O=np.repeat(np.loadtxt(H+f'op_real{K}.txt')[:,0],2)
    for m in(0,.15,.3,.5):
        g=dict(real);g['V']=(.92*(1-m)+.1*m,.9,0);g['X']=(.15*(1-m)+.1*m,.15*(1-m)+.9*m,.75*(1-m));g['eta0']=CELL['eta0']*(1-m)
        q=solve_open(k,g,O);print(K,'clear film, mirror share %.2f: mean film %.0f C, hottest lit spot (mix of strips) %.0f C'%(m,q['mean'],q['lit'].max()))
