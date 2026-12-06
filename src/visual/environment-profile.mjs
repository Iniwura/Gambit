/** Original Arena environment layout and bounded ambient presentation.
 * Coordinates are presentation-only; they do not create collision or cover.
 */
export const REACTOR_PYLONS=Object.freeze([
  Object.freeze({x:609,y:346,tint:0x58e4f3}),
  Object.freeze({x:830,y:346,tint:0xfb78b0}),
  Object.freeze({x:609,y:482,tint:0x58e4f3}),
  Object.freeze({x:830,y:482,tint:0xfb78b0})
]);
export const CONDUIT_PULSE_X=Object.freeze([609,830]);
export function ambientMotionEnabled(prefersReducedMotion){
  return prefersReducedMotion!==true;
}
