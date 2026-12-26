// On-demand, no coordinates, notifications, provider requests or persisted state.
const RafiqServices=(()=>{
 const labels={ai:'المساعد الذكي',places:'المنشآت القريبة عبر الخادم',gis:'مشاركة بلاغات الكاميرات',push:'إشعارات الدعوات'};
 async function inspect(config,online,connected){
   const group=['الرحلة واللاسلكي',!config.brokers.length?'غير مهيأة':!online?'دون شبكة':connected?'وسيط الرحلة متصل':'لا اتصال نشط'];
   const rows=message=>[group,...Object.values(labels).map(name=>[name,message])];
   if(!config.workerUrl)return rows('غير مرتبطة بالخادم');
   if(!online)return rows('دون شبكة');
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
   try{
     const res=await config.workerFetch('/status',{signal:controller.signal,credentials:'omit',cache:'no-store'});
     if(!res.ok)throw Error();
     const data=await res.json();
     if(data?.schema!==1||Object.keys(labels).some(k=>typeof data.services?.[k]!=='boolean'))throw Error();
     return [group,...Object.entries(labels).map(([k,name])=>[name,data.services[k]?'مهيأة':'غير مهيأة'])];
   }catch{return rows('تعذّر الفحص')}
   finally{clearTimeout(timer)}
 }
 function bind(btn,out){
   btn.onclick=async()=>{
     if(btn.disabled)return;
     btn.disabled=true;out.textContent='جارٍ فحص الإعدادات…';
     try{
       const rows=await inspect(RafiqConfig,navigator.onLine!==false,live.cli?.connected);
       if(!out.isConnected)return;
       const lines=rows.map(([name,status])=>{
         const line=document.createElement('p');line.textContent=name+' — '+status;return line
       });
       out.replaceChildren(...lines);
     }finally{btn.disabled=false}
   };
 }
 return Object.freeze({inspect,bind});
})();
