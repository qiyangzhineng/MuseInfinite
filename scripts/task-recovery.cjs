const fs=require('fs'),acorn=require('acorn');
const file=__dirname+'/../web/assets/index-CA3nBMhf.js';let source=fs.readFileSync(file,'utf8');
// The protocol service keeps media/records across restarts, but its task map is in memory.
const helper=`async function MIRecoverImageTask(config,id){
 const base=new URL(config.baseUrl);
 if(!['localhost','127.0.0.1','[::1]'].includes(base.hostname))return null;
 const response=await rr.get(base.origin+'/api/records',{timeout:10000});
 const record=response.data?.records?.find(item=>item.task===id&&item.kind==='image');
 if(!record)return null;
 if(record.status==='failed')throw new Error(record.error||'图片生成失败');
 if(record.status!=='succeeded'||typeof record.file!=='string'||!record.file||/[\\\\/]/.test(record.file))return null;
 return {status:'completed',data:[{url:base.origin+'/v1/media/'+encodeURIComponent(record.file)}]};
}`;
const needle='catch(MIL_o){if(lV(MIL_o))return null;throw new Error(Kd(MIL_o,hr("requestFailed")))}}async function $g';
if(!source.includes(needle))throw Error('Task recovery handler changed');
source=source.replace(needle,'catch(MIL_o){if(MIL_o.response?.status===404){const restored=await MIRecoverImageTask(MIL_r,MIL_t);if(restored)return uV(restored)}if(lV(MIL_o))return null;throw new Error(Kd(MIL_o,hr("requestFailed")))}}async function $g');
source+='\n'+helper+'\n';acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(file,source);
