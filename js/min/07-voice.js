const spClean=e=>String(e||"").replace(/[\u{1F000}-\u{1FFFF}\u2190-\u21FF\u2300-\u27BF\u2B00-\u2BFF\uFE0F\u200D·•«»*#_`|]/gu," ").replace(/https?:\/\/\S+/g,"").replace(/\s+/g," ").trim();var SPG=0;function arVoice(){const e=speechSynthesis.getVoices().filter(e=>/^ar/i.test(e.lang));if(!e.length)return null;const t=e=>(/premium|enhanced|neural|natural|online|wavenet/i.test(e.name)?100:0)+(/maged|majed|hamed|zariyah|laila|google/i.test(e.name)?20:0)+(/ar[-_]SA/i.test(e.lang)?10:0)+(e.localService?0:3);return e.sort((e,n)=>t(n)-t(e))[0]}try{speechSynthesis.onvoiceschanged=()=>{}}catch(e){}const RAFIQ_LOW_VOLUME=0.05;var VOL=RAFIQ_LOW_VOLUME;const SPC={u:null,t:"",i:0,done:null};function spUtt(e,t){const n=SPG,s=t;t=s&&(()=>{n===SPG&&s()});const o=new SpeechSynthesisUtterance(e);o.lang="ar-SA",o.volume=VOL,o.__done=t,SPC.u=o,SPC.t=e,SPC.i=0,o.onstart=()=>{SPC.u=o,SPC.t=e,SPC.i=0},o.onboundary=e=>{SPC.u===o&&(SPC.i=e.charIndex||0)};const r=arVoice();return r&&(o.voice=r),o.onend=o.onerror=()=>{if(!o.__dead){SPC.u===o&&(SPC.u=null);try{t&&t()}catch(e){}window.vmLater&&vmLater(700)}},o}function speak(e,t){if(!("speechSynthesis"in window)||drv.on&&drv.mute)t&&t();else try{window.vmStop&&vmStop(),speechSynthesis.cancel(),speechSynthesis.speak(spUtt(spClean(e),t))}catch(e){t&&t()}}function speakQ(e){if(!(e=spClean(e))||!("speechSynthesis"in window)||drv.on&&drv.mute)return;const t=Date.now();if(!(e===speakQ.last&&t-speakQ.t<6e3)){speakQ.last=e,speakQ.t=t;try{window.vmStop&&vmStop(),speechSynthesis.speak(spUtt(e))}catch(e){}}}const normAr=e=>String(e||"").replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[؟?!.,،]/g," ").replace(/\s+/g," ").trim(),ovOn=e=>{const t=document.querySelector('[data-ov="'+e+'"]');return t&&"true"===t.getAttribute("aria-pressed")},ovSet=(e,t)=>{const n=document.querySelector('[data-ov="'+e+'"]');n&&ovOn(e)!==t&&n.click()},ACTIONS={drive_start:["ابدأ القيادة",()=>startDrive()],drive_end:["أنهيت القيادة",()=>stopDrive()],panel_small:["صغّرت لوحة القيادة",()=>{drv.on||startDrive(),drv.mini||$("dvMin").click()}],panel_big:["كبّرت لوحة القيادة",()=>{drv.mini&&$("drive").click()}],mute:["كتمت الصوت",()=>{drv.mute||$("dvMute").click()}],unmute:["شغّلت الصوت",()=>{drv.mute&&$("dvMute").click()}],night_on:["شغّلت الوضع الليلي",()=>themeSet("night")],night_off:["طفيت الوضع الليلي",()=>themeSet("day")],settings:["فتحت الإعدادات",()=>setView("set",!0)],prayer:["هذي أوقات الصلاة",()=>setView("pray",!0)],red_on:["شغّلت الوضع الأحمر",()=>themeSet("red")],back_track:["أرجعك على نفس أثرك",()=>btStart()],heading_up:["الخريطة مع اتجاه سيرك",()=>{drv.hup=!0,LS.set("rafiq.hup","1"),hupApply()}],north_up:["الشمال فوق",()=>{drv.hup=!1,LS.set("rafiq.hup","0"),hupApply()}],my_location:["هذا موقعك",()=>{drv.follow=0,locate()}],zoom_in:["",()=>map.zoomIn()],zoom_out:["",()=>map.zoomOut()],share_location:["فتحت مشاركة الرحلة",()=>openTripEntry()],walkie:["فتحت اللاسلكي",()=>{if(!wtOk())return"nogroup";WT.open=!0,WT.unread=0,wtPaint()}],speaker_on:["شغّلت سماعة اللاسلكي",()=>{if(!wtOk())return"nogroup";wtSpk(!0)}],speaker_off:["قفلت سماعة اللاسلكي",()=>{if(!wtOk())return"nogroup";wtSpk(!1)}],weather:["هذا الطقس",()=>setView("wx",!0)],route_screen:["فتحت طريق ومسافة",()=>setView("measure",!0)],offline_maps:["فتحت الخرائط بدون نت",()=>setView("offline",!0)],clear_saved:["فتحت مسح المحفوظات",()=>{cleanOpen=!0,setView("saved",!0)}],clear_search:["مسحت سجل البحث",()=>qhClear()],rain_on:["أظهرت المطر",()=>ovSet("rain",!0)],rain_off:["أخفيت المطر",()=>ovSet("rain",!1)],clouds_on:["أظهرت السحب",()=>ovSet("cloud",!0)],clouds_off:["أخفيت السحب",()=>ovSet("cloud",!1)],traffic_on:["أظهرت الزحمة",()=>ovSet("traffic",!0)],traffic_off:["أخفيت الزحمة",()=>ovSet("traffic",!1)],cams_on:["أظهرت الكاميرات",()=>ovSet("cams",!0)],cams_off:["أخفيت الكاميرات",()=>ovSet("cams",!1)],sand_on:["أظهرت الرمال",()=>ovSet("sand",!0)],sand_off:["أخفيت الرمال",()=>ovSet("sand",!1)],map_satellite:["خريطة القمر الصناعي",()=>showBase("sat")],map_normal:["الخريطة العادية",()=>showBase(gKey?"goo":"vec")],route_offroad:["وضع الطريق البري",()=>{setView("measure",!0),setMode("bar")}],close:["",()=>{const e=$("res");e.hidden?"home"!==view&&setView("home"):(e.hidden=!0,askMode(!1))}],share_app:["",()=>shareApp()],compass:["",()=>{const e=pts.length>1?[pts[pts.length-1],endName("b")||"نقطة الوصول"]:window.__cmpPlace?[[window.__cmpPlace[0],window.__cmpPlace[1]],window.__cmpPlace[2]]:null;e?cmpOpen(e[0],e[1]):toast("حدد نقطة أول: اضغط مطولاً على الخريطة")}],compass_off:["قفلت البوصلة",()=>cmpClose()],vm_on:["شغّلت الوضع الصوتي. قل يا رفيق وبعدها طلبك",()=>vmSet(!0)],vm_off:["وقّفت الوضع الصوتي. اضغط المايك إذا تبيني",()=>vmSet(!1)],wt_talk:["",()=>{if(!wtOk())return"nogroup";wtVoiceSend()}]};function runAction(e){const t=ACTIONS[e];if(!t)return!1;let n;use("act_"+e);try{n=t[1]()}catch(e){return toast("ما قدرت أنفذ الأمر"),!0}return"nogroup"===n?(toast("اللاسلكي لأعضاء الطلعة بس، ابدأ «مع الربع» أول"),speak("اللاسلكي لأعضاء الطلعة بس"),!0):(t[0]&&(toast("🎙 "+t[0]),speak(t[0])),!0)}const VCMD=[[/(ابدا|شغل|فعل)\s*(وضع\s*)?(القياده|السواقه)|^(يلا\s*)?(نمشي|نسوق)$/,"drive_start"],[/(انه|انهي|اوقف|وقف|طفي|سكر)\s*(وضع\s*)?(القياده|السواقه)|^وصلت$/,"drive_end"],[/(ارجعني|رجعني|رجعنا|ارجعنا|ودني|دلني)\s*(على|ع)?\s*(نفس)?\s*(اثري|الاثر|طريقي|طريقنا|اثرنا)|(ارجع|نرجع)\s*(على|ع)\s*(نفس)?\s*(الاثر|اثري|الطريق اللي جينا منه)/,"back_track"],[/(صغر|نزل)\s*(اللوحه|الشاشه|لوحه القياده)/,"panel_small"],[/(كبر|رجع|افتح)\s*(اللوحه|الشاشه|لوحه القياده)/,"panel_big"],[/(اكتم|سكت|اقفل|طفي)\s*(الصوت)|^(اسكت|كتم)$/,"mute"],[/(شغل|افتح|رجع)\s*(الصوت)/,"unmute"],[/(شغل|فعل)?\s*(الوضع\s*)?الليلي|الوضع الداكن/,"night_on"],[/(طفي|الغ|اقفل)\s*(الوضع\s*)?الليلي|الوضع النهاري|نهاري/,"night_off"],[/الشمال\s*فوق/,"north_up"],[/(اتجاه\s*السير|دور\s*الخريطه|الخريطه\s*مع\s*السير)/,"heading_up"],[/^(موقعي|وين\s*انا|ارجع\s*لموقعي|اين\s*انا)$/,"my_location"],[/(كبر|قرب)\s*(الخريطه)?$|^قرب$|^زوم$/,"zoom_in"],[/(صغر|بعد)\s*(الخريطه)$|^بعد$/,"zoom_out"],[/(شارك|ارسل)\s*موقعي|(ابدا|ابي)\s*(مشاركه|اشارك)|مع\s*الربع/,"share_location"],[/(افتح|شغل)?\s*اللاسلكي/,"walkie"],[/(افتح|شغل)\s*السماعه/,"speaker_on"],[/(اقفل|سكر|طفي)\s*السماعه/,"speaker_off"],[/(اوقات|مواقيت|وقت|متى)\s*(ال)?صلا|(متى|كم\s*باقي\s*على)\s*(الاذان|الفجر|الظهر|العصر|المغرب|العشاء)/,"prayer"],[/^(الطقس|الجو|افتح\s*الطقس|كيف\s*الجو)$/,"weather"],[/(طريق\s*ومسافه|قيس\s*(المسافه)?)/,"route_screen"],[/(طريق|وضع)\s*بري|الطريق\s*البري/,"route_offroad"],[/(افتح\s*)?(الاعدادات|الضبط)$/,"settings"],[/(الوضع|الاضاءه)\s*الاحمر/,"red_on"],[/(خرايط|خرائط)\s*بدون\s*(نت|انترنت)/,"offline_maps"],[/(امسح|احذف)\s*(سجل)?\s*البحث/,"clear_search"],[/(امسح|احذف)\s*(كل\s*)?(المحفوظات|البيانات)/,"clear_saved"],[/(اظهر|شغل|ورني|وريني)\s*(طبقه\s*)?المطر/,"rain_on"],[/(اخف|اخفي|طفي|شيل)\s*(طبقه\s*)?المطر/,"rain_off"],[/(اظهر|شغل|ورني|وريني)\s*السحب/,"clouds_on"],[/(اخف|اخفي|طفي|شيل)\s*السحب/,"clouds_off"],[/(اظهر|شغل|ورني|وريني)\s*الزحمه/,"traffic_on"],[/(اخف|اخفي|طفي|شيل)\s*الزحمه/,"traffic_off"],[/(اظهر|شغل|ورني|وريني)\s*(الكاميرات|ساهر)/,"cams_on"],[/(اخف|اخفي|طفي|شيل)\s*(الكاميرات|ساهر)/,"cams_off"],[/(اظهر|شغل|ورني|وريني)\s*الرمال/,"sand_on"],[/(اخف|اخفي|طفي|شيل)\s*الرمال/,"sand_off"],[/(قمر\s*صناعي|الفضائيه|صور\s*فضائيه)/,"map_satellite"],[/(الخريطه\s*العاديه|رجع\s*الخريطه)/,"map_normal"],[/^(اقفل|سكر|ارجع|رجوع|خلاص|الغ)$/,"close"],[/شارك\s*التطبيق/,"share_app"],[/(اقفل|سكر|طفي)\s*البوصله/,"compass_off"],[/البوصله|وجهني|دلني/,"compass"]];function tripFind(e){if(!live.joined)return null;const t=normAr(e||"").replace(/^(عند|موقع|مكان|لين|الي)\s+/,"");if(!t)return null;if(/تجمع|الوجهه|المكان المتفق|نقطه اللقاء/.test(t))return live.dest?{ll:[+live.dest.la,+live.dest.ln],n:live.dest.n}:null;const n=[...live.members.values()],s=n.find(e=>normAr(e.n)===t)||n.find(e=>{const n=normAr(e.n);return n&&n.length>1&&(n.includes(t)||t.includes(n))})||(1===n.length&&/(الشخص|اللي معي|الربع|صاحبي|الثاني|العضو|رفيقي)/.test(t)?n[0]:null);return s?{ll:[+s.la,+s.ln],n:s.n}:null}function routeToMember(e){if(!live.joined)return{ok:!1,err:"ما أنت في رحلة جماعية"};const t=myPos;if(!t)return{ok:!1,err:"موقعك ما تحدد للحين"};const n=tripFind(e);return n?(routeTo(t,n.ll,"طريقي إلى "+n.n),(drv.on||"undefined"!=typeof mv&&mv.on)&&setMode("car"),toast("🧭 الطريق إلى "+n.n,3500),{ok:!0,n:n.n,km:Math.round(hav(t,n.ll)/100)/10}):{ok:!1,err:/تجمع/.test(normAr(e||""))?"ما فيه نقطة تجمّع محددة":"ما لقيت «"+e+"» في الرحلة"}}function voiceInvParse(e){const t=e.match(/(?:ارسل|ابعث|ادع|ادعي|شارك|رسل)(?:ه|ها|هم)?\s*(?:له|لهم)?\s*(?:ال)?(?:رابط|دعوه|رحله|طلعه|موقعي|مباشر|لايف)?\s*(?:ال)?(?:رابط|دعوه|رحله|طلعه|مباشر)?\s*(?:ل\s*|الي\s+|علي\s+)(.+)$/)||e.match(/^(?:ادع|ادعي|اعزم)\s+(.+)$/);if(!t||/^(ي|نا)(\s|$)/.test(t[1]))return null;const n=t[1].replace(/^(كل من|كلا من)\s+/,"").split(/\s+و\s*|\s+ثم\s+/).map(e=>e.replace(/^(الي|ل\s)\s*/,"").trim()).filter(e=>e&&e.length<=24&&!/^(الربع|الكل|الجميع)$/.test(e)&&!("function"==typeof cityHit&&(cityHit(e)||cityHit("ال"+e))));return n.length?n:null}function voiceCmd(e){if(RafiqAlong.parse(e)||RafiqProviders.nearby(e)){if(drv.on&&!drv.mini)$('dvMin').click();$('q').value=e;$('fSearch').requestSubmit();return true}const t=normAr(e);if(!t)return!1;if(/(كلم|نادي|ارسل\s*(رساله\s*)?(صوتيه\s*)?(لل|ل|الي\s*ال)|رساله\s*(صوتيه\s*)?(لل|ل))\s*ربع|(ابي|ابغي)\s*اكلم\s*الربع/.test(t))return runAction("wt_talk");{const e=t.match(/^(?:ابي\s*|ابغي\s*)?(?:اضف|ضيف|اضيف|دخل)\s+(.+?)\s+(?:لل|ل|الي\s*ال|في\s*ال)?مجموعه(?:ي|تي)?$/);if(e)return grpAdd(e[1]),speak("جهّزت رابط المجموعة ل"+e[1]),!0}if(/^(افتح|وريني|اعرض)\s*(ال)?مجموع(ه|تي)/.test(t))return setView("grp",!0),!0;if(/^(افتح|وريني)\s*(شاشه\s*)?(ال)?بوصله$/.test(t))return setView("bsl",!0),!0;if(/^(افتح|وريني)\s*(ال)?اماكن(ي)?$/.test(t))return PL.tab=/اماكني$/.test(t)?"mine":"near",setView("plc",!0),!0;{const e=t.match(/^(وين|ابي|دلني\s*علي|دور\s*لي)?\s*(اقرب)\s*(محطه|بنزين|وقود|ماء|موي[هة]|بير|بئر|صيانه|ورشه|بنشر|مسجد|جامع|بقاله|سوبرماركت|تموين)$/);if(e&&!drv.on&&!/طريق|زحم/.test(t)){const t=e[3];return PL.f=/محط|بنزين|وقود/.test(t)?"fuel":/ماء|موي|بير|بئر/.test(t)?"water":/صيان|ورش|بنشر/.test(t)?"fix":/مسجد|جامع/.test(t)?"mosque":"shop",PL.tab="near",PL.near=null,setView("plc",!0),plLoadNear(),!0}}if(/(احفظ|سجل)\s*(مكان|موقع)\s*(ال)?سياره/.test(t))return carSave(),!0;if(/(وين|ودني|وديني|رجعني)\s*(لل|ل|الي\s*ال)?سيار(ه|تي)/.test(t))return BS.car?(bsTarget(BS.car.ll,"السيارة","car"),!0):(speak("ما حفظت مكان السيارة. قل احفظ مكان السيارة"),!0);if(/(احفظ|سجل)\s*(ال)?مخيم/.test(t))return campSave(),!0;if(/(افحص|شيك|تاكد)\s*(من\s*)?(ال)?مخيم/.test(t))return BS.camp?(campCheck(!0),!0):(speak("ما فيه مخيم محفوظ"),!0);if(/(ودني|وديني|رجعني)\s*(لل|ل|الي\s*ال)?مخيم/.test(t))return BS.camp?(bsTarget(BS.camp.ll,"المخيم","camp"),!0):(speak("ما فيه مخيم محفوظ"),!0);if(/(ارسل|ابعث)\s*(رساله\s*)?(ب)?موقعي\s*(بالواتس|واتساب|برساله|رساله)/.test(t))return sendMyLoc(),!0;if(/(اخف|خفي|اخفي|شيل|سكر|صغر|صغير)\s*(ال)?ساع/.test(t)&&!/شوي|اكثر|زياده/.test(t))return window.luxShow&&luxShow(!1),toast("🕰 صغّرت الساعة لأيقونة"),!0;if(/(كبر|كبير)\s*(ال)?ساع/.test(t))return window.luxSize&&luxSize(1),toast("🕰 كبّرت الساعة"),!0;if(/(صغر)\s*(ال)?ساع\S*\s*(شوي|اكثر|زياده)/.test(t))return window.luxSize&&luxSize(-1),toast("🕰 صغّرت الساعة"),!0;if(/(اظهر|طلع|رجع|ورني|وريني|افتح)\s*(ال)?ساع/.test(t))return window.luxShow&&luxShow(!0),toast("🕰 رجّعت الساعة"),!0;if(/^(عندي|ابي|ابغي|ودي)\s*(اقتراح|اقترح|ملاحظه|اشتكي|شكوي)|^(افتح\s*)?(ال)?اقتراحات/.test(t))return setView("sugg",!0),!0;if(/(رجع|ارجع|اعد)\s*(ال)?(ازرار|زر|المايك|اللوحه|لوحه الاوامر)\s*(لمكانها|مكانها|لمكانه|مكانه|الاصلي)/.test(t))return window.resetPos&&resetPos(),toast("🎙 رجّعت الأزرار لمكانها"),!0;if(/(طفي|وقف|اوقف|اقفل|الغ|سكر)\s*(الوضع\s*)?(الصوتي|الاستماع)/.test(t))return runAction("vm_off");if(/(شغل|فعل|افتح)\s*(الوضع\s*)?(الصوتي|الاستماع)/.test(t))return runAction("vm_on");{const e=t.match(/^(?:احفظ|سجل|خزن)\s*(?:رقم|جوال)\s+(.+?)\s+([\d٠-٩\s+]{9,})$/);if(e){const t=crewSave(e[1],e[2]);return toast(t?"📇 حفظت رقم "+e[1]:"ما فهمت الرقم، قله مرة ثانية"),speak(t?"حفظت رقم "+e[1]:"ما فهمت الرقم"),!0}}{const e=voiceInvParse(t);if(e)return voiceInvite(e),!0}{const e=t.match(/(?:ارسم|ودني|دلني|وريني|اعطني)\s*(?:لي\s*)?(?:ال)?(?:طريق|مسار|مسافه)\s*(?:بيني\s*و\s*بين|الي|ل|عند)\s*(.+)$/);if(e&&live.joined&&tripFind(e[1]))return routeToMember(e[1]),!0}if(t.length>60)return!1;for(const[e,n]of VCMD)if(e.test(t))return runAction(n);return!1}function voiceOnce(e){e=!0===e,use(e?"voice_followup":"voice");const t=window.SpeechRecognition||window.webkitSpeechRecognition;if(!t)return toast("جوالك ما يدعم الأوامر الصوتية في المتصفح");if(voiceOnce.r){try{voiceOnce.r.stop()}catch(e){}return}vmStop();try{speechSynthesis.cancel()}catch(e){}const n=$("dvVoice");let s="";const o=new t;voiceOnce.r=o,o.lang="ar-SA",o.interimResults=!1,o.maxAlternatives=1,o.onstart=()=>{n&&n.classList.add("on"),buzz(30)},o.onresult=e=>{s=e.results[0][0].transcript},o.onerror=t=>{e&&"no-speech"===t.error||toast("not-allowed"===t.error||"service-not-allowed"===t.error?"اسمح للمتصفح يستخدم المايكروفون":"no-speech"===t.error?"ما سمعت شي":"تعذّر التعرف على الصوت")},o.onend=()=>{voiceOnce.r=null,n&&n.classList.remove("on"),s.trim()?vmDo(s):vmLater(900)};try{o.start()}catch(e){voiceOnce.r=null,toast("تعذّر تشغيل المايكروفون"),vmLater(2e3)}}var VM={on:"on"===LS.get("rafiq.vmode","on"),rec:null,blocked:!LS.get("rafiq.vmok",""),errs:0,t:0};function vmBusy(){return document.hidden||voiceOnce.r||WT.rec||WT.playing||"speechSynthesis"in window&&(speechSynthesis.speaking||speechSynthesis.pending)}function vmPaint(){const e=$("dvVoice");e&&(e.hidden=!(drv.on||VM.on),e.classList.toggle("vmon",!!VM.rec))}function vmStop(){clearTimeout(VM.t);const e=VM.rec;if(VM.rec=null,e){e.onend=e.onresult=e.onerror=null;try{e.abort()}catch(e){}}vmPaint()}function vmLater(e){clearTimeout(VM.t),VM.on&&!VM.blocked&&(VM.t=setTimeout(vmListen,e||800))}function vmListen(){const e=window.SpeechRecognition||window.webkitSpeechRecognition;if(!e||!VM.on||VM.rec||VM.blocked)return vmPaint();if(vmBusy())return vmLater(1200);const t=new e;t.lang="ar-SA",t.continuous=!0,t.interimResults=!1,t.maxAlternatives=1,VM.rec=t;let n=!1;t.onstart=()=>{n=!0,VM.errs=0,LS.set("rafiq.vmok","1"),vmPaint()},t.onresult=e=>{for(let t=e.resultIndex;t<e.results.length;t++){if(!e.results[t].isFinal)continue;const n=String(e.results[t][0].transcript||""),s=normAr(n).match(/(?:^|\s)(?:يا\s*)?رفيق(?:ي|نا)?(?:\s+المشوار)?(?:\s+(.*))?$/);if(!s)continue;vmStop();const o=s[1]?n.replace(/^[\s\S]*?رفيق(?:ي|نا)?[\s،,.]*(?:المشوار[\s،,.]*)?/,"").trim()||s[1]:"";return use("wake"),void(o?vmDo(o):(radioTone("ok"),buzz(30),setTimeout(()=>voiceOnce(),260)))}},t.onerror=e=>{"not-allowed"===e.error||"service-not-allowed"===e.error?VM.blocked=!0:"no-speech"!==e.error&&"aborted"!==e.error&&VM.errs++},t.onend=()=>{VM.rec===t&&(VM.rec=null,!n&&++VM.errs>=3&&(VM.blocked=!0),vmPaint(),vmLater(600))};try{t.start()}catch(e){VM.rec=null,VM.errs++,VM.errs>=3&&(VM.blocked=!0),vmLater(2500)}vmPaint()}function vmSet(e){VM.on=e,LS.set("rafiq.vmode",e?"on":"off"),e?(VM.blocked=!1,VM.errs=0,vmLater(300)):vmStop(),vmPaint()}function vmDo(e){toast("🎙 «"+e+"»",2500),voiceCmd(e)||(ai.voice=!0,drv.on&&!drv.mini&&$("dvMin").click(),aiAsk(e)),vmLater(1500)}document.addEventListener("pointerdown",()=>{VM.on&&VM.blocked&&(VM.blocked=!1,VM.errs=0,vmLater(400))},{passive:!0,capture:!0}),document.addEventListener("visibilitychange",()=>{document.hidden?vmStop():vmLater(800)}),setTimeout(()=>{vmPaint(),vmLater(1500)},1200);const QH="rafiq.qhist",qhGet=()=>{try{const e=JSON.parse(localStorage.getItem(QH)||"[]");return Array.isArray(e)?e.filter(e=>"string"==typeof e):[]}catch(e){return[]}};function qhAdd(e){try{const t=[e,...qhGet().filter(t=>t!==e)].slice(0,8);localStorage.setItem(QH,JSON.stringify(t))}catch(e){}}function qhClear(){try{localStorage.removeItem(QH)}catch(e){}}let rafiqSearchTurn=0;function qhDel(e){try{localStorage.setItem(QH,JSON.stringify(qhGet().filter(t=>t!==e)))}catch(e){}}function askPanel(){const e=$("res"),t=qhGet(),n=ai.thread.length?'<button type="button" class="qhx" id="qhBack" style="margin-bottom:6px">↩ ارجع لمحادثة رفيق</button>':"";if(!t.length&&n)return e.hidden=!1,e.innerHTML=n+'<p class="fine">ما فيه عمليات بحث محفوظة.</p>',void($("qhBack").onmousedown=e=>{e.preventDefault(),aiPaint()});t.length?(e.hidden=!1,e.innerHTML=n+'<div class="qhh"><p class="askh">عمليات البحث السابقة</p><button type="button" class="qhx" id="qhX">مسح الكل</button></div><div class="qhl">'+t.map(()=>'<div class="qhr"><button type="button" class="qhi"><span>🕘</span><b></b></button><button type="button" class="qhd" aria-label="حذف">✕</button></div>').join("")+"</div>",e.querySelectorAll(".qhr").forEach((e,n)=>{const s=t[n];e.querySelector("b").textContent=s,e.querySelector(".qhd").setAttribute("aria-label","حذف «"+s+"» من السجل"),e.querySelector(".qhi").onmousedown=e=>{e.preventDefault(),$("q").value=s,$("fSearch").requestSubmit()},e.querySelector(".qhd").onmousedown=e=>{e.preventDefault(),qhDel(s),askPanel()}}),$("qhX").onmousedown=e=>{e.preventDefault(),qhClear(),askPanel(),toast("انمسح سجل البحث")},$("qhBack")&&($("qhBack").onmousedown=e=>{e.preventDefault(),aiPaint()})):(e.querySelector(".qhl")||e.querySelector(".qhh"))&&(e.hidden=!0,e.innerHTML="",askMode(!1))}$("fSearch").onsubmit=async e=>{e.preventDefault();const turn=++rafiqSearchTurn,q=$('q').value.trim(),f=e.target;
  const backup=f.dataset.rfLegacy||(RafiqProviders.business(q)?'business':'');delete f.dataset.rfLegacy;
  const noai=!!f.dataset.noai;delete f.dataset.noai;
  RafiqProviders.cancel();window.RafiqUnifiedSearch?.cancel();if(!q)return;
  {const lk=q.match(/#(?:g|c)=[A-Za-z0-9_.-]+/);if(lk&&/rafiqalmishwar\.com|^#/.test(q)){$('q').value='';location.hash=lk[0];location.reload();return}}
  qhAdd(q);if(!backup&&AI_URL&&!noai){aiAsk(q);return}
  if(!backup&&await smartAsk(q))return;if(turn!==rafiqSearchTurn)return;
  if(!backup&&!noai&&window.RafiqUnifiedSearch?.search(q))return;
  const R=$('res');R.hidden=false;const reasons={empty:'لم يعثر قوقل على نتائج.',provider:'تعذّر الاتصال بقوقل.',timeout:'انتهت مهلة البحث في قوقل.',auth:'تعذر التحقق من مفتاح قوقل.',setup:'تعذر تهيئة قوقل.',manual:'تم اختيار البحث الاحتياطي.'};const label=reasons[backup]||'';const fallbackNote=backup==='store'?'<p class="rf-backup-note">نتائج بحث رفيق عن المنشآت</p>':backup?'<p class="rf-backup-note">'+label+' نتائج من بحث رفيق</p>':'';
  const P=RafiqProviders,c=map.getCenter();let gps=RafiqProviders.freshFix(typeof myPos==='undefined'?null:myPos,typeof myAcc==='undefined'?undefined:myAcc,typeof rfFixStamp==='undefined'?undefined:rfFixStamp);
  let origin=gps?{lat:myPos[0],lng:myPos[1]}:c;
  const store=backup==='store',tiles=(store||backup==='business'||!backup)&&typeof OVT!=='undefined'?P.branchTiles(c,q,origin):[];
  let local=store?[]:namesIdx.map(x=>({...x,d:KIND[x.k]})),web=[],pending=tiles.length?2:1;
  let incomplete=false;
  const current=()=>turn===rafiqSearchTurn&&!R.hidden;
  const paint=()=>{
    if(!current())return;
    gps=RafiqProviders.freshFix(typeof myPos==='undefined'?null:myPos,typeof myAcc==='undefined'?undefined:myAcc,typeof rfFixStamp==='undefined'?undefined:rfFixStamp);origin=gps?{lat:myPos[0],lng:myPos[1]}:c;
    const all=P.rank(q,[...local,...web],origin);
    const row=(x,i)=>{
      const dist=x.meters<1000?Math.round(x.meters)+' م':(x.meters/1000).toFixed(1)+' كم';
      const bearing=x.meters>=1&&typeof brgTxt==='function'?brgTxt([origin.lat,origin.lng],[x.lat,x.lng]):'';
      const label=[x.branchLabel,x.fuzzy?'اسم مشابه، تحقق من النتيجة':'',x.partial?'تطابق جزئي، الفرع غير مؤكد':x.remote&&!x.score?'اقتراح من الخريطة، تحقق من الاسم':'',x.d,dist+(gps?' من موقعك':' من مركز الخريطة'),bearing,x.remote?'OpenStreetMap':x.shop?'Overture Maps':''].filter(Boolean).join(' · ');
      return '<button type="button" data-i="'+i+'">'+esc(x.n)+'<small>'+esc(label)+'</small></button>'
    };
    R.innerHTML=fallbackNote+all.map(row).join('')+(pending?'<p>جارٍ البحث…</p>':incomplete?'<p role="status">'+(all.length?'النتائج جزئية.':'تعذّر إكمال البحث.')+' تحقق من الاتصال أو أعد المحاولة.</p>':all.length?'':'<p>لم تظهر نتائج. جرّب اسمًا أقصر أو حرّك الخريطة إلى الحي المطلوب.</p>');
    R.querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=all[+b.dataset.i];rafiqSearchTurn++;P.cancel();showFound(x.lat,x.lng,x.n)});
    if(!pending&&incomplete&&typeof f.requestSubmit==='function'){
      const retry=document.createElement('button');retry.type='button';retry.textContent='إعادة البحث';
      retry.onclick=()=>{
        if(!current()||$('q').value.trim()!==q)return;
        if(tiles.length)OVT.retryFailed?.(tiles);
        if(backup)f.dataset.rfLegacy=backup;
        f.dataset.noai='1';f.requestSubmit()
      };
      R.append(retry)
    }
    if(!pending&&RafiqConfig.profile==='pilot'){
      const link=document.createElement('a');
      link.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
      link.target='_blank';link.rel='noopener noreferrer';link.textContent='متابعة البحث في خرائط Google ↗';
      link.style.cssText='display:block;padding:14px 16px;background:#0f1630;color:#f8d36d;font-weight:700;text-align:center';
      R.append(link)
    }
  };
  paint();
  const jobs=[P.search('osm',{q,c},8000,()=>{incomplete=true}).then(rows=>{web=rows.map(x=>({...x,remote:true}));pending--;paint()})];
  if(tiles.length)jobs.push((async()=>{
    try{
      const request=OVT.get(tiles);
      const loaded=await (P.loadShopTiles?P.loadShopTiles(request):request);
      if(!Array.isArray(loaded)){incomplete=true;return}
      if(loaded.length<tiles.length)incomplete=true;
      if(!current())return;
      const matches=[];
      for(const tile of loaded){
        if(!current())return;
        if(!Array.isArray(tile)){incomplete=true;continue}
        for(const p of tile){
        if(!Array.isArray(p))continue;
        const [lat,lng,n,k,category]=p;
        matches.push({n,lat,lng,d:k==='fuel'?'محطة وقود':OVC[category]||OVKL[k]||'',shop:true})
      }
      }
      local=P.rank(q,[...local,...matches],origin)
    }catch{incomplete=true}finally{pending--;paint()}
  })());
  await Promise.allSettled(jobs);
},$("q").addEventListener("input",()=>{rafiqSearchTurn++,document.body.classList.contains("asking")||($("res").hidden=!0),RafiqProviders.cancel(),window.RafiqUnifiedSearch?.cancel(),$("q").value||($("res").hidden=!0,document.body.classList.contains("asking")&&(askLayer.clearLayers(),askMode(!1)))}),$("q").addEventListener("focus",()=>{if($("q").value)return;const e=$("res");(!ai.thread.length||e.hidden||e.classList.contains("mzd"))&&(window.unMin&&unMin(e),askPanel())});const namesLayer=L.layerGroup().addTo(map);let namesTok=0,namesTimer=null,lastBox="",namesOn="0"!==LS.get("rafiq.names","1");$("nmOn").checked=namesOn,$("nmOn").onchange=()=>{namesOn=$("nmOn").checked,LS.set("rafiq.names",namesOn?"1":"0"),namesOn?(lastBox="",loadNames()):(namesLayer.clearLayers(),$("nmInfo").textContent="الأسماء مخفية.")};let OVERPASS=["https://overpass-api.de/api/interpreter","https://overpass.openstreetmap.fr/api/interpreter","https://overpass.private.coffee/api/interpreter","https://overpass.kumi.systems/api/interpreter"];{const e=LS.get("rafiq.ovp","");e&&OVERPASS.includes(e)&&(OVERPASS=[e,...OVERPASS.filter(t=>t!==e)])}const NAMED_BASES=["vec","gen","goo","hud"];let rfNamesDeferred=false;
function rfNamesResume(){
 if(!document.hidden&&rfNamesDeferred){
  rfNamesDeferred=false;
  clearTimeout(namesTimer);namesTimer=setTimeout(loadNames,700)
 }
}
document.addEventListener('visibilitychange',rfNamesResume);
window.addEventListener('pageshow',rfNamesResume);
map.on('movestart',()=>{namesTok++;clearTimeout(namesTimer)});
async function loadNames(){
 ++namesTok;
 if(document.hidden){rfNamesDeferred=namesOn;return}
 rfNamesDeferred=false;
if(!namesOn)return;if(NAMED_BASES.includes(document.body.dataset.base||LS.get("rafiq.base","vec")))return namesLayer.clearLayers(),lastBox="",void($("nmInfo").textContent="هذي الخريطة فيها الأسماء أصلاً. تظهر الأسماء الإضافية مع «برّية» و«تضاريس» و«فضائية».");if(map.getZoom()<10)return namesLayer.clearLayers(),lastBox="",void($("nmInfo").textContent="قرّب الخريطة عشان تظهر الأسماء.");const e=map.getBounds().pad(.15),t=[e.getSouth(),e.getWest(),e.getNorth(),e.getEast()].map(e=>e.toFixed(3)).join(",");if(t===lastBox)return;const n=namesTok;$("nmInfo").textContent="جاري تحميل الأسماء…";const s=`[out:json][timeout:25];(node["natural"~"^(peak|hill|volcano|saddle|valley|ridge|cliff|rock|stone|sand|dune|plateau|spring)$"]["name"](${t});way["waterway"~"^(wadi|stream|river)$"]["name"](${t});way["natural"~"^(valley|ridge|cliff|sand|dune)$"]["name"](${t});node["place"~"^(locality|hamlet|village|isolated_dwelling)$"]["name"](${t}););out geom 500;`;let o=null;if(o=await overpass(s),n!==namesTok||!namesOn)return;if(document.hidden){rfNamesDeferred=true;return}if(!o)return void($("nmInfo").textContent="تعذّر تحميل الأسماء الحين، حرّك الخريطة وبحاول مرة ثانية.");lastBox=t,namesLayer.clearLayers(),namesIdx=[];const r=new Set;let a=0;for(const e of o){const t=e.tags||{},n=t["name:ar"]||t.name;if(!n)continue;let s,o,i;if("node"===e.type)s=/^(peak|hill|volcano)$/.test(t.natural)?"peak":t.place?"place":"nat",o=e.lat,i=e.lon;else{const n=e.geometry||[];if(!n.length)continue;const r=!!t.waterway||"valley"===t.natural;s=r?"wadi":"nat",(r||/ridge|cliff/.test(t.natural))&&L.polyline(n.map(e=>[e.lat,e.lon]),{color:r?"#2f7fd0":"#8a5a2b",weight:r?2:1.5,opacity:.6,dashArray:r?null:"6 5",interactive:!1}).addTo(namesLayer);const a=n.filter(Boolean)[Math.floor(n.filter(Boolean).length/2)];if(!a)continue;o=a.lat,i=a.lon}if(r.has(s+n))continue;r.add(s+n),a++,namesIdx.push({n:n,k:s,lat:o,lng:i});const c=parseFloat(t.ele),l="peak"===s?"▲ "+n+(isFinite(c)?" ("+Math.round(c)+" م)":""):n;L.marker([o,i],{icon:L.divIcon({className:"",html:`<span class="lbl ${s}">${esc(l)}</span>`,iconSize:null,iconAnchor:[0,0]})}).on("click",()=>showFound(o,i,n)).addTo(namesLayer)}$("nmInfo").textContent=a?`ظاهر ${a} اسم. اضغط أي اسم لخيارات أكثر.`:"ما فيه أسماء مسجلة لهذي المنطقة."}function shh(){SPG++;try{speechSynthesis.cancel()}catch(e){}if(voiceOnce.r){const e=voiceOnce.r;voiceOnce.r=null,e.onend=e.onresult=null;try{e.abort()}catch(e){}$("dvVoice")&&$("dvVoice").classList.remove("on")}ai.voice=!1,window.vmLater&&vmLater(1500),shhPaint()}
function resetRafiqVolume(){
 if(SPC.u){
   SPC.u.__dead=true;
   SPC.u=null;
   SPG++;
   try{speechSynthesis.cancel()}catch(_){}
 }
 volSet(RAFIQ_LOW_VOLUME,true);
 const slider=$('volR');
 if(slider)slider.value=String(Math.round(RAFIQ_LOW_VOLUME*100));
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetRafiqVolume()});
window.addEventListener('pagehide',resetRafiqVolume);
window.addEventListener('pageshow',event=>{if(event.persisted)resetRafiqVolume()});
function volSet(e,t){if((e=Math.round(100*Math.min(1,Math.max(0,e)))/100)<=0){shh();try{WT.playing&&(WT.q.length=0,WT.playing.onended=null,WT.playing.stop(),WT.playing=null,WT.now="",wtPaint())}catch(e){}volPaint(0)}else{VOL=document.hidden?RAFIQ_LOW_VOLUME:e;try{WT.outG&&(WT.outG.gain.value=1.4*VOL)}catch(e){}try{const e=$("wvV");e&&(e.volume=VOL)}catch(e){}if(!t)try{const e=SPC.u;if(e&&speechSynthesis.speaking&&Math.abs((e.volume||1)-VOL)>.01){const t=SPC.t.slice(SPC.i).trim();if(e.__dead=!0,speechSynthesis.cancel(),t){const n=spUtt(t,e.__done);SPC.u=n,SPC.t=t,SPC.i=0,speechSynthesis.speak(n)}else SPC.u=null,e.__done&&e.__done()}}catch(e){}volPaint()}}function volPaint(e){const t=void 0===e?VOL:e,n=$("volR"),s=$("volI");n&&document.activeElement!==n&&(n.value=Math.round(100*t)),n&&n.style.setProperty("--p",Math.round(100*t)+"%"),s&&(s.textContent=t<=0?"🔇":t<.4?"🔈":t<.75?"🔉":"🔊")}function shhPaint(){const e=$("sndBar");if(!e)return;let t=!1;try{t=speechSynthesis.speaking||speechSynthesis.pending}catch(e){}if(t=t||!!voiceOnce.r||!(!window.WT||!WT.playing),t&&e.hidden&&volPaint(),e.hidden=!t,t){const t=$("qkInfo");let n="";try{if(t&&!t.hidden&&"none"!==getComputedStyle(t).display){const e=t.getBoundingClientRect().top;e>0&&(n=Math.round(innerHeight-e+10)+"px")}}catch(e){}e.style.bottom!==n&&(e.style.bottom=n)}}map.on("moveend",()=>{clearTimeout(namesTimer),namesTimer=setTimeout(loadNames,700),myPos||"home"!==view||(clearTimeout(paintWx.t),paintWx.t=setTimeout(paintWx,900))}),document.addEventListener("click",e=>{e.target.closest&&e.target.closest('button[aria-label^="إغلاق"],#dvEnd')&&shh()},!0),document.addEventListener("keydown",e=>{"Escape"===e.key&&shh()});{const e=document.createElement("div");e.id="sndBar",e.hidden=!0,e.setAttribute("role","group"),e.setAttribute("aria-label","صوت رفيق"),e.innerHTML='<span id="volI" aria-hidden="true">🔊</span><input type="range" id="volR" min="0" max="100" step="5" aria-label="مستوى صوت رفيق. للآخر يسكت">',document.body.appendChild(e);const t=$("volR");["pointerdown","touchstart","click"].forEach(e=>t.addEventListener(e,e=>e.stopPropagation())),t.addEventListener("input",()=>{const e=t.value/100;t.style.setProperty("--p",t.value+"%"),e>0?volSet(e,!0):volPaint(0)}),t.addEventListener("change",()=>{volSet(t.value/100),t.blur()}),volPaint(),(function visiblePulse(draw,delay){
 let timer=null;
 function pause(){if(timer!==null)clearInterval(timer);timer=null}
 function sync(){
  if(document.hidden){pause();return}
  if(timer!==null)return;
  timer=setInterval(draw,delay);draw()
 }
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',pause);
 window.addEventListener('pageshow',sync);
 if(!document.hidden)timer=setInterval(draw,delay)
})(shhPaint,400)}(()=>{const e=$("rfShop"),t=$("rfShopName"),n=$("fSearch");$("rfStore").onclick=()=>{t.value=$("q").value.trim(),e.querySelector(".rf-status").textContent="",e.showModal(),t.select()},$("rfShopClose").onclick=()=>e.close(),$("rfShopForm").onsubmit=s=>{s.preventDefault();const o=t.value.trim();if(!o)return t.value="",void t.reportValidity();e.close(),$("q").value=o,$("q").dispatchEvent(new Event("input")),n.dataset.rfLegacy="store",n.requestSubmit()}})();
;
// Route-aware search 25.3
const RafiqAlong=(()=>{
 const P=RafiqProviders,limit=20000,band=1200;
 function parse(text){
  if(!text||/[#/:]/.test(text))return;
  const q=P.placeWords(text),m=q.match(/^(?:اقرب )?(محطه بنزين|محطه وقود|محطه|مسجد|جامع|صراف الي|صراف|مطعم|مقهي|كوفي|صيدليه|بقاله|مخبز|مستشفي) (علي طريقي|بطريقي|في طريقي|علي دربي|بدربي|علي الطريق|علي مساري|قدامي|باتجاه وجهتي|ما يبعدني عن مساري)( قبل الاذان)?$/);
  if(!m)return;
  if(m[1]==='جامع')m[1]='مسجد';
  if(m[3]&&m[1]!=='مسجد')return;
  return {q:'اقرب '+(m[1]==='محطه'?'محطه وقود':m[1]),prayer:!!m[3],nearLine:m[2].startsWith('ما ')}
 }
 function path(geo,location){
  if(!Array.isArray(geo)||geo.length<2||geo.some(p=>!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>90||Math.abs(p[1])>180))return;
  const k=111195,l=k*Math.cos(geo[0][0]*Math.PI/180),parts=[];
  let total=0;
  for(let i=1;i<geo.length;i++){
   const a=geo[i-1],b=geo[i],x=(b[1]-a[1])*l,y=(b[0]-a[0])*k,len=Math.hypot(x,y);
   if(len<.01)continue;
   parts.push({a,x,y,len,s:total});total+=len
  }
  if(!parts.length)return;
  function project(ll,segs){
   let best=Infinity,s=0;
   for(const p of segs){
    const x=(ll[1]-p.a[1])*l,y=(ll[0]-p.a[0])*k,t=Math.min(1,Math.max(0,(x*p.x+y*p.y)/(p.len*p.len)));
    const d=(x-t*p.x)**2+(y-t*p.y)**2;
    if(d<best){best=d;s=p.s+p.len*t}
   }
   return {s,side:Math.sqrt(best)}
  }
  const here=location&&project(location,parts),gps=!!here&&here.side<=250;
  const start=gps?here.s:0,end=Math.min(total,start+limit);
  function at(s){
   const p=parts.find(p=>p.s+p.len>=s)||parts.at(-1),t=Math.min(1,Math.max(0,(s-p.s)/p.len));
   return [p.a[0]+p.y*t/k,p.a[1]+p.x*t/l]
  }
  const keys=new Set();
  for(let i=start;;i+=2500){
   const [lat,lng]=at(Math.min(i,end));for(const id of P.tiles({lat,lng}))keys.add(id);
   if(i>=end)break
  }
  const range=parts.filter(p=>p.s<=end+band&&p.s+p.len>=start-band);
  return {gps,start,end,at,total,tiles:[...keys],locate(ll){
   const {s,side}=project(ll,range);
   if(s<=start+5||s>end||side>band||(s>=total-.01&&side>20))return;
   return {s,side,ahead:s-start}
  }}
 }
 function find(req,line,rows){
  const [lat,lng]=line.at(line.start),out=[];
  for(const r of P.rank(req.q,rows,{lat,lng},rows.length)){
   const pos=line.locate([r.lat,r.lng]);if(pos)out.push({...pos,n:r.n,lat:r.lat,lng:r.lng})
  }
  return out.sort((a,b)=>req.nearLine?a.side-b.side||a.ahead-b.ahead:a.ahead-b.ahead||a.side-b.side).slice(0,6)
 }
 const meters=n=>n<1000?Math.round(n)+' م':(n/1000).toFixed(1)+' كم';
 async function road(points,signal){
  const coords=points.map(([a,b])=>b.toFixed(6)+','+a.toFixed(6)).join(';');
  const response=await fetch('https://routing.openstreetmap.de/routed-car/route/v1/driving/'+coords+'?overview=false&steps=false',{signal});
  if(!response.ok)throw Error();
  const j=await response.json(),r=j.routes?.[0];
  if(j.code!=='Ok'||r?.legs?.length!==points.length-1||![r.distance,r.duration,r.legs[0].duration].every(v=>Number.isFinite(v)&&v>=0)||(j.waypoints!=null&&(!Array.isArray(j.waypoints)||j.waypoints.length!==points.length||j.waypoints.some(w=>!Number.isFinite(w?.distance)||w.distance<0||w.distance>120))))throw Error();
  return r
 }
 async function compare(line,r,signal,baseline={}){
  const a=line.at(line.start),b=line.at(baseline.end??Math.min(line.total,r.s+1500));
  const direct=baseline.direct??=await road([a,b],signal);
  if(signal.aborted)throw Error();
  const via=await road([a,[r.lat,r.lng],b],signal);
  return {distance:via.distance-direct.distance,time:via.duration-direct.duration,arrival:via.legs[0].duration}
 }
 return {parse,path,find,compare,meters}
})();
;(()=>{
 const A=RafiqAlong,form=$('fSearch'),input=$('q'),box=$('res'),legacy=form.onsubmit;
 let job;
 function stop(){job?.abort();job=null}
 input.addEventListener('input',stop);
 window.addEventListener('pagehide',stop);
 function current(){return mode==='car'?cur?.routes?.[cur.sel||0]:null}
 form.onsubmit=async function(e){
  stop();
  const text=input.value.trim(),req=A.parse(text);
  if(!req)return legacy.call(this,e);
  e.preventDefault();delete form.dataset.rfLegacy;delete form.dataset.noai;
  const turn=++rafiqSearchTurn;
  RafiqProviders.cancel();window.RafiqUnifiedSearch?.cancel();qhAdd(text);
  const controller=job=new AbortController(),route=current();
  box.hidden=false;box.classList.remove('mzd');box.replaceChildren();
  const note=document.createElement('p');note.className='rf-backup-note';box.append(note);
  const line=route&&A.path(route.geo,typeof myPos!=='undefined'&&Array.isArray(myPos)?myPos:null);
  if(!line){note.textContent='خطّط طريقًا بالسيارة أولًا ثم أعد البحث على مسارك.';return}
  if(!line.gps&&typeof drv!=='undefined'&&drv.on){note.textContent='تعذّر تحديد تقدّمك على المسار. حدّث موقعك أو أعد حساب الطريق.';return}
  const driving=()=>typeof drv!=='undefined'&&drv.on;
  const lost=()=>line.gps&&!RafiqProviders.freshFix(typeof myPos==='undefined'?null:myPos,typeof myAcc==='undefined'?undefined:myAcc,typeof rfFixStamp==='undefined'?undefined:rfFixStamp);
  const valid=()=>{
   if(turn!==rafiqSearchTurn||controller.signal.aborted||box.hidden||input.value.trim()!==text)return false;
   if(lost()||(!line.gps&&driving())){
    box.replaceChildren(note);note.textContent='الموقع غير دقيق أو قديم. حدّث موقعك ثم أعد البحث.';return false
   }
   if(line.gps&&typeof myPos!=='undefined'&&Array.isArray(myPos)){
    const [lat,lng]=line.at(line.start);
    if(RafiqProviders.distance({lat,lng},{lat:myPos[0],lng:myPos[1]})>350){box.replaceChildren(note);note.textContent='تغيّر موقعك، أعد البحث لتحديث النتائج.';return false}
   }
   if(current()!==route){box.replaceChildren(note);note.textContent='تغيّر المسار، أعد البحث.';return false}
   return true
  };
  if(!valid())return;
  note.textContent='أبحث أمامك على المسار…';
  try{
   const data=await RafiqProviders.loadShopTiles(OVT.get(line.tiles),10000,controller.signal);if(!valid())return;
   if(!data?.some(Array.isArray))throw Error();
   const rows=[];
   for(const tile of data)for(const p of Array.isArray(tile)?tile:[]){
    if(!Array.isArray(p))continue;
    const [lat,lng,n,k,c]=p;rows.push({lat,lng,n,shop:true,d:k==='fuel'?'محطة وقود':OVC[c]||OVKL[k]||''})
   }
   const matches=A.find(req,line,rows);
   const origin=line.gps?'من موضعك على الطريق':'من بداية المسار';
   note.textContent=(matches.length?'':'لم أجد نتائج في البيانات المتاحة. ')+origin+' · نطاق البحث '+A.meters(line.end-line.start)+' · حتى ١٫٢ كم جانبيًا'+(matches.length?' · حساب القيادة يرسل نقاط الطريق إلى OpenStreetMap':'');
   if(req.prayer&&matches.length)note.textContent+=' · اضغط حساب القيادة للتحقق من وقت الوصول قبل الأذان';
   const baseline={end:Math.min(line.total,Math.max(...matches.map(r=>r.s),line.start)+1500)};
   if(matches.length)note.textContent+=' · مقارنة إلى نقطة واحدة بعد '+A.meters(baseline.end-line.start);
   if(data.some(tile=>!Array.isArray(tile)))note.textContent='بعض بيانات الطريق غير متاحة، النتائج جزئية. '+note.textContent;
   const estimates=new Map(),intro=note.textContent;
   note.setAttribute?.('aria-live','polite');
   const cards=new Map(),queryTime=Date.now();
   function summarize(){
    const now=Date.now(),all=[...estimates.values()];
    const ranked=all.filter(x=>!req.prayer||x.deadline>now+x.arrival*1000)
      .sort((a,b)=>a.time-b.time||a.distance-b.distance);
    note.textContent=intro;
    for(const [r,card] of cards)card.title.textContent=r.n;
    if(all.length<2)return;
    if(!ranked.length){
     note.textContent='لم يتأكد الوصول قبل الأذان لأي من الخيارات المحسوبة. '+intro;return
    }
    const best=ranked[0],minutes=Math.ceil(best.time/60);
    const tied=ranked.filter(x=>Math.ceil(x.time/60)===minutes);
    const label=tied.length===1?best.name:'تعادل '+tied.map(x=>x.name).join(' و');
    const first=Math.min(...ranked.map(x=>Math.ceil(x.arrival/60)));
    const fastest=ranked.filter(x=>Math.ceil(x.arrival/60)===first);
    const different=!fastest.some(x=>tied.includes(x));
    for(const x of ranked){
     const tag=tied.includes(x)?'أقل التفاف زمني':different&&fastest.includes(x)?'أسرع وصول':'';
     if(tag){cards.get(x.stop).title.textContent=tag+' · '+x.stop.n}
    }
    const early=different?'أسرع وصول إلى التوقف · '+fastest.map(x=>x.name).join(' و')+' خلال نحو '+first+' د. ':'';
    const scope=req.prayer?' · يمكن بلوغ '+ranked.length+' من '+all.length+' خيارات محسوبة قبل الأذان حسب التقدير وقت الحساب':'';
    note.textContent='أقل وقت إضافي تقديري بين '+ranked.length+' من '+matches.length+' نتائج · '+label+' · '+minutes+' د تقريبًا'+scope+'، دون الزحام ومدة التوقف. '+early+intro;
   }
   let busy=false;
   for(const r of matches){
    const item=document.createElement('button'),details=document.createElement('small'),calc=document.createElement('button');
    item.type=calc.type='button';
    details.textContent='بعد '+A.meters(r.ahead)+' على المسار · البعد الجانبي '+A.meters(r.side)+' · Overture Maps';
    const title=document.createElement('span');title.textContent=r.n;cards.set(r,{title});item.append(title,details);item.onclick=()=>{if(valid()){stop();box.hidden=true;showFound(r.lat,r.lng,r.n)}};
    calc.textContent='حساب القيادة عبر المكان';calc.style.cssText='color:#77540b;background:#fff5d6;font-size:14px;padding:10px;width:100%;white-space:normal';
    calc.onclick=async()=>{
     if(!valid()||busy)return;
     estimates.delete(r);summarize();
     busy=true;calc.textContent='جارٍ حساب الفرق…';
     const sub=new AbortController(),abort=()=>sub.abort(),timer=setTimeout(abort,12000);
     controller.signal.addEventListener('abort',abort);
     try{
      const x=await A.compare(line,r,sub.signal,baseline);if(!valid())return;
      const minutes=s=>Math.ceil(Math.abs(s)/60)+' د';
      let msg='الوصول خلال نحو '+minutes(x.arrival)+' · ';
      msg+=x.distance<0||x.time<0?'اختلف الطريق، لا تتوفر مقارنة موثوقة':'زيادة تقريبية '+A.meters(x.distance)+' و'+minutes(x.time)+' مقارنة برحلة مباشرة إلى نقطة المقارنة على المسار، دون التوقف أو الزحام';
      let deadline=null;
      if(req.prayer){
       const now=Date.now();let p;try{p=prNext([r.lat,r.lng],queryTime)}catch(_){}
       if(Number.isFinite(p?.t))deadline=p.t;
       msg+=p&&Number.isFinite(p.t)?' · وصول تقديري '+(now+x.arrival*1000<p.t?'قبل ':'عند أو بعد ')+'أذان '+p.n:' · تعذّر تحديد الأذان'
      }
      if(x.time>=0&&x.distance>=0){
       const name=matches.some(m=>m!==r&&m.n===r.n)?r.n+' (بعد '+A.meters(r.ahead)+')':r.n;
       estimates.set(r,{name,time:x.time,distance:x.distance,arrival:x.arrival,deadline,stop:r});summarize()
      }
      calc.textContent=msg
     }catch(_){if(valid())calc.textContent='تعذّر حساب القيادة · اضغط لإعادة المحاولة'}
     finally{clearTimeout(timer);controller.signal.removeEventListener('abort',abort);busy=false}
    };
    box.append(item,calc)
   }
  }catch(_){if(valid())note.textContent='تعذّر تحميل بيانات الطريق، أعد البحث عند توفر الاتصال.'}
 }
})();
