const fs=require('fs'),acorn=require('acorn'),assert=require('node:assert/strict');
const file=__dirname+'/web/assets/index-CA3nBMhf.js';let source=fs.readFileSync(file,'utf8');
const ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'}),edits=[];
function replace(text,from,to){assert(text.includes(from),'Missing reliability anchor: '+from.slice(0,100));return text.replace(from,to)}
for(const node of ast.body){
 if(node.type!=='FunctionDeclaration')continue;
 const name=node.id.name;let s=source.slice(node.start,node.end),before=s;
 if(name==='uPt')s=replace(s,'style:{overflow:"clip",pointerEvents:', '"aria-hidden":!s||a,inert:!s||a?true:undefined,style:{visibility:s||a?"visible":"hidden",overflow:"clip",pointerEvents:');
 if(['x8t','M8t'].includes(name)){
  const video=name==='M8t',kind=video?'video':'image',upload=video?'se':'Se',importName=video?'me':'$e';
  s=replace(s,'[m,g]=d.useState([])',`[m,g,miRefsReady,miRefNotice]=MIUseReferences('${kind}'),[miImporting,miSetImporting]=d.useState(false),miImportLock=d.useRef(false)`);
  s=replace(s,`d.useEffect(()=>{try{localStorage.setItem("muse-infinite:draft:${kind}",u)}catch{}},[u]),`, `const miPromptStatus=MIUsePromptStatus(u,'muse-infinite:draft:${kind}');`);
  // The upload queue reports partial failures and prevents simultaneous imports racing the limit.
  const start=s.indexOf(`const ${upload}=async `),end=s.indexOf(video?',Se=me=>':',Oe=async()=>',start);
  assert(start>=0&&end>start);
  const uploadFn=`const ${upload}=async files=>{if(!miRefsReady||miImportLock.current)return;miImportLock.current=true;miSetImporting(true);try{const result=await MIImportReferences(files,${video?'7-m.length':'Infinity'},mo);g(previous=>[...previous,...result.references]${video?'.slice(0,7)':''});e[result.failed||result.skipped||result.unsupported?'warning':'success'](MIImportSummary(result))}finally{miImportLock.current=false;miSetImporting(false)}}`;
  s=s.slice(0,start)+uploadFn+s.slice(end);
  // Clipboard goes through the same queue and has the same count/error semantics.
  const clip=video?'be':'Oe',next=video?',ye=async()=>':',Re=async()=>';
  const cs=s.indexOf(`${clip}=async()=>`),ce=s.indexOf(next,cs);assert(cs>=0&&ce>cs);
  s=s.slice(0,cs)+`${clip}=async()=>{try{const items=await navigator.clipboard.read(),blobs=await Promise.all(items.flatMap(item=>item.types.filter(type=>type.startsWith('image/')).map(type=>item.getType(type))));if(!blobs.length){e.warning('剪贴板中没有图片，请复制图片或使用上传。');return}await ${upload}(blobs)}catch{e.error('无法读取剪贴板，请使用上传图片。')}}`+s.slice(ce);
  // Clear / history replacement are explicit and blocked during active generation or import.
  const reset=video?'pt':'le';
  s=replace(s,`${reset}=()=>{f("")`,`${reset}=()=>{if(C||miImporting){e.warning('请等待当前任务完成后再新建。');return}if((u.trim()||m.length||b.length)&&!window.confirm('新建会清空当前提示词、参考图和结果视图，已保存的生成记录会保留。是否继续？'))return;f("")`);
  const history=video?'Fe=me=>{V(me)':'Ot=async $e=>{V($e)',param=video?'me':'$e';
  s=replace(s,history,`${video?'Fe=me=>':'Ot=async $e=>'}{if(C||miImporting){e.warning('请等待当前任务完成后再载入记录。');return}if((u.trim()||m.length)&&!window.confirm('载入记录会替换当前提示词、参考图和参数，是否继续？'))return;V(${param})`);
  s=replace(s,'onSelect:f','onSelect:value=>{if(MIConfirmPrompt(u,value))f(value)}');
  s=replace(s,video?'if(me.kind==="text")f(me.content);':'if($e.kind==="text")f($e.content);',video?'if(me.kind==="text"){if(MIConfirmPrompt(u,me.content))f(me.content)}':'if($e.kind==="text"){if(MIConfirmPrompt(u,$e.content))f($e.content)}');
  if(video)s=replace(s,'else if(me.kind==="image"){const ze=await mo(me.dataUrl);g(ut=>[...ut,{id:Ln(),name:me.title,type:ze.mimeType,dataUrl:ze.url,storageKey:ze.storageKey}].slice(0,7))}','else if(me.kind==="image"){if(m.length>=7){e.warning("视频创作最多支持 7 张参考图，请先移除一张。");return}try{const ze=await mo(me.dataUrl);g(ut=>[...ut,{id:Ln(),name:me.title,type:ze.mimeType,dataUrl:ze.url,storageKey:ze.storageKey}].slice(0,7))}catch{e.error("参考图读取失败，请重新导入。");return}}');
  s=replace(s,'disabled:!re||C','disabled:!re||C||miImporting||!miRefsReady');
  s=replace(s,`h.jsx(MIHelper,{value:u,onChange:f,kind:"${kind}"})`,`h.jsx(MIHelper,{value:u,onChange:f,kind:"${kind}"}),h.jsx('p',{className:'mi-draft-status',role:'status',children:miImporting?'正在导入参考图…':miRefNotice||miPromptStatus})`);
  // Delete log metadata only: media may also be referenced by assets, drafts or canvas nodes.
  const del=video?'Ot':'xe',save=video?'De':'lt';
  const ds=s.indexOf(`${del}=()=>{`),de=s.indexOf(`},${save}=`,ds);assert(ds>=0&&de>ds);
  s=s.slice(0,ds)+`${del}=async()=>{if(C){e.warning('生成中不能删除记录。');return}try{await MIDeleteRecords(_,id=>${video?'L8':'j8'}.removeItem(id));if(H&&_.includes(H.id)){V(null);x([])}W([]);X(false);await ${video?'we()':'pt()'}}catch(error){e.error(error.message);await ${video?'we(false)':'pt()'}}`+s.slice(de);
  if(!video){
   s=replace(s,'lt=$e=>{j8.setItem($e.id,T8t($e)).then(pt)}','lt=async $e=>{try{await j8.setItem($e.id,T8t($e));await pt()}catch{e.error("作品已生成，但记录保存失败。请立即下载结果并检查存储空间。")}}');
   s=s.replaceAll('lt(Ele(', 'await lt(Ele(');
  }else s=replace(s,'De=async(me,ze=!0)=>{await L8.setItem(me.id,F8t(me)),await we(ze)}','De=async(me,ze=!0)=>{try{await L8.setItem(me.id,F8t(me));await we(ze)}catch{e.warning("视频任务记录保存失败，请保持此页打开并在完成后下载结果。")}}');
 }
 if(name==='v4t'){
  s=s.replaceAll('required:!0,message:t("assets.fields.', 'required:!0,whitespace:true,message:t("assets.fields.');
  s=replace(s,'await p4t(V,t("assets.packageName"))','try{await p4t(V,t("assets.packageName"))}catch{e.error("素材导出失败，请检查本机存储空间后重试。")}');
  s=replace(s,'const se=await ybe(re);r.setFieldValue("coverUrl",se)','try{const se=await ybe(re);r.setFieldValue("coverUrl",se)}catch{e.error("封面读取失败，请选择有效图片。")}');
  s=replace(s,'const se=await mo(re),Se=', 'try{const se=await mo(re),Se=');
  s=replace(s,'r.setFieldValue("title",re.name)},J=', 'r.setFieldValue("title",re.name)}catch{e.error("图片读取失败，请选择有效图片。")}},J=');
 }
 if(name==='R8t'){
  s=replace(s,'m.isLoading?h.jsx("div",{className:"flex h-60',`h.jsxs('div',{className:'mi-filter-feedback',children:[h.jsx('span',{children:m.isFetching?'正在更新…':'已加载 '+g.length+' / '+v+' 条'}),(n||o.length||s!==yl)?h.jsx('button',{onClick:()=>{r('');i([]);a(yl)},children:'清除全部筛选'}):null,m.isError?h.jsx('button',{onClick:()=>m.refetch(),children:'加载失败，点击重试'}):null]}),m.isLoading?h.jsx("div",{className:"flex h-60`);
  s=replace(s,'children:m.isFetchingNextPage?t("prompts.loading"):m.hasNextPage?t("prompts.loadMore")', 'children:m.isFetchingNextPage?t("prompts.loading"):m.hasNextPage?h.jsx("button",{className:"mi-load-more",onClick:()=>m.fetchNextPage(),children:"加载更多提示词"})');
 }
 if(s!==before)edits.push([node.start,node.end,s]);
}
for(const [start,end,s]of edits.sort((a,b)=>b[0]-a[0]))source=source.slice(0,start)+s+source.slice(end);
source=source.replaceAll('最多 9 张','最多 7 张').replaceAll('up to 9 images','up to 7 images');
source+='\n'+fs.readFileSync(__dirname+'/reliability.js','utf8');try{acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'})}catch(e){console.error(source.slice(e.pos-180,e.pos+180));throw e}fs.writeFileSync(file,source);console.log('Reliability patches applied:',edits.length);
