# loss of the solar cells per year at 0.565 AU, scaled from SOHO at 1 AU (arXiv 1505.07952: 22.5% in 17.2 years, 8.5 points of it from proton storms). fluence ~ r^-1.4 .. r^-2.7 (Solar Orbiter science nugget, 13 events)
import math
yr=17.2;pr=8.5/yr;rest=14/yr
for a in(1.4,2.7):
    f=(1/.565)**a;q=pr*f+rest;print('index %.1f: proton dose x%.2f, loss %.2f %% a year, left after 25 years %.0f %%'%(a,f,q,100*math.exp(-q/100*25)))
# rough: a 7 um coat instead of a normal cover glass lets protons in from 0.4 MeV instead of 4 MeV. damage dose ~ E^-2.1, loss = C log10(1+dose/Dx), C=0.12..0.15 for silicon
for C in(.12,.15):
    for sp in(1.6,2.1):
        x0=10**(.085/C)-1;g=10**sp
        for a in(1.4,2.7):
            f=g*(1/.565)**a;L=lambda t:C*math.log10(1+x0*f*t/yr);print('thin coat, C %.2f, dose ratio %.0f, index %.1f: loss %.0f %% in year 1, %.0f %% in 25 years (thick-cell formula, protons only)'%(C,g,a,100*L(1),100*L(25)))
