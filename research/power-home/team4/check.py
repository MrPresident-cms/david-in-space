# Second way: throw points on the star, no grid, no strips. python3 check.py
import numpy as np
R=695700.;a=.565*1.495979e8;s=2*np.pi*a/7708;r=25000.;A=.866;u1,u2=.4,.26
def loss(b,jit=0,seed=1,n=2_000_000,blur=0.):
    # quasi-even points in the band that the wheels cover
    j=np.arange(n)+.5; x=(j*.7548776662466927%1)*2*R-R; y=(j*.5698402909980532%1)*2*r-r
    m2=1-(x*x+(b*R+y)**2)/R/R; m=np.sqrt(np.clip(m2,0,1)); I=np.where(m2>0,1-u1*(1-m)-u2*(1-m)**2,0)
    half=A*np.sqrt(r*r-y*y); rng=np.random.default_rng(seed); area=4*R*r/n; tot=np.pi*R*R*(1-u1/3-u2/6); F=[]
    for ph in np.arange(0,1,.05):
        k=np.round(x/s-ph); 
        d=x-(k+ph)*s; hit=np.abs(d)<half; F.append((I*hit).sum()*area/tot)
    return np.array(F)
for b in (0,.5,.9):
    F=loss(b); print(f'b={b}: dip {100*F.mean():.2f}%  ripple half height {1e6*(F.max()-F.min())/2:.0f} ppm')
# what a 29.4 minute exposure (Kepler) and a 2 minute exposure (TESS) leave of a 29.0 minute beat
for T in (29.4,2.,1.): print('exposure',T,'min keeps',round(abs(np.sinc(T/29.0)),3))
# wheels off their place by 370 and 2,900 km (1 sigma)
for q in (370,2900): print('off by',q,'km keeps',round(float(np.exp(-(2*np.pi*q/s)**2/2)),3))
