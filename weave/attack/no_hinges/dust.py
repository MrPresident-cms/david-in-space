# DUST on a wheel at 0.565 AU: hits, holes, lost area, cut cables. Gruen 1985 interplanetary flux at 1 AU (ECSS form), scaled inwards.
import numpy as np
from math import pi
yr=3.15576e7
def grun(m): # m in g -> hits per m2 per year on one randomly turning flat side, 1 AU, no Earth
    return yr*((2.2e3*m**.306+15)**-4.38+1.3e-9*(m+1e11*m**2+1e27*m**4)**-.36+1.3e-16*(m+1e6*m**2)**-.85)
rho=2.5
mass=lambda d:pi/6*(d*100)**3*rho # d in m -> g
# --- step inwards: number density r^-1.3 (+-0.2, Leinert/Helios), relative speed r^-0.5
r=.565;up=r**-1.8;lo,hi=r**-1.6*1/1.5,r**-2.0*1.5
if __name__=='__main__':print(f'step 1 AU -> {r} AU: density x{r**-1.3:.2f}, speed x{r**-.5:.2f}, flux x{up:.2f}')
def main():
    A=pi*100**2*.9
    print('film of the 200 m wheel',round(A),'m2')
    # Webb: 1.5 hits a month on 25.4 m2 that a mirror feels
    w=1.5*12/25.4;print(f'Webb: {w:.2f} per m2 per year -> {w*A/365.25:.0f} a day at 1 AU, {w*A*up/365.25:.0f} a day at {r} AU')
    from scipy.optimize import brentq
    d=brentq(lambda d:grun(mass(d))-w,1e-7,1e-3);print(f'Gruen gives that rate for grains above {d*1e6:.0f} micrometres ({mass(d):.1e} g)')
    print('\ngrain >   per m2 per year 1 AU   at ring (both faces)   on 200 m wheel per day / per year')
    for d in [1e-6,5e-6,1e-5,2e-5,5e-5,1e-4,2e-4,5e-4,1e-3,2e-3,5e-3]:
        f=grun(mass(d));F=2*f*up;print(f'{d*1e6:7.0f} um  {f:10.3g}  {F:10.3g}  {F*A/365.25:10.3g} {F*A:10.3g}')
    # --- lost area: hole diameter = k x grain diameter (thin film 25-60 um: k 1..5 for d>film thickness; small grains leave craters)
    g=np.logspace(-6,-1.5,4000);F=2*np.array([grun(mass(x)) for x in g])*up;n=-np.diff(F);gm=np.sqrt(g[1:]*g[:-1])
    for k in (2,4,10):
        a=np.sum(n*pi/4*(k*gm)**2);print(f'hole = {k} x grain: area lost in 25 years {a*25*100:.4f} % (x{lo/up:.2f}..x{hi/up:.2f}); share from grains < 20 um {np.sum((n*gm**2)[gm<2e-5])/np.sum(n*gm**2):.2f}')
    a=np.sum(n[gm>2e-5]*pi/4*(4*gm[gm>2e-5])**2);cell=1e-4
    print(f'grains above 20 um kill a whole 1 cm2 cell each: {25*np.sum(n[gm>2e-5])*cell*100:.1f} % of the cells in 25 years; above 50 um: {25*np.sum(n[gm>5e-5])*cell*100:.2f} %')
    # --- cables: a cable of diameter D is cut by a grain above c x D (c = 0.3; range 0.2-0.5) that touches it: width D + d. Random directions on a wire: rate = flux x pi x (D+d) x length
    def cut(D,c,s=up): # cuts per metre and year
        x=np.logspace(np.log10(c*D),-1,1500);f=np.array([grun(mass(v)) for v in x])*s;return np.sum(-np.diff(f)*pi*(D+np.sqrt(x[1:]*x[:-1])))
    print('\ncable   cuts per km in 25 years: c=0.2, 0.3, 0.5')
    for D in (1e-4,3e-4,5e-4,1e-3,2e-3,3e-3,5e-3):print(f'{D*1e3:5.1f} mm  ',' '.join(f'{cut(D,c)*25e3:9.3g}' for c in (.2,.3,.5)))
    # --- flat tape instead of a round wire, same cross section as 1 mm: 10 mm x 0.08 mm; cut only by grains above c x width (edge-on hits neglected)
    print('tape 10 mm wide: cuts per km in 25 years, c=0.2, 0.3, 0.5: ',' '.join(f'{cut(.01,c)*25e3:.3g}' for c in (.2,.3,.5)))
    # --- n lines side by side (apart from each other), tied together every b metres; the spoke (100 m) is lost if more than half of the lines are cut in one bay
    from scipy.stats import binom
    print('100 m spoke, 25 years, c=0.3 (c=0.2): chance that it is lost')
    for D,n_,b in ((1e-3,1,100),(1e-3,4,5),(1e-3,6,5),(1e-3,6,1),(5e-4,6,1),(5e-4,10,1),(3e-4,10,1),(3e-4,20,.5)):
        o=[]
        for c in(.3,.2):
            q=1-np.exp(-cut(D,c)*25*b);m=round(100/b);need=n_//2+1;o.append(1-(1-binom.sf(need-1,n_,q))**m)
        print(f'  {n_:2d} lines of {D*1e3:.1f} mm, tied every {b:5.1f} m: {o[0]:.2g} ({o[1]:.2g})')

if __name__=="__main__":main()
