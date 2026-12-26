# Summit Rush 3D

A 3D Hill Climb racing game built with Three.js (zero build step, offline-ready).

## Features
- **Lifted 3D Monster Truck** starter rig with staggered-lug mud tires, beadlock rims, yellow coilover shocks, solid axle bars, V8 hood blower, roof LED light bar, roll bar, and twin exhaust stacks
- **3 Selectable Stages:** Meadow Valley, Red Canyon, and Glacier Peak
- **3 Vehicles & Garage Upgrades (Lv. 1–5):** Engine Power, Suspension, Tire Grip, and Fuel Tank (saved in `localStorage`)
- **Interactive Obstacles:** Smashable wooden crates (`SMASH! +15`), jump launch ramps with arcing bonus coins, 4-log bump bundles, road boulders, mud / black-ice patches, and overhead arch gates
- **Fast-Paced Fuel Tension:** ~2 fuel buckets per full tank, Nitro burns extra fuel
- **Synthesized Web Audio** engine rumble, nitro whoosh, coin/fuel/stunt chimes, and crate smash effects
- **Dual Camera Views** (Side & Chase), keyboard (`A/D` or `←/→`, `Space` Nitro, `C` Camera, `M` Mute, `P` Pause) and touch/mouse pedals

## Run Locally
```bash
python3 -m http.server 8123
```
Then open `http://localhost:8123/` in your browser.
