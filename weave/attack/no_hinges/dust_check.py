# SECOND CHECK of dust.py: Monte Carlo. Grains are thrown one by one at a piece of round cable and at a sheet; flux table typed in as power-law pieces between fixed sizes
import numpy as np
from dust import grun,mass,up
rng=np.random.default_rng(5)
def sizes(dmin,n): # draw sizes above dmin from the cumulative curve by table inversion
    g=np.logspace(np.log10(dmin),-1.5,3000);F=np.array([grun(mass(x)) for x in g]);return np.exp(np.interp(np.log(rng.random(n)),np.log(F[::-1]/F[0]),np.log(g[::-1]))),F[0]
# cable: isotropic grains, cable L=1000 m along z, launched from a disc of radius Rb across each direction
def cable(D,c,T=25.,L=1000.):
    dm=c*D;x,F=sizes(dm,400000)          # F = hits per m2 (flat side, half sky) = omni flux/4 ; per direction beam flux = 4F
    b=.02;mu=rng.uniform(-1,1,x.size)    # direction against the cable axis
    y=rng.uniform(-b,b,x.size);hit=np.abs(y)<(D+x)/2 # beam window 2b wide, L*sin long
    rate=4*F*up*2*b*L*np.mean(hit*np.sqrt(1-mu**2));return rate*T
for D in(5e-4,1e-3,3e-3):print(f'cable {D*1e3} mm, c=.3: {cable(D,.3):.3g} cuts per km in 25 years')
x,F=sizes(1e-6,2000000);print('hole = 4 x grain, lost in 25 years %.4f %%'%(100*25*2*F*up*np.mean(np.pi/4*(4*x)**2)))
