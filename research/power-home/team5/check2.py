"""Second, independent way: no FFT, no time grid. A direct sum over the raw times for every beat (classical periodogram), slow changes taken out
with cosines instead of running means, noise level from 60 slices. Same fake stars, both programs, who finds what? Also: is the promised 95% limit true?"""
import numpy as np,json
import ringhunt as R,synth as S
def ls(d):
    t=d['t']*86400;y=d['f'].astype('f8');Y=np.zeros_like(y);cut=np.r_[0,np.where(np.diff(t)>.2*86400)[0]+1,len(t)]
    for a,b in zip(cut[:-1],cut[1:]):
        u=(t[a:b]-t[a:b].mean())/(t[b-1]-t[a]);k=y[a:b]/np.median(y[a:b])*1e6;nb=max(4,int((t[b-1]-t[a])/86400/.35)) # another way to flatten: cosines
        X=np.cos(np.pi*np.arange(nb)*((t[a:b]-t[a])/(t[b-1]-t[a]))[:,None]);w=np.ones(b-a,bool)
        for _ in range(3): q,*_=np.linalg.lstsq(X[w],k[w],rcond=None);r=k-X@q;w=np.abs(r)<4.5*r[w].std()
        r[~w]=0;Y[a:b]=r
    f=np.arange(1/21600,1/245,1/(2.5*26*86400));t=t-t[0];st=np.exp(-2j*np.pi*(f[1]-f[0])*t);p=np.zeros(len(f));w=np.exp(-2j*np.pi*f[0]*t)*Y
    for i in range(len(f)): p[i]=abs(w.sum())**2;w*=st
    z=p/(len(t)*Y.var());loc=np.array([np.median(x)/np.log(2) for x in np.array_split(z,60)]);z=z/np.interp(np.arange(len(z)),(np.arange(60)+.5)*len(z)/60,loc);i=z.argmax();return z[i]-0,1/f[i]
if __name__=='__main__':
    rng=np.random.default_rng(99);st=dict(M=1.,R=1.,Teff=5600);rows=[]
    for i in range(300):
        o=S.star(rng,rng.uniform(25,50));base=S.reduced(o)[0];r0=R.search([base],st);kind=i%3   # 0: none, 1: at 0.6 of the limit, 2: at the promised limit
        T=np.exp(rng.uniform(np.log(300),np.log(15000)));L=r0['limit95_ppm'];lim=np.exp(np.interp(np.log(T/60),np.log(list(L)),np.log(list(L.values()))))
        A=[0,.6,1][kind]*lim;d=R.inject(base,T,[1e-6*A],rng.uniform()) if A else base
        h=R.search([d],st)['best'][0];z,Tb=ls(d);ok=lambda x:abs(x/T-1)<.003
        rows.append(dict(kind=['none','0.6 x limit','at the limit'][kind],T=T/60,ppm=A,ringhunt=[h['score'],h['period_min']],hunt_hit=bool(h['score']>=R.ZTHR and ok(h['period_min']*60)),lomb=[float(z),Tb/60],lomb_hit=bool(z>=R.ZTHR and ok(Tb)),
            false_ringhunt=bool(h['score']>=R.ZTHR and not ok(h['period_min']*60)),false_lomb=bool(z>=R.ZTHR and not ok(Tb))))
    s={k:dict(n=sum(r['kind']==k for r in rows),**{q:sum(r[q] for r in rows if r['kind']==k) for q in ('hunt_hit','lomb_hit','false_ringhunt','false_lomb')}) for k in ('none','0.6 x limit','at the limit')}
    json.dump(dict(summary=s,rows=rows),open('check2.json','w'),indent=1);print(json.dumps(s,indent=1))
