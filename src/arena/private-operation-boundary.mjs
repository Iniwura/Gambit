/**
 * Bounded, abortable wrapper for private recovery operations.
 * A timed-out operation may still settle internally; callers must dispose
 * the one-shot SDK/provider in finally and ignore any late result.
 */
const PREFIX='ARENA_V4_PRIVATE_OPERATION';
const LABELS=new Set([
 'wallet account check','permit preparation','wallet authorization',
 'permit registration','permit verification','private decryption'
]);
export function awaitPrivateOperation(operation,{signal,timeoutMs,label}={}){
 if(typeof operation!=='function'||!LABELS.has(label)||
   !Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>180000)
  throw Error(PREFIX+' invalid boundary');
 if(signal?.aborted)return Promise.reject(Error(PREFIX+' aborted '+label));
 return new Promise((resolve,reject)=>{
  let settled=false;
  let timer;
  const cleanup=()=>{
   if(timer!==undefined)clearTimeout(timer);
   signal?.removeEventListener('abort',onAbort);
  };
  const finish=(fn,value)=>{
   if(settled)return;
   settled=true;cleanup();fn(value);
  };
  const onAbort=()=>finish(reject,Error(PREFIX+' aborted '+label));
  signal?.addEventListener('abort',onAbort,{once:true});
  timer=setTimeout(()=>finish(reject,Error(PREFIX+' timed out '+label)),timeoutMs);
  Promise.resolve().then(()=>{
   if(settled||signal?.aborted)throw Error(PREFIX+' aborted '+label);
   return operation();
  }).then(
   value=>finish(resolve,value),
   ()=>finish(reject,Error(PREFIX+' failed '+label))
  );
 });
}
