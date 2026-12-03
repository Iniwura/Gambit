/** Explicit reviewed private permit authorization. No transaction RPC, implicit
 * account request, or automatic retry. The caller must show the contract-scoped
 * one-day authorization separately from ordinary transaction review.
 */
import {getAddress} from 'ethers';
import {readArenaV4SelectedAccount} from './v4-fhe-preparation.mjs';
import {ARENA_V4_PRIVATE_RECOVERY_CONTRACT,ARENA_V4_DECRYPTION_VERIFIER,reviewArenaV4PrivatePermit,verifyArenaV4PrivatePermitSignature} from './v4-private-permit.mjs';
const check=(ok,label)=>{if(!ok)throw Error('ARENA_V4_PRIVATE_APPROVAL '+label);};
export const arenaV4PrivateActivationAvailable=ownSpent=>ownSpent===false;

/** Exact human-readable summary shown before the EIP-712 wallet request. */
export function arenaV4PermitConsentText(review){
 const payload=JSON.parse(review?.json??'null');
 const message=payload?.message,domain=payload?.domain;
 check(payload?.primaryType==='UserDecryptRequestVerification'&&
  Number(domain?.chainId)===11155111&&getAddress(review.contract)===ARENA_V4_PRIVATE_RECOVERY_CONTRACT&&
  getAddress(review.verifier)===ARENA_V4_DECRYPTION_VERIFIER&&getAddress(domain?.verifyingContract)===ARENA_V4_DECRYPTION_VERIFIER&&
  Array.isArray(message?.contractAddresses)&&message.contractAddresses.length===1&&
  getAddress(message.contractAddresses[0])===getAddress(review.contract),'permit consent summary mismatch');
 const start=Number(message.startTimestamp),days=Number(message.durationDays);
 check(Number.isSafeInteger(start)&&days===1,'permit consent duration mismatch');
 const expires=start+days*86400;
 return [
  'ZAMA PRIVATE USER-DECRYPTION PERMIT',
  '',
  'Network: Ethereum Sepolia (chain 11155111)',
  'Wallet account: '+review.actor,
  'EIP-712 type: '+payload.primaryType,
  'EIP-712 verifier: '+getAddress(domain.verifyingContract),
  'Authorized contract: '+getAddress(message.contractAddresses[0]),
  'Permit scope: all ciphertexts this wallet is ACL-authorized to decrypt in this contract; this permit is contract-scoped, NOT single-handle scoped.',
  'Application request: one encrypted GAMBIT spent-state handle belonging to this participant only. The opponent handle is not requested.',
  'Validity: one day, from '+new Date(start*1000).toISOString()+' until '+new Date(expires*1000).toISOString()+'.',
  '',
  'This is an EIP-712 signature only. It is not an on-chain transaction: no gas, ETH transfer, token transfer or contract write.',
  'The app will not store the decrypted flag or permit in browser persistence.',
  '',
  'Only continue if your wallet shows the same account, Sepolia network, verifier and authorized contract. Reject any unexpected transaction or broader scope.'
 ].join('\n');
}

export async function authorizeReviewedArenaV4Permit({wallet,review,expectedActor,expectedContract,signal,isCurrent,confirmReview}){
 const actor=getAddress(expectedActor),contract=getAddress(expectedContract);
 check(review?.actor===actor&&review.contract===contract&&contract===ARENA_V4_PRIVATE_RECOVERY_CONTRACT&&
  review.durationDays===1,'review scope mismatch');
 check(getAddress(review.verifier)===ARENA_V4_DECRYPTION_VERIFIER,'wrong pinned Zama verifier');
 check(typeof isCurrent==='function'&&typeof confirmReview==='function','review controls missing');
 const guard=()=>check(!signal?.aborted&&isCurrent(),'review no longer current');
 const fresh=()=>{
  const p=JSON.parse(review.json);
  const checked=reviewArenaV4PrivatePermit({prepared:{version:1,signerAddress:actor,eip712:p},
    actor,contract,verifier:review.verifier,now:Math.floor(Date.now()/1000)});
  check(checked.json===review.json,'review payload changed');
 };
 const account=async()=>{guard();check(await readArenaV4SelectedAccount(wallet,signal)===actor,'account changed');guard();};
 fresh();await account();
 check(await confirmReview()===true,'user declined');
 fresh();await account();
 const sig=await wallet.request({method:'eth_signTypedData_v4',params:[actor,review.json]});
 await account();
 return verifyArenaV4PrivatePermitSignature(review,sig);
}
