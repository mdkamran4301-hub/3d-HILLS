import * as THREE from '../vendor/three.module.min.js';

function makeWheel(radius, width, tireColor, rimColor, isMonster = false) {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: tireColor, roughness: 0.94, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.25, metalness: 0.78 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.38, metalness: 0.7 });

  // Rounded-shoulder monster tire profile
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  tire.receiveShadow = true;
  g.add(tire);

  // Sidewall bead rings for deep chunky monster tire look
  const wallRingGeo = new THREE.TorusGeometry(radius * 0.72, radius * 0.08, 8, 22);
  for (const s of [-1, 1]) {
    const wr = new THREE.Mesh(wallRingGeo, tireMat);
    wr.position.z = s * width * 0.44;
    g.add(wr);
  }

  // Deep off-road tread lugs
  const treadCount = isMonster ? 14 : 10;
  const lugW = isMonster ? radius * 0.24 : radius * 0.28;
  const lugH = isMonster ? radius * 0.17 : radius * 0.13;
  const treadGeo = new THREE.BoxGeometry(lugW, lugH, isMonster ? width * 0.48 : width * 0.98);
  for (let i = 0; i < treadCount; i++) {
    const a = (i / treadCount) * Math.PI * 2;
    if (isMonster) {
      // Staggered dual-chevron mud-terrain lugs!
      for (const side of [-1, 1]) {
        const lug = new THREE.Mesh(treadGeo, tireMat);
        const offsetA = a + (side === 1 ? Math.PI / treadCount : 0);
        lug.position.set(
          Math.cos(offsetA) * radius * 0.98,
          Math.sin(offsetA) * radius * 0.98,
          side * width * 0.24
        );
        lug.rotation.z = offsetA + Math.PI / 2;
        lug.rotation.x = side * 0.24;
        g.add(lug);
      }
    } else {
      const tr = new THREE.Mesh(treadGeo, tireMat);
      tr.position.set(Math.cos(a) * radius * 0.98, Math.sin(a) * radius * 0.98, 0);
      tr.rotation.z = a + Math.PI / 2;
      g.add(tr);
    }
  }

  // Deep-dish beadlock rim + bolts
  const hubRadius = isMonster ? radius * 0.46 : radius * 0.52;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(hubRadius, hubRadius, width + 0.05, 16), rimMat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  const innerCap = new THREE.Mesh(new THREE.CylinderGeometry(hubRadius * 0.52, hubRadius * 0.52, width + 0.08, 12), darkMetal);
  innerCap.rotation.x = Math.PI / 2;
  g.add(innerCap);

  const spokeGeo = new THREE.BoxGeometry(hubRadius * 1.9, hubRadius * 0.24, width + 0.09);
  for (let i = 0; i < (isMonster ? 5 : 3); i++) {
    const sp = new THREE.Mesh(spokeGeo, darkMetal);
    sp.rotation.z = (i * Math.PI) / (isMonster ? 5 : 3);
    g.add(sp);
  }

  if (isMonster) {
    const beadGeo = new THREE.TorusGeometry(hubRadius * 0.98, radius * 0.045, 8, 18);
    const boltGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6);
    boltGeo.rotateX(Math.PI / 2);
    for (const s of [-1, 1]) {
      const bead = new THREE.Mesh(beadGeo, rimMat);
      bead.position.z = s * (width * 0.5 + 0.02);
      g.add(bead);
      for (let b = 0; b < 8; b++) {
        const ba = (b / 8) * Math.PI * 2;
        const bolt = new THREE.Mesh(boltGeo, new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.9, roughness: 0.2 }));
        bolt.position.set(Math.cos(ba) * hubRadius * 0.98, Math.sin(ba) * hubRadius * 0.98, s * (width * 0.5 + 0.045));
        g.add(bolt);
      }
    }
  }

  return g;
}

function makeCoiloverStrut(isMonster = false) {
  const g = new THREE.Group();
  const shockMat = new THREE.MeshStandardMaterial({ color: 0xdbe5f2, roughness: 0.2, metalness: 0.88 });
  const coilMat = new THREE.MeshStandardMaterial({ color: 0xffc824, roughness: 0.28, metalness: 0.55 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(isMonster ? 0.065 : 0.055, isMonster ? 0.065 : 0.055, 1.0, 8), shockMat);
  g.add(body);

  // Stacked spring coils around strut!
  const coils = isMonster ? 6 : 4;
  for (let i = 0; i < coils; i++) {
    const t = -0.32 + (i / (coils - 1)) * 0.64;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(isMonster ? 0.125 : 0.095, isMonster ? 0.026 : 0.02, 6, 12), coilMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = t;
    g.add(ring);
  }
  return g;
}

export function buildVehicleVisual(def) {
  const isMonster = Boolean(def.isMonster);
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const bodyMat = new THREE.MeshStandardMaterial({ color: def.bodyColor, roughness: 0.28, metalness: 0.32 });
  const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.34, metalness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.14, metalness: 0.94 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.55, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.6 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xffe999, emissiveIntensity: 1.8 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbef0ff, emissiveIntensity: 2.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2b3c, emissive: 0xff1e2d, emissiveIntensity: 1.1 });

  const w = isMonster ? 1.84 : 1.66;
  const cl = def.chassisLength;
  const ch = def.chassisHeight;

  if (isMonster) {
    // Heavy lifted tubular steel undercarriage frame rails
    for (const z of [-w * 0.34, w * 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(cl * 0.96, 0.22, 0.18), darkMat);
      rail.position.set(0, 0.02, z);
      rail.castShadow = true;
      chassis.add(rail);
    }
    // Cross-members & bright chrome front skid plate
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, w * 0.66), chromeMat);
    skid.position.set(cl * 0.42, 0.04, 0);
    skid.rotation.z = 0.32;
    chassis.add(skid);

    // Pickup lower body (fenders + bed sides)
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(cl, ch * 0.68, w), bodyMat);
    lowerBody.position.set(0, ch * 0.52, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    chassis.add(lowerBody);

    // Wide flared wheel arches (black fender flares!)
    const flareGeo = new THREE.BoxGeometry(1.18, 0.28, w + 0.32);
    for (const fx of [-def.wheelBase * 0.48, def.wheelBase * 0.48]) {
      const flare = new THREE.Mesh(flareGeo, darkMat);
      flare.position.set(fx, ch * 0.28, 0);
      chassis.add(flare);
    }

    // Racing stripes & bold door number plate
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(cl * 0.94, ch * 0.22, w + 0.05), accentMat);
    stripe.position.set(0, ch * 0.52, 0);
    chassis.add(stripe);

    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.92, ch * 0.42, w + 0.07), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
    doorPanel.position.set(-0.08, ch * 0.54, 0);
    chassis.add(doorPanel);

    // Aggressive sculpted pickup cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.88, w * 0.92), bodyMat);
    cab.position.set(-0.08, ch + 0.38, 0);
    cab.castShadow = true;
    chassis.add(cab);

    // Tinted side windows
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.48, w * 0.94), glassMat);
    sideWin.position.set(-0.04, ch + 0.42, 0);
    chassis.add(sideWin);

    // Windshield
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.66, w * 0.84), glassMat);
    shield.position.set(0.75, ch + 0.40, 0);
    shield.rotation.z = 0.24;
    chassis.add(shield);

    // Roof LED off-road light bar!
    const barFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, w * 0.78), darkMat);
    barFrame.position.set(0.54, ch + 0.89, 0);
    chassis.add(barFrame);
    const barLens = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, w * 0.72), ledMat);
    barLens.position.set(0.62, ch + 0.89, 0);
    chassis.add(barLens);

    // Exposed V8 Chrome Supercharger Blower poking out of the hood!
    const blowerBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.56), chromeMat);
    blowerBase.position.set(cl * 0.32, ch + 0.18, 0);
    chassis.add(blowerBase);
    const blowerTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.44), darkMat);
    blowerTop.position.set(cl * 0.33, ch + 0.38, 0);
    chassis.add(blowerTop);
    for (const s of [-0.14, 0, 0.14]) {
      const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0xff2b3c, roughness: 0.25 }));
      intake.rotation.z = Math.PI / 2;
      intake.position.set(cl * 0.43, ch + 0.38, s);
      chassis.add(intake);
    }

    // Rear chrome roll-bar cage + dual angled exhaust stacks!
    const rollGeo = new THREE.CylinderGeometry(0.068, 0.068, 1.08, 8);
    for (const z of [-w * 0.36, w * 0.36]) {
      const vert = new THREE.Mesh(rollGeo, chromeMat);
      vert.position.set(-0.92, ch + 0.42, z);
      const kick = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.05, 8), chromeMat);
      kick.position.set(-1.32, ch + 0.40, z);
      kick.rotation.z = 0.68;
      chassis.add(vert, kick);

      // Tall chrome exhaust stack pipes behind cab
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 1.15, 10), chromeMat);
      stack.position.set(-0.98, ch + 0.56, z * 1.14);
      stack.rotation.z = 0.14;
      chassis.add(stack);
    }
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, w * 0.76, 8), chromeMat);
    crossBar.rotation.x = Math.PI / 2;
    crossBar.position.set(-0.92, ch + 0.90, 0);
    chassis.add(crossBar);

    // Beefy front chrome bull-bar bumper + grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, w * 0.72), chromeMat);
    grille.position.set(cl * 0.50, ch * 0.56, 0);
    chassis.add(grille);

    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, w * 1.06), darkMat);
    bullBar.position.set(cl * 0.54, ch * 0.24, 0);
    const bullGuard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, w * 0.62), chromeMat);
    bullGuard.position.set(cl * 0.61, ch * 0.46, 0);
    bullGuard.rotation.z = -0.18;
    chassis.add(bullBar, bullGuard);

    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, w * 1.04), darkMat);
    rBumper.position.set(-cl * 0.52, ch * 0.24, 0);
    chassis.add(rBumper);
  } else {
    // Classic nimble Baja Buggy silhouette
    const baseBody = new THREE.Mesh(new THREE.BoxGeometry(cl, ch, w), bodyMat);
    baseBody.position.set(0, ch * 0.45, 0);
    baseBody.castShadow = true;
    baseBody.receiveShadow = true;
    chassis.add(baseBody);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(cl * 0.4, ch * 0.42, w * 0.94), bodyMat);
    hood.position.set(cl * 0.32, ch * 0.85, 0);
    hood.rotation.z = -0.18;
    hood.castShadow = true;
    chassis.add(hood);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(cl * 0.92, ch * 0.22, w + 0.04), accentMat);
    stripe.position.set(0, ch * 0.48, 0);
    chassis.add(stripe);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, w * 1.08), accentMat);
    wing.position.set(-cl * 0.45, ch + 0.72, 0);
    wing.rotation.z = 0.22;
    wing.castShadow = true;
    chassis.add(wing);
    for (const z of [-0.45, 0.45]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.12), darkMat);
      strut.position.set(-cl * 0.4, ch + 0.4, z);
      chassis.add(strut);
    }

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.66, w * 0.82), glassMat);
    shield.position.set(0.42, ch + 0.38, 0);
    shield.rotation.z = 0.34;
    chassis.add(shield);
  }

  // Headlights & taillights
  for (const z of [-w * 0.32, w * 0.32]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.3), headMat);
    hl.position.set(cl * 0.51, ch * 0.64, z);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.28), tailMat);
    tl.position.set(-cl * 0.51, ch * 0.62, z);
    chassis.add(hl, tl);
  }

  // Rear exhaust pipe + glowing nitro flame cone
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x3ef0ff, transparent: true, opacity: 0.92 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(isMonster ? 0.28 : 0.22, isMonster ? 1.65 : 1.35, 10), flameMat);
  flame.rotation.z = Math.PI / 2;
  flame.position.set(-cl * 0.54 - 0.95, ch * 0.24, -w * 0.26);
  flame.visible = false;
  chassis.add(flame);

  // Cute articulated driver with helmet & visor (visible inside cab!)
  const driver = new THREE.Group();
  driver.position.set(def.headOffset.x, ch + (isMonster ? 0.14 : 0.24), 0);
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.54, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x2a66cc, roughness: 0.72 })
  );
  torso.position.y = 0.22;
  driver.add(torso);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.30, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4c29f, roughness: 0.6 })
  );
  headPivot.add(head);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    accentMat
  );
  cap.position.y = 0.04;
  headPivot.add(cap);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.40), darkMat);
  visor.position.set(0.21, 0.08, 0);
  headPivot.add(visor);
  driver.add(headPivot);
  chassis.add(driver);

  // Four huge monster wheels + dynamic coilover suspension struts + solid axle diffs!
  const wheelHalfWidth = isMonster ? 0.68 : 0.36;
  const wheelZ = w * 0.5 + wheelHalfWidth * (isMonster ? 0.62 : 0.35);

  const rearWheelL = makeWheel(def.wheelRadius, wheelHalfWidth, def.wheelColor, def.rimColor, isMonster);
  const rearWheelR = makeWheel(def.wheelRadius, wheelHalfWidth, def.wheelColor, def.rimColor, isMonster);
  const frontWheelL = makeWheel(def.wheelRadius, wheelHalfWidth, def.wheelColor, def.rimColor, isMonster);
  const frontWheelR = makeWheel(def.wheelRadius, wheelHalfWidth, def.wheelColor, def.rimColor, isMonster);
  root.add(rearWheelL, rearWheelR, frontWheelL, frontWheelR);

  const strutFront = makeCoiloverStrut(isMonster);
  const strutRear = makeCoiloverStrut(isMonster);
  root.add(strutFront, strutRear);

  // Solid axle bars connecting left/right wheels!
  const axleGeo = new THREE.CylinderGeometry(isMonster ? 0.095 : 0.065, isMonster ? 0.095 : 0.065, wheelZ * 2, 8);
  axleGeo.rotateX(Math.PI / 2);
  const axleFront = new THREE.Mesh(axleGeo, darkMat);
  const axleRear = new THREE.Mesh(axleGeo, darkMat);
  root.add(axleFront, axleRear);

  return {
    root,
    chassis,
    headPivot,
    flame,
    wheels: {
      rear: [rearWheelL, rearWheelR],
      front: [frontWheelL, frontWheelR],
      zOffset: wheelZ,
    },
    struts: { front: strutFront, rear: strutRear },
    axles: { front: axleFront, rear: axleRear },
  };
}
