"""Design sums for experiment.md (editor, 24 Dec 2026). ALL part values are guesses for cheap parts; the run only sizes the
experiment (distances, currents, repeats). It is no evidence for the law. python3 experiment_sim.py"""
import numpy as np
q=1.380649e-23/1.602177e-19
LAMP=55.;  RESP=.8          # W into light and heat all round (guess); lamp light against sunlight for silicon (guess)
def panel(s,T,Ns=10,Isc=.080,Voc=6.0,n=1.3,Rsh=2e4,Rs=2.):   # one-diode panel, s = suns, returns Pmax,Vmp,Imp
    Vt=Ns*n*q*T; Vt0=Ns*n*q*298.
    I0=Isc/(np.exp(Voc/Vt0)-1)*(T/298.)**3*np.exp(1.12/(n*q)*(1/298.-1/T))
    Vd=np.linspace(0,1.1*Voc,4000); I=Isc*s-I0*(np.exp(Vd/Vt)-1)-Vd/Rsh; V=Vd-I*Rs; P=V*I; k=P.argmax(); return P[k],V[k],I[k]
def link(Pin):               # electricity into LEDs -> best electricity of the small receiving cell; 0 if no power
    if Pin<=0: return 0.
    opt=Pin*.50*.65; Isc=opt*.50                     # LED 50%, caught 65%, 0.50 A/W at 660 nm (guesses)
    return panel(Isc/.16,300.,Ns=1,Isc=.16,Voc=.60,n=1.3,Rsh=200.,Rs=.05)[0]
suns=lambda d: LAMP/(4*np.pi*d*d)*RESP/1000
size=lambda d: 1-1.5*(2*.055**2/12)/d**2             # square panel 55 mm: mean light against light in the middle
temp=lambda E: 296+.035*E*1.0                        # K, about 35 K per 1000 W/m2 with a fan (guess)
def run(d0,ds,match=.90,tilt=1.,**k):
    E0=LAMP/(4*np.pi*d0**2); Pn,_,_=panel(suns(d0)*size(d0)*tilt,temp(E0),**k); out=[]
    for d in ds:
        E=LAMP/(4*np.pi*d**2); C=(d0/d)**2; T=temp(E); Pf,V,I=panel(suns(d)*size(d),T,**k); Pr=link(Pf*match)
        out.append((d,C,E,T-273,Pf*1e3,I*1e3,Pr*1e3,Pr/Pf,Pr/Pn,Pf/Pn/C))
    return Pn*1e3,out
if __name__=='__main__':
    ds=[.45,.30,.225,.18,.15,.13,.115,.10,.09]; D0=.45
    for Rsh in (5e3,2e4,1e5):
        Pn,o=run(D0,ds,Rsh=Rsh); print(f'shunt {Rsh:.0f} ohm, near {Pn:.2f} mW'); print('  d    C    W/m2  degC  Pfar mW  mA   Prx mW  eps   G    K/C')
        for r in o: print('%.2f %5.1f %6.0f %5.0f %7.1f %5.1f %6.2f %6.3f %5.2f %5.2f'%r)
    # simple law of draft 3: K=C[1-g(T-T0)], constant eps from one bench point (50 mW), against the full chain
    Pn,o=run(D0,ds); e0=link(.05*.9)/.05; T0=o[0][3]
    print('eps bench at 50 mW %.3f'%e0)
    for r in o: g=r[1]*size(r[0])/size(D0)*(1-.0045*(r[3]-T0))*e0; print('C %.1f simple %.2f chain %.2f  chain/simple %.2f'%(r[1],g,r[8],r[8]/g))
    # error budget (one sigma), distances 1 mm, filament centre 1 mm common, others relative
    rng=np.random.default_rng(1); N=20000
    for d in (.225,.15,.115,.09):
        a=rng.normal(0,.001,N); b=rng.normal(0,.001,N); c=rng.normal(0,.001,N)
        C=((D0+a+c)/(d+b+c))**2; rel=C/C.mean()
        parts=dict(distance=rel.std(),size=.2*(1-size(d)),lamp=.01,stray=.01,meters=np.hypot(.01,.01),temperature=.0045*2,link=.03)
        print(d,{k:round(float(v)*100,1) for k,v in parts.items()},'total %.1f%%'%(100*np.sqrt(sum(v*v for v in parts.values()))))
    fine=np.linspace(.08,.30,111)
    for Rsh in (5e3,2e4,1e5):
        for t in (1.,.64):
            _,o=run(D0,fine,tilt=t,Rsh=Rsh); G=np.array([r[8] for r in o]); x=np.interp(-1,-G,fine); s1=np.gradient(np.log(G),np.log(fine))[abs(fine-x).argmin()]
            print(f'shunt {Rsh:.0f}, f={t}: G=1 at {x*100:.1f} cm, slope dlnG/dln d {s1:.2f}')
