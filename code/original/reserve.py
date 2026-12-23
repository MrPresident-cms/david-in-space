"""How many collectors must start, so that the power on the ground stays above a promise for ten years? python3 reserve.py"""
import math, json, numpy as np
from chain import D
rng=np.random.default_rng(11); P0=.4958; SH=.85
age=lambda t:min(1.,D(t)/SH)
def tail(n,k,p):                                            # chance that at least k of n still work. Plain sum of the binomial rule
    if k>n: return 0.
    return sum(math.exp(math.lgamma(n+1)-math.lgamma(j+1)-math.lgamma(n-j+1)+j*math.log(p)+(n-j)*math.log(1-p)) for j in range(k,n+1))
def need(MW,lost=.12,die=.01,sure=.99,years=10,p0=P0):
    k=math.ceil(MW/(p0*age(years))-1e-9); p=(1-lost)*(1-die)**years; n=k
    while tail(n,k,p)<sure: n+=1
    return n,k,p
def fly(N,MW,lost=.12,die=.01,years=10,T=20000,weak=False):  # every collector gets its own life. Lowest power in ten years, looked at each month
    up=rng.random((T,N))>lost; L=rng.exponential(-1/math.log(1-die),(T,N)); q=rng.uniform(.72,1.,(T,N)) if weak else np.ones((T,N)); ok=np.ones(T,bool)
    for t in np.arange(0,years+1e-9,1/12): ok&=((up&(L>t))*q).sum(1)*P0*age(t)>=MW-1e-9
    return float(ok.mean())
# launch little by little: look each month, order a new one when the power that is expected in 4 months is below the promise plus a margin
def steps(MW,margin,T=800,lead=4,years=10):
    tot=[];bad=0
    for _ in range(T):
        n0=math.ceil(MW*margin/P0/.88); born=[0]*n0; dead=[(-1 if rng.random()<.12 else rng.exponential(-1/math.log(.99))) for _ in born]; low=False   # start group arrives together; the promise starts when they work
        for m in range(years*12+1):
            t=m/12; now=sum(P0*age(t-b) for b,d in zip(born,dead) if b<=t<b+d); 
            if m>=lead and now<MW: low=True
            fut=sum(P0*age(min(15,t+lead/12-b)) for b,d in zip(born,dead) if (b+d>t and d>=0) or b>t)
            while fut<MW*margin and t+lead/12<=years: born.append(t+lead/12); dead.append(-1 if rng.random()<.12 else rng.exponential(-1/math.log(.99))); fut+=P0
        tot.append(len(born)); bad+=low
    return float(np.mean(tot)),1-bad/T
if __name__=='__main__':
    O={}
    for MW in (.35,1,5,12,50,120,1000):
        n,k,p=need(MW); naive=math.ceil(MW/P0-1e-9); O[f'{MW} MW']=dict(new_ones_needed_on_day_one=naive,must_still_work_at_the_end=k,must_start=n,times=round(n/naive,2),chance_flown=fly(n,MW,T=20000 if n<100 else 1500),chance_with_one_less=fly(n-1,MW,T=20000 if n<100 else 1500),chance_with_day_one_number=fly(naive,MW,T=4000),times_against_exact_power=round(n/(MW/P0),2))
    n,k,p=need(12); O['why 12 MW']=dict(day_one=12/P0,for_age=12/P0/age(10),plus_lost_on_the_way=12/P0/age(10)/.88,plus_deaths=12/P0/age(10)/p,plus_bad_luck=n)
    O['change']={'5% die each year':need(12,die=.05)[0],'0% die':need(12,die=0.)[0],'24% lost on the way':need(12,lost=.24)[0],'5% lost on the way':need(12,lost=.05)[0],'999 in 1000 sure':need(12,sure=.999)[0],'half sure':need(12,sure=.5)[0],'five years':need(12,years=5)[0],'one year':need(12,years=1)[0],'three years':need(12,years=3)[0]}
    O['weaker ones: mean of those that arrive is .43 MW (missionlab.json .38 of all)']=dict(p0=.432,need=need(12,p0=.432)[0])
    O['24 started']=dict(expected_day_one_MW=round(24*.88*P0,1),expected_after_10=round(24*p*P0*age(10),1),sure99_after_10=next(MW/100 for MW in range(1200,0,-1) if need(MW/100)[0]<=24))
    O['at least one works after ten years']={n:round(1-(1-p)**n,4) for n in range(1,6)}
    for mg in (1.05,1.1,1.15): O[f'launch little by little, margin {mg}']=dict(zip(('launched_in_all','chance_kept'),steps(12,mg)))
    json.dump(O,open('reserve_out.json','w'),indent=1); print(json.dumps(O,indent=1))
