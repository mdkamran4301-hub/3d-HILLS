import * as THREE from '../vendor/three.module.min.js';
import {
  STAGES,
  VEHICLES,
  UPGRADES,
  MAX_UPGRADE_LEVEL,
  getUpgradeCost,
  loadSave,
  persistSave,
} from './config.js';
import { SoundEngine } from './audio.js';
import { TerrainSystem } from './terrain.js';
import { buildVehicleVisual } from './vehicles.js';

const $ = (id) => document.getElementById(id);

const ui = {
  canvas: $('game-canvas'),
  popupLayer: $('popup-layer'),
  hud: $('hud'),
  controls: $('controls'),
  fuelPill: $('fuel-pill'),
  fuelBar: $('fuel-bar'),
  fuelText: $('fuel-text'),
  hudCoins: $('hud-coins'),
  hudDist: $('hud-dist'),
  hudBest: $('hud-best'),
  hudSpeed: $('hud-speed'),
  hudStageTag: $('hud-stage-tag'),
  hudAirTag: $('hud-air-tag'),
  nitroBar: $('nitro-bar'),
  rpmArc: $('rpm-arc'),
  rpmNeedle: $('rpm-needle'),
  btnCam: $('btn-cam'),
  btnMute: $('btn-mute'),
  btnPause: $('btn-pause'),
  btnBrake: $('btn-brake'),
  btnGas: $('btn-gas'),
  btnBoost: $('btn-boost'),
  menuScreen: $('menu-screen'),
  menuBank: $('menu-bank'),
  menuBest: $('menu-best'),
  stageGrid: $('stage-grid'),
  vehicleGrid: $('vehicle-grid'),
  btnPlay: $('btn-play'),
  btnGarage: $('btn-garage'),
  garageScreen: $('garage-screen'),
  garageVehicleName: $('garage-vehicle-name'),
  garageBank: $('garage-bank'),
  upgradeList: $('upgrade-list'),
  btnGarageBack: $('btn-garage-back'),
  btnGaragePlay: $('btn-garage-play'),
  pauseScreen: $('pause-screen'),
  btnResume: $('btn-resume'),
  btnRestartPause: $('btn-restart-pause'),
  btnMenuPause: $('btn-menu-pause'),
  gameoverScreen: $('gameover-screen'),
  goReason: $('go-reason'),
  goTitle: $('go-title'),
  goDist: $('go-dist'),
  goBest: $('go-best'),
  goCoins: $('go-coins'),
  goFlips: $('go-flips'),
  goRecordBanner: $('go-record-banner'),
  btnGoGarage: $('btn-go-garage'),
  btnRetry: $('btn-retry'),
  btnGoMenu: $('btn-go-menu'),
};

const save = loadSave();
const sound = new SoundEngine();

// --- Three.js Scene Setup ---
const renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 320);

const hemiLight = new THREE.HemisphereLight(0xaad8ff, 0x5c7d36, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5d6, 2.35);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 90;
sunLight.shadow.camera.left = -28;
sunLight.shadow.camera.right = 28;
sunLight.shadow.camera.top = 24;
sunLight.shadow.camera.bottom = -20;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);
scene.add(sunLight.target);

// Sky gradient dome attached to camera X
let skyDome = null;
function buildSkyDome(stage) {
  if (skyDome) scene.remove(skyDome);
  const skyGeo = new THREE.SphereGeometry(220, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(stage.skyTop) },
      bottomColor: { value: new THREE.Color(stage.skyBottom) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vPos;
      void main() {
        float h = clamp(normalize(vPos).y * 0.85 + 0.15, 0.0, 1.0);
        gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.72)), 1.0);
      }
    `,
  });
  skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);
}

// Soft floating clouds
const cloudGroup = new THREE.Group();
scene.add(cloudGroup);
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, transparent: true, opacity: 0.86 });
for (let i = 0; i < 16; i++) {
  const cg = new THREE.Group();
  const puffs = 3 + (i % 2);
  for (let j = 0; j < puffs; j++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(2.6 + (j === 1 ? 1.4 : 0), 10, 8), cloudMat);
    puff.position.set((j - 1) * 3.1, j === 1 ? 0.8 : 0, 0);
    puff.scale.set(1.25, 0.65, 0.8);
    cg.add(puff);
  }
  cg.position.set(-40 + i * 22, 22 + (i % 4) * 4.5, -45 - (i % 3) * 14);
  cloudGroup.add(cg);
}

// Pooled 3D Particle System (dust, nitro sparks, coin bursts)
const particles = [];
const particleGeo = new THREE.SphereGeometry(0.18, 6, 5);
function spawnParticle(x, y, z, vx, vy, vz, color, size = 1, life = 0.55) {
  if (particles.length > 140) {
    const old = particles.shift();
    scene.remove(old.mesh);
  }
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
  const mesh = new THREE.Mesh(particleGeo, mat);
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(size);
  scene.add(mesh);
  particles.push({ mesh, vx, vy, vz, life, maxLife: life, size });
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.material.dispose();
      particles.splice(i, 1);
      continue;
    }
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.vy += 1.8 * dt;
    const t = p.life / p.maxLife;
    p.mesh.material.opacity = t * 0.85;
    p.mesh.scale.setScalar(p.size * (0.65 + (1 - t) * 1.4));
  }
}

// --- Game State ---
let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
let cameraMode = 0; // 0 = classic 3/4 side follow, 1 = dynamic close chase
let currentStage = STAGES.find((s) => s.id === save.selectedStage) || STAGES[0];
let currentVehicle = VEHICLES.find((v) => v.id === save.selectedVehicle) || VEHICLES[0];

let terrain = null;
let vehicleVis = null;
let worldTime = 0;
let lastTs = 0;
let accumulator = 0;
let shake = 0;

const input = { gas: false, brake: false, boost: false };

// Vehicle physics state
const car = {
  x: 0,
  y: 2,
  vx: 0,
  vy: 0,
  angle: 0,
  omega: 0,
  wheelAngle: 0,
  rearComp: 0,
  frontComp: 0,
  rearGrounded: false,
  frontGrounded: false,
  fuel: 100,
  nitro: 70,
  rpm: 0,
  headBob: 0,
  airTime: 0,
  airAngleAccum: 0,
  wheelieTime: 0,
  maxDist: 0,
  runCoins: 0,
  flips: 0,
  upsideDownTimer: 0,
  outOfFuelTimer: 0,
  crashed: false,
  crashReason: '',
  stats: null,
};

function computeStats(veh, stage) {
  const up = save.upgrades[veh.id] || { engine: 1, suspension: 1, tires: 1, fuel: 1 };
  return {
    torque: veh.baseTorque * (1 + (up.engine - 1) * 0.16),
    maxSpeed: veh.baseMaxSpeed * (1 + (up.engine - 1) * 0.11),
    springK: veh.baseSpringK * (1 + (up.suspension - 1) * 0.15),
    damper: veh.baseDamper * (1 + (up.suspension - 1) * 0.12),
    grip: veh.baseGrip * stage.grip * (1 + (up.tires - 1) * 0.13),
    fuelDrain: veh.baseFuelDrain / (1 + (up.fuel - 1) * 0.10),
    airTorque: veh.baseAirTorque,
    gravity: stage.gravity,
    mass: veh.mass,
  };
}

function showPopup(text, color = 'gold') {
  const el = document.createElement('div');
  el.className = `float-popup ${color}`;
  el.textContent = text;
  ui.popupLayer.appendChild(el);
  setTimeout(() => el.remove(), 1180);
}

function setupWorld(stageId, vehicleId) {
  currentStage = STAGES.find((s) => s.id === stageId) || STAGES[0];
  currentVehicle = VEHICLES.find((v) => v.id === vehicleId) || VEHICLES[0];

  if (terrain) terrain.dispose();
  if (vehicleVis) scene.remove(vehicleVis.root);

  scene.fog = new THREE.Fog(currentStage.fogColor, currentStage.fogNear, currentStage.fogFar);
  buildSkyDome(currentStage);
  sunLight.color.setHex(currentStage.sunColor);
  sunLight.intensity = currentStage.sunIntensity;
  hemiLight.color.setHex(currentStage.hemiSky);
  hemiLight.groundColor.setHex(currentStage.hemiGround);
  hemiLight.intensity = currentStage.hemiIntensity;

  terrain = new TerrainSystem(scene, currentStage);
  terrain.update(0, 0);

  vehicleVis = buildVehicleVisual(currentVehicle);
  scene.add(vehicleVis.root);

  resetCarState();
  syncVehicleVisuals(0);
  updateCamera(1);
}

function resetCarState() {
  const groundY = terrain.getHeight(0);
  car.x = 0;
  car.y = groundY + currentVehicle.restLength + currentVehicle.wheelRadius * 0.85;
  car.vx = 0;
  car.vy = 0;
  car.angle = 0;
  car.omega = 0;
  car.wheelAngle = 0;
  car.rearComp = 0;
  car.frontComp = 0;
  car.rearGrounded = true;
  car.frontGrounded = true;
  car.fuel = 100;
  car.nitro = 75;
  car.rpm = 0;
  car.headBob = 0;
  car.airTime = 0;
  car.airAngleAccum = 0;
  car.wheelieTime = 0;
  car.maxDist = 0;
  car.runCoins = 0;
  car.flips = 0;
  car.upsideDownTimer = 0;
  car.outOfFuelTimer = 0;
  car.crashed = false;
  car.crashReason = '';
  car.stats = computeStats(currentVehicle, currentStage);
  shake = 0;

  ui.hudStageTag.textContent = currentStage.short;
  ui.hudBest.textContent = `BEST ${save.bestDistances[currentStage.id] || 0}m`;
  ui.hudCoins.textContent = '0';
  ui.hudDist.textContent = '0m';
  ui.hudAirTag.classList.add('hidden');
}

function finishRun(reasonTitle) {
  if (mode === 'gameover') return;
  mode = 'gameover';
  car.crashed = true;
  car.crashReason = reasonTitle;
  sound.updateEngine(0, false, false, false);
  if (reasonTitle === 'DRIVER DOWN') sound.playCrash();

  const dist = Math.floor(car.maxDist);
  const prevBest = save.bestDistances[currentStage.id] || 0;
  const isNewRecord = dist > prevBest;
  if (isNewRecord) save.bestDistances[currentStage.id] = dist;

  save.coins += car.runCoins;
  persistSave(save);

  ui.goReason.textContent = reasonTitle;
  ui.goTitle.textContent = isNewRecord ? 'AWESOME CLIMB!' : 'RUN COMPLETE';
  ui.goDist.textContent = `${dist}m`;
  ui.goBest.textContent = `${save.bestDistances[currentStage.id]}m`;
  ui.goCoins.textContent = `+${car.runCoins}`;
  ui.goFlips.textContent = `${car.flips}`;
  ui.goRecordBanner.classList.toggle('hidden', !isNewRecord);

  ui.hud.classList.add('hidden');
  ui.controls.classList.add('hidden');
  ui.gameoverScreen.classList.remove('hidden');
}

// --- Core Fixed-Timestep 2.5D Spring-Damper Physics ---
function physicsStep(dt) {
  const st = car.stats;
  const v = currentVehicle;
  const halfWB = v.wheelBase * 0.5;
  const cos = Math.cos(car.angle);
  const sin = Math.sin(car.angle);

  // Fuel consumption & nitro usage
  const hasFuel = car.fuel > 0;
  const throttle = hasFuel && input.gas;
  const braking = hasFuel && input.brake;
  const boosting = hasFuel && input.boost && car.nitro > 1;

  if (mode === 'playing') {
    const drainMult = boosting ? 1.55 : throttle ? 1.25 : braking ? 0.9 : 0.45;
    const drain = st.fuelDrain * drainMult;
    car.fuel = Math.max(0, car.fuel - drain * dt);
    if (boosting) car.nitro = Math.max(0, car.nitro - 28 * dt);
    else car.nitro = Math.min(100, car.nitro + 3.2 * dt);
  }

  let fx = 0;
  let fy = -st.gravity * st.mass;
  let torque = 0;

  const prevGrounded = car.rearGrounded || car.frontGrounded;

  // Evaluate both wheel suspension axles
  const axles = [
    { id: 'rear', lx: -halfWB },
    { id: 'front', lx: halfWB },
  ];

  let groundedCount = 0;
  let rearHubWorld = null;
  let frontHubWorld = null;

  for (const ax of axles) {
    // Strut anchor on chassis
    const anchorX = car.x + ax.lx * cos;
    const anchorY = car.y + ax.lx * sin;

    // Wheel rests along chassis -Y normal
    const downX = sin;
    const downY = -cos;
    const restHubX = anchorX + downX * v.restLength;
    const restHubY = anchorY + downY * v.restLength;

    const gY = terrain.getHeight(restHubX);
    const { nx, ny } = terrain.getNormal(restHubX);
    const minHubY = gY + v.wheelRadius;

    let comp = 0;
    let grounded = false;
    let hubX = restHubX;
    let hubY = restHubY;

    if (restHubY <= minHubY) {
      grounded = true;
      groundedCount++;
      const penetration = minHubY - restHubY;
      comp = Math.min(v.restLength * 0.72, penetration);
      hubY = Math.max(minHubY, anchorY + downY * (v.restLength - comp));

      // Anchor point velocity for damping
      const rX = anchorX - car.x;
      const rY = anchorY - car.y;
      const pointVx = car.vx - car.omega * rY;
      const pointVy = car.vy + car.omega * rX;
      const vNormal = pointVx * nx + pointVy * ny;

      const springForce = Math.max(0, st.springK * comp - st.damper * vNormal);
      const axFx = nx * springForce;
      const axFy = ny * springForce;
      fx += axFx;
      fy += axFy;
      torque += (rX * axFy - rY * axFx) * 0.56;

      // Hard bottom-out impulse so chassis never sinks on big jumps
      if (penetration > v.restLength * 0.65 && car.vy < -2) {
        fy += (penetration - v.restLength * 0.65) * 95 * st.mass;
      }

      // Tangential drive & braking traction along terrain slope (with mud/ice hazard modifiers!)
      const tx = ny;
      const ty = -nx;
      const vTang = pointVx * tx + pointVy * ty;
      const surfMod = terrain.getSurfaceModifier(restHubX);
      const localGrip = surfMod === 'ice' ? st.grip * 0.42 : surfMod === 'mud' ? st.grip * 0.68 : st.grip;

      if (surfMod === 'mud') {
        fx -= tx * vTang * 1.45 * st.mass;
        if (Math.abs(vTang) > 2.5 && Math.random() < 0.55) {
          spawnParticle(hubX - tx * 0.35, gY + 0.18, (Math.random() - 0.5) * 1.8, -tx * 3.0 + (Math.random() - 0.5) * 2, 2.2 + Math.random() * 2.5, (Math.random() - 0.5) * 1.5, 0x4b2f1b, 0.9 + Math.random() * 0.7, 0.5);
        }
      }

      if (throttle || boosting) {
        const speedFactor = Math.max(0.15, 1 - Math.abs(vTang) / (st.maxSpeed * (boosting ? 1.38 : 1.0)));
        const driveMag = st.torque * (boosting ? 1.75 : 1.0) * localGrip * 0.56 * speedFactor;
        fx += tx * driveMag;
        fy += ty * driveMag;
        // Authentic squat/wheelie torque on acceleration
        if (ax.id === 'rear') torque += (boosting ? 5.2 : 3.2) * st.mass;
        car.wheelAngle -= (vTang / v.wheelRadius + 5.5) * dt;
      } else if (braking) {
        if (vTang > 1.2) {
          // Strong brakes
          const brakeMag = Math.min(vTang * 8, 28) * localGrip * 0.6;
          fx -= tx * brakeMag;
          fy -= ty * brakeMag;
          torque -= 2.6 * st.mass;
        } else {
          // Reverse gear
          const revFactor = Math.max(0.12, 1 - Math.abs(vTang) / 13);
          const revMag = st.torque * 0.68 * localGrip * 0.5 * revFactor;
          fx -= tx * revMag;
          fy -= ty * revMag;
          if (ax.id === 'front') torque -= 2.2 * st.mass;
        }
        car.wheelAngle -= (vTang / v.wheelRadius - 3.5) * dt;
      } else {
        // Gentle rolling friction
        fx -= tx * vTang * 0.45 * st.mass;
        car.wheelAngle -= (vTang / v.wheelRadius) * dt;
      }

      // Kick up dust puffs when driving fast on ground
      if (Math.abs(vTang) > 5 && (throttle || boosting) && Math.random() < 0.35) {
        const dustColor = currentStage.id === 'canyon' ? 0xd98055 : currentStage.id === 'glacier' ? 0xe8f7ff : 0xc9b08a;
        spawnParticle(hubX - tx * 0.35, gY + 0.15, (Math.random() - 0.5) * 1.4, -tx * 2.5 + (Math.random() - 0.5), 1.4 + Math.random() * 1.8, (Math.random() - 0.5) * 1.2, dustColor, 0.8 + Math.random() * 0.9, 0.48);
      }
    } else {
      car.wheelAngle -= (car.vx / v.wheelRadius) * dt;
    }

    if (ax.id === 'rear') {
      car.rearComp = THREE.MathUtils.lerp(car.rearComp, comp, 0.45);
      car.rearGrounded = grounded;
      rearHubWorld = { x: hubX, y: hubY, axX: anchorX, axY: anchorY };
    } else {
      car.frontComp = THREE.MathUtils.lerp(car.frontComp, comp, 0.45);
      car.frontGrounded = grounded;
      frontHubWorld = { x: hubX, y: hubY, axX: anchorX, axY: anchorY };
    }
  }

  const nowGrounded = groundedCount > 0;

  // Air pitch control & stunt tracking
  if (!nowGrounded) {
    car.airTime += dt;
    car.airAngleAccum += car.omega * dt;
    if (input.gas) car.omega += st.airTorque * dt;
    if (input.brake) car.omega -= st.airTorque * dt;
    if (boosting) {
      fx += cos * st.torque * 0.55;
      fy += sin * st.torque * 0.55;
    }
    // Slight rotational damping in air
    car.omega *= 1 - 0.8 * dt;
  } else {
    // Landing rewards!
    if (!prevGrounded && car.airTime > 0.38) {
      sound.playLanding(Math.min(1, Math.abs(car.vy) / 14));
      if (car.airTime > 1.2) {
        const airBonus = Math.round(car.airTime * 120);
        car.runCoins += airBonus;
        showPopup(`AIR TIME +${airBonus}`, 'teal');
      }
      const flipCount = Math.floor(Math.abs(car.airAngleAccum) / (Math.PI * 1.72));
      if (flipCount >= 1) {
        const label = car.airAngleAccum > 0 ? 'BACKFLIP' : 'FRONTFLIP';
        const bonus = flipCount * 500;
        car.flips += flipCount;
        car.runCoins += bonus;
        car.nitro = Math.min(100, car.nitro + 30 * flipCount);
        sound.playStunt();
        showPopup(`${flipCount > 1 ? `${flipCount}X ` : ''}${label}! +${bonus}`, 'gold');
        shake = Math.max(shake, 0.35);
      }
    }
    car.airTime = 0;
    car.airAngleAccum = 0;
    // Ground angular damping
    car.omega *= 1 - 2.6 * dt;
  }

  // Wheelie bonus
  if (car.rearGrounded && !car.frontGrounded && car.vx > 4) {
    car.wheelieTime += dt;
    if (car.wheelieTime >= 1.5) {
      car.wheelieTime = 0;
      car.runCoins += 200;
      sound.playStunt();
      showPopup('WHEELIE! +200', 'green');
    }
  } else {
    car.wheelieTime = 0;
  }

  // Air drag & integrate linear/angular state
  fx -= car.vx * 0.28 * st.mass;
  fy -= car.vy * 0.08 * st.mass;

  const inertia = 1.65 * st.mass;
  car.vx += (fx / st.mass) * dt;
  car.vy += (fy / st.mass) * dt;
  car.omega += (torque / inertia) * dt;
  car.omega = THREE.MathUtils.clamp(car.omega, -8.5, 8.5);

  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.angle += car.omega * dt;

  // Prevent reversing past start wall
  if (car.x < -10) {
    car.x = -10;
    car.vx = Math.max(0, car.vx);
  }

  // Keep chassis above terrain floor
  const cGround = terrain.getHeight(car.x);
  if (car.y < cGround + 0.58) {
    car.y = cGround + 0.58;
    if (car.vy < 0) car.vy *= -0.15;
  }

  // Update RPM indicator & driver bobble head
  const targetRpm = THREE.MathUtils.clamp(
    (throttle || boosting ? 0.42 : 0.08) + Math.abs(car.vx) / st.maxSpeed * 0.62,
    0.05,
    1.0
  );
  car.rpm = THREE.MathUtils.lerp(car.rpm, targetRpm, 0.14);
  car.headBob = THREE.MathUtils.lerp(car.headBob, THREE.MathUtils.clamp(-fx * 0.012 + car.omega * 0.06, -0.35, 0.35), 0.18);

  // Nitro flame particles
  if (boosting) {
    const exX = car.x - cos * (v.chassisLength * 0.55) - sin * 0.25;
    const exY = car.y - sin * (v.chassisLength * 0.55) + cos * 0.25;
    spawnParticle(exX, exY, -0.45, -cos * 11, -sin * 11 + (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 0.6, Math.random() > 0.4 ? 0x3ef0ff : 0xffaa2b, 1.05, 0.22);
  }

  // Track max distance
  if (car.x > car.maxDist) car.maxDist = car.x;

  // Pickups collision
  for (const p of terrain.pickups) {
    if (p.collected) continue;
    const dx = car.x - p.x;
    const dy = (car.y + 0.45) - p.y;
    if (dx * dx + dy * dy < (p.radius + 0.9) * (p.radius + 0.9)) {
      p.collected = true;
      p.mesh.visible = false;
      if (p.type === 'coin') {
        car.runCoins += p.value;
        sound.playCoin(p.value);
        if (p.value >= 100) showPopup(`+${p.value} COINS!`, 'gold');
        for (let i = 0; i < 6; i++) {
          spawnParticle(p.x, p.y, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 2, 0xffd036, 0.6, 0.38);
        }
      } else if (p.type === 'fuel') {
        car.fuel = 100;
        sound.playFuel();
        showPopup('FUEL FULL!', 'green');
        for (let i = 0; i < 8; i++) {
          spawnParticle(p.x, p.y, 0, (Math.random() - 0.5) * 4, 2 + Math.random() * 4, (Math.random() - 0.5) * 2, 0x2ed573, 0.72, 0.42);
        }
      } else {
        car.nitro = Math.min(100, car.nitro + p.value);
        sound.playNitroPickup();
        showPopup('NITRO BOOST!', 'teal');
      }
    }
  }

  // Smashable wooden crate collisions!
  for (const cr of terrain.crates) {
    if (cr.smashed) continue;
    const dx = car.x - cr.x;
    const dy = (car.y + 0.35) - cr.y;
    if (dx * dx + dy * dy < (cr.radius + 1.35) * (cr.radius + 1.35)) {
      cr.smashed = true;
      cr.mesh.visible = false;
      car.vx *= 0.88;
      car.runCoins += 15;
      shake = Math.max(shake, 0.32);
      sound.playSmash();
      showPopup('SMASH! +15', 'gold');
      for (let i = 0; i < 12; i++) {
        spawnParticle(
          cr.x,
          cr.y,
          (Math.random() - 0.5) * 1.4,
          car.vx * 0.45 + (Math.random() - 0.5) * 7,
          2.5 + Math.random() * 6,
          (Math.random() - 0.5) * 4,
          i % 2 === 0 ? 0xb97a3d : 0x6b411b,
          0.95 + Math.random() * 0.85,
          0.62
        );
      }
    }
  }

  // Check Driver Down (head collision with terrain when upside down!)
  const headX = car.x + v.headOffset.x * cos - v.headOffset.y * sin;
  const headY = car.y + v.headOffset.x * sin + v.headOffset.y * cos;
  const headGround = terrain.getHeight(headX);
  const upsideDown = Math.cos(car.angle) < -0.25;
  if (upsideDown && headY < headGround + 0.36) {
    car.upsideDownTimer += dt;
    if (car.upsideDownTimer > 0.22) {
      shake = 0.65;
      finishRun('DRIVER DOWN');
    }
  } else {
    car.upsideDownTimer = Math.max(0, car.upsideDownTimer - dt * 2);
  }

  // Check Out of Fuel stop
  if (car.fuel <= 0) {
    if (Math.abs(car.vx) < 0.75) {
      car.outOfFuelTimer += dt;
      if (car.outOfFuelTimer > 1.25) {
        finishRun('OUT OF FUEL');
      }
    } else {
      car.outOfFuelTimer = 0;
    }
  } else {
    car.outOfFuelTimer = 0;
  }

  car._hubs = { rear: rearHubWorld, front: frontHubWorld };
}

function syncVehicleVisuals(dt) {
  if (!vehicleVis) return;
  const v = currentVehicle;
  const cos = Math.cos(car.angle);
  const sin = Math.sin(car.angle);
  const halfWB = v.wheelBase * 0.5;

  vehicleVis.chassis.position.set(car.x, car.y, 0);
  vehicleVis.chassis.rotation.z = car.angle;
  vehicleVis.headPivot.rotation.z = car.headBob;
  vehicleVis.flame.visible = mode === 'playing' && car.fuel > 0 && input.boost && car.nitro > 1;
  if (vehicleVis.flame.visible) {
    vehicleVis.flame.scale.set(1, 0.8 + Math.random() * 0.55, 1);
  }

  const updateAxle = (wheels, strut, axleBar, lx, comp) => {
    const anchorX = car.x + lx * cos;
    const anchorY = car.y + lx * sin;
    const len = v.restLength - comp;
    const hx = anchorX + sin * len;
    const hy = anchorY - cos * len;
    for (let i = 0; i < 2; i++) {
      const z = i === 0 ? vehicleVis.wheels.zOffset : -vehicleVis.wheels.zOffset;
      wheels[i].position.set(hx, hy, z);
      wheels[i].rotation.z = car.wheelAngle;
    }
    const midX = (anchorX + hx) * 0.5;
    const midY = (anchorY + hy) * 0.5;
    strut.position.set(midX, midY, vehicleVis.wheels.zOffset - (currentVehicle.isMonster ? 0.42 : 0.14));
    strut.scale.y = Math.max(0.28, len);
    strut.rotation.z = car.angle;
    if (axleBar) {
      axleBar.position.set(hx, hy, 0);
      axleBar.rotation.z = car.angle;
    }
  };

  updateAxle(vehicleVis.wheels.rear, vehicleVis.struts.rear, vehicleVis.axles?.rear, -halfWB, car.rearComp);
  updateAxle(vehicleVis.wheels.front, vehicleVis.struts.front, vehicleVis.axles?.front, halfWB, car.frontComp);

  sound.updateEngine(car.rpm, input.gas, input.boost && car.nitro > 1 && car.fuel > 0, mode === 'playing');
  if (dt > 0 && skyDome) {
    skyDome.position.set(car.x, car.y, 0);
    cloudGroup.position.x = Math.floor(car.x / 180) * 180;
  }
}

function updateCamera(dt) {
  const lookAhead = THREE.MathUtils.clamp(car.vx * 0.36, 1.5, 9.5);
  const speedZoom = THREE.MathUtils.clamp(Math.abs(car.vx) * 0.18 + car.airTime * 2.2, 0, 6.2);

  let targetPos;
  let lookAt;
  if (cameraMode === 0) {
    targetPos = new THREE.Vector3(car.x + lookAhead * 0.65, car.y + 4.4 + speedZoom * 0.25, 16.5 + speedZoom);
    lookAt = new THREE.Vector3(car.x + lookAhead, car.y + 1.0, 0);
  } else {
    targetPos = new THREE.Vector3(car.x - 10.5, car.y + 5.2 + speedZoom * 0.2, 10.2 + speedZoom * 0.5);
    lookAt = new THREE.Vector3(car.x + lookAhead + 2.5, car.y + 0.9, 0);
  }

  const alpha = dt >= 1 ? 1 : 1 - Math.exp(-5.5 * dt);
  camera.position.lerp(targetPos, alpha);
  if (shake > 0) {
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake;
    shake = Math.max(0, shake - dt * 1.6);
  }
  camera.lookAt(lookAt);

  // Move sun shadow frustum smoothly with vehicle
  sunLight.position.set(car.x + 18, car.y + 28, 22);
  sunLight.target.position.set(car.x + 4, car.y, 0);
}

function updateHUD() {
  const fuelPct = Math.round(car.fuel);
  ui.fuelBar.style.width = `${fuelPct}%`;
  ui.fuelText.textContent = `${fuelPct}%`;
  ui.fuelPill.classList.toggle('low', car.fuel < 25);

  ui.hudCoins.textContent = `${car.runCoins}`;
  ui.hudDist.textContent = `${Math.floor(car.maxDist)}m`;

  const speedKmh = Math.round(Math.abs(car.vx) * 3.6);
  ui.hudSpeed.textContent = `${speedKmh}`;

  ui.nitroBar.style.width = `${Math.round(car.nitro)}%`;
  const arcLen = 145;
  ui.rpmArc.style.strokeDashoffset = `${arcLen * (1 - car.rpm)}`;
  ui.rpmArc.style.stroke = car.rpm > 0.85 ? '#ff4757' : car.rpm > 0.6 ? '#ff9f43' : '#2ed573';
  ui.rpmNeedle.style.transform = `rotate(${-90 + car.rpm * 180}deg)`;

  if (car.airTime > 0.25) {
    ui.hudAirTag.classList.remove('hidden');
    ui.hudAirTag.textContent = `AIR ${car.airTime.toFixed(1)}s`;
  } else {
    ui.hudAirTag.classList.add('hidden');
  }
}

// --- Menus & Garage UI ---
function renderMenus() {
  ui.menuBank.textContent = `${save.coins}`;
  ui.garageBank.textContent = `${save.coins}`;
  ui.menuBest.textContent = `${save.bestDistances[save.selectedStage] || 0}m`;

  ui.stageGrid.innerHTML = '';
  for (const s of STAGES) {
    const btn = document.createElement('button');
    btn.className = `select-chip ${save.selectedStage === s.id ? 'selected' : ''}`;
    btn.innerHTML = `
      <span class="chip-title">${s.name}</span>
      <span class="chip-sub">${s.desc}</span>
      <span class="chip-price">Best: ${save.bestDistances[s.id] || 0}m</span>
    `;
    btn.onclick = () => {
      sound.unlock();
      save.selectedStage = s.id;
      persistSave(save);
      setupWorld(save.selectedStage, save.selectedVehicle);
      renderMenus();
    };
    ui.stageGrid.appendChild(btn);
  }

  ui.vehicleGrid.innerHTML = '';
  for (const v of VEHICLES) {
    const unlocked = save.unlockedVehicles.includes(v.id);
    const btn = document.createElement('button');
    btn.className = `select-chip ${save.selectedVehicle === v.id ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
    btn.innerHTML = `
      <span class="chip-title">${v.name}</span>
      <span class="chip-sub">${v.desc}</span>
      <span class="chip-price">${unlocked ? (save.selectedVehicle === v.id ? 'EQUIPPED' : 'OWNED') : `🔒 ${v.cost} Coins`}</span>
    `;
    btn.onclick = () => {
      sound.unlock();
      if (unlocked) {
        save.selectedVehicle = v.id;
        persistSave(save);
        setupWorld(save.selectedStage, save.selectedVehicle);
      } else if (save.coins >= v.cost) {
        save.coins -= v.cost;
        save.unlockedVehicles.push(v.id);
        save.selectedVehicle = v.id;
        persistSave(save);
        sound.playUpgrade();
        setupWorld(save.selectedStage, save.selectedVehicle);
      } else {
        showPopup(`NEED ${v.cost - save.coins} MORE COINS`, 'red');
      }
      renderMenus();
    };
    ui.vehicleGrid.appendChild(btn);
  }
}

function renderGarage() {
  const veh = VEHICLES.find((v) => v.id === save.selectedVehicle) || VEHICLES[0];
  const levels = save.upgrades[veh.id];
  ui.garageVehicleName.textContent = veh.name;
  ui.garageBank.textContent = `${save.coins}`;
  ui.upgradeList.innerHTML = '';

  for (const up of UPGRADES) {
    const lvl = levels[up.id] || 1;
    const cost = getUpgradeCost(up, lvl);
    const row = document.createElement('div');
    row.className = 'upgrade-row';

    const pips = Array.from({ length: MAX_UPGRADE_LEVEL }, (_, i) => `<span class="pip ${i < lvl ? 'filled' : ''}"></span>`).join('');
    row.innerHTML = `
      <div class="upgrade-info">
        <div class="upgrade-name">${up.name} <small style="color:#b6c4d6">Lv.${lvl}/${MAX_UPGRADE_LEVEL}</small></div>
        <div class="upgrade-desc">${up.desc}</div>
        <div class="pips">${pips}</div>
      </div>
    `;

    const buyBtn = document.createElement('button');
    buyBtn.className = 'buy-btn';
    if (cost === null) {
      buyBtn.textContent = 'MAXED';
      buyBtn.disabled = true;
    } else {
      buyBtn.textContent = `🪙 ${cost}`;
      buyBtn.disabled = save.coins < cost;
      buyBtn.onclick = () => {
        sound.unlock();
        if (save.coins >= cost) {
          save.coins -= cost;
          levels[up.id] = lvl + 1;
          persistSave(save);
          sound.playUpgrade();
          renderGarage();
          renderMenus();
        }
      };
    }
    row.appendChild(buyBtn);
    ui.upgradeList.appendChild(row);
  }
}

function startRun() {
  sound.unlock();
  setupWorld(save.selectedStage, save.selectedVehicle);
  mode = 'playing';
  input.gas = false;
  input.brake = false;
  input.boost = false;
  ui.menuScreen.classList.add('hidden');
  ui.garageScreen.classList.add('hidden');
  ui.pauseScreen.classList.add('hidden');
  ui.gameoverScreen.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.controls.classList.remove('hidden');
}

function togglePause() {
  if (mode === 'playing') {
    mode = 'paused';
    input.gas = false;
    input.brake = false;
    input.boost = false;
    sound.updateEngine(0, false, false, false);
    ui.pauseScreen.classList.remove('hidden');
  } else if (mode === 'paused') {
    mode = 'playing';
    ui.pauseScreen.classList.add('hidden');
    lastTs = performance.now();
  }
}

function openMenu() {
  mode = 'menu';
  input.gas = false;
  input.brake = false;
  input.boost = false;
  sound.updateEngine(0, false, false, false);
  setupWorld(save.selectedStage, save.selectedVehicle);
  renderMenus();
  ui.hud.classList.add('hidden');
  ui.controls.classList.add('hidden');
  ui.pauseScreen.classList.add('hidden');
  ui.gameoverScreen.classList.add('hidden');
  ui.garageScreen.classList.add('hidden');
  ui.menuScreen.classList.remove('hidden');
}

// --- Input Bindings (Keyboard + Pointer/Touch Pedals) ---
function bindPedal(el, key) {
  const down = (e) => {
    e.preventDefault();
    sound.unlock();
    input[key] = true;
    el.classList.add('active');
  };
  const up = () => {
    input[key] = false;
    el.classList.remove('active');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('pointercancel', up);
}

bindPedal(ui.btnGas, 'gas');
bindPedal(ui.btnBrake, 'brake');
bindPedal(ui.btnBoost, 'boost');

window.addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  sound.unlock();
  if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    input.gas = true;
    ui.btnGas.classList.add('active');
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowDown' || e.code === 'KeyS') {
    input.brake = true;
    ui.btnBrake.classList.add('active');
  } else if (e.code === 'Space') {
    input.boost = true;
    ui.btnBoost.classList.add('active');
  } else if (e.code === 'KeyC') {
    cameraMode = (cameraMode + 1) % 2;
  } else if (e.code === 'KeyM') {
    sound.setMuted(!sound.muted);
    ui.btnMute.textContent = sound.muted ? '🔇' : '🔊';
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    togglePause();
  } else if (e.code === 'Enter' && (mode === 'menu' || mode === 'gameover')) {
    startRun();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    input.gas = false;
    ui.btnGas.classList.remove('active');
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowDown' || e.code === 'KeyS') {
    input.brake = false;
    ui.btnBrake.classList.remove('active');
  } else if (e.code === 'Space') {
    input.boost = false;
    ui.btnBoost.classList.remove('active');
  }
});

ui.btnPlay.onclick = startRun;
ui.btnRetry.onclick = startRun;
ui.btnRestartPause.onclick = startRun;
ui.btnResume.onclick = togglePause;
ui.btnPause.onclick = togglePause;
ui.btnMenuPause.onclick = openMenu;
ui.btnGoMenu.onclick = openMenu;

ui.btnGarage.onclick = () => {
  sound.unlock();
  renderGarage();
  ui.menuScreen.classList.add('hidden');
  ui.garageScreen.classList.remove('hidden');
};
ui.btnGoGarage.onclick = () => {
  sound.unlock();
  renderGarage();
  ui.gameoverScreen.classList.add('hidden');
  ui.garageScreen.classList.remove('hidden');
};
ui.btnGarageBack.onclick = () => {
  ui.garageScreen.classList.add('hidden');
  ui.menuScreen.classList.remove('hidden');
  renderMenus();
};
ui.btnGaragePlay.onclick = startRun;

ui.btnCam.onclick = () => {
  cameraMode = (cameraMode + 1) % 2;
  showPopup(cameraMode === 0 ? 'SIDE VIEW' : 'CHASE VIEW', 'teal');
};
ui.btnMute.onclick = () => {
  sound.unlock();
  sound.setMuted(!sound.muted);
  ui.btnMute.textContent = sound.muted ? '🔇' : '🔊';
};

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Main Animation Loop ---
function loop(ts) {
  requestAnimationFrame(loop);
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  if (mode === 'playing') {
    worldTime += dt;
    accumulator += dt;
    const FIXED = 1 / 120;
    let steps = 0;
    while (accumulator >= FIXED && steps < 8) {
      physicsStep(FIXED);
      accumulator -= FIXED;
      steps++;
    }
    terrain.update(car.x, worldTime);
    syncVehicleVisuals(dt);
    updateParticles(dt);
    updateCamera(dt);
    updateHUD();
  } else if (mode === 'menu') {
    worldTime += dt;
    terrain.update(0, worldTime);
    // Gentle scenic showcase orbit around vehicle on menu screen!
    const ang = Math.sin(worldTime * 0.25) * 0.55;
    camera.position.set(Math.sin(ang) * 11.5, car.y + 3.6 + Math.sin(worldTime * 0.4) * 0.4, Math.cos(ang) * 11.5);
    camera.lookAt(0.4, car.y + 0.8, 0);
    sunLight.position.set(16, 26, 20);
    sunLight.target.position.set(0, 0, 0);
    updateParticles(dt);
  } else {
    updateParticles(dt);
  }

  renderer.render(scene, camera);
}

// Boot!
setupWorld(save.selectedStage, save.selectedVehicle);
renderMenus();
requestAnimationFrame(loop);
