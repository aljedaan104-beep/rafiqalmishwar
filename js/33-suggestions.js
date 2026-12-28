// Suggestions read saved places and the bundled local map tiles only.
(()=>{
 const P=RafiqProviders,main=$('q'),shop=$('rfShopName'),dialog=$('rfShop');
 const cache=new WeakMap();
 function catalog(tile){
   if(!Array.isArray(tile))return [];
   if(!cache.has(tile)){
     const rows=[];
     for(const p of tile){
       if(!Array.isArray(p))continue;
       const [lat,lng,n,k,cat]=p;
       rows.push({lat,lng,n,shop:true,d:k==='fuel'?'محطة وقود':OVC[cat]||OVKL[k]||''})
     }
     cache.set(tile,rows)
   }
   return cache.get(tile)
 }
 function install(input,box,form){
   let timer,seq=0;
   const stop=()=>{clearTimeout(timer);seq++;if(box.querySelector('.rf-suggestions'))box.hidden=true};
   function refresh(){
     stop();
     const text=input.value.trim(),ticket=seq;
     if(input===main&&document.body.classList.contains('asking'))return;
     if(text&&P.key(text).length<2||text.length>100||/https?:|#(?:g|c)=/i.test(text))return;
     timer=setTimeout(async()=>{
       const current=()=>seq===ticket&&document.activeElement===input&&input.value.trim()===text;
       if(!current())return;
       const center=map.getCenter(),gps=RafiqProviders.freshFix(typeof myPos==='undefined'?null:myPos,typeof myAcc==='undefined'?undefined:myAcc,typeof rfFixStamp==='undefined'?undefined:rfFixStamp),origin=gps?{lat:myPos[0],lng:myPos[1]}:center;
       const favorites=BS.pts.map(p=>({n:p.n,lat:p.ll?.[0],lng:p.ll?.[1],d:'★ أماكني'})).filter(P.valid);
       if(!text&&input===main){
         if(!favorites.length||ai.thread.length&&!box.hidden&&!box.querySelector('.qhl'))return;
         askPanel();
         if(!box.querySelector('.qhl'))box.replaceChildren()
       }else if(!text&&!favorites.length&&!qhGet().length)return;
       const list=document.createElement('div');list.className='rf-suggestions';
       function add(label,detail,action){
         const b=document.createElement('button');b.type='button';b.textContent=label;
         const hint=document.createElement('small');hint.textContent=detail;b.append(hint);
         b.onmousedown=e=>e.preventDefault();b.onclick=()=>{stop();action()};list.append(b)
       }
       const history=qhGet().filter(q=>P.key(q).includes(P.key(text))).slice(0,2);
       if(text||input===shop)for(const q of history)add(q,'بحث سابق',()=>{input.value=q;form.requestSubmit()});
       let rows=favorites;
       if(text){
         const tiles=await OVT.get(P.branchTiles(center,text,origin)).catch(()=>[]);
         if(!current())return;
         rows=P.rank(text,[...favorites,...tiles.flatMap(catalog)],origin,5)
       }
       for(const p of rows.slice(0,text?5:3)){
         const meters=P.distance(origin,p);
         const dir=meters>=1?brgTxt([origin.lat,origin.lng],[p.lat,p.lng]):'';
         const label=[p.branchLabel,p.fuzzy?'اسم مشابه':p.partial?'تطابق جزئي':'',p.d,meters<1?'هنا':fmtD(meters),dir,gps?'من موقعك':'من مركز الخريطة',p.shop?'Overture Maps':''].filter(Boolean).join(' · ');
         add(p.n,label,()=>{
           if(input===shop)dialog.close();
           rafiqSearchTurn++;P.cancel();window.RafiqUnifiedSearch?.cancel();qhAdd(p.branchLabel?text:p.n);
           main.value=p.branchLabel?text:p.n;input.blur();showFound(p.lat,p.lng,p.n)
         })
       }
       if(!list.childElementCount)return;
       if(!text&&input===main){box.querySelector('.rf-suggestions')?.remove();box.prepend(list)}else box.replaceChildren(list);
       box.hidden=false
     },text?200:0)
   }
   input.addEventListener('input',refresh);
   input.addEventListener('focus',refresh);
   input.addEventListener('keydown',e=>{
     if(e.key==='Escape')stop();
     if(e.key==='ArrowDown'&&!box.hidden&&box.querySelector('.rf-suggestions button')){
       e.preventDefault();box.querySelector('.rf-suggestions button').focus()
     }
   });
   box.addEventListener('keydown',e=>{
     if(!e.target.closest('.rf-suggestions'))return;
     if(e.key==='Escape'){input.focus();stop();return}
     if(!['ArrowDown','ArrowUp'].includes(e.key))return;
     e.preventDefault();const buttons=[...box.querySelectorAll('.rf-suggestions button')];
     const index=buttons.indexOf(e.target)+(e.key==='ArrowUp'?-1:1);
     (buttons[index]||input).focus()
   });
   form.addEventListener('submit',stop,true);
   if(input===shop)dialog.addEventListener('close',stop);
   map.on('movestart',stop);
 }
 install(main,$('res'),$('fSearch'));
 install(shop,$('rfHints'),$('rfShopForm'))
})();
