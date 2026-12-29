const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/../js/38-air.js','utf8');
const rows=['a','b'].map(id=>({dataset:{pl:id},click(){this.onclick()}}));const opened=[];
const start=s.indexOf("document.querySelectorAll('.airv [data-pl]')"),end=s.indexOf('  loadWx();',start);
vm.runInNewContext(s.slice(start,end),{document:{querySelectorAll(){return rows}},openPlane:id=>opened.push(id)});
let prevented=0;const key=(row,key,repeat=false)=>row.onkeydown({key,repeat,preventDefault(){prevented++}});
key(rows[0],'Enter');key(rows[1],' ');key(rows[1],' ',true);key(rows[0],'Tab');key(rows[0],'Escape');rows[1].click();
assert.deepEqual(opened,['a','b','b']);assert.equal(prevented,3);console.log('airkeyboard296 PASS');
