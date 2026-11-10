from pathlib import Path
import re,json,os
s=(Path(__file__).resolve().parent/'upstream/admin.html').read_text()
s=re.sub(r'<div class="banner"[^>]*>\s*<div style="display:flex;gap:12px;align-items:center">.*?</a>\s*</div>', '',s,flags=re.S)
s=re.sub(r'<a\b[^>]*href="https://ai\.fylmlgsb\.xyz[^"]*"[^>]*>.*?</a>', '',s,flags=re.S)
s=re.sub(r'<small>by <b[^>]*>螺旋通天屁</b></small>', '',s)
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
s=s.replace('<button class="ghost mini" onclick="keepaliveOne', '<details class="mi-row-menu"><summary>更多</summary><div><button class="ghost mini" onclick="keepaliveOne')
s=s.replace('<button class="ghost mini" onclick="queryQuota(\'${a.id}\', this)">额度</button>', '')
s=s.replace('<td><div class="acts">', '<td><div class="acts"><button class="ghost mini" onclick="queryQuota(\'${a.id}\', this)">查额度</button>')
s=s.replace('</div></td>\n      </tr>`;', '</div></details></div></td>\n      </tr>`;')
s=s.replace("const body = (lines.length > 1)", "const body = (lines.length > 1 || (!fromManual && window.miImportMode === 'batch'))")
s=s.replace("ckEl.value = ''; labelEl.value = '';", "ckEl.value = ''; labelEl.value = ''; if (r.count > 0) goTab('pool');")
s=s.replace('生视频是异步任务，状态会从 queued → processing → succeeded / failed。','任务会依次显示：排队中 → 生成中 → 已完成或失败。失败时可查看原因。').replace('手动导入、接口密钥与诊断工具。日常创作无需修改。','管理本地连接、接口接入与诊断工具。账号登录请前往「连接账号」。').replace('所有已生成并落盘的图片 / 视频，可直接下载或把链接给下游项目使用。','查看本地生成的图片与视频，支持预览、下载和复制链接。收藏素材请使用顶部「素材」。')
s=s.replace('</head>', '<style>'+ (base/'accounts.css').read_text()+'</style></head>')
s=s.replace('</body>', '<script>const MI_COOKIE_GUIDE='+json.dumps((base/'cookie-guide.html').read_text())+';'+(base/'accounts.js').read_text()+'</script></body>')
for root in [str(Path(os.environ.get('MUSE_APP', str(Path.home()/'Applications/Muse Infinite.app')))/'Contents/Resources/Runtime')]:
 target=Path(root+'/pool/_internal/admin.html')
 if target.parent.exists():target.write_text(s)
print('Account management layout rebuilt')
