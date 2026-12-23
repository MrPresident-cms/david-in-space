import numpy as np,math
from orb import *
def swing(days=365,e=.04,torque=0.,err=0.,ctrl=False,dt=600.):
    """plate turning in the plane of the orbit, pulled only by gravity (1.5 w0^2 sin2(a-psi)), oval orbit with its low point to the Sun. angle a measured from the Sun. returns mean power share, largest lean of the mean, use of engines (mean |u|, unit w0^2 I)"""
    w0=7.2921e-5*(1-1/366.2422); n=int(days*86400/dt); a=0.; 
    # start rate of the free swing: a = A sin 2psi
    A=math.radians(18.8); b=2*A*w0*(1+err); P=0;U=0;mx=0; h=dt; lp=0.; W=[]
    for k in range(n):
        M=w0*(k*dt)+0.; nu=M+2*e*math.sin(M)+1.25*e*e*math.sin(2*M); psi=nu; f=(1+3*e*math.cos(M)); u=0.
        if ctrl:
            ar=A*math.sin(2*psi); br=2*A*w0*math.cos(2*psi); u=-(4*(a-ar)*w0*w0+4*(b-br)*w0)/w0**2; u=max(-3,min(3,u)); 
        b+=dt*w0*w0*(1.5*f*math.sin(2*(a-psi))+torque+u); a+=dt*b; P+=abs(math.cos(a)*math.cos(a-psi)); U+=abs(u); mx=max(mx,abs(a)); W.append(a)
    return P/n,math.degrees(mx),U/n
if __name__=='__main__':
    print('free 10 d',swing(10)); print('free 10 d round',swing(10,e=0)); print('1% error',swing(10,e=0,err=.01)); print('oval held',swing(200,ctrl=True)); print('oval held + 1% offset',swing(200,ctrl=True,torque=.44)); print('round held',swing(200,e=0,ctrl=True))
    o,s=run(start(.0,7.3,0,20),365,am=3.82,law=4); A,ev,h,rr=elem(o); print('sail up one year: higher by km',(A[::288].tolist()[::4]and (A[-24:].mean()-A[:24].mean())/1e3),'low',(rr[-48:].min()-AG)/1e3)
    for nm,raise_km,law in (('full rule 1.3*3.82',235+1300*3.82,0),('rule with tumbling area',235+1300*1.91,3),('rule full, tumbling',235+1300*3.82,3)):
        o,s=run(start(0,7.3,0,20,a=AG+raise_km*1e3),100*365.25,dt=900,am=3.82,law=law,every=4); A,ev,h,rr=elem(o); print(nm,raise_km,'lowest over the ring km in 100 y',(rr.min()-AG)/1e3,'dv',2*0+math.sqrt(GM/AG)-math.sqrt(GM/(AG+raise_km*1e3)))
