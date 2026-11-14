const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),acorn=require('acorn');
let next=0;const context=vm.createContext({Ln:()=>String(++next),window:{confirm:()=>false}});
vm.runInContext(fs.readFileSync(require.resolve('../reliability.js'),'utf8'),context);
test('reference snapshots exclude temporary blob URLs and binary data',()=>{
 const result=context.MIReferenceSnapshot([{id:'1',name:'A',storageKey:'image:a',dataUrl:'blob:temp'},{id:'2',dataUrl:'blob:lost'},{id:'3',dataUrl:'data:image/png;base64,secret'},{id:'4',dataUrl:'https://example.com/a.png'},null]);
 assert.equal(result.length,2);assert.equal(result[0].dataUrl,'');assert.equal(result[1].id,'4');
});
test('reference restoration retains usable files when another is missing or corrupt',async()=>{
 const result=await context.MIRestoreReferences([{id:'a',storageKey:'image:a'},{id:'b',storageKey:'image:b'},{id:'c',storageKey:'image:c'},{bad:true}],async key=>{if(key==='image:c')throw Error('corrupt');return key==='image:a'?'blob:restored':''});
 assert.equal(result.references.length,1);assert.equal(result.references[0].dataUrl,'blob:restored');assert.equal(result.missing,3);
 await assert.rejects(context.MIRestoreReferences({},async()=>''));
});
test('imports preserve input order, report failures and never exceed remaining capacity',async()=>{
 const files=[{name:'a',type:'image/png'},{name:'bad',type:'image/jpeg'},{name:'c',type:'image/png'},{name:'extra',type:'image/png'},{name:'txt',type:'text/plain'}];let calls=[];
 const result=await context.MIImportReferences(files,3,async file=>{calls.push(file.name);if(file.name==='bad')throw Error('bad image');return {url:'blob:'+file.name,storageKey:'image:'+file.name,mimeType:file.type}});
 assert.deepEqual(calls,['a','bad','c']);assert.equal(result.references.length,2);assert.equal(result.failed,1);assert.equal(result.skipped,1);assert.equal(result.unsupported,1);assert.match(context.MIImportSummary(result),/1 张读取失败/);
 const full=await context.MIImportReferences(files,0,async()=>{throw Error('must not run')});assert.equal(full.references.length,0);assert.equal(full.skipped,4);
});
test('prompt replacement respects cancellation and permits identical or empty drafts',()=>{
 assert.equal(context.MIConfirmPrompt('manual','new'),false);assert.equal(context.MIConfirmPrompt('same','same'),true);assert.equal(context.MIConfirmPrompt('','new'),true);
});
test('record deletion waits for all operations and reports partial failure',async()=>{
 let finished=false;await assert.rejects(context.MIDeleteRecords(['a','b'],async id=>{if(id==='a')throw Error('disk');await new Promise(r=>setTimeout(r,5));finished=true}),/部分记录/);assert.equal(finished,true);
});
// Exercise the real patched page handlers rather than a duplicate implementation.
const source=fs.readFileSync(require.resolve('../web/assets/index-CA3nBMhf.js'),'utf8'),ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'});
function handler(page,name){const fn=ast.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===page);for(const n of fn.body.body)if(n.type==='VariableDeclaration')for(const item of n.declarations)if(item.id.name===name)return source.slice(item.init.start,item.init.end);throw Error(name)}
test('new image and video sessions preserve current work when cancelled or busy',()=>{
 for(const [page,name]of [['x8t','le'],['M8t','pt']]){
  let cleared=false;const c=vm.createContext({C:false,miImporting:false,u:'draft',m:[],b:[],window:{confirm:()=>false},e:{warning(){}},f:()=>cleared=true});
  vm.runInContext('('+handler(page,name)+')()',c);assert.equal(cleared,false);
  c.C=true;c.window.confirm=()=>{throw Error('busy should not ask')};vm.runInContext('('+handler(page,name)+')()',c);assert.equal(cleared,false);
 }
});
test('history deletion removes records without deleting shared media',async()=>{
 for(const [page,name]of [['x8t','xe'],['M8t','Ot']]){
  const removed=[];let refreshed=false;const c=vm.createContext({C:false,_:['record'],H:null,MIDeleteRecords:context.MIDeleteRecords,j8:{removeItem:async id=>removed.push(id)},L8:{removeItem:async id=>removed.push(id)},KH:()=>{throw Error('shared image deleted')},exe:()=>{throw Error('shared video deleted')},W(){},X(){},pt:async()=>refreshed=true,we:async()=>refreshed=true,e:{error(message){throw Error(message)}}});
  await vm.runInContext('('+handler(page,name)+')()',c);assert.deepEqual(removed,['record']);assert(refreshed);
 }
});
test('import counts use an immutable snapshot after the native file input resets',async()=>{
 const live=[{name:'one.png',type:'image/png'}];
 const result=await context.MIImportReferences(live,7,async file=>{live.length=0;return {url:'blob:one',storageKey:'image:one',mimeType:file.type}});
 assert.equal(result.unsupported,0);assert.equal(result.references.length,1);assert.equal(context.MIImportSummary(result),'已加入 1 张参考图');
});
