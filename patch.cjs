const fs=require('fs'),acorn=require('acorn');
const path=__dirname+'/web/assets/index-CA3nBMhf.js';
let s=fs.readFileSync(__dirname+'/upstream/web/assets/index-CA3nBMhf.js','utf8');
let ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'}), edits=[];
const home=`function b8t(){const n=B0();return h.jsxs("main",{className:"mc-home",children:[h.jsxs("section",{className:"mc-hero",children:[h.jsx("span",{className:"mc-eyebrow",children:"MUSE INFINITE · 创作工作台"}),h.jsx("h1",{children:"让想法，成为作品。"}),h.jsx("p",{children:"从一张画布开始，连接文字、图片与视频。"}),h.jsx(Je,{type:"primary",size:"large",onClick:()=>n("/canvas"),children:"打开画布 →"})]}),h.jsx("section",{className:"mc-grid",children:[["/canvas","01","无限画布","组织灵感、连接节点，构建创作流程。"],["/image","02","图片生成","从提示词或参考图开始生成。"],["/video","03","视频生成","把文字与画面变成动态片段。"],["/assets","04","素材库","集中整理创作中使用的图片与视频。"],["/prompts","05","提示词库","保存可重复使用的创作灵感。"],["/config","06","配置与数据","管理模型、偏好设置和数据备份。"]] .map(([url,no,title,desc])=>h.jsxs("button",{className:"mc-card",onClick:()=>n(url),children:[h.jsx("span",{className:"mc-number",children:no}),h.jsx("h2",{children:title}),h.jsx("p",{children:desc}),h.jsx("span",{className:"mc-arrow",children:"↗"})]},url))}),h.jsxs("section",{className:"mc-account",children:[h.jsxs("div",{children:[h.jsx("h2",{children:"账号与生成服务"}),h.jsx("p",{children:"连接 Muse / 豆包账号，查看额度和任务状态。"})]}),h.jsx("a",{href:b$t,target:"_blank",rel:"noopener",children:"账号管理 ↗"})]})]})}`;
const replaceFunctions={H5t:'function H5t(){return null}',D5t:'function D5t(){return null}',Cke:'function Cke(){return null}',_5t:'function _5t(){return h.jsx("span",{className:"text-xs text-stone-400",children:"Desktop 1.0"})}',b8t:home,oJe:'function oJe(){}',iJe:'function iJe(){}'};
function walk(n){
 if(!n||typeof n!=='object')return;
 if(n.type==='FunctionDeclaration' && replaceFunctions[n.id.name]){edits.push([n.start,n.end,replaceFunctions[n.id.name]]);return;}
 if(n.type==='VariableDeclarator'&&n.id.name==='$5t'){edits.push([n.init.start,n.init.end,'[]']);return;}
 if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='h'&&['jsx','jsxs'].includes(n.callee.property.name)){
  const props=n.arguments[1];
  if(props?.type==='ObjectExpression'&&props.properties.some(p=>p.key?.name==='href'&&['I0','xCe'].includes(p.value?.name))){edits.push([n.start,n.end,'null']);return;}
 }
 for(const v of Object.values(n)) if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);
}
walk(ast);edits.sort((a,b)=>b[0]-a[0]);for(const [a,b,v] of edits)s=s.slice(0,a)+v+s.slice(b);
s=s.replaceAll('螺旋通天屁画布','Muse Infinite').replaceAll('螺旋通天屁','Muse Infinite');
s=s.replace(/\{key:"docs",icon:h\.jsx\(wv,\{className:"size-4"\}\),label:N\("canvas.docs"\),onClick:\(\)=>window\.open\(xCe,"_blank","noopener,noreferrer"\)\},/g,'');
try{acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'})}catch(e){console.error(s.slice(e.pos-240,e.pos+240));throw e};fs.writeFileSync(path,s);
let html=fs.readFileSync(__dirname+'/upstream/web/index.html','utf8').replaceAll('螺旋通天屁画布','Muse Infinite').replace('</head>','<link rel="stylesheet" href="/desktop.css"></head>');
fs.writeFileSync(__dirname+'/web/index.html',html);
console.log('Patched and syntax-checked',edits.length,'UI sections.');
