/**
 * Public-only post-transaction recovery for GAMBIT's first invited squad.
 * This is deliberately safe to run after a browser reports an error:
 * it never connects to wallets, checks balances, signs, retries, or sends.
 */
import {JsonRpcProvider,Interface,getAddress,keccak256,formatEther,zeroPadValue,toBeHex}
  from 'ethers';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {FIRST_SEAL} from './verify-first-squad-seal-readonly.mjs';
import {ARCHIVE_READ_ENDPOINTS} from './readonly-provider-policy.mjs';

const ABI=new Interface([
  'function nextDuelId() view returns (uint256)',
  'function squadStatus(uint256 id) view returns (address owner,address allowedOpponent,bool active,bool claimed)',
  'function duelForSquad(uint256 id) view returns (uint256)',
  'function duelStatus(uint256 id) view returns (uint256 squadId,address challenger,bool submitted,bool resolved,bool finalized,bool expired,uint8 packedScore,uint64 openedAt)',
  'function openDuel(uint256 squadId) returns (uint256 duelId)',
  'event DuelOpened(uint256 indexed duelId,uint256 indexed squadId,address indexed challenger)'
]);
const equal=(a,b)=>getAddress(a)===getAddress(b);
const ensure=(condition,message)=>{
  if(!condition)throw Error('FIRST_DUEL_READONLY_INVALID '+message);
};
const MAX_LOG_RANGE_REQUESTS=256;
const isMaximumLogRangeError=error=>{
  const code=Number(error?.error?.code??error?.code??error?.info?.error?.code);
  const messages=[error?.message,error?.error?.message,error?.info?.error?.message]
    .filter(value=>typeof value==='string').join(' ').toLowerCase();
  return (code===-32701&&messages.includes('maximum block range'))||
    (code===-32012&&messages.includes('getlogs request exceeded max allowed range'))||
    (code===-32005&&messages.includes('log response size exceeded'))||
    (code===-32602&&messages.includes('eth_getlogs is limited'));
};

/**
 * Some Sepolia public RPCs reject eth_getLogs ranges above 50,000 blocks.
 * Split only this explicit provider limit, retain topic/address filters,
 * preserve block ordering and enforce a hard request budget. No other
 * provider error is retried or transformed.
 */
export async function getLogsWithRangeFallback(provider,request,
  budget={remaining:MAX_LOG_RANGE_REQUESTS}){
  const from=Number(request.fromBlock),to=Number(request.toBlock);
  ensure(Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&from<=to,
    'invalid log range');
  ensure(budget&&Number.isSafeInteger(budget.remaining)&&budget.remaining>0,
    'log range request budget exhausted');
  budget.remaining--;
  try{
    const logs=await provider.getLogs(request);
    ensure(Array.isArray(logs),'invalid log response');
    return logs;
  }catch(error){
    if(!isMaximumLogRangeError(error)||from>=to)throw error;
    const middle=Math.floor((from+to)/2);
    const left=await getLogsWithRangeFallback(provider,
      {...request,fromBlock:from,toBlock:middle},budget);
    const right=await getLogsWithRangeFallback(provider,
      {...request,fromBlock:middle+1,toBlock:to},budget);
    return [...left,...right];
  }
}

const readAt=async(provider,address,block,name,args=[])=>{
  const encoded=ABI.encodeFunctionData(name,args);
  const raw=await provider.call({to:address,data:encoded,blockTag:block});
  return ABI.decodeFunctionResult(name,raw);
};

export async function recoverFirstDuelPublic(provider,manifest,expected=FIRST_SEAL){
  ensure(manifest?.chainId===11155111&&manifest.contract==='SquadGambit','manifest');
  const address=getAddress(manifest.contractAddress);
  ensure(BigInt(await provider.send('eth_chainId',[]))===11155111n,'network');
  const block=await provider.getBlock('latest');
  ensure(block&&block.number>=expected.block,'latest block');
  const runtime=await provider.getCode(address,block.number);
  ensure(runtime!=='0x'&&
    keccak256(runtime).toLowerCase()===manifest.runtimeKeccak256.toLowerCase()&&
    (runtime.length-2)/2===manifest.runtimeBytes,'contract runtime');

  const [squad,index,latestDuelId]=await Promise.all([
    readAt(provider,address,block.number,'squadStatus',[expected.squadId]),
    readAt(provider,address,block.number,'duelForSquad',[expected.squadId]),
    readAt(provider,address,block.number,'nextDuelId')
  ]);
  ensure(equal(squad.owner,expected.owner),'squad owner');
  ensure(equal(squad.allowedOpponent,expected.challenger),'invited wallet');
  ensure(squad.active===true,'squad inactive');
  const indexedDuel=BigInt(index[0]);
  const latestCount=BigInt(latestDuelId[0]);
  ensure(indexedDuel<=latestCount,'duel index greater than counter');

  const topicId=zeroPadValue(toBeHex(1n),32);
  const eventInfo=ABI.getEvent('DuelOpened');
  const entries=await getLogsWithRangeFallback(provider,{
    address,
    fromBlock:expected.block,
    toBlock:block.number,
    topics:[eventInfo.topicHash,topicId,topicId,
      zeroPadValue(expected.challenger,32)]
  });
  ensure(entries.length<=1,'duplicate one-use duel events');

  if(indexedDuel===0n){
    ensure(!squad.claimed&&entries.length===0,'claimed squad but missing duel index');
    return {
      state:'NOT_OPENED',chainId:11155111,squadId:'1',
      openDuelTransactionHash:null,duelId:null,
      claimed:false,submitted:false,
      latestBlock:block.number,
      balanceQueried:false,signed:false,transactionSent:false,
      instruction:'DO NOT RETRY BASED ON THE BROWSER ERROR ALONE; check wallet activity and network receipts first.'
    };
  }
  ensure(indexedDuel===1n&&entries.length===1,'unexpected or missing first DuelOpened event');
  ensure(squad.claimed===true,'squad not claimed');
  const entry=entries[0];
  const decoded=ABI.parseLog({topics:entry.topics,data:entry.data});
  ensure(decoded?.name==='DuelOpened'&&BigInt(decoded.args.duelId)===1n&&
    BigInt(decoded.args.squadId)===1n&&
    equal(decoded.args.challenger,expected.challenger),'decoded event');
  const [receipt,tx,duel]=await Promise.all([
    provider.getTransactionReceipt(entry.transactionHash),
    provider.getTransaction(entry.transactionHash),
    readAt(provider,address,block.number,'duelStatus',[1n])
  ]);
  if(!receipt)throw Error('FIRST_DUEL_READONLY_PROVIDER_INCOMPLETE missing opening receipt');
  ensure(receipt.status===1,'opening receipt status');
  if(!tx)throw Error('FIRST_DUEL_READONLY_PROVIDER_INCOMPLETE missing opening transaction');
  ensure(receipt.blockHash===entry.blockHash&&tx.blockHash===entry.blockHash,'canonical event block');
  ensure(equal(receipt.to,address)&&equal(receipt.from,expected.challenger),'receipt addresses');
  ensure(equal(tx.to,address)&&equal(tx.from,expected.challenger),'sender and contract');
  ensure(tx.value===0n,'ETH transferred');
  const parsed=ABI.parseTransaction({data:tx.data,value:tx.value});
  ensure(parsed?.name==='openDuel'&&BigInt(parsed.args.squadId)===1n,'openDuel(1) selector');
  ensure(BigInt(duel.squadId)===1n&&equal(duel.challenger,expected.challenger),
    'canonical duel identity');
  const openedAt=BigInt(duel.openedAt);
  ensure(openedAt>0n,'missing timestamp');
  const deadline=openedAt+86400n;
  const realFee=receipt.gasUsed*receipt.gasPrice;
  return {
    state:'OPENED_ONCHAIN',chainId:11155111,
    squadId:'1',duelId:'1',
    openDuelTransactionHash:entry.transactionHash,openingBlock:entry.blockNumber,
    owner:getAddress(expected.owner),challenger:getAddress(expected.challenger),
    claimed:true,submitted:Boolean(duel.submitted),
    resolved:Boolean(duel.resolved),finalized:Boolean(duel.finalized),
    expired:Boolean(duel.expired),
    openedAtUnixSeconds:openedAt.toString(),
    submissionDeadlineUnixSeconds:deadline.toString(),
    submissionDeadlineUtc:new Date(Number(deadline)*1000).toISOString(),
    submissionWindowOpen:!duel.submitted&&!duel.expired&&
      BigInt(block.timestamp)<=deadline,
    gasUsed:receipt.gasUsed.toString(),
    actualFeeWei:realFee.toString(),
    actualFeeSepoliaETH:formatEther(realFee),
    underApprovedOpenCap:realFee<=200000000n,
    latestBlock:block.number,
    balanceQueried:false,signed:false,transactionSent:false,
    warning:duel.finalized
      ? 'Duel #1 is already submitted, resolved and finalized. Do not open or submit again.'
      : duel.resolved
        ? 'Duel #1 is resolved but not finalized. Do not open or resubmit; verify finalization separately.'
        : duel.submitted
          ? 'Duel #1 has been submitted. Do not open or resubmit; verify the pending resolution.'
          : duel.expired
            ? 'Duel #1 submission window has expired. Do not open or submit again.'
            : 'The approved one-use opening transaction has been consumed. The 24h challenger submission requires fresh authorization.'
  };
}

const evidenceSnapshot=result=>JSON.stringify({
  state:result.state,chainId:result.chainId,squadId:result.squadId,duelId:result.duelId,
  openDuelTransactionHash:result.openDuelTransactionHash?.toLowerCase()??null,
  openingBlock:result.openingBlock??null,
  owner:result.owner?.toLowerCase()??null,
  challenger:result.challenger?.toLowerCase()??null,
  claimed:result.claimed,submitted:result.submitted,resolved:result.resolved,
  finalized:result.finalized,expired:result.expired,
  openedAtUnixSeconds:result.openedAtUnixSeconds??null,
  submissionDeadlineUnixSeconds:result.submissionDeadlineUnixSeconds??null,
  gasUsed:result.gasUsed??null,actualFeeWei:result.actualFeeWei??null
});

export async function recoverFirstDuelPublicFromProviders(providerEntries,manifest,
  expected=FIRST_SEAL){
  ensure(Array.isArray(providerEntries)&&providerEntries.length>=2,
    'two independent read-only providers required');
  const verified=[],incomplete=[];
  for(const entry of providerEntries){
    ensure(entry&&typeof entry.id==='string'&&entry.id.length>0&&entry.provider,
      'invalid provider entry');
    try{
      const result=await recoverFirstDuelPublic(entry.provider,manifest,expected);
      if(verified.length&&evidenceSnapshot(result)!==evidenceSnapshot(verified[0].result))
        throw Error('FIRST_DUEL_READONLY_INVALID independent provider evidence disagreement');
      verified.push({id:entry.id,result});
      if(verified.length===2)break;
    }catch(error){
      const message=error instanceof Error?error.message:String(error);
      const providerCode=Number(error?.error?.code??error?.code??error?.info?.error?.code);
      const providerMessage=[error?.message,error?.error?.message,error?.info?.error?.message]
        .filter(value=>typeof value==='string').join(' ').toLowerCase();
      const archiveUnavailable=providerCode===4444&&
        providerMessage.includes('pruned history unavailable');
      if(message.startsWith('FIRST_DUEL_READONLY_PROVIDER_INCOMPLETE ')||archiveUnavailable){
        incomplete.push({id:entry.id,reason:archiveUnavailable
          ? 'provider reports pruned historical logs' : message});
        continue;
      }
      throw error;
    }
  }
  ensure(verified.length===2,'fewer than two independent providers verified the canonical receipt');
  return Object.freeze({
    ...verified[0].result,
    independentProviderCount:2,
    independentProviders:Object.freeze(verified.map(entry=>entry.id)),
    incompleteProviders:Object.freeze(incomplete.map(entry=>entry.id)),
    readOnly:true
  });
}

async function main(){
  const manifest=JSON.parse(await readFile(
    new URL('../fhe/deployments/sepolia-squad.json',import.meta.url),'utf8'));
  const preferred=process.env.GAMBIT_SEPOLIA_RPC_READONLY;
  const endpoints=preferred
    ? [preferred,...ARCHIVE_READ_ENDPOINTS.filter(url=>url!==preferred)]
    : [...ARCHIVE_READ_ENDPOINTS];
  const providers=endpoints.map(url=>({id:new URL(url).hostname,
    provider:new JsonRpcProvider(url)}));
  try{
    const result=await recoverFirstDuelPublicFromProviders(providers,manifest);
    console.log('FIRST_DUEL_PUBLIC_RECOVERY '+JSON.stringify(result));
  }finally{
    for(const entry of providers)entry.provider.destroy();
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(error=>{
    console.error('FIRST_DUEL_PUBLIC_RECOVERY_FAILED '+
      (error instanceof Error?error.message:'unknown'));
    process.exitCode=1;
  });
