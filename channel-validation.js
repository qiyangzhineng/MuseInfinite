function MIValidateChannel(channel){
 if(!channel.name?.trim())return '请填写渠道名称，便于在模型列表中识别。';
 try{const url=new URL(channel.baseUrl.trim());if(!['http:','https:'].includes(url.protocol)||!url.hostname||url.username||url.password)throw Error()}catch{return '请输入完整的 http:// 或 https:// 接口地址；账号密钥请填写到 API Key。'}
 return '';
}
if(typeof module!=='undefined')module.exports={MIValidateChannel};
function MIValidateConfiguration(value){
 const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 if(!object(value)||value.app!=='infinite-canvas'||value.version!==1||!object(value.config)||!object(value.webdav)||!object(value.promptSources))return false;
 const c=value.config,channels=c.channels;
 if(!Array.isArray(channels)||!channels.length||!channels.every(ch=>object(ch)&&['id','name','baseUrl','apiKey'].every(k=>typeof ch[k]==='string')&&['openai','gemini'].includes(ch.apiFormat)&&Array.isArray(ch.models)&&ch.models.every(m=>object(m)&&typeof m.name==='string'&&['image','video','text','audio'].includes(m.capability))))return false;
 if(new Set(channels.map(ch=>ch.id)).size!==channels.length||channels.some(ch=>!ch.id))return false;
 if(!['url','directory','username','password'].every(k=>typeof value.webdav[k]==='string'))return false;
 const p=value.promptSources;
 return Array.isArray(p.sources)&&p.sources.every(s=>object(s)&&['id','name','url'].every(k=>typeof s[k]==='string'))&&object(p.schedule)&&Number.isFinite(p.schedule.intervalMinutes);
}
if(typeof module!=='undefined')module.exports.MIValidateConfiguration=MIValidateConfiguration;
