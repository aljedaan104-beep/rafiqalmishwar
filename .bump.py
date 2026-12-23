# يحدّث أرقام نسخ ملفات js في index.html بعد أي تعديل
import hashlib,re,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
s=open('index.html',encoding='utf-8').read()
def f(m):
    fn=m.group(1);h=hashlib.sha1(open('js/'+fn,'rb').read()).hexdigest()[:8];return f'<script src="js/{fn}?v={h}"></script>'
n=re.sub(r'<script src="js/([\w.-]+\.js)\?v=[0-9a-f]+"></script>',f,s)
if n!=s:open('index.html','w',encoding='utf-8').write(n);print('bumped')
else:print('no change')
