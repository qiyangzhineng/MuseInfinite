const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {plan,validatePlan,subtitles,soundtrack,renderArgs}=require('../commerce/core.cjs');
test('commerce plans cover three different six-second shots without inventing product claims',()=>{
 const p=plan({name:'茶杯',ratio:'9:16',music:'soft'});assert.equal(p.shots.length,3);assert.equal(p.duration,18);assert(new Set(p.shots.map(s=>s.prompt)).size===3);assert(p.shots.every(s=>s.prompt.includes('参考商品图')));assert.equal(plan({ratio:'invalid',music:'invalid'}).ratio,'9:16');assert.throws(()=>validatePlan({shots:[]}));
});
test('captions cannot inject ASS commands and every subtitle interval stays within the export',()=>{
 const p=plan({name:'{\\pos(0,0)}商品'});const ass=subtitles(p);assert(!ass.includes('\\pos'));assert(ass.includes('PlayResY: 1920'));assert(ass.includes('0:00:17.50'));assert.equal((ass.match(/Dialogue:/g)||[]).length,6);
});
test('music is a complete 18 second PCM file and no-music mode is silent',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'muse-audio-'));try{const f=path.join(d,'music.wav');soundtrack(f,'none');const b=fs.readFileSync(f);assert.equal(b.length,44+24000*18*2);assert(b.subarray(44).every(v=>v===0));soundtrack(f,'soft');assert(fs.readFileSync(f).subarray(44).some(v=>v!==0))}finally{fs.rmSync(d,{recursive:true,force:true})}
});
test('rendering uses argv arguments, fixed duration and all three inputs',()=>{
 const args=renderArgs('/tmp/a space',plan({ratio:'16:9'}));assert.equal(args.filter(v=>v==='-i').length,4);assert(args.includes('/tmp/a space/output.tmp.mp4'));assert(args.join(' ').includes('scale=1920:1080'));assert.equal(args.at(-2),'18');
});
test('draft saves serialize rapid edits and retain failed changes for retry',async()=>{
 const {CommerceDraftQueue}=require('../commerce/drafts.js');let release,seen=[];
 const q=new CommerceDraftQueue(async(id,value)=>{seen.push(value.caption);if(seen.length===1)await new Promise(r=>release=r)});
 q.edit('a',{caption:'first'});const saving=q.flush('a');q.edit('a',{caption:'latest'});release();await saving;assert.deepEqual(seen,['first','latest']);assert.equal(q.dirty('a'),false);
 let fail=true;const retry=new CommerceDraftQueue(async()=>{if(fail)throw Error('offline')});retry.edit('x',{caption:'keep'});await assert.rejects(retry.flush('x'));assert.equal(retry.dirty('x'),true);fail=false;await retry.flush('x');assert.equal(retry.dirty('x'),false);
});
test('video byte ranges support seek, suffix and invalid requests safely',()=>{
 const {mediaRange}=require('../commerce/core.cjs');assert.deepEqual(mediaRange('bytes=-50',100),{start:50,end:99,status:206});assert.deepEqual(mediaRange('bytes=0-1',100),{start:0,end:1,status:206});assert.equal(mediaRange('bytes=100-',100),null);assert.equal(mediaRange('bytes=8-3',100),null);assert.equal(mediaRange('bytes=-0',100),null);assert.equal(mediaRange('bytes=0-2,5-8',100),null);
});
test('replacing a photo ignores stale FileReader results and invalid files preserve the previous upload',()=>{
 const acorn=require('acorn'),source=fs.readFileSync(path.resolve(__dirname,'../commerce/app.js'),'utf8');const tree=acorn.parse(source,{ecmaVersion:'latest'});const fields=new Map(),readers=[];
 const c=vm.createContext({busy:false,photo:null,photoRevision:0,notify(){},$:id=>{if(!fields.has(id))fields.set(id,{removeAttribute(){}});return fields.get(id)},FileReader:class{constructor(){readers.push(this)}readAsDataURL(){}}});
 for(const name of ['resetPhoto','choose']){const fn=tree.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);vm.runInContext(source.slice(fn.start,fn.end),c)}
 c.choose({type:'image/png',size:10});c.choose({type:'image/jpeg',size:20});readers[1].result='new';readers[1].onload();readers[0].result='old';readers[0].onload();assert.equal(c.photo,'new');
 c.choose({type:'text/plain',size:10});assert.equal(c.photo,'new');assert.equal(fields.get('create').disabled,false);assert.equal(fields.get('preview').hidden,false);
});
