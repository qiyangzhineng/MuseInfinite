const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),acorn=require('acorn');
test('lazy UI chunks resolve their imports inside the packaged frontend',()=>{
 const root=path.resolve(__dirname,'../web/assets');
 for(const file of fs.readdirSync(root).filter(x=>x.endsWith('.js'))){
  const ast=acorn.parse(fs.readFileSync(path.join(root,file),'utf8'),{ecmaVersion:'latest',sourceType:'module'});
  for(const node of ast.body)if(node.type==='ImportDeclaration'&&node.source.value.startsWith('.'))assert(fs.existsSync(path.resolve(root,node.source.value)),`${file}: missing ${node.source.value}`);
 }
});
