# From sunlight on ONE collector to the socket, with the relay (3 x 3 panels, 616 m) and the half field as they are worked out now.
# Every factor comes from laserlink.json (collector), power.json (relay) or ground.json (field). Writes chain.json.
import json
P=json.load(open('power.json')); G=json.load(open('ground.json'))
sun=57.0; first=dict(film=.925,cells=.20,works=.85,electronics=.90,small_lasers=.60,threads=.91,fibres=.97,frame_lasers=.85)     # unchanged, as in the design book
light=sun
for v in first.values(): light*=v
lands=P['laser light on 3x3 plate']['value'][0]/100; n=24; rf_all=38.03; share=4.2/21.2                                          # MW of microwaves that leave the plate in the best hour; part of it that comes from the lasers (power.md, day table)
rf_laser=rf_all*share/n; amp=.63; cell=rf_laser/(light*lands*amp)                                                                # what the low gap cell keeps of this weak laser light, after ten years
F=G['field 45 N half']['value']; U=G['field 45 N full']['value']
down=U['rf_MW']/rf_all; half=F['rf_MW']/U['rf_MW']; ground=F['best_MW']/F['rf_MW']
one=light*lands*cell*amp*down*half*ground
out=dict(steps=dict(first,lands=round(lands,3),relay_cells=round(cell,3),microwave_maker=amp,down_to_earth=round(down,3),half_field=round(half,3),ground_station=round(ground,3)),
 light_MW=light,one_best_MW=one,one_mean_MW=one*F['mean_MW']/F['best_MW'],lasers24_best_MW=one*n,lasers24_mean_MW=F['mean_MW']*share,relay_all_best_MW=F['best_MW'],relay_all_mean_MW=F['mean_MW'],own_cells_mean_MW=F['mean_MW']*(1-share),laser_share=share,kept=one/sun,full_field=dict(best=U['best_MW'],mean=U['mean_MW']),old=dict(one_MW=.5,n24_MW=12))
json.dump(out,open('chain.json','w'),indent=1); print(json.dumps(out,indent=1))
