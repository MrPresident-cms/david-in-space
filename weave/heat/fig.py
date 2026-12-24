import json,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':9,'axes.edgecolor':'#bbb','text.color':'#191919','axes.labelcolor':'#666','xtick.color':'#666','ytick.color':'#666','pdf.fonttype':42})
d=json.load(open('heat.json'));x=(np.arange(8)+.5)/8;c=['#257de0','#f47230','#00b894'];g=9
fig,a=plt.subplots(1,2,figsize=(9.6,4),constrained_layout=True)
A=[('10,000 rings, black cells',d['ring_groups']['cells']['lit'][g],c[1]),('10,000 rings, clear film,\nblinds open near the Sun',d['cautious_film']['groups 10000']['lit'][g],c[0]),('5,000 rings, clear film',d['cautious_film']['groups 5000']['lit'][g],c[2])]
for n,y,k in A: a[0].plot(x,y,color=k,lw=2,marker='o',ms=5,mec='white',mew=1,label=n.replace('\n',' '))
a[0].axhspan(190,205,color='#eee',zorder=0,lw=0);a[0].text(.99,207,'BepiColombo test, 190–205 °C',ha='right',va='bottom',fontsize=8,color='#666')
a[0].set_ylim(0,330);a[0].set_ylabel('film in full sunlight, °C');a[0].set_title('Hottest film, steepest tenth of the rings',loc='left',fontsize=10.5,weight='bold')
P=np.loadtxt('heat_push_cells.txt')[g];s=[]
F=[l.split() for l in open('p_cells.txt') if l[0]=='S'];F=[w for w in F if int(w[1])%2==0]
from heat import *
k=load('k10000.txt');u=np.array([(float(w[7])+float(w[10]))*L/C/(float(w[2])*AU**2) for w in F])/(S1*k['ir2'][0::2]/C)
s=u.reshape(10,8)[g]
a[1].plot(x,s*100,color=c[0],lw=2,marker='o',ms=5,mec='white',mew=1,label='push of sunlight');a[1].plot(x,P*100,color=c[1],lw=2,marker='o',ms=5,mec='white',mew=1,label='push of the heat glow')
a[1].plot(x,(s+P)*100,color='#666',lw=1.5,ls='--',label='both together');a[1].axhline(0,color='#bbb',lw=.8);a[1].set_ylim(-15,140);a[1].set_ylabel('push, % of full sunlight there');a[1].set_title('The heat glow pushes too (black cells)',loc='left',fontsize=10.5,weight='bold')
for q in a:
    q.set_xlim(0,1);q.set_xticks([0,.5,1]);q.set_xticklabels(['near point\n0.48 au','half way\n(in time)','far point\n0.69 au']);q.grid(axis='y',color='#eee',lw=.8);q.set_axisbelow(True);q.spines[['top','right','left']].set_visible(False);q.tick_params(length=0)
a[0].legend(frameon=False,fontsize=8,loc='lower left');a[1].legend(frameon=False,fontsize=8,loc='upper right')
for l in a[0].get_xticklabels()+a[1].get_xticklabels(): pass
fig.savefig('heat.png',dpi=200);fig.savefig('heat.pdf')
