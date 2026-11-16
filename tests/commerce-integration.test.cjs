const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),{spawn,execFileSync}=require('node:child_process');
const runtime=process.env.MUSE_TEST_RUNTIME;
test('commerce end-to-end: upload, plan edits, one submission per shot, export and authenticated media', {skip:!runtime,timeout:120000},async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'muse-commerce-e2e-'));let worker,provider;try{
  const ff=path.join(runtime,'tools/ffmpeg'),video=path.join(root,'fixture.mp4'),image=path.join(root,'fixture.png');
  execFileSync(ff,['-v','error','-f','lavfi','-i','color=c=steelblue:s=240x426:d=6','-c:v','libx264','-pix_fmt','yuv420p',video]);
  execFileSync(ff,['-v','error','-i',video,'-frames:v','1',image]);let submissions=0;let providerPort;let finishFirst=false;
  provider=http.createServer(async(req,res)=>{for await(const b of req){}res.setHeader('Content-Type','application/json');if(req.url==='/health')return res.end('{}');if(req.url==='/v1/videos'&&req.method==='POST'){submissions++;return res.end(JSON.stringify({id:'task_'+submissions}))}if(req.url==='/api/records')return res.end(JSON.stringify({records:[{task:'task_1',kind:'video',status:'succeeded',file:'fixture.mp4'}]}));if(req.url==='/v1/videos/task_1'){if(!finishFirst)return res.end(JSON.stringify({status:'processing'}));res.statusCode=404;return res.end('{}')}if(req.url.startsWith('/v1/videos/'))return res.end(JSON.stringify({status:'completed',url:`http://127.0.0.1:${providerPort}/v1/media/fixture.mp4`}));if(req.url==='/v1/media/fixture.mp4'){res.setHeader('Content-Type','video/mp4');return res.end(fs.readFileSync(video))}res.statusCode=404;res.end('{}')});await new Promise(r=>provider.listen(0,'127.0.0.1',r));providerPort=provider.address().port;
  const reservation=http.createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r));
  fs.writeFileSync(path.join(root,'install.json'),JSON.stringify({poolKey:'test',ports:{protocol:providerPort}}));
  worker=spawn(process.execPath,[path.resolve(__dirname,'../commerce/server.cjs')],{env:{...process.env,MUSE_RUNTIME:runtime,MUSE_DATA_DIRECTORY:root,MUSE_COMMERCE_PORT:String(port)},stdio:['ignore','ignore','pipe']});let errors='';worker.stderr.on('data',b=>errors+=b);
  const base=`http://127.0.0.1:${port}`;let key;
  for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,100));try{key=fs.readFileSync(path.join(root,'commerce/access-key'),'utf8');if((await fetch(base+'/health',{headers:{Authorization:'Bearer '+key}})).ok)break}catch{}}
  const headers={Authorization:'Bearer '+key,'Content-Type':'application/json'};
  async function api(url,method='GET',body){const r=await fetch(base+url,{method,headers,body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json()}}
  assert.equal((await fetch(base+'/api/jobs')).status,401);
  assert.equal((await api('/api/jobs','POST',{image:'data:image/png;base64,bm90IGFuIGltYWdl'})).status,400);
  const created=await api('/api/jobs','POST',{image:'data:image/png;base64,'+fs.readFileSync(image).toString('base64'),name:'流程验收'});assert.equal(created.status,201,JSON.stringify(created));const j=created.data;
  j.plan.shots[0].caption='已编辑字幕';assert.equal((await api('/api/jobs/'+j.id,'PUT',j.plan)).status,200);
  function delayedMutation(method,value){let finish;const text=JSON.stringify(value);const response=new Promise((resolve,reject)=>{const req=http.request(base+'/api/jobs/'+j.id+(method==='POST'?'/start':''),{method,headers},res=>{res.resume();res.on('end',()=>resolve(res.statusCode))});req.on('error',reject);req.write(text.slice(0,1));finish=()=>req.end(text.slice(1))});return {finish,response}}
  const slowStart=delayedMutation('POST',j.plan),lateEdit=delayedMutation('PUT',{...j.plan,shots:j.plan.shots.map(s=>({...s,caption:'过期编辑'}))});
  await new Promise(r=>setTimeout(r,50));
  assert.equal((await api('/api/jobs/'+j.id+'/start','POST',j.plan)).status,200);
  slowStart.finish();lateEdit.finish();assert.equal(await slowStart.response,409);assert.equal(await lateEdit.response,409);
  assert.equal((await api('/api/jobs/'+j.id+'/start','POST',j.plan)).status,409);
  for(let i=0;i<50&&submissions===0;i++)await new Promise(r=>setTimeout(r,100));
  assert.equal(submissions,1);assert.equal((await api('/api/jobs/'+j.id+'/pause','POST',{})).status,200);
  await new Promise(r=>setTimeout(r,4500));assert.equal(submissions,1);finishFirst=true;
  async function restart(){worker.kill('SIGTERM');await new Promise(r=>worker.once('exit',r));worker=spawn(process.execPath,[path.resolve(__dirname,'../commerce/server.cjs')],{env:{...process.env,MUSE_RUNTIME:runtime,MUSE_DATA_DIRECTORY:root,MUSE_COMMERCE_PORT:String(port)},stdio:['ignore','ignore','pipe']});worker.stderr.on('data',b=>errors+=b);for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,50));try{if((await api('/health')).status===200)return}catch{}}throw Error('restart failed')}
  await restart();assert.equal((await api('/api/jobs')).data[0].status,'paused');
  assert.equal((await api('/api/jobs/'+j.id+'/resume','POST',{})).status,200);
  let result;for(let i=0;i<200;i++){await new Promise(r=>setTimeout(r,300));result=(await api('/api/jobs')).data[0];if(['completed','failed'].includes(result.status))break}
  assert.equal(result.status,'completed',JSON.stringify(result)+' '+errors);assert.equal(submissions,3);assert.equal(result.plan.shots[0].caption,'已编辑字幕');
  const r=await fetch(base+result.outputURL,{headers:{...headers,Range:'bytes=0-99'}});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,100);
  assert.equal((await fetch(base+'/api/jobs',{method:'POST',headers:{...headers,Origin:'http://evil.example'},body:'{}'})).status,403);
  const durable=JSON.parse(fs.readFileSync(path.join(root,'commerce',j.id,'job.json')));assert.equal(durable.progress,100);
  const suffix=await fetch(base+result.outputURL,{headers:{...headers,Range:'bytes=-50'}});assert.equal(suffix.status,206);assert.equal((await suffix.arrayBuffer()).byteLength,50);
  assert.equal((await fetch(base+result.outputURL,{method:'HEAD',headers})).status,200);
  // Export retry must work offline and must not regenerate existing clips.
  durable.status='failed';durable.stage='测试本地合成中断';fs.writeFileSync(path.join(root,'commerce',j.id,'job.json'),JSON.stringify(durable));
  await new Promise(r=>provider.close(r));provider=null;await restart();
  assert.equal((await api('/api/jobs/'+j.id+'/resume','POST',{})).status,200);
  for(let i=0;i<200;i++){await new Promise(r=>setTimeout(r,100));result=(await api('/api/jobs')).data[0];if(['completed','failed'].includes(result.status))break}
  assert.equal(result.status,'completed',JSON.stringify(result));assert.equal(submissions,3);
  for(const [ratio,music,width,height] of [['1:1','bright',1080,1080],['16:9','none',1920,1080]]){
   const file=path.join(root,'commerce',j.id,'job.json');const variant=JSON.parse(fs.readFileSync(file));variant.status='failed';variant.plan.ratio=ratio;variant.plan.music=music;fs.writeFileSync(file,JSON.stringify(variant));await restart();
   assert.equal((await api('/api/jobs/'+j.id+'/resume','POST',{})).status,200);
   for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));result=(await api('/api/jobs')).data[0];if(['completed','failed'].includes(result.status))break}
   assert.equal(result.status,'completed',JSON.stringify(result));
   const info=JSON.parse(execFileSync(path.join(runtime,'tools/ffprobe'),['-v','error','-show_entries','stream=width,height:format=duration','-of','json',path.join(root,'commerce',j.id,'output.mp4')],{encoding:'utf8'}));assert.equal(info.streams[0].width,width);assert.equal(info.streams[0].height,height);assert.equal(Number(info.format.duration),18);
  }


 }finally{if(worker){worker.kill('SIGTERM');await new Promise(r=>worker.once('exit',r))}if(provider)await new Promise(r=>provider.close(r));fs.rmSync(root,{recursive:true,force:true})}
});
