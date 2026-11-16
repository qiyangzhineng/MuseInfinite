const fs=require('fs'),acorn=require('acorn');const file=__dirname+'/../web/assets/index-CA3nBMhf.js';let s=fs.readFileSync(file,'utf8');
const anchor='{path:"/templates",element:h.jsx(MILibrary,{})}';if(!s.includes(anchor))throw Error('Commerce route anchor missing');s=s.replace(anchor,anchor+',{path:"/commerce",element:h.jsx(MICommerce,{})}');
s=s.replaceAll('[{slug:"templates",icon:Im},...bB.slice(0,-1)', '[{slug:"commerce",icon:Im},{slug:"templates",icon:Im},...bB.slice(0,-1)');
s=s.replaceAll('MIL_b.slug==="templates"?"模板":','MIL_b.slug==="commerce"?"电商成片":MIL_b.slug==="templates"?"模板":').replaceAll('MIL_o.slug==="templates"?"模板":','MIL_o.slug==="commerce"?"电商成片":MIL_o.slug==="templates"?"模板":');
s=s.replace('const commands=[[','const commands=[["电商成片","上传商品图、分镜、视频、字幕、配乐、导出","/commerce"],[');
s+=`\nfunction MICommerce(){d.useEffect(()=>{window.webkit?.messageHandlers?.museCommerce?.postMessage('/commerce')},[]);return h.jsxs('div',{style:{padding:48,textAlign:'center'},children:[h.jsx('h1',{children:'电商成片'}),h.jsx('p',{children:'上传商品图，自动制作分镜、视频、字幕与配乐。'}),h.jsx('button',{onClick:()=>window.webkit?.messageHandlers?.museCommerce?.postMessage('/commerce'),children:'打开电商成片工作台'}),h.jsx('p',{children:'请在 Muse Infinite 桌面端使用此功能。快捷键 ⌘9。'})]})}\n`;
acorn.parse(s,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(file,s);
