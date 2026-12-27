import * as THREE from 'three';
import './style.css';

const $ = (id) => document.getElementById(id);
const isMobile = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const saved = JSON.parse(localStorage.getItem('istanbul-city-save') || '{}');
const settings = { quality: saved.quality || 'medium', shadows: saved.shadows || 'on' };

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9db9ca);
scene.fog = new THREE.FogExp2(0x9db9ca, 0.0018);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 1400);
camera.position.set(0, 7, 14);
const renderer = new THREE.WebGLRenderer({ canvas: $('world'), antialias: !isMobile, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, settings.quality === 'high' ? 1.75 : 1.25));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = settings.shadows === 'on' && settings.quality !== 'low';
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const hemi = new THREE.HemisphereLight(0xc9e4ff, 0x4c4036, 2.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0b2, 3.0);
sun.position.set(-90, 150, 75);
sun.castShadow = renderer.shadowMap.enabled;
sun.shadow.mapSize.set(settings.quality === 'high' ? 2048 : 1024, settings.quality === 'high' ? 2048 : 1024);
sun.shadow.camera.left = -100; sun.shadow.camera.right = 100;
sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100;
scene.add(sun);

const mats = {
  road: new THREE.MeshStandardMaterial({ color: 0x333b40, roughness: 0.94 }),
  pavement: new THREE.MeshStandardMaterial({ color: 0xb8b1a2, roughness: 1 }),
  stone: new THREE.MeshStandardMaterial({ color: 0xc7b9a2, roughness: 0.92 }),
  plaster: new THREE.MeshStandardMaterial({ color: 0xe3d6c2, roughness: 0.9 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe8e5dc, roughness: 0.85 }),
  red: new THREE.MeshStandardMaterial({ color: 0x9e5142, roughness: 0.9 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x714a3c, roughness: 0.9 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x8db7c8, metalness: 0.2, roughness: 0.18, transparent: true, opacity: 0.72 }),
  water: new THREE.MeshStandardMaterial({ color: 0x27677d, metalness: 0.25, roughness: 0.22 }),
  green: new THREE.MeshStandardMaterial({ color: 0x456b49, roughness: 1 })
};

const city = new THREE.Group(); scene.add(city);
const interior = new THREE.Group(); scene.add(interior); interior.visible = false;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.MeshStandardMaterial({ color: 0x777c6d, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.12; ground.receiveShadow = true; city.add(ground);

function box(parent, w, h, d, material, x, y, z, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
function cylinder(parent, rt, rb, h, material, x, y, z, sides = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, sides), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function road(x, z, w, d, angle = 0) {
  const r = box(city, w, 0.12, d, mats.road, x, 0, z, false); r.rotation.y = angle;
  const curb = box(city, w + 1.2, 0.16, d + 1.2, mats.pavement, x, -0.09, z, false); curb.rotation.y = angle;
  return r;
}
function house(x, z, w, d, h, colorMat, seed = 1) {
  const group = new THREE.Group(); group.position.set(x, 0, z); city.add(group);
  const body = box(group, w, h, d, colorMat, 0, h / 2, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, h * 0.22, 4), mats.roof);
  roof.position.y = h + h * 0.1; roof.rotation.y = Math.PI / 4; roof.castShadow = true; group.add(roof);
  const floors = Math.max(1, Math.floor(h / 2.5));
  for (let f = 0; f < floors; f++) {
    for (let side = -1; side <= 1; side += 2) {
      for (let col = 0; col < Math.max(1, Math.floor(w / 2.2)); col++) {
        const wx = -w * 0.34 + col * 2.2;
        const win = box(group, 0.65, 0.9, 0.06, mats.glass, wx, 1.1 + f * 2.45, side * (d / 2 + 0.035), false);
        win.material = mats.glass;
      }
    }
  }
  box(group, 0.9, 1.8, 0.08, mats.roof, 0, 0.9, d / 2 + 0.05, false);
  return { group, body };
}
function tree(x, z, scale = 1) {
  cylinder(city, 0.18 * scale, 0.24 * scale, 1.8 * scale, mats.roof, x, 0.9 * scale, z, 7);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15 * scale, 1), mats.green);
  crown.position.set(x, 2.4 * scale, z); crown.castShadow = true; city.add(crown);
}
function landmarkLabel(text, x, z) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(14,27,38,.78)'; ctx.roundRect(4, 4, 504, 88, 18); ctx.fill();
  ctx.fillStyle = '#f5ead8'; ctx.font = 'bold 38px Arial'; ctx.textAlign = 'center'; ctx.fillText(text, 256, 62);
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.position.set(x, 13, z); sprite.scale.set(18, 3.4, 1); city.add(sprite);
}
function galataTower(x, z) {
  cylinder(city, 4.2, 4.8, 18, mats.stone, x, 9, z, 12);
  cylinder(city, 4.7, 4.7, 1.2, mats.roof, x, 18.3, z, 12);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(4.8, 7, 12), mats.roof);
  cap.position.set(x, 22, z); cap.castShadow = true; city.add(cap);
  cylinder(city, 0.28, 0.28, 2.5, mats.roof, x, 26.4, z, 8);
  landmarkLabel('GALATA KULESİ', x, z);
}
function hagiaSophia(x, z) {
  box(city, 24, 12, 19, mats.plaster, x, 6, z);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mats.roof);
  dome.position.set(x, 12, z); dome.scale.z = 0.9; dome.castShadow = true; city.add(dome);
  for (const dx of [-14, 14]) for (const dz of [-10, 10]) {
    cylinder(city, 0.8, 1.1, 24, mats.plaster, x + dx, 12, z + dz, 10);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4, 10), mats.roof);
    spire.position.set(x + dx, 26, z + dz); city.add(spire);
  }
  landmarkLabel('AYASOFYA', x, z);
}
function maidenTower(x, z) {
  const island = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 2, 20), mats.stone);
  island.position.set(x, 0, z); city.add(island);
  cylinder(city, 2.5, 3.5, 9, mats.white, x, 5.5, z, 12);
  const top = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.8, 12), mats.roof);
  top.position.set(x, 12, z); city.add(top);
  landmarkLabel('KIZ KULESİ', x, z);
}
function bridge(x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), angle = Math.atan2(dx, dz);
  const deck = box(city, 8, 0.65, len, mats.road, (x1+x2)/2, 7, (z1+z2)/2, true); deck.rotation.y = angle;
  for (const side of [-1, 1]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, len, 8), mats.white);
    cable.position.set((x1+x2)/2 + Math.cos(angle)*side*4, 20, (z1+z2)/2 - Math.sin(angle)*side*4);
    cable.rotation.x = Math.PI/2; cable.rotation.z = angle; city.add(cable);
    for (let t = 0.12; t < 0.9; t += 0.08) {
      const px = x1 + dx*t, pz = z1 + dz*t;
      box(city, 0.3, 13, 0.3, mats.white, px + side*4, 13.5, pz, false);
    }
  }
  for (const [x,z] of [[x1,z1],[x2,z2]]) box(city, 1.4, 28, 1.4, mats.white, x, 14, z, true);
}
function buildCity() {
  const water = new THREE.Mesh(new THREE.PlaneGeometry(520, 92), mats.water);
  water.rotation.x = -Math.PI/2; water.position.set(0, -0.35, -34); city.add(water);
  road(0, 0, 14, 420); road(-28, 10, 9, 380, 0.04); road(25, 12, 8, 340, -0.06);
  for (let i = 0; i < 11; i++) {
    const z = -150 + i * 29;
    road(-2, z, 86, 5, 0);
    for (let j = 0; j < 5; j++) {
      const x = -46 + j * 22;
      if (Math.abs(x) < 12) continue;
      house(x, z + 10, 10 + (j%2)*2, 12, 8 + ((i+j)%4)*2.5, [mats.plaster,mats.white,mats.red,mats.stone][(i+j)%4], i+j);
    }
  }
  for (let i = 0; i < 24; i++) tree(-58 + (i%8)*16, -155 + Math.floor(i/8)*150, 0.8 + (i%3)*0.12);
  galataTower(-48, 28);
  hagiaSophia(48, -116);
  maidenTower(4, -55);
  bridge(-74, -30, 74, -30);
  // Balat-inspired colorful waterfront street
  for (let i = 0; i < 8; i++) house(-82 + i*10, 35 + (i%2)*9, 8, 8, 8 + (i%3)*2, [mats.red,mats.plaster,mats.white,mats.roof][i%4]);
  // Ferry terminal and ferries
  box(city, 20, 1, 9, mats.stone, 20, 0.4, -14);
  const ferry = new THREE.Group(); ferry.position.set(32, 0, -36); city.add(ferry);
  box(ferry, 15, 2, 6, mats.white, 0, 1, 0);
  box(ferry, 8, 2.5, 4, mats.white, 0, 3, -0.2);
  box(ferry, 3, 0.5, 3.5, mats.red, 0, 4.5, 0);
  // Courtyard and landmark plaza
  const plaza = box(city, 48, 0.18, 36, mats.pavement, 44, 0.03, -82, false);
  for (let i=0;i<5;i++) tree(24+i*10,-98,0.9);
  landmarkLabel('SULTANAHMET MEYDANI', 44, -82);
}
buildCity();

// Player and third-person camera
const player = new THREE.Group(); scene.add(player);
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x263b50, roughness: 0.82 });
const skinMat = new THREE.MeshStandardMaterial({ color: 0xc58d68, roughness: 0.9 });
const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.05, 4, 8), bodyMat);
torso.position.y = 1.25; torso.castShadow = true; player.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), skinMat);
head.position.y = 2.25; head.castShadow = true; player.add(head);
const legs = new THREE.Group(); player.add(legs);
for (const x of [-0.23,0.23]) box(legs,0.28,0.85,0.35,bodyMat,x,0.38,0);
player.position.set(-8,0,65);
let velocity = new THREE.Vector3(), yaw = Math.PI, move = {x:0,z:0}, running = false, playing = false, inside = false;
const clock = new THREE.Clock();
let elapsed = 0, toastTimer = 0;

function showToast(message) {
  $('toast').textContent = message; $('toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>$('toast').classList.remove('show'), 2600);
}
function enterInterior() {
  if (inside) return;
  inside = true; city.visible = false; interior.visible = true;
  player.visible = false;
  camera.position.set(0, 6, 13); camera.lookAt(0, 1.5, 0);
  showToast('Balat evi · İç mekânı keşfet');
}
function exitInterior() {
  inside = false; city.visible = true; interior.visible = false; player.visible = true;
  player.position.set(-8,0,65); showToast('Balat sokaklarına geri döndün');
}
function buildInterior() {
  const floor = box(interior,18,0.3,16,new THREE.MeshStandardMaterial({color:0x795f49}),0,0,0);
  const wallMat = new THREE.MeshStandardMaterial({color:0xe6d7bc});
  box(interior,18,6,0.4,wallMat,0,3,-8); box(interior,0.4,6,16,wallMat,-9,3,0); box(interior,0.4,6,16,wallMat,9,3,0);
  box(interior,18,6,0.4,wallMat,0,3,8);
  box(interior,5,0.6,2,new THREE.MeshStandardMaterial({color:0x8b5039}),-3,1,1);
  box(interior,5,0.5,2,new THREE.MeshStandardMaterial({color:0xddd0b6}),-3,1.55,1);
  box(interior,2,2,1,new THREE.MeshStandardMaterial({color:0x5b4234}),5,1,4);
  box(interior,1.5,2.6,0.4,new THREE.MeshStandardMaterial({color:0x4c6571}),-5,1.3,-7.75);
  const lamp = new THREE.PointLight(0xffd6a1,22,24); lamp.position.set(0,5,0); interior.add(lamp);
  const interiorPlayer = new THREE.Mesh(new THREE.CapsuleGeometry(0.45,1,4,8),bodyMat); interiorPlayer.position.set(0,1.1,4); interior.add(interiorPlayer);
}
buildInterior();

function drawMinimap() {
  const c = $('minimap'), ctx = c.getContext('2d'), w = c.width, h = c.height;
  ctx.clearRect(0,0,w,h); ctx.fillStyle='#172a34'; ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#28667a'; ctx.fillRect(0,0,w,52);
  ctx.strokeStyle='#b6b1a1'; ctx.lineWidth=5;
  for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(18+i*34,55);ctx.lineTo(18+i*34,170);ctx.stroke();}
  for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(5,75+i*27);ctx.lineTo(175,75+i*27);ctx.stroke();}
  ctx.fillStyle='#d9b98a'; ctx.fillRect(23,92,24,24); ctx.fillRect(115,118,20,20);
  ctx.fillStyle='#f2e4cc'; ctx.beginPath(); ctx.arc(90,90,5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#ffbd65'; ctx.beginPath(); ctx.arc(90 + player.position.x*0.24, 90 + player.position.z*0.24, 5,0,Math.PI*2); ctx.fill();
}
function updateClock() {
  const total = 9*60 + 30 + Math.floor(elapsed*3);
  $('clock').textContent = String(Math.floor(total/60)%24).padStart(2,'0')+':'+String(total%60).padStart(2,'0');
}
function setPlaying(value) {
  playing = value;
  $('main-menu').classList.toggle('hidden',value);
  $('hud').classList.toggle('hidden',!value);
  $('objective').classList.toggle('hidden',!value);
  $('joystick').classList.toggle('hidden',!value || !isMobile);
  $('controls-hint').classList.toggle('hidden',!value || isMobile);
  $('map-wrap').classList.toggle('hidden',!value);
  $('pause-menu').classList.add('hidden');
}
function saveGame() {
  localStorage.setItem('istanbul-city-save',JSON.stringify({x:player.position.x,z:player.position.z,quality:settings.quality,shadows:settings.shadows}));
}
function startGame() {
  if (Number.isFinite(saved.x)) player.position.set(saved.x,0,saved.z);
  setPlaying(true); showToast('İstanbul’a hoş geldin. Şehri keşfet!');
}

const keys = new Set();
addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==='e' && playing){if(inside)exitInterior();else if(player.position.distanceTo(new THREE.Vector3(-8,0,65))<14)enterInterior();}});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
$('play').addEventListener('click',startGame);
$('continue').addEventListener('click',startGame);
$('pause').addEventListener('click',()=>{playing=false;$('pause-menu').classList.remove('hidden');saveGame();});
$('resume').addEventListener('click',()=>{playing=true;$('pause-menu').classList.add('hidden');});
$('main-menu-button').addEventListener('click',()=>{saveGame();setPlaying(false);});
$('settings-open').addEventListener('click',()=>{$('settings').classList.remove('hidden');$('quality').value=settings.quality;$('shadows').value=settings.shadows;});
$('settings-close').addEventListener('click',()=>$('settings').classList.add('hidden'));
$('settings-save').addEventListener('click',()=>{
  settings.quality=$('quality').value;settings.shadows=$('shadows').value;
  localStorage.setItem('istanbul-city-save',JSON.stringify({...saved,...settings}));
  $('settings').classList.add('hidden');showToast('Grafik ayarları kaydedildi. Yeniden başlatınca tümü uygulanır.');
});

// Touch joystick
const joy=$('joystick'),stick=$('stick');let pointer=null;
joy.addEventListener('pointerdown',e=>{pointer=e.pointerId;joy.setPointerCapture(pointer);});
joy.addEventListener('pointermove',e=>{
  if(pointer!==e.pointerId)return;
  const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),max=43,k=len>max?max/len:1;
  stick.style.transform=`translate(${dx*k}px,${dy*k}px)`;
  move.x=dx*k/max;move.z=dy*k/max;
});
function resetJoy(){pointer=null;stick.style.transform='translate(0,0)';move.x=0;move.z=0;}
joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),0.04);
  if(playing && !inside){
    elapsed+=dt;
    const forward=(keys.has('w')||keys.has('arrowup')?-1:0)+(keys.has('s')||keys.has('arrowdown')?1:0)+move.z;
    const strafe=(keys.has('d')||keys.has('arrowright')?1:0)+(keys.has('a')||keys.has('arrowleft')?-1:0)+move.x;
    const input=new THREE.Vector3(strafe,0,forward);
    if(input.lengthSq()>1)input.normalize();
    const speed=(keys.has('shift')?13:7.5);
    const direction=new THREE.Vector3(input.x,0,input.z).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
    velocity.lerp(direction.multiplyScalar(speed),Math.min(1,dt*9));
    const next=player.position.clone().addScaledVector(velocity,dt);
    next.x=THREE.MathUtils.clamp(next.x,-112,112);next.z=THREE.MathUtils.clamp(next.z,-185,185);
    player.position.copy(next);
    if(velocity.lengthSq()>0.3)player.rotation.y=Math.atan2(velocity.x,velocity.z);
    const target=player.position.clone().add(new THREE.Vector3(0,3.5,9).applyAxisAngle(new THREE.Vector3(0,1,0),player.rotation.y));
    camera.position.lerp(target,1-Math.pow(0.001,dt));camera.lookAt(player.position.x,player.position.y+1.4,player.position.z);
    $('interaction').classList.toggle('hidden',player.position.distanceTo(new THREE.Vector3(-8,0,65))>14);
    $('district').textContent=player.position.z>20?'BALAT · FATİH':player.position.z>-45?'GALATA · BEYOĞLU':'SULTANAHMET · FATİH';
    updateClock();drawMinimap();
  }
  renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
$('loading').classList.add('done');
setTimeout(()=>$('loading').remove(),700);
addEventListener('pagehide',saveGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();});
