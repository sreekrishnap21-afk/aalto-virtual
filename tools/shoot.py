"""Dev check: python tools/shoot.py out_dir name "js to run" [name js ...]"""
import os,sys,json,threading,http.server,functools,time
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root)); threading.Thread(target=s.serve_forever,daemon=True).start()
out=sys.argv[1]; W,Hh=(int(v) for v in (sys.argv[2].split('x')))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':W,'height':Hh}); err=[]
    pg.on('console',lambda m: m.type in('error','warning') and 'fonts' not in m.text and err.append(m.text[:1500])); pg.on('pageerror',lambda e: err.append('PAGE '+str(e)[:600]))
    pg.route('**/cdn.jsdelivr.net/npm/three@0.187.0/**',lambda r: r.fulfill(path=root+'/node_modules/three/'+r.request.url.split('three@0.187.0/')[1],content_type='text/javascript'))
    pg.route('**/fonts.g*/**',lambda r: r.abort())
    pg.add_init_script("window.__test=1;try{localStorage.setItem('ota-q','Medium')}catch{}")
    t=time.time(); pg.goto(f'http://127.0.0.1:{s.server_port}/index.html'); 
    try: pg.wait_for_function('window.__app&&window.__app.ready',timeout=90000)
    except Exception as e: print('NOT READY',err); sys.exit(1)
    print('ready',round(time.time()-t,1)); a=sys.argv[3:]
    for n,js in zip(a[::2],a[1::2]):
        t=time.time(); r=pg.evaluate('async()=>{const A=__app;'+js+'}'); pg.evaluate('()=>{__app.frame(.016)}'); pg.screenshot(path=f'{out}/{n}.jpg',type='jpeg',quality=85,timeout=120000); print(n,r,round(time.time()-t,1))
    print('info',pg.evaluate('()=>({t:__app.r.info.render.triangles,c:__app.r.info.render.calls})')); print('ERR',list(dict.fromkeys(err))[:6]); b.close()
