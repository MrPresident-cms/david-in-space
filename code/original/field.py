"""The beam against solar panels on the same land. python3 field.py"""
import math, json
from scipy.special import j0,j1
LIM=10.; NET=.74; c=299792458.; f=5.8e9; lam=c/f; d=3.6e7; Dt=1000.; r=1800.; EL=math.asin(10.18/13)          # project: field 3.6 km across facing the beam, 13 km2 of land
PER=.4958/.82/.74                                                                         # MW of microwaves that leave the relay for one collector
O={}
x=math.pi*Dt*r/(lam*d); cap=1-j0(x)**2-j1(x)**2; peak=PER*1e6*(math.pi*Dt**2/4)/(lam*d)**2
# check the ring sum with a plain numerical sum of the pattern
s=0; n=20000
for i in range(n):
    q=r*(i+.5)/n; u=math.pi*Dt*q/(lam*d); s+=peak*(2*j1(u)/u)**2*2*math.pi*q*r/n
O['share_on_the_field']=[round(cap,3),round(s/PER/1e6,3)]; O['centre_W_m2_per_collector']=round(peak,4); O['centre_24']=round(24*peak,2); O['mean_over_centre']=round(cap*PER*1e6/(math.pi*r*r)/peak,3)
O['land_km2']=round(math.pi*r*r/1e6/math.sin(EL),2); O['elevation_deg']=round(math.degrees(EL),1)
SOL=(5,9,13)
O['safe_beam']=dict(best_possible_net_100pct_beam_from_above=LIM,best_with_our_net_centre_of_the_beam=round(LIM*NET,2),the_same_on_land_at_51_deg=round(LIM*NET*math.sin(EL),2),whole_field=round(LIM*O['mean_over_centre']*NET*math.sin(EL),2),solar_W_m2_land=SOL)
O['beam_needed_to_equal_solar_centre_W_m2']={y:round(y/NET/math.sin(EL),1) for y in SOL}
O['collectors_until_centre_reaches_10']=round(LIM/peak,1)
O['collectors_so_that_even_the_centre_beats_solar']={y:math.ceil(y/NET/math.sin(EL)/peak) for y in SOL}
O['collectors_so_that_the_whole_field_beats_solar']={y:math.ceil(y*13/.4958) for y in SOL}
O['centre_at_that_number']={y:round(peak*y*13/.4958,1) for y in SOL}
kw=.68                                                                                    # kW for each person, all electricity of the EU shared out: about 6,000 kWh a year (memory)
def place(people,D=1000.): MW=people*kw/1e3; return dict(MW=round(MW,2),collectors_new=math.ceil(MW/.4958),field_km2=round(13*(1000/D)**2,1),panels_km2=round(MW/9,4),field_over_panels=round(13*(1000/D)**2/(MW/9),1))
O['places']={k:place(v) for k,v in {'village 1,000':1000,'town 20,000':20000,'city 172,000':172000}.items()}
O['city_that_fits_break_even']=round(13*9/kw*1e3)
json.dump(O,open('field_out.json','w'),indent=1); print(json.dumps(O,indent=1))
