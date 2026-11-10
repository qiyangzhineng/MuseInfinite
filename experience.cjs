const fs=require('fs'),acorn=require('acorn');const path=__dirname+'/web/assets/index-CA3nBMhf.js';let s=fs.readFileSync(path,'utf8'), ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'});const addon=fs.readFileSync(__dirname+'/experience.js','utf8'),other=acorn.parse(addon,{ecmaVersion:'latest',sourceType:'module'}),edits=[];
const fn={};for(const n of other.body)if(n.type==='FunctionDeclaration')fn[n.id.name]=addon.slice(n.start,n.end);
function walk(n,callback){if(!n||typeof n!=='object')return;callback(n);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(x=>walk(x,callback));else if(v&&typeof v==='object')walk(v,callback)}
for(const n of ast.body){
 if(n.type!=='FunctionDeclaration')continue;
 const name=n.id.name;
 if(['Cle','Tle'].includes(name)){edits.push([n.start,n.end,fn[name]]);continue}
 if(name==='_5t'){edits.push([n.start,n.end,`function _5t(){return h.jsx("button",{className:"mi-command-trigger",title:"快速操作（⌘ K）",onClick:()=>window.dispatchEvent(new Event("muse:commands")),children:"⌘ K"})}`]);continue}
 if(name==='W5t'){
  walk(n,x=>{if(x.type==='CallExpression'&&x.callee.object?.name==='h'&&x.arguments[0]?.name==='uPt')edits.push([x.end,x.end,',h.jsx(MICommands,{})'])})
 }
 if(['x8t','M8t'].includes(name)) {
  const section=s.slice(n.start,n.end), key='muse-infinite:draft:'+ (name==='x8t'?'image':'video');
  const state=section.indexOf('[u,f]=d.useState("")');
  if(state<0)throw Error(name+' draft state missing');if(state>=0)edits.push([n.start+state,n.start+state+'[u,f]=d.useState("")'.length,`[u,f]=d.useState(()=>{try{return localStorage.getItem("${key}")||""}catch{return ""}})`]);
  const hook=section.indexOf('d.useEffect(()=>{if(!C||!R)return;');
  if(hook<0)throw Error(name+' draft effect missing');if(hook>=0)edits.push([n.start+hook,n.start+hook,`d.useEffect(()=>{try{localStorage.setItem("${key}",u)}catch{}},[u]),`]);
 }
 if(['x8t','M8t'].includes(name))walk(n,x=>{
  if(x.type!=='CallExpression'||x.callee.object?.name!=='h')return;
  const props=x.arguments[1]?.properties;if(!props)return;const cl=props.find(p=>p.key?.name==='className');const value=cl?.value?.value;
  let add='';if(x.arguments[0]?.value==='main')add='mi-studio';else if(x.arguments[0]?.value==='aside')add='mi-history';else if(value?.startsWith('grid gap-3 lg:min-h-0'))add='mi-studio-columns';else if(value?.startsWith('thin-scrollbar flex flex-col rounded-lg'))add='mi-composer';else if(value?.startsWith('thin-scrollbar rounded-lg'))add='mi-results';else if(value==='mt-auto pt-6')add='mi-generate';else if(value==='mt-6 space-y-5')add='mi-form';
  if(add)edits.push([cl.value.start,cl.value.end,JSON.stringify(value+' '+add)]);
  const val=props.find(p=>p.key?.name==='value');const on=props.find(p=>p.key?.name==='onChange');if(val?.value?.name==='u'&&on&&s.slice(x.start,x.end).includes('placeholder:'))edits.push([x.end,x.end,`,h.jsx(MIHelper,{value:u,onChange:f,kind:"${name==='x8t'?'image':'video'}"})`]);
 });
 if(['g8t','v4t','R8t','$4t'].includes(name))walk(n,x=>{if(x.type==='CallExpression'&&x.callee.object?.name==='h'&&x.arguments[0]?.value==='main'){const cl=x.arguments[1]?.properties?.find(p=>p.key?.name==='className');if(cl?.value?.type==='Literal')edits.push([cl.value.start,cl.value.end,JSON.stringify(cl.value.value+' mi-library mi-page-'+name.replace('$',''))])}})
}
edits.sort((a,b)=>b[0]-a[0]);for(const [a,b,v]of edits)s=s.slice(0,a)+v+s.slice(b);
s+='\n'+fn.MICommands+'\n'+fn.MIHelper;
s=s.replace('canvas:"我的画布",image:"生图工作台",video:"视频创作台",prompts:"提示词库",assets:"我的资产",config:"配置"','canvas:"画布",image:"图片",video:"视频",prompts:"提示词",assets:"素材",config:"设置"');
s=s.replaceAll('title:"生图工作台"','title:"图片创作"').replaceAll('title:"视频创作台"','title:"视频创作"');
acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(path,s);console.log('Experience UI patched:',edits.length);
