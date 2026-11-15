function MIAccounts(){
 const frame=d.useRef(null),[attempt,setAttempt]=d.useState(0),[status,setStatus]=d.useState('loading');
 const url=d.useMemo(()=>{const u=new URL(window.__RUNTIME_CONFIG__?.POOL_ADMIN_URL||"http://127.0.0.1:18610/admin",location.href);u.searchParams.set('desktop','1');u.searchParams.set('parentOrigin',location.origin);return u},[]);
 const sync=()=>frame.current?.contentWindow?.postMessage({type:'muse:workspace-theme',dark:document.documentElement.classList.contains('dark')},url.origin);
 d.useEffect(()=>{
  const receive=e=>{if(e.source===frame.current?.contentWindow&&e.origin===url.origin&&e.data?.type==='muse:accounts-ready'){setStatus('ready')}};
  window.addEventListener('message',receive);
  const observer=new MutationObserver(sync);observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  const timer=setTimeout(()=>setStatus(v=>v==='ready'?v:'error'),15000);
  return()=>{window.removeEventListener('message',receive);observer.disconnect();clearTimeout(timer)};
 },[attempt]);
 return h.jsxs('section',{className:'mi-accounts-workspace','aria-label':'账号管理',children:[status!=='ready'?h.jsxs('div',{className:'mi-accounts-loading',role:'status',children:[h.jsx('span',{children:status==='error'?'账号服务暂未响应，请重新加载。':'正在连接账号服务…'}),status==='error'?h.jsx('button',{onClick:()=>{setStatus('loading');setAttempt(v=>v+1)},children:'重新加载'}):null]}):null,h.jsx('iframe',{key:attempt,ref:frame,src:url.href,title:'账号管理',className:'mi-accounts-frame',onLoad:sync,allow:'clipboard-write',referrerPolicy:'strict-origin'})]});
}
