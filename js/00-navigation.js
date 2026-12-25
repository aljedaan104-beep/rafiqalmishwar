// Navigation policy is independent of DOM, map, networking and storage.
const RafiqNav=(()=>{
  function tripIntent({joined=false,room=false,state='',saved=false,busy=false}={}){
    if(busy)return 'busy';
    if(joined)return 'active';
    if(room)return state==='pending'?'pending':state==='member-wait'?'reconnecting':'joining';
    return saved?'resume':'new';
  }
  const tripLabels=Object.freeze({busy:'جاري التجهيز',active:'رحلتي',pending:'طلب الانضمام',reconnecting:'استعادة الرحلة',joining:'دعوة الرحلة',resume:'استئناف الرحلة',new:'رحلة جماعية'});
  function quickState({points=0,...trip}={}){
    const intent=tripIntent(trip);
    return {route:points>0?'تابع الطريق':'خطط طريق',trip:tripLabels[intent],intent};
  }
  function createTrail(limit=12){
    let trail=['home'];
    function visit(view){
      if(typeof view!=='string'||!view)return;
      if(view==='home'){trail=['home'];return}
      const i=trail.indexOf(view);
      if(i>=0)trail=trail.slice(0,i+1);
      else trail.push(view);
      if(trail.length>limit)trail=['home',...trail.slice(-(limit-1))];
    }
    function previous(){return trail.length>1?trail[trail.length-2]:'home'}
    return Object.freeze({visit,previous});
  }
  // Menu stays within the map viewport (not over the fixed bottom navigation).
  function menuLayout({width,height,anchor,contentHeight=0,maxWidth=352,margin=8}){
    const W=Math.max(0,width),H=Math.max(0,height);
    const w=Math.max(0,Math.min(maxWidth,W-2*margin)),maxH=Math.max(0,H-2*margin);
    const left=Math.max(margin,Math.min(anchor.right-w,W-w-margin));
    const below=Math.max(0,H-anchor.bottom-2*margin),above=Math.max(0,anchor.top-2*margin);
    const desired=Math.min(maxH,Math.max(0,contentHeight));
    const up=below<desired&&above>below;
    const avail=up?above:below;
    // If neither side accommodates a meaningful panel, overlay within the map viewport.
    const h=Math.min(desired,avail>=Math.min(240,desired)?avail:maxH);
    const top=avail>=Math.min(240,desired)
      ?(up?anchor.top-margin-h:anchor.bottom+margin)
      :Math.max(margin,Math.min(anchor.top-margin,H-h-margin));
    return {left,top:Math.max(margin,Math.min(top,H-h-margin)),width:w,maxHeight:avail>=Math.min(240,desired)?Math.min(avail,maxH):maxH};
  }
  return Object.freeze({tripIntent,quickState,createTrail,menuLayout});
})();
