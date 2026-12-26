import * as THREE from 'three';
import {
  Site,
  makeBox,
  makeCyl,
  makeSphere,
  beamBetween,
  createGlowSprite,
  addPointLight,
  createCrate,
  createPickup,
  createDatapad,
  createCore,
  addConsole,
  addChair,
  addBarrel,
  addDebris,
  wallX,
  wallZ,
  buildLatticeTower,
  buildDome,
  markCrateOpened,
} from './worldkit.js';

// ---------------------------------------------------------------------------
// CRASH SITE — ARES DAWN
// ---------------------------------------------------------------------------
export function buildStart(world) {
  const M = world.M;
  const poi = world.poi('start');
  const s = new Site(world, poi, 0);

  // Wrecked colony dropship "Ares Dawn" — capsule lander, half buried and canted
  const pod = new THREE.Group();
  pod.position.set(-6.4, 2.15, 3.2);
  pod.rotation.set(-0.1, 0.6, 0.24);
  const addPod = (mesh, x = 0, y = 0, z = 0) => {
    mesh.position.set(x, y, z);
    pod.add(mesh);
    return mesh;
  };
  const bodyGeo = new THREE.CylinderGeometry(2.15, 2.25, 6.2, 24, 1, false);
  const body = new THREE.Mesh(bodyGeo, M.cream);
  body.rotation.x = Math.PI / 2;
  body.castShadow = body.receiveShadow = true;
  addPod(body, 0, 0, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2.12, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.cream);
  nose.rotation.x = Math.PI / 2;
  nose.castShadow = nose.receiveShadow = true;
  addPod(nose, 0, 0, 3.05);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 8), M.panelDark);
  addPod(noseTip, 0, 0, 5.1);
  // Painted orange bands
  for (const z of [-2.2, 0.1, 2.2]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.42, 24, 1, true), M.hullAccent);
    band.rotation.x = Math.PI / 2;
    band.castShadow = true;
    addPod(band, 0, 0, z);
  }
  for (const z of [-3.05, -1.0, 1.2, 3.0]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.075, 6, 28), M.panelDark);
    addPod(rib, 0, 0, z);
  }
  // Rear engine cluster
  const rear = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.05, 1.1, 20, 1, false), M.panelDark);
  rear.rotation.x = Math.PI / 2;
  rear.castShadow = true;
  addPod(rear, 0, 0, -3.65);
  for (const [ox, oy] of [[-1.0, 0.3], [1.0, 0.3], [0, -0.85]]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 0.8, 14, 1, true), M.panelRust);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(ox, oy, -4.45);
    nozzle.castShadow = true;
    pod.add(nozzle);
  }
  // Cockpit slit & hatch
  const slit = makeBox(1.5, 0.38, 0.1, M.glass, 0);
  slit.rotation.x = 0.3;
  slit.position.set(0, 1.05, 4.3);
  pod.add(slit);
  const hatch = makeBox(1.25, 1.55, 0.16, M.panelDark, 0.8);
  hatch.position.set(0, -0.2, 5.12);
  hatch.rotation.x = -0.25;
  pod.add(hatch);
  const hatchTrim = makeBox(1.45, 1.75, 0.11, M.hazard, 1.2);
  hatchTrim.position.set(0, -0.2, 5.08);
  hatchTrim.rotation.x = -0.25;
  pod.add(hatchTrim);
  // Landing skids
  for (const sx of [-1, 1]) {
    const strut = makeBox(0.18, 1.9, 0.22, M.panelDark, 0.7);
    strut.position.set(sx * 2.35, -1.4, 0.2);
    strut.rotation.z = sx * -0.35;
    pod.add(strut);
    const skid = makeBox(0.34, 0.22, 5.2, M.panelDark, 0.6);
    skid.position.set(sx * 2.95, -2.18, 0.1);
    pod.add(skid);
  }
  s.group.add(pod);
  s.collider(-6.4, 3.2, 5.2, 8.2, 0, 4.1, 0.35, 'prop');

  // Glowing engine fire / crash embers (emissive + sprites, no extra light)
  createGlowSprite(s, world, -8.6, 1.6, 1.3, 0xff6a28, 4.6, 0.5, { pulse: 4.2, amount: 0.35 });
  createGlowSprite(s, world, -8.6, 1.6, 1.3, 0xffb050, 2.2, 0.75, { pulse: 6.5, amount: 0.3 });
  const fireCore = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), M.em(0xff7a2a, 5));
  fireCore.position.set(-8.4, 0.8, 1.4);
  s.group.add(fireCore);

  // Tripod emergency beacon
  const tripod = new THREE.Group();
  tripod.position.set(4.2, 0, 2.0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    beamBetween({ group: tripod }, [0, 0, 0], [Math.cos(a) * 0.55, 1.45, Math.sin(a) * 0.55], 0.045, M.panelDark);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), M.emAmber);
  lamp.position.y = 1.56;
  tripod.add(lamp);
  s.group.add(tripod);
  createGlowSprite(s, world, 4.2, 1.56, 2.0, 0xffa63a, 3.2, 0.72, { pulse: 3.8, amount: 0.32 });
  createGlowSprite(s, world, 4.2, 1.56, 2.0, 0xff8a2a, 7.0, 0.16, { pulse: 3.8, amount: 0.4 });
  addPointLight(s, world, 4.2, 1.9, 2.0, 0xffa246, 28, 22, { flicker: true, speed: 5.5, depth: 0.16 });

  // LZ signage
  s.sign(['ARES DAWN', 'LZ-09 // 2189'], 4.4, 1.2, 1.5, 2.9, -3.4, {
    ry: Math.PI,
    color: '#ffb35c',
    sub: 'COLONY LANDER · EMERGENCY BEACON ACTIVE',
    px: 768,
    py: 192,
  });
  const signPostA = s.box(0.12, 3.4, 0.12, M.panelDark, -0.7, 1.7, -3.45, { collide: false });
  const signPostB = s.box(0.12, 3.4, 0.12, M.panelDark, 3.7, 1.7, -3.45, { collide: false });

  // Supply cache and starter resources
  createCrate(s, world, 'crate_start', 4.3, 0, -1.4, 2, { ry: -0.25 });
  createPickup(s, world, 'repairkit', 1, 1.4, 0.05, -3.4, { ry: 0.4 });
  createPickup(s, world, 'ammo_rifle', 10, 2.3, 0.05, -2.8);
  createPickup(s, world, 'o2cell', 1, 5.8, 0.05, 0.7);
  createPickup(s, world, 'scrap', 2, 3.0, 0.05, 4.6);
  createPickup(s, world, 'medkit', 1, 0.7, 0.05, 4.2);

  // Scattered wreckage & survival clutter
  s.box(2.6, 0.75, 1.4, M.panelRust, -1.8, 0.38, 4.9, { ry: 0.5, collide: true, uv: 0.6 });
  s.box(2.2, 0.3, 1.2, M.panel, -3.9, 0.16, 6.4, { ry: -0.35, collide: false });
  s.box(1.4, 0.9, 1.2, M.cream, 1.2, 0.45, 6.5, { ry: 0.15, collide: true });
  s.box(1.42, 0.12, 1.22, M.hullAccent, 1.2, 0.7, 6.5, { ry: 0.15, collide: false });
  addDebris(s, world, 0, 0.02, 3, 16, 8);
  addBarrel(s, world, 6.7, 0, 4.6, { mat: M.hullAccent });
  // Emergency tarp lean-to
  const tarp = s.box(3.6, 0.08, 2.8, M.tarp, 7.6, 1.75, 1.6, { rz: 0.42, ry: 0.2, collide: false });
  for (const [px, pz] of [[5.8, 0.2], [9.4, 0.4], [7.6, 3.0]]) {
    s.box(0.09, 2.3, 0.09, M.panelRust, px, 1.15, pz, { collide: false });
  }

  // Safe zone around beacon
  world.safeZones.push({ x: poi.x, z: poi.z, r: 6.4, name: 'LZ ARES DAWN', type: 'camp' });
  world.playerSpawn = s.toWorld(1.2, 0, -10.2);
  world.playerYaw = 0.02;
  world.markers.start = s.toWorld(2, 3, 0);
}

// ---------------------------------------------------------------------------
// ARES RESEARCH STATION 7
// ---------------------------------------------------------------------------
export function buildAres(world) {
  const M = world.M;
  const poi = world.poi('ares');
  const s = new Site(world, poi, 0);
  const F = 0.16;
  const H = 4.25;
  const y0 = 0.12;
  const W = 11;
  const D = 7;

  // Foundation and floor
  s.box(23.4, 0.5, 15.4, M.concreteDark, 0, -0.1, 0, { collide: false, uv: 0.22 });
  s.box(22, 0.22, 14, M.floor, 0, 0.05, 0, { collide: false, uv: 0.42 });
  s.addFloor(0, 0, 21.9, 13.9, F + 0.02);
  s.box(4.4, 0.12, 1.6, M.concrete, 0, 0.11, 7.8, { collide: false, uv: 0.35 });

  // Walls with real door / window openings
  wallX(s, world, -W, W, D, y0, H, 0.4, M.panel, [
    { c: 0, w: 3.4, bottom: 0, top: 3.05 },
    { c: -6.4, w: 2.8, bottom: 1.15, top: 2.8, glass: true },
    { c: 6.4, w: 2.8, bottom: 1.15, top: 2.8, glass: true },
  ], { glass: M.glass });
  wallX(s, world, -W, W, -D, y0, H, 0.4, M.panel, [
    { c: -5.6, w: 2.6, bottom: 1.2, top: 2.75, glass: true },
    { c: 4.8, w: 3.2, bottom: 1.2, top: 2.75, glass: true },
  ], { glass: M.glass });
  wallZ(s, world, -D, D, -W, y0, H, 0.4, M.panel, [
    { c: 1.2, w: 2.8, bottom: 0, top: 3.0 },
    { c: -3.8, w: 2.2, bottom: 1.2, top: 2.75, glass: true },
  ], { glass: M.glass });
  wallZ(s, world, -D, D, W, y0, H, 0.4, M.panel, [
    { c: -1.8, w: 2.8, bottom: 1.2, top: 2.75, glass: true },
  ], { glass: M.glass });

  // Corner pillars and door frames
  for (const px of [-W, W]) {
    for (const pz of [-D, D]) {
      s.box(0.62, H + 0.2, 0.62, M.panelDark, px, y0 + H / 2, pz, { collide: false });
    }
  }
  for (const px of [-1.9, 1.9]) {
    s.box(0.24, 3.1, 0.47, M.hazard, px, F + 1.52, D, { collide: false, uv: 1.0 });
  }
  for (const pz of [1.2 - 1.62, 1.2 + 1.62]) {
    s.box(0.47, 3.05, 0.24, M.hazard, -W, F + 1.5, pz, { collide: false, uv: 1.0 });
  }
  s.box(W * 2 + 0.12, 0.42, 0.48, M.concreteDark, 0, F + 0.2, D, { collide: false, uv: 0.4 });
  s.box(0.48, 0.42, D * 2, M.concreteDark, -W, F + 0.2, 0, { collide: false, uv: 0.4 });

  // Roof with a collapsed skylight slit
  const roofY = y0 + H + 0.18;
  s.box(13.9, 0.36, 14.9, M.panelDark, -4.45, roofY, 0, { collide: false, uv: 0.3 });
  s.box(6.7, 0.36, 14.9, M.panelDark, 8.1, roofY, 0, { collide: false, uv: 0.3 });
  for (const bx of [2.15, 2.8, 3.45, 4.1, 4.75]) {
    s.box(0.18, 0.24, 14.8, M.panelRust, bx, roofY - 0.2, 0, { collide: false });
  }
  for (const bz of [-5.2, 0, 5.2]) {
    s.box(22.6, 0.2, 0.18, M.panelDark, 0, y0 + H - 0.1, bz, { collide: false });
  }
  // Roof clutter
  for (const [ax, az] of [[-6.4, -2.6], [-5.2, 3.1]]) {
    s.box(2.2, 0.95, 1.7, M.panel, ax, roofY + 0.64, az, { collide: false });
    const fan = makeCyl(0.58, 0.58, 0.12, 16, M.panelDark, { uvScale: 0.7 });
    fan.position.set(ax - 0.35, roofY + 1.16, az);
    s.group.add(fan);
    s.box(1.1, 0.08, 0.12, M.panelDark, ax - 0.35, roofY + 1.24, az, { collide: false });
    s.box(0.12, 0.08, 1.1, M.panelDark, ax - 0.35, roofY + 1.24, az, { collide: false });
  }
  s.box(0.16, 3.6, 0.16, M.panelDark, -9.4, roofY + 1.9, -5.2, { collide: false });
  createGlowSprite(s, world, -9.4, roofY + 3.75, -5.2, 0xff3828, 2.4, 0.7, { pulse: 2.5, amount: 0.45 });
  s.box(0.15, 0.36, 0.15, M.emRed, -9.4, roofY + 3.72, -5.2, { collide: false });

  // Facade sign
  s.sign(['ARES-7'], 4.2, 1.05, 0, y0 + 3.86, D + 0.22, {
    color: '#ffb65e',
    sub: 'RESEARCH STATION  //  UNITED EARTH COLONIAL AUTHORITY',
    px: 768,
    py: 192,
  });
  s.sign(['ARES-7'], 5.0, 1.25, -1.6, roofY + 0.95, D - 0.15, {
    color: '#ffc06a',
    font: '900 74px Orbitron, sans-serif',
    px: 768,
    py: 192,
    sub: 'BIO-LAB · UPLINK · O2 RECYCLING',
  });
  for (const px of [-4.1, 0.9]) s.box(0.1, 0.9, 0.1, M.panelDark, px, roofY + 0.48, D - 0.2, { collide: false });

  // Main door threshold & hazard stripes
  s.box(4.2, 0.06, 0.3, M.hazard, 0, F + 0.02, D - 0.45, { collide: false, uv: 1.1 });

  // Emergency lighting
  const lampBed = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), M.emRed);
  lampBed.position.set(6.4, 3.75, 3.2);
  s.group.add(lampBed);
  addPointLight(s, world, 5.4, 3.55, 2.8, 0xff3b24, 30, 19, { flicker: true, speed: 6.4, depth: 0.5 });
  addPointLight(s, world, 0.5, 2.7, -4.6, 0x49dcff, 17, 11, { pulse: 1.4, depth: 0.14 });
  addPointLight(s, world, -5.5, 3.4, 0.6, 0x9cc4ff, 13, 12, { pulse: 0.6, depth: 0.08 });
  // Exterior lamp above main door
  s.box(1.4, 0.12, 0.34, M.panelDark, 0, F + 3.32, D + 0.34, { collide: false });
  s.box(1.15, 0.07, 0.24, M.emWarm, 0, F + 3.25, D + 0.34, { collide: false });
  addPointLight(s, world, 0, 3.7, D + 1.0, 0xffb058, 30, 20, { flicker: true, speed: 7.2, depth: 0.18 });
  // Emissive interior strip fixtures (mostly dead, one flickers)
  for (const [sx, sz, rz] of [[-6, -1.8, 0], [5.5, -3.8, 0.02], [-2.8, 4.3, 0]]) {
    s.box(2.2, 0.07, 0.24, M.panelDark, sx, y0 + H - 0.28, sz, { collide: false });
    s.box(2.0, 0.06, 0.18, rz ? M.emWarm : M.panel, sx, y0 + H - 0.33, sz, { collide: false });
  }

  // --- Central uplink terminal -------------------------------------------------
  addConsole(s, world, 'ares', 0.6, F, -5.95, { w: 2.5 });
  s.box(3.4, 0.06, 1.25, M.hazard, 0.6, F + 0.02, -5.0, { collide: false, uv: 1.1 });
  createGlowSprite(s, world, 0.6, 1.9, -5.55, 0x48e5ff, 2.4, 0.48, { pulse: 2.2, amount: 0.2 });
  world.interactables.push({
    id: 'terminal_ares',
    kind: 'terminal',
    pos: s.toWorld(0.6, 1.35, -5.45),
    radius: 3.1,
    active: true,
    title: 'CENTRAL UPLINK TERMINAL',
  });
  world.markers.aresTerminal = s.toWorld(0.6, 2.6, -5.4);
  addChair(s, world, 0.6, F, -4.4, Math.PI);
  // Server racks along east wall
  for (let i = 0; i < 4; i++) {
    const rz = -4.2 + i * 1.32;
    s.box(0.95, 2.35, 1.16, M.panelDark, 10.1, F + 1.18, rz, { collide: false, uv: 0.5 });
    s.box(0.02, 0.14, 0.8, M.panel, 9.61, F + 1.9, rz, { collide: false });
    for (let k = 0; k < 6; k++) {
      const led = makeBox(0.035, 0.05, 0.11, k % 3 === 0 ? M.emCyan : k % 3 === 1 ? M.emGreen : M.emRed, 0);
      led.position.set(9.59, F + 0.5 + k * 0.19, rz - 0.36 + (k % 2) * 0.15);
      s.group.add(led);
    }
    s.collider(10.1, rz, 0.95, 1.16, F, F + 2.4, 0, 'prop');
  }
  // Lab bench (west) with the Genesis log & specimens
  s.box(4.5, 0.12, 1.1, M.panelLight, -6.6, F + 0.9, -4.5, { collide: false, uv: 0.5 });
  s.box(4.4, 0.86, 0.95, M.panelDark, -6.6, F + 0.43, -4.5, { collide: true, tag: 'prop', uv: 0.5 });
  createDatapad(s, world, 'log_ares', -6.0, F + 0.97, -4.2, { ry: 0.25 });
  for (const [jx, col] of [[-8.3, M.emGreen], [-7.75, M.emAmber], [-8.55, M.emGreen]]) {
    const jar = makeCyl(0.18, 0.18, 0.44, 12, M.glass, { uvScale: 0 });
    jar.position.set(jx, F + 1.18, -4.5);
    s.group.add(jar);
    const liquid = makeCyl(0.13, 0.13, 0.26, 10, col, { uvScale: 0 });
    liquid.position.set(jx, F + 1.09, -4.5);
    s.group.add(liquid);
    const capJ = makeCyl(0.19, 0.19, 0.06, 12, M.panelDark, { uvScale: 0 });
    capJ.position.set(jx, F + 1.42, -4.5);
    s.group.add(capJ);
  }
  const monitor = addConsole(s, world, 'organic', -5.0, F, -5.4, { w: 1.4, ry: 0.45 });
  createPickup(s, world, 'medkit', 1, -9.55, F + 0.98, -4.45);
  // Center lab table
  s.box(3.2, 0.12, 1.3, M.panelLight, 4.1, F + 0.9, -1.2, { collide: false, uv: 0.5 });
  s.box(3.0, 0.84, 1.12, M.panelDark, 4.1, F + 0.42, -1.2, { collide: true, tag: 'prop', uv: 0.5 });
  createPickup(s, world, 'chemicals', 2, 3.35, F + 0.98, -1.15);
  createPickup(s, world, 'electronics', 1, 4.7, F + 0.98, -1.35);
  // Overturned stool + fallen equipment
  addChair(s, world, -1.9, F + 0.25, 1.8, 0.9).rotation.z = Math.PI / 2;
  // Reception desk near front
  s.box(3.8, 1.05, 0.9, M.panelDark, -5.1, F + 0.52, 4.5, { collide: true, tag: 'prop', uv: 0.5 });
  s.box(3.95, 0.1, 1.02, M.panel, -5.1, F + 1.1, 4.5, { collide: false, uv: 0.5 });
  s.box(3.3, 0.48, 0.04, M.hazard, -5.1, F + 0.45, 4.97, { collide: false, uv: 1.0 });
  addConsole(s, world, 'colony', -5.7, F + 1.12, 4.35, { w: 1.1, ry: Math.PI, collide: false });
  // Floor cables
  for (const [cx, cz, len, ry] of [[2.5, -3.4, 6.8, 0.2], [7.2, -0.6, 6.4, 1.35], [-2.6, 2.3, 6.5, -0.55], [1.1, 0.4, 7.5, 0.08]]) {
    s.box(0.08, 0.025, len, M.rubber, cx, F + 0.03, cz, { ry, collide: false });
  }
  s.box(8.0, 0.02, 0.09, M.rubber, 2.2, F + 0.04, -3.1, { ry: 0.15, collide: false });
  // Crates inside
  createCrate(s, world, 'crate_ares1', -9.1, F, 5.4, 2, { ry: 0.1 });
  createCrate(s, world, 'crate_ares2', 8.9, F, 5.5, 1, { ry: -0.2 });
  // Ceiling debris below the skylight slit
  addDebris(s, world, 3.5, F + 0.03, 0.5, 7, 1.8, [M.panel, M.panelDark, M.panelRust]);

  // --- Exterior: comms tower ------------------------------------------------
  buildLatticeTower(s, world, 16.5, 10.5, 18, 2.5, {});
  s.sign(['ARES-7 // UPLINK'], 3.8, 0.8, 16.5, 3.1, 12.1, { color: '#ffb35c', font: '700 54px Orbitron, sans-serif', px: 640, py: 128 });

  // --- Exterior: generator shed ---------------------------------------------
  {
    const cx = -16.5;
    const cz = 5.5;
    const hw = 3.6;
    const hd = 2.6;
    const sh = 3.05;
    s.box(hw * 2 + 0.3, 0.3, hd * 2 + 0.3, M.concreteDark, cx, 0.08, cz, { collide: false, uv: 0.3 });
    s.addFloor(cx, cz, hw * 2, hd * 2, 0.24);
    s.box(hw * 2, 0.12, hd * 2, M.floorConcrete, cx, 0.18, cz, { collide: false, uv: 0.45 });
    wallZ(s, world, cz - hd, cz + hd, cx - hw, 0.2, sh, 0.3, M.panelRust, []);
    wallZ(s, world, cz - hd, cz + hd, cx + hw, 0.2, sh, 0.3, M.panelRust, [{ c: cz, w: 2.3, bottom: 0, top: 2.5 }]);
    wallX(s, world, cx - hw, cx + hw, cz - hd, 0.2, sh, 0.3, M.panelRust, []);
    wallX(s, world, cx - hw, cx + hw, cz + hd, 0.2, sh, 0.3, M.panelRust, []);
    s.box(hw * 2 + 0.5, 0.26, hd * 2 + 0.5, M.panelDark, cx, 0.2 + sh + 0.13, cz, { collide: false, uv: 0.3 });
    s.box(0.22, 2.62, 0.4, M.hazard, cx + hw, 1.5, cz - 1.24, { collide: false, uv: 1.0 });
    s.box(0.22, 2.62, 0.4, M.hazard, cx + hw, 1.5, cz + 1.24, { collide: false, uv: 1.0 });
    s.sign(['GEN-02'], 2.3, 0.6, cx + hw + 0.17, 3.55, cz, { ry: Math.PI / 2, color: '#ffb35c', font: '700 52px Orbitron, sans-serif', px: 512, py: 128, sub: 'POWER / O2 SCRUBBER' });
    // Generator block
    const gen = makeCyl(0.62, 0.62, 2.7, 16, M.hullAccent, { uvScale: 0.6 });
    gen.rotation.z = Math.PI / 2;
    gen.position.set(cx - 0.7, 0.95, cz);
    s.group.add(gen);
    s.box(1.5, 1.2, 1.35, M.panelDark, cx - 2.2, 0.82, cz, { collide: false, uv: 0.6 });
    s.box(2.6, 0.35, 1.5, M.panelDark, cx - 0.7, 0.42, cz, { collide: false, uv: 0.6 });
    s.collider(cx - 1.0, cz, 4.5, 1.6, 0.2, 1.8, 0, 'prop');
    const pipe = makeCyl(0.17, 0.17, 2.2, 10, M.panelRust, { uvScale: 0.6 });
    pipe.position.set(cx - 2.4, 2.3, cz - 0.5);
    s.group.add(pipe);
    for (let i = 0; i < 3; i++) {
      s.box(0.12, 0.08, 0.08, i === 1 ? M.emRed : M.emGreen, cx - 0.2, 1.35, cz - 0.57, { collide: false });
      s.group.children[s.group.children.length - 1].position.x = cx - 0.5 + i * 0.45;
    }
    createGlowSprite(s, world, cx - 0.5, 1.35, cz - 0.62, 0xf5a43c, 1.4, 0.38, { pulse: 2.6, amount: 0.3 });
    createCrate(s, world, 'crate_generator', cx + 2.5, 0.24, cz + 1.1, 2, { ry: -0.15 });
    createPickup(s, world, 'electronics', 2, cx + 0.1, 1.9, cz - 0.1);
    addBarrel(s, world, cx + 4.6, 0, cz + 2.2, {});
    addBarrel(s, world, cx + 5.3, 0, cz + 1.5, { mat: M.panelRust });
  }

  // --- Exterior: storage annex ----------------------------------------------
  {
    const cx = 19.0;
    const cz = -8.0;
    const hw = 4.2;
    const hd = 3.3;
    const sh = 3.25;
    s.box(hw * 2 + 0.4, 0.3, hd * 2 + 0.4, M.concreteDark, cx, 0.08, cz, { collide: false, uv: 0.3 });
    s.box(hw * 2, 0.14, hd * 2, M.floorConcrete, cx, 0.19, cz, { collide: false, uv: 0.45 });
    s.addFloor(cx, cz, hw * 2, hd * 2, 0.26);
    wallZ(s, world, cz - hd, cz + hd, cx - hw, 0.2, sh, 0.32, M.panel, [{ c: cz + 0.2, w: 2.5, bottom: 0, top: 2.55 }]);
    wallZ(s, world, cz - hd, cz + hd, cx + hw, 0.2, sh, 0.32, M.panel, []);
    wallX(s, world, cx - hw, cx + hw, cz - hd, 0.2, sh, 0.32, M.panel, []);
    wallX(s, world, cx - hw, cx + hw, cz + hd, 0.2, sh, 0.32, M.panel, [{ c: cx - 0.8, w: 2.0, bottom: 1.2, top: 2.5, glass: true }], { glass: M.glass });
    s.box(hw * 2 + 0.45, 0.28, hd * 2 + 0.45, M.panelDark, cx, 0.2 + sh + 0.14, cz, { collide: false, uv: 0.3 });
    s.box(0.22, 2.66, 0.42, M.hazard, cx - hw, 1.5, cz + 0.2 - 1.36, { collide: false, uv: 1.0 });
    s.box(0.22, 2.66, 0.42, M.hazard, cx - hw, 1.5, cz + 0.2 + 1.36, { collide: false, uv: 1.0 });
    s.sign(['STORAGE 03'], 2.7, 0.65, cx - hw - 0.18, 3.68, cz, { ry: -Math.PI / 2, color: '#ffb35c', font: '700 50px Orbitron, sans-serif', px: 512, py: 128, sub: 'COLONY SUPPLIES' });
    // Shelving
    for (let i = 0; i < 3; i++) {
      const sz = cz - 1.8 + i * 1.75;
      s.box(0.75, 2.25, 1.55, M.panelDark, cx + 3.55, 1.35, sz, { collide: false, uv: 0.55 });
      for (const sy of [0.58, 1.15, 1.72]) {
        s.box(0.68, 0.06, 1.42, M.panel, cx + 3.25, 0.24 + sy, sz, { collide: false, uv: 0.6 });
      }
      s.box(0.3, 0.34, 0.42, i === 1 ? M.hullAccent : M.panelRust, cx + 3.05, 0.24 + 0.72, sz - 0.25, { collide: false, uv: 0.8 });
      s.box(0.32, 0.28, 0.36, M.cream, cx + 3.05, 0.24 + 1.29, sz + 0.2, { collide: false, uv: 0.8 });
    }
    s.collider(cx + 3.45, cz, 0.85, 5.3, 0.2, 2.6, 0, 'prop');
    createCrate(s, world, 'crate_storage', cx + 0.6, 0.26, cz - 1.9, 2, { ry: 0.12 });
    createPickup(s, world, 'ammo_shell', 6, cx + 2.95, 1.15 + 0.26, cz + 0.1);
    s.box(1.5, 0.07, 0.2, M.emWarm, cx, 0.2 + sh - 0.25, cz + 0.8, { collide: false });
    s.box(1.7, 0.1, 0.32, M.panelDark, cx, 0.2 + sh - 0.17, cz + 0.8, { collide: false });
  }

  // Shipping containers, barriers, solar array, rover and sign arch
  {
    // Container A
    const c1 = new THREE.Group();
    c1.position.set(-5.5, 0, 15.5);
    c1.rotation.y = 0.12;
    const ca = makeBox(6.2, 2.7, 2.8, M.panelRust, 0.28);
    ca.position.y = 1.38;
    c1.add(ca);
    for (let i = -2; i <= 2; i++) {
      const rib = makeBox(0.12, 2.55, 2.88, M.panelDark, 0.4);
      rib.position.set(i * 1.15, 1.38, 0);
      c1.add(rib);
    }
    s.group.add(c1);
    s.collider(-5.5, 15.5, 6.2, 2.8, 0, 2.8, 0.12, 'prop');
    // Container B (cream, perpendicular, stacked slightly)
    const c2 = new THREE.Group();
    c2.position.set(-11.4, 0, 12.4);
    c2.rotation.y = 1.35;
    const cb = makeBox(6.2, 2.7, 2.8, M.cream, 0.28);
    cb.position.y = 1.38;
    c2.add(cb);
    const band2 = makeBox(6.24, 0.42, 2.84, M.hullAccent, 0.5);
    band2.position.y = 2.25;
    c2.add(band2);
    s.group.add(c2);
    s.collider(-11.4, 12.4, 6.2, 2.8, 0, 2.8, 1.35, 'prop');
    s.sign(['COLONY SUPPLIES // 04'], 3.3, 0.72, -5.5, 2.7, 16.95, { color: '#ffc069', font: '700 46px Orbitron, sans-serif', px: 640, py: 128, ry: 0.12 });

    // Concrete barriers on approach
    for (const [bx, bz, bry] of [[-4.6, 9.6, 0.1], [4.9, 10.4, -0.08], [-14.2, 14.0, 0.7], [8.8, 15.2, 1.2]]) {
      s.box(3.0, 0.95, 0.5, M.concrete, bx, 0.48, bz, { ry: bry, collide: true, tag: 'prop', uv: 0.45 });
      s.box(3.02, 0.2, 0.52, M.hazard, bx, 0.78, bz, { ry: bry, collide: false, uv: 1.0 });
    }

    // Solar array
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x0b1f3a, roughness: 0.15, metalness: 0.85, envMapIntensity: 2.5 });
    for (let i = 0; i < 4; i++) {
      const sx = 17.2 + i * 1.75;
      const sz = 7.6 + (i % 2) * 0.5;
      const panel = makeBox(1.4, 0.08, 3.0, solarMat, 0);
      panel.position.set(sx, 1.65, sz);
      panel.rotation.x = 0.55;
      panel.rotation.z = -0.1;
      s.group.add(panel);
      s.box(0.12, 1.0, 0.12, M.panelDark, sx, 0.5, sz + 0.5, { collide: false });
      s.box(0.12, 1.4, 0.12, M.panelDark, sx, 0.7, sz - 0.7, { collide: false });
      s.box(0.14, 0.1, 3.2, M.panel, sx, 1.78, sz, { rx: 0.55, collide: false });
    }
    s.collider(19.8, 8.1, 7.4, 3.3, 0, 2.1, 0, 'prop');

    // Rover wreck
    const rover = new THREE.Group();
    rover.position.set(-19.2, 0, -6.5);
    rover.rotation.y = 0.55;
    const rbody = makeBox(3.5, 0.95, 1.9, M.cream, 0.5);
    rbody.position.y = 1.05;
    rover.add(rbody);
    const rcab = makeBox(1.7, 0.72, 1.72, M.panelDark, 0.55);
    rcab.position.set(0.35, 1.7, 0);
    rover.add(rcab);
    const rwin = makeBox(1.72, 0.38, 1.5, M.glass, 0);
    rwin.position.set(0.55, 1.74, 0);
    rover.add(rwin);
    for (const [wx, wz] of [[-1.15, 0.98], [1.15, 0.98], [-1.15, -0.98], [1.15, -0.98]]) {
      const wheel = makeCyl(0.5, 0.5, 0.34, 14, M.rubber, { uvScale: 0.8 });
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.52, wz);
      rover.add(wheel);
      const hub = makeCyl(0.23, 0.23, 0.36, 10, M.panel, { uvScale: 0.7 });
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.52, wz);
      rover.add(hub);
    }
    rover.rotation.z = 0.07;
    s.group.add(rover);
    s.collider(-19.2, -6.5, 3.7, 2.3, 0, 2.1, 0.55, 'prop');

    // Approach sign arch
    for (const px of [-15.0, -6.2]) {
      s.box(0.34, 4.7, 0.34, M.panelDark, px, 2.35, 22.2, { collide: true, tag: 'prop' });
      s.box(0.4, 1.1, 0.38, M.hazard, px, 0.6, 22.2, { collide: false, uv: 1.0 });
    }
    s.box(9.3, 0.34, 0.38, M.panelDark, -10.6, 4.55, 22.2, { collide: false });
    s.sign(['ARES RESEARCH STATION 7'], 7.8, 1.45, -10.6, 3.72, 22.42, {
      color: '#ffc069',
      font: '700 52px Orbitron, sans-serif',
      sub: 'UPLINK  ·  BIO-LAB  ·  O2 RECYCLING',
      px: 768,
      py: 160,
    });
    addDebris(s, world, -13, 0.02, 5.5, 12, 4.5);
    addDebris(s, world, 12, 0.02, 13, 10, 4.0);
    addBarrel(s, world, 8.0, 0, 12.4, {});
    addBarrel(s, world, 8.7, 0, 12.0, {});
  }

  // Safe zone: inside the main lab
  world.safeZones.push({ x: poi.x, z: poi.z, r: 11.2, name: 'ARES-7 MAIN LAB', type: 'lab' });
  world.markers.ares = s.toWorld(0, 8, 8);
}

// ---------------------------------------------------------------------------
// CINDERFALL COLONY
// ---------------------------------------------------------------------------
export function buildCinderfall(world) {
  const M = world.M;
  const poi = world.poi('cinder');
  const s = new Site(world, poi, 0);
  const F = 0.17;

  // Plaza / cracked paving
  s.box(30, 0.14, 24, M.floorConcrete, 0, 0.03, 2, { collide: false, uv: 0.28 });
  s.box(14, 0.14, 30, M.floorConcrete, 2, 0.03, 0, { collide: false, uv: 0.28 });
  // Painted evacuation arrows
  for (let i = 0; i < 4; i++) {
    s.box(0.35, 0.02, 2.0, M.hazard, 2, 0.12, 11 - i * 3.4, { collide: false, uv: 1.0 });
  }

  // --- Dome A: Command / medical dome (core, log, crate) --------------------
  const A = { x: -10.5, z: -1.5, r: 7.2, h: 3.3 };
  buildDome(s, world, A.x, A.z, A.r, { h: A.h, mat: M.panelRust, shellMat: M.panel, floorMat: M.floorConcrete, gapHalf: 0.25 });
  // Entry ramp
  s.box(3.8, 0.14, 1.3, M.floorConcrete, A.x, 0.12, A.z + A.r + 0.45, { collide: false, uv: 0.4 });
  s.sign(['CINDERFALL // CMD'], 4.4, 0.9, A.x, A.h + A.r * 0.72, A.z + A.r * 0.72, { color: '#ffb45c', font: '700 44px Orbitron, sans-serif', px: 640, py: 128, sub: 'HABITAT CONTROL · MEDICAL' });
  // interior command console facing entrance (+Z)
  addConsole(s, world, 'colony', A.x, F, A.z - A.r + 1.4, { w: 2.0, ry: 0 });
  createCore(s, world, 'cinder', A.x - 2.0, F + 0.55, A.z - A.r + 1.55, { ry: 0.15 });
  world.markers.cinderCore = s.toWorld(A.x - 2.0, 2.2, A.z - A.r + 1.7);
  s.box(2.8, 0.1, 1.2, M.panelDark, A.x - 1.8, F + 0.48, A.z - A.r + 1.55, { collide: true, tag: 'prop', uv: 0.5 });
  createDatapad(s, world, 'log_cinder', A.x + 2.4, F + 0.96, A.z - A.r + 2.0, { ry: -0.3 });
  s.box(2.4, 0.1, 1.2, M.panelLight, A.x + 2.4, F + 0.9, A.z - A.r + 2.0, { collide: false, uv: 0.5 });
  s.box(2.2, 0.82, 1.04, M.panelDark, A.x + 2.4, F + 0.43, A.z - A.r + 2.0, { collide: true, tag: 'prop', uv: 0.5 });
  // bunks along right/east side
  for (let i = 0; i < 2; i++) {
    const bz = A.z + 0.2 + i * 2.25;
    s.box(1.1, 0.45, 2.0, M.panelDark, A.x + A.r - 1.35, F + 0.32, bz, { collide: true, tag: 'prop', uv: 0.5 });
    s.box(1.0, 0.16, 1.86, M.cloth, A.x + A.r - 1.35, F + 0.62, bz, { collide: false, uv: 0.7 });
    s.box(1.0, 0.14, 0.55, M.cream, A.x + A.r - 1.35, F + 0.74, bz - 0.6, { collide: false, uv: 0.8 });
    s.box(1.08, 0.85, 0.08, M.panelDark, A.x + A.r - 0.86, F + 0.9, bz, { collide: false });
  }
  // lockers on west wall
  for (let i = 0; i < 3; i++) {
    s.box(0.55, 1.95, 0.75, M.panel, A.x - A.r + 0.95, F + 0.98, A.z - 0.8 + i * 0.8, { collide: false, uv: 0.6 });
    s.box(0.03, 0.1, 0.08, M.emAmber, A.x - A.r + 1.24, F + 1.2, A.z - 0.8 + i * 0.8, { collide: false });
  }
  s.collider(A.x - A.r + 0.95, A.z + 0.1, 0.6, 2.5, 0, 2.0, 0, 'prop');
  createCrate(s, world, 'crate_cinder1', A.x + 3.6, F, A.z + 2.5, 2, { ry: 0.3 });
  createPickup(s, world, 'medkit', 1, A.x + 1.9, F + 0.97, A.z - A.r + 2.1);
  createPickup(s, world, 'ammo_pistol', 8, A.x - 4.0, F + 0.05, A.z + 2.2);
  // Dome A interior light
  const lampPos = [A.x, 2.6, A.z];
  s.box(0.24, 0.2, 0.24, M.emAmber, lampPos[0], A.h + 0.25, lampPos[2], { collide: false });
  createGlowSprite(s, world, lampPos[0], A.h + 0.25, lampPos[2], 0xffa53c, 2.4, 0.62, { pulse: 3.1, amount: 0.35 });
  addPointLight(s, world, A.x, 2.7, A.z + 0.4, 0xffa044, 24, 17, { flicker: true, speed: 7.4, depth: 0.42 });

  // --- Dome B: collapsed habitat dome ---------------------------------------
  const B = { x: 8.5, z: -5.0, r: 6.2, h: 2.9 };
  buildDome(s, world, B.x, B.z, B.r, { h: B.h, mat: M.panel, shellMat: M.panelRust, floorMat: M.floorConcrete, gapHalf: 0.27, collapsed: true, collapsedTilt: -0.3, collapsedTiltX: 0.15 });
  // rubble inside dome B
  addDebris(s, world, B.x - 1, F + 0.02, B.z - 1, 12, 3.2, [M.concrete, M.panelRust, M.panelDark]);
  s.box(2.6, 0.28, 2.2, M.concreteDark, B.x - 2.2, 0.5, B.z - 2.0, { ry: 0.4, rz: 0.2, collide: false, uv: 0.5 });
  createCrate(s, world, 'crate_cinder2', B.x + 2.0, F, B.z + 0.6, 1, { ry: -0.4 });
  createPickup(s, world, 'o2cell', 1, B.x - 1.2, F + 0.05, B.z + 1.9);
  createPickup(s, world, 'fiber', 2, B.x + 1.0, F + 0.05, B.z - 2.3);
  createGlowSprite(s, world, B.x, 2.4, B.z, 0xff8a3a, 1.8, 0.35, { pulse: 4.5, amount: 0.4 });

  // --- Dome C: ruined open dome (collapsed shell) ---------------------------
  const C = { x: -4.0, z: 13.0, r: 5.2, h: 2.6 };
  buildDome(s, world, C.x, C.z, C.r, { h: C.h, mat: M.panelRust, shellMat: M.hullAccent, floorMat: M.floorConcrete, gapHalf: 0.3, noRoof: true, noRibs: true });
  // broken curved roof resting inside
  const broken = new THREE.Mesh(new THREE.SphereGeometry(C.r * 0.92, 20, 8, Math.PI / 2 + 0.5, Math.PI * 0.8, 0, Math.PI * 0.33), M.hullAccent);
  broken.position.set(C.x + 0.6, 0.8, C.z - 0.5);
  broken.rotation.set(0.45, 0.6, -0.35);
  broken.castShadow = broken.receiveShadow = true;
  s.group.add(broken);
  addDebris(s, world, C.x, 0.2, C.z, 14, 3.6, [M.hullAccent, M.panel, M.concrete, M.panelRust]);
  createPickup(s, world, 'ammo_rifle', 10, C.x + 1.2, 0.25, C.z - 0.8);
  createPickup(s, world, 'ration', 1, C.x - 1.4, 0.25, C.z + 1.4);
  createPickup(s, world, 'scrap', 2, C.x + 2.0, 0.25, C.z + 1.6);

  // --- Prefab habitat pods --------------------------------------------------
  const podDefs = [
    { cx: 21.0, cz: 8.5, ry: -0.28, w: 8.0, d: 4.2, mat: M.panel, crate: 'crate_cinder3', lootA: 'ammo_shell' },
    { cx: -22.0, cz: 13.0, ry: 0.5, w: 7.0, d: 4.0, mat: M.panelRust, crate: null, lootA: 'water' },
  ];
  podDefs.forEach((p, idx) => {
    const g = new THREE.Group();
    g.position.set(p.cx, 0, p.cz);
    g.rotation.y = p.ry;
    // Build pod in a temporary nested group with its own local frame; colliders approximate using site collider at center with ry, so interiors are not enterable in these two pods (sealed ruins).
    const h = 2.85;
    const shell = makeBox(p.w, h, p.d, p.mat, 0.3);
    shell.position.y = h / 2 + 0.12;
    g.add(shell);
    const roof = makeBox(p.w + 0.4, 0.25, p.d + 0.4, M.panelDark, 0.3);
    roof.position.y = h + 0.25;
    g.add(roof);
    // rib bands
    for (const sx of [-p.w * 0.34, 0, p.w * 0.34]) {
      const rib = makeBox(0.28, h + 0.1, p.d + 0.1, M.panelDark, 0.5);
      rib.position.set(sx, h / 2 + 0.12, 0);
      g.add(rib);
    }
    // door plate
    const door = makeBox(1.15, 2.05, 0.12, M.panelDark, 0.7);
    door.position.set(0.7, 1.15, p.d / 2 + 0.04);
    g.add(door);
    const stripe = makeBox(1.15, 0.2, 0.13, M.hazard, 1.0);
    stripe.position.set(0.7, 1.8, p.d / 2 + 0.05);
    g.add(stripe);
    // windows
    for (const wx of [-p.w * 0.27, p.w * 0.34]) {
      const win = makeBox(1.1, 0.75, 0.08, M.glass, 0);
      win.position.set(wx, 1.65, p.d / 2 + 0.018);
      g.add(win);
      const winFrame = makeBox(1.28, 0.93, 0.05, M.panelDark, 0.6);
      winFrame.position.set(wx, 1.65, p.d / 2 + 0.01);
      g.add(winFrame);
    }
    // utility tank / vent on roof
    const tank = makeCyl(0.42, 0.42, 1.4, 10, p.mat === M.panel ? M.panelRust : M.cream, { uvScale: 0.6 });
    tank.rotation.z = Math.PI / 2;
    tank.position.set(-p.w * 0.22, h + 0.78, 0);
    g.add(tank);
    // support legs / base
    const base = makeBox(p.w + 0.6, 0.22, p.d + 0.6, M.concreteDark, 0.3);
    base.position.y = 0.05;
    g.add(base);
    // broken porch awning
    const awning = makeBox(2.4, 0.09, 1.6, M.hullAccent, 0.5);
    awning.position.set(0.7, 2.25, p.d / 2 + 0.7);
    awning.rotation.x = 0.28;
    g.add(awning);
    s.group.add(g);
    s.collider(p.cx, p.cz, p.w + 0.3, p.d + 0.3, 0, h + 0.4, p.ry, 'pod');
    const glow = s.toWorld(p.cx, 0, p.cz);
    createGlowSprite(s, world, p.cx + Math.cos(p.ry) * 0.7 + Math.sin(p.ry) * (p.d / 2 + 0.25), 1.9, p.cz - Math.sin(p.ry) * 0.7 + Math.cos(p.ry) * (p.d / 2 + 0.25), 0xff9a3a, 1.7, 0.45, { pulse: 2.2 + idx, amount: 0.3 });
    // supplies outside the sealed pod
    const offX = Math.cos(p.ry) * (p.d / 2 + 1.6) + Math.sin(p.ry) * 1.4;
    const offZ = -Math.sin(p.ry) * (p.d / 2 + 1.6) + Math.cos(p.ry) * 1.4;
    createPickup(s, world, p.lootA, 1, p.cx + offX, 0.05, p.cz + offZ);
    createCrate(s, world, `crate_pod${idx}`, p.cx + offX * 0.75 + 1.4, 0.05, p.cz + offZ * 0.75 - 0.8, 1, { ry: p.ry + 0.4 });
  });
  // Remove duplicate crates created by pod loop? They are valid extra supply caches.

  // --- Wind turbine / water tower ------------------------------------------
  {
    const tx = -24.0;
    const tz = -9.5;
    // lattice mast
    for (const [ox, oz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      beamBetween(s, [tx + ox * 1.1, 0, tz + oz * 1.1], [tx + ox * 0.35, 12.5, tz + oz * 0.35], 0.17, M.panelDark);
    }
    for (let l = 1; l <= 4; l++) {
      const t = l / 4;
      const hw = 1.1 + (0.35 - 1.1) * t;
      const y = 12.5 * t;
      for (let i = 0; i < 4; i++) {
        const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const a = c[i];
        const b = c[(i + 1) % 4];
        beamBetween(s, [tx + a[0] * hw, y, tz + a[1] * hw], [tx + b[0] * hw, y, tz + b[1] * hw], 0.1, M.panelDark);
        if (l > 1) beamBetween(s, [tx + b[0] * hw, y, tz + b[1] * hw], [tx + a[0] * (hw + 0.19), y - 3.1, tz + a[1] * (hw + 0.19)], 0.07, M.panelDark);
      }
    }
    const nacelle = makeBox(1.15, 0.8, 1.5, M.cream, 0.6);
    nacelle.position.set(tx, 12.85, tz);
    s.group.add(nacelle);
    const rotor = new THREE.Group();
    rotor.position.set(tx, 12.85, tz - 0.95);
    const hub = makeCyl(0.28, 0.34, 0.55, 10, M.panelDark, { uvScale: 0.6 });
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    for (let i = 0; i < 3; i++) {
      const blade = makeBox(0.28, 5.6, 0.1, M.cream, 0.3);
      blade.position.y = 2.9;
      const arm = new THREE.Group();
      arm.rotation.z = (i / 3) * Math.PI * 2;
      arm.add(blade);
      rotor.add(arm);
    }
    s.group.add(rotor);
    world.rotors.push({ object: rotor, axis: 'z', speed: 0.42 });
    s.collider(tx, tz, 3.2, 3.2, 0, 6, 0, 'prop');
    createGlowSprite(s, world, tx, 13.1, tz, 0xff3b28, 2.2, 0.5, { pulse: 1.8, amount: 0.4 });
  }

  // Billboard: evacuation order
  s.box(0.22, 4.2, 0.22, M.panelRust, 10.5, 2.1, 15.5, { collide: true, tag: 'prop' });
  s.box(0.22, 4.2, 0.22, M.panelRust, 15.0, 2.1, 15.5, { collide: true, tag: 'prop' });
  s.sign(['EVACUATION ORDER 09'], 5.2, 1.9, 12.75, 3.6, 15.62, {
    color: '#ff7a4a',
    font: '700 46px Orbitron, sans-serif',
    sub: 'ALL CITIZENS REPORT TO LANDING PAD NORTH · SOL 31',
    px: 768,
    py: 256,
    bg: 'rgba(14,10,9,0.72)',
    border: 'rgba(255,122,74,0.55)',
  });
  s.box(5.4, 2.1, 0.1, M.panelDark, 12.75, 3.6, 15.52, { collide: false, uv: 0.4 });

  // Barricades, luggage, clutter
  for (const [bx, bz, bry] of [[1.8, 8.3, 0.05], [-2.5, 7.6, -0.3], [12.5, 2.4, 1.1], [-15.5, 4.6, 0.2]]) {
    s.box(2.8, 0.95, 0.42, M.concrete, bx, 0.48, bz, { ry: bry, collide: true, tag: 'prop', uv: 0.45 });
    s.box(2.84, 0.18, 0.46, M.hazard, bx, 0.8, bz, { ry: bry, collide: false, uv: 1.0 });
  }
  addDebris(s, world, -16.5, 0.08, -1.5, 14, 5);
  addDebris(s, world, 4.5, 0.08, 9.5, 12, 4);
  addDebris(s, world, 14, 0.05, -13, 16, 5);
  addBarrel(s, world, 1.4, 0, 2.2, {});
  addBarrel(s, world, 0.6, 0, 2.9, { mat: M.hullAccent });
  addBarrel(s, world, 15.8, 0, -3.5, {});

  // story props outside dome A: quarantine tent frames
  for (const px of [A.x + A.r + 2.4, A.x + A.r + 4.2]) {
    s.box(0.12, 2.4, 0.12, M.panelDark, px, 1.2, A.z + 2.0, { collide: true, tag: 'prop' });
    s.box(0.12, 2.4, 0.12, M.panelDark, px, 1.2, A.z + 4.6, { collide: true, tag: 'prop' });
  }
  const tentTarp = makeBox(1.9, 0.08, 2.8, M.tarp, 0.6);
  tentTarp.position.set(A.x + A.r + 3.3, 2.35, A.z + 3.3);
  tentTarp.rotation.z = -0.12;
  s.group.add(tentTarp);
  createCrate(s, world, 'crate_medtent', A.x + A.r + 3.3, 0.06, A.z + 3.4, 2, { ry: 0.2 });

  world.markers.cinder = s.toWorld(0, 6, 0);
  world.markers.cinderLog = s.toWorld(A.x + 2.4, 1.5, A.z - A.r + 2.0);
}
