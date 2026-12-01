import test from 'node:test';
import assert from 'node:assert/strict';
import {ACADEMY_MASTERY_KEY,earnedAcademyMilestone,readAcademyMastery,saveAcademyMastery,clearAcademyMastery,academyMasteryBadges} from '../src/training/mastery.mjs';
const first={mode:'gambit-training-guide',version:1,step:'complete',completed:true,settled:{round:1,lanes:3,scoreline:'1 : 2'}};
const full={mode:'gambit-full-match-academy',version:1,step:'complete',completed:true,missed:false,receipts:Array.from({length:5},(_,i)=>({round:i+1,lanes:3,scoreline:'1 : 2'})),debrief:{scoreline:'1 : 2',stats:[{},{},{}]}};
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
test('incomplete training cannot save a local milestone',()=>{
 const s=storage();
 assert.equal(earnedAcademyMilestone(null,full),0);
 assert.throws(()=>saveAcademyMastery(s,{...first,completed:false}),/INCOMPLETE/);
 assert.equal(s.getItem(ACADEMY_MASTERY_KEY),null);
});
test('full mastery is monotonic and saves only an allowlisted local milestone',()=>{
 const s=storage();
 assert.equal(saveAcademyMastery(s,first),1);
 assert.equal(saveAcademyMastery(s,first,full),5);
 assert.equal(saveAcademyMastery(s,first),5);
 assert.deepEqual(JSON.parse(s.getItem(ACADEMY_MASTERY_KEY)),{version:1,rounds:5});
 assert.deepEqual(academyMasteryBadges(readAcademyMastery(s)),['First tactical round','Five-round Academy graduate']);
 clearAcademyMastery(s);assert.equal(readAcademyMastery(s),0);
});
test('invalid full completion or corrupted storage never invents a graduate badge',()=>{
 assert.equal(earnedAcademyMilestone(first,{...full,missed:true}),1);
 assert.equal(earnedAcademyMilestone(first,{...full,receipts:full.receipts.slice(0,4)}),1);
 const s=storage();s.setItem(ACADEMY_MASTERY_KEY,'{"version":1,"rounds":99}');
 assert.equal(readAcademyMastery(s),0);assert.deepEqual(academyMasteryBadges(99),[]);
 s.setItem(ACADEMY_MASTERY_KEY,'invalid');assert.equal(readAcademyMastery(s),0);
});
