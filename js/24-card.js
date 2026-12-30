// رفيق المشوار: بطاقة التفاصيل الصغيرة (محل، علامة قريبة، نقطة من الخريطة)
// تطلع تحت فوق الشريط، فوق كل شي، عشان ما يغطيها البحث ولا الساعة. (كانت في 24-quakes.js قبل 32.1)
function qkShow(html){let b=$('qkInfo');if(!b){b=document.createElement('div');b.id='qkInfo';b.setAttribute('role','dialog');document.body.appendChild(b)}
  b.innerHTML=`<button class="ib sm" id="qkX" aria-label="إغلاق">${ico('x')}</button>`+html;b.hidden=false;$('qkX').onclick=()=>{b.hidden=true}}
map.on('click',()=>{const b=$('qkInfo');if(b)b.hidden=true});
