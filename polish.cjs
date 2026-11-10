const fs=require('fs'),acorn=require('acorn');const file=__dirname+'/web/assets/index-CA3nBMhf.js';let s=fs.readFileSync(file,'utf8'),ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'}),edits=[];
function walk(n,fn){if(!n||typeof n!=='object')return;fn(n);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(x=>walk(x,fn));else if(v&&typeof v==='object')walk(v,fn)}
function change(n,from,to){const part=s.slice(n.start,n.end);if(!part.includes(from))throw Error(n.id.name+' missing '+from);const next=part.replace(from,to);edits.push([n.start,n.end,next])}
for(const n of ast.body){if(n.type!=='FunctionDeclaration')continue;const name=n.id.name;
 if(name==='W5t')change(n,'className:"flex min-w-0 flex-1 flex-col overflow-hidden"','className:"mi-shell flex min-w-0 flex-1 flex-col overflow-hidden"');
 if(name==='z5t')change(n,'h.jsx(dke,{})','h.jsx(dke,{showConfig:false})');
 if(name==='qbe'){
  let text=s.slice(n.start,n.end).replace('quickCount:s=10','quickCount:s=10,compactControls:miCompact=false');
  const local=acorn.parse(text,{ecmaVersion:'latest'}),parts=[];
  walk(local,x=>{if(x.type==='CallExpression'&&x.callee.object?.name==='h'&&x.arguments[0]?.value==='div'){const p=text.slice(x.start,x.end);if(p.startsWith('h.jsxs("div",{className:"space-y-2.5",children:[h.jsx(db,')&&/settingsPanels.image.(count|aspectRatio)"/.test(p))parts.push([x.start,x.end,'miCompact?null:'+p]);}});
  if(parts.length!==2)throw Error("Image parameter structure changed");
  for(const[a,b,v]of parts.sort((a,b)=>b[0]-a[0]))text=text.slice(0,a)+v+text.slice(b);edits.push([n.start,n.end,text]);
 }
 if(name==='m2e')walk(n,x=>{if(x.type==='CallExpression'&&x.callee.object?.name==='h'&&x.arguments[0]?.value==='img')edits.push([x.arguments[0].start,x.arguments[0].end,'MICover']);});
 if(name==='w4t')change(n,'className:"flex items-center gap-2 px-4 pb-4"','className:"mi-asset-actions flex items-center gap-2 px-4 pb-4"');
 if(name==='R8t'){
  let text=s.slice(n.start,n.end).replace('h.jsxs("div",{className:"mt-6",children:[h.jsx("div",{className:"mb-2 text-xs font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500",children:t("prompts.tags")})','h.jsxs("details",{className:"mi-prompt-tags mt-6",children:[h.jsx("summary",{children:t("prompts.tags")+(o.length?" · 已选 "+o.length:" · 展开筛选")})');
  text=text.replace('size:"large",prefix:h.jsx(lf','allowClear:true,size:"large",prefix:h.jsx(lf');
  text=text.replace('items:g,onOpen:c','items:g.filter(item=>!/Banana Prompt Quicker v\\d|Chrome Web Store 搜索安装/.test(item.prompt)),onOpen:c');
  edits.push([n.start,n.end,text]);
 }
 if(name==='a8t')change(n,'className:"pointer-events-none absolute left-0 right-0 top-0 z-50','className:"mi-canvas-top pointer-events-none absolute left-0 right-0 top-0 z-50');
 if(['x8t','M8t'].includes(name))walk(n,x=>{
  if(x.type!=='CallExpression'||x.callee.object?.name!=='h')return;
  if(x.arguments[0]?.name==='Uo'&&s.slice(x.start,x.end).includes('Workbench.empty'))edits.push([x.start,x.end,`h.jsx(MIStudioEmpty,{kind:"${name==='x8t'?'image':'video'}"})`]);
  if(x.arguments[0]?.name==='Je'&&s.slice(x.start,x.end).includes('children:t("workbench.settings")'))edits.push([x.start,x.end,'null']);
 });
}
for(const[a,b,v]of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,a)+v+s.slice(b);
s=s.replaceAll('{slug:"accounts",icon:yc}','{slug:"accounts",icon:MIAccountIcon}');
// Change display strings only; keep storage keys, endpoints, and persisted data intact.
s=s.replaceAll(':"资产"',':"素材"').replaceAll('我的资产','素材库').replaceAll('加入我的资产','加入素材库').replaceAll('导出资产','导出素材').replaceAll('导入资产','导入素材').replaceAll('新增资产','新增素材').replaceAll('编辑资产','编辑素材').replaceAll('删除资产','删除素材').replaceAll('未命名资产','未命名素材').replaceAll('文本资产','文本素材').replaceAll('上传资产','上传素材').replaceAll('给资产起一个','给素材起一个').replaceAll('查看 Infinite Canvas 在浏览器中保存的数据量，并按对象仓库统计内容体积。','查看 Muse Infinite 保存在本机的数据与缓存占用。').replaceAll('Infinite Canvas 主数据','Muse Infinite 主数据').replaceAll('配置与用户偏好','应用设置').replaceAll('渠道聚合、模型选择、同步与本地存储','管理生成接口、默认参数、同步与本地数据');
s=s.replaceAll('children:t("canvas.title")','children:"我的画布"');
s+='\n'+fs.readFileSync(__dirname+'/polish.js','utf8');acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(file,s);console.log('Polish patches applied:',edits.length);
