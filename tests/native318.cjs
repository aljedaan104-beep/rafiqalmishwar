const assert=require('node:assert/strict'),fs=require('node:fs');let n=0;const R=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const nat=R('js/39-native.js');
assert.match(nat,/if\(!C\|\|typeof C\.isNativePlatform!=='function'\|\|!C\.isNativePlatform\(\)\)return;/,'does nothing on web');n++;
for(const p of ['BackgroundGeolocation','LocalNotifications','KeepAwake','Share'])assert.match(nat,new RegExp("P\\('"+p+"'\\)"));n++;
assert.match(R('index.html'),/<script defer src="js\/min\/39-native\.js\?v=[0-9a-f]{8}"><\/script>/);n++;
assert.match(R('js/00-pwa.js'),/window\.Capacitor\?\.isNativePlatform\?\.\(\)\)return;/,'no service worker in app');n++;
assert.match(R('js/08-saved-barr.js'),/navigator\.standalone===true\|\|!!window\.Capacitor\?\.isNativePlatform\?\.\(\)/,'no install prompt in app');n++;
assert.match(R('worker/rafiq-ai.js'),/'capacitor:\/\/rafiqalmishwar\.com'\]/);n++;
console.log('native318: '+n+' assertions PASS');
