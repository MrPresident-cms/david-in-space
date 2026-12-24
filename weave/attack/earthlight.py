# light toward the Earth, by brute force: real wheels as discs at random times, points spread over the whole Sun disc; second way: chance count
import numpy as np, math
rng=np.random.default_rng(3); pi=math.pi; AU=1.495978707e8; p=.565*AU; R=25000.; D=pi/180; K=5000
k=np.arange(K); s=np.sin(84*D)*np.sqrt((k+.5)/K); i=np.arcsin(s); b=k*pi*(3-5**.5); e=.18*np.sin(i/2)/np.sin(42*D)
n=np.stack([s*np.cos(b),s*np.sin(b),np.cos(i)],1); X=np.stack([-np.sin(b),np.cos(b),0*b],1); Y=np.cross(n,X); a=p/(1-e*e); N=np.floor(2*pi*a*(1-e)/(2*R)*.8)
def brute(lat,M=9000,sun=True):
    lit=0
    for _ in range(M):
        l=rng.uniform(0,2*pi); d=np.array([np.cos(lat)*np.cos(l),np.cos(lat)*np.sin(l),np.sin(lat)]); u=np.array([-np.sin(l),np.cos(l),0]); w=np.cross(d,u)
        q=695700*math.sqrt(rng.random())*sun; g=rng.uniform(0,2*pi); O=q*(math.cos(g)*u+math.sin(g)*w); T=AU*d-O; T/=np.linalg.norm(T) # ray from the Sun disc to the middle of the Earth
        c=O+T*(p-O@T); ok=True
        r=np.full(K,p)
        for _ in range(3): PP=O+T*(r-O@T)[:,None]; f=np.arctan2((Y*PP).sum(1),(X*PP).sum(1)); r=p/(1+e*np.cos(f))
        h=np.abs((n*PP).sum(1))/r; o=np.where(h<1.1*R/r)[0]
        for z in o:
            P0=O+T*((r[z])-O@T); f0=math.atan2(Y[z]@P0,X[z]@P0); E=math.atan2(math.sqrt(1-e[z]**2)*math.sin(f0),e[z]+math.cos(f0)); m=E-e[z]*math.sin(E); st=2*pi/N[z]; of=rng.random()*st
            for j in(-1,0,1):
                M1=m+of+j*st; E1=M1
                for _ in range(5):E1-=(E1-e[z]*math.sin(E1)-M1)/(1-e[z]*math.cos(E1))
                W=a[z]*(math.cos(E1)-e[z])*X[z]+a[z]*math.sqrt(1-e[z]**2)*math.sin(E1)*Y[z]; nr=W/np.linalg.norm(W); t=((W-O)@nr)/(T@nr); H=O+t*T
                if ((H-W)**2).sum()<R*R: ok=False;break
            if not ok:break
        lit+=ok
    return lit/M
def chance(lat,M=4000):
    o=[]
    for _ in range(M):
        l=rng.uniform(0,2*pi); d=np.array([np.cos(lat)*np.cos(l),np.cos(lat)*np.sin(l),np.sin(lat)]); h=n@d; q=np.arctan2(Y@d,X@d); r=p/(1+e*np.cos(q)); al=R/r; z=np.abs(h)<al; st=2*pi/N*np.sqrt(1-e**2)*(a/r)**2
        # angle that the wheels move on per step at that place
        o.append(np.prod(1-np.minimum(1,2*np.sqrt(np.maximum(al**2-h**2,0))/st)[z]))
    return np.mean(o)
for L in (0,.2,1,3): print(f'latitude {L:4.1f} deg: chance count {chance(L*D):.3f}   real wheels, whole Sun disc {brute(L*D,3000):.3f}')
