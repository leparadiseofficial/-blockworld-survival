import * as THREE from 'three';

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

const materials = {
 grass:new THREE.MeshLambertMaterial({color:0x68a943}),
 dirt:new THREE.MeshLambertMaterial({color:0x95623c}),
 stone:new THREE.MeshLambertMaterial({color:0x858b8c}),
 wood:new THREE.MeshLambertMaterial({color:0x9b6b3d}),
 leaves:new THREE.MeshLambertMaterial({color:0x347b39}),
 bedrock:new THREE.MeshLambertMaterial({color:0x41484a})
};
const cubeGeo = new THREE.BoxGeometry(1,1,1);
const blocks = new Map();
const key=(x,y,z)=>x+','+y+','+z;
function addBlock(x,y,z,type){
 const id=key(x,y,z); if(blocks.has(id)) return;
 const mesh=new THREE.Mesh(cubeGeo,materials[type]||materials.dirt);
 mesh.position.set(x,y,z); mesh.userData={x,y,z,type}; scene.add(mesh); blocks.set(id,mesh);
}
function removeBlock(mesh){const p=mesh.userData;blocks.delete(key(p.x,p.y,p.z));scene.remove(mesh)}
function heightAt(x,z){return Math.floor(1.3+Math.sin(x*.31)*1.15+Math.cos(z*.27)*.9+Math.sin((x+z)*.18)*.65)}
for(let x=-13;x<=13;x++) for(let z=-13;z<=13;z++){
 const h=heightAt(x,z);
 for(let y=-2;y<=h;y++) addBlock(x,y,z,y===-2?'bedrock':y===h?'grass':y>h-3?'dirt':'stone');
 if(h>0 && (Math.abs(x*7+z*13)%37===0) && Math.hypot(x,z)>4){
  for(let y=1;y<=3;y++) addBlock(x,h+y,z,'wood');
  for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) for(let dy=2;dy<=4;dy++)
   if(Math.abs(dx)+Math.abs(dz)+(dy===4?1:0)<5 && !(dx===0&&dz===0&&dy<4)) addBlock(x+dx,h+dy,z+dz,'leaves');
 }
}
const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshLambertMaterial({color:0x7da9bd}));
groundPlane.rotation.x=-Math.PI/2;groundPlane.position.y=-3;scene.add(groundPlane);

const player={pos:new THREE.Vector3(0,5,7),vel:new THREE.Vector3(),yaw:0,pitch:0,onGround:false};
camera.position.copy(player.pos);
const raycaster=new THREE.Raycaster(); raycaster.far=6;
let selected='grass',locked=false,started=false;
const inventory={grass:20,dirt:20,stone:20,wood:10,leaves:10};
const inventoryNames=['grass','dirt','stone','wood','leaves'];
function updateInventory(){
 document.querySelectorAll('.slot').forEach(b=>{
  let count=b.querySelector('.count');
  if(!count){count=document.createElement('span');count.className='count';b.appendChild(count)}
  count.textContent=inventory[b.dataset.block]??0;
 });
}
function saveGame(){
 try{
  const data={blocks:[...blocks.values()].map(m=>m.userData),inventory,player:{x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw,pitch:player.pitch}};
  localStorage.setItem('blockworld-survival-save-v02',JSON.stringify(data));
  toast('World saved on this device');
 }catch(e){toast('Could not save on this device')}
}
function loadGame(){
 try{
  const raw=localStorage.getItem('blockworld-survival-save-v02');
  if(!raw){toast('No saved world found');return}
  const data=JSON.parse(raw);
  if(!Array.isArray(data.blocks)||!data.inventory||!data.player)throw new Error('Invalid save');
  for(const mesh of blocks.values())scene.remove(mesh);
  blocks.clear();
  for(const b of data.blocks)addBlock(b.x,b.y,b.z,b.type);
  for(const type of inventoryNames)inventory[type]=Math.max(0,Number(data.inventory[type])||0);
  player.pos.set(data.player.x,data.player.y,data.player.z);
  player.yaw=data.player.yaw||0;player.pitch=data.player.pitch||0;player.vel.set(0,0,0);
  updateInventory();updateCamera();toast('Saved world loaded');
 }catch(e){toast('Save file could not be loaded')}
}
const keys={};
const isMobile=()=>matchMedia('(pointer: coarse)').matches;
const move={forward:false,back:false,left:false,right:false};
let touchLook=null;
function updateCamera(){camera.position.copy(player.pos);camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch}
function targetBlock(){raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hits=raycaster.intersectObjects([...blocks.values()],false);return hits[0]||null}
function breakBlock(){
 const hit=targetBlock();
 if(hit && hit.object.userData.type!=='bedrock'){
  const type=hit.object.userData.type;
  if(inventory[type]!==undefined)inventory[type]=Math.min(99,inventory[type]+1);
  removeBlock(hit.object);updateInventory();toast('Collected '+type);
 }
}
function placeBlock(){
 const hit=targetBlock();if(!hit)return;
 if(inventory[selected]<1){toast('No '+selected+' blocks left');return}
 const n=hit.face.normal,p=hit.object.userData;
 const x=p.x+Math.round(n.x),y=p.y+Math.round(n.y),z=p.z+Math.round(n.z);
 if(Math.abs(x-player.pos.x)<.8&&Math.abs(z-player.pos.z)<.8&&Math.abs(y-player.pos.y)<1.7)return;
 if(blocks.has(key(x,y,z)))return;
 addBlock(x,y,z,selected);inventory[selected]--;updateInventory();
}
function toast(s){const el=document.getElementById('toast');el.textContent=s;el.style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.opacity=0,1000)}
function selectBlock(name){selected=name;document.querySelectorAll('.slot').forEach(b=>b.classList.toggle('selected',b.dataset.block===name));}
document.querySelectorAll('.slot').forEach(b=>b.addEventListener('click',()=>selectBlock(b.dataset.block)));
document.getElementById('save-game').addEventListener('click',saveGame);
document.getElementById('load-game').addEventListener('click',loadGame);
updateInventory();
document.addEventListener('keydown',e=>{keys[e.code]=true;if(/^Digit[1-5]$/.test(e.code))selectBlock(['grass','dirt','stone','wood','leaves'][Number(e.code.slice(-1))-1]);});
document.addEventListener('keyup',e=>keys[e.code]=false);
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
renderer.domElement.addEventListener('pointerdown',e=>{if(!started||!isMobile()||e.clientX<innerWidth*.32||e.clientX>innerWidth*.7)return;touchLook={x:e.clientX,y:e.clientY}});
renderer.domElement.addEventListener('pointermove',e=>{if(touchLook&&isMobile()){player.yaw-=(e.clientX-touchLook.x)*.006;player.pitch-=(e.clientY-touchLook.y)*.006;player.pitch=Math.max(-1.45,Math.min(1.45,player.pitch));touchLook={x:e.clientX,y:e.clientY}}});
renderer.domElement.addEventListener('pointerup',()=>touchLook=null);
renderer.domElement.addEventListener('pointercancel',()=>touchLook=null);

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
 const hit=targetBlock();document.getElementById('status').textContent=hit?'TARGET: '+hit.object.userData.type.toUpperCase():'WORLD: '+Math.round(player.pos.x)+', '+Math.round(player.pos.z);
}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.04);last=now;update(dt);renderer.render(scene,camera)}
requestAnimationFrame(loop);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});
