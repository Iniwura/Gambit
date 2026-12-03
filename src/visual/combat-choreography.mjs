/** Bounded local-practice combat choreography.
 * These presentation values never affect scoring or encrypted onchain state.
 */
const ROLE_MOTION=Object.freeze([
  Object.freeze({kind:'scout',advance:46,duration:170,recoil:30,tilt:5,scale:1.07}),
  Object.freeze({kind:'guardian',advance:20,duration:245,recoil:20,tilt:2,scale:1.04}),
  Object.freeze({kind:'striker',advance:62,duration:205,recoil:48,tilt:10,scale:1.10})
]);
const DRAW_MOTION=Object.freeze({
  kind:'draw',advance:14,duration:190,recoil:14,tilt:0,scale:1.02
});
export function combatChoreography(role,outcome){
  if(!Number.isInteger(role)||role<0||role>2||
     !Number.isInteger(outcome)||outcome<0||outcome>2)return null;
  return outcome===0?DRAW_MOTION:ROLE_MOTION[role];
}
