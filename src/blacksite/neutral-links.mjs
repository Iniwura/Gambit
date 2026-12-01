/** Public BLACKSITE research links carry only a positive onchain mission ID.
 * No wallet address, ciphertext, proof handle or private query value is
 * allowed into a shareable URL.
 */
function safeUrl(value){
  const url=new URL(String(value));
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password)
    throw Error('BLACKSITE_LINK_UNSAFE_URL');
  return url;
}
function missionId(value){
  if(typeof value!=='bigint'||value<1n||value>2n**256n-1n)
    throw Error('BLACKSITE_LINK_INVALID_MISSION');
  return value;
}
export function neutralBlacksiteMissionLink(currentUrl,id){
  const url=safeUrl(currentUrl);url.search='';url.hash='';
  url.searchParams.set('mission',missionId(id).toString());return url.toString();
}
export function parseNeutralBlacksiteMissionLink(currentUrl){
  let url;try{url=safeUrl(currentUrl);}catch{return null;}
  const raw=url.searchParams.get('mission');
  if(!raw||!/^[1-9][0-9]*$/.test(raw))return null;
  try{return missionId(BigInt(raw));}catch{return null;}
}
