const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'web/assets/index-CA3nBMhf.js'), 'utf8');
const ast = acorn.parse(source, {ecmaVersion:'latest', sourceType:'module'});
const functions = ast.body.filter(x => x.type === 'FunctionDeclaration').map(x => x.id.name);
for (const name of ['MICommands','MIAccounts','MILibrary','MITemplateDetail','MIReadFavorites','MIValidTemplates','MIUseReferences','MIRestoreReferences','MIImportReferences','MIDeleteRecords']) {
  assert.equal(functions.filter(x => x === name).length, 1, `${name} must exist once`);
}
assert(source.includes('{path:"/accounts",element:h.jsx(MIAccounts,{})}'));
assert(source.includes('{path:"/templates",element:h.jsx(MILibrary,{})}'));
assert(source.includes('window.museNavigate=navigate'));
for (const kind of ['image','video']) {
  assert(source.includes(`MIUsePromptStatus(u,'muse-infinite:draft:${kind}')`), `Missing ${kind} draft persistence`);
}
assert.equal(fs.readFileSync(path.join(root,'web/desktop.css'),'utf8'),fs.readFileSync(path.join(root,'desktop.css'),'utf8'));
if (process.argv[2]) {
  const admin = fs.readFileSync(process.argv[2],'utf8');
  const scripts = [...admin.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
  assert(scripts.length > 0);
  for (const match of scripts) acorn.parse(match[1], {ecmaVersion:'latest'});
  assert(admin.includes('data-account-id="${esc(a.id)}"'));
  assert(admin.includes('${MIAccountActions(a)}'));
  assert(!admin.includes("onclick=\"renameAcc('"));
  assert(!admin.includes("api('/admin/update/upgrade'"));
  assert(admin.includes('function MIParseCookies'));
}
console.log('Verified frontend syntax, routes, native navigation, drafts, styles and account handlers.');
