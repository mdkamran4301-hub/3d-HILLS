import * as THREE from '../vendor/three.module.min.js';

const CHUNK_WIDTH = 36;
const CHUNK_SEGS = 36;
const ROAD_HALF_Z = 5.4;
const SKIRT_DEPTH = 28;

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function createRoadTexture(stage) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#' + stage.surfaceColor.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 512, 512);

  // Subtle track bands for crisp speed readability
  ctx.fillStyle = '#' + stage.stripeColor.toString(16).padStart(6, '0');
  for (let i = 0; i < 8; i++) {
    ctx.globalAlpha = 0.25;
    ctx.fillRect(i * 64, 0, 32, 512);
  }
  ctx.globalAlpha = 1;

  // Gravel/grass speckles
  for (let i = 0; i < 900; i++) {
    const x = hash(i * 1.13) * 512;
    const y = hash(i * 2.71) * 512;
    const r = 1.5 + hash(i * 3.91) * 3.2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two subtle tire track grooves near center of road
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(0, 170, 512, 34);
  ctx.fillRect(0, 308, 512, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDirtTexture(stage) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const topHex = '#' + stage.dirtColor.toString(16).padStart(6, '0');
  const botHex = '#' + stage.dirtDarkColor.toString(16).padStart(6, '0');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, topHex);
  g.addColorStop(1, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Layered soil strata bands
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.11)' : 'rgba(255,255,255,0.06)';
    const y = i * 32 + hash(i) * 8;
    ctx.fillRect(0, y, 512, 10 + hash(i + 4) * 14);
  }

  // Pebbles / strata rocks
  for (let i = 0; i < 240; i++) {
    const x = hash(i * 5.21) * 512;
    const y = hash(i * 4.17) * 512;
    const w = 6 + hash(i * 2.13) * 18;
    const h = 4 + hash(i * 6.37) * 10;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#33291f';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 114);
  ctx.fillStyle = '#201a14';
  ctx.font = '900 58px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFuelCanMesh() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xff2f3b,
    roughness: 0.35,
    metalness: 0.15,
    emissive: 0x55080d,
    emissiveIntensity: 0.35,
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xffd13b, roughness: 0.3, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.96, 0.44), bodyMat);
  body.castShadow = true;
  g.add(body);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.18), bodyMat);
  handle.position.set(0, 0.56, 0);
  g.add(handle);

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.24, 10), capMat);
  nozzle.position.set(0.24, 0.58, 0);
  nozzle.rotation.z = -0.22;
  g.add(nozzle);

  // Subtle white cross decal on both faces
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.04), crossMat);
    h.position.set(0, -0.02, s * 0.23);
    g.add(h);
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.04), crossMat);
    v.position.set(0, -0.02, s * 0.23);
    g.add(v);
  }
  return g;
}

function createCoinMesh(value) {
  let color = 0xffcc29;
  let scale = 1.0;
  let rim = 0xc98800;
  if (value === 25) { color = 0xffe066; scale = 1.1; rim = 0xda9100; }
  else if (value === 100) { color = 0xffa629; scale = 1.2; rim = 0xa85000; }
  else if (value === 500) { color = 0xff62d4; scale = 1.32; rim = 0x8f1a71; }

  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.24,
    metalness: 0.78,
    emissive: color,
    emissiveIntensity: 0.22,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: rim, roughness: 0.35, metalness: 0.7 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * scale, 0.42 * scale, 0.13, 18), mat);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  g.add(disc);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32 * scale, 0.045, 8, 18), rimMat);
  ring.position.z = 0.068;
  g.add(ring);
  const ringB = ring.clone();
  ringB.position.z = -0.068;
  g.add(ringB);
  return g;
}

function createNitroGemMesh() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x35e8ff,
    emissive: 0x008cff,
    emissiveIntensity: 0.65,
    roughness: 0.12,
    metalness: 0.25,
  });
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), mat);
  mesh.scale.set(0.85, 1.25, 0.85);
  mesh.castShadow = true;
  return mesh;
}

function createCrateMesh() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb97a3d, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x73461e, roughness: 0.9 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 1.18), woodMat);
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  const frameGeo = new THREE.BoxGeometry(1.24, 0.16, 1.24);
  const top = new THREE.Mesh(frameGeo, trimMat); top.position.y = 0.51;
  const bot = new THREE.Mesh(frameGeo, trimMat); bot.position.y = -0.51;
  g.add(top, bot);
  const diagGeo = new THREE.BoxGeometry(1.42, 0.12, 0.08);
  for (const s of [-1, 1]) {
    const d = new THREE.Mesh(diagGeo, trimMat);
    d.position.z = s * 0.59;
    d.rotation.z = 0.78;
    g.add(d);
  }
  return g;
}

function createRampMesh(length, height, roadHalfZ) {
  const g = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x9e632f, roughness: 0.82 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.45 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x5c3919, roughness: 0.9 });

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length, 0);
  shape.lineTo(length, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: roadHalfZ * 1.48, bevelEnabled: false });
  geo.translate(0, 0, -roadHalfZ * 0.74);
  const ramp = new THREE.Mesh(geo, [deckMat, sideMat]);
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  g.add(ramp);

  // High-visibility hazard chevron strip at launch lip!
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, roadHalfZ * 1.52), stripeMat);
  lip.position.set(length - 0.18, height - 0.02, 0);
  lip.rotation.z = Math.atan2(height, length);
  g.add(lip);
  return g;
}

function createLogBundleMesh(count, radius, roadHalfZ) {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x6a4020, roughness: 0.92 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xc99c66, roughness: 0.8 });
  const logLen = roadHalfZ * 1.65;
  for (let i = 0; i < count; i++) {
    const ox = (i - (count - 1) * 0.5) * (radius * 1.92);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.96, logLen, 10), barkMat);
    log.rotation.x = Math.PI / 2;
    log.position.set(ox, radius * 0.55, 0);
    log.castShadow = true;
    log.receiveShadow = true;
    g.add(log);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, logLen + 0.04, 10), ringMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(ox, radius * 0.55, 0);
    g.add(cap);
  }
  return g;
}

function createRoadBoulderMesh(radius, stageId) {
  const col = stageId === 'canyon' ? 0x994c31 : stageId === 'glacier' ? 0x8ac4e6 : 0x767c82;
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: stageId === 'glacier' ? 0.35 : 0.92 });
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), mat);
  rock.scale.set(1.25, 0.72, 2.2);
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}

function createMudPatchMesh(length, roadHalfZ, stageId) {
  const color = stageId === 'glacier' ? 0x5ab2e6 : stageId === 'canyon' ? 0x803c1f : 0x4b311d;
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: stageId === 'glacier' ? 0.08 : 0.32,
    metalness: stageId === 'glacier' ? 0.3 : 0.08,
    transparent: true,
    opacity: 0.92,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, 0.09, roadHalfZ * 1.82), mat);
  mesh.receiveShadow = true;
  return mesh;
}

function createArchMesh(roadHalfZ) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5a381d, roughness: 0.9 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.55 });
  const poleGeo = new THREE.CylinderGeometry(0.22, 0.28, 7.6, 8);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(poleGeo, postMat);
    p.position.set(0, 3.8, s * (roadHalfZ - 0.35));
    p.castShadow = true;
    g.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, roadHalfZ * 2), postMat);
  beam.position.set(0, 7.35, 0);
  beam.castShadow = true;
  g.add(beam);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, roadHalfZ * 1.7), signMat);
  strip.position.set(0, 7.35, 0);
  g.add(strip);
  return g;
}

export class TerrainSystem {
  constructor(scene, stage) {
    this.scene = scene;
    this.stage = stage;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.chunks = new Map();
    this.pickups = [];
    this.obstacles = [];
    this.crates = [];
    this.hazards = [];
    this.nextCoinX = 14;
    this.nextFuelX = stage.fuelSpacing * 0.78;
    this.nextNitroX = 52;
    this.nextObstacleX = 28;
    this.nextMilestone = 100;
    this.milestones = [];

    this.roadMat = new THREE.MeshStandardMaterial({
      map: createRoadTexture(stage),
      roughness: stage.roughness,
      metalness: 0.03,
    });
    this.dirtMat = new THREE.MeshStandardMaterial({
      map: createDirtTexture(stage),
      roughness: 0.94,
      metalness: 0.0,
    });
    this.lipMat = new THREE.MeshStandardMaterial({
      color: stage.surfaceEdgeColor,
      roughness: 0.88,
    });

    this.propMats = {
      trunk: new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }),
      pine: new THREE.MeshStandardMaterial({ color: 0x2d6e36, roughness: 0.85 }),
      pineSnow: new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.6 }),
      cactus: new THREE.MeshStandardMaterial({ color: 0x3e8c47, roughness: 0.8 }),
      rock: new THREE.MeshStandardMaterial({
        color: stage.id === 'canyon' ? 0x994c31 : stage.id === 'glacier' ? 0x7a99b2 : 0x7b8085,
        roughness: 0.92,
      }),
      post: new THREE.MeshStandardMaterial({ color: 0x5c3c20, roughness: 0.9 }),
    };

    this.buildStartBanner();
  }

  getBaseHeight(x) {
    // Smooth flat launch pad near origin
    if (x < -12) {
      return Math.pow((-12 - x) * 0.14, 1.8) * 1.4;
    }
    const ramp = THREE.MathUtils.smoothstep(x, 6, 34);
    const hs = this.stage.hillScale;
    const diff = 1 + Math.min(2.1, Math.max(0, x) / 520);

    const h1 = Math.sin(x * 0.052) * 3.1 * hs * diff;
    const h2 = Math.sin(x * 0.118 + 1.3) * 1.55 * hs * (0.85 + 0.35 * diff);
    const h3 = Math.cos(x * 0.235 + 0.4) * 0.52 * hs * Math.min(1.6, diff);
    const climb = Math.max(0, x - 35) * 0.032 * hs;
    const rollers = Math.sin(x * 0.017) * 5.2 * hs * THREE.MathUtils.smoothstep(x, 40, 140);

    return (h1 + h2 + h3 + climb + rollers) * ramp;
  }

  // Single-source-of-truth surface height including solid obstacles (ramps, log bumps, boulders!)
  getHeight(x) {
    let h = this.getBaseHeight(x);
    for (let i = 0; i < this.obstacles.length; i++) {
      const ob = this.obstacles[i];
      if (x < ob.xMin || x > ob.xMax) continue;
      if (ob.type === 'ramp') {
        const t = (x - ob.xMin) / (ob.xMax - ob.xMin);
        const rh = ob.baseY + t * ob.height;
        if (rh > h) h = rh;
      } else if (ob.type === 'logs') {
        const t = (x - ob.xMin) / (ob.xMax - ob.xMin);
        const bump = Math.abs(Math.sin(t * Math.PI * ob.count)) * ob.height;
        h += bump;
      } else if (ob.type === 'boulder') {
        const c = (ob.xMin + ob.xMax) * 0.5;
        const r = (ob.xMax - ob.xMin) * 0.5;
        const d = (x - c) / r;
        if (d * d < 1) {
          h += Math.sqrt(1 - d * d) * ob.height;
        }
      }
    }
    return h;
  }

  getSurfaceModifier(x) {
    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      if (x >= hz.xMin && x <= hz.xMax) return hz.type;
    }
    return 'normal';
  }

  getSlope(x) {
    const e = 0.08;
    return (this.getHeight(x + e) - this.getHeight(x - e)) / (2 * e);
  }

  getNormal(x) {
    const s = this.getSlope(x);
    const inv = 1 / Math.hypot(1, s);
    return { nx: -s * inv, ny: inv, angle: Math.atan(s) };
  }

  buildStartBanner() {
    const g = new THREE.Group();
    const poleGeo = new THREE.CylinderGeometry(0.18, 0.22, 5.2, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3c20, roughness: 0.9 });
    const left = new THREE.Mesh(poleGeo, poleMat);
    left.position.set(0, 2.6, -ROAD_HALF_Z + 0.5);
    left.castShadow = true;
    const right = left.clone();
    right.position.z = ROAD_HALF_Z - 0.5;
    g.add(left, right);

    const signTex = createSignTexture('START');
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.35, ROAD_HALF_Z * 2 - 1.0),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 })
    );
    banner.position.set(0, 4.9, 0);
    banner.castShadow = true;
    g.add(banner);
    this.group.add(g);
  }

  createProp(type, scale = 1) {
    const g = new THREE.Group();
    if (type === 'pine' || type === 'snowpine') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 7), this.propMats.trunk);
      trunk.position.y = 0.9;
      trunk.castShadow = true;
      g.add(trunk);

      const leafMat = this.propMats.pine;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.6, 7), leafMat);
      c1.position.y = 2.6;
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.12, 2.2, 7), type === 'snowpine' ? this.propMats.pineSnow : leafMat);
      c2.position.y = 3.95;
      c2.castShadow = true;
      const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.65, 7), type === 'snowpine' ? this.propMats.pineSnow : leafMat);
      c3.position.y = 5.05;
      c3.castShadow = true;
      g.add(c1, c2, c3);
    } else if (type === 'cactus') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 3.0, 8), this.propMats.cactus);
      body.position.y = 1.5;
      body.castShadow = true;
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.2, 8), this.propMats.cactus);
      armL.position.set(-0.58, 1.8, 0);
      armL.rotation.z = 0.55;
      const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.1, 8), this.propMats.cactus);
      armR.position.set(0.54, 2.15, 0);
      armR.rotation.z = -0.6;
      g.add(body, armL, armR);
    } else {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), this.propMats.rock);
      rock.scale.set(1.2, 0.72, 1.0);
      rock.position.y = 0.38;
      rock.castShadow = true;
      g.add(rock);
    }
    g.scale.setScalar(scale);
    return g;
  }

  buildChunk(chunkIdx) {
    const startX = chunkIdx * CHUNK_WIDTH;
    const g = new THREE.Group();

    // 1. Road top ribbon
    const topPos = [];
    const topUV = [];
    const topIdx = [];
    for (let i = 0; i <= CHUNK_SEGS; i++) {
      const t = i / CHUNK_SEGS;
      const x = startX + t * CHUNK_WIDTH;
      const y = this.getBaseHeight(x);
      topPos.push(x, y, -ROAD_HALF_Z, x, y, ROAD_HALF_Z);
      topUV.push(x * 0.22, 0, x * 0.22, 1);
      if (i < CHUNK_SEGS) {
        const b = i * 2;
        topIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUV, 2));
    topGeo.setIndex(topIdx);
    topGeo.computeVertexNormals();
    const topMesh = new THREE.Mesh(topGeo, this.roadMat);
    topMesh.receiveShadow = true;
    g.add(topMesh);

    // 2. Front & back cutaway cliff/dirt skirts
    for (const side of [1, -1]) {
      const z = side * ROAD_HALF_Z;
      const sPos = [];
      const sUV = [];
      const sIdx = [];
      for (let i = 0; i <= CHUNK_SEGS; i++) {
        const t = i / CHUNK_SEGS;
        const x = startX + t * CHUNK_WIDTH;
        const y = this.getBaseHeight(x);
        sPos.push(x, y, z, x, y - SKIRT_DEPTH, z + side * 0.6);
        sUV.push(x * 0.14, 0, x * 0.14, 1);
        if (i < CHUNK_SEGS) {
          const b = i * 2;
          if (side === 1) sIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          else sIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
        }
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
      sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUV, 2));
      sGeo.setIndex(sIdx);
      sGeo.computeVertexNormals();
      const sMesh = new THREE.Mesh(sGeo, this.dirtMat);
      sMesh.receiveShadow = true;
      g.add(sMesh);
    }

    // 3. Soft lip edge strip along the front edge for crisp horizon readability
    const lPos = [];
    const lIdx = [];
    for (let i = 0; i <= CHUNK_SEGS; i++) {
      const x = startX + (i / CHUNK_SEGS) * CHUNK_WIDTH;
      const y = this.getBaseHeight(x);
      lPos.push(x, y + 0.02, ROAD_HALF_Z - 0.1, x, y - 0.45, ROAD_HALF_Z + 0.06);
      if (i < CHUNK_SEGS) {
        const b = i * 2;
        lIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
    lGeo.setIndex(lIdx);
    lGeo.computeVertexNormals();
    g.add(new THREE.Mesh(lGeo, this.lipMat));

    // 4. Scenery props along background ridge so the world feels lush and alive
    const propCount = 6;
    for (let i = 0; i < propCount; i++) {
      const r1 = hash(chunkIdx * 17.3 + i * 3.1);
      const r2 = hash(chunkIdx * 23.7 + i * 7.9);
      const px = startX + r1 * CHUNK_WIDTH;
      const py = this.getBaseHeight(px);
      const kind = r2 > 0.3 ? this.stage.propType : 'rock';
      const prop = this.createProp(kind, 0.78 + r2 * 0.72);
      prop.position.set(px, py - 0.15, -ROAD_HALF_Z + 1.0 - r1 * 1.4);
      prop.rotation.y = r1 * Math.PI * 2;
      g.add(prop);
    }

    // Distance background silhouette mountains on chunk for parallax depth
    if (chunkIdx % 2 === 0) {
      const mColor = this.stage.id === 'canyon' ? 0xb35b3d : this.stage.id === 'glacier' ? 0x6b97bd : 0x5d9468;
      const mMat = new THREE.MeshStandardMaterial({ color: mColor, roughness: 1.0 });
      const m = new THREE.Mesh(new THREE.ConeGeometry(16 + hash(chunkIdx) * 14, 22 + hash(chunkIdx + 2) * 16, 5), mMat);
      m.position.set(startX + CHUNK_WIDTH * 0.5, this.getBaseHeight(startX + 18) + 2, -32 - hash(chunkIdx + 5) * 18);
      m.rotation.y = hash(chunkIdx + 9) * Math.PI;
      g.add(m);
    }

    this.group.add(g);
    this.chunks.set(chunkIdx, g);
  }

  spawnPickupsUpTo(targetX) {
    // Coins in graceful hill-hugging arcs
    while (this.nextCoinX < targetX) {
      const count = 4 + Math.floor(hash(this.nextCoinX * 0.31) * 4);
      const valueRoll = hash(this.nextCoinX * 0.73);
      const baseVal = this.nextCoinX > 250 && valueRoll > 0.78 ? 100 : valueRoll > 0.55 ? 25 : 5;
      for (let i = 0; i < count; i++) {
        const cx = this.nextCoinX + i * 2.45;
        const cy = this.getHeight(cx) + 1.38 + Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 0.45;
        const val = i === Math.floor(count / 2) && baseVal >= 25 ? (valueRoll > 0.92 ? 500 : baseVal) : 5;
        const mesh = createCoinMesh(val);
        mesh.position.set(cx, cy, 0);
        this.group.add(mesh);
        this.pickups.push({ type: 'coin', value: val, x: cx, y: cy, radius: 1.32, mesh, collected: false });
      }
      this.nextCoinX += count * 2.45 + 14 + hash(this.nextCoinX) * 12;
    }

    // Reliable red fuel cans
    while (this.nextFuelX < targetX) {
      const fx = this.nextFuelX;
      const fy = this.getHeight(fx) + 1.15;
      const mesh = createFuelCanMesh();
      mesh.position.set(fx, fy, 0);
      this.group.add(mesh);
      this.pickups.push({ type: 'fuel', value: 100, x: fx, y: fy, radius: 1.65, mesh, collected: false });
      this.nextFuelX += this.stage.fuelSpacing + Math.min(14, fx * 0.012);
    }

    // Cyan nitro gems
    while (this.nextNitroX < targetX) {
      const nx = this.nextNitroX;
      const ny = this.getHeight(nx) + 1.6;
      const mesh = createNitroGemMesh();
      mesh.position.set(nx, ny, 0);
      this.group.add(mesh);
      this.pickups.push({ type: 'nitro', value: 45, x: nx, y: ny, radius: 1.55, mesh, collected: false });
      this.nextNitroX += 68 + hash(nx * 0.19) * 34;
    }

    // Spawn varied Hill Climb obstacles (crates, logs, jump ramps, boulders, mud/ice patches, arches!)
    while (this.nextObstacleX < targetX) {
      const ox = this.nextObstacleX;
      const roll = hash(ox * 0.43 + 7.1);
      const oy = this.getBaseHeight(ox);

      if (roll < 0.24) {
        // Smashable stacked wooden crates!
        const stack = roll < 0.11 ? 2 : 1;
        for (let s = 0; s < stack; s++) {
          const mesh = createCrateMesh();
          const cy = oy + 0.59 + s * 1.18;
          mesh.position.set(ox + s * 0.08, cy, 0);
          mesh.rotation.y = (hash(ox + s) - 0.5) * 0.35;
          this.group.add(mesh);
          this.crates.push({ x: ox + s * 0.08, y: cy, radius: 1.05, mesh, smashed: false });
        }
      } else if (roll < 0.44) {
        // Wooden jump launch ramp!
        const rLen = 7.2;
        const rH = 2.05;
        const mesh = createRampMesh(rLen, rH, ROAD_HALF_Z);
        mesh.position.set(ox, oy, 0);
        this.group.add(mesh);
        this.obstacles.push({ type: 'ramp', xMin: ox, xMax: ox + rLen, baseY: oy, height: rH, mesh });
        // Enticing bonus coins arcing off the ramp lip!
        for (let i = 0; i < 4; i++) {
          const cx = ox + rLen + 1.8 + i * 2.3;
          const cy = this.getBaseHeight(cx) + 2.8 + Math.sin((i / 3) * Math.PI) * 1.9;
          const cm = createCoinMesh(i === 2 ? 100 : 25);
          cm.position.set(cx, cy, 0);
          this.group.add(cm);
          this.pickups.push({ type: 'coin', value: i === 2 ? 100 : 25, x: cx, y: cy, radius: 1.45, mesh: cm, collected: false });
        }
        this.nextObstacleX += rLen * 0.6;
      } else if (roll < 0.63) {
        // Log bundle speed bumps (real suspension bounce!)
        const count = 4;
        const logR = 0.46;
        const span = count * logR * 1.92;
        const mesh = createLogBundleMesh(count, logR, ROAD_HALF_Z);
        mesh.position.set(ox, oy, 0);
        mesh.rotation.z = Math.atan((this.getBaseHeight(ox + 0.2) - this.getBaseHeight(ox - 0.2)) / 0.4);
        this.group.add(mesh);
        this.obstacles.push({ type: 'logs', xMin: ox - span * 0.5, xMax: ox + span * 0.5, count, height: logR * 1.25, mesh });
      } else if (roll < 0.78) {
        // Road boulder crawl obstacle!
        const rad = 1.05;
        const mesh = createRoadBoulderMesh(rad, this.stage.id);
        mesh.position.set(ox, oy + 0.12, 0);
        this.group.add(mesh);
        this.obstacles.push({ type: 'boulder', xMin: ox - rad * 1.2, xMax: ox + rad * 1.2, height: rad * 0.85, mesh });
      } else if (roll < 0.91) {
        // Mud pit (or black ice patch on Glacier!)
        const len = 8.5;
        const hzType = this.stage.id === 'glacier' ? 'ice' : 'mud';
        const mesh = createMudPatchMesh(len, ROAD_HALF_Z, this.stage.id);
        mesh.position.set(ox + len * 0.5, this.getBaseHeight(ox + len * 0.5) + 0.04, 0);
        mesh.rotation.z = Math.atan((this.getBaseHeight(ox + len * 0.5 + 0.2) - this.getBaseHeight(ox + len * 0.5 - 0.2)) / 0.4);
        this.group.add(mesh);
        this.hazards.push({ type: hzType, xMin: ox, xMax: ox + len, mesh });
      } else {
        // Dramatic wooden overhead arch gate!
        const mesh = createArchMesh(ROAD_HALF_Z);
        mesh.position.set(ox, oy, 0);
        this.group.add(mesh);
        this.obstacles.push({ type: 'arch', xMin: ox + 99999, xMax: ox + 99999, mesh });
      }

      this.nextObstacleX += 24 + hash(ox * 0.67) * 16;
    }

    // Milestone signposts every 100m
    while (this.nextMilestone < targetX) {
      const mx = this.nextMilestone;
      const my = this.getBaseHeight(mx);
      const sg = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.3, 6), this.propMats.post);
      post.position.y = 1.65;
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 1.0, 0.16),
        new THREE.MeshStandardMaterial({ map: createSignTexture(`${mx}m`), roughness: 0.6 })
      );
      board.position.y = 3.2;
      board.castShadow = true;
      sg.add(post, board);
      sg.position.set(mx, my, -ROAD_HALF_Z + 0.9);
      this.group.add(sg);
      this.milestones.push({ x: mx, mesh: sg });
      this.nextMilestone += 100;
    }
  }

  update(playerX, time) {
    const curChunk = Math.floor(playerX / CHUNK_WIDTH);
    const minChunk = curChunk - 2;
    const maxChunk = curChunk + 4;

    for (let idx = minChunk; idx <= maxChunk; idx++) {
      if (!this.chunks.has(idx)) this.buildChunk(idx);
    }

    for (const [idx, mesh] of this.chunks.entries()) {
      if (idx < minChunk - 1 || idx > maxChunk + 1) {
        this.group.remove(mesh);
        this.chunks.delete(idx);
      }
    }

    this.spawnPickupsUpTo(playerX + 125);

    // Animate & prune pickups far behind
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if (p.collected || p.x < playerX - 45) {
        this.group.remove(p.mesh);
        this.pickups.splice(i, 1);
        continue;
      }
      if (p.type === 'coin') {
        p.mesh.rotation.y = time * 2.8 + p.x * 0.4;
        p.mesh.position.y = p.y + Math.sin(time * 3.5 + p.x) * 0.1;
      } else if (p.type === 'fuel') {
        p.mesh.rotation.y = Math.sin(time * 2.1 + p.x) * 0.45;
        p.mesh.position.y = p.y + Math.sin(time * 3.0 + p.x) * 0.14;
      } else {
        p.mesh.rotation.y = time * 3.2;
        p.mesh.position.y = p.y + Math.sin(time * 4.0 + p.x) * 0.16;
      }
    }

    // Prune old smashed crates, obstacles, and hazard patches behind camera
    for (let i = this.crates.length - 1; i >= 0; i--) {
      if (this.crates[i].smashed || this.crates[i].x < playerX - 45) {
        this.group.remove(this.crates[i].mesh);
        this.crates.splice(i, 1);
      }
    }
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      if (this.obstacles[i].xMax < playerX - 48) {
        this.group.remove(this.obstacles[i].mesh);
        this.obstacles.splice(i, 1);
      }
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      if (this.hazards[i].xMax < playerX - 48) {
        this.group.remove(this.hazards[i].mesh);
        this.hazards.splice(i, 1);
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.chunks.clear();
    this.pickups = [];
    this.obstacles = [];
    this.crates = [];
    this.hazards = [];
  }
}
