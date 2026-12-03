/** Read a pinned research deployment through two independent providers.
 * Each reader validates its own canonical block and runtime; this adds
 * cross-provider semantic agreement before state drives a review.
 */
import {readArenaV4PublicMatch} from '../arena/v4-public-match-reader.mjs';
import {readNeutralBlacksiteMission} from '../blacksite/neutral-public-mission-reader.mjs';
const check=(ok,label)=>{if(!ok)throw Error('PUBLIC_STATE_CORROBORATION '+label)};
const stable=({blockTag,blockHash,...state})=>JSON.stringify(state);
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase();
function list(providers){
 check(Array.isArray(providers)&&providers.length===2&&providers[0]!==providers[1],
  'two independent providers required');
 return providers;
}
export function corroboratePublicSnapshots(snapshots){
 check(Array.isArray(snapshots)&&snapshots.length===2,'two snapshots required');
 check(stable(snapshots[0])===stable(snapshots[1]),'provider state disagreement');
 const [a,b]=snapshots;
 check(Number.isSafeInteger(a.blockTag)&&Number.isSafeInteger(b.blockTag)&&
  a.blockTag>=0&&b.blockTag>=0&&typeof a.blockHash==='string'&&typeof b.blockHash==='string',
  'block identity');
 check(a.blockTag!==b.blockTag||equal(a.blockHash,b.blockHash),'same-height fork disagreement');
 return snapshots[0];
}
export async function readCorroboratedArenaV4(providers,manifest,matchId,options={}){
 const ps=list(providers);
 return corroboratePublicSnapshots(await Promise.all(ps.map(provider=>readArenaV4PublicMatch(provider,manifest,matchId,options))));
}
export async function readCorroboratedNeutralBlacksite(providers,manifest,missionId,options={}){
 const ps=list(providers);
 return corroboratePublicSnapshots(await Promise.all(ps.map(provider=>readNeutralBlacksiteMission(provider,manifest,missionId,options))));
}
