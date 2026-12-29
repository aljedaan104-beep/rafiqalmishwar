const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(__dirname+'/../js/'+p,'utf8');
const values={},listeners={};let next, viewport={width:390,height:700,offsetLeft:0,offsetTop:0,addEventListener:(k,f)=>listeners[k]=f};
const body={classList:{contains:()=>true},style:{getPropertyValue:k=>values[k],setProperty:(k,v)=>values[k]=v},getBoundingClientRect:()=>({bottom:800})};
const ctx={body,b:{getBoundingClientRect:()=>({right:370,top:100,bottom:144})},card:{scrollHeight:600},window:{visualViewport:viewport},innerWidth:390,innerHeight:800,opened:()=>true,frame:0,requestAnimationFrame:f=>{next=f;return 1}};
vm.createContext(ctx);vm.runInContext(read('00-navigation.js'),ctx);
const src=read('20-menu.js');vm.runInContext(src.slice(src.indexOf('  function place()'),src.indexOf('  function setOpen'))+src.split('\n').filter(l=>l.includes('visualViewport?.addEventListener')).join('\n'),ctx);
for(const [x,y,w,h] of [[0,0,390,700],[50,120,280,340],[100,400,250,220],[0,0,390,300],[20,40,180,100]]){
 Object.assign(viewport,{offsetLeft:x,offsetTop:y,width:w,height:h});listeners.scroll();listeners.resize();next();
 const [left,top,width,height]=['--hx','--hy','--hw','--hh'].map(k=>parseInt(values[k]));
 assert(left>=x+8);assert(top>=y+8);assert(left+width<=x+w-8);assert(top+height<=y+h-8);
}
console.log('menuviewport296 PASS: 5 viewport scenarios');
