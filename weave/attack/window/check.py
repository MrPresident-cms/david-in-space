# check.py: checks by hand and by other formulas. python3 check.py
import numpy as np
AU=1.495978707e8;RS=695700.;rng=np.random.default_rng(1)
S=np.sin(np.radians(84));K=5000
# a) layers in front of the Sun from the density of the rings alone: rings with q=sin(tilt) spread as 2q/S^2, share of time per sky area at latitude 0 = 1/(2 pi^2 q)
layers=.8455;print('layers toward the Earth by formula',layers*4/np.pi/S,'(window.c 1.093)')
for nm,D,Rb in(('Earth',1,6471),('Earth and satellites to 42,164 km',1,42164),('Earth and whole Moon orbit',1,386137),('Venus',.7233,6200),('Mars',1.5237,3500)):
    z=.565/D;r=RS*(1-z)+Rb*z;print(f'{nm}: tube radius at .565 au {r:,.0f} km, wheels in the way about {((r+25000)/25000)**2*layers*4/np.pi/S:.0f}')
# b) thin swarm, one shell, formula integral: heat from faces that look to and from the Sun
q=S*np.sqrt((np.arange(4000)+.5)/4000);f=2*np.pi*rng.random((60,4000));e=.18*np.sin(np.arcsin(q)/2)/np.sin(np.radians(42))
M=f;E=M+e*np.sin(M)
for _ in range(8):E-=(E-e*np.sin(E)-M)/(1-e*np.cos(E))
a=.565/(1-e*e);r=a*(1-e*np.cos(E));th=2*np.arctan2(np.sqrt(1+e)*np.sin(E/2),np.sqrt(1-e)*np.cos(E/2))
N=1/(1-e*e)*np.sqrt(1-e*e)*np.sqrt((1-e)/(1+e)) # wheels per ring
lo=2*np.pi*rng.random(M.shape);sb=q*np.sin(th);cb=np.sqrt(1-sb*sb);x=np.stack([r*cb*np.cos(lo),r*cb*np.sin(lo),r*sb]);d=np.array([1,0,0])[:,None,None]-x;s=sd=np.sqrt((d*d).sum(0));c=c0=np.abs((d*x).sum(0))/s/r
x0=x;d0=d;w=N/r**2;print('glow at the Earth / heat given off, thin swarm: formula',(w*4*c/s**2/2).sum()/w.sum(),' glow.c with 60 rings',.0091/.0075)
# c) resonant gap, other code: brute force for 24 rings, 3/7 year
YR=365.25636*86400;w0=2*np.pi/YR;A=(3/7)**(2/3)*AU;t=np.arange(0,3*YR,1800.);out=[]
for k in np.linspace(150,4990,24).astype(int):
    si=S*np.sqrt((k+.5)/K);ci=np.sqrt(1-si*si);nl=rng.random()*2*np.pi;e=.18*si/S;ph=np.arange(1500)/1500*2*np.pi
    n=np.array([np.sin(nl)*si,-np.cos(nl)*si,ci]);u=np.stack([np.cos(w0*t),np.sin(w0*t),0*t]);i=np.abs(n@u)*A*1.2<4.2e5;tt=t[i];u=u[:,i];bad=np.zeros(1500,bool)
    P=np.array([np.cos(nl),np.sin(nl),0]);Q=np.cross(n,P)
    for j in range(0,len(tt)):
        M=ph+2*np.pi*tt[j]/(3/7*YR);E=M+e*np.sin(M)
        for _ in range(6):E-=(E-e*np.sin(E)-M)/(1-e*np.cos(E))
        x=A*((np.cos(E)-e)[:,None]*P+(np.sqrt(1-e*e)*np.sin(E))[:,None]*Q);z=x@u[:,j];h=np.sqrt(np.maximum((x*x).sum(1)-z*z,0));bad|=(z>0)&(h<RS*(1-z/AU)+6471*z/AU+28000)
    out.append((si,bad.mean()))
o=np.array(out);print('places empty for ever, 3/7 year, 24 rings:',round(100*o[:,1].mean(),2),'% ; by thirds flat to steep',[round(100*x[:,1].mean(),2) for x in np.split(o,3)])
# d) other numbers
print('push missing for 5.1 h:',.5*4.54e-6/.1/.565**2*(5.1*3600)**2/1000,'km');print('strip edge-on to the Sun centre and not to the Earth: up to',np.degrees(RS/(.565*AU)),'deg')
for s in(.05,.1,.3,1):print(f'film uneven by {s} deg (rms): blocks {100*.798*np.radians(s):.2f}% when open')
print('film 70 micron, strip 2.5 m:',7e-5/2.5*100,'%')
for g in(.313,.49):
    L=g*1361/(2*np.pi*(1-np.cos(np.radians(43.6))));print('sky glow W/m2/sr',L,' a 288 K plate gives',5.67e-8*288**4/np.pi)
print('one filter near L1 (1.5 million km): full cover needs radius',6371*.99+RS*.01,'km')
# e) thin swarm with strips edge-on to the Earth: only fronts (glow .1 of 1.0) of far wheels are seen
vis=(d0*x0).sum(0)<0;print('hidden backs, thin swarm: glow / heat by formula',(w*4*c0/sd**2*.1*vis).sum()/w.sum(),' glow.c 60 rings: 0.0005/0.0044 = 0.11')
