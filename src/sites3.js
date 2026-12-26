import * as THREE from 'three';
import {
  Site,
  makeBox,
  makeCyl,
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
} from './worldkit.js';
import { makeConsoleTexture } from './textures.js';

// ---------------------------------------------------------------------------
// UES VIGILANT — WRECKED COLONY SHIP
// ---------------------------------------------------------------------------
export function buildWreck(world) {
  const M = world.M;
  const poi = world.poi('wreck');
  const s = new Site(world, poi, -0.5);
  const F = 0.38;
  const R = 4.35;
  const HALF_PI = Math.PI / 2;

  // Deck and boarding apron
  s.box(7.6, 0.28, 39.5, M.floor, 0, F - 0.14, -0.5, { collide: false, uv: 0.42 });
  s.addFloor(0, -0.5, 7.35, 39.2, F + 0.02);
  s.box(3.2, 0.1, 1.8, M.hull, -4.9, 0.16, 4.5, { collide: false, uv: 0.4 });
  // Hazard lane edge lines
  for (const lx of [-1.7, 1.7]) s.box(0.12, 0.03, 37.5, M.hazard, lx, F + 0.02, -0.5, { collide: false, uv: 1.2 });
  for (let i = 0; i < 12; i++) s.box(7.3, 0.025, 0.07, M.panelDark, 0, F + 0.025, -18.5 + i * 3.2, { collide: false });
  // Keel / underbelly resting in the sand
  const keel = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.94, R * 0.94, 38.5, 20, 1, true, Math.PI * 1.02, Math.PI * 0.96), M.hull);
  keel.material = M.hullShell;
  keel.rotation.x = Math.PI / 2;
  keel.position.set(0, F - 0.35, -0.5);
  keel.castShadow = true;
  s.group.add(keel);

  // --- Hull sections ---------------------------------------------------------
  const sectionDefs = [
    { z0: -20, z1: 0, theta: Math.PI, full: true },
    { z0: 0, z1: 9, theta: Math.PI * 0.7, full: false },
    { z0: 9, z1: 19, theta: Math.PI, full: true },
  ];
  for (const def of sectionDefs) {
    const len = def.z1 - def.z0;
    const zc = (def.z0 + def.z1) / 2;
    const geo = new THREE.CylinderGeometry(R, R, len, 30, 1, true, HALF_PI, def.theta);
    // scale side uvs to keep texture density
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len * 0.26, uv.getY(i) * R * 1.6 * 0.26);
    const shell = new THREE.Mesh(geo, M.hullShell);
    shell.rotation.x = Math.PI / 2;
    shell.position.set(0, F, zc);
    shell.castShadow = true;
    shell.receiveShadow = true;
    s.group.add(shell);
    // outer skin panels and orange bands
    for (const ringZ of def.full ? [def.z0 + 1.0, zc - len * 0.24, zc + len * 0.24] : [def.z0 + 0.1, def.z1 - 0.1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.035, 0.12, 6, 36), def.full ? M.hullAccent : M.panelDark);
      ring.position.set(0, F, ringZ);
      ring.castShadow = true;
      s.group.add(ring);
    }
  }
  // Livery sign on the +X flank
  s.sign(['UES VIGILANT'], 7.0, 1.25, R + 0.11, F + 2.65, -10.0, {
    ry: Math.PI / 2,
    color: '#ffd9c2',
    font: '900 64px Orbitron, sans-serif',
    px: 768,
    py: 160,
    sub: 'COLONIAL SURVEY VESSEL · CV-09',
  });
  // exposed structural ribs
  for (let z = -19; z <= 18; z += 2.35) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(R - 0.2, 0.105, 5, 22, Math.PI), M.panelDark);
    rib.position.set(0, F, z);
    rib.castShadow = true;
    s.group.add(rib);
  }
  // Longitudinal spine beams under the arch
  for (const sx of [-2.6, 0, 2.6]) {
    s.box(0.14, 0.18, 38.4, M.panelDark, sx, F + (sx === 0 ? 4.12 : 3.4), -0.5, { collide: false });
  }

  // --- Torn hull edges around the breach (z 0..9, -X side) -------------------
  const tearPieces = [
    [-4.2, F + 1.0, 0.15, 0.9, 2.6, 0.5, 0.25, 0.2, 0.45],
    [-4.3, F + 2.7, 0.35, 1.3, 2.2, 0.5, -0.1, 0.3, -0.35],
    [-3.8, F + 3.7, 0.7, 1.6, 1.2, 0.4, 0.3, 0.2, 0.7],
    [-4.1, F + 0.8, 8.8, 1.0, 2.2, 0.5, -0.25, -0.25, 0.55],
    [-3.9, F + 2.7, 8.55, 1.5, 1.9, 0.5, 0.25, -0.35, -0.5],
    [-3.4, F + 3.85, 8.1, 1.7, 1.0, 0.4, 0.35, -0.15, 0.5],
  ];
  for (const [x, y, z, w, h, d, rx, ry, rz] of tearPieces) {
    const p = makeBox(w, h, d, Math.random() > 0.5 ? M.hull : M.hullAccent, 0.5);
    p.position.set(x, y, z);
    p.rotation.set(rx, ry, rz);
    s.group.add(p);
  }
  // Deck breach lip
  for (const z of [0.2, 8.8]) s.box(0.35, 0.34, 1.2, M.panelRust, -3.65, F - 0.12, z, { rz: 0.18, collide: false });

  // --- Collision hull --------------------------------------------------------
  // right side (+X) full length, left side (-X) rear & front sections, bulkheads front/back
  s.collider(R, -0.5, 0.55, 39.2, F, F + 3.7, 0, 'hull');
  s.collider(-R, -10.0, 0.55, 20.0, F, F + 3.7, 0, 'hull');
  s.collider(-R, 14.0, 0.55, 10.0, F, F + 3.7, 0, 'hull');
  s.collider(0, -19.9, 8.6, 0.6, F - 0.5, F + 4.0, 0, 'hull');
  s.collider(0, 19.0, 8.6, 0.6, F - 0.5, F + 4.0, 0, 'hull');
  // Ramp outside breach: low entry (ground override)
  s.addFloor(-4.9, 4.5, 3.0, 1.75, 0.2);

  // --- Nose section ----------------------------------------------------------
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(2.5, R, 6.4, 28, 1, false), M.hull);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, F, 22.2);
  nose.castShadow = nose.receiveShadow = true;
  s.group.add(nose);
  const noseCap = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 12, 0, Math.PI * 2, 0, HALF_PI), M.hull);
  noseCap.rotation.x = Math.PI / 2;
  noseCap.position.set(0, F, 25.4);
  noseCap.scale.set(1, 0.62, 1);
  noseCap.castShadow = true;
  s.group.add(noseCap);
  const noseBand = new THREE.Mesh(new THREE.TorusGeometry(R + 0.05, 0.15, 6, 36), M.hullAccent);
  noseBand.position.set(0, F, 19.08);
  s.group.add(noseBand);
  for (const sx of [-1, 1]) {
    for (const sy of [1.8, 2.7]) {
      const win = makeBox(1.2, 0.55, 0.12, M.glass, 0);
      win.position.set(sx * 1.25, F + sy, 22.2 - (sy - 1.8) * 0.75);
      win.rotation.y = sx * 0.5;
      win.rotation.x = -0.35;
      s.group.add(win);
    }
  }
  // Forward sensor boom
  beamBetween(s, [0, F + 0.0, 26.2], [0, F + 0.0, 30.0], 0.14, M.panelDark);
  createGlowSprite(s, world, 0, F, 30.1, 0xff5a32, 1.8, 0.6, { pulse: 2.0, amount: 0.35 });

  // --- Tail engines ----------------------------------------------------------
  s.box(7.3, 5.2, 4.2, M.hull, 0, F + 1.6, -22.3, { collide: true, tag: 'hull', uv: 0.28 });
  s.box(8.5, 0.5, 3.3, M.hullAccent, 0, F + 4.0, -22.4, { collide: false, uv: 0.3 });
  s.box(6.2, 0.6, 3.6, M.panelDark, 0, F - 0.35, -22.4, { collide: false, uv: 0.3 });
  for (const ex of [-2.35, 0, 2.35]) {
    const nozzleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.12, 3.4, 18, 1, true), M.panelDark);
    nozzleBody.rotation.x = Math.PI / 2;
    nozzleBody.position.set(ex, F + 1.45, -26.1);
    nozzleBody.castShadow = true;
    s.group.add(nozzleBody);
    const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.68, 18), M.em(0xff7a2a, 4.5, 0x1a0a04));
    glowDisc.position.set(ex, F + 1.45, -27.82);
    glowDisc.rotation.y = Math.PI;
    s.group.add(glowDisc);
    const ringN = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.12, 6, 20), M.panelRust);
    ringN.position.set(ex, F + 1.45, -26.9);
    s.group.add(ringN);
    createGlowSprite(s, world, ex, F + 1.45, -28.1, 0xff7a30, 3.6, 0.42, { pulse: 4.2, amount: 0.3 });
  }
  // Dorsal vertical stabiliser fin
  const fin = makeBox(0.45, 5.0, 3.2, M.hull, 0.35);
  fin.position.set(0, F + 6.0, -20.0);
  fin.rotation.x = -0.25;
  s.group.add(fin);
  const finBand = makeBox(0.5, 0.7, 3.24, M.hullAccent, 0.4);
  finBand.position.set(0, F + 7.4, -19.7);
  finBand.rotation.x = -0.25;
  s.group.add(finBand);
  // Side engine pods
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 6.5, 14), M.hull);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx * 5.6, F + 1.2, -19.8);
    pod.castShadow = true;
    s.group.add(pod);
    const strut = makeBox(2.4, 0.5, 1.3, M.panelDark, 0.5);
    strut.position.set(sx * 4.2, F + 1.5, -19.8);
    s.group.add(strut);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, HALF_PI), M.hullAccent);
    cap.rotation.x = -Math.PI / 2;
    cap.position.set(sx * 5.6, F + 1.2, -23.05);
    s.group.add(cap);
    s.collider(sx * 5.6, -19.8, 2.6, 6.5, 0, 3.4, 0, 'prop');
  }

  // --- Broken wings ----------------------------------------------------------
  const wing = new THREE.Group();
  wing.position.set(8.7, 1.05, -10.4);
  wing.rotation.set(0.08, 0.24, 0.1);
  const wMain = makeBox(12.6, 0.38, 5.0, M.hull, 0.24);
  wing.add(wMain);
  const wFront = makeBox(10.0, 0.3, 2.4, M.hullAccent, 0.24);
  wFront.position.set(1.0, 0.22, -1.5);
  wing.add(wFront);
  const wTip = makeBox(1.2, 0.6, 5.2, M.hullAccent, 0.26);
  wTip.position.set(6.3, 0.2, 0);
  wing.add(wTip);
  for (let i = -2; i <= 2; i++) {
    const ribW = makeBox(0.3, 0.46, 5.04, M.panelDark, 0.3);
    ribW.position.set(i * 2.2, 0.08, 0);
    wing.add(ribW);
  }
  wing.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  s.group.add(wing);
  s.collider(8.7, -10.4, 12.6, 5.0, 0, 1.8, 0.24, 'prop');
  s.sign(['VIGILANT // CV-09'], 4.6, 0.85, 9.5, 1.55, -10.2, { color: '#ffd5b8', font: '900 56px Orbitron, sans-serif', px: 640, py: 128, rx: -Math.PI / 2, ry: 0.24 });
  // stub wing on -X side, half buried
  const wing2 = new THREE.Group();
  wing2.position.set(-8.2, 0.75, -14.8);
  wing2.rotation.set(0.1, -0.35, 0.3);
  const w2 = makeBox(7.6, 0.34, 4.2, M.hull, 0.24);
  wing2.add(w2);
  const w2Tip = makeBox(1.0, 0.55, 4.45, M.hullAccent, 0.3);
  w2Tip.position.set(-3.7, 0.2, 0);
  wing2.add(w2Tip);
  const w2Rib = makeBox(0.3, 0.42, 4.22, M.panelDark, 0.3);
  w2Rib.position.set(-1.5, 0.06, 0);
  wing2.add(w2Rib);
  wing2.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  s.group.add(wing2);
  s.collider(-8.2, -14.8, 7.6, 4.2, 0, 1.6, -0.35, 'prop');

  // --- Landing gear ----------------------------------------------------------
  for (const [sx, sz] of [[1, 13.5], [-1, 13.5], [1, -12.5], [-1, -12.5]]) {
    if (sx === 1) continue; // right side gear crushed under hull
    beamBetween(s, [sx * 4.0, F + 0.6, sz], [sx * 6.4, 0.35, sz + 0.8], 0.36, M.panelDark);
    s.box(2.0, 0.26, 2.2, M.concreteDark, sx * 6.4, 0.14, sz + 0.8, { collide: true, tag: 'prop', uv: 0.4 });
    beamBetween(s, [sx * 4.4, F + 2.3, sz], [sx * 6.3, 0.6, sz + 0.8], 0.16, M.panelRust);
  }

  // --- Interior fittings -----------------------------------------------------
  // Seats along the right wall
  for (let i = 0; i < 5; i++) {
    const sz = -13.4 + i * 2.1;
    const seat = makeBox(0.95, 0.22, 0.9, M.cloth, 1.0);
    seat.position.set(2.75, F + 0.62, sz);
    s.group.add(seat);
    const back = makeBox(0.22, 1.1, 0.9, M.cloth, 1.0);
    back.position.set(3.3, F + 1.15, sz);
    back.rotation.z = 0.13;
    s.group.add(back);
    const stem = makeBox(0.2, 0.55, 0.4, M.panelDark, 0.7);
    stem.position.set(2.9, F + 0.28, sz);
    s.group.add(stem);
  }
  s.collider(2.95, -9.2, 1.0, 10.6, F, F + 1.5, 0, 'prop');
  // Overhead lockers / cable trays
  for (const [oz, len] of [[-12, 9], [3, 5], [14, 7]]) {
    s.box(0.7, 0.45, len, M.panelDark, 3.35, F + 2.95, oz, { collide: false });
    s.box(0.1, 0.08, len - 0.6, M.panel, 2.98, F + 2.86, oz, { collide: false });
  }
  // Hanging cables
  for (const [cx, cz, len, tilt] of [[-2.6, -5.5, 2.8, 0.28], [-2.1, 3.8, 2.3, -0.22], [1.2, -15.5, 3.0, 0.3], [-1.0, 11.0, 2.6, 0.2]]) {
    const cable = makeCyl(0.035, 0.035, len, 6, M.rubber, { uvScale: 0.8 });
    cable.position.set(cx, F + 4.0 - len / 2, cz);
    cable.rotation.z = tilt;
    s.group.add(cable);
  }
  // Workstations along right wall toward the bow
  const wsZ = [5.2, 8.3, 11.4];
  wsZ.forEach((wz, i) => {
    const g = new THREE.Group();
    g.position.set(3.38, F, wz);
    g.rotation.y = -Math.PI / 2;
    const desk = makeBox(2.3, 0.88, 0.72, M.panelDark, 0.6);
    desk.position.y = 0.44;
    g.add(desk);
    const monitor = makeBox(1.55, 0.85, 0.1, M.panelDark, 0.6);
    monitor.position.set(0, 1.33, -0.18);
    g.add(monitor);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.68), new THREE.MeshBasicMaterial({ map: makeConsoleTexture(i === 1 ? 'offline' : 'wreck', 512, 320), toneMapped: false }));
    screen.position.set(0, 1.33, -0.12);
    g.add(screen);
    const keys = makeBox(1.2, 0.05, 0.3, M.panel, 0.9);
    keys.position.set(0, 0.91, 0.14);
    g.add(keys);
    s.group.add(g);
    s.collider(3.35, wz, 0.78, 2.3, F, F + 1.1, 0, 'prop');
  });
  // Cargo netting, container crates and lost luggage
  createCrate(s, world, 'crate_wreck1', 1.25, F, -7.7, 3, { ry: 0.2 });
  createCrate(s, world, 'crate_wreck2', -0.8, F, -16.0, 2, { ry: -0.35 });
  createCrate(s, world, 'crate_wreck3', -1.6, F, 1.2, 1, { ry: 0.3 });
  const locker = makeBox(0.8, 2.15, 1.5, M.panelRust, 0.55);
  locker.position.set(-3.2, F + 1.08, -17.8);
  s.group.add(locker);
  s.collider(-3.2, -17.8, 0.8, 1.5, F, F + 2.2, 0, 'prop');
  createPickup(s, world, 'ammo_rifle', 14, 2.2, F + 0.05, 0.8);
  createPickup(s, world, 'medkit', 1, -1.9, F + 0.05, 6.4);
  createPickup(s, world, 'o2cell', 1, -2.4, F + 0.05, -2.8);
  createPickup(s, world, 'scrap', 2, 1.4, F + 0.05, 10.2);
  createPickup(s, world, 'ammo_shell', 5, 2.2, F + 0.05, -10.5);
  createPickup(s, world, 'biomatter', 2, -2.7, F + 0.05, 13.2);
  // Debris on deck
  addDebris(s, world, -1.6, F + 0.02, -13.5, 7, 2.2, [M.panel, M.panelDark, M.hullAccent]);
  addDebris(s, world, 0.2, F + 0.02, 4.5, 5, 1.8, [M.panel, M.panelDark]);

  // Bow flight recorder / data core station
  addConsole(s, world, 'wreck', -1.05, F, 17.95, { w: 2.35, ry: Math.PI });
  s.box(1.15, 0.52, 0.85, M.panelDark, 1.3, F + 0.26, 16.95, { collide: true, tag: 'prop', uv: 0.6 });
  createCore(s, world, 'wreck', 1.3, F + 0.52, 16.95, { ry: 0.1 });
  s.box(1.05, 0.46, 0.8, M.panelDark, 2.85, F + 0.23, 16.35, { collide: true, tag: 'prop', uv: 0.7 });
  createDatapad(s, world, 'log_wreck', 2.8, F + 0.48, 16.35, { ry: -0.25 });
  createPickup(s, world, 'repairkit', 1, 0.1, F + 0.05, 14.2);
  world.markers.wreckCore = s.toWorld(1.3, F + 1.7, 16.95);
  world.markers.wreckLog = s.toWorld(2.8, F + 1.2, 16.35);

  // Interior lighting
  for (const [lx, lz, em] of [[-0.5, -14, M.emRed], [0, -6, M.panel], [0.4, 2, M.emGreen], [0, 10.5, M.emWhite], [-0.8, 15.5, M.emCyan]]) {
    s.box(0.22, 0.07, 2.4, em, lx, F + 3.55, lz, { collide: false });
  }
  addPointLight(s, world, 0.2, F + 2.6, -14.5, 0xff8a3a, 26, 18, { flicker: true, speed: 6.2, depth: 0.42 });
  addPointLight(s, world, 0.2, F + 2.5, 15.2, 0x5ee8ff, 18, 11, { pulse: 1.6, depth: 0.12 });
  createGlowSprite(s, world, 1.3, F + 1.3, 16.95, 0x77ffae, 2.0, 0.45, { pulse: 2.8, amount: 0.25 });
  createGlowSprite(s, world, 0, F + 2.8, -8.0, 0xff8a3a, 5.5, 0.14, { pulse: 4.0, amount: 0.2 });
  // A few emergency floor strips
  for (let i = 0; i < 9; i++) {
    const strip = makeBox(0.06, 0.03, 0.55, i % 3 === 0 ? M.emAmber : M.emGreen, 0);
    strip.position.set(3.55, F + 0.09, -17 + i * 4.0);
    s.group.add(strip);
  }

  // --- Exterior wreckage -----------------------------------------------------
  // Broken escape pod
  const pod = new THREE.Group();
  pod.position.set(-8.4, 1.45, 7.8);
  pod.rotation.set(0.25, 0.8, -0.5);
  const podBody = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 3.0, 16), M.cream);
  podBody.rotation.x = Math.PI / 2;
  podBody.castShadow = true;
  pod.add(podBody);
  const podNose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 10, 0, Math.PI * 2, 0, HALF_PI), M.cream);
  podNose.rotation.x = Math.PI / 2;
  podNose.position.z = 1.5;
  pod.add(podNose);
  const podBand = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.1, 6, 18), M.hullAccent);
  pod.add(podBand);
  s.group.add(pod);
  s.collider(-8.4, 7.8, 3.4, 3.4, 0, 2.6, 0, 'prop');
  // Cargo containers spilled outside
  for (const [bx, bz, ry, mat] of [[7.8, 7.2, 0.3, M.hullAccent], [-11.8, 1.2, -0.4, M.cream]]) {
    const c = new THREE.Group();
    c.position.set(bx, 0, bz);
    c.rotation.y = ry;
    const cb = makeBox(4.4, 2.3, 2.3, mat, 0.35);
    cb.position.y = 1.2;
    c.add(cb);
    const cbStripe = makeBox(4.45, 0.34, 2.34, M.hazard, 1.0);
    cbStripe.position.y = 1.75;
    c.add(cbStripe);
    s.group.add(c);
    s.collider(bx, bz, 4.4, 2.3, 0, 2.4, ry, 'prop');
  }
  // Scattered hull plates and struts
  for (const [dx, dz, w, ry] of [[5.8, -2.5, 4.2, 0.8], [-6.4, -4.2, 3.4, -0.4], [10.5, 2.0, 3.0, 1.1], [-3.2, 12.2, 2.6, 0.2], [6.2, 13.6, 3.3, -0.7]]) {
    const plate = makeBox(w, 0.16, 1.8 + Math.abs(ry), Math.random() > 0.5 ? M.hull : M.hullAccent, 0.4);
    plate.position.set(dx, 0.22 + (Math.abs(ry) > 0.7 ? 0.25 : 0), dz);
    plate.rotation.set(0.15, ry, 0.2);
    s.group.add(plate);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.28 + 0.4;
    const d = 9 + (i % 3) * 2.4;
    addBarrel(s, world, Math.cos(a) * d, 0.02, Math.sin(a) * d + 1, { toxic: i === 2, tilt: i % 2 ? 0.12 : 0 });
  }
  addDebris(s, world, -6.5, 0.04, -10, 14, 5.5, [M.hull, M.hullAccent, M.rockDark, M.panelDark]);
  addDebris(s, world, 9.5, 0.04, 2.8, 12, 5.0, [M.hull, M.panelRust, M.rockDark]);
  addDebris(s, world, -11, 0.04, 10.5, 10, 4.6, [M.hull, M.hullAccent, M.panelDark]);

  // Smoldering crater scar under breach
  const scar = new THREE.Mesh(new THREE.CircleGeometry(5.2, 28), new THREE.MeshStandardMaterial({ color: 0x1a0d09, roughness: 1, metalness: 0 }));
  scar.rotation.x = -Math.PI / 2;
  scar.position.set(-5.4, 0.08, 4.6);
  scar.receiveShadow = true;
  s.group.add(scar);
  createGlowSprite(s, world, -6.5, 2.0, 4.8, 0xff7830, 4.2, 0.2, { pulse: 3.6, amount: 0.3 });
  createGlowSprite(s, world, -6.5, 1.6, 4.8, 0xffb04a, 1.8, 0.35, { pulse: 5.2, amount: 0.35 });

  world.markers.wreck = s.toWorld(0, 8.5, 8);
  world.safeZones.push({ x: s.toWorld(0, 0, 15.8).x, z: s.toWorld(0, 0, 15.8).z, r: 3.3, name: 'VIGILANT FLIGHT DECK', type: 'lab' });
}
