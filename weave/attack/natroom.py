# free room of 5,000 rings if the flight plan uses NO sideways push (push along the light .65 (1 - al cos f) of what arrives, al chosen so that the oval closes). Own method: Fourier solution of u'' + u = (GM - push)/h2
import numpy as np, math
AU=1.495978707e8;GM=1.32712440018e11;p=.565*AU;B=4.54e-8*AU**2;R=25000.;D=math.pi/180;K=5000
P=np.loadtxt('../cascade/prof5000.txt');ids=P[:,0];L=P[:,1:];F=np.linspace(0,math.pi,L.shape[1])
for _ in range(4):L[:,1:-1]=(L[:,:-2]+2*L[:,1:-1]+L[:,2:])/4
k=np.arange(K);s=np.sin(84*D)*np.sqrt((k+.5)/K);i=np.arcsin(s);b=k*math.pi*(3-5**.5);e=.18*np.sin(i/2)/np.sin(42*D)
n=np.stack([s*np.cos(b),s*np.sin(b),np.cos(i)],1);X=np.stack([-np.sin(b),np.cos(b),0*b],1);Y=np.cross(n,X)
T=lambda f:np.trapezoid(f,F)*2/math.pi
U=[];AL=[];mx=[]
for q in range(len(ids)):
    ek=np.interp(ids[q],k,e);c=np.cos(F);al=T(L[q]*c)/T(L[q]*c*c);C0=.65*(1-al*c);A=B*L[q]*C0
    a=[T(A*np.cos(m*F)) for m in range(40)] # a0/2 is the mean
    part=-sum(a[m]/(1-m*m)*np.cos(m*F) for m in range(2,40)); mean=GM-a[0]/2
    # u=(mean+part)/h2 + c1 cos f ; nearest and farthest distance as in the ellipse
    un,uf=(1+ek)/p,(1-ek)/p;h2=(2*mean+part[0]+part[-1])/(un+uf);c1=(un-uf-(part[0]-part[-1])/h2)/2;u=(mean+part)/h2+c1*c;U.append(u);AL.append(al);mx.append(C0.max())
U=np.array(U);kep=(1+np.interp(ids,k,e)[:,None]*np.cos(F))/p;print(f'al up to {max(AL):.2f}, planned push up to {max(mx):.2f} of the light that arrives (strips can give 1.5); ovals leave the ellipse by up to {np.abs(1/U-1/kep).max():,.0f} km')
j=np.clip(np.searchsorted(ids,k)-1,0,len(ids)-2);w=(k-ids[j])/(ids[j+1]-ids[j]);w=np.clip(w,0,1)[:,None];dev=(1/U-1/kep);DV=dev[j]*(1-w)+dev[j+1]*w
def r(kk,f):
    z=np.abs(f)/math.pi*(len(F)-1);a=np.minimum(z.astype(int),len(F)-2);g=z-a;return p/(1+e[kk]*np.cos(f))+DV[kk,a]*(1-g)+DV[kk,a+1]*g
best=9e9;unl=0;disc=9e9
for a in range(0,K,200):
    A=np.arange(a,a+200);d=np.cross(n[A][:,None,:],n[None,:,:]);l=np.sqrt((d**2).sum(2));l[l==0]=1;d/=l[:,:,None];g=[]
    AA=np.repeat(A[:,None],K,1);BB=np.repeat(k[None,:],200,0)
    fa=np.arctan2(np.einsum('abk,ak->ab',d,Y[A]),np.einsum('abk,ak->ab',d,X[A]));fb=np.arctan2(np.einsum('abk,bk->ab',d,Y),np.einsum('abk,bk->ab',d,X))
    for sg in(0,math.pi):
        wr=lambda x:(x+sg+math.pi)%(2*math.pi)-math.pi;g.append(r(AA,wr(fa))-r(BB,wr(fb)))
    m=AA!=BB;best=min(best,np.abs(g[0][m]).min(),np.abs(g[1][m]).min());unl+=(g[0][m]*g[1][m]>=0).sum()
print(f'smallest radial gap on the common line, all 12.5 million pairs: {best:,.0f} km; pairs not linked: {unl}')
