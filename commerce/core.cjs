const fs=require('node:fs'),path=require('node:path');
const RATIOS={'9:16':[720,1280,1080,1920],'1:1':[720,720,1080,1080],'16:9':[1280,720,1920,1080]};
function clean(value,max=60){return String(value??'').replace(/[\x00-\x1f]/g,' ').trim().slice(0,max)}
function plan(input={}){
 const name=clean(input.name,24)||'日常好物',selling=clean(input.selling,36),ratio=RATIOS[input.ratio]?input.ratio:'9:16';
 const music=['soft','bright','none'].includes(input.music)?input.music:'soft';
 const motion=['完整展示参考商品，镜头从中景缓慢推进，保持商品全貌可辨识。','靠近商品表面与关键结构，缓慢小幅平移，展示图片中确实可见的纹理细节。','从近景缓慢拉远至完整商品，最后稳定停留，给结束文案留白。'];
 const titles=[name,selling?clean(selling,18):'细节，值得多看一眼','把喜欢，带入日常'];
 const subs=['让日常多一份喜欢','外观与纹理 · 近距离呈现','了解更多 · 查看商品详情'];
 return {name,selling,ratio,music,duration:18,shots:motion.map((m,i)=>({title:['商品亮相','细节展示','完整收尾'][i],caption:titles[i],subtitle:subs[i],prompt:`${ratio}电商商品短片，6秒单一连续镜头。严格以参考商品图为准，保持商品的外形、颜色、标识、零件数量与结构一致。${m}柔和自然光，简洁协调背景，真实商业摄影。不要增加原图没有的功能、配件或标识，不杜撰功效。无人物，无字幕，无生成文字，镜头稳定，主体不变形。`,status:'pending'}))};
}
function validatePlan(p){
 const next=plan(p);if(!Array.isArray(p.shots)||p.shots.length!==3)throw Error('需要三个分镜');
 next.shots=p.shots.map((s,i)=>({...next.shots[i],caption:clean(s.caption,24),subtitle:clean(s.subtitle,36),prompt:clean(s.prompt,1800)}));
 if(next.shots.some(s=>!s.prompt))throw Error('分镜提示词不能为空');return next;
}
function assText(s){return clean(s,60).replace(/[{}\\]/g,'').replace(/\r?\n/g,' ')}
function subtitles(p){
 const [,,w,h]=RATIOS[p.ratio];const scale=w/1080,size=Math.round(62*scale),small=Math.round(32*scale),margin=Math.round(h*.14);
 let s=`[Script Info]\nScriptType: v4.00+\nPlayResX: ${w}\nPlayResY: ${h}\nWrapStyle: 0\nScaledBorderAndShadow: yes\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Main,Heiti SC,${size},&H00FFFFFF,&H00FFFFFF,&H80201510,&H00000000,0,0,0,0,100,100,2,0,1,2,0,2,45,45,${margin},1\nStyle: Sub,Heiti SC,${small},&H00FFFFFF,&H00FFFFFF,&H80201510,&H00000000,0,0,0,0,100,100,1,0,1,1,0,2,45,45,${Math.round(margin*.62)},1\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
 p.shots.forEach((shot,i)=>{const start=(i*5.7+.5).toFixed(2).padStart(5,'0'),end=(i===2?17.5:(i+1)*5.7-.15).toFixed(2).padStart(5,'0');for(const [style,text]of [['Main',shot.caption],['Sub',shot.subtitle]])s+=`Dialogue: 0,0:00:${start},0:00:${end},${style},,0,0,0,,{\\fad(350,350)}${assText(text)}\n`});return s;
}
function soundtrack(file,style){
 const rate=24000,n=rate*18,buf=Buffer.alloc(44+n*2);buf.write('RIFF');buf.writeUInt32LE(36+n*2,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(n*2,40);
 const chords=style==='bright'?[[146.83,185,220],[110,164.81,220],[130.81,164.81,196],[98,146.83,196]]:[[130.81,164.81,196],[110,130.81,164.81],[87.31,130.81,174.61],[98,146.83,196]];
 for(let i=0;i<n;i++){const t=i/rate;let v=0;if(style!=='none'){for(let j=0;j<4;j++){const dt=t-j*4.5;if(dt>=0&&dt<6){const env=Math.min(dt/.7,1)*Math.exp(-dt/3.5)*Math.min((6-dt)/1.2,1);v+=env*chords[j].reduce((a,f)=>a+Math.sin(2*Math.PI*f*t)+.2*Math.sin(4*Math.PI*f*t),0)/3*.14}}const melody=[523.25,659.25,587.33,523.25,440,523.25,392,493.88];for(let j=0;j<8;j++){const dt=t-(.8+j*2);if(dt>=0&&dt<2.8)v+=.055*Math.min(dt/.015,1)*Math.exp(-dt*2.2)*Math.sin(2*Math.PI*melody[j]*dt)}}v*=Math.min(t/.5,1)*Math.min((18-t)/1.5,1);buf.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),44+i*2)}fs.writeFileSync(file,buf);
}
function renderArgs(dir,p){
 const [,,w,h]=RATIOS[p.ratio];let args=['-hide_banner','-y'];for(let i=0;i<3;i++)args.push('-i',path.join(dir,`shot-${i+1}.mp4`));args.push('-i',path.join(dir,'music.wav'));
 const f=[];for(let i=0;i<3;i++)f.push(`[${i}:v]trim=duration=6,setpts=PTS-STARTPTS,fps=30,scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,format=yuv420p[v${i}]`);
 f.push('[v0][v1]xfade=transition=fade:duration=0.3:offset=5.7[v01]','[v01][v2]xfade=transition=fade:duration=0.3:offset=11.4[cut]',`[cut]tpad=stop_mode=clone:stop_duration=0.6,trim=duration=18,drawbox=x=0:y=${Math.round(h*.77)}:w=${w}:h=${Math.ceil(h*.23)}:color=black@0.30:t=fill,subtitles=captions.ass,fade=t=out:st=17.4:d=0.6[outv]`,'[3:a]atrim=duration=18,afade=t=out:st=16.5:d=1.5[outa]');
 return args.concat(['-filter_complex',f.join(';'),'-map','[outv]','-map','[outa]','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','-t','18',path.join(dir,'output.tmp.mp4')]);
}
function atomic(file,value){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(tmp,file)}
module.exports={plan,validatePlan,subtitles,soundtrack,renderArgs,atomic,RATIOS,clean};
function mediaRange(header,size){
 if(!header)return {start:0,end:size-1,status:200};
 const match=/^bytes=(\d*)-(\d*)$/.exec(header);if(!match||(!match[1]&&!match[2])||size<=0)return null;
 let start,end;
 if(!match[1]){const count=Number(match[2]);if(!Number.isSafeInteger(count)||count<=0)return null;start=Math.max(0,size-count);end=size-1}
 else{start=Number(match[1]);end=match[2]?Number(match[2]):size-1;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return null;end=Math.min(end,size-1)}
 return {start,end,status:206};
}
module.exports.mediaRange=mediaRange;
