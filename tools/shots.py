# يصوّر شاشات رفيق المشوار لفيديو الشرح (يشتغل في GitHub Actions لأن فيه نت للخرائط)
import asyncio,os,json,sys
from playwright.async_api import async_playwright
OUT='shots';os.makedirs(OUT,exist_ok=True)
LOC=(24.6995,46.6837)   # شارع التحلية، الرياض (مكان عام)
LOCB=(24.7046,46.6905)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
FAKE="""
window.mqtt={connect(url,o){const h={},c={connected:false,
 on(e,f){(h[e]=h[e]||[]).push(f);return c},
 subscribe(t,o2,cb){window.__sub=t.replace('/#','');window.__busSub(window.__sub);cb&&cb();return c},
 publish(t,p,o,cb){window.__busPub(t,typeof p==='string'?p:String(p));cb&&cb();return c},
 end(){c.connected=false}};
 window.__deliver=(t,p)=>{(h.message||[]).forEach(f=>f(t,{toString:()=>p,length:p.length}))};
 setTimeout(()=>{c.connected=true;(h.connect||[]).forEach(f=>f())},50);return c}};
"""
store={};pages=[];log=[]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        async def mk(name,loc,seed=''):
            ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA,locale='ar-SA',timezone_id='Asia/Riyadh',
                permissions=['geolocation','microphone','camera'],geolocation={'latitude':loc[0],'longitude':loc[1],'accuracy':8})
            pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            await pg.route(lambda u:'mqtt' in u and u.endswith('.js'),lambda r:r.fulfill(body=FAKE,content_type='application/javascript'))
            await pg.route(lambda u:'workers.dev' in u or 'supabase' in u,lambda r:r.abort())
            async def sub(prefix):
                for t,v in list(store.items()):
                    if t.startswith(prefix): await pg.evaluate('([t,p])=>window.__deliver(t,p)',[t,v])
            async def pub(t,v):
                if v=='': store.pop(t,None)
                else: store[t]=v
                for q in pages:
                    try: await q.evaluate('([t,p])=>window.__sub&&t.startsWith(window.__sub)&&window.__deliver(t,p)',[t,v])
                    except Exception: pass
            await pg.expose_function('__busSub',sub);await pg.expose_function('__busPub',pub)
            await pg.add_init_script(f"localStorage.setItem('rafiq.name','{name}');localStorage.setItem('rafiq.welcome','1');localStorage.setItem('rafiq.trk0','1');localStorage.setItem('rafiq.instx','1');{seed}")
            pages.append(pg);return pg,errs
        A,ea=await mk('أبو فهد',LOC)
        async def shot(name,wait=600):
            await A.wait_for_timeout(wait)
            try: await A.screenshot(path=f'{OUT}/{name}.jpg',type='jpeg',quality=92,animations='disabled',caret='hide',timeout=90000);log.append(name);print('shot',name,flush=True)
            except Exception as e: print('SHOTFAIL',name,str(e)[:120],flush=True)
        async def ev(js,wait=0):
            try: r=await A.evaluate(js)
            except Exception as e: print('ERR',js[:80],e,flush=True);r=None
            if wait: await A.wait_for_timeout(wait)
            return r
        await A.goto('http://localhost:8766/index.html');await A.wait_for_timeout(9000)
        await ev("themeSet('day')",1500)
        TH="document.querySelectorAll('.toast,#toast').forEach(t=>t.remove())"
        await ev(f"map.setView([{LOC[0]},{LOC[1]}],14,{{animate:false}})",4000)
        await ev("hmOpen(true)",600);await A.click('#hNewP');await A.wait_for_timeout(2500)
        try: await A.click('#wGo');await A.wait_for_timeout(2000)
        except Exception as e: print('wGo',e)
        await ev(f"live.roster.set('bbbbbbbb',{{n:'سعد'}});upsertMember('bbbbbbbb',{{n:'سعد',c:'#2a9d8f',la:{LOCB[0]},ln:{LOCB[1]},a:8,v:0,t:Date.now(),s:false}});live.roster.set('cccccccc',{{n:'ناصر'}});upsertMember('cccccccc',{{n:'ناصر',c:'#e76f51',la:24.6952,ln:46.6930,a:8,v:12,t:Date.now(),s:false}})",1200)
        await ev("try{setDest({n:'نقطة التجمّع: مخيم الطلعة',la:24.7030,ln:46.6960})}catch(e){}",1000)
        await ev("setView('trip',true)",1500)
        await ev("map.setView([24.7000,46.6890],15,{animate:false})",4000);await ev(TH,100);await shot('s25_trip')
        await ev("setView('home')",800);await ev("WT.open=true;wtPaint()",600)
        try: await A.click('#wtMicB');await A.wait_for_timeout(1200)
        except Exception as e: print('mic',e)
        await ev("WT.log.unshift({id:'bbbbbbbb',n:'سعد',t:Date.now()-60000,u:new Uint8Array(24000)});wtPaint()",300)
        await ev(TH,100);await shot('s26_walkie')
        await ev("wvOpen()",3000)
        try: await A.click('#wvGo');await A.wait_for_timeout(3500);await shot('s27_video',0)
        except Exception as e: print('wv',e)
        eb=[]
        json.dump({'shots':log,'errsA':ea,'errsB':eb},open(f'{OUT}/log.json','w'),ensure_ascii=False,indent=1)
        print('errors A',ea[:5]);await b.close()
asyncio.run(main())
