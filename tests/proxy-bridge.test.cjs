const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
test('macOS generation proxy follows system HTTP settings without replacing a manual proxy', {skip:process.platform!=='darwin'},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'muse-proxy-test-'));
 try {
  const main=path.join(dir,'main.swift');
  fs.writeFileSync(main,`import Foundation
assert(museSystemHTTPProxy(["HTTPEnable":1,"HTTPProxy":"127.0.0.1","HTTPPort":7900]) == "http://127.0.0.1:7900")
assert(museSystemHTTPProxy(["HTTPEnable":0,"HTTPProxy":"127.0.0.1","HTTPPort":7900]) == nil)
assert(museSystemHTTPProxy(["HTTPEnable":1,"HTTPProxy":"127.0.0.1","HTTPPort":70000]) == nil)
assert(museSystemHTTPProxy(["SOCKSEnable":1,"SOCKSProxy":"127.0.0.1","SOCKSPort":1080,"ProxyAutoConfigEnable":1]) == nil)
assert(museProxyUpdate(current:"", previous:nil, system:"http://127.0.0.1:7900") == "http://127.0.0.1:7900")
assert(museProxyUpdate(current:"manual", previous:"auto", system:"new") == nil)
assert(museProxyUpdate(current:"auto", previous:"auto", system:"new") == "new")
assert(museProxyUpdate(current:"auto", previous:"auto", system:nil) == "")
assert(museProxyUpdate(current:"same", previous:"same", system:"same") == nil)
print("proxy policy passed")`);
  const binary=path.join(dir,'test');
  execFileSync('xcrun',['swiftc',path.resolve(__dirname,'../ProxyBridge.swift'),main,'-o',binary]);
  assert.match(execFileSync(binary,{encoding:'utf8'}),/proxy policy passed/);
 } finally {fs.rmSync(dir,{recursive:true,force:true})}
});
test('image tasks can recover persisted results after the local service restarts',async()=>{
 const vm=require('node:vm'),acorn=require('acorn');
 const source=fs.readFileSync(path.resolve(__dirname,'../web/assets/index-CA3nBMhf.js'),'utf8');
 const ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'}),node=ast.body.find(n=>n.id?.name==='MIRecoverImageTask');
 let calls=0;const records=[{task:'known',kind:'image',status:'succeeded',file:'result.webp'},{task:'unsafe',kind:'image',status:'succeeded',file:'../secret'}];
 const c=vm.createContext({URL,rr:{get:async()=>{calls++;return{data:{records}}}}});vm.runInContext(source.slice(node.start,node.end),c);
 assert.equal((await c.MIRecoverImageTask({baseUrl:'http://127.0.0.1:18611/v1'},'known')).data[0].url,'http://127.0.0.1:18611/v1/media/result.webp');
 assert.equal(await c.MIRecoverImageTask({baseUrl:'http://127.0.0.1:18611/v1'},'missing'),null);
 assert.equal(await c.MIRecoverImageTask({baseUrl:'http://127.0.0.1:18611/v1'},'unsafe'),null);
 const before=calls;assert.equal(await c.MIRecoverImageTask({baseUrl:'https://external.example/v1'},'known'),null);assert.equal(calls,before);
});
