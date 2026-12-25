/* Phase 13: unified search, private loopback preview only. Google content stays
 * inside UI Kit; only documented IDs/locations become temporary, attributed pins. */
(()=>{
  'use strict';
  const local=typeof RafiqPlaces!=='undefined'&&RafiqPlaces.loopback(location.protocol,location.hostname);
  if(!local||RafiqConfig.profile!=='preview'||RAFIQ_DEPLOYMENT.profile!=='preview')return;
  const el=id=>document.getElementById(id),panel=el('rpPlaces');
  if(!panel)return;
  const pinsLayer=L.layerGroup(),markers=new Map(),nativePlaces=new Map();
  let connected=false,sdkStarted=false,authFailed=false,currentId=null,activeDetail=0,pendingQuery='';
  const allowed=()=>document.body.dataset.view==='home'&&!document.body.classList.contains('driving')&&!document.body.classList.contains('gmode');
  const status=(text,state='')=>{el('rpStatus').textContent=text;el('rpStatus').dataset.state=state};
  const clear=()=>{
    activeDetail++;currentId=null;pinsLayer.clearLayers();markers.clear();nativePlaces.clear();
    if(map.hasLayer(pinsLayer))map.removeLayer(pinsLayer);
    el('rpResults').replaceChildren();el('rpDetails').replaceChildren();el('rpResultsHeader').hidden=true;el('rpCount').textContent='';
  };
  const normalStyle={color:'#17213c',weight:3,fillColor:'#f8d36d',fillOpacity:1,radius:9};
  const selectedStyle={color:'#fff',weight:4,fillColor:'#b96b06',fillOpacity:1,radius:13};
  const normalTooltip={direction:'top',className:'rp-place-tooltip'};
  const focus=id=>{
    const marker=markers.get(id);if(!marker)return;
    for(const m of markers.values()){m.setStyle(normalStyle);m.unbindTooltip();m.bindTooltip('Google Maps',normalTooltip)}
    marker.setStyle(selectedStyle);marker.unbindTooltip();marker.bindTooltip('المكان المحدد · Google Maps',{...normalTooltip,permanent:true,offset:[0,-14],className:'rp-destination-tooltip'});marker.bringToFront();
    // Deliberate visual offset keeps the exact pin visible beside/below the panel.
    // It never replaces the place coordinate with the map centre or GPS location.
    map.setView(marker.getLatLng(),Math.max(map.getZoom(),17));
    const rect=panel.getBoundingClientRect(),size=map.getSize();
    if(size.x>=900)map.panBy([(rect.left>size.x/2?1:-1)*Math.min(rect.width/2,size.x*.24),0],{animate:false});
    else map.panBy([0,-Math.min(rect.bottom/2,size.y*.28)],{animate:false});
    status('تم تحديد المكان. العلامة الذهبية هي نتيجة البحث، وليست موقعك الحالي. تحقق من المدخل قبل الملاحة.','ready');
  };
  const details=id=>{
    const place=nativePlaces.get(id);if(!place||currentId===null||!controller.ready(currentId))return;
    focus(id);const generation=++activeDetail;
    const h=document.createElement('h3');h.textContent='تفاصيل المكان من Google Maps';
    const widget=document.createElement('gmp-place-details-compact'),req=document.createElement('gmp-place-details-place-request');
    req.place=place;widget.append(req,document.createElement('gmp-place-all-content'));
    widget.addEventListener('gmp-error',()=>{if(generation!==activeDetail)return;const p=document.createElement('p');p.textContent='تعذّر تحميل تفاصيل المكان.';el('rpDetails').replaceChildren(h,p)},{once:true});
    el('rpDetails').replaceChildren(h,widget);el('rpDetails').scrollIntoView({block:'nearest'});
  };
  const close=()=>{pendingQuery='';controller.cancel();panel.hidden=true;};
  function fallback(reason){
    const q=pendingQuery;if(!q||panel.hidden||!allowed())return;
    close();el('q').value=q;const form=el('fSearch');form.dataset.rfLegacy=reason;form.requestSubmit();
  }
  const controller=RafiqPlaces.sessions({clear,show(pins){
    el('rpResultsHeader').hidden=false;el('rpCount').textContent=pins.length+' نتيجة بإحداثيات قابلة للعرض على الخريطة.';
    status(pins.length?'اختر نتيجة أو علامة ذهبية على الخريطة.':'لا توجد إحداثيات قابلة للرسم. راجع قائمة النتائج.','ready');
    if(!pins.length)return;
    const pts=[];
    for(const p of pins){
      const ll=[p.lat,p.lng];pts.push(ll);
      const marker=L.circleMarker(ll,{...normalStyle,bubblingMouseEvents:false}).addTo(pinsLayer);
      marker.bindTooltip('Google Maps',normalTooltip);marker.on('click',()=>details(p.id));markers.set(p.id,marker);
    }
    pinsLayer.addTo(map);map.attributionControl.addAttribution('نتائج البحث: Google Maps');
    const r=panel.getBoundingClientRect(),size=map.getSize(),padding={paddingTopLeft:[30,75],paddingBottomRight:[30,90],maxZoom:16};
    if(size.x>=900&&r.left>size.x/2)padding.paddingBottomRight[0]=Math.min(size.x*.4,r.width+25);
    else if(size.x>=900)padding.paddingTopLeft[0]=Math.min(size.x*.4,r.width+25);
    else padding.paddingTopLeft[1]=Math.min(size.y*.50,r.bottom+12);
    map.fitBounds(L.latLngBounds(pts),padding);
  },fail(reason){fallback(reason)}});
  pinsLayer.on('remove',()=>map.attributionControl.removeAttribution('نتائج البحث: Google Maps'));
  function run(query){
    if(!connected||authFailed||panel.hidden||!allowed())return;
    const id=controller.begin();status('جاري البحث في Google Maps…');
    const widget=document.createElement('gmp-place-search'),req=document.createElement('gmp-place-text-search-request');
    widget.setAttribute('selectable','');widget.append(req,document.createElement('gmp-place-all-content'));
    const c=map.getCenter();req.locationBias={lat:c.lat,lng:c.lng};req.maxResultCount=20;
    widget.addEventListener('gmp-load',()=>{
      const list=Array.from(widget.places||[]);if(!controller.load(id,list))return;currentId=id;
      if(!list.length){fallback('empty');return}
      for(const place of list)if(place&&typeof place.id==='string')nativePlaces.set(place.id,place);
    });
    widget.addEventListener('gmp-select',e=>{if(controller.ready(id))focus(e.place?.id)});
    widget.addEventListener('gmp-error',()=>controller.error(id,'provider'));
    req.textQuery=query;el('rpResults').replaceChildren(widget);
  }
  // One explicit entry point from the original form, after smart questions.
  function search(value){
    const query=RafiqPlaces.validQuery(value);if(!allowed()||query.length<2)return false;
    close();pendingQuery=query;el('res').hidden=true;if(document.body.classList.contains('asking'))askMode(false);panel.hidden=false;el('q').blur();
    if(connected&&!authFailed)run(query);
    else if(authFailed){fallback('auth');}
    else if(!sdkStarted){status('اتصل بالمفتاح التجريبي مرة واحدة لبدء البحث.');el('rpKey').focus();}
    else status('جاري تهيئة خدمة البحث…');
    return true;
  }
  window.RafiqUnifiedSearch=Object.freeze({search,cancel:close});
  el('rpClose').addEventListener('click',close);el('q').addEventListener('focus',close);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();close()}},true);
  new MutationObserver(()=>{if(!allowed())close()}).observe(document.body,{attributes:true,attributeFilter:['class','data-view']});
  function sdk(key){
    return new Promise((resolve,reject)=>{
      let settled=false;
      const finish=err=>{if(settled)return;settled=true;clearTimeout(timer);delete window.rafiqPlacesSDKReady;err?reject(err):resolve()};
      const timer=setTimeout(()=>finish(new Error('SDK_TIMEOUT')),20000);
      window.gm_authFailure=()=>{authFailed=true;connected=false;controller.cancel();if(!panel.hidden&&pendingQuery)fallback('auth');finish(new Error('AUTH'))};
      window.rafiqPlacesSDKReady=async()=>{
        try{await google.maps.importLibrary('places');await customElements.whenDefined('gmp-place-search');await customElements.whenDefined('gmp-place-text-search-request');if(authFailed)finish(new Error('AUTH'));else finish()}
        catch(_){finish(new Error('LIBRARY'))}
      };
      const script=document.createElement('script'),params=new URLSearchParams({key,v:'weekly',language:'ar',region:'SA',loading:'async',callback:'rafiqPlacesSDKReady'});
      script.src='https://maps.googleapis.com/maps/api/js?'+params.toString();script.async=true;script.onerror=()=>finish(new Error('NETWORK'));document.head.append(script);
    });
  }
  el('rpKeyForm').addEventListener('submit',async e=>{
    e.preventDefault();if(sdkStarted||panel.hidden||!pendingQuery)return;
    const key=el('rpKey').value.trim();
    if(!/^[A-Za-z0-9_-]{20,180}$/.test(key)){status('تحقق من صيغة المفتاح التجريبي.','error');return}
    sdkStarted=true;el('rpKey').value='';el('rpKey').disabled=true;el('rpConnect').disabled=true;el('rpReset').hidden=false;
    status('جاري تهيئة Google Places UI Kit…');
    try{await sdk(key);if(authFailed)return;connected=true;el('rpSetup').hidden=true;if(!panel.hidden&&pendingQuery)run(pendingQuery)}
    catch(_){connected=false;authFailed=true;if(!panel.hidden&&pendingQuery)fallback('setup')}
  });
  el('rpLegacy').addEventListener('click',()=>fallback('manual'));
  el('rpReset').addEventListener('click',()=>{close();location.reload()});
  window.addEventListener('pagehide',close);
})();
