#!/usr/bin/env python3
"""ringhunt.py - look for the steady flicker of a ring of equal blocks in front of a star, in public TESS 2-minute light curves.

Needs: Python 3.9 or newer and numpy. Nothing else. Runs on a normal PC.

  python3 ringhunt.py selftest                 1 minute, no internet: hides fake rings in fake stars, looks for them
  python3 ringhunt.py list  --stars 200        asks MAST (public archive) for the star list, by the rule below
  python3 ringhunt.py run   --stars 200        downloads, searches, writes results.json and results.csv; stop and restart at will
  python3 ringhunt.py run   --folder DIR       searches *_lc.fits files that you already have, no internet

Traffic: about 2 MB for each star and sector (200 stars x 3 sectors: about 1.2 GB). Each file is deleted after reading;
about 0.3 MB for each stays on disk in ringhunt_data/cache (200 x 3: about 0.2 GB). At most 2 downloads at a time.

THE RULE FOR THE STARS (fixed on 24 Dec 2026, before any real light curve was seen by this program):
  TESS Input Catalog, objType STAR, lumclass DWARF, 4000 <= Teff <= 6000 K, 4.2 <= logg <= 4.8, 0.5 <= rad <= 1.3,
  5.5 <= Tmag <= 8.0, contratio <= 0.05, sorted by Tmag, then by ID. The first --stars of them that have 2-minute SPOC files.
  Of each star the first 3 sectors. No star is taken out afterwards. Cool dwarfs are chosen because the common stars
  that pulse sharply within minutes to hours (delta Scuti, SX Phoenicis, roAp, white dwarfs, hot subdwarfs) are not cool dwarfs.

WORDS: "open" means only: the simple tests here did not explain the peak. It is NOT a discovery. Take every one for noise,
a double star or an instrument until an astronomer has shown otherwise. An empty result is a result: it is written down too."""
import sys,os,json,time,argparse,hashlib,csv,glob,urllib.request,urllib.parse,urllib.error
from concurrent.futures import ThreadPoolExecutor
import numpy as np
VERSION='1.0'
RULE=dict(Teff=(4000,6000),logg=(4.2,4.8),rad=(.5,1.3),Tmag=(5.5,8.0),contratio=(0,.05));SECTORS=3
MAST=os.environ.get('RINGHUNT_MAST','https://mast.stsci.edu')          # only the test changes this
DT=30.;NFFT=2**19;TMIN,TMAX=245.,6*3600.;WIN=.5;EXPO=120.              # s, bins, s, d, s
ZTHR=24.0                                                              # score needed; from 1,800 fake quiet stars: 0 false alarms, see calibrate.json
BITS=17087                                                             # quality flags that throw a picture away
G,MSUN,RSUN,AU=6.674e-11,1.989e30,6.957e8,1.495979e11

# ---------- FITS, only what a TESS light curve needs ----------
def read_fits(raw,ext=1):
    "returns header and columns of the ext-th extension (binary table, simple columns only)"
    pos=0
    for n in range(ext+1):
        h={}
        while True:
            block=raw[pos:pos+2880].decode('ascii','replace');pos+=2880
            if len(block)<2880: raise ValueError('file too short')
            end=False
            for i in range(0,2880,80):
                c=block[i:i+80];k=c[:8].strip()
                if k=='END': end=True;break
                if c[8:10]=='= ':
                    v=c[10:].strip()
                    if v.startswith("'"): v=v[1:].split("'")[0].strip()
                    else:
                        v=v.split('/')[0].strip()
                        try: v={'T':True,'F':False}[v] if v in 'TF' and v else (int(v) if v.lstrip('+-').isdigit() else float(v))
                        except ValueError: pass
                    h.setdefault(k,v)
            if end: break
        nax=h.get('NAXIS',0);size=abs(h.get('BITPIX',8))//8*h.get('GCOUNT',1) if nax else 0
        dim=1
        for a in range(1,nax+1): dim*=h[f'NAXIS{a}']
        size*=dim+h.get('PCOUNT',0) if nax else 0
        if n<ext: pos+=(size+2879)//2880*2880
    code={'L':'S1','B':'u1','I':'>i2','J':'>i4','K':'>i8','E':'>f4','D':'>f8','A':'S'};dt=[]
    for i in range(1,h['TFIELDS']+1):
        f=str(h[f'TFORM{i}']);r=''.join(x for x in f if x.isdigit());t=f[len(r):][0];r=int(r or 1)
        name=str(h.get(f'TTYPE{i}',f'C{i}'))
        if t not in code: raise ValueError('column type '+f)
        dt.append((name,'S%d'%r) if t=='A' else ((name,code[t]) if r==1 else (name,code[t],(r,))))
    dt=np.dtype(dt)
    if dt.itemsize!=h['NAXIS1']: raise ValueError('row length does not fit')
    return h,np.frombuffer(raw,dt,h['NAXIS2'],pos)
def reduce_fits(raw):
    h,d=read_fits(raw)
    f=d['PDCSAP_FLUX'].astype('f8');t=d['TIME'].astype('f8');ok=np.isfinite(f)&np.isfinite(t)&((d['QUALITY'].astype('i8')&BITS)==0)
    return dict(t0=np.float64(t[ok][0]),t=(t[ok]-t[ok][0]).astype('f8'),tc=d['TIMECORR'][ok].astype('f4'),f=f[ok].astype('f4'),
                tic=int(h.get('TICID',0) or 0),sector=int(h.get('SECTOR',0) or 0))

# ---------- the forward model: a ring of equal blocks (Fourier series, straight path) ----------
_th=(np.arange(400)+.5)*np.pi/400
def _j1(z): return np.cos(_th-np.multiply.outer(z,np.sin(_th))).mean(-1)
def ring(s,rho,b,asp=.866,u1=.4,u2=.26,K=3,ny=61):
    "spacing s, block half height rho, height b of the path, all in star radii: mean dimming and A_1..A_K (fractions of the light)"
    t=(np.arange(ny)+.5)/ny*2-1;y=b+rho*t;w=asp*rho*np.sqrt(1-t*t);dy=2*rho/ny;tot=np.pi*(1-u1/3-u2/6)
    c=np.sqrt(np.clip(1-y*y,0,None));a0=1-u1-u2;a1=u1+2*u2;A=[]
    for k in range(1,K+1):
        q=2*np.pi*k/s;z=q*c
        ch=a0*2*np.sin(z)/q+a1*np.pi*c*_j1(z)/q-u2*4*(np.sin(z)-z*np.cos(z))/q**3
        A.append(2/(s*tot)*np.sum(ch*2*np.sin(q*w)/q)*dy)
    return float(np.sum((a0*2*c+a1*np.pi*c*c/2-u2*4*c**3/3)*2*w)*dy/(s*tot)),np.array(A)
def design(a_au,r_km,fill,M=1.,R=1.):
    "a ring at a_au with blocks of radius r_km that fill this share of the length of the circle: N, beat (s), s, rho"
    a=a_au*AU;s=2*.866*r_km*1e3/fill;N=round(2*np.pi*a/s);s=2*np.pi*a/N
    return N,2*np.pi*np.sqrt(a**3/(G*M*MSUN))/N,s/(R*RSUN),r_km*1e3/(R*RSUN)

# ---------- search ----------
def clean(d):
    "flux to ppm, slow changes out (two running means of half a day), single bright outliers out. Keeps exposures as they are."
    t,f,tc=d['t'],d['f'].astype('f8'),d['tc'].astype('f8');cut=np.r_[0,np.where(np.diff(t)>.2)[0]+1,len(t)];T,Y,C=[],[],[]
    for a,b in zip(cut[:-1],cut[1:]):
        if b-a<.8*WIN*86400/EXPO: continue
        x=t[a:b];y=1e6*(f[a:b]/np.median(f[a:b])-1);c=tc[a:b]
        for rep in range(2):
            z=y.copy()
            for _ in range(2):
                cs=np.r_[0,np.cumsum(z)];i=np.searchsorted(x,x-WIN/2);j=np.searchsorted(x,x+WIN/2);z=z-(cs[j]-cs[i])/(j-i)
            m=1.4826*np.median(np.abs(z-np.median(z)));k=(z<4.5*m)&(z>-8*m)
            if rep==0: x,y,c=x[k],y[k],c[k]
        T.append(x[k]);Y.append(z[k]);C.append(c[k])
    if not T: return None
    return np.concatenate(T)*86400,np.concatenate(Y),np.concatenate(C)*86400
def power(t,y):
    "power on the common frequency grid j/(NFFT*DT), divided by the running noise level: pure noise gives an exponential law with mean 1"
    g=np.bincount(np.round(t/DT).astype(int)%NFFT,y,NFFT);n=int(NFFT*DT/(2*EXPO));p=np.abs(np.fft.rfft(g)[:n])**2
    B=500;m=len(p)//B;q=np.median(p[:m*B].reshape(m,B),1)/np.log(2);x=(np.arange(m)+.5)*B
    bg=np.exp(np.interp(np.arange(len(p)),x,np.log(np.maximum(q,1e-30))));return p/bg,bg
def lnsf(x,k):
    "-ln of the chance that the sum of k unit exponentials is above x"
    x=np.asarray(x,'f8');s=np.ones_like(x);t=np.ones_like(x)
    for i in range(1,k): t=t*x/i;s=s+t
    return x-np.log(s)
def score(P,S):
    "best of: first harmonic alone, 1+2, 1+2+3 (summed over sectors)"
    n=len(P);lo,hi=int(NFFT*DT/TMAX),min(n-1,int(NFFT*DT/TMIN));j=np.arange(lo,hi);Z=[lnsf(P[j],S)]
    acc=P[j].copy()
    for k in (2,3):
        i=k*j;ok=i<n;acc=acc+np.where(ok,P[np.minimum(i,n-1)],0);Z.append(np.where(ok,lnsf(acc,k*S),-1))
    Z=np.array(Z)-np.log(3);return j,Z.max(0),Z.argmax(0)+1
def amp(t,y,f):
    "least squares: complex amplitude (c - i s) and its error from the scatter"
    a=2*np.pi*f*t;X=np.c_[np.cos(a),np.sin(a),np.ones_like(t)];q,*_=np.linalg.lstsq(X,y,rcond=None);r=y-X@q
    return q[0]-1j*q[1],r.std()*np.sqrt(2/len(t))
def refine(secs,f0,key=0):
    "best frequency near f0, sum over sectors"
    df=1/(NFFT*DT)
    for w in (1.5,.1):                       # coarse, then fine around the best
        F=f0+np.linspace(-w,w,31)*df;v=np.zeros(31)
        for s in secs:
            x=s[0] if key==0 else s[0]-(s[2]-s[2][0]);v+=np.array([abs(np.exp(-2j*np.pi*f*x)@s[1])**2/(len(x)*s[1].var()) for f in F])
        f0=F[v.argmax()]
    return f0,v.max()
def vet(secs,f,star):
    "simple tests of one peak. returns list of reasons why it is NOT a ring candidate, and the numbers"
    why=[];o={};T=1/f;f,pb=refine(secs,f);_,ps=refine(secs,f,1);o.update(period_min=T/60,power_star_time=pb,power_spacecraft_time=ps)
    if ps>pb+4: why.append('follows the clock of the spacecraft, not of the star')
    A=[amp(s[0],s[1],f) for s in secs];a1=np.array([abs(a[0]) for a in A]);e=np.array([a[1] for a in A])
    w=np.sum(a1/e**2)/np.sum(1/e**2);o['flicker_ppm']=w/abs(np.sinc(EXPO/T));o['flicker_error_ppm']=1/np.sqrt(np.sum(1/e**2))
    o['height_changes_chi2']=[float(np.sum(((a1-w)/e)**2)),len(a1)-1]
    if len(a1)>1 and lnsf_chi(o['height_changes_chi2'][0],len(a1)-1)>8 and np.sqrt(np.mean((a1-w)**2))>.1*w: why.append('height changes from sector to sector')
    c2=0;n2=0
    for s,(aa,_) in zip(secs,A):
        for q in np.array_split(np.arange(len(s[0])),4):
            z,er=amp(s[0][q],s[1][q],f);c2+=abs(z-aa)**2/(er**2+(.03*abs(aa))**2);n2+=2
        n2-=2
    o['steady_chi2']=[float(c2),n2]
    if lnsf_chi(c2,n2)>8: why.append('not steady within a sector (height or beat drifts)')
    for name,per in (('30 min images',1800.),('10 min images',600.),('200 s images',200.),('one hour',3600.),('spare 2 min x 4',480.)):
        if abs(f-1/per)<1.5/(27*86400): why.append('on a line of the camera clock: '+name)
    P=star['P'];S=star['S'];n=len(P);loc=lambda x:P[max(int(x*NFFT*DT)-3,0):int(x*NFFT*DT)+4].max() if x*NFFT*DT<n-4 else 0.
    o['harmonics_power']=[float(loc(k*f)) for k in (1,2,3,4)];o['half_power']=float(loc(f/2)) if f/2>2/86400 else 0.
    if f/2>2/86400 and lnsf(o['half_power'],S)>10: why.append('strong peak at twice the period too: looks like a double star')
    if o['harmonics_power'][1]>o['harmonics_power'][0]: why.append('second harmonic stronger than the first: looks like a double star (a few rings do this too)')
    if lnsf(o['harmonics_power'][1],S)>12: # time symmetry: 2nd harmonic in step or in counter-step with the first
        dv=[];ew=[]
        for s in secs:
            z1,e1=amp(s[0],s[1],f);z2,e2=amp(s[0],s[1],2*f);dv.append((np.angle(z2)-2*np.angle(z1)+np.pi/2)%np.pi-np.pi/2);ew.append(np.hypot(2*e1/abs(z1),e2/abs(z2)))
        o['time_symmetry_rad']=[float(x) for x in dv];o['time_symmetry_error']=[float(x) for x in ew]
        if np.sum((np.array(dv)/np.maximum(ew,.05))**2)>16+len(dv): why.append('rise and fall differ: a ring must look the same backwards in time')
    M,R,Te=star['M'],star['R'],star['Teff'];num=3090*M/R**2*(Te/5777)**-.5*1e-6;o['stellar_wave_centre_min']=1/num/60
    if .5*num<f<1.7*num: why.append('where the star itself rings (sound waves)')
    rmin=R*RSUN*np.sqrt(o['flicker_ppm']*1e-6/.25);v=2*.866*rmin/T;o['smallest_block_radius_km']=rmin/1e3;o['slowest_speed_km_s']=v/1e3
    if v>np.sqrt(G*M*MSUN/(.02*AU)): why.append('too strong: blocks would touch each other on every orbit wider than 0.02 au')
    return why,o
def lnsf_chi(x,k):
    "-ln chance for chi square x with k degrees (odd k: rounded up, a little too kind)"
    return float(lnsf(np.array(x/2),max(1,(k+1)//2)))
def xthr(S):
    x=np.linspace(0,400,40001);return float(np.interp(ZTHR+np.log(3),lnsf(x,S),x))
def limits(secs,bgs,S):
    "flicker (ppm, before exposure smearing) that is found with 95% certainty, for a set of beats"
    x0=xthr(S);lam=np.linspace(0,600,60001);need=lam[np.argmax(lam-1.645*np.sqrt(2*lam+S)+S>x0)];out={}
    for m in (4.5,6,8,10,15,20,29,45,60,90,120,180,300):
        j=int(NFFT*DT/(m*60));g=sum(len(s[0])**2/4/b[j] for s,b in zip(secs,bgs));out[m]=float(np.sqrt(need/g)/abs(np.sinc(EXPO/(m*60)))/.97)
    return out
def search(data,star):
    secs=[x for x in map(clean,data) if x is not None and len(x[0])>5000]
    if not secs: return None
    pb=[power(s[0],s[1]) for s in secs];n=min(len(p[0]) for p in pb);P=sum(p[0][:n] for p in pb);S=len(secs)
    j,Z,m=score(P,S);star=dict(star,P=P,S=S);hits=[];Z2=Z.copy()
    for _ in range(3):
        i=int(Z2.argmax())
        if Z2[i]<ZTHR and hits: break
        f=j[i]/(NFFT*DT);h=dict(score=float(Z2[i]),harmonics_used=int(m[i]),period_min=1/f/60,freq_per_day=f*86400)
        if Z2[i]>=ZTHR: h['against'],h['numbers']=vet(secs,f,star)
        hits.append(h);fj=j/(NFFT*DT)
        for r in (1/3,.5,2/3,1,1.5,2,3): Z2[np.abs(fj-r*f)<4/(27*86400)*max(1,(h['score']/ZTHR)**.5)]=0
        if Z2[i]>=ZTHR or len(hits)==1 and hits[0]['score']<ZTHR: 
            if hits[0]['score']<ZTHR: break
    return dict(sectors=S,scatter_2min_ppm=[float(s[1].std()) for s in secs],best=hits,limit95_ppm=limits(secs,[p[1] for p in pb],S))
def inject(d,T,A,phase,exposure=EXPO):
    "multiplies a real or fake light curve with a ring flicker: A = harmonics (fractions), T beat in s"
    m=np.zeros(len(d['t']))
    for k,a in enumerate(A,1): m+=a*np.sinc(k*exposure/T)*np.cos(2*np.pi*k*((d['t']+float(d['t0'])-1300.)*86400/T+phase))
    return dict(d,f=(d['f']*(1-m)).astype('f4'))

# ---------- the archive ----------
def http(url,data=None,tries=5):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,data,{'User-Agent':'ringhunt/'+VERSION}),timeout=120) as r: return r.read()
        except (urllib.error.URLError,OSError) as e:
            if getattr(e,'code',0) in (400,404) or k==tries-1: raise
            time.sleep(3*2**k)
def mast(service,params,size=5000):
    rows=[];page=1
    while True:
        q=dict(service=service,params=params,format='json',pagesize=size,page=page,removenullcolumns=False)
        while True:
            r=json.loads(http(MAST+'/api/v0/invoke',('request='+urllib.parse.quote(json.dumps(q))).encode()))
            if r.get('status')!='EXECUTING': break
            time.sleep(3)
        if r.get('status')=='ERROR': raise RuntimeError(r.get('msg'))
        rows+=r.get('data',[])
        if len(r.get('data',[]))<size: return rows
        page+=1
def star_list(path,n):
    if os.path.exists(path):
        L=json.load(open(path))
        if L['asked']>=n: return L['stars'][:n]
    flt=[dict(paramName=k,values=[dict(min=a,max=b)]) for k,(a,b) in RULE.items()]+[dict(paramName='objType',values=['STAR']),dict(paramName='lumclass',values=['DWARF'])]
    c=mast('Mast.Catalogs.Filtered.Tic.Rows',dict(columns='ID,ra,dec,Tmag,Teff,logg,rad,mass,contratio,lumclass,objType',filters=flt))
    c=sorted({int(r['ID']):r for r in c if r.get('rad') and r.get('mass')}.values(),key=lambda r:(r['Tmag'],int(r['ID'])));stars=[]
    print(len(c),'stars obey the rule')
    for i in range(0,len(c),50):
        ids=[str(r['ID']) for r in c[i:i+50]];files={}
        for o in mast('Mast.Caom.Filtered',dict(columns='target_name,sequence_number,dataURL,t_exptime,provenance_name',filters=[dict(paramName='obs_collection',values=['TESS']),
              dict(paramName='dataproduct_type',values=['timeseries']),dict(paramName='target_name',values=ids)])):
            u=str(o.get('dataURL') or '')
            if u.endswith('_lc.fits') and 'fast' not in u and '/hlsp' not in u.lower() and abs(float(o.get('t_exptime') or 0)-120)<1: files.setdefault(str(o['target_name']),set()).add((int(o['sequence_number']),u))
        for r in c[i:i+50]:
            g=sorted(files.get(str(r['ID']),()))[:SECTORS]
            if g: stars.append(dict(tic=int(r['ID']),Tmag=r['Tmag'],Teff=r['Teff'],R=r['rad'],M=r['mass'],files=[u for _,u in g]))
        print('  looked at',min(i+50,len(c)),'stars,',len(stars),'have 2-minute files',flush=True)
        if len(stars)>=n: break
    L=dict(rule={k:list(v) for k,v in RULE.items()},made=time.strftime('%Y-%m-%d'),asked=n,obeying=len(c),stars=stars[:n])
    L['sha256_of_ids']=hashlib.sha256(','.join(str(s['tic']) for s in stars[:n]).encode()).hexdigest();save(path,L);return stars[:n]
def save(path,o):
    with open(path+'.tmp','w') as f: json.dump(o,f,indent=1)
    os.replace(path+'.tmp',path)
def fetch(uri,cache):
    p=os.path.join(cache,os.path.basename(uri)[:-5]+'.npz')
    if not os.path.exists(p):
        d=reduce_fits(http(MAST+'/api/v0.1/Download/file?uri='+urllib.parse.quote(uri,safe=':/')))
        with open(p+'.part','wb') as f: np.savez(f,**d)
        os.replace(p+'.part',p)
    with np.load(p) as z: return {k:z[k] for k in z.files}

# ---------- summary ----------
REF=[(a,r) for a in (.1,.3,.565,1.) for r in (10000,25000,50000)]
def summary(R):
    "honest limit: which share of such stars can still have such a ring, if none was found"
    out=[];bs=(np.arange(40)+.5)/40;cache={}
    for a,r in REF:
        w=0
        for s in R:
            if not s.get('limit95_ppm'): continue
            N,T,sp,rho=design(a,r,.72,s['M'],s['R']);L=s['limit95_ppm'];x=np.array([float(k) for k in L]);y=np.array(list(L.values()),'f8')
            if not x[0]<=T/60<=x[-1]: continue
            k=(a,r,round(s['R'],1),round(s['M'],1))
            if k not in cache: cache[k]=np.array([1e6*abs(ring(sp,rho,b)[1][0]) for b in bs])
            w+=RSUN*s['R']/(a*AU)*np.mean(cache[k]>np.interp(T/60,x,y))
        N,T,sp,rho=design(a,r,.72)
        out.append(dict(orbit_au=a,block_radius_km=r,blocks=N,beat_min_for_the_sun=round(T/60,1),rings_expected_if_every_star_had_one=round(w,3),
            share_of_stars_with_such_a_ring_below=('no limit (needs more stars)' if w<3 else f'{300/w:.0f}% (95% certain, and only if no peak at all, explained ones included, was found at that beat)')))
    return out
def common(R):
    "the same beat in several different stars is the camera, not the stars"
    H=[(h['freq_per_day'],s['tic'],h) for s in R for h in s.get('best',[]) if h['score']>=ZTHR]
    for f,t,h in H:
        o={u for g,u,_ in H if u!=t and abs(f-g)<2/27};msg='the same beat in other stars of this run'
        if len(o)>=max(2,.01*len(R)) and msg not in h['against']: h['against'].append(msg)
def main():
    ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('what',choices=['selftest','list','run']);ap.add_argument('--stars',type=int,default=200);ap.add_argument('--folder');ap.add_argument('--out',default='ringhunt_data')
    ap.add_argument('--inject',type=int,default=0,help='hide this many fake rings in the real light curves and count how many come back');z=ap.parse_args()
    if z.what=='selftest': return selftest()
    cache=os.path.join(z.out,'cache');os.makedirs(cache,exist_ok=True);resf=os.path.join(z.out,'results.json');done={}
    if os.path.exists(resf): done={s['tic']:s for s in json.load(open(resf))['stars'] if 'error' not in s}
    if z.folder:
        g={}
        for p in sorted(glob.glob(os.path.join(z.folder,'*_lc.fits'))):
            try: d=reduce_fits(open(p,'rb').read())
            except Exception as e: print('cannot read',p,e);continue
            g.setdefault(d['tic'],[]).append(d)
        stars=[dict(tic=k,Tmag=None,Teff=5500,R=1.,M=1.,data=v) for k,v in g.items()]
    else:
        stars=star_list(os.path.join(z.out,'stars.json'),z.stars)
        if z.what=='list': print(len(stars),'stars in',os.path.join(z.out,'stars.json'));return
    R=[];t0=time.time();rng=np.random.default_rng(20261224);tests=[]
    def get(s):
        try: return [fetch(u,cache) for u in s['files']]
        except Exception as e: return repr(e)
    with ThreadPoolExecutor(2) as ex:
        todo=[s for s in stars if s['tic'] not in done];R=[done[s['tic']] for s in stars if s['tic'] in done]
        for lo in range(0,len(todo),8):       # 8 stars at a time, so little waits in memory
            part=todo[lo:lo+8];got=[s['data'] if 'data' in s else ex.submit(get,s) for s in part]
            for s,g in zip(part,got):
                d=g if isinstance(g,list) else g.result();r={k:s[k] for k in ('tic','Tmag','Teff','R','M')}
                try: r.update(search(d,s) or dict(error='too little data')) if isinstance(d,list) else r.update(error=d)
                except Exception as e: r.update(error=repr(e))
                if len(tests)<z.inject and r.get('best') and r['best'][0]['score']<ZTHR: # fake rings in real noise
                    a=10**rng.uniform(-1,0);rk=10**rng.uniform(4,4.7);N,T,sp,rho=design(a,rk,.72,s['M'],s['R'])
                    if 300<T<18000:
                        A=ring(sp,rho,rng.uniform(0,.95))[1];q=search([inject(x,T,A,.3) for x in d],s);L=r['limit95_ppm'];lim=float(np.interp(T/60,list(L),list(L.values())))
                        tests.append(dict(tic=s['tic'],beat_min=T/60,flicker_ppm=abs(A[0])*1e6,limit95_ppm=lim,found=any(h['score']>=ZTHR and min(abs(h['period_min']/(T/60)*k-1) for k in (1,2,3))<.003 for h in q['best'])))
                R.append(r)
            common(R);o=[dict(tic=s['tic'],**h) for s in R for h in s.get('best',[]) if h['score']>=ZTHR];ok=[s for s in R if 'error' not in s]
            save(resf,dict(program='ringhunt '+VERSION,threshold=ZTHR,searched=len(ok),failed=len(R)-len(ok),peaks_over_threshold=len(o),
                open_peaks_take_them_for_noise=[h for h in o if not h['against']],explained_peaks=[h for h in o if h['against']],
                limits_if_nothing_was_found=summary(ok),fake_rings_hidden_in_real_noise=tests,stars=R))
            print(f'{len(R)}/{len(stars)} stars, {len(o)} peaks, {sum(not h["against"] for h in o)} open, {time.time()-t0:.0f} s',flush=True)
    with open(os.path.join(z.out,'results.csv'),'w',newline='') as f:
        w=csv.writer(f);w.writerow(['tic','sectors','best_score','period_min','limit_ppm_at_29_min','against_a_ring'])
        for s in R:
            if 'error' in s: w.writerow([s['tic'],0,'','','',s['error']]);continue
            h=s['best'][0];w.writerow([s['tic'],s['sectors'],round(h['score'],2),round(h['period_min'],4),round(s['limit95_ppm'].get(29,s['limit95_ppm'].get('29',0)),1),'; '.join(h.get('against',['below the threshold: noise']))or 'open, take it for noise'])
    print('written:',resf)
def fake(rng,ppm1h=30.,days=26.,t0=2000.):
    "simple fake star: white noise, slow drift, a gap. The harder fake stars are in synth.py"
    t=np.arange(0,days,EXPO/86400);t=t[(t<12.5)|(t>13.8)];w=rng.normal(size=len(t))*ppm1h*np.sqrt(30)+800*np.sin(2*np.pi*t/9+rng.uniform(0,6))
    return dict(t0=t0,t=t,tc=(.004*np.cos(2*np.pi*t/365+1)).astype('f4'),f=(1e5*(1+1e-6*w)).astype('f4'),tic=0,sector=1)
def selftest():
    rng=np.random.default_rng(5);star=dict(M=1.,R=1.,Teff=5700,tic=0);n0=n1=n2=0;t0=time.time()
    for i in range(20): n0+=search([fake(rng)],star)['best'][0]['score']>=ZTHR
    N,T,s,rho=design(.565,25000,.72);print(f'ring: {N} blocks, 50,000 km wide, beat {T/60:.2f} min')
    for i in range(20):
        A=ring(s,rho,rng.uniform(0,.8))[1];h=search([inject(fake(rng),T,A,rng.uniform())],star)['best'][0];ok=h['score']>=ZTHR and abs(h['period_min']*60/T-1)<.002;n1+=ok;n2+=ok and not h['against']
    print(f'20 stars without a ring: {n0} false alarms (should be 0)\n20 stars with a ring: {n1} found, {n2} pass all tests (should be 15 or more)\n{(time.time()-t0)/40:.2f} s for each star and sector')
    return 0 if n0==0 and n1>=15 else 1
if __name__=='__main__': sys.exit(main())
