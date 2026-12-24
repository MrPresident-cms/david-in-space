"""Figures of both papers. python3 figs.py (after numbers_a.py and price.py)."""
import os,sys,json; os.environ['OMP_NUM_THREADS']='1'
import numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.patheffects as pe
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(H,'../model')); import model as M
INK,INK2,GRID='#191919','#5c5c5c','#e4e4e4'; BLUE,ORANGE,GREEN='#257de0','#f47230','#00a37f'; RAMP=['#84b9f3','#338ced','#1b64be','#0e3d7e']
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':7.5,'axes.labelsize':7.8,'xtick.labelsize':7.2,'ytick.labelsize':7.2,'text.color':INK,'axes.labelcolor':INK,'xtick.color':INK2,'ytick.color':INK2,'axes.edgecolor':'#b5b5b5','axes.linewidth':.6,'axes.spines.top':False,'axes.spines.right':False,'axes.grid':True,'grid.color':GRID,'grid.linewidth':.5,'axes.axisbelow':True,'pdf.fonttype':42,'xtick.major.width':.5,'ytick.major.width':.5})
RING=[pe.withStroke(linewidth=2.2,foreground='white')]; DASH=dict(color=INK2,lw=1.1,ls=(0,(5,3.2)))
def save(f,n): f.savefig(os.path.join(H,n+'.pdf'),facecolor='white'); plt.close(f)
def border():
    x=np.linspace(.3,1.,141); f,a=plt.subplots(figsize=(3.54,2.95),layout='constrained')
    for n,T,c in (('thin film',450.,GREEN),('space 3-layer',423.,ORANGE),('space 3-layer',450.,BLUE)): a.plot(x,95/M.K_physics(x,M.CELLS[n],320.,T)['K'],color=c,lw=1.8)
    for y,t,xx in ((68.9,None,0),(39.2,None,0),(5.3,'our relay as drawn: 5.3%',.31)):
        if t: a.axhline(y,**DASH); a.text(xx,y+1.6,t,color=INK2)
    a.plot([.63,1.],[39.2,39.2],**DASH); a.text(1.,37.6,'good parts, hoped for: 39%',color=INK2,ha='right',va='top')
    a.text(.31,71.5,'common thin film',path_effects=RING); a.text(.31,43.2,'space cells, film to 423 K',path_effects=RING); a.text(.31,31.2,'space cells, film to 450 K',path_effects=RING,va='top')
    a.annotate('L1: 93%',(.98997,93.4),xytext=(.86,97),ha='right',va='center',arrowprops=dict(arrowstyle='-',color=INK2,lw=.6)); a.plot(.98997,93.4,'o',ms=5,color=INK,mec='white',mew=1)
    a.set(xlim=(.3,1.005),ylim=(0,102),xlabel='distance of the far collector from the Sun, au',ylabel='share the long link must keep, %'); a.set_xticks([.3,.4,.5,.6,.7,.8,.9,1.]); a.set_yticks([0,20,40,60,80,100]); a.grid(axis='x',visible=False); save(f,'a_border')
def craft():
    d=json.load(open(os.path.join(H,'numbers_a.json')))['craft']; f,a=plt.subplots(figsize=(3.54,2.3),layout='constrained'); lab=[f'{n}, {x:g} au' for n,x,*_ in d]
    for i,r in enumerate(d): a.plot([100*r[5],100*r[4]],[i,i],color='#d5d5d5',lw=1.6,zorder=1); a.plot(100*r[4],i,'o',ms=6,color=BLUE,mec='white',mew=1); a.plot(100*r[5],i,'D',ms=5,color=ORANGE,mec='white',mew=1); a.text(100*r[4]+3.2,i,f'{100*r[4]:+.0f}%'.replace('-','−'),va='center')
    a.axvline(0,color=INK2,lw=.9); a.set_yticks(range(len(d)),lab,color=INK); a.tick_params(axis='y',length=0); a.set(xlim=(-42,68),ylim=(len(d)-.4,-1.25),xlabel='error of the formula, %'); a.set_xticks([-40,-20,0,20,40,60],['−40','−20','0','20','40','60']); a.grid(axis='y',visible=False); a.spines['left'].set_visible(False)
    a.plot(4,-.85,'o',ms=6,color=BLUE,mec='white',mew=1); a.text(7,-.85,'Eq. 1 (light and heat)',va='center'); a.plot(-41,-.85,'D',ms=5,color=ORANGE,mec='white',mew=1,clip_on=False); a.text(-38,-.85,'light alone',va='center'); save(f,'a_craft')
D=json.load(open(os.path.join(H,'price.json')))
def prices():
    d=D['fig']; x=100*np.array(d['cut']); p=np.array(d['p']); f,a=plt.subplots(figsize=(3.54,2.55),layout='constrained')
    a.plot(x,d['V'],color=INK,lw=1.3,ls=(0,(5,2.5)))
    for i,c in enumerate((GREEN,BLUE,ORANGE)): a.plot(x,p[:,i],color=c,lw=1.8)
    a.text(16,2.47,'sum of the three = working voltage of the stack',ha='right',va='bottom'); a.text(15.9,1.95,'middle layer (GaAs), the short one',ha='right',va='top',path_effects=RING); a.text(2.4,.76,'top layer (GaInP)',path_effects=RING); a.text(.2,.09,'bottom layer (Ge)',va='bottom',path_effects=RING)
    a.set(xlim=(0,16),ylim=(0,2.8),xlabel='middle layer short of light by, %',ylabel='price, volt (W per extra A)'); a.set_xticks([0,4,8,12,16]); a.grid(axis='x',visible=False); save(f,'b_prices')
def gain():
    L=np.array(D['fig2L']); f,a=plt.subplots(figsize=(3.54,2.5),layout='constrained')
    for (k,v),c,(tx,ty,t) in zip(D['fig2'].items(),RAMP,((.9,.12,'matched'),(10.6,.60,'3%'),(30.0,.60,'10%'),(44.8,.60,'15% short'))): a.plot(L,v,color=c,lw=1.8); a.text(tx,ty,t,path_effects=RING)
    a.axhline(1,**DASH); a.text(80,1.03,'1 W back for 1 W of light',ha='right',va='bottom',color=INK2,path_effects=RING); a.set(xlim=(0,80),ylim=(0,1.45),xlabel='light of the link on the cell, W/m² (sunlight: 1361)',ylabel='W gained by the next W of light'); a.grid(axis='x',visible=False); save(f,'b_gain')
border(); craft(); prices(); gain()
