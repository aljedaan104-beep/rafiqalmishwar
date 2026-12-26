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
    let last=-Infinity,count=0,since=0,cool=0,near=false,anchor=null;
    return (p,accuracy,t,now,canRetry=true)=>{
      if(!valid(p)||!(accuracy>0&&accuracy<=40)||!Number.isFinite(t)||Math.abs(now-t)>10000){
        count=0;return {weak:true}
      }
      if(t-last<2000)return null;
      if(t-last>8000)count=0;
      last=t;
      const k=Math.cos(p[0]*Math.PI/180);
      let best=Infinity,along=0,local=Infinity,localAlong=0;
      // At crossings prefer a reachable segment only while it fits the GPS uncertainty.
      const age=anchor?(t-anchor.t)/1000:Infinity;
      const continuous=age<=10;
      const tolerance=Math.min(15,Math.max(4,accuracy));
      for(let i=1;i<g.length;i++){
        const a=g[i-1],b=g[i],x=(a[1]-p[1])*k,y=a[0]-p[0],u=(b[1]-a[1])*k,v=b[0]-a[0];
        const f=Math.max(0,Math.min(1,-(x*u+y*v)/(u*u+v*v||1)));
        const d=(x+u*f)**2+(y+v*f)**2;
        if(d>=best&&(!continuous||d>=local))continue;
        const progress=lengths[i-1]+f*(lengths[i]-lengths[i-1]);
        if(d<best){best=d;along=progress}
        if(continuous&&d<local&&progress>=anchor.at-35&&progress<=anchor.at+age*55+30){
          local=d;localAlong=progress;
        }
      }
      if(continuous&&Math.sqrt(local)*111200<=Math.sqrt(best)*111200+tolerance&&Math.sqrt(local)*111200<=25){
        along=localAlong;
      }
      const off=Math.sqrt(best)*111200>Math.max(55,accuracy*2);
      if(!off){count=0;anchor={at:along,t}}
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

// Only explicit provider instructions can produce a spoken direction.
const RafiqTurns=(()=>{
  const labels=new Map([
    ['TURN_LEFT',['↰','انعطف يسارًا']],['TURN_RIGHT',['↱','انعطف يمينًا']],
    ['BEAR_LEFT',['↖','اتجه قليلًا لليسار']],['BEAR_RIGHT',['↗','اتجه قليلًا لليمين']],
    ['KEEP_LEFT',['↖','الزم اليسار']],['KEEP_RIGHT',['↗','الزم اليمين']],
    ['SHARP_LEFT',['↰','انعطف بحدة لليسار']],['SHARP_RIGHT',['↱','انعطف بحدة لليمين']],
    ['EXIT_LEFT',['↖','خذ المخرج الأيسر']],['EXIT_RIGHT',['↗','خذ المخرج الأيمن']],
    ['ROUNDABOUT',['⟲','عند الدوار']]
  ]);
  const modifiers=new Map([['left','TURN_LEFT'],['right','TURN_RIGHT'],['slight left','BEAR_LEFT'],
    ['slight right','BEAR_RIGHT'],['sharp left','SHARP_LEFT'],['sharp right','SHARP_RIGHT']]);
  function item(at,code,street,exit){
    const pair=labels.get(code);
    if(!pair||!Number.isFinite(at)||at<=0)return null;
    let [arrow,label]=pair;
    if(code==='ROUNDABOUT'){
      if(!Number.isInteger(exit)||exit<1||exit>20)return null;
      label+=' خذ المخرج رقم '+exit;
    }
    return {at,arrow,label,street:typeof street==='string'?street.trim().slice(0,80):''};
  }
  function tomtom(rt){
    const list=rt.guidance?.instructions;
    if(!Array.isArray(list))return [];
    return list.map(i=>i&&item(i.routeOffsetInMeters,i.maneuver,i.street,i.roundaboutExitNumber)).filter(Boolean);
  }
  function osrm(rt){
    const turns=[];let at=0;
    if(!Array.isArray(rt.legs))return [];
    for(const leg of rt.legs){
      if(!Array.isArray(leg?.steps)||!leg.steps.length)return [];
      for(const step of leg.steps){
        if(!Number.isFinite(step?.distance)||step.distance<0)return [];
        const m=step.maneuver||{},side=modifiers.get(m.modifier);
        let code;
        if(m.type==='turn')code=side;
        else if(['roundabout','rotary'].includes(m.type))code='ROUNDABOUT';
        else if(side&&['fork','off ramp'].includes(m.type))
          code=(m.type==='fork'?'KEEP_':'EXIT_')+(side.endsWith('LEFT')?'LEFT':'RIGHT');
        const turn=item(at,code,step.name,m.exit);
        if(turn)turns.push(turn);
        at+=step.distance;
      }
    }
    return turns;
  }
  function nextFor(route){
    const turns=(route.turns||[]).filter(t=>t.at<route.dist).sort((a,b)=>a.at-b.at);
    let index=0,stage=0;
    return (remaining,canSpeak)=>{
      const progress=route.dist-remaining;
      while(index<turns.length&&turns[index].at<=progress){index++;stage=0}
      const t=turns[index];
      if(!t)return null;
      const d=Math.max(1,Math.round(t.at-progress));
      const level=d<=70?2:d<=300?1:0;
      let voice='';
      if(canSpeak&&level>stage&&d>=20){
        stage=level;
        voice='بعد نحو '+(Math.round(d/10)*10)+' متر، '+t.label;
      }
      const following=turns[index+1];
      const gap=following?Math.round(following.at-t.at):Infinity;
      const then=d<=100&&gap>=15&&gap<=100?'ثم بعد '+gap+' م، '+following.label:'';
      if(voice&&then&&d<=70)voice+='، '+then.replace(' م،',' متر،');
      return {...t,d,voice,then};
    };
  }
  return {tomtom,osrm,nextFor};
})();
