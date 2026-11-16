(() => {
 const pool=document.getElementById('tab-pool'), connect=document.getElementById('tab-connect'), advanced=document.getElementById('tab-advanced');
 const cardFor=id=>document.getElementById(id)?.closest('.card');
 const intro=(title,description,action='')=>`<div class="mi-account-heading"><div><div class="mi-account-eyebrow">MUSE INFINITE / ACCOUNTS</div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
 pool.insertAdjacentHTML('afterbegin',intro('账号总览','查看 Muse 账号的可用状态、登录有效期与剩余额度。','<button onclick="goTab(\'connect\')">＋ 连接账号</button>'));
 connect.innerHTML=intro('连接账号','选择生成渠道，完成登录后即可回到总览查看状态。');
 advanced.innerHTML=intro('高级设置','手动导入、接口密钥与诊断工具。日常创作无需修改。')+'<div class="card" id="mi-access"><h3>管理页访问</h3><p class="hint">本地服务访问密钥；仅在连接失败时需要填写。</p></div><div class="mi-advanced-links"><button onclick="goTab(\'cookie\')">手动登录帮助 →</button><button onclick="goTab(\'play\')">接口测试 →</button><button onclick="goTab(\'docs\')">接口文档 →</button></div>';
 const login=cardFor('loginLabel');
 login.classList.add('mi-provider');login.querySelector('h3').innerHTML='Muse <span class="tag">图片 · 视频</span>';
 const steps=login.querySelector('ol');
 const help=document.createElement('details');help.className='mi-provider-help';help.innerHTML='<summary>登录后会发生什么？</summary>';steps.before(help);help.append(steps);
 login.querySelector('h3').insertAdjacentHTML('afterend','<p class="hint">在独立浏览器窗口登录，成功后自动添加账号。</p>');
 document.getElementById('btnLoginWindow').textContent='登录并连接 Muse';
 document.getElementById('loginLabel').placeholder='账号名称（选填）';
 connect.append(login);
 const doubao=document.getElementById('doubaoCard');doubao.classList.add('mi-provider');doubao.querySelector('h3').innerHTML='豆包 <span class="tag">可选渠道</span>';
 const explanation=doubao.querySelector('h3 + div');
 const more=document.createElement('details');more.className='mi-provider-help';more.innerHTML='<summary>渠道能力与使用限制</summary>';explanation.before(more);more.append(explanation);
 doubao.querySelector('h3').insertAdjacentHTML('afterend','<p class="hint">连接你自己的豆包账号，查看登录状态后选择对应模型。</p>');
 const optional=document.createElement('details');optional.className='mi-fold mi-optional-provider';optional.innerHTML='<summary>其他生成渠道 · 豆包（可选）</summary><p class="hint">使用 Muse 制作图片或视频，无需在这里额外登录。</p>';optional.append(doubao);connect.append(optional);
 pool.querySelectorAll(':scope > .mi-fold').forEach(el=>advanced.append(el));
 const cookiePanel=document.getElementById('newCookie').closest('.mi-fold');
 cookiePanel.open=true;cookiePanel.classList.add('mi-cookie-panel');cookiePanel.querySelector('summary').hidden=true;cookiePanel.hidden=true;
 cookiePanel.querySelector('h3').textContent='使用 Cookie 连接 Muse';
 connect.insertBefore(cookiePanel,optional);
 login.insertAdjacentHTML('beforebegin','<div class="mi-login-methods" role="group" aria-label="Muse 登录方式"><button class="selected" data-method="browser" onclick="miLoginMode(\'browser\')">浏览器登录</button><button data-method="cookie" onclick="miLoginMode(\'cookie\')">Cookie 登录</button><button data-method="batch" onclick="miLoginMode(\'batch\')">批量 Cookie 导入</button></div>');
 cookiePanel.querySelector('.hint').removeAttribute('data-i18n');
 cookiePanel.querySelector('.hint').insertAdjacentHTML('afterend',MI_COOKIE_GUIDE);
 cookiePanel.insertAdjacentHTML('beforeend','<p id="mi-import-result" class="mi-import-result" role="status" aria-live="polite" hidden></p><div class="mi-cookie-help"><button class="ghost mini" onclick="goTab(\'cookie\')">如何获取 Cookie / 使用浏览器扩展？ →</button><p>请只导入你有权使用的账号 Cookie。Cookie 相当于登录凭证，请勿发送给他人。</p></div>');
 window.miLoginMode=mode=>{
  if(miImportBusy)return;
  window.miImportMode=mode;
  login.hidden=mode!=='browser';cookiePanel.hidden=mode==='browser';
  document.querySelectorAll('[data-method]').forEach(b=>{b.classList.toggle('selected',b.dataset.method===mode);b.setAttribute('aria-pressed',String(b.dataset.method===mode))});
  document.getElementById('newLabel').parentElement.hidden=mode==='batch';
  document.getElementById('newCookie').placeholder=mode==='batch'?'每行一个账号：账号名称 | Cookie 字符串\n例如：账号A | hatch_sess=…; hatch_vml=…':'粘贴此账号完整的 Cookie 字符串：hatch_sess=…; hatch_vml=…';
  cookiePanel.querySelector('.hint').textContent=mode==='batch'?'每行填写一个账号，格式为「账号名称 | Cookie 字符串」。导入完成后查看每个账号的状态。':'从已登录的 muse.ai 浏览器中复制完整 Cookie，粘贴后导入。需要包含 hatch_sess 和 hatch_vml。';
  cookiePanel.querySelector('button.primary-lg').textContent=mode==='batch'?'批量导入账号':'导入并连接账号';
 };
 window.miLoginMode('browser');
 // Keep help in context rather than sending the user into another tab.
 const guideButton=cookiePanel.querySelector('.mi-cookie-help button');
 guideButton.removeAttribute('onclick');guideButton.textContent='展开 Cookie 获取教程';
 guideButton.onclick=()=>{const guide=cookiePanel.querySelector('details');if(guide){guide.open=true;guide.scrollIntoView({behavior:'smooth',block:'start'});guide.querySelector('summary')?.focus()}};
 const back=document.createElement('button');back.className='ghost mi-back';back.textContent='← 返回账号总览';back.onclick=()=>goTab('pool');connect.prepend(back);
 // Less frequent operational settings belong under Advanced, not between status and accounts.
 for(const card of [...pool.querySelectorAll(':scope > .card')]){const title=card.querySelector('h3')?.textContent||'';if(/任务排队设置|参考任务成功率/.test(title)){const fold=document.createElement('details');fold.className='mi-fold';const summary=document.createElement('summary');summary.textContent=title;fold.append(summary,card);advanced.append(fold)}}

 const clearImportResult=()=>{if(!miImportBusy)document.getElementById('mi-import-result').hidden=true};
 document.getElementById('newCookie').addEventListener('input',clearImportResult);
 cookiePanel.querySelectorAll('button').forEach(button=>{if(button.textContent==='清空')button.addEventListener('click',clearImportResult)});
 const label=document.querySelector('label[for="newLabel"]');if(label)label.textContent='账号名称（选填）';
 document.getElementById('mi-access').append(document.getElementById('keyBox'));
 const diagnostics=document.createElement('details');diagnostics.className='mi-fold';diagnostics.innerHTML='<summary>运行状态</summary><div class="mi-diagnostics"></div>';
 diagnostics.lastElementChild.append(document.getElementById('pBr'));advanced.append(diagnostics);
 const stats=pool.querySelector('.stats');stats.lastElementChild.classList.add('mi-hidden-stat');
 const list=cardFor('poolBody');list.classList.add('mi-accounts-list');
 const hint=list.querySelector('[data-i18n="keepalive-hint"]');hint.removeAttribute('data-i18n');hint.textContent='账号会在后台定期刷新会话。状态异常或过期时，请重新登录。';
 document.getElementById('btnKeepaliveAll').textContent='刷新全部会话';
 document.getElementById('keepaliveBadge').style.display='none';
 document.getElementById('poolBody').insertAdjacentHTML('beforebegin','<div class="mi-account-filter"><input id="mi-account-search" placeholder="搜索账号名称或 ID" aria-label="搜索账号"><select id="mi-account-status" aria-label="筛选账号状态"><option value="all">全部状态</option><option value="ok">可用</option><option value="bad">需要处理</option><option value="off">已禁用</option></select><button class="ghost" onclick="loadPool()">刷新列表</button></div>');
 const filter=()=>{
  const q=document.getElementById('mi-account-search').value.trim().toLowerCase(),s=document.getElementById('mi-account-status').value;
  let shown=0,total=0;
  document.querySelectorAll('#poolBody > [data-account-id]' ).forEach(row=>{

   total++;const account=accounts.find(a=>String(a.id)===row.dataset.accountId);
   const match=account&&(!q||[account.label,account.id].join(' ').toLowerCase().includes(q));
   const status=account&&(s==='all'||MIAccountState(account,window.__restricted||{})===s);
   row.hidden=!(match&&status);if(!row.hidden)shown++;
  });
  document.getElementById('mi-no-matches').hidden=!(total>0&&shown===0);
 };
 list.insertAdjacentHTML('beforeend','<p class="mi-empty-filter" id="mi-no-matches" hidden>没有符合条件的账号，请调整搜索或筛选。</p>');
 document.getElementById('mi-account-search').addEventListener('input',filter);document.getElementById('mi-account-status').addEventListener('change',filter);
 new MutationObserver(filter).observe(document.getElementById('poolBody'),{childList:true});
 for(const name of ['cookie','play','docs']){
  document.getElementById('tab-'+name).insertAdjacentHTML('afterbegin',name==='cookie'?'<button class="ghost mi-back" onclick="goTab(\'connect\')">← 返回连接账号</button>':'<button class="ghost mi-back" onclick="goTab(\'advanced\')">← 返回高级设置</button>');
 }
 document.querySelectorAll('nav.tabs button').forEach(button=>button.addEventListener('click',()=>{
  document.querySelector('nav.tabs [data-t="advanced"]').classList.toggle('mi-parent-active',['play','docs'].includes(button.dataset.t));
  document.querySelector('nav.tabs [data-t="connect"]').classList.toggle('mi-parent-active',button.dataset.t==='cookie');
  window.scrollTo({top:0});
 }));
 const banner=document.getElementById('authBanner').querySelector('[data-i18n]');banner.removeAttribute('data-i18n');banner.innerHTML='<b>尚未连接本地管理服务</b><br><span>请在高级设置中填写本地访问密钥并保存。</span><br><button class="ghost mini" onclick="goTab(\'advanced\')">打开连接设置</button>';
})();

// Embedded in the main workspace: share its theme and signal readiness without sending account data.
(() => {
 if(window.parent===window)return;
 const origin=new URLSearchParams(location.search).get('parentOrigin');
 let parsed;try{parsed=new URL(origin)}catch{return}
 if(!['localhost','127.0.0.1'].includes(parsed.hostname)||parsed.protocol!=='http:')return;
 document.documentElement.classList.add('mi-embedded');
 const ready=()=>window.parent.postMessage({type:'muse:accounts-ready'},parsed.origin);
 window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.origin!==parsed.origin||event.data?.type!=='muse:workspace-theme')return;
  document.documentElement.classList.toggle('mi-light',!event.data.dark);ready();
 });
 ready();
})();
