// Workspace reliability helpers. Never persist binary image data in localStorage.
function MIReferenceSnapshot(references){
 return references.filter(x=>x&&typeof x.id==='string'&&(typeof x.storageKey==='string'&&x.storageKey.startsWith('image:')||/^https?:\/\//.test(x.dataUrl||''))).map(x=>({id:x.id,name:String(x.name||'参考图'),type:String(x.type||'image/*'),storageKey:x.storageKey||undefined,dataUrl:x.storageKey?'':x.dataUrl}));
}
async function MIRestoreReferences(value,resolve){
 if(!Array.isArray(value))throw Error('参考图草稿格式无效');
 const valid=MIReferenceSnapshot(value),results=await Promise.allSettled(valid.map(async ref=>{const dataUrl=await resolve(ref.storageKey,ref.dataUrl);if(!dataUrl)throw Error('图片文件不存在');return {...ref,dataUrl}}));
 return {references:results.filter(x=>x.status==='fulfilled').map(x=>x.value),missing:value.length-results.filter(x=>x.status==='fulfilled').length};
}
async function MIImportReferences(files,limit,convert){
 const input=Array.from(files||[]),images=input.filter(x=>x.type?.startsWith('image/')),selected=images.slice(0,Math.max(0,limit));
 const results=[];let failed=0;
 for(const file of selected){try{const media=await convert(file);results.push({id:Ln(),name:file.name||'参考图',type:media.mimeType,dataUrl:media.url,storageKey:media.storageKey})}catch{failed++}}
 return {references:results,failed,skipped:images.length-selected.length,unsupported:input.length-images.length};
}
function MIImportSummary(result){return [`已加入 ${result.references.length} 张参考图`,result.failed?`${result.failed} 张读取失败`:null,result.skipped?`${result.skipped} 张超出上限，未导入`:null,result.unsupported?`${result.unsupported} 个文件不是图片，已跳过`:null].filter(Boolean).join('；')}
function MIConfirmPrompt(current,next){return !current.trim()||current===next||window.confirm('使用此内容会替换当前提示词，是否继续？')}
function MIUseReferences(kind){
 const key='muse-infinite:references:'+kind,[refs,setRefs]=d.useState([]),[ready,setReady]=d.useState(false),[notice,setNotice]=d.useState('正在恢复参考图…');
 d.useEffect(()=>{let alive=true;(async()=>{try{const raw=localStorage.getItem(key);const result=await MIRestoreReferences(raw?JSON.parse(raw):[],eu);if(alive){setRefs(result.references);setNotice(result.missing?`${result.missing} 张参考图无法恢复，请重新添加。`:'')}}catch{if(alive)setNotice('参考图草稿未能恢复，请重新添加。')}finally{if(alive)setReady(true)}})();return()=>{alive=false}},[key]);
 d.useEffect(()=>{if(!ready)return;try{localStorage.setItem(key,JSON.stringify(MIReferenceSnapshot(refs)))}catch{setNotice('参考图草稿无法保存，请检查本机可用空间。')}},[refs,ready,key]);
 return [refs,setRefs,ready,notice];
}
function MIUsePromptStatus(value,key){
 const [status,setStatus]=d.useState('');d.useEffect(()=>{try{localStorage.setItem(key,value);setStatus('提示词已保存到本机')}catch{setStatus('提示词未能保存，请先复制内容')}},[value,key]);return status;
}
async function MIDeleteRecords(ids,remove){
 const results=await Promise.allSettled(ids.map(id=>remove(id)));
 if(results.some(x=>x.status==='rejected'))throw Error('部分记录未能删除，请刷新列表后重试。');
}
