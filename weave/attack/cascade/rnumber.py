# Reproduction number from the counted touches (out/curve_*.txt). Prints R against the days until a dead wheel is collected.
import re,glob,json,numpy as np
NAMES=['frozen strips','edge-on','in 8 pieces, slow','in 8 pieces, up to 300 m/s','north rest']
d={};n=np.zeros(5)
files=sorted(glob.glob('out/curve_*.txt'))
for f in files:
    for l in open(f):
        m=re.match(r'CURVE cfg (\d) n (\d+) type (\d)(.*)',l)
        if m:
            k=(int(m[1]),int(m[3]));v=np.array(m[4].split(),float);d[k]=d.get(k,0)+v
            if m[3]=='1':n[int(m[1])]+=int(m[2])
print(len(files),'rings,',n,'dead wheels per type')
T=np.arange(5,5*len(v)+1,5)
own=[d[k,1]/n[k] for k in range(5)];oth=[d[k,2]/n[k] for k in range(5)]
mix=np.array([.45,.5,.05])
def first(kind): # follow-on failures caused by one failure, first round
    o=sum(w*(own[i]+oth[i]) for i,w in enumerate(mix)) if kind=='today' else .95*(own[4]+oth[4])+.05*(own[2]+oth[2]) if kind=='north' else own[kind]+oth[kind]
    return o
def rho(kind,t): # largest eigenvalue: quiet wheel makes quiet ones on its ring, a touch with another ring makes two fast clouds
    if kind=='north': oq=.5*own[4][t]+.5*own[0][t];xq=.5*oth[4][t]+.5*oth[0][t]   # every second touched wheel can still fall into its rest position (guess)
    else: oq=own[0][t];xq=oth[0][t]
    M=np.array([[oq,own[3][t]],[2*xq,oth[3][t]]]);return max(abs(np.linalg.eigvals(M)))
R={k:first(k) for k in('today','north')};Q={k:np.array([rho(k,i) for i in range(len(T))]) for k in('today','north')}
def cross1(y): 
    i=np.argmax(y>=1);return None if y.max()<1 else float(np.interp(1,[y[i-1],y[i]],[T[i-1],T[i]]))
def total(k,i): return R[k][i]/(1-Q[k][i]) if Q[k][i]<1 else np.inf
print('days  first round today / north | later rounds today / north | all follow-on failures per failure today / north')
for t in(10,15,20,30,40,50,60,80,100,120,160,200,320):
    i=t//5-1;print(t,*(f'{R[k][i]:.3f}' for k in R),*(f'{Q[k][i]:.3f}' for k in Q),*(f'{total(k,i):.3f}' for k in R))
print('R = 1 first round:',{k:cross1(R[k]) for k in R},' later rounds:',{k:cross1(Q[k]) for k in Q})
for i in range(5):print(NAMES[i],'R=1 at day',cross1(own[i]+oth[i]),'| by 30 d',(own[i]+oth[i])[5],'by 60 d',(own[i]+oth[i])[11])
json.dump(dict(T=T.tolist(),today=R['today'].tolist(),north=R['north'].tolist(),ltoday=Q['today'].tolist(),lnorth=Q['north'].tolist(),own=[o.tolist() for o in own],oth=[o.tolist() for o in oth],n=n.tolist()),open('rnumber.json','w'))
