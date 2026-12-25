"""Second way: no formula from calc.py. Fly a cargo ledger, step the heat in time, search by brute force."""
import json, math
R=json.load(open('ground/team1/result.json')); bad=0; out={}
def same(n,a,b,tol=.01):
    global bad; ok=abs(a-b)<=tol*max(abs(a),abs(b),1e-12); bad+=not ok; out[n]=[a,b,bool(ok)]; print('ok ' if ok else 'BAD',n,round(a,4),round(b,4))
# A. ledger: 1000 kg machine; add panels and wings for it; run month by month; count cargo; find launch price with zero profit by bisection
def ledger(mach_kg,W_per_kg,years,kWh_unit,kg_unit,GB_unit,wings):
    P=mach_kg*W_per_kg; kg=mach_kg+P/100
    if wings:
        A=P/1531.64; kg+=A*5
    e=0
    for m in range(int(years*12)): e+=P/1000*8766/12
    units=e/kWh_unit; cargo=units*kg_unit; saved=e*.104-units*GB_unit*.01
    lo,hi=0,1e5
    for _ in range(80):
        c=(lo+hi)/2
        if saved-c*(kg+cargo)>0: lo=c
        else: hi=c
    return lo
t={r['task']:r['ticket'] for r in R['tasks']}
same('chat',ledger(1000,200,5,3e-4,0,4e-6,1),t['chat answer'])
same('training',ledger(1000,200,5,310e6,0,1e5,1),t['train a big model'])
same('picture',ledger(1000,200,5,1e-3,0,1e-3,1),t['make a picture'])
same('aluminium',ledger(1000,10,15,14,3,0,0),t['aluminium'])
same('silicon',ledger(1000,10,15,60,2.2,0,0),t['pure silicon'])
same('diamond press',ledger(1000,1,15,180000,2,0,0),t['diamond, press'])
same('diamond plasma',ledger(1000,6,15,1075000,3,0,0),t['diamond, plasma'])
same('hydrogen',ledger(1000,200,15,52,10,0,0),t['hydrogen from water'])
# B. heat: sum Planck's law over wavelengths instead of sigma T^4, and warm a plate up step by step
h,c0,k=6.62607015e-34,299792458.,1.380649e-23
def planck(T):
    s=0;a=1e-7
    while a<1e-3:
        b=a*1.01; l=(a+b)/2; s+=2*math.pi*h*c0**2/l**5/(math.expm1(min(700,h*c0/(l*k*T))))*(b-a); a=b
    return s
same('wing W/m2',2*.9*planck(350),R['computer']['wing_W_per_m2'])
def warm(r):
    T=200.
    for _ in range(4000): T+=(1361/r**2-2*5.670374e-8*T**4)*1.0/2000*2
    return T
for name,T in {'chips 77C':350,'solar cells 125C':398,'hot electronics 300C':573}.items():
    lo,hi=.1,3
    for _ in range(40):
        m=(lo+hi)/2
        if warm(m)>T: lo=m
        else: hi=m
    same('address '+name,lo,R['address_AU'][name])
# C. near the Sun: brute force over distance AND tilt, cells at most 125 C
def temp(q):
    T=200.
    for _ in range(3000):
        n=.30*(1-.002*(T-298)); T+=((.92-n)*q-2*.9*5.670374e-8*T**4)/1000
    return T
def kgkw(r,sheet,wing,serv):
    best=1e9
    for i in range(1,201):
        q=1361/r**2*i/200; T=temp(q)
        if T<=398.05: best=min(best,1000*(sheet/(q*.30*(1-.002*(T-298)))+wing/1531.64+1/serv))
    return best
for n,(a,b,c) in dict(base=(1,5,200),light_rest=(3,2,400)).items():
    one=kgkw(1,a,b,c); g=max(one/kgkw(r/20,a,b,c) for r in range(6,21)); same('gain '+n,g,R['near_sun'][n]['gain'],.02)
# D. against published tables
same('Google table today $/kW/y',3600*575/28/5,14700,.02); same('Google table $200',200*575/28/5,810,.02)
same('paper 2604: 10k$/kW at 40 kg/kW',10000/40,250)
out['bad']=bad; json.dump(out,open('ground/team1/check.json','w'),indent=1); print('bad:',bad)
