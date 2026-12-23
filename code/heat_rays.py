"""Cut across one arm of cooling wings, ray by ray. Long wings, so the cut is treated as flat (2D). SI units.
Film at z=0 (Sun side is z<0), wings hang on the Earth side (z>0). Every face gives off and soaks up heat; rays bounce until they are soaked up or lost to space.
Result: the temperature of the wings, of the film near them and of a shield."""
import numpy as np
sg=5.670374e-8; GL=1361*(1/.99)**2; K0=273.15; A_FILM=59625.; OUT=8.326e6/A_FILM; SRC=.85*GL
class Plate:
    def __init__(s,name,p,q,eps,n=1,spec=False,edges=None):
        s.name,s.p,s.q,s.spec=name,np.array(p,float),np.array(q,float),spec; s.eps=eps   # (side a, side b); side a is left of p->q
        s.e=np.linspace(0,1,n+1) if edges is None else np.array(edges); s.n=len(s.e)-1; s.L=float(np.hypot(*(s.q-s.p))); s.d=(s.q-s.p)/s.L; s.nm=np.array([-s.d[1],s.d[0]])
def solve(plates,Qwing,off=(),nray=6000,seed=1,film_src=None,adia=('shield',),front_eps=.85,back=None):
    """off: names whose temperature is one single value (wings). Returns dict of temperatures and shares."""
    rng=np.random.default_rng(seed); idx=[]; 
    for k,p in enumerate(plates):
        for side in(0,1):
            for j in range(p.n): idx.append((k,side,j))
    N=len(idx); look={t:i for i,t in enumerate(idx)}; first={(k,s):look[(k,s,0)] for k in range(len(plates)) for s in(0,1)}
    D=np.zeros((N,N)); area=np.array([(plates[k].e[j+1]-plates[k].e[j])*plates[k].L for k,s,j in idx]); eps=np.array([plates[k].eps[s] for k,s,j in idx])
    for i,(k,s,j) in enumerate(idx):
        P=plates[k]
        if P.name=='film' and s==0: D[i]=0; continue            # front face: open space, handled apart
        u=P.e[j]+(P.e[j+1]-P.e[j])*(np.arange(nray)+rng.random(nray))/nray; pos=P.p+np.outer(u*P.L,P.d); n=P.nm*(1 if s==0 else -1); st=2*rng.random(nray)-1; dr=np.outer(np.sqrt(1-st**2),n)+np.outer(st,P.d); last=np.full(nray,k); lside=np.full(nray,s); w=np.ones(nray)
        for _ in range(60):
            if len(w)==0: break
            best=np.full(len(w),np.inf); hit=np.full(len(w),-1); hu=np.zeros(len(w))
            for m,Q in enumerate(plates):
                den=dr@Q.nm; r=Q.p-pos; 
                with np.errstate(divide='ignore',invalid='ignore'):
                    t=(r@Q.nm)/den; pt=pos+dr*t[:,None]; v=((pt-Q.p)@Q.d)/Q.L
                ok=(np.abs(den)>1e-12)&(t>1e-9)&(v>=0)&(v<=1)&(last!=m)&(t<best); best[ok]=t[ok]; hit[ok]=m; hu[ok]=v[ok]
            keep=hit>=0; pos=pos[keep]+dr[keep]*best[keep][:,None]; dr=dr[keep]; w=w[keep]; hit=hit[keep]; hu=hu[keep]
            if len(w)==0: break
            newd=dr.copy(); sd=np.zeros(len(w),int)
            for m,Q in enumerate(plates):
                h=hit==m
                if not h.any(): continue
                side=np.where(dr[h]@Q.nm<0,0,1); sd[h]=side; e=np.array(Q.eps)[side]; jj=np.clip(np.searchsorted(Q.e,hu[h],side='right')-1,0,Q.n-1); fi=np.array([first[(m,0)],first[(m,1)]])[side]+jj
                np.add.at(D[i],fi,w[h]*e/nray); wn=w[h]*(1-e); w[h]=wn
                if Q.spec: newd[h]=dr[h]-2*np.outer(dr[h]@Q.nm,Q.nm)
                else:
                    q=2*rng.random(h.sum())-1; nn=np.where(side==0,1,-1)[:,None]*Q.nm; newd[h]=np.sqrt(1-q**2)[:,None]*nn+q[:,None]*Q.d
            dr=newd; last=hit; g=w>1e-4; pos,dr,w,last=pos[g],dr[g],w[g],last[g]
    # unknown groups
    grp=[];names=[]
    for i,(k,s,j) in enumerate(idx):
        p=plates[k]; g=('wing',) if p.name.startswith('wing') else (k,j)
        if g not in names: names.append(g)
        grp.append(names.index(g))
    grp=np.array(grp); M=np.zeros((len(names),len(names))); b=np.zeros(len(names)); bq=np.zeros(len(names))
    em=eps*area
    for i in range(N):
        M[grp[i],grp[i]]+=em[i]
        for l in np.nonzero(D[i])[0]: M[grp[l],grp[i]]-=em[i]*D[i,l]
    for i,(k,s,j) in enumerate(idx):
        p=plates[k]
        if p.name=='film' and s==0: mid=p.p+p.d*p.L*(p.e[j]+p.e[j+1])/2; b[grp[i]]+=area[i]*(film_src(mid[0]) if film_src else SRC-OUT)
    iw=names.index(('wing',)) if ('wing',) in names else None
    if iw is not None: bq[iw]=1.
    Y0=np.linalg.solve(M,b); Y1=np.linalg.solve(M,bq); X=(Y0+Qwing*Y1)/sg; T=np.sign(X)*np.abs(X)**.25-K0; r=dict(a=float(Y1[iw]) if iw is not None else 0,b=float(Y0[iw]) if iw is not None else 0)
    if iw is not None: r['wing']=float(T[iw])
    xs,Ts=[],[]
    for k,p in enumerate(plates):
        if p.name=='film':
            for j in range(p.n): xs.append(p.p[0]+p.d[0]*(p.e[j]+p.e[j+1])/2*p.L); Ts.append(float(T[names.index((k,j))]))
    o=np.argsort(xs); r['film_x']=np.array(xs)[o]; r['film_T']=np.array(Ts)[o]; r['film_max']=max(Ts); r['film_far']=float(np.median(r['film_T'][np.abs(r['film_x'])>60]))
    for k,p in enumerate(plates):
        if p.name=='shield': r.setdefault('shield',[]).append([float(T[names.index((k,j))]) for j in range(p.n)])
    r['closure']=float(D.sum(1).max()); r['resid']=float((M@(Y0+Qwing*Y1)-b-Qwing*bq).max())
    return r
def film(epsb=.85,epsf=.85,half=122.5):
    pos=np.array([0,.5,1,1.5,2,2.5,3,3.5,4,5,6,8,10,13,17,22,30,45,70,122.5]); e=np.r_[-pos[::-1],pos[1:]]; return Plate('film',(half,0),(-half,0),(epsf,epsb),edges=(e+half)/2/half)
