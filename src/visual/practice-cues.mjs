/** Original procedural sound effects. No recorded assets or external media. */
const note=(type,from,to,duration,volume,delay=0)=>Object.freeze({type,from,to,duration,volume,delay});
const CUES=Object.freeze({
 lock:Object.freeze([note('triangle',380,190,.14,.14),note('sine',740,480,.11,.07,.07)]),
 scout:Object.freeze([note('sine',420,910,.13,.10),note('triangle',860,510,.16,.08,.11)]),
 guardian:Object.freeze([note('triangle',135,66,.24,.15),note('sine',330,115,.19,.09)]),
 striker:Object.freeze([note('sawtooth',270,76,.18,.10),note('triangle',145,48,.20,.12,.05)]),
 draw:Object.freeze([note('sine',235,195,.18,.10),note('sine',310,260,.18,.07)]),
 reactor:Object.freeze([note('sine',95,175,.26,.13),note('triangle',220,330,.22,.08,.14)]),
 victory:Object.freeze([note('sine',440,520,.22,.09),note('triangle',630,780,.3,.09,.16)]),
 defeat:Object.freeze([note('triangle',300,185,.22,.09),note('sine',170,95,.32,.08,.16)])
});
export function practiceSoundCue(name){
 return Object.hasOwn(CUES,name)?CUES[name]:Object.freeze([]);
}
export function practiceImpactCue(role,outcome){
 if(![0,1,2].includes(role)||![0,1,2].includes(outcome))return null;
 return outcome===0?'draw':['scout','guardian','striker'][role];
}
