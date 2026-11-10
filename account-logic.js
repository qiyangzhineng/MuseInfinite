// Pure account rules shared by the management page and regression tests.
function MIParseCookies(raw, batch, label = '') {
  const lines = String(raw).trim().split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if (!lines.length) throw Error('请先粘贴 Cookie。');
  if (!batch && lines.length > 1) throw Error('单账号 Cookie 请放在同一行；多个账号请切换到“批量 Cookie 导入”。');
  const seen = new Set();
  return lines.map((line, index) => {
    const prefix = `第 ${index + 1} 行：`;
    let name = label.trim(), cookie = line;
    if (batch) {
      const split = line.indexOf('|');
      if (split < 1) throw Error(prefix + '请使用“账号名称 | Cookie”格式。');
      name = line.slice(0, split).trim(); cookie = line.slice(split + 1).trim();
      if (!name) throw Error(prefix + '请填写账号名称。');
    }
    cookie = cookie.replace(/^cookie\s*:\s*/i, '');
    if (/^(?:curl\s|set-cookie\s*:|\{|\[)/i.test(cookie)) throw Error(prefix + '请复制请求标头 Cookie 的值，不要粘贴 cURL、JSON 或 Set-Cookie。');
    const pairs = cookie.split(';').map(x => x.trim()).filter(Boolean);
    const values = new Map();
    for (const pair of pairs) {
      const split = pair.indexOf('=');
      if (split < 1 || /\s/.test(pair.slice(0, split))) throw Error(prefix + 'Cookie 格式不完整，请重新复制完整值。');
      const key = pair.slice(0, split), value = pair.slice(split + 1);
      if (values.has(key)) throw Error(prefix + '包含重复 Cookie 名称，请只复制一个账号的请求。');
      values.set(key, value);
    }
    for (const key of ['hatch_sess', 'hatch_vml']) {
      const value = values.get(key);
      if (!value || /^(?:\.{3}|…|你的实际值|账号[AB]实际值)$/.test(value)) throw Error(prefix + '缺少有效的 ' + key + '，请复制真实账号的完整 Cookie。');
    }
    const identity = values.get('hatch_sess');
    if (seen.has(identity)) throw Error(prefix + '与前面的账号重复，请移除重复行。');
    seen.add(identity);
    return {label: name, cookie_header: pairs.join('; '), original: line};
  });
}

function MIAccountState(account, restricted = {}, now = Date.now() / 1000) {
  if (!account.enabled) return 'off';
  if (account.ok !== true || account.essential_ok !== true || restricted[account.id] ||
      (Number(account.expires_at) > 0 && Number(account.expires_at) <= now)) return 'bad';
  return 'ok';
}

if (typeof module !== 'undefined') module.exports = {MIParseCookies, MIAccountState};
