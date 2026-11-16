function MILibrary(){
 const [data,setData]=d.useState([]),[error,setError]=d.useState(''),[loading,setLoading]=d.useState(true),[kind,setKind]=d.useState('all'),[category,setCategory]=d.useState('全部'),[query,setQuery]=d.useState(''),[selected,setSelected]=d.useState(null),[saved,setSaved]=d.useState(MIReadFavorites),[onlySaved,setOnlySaved]=d.useState(false),[mode,setMode]=d.useState('all'),[notice,setNotice]=d.useState('');
 const request=d.useRef(null);
 const load=()=>{
  request.current?.abort();const controller=new AbortController();request.current=controller;
  setError('');setLoading(true);
  const timer=setTimeout(()=>controller.abort(),15000);
  fetch('/library/templates.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('模板文件读取失败');return r.json()}).then(j=>{
   if(!MIValidTemplates(j))throw Error('模板文件格式不正确，请重新安装资源。');
   if(request.current===controller)setData(j.items);
  }).catch(e=>{if(request.current===controller)setError(e.name==='AbortError'?'模板加载超时，请重试。':e.message)}).finally(()=>{clearTimeout(timer);if(request.current===controller)setLoading(false)});
 };
 d.useEffect(()=>{load();return()=>{request.current?.abort();request.current=null}},[]);
 const toggle=id=>setSaved(v=>{const next=v.includes(id)?v.filter(x=>x!==id):[...v,id];try{localStorage.setItem('muse-infinite:favorites',JSON.stringify(next))}catch{setNotice('收藏无法写入本机存储，请检查可用空间；当前收藏仅在本次打开时有效。')}return next});
 const cats=['全部',...new Set(data.map(x=>x.category))];const visible=data.filter(x=>(kind==='all'||x.kind===kind)&&(mode==='all'||x.mode===mode)&&(category==='全部'||x.category===category)&&(!onlySaved||saved.includes(x.id))&&MIMatchesTemplate(x,query));
 const names={workflow:'画布流程',prompt:'提示词',reference:'参考图',case:'官方案例'};
 return h.jsxs('main',{className:'mi-library-page',children:[h.jsxs('div',{className:'mi-library-header',children:[h.jsxs('div',{children:[h.jsx('span',{className:'mc-eyebrow',children:'MUSE INFINITE · 创作资源'}),h.jsx('h1',{children:'模板与案例库'}),h.jsx('p',{children:'从成熟的方法开始，把灵感变成你的创作流程。'})]}),h.jsx('span',{className:'mi-library-count',children:visible.length+' / '+data.length+' 项资源'})]}),h.jsxs('div',{className:'mi-library-tools',children:[h.jsx(er,{placeholder:'搜索关键词，可用空格组合，例如：产品 柔光',allowClear:true,value:query,onChange:e=>setQuery(e.target.value)}),h.jsx('select',{'aria-label':'筛选创作类型',value:mode,onChange:e=>setMode(e.target.value),children:[['all','图片与视频'],['image','图片创作'],['video','视频创作']].map(([value,label])=>h.jsx('option',{value,children:label},value))}),h.jsx('button',{className:onlySaved?'is-selected':'','aria-pressed':onlySaved,onClick:()=>setOnlySaved(!onlySaved),children:onlySaved?'★ 已收藏':'☆ 我的收藏'})]}),notice?h.jsx('p',{className:'mi-library-notice',role:'status',children:notice}):null,h.jsx('div',{className:'mi-library-tabs',children:[['all','全部资源'],...Object.entries(names)].map(([id,label])=>h.jsx('button',{className:kind===id?'is-selected':'','aria-pressed':kind===id,onClick:()=>setKind(id),children:label},id))}),h.jsxs('div',{className:'mi-library-layout',children:[h.jsxs('aside',{children:[h.jsx('h2',{children:'按创作用途'}),...cats.map(c=>h.jsxs('button',{className:category===c?'is-selected':'','aria-pressed':category===c,onClick:()=>setCategory(c),children:[c,h.jsx('small',{children:c==='全部'?data.length:data.filter(x=>x.category===c).length})]},c)),h.jsx('p',{className:'mi-caption',children:'中文提示词为适配编写，附原始方法来源。参考图保留作者与授权说明。'})]}),h.jsxs('section',{children:[loading?h.jsx('div',{className:'mi-library-empty',role:'status',children:'正在加载模板与案例…'}):null,error?h.jsxs('div',{className:'mi-library-error',children:[error,h.jsx('button',{onClick:load,children:'重新加载'})]}):null,h.jsx('div',{className:'mi-template-grid',children:visible.map(item=>h.jsxs('article',{className:'mi-template-card',children:[h.jsx('button',{className:'mi-template-preview '+item.kind,onClick:()=>setSelected(item),children:item.image?h.jsx('img',{src:item.image,alt:item.artist,loading:'lazy'}):item.kind==='workflow'?h.jsx('div',{className:'mi-flow-mini',children:item.steps.slice(0,4).map((s,i)=>h.jsxs('div',{children:[h.jsx('small',{children:String(i+1).padStart(2,'0')}),h.jsx('span',{children:s})]},i))}):h.jsxs('div',{className:'mi-type-preview',children:[h.jsx('span',{children:item.mode==='video'?'MOTION / VIDEO':'VISION / IMAGE'}),h.jsx('strong',{children:item.title}),h.jsx('small',{children:item.category+' · '+item.ratio})]})}),h.jsxs('div',{className:'mi-template-body',children:[h.jsxs('div',{className:'mi-template-meta',children:[h.jsx('span',{children:names[item.kind]}),h.jsx('button',{'aria-label':saved.includes(item.id)?'取消收藏':'收藏',onClick:()=>toggle(item.id),children:saved.includes(item.id)?'★':'☆'})]}),h.jsx('h2',{children:item.title}),h.jsx('p',{children:item.summary}),h.jsxs('div',{className:'mi-template-bottom',children:[h.jsx('span',{children:item.category}),h.jsx('button',{onClick:()=>setSelected(item),children:'查看并使用 →'})]})]})]},item.id))}),!loading&&!error&&visible.length===0?h.jsxs('div',{className:'mi-library-empty',children:['没有匹配的资源。试试其他关键词或取消筛选。',h.jsx('button',{onClick:()=>{setKind('all');setCategory('全部');setQuery('');setOnlySaved(false);setMode('all')},children:'清除筛选'})]}):null]})]}),h.jsx('p',{className:'mi-library-footnote',children:'收录更新：2026-11-09 · 模板不会自动发起生成。模型能力与效果取决于实际连接的渠道；当前模板尚未用本机账号生成验收。'}),h.jsx($r,{open:!!selected,onCancel:()=>setSelected(null),title:selected?.title,width:920,footer:null,destroyOnHidden:true,centered:true,children:selected?h.jsx(MITemplateDetail,{item:selected,onClose:()=>setSelected(null)},selected.id):null})]});
}
function MITemplateDetail({item,onClose}){
 const nav=B0(),{message}=po.useApp(),initial=d.useMemo(()=>MIReadTemplateDraft(item),[item.id]),[params,setParams]=d.useState(initial.params),[prompt,setPrompt]=d.useState(initial.prompt),[busy,setBusy]=d.useState(false),[draftStatus,setDraftStatus]=d.useState('');
 d.useEffect(()=>{try{localStorage.setItem('muse-infinite:template-draft:'+item.id,JSON.stringify({base:item.prompt,params,prompt}));setDraftStatus('本机草稿已保存 · 关闭后可继续编辑')}catch{setDraftStatus('草稿未能保存，请先复制提示词以免丢失')}},[params,prompt,item.id]);
 const update=(key,value)=>{const next=MIUpdateTemplate(item,params,prompt,key,value);setParams(next.params);setPrompt(next.prompt)};
 const applyVariables=()=>{if(prompt!==MIExpand(item.prompt,params)&&!window.confirm('重新应用变量会替换当前手写提示词，是否继续？'))return;setPrompt(MIExpand(item.prompt,params))};
 const reset=()=>{if(!window.confirm('恢复此模板的默认变量和提示词？当前修改会被替换。'))return;setParams(item.defaults||{});setPrompt(MIExpand(item.prompt,item.defaults))};
 const apply=()=>{try{const existing=localStorage.getItem('muse-infinite:draft:'+item.mode);if(existing?.trim()&&existing!==prompt&&!window.confirm('此操作会替换当前'+(item.mode==='video'?'视频':'图片')+'创作页的提示词草稿。确认替换？'))return;localStorage.setItem('muse-infinite:draft:'+item.mode,prompt);onClose();nav('/'+(item.mode==='video'?'video':'image'));message.success('已填入提示词，请检查模型与参数后生成')}catch(e){message.error('无法保存草稿：'+e.message)}};
 const create=async()=>{setBusy(true);try{
  const id=Ln(),now=new Date().toISOString();const stages=item.stages||[{title:item.title,mode:item.mode,prompt,defaults:params}];
  const nodes=[{id:id+'-brief',type:'text',title:'创作说明 · '+item.title,position:{x:40,y:40},width:320,height:420,metadata:{content:item.summary+'\n\n使用步骤：\n'+(item.steps||item.checklist||[]).map((x,i)=>(i+1)+'. '+x).join('\n')+'\n\n'+item.notes+'\n\n来源：\n'+item.sources.map(s=>s.title+'\n'+s.url).join('\n'),status:'idle',fontSize:14}}],connections=[];
  for(let i=0;i<stages.length;i++){
   const stage=stages[i],x=420+(item.layout==='commerce'?i%3:i)*400,y=item.layout==='commerce'?40+Math.floor(i/3)*780:40,txt=id+'-prompt-'+i,cfg=id+'-config-'+i,content=i===0?prompt:MIExpand(stage.prompt,{...stage.defaults,...params});
   nodes.push({id:txt,type:'text',title:String(i+1).padStart(2,'0')+' · '+stage.title,position:{x,y},width:340,height:320,metadata:{content,status:'idle',fontSize:14}});
   nodes.push({id:cfg,type:'config',title:stage.mode==='video'?'视频生成':'图片生成',position:{x,y:y+390},width:340,height:240,metadata:{content:'',prompt:'',status:'idle',generationMode:stage.mode}});
   connections.push({id:Ln(),fromNodeId:txt,toNodeId:cfg});
  }
  for(const [i,board] of (item.boards||[]).entries())nodes.push({id:id+'-board-'+i,type:'text',title:board.title,position:{x:40,y:510+i*400},width:320,height:360,metadata:{content:MIExpand(board.content,params),status:'idle',fontSize:14}});
  if(item.image){const media=await mo(item.image);nodes.push({id:id+'-reference',type:'image',title:item.artist,position:{x:40,y:510},width:320,height:260,metadata:{...Ra(media),status:'success'}});connections.push({id:Ln(),fromNodeId:id+'-reference',toNodeId:id+'-config-0'})}
  const project=_i.getState().importProject({title:item.title,nodes,connections,createdAt:now,backgroundMode:'lines',viewport:{x:20,y:90,k:Math.min(0.85,1050/(820+400*(item.layout==='commerce'?2:stages.length-1)))}});onClose();nav('/canvas/'+project);message.success('已创建画布；请逐阶段确认并执行生成');
 }catch(e){message.error('创建画布失败：'+e.message)}finally{setBusy(false)}};
 const save=async()=>{setBusy(true);try{if(item.image){const media=await mo(item.image);Hi.getState().addAsset({kind:'image',title:item.title,coverUrl:media.url,tags:item.tags,source:item.artist,data:{dataUrl:media.url,storageKey:media.storageKey,width:media.width,height:media.height,bytes:media.bytes,mimeType:media.mimeType},metadata:{source:'Muse Infinite 模板库',license:item.license,sourceUrl:item.sources[0].url}})}else Hi.getState().addAsset({kind:'text',title:item.title,coverUrl:'',tags:item.tags,source:'Muse Infinite 模板库',data:{content:prompt},metadata:{sourceUrl:item.sources[0].url}});message.success('已加入素材库')}catch(e){message.error(e.message)}finally{setBusy(false)}};
 return h.jsxs('div',{className:'mi-template-detail',children:[h.jsxs('div',{className:'mi-detail-intro',children:[item.image?h.jsx('img',{src:item.image,alt:item.artist}):null,h.jsx('p',{children:item.summary}),item.artist?h.jsx('p',{className:'mi-caption',children:item.artist+' · '+item.license}):null,item.steps?h.jsx('ol',{children:item.steps.map(x=>h.jsx('li',{children:x},x))}):null]}),h.jsx('div',{className:'mi-template-variables',children:Object.entries(params).map(([key,value])=>h.jsxs('label',{children:[key,h.jsx(er,{value,onChange:e=>update(key,e.target.value)})]},key))}),h.jsxs('div',{className:'mi-template-draftbar',children:[h.jsx('span',{role:'status',children:draftStatus}),h.jsx('button',{onClick:applyVariables,disabled:busy,children:'应用变量到提示词'}),h.jsx('button',{onClick:reset,disabled:busy,children:'恢复模板默认值'})]}),h.jsxs('label',{className:'mi-prompt-editor',children:['可编辑提示词',h.jsx(er.TextArea,{value:prompt,onChange:e=>setPrompt(e.target.value),autoSize:{minRows:5,maxRows:9}})]}),h.jsxs('div',{className:'mi-template-actions',children:[h.jsx(Je,{type:'primary',disabled:busy||!prompt.trim(),onClick:item.kind==='workflow'||item.kind==='reference'?create:apply,loading:busy,children:item.kind==='workflow'||item.kind==='reference'?'创建画布':'填入'+(item.mode==='video'?'视频':'图片')+'创作'}),item.kind==='workflow'||item.kind==='reference'?null:h.jsx(Je,{onClick:create,disabled:busy||!prompt.trim(),children:'创建生成画布'}),h.jsx(Je,{onClick:save,disabled:busy||(!item.image&&!prompt.trim()),children:item.image?'加入素材库':'存为文本素材'}),h.jsx(Je,{onClick:async()=>{const ok=await cqe(prompt);ok?message.success('已复制'):message.error('复制失败，请手动选择文本复制')},children:'复制提示词'})]}),h.jsxs('details',{className:'mi-template-checks mi-secondary-options',children:[h.jsx('summary',{children:'生成前检查清单'}),h.jsx('ul',{children:(item.checklist||[]).map(x=>h.jsx('li',{children:x},x))})]}),h.jsxs('details',{className:'mi-template-sources mi-secondary-options',children:[h.jsx('summary',{children:'来源、授权与使用说明'}),...item.sources.map(s=>h.jsx('a',{href:s.url,target:'_blank',rel:'noopener noreferrer',children:s.title+' ↗'},s.url)),h.jsx('p',{children:item.notes})]})]});
}
function MIExpand(text,params={}){return text.replace(/\{\{([^}]+)\}\}/g,(_,key)=>params[key]??key)}

function MIReadFavorites(){try{const value=JSON.parse(localStorage.getItem('muse-infinite:favorites')||'[]');return Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'))]:[]}catch{return []}}
function MIValidTemplates(value){
 if(!value||!Array.isArray(value.items))return false;
 const seen=new Set();
 const textList=x=>Array.isArray(x)&&x.every(v=>typeof v==='string');
 const safeURL=url=>{try{return ['https:','http:'].includes(new URL(url).protocol)}catch{return false}};
 return value.items.every(item=>{
  if(!item||typeof item.id!=='string'||seen.has(item.id))return false;seen.add(item.id);
  return ['workflow','prompt','reference','case'].includes(item.kind)&&['image','video'].includes(item.mode)&&
   ['title','summary','category','prompt','notes'].every(key=>typeof item[key]==='string')&&textList(item.tags)&&
   (item.steps===undefined||textList(item.steps))&&(item.kind!=='workflow'||textList(item.steps))&&
   (item.checklist===undefined||textList(item.checklist))&&
   (item.defaults===undefined||item.defaults!==null&&typeof item.defaults==='object'&&!Array.isArray(item.defaults))&&
   (item.image===undefined||typeof item.image==='string'&&item.image.startsWith('/library/images/')&&!item.image.includes('..'))&&
   Array.isArray(item.sources)&&item.sources.length>0&&item.sources.every(source=>source&&typeof source.title==='string'&&safeURL(source.url))&&
   (item.stages===undefined||Array.isArray(item.stages)&&item.stages.length>0&&item.stages.every(stage=>stage&&typeof stage.title==='string'&&typeof stage.prompt==='string'&&['image','video'].includes(stage.mode)));
 });
}

function MIMatchesTemplate(item,query){
 const text=[item.title,item.summary,item.prompt,item.category,...item.tags,item.mode==='video'?'视频 video':'图片 image'].join(' ').normalize('NFKC').toLowerCase();
 return String(query).normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean).every(word=>text.includes(word));
}
function MIReadTemplateDraft(item){
 const fallback={params:{...item.defaults},prompt:MIExpand(item.prompt,item.defaults)};
 try{
  const value=JSON.parse(localStorage.getItem('muse-infinite:template-draft:'+item.id));
  if(!value||value.base!==item.prompt||typeof value.prompt!=='string'||!value.params||typeof value.params!=='object'||Array.isArray(value.params))return fallback;
  const params={...fallback.params};
  for(const key of Object.keys(params)){if(typeof value.params[key]!=='string'&&typeof value.params[key]!=='number')return fallback;params[key]=value.params[key]}
  return {params,prompt:value.prompt};
 }catch{return fallback}
}
function MIUpdateTemplate(item,params,prompt,key,value){
 const next={...params,[key]:value};
 return {params:next,prompt:prompt===MIExpand(item.prompt,params)?MIExpand(item.prompt,next):prompt};
}
