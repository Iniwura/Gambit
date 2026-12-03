const LAUNCHERS=[
  'gambit-training-open',
  'gambit-blacksite-open',
  'gambit-profile-open',
  'gambit-arena-hotseat-open',
  'gambit-chain-launch',
  'gambit-squad-launch'
] as const;

/** Consolidate independently mounted mode buttons without replacing handlers. */
export function mountDesktopLauncherBar():HTMLElement{
  let bar=document.getElementById('gambit-desktop-launcher-bar');
  if(!bar){
    bar=document.createElement('nav');
    bar.id='gambit-desktop-launcher-bar';
    bar.setAttribute('role','toolbar');
    bar.setAttribute('aria-label','GAMBIT modes and tools');
    document.body.append(bar);
  }
  for(const id of LAUNCHERS){
    const button=document.getElementById(id);
    if(!(button instanceof HTMLButtonElement))continue;
    if(button.parentElement!==bar)bar.append(button);
    for(const property of ['position','top','right','bottom','left','margin','width','max-width']){
      button.style.removeProperty(property);
    }
  }
  return bar;
}
