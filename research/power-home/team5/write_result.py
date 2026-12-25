import json
L=lambda f:json.load(open(f))
json.dump({
"question":"Would we notice a full ring of equal collectors by its steady flicker, and has anybody looked?",
"beat":"Real for the Weave ring as designed (7,708 wheels 50,000 km wide, 69,000 km from middle to middle, 40 km/s: 29.0 min). Formula and a separate brute-force program agree. Not real for wheels of 200 m.",
"assumptions":["blocks at least about 6,000 to 10,000 km wide","equal spacing, within about 5 to 10% of the gap","edge on: 0.82% chance for one ring at 0.565 au","star with a sharp edge"],
"simple rule":"flicker is typically 7% of the shade of ONE block (at most about 16% for wheels like ours), however many blocks there are",
"weave ring":{"flicker ppm, middle of all edge-on paths":66,"range 10 to 90%":[8,182],"share of paths over 10 ppm":.89,"constant dimming %":[.7,2.4],"extra light at 22 micron %":19,"at 12 micron %":9,"kept by exposure":{"TESS 20 s":1.0,"TESS 2 min":.992,"TESS 200 s":.978,"30 min":.03}},
"map":L('map.json'),"map_extra":L('extra.json'),"false_alarms":L('calibrate.json'),"found_again":L('rings_test.json')['summary'],"second_program":L('check2.json')['summary'],"lookalikes":L('lookalikes.json'),"limits_expected":L('expect.json'),
"kepler_warning":"Kepler's camera has its own comb at 48.94 per day = 29.4 min and multiples (arXiv 1306.5472). The Weave beat is 49.7 per day, very close.",
"not_checked":["no real light curve was read","addresses and field names of the archive are from memory, tested only against a fake archive","noise levels of TESS and Kepler, granulation formula: from memory","all papers were read through a summary tool, not word by word"],
"sources":{"Arnold 2005 (not opened, only through Wright 2016)":"https://arxiv.org/abs/astro-ph/0503580","Wright 2016":"https://arxiv.org/abs/1510.04606","Korpela, Sallmen, Leystra Greene 2015":"https://arxiv.org/abs/1505.07399","Socas-Navarro 2018 (title and review only)":"https://arxiv.org/abs/1802.07723","Lacki 2025":"https://arxiv.org/abs/2504.21157","co-orbital planets 2023":"https://arxiv.org/abs/2304.09209","review 2026 (parts)":"https://arxiv.org/abs/2605.21093","TESS period catalogue 2023":"https://arxiv.org/abs/2208.11721","Kepler camera lines":"https://arxiv.org/abs/1306.5472","TESS 20 s":"https://arxiv.org/abs/2108.09109"},
"mark":"slightly wow as a small honest search; the flicker itself is known physics; not groundbreaking"},open('result.json','w'),indent=1)
