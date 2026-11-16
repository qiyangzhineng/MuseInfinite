const fs=require('fs'),acorn=require('acorn');
const file=__dirname+'/../web/assets/index-CA3nBMhf.js';let source=fs.readFileSync(file,'utf8');const edits=[];
for(const node of acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'}).body){if(node.type!=='FunctionDeclaration'||!['C6t','da'].includes(node.id.name))continue;let s=source.slice(node.start,node.end);const replace=(a,b)=>{if(!s.includes(a))throw Error('Canvas structure changed: '+a);s=s.replace(a,b)};
if(node.id.name==='da')replace('"aria-label":MIL_t,className:', '"aria-label":MIL_t,title:MIL_t,"data-mi-tool":MIL_e,className:');
if(node.id.name==='C6t'){
replace('className:"flex h-full w-full cursor-move', 'className:"mi-config-node flex h-full w-full cursor-move');
replace('h.jsx(nf,{size:"small",className:"canvas-config-mode !rounded-md !p-0.5"','h.jsx(ba,{size:"small","aria-label":"生成类型",className:"mi-config-mode"');
replace('className:"mb-2 grid min-w-0 cursor-default grid-cols-[minmax(0,1fr)_148px] items-center gap-2"','className:"mi-config-controls mb-2 grid min-w-0 cursor-default items-center gap-2"');
replace('autoAdjustOverflow:!1','autoAdjustOverflow:!0');
// Omit empty reference counters; retain the text count as an input cue.
for(const key of ['imageCount','videoCount','audioCount']){const p=acorn.parse(s,{ecmaVersion:'latest'});let target;function walk(n){if(!n||typeof n!=='object')return;if(n.type==='CallExpression'&&n.arguments?.[0]?.name==='C2'&&s.slice(n.start,n.end).includes('MIL_n.'+key))target=n;for(const v of Object.values(n))if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v)}walk(p);if(!target)throw Error('Missing reference counter');s=s.slice(0,target.start)+'(MIL_n.'+key+'>0?'+s.slice(target.start,target.end)+':null)'+s.slice(target.end)}
}
edits.push([node.start,node.end,s]);}
if(edits.length!==2)throw Error('Missing canvas components');for(const [a,b,s]of edits.sort((a,b)=>b[0]-a[0]))source=source.slice(0,a)+s+source.slice(b);acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(file,source);
