/** Pure, bounded presentation parameters for local-practice lane resolution.
 * These values never affect combat rules, scores, or encrypted onchain results.
 */
const ROLE_MOTION=Object.freeze([
 Object.freeze({kind:'scout',advance:46,duration:170,recoil:32,tilt:6,scale:1.07}),
 Object.freeze({kind:'guardian',advance:20,duration:245,recoil:22,tilt:3,scale:1.04}),
 Object.freeze({kind:'striker',advance:66,duration:205,recoil:50,tilt:11,scale:1.10})
]);
const DRAW_MOTION=Object.freeze({
 kind:'draw',advance:14,duration:190,recoil:14,tilt:0,scale:1.02
});
export function combatChoreography(role,outcome){
 if(!Number.isInteger(role)||role<0||role>2||
    !Number.isInteger(outcome)||outcome<0||outcome>2)return null;
 return outcome===0?DRAW_MOTION:ROLE_MOTION[role];
}
