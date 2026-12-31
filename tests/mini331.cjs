// 33.1 اللوحة المصغّرة ما تطلع إلا في وضع القيادة
const fs=require('fs'),assert=require('assert');const css=fs.readFileSync(__dirname+'/../css/app.css','utf8');
assert(css.includes('#drive[hidden],#drive.dvmini[hidden]{display:none!important}'),'[hidden] must beat dvmini display:grid!important');
console.log('mini331 ok');
