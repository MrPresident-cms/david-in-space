"""Draws the four figures from model_out.json. python3 figs.py -> fig/fig1..4 as SVG and PNG. Drawn for a column 90 mm wide, smallest text 7 pt."""
import json, os
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; import matplotlib.patheffects as pe
H = os.path.dirname(os.path.abspath(__file__)); O = json.load(open(os.path.join(H, 'model_out.json'))); os.makedirs(os.path.join(H, 'fig'), exist_ok=True)
INK, INK2, GRID = '#191919', '#5c5c5c', '#e4e4e4'; BLUE, ORANGE = '#257de0', '#f47230'; RAMP = ['#84b9f3', '#338ced', '#1b64be', '#0e3d7e']
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 7.5, 'axes.labelsize': 7.8, 'xtick.labelsize': 7.2, 'ytick.labelsize': 7.2, 'text.color': INK, 'axes.labelcolor': INK, 'xtick.color': INK2, 'ytick.color': INK2,
 'axes.edgecolor': '#b5b5b5', 'axes.linewidth': .6, 'axes.spines.top': False, 'axes.spines.right': False, 'axes.grid': True, 'grid.color': GRID, 'grid.linewidth': .5, 'axes.axisbelow': True, 'svg.fonttype': 'path', 'xtick.major.width': .5, 'ytick.major.width': .5, 'svg.hashsalt': 'arc'})
RING = [pe.withStroke(linewidth=2.2, foreground='white')]; DASH = dict(color=INK2, lw=1.1, ls=(0, (5, 3.2)))
def save(f, n):
    for e in ('svg', 'png'): f.savefig(os.path.join(H, 'fig', f'{n}.{e}'), dpi=300, facecolor='white', metadata={'Date': None} if e == 'svg' else None)
    plt.close(f)
def fig1():
    c = O['1_area']['curve']; f, a = plt.subplots(figsize=(3.54, 2.75), layout='constrained')
    for e, g, col in zip(c['eps'], c['G'], RAMP): a.plot(c['au'], g, color=col, lw=1.7); a.annotate(f'{100*e:.0f}%', (c['au'][0], g[0]), xytext=(-4, 0), textcoords='offset points', ha='right', va='center')
    a.axhline(1, **DASH); a.text(1.0, 1.03, 'break-even, G = 1', ha='right', va='bottom', color=INK2, path_effects=RING)
    a.text(.215, 1.95, 'the beam keeps', ha='left', va='bottom', color=INK2)
    a.set(xlim=(.21, 1.01), ylim=(0, 2.12), xlabel='distance of the collector from the Sun, au', ylabel='G: far film / near film, power per m²'); a.set_xticks([.3, .4, .5, .6, .7, .8, .9, 1.]); a.grid(axis='x', visible=False); save(f, 'fig1')
def fig2():
    f, a = plt.subplots(figsize=(3.54, 2.75), layout='constrained')
    for n, col, lab in (('good parts', ORANGE, 'good parts'), ('our design', BLUE, 'our design')):
        d = O['3_number'][n]; c = d['curve']; a.fill_between(c['N'], c['lo'], c['hi'], color=col, alpha=.13, lw=0); a.plot(c['N'], c['mid'], color=col, lw=1.7)
        a.text(1.5e6, c['mid'][-1], f"{lab}\nceiling {d['ceiling']['mid']:.2f}", va='center', ha='left')
    a.axhline(1, **DASH); a.text(1, 1.02, 'break-even, G = 1', va='bottom', color=INK2); a.set_xscale('log'); a.set(xlim=(1, 1e6), ylim=(0, 1.12), xlabel='number of collectors that share one receiver', ylabel='best G per m² of film, balance point')
    a.set_xticks([1, 100, 1e4, 1e6], ['1', '100', '10,000', '1 million']); a.minorticks_off(); a.grid(axis='x', visible=False)
    a.axvline(24, ymax=.42, color=INK2, lw=.6); a.text(24, .49, '24', ha='center', color=INK2); save(f, 'fig2')
def fig3():
    p = O['4_planet']; v = [('all power of the Sun', 1.), ('sunlight that hits the Earth', p['sunlight_on_Earth_share']['mid']), ('hard cap: heat of today’s\nabsorbed sunlight', p['hard_cap']['share_of_Sun']['mid']), ('electricity that warms\nthe Earth by 1 W/m²', p['share_for_1_W_m2']['mid']), ('electricity the world\nuses today', p['world_today']['share_of_Sun'])]
    f, a = plt.subplots(figsize=(3.54, 2.55), layout='constrained')
    def lab(x):
        if x == 1: return '1'
        m, e = f'{x:.1e}'.split('e'); return f'{m} × 10$^{{{int(e)}}}$'
    for i, (n, x) in enumerate(v): a.plot([1e-15, x], [i, i], color='#cce3fd', lw=2.2, solid_capstyle='butt', zorder=2); a.plot(x, i, 'o', ms=6, color=BLUE, mec='white', mew=1, zorder=3); a.text(x*3.2 if i else .2, i - (0 if i else .33), lab(x), va='center', ha='left' if i else 'center', fontsize=7.2)
    a.set_xscale('log'); a.set(xlim=(1e-15, 12), ylim=(4.5, -.6), xlabel='share of the Sun’s output'); a.set_yticks(range(5), [n for n, _ in v], color=INK); a.tick_params(axis='y', length=0)
    a.set_xticks([10.**k for k in range(-15, 1, 3)]); a.minorticks_off(); a.grid(axis='y', visible=False); a.spines['left'].set_visible(False); save(f, 'fig3')
def fig4():
    s = O['5_shade']; f, a = plt.subplots(figsize=(3.54, 2.45), layout='constrained')
    a.plot(s['curve']['angle_deg'], s['curve']['kept_back'], color=BLUE, lw=1.7); a.set(xlim=(0, 1), ylim=(0, 880), xlabel='angle to the side, seen from the Earth, degrees', ylabel='W per m² of film'); a.set_xticks([0, .25, .5, .75, 1.], ['0', '0.25', '0.5', '0.75', '1'])
    for n in ('good parts', 'our design'): h = s['heat_W_per_m2'][n]['mid']; a.plot([0, 1], [h, h], color=ORANGE, lw=1.7, ls='-' if n == 'our design' else (0, (1, 1)))
    a.plot([0, .16], [660, 660], color=BLUE, lw=1.2, ls=(0, (3, 2))); a.text(.175, 660, 'monthly mean on the line (Angel 2006)', va='center', fontsize=7)
    a.text(.36, 330, 'sunlight kept back from the Earth', va='center', fontsize=7.5); g = s['heat_W_per_m2']['good parts']['mid']; a.text(1, g + 12, 'heat, good parts', ha='right', va='bottom', fontsize=7.5); a.text(1, s['heat_W_per_m2']['our design']['mid'] + 7, 'heat, our design', ha='right', va='bottom', fontsize=7)
    a.grid(axis='x', visible=False); save(f, 'fig4')
fig1(); fig2(); fig3(); fig4()
