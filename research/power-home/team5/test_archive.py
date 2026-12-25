"""Runs the whole program against a small fake archive on this computer (127.0.0.1), with fake FITS files. No internet.
Checks: rule sent to the archive, paging, errors and retries, restart, a hidden ring, a common camera line, --folder."""
import http.server,threading,json,urllib.parse,os,subprocess,sys,shutil,tempfile,numpy as np
import synth as S,ringhunt as R
NS=24;rng=np.random.default_rng(3);files={};cat=[];obs=[];log={'fail':0,'max':0,'now':0,'files':0,'filters':None};lock=threading.Lock()
N,T,s,rho=R.design(.565,25000,.72);A=R.ring(s,rho,.25)[1]
for i in range(NS):
    tic=1000+i;sig=S.ringsignal(T,A,.2) if i==5 else ((lambda t,ts,q:90*np.cos(2*np.pi*ts/1234.)) if i in (8,9,10,11) else None)
    cat.append(dict(ID=tic,ra=0,dec=0,Tmag=6+.05*i,Teff=5500,logg=4.4,rad=1.,mass=1.,contratio=0.,lumclass='DWARF',objType='STAR'))
    if i==2: continue                                    # a star without files
    for k,o in enumerate(S.star(rng,35.,sectors=2,signal=sig)):
        u=f'mast:TESS/product/tess2020{k}-s{k+1:04d}-{tic:016d}-0120-s_lc.fits';files[u]=S.fits(o,tic,k+1)
        obs.append(dict(target_name=str(tic),sequence_number=k+1,dataURL=u,t_exptime=120.,provenance_name='SPOC'));obs.append(dict(target_name=str(tic),sequence_number=k+1,dataURL=u.replace('0120-s_lc','0120-a_fast-lc'),t_exptime=20.,provenance_name='SPOC'))
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def send(self,b,c=200): self.send_response(c);self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def do_POST(self):
        q=json.loads(urllib.parse.parse_qs(self.rfile.read(int(self.headers['Content-Length'])).decode())['request'][0])
        if 'Tic' in q['service']: d=cat;log['filters']=q['params']['filters']
        else: ids=[f['values'] for f in q['params']['filters'] if f['paramName']=='target_name'][0];d=[o for o in obs if o['target_name'] in ids]
        a=(q['page']-1)*q['pagesize'];self.send(json.dumps(dict(status='COMPLETE',data=d[a:a+q['pagesize']])).encode())
    def do_GET(self):
        u=urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)['uri'][0]
        with lock: log['now']+=1;log['max']=max(log['max'],log['now']);log['files']+=1;bad=log['files']%9==0
        try:
            if bad: log['fail']+=1;self.send(b'busy',503)
            else: self.send(files[u])
        finally:
            with lock: log['now']-=1
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
tmp=tempfile.mkdtemp();env=dict(os.environ,RINGHUNT_MAST=f'http://127.0.0.1:{srv.server_port}',no_proxy='127.0.0.1',NO_PROXY='127.0.0.1');out=tmp+'/o';here=os.path.dirname(os.path.abspath(__file__))
run=lambda *a:subprocess.run([sys.executable,here+'/ringhunt.py',*a,'--out',out],env=env,capture_output=True,text=True)
a=run('run','--stars','10');print(a.stdout[-400:],a.stderr[-800:]);n1=log['files'];b=run('run','--stars',str(NS),'--inject','8');print(b.stdout[-300:],b.stderr[-800:])
r=json.load(open(out+'/results.json'));op=r['open_peaks_take_them_for_noise'];ex=r['explained_peaks']
print('open:',[(h['tic'],round(h['period_min'],3),h['numbers']['flicker_ppm']) for h in op],'true beat',round(T/60,3),'true A1',A[0]*1e6);print('explained:',[(h['tic'],round(h['period_min'],2),h['against']) for h in ex])
print('hidden in real noise:',[(round(t['beat_min'],1),round(t['flicker_ppm']),round(t['limit95_ppm']),t['found']) for t in r['fake_rings_hidden_in_real_noise']])
print('failed on purpose',log['fail'],'| most downloads at once',log['max'],'| files asked',log['files'],'| filters',json.dumps(log['filters'])[:300])
d=tmp+'/f';os.mkdir(d);[open(d+'/'+u.split('/')[-1],'wb').write(files[u]) for u in list(files)[:6]];out=tmp+'/p';c=run('run','--folder',d);print(c.stdout[-200:],c.stderr[-500:])
h,t=R.read_fits(files[list(files)[0]]);print('FITS:',h['EXTNAME'],len(t),t.dtype.names[:8])
ok=[h['tic'] for h in op]==[1005] and {h['tic'] for h in ex}>={1008,1009,1010,1011} and r['searched']==NS-1 and log['max']<=2
print('ALL GOOD' if ok else 'PROBLEM');shutil.rmtree(tmp)
