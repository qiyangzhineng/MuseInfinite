const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {MIParseCookies, MIAccountState} = require('../account-logic.js');
const cookie = 'hatch_sess=test-session; hatch_vml=test-vml==; other=value';
test('single Cookie accepts a copied header and preserves equals in values', () => {
  const [result] = MIParseCookies('Cookie: '+cookie, false, ' O\'Brien ');
  assert.equal(result.label, "O'Brien"); assert.equal(result.cookie_header, cookie);
});
test('batch supports one line, CRLF and non-Latin labels', () => {
  assert.equal(MIParseCookies('测试 | '+cookie, true).length, 1);
  const result = MIParseCookies('一 | '+cookie+'\r\n二 | '+cookie.replace('test-session','another'), true);
  assert.equal(result.length,2); assert.equal(result[1].label,'二');
});
test('invalid or duplicate accounts are rejected before network requests', () => {
  for (const raw of ['', 'curl https://example.com', '[{}]', 'Set-Cookie: '+cookie, 'hatch_sess=x', 'hatch_sess=...; hatch_vml=…', cookie+'; hatch_sess=other']) {
    assert.throws(()=>MIParseCookies(raw,false));
  }
  assert.throws(()=>MIParseCookies(cookie+'\n'+cookie,false));
  assert.throws(()=>MIParseCookies('一 | '+cookie+'\n二 | '+cookie,true));
  assert.throws(()=>MIParseCookies(cookie,true));
});
test('account filters use structured health, expiry and restriction flags', () => {
  const healthy = {id:'1',label:'异常 已禁用',enabled:true,ok:true,essential_ok:true,expires_at:200};
  assert.equal(MIAccountState(healthy,{},100),'ok');
  assert.equal(MIAccountState({...healthy,enabled:false},{},100),'off');
  assert.equal(MIAccountState(healthy,{},201),'bad');
  assert.equal(MIAccountState({...healthy,essential_ok:false},{},100),'bad');
  assert.equal(MIAccountState(healthy,{'1':'over_cap'},100),'bad');
});
test('partial import retains the failed and unsubmitted rows; duplicate clicks are ignored', async () => {
  const elements = {newLabel:{value:''},newCookie:{value:'一 | '+cookie+'\n二 | '+cookie.replace('test-session','two')+'\n三 | '+cookie.replace('test-session','three')},'mi-import-result':{hidden:true,textContent:''},poolBody:{addEventListener(){}}};
  const button = {disabled:false}; let calls=0, tab='connect', release;
  const first = new Promise(resolve=>release=resolve);
  const context = vm.createContext({MIParseCookies,window:{miImportMode:'batch'},document:{getElementById:id=>elements[id],addEventListener(){},querySelectorAll:()=>[button]},$:id=>elements[id],toast(){},loadPool:async()=>{},goTab:name=>tab=name,api:async()=>{calls++;if(calls===1){await first;return {count:1}}throw Error('offline')}});
  vm.runInContext(fs.readFileSync(require.resolve('../account-hardening.js'),'utf8'),context);
  const pending = context.addAccount(false);
  await context.addAccount(false); assert.equal(calls,1); assert.equal(button.disabled,true); assert.equal(elements.newCookie.readOnly,true);
  release(); await pending;
  assert.equal(calls,2); assert.equal(tab,'connect'); assert.equal(button.disabled,false); assert.equal(elements.newCookie.readOnly,undefined);
  assert.equal(elements.newCookie.value.split('\n').length,2);
  assert(elements.newCookie.value.startsWith('二 |'));
  assert.match(elements['mi-import-result'].textContent,/1 \/ 3/);
});
test('account labels never become inline JavaScript handlers', () => {
  const context=vm.createContext({document:{getElementById:()=>({addEventListener(){}}),addEventListener(){}},esc:value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))});
  vm.runInContext(fs.readFileSync(require.resolve('../account-hardening.js'),'utf8'),context);
  const html=context.MIAccountActions({id:'one',label:'\'"><img src=x onerror=alert(1)>',enabled:true});
  assert(!html.includes('onclick='));assert(!html.includes('<img'));assert(html.includes('&lt;img'));
});
