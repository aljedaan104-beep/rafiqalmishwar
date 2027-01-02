/* يحمّل الميزات الثقيلة وقت الحاجة — يبنيه tools/build_lean.py */
(function(){var SRC='js/min/27-tour.js?v=3d1d19a3',N=["trOffer", "trStart", "trEnd"],S={},p=null;
function load(){return p||(p=new Promise(function(ok,no){var s=document.createElement('script');s.src=SRC;s.onload=ok;s.onerror=function(){p=null;no()};document.body.appendChild(s)}))}
N.forEach(function(n){S[n]=window[n]=function(){var a=arguments;return load().then(function(){if(window[n]!==S[n])return window[n].apply(null,a)}).catch(function(){try{toast('ما قدرت أفتحها الحين، تأكد من النت')}catch(_){}})}});
if(/^#(tour|%D8%AC%D9%88%D9%84%D8%A9|جولة)$/i.test(location.hash))load();addEventListener("hashchange",function(){if(/^#(tour|%D8%AC%D9%88%D9%84%D8%A9|جولة)$/i.test(location.hash))load()});})();
(function(){var SRC='js/min/36-split.js?v=e942280e',N=["splitOpen"],S={},p=null;
function load(){return p||(p=new Promise(function(ok,no){var s=document.createElement('script');s.src=SRC;s.onload=ok;s.onerror=function(){p=null;no()};document.body.appendChild(s)}))}
N.forEach(function(n){S[n]=window[n]=function(){var a=arguments;return load().then(function(){if(window[n]!==S[n])return window[n].apply(null,a)}).catch(function(){try{toast('ما قدرت أفتحها الحين، تأكد من النت')}catch(_){}})}});
})();
(function(){var SRC='js/min/45-chat.js?v=218c2434',N=["chStartGroup", "chLeave"],S={},p=null;
function load(){return p||(p=new Promise(function(ok,no){var s=document.createElement('script');s.src=SRC;s.onload=ok;s.onerror=function(){p=null;no()};document.body.appendChild(s)}))}
N.forEach(function(n){S[n]=window[n]=function(){var a=arguments;return load().then(function(){if(window[n]!==S[n])return window[n].apply(null,a)}).catch(function(){try{toast('ما قدرت أفتحها الحين، تأكد من النت')}catch(_){}})}});
if(/[#&]k=/i.test(location.hash))load();addEventListener("hashchange",function(){if(/[#&]k=/i.test(location.hash))load()});})();
(function(){var SRC='js/min/46-groups.js?v=fdbe3132',N=["grpsOpen", "grpsPick", "grpsFromCrew"],S={},p=null;
function load(){return p||(p=new Promise(function(ok,no){var s=document.createElement('script');s.src=SRC;s.onload=ok;s.onerror=function(){p=null;no()};document.body.appendChild(s)}))}
N.forEach(function(n){S[n]=window[n]=function(){var a=arguments;return load().then(function(){if(window[n]!==S[n])return window[n].apply(null,a)}).catch(function(){try{toast('ما قدرت أفتحها الحين، تأكد من النت')}catch(_){}})}});
if(/[#&]G=/i.test(location.hash))load();addEventListener("hashchange",function(){if(/[#&]G=/i.test(location.hash))load()});})();
