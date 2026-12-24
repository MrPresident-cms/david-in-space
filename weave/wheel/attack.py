# attack on the page's design: 50,000 km, spin 2, blinds 0.9, 100 g/m2, 0.565 au
import sys,json,time
from flat import run
J=[];d=1/155.12   # one day in laps at 0.565 au
def go(tag,**k):
    b=dict(a=.565,D=50000,sig=100,e=0,spin=2,phi=.9,dark=.65,laps=10,vs=3,streams=12,uneven=.05,rings=16);b.update(k);t=time.time();r=run(**b)
    r["state"]="FOLDED" if r["folded"] else "LOST SUN" if r["offmax"]>45 else "damaged" if r["flat"]>.35 or r["stress"]>3500 else "strained" if r["stress"]>1750 or r["offmax"]>20 or r["flat"]>.25 else "holds"
    r["tag"]=tag;J.append(r);json.dump(J,open("attack.json","w"))
    print("%-22s"%tag+" ".join("%s=%.4g"%z for z in k.items())+" | %s off %.1f/%.1f flat %.3f/%.4f width %.2f stress %.0f dark %.3f light %.3f sat %.2f (%.0f s)"%(r["state"],r["offmax"],r["offrms"],r["flat"],r["flatrms"],r["wmin"],r["stress"],r["darkmean"],r["cosmean"],r["sat"],time.time()-t),flush=True)
go("flat ring");go("middle ring",e=.09,dark=.57);go("steep ring",e=.18,dark=.36)
go("speed 1",vs=1);go("speed 6",vs=6);go("4 streams",streams=4);go("30 streams",streams=30,laps=5)
for sd in (4,5,6):go("seed",seed=sd)
for D in (10,20,30):go("80% dark spell",laps=4,spell0=1.5,spelldays=D,spelldepth=.8)
go("total dark spell",laps=4,spell0=1.5,spelldays=20,spelldepth=1)
for D in (10,20,40):go("blinds off",laps=4,offlap=1.5,onlap=1.5+D*d)
go("full light 30 days",laps=4,full0=1.5,fulldays=30)
go("cables 15%",share=.15,laps=6)
for f in (.75,.8,.85):go("more shade",dark=f,laps=6)
go("steep, too dark",e=.18,dark=.65,laps=6);go("steep, speed 1",e=.18,dark=.36,vs=1,laps=6)
go("blinds 0.6",phi=.6,laps=6);go("spin 1.5",spin=1.5,laps=6);go("uneven 10%",uneven=.1,laps=6)
go("blinds off for good",laps=6,offlap=1.5)
print("done")
