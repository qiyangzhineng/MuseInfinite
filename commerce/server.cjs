const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os'),{spawn}=require('node:child_process');
const {pipeline}=require('node:stream/promises');
const {Readable,Transform}=require('node:stream');
const {plan,validatePlan,subtitles,soundtrack,renderArgs,atomic,clean,mediaRange}=require('./core.cjs');
const runtime=process.env.MUSE_RUNTIME,root=process.env.MUSE_DATA_DIRECTORY,port=Number(process.env.MUSE_COMMERCE_PORT||18612);
if(!runtime||!root)throw Error('Missing runtime/data directory');
const dir=path.join(root,'commerce');fs.mkdirSync(dir,{recursive:true,mode:0o700});
const keyFile=path.join(dir,'access-key');if(!fs.existsSync(keyFile))fs.writeFileSync(keyFile,crypto.randomBytes(32).toString('hex'),{mode:0o600});const key=fs.readFileSync(keyFile,'utf8').trim();
const ff=path.join(runtime,'tools','ffmpeg'),probe=path.join(runtime,'tools','ffprobe');
const jobs=new Map();let active=null,stopping=false;const children=new Map();
function save(j){j.updated=new Date().toISOString();atomic(path.join(dir,j.id,'job.json'),j)}
for(const f of fs.readdirSync(dir)){if(!/^[a-f0-9-]{36}$/.test(f))continue;try{const j=JSON.parse(fs.readFileSync(path.join(dir,f,'job.json')));if(['running','queued'].includes(j.status)){const uncertain=j.plan.shots.some(s=>s.status==='submitting'&&!s.taskId);j.status=uncertain?'paused':'queued';j.error=uncertain?'上次提交时服务中断，无法确定是否已扣费。请先在账号任务中核对，再选择重新提交。':''}jobs.set(j.id,j)}catch{}}
function config(){return JSON.parse(fs.readFileSync(path.join(root,'install.json')))}
function protocol(){const c=config();return {base:'http://127.0.0.1:'+(c.ports?.protocol||18611),headers:{Authorization:'Bearer '+c.poolKey}}}
async function request(url,options={}){const r=await fetch(url,{redirect:'error',...options,signal:AbortSignal.timeout(options.timeout||30000)});if(!r.ok){let text=await r.text();throw Object.assign(Error(`服务返回 ${r.status}：${text.slice(0,500)}`),{status:r.status})}return r}
async function api(p,options={}){const c=protocol();return (await request(c.base+p,{...options,headers:{...c.headers,...options.headers}})).json()}
function processFile(exe,args,job,cwd){return new Promise((resolve,reject)=>{
 const p=spawn(exe,args,{cwd,stdio:['ignore','pipe','pipe']});let out='',err='',timedOut=false;
 if(job)children.set(job.id,p);
 const timer=setTimeout(()=>{timedOut=true;p.kill('SIGKILL')},job?10*60*1000:45000);
 p.stdout.on('data',b=>out=(out+b).slice(-1024*1024));p.stderr.on('data',b=>err=(err+b).slice(-6000));
 p.on('error',e=>{clearTimeout(timer);if(job)children.delete(job.id);reject(e)});
 p.on('close',code=>{clearTimeout(timer);if(job)children.delete(job.id);code===0?resolve(out):reject(Error(timedOut?'本地处理超时，已保存进度，请重试':err.slice(-1200)||'本地处理被中断'))});
})}
async function mediaInfo(file){return JSON.parse(await processFile(probe,['-v','error','-show_entries','format=duration:stream=codec_type,width,height','-of','json',file]))}
function check(j){if(stopping||j.status==='paused')throw Object.assign(Error('已暂停，保留当前进度'),{paused:true})}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function errorText(e){if(/ENOSPC|No space left/.test(e.message))return '磁盘空间不足。请释放空间后继续，已完成片段会保留。';if(e.status===401||e.status===403)return 'Muse 账号或连接授权已失效，请到账号管理检查后继续。';if(e.status===429)return 'Muse 当前请求受限，请稍后继续，并检查账号额度。';if(/NetworkUnavailable|fetch failed|ECONNREFUSED|timeout/i.test(e.message))return '生成连接暂时不可用。已保存进度，请确认 Muse 账号及系统代理后继续。';return clean(e.message,500)}
async function recoverTask(id){const data=await api('/api/records');const r=data.records?.find(r=>r.task===id);if(!r)return null;if(r.status==='failed')return{status:'failed',error:r.error};if(r.status==='succeeded'&&r.file&&!/[\\/]/.test(r.file))return{status:'completed',url:protocol().base+'/v1/media/'+encodeURIComponent(r.file)};return null}
async function downloadVideo(j,s,index){const c=protocol();let url=s.resultURL;
 // Media comes only from the same local protocol service. Do not forward credentials elsewhere.
 if(url){const u=new URL(url,c.base);if(u.origin!==c.base||!u.pathname.startsWith('/v1/media/'))url=null;else url=u.href}
 const response=await request(url||c.base+'/v1/videos/'+encodeURIComponent(s.taskId)+'/content',{headers:c.headers,timeout:120000});
 const target=path.join(dir,j.id,`shot-${index+1}.mp4`);let total=0;
 try{
  await pipeline(Readable.fromWeb(response.body),new Transform({transform(chunk,encoding,done){total+=chunk.length;if(total>150*1024*1024)return done(Error('生成片段超过 150 MB，无法保存'));try{check(j);done(null,chunk)}catch(e){done(e)}}}),fs.createWriteStream(target+'.tmp',{mode:0o600}));
  check(j);let info;
  try{info=await mediaInfo(target+'.tmp')}catch{ s.status='failed';save(j);throw Error('生成片段无法解码，请重试该镜头') }
  const duration=Number(info.format?.duration);if(!info.streams?.some(s=>s.codec_type==='video')||!Number.isFinite(duration)||duration<5.8){s.status='failed';save(j);throw Error('生成片段不足 6 秒或无法解码，请重试该镜头')}
  check(j);fs.renameSync(target+'.tmp',target);s.status='completed';s.duration=duration;save(j);
 }finally{fs.rmSync(target+'.tmp',{force:true})}
}
async function run(j){const folder=path.join(dir,j.id);j.status='running';j.stage='正在连接 Muse 生成服务';j.error='';save(j);
 try{
  // Readiness check before any chargeable submission.
  if(j.plan.shots.some((s,i)=>s.status!=='completed'||!fs.existsSync(path.join(folder,`shot-${i+1}.mp4`))))await api('/health');
  for(let i=0;i<3;i++){
   check(j);const s=j.plan.shots[i];if(s.status==='completed'&&fs.existsSync(path.join(folder,`shot-${i+1}.mp4`)))continue;j.stage=`正在生成镜头 ${i+1} / 3 · ${s.title}`;j.progress=Math.max(j.progress||0,8+i*23);save(j);
   if(s.status==='completed'&&fs.existsSync(path.join(folder,`shot-${i+1}.mp4`)))continue;
   if(!s.taskId){
    if(s.status==='submitting')throw Error('该镜头上次提交结果未知，请核对账号任务后再重新提交');
    const data=new FormData();for(const[k,v]of Object.entries({model:'muse-video',prompt:s.prompt,seconds:'6',size:j.plan.ratio==='9:16'?'720x1280':j.plan.ratio==='16:9'?'1280x720':'720x720',ratio:j.plan.ratio,resolution_name:'720p',generate_audio:'false',watermark:'false',mode:'frames'}))data.append(k,v);
    const photo=fs.readFileSync(path.join(folder,'reference.png'));for(const k of ['first_frame','images'])data.append(k,new Blob([photo],{type:'image/png'}),'product.png');
    s.status='submitting';save(j);
    const task=await api('/v1/videos',{method:'POST',body:data,timeout:120000});s.taskId=task.id||task.task_id;if(!s.taskId)throw Error('服务没有返回任务编号，请核对账号任务后重试');s.status='processing';save(j);
   }
   if(!s.resultURL){
    const started=Date.now();
    while(true){check(j);let result;
     try{result=await api('/v1/videos/'+encodeURIComponent(s.taskId))}catch(e){if(e.status!==404)throw e;result=await recoverTask(s.taskId);if(!result)throw Error('服务重启后暂未找到该任务。已保留编号，请稍后继续，避免重复扣费。')}
     if(['completed','succeeded'].includes(result.status)){s.resultURL=result.url||result.result?.url||null;s.status='downloading';save(j);break}
     if(['failed','cancelled'].includes(result.status)){s.status='failed';save(j);throw Error(result.error||'该镜头生成失败')}
     if(Date.now()-started>20*60*1000)throw Error('该镜头仍未完成，已保留任务编号。稍后点继续即可查询，不会重新提交。');
     await delay(4000);
    }
   }
   check(j);await downloadVideo(j,s,i);
  }
  check(j);j.stage='正在添加字幕与配乐';j.progress=82;save(j);fs.writeFileSync(path.join(folder,'captions.ass'),subtitles(j.plan));soundtrack(path.join(folder,'music.wav'),j.plan.music);
  check(j);j.stage='正在剪辑并导出完整成片';j.progress=88;save(j);await processFile(ff,renderArgs(folder,j.plan),j,folder);check(j);
  const tmp=path.join(folder,'output.tmp.mp4'),info=await mediaInfo(tmp);if(!Number.isFinite(Number(info.format?.duration))||Math.abs(Number(info.format.duration)-18)>.2)throw Error('导出时长校验失败');await processFile(ff,['-v','error','-i',tmp,'-f','null','-'],j,folder);check(j);
  fs.renameSync(tmp,path.join(folder,'output.mp4'));
  await processFile(ff,['-v','error','-ss','1.5','-i',path.join(folder,'output.mp4'),'-frames:v','1','-y',path.join(folder,'poster.jpg')],j,folder);
  check(j);j.status='completed';j.stage='成片已完成';j.progress=100;j.error='';save(j);
 }catch(e){if(j.status!=='paused')j.status=e.paused?'queued':'failed';j.error=(e.paused||j.status==='paused')?'':errorText(e);save(j)}
}
async function pump(){if(active||stopping)return;const j=[...jobs.values()].find(j=>j.status==='queued');if(!j)return;active=j.id;await run(j);active=null;setImmediate(pump)}
function safeJob(j){return {...j,settling:j.status==='paused'&&active===j.id,referenceURL:`/api/jobs/${j.id}/reference`,outputURL:j.status==='completed'?`/api/jobs/${j.id}/output`:null,posterURL:j.status==='completed'?`/api/jobs/${j.id}/poster`:null}}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
async function body(req){let parts=[],length=0;for await(const b of req){length+=b.length;if(length>18*1024*1024)throw Error('上传图片不能超过 12 MB');parts.push(b)}return JSON.parse(Buffer.concat(parts).toString()||'{}')}
function authorized(req){const candidate=(req.headers.authorization||'').replace(/^Bearer /,'')||(/(?:^|; )muse_commerce=([^;]+)/.exec(req.headers.cookie||'')||[])[1]||'';return Buffer.byteLength(candidate)===Buffer.byteLength(key)&&crypto.timingSafeEqual(Buffer.from(candidate),Buffer.from(key))}
function serveFile(req,res,file,type,download){
 if(!fs.existsSync(file))return json(res,404,{error:'文件尚未就绪'});
 const size=fs.statSync(file).size,range=mediaRange(req.headers.range,size);
 if(!range){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end()}
 const {start,end,status}=range,headers={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':Math.max(0,end-start+1)};
 if(download)headers['Content-Disposition']="attachment; filename*=UTF-8''"+encodeURIComponent(download);
 if(status===206)headers['Content-Range']=`bytes ${start}-${end}/${size}`;
 res.writeHead(status,headers);if(req.method==='HEAD'||size===0)return res.end();
 const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1:'+port),p=url.pathname;
 res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');
 if(req.headers.origin&&req.headers.origin!==`http://127.0.0.1:${port}`)return json(res,403,{error:'来源不匹配'});
 if(p==='/'&&req.method==='GET')return serveFile(req,res,path.join(__dirname,'index.html'),'text/html; charset=utf-8');
 if(p==='/drafts.js'&&req.method==='GET')return serveFile(req,res,path.join(__dirname,'drafts.js'),'text/javascript; charset=utf-8');
 if(p==='/app.js'&&req.method==='GET')return serveFile(req,res,path.join(__dirname,'app.js'),'text/javascript; charset=utf-8');
 if(p==='/style.css'&&req.method==='GET')return serveFile(req,res,path.join(__dirname,'style.css'),'text/css; charset=utf-8');
 if(!authorized(req))return json(res,401,{error:'请从 Muse Infinite 桌面端打开电商成片'});
 if(p==='/auth'&&req.method==='POST'){res.setHeader('Set-Cookie',`muse_commerce=${key}; HttpOnly; SameSite=Strict; Path=/`);return json(res,200,{ok:true})}
 if(p==='/health')return json(res,200,{service:'MuseInfiniteCommerce',version:1});
 if(p==='/api/jobs'&&req.method==='GET')return json(res,200,[...jobs.values()].sort((a,b)=>b.created.localeCompare(a.created)).map(safeJob));
 if(p==='/api/jobs'&&req.method==='POST'){
  const b=await body(req);if(typeof b.image!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(b.image))throw Error('请选择 PNG、JPEG 或 WebP 商品图');
  const bytes=Buffer.from(b.image.split(',')[1],'base64');if(bytes.length>12*1024*1024||!bytes.length)throw Error('商品图需要小于 12 MB');
  const id=crypto.randomUUID(),folder=path.join(dir,id);fs.mkdirSync(folder,{mode:0o700});
  try{fs.writeFileSync(path.join(folder,'upload'),bytes);const info=await mediaInfo(path.join(folder,'upload'));const stream=info.streams.find(s=>s.codec_type==='video');if(!stream||!Number.isFinite(stream.width*stream.height)||stream.width<=0||stream.height<=0||stream.width*stream.height>40e6)throw Error('图片无法读取或超过 4000 万像素');
   await processFile(ff,['-v','error','-i',path.join(folder,'upload'),'-frames:v','1','-vf','scale=1600:1600:force_original_aspect_ratio=decrease','-y',path.join(folder,'reference.png')]);fs.unlinkSync(path.join(folder,'upload'));
   const j={id,created:new Date().toISOString(),status:'draft',stage:'分镜已准备好',progress:0,plan:plan(b),error:''};save(j);jobs.set(id,j);return json(res,201,safeJob(j));
  }catch(e){fs.rmSync(folder,{recursive:true,force:true});throw e}
 }
 const m=/^\/api\/jobs\/([a-f0-9-]{36})(?:\/(reference|output|poster|start|pause|resume))?$/.exec(p);
 if(m){const j=jobs.get(m[1]);if(!j)return json(res,404,{error:'任务不存在'});const action=m[2],folder=path.join(dir,j.id);
  if(['GET','HEAD'].includes(req.method)&&['reference','output','poster'].includes(action))return serveFile(req,res,path.join(folder,{reference:'reference.png',output:'output.mp4',poster:'poster.jpg'}[action]),{reference:'image/png',output:'video/mp4',poster:'image/jpeg'}[action],url.searchParams.has('download')?`${j.plan.name.replace(/[\\/:*?"<>|]/g,'')}-电商成片.mp4`:null);
  if(req.method==='PUT'&&!action){const b=await body(req);if(j.status!=='draft')return json(res,409,{error:'任务已开始，分镜不可再修改'});j.plan=validatePlan(b);save(j);return json(res,200,safeJob(j))}
  if(req.method==='POST'){
   if(action==='pause'&&['queued','running'].includes(j.status)){j.status='paused';j.stage='已暂停';children.get(j.id)?.kill('SIGTERM');save(j);return json(res,200,safeJob(j))}
   if(action==='start'&&j.status==='draft'){const b=await body(req);if(j.status!=='draft')return json(res,409,{error:'任务已开始，请勿重复提交'});j.plan=validatePlan(b);j.status='queued';j.stage='等待开始制作';save(j);setImmediate(pump);return json(res,200,safeJob(j))}
   if(action==='resume'&&['paused','failed'].includes(j.status)&&active!==j.id){const b=await body(req);if(!['paused','failed'].includes(j.status)||active===j.id)return json(res,409,{error:'任务正在切换状态，请稍后继续'});for(const s of j.plan.shots){if(s.status==='submitting'&&!s.taskId&&!b.confirmResubmit)return json(res,409,{error:'提交结果未知，请先核对账号任务，确认后重新提交。',confirmResubmit:true});if(s.status==='failed'||(s.status==='submitting'&&!s.taskId&&b.confirmResubmit)){s.status='pending';delete s.taskId;delete s.resultURL}}j.status='queued';j.stage='等待继续制作';save(j);setImmediate(pump);return json(res,200,safeJob(j))}
   return json(res,409,{error:'任务状态已变化，请刷新后重试'});
  }
 }
 json(res,404,{error:'未找到此功能'});
 }catch(e){json(res,400,{error:errorText(e)})}});
server.listen(port,'127.0.0.1',()=>{console.log('Muse Infinite commerce ready');pump()});
process.on('SIGTERM',()=>{stopping=true;for(const child of children.values())child.kill('SIGTERM');server.close();setTimeout(()=>process.exit(0),1500).unref()});
