"""Hide 150 real ring shapes (random design, random path) in hard fake stars (1 or 3 sectors); how many are found, how many pass the tests, is the beat right?"""
import numpy as np,json,ringhunt as R,synth as S
rng=np.random.default_rng(77);rows=[]
while len(rows)<150:
    a=10**rng.uniform(-1,0);r=10**rng.uniform(3.7,4.7);f=rng.uniform(.3,.85);N,T,s,rho=R.design(a,r,f)
    if not 300<T<18000: continue
    b=rng.uniform();A=R.ring(s,rho,b)[1];sec=int(rng.choice([1,3]));p=rng.uniform(25,50)
    z=R.search(S.reduced(S.star(rng,p,sectors=sec,signal=S.ringsignal(T,A,rng.uniform()))),dict(M=1.,R=1.,Teff=5600));L=z['limit95_ppm']
    h=z['best'][0];hit=h['score']>=R.ZTHR;good=hit and min(abs(h['period_min']*60/T*k-1) for k in(1,2,3))<.003
    rows.append(dict(a=a,r=r,N=N,beat=T/60,b=b,ppm=abs(A[0])*1e6,ratio=abs(A[0])*1e6/float(np.interp(T/60,list(L),list(L.values()))),sectors=sec,found=bool(good),wrong=bool(hit and not good),opened=bool(good and not h['against']),against=h.get('against',[])))
B=lambda lo,hi:[x for x in rows if lo<=x['ratio']<hi];o={}
for lo,hi in((0,.5),(.5,1),(1,2),(2,1e9)):
    q=B(lo,hi);o[f'flicker {lo} to {hi} x the limit']=dict(n=len(q),found=sum(x['found'] for x in q),pass_all_tests=sum(x['opened'] for x in q),wrong_peak=sum(x['wrong'] for x in q))
o['reasons for good rings thrown out']=[x['against'] for x in rows if x['found'] and not x['opened']];json.dump(dict(summary=o,rows=rows),open('rings_test.json','w'),indent=1);print(json.dumps(o,indent=0))
