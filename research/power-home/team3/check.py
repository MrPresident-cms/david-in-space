# Independent check: CO2 decay curve (Joos 2013) + two-layer ocean model (Geoffroy 2013), stepped in time. No TCRE used.
import math, json
a=[.2173,.2240,.2824,.2763]; tau=[None,394.4,36.54,4.304]
def run(heatW,gt_per_year,years_burn,tend,lam=1.31,C=7.3,C0=106.,gam=.73,dt=.05):
    pools=[0]*4; T=D=0; out={}; n=int(tend/dt)
    for i in range(n+1):
        t=i*dt
        if any(abs(t-m)<dt/2 for m in(10,30,50,100,300,500,1000)): out[round(t)]=T
        em=gt_per_year/7.81 if t<years_burn else 0      # ppm per year
        for j in range(4): pools[j]+=dt*(em*a[j]-(pools[j]/tau[j] if tau[j] else 0))
        F=5.35*math.log(1+sum(pools)/425)+heatW/5.101e14
        dT=(F-lam*T-gam*(T-D))/C; dD=gam*(T-D)/C0; T+=dt*dT; D+=dt*dD
    return out
O={}
kwh=8.766e12
sp=run(1.53e12,0,0,1000); O['space 1 TW, heat only, for ever']=sp
for n,kg in(('coal',.9),('gas',.4)):
    p=run(0,kg*kwh/1e12,1,1000); O[n+' 1 TW, one year only']=p
    O[n+': months that equal space heat']={t:round(12*sp[t]/p[t],1) for t in p}
O={k:{t:float(f'{v:.3g}') for t,v in d.items()} for k,d in O.items()}
# all sources run for 50 years at 1 TW: heat part and CO2 part at year 50 (mK)
S=dict(coal=(2.5,950),gas=(1.9,450),nuclear=(2.95,6),space=(1.53,33),panels_desert=(.95,35),panels_grass=(.4,35),wind=(0,12))
O['mK after 50 years at 1 TW [heat, CO2]']={n:[round(1e3*run(h*1e12,0,0,50)[50],2),round(1e3*run(0,g*1e-3*kwh/1e12,50,50)[50],2)] for n,(h,g) in S.items()}
json.dump(O,open('check.json','w'),indent=1); print(json.dumps(O,indent=1))
