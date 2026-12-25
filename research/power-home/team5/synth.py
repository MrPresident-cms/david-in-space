"""Harder fake TESS stars: white noise, granulation, sound waves (random, short-lived), spots, wheel dumps, jumps, single hits, gaps, clock of the
spacecraft against clock of the star. Also writes them as FITS files built like the SPOC files. Not real data: our idea of real data."""
import numpy as np
def star(rng,ppm1h=30.,M=1.,R=1.,Teff=5600,sectors=1,t0=2000.,nasty=True,signal=None):
    out=[];lat=rng.uniform(0,np.pi/2);ph=rng.uniform(0,6.28)
    for s in range(sectors):
        ts=t0+27.*s*(1 if s<2 else 13)+np.arange(0,26.,120/86400);n=len(ts)      # spacecraft time
        tc=499/86400*np.cos(lat)*np.cos(2*np.pi*ts/365.25+ph);t=ts+tc             # star time (barycentric)
        nu=np.fft.rfftfreq(n,120.)*1e6;psd=np.full(len(nu),2*ppm1h**2*3600e-6)    # ppm^2/muHz
        nm=3090*M/R**2*(Teff/5777)**-.5;a=3382*nm**-.609
        for bb in (.317*nm**.970,.948*nm**.992): psd+=2*np.sqrt(2)/np.pi*a*a/bb/(1+(nu/bb)**4)
        dnu=135*np.sqrt(M/R**3)
        for l,h in ((0,1),(1,1.5),(2,.5)):
            for k in range(8,40):
                f0=dnu*(k+l/2+1.45)-(9 if l==2 else 0)
                amp=3.*np.exp(-(f0-nm)**2/(2*(.12*nm)**2))*h**.5;g=1.
                psd+=amp**2/(np.pi*g/1.)/(1+(2*(nu-f0)/g)**2)*2
        y=np.fft.irfft(np.sqrt(psd*n/(2*120e-6)*.5)*(rng.normal(size=len(nu))+1j*rng.normal(size=len(nu))),n)
        P=rng.uniform(5,30);y+=rng.uniform(100,3000)*(np.sin(2*np.pi*t/P+ph)+.4*np.sin(4*np.pi*t/P))
        q=np.zeros(n,'i4')
        if nasty:
            for d in np.arange(rng.uniform(1,4),26,rng.choice([2.5,3.1,4.5,6.])):   # wheel dumps: flagged pictures, small jump and a relaxing tail
                i=int(d*720);q[i:i+4]|=32;x=ts-ts[0]-d;y+=np.where(x>0,rng.normal()*60*np.exp(-np.clip(x,0,None)/.08),0)+np.where(x>0,rng.normal()*40,0)
            k=rng.integers(0,n,12);y[k]+=rng.exponential(1500,12);y+=np.where(ts-ts[0]<.6,300*np.exp(-(ts-ts[0])/.15),0)
        if signal is not None: y=y+signal(t*86400,ts*86400,s)
        f=1e5*(1+1e-6*y);gap=(ts-ts[0]>12.4)&(ts-ts[0]<13.7);f[gap]=np.nan
        out.append(dict(ts=ts,t=t,tc=tc,f=f,q=q))
    return out
def reduced(o,BITS=17087):
    r=[]
    for d in o:
        ok=np.isfinite(d['f'])&((d['q']&BITS)==0);t=d['t'][ok];r.append(dict(t0=t[0],t=t-t[0],tc=d['tc'][ok].astype('f4'),f=d['f'][ok].astype('f4'),tic=0,sector=1))
    return r
def ringsignal(T,A,phase=0.,expo=120.): # A as fractions
    return lambda t,ts,s: -1e6*sum(a*np.sinc(k*expo/T)*np.cos(2*np.pi*k*(t/T+phase)) for k,a in enumerate(A,1))
def card(k,v,c=''):
    if isinstance(v,bool): s=f'{k:<8}= {"T" if v else "F":>20}'
    elif isinstance(v,str): s=f"{k:<8}= '{v:<8}'"
    else: s=f'{k:<8}= {v!r:>20}'
    return (s+(' / '+c if c else ''))[:80].ljust(80)
def hdr(cards):
    s=''.join(cards)+'END'.ljust(80);return s.ljust((len(s)+2879)//2880*2880).encode()
COL=[('TIME','D'),('TIMECORR','E'),('CADENCENO','J'),('SAP_FLUX','E'),('SAP_FLUX_ERR','E'),('SAP_BKG','E'),('SAP_BKG_ERR','E'),('PDCSAP_FLUX','E'),('PDCSAP_FLUX_ERR','E'),('QUALITY','J'),
     ('PSF_CENTR1','D'),('PSF_CENTR1_ERR','E'),('PSF_CENTR2','D'),('PSF_CENTR2_ERR','E'),('MOM_CENTR1','D'),('MOM_CENTR1_ERR','E'),('MOM_CENTR2','D'),('MOM_CENTR2_ERR','E'),('POS_CORR1','E'),('POS_CORR2','E')]
def fits(d,tic,sector):
    dt=np.dtype([(n,{'D':'>f8','E':'>f4','J':'>i4'}[c]) for n,c in COL]);a=np.zeros(len(d['t']),dt)
    a['TIME']=d['t'];a['TIMECORR']=d['tc'];a['CADENCENO']=np.arange(len(a));a['SAP_FLUX']=d['f'];a['PDCSAP_FLUX']=d['f'];a['QUALITY']=d['q'];a['PDCSAP_FLUX_ERR']=100.
    p=hdr([card('SIMPLE',True,'conforms to FITS standards'),card('BITPIX',8),card('NAXIS',0),card('EXTEND',True),card('OBJECT',f'TIC {tic}'),card('TICID',tic),card('SECTOR',sector)])
    c=[card('XTENSION','BINTABLE','marks the beginning'),card('BITPIX',8),card('NAXIS',2),card('NAXIS1',dt.itemsize),card('NAXIS2',len(a)),card('PCOUNT',0),card('GCOUNT',1),card('TFIELDS',len(COL))]
    for i,(n,t) in enumerate(COL,1): c+=[card(f'TTYPE{i}',n,'column / title'),card(f'TFORM{i}',t),card(f'TDISP{i}','E14.7')]
    c+=[card('EXTNAME','LIGHTCURVE'),card('TICID',tic),card('SECTOR',sector),card('EXPOSURE',20.2)];b=a.tobytes()
    ap=np.zeros((11,11),'>i4').tobytes();im=[card('XTENSION','IMAGE'),card('BITPIX',32),card('NAXIS',2),card('NAXIS1',11),card('NAXIS2',11),card('PCOUNT',0),card('GCOUNT',1)]
    pad=lambda x:x.ljust((len(x)+2879)//2880*2880,b'\0')
    return p+hdr(c)+pad(b)+hdr(im)+pad(ap)
