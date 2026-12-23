"""Four ways to bring the power of a cloud home (sketches A to D of David), and what stones and dust do to craft and beam. python3 cloud.py -> cloud.json
C = calculated here, G = guess, P = from our other files (chain.json, power.json, ground.json, assembly.json)."""
import json, math
import numpy as np
c=json.load(open('chain.json')); S=c['steps']; O={}
N=5000; light=c['light_MW']; A=616**2; SIG=5.67e-8; GM=3.986e14; YR=3.156e7
after=S['relay_cells']*S['microwave_maker']*S['down_to_earth']*S['half_field']*S['ground_station']; mean=c['one_mean_MW']/c['one_best_MW']
one=c['one_mean_MW']; plate=c['own_cells_mean_MW']
def T(w,absorb=.85,eps=.85): return (w*absorb/(2*eps*SIG))**.25-273
# ---- A: everybody on one relay
w=N*light*1e6*S['lands']/A; O['A']=dict(light_on_relay_W_m2=w,suns=w/1361,film_C=T(w+1361),verdict='film burns, limit about 125 C')
# how many collectors can one plate take: 24 bring the lit face to 123 C already (power.md)
O['collectors_per_relay']=24
# ---- B: a station halfway (750,000 km)
r=7.5e8; n=2*math.pi/(365.25*86400); hold=GM/r**2-3*n*n*r; back=.55*S['electronics']*S['small_lasers']*S['threads']*S['fibres']*S['frame_lasers']/1.0; lands=.98
O['B']=dict(turns_round_the_Earth_in_days=2*math.pi*math.sqrt(r**3/GM)/86400,push_to_stand_still_km_s_a_year=hold*YR/1e3,light_to_power_and_back_to_light=back,more_light_lands=lands*lands/S['lands'],together=back*lands*lands/S['lands'],mean_MW=N*one*back*lands*lands/S['lands'])
# ---- C: many relays around the Earth, 24 collectors each
k=math.ceil(N/24); O['C']=dict(relays=k,relay_flights=9*k,mean_MW_from_collectors=N*one,mean_MW_own_cells=k*plate,mean_MW=N*one+k*plate,flights=N+9*k)
# ---- D: the same flights, but panels for the ring near the Earth and no far collectors
f=O['C']['flights']; O['D']=dict(flights=f,relays=f//9,mean_MW=f//9*plate); O['per_flight_mean_MW']=dict(far_collector=one,relay_panel=plate/9,ratio=plate/9/one)
O['same_5000_flights']=dict(far_collectors_mean_MW=N*one,panels_near_Earth_mean_MW=N/9*plate)
O['used_on_board']=dict(collector_MW=10.5*.85,times_more_than_at_the_socket=10.5*.85/one)
# ---- stones: Gruen flux, both faces (ECSS-E-ST-10-04C 10.2.4), density 2.5 g/cm3
def grun(mg): return ((2.2e3*mg**.306+15)**-4.38+1.3e-9*(mg+1e11*mg**2+1e27*mg**4)**-.36+1.3e-16*(mg+1e6*mg**2)**-.85)*YR
fl=lambda d: grun(2.5*math.pi/6*(d*100)**3)          # hits on 1 m2, one face, a year, stones of d metres or more
L=1.5e9; side=L*(4+616)/2                             # side view of one beam: 4 m wide at the frame, about 616 m at the relay
O['stones']={f'{int(d*1000)} mm':dict(collector_a_year=2*41881*fl(d),relay_a_year=2*9*42025*fl(d),through_one_beam_a_year=4*side*fl(d)/2) for d in (1e-3,1e-2,1e-1)}
# share of light that dust takes on the whole way: number density = 4 F / v
v=2e4; d=np.logspace(-6.3,-1,400); F=np.array([fl(x) for x in d])/YR; dn=-np.diff(F)*4/v; dm=np.sqrt(d[1:]*d[:-1]); O['dust_share_of_light']=float((dn*math.pi/4*dm**2).sum()*L)
O['crossing']=dict(beam_600_m_at_20_km_s_seconds=600/v,rock_1_m_blocks_at_relay=(1/616)**2,rock_10_m_blocks_at_relay=(10/616)**2,stone_1_cm_blocks_at_frame=(.01/4)**2,seconds_at_frame=4/v)
O['light']=dict(at_frame_W_m2=light*1e6/(math.pi*4),suns_at_frame=light*1e6/(math.pi*4)/1361,one_beam_at_relay_W_m2=light*1e6*S['lands']/A,warming_of_1_cm_stone_crossing_at_frame_K=light*1e6/(math.pi*4)*.9*(4/v)/(2500*800*.01*2/3))
# ---- man-made objects at 36,000 km: 1,500 without control (G), each crosses the plane of the plate twice a day, spread over +-50 km in height (G)
R=42164.; u=1500; per=u*2*365*(.616+.01)/(2*math.pi*R)*(.616/100); O['junk_36000km']=dict(objects=u,hits_a_year_plate_stands_still=per,once_in_years=1/per,plate_swings_1440km_up_and_down_once_in_years=1/(per*100/(math.pi*1440)))
json.dump(O,open('cloud.json','w'),indent=1); print(json.dumps(O,indent=1))
