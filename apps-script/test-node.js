// בדיקה מקומית: node apps-script/test-node.js apps-script/Code.gs
const fs=require('fs'),vm=require('vm');
const props={LINE_KEY:'k1',GITHUB_TOKEN:'t'};let fetched=[],mails=[];
const ctx={console,JSON,String,Date,
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 Utilities:{formatDate:()=>'07/12/2026 13:40'},
 UrlFetchApp:{fetch:(u,o)=>{fetched.push([u,JSON.parse(o.payload)]);return{getResponseCode:()=>201,getContentText:()=>JSON.stringify({number:900+fetched.length,html_url:'https://github.com/x/'+(900+fetched.length)})}}},
 MailApp:{sendEmail:(o)=>mails.push(o)},Session:{getEffectiveUser:()=>({getEmail:()=>'owner@x'})},
 ContentService:{MimeType:{TEXT:1},createTextOutput:t=>({t,setMimeType(){return this}})}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
let id=0;const run=(steps)=>{id++;steps.forEach(p=>console.log(JSON.stringify(p).slice(0,70).padEnd(72),'→',ctx.doGet({parameter:Object.assign({key:'k1',ApiCallId:'call'+id,ApiPhone:'0501234567'},p)}).t.slice(0,150)));};
const base={plugin:'5',kind:'1',rec:'1'};
console.log('--- עם מייל, אישור ראשון');
run([{},{plugin:'5'},{plugin:'5',kind:'1'},base,{...base,wantmail:'1'},{...base,wantmail:'1',mail1:'John dot Cohen at gmail dot com'},{...base,wantmail:'1',mail1:'John dot Cohen at gmail dot com',ok1:'1'}]);
console.log('--- ניסיון שני');
run([{...base,wantmail:'1',mail1:'blah',ok1:'2'},{...base,wantmail:'1',mail1:'blah',ok1:'2',mail2:'a b at walla dot co dot il'},{...base,wantmail:'1',mail1:'blah',ok1:'2',mail2:'a b at walla dot co dot il',ok2:'1'}]);
console.log('--- בלי מייל / ויתור');
run([{...base,wantmail:'2'}]); run([{...base,wantmail:'1',mail1:'x',ok1:'3'}]);
console.log('issues:',fetched.length,'| mails:',mails.map(m=>m.to||m).join(', '));
const leak=fetched.some(f=>/0501234567|cohen|walla/i.test(JSON.stringify(f[1])));
console.log(leak?'LEAK!':'בלי טלפון ובלי מייל ב-Issues'); console.log(fetched[0][1].body);
