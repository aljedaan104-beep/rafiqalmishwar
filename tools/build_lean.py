#!/usr/bin/env python3
"""رفيق المشوار — بناء النسخة الخفيفة.
- يضغط css/app.css إلى css/app.min.css (csso). المتغير CSSO يحدد مكان الأداة
عدّل دايم الملفات الأصلية في js/ ثم شغّل:  python3 tools/build_lean.py 21.7
- يضغط كل ملف من js/ إلى js/min/ (terser) ويحدّث روابطه في index.html
- الجولة الصوتية (27-tour) تنزل وقت الحاجة عن طريق js/min/34-lazy.js
- يعيد بناء قائمة البصمات app-release.js (الرقم + بصمة كل ملف)"""
import hashlib,json,os,re,secrets,subprocess,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(ROOT)
ver=sys.argv[1] if len(sys.argv)>1 else None
H=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()
# ميزات تنزل وقت الحاجة: الدوال اللي تفتحها، ونمط الرابط اللي يحمّلها على طول (لو أحد فتح رابطها)
LAZY={'27-tour.js':['trOffer','trStart','trEnd'],'36-split.js':['splitOpen'],
      '45-chat.js':['chStartGroup','chLeave'],'46-groups.js':['grpsOpen','grpsPick','grpsFromCrew']}
LAZY_HASH={'27-tour.js':r'^#(tour|%D8%AC%D9%88%D9%84%D8%A9|جولة)$','45-chat.js':r'[#&]k=','46-groups.js':r'[#&]G='}
os.makedirs('js/min',exist_ok=True)
for f in sorted(os.listdir('js')):
    if not f.endswith('.js'):continue
    subprocess.run(['terser','js/'+f,'-c','passes=1','-m','--comments','false','-o','js/min/'+f],check=True)
# التنسيقات: css/app.css (المصدر) ← css/app.min.css (مضغوط، بدون إعادة ترتيب عشان ما يتغير شي في الأولوية)
CSSO=os.environ.get('CSSO','/tmp/csstool/node_modules/.bin/csso')
subprocess.run([CSSO,'css/app.css','--no-restructure','-o','css/app.min.css'],check=True)
idx=open('index.html',encoding='utf-8').read()
def ref(f):return 'js/min/'+f+'?v='+H('js/min/'+f)[:8]
# الجولة: رابط الملف المضغوط يُكتب داخل المحمّل
lazy_src='\n'.join(f"""(function(){{var SRC='{ref(f)}',N={json.dumps(ns)},S={{}},p=null;
function load(){{return p||(p=new Promise(function(ok,no){{var s=document.createElement('script');s.src=SRC;s.onload=ok;s.onerror=function(){{p=null;no()}};document.body.appendChild(s)}}))}}
N.forEach(function(n){{S[n]=window[n]=function(){{var a=arguments;return load().then(function(){{if(window[n]!==S[n])return window[n].apply(null,a)}}).catch(function(){{try{{toast('ما قدرت أفتحها الحين، تأكد من النت')}}catch(_){{}}}})}}}});
{('if(/'+LAZY_HASH[f]+'/i.test(location.hash))load();addEventListener("hashchange",function(){if(/'+LAZY_HASH[f]+'/i.test(location.hash))load()});') if f in LAZY_HASH else ''}}})();""" for f,ns in LAZY.items())
open('js/min/34-lazy.js','w',encoding='utf-8').write('/* يحمّل الميزات الثقيلة وقت الحاجة — يبنيه tools/build_lean.py */\n'+lazy_src+'\n')
def sub(m):
    d,mn,f=m.group(1) or '',m.group(2) or '',m.group(3)
    if f in LAZY:return '<script'+d+' src="'+ref('34-lazy.js')+'"></script>'
    if not mn:return '<script'+d+' src="js/'+f+'?v='+H('js/'+f)[:8]+'"></script>'  # ملف غير مضغوط (مثل 35-dock) يبقى كما هو
    return '<script'+d+' src="'+ref(f)+'"></script>'
# يحافظ على defer (من 22.2 كل السكربتات defer)
idx=re.sub(r'<script( defer)? src="js/(min/)?([0-9][^"?/]*\.js)\?v=[^"]*"></script>',sub,idx)
# ملفات ثابتة: التنسيقات المضغوطة وLeaflet المحلي
for f in ['css/app.min.css','css/leaflet-1.9.4.css','js/vendor/leaflet-1.9.4.js']:
    idx=re.sub(r'(href|src)="'+re.escape(f)+r'\?v=[^"]*"',lambda m:m.group(1)+'="'+f+'?v='+H(f)[:8]+'"',idx)
fc='css/fonts.css';idx=re.sub(r'<link rel="stylesheet" href="(?:https://fonts\.googleapis\.com/css2[^"]*|css/fonts\.css\?v=[^"]*)">','<link rel="stylesheet" href="'+fc+'?v='+H(fc)[:8]+'">',idx)
if ver:idx=re.sub(r'(id="rfVersion" dir="ltr">)[^<]*<',r'\g<1>'+ver+'<',idx)
open('index.html','w',encoding='utf-8').write(idx)
# قائمة البصمات
s=open('app-release.js',encoding='utf-8').read();m=re.search(r'const RAFIQ_RELEASE = (\{[\s\S]*\});',s);R=json.loads(m.group(1))
keep=[x for x in R['local'] if not x['url'].startswith(('js/','css/','fonts/'))]
urls=[u for u in re.findall(r'(?:src|href)="((?:js|css)/[^"]+)"',idx)]
urls+=[ref(f) for f in LAZY]
urls+=['fonts/'+f for f in sorted(os.listdir('fonts')) if f.endswith('.woff2')]
seen=set();loc=[]
for u in [x['url'] for x in keep]+urls:
    if u in seen:continue
    seen.add(u);loc.append({'url':u,'sha256':H(u.split('?')[0])})
R['local']=loc;R['remote']=[u for u in R.get('remote',[]) if 'leaflet' not in u];R['id']=secrets.token_hex(12);R['worker']=H('sw.js')
if ver:R['version']=ver
open('app-release.js','w',encoding='utf-8').write(s[:m.start(1)]+json.dumps(R,indent=2,ensure_ascii=False)+s[m.end(1):])
bad=[x['url'] for x in loc if H(x['url'].split('?')[0])!=x['sha256']]
print('version',R['version'],'files',len(loc),'mismatch',bad)
