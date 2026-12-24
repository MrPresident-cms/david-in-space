# distribution of the push really used by the strips (reads dist.bin of hold_x: light, push away from the Sun, side push, side push of the plan; as share of push on black film in the light that is there)
import numpy as np,sys
d=np.fromfile(sys.argv[1] if len(sys.argv)>1 else 'dist.bin','f4').reshape(-1,4);d=d[d[:,0]>0]
L,c,s,p=d.T;q=[5,25,50,75,95,99,99.9,100]
print('steps',len(d));f=lambda n,x:print(f'{n:44s}',' '.join(f'{v:6.3f}' for v in np.percentile(x,q)));print(' '*44,' '.join(f'{v:6}' for v in q))
f('away from Sun / local light push',c);f('side / local light push',s);f('side / push actually given',s/np.hypot(c,s));f('side of the plan alone',p);f('side / push of FULL sunlight',s*L)
f('lean a wheel of pure mirror (0.9) would need, deg',np.degrees(np.arcsin(np.clip(s/1.8,0,1))))
