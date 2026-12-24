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
        await ev(f"map.setView([{LOC[0]},{LOC[1]}],14,{{animate:false}})",6000)
        await shot('s01_home',1500)
        await ev("hmOpen(true)",700);await shot('s02_menu')
        await ev("hmOpen(false)",400)
        # البحث
        await A.click('#q');await A.fill('#q','أقرب محطة وقود');await A.keyboard.press('Enter');await A.wait_for_timeout(7000);await shot('s03_search')
        await ev("document.getElementById('res').hidden=true;setView('home')",800)
        await ev("setView('bsl',true)",2500);await shot('s04_compass')
        await ev("setView('plc',true)",9000);await shot('s05_places')
        try: await A.click('[data-f=fuel]');await A.wait_for_timeout(6000);await shot('s06_fuel')
        except Exception as e: print('fuel',e)
        await ev("setView('home')",500);await ev(f"map.setView([{LOC[0]},{LOC[1]}],17,{{animate:false}})",6000);await shot('s07_shops',1500)
        await ev("(()=>{const m=[...document.querySelectorAll('.shmk')].find(e=>/k-(fuel|food)/.test(e.className))||document.querySelector('.shmk');m&&m.click()})()",900);await shot('s08_shopcard')
        await ev("$('qkInfo')&&($('qkInfo').hidden=true)",300)
        await ev("setView('wx',true)",8000);await shot('s09_wx_now')
        for v,n in [('days','s10_wx_days'),('wind','s11_wx_wind'),('rain','s12_wx_rain')]:
            try: await A.click(f'#cv button[data-v={v}]');await A.wait_for_timeout(6000);await shot(n)
            except Exception as e: print(v,e)
        await ev("setView('barr',true)",8000);await shot('s13_barr')
        for v,n in [('fy','s14_barr_fy'),('fq','s15_barr_fq')]:
            try: await A.click(f'#cv button[data-v={v}]');await A.wait_for_timeout(5000);await shot(n)
            except Exception as e: print(v,e)
        await ev("setView('home')",500);await ev(f"map.setView([{LOC[0]},{LOC[1]}],14,{{animate:false}})",3000)
        await ev("$('lay').hidden=false",800);await shot('s16_layers')
        await ev("$('lay').hidden=true;OV.quake=true;OV.volc=true;OV.qp='month';OV.qm='2.5';ovApply()",1500)
        await ev("map.setView([24.5,41.5],5,{animate:false})",9000);await shot('s17_quakes')
        await ev("(()=>{const v=document.querySelector('.vlmk');v&&v.click()})()",900);await shot('s18_volcano')
        await ev("$('qkInfo')&&($('qkInfo').hidden=true);OV.quake=false;OV.volc=false;ovApply()",500)
        await ev(f"map.setView([{LOC[0]},{LOC[1]}],15,{{animate:false}})",3000)
        await ev("setView('pray',true)",2500);await shot('s19_pray')
        await ev("(()=>{const c=document.getElementById('cv');c&&(c.scrollTop=c.scrollHeight);const k=document.getElementById('card');k&&(k.scrollTop=k.scrollHeight)})()",900);await shot('s20_alarm')
        await ev("crew.length=0;crew.push({n:'سعد',p:'966500000001',s:true},{n:'ناصر',p:'966500000002',s:true},{n:'أبو خالد',p:'966500000003'},{n:'فيصل',p:'966500000004',sel:false});setView('grp',true)",1500);await shot('s21_group')
        await ev("crew.length=0;setView('home')",800)
        await ev("hmOpen(true)",600);await A.click('#hNewP');await A.wait_for_timeout(2500);await shot('s22_share')
        url=await ev("location.origin+location.pathname+location.hash+'.'+newInvite()")
        try: await A.click('#wGo');await A.wait_for_timeout(2000)
        except Exception as e: print('wGo',e)
        B,eb=await mk('سعد',LOCB)
        await B.goto(url);await B.wait_for_timeout(5000)
        await B.screenshot(path=f'{OUT}/s23_join.jpg',type='jpeg',quality=92,animations='disabled',timeout=90000);print('shot s23_join')
        await B.fill('#jName','سعد');await B.click('#joinForm button.pri');await B.wait_for_timeout(2500)
        await ev("setView('trip',true)",1500);await shot('s24_request')
        try: await A.click('[data-ok]');await A.wait_for_timeout(3500)
        except Exception as e: print('ok',e)
        await ev(f"map.setView([{(LOC[0]+LOCB[0])/2},{(LOC[1]+LOCB[1])/2}],15,{{animate:false}})",4000);await shot('s25_trip')
        await ev("setView('home')",800);await ev("WT.open=true;wtPaint()",600)
        try: await A.click('#wtMicB');await A.wait_for_timeout(1200)
        except Exception as e: print('mic',e)
        await shot('s26_walkie')
        await ev("wvOpen()",3000)
        try: await A.click('#wvGo');await A.wait_for_timeout(3500);await shot('s27_video',0)
        except Exception as e: print('wv',e)
        await ev("wvClose()",500)
        await ev("startDrive()",5000);await shot('s28_drive',1500)
        await ev("stopDrive&&stopDrive()",1500)
        await ev("setView('set',true)",2000);await shot('s29_settings')
        await ev("(()=>{const b=[...document.querySelectorAll('#cv h3')].find(h=>h.textContent.includes('النسخة الاحتياطية'));b&&b.scrollIntoView({block:'start'})})()",900);await shot('s30_backup')
        await ev("setView('home')",500);await ev("openInstall()",1200);await shot('s31_install')
        json.dump({'shots':log,'errsA':ea,'errsB':eb},open(f'{OUT}/log.json','w'),ensure_ascii=False,indent=1)
        print('errors A',ea[:5]);await b.close()
asyncio.run(main())
