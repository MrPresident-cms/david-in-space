import numpy as np
from ringmodel import *
print('limb darkening: A1 rms over b (ppm), our ring')
aR=.565*AU/RS;s=2*np.pi*aR/7708;bs=np.linspace(0,.99,400)
for u in((.4,.26),(.3,.3),(.5,.15),(.6,.2),(0,0)):
    A=np.array([harmonics(s,25e6/RS,b,u1=u[0],u2=u[1],ny=101)[1] for b in bs])*1e6
    print(u,'rms',A.std(0).round(1),'median|A1|',np.median(abs(A[:,0])).round(1),'10/90 pct',np.percentile(abs(A[:,0]),[10,90]).round(1))
print('rule: A1/one-block depth, filled ring, vs N')
for N in(500,2000,7708,3e4,1e5,1e6):
    s=2*np.pi*aR/N;rho=s/2/.866*.72;d=rho*rho*.866*1e6;A=np.array([harmonics(s,rho,b,ny=201)[1][0] for b in bs])*1e6
    print(int(N),'beat min',round(orbit(.565)/N/60,2),'block radius km',round(rho*RS/1e3),'one block ppm',round(d,3),'A1 rms ppm',round(np.sqrt(np.mean(A**2)),4),'ratio',round(np.sqrt(np.mean(A**2))/d,3))
r=100/RS;print('200 m wheel: one block depth',r*r,'; upper bound of flicker 0.26*depth =',.26*r*r*1e6,'ppm')
