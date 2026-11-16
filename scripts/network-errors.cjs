const fs = require('fs');
const file = __dirname + '/../web/assets/index-CA3nBMhf.js';
let source = fs.readFileSync(file, 'utf8');
const helper = `function MINetworkError(message){return typeof message==='string'&&message.includes('NetworkUnavailable:')?'生成服务连接失败。Muse 网页可访问并不代表生成连接正常；桌面端会同步系统 HTTP 代理，请稍后重试。若仍失败，请在账号管理的高级设置中检查生成代理。':message}`;
for (const expression of ['MIL_e.metadata.errorDetails', 'MIL_e.metadata?.errorDetails||MIL_r("canvas.node.failed")', 'MIL_e.errorDetails||MIL_n("canvas.node.failed")']) {
 const needle = 'children:' + expression + '}';
 if (!source.includes(needle)) throw Error('Missing error renderer: ' + expression);
 source = source.split(needle).join('title:' + expression + ',children:MINetworkError(' + expression + ')}');
}
source += '\n' + helper + '\n';
fs.writeFileSync(file, source);
