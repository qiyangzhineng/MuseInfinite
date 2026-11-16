// Serialized, coalescing draft writes. A late response must never erase newer edits.
class CommerceDraftQueue {
 constructor(send,changed=()=>{}){this.send=send;this.changed=changed;this.items=new Map()}
 edit(id,value){const s=this.items.get(id)||{version:0,saved:0,pending:null,error:''};s.value=JSON.parse(JSON.stringify(value));s.version++;s.error='';this.items.set(id,s);this.changed(id,s);return s}
 dirty(id){const s=this.items.get(id);return !!s&&s.version>s.saved}
 async flush(id){const s=this.items.get(id);if(!s)return;if(s.pending){await s.pending;return this.flush(id)}
  if(s.saved>=s.version)return;
  s.pending=(async()=>{while(s.saved<s.version){const v=s.version,value=JSON.parse(JSON.stringify(s.value));try{await this.send(id,value);s.saved=v;s.error='';this.changed(id,s)}catch(e){s.error=e.message;this.changed(id,s);throw e}}})();
  try{await s.pending}finally{s.pending=null}
 }
}
if(typeof module!=='undefined')module.exports={CommerceDraftQueue};
