import numpy as np,json,sys,time
import ringhunt as R,synth as S
from multiprocessing import Pool
def null(a):
    i,sec=a;rng=np.random.default_rng([7,i,sec]);M=rng.uniform(.65,1.1);T=3600+2100*M
    d=S.reduced(S.star(rng,rng.uniform(22,60),M,M**.9,min(T,6000),sec));st=dict(M=M,R=M**.9,Teff=min(T,6000))
    z=R.ZTHR;R.ZTHR=0.;h=R.search(d,st)['best'][0];R.ZTHR=z;return sec,h['score'],h['period_min'],[w[:28] for w in h['against']]
if __name__=='__main__':
    n=int(sys.argv[1]);t=time.time()
    with Pool(2) as p: r=p.map(null,[(i,s) for i in range(n) for s in (1,3)],chunksize=20)
    out={}
    for s in (1,3):
        rr=[x for x in r if x[0]==s];z=np.sort([x[1] for x in rr]);u=np.quantile(z,.8);b=(z[z>u]-u).mean()
        out[f'{s} sectors']=dict(stars=n,score_quantiles={q:round(float(np.quantile(z,q)),2) for q in (.5,.9,.99,.999,1.)},tail_slope=round(float(b),3),
          score_for_1_false_alarm_in_100_surveys_of_1000=round(float(u+b*np.log(.2/1e-5)),2),over_17=int((z>17).sum()),over_17_not_explained=sum(x[1]>17 and not x[3] for x in rr),
          top=[(round(x[1],1),round(x[2],2),x[3]) for x in sorted(rr,key=lambda x:-x[1])[:6]])
    out['seconds']=round(time.time()-t);json.dump(out,open('calibrate.json','w'),indent=1);print(json.dumps(out,indent=1))
