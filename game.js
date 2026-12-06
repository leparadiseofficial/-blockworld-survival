import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91c5e8);
scene.fog = new THREE.Fog(0x91c5e8, 22, 58);
const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .1, 100);
const renderer = new THREE.WebGLRenderer({antialias:false, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
document.getElementById('game-root').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9edff,0x63784a,2));
const sun = new THREE.DirectionalLight(0xfff2d2,2.1); sun.position.set(-12,24,10); scene.add(sun);

function pixelTexture(base, colors, seed=1, style='noise'){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
 const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,32,32);
 let n=seed>>>0;const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296};
 for(let i=0;i<150;i++){
  const c=colors[Math.floor(rand()*colors.length)];ctx.globalAlpha=.25+rand()*.55;ctx.fillStyle=c;
  const x=Math.floor(rand()*32),y=Math.floor(rand()*32);
  if(style==='grain'){ctx.fillRect(x,y,1+Math.floor(rand()*3),1+Math.floor(rand()*8))}
  else if(style==='leaf'){ctx.fillRect(x,y,2+Math.floor(rand()*4),2+Math.floor(rand()*4))}
  else ctx.fillRect(x,y,1+Math.floor(rand()*3),1+Math.floor(rand()*3));
 }
 ctx.globalAlpha=1;
 const tex=new THREE.CanvasTexture(canvas);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestMipmapNearestFilter;tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
const tex={
 grassTop:pixelTexture('#65a83c',['#83c94c','#477d2d','#a0d45b'],11),
 grassSide:pixelTexture('#805333',['#65a83c','#9a6a40','#60412c'],12),
 dirt:pixelTexture('#805333',['#a06a40','#69452e','#b17a4a'],13),
 stone:pixelTexture('#858b8d',['#aeb3b3','#646b6d','#747a7b'],14),
 wood:pixelTexture('#946037',['#c08a50','#704526','#ad7844'],15,'grain'),
 woodTop:pixelTexture('#b58a56',['#79502e','#d0a46c'],16),
 leaves:pixelTexture('#347b39',['#5ba642','#1e5d32','#83b94b'],17,'leaf'),
 sand:pixelTexture('#d9c17c',['#f0dda0','#bca66a','#e8d18d'],18),
 snow:pixelTexture('#e9f4f7',['#ffffff','#c9e1e9','#d7e9ed'],19),
 bedrock:pixelTexture('#41484a',['#687174','#252c2e'],20)
};
const mat=(map,extra={})=>new THREE.MeshLambertMaterial({map,...extra});
const materials={
 grass:[mat(tex.grassSide),mat(tex.grassSide),mat(tex.grassTop),mat(tex.dirt),mat(tex.grassSide),mat(tex.grassSide)],
 dirt:mat(tex.dirt),stone:mat(tex.stone),
 wood:[mat(tex.wood),mat(tex.wood),mat(tex.woodTop),mat(tex.woodTop),mat(tex.wood),mat(tex.wood)],
 leaves:mat(tex.leaves,{transparent:true,alphaTest:.18}),
 sand:mat(tex.sand),snow:mat(tex.snow),bedrock:mat(tex.bedrock)
};
const cubeGeo = new THREE.BoxGeometry(1,1,1);
const blocks = new Map();
const blockMeshes=[];
const key=(x,y,z)=>x+','+y+','+z;
function addBlock(x,y,z,type){
 const id=key(x,y,z); if(blocks.has(id)) return;
 const mesh=new THREE.Mesh(cubeGeo,materials[type]||materials.dirt);
 mesh.position.set(x,y,z); mesh.userData={x,y,z,type}; scene.add(mesh); blocks.set(id,mesh); blockMeshes.push(mesh);
}
function removeBlock(mesh){const p=mesh.userData;blocks.delete(key(p.x,p.y,p.z));const i=blockMeshes.indexOf(mesh);if(i>=0)blockMeshes.splice(i,1);scene.remove(mesh)}
function biomeAt(x,z){
 if(x < -5) return 'DESERT';
 if(x > 5) return 'SNOWY TUNDRA';
 if(z < -5) return 'FOREST';
 return 'GRASSLAND';
}
function heightAt(x,z){return Math.floor(1.3+Math.sin(x*.31)*1.15+Math.cos(z*.27)*.9+Math.sin((x+z)*.18)*.65)}
for(let x=-13;x<=13;x++) for(let z=-13;z<=13;z++){
 const h=heightAt(x,z),biome=biomeAt(x,z);
 const surface=biome==='DESERT'?'sand':biome==='SNOWY TUNDRA'?'snow':'grass';
 for(let y=-2;y<=h;y++){
  let type=y===-2?'bedrock':y===h?surface:y>h-3?(biome==='DESERT'?'sand':'dirt'):'stone';
  addBlock(x,y,z,type);
 }
 const treeChance=Math.abs(x*7+z*13)%23===0;
 if((biome==='FOREST'||biome==='GRASSLAND')&&h>0&&treeChance&&Math.hypot(x,z)>4){
  for(let y=1;y<=3;y++) addBlock(x,h+y,z,'wood');
  for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) for(let dy=2;dy<=4;dy++)
   if(Math.abs(dx)+Math.abs(dz)+(dy===4?1:0)<5 && !(dx===0&&dz===0&&dy<4)) addBlock(x+dx,h+dy,z+dz,'leaves');
 }
}
// Mesh registries are declared before any creatures are spawned.
const mobMeshes=[];const mobs=[];
// Simple original voxel-style creatures (not copied game models).
const mobMaterials={
 cow:new THREE.MeshLambertMaterial({color:0xf0eee4}),
 cowSpot:new THREE.MeshLambertMaterial({color:0x49352b}),
 sheep:new THREE.MeshLambertMaterial({color:0xe8e4d8}),
 pig:new THREE.MeshLambertMaterial({color:0xe99a9b}),
 pigSnout:new THREE.MeshLambertMaterial({color:0xc96f78}),
 zombie:new THREE.MeshLambertMaterial({color:0x4e9b59}),
 zombieCloth:new THREE.MeshLambertMaterial({color:0x526b9a}),
 dark:new THREE.MeshLambertMaterial({color:0x343b35}),
 eye:new THREE.MeshLambertMaterial({color:0x211b19})
};
const mobBox=new THREE.BoxGeometry(1,1,1);
function part(group,material,x,y,z,sx,sy,sz){
 const mesh=new THREE.Mesh(mobBox,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);group.add(mesh);return mesh;
}
function spawnMob(type,x,z){
 const group=new THREE.Group(),isZombie=type==='zombie';
 if(type==='cow'||type==='sheep'||type==='pig'){
  const bodyMat=type==='cow'?mobMaterials.cow:type==='sheep'?mobMaterials.sheep:mobMaterials.pig;
  part(group,bodyMat,0,.62,0,.95,.68,.58);
  part(group,type==='cow'?mobMaterials.cowSpot:bodyMat,0,.99,-.12,.48,.48,.48);
  part(group,mobMaterials.dark,0,.99,-.38,.25,.22,.08);
  if(type==='pig')part(group,mobMaterials.pigSnout,0,.95,-.44,.27,.18,.09);
  if(type==='cow'){part(group,mobMaterials.cowSpot,-.28,.72,.30,.22,.25,.08);part(group,mobMaterials.cowSpot,.25,.45,.30,.18,.18,.08)}
  for(const lx of [-.3,.3])for(const lz of [-.19,.19])part(group,mobMaterials.dark,lx,.23,lz,.16,.46,.16);
  for(const ex of [-.12,.12])part(group,mobMaterials.eye,ex,1.08,-.43,.07,.07,.035);
 }else{
  part(group,mobMaterials.zombieCloth,0,.83,0,.62,.78,.34);
  part(group,mobMaterials.zombie,0,1.48,-.02,.48,.48,.42);
  part(group,mobMaterials.zombie,.0,1.1,-.29,.22,.18,.04);
  for(const ex of [-.12,.12])part(group,mobMaterials.eye,ex,1.55,-.24,.07,.07,.04);
  part(group,mobMaterials.zombie,-.43,.85,-.02,.2,.72,.2);
  part(group,mobMaterials.zombie,.43,.85,-.02,.2,.72,.2);
  for(const lx of [-.17,.17])part(group,mobMaterials.dark,lx,.24,0,.2,.48,.22);
 }
 group.position.set(x,heightAt(Math.round(x),Math.round(z))+.5,z);
 scene.add(group);
 const mob={type,group,x,z,homeX:x,homeZ:z,dir:Math.random()*Math.PI*2,turn:1+Math.random()*3,attack:0,phase:Math.random()*6};
 group.traverse(o=>{if(o.isMesh){o.userData.mob=mob;mobMeshes.push(o)}});
 mobs.push(mob);
}
[[-4,2,'cow'],[3,-2,'sheep'],[1,-5,'pig'],[4,-7,'cow'],[-2,-9,'sheep'],[-10,2,'zombie'],[10,2,'zombie'],[1,-11,'zombie']].forEach(([x,z,t])=>spawnMob(t,x,z));
function removeMob(mob){
 scene.remove(mob.group);const i=mobs.indexOf(mob);if(i>=0)mobs.splice(i,1);
 mob.group.traverse(o=>{const j=mobMeshes.indexOf(o);if(j>=0)mobMeshes.splice(j,1)});
}
function targetMob(){
 raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
 const hit=raycaster.intersectObjects(mobMeshes,false)[0];
 return hit&&hit.object.userData.mob?{mob:hit.object.userData.mob,distance:hit.distance}:null;
}
function updateMobs(dt){
 for(const mob of mobs){
  const dx=player.pos.x-mob.x,dz=player.pos.z-mob.z,dist=Math.hypot(dx,dz);
  let speed=.45;
  if(mob.type==='zombie'&&gameMode==='survival'&&dist<9){
   mob.dir=Math.atan2(dx,dz);speed=1.15;
   if(dist<1.25){mob.attack-=dt;if(mob.attack<=0){health=Math.max(0,health-2);mob.attack=1.1;toast('A zombie hit you!')}}
  }else{
   mob.turn-=dt;if(mob.turn<=0){mob.dir+=((Math.random()-.5)*2.4);mob.turn=1.5+Math.random()*3}
   if(Math.hypot(mob.x-mob.homeX,mob.z-mob.homeZ)>5)mob.dir=Math.atan2(mob.homeX-mob.x,mob.homeZ-mob.z);
   speed=mob.type==='zombie'?.28:.38;
  }
  mob.x+=Math.sin(mob.dir)*speed*dt;mob.z+=Math.cos(mob.dir)*speed*dt;
  mob.group.position.set(mob.x,heightAt(Math.round(mob.x),Math.round(mob.z))+.5,mob.z);
  mob.group.rotation.y=mob.dir+Math.PI;
  mob.phase+=dt*5;
  mob.group.children.forEach((part,i)=>{if(i>=3&&i<=6)part.rotation.x=Math.sin(mob.phase+(i%2)*Math.PI)*.16});
 }
 if(gameMode==='survival'){
  hunger=Math.max(0,hunger-dt*.008);
  if(hunger<=0){damageClock-=dt;if(damageClock<=0){health=Math.max(0,health-1);damageClock=2.5}}
  else if(hunger>15&&health<20){damageClock-=dt;if(damageClock<=0){health=Math.min(20,health+1);damageClock=4}}
  if(health<=0){health=20;hunger=12;player.pos.set(0,heightAt(0,7)+3,7);player.vel.set(0,0,0);toast('You respawned! Watch out for zombies.')}
 }else{health=20;hunger=20}
 updateStats();
}
function eatFood(){if(gameMode!=='survival')return;if(meat<1){toast('No meat. Defeat an animal first.');return}if(hunger>=20){toast('Hunger is already full');return}meat--;hunger=Math.min(20,hunger+6);updateStats();toast('Ate food · hunger restored')}
function updateStats(){
 const el=document.getElementById('player-stats');
 if(el)el.textContent=gameMode==='creative'?'CREATIVE · UNLIMITED BLOCKS':'♥ '+Math.ceil(health)+' / 20   FOOD '+Math.ceil(hunger)+' / 20   MEAT '+meat;
}
const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshLambertMaterial({color:0x7da9bd}));
groundPlane.rotation.x=-Math.PI/2;groundPlane.position.y=-3;scene.add(groundPlane);

const player={pos:new THREE.Vector3(0,5,7),vel:new THREE.Vector3(),yaw:0,pitch:0,onGround:false};
camera.position.copy(player.pos);
const raycaster=new THREE.Raycaster(); raycaster.far=6;
let selected='grass',locked=false,started=false,gameMode='survival';
let health=20,hunger=20,meat=3,damageClock=0;
const inventory={grass:20,dirt:20,stone:20,wood:10,leaves:10,sand:20,snow:20};
const inventoryNames=['grass','dirt','stone','wood','leaves','sand','snow'];
function updateInventory(){
 document.querySelectorAll('.slot').forEach(b=>{
  let count=b.querySelector('.count');
  if(!count){count=document.createElement('span');count.className='count';b.appendChild(count)}
  count.textContent=inventory[b.dataset.block]??0;
 });
}
function saveGame(){
 try{
  const data={blocks:[...blocks.values()].map(m=>m.userData),inventory,mode:gameMode,health,hunger,meat,player:{x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw,pitch:player.pitch}};
  localStorage.setItem('blockworld-survival-save-v02',JSON.stringify(data));
  toast('World saved on this device');
 }catch(e){toast('Could not save on this device')}
}
function loadGame(){
 try{
  const raw=localStorage.getItem('blockworld-survival-save-v02');
  if(!raw){toast('No saved world found');return}
  const data=JSON.parse(raw);
  if(!Array.isArray(data.blocks)||data.blocks.length>10000||!data.inventory||typeof data.inventory!=='object'||!data.player)throw new Error('Invalid save');
  const allowedTypes=new Set(['grass','dirt','stone','wood','leaves','sand','snow','bedrock']);
  for(const b of data.blocks){if(!b||![b.x,b.y,b.z].every(Number.isFinite)||Math.abs(b.x)>100||Math.abs(b.y)>100||Math.abs(b.z)>100||!allowedTypes.has(b.type))throw new Error('Invalid block data')}
  if(![data.player.x,data.player.y,data.player.z].every(Number.isFinite)||![data.player.yaw,data.player.pitch].every(Number.isFinite))throw new Error('Invalid player data');
  for(const mesh of blocks.values())scene.remove(mesh);
  blocks.clear();blockMeshes.length=0;
  for(const b of data.blocks)addBlock(b.x,b.y,b.z,b.type);
  for(const type of inventoryNames){const n=Number(data.inventory[type]);inventory[type]=Number.isFinite(n)?Math.max(0,Math.min(999,n)):0}
  gameMode=data.mode==='creative'?'creative':'survival';
  const savedHealth=Number(data.health),savedHunger=Number(data.hunger),savedMeat=Number(data.meat);
  health=Number.isFinite(savedHealth)?Math.max(0,Math.min(20,savedHealth)):20;
  hunger=Number.isFinite(savedHunger)?Math.max(0,Math.min(20,savedHunger)):20;
  meat=Number.isFinite(savedMeat)?Math.max(0,Math.min(99,savedMeat)):0;updateModeUI();
  player.pos.set(Math.max(-100,Math.min(100,data.player.x)),Math.max(-100,Math.min(100,data.player.y)),Math.max(-100,Math.min(100,data.player.z)));
  player.yaw=data.player.yaw||0;player.pitch=data.player.pitch||0;player.vel.set(0,0,0);
  updateInventory();updateCamera();toast('Saved world loaded');
 }catch(e){toast('Save file could not be loaded')}
}
const keys={};
const isMobile=()=>matchMedia('(pointer: coarse)').matches;
const move={forward:false,back:false,left:false,right:false};
let touchLook=null;
function updateCamera(){camera.position.copy(player.pos);camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch}
function targetBlock(){raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hits=raycaster.intersectObjects(blockMeshes,false);return hits[0]||null}
function breakBlock(){
 const mobHit=targetMob(),hit=targetBlock();
 if(mobHit&&(!hit||mobHit.distance<hit.distance)){const defeated=mobHit.mob.type;removeMob(mobHit.mob);if(gameMode==='survival'&&defeated!=='zombie'){meat+=2;toast(defeated.toUpperCase()+' defeated · +2 MEAT')}else toast(defeated.toUpperCase()+' defeated');updateStats();return}
 if(hit && hit.object.userData.type!=='bedrock'){
  const type=hit.object.userData.type;
  if(gameMode==='survival'&&inventory[type]!==undefined)inventory[type]=Math.min(99,inventory[type]+1);
  removeBlock(hit.object);updateInventory();toast('Collected '+type);
 }
}
function placeBlock(){
 const hit=targetBlock();if(!hit)return;
 if(gameMode==='survival'&&inventory[selected]<1){toast('No '+selected+' blocks left');return}
 const n=hit.face.normal,p=hit.object.userData;
 const x=p.x+Math.round(n.x),y=p.y+Math.round(n.y),z=p.z+Math.round(n.z);
 if(Math.abs(x-player.pos.x)<.8&&Math.abs(z-player.pos.z)<.8&&Math.abs(y-player.pos.y)<1.7)return;
 if(blocks.has(key(x,y,z)))return;
 addBlock(x,y,z,selected);if(gameMode==='survival')inventory[selected]--;updateInventory();
}
function toast(s){const el=document.getElementById('toast');el.textContent=s;el.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.opacity=0,1000)}
function selectBlock(name){selected=name;document.querySelectorAll('.slot').forEach(b=>b.classList.toggle('selected',b.dataset.block===name));}
function selectMode(mode){gameMode=mode==='creative'?'creative':'survival';updateModeUI();}
function updateModeUI(){document.querySelectorAll('.mode-choice').forEach(b=>b.classList.toggle('active',b.dataset.mode===gameMode));updateStats();}
document.querySelectorAll('.slot').forEach(b=>b.addEventListener('click',()=>selectBlock(b.dataset.block)));
document.getElementById('save-game').addEventListener('click',saveGame);
document.getElementById('load-game').addEventListener('click',loadGame);
updateInventory();
document.addEventListener('keydown',e=>{keys[e.code]=true;if(/^Digit[1-7]$/.test(e.code))selectBlock(['grass','dirt','stone','wood','leaves','sand','snow'][Number(e.code.slice(-1))-1]);});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('keydown',e=>{if(e.code==='KeyF'&&!e.repeat)eatFood()});
document.addEventListener('contextmenu',e=>e.preventDefault());
renderer.domElement.addEventListener('click',()=>{if(started&&!isMobile()&&!locked)renderer.domElement.requestPointerLock?.()});
document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
document.addEventListener('mousemove',e=>{if(locked){player.yaw-=e.movementX*.002;player.pitch-=e.movementY*.002;player.pitch=Math.max(-1.5,Math.min(1.5,player.pitch))}});
renderer.domElement.addEventListener('mousedown',e=>{if(!started||isMobile())return;if(e.button===0)breakBlock();if(e.button===2)placeBlock()});

function bindHold(id,prop){const el=document.getElementById(id);const on=e=>{e.preventDefault();move[prop]=true};const off=e=>{e.preventDefault();move[prop]=false};el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointerleave',off);el.addEventListener('pointercancel',off)}
bindHold('forward','forward');bindHold('back','back');bindHold('left','left');bindHold('right','right');
document.getElementById('jump').addEventListener('pointerdown',e=>{e.preventDefault();if(player.onGround)player.vel.y=7});
document.getElementById('break').addEventListener('pointerdown',e=>{e.preventDefault();breakBlock()});
document.getElementById('place').addEventListener('pointerdown',e=>{e.preventDefault();placeBlock()});
document.getElementById('eat').addEventListener('pointerdown',e=>{e.preventDefault();eatFood()});
renderer.domElement.addEventListener('pointerdown',e=>{if(!started||!isMobile()||e.clientX<innerWidth*.32||e.clientX>innerWidth*.7)return;touchLook={x:e.clientX,y:e.clientY}});
renderer.domElement.addEventListener('pointermove',e=>{if(touchLook&&isMobile()){player.yaw-=(e.clientX-touchLook.x)*.006;player.pitch-=(e.clientY-touchLook.y)*.006;player.pitch=Math.max(-1.45,Math.min(1.45,player.pitch));touchLook={x:e.clientX,y:e.clientY}}});
renderer.domElement.addEventListener('pointerup',()=>touchLook=null);
renderer.domElement.addEventListener('pointercancel',()=>touchLook=null);

document.querySelectorAll('.mode-choice').forEach(b=>b.addEventListener('click',()=>selectMode(b.dataset.mode)));
updateModeUI();
document.getElementById('start-button').addEventListener('click',()=>{
 started=true;document.getElementById('start-screen').style.display='none';
 if(!isMobile())renderer.domElement.requestPointerLock?.();
 toast('Welcome! Collect blocks and build.');
});
function update(dt){
 if(!started)return;
 const forward=(keys.KeyW||keys.ArrowUp||move.forward?1:0)-(keys.KeyS||keys.ArrowDown||move.back?1:0);
 const side=(keys.KeyD||keys.ArrowRight||move.right?1:0)-(keys.KeyA||keys.ArrowLeft||move.left?1:0);
 const running=keys.ShiftLeft||keys.ShiftRight;
 const speed=running?8:5;
 const dir=new THREE.Vector3(side,0,-forward);
 if(dir.lengthSq()>0)dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw);
 player.vel.x=dir.x*speed;player.vel.z=dir.z*speed;
 if((keys.Space||keys.KeyE)&&player.onGround){player.vel.y=7;keys.Space=false}
 player.vel.y-=18*dt;
 player.pos.x+=player.vel.x*dt;player.pos.z+=player.vel.z*dt;
 const gx=Math.round(player.pos.x),gz=Math.round(player.pos.z);
 const floor=heightAt(gx,gz)+1.9;
 player.pos.y+=player.vel.y*dt;player.onGround=false;
 if(player.pos.y<floor){player.pos.y=floor;player.vel.y=0;player.onGround=true}
 if(player.pos.y<-8){player.pos.set(0,6,7);player.vel.set(0,0,0);toast('Back to the starting area')}
 updateCamera();
 updateMobs(dt);
 const hit=targetBlock();document.getElementById('status').textContent=(hit?'TARGET: '+hit.object.userData.type.toUpperCase()+' · ':'BIOME: ')+biomeAt(Math.round(player.pos.x),Math.round(player.pos.z));
}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.04);last=now;update(dt);renderer.render(scene,camera)}
requestAnimationFrame(loop);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});
window.__BLOCKWORLD_READY__ = true;
