(() => {
 if(!['localhost','127.0.0.1'].includes(location.hostname))return;
 const clean=()=>{
  document.querySelectorAll('a[href*="ai.fylmlgsb.xyz"]').forEach(a=>{
   const banner=a.closest('.banner');
   if(banner)banner.remove(); else a.remove();
  });
  document.querySelectorAll('footer').forEach(e=>{if(/螺旋通天屁|账号、积分、更多/.test(e.textContent))e.remove()});
  document.querySelectorAll('.logo small').forEach(e=>{if(e.textContent.includes('螺旋通天屁'))e.remove()});
  if(location.pathname==='/admin')document.title='Muse Infinite · 账号管理';
 };
 document.addEventListener('DOMContentLoaded',()=>{
  const style=document.createElement('style');style.textContent='a[href*="ai.fylmlgsb.xyz"]{display:none!important}';document.head.append(style);
  clean();new MutationObserver(clean).observe(document.body,{childList:true,subtree:true});
 });
})();
