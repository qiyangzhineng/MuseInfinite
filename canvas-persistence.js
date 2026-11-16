// Submit every changed snapshot immediately; never leave the latest edit behind a timer.
function MIWriteCanvasSnapshot(storage,key,value,onError){
 let text;try{text=JSON.stringify(value)}catch(error){onError?.(error);return Promise.resolve(false)}
 const write=()=>storage.setItem(key,text);
 const operation=MIWriteCanvasSnapshot.pending?MIWriteCanvasSnapshot.pending.then(write,write):Promise.resolve().then(write);
 MIWriteCanvasSnapshot.pending=operation;
 return operation.then(()=>{if(MIWriteCanvasSnapshot.pending===operation){MIWriteCanvasSnapshot.pending=null;globalThis.dispatchEvent?.(new CustomEvent('muse:canvas-save',{detail:{error:''}}))}return true},error=>{if(MIWriteCanvasSnapshot.pending===operation)MIWriteCanvasSnapshot.pending=null;onError?.(error);globalThis.dispatchEvent?.(new CustomEvent('muse:canvas-save',{detail:{error:'画布保存失败，请保留当前窗口并导出备份。'+(error.message||'')}}));return false});
}
if(typeof module!=='undefined')module.exports={MIWriteCanvasSnapshot};
