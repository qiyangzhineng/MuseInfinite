let miImportBusy = false;
const miAccountPending = new Set();
async function addAccount(fromManual) {
  if (miImportBusy) return;
  const labelEl = $(fromManual ? 'mLabel' : 'newLabel');
  const cookieEl = $(fromManual ? 'mCookie' : 'newCookie');
  const batch = !fromManual && window.miImportMode === 'batch';
  const result = $('mi-import-result');
  let entries;
  try { entries = MIParseCookies(cookieEl.value, batch, labelEl.value); }
  catch (error) {
    toast(error.message, 'warn');
    if (result) { result.hidden = false; result.textContent = error.message; }
    cookieEl.focus(); return;
  }
  miImportBusy = true;
  const previousReadOnly=[labelEl.readOnly,cookieEl.readOnly];
  labelEl.readOnly=cookieEl.readOnly=true;
  const buttons = [...document.querySelectorAll('[onclick*="addAccount"],[onclick*="newCookie"],[onclick*="mCookie"]')];
  buttons.forEach(button => button.disabled = true);
  if (result) { result.hidden = false; result.textContent = '正在导入，请勿重复提交…'; }
  let imported = 0, failure = '';
  try {
    // Sequential single-account requests let us retain precisely the unsubmitted rows.
    for (const entry of entries) {
      try {
        const response = await api('/admin/accounts', {method:'POST', body:JSON.stringify({label:entry.label,cookie_header:entry.cookie_header})});
        if (!(response?.count > 0)) throw Error('服务未确认导入成功，请检查账号总览。');
        imported++;
        if (result) result.textContent = `已完成 ${imported} / ${entries.length} 个账号，请等待本次导入结束…`;
      } catch (_) {
        failure = `第 ${imported + 1} 个账号未确认导入成功。请先查看账号总览，再重试保留的内容，避免重复添加。`;
        break;
      }
    }
    cookieEl.value = entries.slice(imported).map(entry => entry.original).join('\n');
    if (imported === entries.length) labelEl.value = '';
    const message = `已导入 ${imported} / ${entries.length} 个账号。` + (failure || '请在总览中测试会话、查询额度。');
    if (result) result.textContent = message;
    toast(message, failure ? 'warn' : 'ok');
    await loadPool();
    if (!failure) goTab('pool');
  } finally {
    miImportBusy = false;
    [labelEl.readOnly,cookieEl.readOnly]=previousReadOnly;
    buttons.forEach(button => button.disabled = false);
  }
}

function MIAccountActions(account) {
  const button = (action, title, danger = false) => `<button class="${danger ? 'danger' : 'ghost'} mini" data-account-action="${action}" data-id="${esc(account.id)}" data-label="${esc(account.label)}" data-enabled="${account.enabled ? 'false' : 'true'}">${title}</button>`;
  return `<div class="acts">${button('test', '测试')}${button('quota', '查额度')}${button('protocol', '同步生成服务')}<details class="mi-row-menu"><summary>更多</summary><div>${button('keepalive', '刷新会话')}${button('view', '打开查看')}${button('identity', '读取身份')}${button('toggle', account.enabled ? '禁用' : '启用')}${button('rename', '改名')}${button('cookies', '更新 Cookie')}${button('delete', '删除', true)}</div></details></div>`;
}

document.getElementById('poolBody').addEventListener('click', async event => {
  const button = event.target.closest('[data-account-action]');
  if (!button || button.disabled) return;
  const {accountAction:action, id, label, enabled} = button.dataset;
  const actions = {protocol:()=>syncProtocol(id,button),view:()=>openAccountView(id,button),identity:()=>refreshIdentity(id),test:()=>testAcc(id),quota:()=>queryQuota(id,button),keepalive:()=>keepaliveOne(id),toggle:()=>toggleAcc(id,enabled==='true'),rename:()=>renameAcc(id,label),cookies:()=>updateCookies(id),delete:()=>delAcc(id,label)};
  if (!actions[action] || miAccountPending.has(id)) return;
  miAccountPending.add(id);
  const row=button.closest('[data-account-id]'), siblings=row?[...row.querySelectorAll('[data-account-action]')]:[button];
  const title=button.textContent;
  siblings.forEach(item=>item.disabled=true);button.textContent='处理中…';
  try { await actions[action](); } catch { toast('操作未完成，请刷新账号状态后重试。', 'warn'); } finally { miAccountPending.delete(id);siblings.forEach(item=>item.disabled=false);button.textContent=title; }

});

document.addEventListener('click', event => {
  document.querySelectorAll('.mi-row-menu[open]').forEach(menu => { if (!menu.contains(event.target)) menu.open = false; });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') document.querySelectorAll('.mi-row-menu[open]').forEach(menu => menu.open = false);
});
