# Team 3: energy balance only. Units: W, K, kg, TW. Seeded Monte Carlo, median and 5-95 %.
import numpy as np, json
r=np.random.default_rng(3); N=200000; U=lambda a,b:r.uniform(a,b,N)
q=lambda x:[float(f'{v:.3g}') for v in np.percentile(x,[50,5,95])]
A=5.101e14; YRH=8766
R={}
# (a) new heat on Earth per watt at the plug
tr=lambda lo,m,hi:r.triangular(lo,m,hi,N)
H=dict(
 space_plan=1/(.98*U(.90,.99)*U(.70,.88)*U(.88,.97)),
 nuclear=1/U(.32,.36), coal=1/U(.35,.45), gas=1/U(.45,.60), geothermal=1/U(.08,.18), wind=np.zeros(N))
k=U(.65,.85); cell=U(.05,.15); el=U(.19,.24)*U(.75,.90)      # k: part of ground-reflected light that leaves the Earth
for n,(a,b) in dict(panels_bright_sand=(.38,.45),panels_desert=(.25,.38),panels_grass=(.17,.23),panels_dark=(.08,.14)).items():
    H[n]=(U(a,b)-cell)*k/el
R['heat_per_useful_W']={n:q(v) for n,v in H.items()}
R['space_heat_exact']=dict(nasa=round(19.845/12.97,2),tested_parts_only=round(5.967/1.253,2),high=round(35.887/28.52,2))
R['desert_panel_beats_space_share']={n:round(float((H[n]<H['space_plan']).mean()),2) for n in ('panels_bright_sand','panels_desert','panels_grass')}
# check with measured parks: albedo fall .0128 (Wei 2024) .. .030 (Delft), 12.6 W/m2 electric per land
R['panels_from_measured_parks']=[round(d*S*.75/12.6,2) for d,S in ((.0128,200),(.0299,240))]
# warming
lam=tr(2.5,3,4)/3.93                      # K per W/m2, long run
tcre=tr(.27,.45,.63)/1000                 # K per GtCO2
R['TW_for_warming']={n:{str(d):q(d/lam*A/v/1e12) for d in (.1,.5,1)} for n,v in H.items() if n in('space_plan','nuclear','geothermal','panels_desert','panels_grass','panels_bright_sand') and (np.percentile(v,5)>0)}
R['heat_TW_for_warming']={str(d):q(d/lam*A/1e12) for d in (.1,.5,1)}
Ts=H['space_plan']*1e12/A*lam             # 1 TW for ever
R['space_1TW_forever_K']=q(Ts)
g=dict(coal=U(.82,1.0),gas=U(.35,.45))
for n in g:
    y=g[n]*1e9*YRH*1e3/1e12*1e0/1e0       # kg/kWh * kWh per TW-year -> Gt : 1 TW-yr = 8.766e12 kWh
    y=g[n]*8.766e12/1e12
    R[n+'_1TW_one_year_K']=q(y*tcre); R[n+'_months_equal_to_space_forever']=q(12*Ts/(y*tcre))
    R[n+'_years_at_1TW_for']={str(d):q((d-0)/(y*tcre)) for d in(.1,.5,1)}
# same question, forcing at 100 years only (no sensitivity needed)
R['all_human_energy_20TW_from_space_K']=q(20*Ts)
R['white_roof_m2_per_useful_W']=q(H['space_plan']/(U(180,240)*U(.4,.6)*k))
# own weak field: shade of the net against the power (W per useful W); net 12 % cover, sun 200-230
R['own_field_net_colour_W_per_W']={'dark net on grass':round(200*.12*(.20-.10)*.75/.77,1),'white net on forest':round(200*.12*(.13-.60)*.75/.77,1)}
# (b) limits
h,c,kB,e=6.62607e-34,2.99792e8,1.380649e-23,1.602177e-19; Sun,Tc=5772.,300.
x=Tc/Sun; lands=1-4/3*x+x**4/3; carnot=1-x
def stack(f):
    E=np.linspace(.02,8,2000)*e; n=lambda E,T,mu=0:2*np.pi*E**2/(h**3*c**2)/np.expm1(np.clip((E-mu)/(kB*T),1e-9,600))
    gin=f*n(E,Sun)+(1-f)*n(E,Tc); best=np.zeros_like(E)
    for z in np.linspace(0,.9995,3000): best=np.maximum(best,z*E*(gin-n(E,Tc,z*E)))
    return np.trapezoid(best,E)/(f*5.670374e-8*Sun**4) if hasattr(np,'trapezoid') else np.trapz(best,E)/(f*5.670374e-8*Sun**4)
f1=1361/(5.670374e-8*Sun**4)
R['limits']=dict(landsberg=round(lands,4),carnot=round(carnot,4),stack_full_light=round(stack(1),3),stack_plain_sun=round(stack(f1),3))
top=R['limits']['stack_full_light']; plain=R['limits']['stack_plain_sun']
near=dict(cells=.35,inside=.90,to_radio=.63,air=.98,field=.95,back=.78,grid=.90)
whe=dict(cells=.17,to_beam=.405,reaches_station=.40,station=.212,radio_and_field=.63*.735*.815*1.012,back=.51,grid=.75)
R['gain_if_step_perfect']={nm:{s:round(((top if s=='cells' else 1)/v),2) for s,v in d.items()} for nm,d in(('near',near),('wheel',whe))}
R['gain_cells_plain_sun']=dict(near=round(plain/.35,2),wheel=round(plain/.17,2))
R['share_now']=dict(near=round(100*np.prod(list(near.values())),2),wheel=round(100*np.prod(list(whe.values())),4))
# (c) goods. kWh of electricity saved on Earth per kg landed
G=dict(aluminium=14.1,solar_silicon=57,chip_silicon=108,hydrogen=52,finished_wafer=7800)
st={y:2e6*.997*YRH*y/5.9e6 for y in(10,30)}
R['goods_kWh_per_kg']=G; R['station_kWh_per_launched_kg']={k_:round(v) for k_,v in st.items()}
R['station_vs_goods_10y']={n:round(st[10]/v) for n,v in G.items()}
R['kg_per_day_equal_to_one_wheel_by_wave']={n:round(103*24/v,1) for n,v in G.items()}
R['wheel_20.5MW_making_goods_MW_saved']=dict(same_effort=20.5,over_wave=round(20.5/.103))
R['world']=dict(aluminium_TWh=round(72e9*14.1/1e9),polysilicon_TWh=round(2e9*57/1e9),share_of_electricity=round((72*14.1+2*57)/31000,3))
json.dump(R,open('result.json','w'),indent=1); print(json.dumps(R,indent=1))
