import numpy as np,json
from ringmodel import *
z=np.load('map.npz');o={}
for a in(.1,.565,1.):
    g=lambda k:z[f'{a}|{k}'];ok=(g('TESS 120 s, 1 sector, Tmag 6')>=.5)&g('fit');h=np.zeros_like(ok);s0=2*np.pi*a*AU/RS
    for i,n in enumerate(z['lN']):
        for j,r in enumerate(z['lr']):
            if ok[i,j] and 14.4<g('T')[i]<13*1440:
                A=np.median([abs(harmonics(s0/10**n,10**r*1e3/RS,b,ny=81)[1][0]) for b in np.linspace(.03,.97,25)])*1e6*abs(smear(2,g('T')[i]));h[i,j]=A>np.sqrt(.2)*25*np.sqrt(30)
    pl=g('planet').astype(bool);o[a]={'above power 0.1 (sure part of the catalogue), no planet search, %':round(100*(h&~pl).sum()/ok.sum()),'searchable, but neither, %':round(100*(ok&~pl&~h).sum()/ok.sum())}
print(o);json.dump(o,open('extra.json','w'),indent=1)
bs=(np.arange(200)+.5)/200;s=2*np.pi*.565*AU/RS/7708;A=np.array([abs(harmonics(s,25e6/RS,b)[1][0])*1e6 for b in bs])
print('Weave ring: share of edge-on paths above 10,14,61 ppm',[(x,round(float(np.mean(A*np.sinc(2/29)>x)),2)) for x in(10,14,61)],'max',A.max())
for t,n in((2,'2 min'),(1/3,'20 s'),(200/60,'200 s'),(30,'30 min'),(29.4,'29.4')): print(n,round(abs(np.sinc(t/28.97)),3))
