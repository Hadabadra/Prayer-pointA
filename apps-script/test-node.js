// בדיקה מקומית: node apps-script/test-node.js apps-script/Code.gs
// הרצת Code.gs ב-node עם מדמי Apps Script
const fs=require('fs'),vm=require('vm');
const props={LINE_KEY:'k1',GITHUB_TOKEN:'t'};let fetched=[],mails=[];
const ctx={console,JSON,String,Date,
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 Utilities:{formatDate:()=>'07/12/2026 13:40'},
 UrlFetchApp:{fetch:(u,o)=>{fetched.push([u,JSON.parse(o.payload)]);return{getResponseCode:()=>201,getContentText:()=>JSON.stringify({number:900,html_url:'https://x/900'})}}},
 MailApp:{sendEmail:(t,s,b)=>mails.push([t,s,b])},Session:{getEffectiveUser:()=>({getEmail:()=>'me@x'})},
 ContentService:{MimeType:{TEXT:1},createTextOutput:t=>({t,setMimeType(){return this}})}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
const step=p=>ctx.doGet({parameter:Object.assign({key:'k1',ApiCallId:'abc.123',ApiPhone:'0501234567'},p)}).t;
console.log(step({}));console.log(step({plugin:'5'}));console.log(step({plugin:'5',kind:'1'}));
console.log(step({plugin:'5',kind:'1',rec:'1'}));console.log(step({plugin:'5',kind:'1',rec:'1',back:'1'}));
console.log('again:',step({plugin:'5',kind:'1',rec:'1',back:'1'}));
console.log('badkey:',ctx.doGet({parameter:{key:'no'}}).t);
console.log(fetched.length, fetched[0][0]); console.log(fetched[0][1].title); console.log(fetched[0][1].body);
console.log('mails',mails.length, /0501234567/.test(fetched[0][1].body)?'PHONE LEAK':'no phone in issue');
