import numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap
from ringmodel import *
z=np.load('map.npz');a=0.565;lN,lr=z['lN'],z['lr'];g=lambda k:z[f'{a}|{k}']
ok=(g('TESS 120 s, 1 sector, Tmag 6')>=.5)&g('fit');pl=g('planet').astype(bool);ct=g('catalogue').astype(bool)&~pl;fit=g('fit').astype(bool)
c=np.zeros(ok.shape,int);c[~fit]=1;c[ok&~pl&~ct]=2;c[ct]=3;c[pl]=4
bg,ink,mut='#191919','#efefef','#9c9c9c';fig,ax=plt.subplots(figsize=(10,7),dpi=130,facecolor=bg);ax.set_facecolor(bg)
dn,dr=lN[1]-lN[0],lr[1]-lr[0];X=10**np.r_[lN-dn/2,lN[-1]+dn/2];Y=2*10**np.r_[lr-dr/2,lr[-1]+dr/2]
ax.pcolormesh(X,Y,c.T,cmap=ListedColormap([bg,'#2c2c2c','#00a888','#e76624','#338ced']),vmin=-.5,vmax=4.5)
ax.set_xscale('log');ax.set_yscale('log');ax.set_xlim(10,1e6);ax.set_ylim(.15,2e5)
t=lambda x,y,s,**k:ax.text(x,y,s,color=k.pop('color',ink),fontsize=k.pop('fontsize',10.5),**k)
t(13,3.0e4,'one dip after another:\nplanet searches look here',color='#fff',fontsize=9.5);t(300,9e4,'strong flicker: above the low\nlimit of a 2023 TESS catalogue',color='#fff',fontsize=9.5)
t(1.5e4,1.05e5,'blocks would touch',color=mut)
ax.annotate('left over: weak flicker',(7000,1.05e4),(4e4,2.2e4),color=ink,fontsize=10.5,arrowprops=dict(arrowstyle='-',color=mut))
t(30,60,'too small to see: the flicker of all blocks together\nis about 7% of the shade of ONE block',color=mut)
ax.plot(7708,5e4,'o',ms=10,mfc=ink,mec=bg,mew=2);ax.annotate('ring of the Weave:\n7,708 wheels, 50,000 km,\nbeat 29.0 minutes',(7708,5e4),(1.0e5,4e3),color=ink,fontsize=10.5,arrowprops=dict(arrowstyle='-',color=mut))
ax.axhline(.2,color=mut,lw=1);t(12,.24,'wheels of 200 m: too faint by a factor of several billion',color=mut)
ax.set_xlabel('number of blocks in the ring',color=ink);ax.set_ylabel('width of one block, km',color=ink)
s2=ax.secondary_xaxis('top',functions=(lambda n:orbit(a)/60/np.maximum(n,1e-9),lambda m:orbit(a)/60/np.maximum(m,1e-9)));s2.set_xlabel('time from beat to beat, minutes',color=ink);s2.tick_params(colors=mut)
ax.tick_params(colors=mut);[q.set_color('#444') for q in ax.spines.values()];s2.spines['top'].set_color('#444')
fig.suptitle('Which rings would TESS notice? Orbit 0.565 au, one month, a bright star like the Sun, seen edge on',color=ink,fontsize=12,x=.5,y=.985)
fig.text(.01,.008,'Calculated. Noise assumed: 25 millionths in one hour. Colour = found for at least half of all edge-on paths across the star.',color=mut,fontsize=8.5)
fig.tight_layout(rect=(0,.02,1,.985));fig.savefig('map.png',facecolor=bg)
sh=lambda m:round(100*m.sum()/ok.sum());print(sh(pl),sh(ct),sh(ok&~pl&~ct))
n=7708;rho=25000/695700;print('Weave ring 22um excess',n*rho**2*.866*2/np.pi*(np.exp(1.4388e-2/(22e-6*5772))-1)/(np.exp(1.4388e-2/(22e-6*441))-1),'12um',n*rho**2*.866*2/np.pi*(np.exp(1.4388e-2/(12e-6*5772))-1)/(np.exp(1.4388e-2/(12e-6*441))-1))
