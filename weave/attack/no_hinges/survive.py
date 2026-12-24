# SURVIVAL over 25 years. Two parts: (1) single strips fail one by one, the wheel holds until a share fc is stuck; (2) things that hit everything at once (computer, power, a batch fault, glue ageing at 200 C)
# Rates are GUESSES with wide bands. No flight data exist for film hinges at 200 C. Check: closed formula against Monte Carlo of single strips.
import numpy as np
rng=np.random.default_rng(1);n=40000;t=np.linspace(0,25,101)
def curve(lam,fac,common,cfac,fc):  # median yearly rate of one strip, spread factor (1 sigma), the same for the common faults, limit (low, middle, high)
    l=lam*np.exp(np.log(fac)*rng.normal(size=n));c=common*np.exp(np.log(cfac)*rng.normal(size=n));f=rng.triangular(*fc,size=n)
    life=-np.log(1-f)/l;return np.array([(life>x)*np.exp(-c*x) for x in t]) # rows: time, columns: worlds
FC=(.2,.35,.5)
cases={'blinds, hinge fails 0.3 % a year':(.003,1.,.01,1.,FC),'blinds, 1 % a year':(.01,1.,.01,1.,FC),'blinds, 3 % a year':(.03,1.,.01,1.,FC),'blinds, unknown rate (1 %, x4 either way), common faults 1 % (x2)':(.01,4,.01,2,FC)}
for k,v in cases.items():
    a=curve(*v).mean(1);print(f'{k}: alive after 5/10/15/25 years: '+' '.join(f'{a[np.argmin(abs(t-x))]:.2f}' for x in(5,10,15,25)))
for f in(.2,.3,.35,.5):print(f'limit {f}: for 25 years one strip may fail at most {-np.log(1-f)/25*100:.1f} % a year')
# optimistic and pessimistic edges of the band
for nm,l,c in(('good',.003,.005),('middle',.01,.01),('bad',.05,.03)):
    L=-np.log(1-.35)/l;print(f'{nm}: strips {l*100:.1f} % a year, common {c*100:.1f} %: strip limit reached after {L:.0f} years; alive at 25 years {np.exp(-c*25)*(L>25):.2f}')
# check with single strips
for l in(.01,.03):
    N=30000;T=rng.exponential(1/l,size=(200,N));lim=np.partition(T,int(.35*N),1)[:,int(.35*N)];print(f'check, {N} single strips, {l*100:.0f} %: limit 0.35 reached at {lim.mean():.2f} +- {lim.std():.2f} years, formula {-np.log(.65)/l:.2f}')
