# climate.py: what does the glow of the swarm do to the Earth? honest simple model. python3 climate.py
import warnings;warnings.filterwarnings('ignore')
import numpy as np, re, json
S1=1361.17; SIG=5.670374e-8
# 1. colour of the glow against a rough band table of the air (from memory, clear sky, slanted path). columns: wavelength from, to, share swallowed ABOVE 12 km, share of the rest swallowed in the air below
B=[(1,2,.02,.25),(2,2.5,.03,.25),(2.5,3,.6,1),(3,3.5,.1,.6),(3.5,4.15,.03,.15),(4.15,4.45,.98,1),(4.45,5,.15,.5),(5,5.5,.05,.85),(5.5,7.5,.35,1),(7.5,8,.25,.95),(8,9.3,.03,.35),(9.3,10,.5,.4),(10,12.5,.02,.3),(12.5,14,.15,.75),(14,16,.97,1),(16,18,.2,.95),(18,30,.1,1),(30,300,.2,1)]
def frac(l1,l2,T,x=None):
    x=np.linspace(14387.77/(l2*T),14387.77/(l1*T),4000);return 15/np.pi**4*np.trapezoid(x**3/np.expm1(x),x)
def glow(T,cloud=.65,mir=.03):
    f=np.array([frac(a,b,T) for a,b,*_ in B]);f/=f.sum();s=np.array([b[2] for b in B]);t=np.array([b[3] for b in B])
    st=(f*s).sum();rest=f*(1-s)          # reaches 12 km
    back=mir*rest.sum()                  # thrown back by clouds and ground, about 3%
    clear=(1-cloud)*(rest*(1-t)).sum()*(1-mir);air=rest.sum()-back-clear
    return dict(high=st,air_cloud=air,ground=clear,back=back,peak_um=2897.8/T, eta=1-back-st/2)
# eta: heat taken up high in the thin dry air leaves again half up, half down (3-layer balance: 2 e s T^4 = e F_up + Q). heat below 12 km counts fully, because weather mixes that layer.
print("glow colour  peak um  high   air+cloud ground back  eta")
for T in (350,400,450,500,550): g=glow(T);print(f"{T} K        {g['peak_um']:.1f}    {g['high']:.3f}  {g['air_cloud']:.3f}   {g['ground']:.3f}  {g['back']:.3f}  {g['eta']:.3f}")
ETA,ETlo,EThi=.86,.55,.97   # low end: heating at great height warms the ground less (Hansen 1997: 50% or more difference between kinds of forcing)
# 2. absorbed sunlight: albedo .30 = visible part (.636 of the energy) .34, infrared part .23
def dF(V,X,sc,g,eta=ETA): return S1/4*((V+sc-.636)*.66+(X-.364)*.77+eta*g)
LAM,LL,LH=1.16,.51,1.81    # IPCC AR6 net feedback, W/m2/K, very likely range (from memory)
SUN=S1/4*(.636*.66+.364*.77); print('absorbed sunlight',SUN,'W/m2; 1% less sunlight:',-SUN/100,'W/m2 =',-SUN/100/LAM,'K (',-SUN/100/LH,-SUN/100/LL,')')
def simple(f): return 288*((SUN+f)/SUN)**.25-288   # no feedbacks
runs={};n=None
for l in open('runs.txt'):
    if l.startswith('##'): n=l[3:].strip()
    m=re.match(r'K .* electric ([\d.]+)',l)
    if m: el=float(m[1]); cat=float(re.search('hit first ([\d.]+)',l)[1])
    m=re.match(r'Earth  belt .*?directV ([\d.]+) directX ([\d.]+) scattered ([\d.]+) heat ([\d.]+)',l)
    if m: V,X,s,g=map(float,m.groups())
    m=re.match(r'Earth next-event: scattered ([\d.]+) \(\+-[\d.]+\) heat ([\d.]+)',l)
    if m:
        s2,g2=map(float,m.groups())
        if 'hide' in n: s,g=s2,g2       # those designs are not the same all round: only the next-event value is right
    if l.startswith('T('): hot=max(float(x.split('/')[1]) for x in l.split(':',1)[1].split() for x in [x.split(':')[1]]); runs[n]=dict(V=V,X=X,sc=s,g=g,el=el,catch=cat,hot=hot)
if __name__=='__main__':
    print(f"{'design':28s} catch  elec  hot | visible direct infrared scattered glow | W/m2 shade only | no window: low mid high | window: low mid high | light share w that balances (visible)")
    for n,r in runs.items():
        sh=dF(r['V'],r['X'],0,0); nw=[dF(r['V'],r['X'],r['sc'],r['g'],e) for e in (ETlo,ETA,EThi)]; wi=[dF(.636,.364,r['sc'],r['g'],e) for e in (ETlo,ETA,EThi)]
        w=[1-(x)/SUN for x in wi]
        print(f"{n:28s} {r['catch']:.3f} {r['el']:.3f} {r['hot']:.0f} | {r['V']/.636:.3f} {r['X']/.364:.3f} {r['sc']:.4f} {r['g']:.4f} | {sh:7.1f} | "+' '.join(f'{x:7.1f}' for x in nw)+' | '+' '.join(f'{x:7.1f}' for x in wi)+' | '+' '.join(f'{x:.3f}' for x in w)+f" | dT window simple {simple(wi[1]):.0f} K")
