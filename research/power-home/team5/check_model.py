import subprocess,numpy as np
from ringmodel import *
print('our ring: N=7708, 50,000 km wheels, 0.565 au')
for N,rho,asp,aR,b in [(7708,25000/695700,.866,.565*AU/6.957e8*6.957e8/6.957e8,0),(7708,25000/695700,.866,.565*1.495979e8/695700,.5),(7708,25000/695700,.866,.565*1.495979e8/695700,.9),(7708,25000/695700,.866,.565*1.495979e8/695700,0.),
  (1000,.05,.866,60,.3),(100,.1,1,40,.2),(10,.1,1,10,0),(50000,.004,1,100,.1),(300000,.0008,1,100,0.)]:
    o=[float(x) for x in subprocess.run(['./ring',str(N),str(rho),str(asp),str(aR),str(b),'.4','.26','64' if N<1e5 else '32','0','0'],capture_output=True,text=True).stdout.split()]
    s=2*np.pi*aR/N;m,A=harmonics(s,rho,b,asp)
    print(f'N={N} rho={rho:.4f} b={b} per_star={2/s:.1f} | dim {m*100:.3f}% / {o[0]*100:.3f}% | A1..3 ppm formula',np.round(A[:3]*1e6,2),'brute',[round(x,2) for x in o[1:7:2]],'sine part',[round(x,2) for x in o[2:7:2]],'half p-p',round(o[-1],1))
