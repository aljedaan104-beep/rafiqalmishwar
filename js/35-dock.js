// Compact navigation. Keep original handlers and guided tour as a fallback.
(()=>{
'use strict';
const nav=document.getElementById('tabs'),body=document.body;
if(!nav||!window.hmOpen||!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal||document.getElementById('rfDock'))return;
// ثلاثة أزرار بس: الخريطة، رفيق (الصوت)، المزيد. أدوات «مشاويري» و«حولك» صارت داخل المزيد
// زر «الوضع» مكان «الخريطة»: يرجّعك للخريطة ويفتح الأوضاع الأربعة (بر، سفر، مشوار، قيادة الآن)
const sections=[['home','nav','الوضع'],['voice','mic','رفيق'],['more','dots','المزيد']];
const groups={
 journeys:[['route','nav','خطط طريق'],['trip','users','رحلة جماعية'],['saved','save','محفوظاتي'],['parking','car','موقف سيارتي'],['back','shield','الرجوع الآمن'],['offline','layers','دون اتصال'],['grp','users','مجموعتي']],
 nearby:[['plc','loc','الأماكن'],['shop','flag','بحث المنشآت'],['wx','cloud','الأجواء'],['pray','flag','مواقيت الصلاة'],['barr','leaf','البر'],['bsl','compass','البوصلة']]
};
const dock=document.createElement('div'),panel=document.createElement('dialog');
dock.className='rf-tabs';dock.id='rfDock';
dock.innerHTML=sections.map(([id,icon,name])=>`<button type="button" data-section="${id}" aria-controls="${groups[id]?'rfHub':'card'}" ${groups[id]?'aria-haspopup="dialog"':''}><span aria-hidden="true">${ico(icon)}</span><b>${name}</b></button>`).join('');
panel.id='rfHub';panel.dir='rtl';panel.setAttribute('aria-labelledby','rfHubTitle');
panel.innerHTML='<header><h2 id="rfHubTitle"></h2><button type="button" aria-label="إغلاق" autofocus>×</button></header><div></div>';
const heading=panel.querySelector('h2'),grid=panel.querySelector('div');
function current(){
 if(panel.open)return panel.dataset.section;
 if(body.classList.contains('hmOpen'))return 'more';
 const page=body.dataset.view||'home';
 if(page==='home')return 'home';
 return 'more'
}
let lastSelection;
function paint(){
 const selected=current();
 const signature=selected+'|'+!!panel.open+'|'+body.classList.contains('hmOpen');
 if(signature===lastSelection)return;
 lastSelection=signature;
 for(const button of dock.children){
  const key=button.dataset.section,on=key===selected;
  button.classList.toggle('on',on);
  if(on)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  if(key==='more')button.setAttribute('aria-expanded',String(key==='more'?body.classList.contains('hmOpen'):panel.open&&on))
 }
}
function show(key){
 const state=RafiqNav.quickState(tripNavState());
 heading.textContent=sections.find(([id])=>id===key)[2];
 grid.replaceChildren();
 for(const [id,icon,name] of groups[key]){
  const b=document.createElement('button');b.type='button';b.dataset.action=id;
  b.innerHTML='<span aria-hidden="true">'+ico(icon)+'</span>';
  b.append(document.createTextNode(id==='route'?state.route:id==='trip'?state.trip:name));
  b.disabled=id==='trip'&&state.intent==='busy';grid.appendChild(b)
 }
 panel.dataset.section=key;panel.showModal();paint()
}
function go(key){
 if(key==='parking')return document.dispatchEvent(new Event('rafiq:parking'));
 if(key==='shop')return document.getElementById('rfStore').click();
 if(key==='trip')return openTripEntry();
 if(key==='route')return setView('measure',false);
 if(key==='offline')return openOfflineFromHome();
 if(key==='wx')return wxOpen();
 if(key==='saved')cleanOpen=false;
 if(key===view&&key!=='home'){window.unMin?.(card);card.classList.add('open');return}
 setView(key,key!=='home')
}
dock.addEventListener('click',e=>{
 const key=e.target.closest('[data-section]')?.dataset.section;
 if(!key)return;
 if(body.classList.contains('hmOpen'))window.hmOpen(false);
 if(key==='more'){
  if(view!=='home')go('home');
  window.hmOpen(true);document.getElementById('hMenuClose')?.focus({preventScroll:true});
 }else if(key==='voice'){if(view!=='home')go('home');document.getElementById('bMic')?.click()}
 else if(groups[key])show(key);else{go('home');if(key==='home'&&window.rfModePick)window.rfModePick(true)}
 paint()
});
panel.querySelector('button').onclick=()=>panel.close();
panel.addEventListener('close',paint);
grid.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');if(!b||b.disabled)return;
 panel.close();go(b.dataset.action)
});
new MutationObserver(()=>{
 if(panel.open&&['driving','touring','gmode'].some(k=>body.classList.contains(k)))panel.close();
 paint()
}).observe(body,{attributes:true,attributeFilter:['data-view','class']});
window.rfGo=go;window.rfGroups=groups;try{if(view==='home')render()}catch(_){}
body.appendChild(panel);nav.appendChild(dock);paint();body.classList.add('rfCompact');
})();
