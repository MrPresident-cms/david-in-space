"""Near or far? The same 24 films of 205 m on both roads. 23 December 2026. Our own rough sums. python3 near_far.py"""
import math, json, random
random.seed(1); S0=1361.; A=205.**2; el=10.5            # MW of electricity from one film, design book 1.6
def tri(a,b,c): return random.triangular(a,c,b)
N=20000; R=[]
for _ in range(N):
    far=tri(.44,.50,.54)                                 # MW on the ground from one far collector (book 1.6)
    rf,air,gnd=tri(.45,.60,.70),tri(.78,.82,.88),tri(.65,.74,.80)       # electricity to radio waves, way down (beam edge and air), ground field to grid
    turn=tri(.60,.64,.99)                                # a flat panel faces the Earth and only sometimes the Sun: 60% (NASA design 2) to 99% (mirrors that turn, NASA design 1)
    near=el*.90*rf*air*gnd*turn
    kgm=tri(.35,.53,1.5)                                 # kg for each m2 of the finished near-Earth panel: NASA 2024 about 0.5, Caltech lab tile 1.5
    m_near=24*A*kgm/1000; relay=math.pi*500**2*tri(.2,.32,.6)/1000; m_far=24*tri(14.7,15.4,16.)+relay
    fl_near=m_near/tri(12,14,14.5); fl_far=24+relay/tri(12,14,14.5)      # New Glenn 9x4, planned: 14 t to 36,000 km (maker)
    field=math.pi*1800**2; panels=field*tri(6,9,12)/1e6  # solar panels on the same ground field, day and night average, W/m2 of land: our guess
    R.append((24*far,24*near,near/far,m_far,m_near,fl_far,fl_near,panels,24*near/m_near/(24*far/m_far)))
names=['far: MW from 24','near: MW from 24','near / far for the same film','far: tonnes with relay','near: tonnes','far: flights','near: flights','MW from solar panels on the same ground field','near / far for each tonne']
O={}
for i,n in enumerate(names): v=sorted(r[i] for r in R); O[n]=[round(v[int(N*q)],2) for q in (.1,.5,.9)]; print(f'{n:48s}',O[n])
lam=3e8/5.8e9; print('antenna 1 km wide, spot on the ground from 36,000 km:',round(2.44*lam*3.58e7/1000/1e3,1),'km; area of 24 films',round(24*A/1e6,2),'km2; relay for the far road',round(math.pi*.25,2),'km2')
print('NASA 2024: MW for each tonne', 2000/5900, 2000/10000); json.dump(O,open('near_far.json','w'),indent=1)
