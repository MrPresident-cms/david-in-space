"""Hour-by-hour SYNTHETIC year for 3 places + cheapest-system solver (LP). Weather is invented, but every month is
scaled to published monthly values. Imported by calc.py."""
import numpy as np, scipy.sparse as sp
from scipy.optimize import linprog
ML=np.array([31,28,31,30,31,30,31,31,30,31,30,31]); MON=np.repeat(np.arange(12),ML*24); DAY=np.repeat(np.arange(365),24); HR=np.tile(np.arange(24),365)
PL={ # sunshine hours a month: published; PV kWh/kWp a month: published PVGIS table (Spain only)
 'Southern Spain':dict(lat=37.18,pv=np.array([1134.6,1151.6,1405.7,1434.6,1589.6,1641.9,1719.1,1681.7,1464.5,1337.2,1083.1,1121.5])/10,wind=.25,south=False),
 'Cluj-Napoca':dict(lat=46.77,sun=[65,100,155,185,240,255,275,265,195,160,90,50],wind=.22,south=2400),
 'Brussels':dict(lat=50.85,sun=[59.1,72.9,125.8,171.3,198.3,199.3,203.2,192.4,154.5,112.6,65.8,48.6],wind=.25,south=1700)}
AB=(.21,.52) # Angstrom H/H0=a+b*n/N ; fitted by calc.py against Uccle Dec, Jan and year
def geo(lat):
    n=DAY+1; d=np.radians(23.45*np.sin(2*np.pi*(284+n)/365)); w=np.radians(15*(HR+.5-12)); L=np.radians(lat)
    sz=np.maximum(np.sin(L)*np.sin(d)+np.cos(L)*np.cos(d)*np.cos(w),0); I0=1361*(1+.033*np.cos(2*np.pi*n/365))
    return d,w,L,sz,I0
def monthly_ghi(sun,lat,ab=AB):
    d,w,L,sz,I0=geo(lat); H0=np.bincount(MON,I0*sz)/1000
    N=np.array([np.degrees(2*np.arccos(-np.tan(L)*np.tan(d[MON==m][::24])))/15 for m in range(12)],dtype=object); N=np.array([x.sum() for x in N])
    return H0*(ab[0]+ab[1]*np.array(sun)/N),H0,N
def year(name,seed,ab=AB):
    p=PL[name]; r=np.random.default_rng(seed); d,w,L,sz,I0=geo(p['lat'])
    # daily weather: slow (3 days) shared weather x ; clear or cloudy days, monthly mean fixed afterwards
    e=r.normal(size=(2,365)); x=np.zeros((2,365))
    for i in range(1,365): x[:,i]=.65*x[:,i-1]+np.sqrt(1-.65**2)*e[:,i]
    from scipy.stats import norm
    u=norm.cdf(x[0]); H0d=np.bincount(DAY,I0*sz)/1000; md=MON[::24]
    if 'sun' in p: G,H0,N=monthly_ghi(p['sun'],p['lat'],ab); kt=G/H0
    else: kt=np.array([.50,.53,.56,.57,.60,.65,.68,.66,.61,.56,.51,.48])  # only the shape inside a day/month; month totals come from PVGIS
    k=np.zeros(365)
    for m in range(12):
        i=md==m; lo,hi=.07,.74; g=(kt[m]-lo)/(hi-lo); a=2.0*g/(1-g) if g<.5 else 2.0; b=2.0 if g<.5 else 2.0*(1-g)/g
        a,b=max(a*.6,.3),max(b*.6,.3); from scipy.stats import beta
        rk=np.argsort(np.argsort(u[i])); q=(rk+.5)/i.sum(); q=.5*q+.5*u[i]; k[i]=lo+(hi-lo)*beta.ppf(q,a,b); 
        for _ in range(9): k[i]=np.clip(k[i]*kt[m]*H0d[i].sum()/(k[i]*H0d[i]).sum(),.04,.78)
    kh=k[DAY]; ghi=I0*sz*kh; fd=np.where(kh<.22,1-.09*kh,np.clip(.9511-.1604*kh+4.388*kh**2-16.638*kh**3+12.336*kh**4,.165,1)); dif=ghi*fd; bh=ghi-dif
    out={'ghi':ghi,'k':k}
    for nm,t in(('flat35',35.),('steep65',65.)):
        b=np.radians(t); ci=np.maximum(np.sin(L-b)*np.sin(d)+np.cos(L-b)*np.cos(d)*np.cos(w),0); Rb=np.minimum(ci/np.maximum(sz,.087),6)
        poa=bh*Rb+dif*(1+np.cos(b))/2+ghi*.2*(1-np.cos(b))/2; out[nm]=poa/1000*.82      # .82 = system share kept (guess, PVGIS uses 14% loss plus heat)
    if 'pv' in p:
        s=p['pv']/np.bincount(MON,out['flat35']); 
        for nm in('flat35','steep65'): out[nm]=out[nm]*s[MON]
    for nm in('flat35','steep65'): out[nm]=np.minimum(out[nm],1.)
    # wind: weather with 3-day and 10-hour memory; Belgian-like winter/summer swing; calibrated only to the yearly share
    z=np.repeat(x[1]*.9-.25*x[0]*np.where((md<2)|(md>9),-1,1),24); h=np.zeros(8760); eh=r.normal(size=8760); f=np.exp(-1/10)
    for i in range(1,8760): h[i]=f*h[i-1]+np.sqrt(1-f*f)*eh[i]
    z=np.convolve(np.r_[z[-12:],z,z[:11]],np.ones(24)/24,'valid')[:8760]; z=(z/np.std(z)*.85+.5*h); sea=1+.17*np.cos(2*np.pi*(DAY-15)/365)
    def cf(s): v=s*sea*np.maximum(7.2+3.1*z,0); return np.clip((v**3-27)/(12.**3-27),0,1)*(v<25)*.93
    lo,hi=.3,2.5
    for _ in range(40):
        m=(lo+hi)/2; lo,hi=(m,hi) if cf(m).mean()<p['wind'] else (lo,m)
    out['wind']=cf(lo); return out
crf=lambda r,n:r/(1-(1+r)**-n)
W=.07
C=dict( # $ per kW or kWh; see INPUTS in calc.py for the marks
 pv=(936,30,15),wind=(1872,25,45),bat=(150,15,2.0),iron=(33.3*1.0,20,.5),h2t=(1500,25,25),h2e=(1500,20,30),h2s=(2.0,40,.02),gas=(1000,25,20),line=(1212,40,12))
def solve(y,ys=None,km=0,tech=('bat',),C=C,step=2,gasfuel=.157,load=None):
    """cheapest way to give 1 kW at every hour. returns yearly cost per kW, sizes, hourly value (dual) in $/kWh"""
    n=8760//step; avg=lambda a:a.reshape(n,step).mean(1); ann=lambda k,s=1:s*(C[k][0]*crf(W,C[k][1])+C[k][2])
    cols=[];cost=[];ub=[]; T={}; off=0
    def cap(nm,c): 
        nonlocal off; T[nm]=off; off+=1; cost.append(np.array([c]))
    def ts(nm,c=0.): 
        nonlocal off; T[nm]=off; off+=n; cost.append(np.full(n,c*step))
    cap('pv35',ann('pv'));cap('pv65',ann('pv'))
    if 'wind' in tech: cap('wind',ann('wind'))
    st=[]
    if 'bat' in tech: st.append(('bat',.95,.95,2.));cap('batE',ann('bat'))
    if 'iron' in tech: st.append(('iron',.67,.67,100.));cap('ironE',ann('iron'))
    if 'h2' in tech: cap('h2t',ann('h2t'));cap('h2e',ann('h2e'));cap('h2E',ann('h2s'));st.append(('h2',.68,.42,None))
    if 'gas' in tech: cap('gas',ann('gas'));ts('g',gasfuel)
    if 'line' in tech: cap('line',ann('line',km/1000));cap('pvS',ann('pv'));cap('batSE',ann('bat'));ts('ln');st.append(('batS',.95,.95,2.))
    for s,*_ in st: ts(s+'c',1e-6);ts(s+'d',1e-6);ts(s+'s')
    I=np.arange(n); one=np.ones(n)
    def mat(parts): # list of (var, coefs, shift)
        r_,c_,v_=[],[],[]
        for nm,co,kind in parts:
            r_.append(I); v_.append(np.broadcast_to(co,n)); c_.append(np.full(n,T[nm]) if kind=='cap' else T[nm]+(I+kind)%n)
        return sp.csr_matrix((np.concatenate(v_),(np.concatenate(r_),np.concatenate(c_))),shape=(n,off))
    bal=[('pv35',avg(y['flat35']),'cap'),('pv65',avg(y['steep65']),'cap')]
    if 'wind' in tech: bal.append(('wind',avg(y['wind']),'cap'))
    for s,*_ in st:
        if s!='batS': bal+=[(s+'d',1.,0),(s+'c',-1.,0)]
    if 'gas' in tech: bal.append(('g',1.,0))
    A=[];b=[]; 
    if 'line' in tech:
        keep=.985*.97**(km/1000); bal.append(('ln',keep,0))
        A.append(mat([('ln',1.,0),('batSc',1.,0),('batSd',-1.,0),('pvS',-avg(ys['flat35']),'cap')]));b.append(np.zeros(n))
        A.append(mat([('ln',1.,0),('line',-1.,'cap')]));b.append(np.zeros(n))
    if 'gas' in tech: A.append(mat([('g',1.,0),('gas',-1.,'cap')]));b.append(np.zeros(n))
    ld=np.ones(n) if load is None else avg(load)
    A.insert(0,-mat(bal)); b.insert(0,-ld)
    Aeq=[]
    for s,ec,ed,dur in st:
        E={'bat':'batE','iron':'ironE','h2':'h2E','batS':'batSE'}[s]
        Aeq.append(mat([(s+'s',1.,1),(s+'s',-1.,0),(s+'c',-ec*step,0),(s+'d',step/ed,0)]))
        A.append(mat([(s+'s',1.,0),(E,-1.,'cap')]));b.append(np.zeros(n))
        for q,cp in((s+'d','h2t'),(s+'c','h2e')):
            A.append(mat([(q,1.,0),(cp,-1.,'cap') if s=='h2' else (E,-1./dur,'cap')]));b.append(np.zeros(n))
    A=sp.vstack(A);b=np.concatenate(b);Aeq=sp.vstack(Aeq) 
    R=linprog(np.concatenate(cost),A_ub=A,b_ub=b,A_eq=Aeq,b_eq=np.zeros(Aeq.shape[0]),method='highs-ipm',options=dict(time_limit=900))
    if R.status!=0: raise RuntimeError(R.message)
    dual=-R.ineqlin.marginals[:n]                          # $/kW for each step
    return dict(cost=R.fun,kWh=R.fun/8760,size={k:float(R.x[v]) for k,v in T.items() if k in('pv35','pv65','wind','batE','ironE','h2t','h2e','h2E','gas','line','pvS','batSE')},
        value=np.repeat(dual/step,step), long=float(R.x[T['h2d']:T['h2d']+n].sum()*step) if 'h2' in tech else 0.,x=None)
