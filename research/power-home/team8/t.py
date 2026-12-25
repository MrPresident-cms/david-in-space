import time; from model import *
u=[59.1,72.9,125.8,171.3,198.3,199.3,203.2,192.4,154.5,112.6,65.8,48.6]
for ab in((.18,.55),(.19,.53),(.21,.52),(.18,.58),(.16,.62)):
    g,h,N=monthly_ghi(u,50.8,ab); print(ab,g.round(1),g.sum().round())
print(h.round(0),N.round(0)); g,h,N=monthly_ghi(PL['Cluj-Napoca']['sun'],46.77,(.18,.58)); print('cluj',g.round(0),g.sum())
for p in PL:
    y=year(p,1); print(p,np.bincount(MON,y['flat35']).round(0),y['flat35'].sum().round(),y['steep65'].sum().round(),np.bincount(MON,y['wind']/ML[MON]/24).round(2))
    for t in(('bat',),('bat','wind'),('bat','wind','iron','h2'),('bat','wind','gas')):
        a=time.time(); r=solve(y,tech=t); print(t,round(r['kWh'],3),{k:round(v,2) for k,v in r['size'].items()},round(r['value'].sum()),round(time.time()-a),'s',flush=True)
