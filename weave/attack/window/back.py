# back.py: second value for the glow at the Earth. J (heat that leaves each face, W/m2) from thermo/heat/heat.py (view factors, one matrix), seen backwards from the Earth with back.c
import sys,numpy as np; sys.path.insert(0,'./heat'); from heat import *
D='./'
F={'black':FILMS['black film, two-junction cells'],'black noexport':dict(FILMS['black film, two-junction cells'],eta0=0.,kT=0.),
   'clear':dict(ef=.8,eb=.8,V=(.92,.9,0),X=(.15,.15,.77),**CELL)}; F['clear noexport']=dict(F['clear'],eta0=0.,kT=0.)
for K in (1200,5000,10000):
    l=open(f'back{K}.txt').read().split('\n'); om=np.array([float(x) for x in l[1].split()]); k=load(D+f'k{K}.txt')
    for n,f in F.items():
        r=solve(k,**f); E=(r['J']*om).sum()/np.pi/S1
        print(f"K {K} {n:15s} direct free {l[0].split()[1]}  glow at the Earth {E:.4f}  electric {r['elec']:.4f} heat {r['heat']:.4f} hottest lit {r['lit'].max():.0f} C")
