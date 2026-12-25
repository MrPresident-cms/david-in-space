"""Things that are not a ring but beat too. Which test catches which? 12 fake stars for each kind."""
import numpy as np,json
import ringhunt as R,synth as S
def osc(T,A,tau,rng): # wave that is kicked at random and dies out: sharp only for a short time
    c={};
    def f(t,ts,s):
        dt=120.;n=len(t);k=np.exp(-dt/tau);w=(rng.normal(size=n)+1j*rng.normal(size=n))*A*np.sqrt((1-k*k)/2);z=np.zeros(n,complex);z[0]=A*(rng.normal()+1j*rng.normal())/np.sqrt(2)
        for i in range(1,n): z[i]=z[i-1]*k+w[i]
        return (z*np.exp(2j*np.pi*t/T)).real
    return f
def ringA(rng,T0=None):
    N,T,s,rho=R.design(.565,25000,.72);b=rng.uniform(0,.8);A=R.ring(s,rho,b)[1];return S.ringsignal(T,A,rng.uniform())
kinds={
 'ring, 50,000 km blocks, 0.565 au':(lambda r:ringA(r),{}),
 'pulsing star, one steady sine, 40 min, 200 ppm':(lambda r:lambda t,ts,s:200*np.cos(2*np.pi*t/2400.),{}),
 'pulsing star with sawtooth shape, 60 min, 2000 ppm':(lambda r:lambda t,ts,s:2000*(np.cos(2*np.pi*t/3600)+.3*np.cos(4*np.pi*t/3600+1.2)),{}),
 'sound waves of a star, 25 min, life 1 day':(lambda r:osc(1500.,150,86400.,r),{}),
 'double star, 5 h, dips 1000 and 700 ppm':(lambda r:lambda t,ts,s:-1000*np.cos(4*np.pi*t/18000)+150*np.cos(2*np.pi*t/18000),{}),
 'camera line, steady in spacecraft time, 11 min':(lambda r:lambda t,ts,s:60*np.cos(2*np.pi*ts/660.),{}),
 'camera line, steady in spacecraft time, 29 min':(lambda r:lambda t,ts,s:60*np.cos(2*np.pi*ts/1740.),{}),
 'camera line, height differs between sectors':(lambda r:lambda t,ts,s:(30+60*s)*np.cos(2*np.pi*t/2000.),{}),
 'drifting beat (0.3% in a month)':(lambda r:lambda t,ts,s:150*np.cos(2*np.pi*t/1740.*(1+.003*(t-t[0])/2.3e6)),{}),
 'touching double star, 3 h beat, 2%':(lambda r:lambda t,ts,s:20000*np.cos(2*np.pi*t/10800.),{}),
}
out={}
for name,(mk,_) in kinds.items():
    c={};found=0;opened=0
    for i in range(12):
        rng=np.random.default_rng([11,i]);d=S.reduced(S.star(rng,35.,sectors=3,signal=mk(rng)));h=R.search(d,dict(M=1.,R=1.,Teff=5600))['best'][0]
        if h['score']>=R.ZTHR:
            found+=1;opened+=not h['against']
            for w in h['against']: c[w]=c.get(w,0)+1
    out[name]=dict(found=found,still_open=opened,reasons=c);print(name,'| found',found,'of 12, still open',opened,'|',c,flush=True)
json.dump(out,open('lookalikes.json','w'),indent=1)
