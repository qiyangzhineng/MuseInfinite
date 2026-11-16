const fs=require('fs'),acorn=require('acorn');const file=__dirname+'/../web/assets/index-CA3nBMhf.js';let s=fs.readFileSync(file,'utf8');let ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'}),target;
for(const n of ast.body)if(n.type==='VariableDeclaration')for(const x of n.declarations)if(x.id.name==='MIU_iet')target=x.init.properties.find(p=>p.key.name==='setItem').value;
if(!target||!s.slice(target.start,target.end).includes('400'))throw Error('Canvas storage layout changed');
s=s.slice(0,target.start)+'(key,value)=>{const state=value.state;if(MIU_tS&&MIU_tS.projects===state.projects&&MIU_tS.deletedProjects===state.deletedProjects)return;MIU_tS=state;return MIWriteCanvasSnapshot(MIU_Th,key,value,()=>{MIU_tS=null})}'+s.slice(target.end);
s+='\n'+fs.readFileSync(__dirname+'/../canvas-persistence.js','utf8')+`\nwindow.addEventListener('muse:canvas-save',event=>{let el=document.getElementById('mi-canvas-save-error');if(!event.detail.error){el?.remove();return}if(!el){el=document.createElement('div');el.id='mi-canvas-save-error';el.setAttribute('role','alert');el.style.cssText='position:fixed;bottom:100px;right:24px;z-index:3000;max-width:420px;padding:16px;background:#fff1e6;color:#863e19;border-radius:12px';document.body.append(el)}el.textContent=event.detail.error});`;
s=s.replaceAll('spiral-canvas-config.json','Muse-Infinite-config.json');
s=s.replaceAll('搜索资产','搜索素材').replaceAll('暂无资产','没有匹配的素材，请清除搜索或添加素材').replaceAll('移除资产','移除素材');

ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'});const edits=[];
for(const node of ast.body){if(node.type!=='FunctionDeclaration'||!['lke','PLt','GLt'].includes(node.id.name))continue;let text=s.slice(node.start,node.end);const replace=(a,b)=>{if(!text.includes(a))throw Error('Settings structure changed: '+a);text=text.replace(a,b)};
if(node.id.name==='lke'){
replace('[MIL_l,MIL_c]=d.useState("")','[MIL_l,MIL_c]=d.useState(""),[miNewChannel,miSetNewChannel]=d.useState(null)');
replace('MIL_M=MIL_C.channels.find','MIL_M=miNewChannel||MIL_C.channels.find');
replace('MIL_j([...MIL_C.channels,MIL_G]),MIL_c(MIL_G.id)','miSetNewChannel(MIL_G),MIL_c(MIL_G.id)');
replace('MIL_j([...MIL_C.channels,MIL_Z]),MIL_c(MIL_Z.id)','miSetNewChannel(MIL_Z),MIL_c(MIL_Z.id)');
replace('MIL_j(MIL_C.channels.map(MIL_Z=>MIL_Z.id===MIL_G.id?MIL_G:MIL_Z))','MIL_j(MIL_C.channels.some(c=>c.id===MIL_G.id)?MIL_C.channels.map(MIL_Z=>MIL_Z.id===MIL_G.id?MIL_G:MIL_Z):[...MIL_C.channels,MIL_G])');
replace('onSave:MIL_D,onClose:()=>MIL_c("")','onSave:MIL_D,onClose:()=>{MIL_c("");miSetNewChannel(null)}');
}
if(node.id.name==='GLt'){replace('if(MIL_t.app!=="infinite-canvas"||MIL_t.version!==1||!MIL_t.config||!MIL_t.webdav||!MIL_t.promptSources)', 'if(!MIValidateConfiguration(MIL_t))')}
if(node.id.name==='PLt'){
replace('[MIL_i,MIL_s]=d.useState(MIL_t)','[MIL_i,MIL_s]=d.useState(MIL_t),[miError,miSetError]=d.useState("")');
replace('MIL_e&&MIL_t&&MIL_s(MIL_t)','MIL_e&&MIL_t&&(MIL_s(MIL_t),miSetError(""))');
replace('MIL_E=()=>{MIL_n(', 'MIL_E=()=>{const error=MIValidateChannel(MIL_i);miSetError(error);if(error)return;MIL_n(');
replace('children:[h.jsxs("div",{className:"grid gap-4 md:grid-cols-2"','children:[miError?h.jsx("p",{role:"alert",className:"mi-secondary-note",children:miError}):null,h.jsxs("div",{className:"grid gap-4 md:grid-cols-2"');
}
edits.push([node.start,node.end,text]);
}
for(const [a,b,t]of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,a)+t+s.slice(b);
s+='\n'+fs.readFileSync(__dirname+'/../channel-validation.js','utf8');
acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(file,s);console.log('Canvas immediate persistence and material labels verified');
