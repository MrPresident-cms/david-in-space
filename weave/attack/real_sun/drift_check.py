# second method for drift.c: plain Cartesian equations, scipy DOP853, ring 4500 of 5,000, one lap and 10 years; hand formulas beside
import numpy as np
from scipy.integrate import solve_ivp
AU=1.495978707e8;GM=1.32712440018e11;c=299792.458;D=np.pi/180;p=.565*AU;YR=31557600.
k=4500;si=np.sin(84*D)*np.sqrt((k+.5)/5000);i=np.arcsin(si);e=.18*np.sin(i/2)/np.sin(42*D);a=p/(1-e*e);n=np.sqrt(GM/a**3);P=2*np.pi/n
N=np.array([si,0,np.cos(i)]);X=np.array([0,1.,0]);Q=np.cross(N,X);A0=4.54e-8*AU*AU
def f(kind):
    def F(t,y):
        r=y[:3];v=y[3:];q=np.linalg.norm(r);g=-GM*r/q**3;h=np.cross(np.cross(r,v),r);h/=np.linalg.norm(h)
        if kind=='gr':g=g+GM/(c*c*q**3)*((4*GM/q-v@v)*r+4*(r@v)*v)
        if kind=='pr':g=g-A0/q**2/c*((r@v)/q*r/q*2+(v@h)*h)
        if kind=='film1':g=g+.01*A0/q**2*r/q
        if kind=='1859' and t<7200:g=g+3.6e-6/.1*1e-3*(AU/q)**2.3*r/q
        return np.r_[v,g]
    return F
y0=np.r_[p/(1+e)*X,np.sqrt(GM/p)*(1+e)*Q]
for kind in('gr','pr','film1','1859'):
    out=[]
    for T in(P,10*YR):
        te=np.linspace(max(0,T-P),T,400);s=solve_ivp(f(kind),(0,T),y0,'DOP853' ,te,rtol=1e-13,atol=1e-7,max_step=7200*3 if kind!='1859' else 1800 if T<2*P else 2e4,first_step=600).y
        x=X@s[:3];y=Q@s[:3];ff=np.arctan2(y,x);rr=np.hypot(x,y);sl=e*np.sin(ff)/(1+e*np.cos(ff));off=np.abs((rr-p/(1+e*np.cos(ff)))/np.sqrt(1+sl**2)).max()
        E=2*np.arctan(np.sqrt((1-e)/(1+e))*np.tan(ff/2));dm=np.unwrap(E-e*np.sin(E)-n*te);al=np.abs(np.remainder(dm+np.pi,2*np.pi)-np.pi).max()*p;out+=[off,al]
    print(kind,'one lap: off ring %.4g along %.4g km | 10 years: off ring %.4g along %.4g km'%tuple(out))
print('hand: relativity, turn x e x a after 10 y: %.0f km; light brake along 3/2 a t^2 after one lap: %.0f km'%(e*a*3*GM/(c*c*p)*n*10*YR,1.5*A0/p**2/c*np.sqrt(GM/p)*P**2),'; 1859 kick %.2f m/s -> radial %.0f km'%(3.6e-5*(1/.565)**2.3*7200,3.6e-8*(1/.565)**2.3*7200/n))
