/** Public Arena V4 links carry only a positive onchain match ID.
 * They never carry a wallet address, ciphertext, proof, session token or
 * private tactical state. The current page's unrelated query and fragment
 * are discarded before the public link is created.
 */
// The browser reader and numeric controls intentionally use safe integers.
// Reject wider uint256 IDs here instead of creating a link the UI cannot read
// without rounding it through Number().
const ID=/^[1-9][0-9]{0,15}$/;

function positiveId(value){
  if(typeof value!=='bigint'||value<=0n||value>BigInt(Number.MAX_SAFE_INTEGER))
    throw Error('Arena V4 link requires a positive onchain match ID.');
  return value;
}

function safeUrl(currentUrl){
  const url=new URL(currentUrl);
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password)
    throw Error('Only ordinary web game URLs can become public Arena links.');
  return url;
}

export function arenaV4MatchLink(currentUrl,matchId){
  const url=safeUrl(currentUrl);
  url.search='';
  url.hash='';
  url.searchParams.set('arena',positiveId(matchId).toString());
  return url.toString();
}

/** Parse only the public `arena` query parameter from a browser URL. */
export function parseArenaV4MatchLink(currentUrl){
  const url=safeUrl(currentUrl);
  const raw=url.searchParams.get('arena');
  if(!raw||!ID.test(raw))return null;
  try{return positiveId(BigInt(raw));}catch{return null;}
}
