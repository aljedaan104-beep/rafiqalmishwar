// ينسخ ملفات موقع رفيق المشوار (فرع pilot-phase10-20261225) إلى www/ عشان تنحط داخل التطبيق.
// الاستخدام:  SITE_DIR=../site node scripts/sync-web.mjs
import fs from 'node:fs';import path from 'node:path';
const SRC=path.resolve(process.env.SITE_DIR||'../site'),OUT=path.resolve('www');
const KEEP=['index.html','privacy.html','app-release.js','manifest.webmanifest','logo.svg','falcon-flight.svg','falcon-sticker.svg','falcon-wide.svg',
  'fadaa4-mark.png','icon-192.png','icon-512.png','apple-touch-icon.png','favicon-32.png','og.png','css','fonts','js','data','i'];
const SKIP=new Set(['sw.js','worker','tests','tools','.git','.github','CNAME','404.html','robots.txt']);
if(!fs.existsSync(path.join(SRC,'index.html')))throw new Error('ما لقيت index.html في '+SRC);
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
let n=0;const cp=(a,b)=>{const st=fs.statSync(a);if(st.isDirectory()){fs.mkdirSync(b,{recursive:true});for(const f of fs.readdirSync(a))if(!SKIP.has(f))cp(path.join(a,f),path.join(b,f))}else{fs.copyFileSync(a,b);n++}};
for(const f of KEEP){const a=path.join(SRC,f);if(fs.existsSync(a))cp(a,path.join(OUT,f))}
const idx=fs.readFileSync(path.join(OUT,'index.html'),'utf8');
for(const m of idx.matchAll(/(?:src|href)="((?:js|css)\/[^"?]+)/g))if(!fs.existsSync(path.join(OUT,m[1])))throw new Error('ملف ناقص: '+m[1]);
if(!/39-native\.js/.test(idx))throw new Error('index.html ما يحمّل js/min/39-native.js (لازم نسخة 31.8 أو أحدث)');
const ver=(idx.match(/id="rfVersion" dir="ltr">([^<]*)</)||[])[1]||'?';
fs.writeFileSync(path.join(OUT,'native-version.txt'),ver+'\n');
console.log(`نسخت ${n} ملف من ${SRC} — نسخة الموقع ${ver}`);
