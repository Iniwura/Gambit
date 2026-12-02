import {practiceSoundCue} from './practice-cues.mjs';

/** Opt-in, device-local session audio. Never starts a context on page load,
 * never fetches sound files, and never participates in game or wallet logic. */
let context:AudioContext|null=null,master:GainNode|null=null,enabled=false,request=0;
const buttons:HTMLButtonElement[]=[];
function refresh(){
 for(const button of buttons){
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'SOUND ON':'SOUND OFF';
 }
}
export function reducedMotion(){
 return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export function playPracticeCue(name:string){
 if(!enabled||!context||!master||context.state!=='running'||document.hidden||document.body.dataset.gambitFeatureOverlay)return;
 try{
  const ctx=context,output=master;
  for(const n of practiceSoundCue(name)){
   const t=ctx.currentTime+n.delay;
   const oscillator=ctx.createOscillator(),gain=ctx.createGain();
   oscillator.type=n.type as OscillatorType;
   oscillator.frequency.setValueAtTime(n.from,t);
   oscillator.frequency.exponentialRampToValueAtTime(n.to,t+n.duration);
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.linearRampToValueAtTime(n.volume,t+.018);
   gain.gain.exponentialRampToValueAtTime(.0001,t+n.duration);
   oscillator.connect(gain);gain.connect(output);
   oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
   oscillator.start(t);oscillator.stop(t+n.duration+.012);
  }
 }catch{/* Audio availability cannot affect gameplay. */}
}
async function toggle(){
 const epoch=++request;
 if(enabled){
  enabled=false;
  if(master&&context)master.gain.setValueAtTime(0,context.currentTime);
  refresh();return;
 }
 try{
  if(!context){
   if(typeof AudioContext!=='function')return;
   context=new AudioContext();
   master=context.createGain();master.gain.value=0;master.connect(context.destination);
  }
  await context.resume();
  if(epoch!==request)return;
  if(context.state!=='running'||!master)return;
  master.gain.setValueAtTime(.24,context.currentTime);
  enabled=true;refresh();playPracticeCue('lock');
 }catch{enabled=false;refresh();}
}
export function mountPracticeAudio(){
 if(buttons.length)return;
 for(const [id,host] of [
  ['gambit-practice-sound',document.getElementById('app')],
  ['gambit-practice-sound-mobile',document.getElementById('gambit-mobile-deck')]
 ] as const){
  if(!host)continue;
  const button=document.createElement('button');
  button.type='button';button.id=id;button.dataset.presentationControl='true';
  button.setAttribute('aria-label','Practice sound effects');
  button.addEventListener('click',()=>void toggle());
  host.append(button);buttons.push(button);
 }
 refresh();
}
