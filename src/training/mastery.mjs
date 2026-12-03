/** Device-local Academy mastery, explicitly NOT wallet identity or verified XP.
 * Only a small versioned milestone is saved after the player's explicit click.
 * localStorage is editable and this record is never a source of chain rewards.
 */
export const ACADEMY_MASTERY_KEY='gambit.academy.mastery.v1';
const valid=n=>n===0||n===1||n===5;
export function earnedAcademyMilestone(first,full=null){
 if(first?.mode!=='gambit-training-guide'||first.version!==1||
    first.step!=='complete'||first.completed!==true||
    first.settled?.round!==1||first.settled.lanes!==3||
    typeof first.settled.scoreline!=='string'||!/^\d{1,2} : \d{1,2}$/.test(first.settled.scoreline))return 0;
 if(full?.mode==='gambit-full-match-academy'&&full.version===1&&
    full.step==='complete'&&full.completed===true&&full.missed===false&&
    Array.isArray(full.receipts)&&full.receipts.length===5&&
    full.receipts.every((r,i)=>r?.round===i+1&&r.lanes===3)&&
    full.receipts[0].scoreline===first.settled.scoreline&&
    full.debrief?.scoreline===full.receipts[4].scoreline&&
    Array.isArray(full.debrief?.stats)&&full.debrief.stats.length===3)return 5;
 return 1;
}
export function readAcademyMastery(storage){
 const raw=storage.getItem(ACADEMY_MASTERY_KEY);
 if(raw===null)return 0;
 try{const data=JSON.parse(raw);return data?.version===1&&valid(data.rounds)?data.rounds:0;}catch{return 0;}
}
export function saveAcademyMastery(storage,first,full=null){
 const earned=earnedAcademyMilestone(first,full);
 if(!earned)throw Error('ACADEMY_MASTERY_INCOMPLETE');
 const rounds=Math.max(earned,readAcademyMastery(storage));
 storage.setItem(ACADEMY_MASTERY_KEY,JSON.stringify({version:1,rounds}));
 return rounds;
}
export function clearAcademyMastery(storage){storage.removeItem(ACADEMY_MASTERY_KEY);}
export function academyMasteryBadges(rounds){
 if(!valid(rounds))return [];
 return Object.freeze([
  ...(rounds>=1?['First tactical round']:[]),
  ...(rounds===5?['Five-round Academy graduate']:[])
 ]);
}
