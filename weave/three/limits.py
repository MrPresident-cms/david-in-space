# known limits, full Sun, no shade: the strip groups of three.c (mixtest.txt from "three dumpq=2") against hand formulas
import numpy as np
C=np.array([[float(x) for x in l.split()[1:]] for l in open('mixtest.txt') if l[0]=='C']);g=C[:,0].astype(int);w=C[:,2];A=C[:,5:11];n=g.max()+1;phi,rho=.9,.9
def cap(v): s=A@v*w; return sum(s[g==i].max() for i in range(n))
e=np.eye(6);pi=np.pi
th=np.linspace(0,1.5,100001);side=(2*rho*np.cos(th)**2*np.sin(th)).max()
print("unit: push of full sunlight on a black disc of the same size; moment: that push x radius")
print(f"most push away from the Sun     program {cap(e[2]):.4f}   hand phi(1+rho) = {phi*(1+rho):.4f}")
print(f"most push sideways, any hinge   hand phi*2rho*max(cos^2 sin) = phi*2rho*2/(3 sqrt3) = {phi*side:.4f}; strips with one fixed hinge, half radial half round: mean of |cos| = 2/pi -> {phi*side*2/pi:.4f}   program {np.mean([cap(np.cos(q)*e[0]+np.sin(q)*e[1]) for q in np.linspace(0,2*pi,73)[:-1]]):.4f} (steps of 12 to 14 degrees in tilt)")
print(f"most turning moment             hand phi(1+rho)*2/(3 pi) = {phi*(1+rho)*2/3/pi:.4f} (half disc mirror, half open)   program {cap(e[3]):.4f} / {cap(e[4]):.4f} (12 sectors)")
rm=2/3*(1+0)  # mean radius of a full disc
print(f"most moment about the spin axis hand phi/2*{side:.3f}*mean radius 2/3 = {phi/2*side*2/3:.4f}   program {cap(e[5]):.4f}")
GM=1.32712440018e20;AU=1.495978707e11
for r,nm in((.565,'middle'),(.479,'near'),(.689,'far')):
    n0=np.sqrt(GM/(.565*AU)**3);h=np.sqrt(GM*.565*AU);td=h/(r*AU)**2;B=4.54e-6/.1/r**2;R=2.5e7;need=.5*2*n0*td*R/B
    print(f"moment needed at {nm} point {r} au: 1/2 M R^2 x spin (2 per lap) x turning speed = {need:.4f} = {need/cap(e[3])*100:.0f}% of the most in full Sun; not possible below {need/cap(e[3]):.2f} mean light")
