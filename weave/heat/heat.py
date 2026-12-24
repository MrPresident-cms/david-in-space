# heat.py: temperatures of the woven sphere from the ray counts of heat.c (view factors), plus a layered-shell check. python3 heat.py -> heat.json
import numpy as np, json, sys
SB=5.670374e-8; L=3.828e26; AU=1.495978707e11; NG,NB=10,8; C=2.99792458e8
S1=L/(4*np.pi*AU**2)
def bbfrac(lam,T=5772):   # share of sunlight below wavelength lam (micron), black-body Sun
    x=np.linspace(14387.77/(lam*T),60,200000); return 15/np.pi**4*np.trapezoid(x**3/np.expm1(x),x)
def load(f):
    A,ir2,r,Lm,H,P=[],[],[],[],[],[]
    for l in open(f):
        w=l.split()
        if w[0]=='W': W=float(w[1]);lay=float(w[3])
        if w[0]=='S': A.append(float(w[2]));ir2.append(float(w[3]));r.append(float(w[4]));Lm.append(float(w[5]));H.append([float(x) for x in w[6:]])
        if w[0]=='P': P.append([float(x) for x in w[1:]])
    A,P=np.array(A),np.array(P)
    rec=A[:,None]*P; asym=np.abs(rec-rec.T).sum()/rec.sum()
    X=(rec+rec.T)/2; P2=X/A[:,None]           # reciprocity: A_i F_ij = A_j F_ji; also halves the noise
    return dict(W=W,lay=lay,A=A,ir2=np.array(ir2),r=np.array(r),L=np.array(Lm),H=np.array(H),P=P2,asym=asym)
def solve(k,fV=1.,V=(1,1,0),X=(1,1,0),ef=.9,eb=.9,eta0=0.,kT=0.,Tref=298.,scale=1.,open_=1.):
    """V, X: (absorb front, absorb back, transmit) in the colours cells use / cannot use. eta0 = electricity / all sunlight on the front.
    scale = p/0.565 with the same picture made bigger. open_: only used for text."""
    A,P=k['A'],k['P']; n=len(A); fr=np.arange(n)%2==0; bk=~fr; S=S1*k['ir2']/scale**2
    e=np.where(fr,ef,eb); I=np.eye(n); sw=np.arange(n)^1
    def band(f,opt):
        af,ab,t=opt; a=np.where(fr,af,ab)*np.ones(n); t=t*np.ones(n); rr=1-a-t; d=np.where(fr,f*S*k['L'],0.)
        J0=rr*d+t*d[sw]
        # J = rr*(PJ+d) + t*(PJ+d)[swap]; irradiance = P J because A_i P_ij J_j is reciprocal
        M=np.diag(rr)@P+t[:,None]*P[sw]; J=np.linalg.solve(I-M,J0); return d,P@J,a
    V0=np.max(V[0]) if np.ndim(V[0]) else V[0]; dV,iV,aV=band(fV,V); dX,iX,aX=band(1-fV,X); cov=aV[0::2]/aV[0::2].max(); T=np.full(n//2,450.)
    for it in range(200):
        eta=np.maximum(eta0*(1-kT*(T-Tref)),0); el=np.zeros(n); el[0::2]=eta/fV*(dV+iV)[0::2]*cov if eta0 else 0
        q=aV*(dV+iV)+aX*(dX+iX)-el; Q=q[0::2]+q[1::2]
        # infrared: J = (1-e) P J + e sig T^4 ; (ef+eb) sig T^4 = Q + e.PJ
        B=np.zeros((n,n)); 
        for i in range(n//2): B[2*i,2*i]=B[2*i+1,2*i]=ef/(ef+eb); B[2*i,2*i+1]=B[2*i+1,2*i+1]=eb/(ef+eb)
        QQ=np.zeros(n); QQ[0::2]=Q; wt=np.where(fr,ef,eb)/(ef+eb)
        M=np.diag(1-e)@P+np.diag(wt)@((I+np.eye(n)[sw])@np.diag(e)@P)
        J=np.linalg.solve(I-M,wt*np.repeat(Q,2)); G=P@J
        E=(Q+e[0::2]*G[0::2]+e[1::2]*G[1::2])/(ef+eb)/SB; T2=E**.25
        if np.abs(T2-T).max()<1e-6: T=T2;break
        T=(T+T2)/2 if eta0 else T2
    rest=(aV*iV+aX*iX); rest=rest[0::2]+rest[1::2]; bath=e[0::2]*G[0::2]+e[1::2]*G[1::2]; s0=S[0::2]
    def spot(l,el_on=1):
        t=T.copy()
        for _ in range(100):
            et=np.maximum(eta0*(1-kT*(t-Tref)),0)*el_on*cov; q=s0*l*(aV[0::2]*fV+aX[0::2]*(1-fV))-et*(s0*l+iV[0::2]/fV); t=((np.maximum(q,0)+rest+bath)/(ef+eb)/SB)**.25
        return t
    a=A[0::2]*AU**2*scale**2; Tl,Td,Tn=spot(1.),spot(0.),spot(1.,0)
    # energy: absorbed heat = heat that leaves
    out=(J*A*(1-P.sum(1))).sum()*(AU*scale)**2; heat=(Q*a).sum()
    lostV=((np.where(fr,0,0)+0)).sum()
    return dict(J=J,eta=eta/fV/V0*cov/np.maximum(cov,1e-9) if eta0 else np.zeros(n//2),T=T-273.15,lit=Tl-273.15,dark=Td-273.15,noel=Tn-273.15,elec=float((el[0::2]*a).sum()/L),heat=float(heat/L),irerr=float(out/heat-1),
      catch=float((s0*k['L'][0::2]*a).sum()/L),mean=float(((T**4*a).sum()/a.sum())**.25-273.15),Gf=G[0::2],Gb=G[1::2],S=s0,a=a,mass=float(a.sum()*.1/3.301e23))
def layers(tau=1.69,n=400,r0=.565,a=1.,eps=1.,ir2=None):
    """second method: n thin concentric see-through shells at r0, each covers tau/n of the sky, light and heat hit each with that chance"""
    c=1-np.exp(-tau/n); S=S1*(ir2 or 1/r0**2); sun=c*S*(1-c)**np.arange(n)*a   # absorbed per m2 of sky
    # up-flux U_i into layer i from inside, D_i from outside; U_0=D at the inner edge (heat crosses the hollow and meets the other side)
    # each layer sends e_i = (abs)/2 each way
    M=np.zeros((n,n)); d=np.abs(np.subtract.outer(np.arange(n),np.arange(n))); up=(1-c)**np.maximum(d-1,0); np.fill_diagonal(up,0)
    Ein=(1-c)**np.arange(n)   # from layer j inward to the hollow, then again outward to layer i
    K_=c*.5*(up+np.outer(Ein,Ein)); q=np.linalg.solve(np.eye(n)-K_,sun)   # q = total emitted per m2 sky
    T=(q/c/(2*eps)/SB)**.25; lit=((q/c+S*a*(1-(1-c)**np.arange(n)))/2/SB)**.25
    return T-273.15,lit-273.15,float((q/2*(1-c)**np.arange(n)[::-1]).sum()/sun.sum())
CELL=dict(eta0=.227,kT=.0018,fV=.636)     # two-junction cell: 22.7% cold (measured, Caltech), about half of that at 300 C (their estimate); uses light below 0.87 micron
BLACK=dict()
FILMS={
 'black film, no power':dict(ef=.9,eb=.9),
 'black film, two-junction cells':dict(ef=.9,eb=.9,V=(.92,.9,0),X=(.92,.9,0),**CELL),
 'same, dull metal back (eps 0.3)':dict(ef=.9,eb=.3,V=(.92,.9,0),X=(.92,.9,0),**CELL),
 'red light mirrored, back black':dict(ef=.9,eb=.9,V=(.92,.9,0),X=(.08,.9,0),**CELL),
 'red light mirrored, back white (mirrors sunlight, glows in heat)':dict(ef=.9,eb=.9,V=(.92,.1,0),X=(.08,.1,0),**CELL),
 'red light goes through (8% absorbed)':dict(ef=.9,eb=.9,V=(.92,.9,0),X=(.08,.08,.84),**CELL),
}
def cap(k,limit,film,scale=1.):
    """blinds open just enough that no lit spot is hotter than limit; opened share lets light through"""
    o=np.zeros(len(k['A'])//2); f=dict(film)
    for it in range(400):
        O=np.repeat(o,2); g=dict(f)
        for b in 'VX': 
            a,c,t=f.get(b,(1,1,0)); g[b]=(a,c,t)
        r=solve_open(k,g,O,scale); d=r['lit']-limit
        n=np.clip(o+d*.0025,0,1)
        if np.abs(n-o).max()<2e-4: break
        o=n
    r['open']=o; return r
_s=solve
def solve_open(k,film,O,scale=1.):
    f=dict(film); 
    for b in 'VX':
        a,c,t=f[b]; f[b]=(a*(1-O),c*(1-O),t*(1-O)+O)
    return _s(k,scale=scale,**f)
def row(r): 
    i=np.arange(len(r['T'])); w=r['a']; o=np.argsort(r['T']); q=lambda p:float(r['T'][o][np.searchsorted(np.cumsum(w[o])/w.sum(),p)])
    return dict(mean=round(r['mean'],0),hottest_group=round(float(r['T'].max()),0),hottest_lit=round(float(r['lit'].max()),0),hottest_lit_no_power=round(float(r['noel'].max()),0),light=round(r['catch'],3),electric=round(r['elec'],4),heat=round(r['heat'],3),mass_mercury=round(r['mass'],4),share_film_lit_over_200=round(float((w*(r['lit']>200)).sum()/w.sum()),2),share_film_lit_over_150=round(float((w*(r['lit']>150)).sum()/w.sum()),2))
