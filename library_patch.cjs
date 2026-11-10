const fs=require('fs'),a=require('acorn');let s=fs.readFileSync(__dirname+'/web/assets/index-CA3nBMhf.js','utf8');
const anchor='{path:"/config",element:h.jsx(g8t,{})}';if(!s.includes(anchor))throw Error('Route anchor missing');s=s.replace(anchor,anchor+',{path:"/templates",element:h.jsx(MILibrary,{})}');
s=s.replace('bB.map(b=>','[{slug:"templates",icon:Im},...bB].map(b=>').replace('bB.map(o=>','[{slug:"templates",icon:Im},...bB].map(o=>').replace('bB.some(b=>','[{slug:"templates"},...bB].some(b=>');
s=s.replaceAll('`navigation.${b.slug}`','b.slug==="templates"?"mi.templates":`navigation.${b.slug}`');
// Keep i18n intact: display new navigation label directly.
s=s.replace('e(b.slug==="templates"?"mi.templates":`navigation.${b.slug}`)','b.slug==="templates"?"模板":e(`navigation.${b.slug}`)');
s=s.replace('r(`navigation.${o.slug}`)','o.slug==="templates"?"模板":r(`navigation.${o.slug}`)');
s=s.replace("const commands=[[", "const commands=[['模板与案例库','画布流程、提示词、参考图、收藏','/templates'],[");
s=s.replace('["/prompts","05","提示词库","保存可重复使用的创作灵感。"]','["/templates","05","模板与案例","精选流程、提示词与开放参考图。"]');
s+='\n'+fs.readFileSync(__dirname+'/library.js','utf8');a.parse(s,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(__dirname+'/web/assets/index-CA3nBMhf.js',s);console.log('Template library route and components installed');
