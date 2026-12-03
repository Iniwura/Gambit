/**
 * GAMBIT live v2 inspection, entirely public and read-only.
 * No signer, private key, wallet connection, FHE input, or transaction.
 * Throws on ANY disagreement between immutable deploy evidence and public RPC.
 */
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {JsonRpcProvider, Interface, formatEther, getAddress, keccak256} from 'ethers';
import {ARCHIVE_READ_ENDPOINTS} from './readonly-provider-policy.mjs';

const ABI=new Interface([
  'function nextSquadId() view returns (uint256)',
  'function nextDuelId() view returns (uint256)'
]);
const CHAIN=11155111n;

function requireMatch(actual,expected,label){
  if(String(actual).toLowerCase()!==String(expected).toLowerCase())
    throw Error(label+' mismatches the approved SquadGambit deployment manifest.');
}

export async function verifySquadLiveReadOnly(provider,manifest){
  if(manifest?.contract!=='SquadGambit'||manifest.chainId!==Number(CHAIN))
    throw Error('Unexpected SquadGambit deployment manifest/chain.');
  const address=getAddress(manifest.contractAddress);
  const deployer=getAddress(manifest.deployer);
  if(!/^0x[a-fA-F0-9]{64}$/.test(manifest.txHash)||
     !/^0x[a-fA-F0-9]{64}$/.test(manifest.runtimeKeccak256))
    throw Error('Invalid public deployment evidence.');

  const reportedChain=await provider.send('eth_chainId',[]);
  if(typeof reportedChain!=='string'||BigInt(reportedChain)!==CHAIN)
    throw Error('Read-only RPC is not Ethereum Sepolia 11155111.');

  const [transaction,receipt,code]=await Promise.all([
    provider.getTransaction(manifest.txHash),
    provider.getTransactionReceipt(manifest.txHash),
    provider.getCode(address)
  ]);
  if(!transaction)
    throw Error('SQUAD_LIVE_PROVIDER_INCOMPLETE deployment transaction unavailable');
  if(!receipt)
    throw Error('SQUAD_LIVE_PROVIDER_INCOMPLETE deployment receipt unavailable');
  if(typeof code!=='string')
    throw Error('SQUAD_LIVE_PROVIDER_INCOMPLETE runtime response unavailable');
  if(code==='0x')
    throw Error('Pinned SquadGambit address has no deployed runtime.');
  if(transaction.to!==null||receipt.to!==null||receipt.status!==1)
    throw Error('Deployment transaction was not a successful contract creation.');
  requireMatch(transaction.hash,manifest.txHash,'Deployment tx hash');
  requireMatch(transaction.from,deployer,'Transaction sender');
  requireMatch(receipt.from,deployer,'Receipt sender');
  requireMatch(receipt.contractAddress,address,'Created contract');
  if(receipt.blockNumber!==manifest.blockNumber)
    throw Error('Deployment receipt block differs from manifest.');
  if(receipt.gasUsed.toString()!==manifest.actualGasUsed)
    throw Error('Deployment receipt gas differs from manifest.');
  const actualBytes=(code.length-2)/2;
  if(actualBytes!==manifest.runtimeBytes)
    throw Error('Deployed runtime length differs from manifest.');
  const actualHash=keccak256(code);
  requireMatch(actualHash,manifest.runtimeKeccak256,'Deployed runtime hash');

  const counterCall=async name=>{
    const result=await provider.call({to:address,data:ABI.encodeFunctionData(name,[])});
    const decoded=ABI.decodeFunctionResult(name,result);
    return BigInt(decoded[0]);
  };
  const [squadCount,duelCount]=await Promise.all([
    counterCall('nextSquadId'),counterCall('nextDuelId')
  ]);

  const feeWei=receipt.gasPrice===null||receipt.gasPrice===undefined
    ?null:receipt.gasUsed*receipt.gasPrice;
  return {
    scope:'UNSIGNED READ-ONLY PUBLIC-RPC; NO WALLET / NO TRANSACTION',
    network:'Ethereum Sepolia',chainId:Number(CHAIN),
    contract:'SquadGambit',contractAddress:address,publicDeployer:deployer,
    deploymentTx:manifest.txHash,blockNumber:receipt.blockNumber,
    runtimeBytes:actualBytes,runtimeKeccak256:actualHash,
    gasUsed:receipt.gasUsed.toString(),
    actualDeploymentFeeWei:feeWei?.toString()??null,
    actualDeploymentFeeSepoliaETH:feeWei===null?null:formatEther(feeWei),
    nextSquadId:squadCount.toString(),nextDuelId:duelCount.toString(),
    thisCheckProvesEncryptedMatch:false,liveHcuMeasured:false,transactionSent:false
  };
}

function evidenceSnapshot(p){
  return JSON.stringify({
    chainId:p.chainId,contractAddress:p.contractAddress.toLowerCase(),
    publicDeployer:p.publicDeployer.toLowerCase(),deploymentTx:p.deploymentTx.toLowerCase(),
    blockNumber:p.blockNumber,runtimeBytes:p.runtimeBytes,
    runtimeKeccak256:p.runtimeKeccak256.toLowerCase(),gasUsed:p.gasUsed,
    actualDeploymentFeeWei:p.actualDeploymentFeeWei,
    nextSquadId:p.nextSquadId,nextDuelId:p.nextDuelId
  });
}
export async function verifySquadLiveReadOnlyFromProviders(entries,manifest){
  if(!Array.isArray(entries)||entries.length<2||
    new Set(entries.map(x=>x?.id)).size!==entries.length||
    new Set(entries.map(x=>x?.provider)).size!==entries.length)
    throw Error('Two distinct independent read-only providers required.');
  const verified=[],incomplete=[];
  for(const entry of entries){
    if(!entry||typeof entry.id!=='string'||!entry.id||!entry.provider)
      throw Error('Invalid read-only provider entry.');
    try{
      const proof=await verifySquadLiveReadOnly(entry.provider,manifest);
      if(verified.length&&evidenceSnapshot(proof)!==evidenceSnapshot(verified[0].proof))
        throw Error('SQUAD_LIVE_READONLY_INVALID independent provider evidence disagreement');
      verified.push({id:entry.id,proof});
      if(verified.length===2)break;
    }catch(error){
      const message=error instanceof Error?error.message:String(error);
      const code=Number(error?.error?.code??error?.code??error?.info?.error?.code);
      const providerMessage=[error?.message,error?.error?.message,error?.info?.error?.message]
        .filter(value=>typeof value==='string').join(' ').toLowerCase();
      const archiveUnavailable=code===4444&&providerMessage.includes('pruned history unavailable');
      if(message.startsWith('SQUAD_LIVE_PROVIDER_INCOMPLETE ')||archiveUnavailable){
        incomplete.push(entry.id);
        continue;
      }
      throw error;
    }
  }
  if(verified.length!==2)
    throw Error('Fewer than two independent providers verified the SquadGambit deployment.');
  return Object.freeze({...verified[0].proof,independentProviderCount:2,
    independentProviders:Object.freeze(verified.map(x=>x.id)),
    incompleteProviders:Object.freeze(incomplete),readOnly:true});
}

async function main(){
  const manifest=JSON.parse(await readFile(
    new URL('../fhe/deployments/sepolia-squad.json',import.meta.url),'utf8'));
  // A preferred operator endpoint is tried first, then independent public archives.
  const preferred=process.env.GAMBIT_SEPOLIA_RPC_READONLY;
  const endpoints=[...new Set([...(preferred?[preferred]:[]),...ARCHIVE_READ_ENDPOINTS])];
  const entries=[],seenHosts=new Set();
  for(const url of endpoints){
    const host=new URL(url).hostname;
    if(seenHosts.has(host))continue;
    seenHosts.add(host);entries.push({id:host,provider:new JsonRpcProvider(url)});
  }
  try{
    console.log('SQUAD_LIVE_READONLY '+JSON.stringify(
      await verifySquadLiveReadOnlyFromProviders(entries,manifest)));
  }finally{for(const entry of entries)entry.provider.destroy();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(error=>{
    console.error('SQUAD_LIVE_READONLY_FAILED '+(error instanceof Error?error.message:'Unknown error'));
    process.exitCode=1;
  });
}
