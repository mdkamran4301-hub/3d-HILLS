export const STAGES = [
  {
    id: 'meadow',
    name: 'Meadow Valley',
    short: 'MEADOW',
    desc: 'Rolling hills · balanced grip',
    skyTop: 0x3b86e8,
    skyBottom: 0xd9f0ff,
    fogColor: 0xc2e2f7,
    fogNear: 48,
    fogFar: 175,
    sunColor: 0xfff5d6,
    sunIntensity: 2.35,
    hemiSky: 0xaad8ff,
    hemiGround: 0x5c7d36,
    hemiIntensity: 1.05,
    surfaceColor: 0x4ba646,
    surfaceEdgeColor: 0x3d8a39,
    dirtColor: 0x8b5e3c,
    dirtDarkColor: 0x5f3d26,
    stripeColor: 0x59b854,
    propType: 'pine',
    gravity: 21.5,
    grip: 1.05,
    hillScale: 1.0,
    roughness: 0.92,
    fuelSpacing: 92,
  },
  {
    id: 'canyon',
    name: 'Red Canyon',
    short: 'CANYON',
    desc: 'Steep ridges · dusty sunset',
    skyTop: 0x432b5e,
    skyBottom: 0xffa66b,
    fogColor: 0xe89c72,
    fogNear: 42,
    fogFar: 165,
    sunColor: 0xffcf94,
    sunIntensity: 2.6,
    hemiSky: 0xffc899,
    hemiGround: 0x7d3b27,
    hemiIntensity: 0.95,
    surfaceColor: 0xc8643c,
    surfaceEdgeColor: 0xa44b2a,
    dirtColor: 0x8a3820,
    dirtDarkColor: 0x5c2414,
    stripeColor: 0xd9754d,
    propType: 'cactus',
    gravity: 22.0,
    grip: 0.94,
    hillScale: 1.24,
    roughness: 0.96,
    fuelSpacing: 96,
  },
  {
    id: 'glacier',
    name: 'Glacier Peak',
    short: 'GLACIER',
    desc: 'Icy slopes · slick low grip',
    skyTop: 0x10213d,
    skyBottom: 0x8bd8f5,
    fogColor: 0x9cd6f0,
    fogNear: 44,
    fogFar: 170,
    sunColor: 0xe6f7ff,
    sunIntensity: 2.1,
    hemiSky: 0xbdeeff,
    hemiGround: 0x567799,
    hemiIntensity: 1.15,
    surfaceColor: 0xeaf6ff,
    surfaceEdgeColor: 0xc5e3f7,
    dirtColor: 0x6ea6c9,
    dirtDarkColor: 0x416e8f,
    stripeColor: 0xd6efff,
    propType: 'snowpine',
    gravity: 19.6,
    grip: 0.78,
    hillScale: 1.15,
    roughness: 0.35,
    fuelSpacing: 94,
  },
];

export const VEHICLES = [
  {
    id: 'jeep',
    name: 'Monster Truck',
    desc: 'Lifted V8 monster climber',
    cost: 0,
    isMonster: true,
    bodyColor: 0xe62939,
    accentColor: 0xffc83d,
    wheelColor: 0x16191f,
    rimColor: 0xffd036,
    wheelBase: 2.88,
    wheelRadius: 0.84,
    restLength: 1.18,
    chassisHeight: 0.86,
    chassisLength: 3.65,
    headOffset: { x: -0.22, y: 1.72 },
    mass: 1.16,
    baseTorque: 34.0,
    baseMaxSpeed: 30.0,
    baseGrip: 1.18,
    baseSpringK: 66.0,
    baseDamper: 11.4,
    baseAirTorque: 8.6,
    baseFuelDrain: 7.6,
  },
  {
    id: 'buggy',
    name: 'Baja Buggy',
    desc: 'Light & fast flip machine',
    cost: 2500,
    isMonster: false,
    bodyColor: 0x1ec8be,
    accentColor: 0x16222e,
    wheelColor: 0x191d24,
    rimColor: 0xffca3a,
    wheelBase: 2.65,
    wheelRadius: 0.58,
    restLength: 1.02,
    chassisHeight: 0.58,
    chassisLength: 3.3,
    headOffset: { x: -0.18, y: 1.38 },
    mass: 0.88,
    baseTorque: 32.0,
    baseMaxSpeed: 33.5,
    baseGrip: 1.08,
    baseSpringK: 52.0,
    baseDamper: 9.2,
    baseAirTorque: 10.6,
    baseFuelDrain: 8.0,
  },
  {
    id: 'monster',
    name: 'Apex Crush',
    desc: 'Mega tires & brute torque',
    cost: 6000,
    isMonster: true,
    bodyColor: 0xff7b14,
    accentColor: 0x1a1e26,
    wheelColor: 0x14171c,
    rimColor: 0xff4757,
    wheelBase: 3.02,
    wheelRadius: 0.92,
    restLength: 1.28,
    chassisHeight: 0.92,
    chassisLength: 3.82,
    headOffset: { x: -0.18, y: 1.80 },
    mass: 1.35,
    baseTorque: 44.0,
    baseMaxSpeed: 32.0,
    baseGrip: 1.28,
    baseSpringK: 82.0,
    baseDamper: 13.5,
    baseAirTorque: 7.8,
    baseFuelDrain: 8.4,
  },
];

export const UPGRADES = [
  { id: 'engine', name: 'Engine Power', desc: 'More hill-climbing torque & top speed', baseCost: 250 },
  { id: 'suspension', name: 'Suspension', desc: 'Smoother landings & stability on bumps', baseCost: 220 },
  { id: 'tires', name: 'Tire Grip', desc: 'Better traction on steep dirt & snow', baseCost: 240 },
  { id: 'fuel', name: 'Fuel Tank', desc: 'Longer runs between fuel cans', baseCost: 200 },
];

export const MAX_UPGRADE_LEVEL = 5;

export function getUpgradeCost(upgradeDef, currentLevel) {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return null;
  return Math.round(upgradeDef.baseCost * Math.pow(1.85, currentLevel - 1) / 50) * 50;
}

export const STORAGE_KEY = 'summit_rush_3d_save_v1';

export function loadSave() {
  const defaults = {
    coins: 0,
    selectedStage: 'meadow',
    selectedVehicle: 'jeep',
    unlockedVehicles: ['jeep'],
    bestDistances: { meadow: 0, canyon: 0, glacier: 0 },
    upgrades: {
      jeep: { engine: 1, suspension: 1, tires: 1, fuel: 1 },
      buggy: { engine: 1, suspension: 1, tires: 1, fuel: 1 },
      monster: { engine: 1, suspension: 1, tires: 1, fuel: 1 },
    },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      bestDistances: { ...defaults.bestDistances, ...(parsed.bestDistances || {}) },
      upgrades: {
        jeep: { ...defaults.upgrades.jeep, ...(parsed.upgrades?.jeep || {}) },
        buggy: { ...defaults.upgrades.buggy, ...(parsed.upgrades?.buggy || {}) },
        monster: { ...defaults.upgrades.monster, ...(parsed.upgrades?.monster || {}) },
      },
    };
  } catch {
    return defaults;
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues
  }
}
