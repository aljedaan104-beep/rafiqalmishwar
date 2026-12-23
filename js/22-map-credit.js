/* تعريب سطر حقوق الخريطة: أسماء المزودين تبقى (شرط الترخيص)، والكلمات حولها بالعربي */
(function(){const R=[[/Data from/g,'بيانات'],[/Traffic/g,'الزحمة:'],[/Imagery/g,'صور فضائية:'],[/Hillshade/g,'تضاريس:'],[/Leaflet/g,'Leaflet'],[/\|/g,'·']];
  function fix(el){const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){let t=n.nodeValue,o=t;for(const[a,b]of R)t=t.replace(a,b);if(t!==o)n.nodeValue=t}}
  function hook(){document.querySelectorAll('.leaflet-control-attribution,.maplibregl-ctrl-attrib-inner').forEach(el=>{if(el.__ar)return;el.__ar=1;el.setAttribute('dir','auto');fix(el);new MutationObserver(()=>fix(el)).observe(el,{childList:true,subtree:true,characterData:true})})}
  setInterval(hook,1500);addEventListener('load',hook)})();
