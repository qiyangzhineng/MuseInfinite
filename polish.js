function MIAccountIcon(props){return h.jsxs('svg',{...props,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,'aria-hidden':true,children:[h.jsx('circle',{cx:12,cy:8,r:4}),h.jsx('path',{d:'M4 21v-2a8 8 0 0 1 16 0v2'})]})}
function MICover({src,alt,className,loading}){
 const [status,setStatus]=d.useState('loading');
 d.useEffect(()=>{setStatus('loading');const timer=setTimeout(()=>setStatus(s=>s==='loading'?'error':s),15000);return()=>clearTimeout(timer)},[src]);
 return h.jsxs('span',{className:'mi-cover '+className,'aria-label':alt,children:[h.jsx('span',{className:'mi-cover-fallback',children:status==='loading'?'正在加载预览…':status==='error'?'预览暂不可用 · 点击查看内容':null}),h.jsx('img',{src,alt,loading,onLoad:()=>setStatus('ready'),onError:()=>setStatus('error'),className:status==='ready'?'mi-cover-ready':''})]});
}
function MIStudioEmpty({kind}){const nav=B0();return h.jsxs('div',{className:'mi-studio-empty',children:[h.jsx('strong',{children:kind==='video'?'把灵感变成动态画面':'开始你的第一张作品'}),h.jsx('p',{children:'填写提示词，选择模型与参数。生成的作品会显示在这里，并保存到生成记录中。'}),h.jsx('button',{onClick:()=>nav('/templates'),children:'从精选模板开始 →'})]})}
