"""3 x 3, 13.7 t panels. Turning in the orbit plane. a = plate normal from the Sun line, psi = Sun angle seen from the Earth line; beam angle b=a-psi (mod 180). Units rad, s."""
import numpy as np,math
w0=7.2921e-5; M=9*13700.; W=615.; I=M*W*W/12; ve=2500*9.80665; YR=3.15576e7; FT=136.667/(W*W/12)   # push in all per unit of turning force when each panel pushes itself
K=1.5*w0*w0
def wrap(x): return (x+math.pi/2)%math.pi-math.pi/2
def soft(s): return s-np.sin(2*np.pi*s)/(2*np.pi)          # soft start and stop
def soft2(s): return 2*np.pi*np.sin(2*np.pi*s)
def day(H,shape='bang',n=20000,lim=50):
    """half a day: follow the half angle, then swing back by 90 deg in H hours. returns power share, argon t a year, peak push of an edge panel N, hours a day without beam"""
    T=math.pi/w0; h=H*3600.; t=(np.arange(n)+.5)/n*T; psi=w0*t   # psi 0..180, change at 90
    t0=T/2-h/2; a=np.where(t<T/2,psi/2,psi/2-math.pi/2); acc=np.zeros(n)
    s=(t-t0)/h; q=(s>0)&(s<1); r=w0/2; a0=w0*t0/2; a1=w0*(t0+h)/2-math.pi/2; D=a1-a0-r*h
    if shape=='bang': p=np.where(s<.5,2*s*s,1-2*(1-s)**2); pp=np.where(s<.5,4,-4.)
    else: p=soft(s); pp=soft2(s)
    a=np.where(q,a0+r*(t-t0)+D*p,a); acc=np.where(q,D*pp/h/h,0)
    b=(a-psi+math.pi/2)%math.pi-math.pi/2; u=acc-K*np.sin(2*b)*-1*-1   # turning force by engines / I ; gravity pulls the plane of the plate into the up-down line
    ok=(np.abs(b)<math.radians(lim)); pw=np.where(ok,np.abs(np.cos(a)*np.cos(b)),0)
    Tq=u*I; F=np.abs(Tq)*FT; return pw.mean(),F.mean()*YR/ve/1e3,np.abs(u).max()*13700*205,24*(~ok).mean(),np.abs(np.where(q,0,Tq)).mean()*FT*YR/ve/1e3,np.abs(Tq).max()
def gravonly(lim):
    n=20000; tau=np.arange(n)/n*math.pi; a=math.radians(18.8)*np.sin(2*tau); b=(a-tau+math.pi/2)%math.pi-math.pi/2; ok=np.abs(b)<math.radians(lim); return np.where(ok,np.abs(np.cos(a)*np.cos(b)),0).mean(),24*(~ok).mean()
def lost(kind,start_h):
    """engines stop. hours until the beam angle passes 45 / 50 deg more than planned"""
    psi=start_h/24*2*math.pi; a=psi/2; r=w0/2; dt=10.; t=0
    if kind=='turn': a=math.pi/4; psi=math.pi/2; r=w0/2-(math.pi/2)*2/7200.   # middle of a 2 h turn, full speed
    if kind=='crooked': pass
    b0=wrap(a-psi)
    while t<10*86400:
        b=a-psi; r+=dt*(K*math.sin(2*b)+(1e-2*TL if kind=='crooked' else 0)); a+=dt*r; psi+=dt*w0; t+=dt
        if abs(wrap(a-psi))>math.radians(50): return t/3600
    return None
TL=4.54e-6*1.1*205*205*9*6.15/I/1e-2   # light pushes 1% of the width beside the middle of weight
if __name__=='__main__':
    print('I',I,'unit',w0**2*I,'gravity at 45',K*I,'offset torque',TL*1e-2*I)
    for H in (1,2,3,4,6):
        for sh in ('bang','soft'): print(H,sh,[round(float(x),3) for x in day(H,sh)])
    print('gravity only: all angles',gravonly(90),' cut at 50',gravonly(50))
    for k,s in (('free',0),('free',2),('free',4),('crooked',0),('turn',6)): print(k,s,lost(k,s))
