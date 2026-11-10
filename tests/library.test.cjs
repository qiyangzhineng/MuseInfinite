const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
let stored = '[]';
const context = vm.createContext({URL,localStorage:{getItem:()=>stored}});
vm.runInContext(fs.readFileSync(require.resolve('../library.js'),'utf8'),context);
const catalog = JSON.parse(fs.readFileSync(require.resolve('../web/library/templates.json'),'utf8'));
test('all bundled templates satisfy the runtime contract and local images exist', () => {
  assert.equal(context.MIValidTemplates(catalog),true);
  for (const item of catalog.items) if (item.image) assert(fs.existsSync(path.join(__dirname,'../web',item.image)));
});
test('malformed favorites recover without crashing or storing arbitrary objects', () => {
  for (const value of ['null','{}','1','"hello"','invalid']) {stored=value;assert.equal(context.MIReadFavorites().length,0)}
  stored='["a","a",4,"b"]';assert.equal(JSON.stringify(context.MIReadFavorites()),'["a","b"]');
});
test('template expansion preserves intentional empty and zero values', () => {
  assert.equal(context.MIExpand('{{a}}/{{b}}/{{c}}',{a:0,b:''}),'0//c');
});
test('invalid catalogs, duplicate IDs and unsafe resource links are rejected', () => {
  for (const value of [null,{}, {items:[null]}, {items:[{}]}, {items:[catalog.items[0],catalog.items[0]]}]) assert.equal(context.MIValidTemplates(value),false);
  const item=structuredClone(catalog.items[0]);item.sources[0].url='javascript:alert(1)';assert.equal(context.MIValidTemplates({items:[item]}),false);
});
