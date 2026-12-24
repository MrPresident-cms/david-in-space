# What does a touch do? Hand sums. Known values: density and strength of polyimide film and carbon fibre are round text book numbers.
import math
R=2.5e7; m2=.1; day=86400; n=2*math.pi/(157*day)
A=math.pi*R*R; M=A*m2; print(f'wheel: {A:.2e} m2, {M:.2e} kg')
w=2*n; print(f'spin 2 turns a lap: rim speed {w*R:.0f} m/s, two rims that meet pass at {2*w*R:.0f} m/s')
print('centre distance on a ring, km: flat ring',50000/.8,' steepest ring, far end',50000/.8/math.sqrt(1-.18**2),' near end',50000/.8/math.sqrt(1-.18**2)*1.18/.82)
for v in (10,30,50,100,200):
    print(f'{v} m/s: {v*v/2:.0f} J/kg, {v*v/2*m2:.0f} J/m2, whole wheel {M*v*v/2/4.184e15:.2f} megatons TNT but spread over {A/1e6:.1e} km2')
t=m2/1420; print(f'film {t*1e6:.0f} um: tearing it everywhere takes about {t*7e7:.0f} J/m2 (toughness 70 MJ/m3), melting-heat scale {m2*1.1e3*400:.0f} J/m2 for 400 K')
for name,s,E,rho in(('carbon cable at 1750 MPa',1.75e9,2.3e11,1800),('polyimide film',2.3e8,2.5e9,1420)):
    c=math.sqrt(E/rho); print(f'{name}: breaks at once in a straight pull above {s/(rho*c):.0f} m/s, stores {s*s/2/E/rho:.0f} J/kg before it breaks')
v0=math.sqrt(1.327e20/8.45e10)
for dv in (10,23,30,46,200): print(f'piece kicked by {dv} m/s: half axis changes by up to {2*dv/v0*8.45e7:.0f} km, moves {3*math.pi*2*dv/v0*8.45e7:.0f} km along in one lap')
for deg in (1.6,2.3,10,45): 
    v=2*math.sin(math.radians(deg/2))*v0; print(f'other ring at {deg} deg: {v/1e3:.1f} km/s, {v*v/2/1e6:.2f} MJ/kg (vaporising plastic: about 3 to 10 MJ/kg), overlap lasts up to {2*2*R/v/3600:.1f} h')
print('wheels',39e6,'with 25 years each:',39e6/25/365.25,'a day in the whole swarm, per ring',7700/25,'a year')
