const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../commerce/app.js'),'utf8');
test('invalid replacement and failed file reads preserve the valid product photo',()=>{
 const elements=Object.fromEntries(['preview','uploadLabel','clearPhoto','create'].map(k=>[k,{}]));let reader;
 const context=vm.createContext({$:k=>elements[k],notify:()=>{},FileReader:class{constructor(){reader=this}readAsDataURL(){} }});
 vm.runInContext('let busy=false,photo="original",photoRevision=0;'+source.slice(source.indexOf('function choose('),source.indexOf("$('photo').onchange")),context);
 vm.runInContext('choose({type:"application/pdf",size:10})',context);assert.equal(vm.runInContext('photo',context),'original');
 vm.runInContext('choose({type:"image/png",size:10})',context);reader.onerror();assert.equal(vm.runInContext('photo',context),'original');
 reader.result='replacement';reader.onload();assert.equal(vm.runInContext('photo',context),'replacement');
});
