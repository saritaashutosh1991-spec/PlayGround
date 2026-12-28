import * as THREE from 'three';

const canvas = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8298a0);
scene.fog = new THREE.FogExp2(0x8298a0, 0.00155);
const camera = new THREE.PerspectiveCamera(67, innerWidth / innerHeight, 0.1, 1800);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

scene.add(new THREE.HemisphereLight(0xc5e1e4, 0x26323b, 1.75));
const sun = new THREE.DirectionalLight(0xffd0a0, 3.2);
sun.position.set(-260, 310, 120);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -350; sun.shadow.camera.right = 350; sun.shadow.camera.top = 350; sun.shadow.camera.bottom = -350;
sun.shadow.bias = -0.00028;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x92c9dc, 1.1); fill.position.set(200, 80, -260); scene.add(fill);
const sunBall = new THREE.Mesh(new THREE.SphereGeometry(27, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd09a, fog: false }));
sunBall.position.set(-420, 190, -800); scene.add(sunBall);

const mat = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const asphalt = mat(0x202c34, 0.94), sidewalk = mat(0x596168, 0.9), concrete = mat(0x747c7c, .86);
const roadMat = mat(0x253139, .83), glassA = mat(0x172b3a, .25, .6), glassB = mat(0x28414d, .28, .52), stoneA = mat(0x495158), stoneB = mat(0x665e56), stoneC = mat(0x303d45), roofMat = mat(0x343e42);
const warmWindow = new THREE.MeshStandardMaterial({ color: 0xffc880, emissive: 0xffa64d, emissiveIntensity: 1.7, roughness: .36 });
const coolWindow = new THREE.MeshStandardMaterial({ color: 0x9cc7d6, emissive: 0x75b9d1, emissiveIntensity: .85, roughness: .35 });
const darkWindow = mat(0x182b35, .22, .45);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), asphalt); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// A soft procedural sky glow and distant skyline give the district a warm dusk horizon.
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1250, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { top: { value: new THREE.Color(0x334a60) }, horizon: { value: new THREE.Color(0xd59d79) } }, vertexShader: 'varying vec3 v; void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec3 v; uniform vec3 top; uniform vec3 horizon; void main(){float h=smoothstep(-.12,.62,v.y); vec3 c=mix(horizon,top,h); float glow=pow(max(0.0,1.0-abs(v.y+.02)*6.0),5.0); c+=vec3(.20,.10,.04)*glow; gl_FragColor=vec4(c,1.0);}' }));
scene.add(skyDome);

const buildings = [], anchors = [], relays = [];
const windowGeo = new THREE.BoxGeometry(1, 1, .12);
const relayMat = new THREE.MeshStandardMaterial({ color: 0x80e7d0, emissive: 0x30eacb, emissiveIntensity: 2.4, metalness: .25, roughness: .22 });
const relayRingMat = new THREE.MeshBasicMaterial({ color: 0x88ffe0, transparent: true, opacity: .8 });
const towerColors = [stoneA, stoneB, stoneC, glassA, glassB];
const random = (() => { let s = 7331; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
function addBuilding(x, z, w, d, h, idx) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.userData = { x, z, w, d, h }; scene.add(g);
  const bodyMat = towerColors[idx % towerColors.length];
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat); body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + .8, 1.25, d + .8), idx % 3 === 0 ? darkWindow : roofMat); roof.position.y = h + .55; roof.castShadow = true; g.add(roof);
  // Sparse rooftop equipment breaks up the skyline silhouette.
  for (let k=0;k<2+(idx%3);k++) { const ew=2+random()*5, eh=2+random()*7; const ac=new THREE.Mesh(new THREE.BoxGeometry(ew,eh,ew), mat(idx%2?0x4b5759:0x38474c,.7,.25)); ac.position.set((random()-.5)*(w-ew-2),h+1.25+eh/2,(random()-.5)*(d-ew-2)); ac.castShadow=true; g.add(ac); }
  if (h > 76 && idx % 3 === 0) { const antenna = new THREE.Mesh(new THREE.CylinderGeometry(.13,.25,17,7), mat(0x677579,.36,.78)); antenna.position.set(w*.22,h+9,d*.14); antenna.castShadow=true; g.add(antenna); }
  // Procedural window bays, grouped by material to keep the city inexpensive.
  const instA = new THREE.InstancedMesh(windowGeo, warmWindow, 160); const instB = new THREE.InstancedMesh(windowGeo, coolWindow, 160); const instD = new THREE.InstancedMesh(windowGeo, darkWindow, 160);
  let ca=0, cb=0, cd=0; const dummy = new THREE.Object3D();
  const cols = Math.max(2, Math.floor(w/5.2)), rows = Math.min(24, Math.floor((h-5)/4.3));
  for(let side=0;side<4;side++){
    const count=side%2===0?cols:Math.max(2,Math.floor(d/5.2));
    for(let row=0;row<rows;row++) for(let col=0;col<count;col++) {
      if(random()<.18) continue;
      const ww=1.35, wh=1.85, px=-w/2+((col+1)/(count+1))*w, pz=-d/2+((col+1)/(count+1))*d;
      dummy.position.set(side===0?-w/2-.055:side===1?w/2+.055:px, 3.1+row*4.25, side===2?-d/2-.055:side===3?d/2+.055:pz);
      dummy.rotation.set(0,side===0?Math.PI/2:side===1?-Math.PI/2:side===2?0:Math.PI,0); dummy.scale.set(ww,wh,1); dummy.updateMatrix();
      const r=random(); if(r<.55&&ca<160)instA.setMatrixAt(ca++,dummy.matrix); else if(r<.79&&cb<160)instB.setMatrixAt(cb++,dummy.matrix); else if(cd<160)instD.setMatrixAt(cd++,dummy.matrix);
    }
  }
  instA.count=ca;instB.count=cb;instD.count=cd; g.add(instA,instB,instD);
  const anchor = new THREE.Vector3(x, h+6, z); anchors.push(anchor); buildings.push(g);
  // Three visible relays are positioned on distinct rooftops.
  if (idx === 75 || idx === 98 || idx === 109) {
    const relay = new THREE.Group(); relay.position.copy(anchor).add(new THREE.Vector3(0,2,0)); scene.add(relay);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.4,3.2,1.1,8), mat(0x38454c,.35,.65)); plinth.position.y=-1.1; relay.add(plinth);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.25,1), relayMat); core.position.y=.9; relay.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1,.07,8,32), relayRingMat); ring.rotation.x=Math.PI/2; ring.position.y=.1; relay.add(ring);
    const light = new THREE.PointLight(0x50f5d6,28,45,2); light.position.y=2; relay.add(light);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.9,.035,6,40), new THREE.MeshBasicMaterial({color:0x9affdf,transparent:true,opacity:.35})); halo.rotation.x=Math.PI/2;halo.position.y=.1;relay.add(halo);
    relays.push({group:relay,core,ring,active:true,position:relay.position.clone()});
  }
}
let bi=0;
for(let iz=-6;iz<=6;iz++) for(let ix=-6;ix<=6;ix++) {
  const x=ix*125+62.5, z=iz*125+62.5;
  const w=42+random()*24,d=42+random()*24,h=27+random()*105;
  addBuilding(x,z,w,d,h,bi++);
}
// Urban blocks: side streets, marked avenues, sidewalks, lane dashes, street lamps and trees.
const roadGroup = new THREE.Group(); scene.add(roadGroup);
for(let k=-6;k<=6;k++) {
  for(const axis of ['x','z']) {
    const p=k*125;
    const road=new THREE.Mesh(new THREE.PlaneGeometry(axis==='x'?125:26,axis==='x'?26:125),roadMat); road.rotation.x=-Math.PI/2;road.position.set(axis==='x'?p:0,.012,axis==='z'?p:0);roadGroup.add(road);
    const sw1=new THREE.Mesh(new THREE.PlaneGeometry(axis==='x'?125:5,axis==='x'?5:125),sidewalk);sw1.rotation.x=-Math.PI/2;sw1.position.set(axis==='x'?p:15,.018,axis==='z'?p:15);roadGroup.add(sw1);
    const sw2=sw1.clone();sw2.position.set(axis==='x'?p:-15,.018,axis==='z'?p:-15);roadGroup.add(sw2);
    if(axis==='x') for(let j=-5;j<=5;j++) { const dash=new THREE.Mesh(new THREE.PlaneGeometry(5,.22),mat(0xb7aa86,.9));dash.rotation.x=-Math.PI/2;dash.position.set(p,.026,j*12.5);roadGroup.add(dash); }
  }
}
// streetlights along major avenues
for(let k=-4;k<=4;k+=2) for(let side of [-1,1]) for(let z=-500;z<=500;z+=160){
  const x=k*125+side*19;
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,7,7),mat(0x454d4e,.46,.74));pole.position.set(x,3.5,z);pole.castShadow=true;scene.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(2.2,.15,.18),mat(0x4b5250,.4,.7));arm.position.set(x+side*1,6.8,z);scene.add(arm);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),new THREE.MeshBasicMaterial({color:0xffd5a1}));bulb.position.set(x+side*2,6.6,z);scene.add(bulb);
}
// Tiny trees at selected corners add street-level scale.
const trunkMat=mat(0x554b40),leafMats=[mat(0x435850),mat(0x586752),mat(0x344c4b)];
for(let x=-560;x<=560;x+=125) for(let z=-560;z<=560;z+=125) for(const sx of [-1,1]) for(const sz of [-1,1]) {
  if(random()>.42) continue;
  const tx=x+sx*19,tz=z+sz*19;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.45,.65,6,6),trunkMat);trunk.position.set(tx,3,tz);trunk.castShadow=true;scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(3.2+random()*1.8,1),leafMats[Math.floor(random()*3)]);crown.position.set(tx,7.3,tz);crown.castShadow=true;scene.add(crown);
}

// Hero: a compact custom-built, articulated suit with a woven mask and raised chest insignia.
const hero = new THREE.Group(); scene.add(hero);
const suitBlue = new THREE.MeshStandardMaterial({color:0x183d57,roughness:.43,metalness:.18});
const suitRed = new THREE.MeshStandardMaterial({color:0xb3423d,roughness:.42,metalness:.12});
const trim = new THREE.MeshStandardMaterial({color:0xd9e9dc,roughness:.36,metalness:.22});
const darkSuit=mat(0x122632,.55,.14);
function limb(parent, radius, length, material, y) { const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*.82,radius,length,9),material);mesh.position.y=y;mesh.castShadow=true;parent.add(mesh);return mesh; }
const torso=new THREE.Group();torso.position.y=2.1;hero.add(torso);
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.66,.9,4,8),suitBlue);body.castShadow=true;torso.add(body);
const chest=new THREE.Mesh(new THREE.BoxGeometry(1.05,.82,.16),suitRed);chest.position.set(0,.27,.54);chest.castShadow=true;torso.add(chest);
const belt=new THREE.Mesh(new THREE.CylinderGeometry(.55,.58,.18,10),darkSuit);belt.position.y=-.48;torso.add(belt);
// emblem: sharp silver web-star motif
const emblem=new THREE.Group();emblem.position.set(0,.3,.64);torso.add(emblem);
const emblemCore=new THREE.Mesh(new THREE.OctahedronGeometry(.2,0),trim);emblem.add(emblemCore);
for(let i=0;i<6;i++){const arm=new THREE.Mesh(new THREE.CylinderGeometry(.025,.055,.55,5),trim);arm.position.set(Math.sin(i*Math.PI/3)*.17,Math.cos(i*Math.PI/3)*.17,0);arm.rotation.z=-i*Math.PI/3;emblem.add(arm);}
const head=new THREE.Group();head.position.set(0,1.38,.03);torso.add(head);
const maskMat=new THREE.MeshStandardMaterial({color:0xb3423d,roughness:.38,metalness:.08});
const mask=new THREE.Mesh(new THREE.SphereGeometry(.51,24,18),maskMat);mask.scale.set(.9,1.1,.88);mask.castShadow=true;head.add(mask);
const webCanvas=document.createElement('canvas');webCanvas.width=256;webCanvas.height=256;const ctx=webCanvas.getContext('2d');ctx.clearRect(0,0,256,256);ctx.strokeStyle='rgba(37,25,29,.46)';ctx.lineWidth=2;
for(let r=25;r<170;r+=26){ctx.beginPath();ctx.ellipse(128,128,r,r*.9,0,0,Math.PI*2);ctx.stroke();}for(let a=0;a<Math.PI*2;a+=Math.PI/8){ctx.beginPath();ctx.moveTo(128,128);ctx.lineTo(128+190*Math.cos(a),128+190*Math.sin(a));ctx.stroke();}
const webTexture=new THREE.CanvasTexture(webCanvas);webTexture.colorSpace=THREE.SRGBColorSpace;mask.material=new THREE.MeshStandardMaterial({color:0xffffff,map:webTexture,roughness:.48});
for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.18,12,8),trim);eye.scale.set(1.2,.56,.18);eye.position.set(side*.24,.02,.425);eye.rotation.z=side*-.22;head.add(eye);}
const arms=[],legs=[];
for(const side of [-1,1]){
  const arm=new THREE.Group();arm.position.set(side*.72,.71,0);torso.add(arm);limb(arm,.23,.76,suitRed,-.36);const fore=new THREE.Group();fore.position.y=-.72;arm.add(fore);limb(fore,.19,.7,suitBlue,-.33);const glove=new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),suitRed);glove.position.y=-.73;fore.add(glove);arms.push({arm,fore,side});
  const leg=new THREE.Group();leg.position.set(side*.34,-.52,0);torso.add(leg);limb(leg,.27,.78,suitBlue,-.38);const shin=new THREE.Group();shin.position.y=-.75;leg.add(shin);limb(shin,.21,.76,suitRed,-.38);const boot=new THREE.Mesh(new THREE.BoxGeometry(.3,.2,.55),darkSuit);boot.position.set(0,-.8,.12);shin.add(boot);legs.push({leg,shin,side});
}
const webLineMat=new THREE.MeshBasicMaterial({color:0xe9f5ef,transparent:true,opacity:.91});
let webLine=null; const swingDirection=new THREE.Vector3();

// Small hover units patrol the rooftops and attack if you linger nearby.
const drones=[];
const droneCoreMat=mat(0x293d44,.3,.7),droneGlow=new THREE.MeshStandardMaterial({color:0xff5d4b,emissive:0xff3928,emissiveIntensity:2,roughness:.25});
function makeDrone(pos){const group=new THREE.Group();scene.add(group);group.position.copy(pos);const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.15,1),droneCoreMat);core.castShadow=true;group.add(core);const eye=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),droneGlow);eye.position.z=.95;group.add(eye);for(let i=0;i<4;i++){const arm=new THREE.Mesh(new THREE.BoxGeometry(2.1,.1,.18),mat(0x61777a,.3,.8));arm.rotation.y=i*Math.PI/4;group.add(arm);const rotor=new THREE.Mesh(new THREE.TorusGeometry(.36,.055,6,16),mat(0x9eaca5,.35,.65));rotor.position.set(Math.cos(i*Math.PI/2)*1.6,.18,Math.sin(i*Math.PI/2)*1.6);group.add(rotor);}
const ring=new THREE.Mesh(new THREE.TorusGeometry(1.35,.035,5,24),new THREE.MeshBasicMaterial({color:0xff5e43,transparent:true,opacity:.7}));group.add(ring);drones.push({group,hp:3,alive:true,cooldown:0,base:pos.clone(),phase:random()*8});}
makeDrone(new THREE.Vector3(24,54,10));makeDrone(new THREE.Vector3(-118,90,-70));makeDrone(new THREE.Vector3(270,78,165));

const state={started:false,paused:false,health:100,completed:0,grounded:false,swinging:false,anchor:null,ropeLength:0,attackCooldown:0,invuln:0,elapsed:0,airtime:0};
const player={pos:new THREE.Vector3(0,3.2,95),vel:new THREE.Vector3(),yaw:0};
const keys={};
let cameraYaw=0,cameraPitch=.12,dragging=false,lastPointer={x:0,y:0};
const objectiveEl=document.querySelector('#objective-marker'),distEl=document.querySelector('#objective-distance');
function nearestRelay(){let best=null,dist=Infinity;for(const r of relays)if(r.active){const d=player.pos.distanceTo(r.position);if(d<dist){dist=d;best=r;}}return {relay:best,distance:dist};}
function showToast(text='SIGNAL RELAY DISRUPTED'){const t=document.querySelector('#toast');t.innerHTML=`${text} <b>+250 XP</b>`;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2100);}
function addFeed(text){const feed=document.querySelector('#event-feed');feed.innerHTML=`<span>18:42:${String(12+Math.floor(state.elapsed)%47).padStart(2,'0')}</span> ${text}`;}
function updateMission(){document.querySelector('#mission-progress').style.width=`${state.completed/3*100}%`;document.querySelector('#mission-count').textContent=`${state.completed} / 3`;if(state.completed>=3){document.querySelector('#mission-copy').textContent='The signal is clear. The city is yours tonight.';showToast('CITY SIGNAL RESTORED');addFeed('Dispatch: all relay signatures are offline. Nice work.');}}

function findAnchor(){let best=null,distance=110;for(const a of anchors){const d=player.pos.distanceTo(a);if(d<distance&&a.y>player.pos.y+8){distance=d;best=a;}}return best;}
function attachWeb(){const a=findAnchor();if(!a)return false;state.anchor=a;state.ropeLength=Math.max(14,Math.min(player.pos.distanceTo(a)*.88,74));state.swinging=true;document.querySelector('#swing-hint').style.opacity='1';return true;}
function releaseWeb(boost=true){if(!state.swinging)return;state.swinging=false;state.anchor=null;document.querySelector('#swing-hint').style.opacity='0';if(webLine){scene.remove(webLine);webLine.geometry.dispose();webLine=null;}if(boost){const forward=new THREE.Vector3(Math.sin(player.yaw),.18,-Math.cos(player.yaw));player.vel.addScaledVector(forward,11);}}
function makeWebShot(a,b,duration=250){const geom=new THREE.BufferGeometry().setFromPoints([a,b]);const line=new THREE.Line(geom,webLineMat);scene.add(line);setTimeout(()=>{scene.remove(line);geom.dispose();},duration);}
function attack(){if(state.attackCooldown>0)return;state.attackCooldown=.36;const candidates=drones.filter(d=>d.alive&&d.group.position.distanceTo(player.pos)<57).sort((a,b)=>a.group.position.distanceTo(player.pos)-b.group.position.distanceTo(player.pos));if(candidates.length){const d=candidates[0];makeWebShot(player.pos.clone().add(new THREE.Vector3(0,2.4,0)),d.group.position.clone(),280);d.hp--;d.group.scale.setScalar(d.hp===1?.7:.84);addFeed(d.hp<=0?'Threat neutralized.':'Web strike connected.');if(d.hp<=0){d.alive=false;d.group.rotation.x+=Math.PI/2;showToast('THREAT NEUTRALIZED');setTimeout(()=>{if(d.group.parent)scene.remove(d.group);},1100);}}
  else {const forward=new THREE.Vector3(Math.sin(player.yaw),0,-Math.cos(player.yaw));makeWebShot(player.pos.clone().add(new THREE.Vector3(0,2.5,0)),player.pos.clone().addScaledVector(forward,28).add(new THREE.Vector3(0,5,0)),180);player.vel.addScaledVector(forward,1.7);}
  const swing=arms; swing.forEach(({arm,fore,side})=>{if(side===1){arm.rotation.x=-1.2;arm.rotation.z=-.6;fore.rotation.x=-1.3;setTimeout(()=>{arm.rotation.x=0;arm.rotation.z=0;fore.rotation.x=0;},220);}});
}

window.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&state.started&&!state.paused){if(state.swinging)releaseWeb(true);else if(state.grounded){player.vel.y=12.8;state.grounded=false;}}if(e.code==='KeyE'&&state.started){const {relay,distance}=nearestRelay();if(relay&&distance<14){relay.active=false;relay.group.visible=false;state.completed++;updateMission();showToast();addFeed('Relay disabled. One less dead zone.');}}if(e.code==='Escape'&&state.started)togglePause();if(e.code==='ShiftLeft'||e.code==='ShiftRight'){if(state.started&&!state.paused&&!state.swinging)attachWeb();}});
window.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='ShiftLeft'||e.code==='ShiftRight')releaseWeb(false);});
canvas.addEventListener('pointerdown',e=>{if(!state.started||state.paused)return;dragging=true;lastPointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);if(e.button===0)attack();});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;cameraYaw-=dx*.004;cameraPitch=THREE.MathUtils.clamp(cameraPitch+dy*.003,-.2,.62);lastPointer={x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());

function togglePause(){state.paused=!state.paused;document.querySelector('#pause-screen').classList.toggle('hidden',!state.paused);}
document.querySelector('#pause-button').addEventListener('click',()=>{if(state.started)togglePause();});document.querySelector('#resume-button').addEventListener('click',togglePause);
document.querySelector('#start-button').addEventListener('click',()=>{state.started=true;document.querySelector('#start-screen').classList.remove('ready');document.querySelector('#control-hint').style.opacity='1';});

// Touch controls mirror keyboard actions and preserve a drag area for camera orbit.
if('ontouchstart' in window){const controls=document.createElement('div');controls.className='mobile-controls';controls.innerHTML='<div class="touch-stick" id="touch-stick"><i></i></div><button id="touch-swing">SWING</button><button id="touch-jump">JUMP</button><button id="touch-hit">WEB</button>';document.querySelector('#game-shell').append(controls);
  const stick=document.querySelector('#touch-stick'),nub=stick.querySelector('i');let sx=0,sy=0;
  stick.addEventListener('touchstart',e=>{e.preventDefault();sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:false});stick.addEventListener('touchmove',e=>{e.preventDefault();const t=e.touches[0],dx=THREE.MathUtils.clamp((t.clientX-sx)/45,-1,1),dy=THREE.MathUtils.clamp((t.clientY-sy)/45,-1,1);nub.style.transform=`translate(${dx*17}px,${dy*17}px)`;keys.KeyW=dy<-.2;keys.KeyS=dy>.2;keys.KeyA=dx<-.2;keys.KeyD=dx>.2;},{passive:false});stick.addEventListener('touchend',()=>{keys.KeyW=keys.KeyS=keys.KeyA=keys.KeyD=false;nub.style.transform='';});
  const swingBtn=document.querySelector('#touch-swing');swingBtn.addEventListener('touchstart',e=>{e.preventDefault();keys.ShiftLeft=true;attachWeb();},{passive:false});swingBtn.addEventListener('touchend',()=>{keys.ShiftLeft=false;releaseWeb(false);});document.querySelector('#touch-jump').addEventListener('touchstart',e=>{e.preventDefault();if(state.swinging)releaseWeb(true);else if(state.grounded)player.vel.y=12.8;},{passive:false});document.querySelector('#touch-hit').addEventListener('touchstart',e=>{e.preventDefault();attack();},{passive:false});
}

const clock=new THREE.Clock();
function update(dt){if(!state.started||state.paused)return;const previousY=player.pos.y;state.elapsed+=dt;state.attackCooldown=Math.max(0,state.attackCooldown-dt);state.invuln=Math.max(0,state.invuln-dt);
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0), strafe=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  // Movement follows camera yaw, with acceleration and air control.
  const move=new THREE.Vector3(Math.sin(cameraYaw),0,-Math.cos(cameraYaw));const right=new THREE.Vector3(Math.cos(cameraYaw),0,Math.sin(cameraYaw));
  const input=new THREE.Vector3().addScaledVector(move,forward).addScaledVector(right,strafe);if(input.lengthSq()>1)input.normalize();
  if(input.lengthSq()>.01)player.yaw=Math.atan2(input.x,-input.z);
  if(!state.swinging){const max=state.grounded?17:12;player.vel.x=THREE.MathUtils.damp(player.vel.x,input.x*max, state.grounded?5:1.9,dt);player.vel.z=THREE.MathUtils.damp(player.vel.z,input.z*max,state.grounded?5:1.9,dt);player.vel.y-=24*dt;}
  else {
    const toAnchor=new THREE.Vector3().subVectors(state.anchor,player.pos);const dist=toAnchor.length();toAnchor.normalize();
    player.vel.y-=20*dt;
    const tangentForce=new THREE.Vector3().addScaledVector(move,forward*19).addScaledVector(right,strafe*19);player.vel.addScaledVector(tangentForce,dt);
    player.pos.addScaledVector(player.vel,dt);
    const rope=new THREE.Vector3().subVectors(player.pos,state.anchor);const len=rope.length();if(len>state.ropeLength){rope.normalize();player.pos.copy(state.anchor).addScaledVector(rope,state.ropeLength);const radial=player.vel.dot(rope);if(radial>0)player.vel.addScaledVector(rope,-radial);}
  }
  if(!state.swinging)player.pos.addScaledVector(player.vel,dt);
  // Ground collision on the road grid; falling below street level resets to a safe ledge.
  if(player.pos.y<2.3){player.pos.y=2.3;player.vel.y=0;state.grounded=true;if(state.swinging)releaseWeb(false);}else state.grounded=false;
  // Rooftops and walls are solid: land from above, otherwise resolve against the nearest face.
  for(const building of buildings){const b=building.userData,dx=player.pos.x-b.x,dz=player.pos.z-b.z;if(Math.abs(dx)>b.w/2+.7||Math.abs(dz)>b.d/2+.7)continue;const roofY=b.h+2.3;if(previousY>=roofY&&player.pos.y<roofY&&player.vel.y<=0){player.pos.y=roofY;player.vel.y=0;state.grounded=true;if(state.swinging)releaseWeb(false);continue;}if(player.pos.y<roofY){const px=b.w/2+.9-Math.abs(dx),pz=b.d/2+.9-Math.abs(dz);if(px<pz){player.pos.x=b.x+Math.sign(dx||1)*(b.w/2+.9);player.vel.x=0;}else{player.pos.z=b.z+Math.sign(dz||1)*(b.d/2+.9);player.vel.z=0;}}}
  player.pos.x=THREE.MathUtils.clamp(player.pos.x,-680,680);player.pos.z=THREE.MathUtils.clamp(player.pos.z,-680,680);
  hero.position.copy(player.pos);hero.rotation.y=player.yaw;
  state.airtime=state.grounded?0:state.airtime+dt;
  const moving=input.lengthSq()>.05,phase=state.elapsed*11;
  torso.rotation.x=state.swinging?-.25:THREE.MathUtils.damp(torso.rotation.x,moving?-.08:0,6,dt);
  arms.forEach(({arm,fore,side})=>{if(state.swinging){arm.rotation.x=-1.9;arm.rotation.z=side*.15;fore.rotation.x=-.8;}else if(!state.grounded){arm.rotation.x=-.45;arm.rotation.z=side*.24;}else{arm.rotation.x=moving?Math.sin(phase+side)*.55:0;arm.rotation.z=side*.05;fore.rotation.x=0;}});
  legs.forEach(({leg,shin,side})=>{if(state.swinging){leg.rotation.x=side*.65;shin.rotation.x=-.7;}else if(!state.grounded){leg.rotation.x=side*.36;shin.rotation.x=-.2;}else{leg.rotation.x=moving?Math.sin(phase+side)*.72:0;shin.rotation.x=moving?Math.max(0,-Math.sin(phase+side))*.55:0;}});
  // Rope, chase camera, and low-latency speed readout.
  if(state.swinging){const start=player.pos.clone().add(new THREE.Vector3(0,3.05,0));if(!webLine){webLine=new THREE.Line(new THREE.BufferGeometry(),webLineMat);scene.add(webLine);}webLine.geometry.dispose();webLine.geometry=new THREE.BufferGeometry().setFromPoints([start,state.anchor]);document.querySelector('#swing-hint').style.opacity='1';} else if(webLine){scene.remove(webLine);webLine.geometry.dispose();webLine=null;}
  const camTarget=player.pos.clone().add(new THREE.Vector3(0,2.4,0));const behind=new THREE.Vector3(Math.sin(cameraYaw+cameraPitch*0)*-1,0,Math.cos(cameraYaw)*1); // replaced below with explicit orbit vector
  const orbit=new THREE.Vector3(Math.sin(cameraYaw),0,Math.cos(cameraYaw));const desired=camTarget.clone().addScaledVector(orbit,10.5);desired.y+=4.2-cameraPitch*7;
  camera.position.lerp(desired,1-Math.exp(-5.5*dt));const look=camTarget.clone().add(new THREE.Vector3(0,1.1,0));if(state.swinging)look.lerp(state.anchor,.15);camera.lookAt(look);
  const {relay,distance}=nearestRelay();if(relay){distEl.textContent=`${Math.round(distance)} m`;const v=relay.position.clone().project(camera);const left=THREE.MathUtils.clamp((v.x*.5+.5)*innerWidth,70,innerWidth-70),top=THREE.MathUtils.clamp((-v.y*.5+.5)*innerHeight,80,innerHeight-100);objectiveEl.style.left=`${left}px`;objectiveEl.style.top=`${top}px`;objectiveEl.classList.toggle('offscreen',v.z>1||Math.abs(v.x)>1.2||Math.abs(v.y)>1.2);document.querySelector('#mission-copy').textContent=distance<14?'Press E to disrupt this signal relay.':'Disrupt the signal relays before the city goes dark.';}else{distEl.textContent='DONE';}
  const speed=Math.round(player.vel.length()*3.6);document.querySelector('#speed-value').textContent=String(speed).padStart(3,'0');
  // patrol drones drift and close in; a clear web strike disables them.
  for(const d of drones){if(!d.alive)continue;d.cooldown-=dt;d.phase+=dt;const p=d.group.position;const toPlayer=new THREE.Vector3().subVectors(player.pos,p);const distanceToPlayer=toPlayer.length();if(distanceToPlayer<90){toPlayer.normalize();p.addScaledVector(toPlayer,Math.min(10*dt,distanceToPlayer*.04));}else{p.x=d.base.x+Math.sin(d.phase*.7)*8;p.z=d.base.z+Math.cos(d.phase*.6)*8;}p.y=d.base.y+Math.sin(d.phase*1.6)*2.1;d.group.rotation.y+=dt*.4;d.group.rotation.z=Math.sin(d.phase)*.08;
    if(distanceToPlayer<7&&d.cooldown<=0&&state.invuln<=0){state.health=Math.max(0,state.health-12);state.invuln=1.15;d.cooldown=2.3;document.querySelector('#health-fill').style.width=`${state.health}%`;document.querySelector('#health-value').textContent=state.health;document.querySelector('#damage-flash').classList.add('hit');setTimeout(()=>document.querySelector('#damage-flash').classList.remove('hit'),170);if(state.health===0){state.health=100;player.pos.set(0,3.2,95);player.vel.set(0,0,0);document.querySelector('#health-fill').style.width='100%';document.querySelector('#health-value').textContent='100';showToast('SUIT REBOOTED');}}
  }
  document.querySelector('#clock').textContent=`18:${String(42+Math.floor(state.elapsed/60)%18).padStart(2,'0')}`;
  // Minimal heading/map motion, kept subtle to avoid distracting from the world.
  document.querySelector('.map-player').style.transform=`translate(-50%,-50%) rotate(${player.yaw}rad)`;
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.035);if(state.started&&!state.paused)update(dt);else {state.elapsed+=dt;const t=clock.elapsedTime;camera.position.lerp(new THREE.Vector3(0,28,132),.012);camera.lookAt(0,28,75);hero.rotation.y=Math.sin(t*.25)*.08;}
  for(const r of relays){if(!r.active)continue;r.core.rotation.y+=dt*.8;r.ring.rotation.z+=dt*.35;r.group.children[0].rotation.y-=dt*.2;}
  renderer.render(scene,camera);
}

function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));}
window.addEventListener('resize',resize);
setTimeout(()=>{document.querySelector('#loading').classList.add('done');document.querySelector('#start-screen').classList.add('ready');},850);
animate();
