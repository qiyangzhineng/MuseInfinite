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
