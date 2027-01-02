/* تعريب سطر حقوق الخريطة: أسماء المزودين تبقى (شرط الترخيص)، والكلمات حولها بالعربي */
(function(){const R=[[/Data from/g,'بيانات'],[/Traffic/g,'الزحمة:'],[/Imagery/g,'صور فضائية:'],[/Hillshade/g,'تضاريس:'],[/Leaflet/g,'Leaflet'],[/\|/g,'·']];
  function fix(el){const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){let t=n.nodeValue,o=t;for(const[a,b]of R)t=t.replace(a,b);if(t!==o)n.nodeValue=t}}
  const watched=new Map();
  function hook(){if(document.hidden)return;
    for(const [el,observer] of watched){if(!el.isConnected){observer.disconnect();watched.delete(el)}}
    document.querySelectorAll('.leaflet-control-attribution,.maplibregl-ctrl-attrib-inner').forEach(el=>{if(watched.has(el))return;el.setAttribute('dir','auto');fix(el);const observer=new MutationObserver(()=>{if(!document.hidden)fix(el)});observer.observe(el,{childList:true,subtree:true,characterData:true});watched.set(el,observer);});}
  {let iv=setInterval(hook,1500);setTimeout(()=>{clearInterval(iv);setInterval(()=>{if(!document.hidden)hook()},6000)},20000)}addEventListener('load',hook);document.addEventListener('visibilitychange',()=>{if(!document.hidden){hook();for(const el of watched.keys())fix(el)}})})();
