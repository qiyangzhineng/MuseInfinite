from pathlib import Path
import re,json,os
s=(Path(__file__).resolve().parent/'upstream/admin.html').read_text()
s=re.sub(r'<div class="banner"[^>]*>\s*<div style="display:flex;gap:12px;align-items:center">.*?</a>\s*</div>', '',s,flags=re.S)
s=re.sub(r'<a\b[^>]*href="https://ai\.fylmlgsb\.xyz[^"]*"[^>]*>.*?</a>', '',s,flags=re.S)
s=re.sub(r'<small>by <b[^>]*>螺旋通天屁</b></small>', '',s)
s=s.replace('螺旋池 · 螺旋通天屁','Muse Infinite · 账号管理').replace('还没有账号。去「获取 Cookie」页签按三步导入一个','还没有连接账号，请前往「连接账号」选择登录方式。')
s=re.sub(r'<footer\b[^>]*>.*?</footer>','',s,flags=re.S)
s=s.replace('Muse 流量池 · 螺旋通天屁','Muse Infinite · 账号管理').replace('</span>Muse 流量池','</span>Muse Infinite · 账号')
for text,label in [('其他方式：手动粘贴 Cookie 导入','高级 · 手动导入账号'),('接入信息 下游项目','高级 · 接口接入信息')]:
 p=s.find(text)
 if p<0 and text.startswith('接入信息'):p=s.find('<h3>接入信息')
 if p<0:continue
 start=s.rfind('<div class="card"',0,p)
 if start<0:continue
 depth=0
 for match in re.finditer(r'<div\b[^>]*>|</div>',s[start:]):
  depth+= -1 if match.group().startswith('</') else 1
  if depth==0:
   end=start+match.end();s=s[:start]+f'<details class="mi-fold"><summary>{label}</summary>'+s[start:end]+'</details>'+s[end:];break
style='''<style>
:root{--bg:#191e28;--bg2:#191e28;--panel:#13161d;--panel2:#191e28;--line:#2b3341;--line2:#3c475a;--text:#edf1fa;--muted:#9aa8bd;--accent:#92a8ff;--accent2:#516fe3}
body{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}header{border-bottom:1px solid var(--line);background:#13161d}.hwrap{max-width:1180px}.logo{font-size:17px}main{max-width:1180px}.card{border-radius:14px;box-shadow:none;margin-bottom:20px}h3{font-size:15px}.hint{line-height:1.75}.mi-fold{margin-bottom:20px;border:1px solid var(--line);border-radius:12px;padding:16px;background:var(--panel)}.mi-fold>summary{cursor:pointer;color:var(--muted);font-size:13px}.mi-fold>.card{margin:16px 0 0;border:0;padding:0}.btn,button{border-radius:8px}input,textarea,select{border-radius:8px}table{font-size:13px}th{font-weight:500;color:var(--muted)}
</style>'''
s=s.replace("const body = (lines.length > 1)", "const body = (lines.length > 1 || (!fromManual && window.miImportMode === 'batch'))")
s=s.replace("ckEl.value = ''; labelEl.value = '';", "ckEl.value = ''; labelEl.value = ''; if (r.count > 0) goTab('pool');")
s=s.replace('生视频是异步任务，状态会从 queued → processing → succeeded / failed。','任务会依次显示：排队中 → 生成中 → 已完成或失败。失败时可查看原因。').replace('手动导入、接口密钥与诊断工具。日常创作无需修改。','管理本地连接、接口接入与诊断工具。账号登录请前往「连接账号」。').replace('所有已生成并落盘的图片 / 视频，可直接下载或把链接给下游项目使用。','查看本地生成的图片与视频，支持预览、下载和复制链接。收藏素材请使用顶部「素材」。')
s=s.replace('新接口记录','图片与视频记录').replace('同步新接口','同步生成服务')
# Task detail text stays complete and readable; preserve original protocol and record IDs.
s=s.replace('协议线 18611','本机生成记录').replace('数据来自本机 18611（协议接口）的任务日志，只读显示。这里不含任何密钥。','查看图片与视频生成结果。展开提示词或失败详情可查看完整内容。')
s=s.replace("x.kind === 'image' ? '图片' : '文生'", "x.kind === 'image' ? '图片' : '视频'")
s=s.replace("esc((x.error || '').slice(0, 100))", "`<details class=\"mi-record-detail\"><summary>查看失败原因与处理建议</summary><p>${/NetworkUnavailable|proxy|网络/i.test(x.error||'')?'请检查系统代理和 Muse 连接，再回到原任务继续。':'请核对账号状态、额度及生成参数，再回到原任务重试。'}</p><pre>${esc(x.error || '')}</pre></details>`")
s=s.replace("esc(x.agent_reply.slice(0, 80))", "esc(x.agent_reply)")
s=s.replace('<span class="ellip" title="${esc(x.prompt || \'\')}">${esc((x.prompt || \'\').slice(0, 20))}</span>', '<details class="mi-record-detail"><summary>${esc((x.prompt || \'\').slice(0, 20)) || \'查看提示词\'}</summary><p>${esc(x.prompt || \'未记录提示词\')}</p></details>')
s=s.replace('新接口（18611）没有读到：','生成记录暂时无法读取：').replace('（协议接口没运行时这是正常的）','，请确认本地服务已启动后刷新')
s=s.replace('</head>',style+'</head>')
base=Path(__file__).parent
s=s.replace('<button class="active" data-t="pool">账号池</button>', '<button class="active" data-t="pool">账号总览</button><button data-t="connect">连接账号</button>')
s=s.replace('<button data-t="cookie">获取 Cookie</button>', '<button class="mi-utility-tab" data-t="cookie">手动登录</button>')
s=s.replace('<button data-t="play">接口测试</button>', '<button data-t="advanced">高级设置</button><button class="mi-utility-tab" data-t="play">接口测试</button>')
s=s.replace('<button data-t="docs">接入文档</button>', '<button class="mi-utility-tab" data-t="docs">接入文档</button>')
s=s.replace('<section class="tab" id="tab-cookie">', '<section class="tab" id="tab-connect"></section><section class="tab" id="tab-advanced"></section><section class="tab" id="tab-cookie">')
s=s.replace('<td colspan="10" class="empty">还没有账号。去「获取 Cookie」页签按三步导入一个', '<td colspan="10" class="empty"><strong>还没有连接 Muse 账号</strong>连接后，这里会显示账号状态、有效期与额度。<button onclick="goTab(&quot;connect&quot;)">连接第一个账号</button>')
s=s.replace('🔑 请先在右上角填入 API Key 并点「保存」', '请在「高级设置 → 管理页访问」中填写密钥并保存')
s=s.replace('管理页本身登录用的 Key 在页面右上角填写并点保存。', '管理页访问密钥在「管理页访问」中填写并保存。')
# Replace account row actions with delegated handlers: labels may contain quotes.
start=s.index('async function loadPool()')
end=s.index('async function addAccount(',start)
section=s[start:end].replace('return `<div class="acc-card ${cls}">', 'return `<div class="acc-card ${cls}" data-account-id="${esc(a.id)}">')
a=section.index('<div class="acc-acts">')
b=section.index('</details>',a)+len('</details>')
section=section[:a]+'<div class="acc-acts">${MIAccountActions(a)}'+section[b:]
s=s[:start]+section+s[end:]
s=s.replace("st.innerHTML = '✅ 已添加账号「' + cur.label", "st.innerHTML = '✅ 已添加账号「' + esc(cur.label)")
s=s.replace("st.innerHTML = '⚠️ ' + (cur.error || '没有导入成功');", "st.textContent = '⚠️ ' + (cur.error || '没有导入成功');")
s=s.replace("st.innerHTML = '⚠️ ' + e.message;", "st.textContent = '⚠️ ' + e.message;")
s=s.replace('在下面的账号列表里能看到。还要加就再点一次按钮。', '，请到账号总览查看状态。')
s=s.replace("btn.innerText = '⚡ 一键保活所有账号'", "btn.innerText = '刷新全部会话'")
s=s.replace('账号标签（单条导入用）','账号名称（选填）')
s=s.replace("navigator.clipboard.writeText(t).then(() => toast('已复制', 'ok'));", "navigator.clipboard.writeText(t).then(() => toast('已复制', 'ok')).catch(() => toast('复制失败，请手动选择文本后复制', 'warn'));")
s=s.replace("return k.length <= 14 ? k :", "return k.length <= 14 ? '•'.repeat(k.length) :")
s=s.replace("    let misses = 0;\n    for (;;) {", "    let misses = 0;\n    const deadline = Date.now() + 10 * 60 * 1000;\n    for (;;) {\n      if (Date.now() > deadline) throw new Error('等待登录已超过十分钟。请先查看账号总览；若未导入，请关闭旧登录窗口后重新连接。');")
# Preserve a usable HTTP timeout and don't call invalid JSON a successful response.
s=s.replace("const r = await fetch(path, opts);\n  const txt = await r.text();", """const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), path.startsWith('/v1/') ? 600000 : (opts.method && opts.method !== 'GET' ? 120000 : 20000));
  let r, txt;
  try { r = await fetch(path, {...opts, signal:controller.signal}); txt = await r.text(); }
  catch (error) { throw new Error(error.name === 'AbortError' ? '连接超时，请检查服务状态；提交类操作请先确认结果再重试' : '无法连接本地服务，请重新连接后重试'); }
  finally { clearTimeout(timeout); }""")
s=s.replace('  return data;\n}', "  if (data === null && r.status !== 204) throw new Error('服务返回了无法识别的内容，请重新连接服务');\n  return data;\n}")
# Don't reset an open action menu or an in-progress import every eight seconds.
s=s.replace('  loadStatus(); loadPool();\n  if', "  if (document.hidden) return;\n  loadStatus();\n  if ($('tab-pool').classList.contains('active') && !document.querySelector('.mi-row-menu[open]') && !miImportBusy && !miAccountPending.size) loadPool();\n  if")
# Disable the obsolete updater's action as well as its hidden check UI.
s=s.replace('</head>', '<style>'+ (base/'accounts.css').read_text()+'</style></head>')
s=s.replace('</body>', '<script>'+(base/'account-logic.js').read_text()+(base/'account-hardening.js').read_text()+';const MI_COOKIE_GUIDE='+json.dumps((base/'cookie-guide.html').read_text())+';'+(base/'accounts.js').read_text()+'</script></body>')
target=Path(os.environ.get('MUSE_ACCOUNT_OUTPUT', str(Path(os.environ.get('MUSE_APP', str(Path.home()/'Applications/Muse Infinite.app')))/'Contents/Resources/Runtime/pool/_internal/admin.html')))
if not target.parent.is_dir(): raise SystemExit('Account runtime directory missing: '+str(target.parent))
target.write_text(s)
print('Account management layout rebuilt')
