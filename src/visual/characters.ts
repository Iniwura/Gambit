import Phaser from 'phaser';

/** Entirely original geometric suit designs made from Phaser GameObjects.
 * Built in one Graphics object per fighter for stable real-time rendering.
 * Temporary art until approved hand-painted sprite sheets are prepared.
 */
const COLORS={
  cyan:{outer:0x163c55,armor:0x2f7590,edge:0x77f1ff,glass:0x78f2ff,shadow:0x071c2c},
  violet:{outer:0x4e254b,armor:0x9b4a79,edge:0xffa7d0,glass:0xffb7e6,shadow:0x260b23}
};
const ROLES=['SCOUT','GUARDIAN','STRIKER'];
export function makeFighter(scene:Phaser.Scene,index:number,x:number,y:number){
  const enemy=index>=3;
  const role=index%3;
  const palette=enemy?COLORS.violet:COLORS.cyan;
  const group=scene.add.container(x,y).setDepth(1200);
  const shadow=scene.add.ellipse(0,42,86,19,0x000000,.55);
  const ground=scene.add.ellipse(0,41,88,26,palette.edge,.035)
    .setStrokeStyle(2,palette.edge,.65).setName('selection-ring');
  const placeholder=scene.add.container(0,0).setName('placeholder');
  const g=scene.add.graphics();

  // Boots, legs and shadow edges: silhouette reads at gameplay scale.
  for(const sign of [-1,1]){
    g.fillStyle(0x081624,1).fillRoundedRect(sign<0?-22:7,19,17,30,6);
    g.fillStyle(palette.armor,1).fillRoundedRect(sign<0?-20:9,18,13,25,5);
    g.fillStyle(palette.edge,.52).fillRoundedRect(sign<0?-20:9,39,13,4,2);
  }

  // Backpack and role-specific external silhouette.
  g.fillStyle(0x081422,1).fillRoundedRect(-34,-16,68,56,11);
  g.fillStyle(palette.outer,1).fillRoundedRect(-31,-13,62,51,10);
  g.lineStyle(2,palette.edge,.72).strokeRoundedRect(-31,-13,62,51,10);
  if(role===0){
    // Scout: thin forward antenna and compact pressure suit.
    g.lineStyle(3,palette.edge,.85).lineBetween(24,-43,35,-64);
    g.fillStyle(0xeafaff,.94).fillCircle(35,-64,4);
    g.fillStyle(0x172d3a,1).fillRoundedRect(-33,-9,11,22,4);
  }else if(role===1){
    // Guardian: massive twin shoulder armor, reinforced chest.
    for(const sign of [-1,1]){
      const px=sign<0?-39:24;
      g.fillStyle(palette.armor,1).fillRoundedRect(px,-17,16,38,7);
      g.lineStyle(2,palette.edge,.85).strokeRoundedRect(px,-17,16,38,7);
    }
  }else{
    // Striker: angled flared plating reads as an assault silhouette.
    g.fillStyle(palette.armor,1).fillTriangle(-34,-23,-47,-34,-32,7);
    g.fillStyle(palette.armor,1).fillTriangle(34,-23,47,-34,32,7);
    g.lineStyle(2,palette.edge,.64).lineBetween(-45,-30,-34,-5);
    g.lineStyle(2,palette.edge,.64).lineBetween(45,-30,34,-5);
  }

  // Independent chest, arms and polished highlight.
  const chestWidth=role===1?50:role===0?39:45;
  g.fillStyle(palette.armor,1).fillRoundedRect(-chestWidth/2,-16,chestWidth,48,10);
  g.lineStyle(2,palette.edge,.86).strokeRoundedRect(-chestWidth/2,-16,chestWidth,48,10);
  g.fillStyle(0x142a3d,.96).fillRoundedRect(-15,-8,30,25,6);
  g.lineStyle(1,0xe7f7ff,.5).strokeRoundedRect(-15,-8,30,25,6);
  if(role===0){
    g.fillStyle(palette.glass,.85).fillTriangle(-7,5,0,-3,7,5);
    g.fillStyle(0xeefaff,.7).fillCircle(0,7,3);
  }else if(role===1){
    g.fillStyle(palette.edge,.7).fillRoundedRect(-4,-4,8,19,3);
    g.fillStyle(palette.edge,.7).fillRoundedRect(-10,2,20,7,2);
  }else{
    g.fillStyle(palette.glass,.87).fillTriangle(-9,-3,11,0,-5,14);
    g.fillStyle(0xeaf8ff,.58).fillCircle(0,6,3);
  }

  // Role-specific armor language remains readable by silhouette, not color alone.
  if(role===0){
    // Scout telemetry fins and a compact forward sensor.
    g.lineStyle(2,palette.edge,.8).lineBetween(-28,-22,-43,-30);
    g.lineStyle(2,palette.edge,.8).lineBetween(28,-22,43,-30);
    g.fillStyle(palette.glass,.85).fillCircle(43,-30,3);
  }else if(role===1){
    // Guardian's shield-shaped chest crest and reinforced belt.
    g.fillStyle(palette.edge,.78).fillTriangle(-10,13,10,13,0,25);
    g.lineStyle(2,0xffedc2,.82).lineBetween(0,14,0,22);
    g.fillStyle(0x0a1a2a,1).fillRoundedRect(-25,27,50,10,4);
    g.lineStyle(2,palette.edge,.58).lineBetween(-19,32,19,32);
  }else{
    // Striker's chevron armor and exposed energy blade mount.
    g.lineStyle(3,palette.edge,.84).lineBetween(-17,18,0,27);
    g.lineStyle(3,palette.edge,.84).lineBetween(0,27,17,18);
    g.fillStyle(palette.glass,.92).fillTriangle(35,-2,49,-13,45,12);
    g.lineStyle(2,palette.edge,.85).lineBetween(42,-7,53,-19);
  }

  // Segmented hip guards and knee plates add readable body construction.
  for(const sign of [-1,1]){
    const px=sign<0?-25:9;
    g.fillStyle(palette.shadow,.96).fillRoundedRect(px,20,16,19,5);
    g.fillStyle(palette.outer,1).fillRoundedRect(px+2,22,12,14,4);
    g.lineStyle(1.5,palette.edge,.62).strokeRoundedRect(px+2,22,12,14,4);
    g.fillStyle(palette.edge,.62).fillRoundedRect(px+4,32,8,2,1);
  }

  // Arms, elbow bearings and wrist tools.
  for(const sign of [-1,1]){
    const px=sign<0?-36:22;
    g.fillStyle(palette.outer,1).fillRoundedRect(px,-12,15,35,6);
    g.lineStyle(1.5,palette.edge,.67).strokeRoundedRect(px,-12,15,35,6);
    g.fillStyle(palette.glass,.38).fillRoundedRect(px+3,13,9,7,3);
  }

  // Helmet: character-first design, not the old ellipse-over-ellipse placeholder.
  g.fillStyle(0x060f1c,.96).fillRoundedRect(-29,-53,58,47,17);
  g.fillStyle(palette.outer,1).fillRoundedRect(-26,-52,52,44,15);
  g.lineStyle(3,palette.edge,.9).strokeRoundedRect(-26,-52,52,44,15);
  g.fillStyle(0x091e30,1).fillRoundedRect(-21,-42,42,24,9);
  g.fillStyle(palette.glass,.82).fillRoundedRect(-18,-40,36,19,8);
  g.fillStyle(0xdbffff,.76).fillRoundedRect(-13,-38,19,4,2);
  g.fillStyle(0x142a44,.53).fillRoundedRect(5,-33,10,10,3);
  g.lineStyle(2,0xffffff,.18).lineBetween(-16,-14,13,-14);
  for(const px of [-22,22]){
    g.fillStyle(0xdce9f4,.75).fillCircle(px,-20,2);
  }

  const light=scene.add.circle(0,-36,3,palette.edge,.80);
  const visorGlint=scene.add.rectangle(-10,-35,16,3,0xffffff,.66);
  const chestLight=scene.add.circle(0,7,2.5,palette.edge,.88);
  const tag=scene.add.text(0,65,ROLES[role],{
    fontFamily:'Arial, sans-serif',fontStyle:'bold',fontSize:'13px',
    color:enemy?'#ffb6db':'#b0f6ff',letterSpacing:1.7,
    stroke:'#04101c',strokeThickness:3
  }).setOrigin(.5);
  placeholder.add([g,light,visorGlint,chestLight]);
  group.add([shadow,ground,placeholder,tag]);
  // Small emissive details give the suit a powered, inhabited presence.
  // Respect reduced-motion preferences and never animate actor x/y while the
  // battle scene owns those coordinates for formation and combat choreography.
  const reducedMotion=typeof window!=='undefined'&&typeof window.matchMedia==='function'&&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reducedMotion){
    scene.tweens.add({targets:light,alpha:.2,duration:950+role*170,
      yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
    scene.tweens.add({targets:visorGlint,x:8,alpha:.18,duration:1700+role*230,
      yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
    scene.tweens.add({targets:chestLight,scale:1.55,alpha:.35,duration:780+role*150,
      yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
  }
  group.setSize(96,134);
  if(!enemy)group.setInteractive(new Phaser.Geom.Rectangle(-48,-70,96,134),Phaser.Geom.Rectangle.Contains);
  return group;
}
