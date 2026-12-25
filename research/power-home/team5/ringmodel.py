"""Flicker of a ring of N equal blocks in front of a limb-darkened star, by Fourier series (exact for a straight path).
Dimming(t) = D0 + sum_k A_k cos(2 pi k t / T).  Lengths in star radii."""
import numpy as np
from scipy.special import j1
G=6.674e-11;MS=1.989e30;RS=6.957e8;AU=1.495979e11
def chord(q,y,u1,u2):
    "transform of the brightness along the chord at height y"
    c=np.sqrt(np.clip(1-y*y,0,None));z=q*c
    a0=1-u1-u2;a1=u1+2*u2
    return a0*2*np.sin(z)/q+a1*np.pi*c*j1(z)/q-u2*4*(np.sin(z)-z*np.cos(z))/q**3
def harmonics(s,rho,b,asp=.866,u1=.40,u2=.26,K=4,ny=401):
    "s spacing, rho half height of a block, asp half length/half height. returns mean dimming, A[1..K] (fractions)"
    t=(np.arange(ny)+.5)/ny*2-1;y=b+rho*t;w=asp*rho*np.sqrt(1-t*t);dy=2*rho/ny
    tot=np.pi*(1-u1/3-u2/6);A=[]
    for k in range(1,K+1):
        q=2*np.pi*k/s;A.append(2/(s*tot)*np.sum(chord(q,y,u1,u2)*2*np.sin(q*w)/q)*dy)
    c=np.sqrt(np.clip(1-y*y,0,None));c0=(1-u1-u2)*2*c+(u1+2*u2)*np.pi*c*c/2-u2*4*c**3/3
    return np.sum(c0*2*w)*dy/(s*tot),np.array(A)
def smear(texp,T,k=1): return np.sinc(k*np.asarray(texp)/T)
def orbit(a_au,M=1.): return 2*np.pi*np.sqrt((a_au*AU)**3/(G*M*MS))   # s
