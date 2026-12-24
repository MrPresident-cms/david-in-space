"""From sunlight to the socket: every loss, and which one is worth fixing. Then the power over ten years. python3 chain.py"""
import json, math, random
SUN=1361*205**2/1e6                                                                        # MW of sunlight on 205 x 205 m
C=json.load(open('../../site/arc-one/data/why.json'))['chain']                           # shares of the project, middle values
N=[('active_area','film that really has cells'),('solar_cells','light to electricity in the film'),('light_used','light we dare to use (heat of the frame)'),('power_electronics','cables and power units'),('pump_diodes','small lasers on the film'),('gathering','gathering 9,540 glass threads'),('fibre','glass fibres'),('laser','the 19 lasers in the frame'),('lands_on_relay','light that lands on the relay'),('relay_cells','laser light to electricity on the relay'),('microwave_maker','electricity to microwaves'),('down_to_earth','way down through the air'),('half_field','part that falls on the half field'),('ground_station','ground field to grid')]
O={}; p=SUN; rows=[]
for k,nm in N: q=p*C[k]; rows.append(dict(step=nm,keeps=C[k],MW_after=round(q,3),MW_lost=round(p-q,3))); p=q
O['chain']=rows; O['to_grid_MW']=round(p,3); O['share_of_sunlight_pct']=round(p/SUN*100,2)
PRE=['active_area','solar_cells','power_electronics','pump_diodes','gathering','fibre']; POST=['lands_on_relay','relay_cells','microwave_maker','down_to_earth','half_field','ground_station']
def ground(c,cool=1.,age=1.):
    """The frame may get so much heat as today and no more. Light that comes in is turned down until this is true."""
    full=SUN*age; 
    for k in PRE: full*=c[k]
    base=SUN
    for k in PRE: base*=C[k]
    heat=base*C['light_used']*(1-C['laser'])*cool                                           # MW of heat that the frame may make
    light=min(full,heat/(1-c['laser'])); out=light*c['laser']
    for k in POST: out*=c[k]
    return out,light/full,light*(1-c['laser'])
g0=ground(C)[0]; O['model_gives_MW']=round(g0,4); O['frame_heat_MW']=round(ground(C)[2],3)
R={}
for k,nm in N:
    if k=='light_used': R['cooling of the frame']=round((ground(C,1.1)[0]/g0-1)*100,1); continue
    c=dict(C); c[k]=min(1.,c[k]*1.1); R[nm]=round((ground(c)[0]/g0-1)*100,1)
O['gain_pct_if_a_step_gets_one_tenth_better']=dict(sorted(R.items(),key=lambda x:-x[1]))
def w(**a): c=dict(C); c.update(a); return round((ground(c)[0]/g0-1)*100,1)
O['solar_cells_20_to_30_pct']=w(solar_cells=.30); O['solar_cells_perfect']=w(solar_cells=.9); O['laser_85_to_87']=w(laser=.87); O['laser_85_to_8725']=w(laser=.8725); O['laser_85_to_90']=w(laser=.90); O['laser_85_to_80']=w(laser=.80); O['both_cells_30_laser_90']=w(solar_cells=.30,laser=.90)
O['light_not_used_any_more_from_laser']=round(1-(1-C['laser'])*C['light_used'],4)
# a stranger's check with random other chains: is the gain of a better cell really zero as long as light is left over?
random.seed(3); bad=0
for _ in range(20000):
    c={k:min(.999,v*random.uniform(.8,1.15)) for k,v in C.items()}; a=ground(c)
    if a[1]<.99:
        d=dict(c); d['solar_cells']*=1.01; bad+=abs(ground(d)[0]/a[0]-1)>1e-12
O['random_chains_where_better_cells_helped_although_light_was_left']=bad
# --- ten years. film power left: project curve 99, 77, 61, 49 % at 0, 5, 10, 15 years (half guess: the new cells must age slowly)
def D(t,pts=((0,.99),(5,.77),(10,.61),(15,.49))):
    for (a,x),(b,y) in zip(pts,pts[1:]):
        if t<=b: return math.exp(math.log(x)+(math.log(y)-math.log(x))*(t-a)/(b-a))
O['years']={t:dict(film=round(D(t),3),ground=round(ground(C,age=D(t))[0]/g0,3),MW=round(ground(C,age=D(t))[0],3)) for t in range(0,16)}
O['flat_until_year']=round(5*math.log(.99/.85)/math.log(.99/.77),2)
O['cells_of_today_flat_until']=round(math.log(.99/.85)/(math.log(.99/.26)/10),2); O['cells_of_today_after_10']=round(.26/.85,3)       # 26% left after ten years
O['energy_10y_against_no_ageing']=round(sum(ground(C,age=D(i/100))[0] for i in range(1001))/1001/g0,3)
O['if_100pct_from_day_one_after_10']=.61
# --- the year: distance to the Sun, e = 0.0167
O['january_july_sunlight_pct']=[round(((1/(1-.0167))**2-1)*100,1),round(((1/(1+.0167))**2-1)*100,1)]
# --- rain, ITU-R P.838-3, fit formula from memory; it gives back the known 6 GHz and 10 GHz values. 5.8 GHz: k .00056, a 1.614. 4 km of rain, seen 51 deg high
for R_ in (5,25,50,100): O[f'rain_{R_}_mm_h_loss_pct']=round((1-10**(-.00056*R_**1.614*4/math.sin(math.radians(51))/10))*100,1)
if __name__=="__main__": json.dump(O,open("chain_out.json","w"),indent=1); print(json.dumps(O,indent=1))
