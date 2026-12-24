# shadow tests. python3 shade.py part
import sys,json,os
from flat import run
part=sys.argv[1];fn="shade_%s.json"%part;J=[]
def go(tag,**k):
    r=run(uneven=.05,rings=16,**k);r["tag"]=tag;J.append(r);json.dump(J,open(fn,"w"))
    st="FOLDED" if r["folded"] else "LOST SUN" if r["offmax"]>45 else "damaged" if (r["flat"]>.25 or r["stress"]>3500) else "ok"
    r["state"]=st;print("%-10s"%tag+" ".join("%s=%g"%(a,b) for a,b in k.items())+" | %s off %.1f/%.1f flat %.3f/%.4f width %.2f stress %.0f dark %.3f light %.2f sat %.2f"%(st,r["offmax"],r["offrms"],r["flat"],r["flatrms"],r["wmin"],r["stress"],r["darkmean"],r["cosmean"],r["sat"])+(" t30 %.3f"%r["t30"] if r["t30"] else ""),flush=True)
    return r
if part=="pass":
    for D in (100000,150000,200000):
        for v in (1.5,3,5):
            for sd in (3,4):go("pass",D=D,spin=2,phi=.6,e=.2,laps=8,vs=v,dark=.35,seed=sd)
if part=="long":
    for D in (100000,150000,200000):
        for s in (1.5,2,3):
            for dep in (.8,1):go("long30",D=D,spin=s,phi=.6,e=.2,laps=4,spell0=.6,spelldays=30,spellevery=.5,spelldepth=dep)
if part=="crowd":
    for D,phi in ((50000,.6),(100000,.6),(150000,.6),(50000,.9),(100000,.9)):
        for f in (.5,.7,.8,.85,.9,.95):
            r=go("crowd",D=D,spin=2,phi=phi,e=.2,laps=6,vs=3,streams=12,dark=f)
            if r["state"] in("LOST SUN","FOLDED"):break
if part=="fail":
    for D in (100000,200000):
        for s in (1.5,2,3,5):
            go("off",D=D,spin=s,phi=.6,e=.1,laps=4,offlap=1)
            go("off+on",D=D,spin=s,phi=.6,e=.1,laps=4,offlap=1,onlap=1.0+45/365.25)
print("done")
