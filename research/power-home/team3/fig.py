import json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
R=json.load(open('result.json')); C=json.load(open('check.json'))
S,I,M,B,O='#ffffff','#191919','#666666','#257de0','#f47230'
plt.rcParams.update({'font.family':'DejaVu Sans','text.color':I,'axes.labelcolor':M,'xtick.color':M,'ytick.color':I,'font.size':11})
def clean(a):
    a.set_facecolor(S); [a.spines[s].set_visible(False) for s in('top','right','bottom','left')]; a.tick_params(length=0)
nm=dict(cells='sunlight to electricity',inside='wiring',to_radio='electricity to radio',air='air',field='caught by the field',back='radio to electricity',grid='into the grid',to_beam='electricity to light beam',reaches_station='reaches the station',station='station: light to electricity',radio_and_field='radio, air and field')
f,ax=plt.subplots(1,2,figsize=(12,4.6),facecolor=S)
for a,k,t in((ax[0],'near','From a station near the Earth: 13 of 100, NASA plan'),(ax[1],'wheel','From a wheel near the Sun: 0.09 of 100')):
    d=sorted(R['gain_if_step_perfect'][k].items(),key=lambda p:p[1]); clean(a)
    a.barh([nm[x] for x,_ in d],[v-1 for _,v in d],left=1,height=.5,color=B)
    for i,(x,v) in enumerate(d): a.text(v+.06,i,f'{v:.1f}×',va='center',color=I)
    a.set_xlim(1,5.8); a.set_xticks([1,2,3,4,5]); a.xaxis.grid(True,color='#e6e5e1',lw=.8); a.set_axisbelow(True); a.set_title(t,loc='left',fontsize=11)
f.suptitle('How much more would arrive if one single step were perfect',x=.01,ha='left',fontsize=14,weight='bold')
f.text(.01,.01,'Perfect = no loss. Sunlight to electricity: 86 of 100, the limit of heat theory with fully gathered light (67 with plain sunlight: 1.9× and 4.0×).',color=M,fontsize=9.5)
f.tight_layout(rect=(0,.04,1,.97)); f.savefig('fig_one_step.png',dpi=130)
f,a=plt.subplots(figsize=(9,4.8),facecolor=S); clean(a)
for k,c,l in(('coal 1 TW, one year only',O,'Coal, burned for one year'),('space 1 TW, heat only, for ever',B,'Power from space, running all the time (heat only)')):
    d=C[k]; x=[int(t) for t in d]; y=[v*1000 for v in d.values()]
    a.plot(x,y,color=c,lw=2,marker='o',ms=7,mec=S,mew=1.5,label=l)
a.set_xscale('log'); a.set_xticks([10,30,100,300,1000]); a.set_xticklabels(['10','30','100','300','1,000']); a.minorticks_off()
a.set_ylim(0,5); a.yaxis.grid(True,color='#e6e5e1',lw=.8); a.set_axisbelow(True); a.set_xlabel('years after the start'); a.set_ylabel('warming, thousandths of a degree')
a.legend(frameon=False,loc='lower left'); a.set_title('Same power, 1 terawatt at the plug',loc='left',fontsize=13,weight='bold')
f.tight_layout(); f.savefig('fig_coal_year.png',dpi=130)
