# one plane goes dead (drifts with J2..J9, elements interpolated from the C runs), all others are held at start values: when do the paths meet?
import numpy as np,sys
ci=np.cos(np.radians(63.4349)); 
for f,a in(("full_550_e01.txt",6928.),("full_1200_e01.txt",7578.)):
    D=np.array([[float(x) for x in l.split()[:6]] for l in open(f) if l[0] not in '#='])
    for K in(36,72):
        k=np.arange(1,K);dl=np.arctan2(ci*np.sin(np.pi*k/K),np.cos(np.pi*k/K));t=np.arange(0,D[-1,0],5);sg=None;hit=None;m=[]
        for tt in t:
            r,x,y=[np.interp(tt,D[:,0],D[:,j]) for j in(1,2,3)]
            dq=(r-D[0,1]);s=a*((y-D[0,3])*np.cos(dl)+(x+D[0,2])*np.sin(dl))
            G=np.r_[dq-s,dq+s];S=np.sign(G)
            if sg is None: sg=S;g0=abs(G).min()
            if hit is None and (S!=sg).any(): hit=tt
        print(f,"K",K,"start gap %.2f km"%g0,"dead plane first touches a held one after",hit,"days of",D[-1,0])
