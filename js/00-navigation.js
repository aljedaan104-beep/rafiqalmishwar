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

// Local entrance preferences and driving estimates. Coordinates are [lat, lng].
const RafiqGuide=(()=>{
  const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
  function read(value,origin,distance){
    try{const p=JSON.parse(value);if(valid(p)&&distance(p,origin)<=500)return p}catch{}
    return null;
  }
  function tracker(r,distance){
    const g=r.geo, lengths=[0];
    for(let i=1;i<g.length;i++)lengths.push(lengths[i-1]+distance(g[i-1],g[i]));
    const total=lengths.at(-1);
    let last=-Infinity,count=0,since=0,cool=0,near=false;
    return (p,accuracy,t,now,canRetry=true)=>{
      if(!valid(p)||!(accuracy>0&&accuracy<=40)||!Number.isFinite(t)||Math.abs(now-t)>10000){
        count=0;return {weak:true}
      }
      if(t-last<2000)return null;
      if(t-last>8000)count=0;
      last=t;
      const k=Math.cos(p[0]*Math.PI/180);
      let best=Infinity,along=0;
      for(let i=1;i<g.length;i++){
        const a=g[i-1],b=g[i],x=(a[1]-p[1])*k,y=a[0]-p[0],u=(b[1]-a[1])*k,v=b[0]-a[0];
        const f=Math.max(0,Math.min(1,-(x*u+y*v)/(u*u+v*v||1)));
        const d=(x+u*f)**2+(y+v*f)**2;
        if(d<best){best=d;along=lengths[i-1]+f*(lengths[i]-lengths[i-1])}
      }
      const off=Math.sqrt(best)*111200>Math.max(55,accuracy*2);
      if(!off)count=0;
      else if(++count===1)since=t;
      const retry=canRetry&&count>=3&&t-since>=6000&&t>=cool;
      if(retry)cool=t+60000;
      const fraction=Math.max(0,1-along/(total||1)),meters=r.dist*fraction;
      const announce=!off&&!near&&meters<150&&distance(p,g.at(-1))<170;
      if(announce)near=true;
      return {off,retry,announce,meters,seconds:r.dur*fraction};
    };
  }
  return {read,tracker};
})();
