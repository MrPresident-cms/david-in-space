"""Which rings could TESS or Kepler see at all? Writes map.json, map.npz. Noise at 1 h per star is an ASSUMPTION (see NOISE)."""
import numpy as np,json
from ringmodel import *
aR1=lambda a:a*AU/RS
B=lambda lam,T:1/(np.exp(1.4388e-2/(lam*T))-1)
# name: (white noise ppm in 1 h, exposure min, observed hours). Values assumed from memory of published plots, NOT looked up; the program measures them per star.
NOISE={'TESS 120 s, 1 sector, Tmag 6':(25,2,600),'TESS 120 s, 1 sector, Tmag 8':(45,2,600),'TESS 20 s, 1 sector, Tmag 6':(20,1/3,600),
 'TESS 120 s, 26 sectors, Tmag 6':(25,2,26*600),'TESS 200 s images, 1 sector, Tmag 8':(45,200/60,600),'TESS 30 min images, 1 sector, Tmag 8':(45,30,600),
 'Kepler 1 min, 30 days, Kp 9.5':(38,1,700),'Kepler 1 min, 4 years, Kp 9.5 (few stars)':(38,1,32000),'Kepler 30 min, 4 years, Kp 9.5':(38,29.4,32000)}
def gran(nu): # Kallinger-type two-part granulation for a Sun-like star, ppm^2/muHz, nu in muHz (formula from memory)
    nm=3090.;a=3382*nm**-.609;o=0
    for bb in (.317*nm**.970,.948*nm**.992): o=o+2*np.sqrt(2)/np.pi*a*a/bb/(1+(nu/bb)**4)
    return o
def sigA(T_min,ppm1h,hours):
    nu=1e6/(T_min*60);psd=2*ppm1h**2*3600*1e-6+gran(nu)        # one sided, ppm^2/muHz
    return np.sqrt(psd/(hours*3600*1e-6))  # sd of a fitted amplitude
# check of sigA in the white case: must be ppm1h*sqrt(2/hours)
def evalcell(N,r_km,a,inst,bs=np.linspace(0.02,.98,25),K=20,asp=.866):
    ppm,te,H=NOISE[inst];aR=aR1(a);s=2*np.pi*aR/N;rho=r_km*1e3/RS;T=orbit(a)/N/60
    ks=np.arange(1,K+1);per=T/ks;vis=(per>2*te)&(per<24*60*13)
    sg=np.array([sigA(p,ppm,H) for p in per]);sm=np.abs(smear(te,T,ks));snr=[];amp=[]
    for b in bs:
        m,A=harmonics(s,rho,b,asp,K=K,ny=81);snr.append(np.sqrt(np.sum((1e6*A*sm/sg)[vis]**2)));amp.append(1e6*A[0])
    return np.array(snr),np.array(amp),T,s
if __name__=='__main__':
    # white check
    g=gran;gran=lambda nu:0*nu;print('sigA white check',sigA(30.,25,600),25*np.sqrt(2/600));gran=g
    print('with granulation, 29 min / 6 min / 3 h:',[round(float(sigA(t,25,600)),2) for t in (29,6,180)])
    lN=np.linspace(1,6,41);lr=np.linspace(-1,5.0,49);out={};arr={}
    for a in (.1,.565,1.):
        aR=aR1(a)
        fit=np.array([[2*.866*10**r*1e3/RS<=2*np.pi*aR/10**n for r in lr] for n in lN])
        res={}
        for inst in NOISE:
            D=np.zeros(fit.shape)
            for i,n in enumerate(lN):
                for j,r in enumerate(lr):
                    if fit[i,j] and r>2.5: D[i,j]=np.mean(evalcell(10**n,10**r,a,inst,bs=np.linspace(.03,.97,9))[0]>6.5)
            arr[f'{a}|{inst}']=D;ok=(D>=.5)&fit
            js=[lr[j] for i in range(len(lN)) for j in range(len(lr)) if ok[i,j]];ns=[lN[i] for i in range(len(lN)) for j in range(len(lr)) if ok[i,j]]
            res[inst]={'share of the possible map (log N, log size 0.1 km to 100,000 km), %':round(100*ok.sum()/fit.sum(),1),'smallest block radius km':round(10**min(js)) if js else None,'largest N':round(10**max(ns)) if ns else None}
        T=np.array([orbit(a)/10**n/60 for n in lN]);nc=np.array([10**n/(np.pi*aR) for n in lN]) # blocks in front at once
        arr[f'{a}|fit']=fit;arr[f'{a}|T']=T;arr[f'{a}|nc']=nc
        # already covered: planet searches = separate dips (nc<1), T between 0.5 d and 13 d; period catalogue = T 14.4 min..13 d with first harmonic above 0.1 of the 2-min scatter
        d='TESS 120 s, 1 sector, Tmag 6';ok=(arr[f'{a}|{d}']>=.5)&fit;pl=np.zeros_like(ok);ct=np.zeros_like(ok);ir=np.zeros(ok.shape)
        Teq=394*.5**.25/np.sqrt(a)
        for i,n in enumerate(lN):
            for j,r in enumerate(lr):
                if not fit[i,j]: continue
                rho=10**r*1e3/RS
                ir[i,j]=10**n*rho**2*.866*(2/np.pi)*B(22e-6,Teq)/B(22e-6,5772)
                if ok[i,j]:
                    pl[i,j]=nc[i]<1 and 720<T[i]<13*1440
                    amp=np.median(np.abs([1e6*harmonics(2*np.pi*aR/10**n,rho,b,ny=81)[1][0] for b in np.linspace(.03,.97,9)]))*abs(smear(2,T[i]))
                    ct[i,j]=14.4<T[i]<13*1440 and amp>.1*25*np.sqrt(30)
        arr[f'{a}|planet']=pl;arr[f'{a}|catalogue']=ct;arr[f'{a}|ir22']=ir
        n0=ok.sum();res['of the cells that one TESS sector sees (Tmag 6), %']={'separate dips, the normal planet search looks there':round(100*pl.sum()/n0),'peak high enough for the 2023 TESS period catalogue (0.01 to 13 d, power>0.005)':round(100*(ct&~pl).sum()/n0),'left over: too faint or faster than 14.4 min':round(100*(ok&~pl&~ct).sum()/n0),'also >20% too bright at 22 micron (all heat, black)':round(100*(ok&(ir>.2)).sum()/n0),'left over AND not bright at 22 micron':round(100*(ok&~pl&~ct&(ir<.2)).sum()/n0)}
        res['chance to be seen edge on, %']=round(100/aR,2);res['block temperature K, black']=round(Teq);out[f'{a} au']=res
    json.dump(out,open('map.json','w'),indent=1);np.savez_compressed('map.npz',lN=lN,lr=lr,**arr);print(json.dumps(out,indent=1))
