import numpy as np,json,ringhunt as R,synth as S
rng=np.random.default_rng(8);st=dict(M=.9,R=.9,Teff=5400);L=[R.search(S.reduced(S.star(rng,p,.9,.9,5400,sectors=3)),st)['limit95_ppm'] for p in(30,40,50)]
o={}
for n in(200,1000):
    q=[dict(st,limit95_ppm=L[i%3]) for i in range(n)];o[n]=[(x['orbit_au'],x['block_radius_km'],x['beat_min_for_the_sun'],x['rings_expected_if_every_star_had_one'],x['share_of_stars_with_such_a_ring_below'][:16]) for x in R.summary(q)]
print({k:round(v,1) for k,v in L[1].items()})
for k,v in o.items():
    print(k,'stars');[print('  ',x) for x in v]
json.dump(o,open('expect.json','w'),indent=1)
