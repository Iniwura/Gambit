/** Explicit reviewed private permit authorization. No transaction RPC, implicit
 * account request, or automatic retry. The caller must show the contract-scoped
 * one-day authorization separately from ordinary transaction review.
 */
import {getAddress} from 'ethers';
import {readArenaV4SelectedAccount} from './v4-fhe-preparation.mjs';
import {verifyArenaV4PrivatePermitSignature} from './v4-private-permit.mjs';
const check=(ok,label)=>{if(!ok)throw Error('ARENA_V4_PRIVATE_APPROVAL '+label);};
export const arenaV4PrivateActivationAvailable=ownSpent=>ownSpent===false;
export async function authorizeReviewedArenaV4Permit({wallet,review,expectedActor,expectedContract,signal,isCurrent,confirmReview}){
 const actor=getAddress(expectedActor),contract=getAddress(expectedContract);
 check(review?.actor===actor&&review.contract===contract&&review.durationDays===1,'review scope mismatch');
 check(typeof isCurrent==='function'&&typeof confirmReview==='function','review controls missing');
 const guard=()=>check(!signal?.aborted&&isCurrent(),'review no longer current');
 const fresh=()=>{
  const p=JSON.parse(review.json);
  const start=Number(p.message?.startTimestamp);
  check(p.primaryType==='UserDecryptRequestVerification'&&
    Number(p.domain?.chainId)===11155111&&Array.isArray(p.message?.contractAddresses)&&
    p.message.contractAddresses.length===1&&getAddress(p.message.contractAddresses[0])===contract&&
    Number(p.message.durationDays)===1&&Number.isSafeInteger(start)&&
    Math.abs(Math.floor(Date.now()/1000)-start)<=120,'review expired or changed');
 };
 const account=async()=>{guard();check(await readArenaV4SelectedAccount(wallet,signal)===actor,'account changed');guard();};
 fresh();await account();
 check(await confirmReview()===true,'user declined');
 fresh();await account();
 const sig=await wallet.request({method:'eth_signTypedData_v4',params:[actor,review.json]});
 await account();
 return verifyArenaV4PrivatePermitSignature(review,sig);
}
