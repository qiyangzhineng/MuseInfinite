const fs=require('fs'),acorn=require('acorn');const file='web/assets/index-CA3nBMhf.js';let s=fs.readFileSync(file,'utf8');const ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'}),edits=[];
for(const n of ast.body){if(n.type!=='FunctionDeclaration')continue;let t=s.slice(n.start,n.end);
 if(n.id.name==='MIU_azt')t='function MIU_azt(){return null}';
 if(n.id.name==='dke'){
  const start=t.indexOf('MIL_t!=="canvas"?h.jsx(W0,');const end=t.indexOf('MIL_e?h.jsx(',start);if(start<0||end<0)throw Error('Promotion layout changed');t=t.slice(0,start)+t.slice(end);
 }
 if(['MIU_ozt','T5t'].includes(n.id.name)){
  t=t.replaceAll('bB.map(', '[{slug:"templates",icon:Im},...bB.slice(0,-1),{slug:"accounts",icon:MIAccountIcon},bB[bB.length-1]].map(').replaceAll('bB.some(', '[{slug:"templates"},{slug:"accounts"},...bB].some(');
  t=t.replaceAll('MIL_e(`navigation.${MIL_b.slug}`)','MIL_b.slug==="templates"?"模板":MIL_b.slug==="accounts"?"账号":MIL_e(`navigation.${MIL_b.slug}`)').replaceAll('MIL_r(`navigation.${MIL_o.slug}`)','MIL_o.slug==="templates"?"模板":MIL_o.slug==="accounts"?"账号":MIL_r(`navigation.${MIL_o.slug}`)').replaceAll('h.jsx(dke,{})','h.jsx(dke,{showConfig:false})');
 }
 if(t!==s.slice(n.start,n.end))edits.push([n.start,n.end,t]);
}
for(const[a,b,t]of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,a)+t+s.slice(b);s=s.replaceAll('螺旋画布','Muse Infinite');acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(file,s);console.log('0.23 shell compatibility:',edits.length);
