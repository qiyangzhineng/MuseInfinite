const fs=require('fs'),acorn=require('acorn');
const file=__dirname+'/../web/assets/index-CA3nBMhf.js';let source=fs.readFileSync(file,'utf8');
const ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'}),node=ast.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='v4t');
if(!node)throw Error('Asset editor missing');let s=source.slice(node.start,node.end);
function replace(a,b){if(!s.includes(a))throw Error('Asset editor structure changed: '+a);s=s.replace(a,b)}
replace('if(re.kind==="text"){const Se=', 'if(O?.kind==="video"){c(O.id,{...se,kind:"video",data:O.data})}else if(re.kind==="text"){const Se=');
replace('options:[{label:t("assets.kinds.text"),value:"text"},{label:t("assets.kinds.image"),value:"image"}]','disabled:!!O,options:[{label:t("assets.kinds.text"),value:"text"},{label:t("assets.kinds.image"),value:"image"},...(O?.kind==="video"?[{label:t("assets.kinds.video"),value:"video"}]:[])]');
replace('):h.jsx(ir.Item,{label:t("assets.fields.imageContent")','):A==="video"?h.jsx("p",{className:"mi-secondary-note",children:"视频文件保持不变，可修改名称、封面、标签和备注。"}):h.jsx(ir.Item,{label:t("assets.fields.imageContent")');
replace('title:t(O?"assets.edit":"assets.add"),open:E','className:"mi-asset-editor",title:t(O?"assets.edit":"assets.add"),open:E');
// Essential content first; optional metadata stays available in one disclosure.
const parsed=acorn.parse(s,{ecmaVersion:'latest'});let edit;
function walk(n){if(!n||typeof n!=='object')return;if(n.type==='CallExpression'&&n.callee.object?.name==='h'&&n.arguments[0]?.name==='ir'){
const props=n.arguments[1],children=props?.properties?.find(p=>p.key.name==='children')?.value;
if(children?.type==='ArrayExpression'&&s.slice(n.start,n.end).includes('name:"coverUrl"')){const e=children.elements;if(e.length!==6)throw Error('Asset fields changed');const text=x=>s.slice(x.start,x.end);edit=[children.start,children.end,'['+[text(e[0]),text(e[1]),text(e[5]),'h.jsxs("details",{className:"mi-secondary-options",children:[h.jsx("summary",{children:"封面、标签与来源（选填）"}),'+e.slice(2,5).map(text).join(',')+']})'].join(',')+']']}}
for(const v of Object.values(n))if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v)}walk(parsed);if(!edit)throw Error('Asset form not found');s=s.slice(0,edit[0])+edit[2]+s.slice(edit[1]);source=source.slice(0,node.start)+s+source.slice(node.end);acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(file,source);console.log('Secondary asset editor rebuilt');
