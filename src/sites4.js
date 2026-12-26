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
  wallX,
  wallZ,
  buildLatticeTower,
} from './worldkit.js';
import { makeConsoleTexture, makeTextTexture } from './textures.js';

// ---------------------------------------------------------------------------
// COBALT-9 EXCLUSION ZONE
// ---------------------------------------------------------------------------
export function buildCobalt(world) {
  const M = world.M;
  const poi = world.poi('cobalt');
  const s = new Site(world, poi, 0);
  const F = 0.15;
  const M2 = world.M;

  // Broken slabs
  s.box(28, 0.12, 24, M.floorConcrete, -1, 0.02, 0, { collide: false, uv: 0.25 });
  s.box(12, 0.13, 15, M.concreteDark, 11, 0.03, -1, { collide: false, uv: 0.25 });
  s.box(9, 0.12, 7, M.floorConcrete, 4.5, 0.05, 10.5, { collide: false, uv: 0.3 });

  // Acid pools (pulsing emissive surfaces)
  const poolDefs = [
    { x: -4.2, z: 4.6, r: 7.6, col: 0x7dff4a },
    { x: 9.2, z: 3.2, r: 4.1, col: 0x9cff55 },
    { x: -14.5, z: -8.2, r: 2.7, col: 0x66e84a },
  ];
  for (const pd of poolDefs) {
    const outer = new THREE.Mesh(new THREE.CircleGeometry(pd.r, 36), M.pool.clone());
    outer.material.color.set(pd.col);
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(pd.x, 0.15, pd.z);
    s.group.add(outer);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xd0ff8a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const inner = new THREE.Mesh(new THREE.CircleGeometry(pd.r * 0.55, 28), innerMat);
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(pd.x - pd.r * 0.12, 0.18, pd.z + pd.r * 0.08);
    s.group.add(inner);
    // bubbling rim stones / toxic crust
    const ringGeo = new THREE.RingGeometry(pd.r * 0.97, pd.r * 1.12, 36);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: 0x5d6a2a, roughness: 0.8, metalness: 0.1, emissive: 0x2c4a12, emissiveIntensity: 0.8 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pd.x, 0.13, pd.z);
    s.group.add(ring);
    // bubbles
    for (let i = 0; i < 7; i++) {
      const a = world.rng() * Math.PI * 2;
      const d = Math.sqrt(world.rng()) * pd.r * 0.7;
      const bub = new THREE.Mesh(new THREE.SphereGeometry(0.12 + world.rng() * 0.18, 8, 6), M.emGreen);
      bub.position.set(pd.x + Math.cos(a) * d, 0.24, pd.z + Math.sin(a) * d);
      bub.scale.y = 0.5;
      s.group.add(bub);
      world.pulsers.push({ sprite: bub, base: bub.scale.x, baseOpacity: 1, speed: 1.6 + world.rng() * 2.4, phase: world.rng() * 6.28, amount: 0.3, isScale: true });
    }
    createGlowSprite(s, world, pd.x, 0.9, pd.z, 0x84ff4e, pd.r * 2.2, 0.25, { pulse: 1.8 + world.rng(), amount: 0.22, phase: world.rng() * 6.28 });
    createGlowSprite(s, world, pd.x, 0.6, pd.z, 0xbcff6a, pd.r * 1.1, 0.3, { pulse: 2.6 + world.rng(), amount: 0.25, phase: world.rng() * 6.28 });
  }

  // --- Cooling towers --------------------------------------------------------
  function tower(cx, cz, height, broken = false) {
    const pts = [];
    const steps = broken ? 12 : 18;
    const maxT = broken ? 0.68 : 1;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * maxT;
      const r = 3.25 * Math.sqrt(1 + 0.34 * Math.pow((t - 0.68) / 0.29, 2));
      pts.push(new THREE.Vector2(r, t * height));
    }
    const geo = new THREE.LatheGeometry(pts, 28);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 5);
    const mat = M.concrete.clone();
    mat.side = THREE.DoubleSide;
    mat.color.set(broken ? 0xa99a8e : 0xcbbfb2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(cx, 0.1, cz);
    m.castShadow = m.receiveShadow = true;
    s.group.add(m);
    // base collar
    const collar = makeCyl(4.15, 4.4, 1.3, 28, M.concreteDark, { openEnded: true, uvScale: 0.3 });
    collar.position.set(cx, 0.65, cz);
    s.group.add(collar);
    // hazard band
    const band = makeCyl(4.1, 4.2, 0.55, 28, M.hazard, { openEnded: true, uvScale: 1.0 });
    band.position.set(cx, 1.25, cz);
    s.group.add(band);
    if (!broken) {
      const rimR = 3.25 * Math.sqrt(1 + 0.34 * Math.pow((1 - 0.68) / 0.29, 2));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR + 0.03, 0.18, 8, 32), M.concreteDark);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(cx, height + 0.1, cz);
      s.group.add(rim);
      const innerDark = new THREE.Mesh(new THREE.CircleGeometry(rimR - 0.1, 28), new THREE.MeshBasicMaterial({ color: 0x050806 }));
      innerDark.rotation.x = -Math.PI / 2;
      innerDark.position.set(cx, height - 0.5, cz);
      s.group.add(innerDark);
      createGlowSprite(s, world, cx, height + 0.9, cz, 0x9dff66, 7.5, 0.16, { pulse: 1.4, amount: 0.3 });
    } else {
      // jagged broken top shards
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.2;
        const rr = 3.25 * Math.sqrt(1 + 0.34 * Math.pow((maxT - 0.68) / 0.29, 2));
        const shard = makeBox(0.8 + (i % 3) * 0.3, 1.0 + (i % 2) * 1.4, 0.45, M.concreteDark, 0.4);
        shard.position.set(cx + Math.sin(a) * rr, 0.1 + maxT * height + 0.5, cz + Math.cos(a) * rr);
        shard.rotation.set((world.rng() - 0.5) * 0.5, a, (world.rng() - 0.5) * 0.6);
        s.group.add(shard);
      }
    }
    s.collider(cx, cz, 8.0, 8.0, 0, 6, 0, 'prop');
  }
  tower(-12.2, -10.8, 17.5, false);
  tower(9.8, -11.6, 13.5, true);

  // --- Containment bunker ----------------------------------------------------
  {
    const cx = 3.4;
    const cz = 14.4;
    const hw = 5.6;
    const hd = 2.5;
    const H = 3.7;
    const y0 = 0.1;
    s.box(hw * 2 + 0.6, 0.34, hd * 2 + 0.6, M.concreteDark, cx, 0.04, cz, { collide: false, uv: 0.3 });
    s.box(hw * 2, 0.14, hd * 2, M.floorConcrete, cx, 0.1, cz, { collide: false, uv: 0.42 });
    s.addFloor(cx, cz, hw * 2 - 0.2, hd * 2 - 0.2, 0.2);
    // north wall (faces approaching player at -Z) with a door
    wallX(s, world, cx - hw, cx + hw, cz - hd, y0, H, 0.4, M.concrete, [{ c: cx, w: 2.5, bottom: 0, top: 2.7 }]);
    wallX(s, world, cx - hw, cx + hw, cz + hd, y0, H, 0.4, M.concrete, [{ c: cx - 2.8, w: 1.7, bottom: 1.55, top: 2.6, glass: true }], { glass: M.glass });
    wallZ(s, world, cz - hd, cz + hd, cx - hw, y0, H, 0.4, M.concrete, []);
    wallZ(s, world, cz - hd, cz + hd, cx + hw, y0, H, 0.4, M.concrete, []);
    s.box(hw * 2 + 0.8, 0.42, hd * 2 + 0.8, M.concreteDark, cx, y0 + H + 0.21, cz, { collide: false, uv: 0.28 });
    for (const ox of [-1.65, 1.65]) {
      s.box(0.32, 2.75, 0.5, M.hazard, cx + ox, y0 + 1.38, cz - hd, { collide: false, uv: 1.0 });
    }
    s.sign(['COBALT-9 // CONTAINMENT'], 6.8, 0.95, cx, y0 + H - 0.02, cz - hd - 0.24, {
      ry: Math.PI,
      color: '#d8ff4a',
      font: '700 50px Orbitron, sans-serif',
      px: 768,
      py: 160,
      sub: 'RADIOACTIVE MATERIALS · AUTHORIZED PERSONNEL ONLY',
      bg: 'rgba(12,14,7,0.82)',
      border: 'rgba(216,255,74,0.5)',
    });
    // warning beacon
    s.box(0.3, 0.25, 0.3, M.emAmber, cx + hw - 0.6, y0 + H + 0.55, cz - hd + 0.4, { collide: false });
    createGlowSprite(s, world, cx + hw - 0.6, y0 + H + 0.6, cz - hd + 0.4, 0xffb237, 2.3, 0.6, { pulse: 2.8, amount: 0.4 });
    // containment tank inside
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x2b5a3a, roughness: 0.18, metalness: 0.5, transparent: true, opacity: 0.62, emissive: 0x1e7a35, emissiveIntensity: 0.85 });
    const tank = makeCyl(1.05, 1.1, 2.5, 18, tankMat, { uvScale: 0.3 });
    tank.position.set(cx + 2.4, 0.2 + 1.38, cz + 0.2);
    s.group.add(tank);
    const innerGlow = makeCyl(0.55, 0.62, 2.1, 12, M.emGreen, { uvScale: 0 });
    innerGlow.position.set(cx + 2.4, 0.2 + 1.38, cz + 0.2);
    s.group.add(innerGlow);
    for (const ry of [0.24, 1.3, 2.48]) {
      const ring = makeCyl(1.14, 1.14, 0.16, 18, M.panelDark, { uvScale: 0.6 });
      ring.position.set(cx + 2.4, ry, cz + 0.2);
      s.group.add(ring);
    }
    s.box(2.7, 0.3, 2.7, M.concreteDark, cx + 2.4, 0.25, cz + 0.2, { collide: false, uv: 0.4 });
    s.collider(cx + 2.4, cz + 0.2, 2.35, 2.35, 0.2, 2.8, 0, 'prop');
    // pipework
    for (const [px, pz, len, rz] of [[cx + 1.1, cz + 0.2, 2.2, Math.PI / 2], [cx + 2.4, cz - 0.8, 2.6, Math.PI / 2], [cx - 1.0, cz + 1.7, 4.4, 0]]) {
      const pipe = makeCyl(0.15, 0.15, len, 10, M.hazard, { uvScale: 0.8 });
      pipe.position.set(px, 2.95, pz);
      pipe.rotation.z = rz;
      pipe.rotation.y = rz === 0 ? Math.PI / 2 : 0;
      s.group.add(pipe);
    }
    // console & log
    addConsole(s, world, 'hazard', cx - 3.65, 0.2, cz + 1.55, { w: 2.25, ry: Math.PI });
    s.box(1.1, 0.55, 0.9, M.panelDark, cx - 1.6, 0.2 + 0.28, cz + 1.2, { collide: true, tag: 'prop', uv: 0.6 });
    createDatapad(s, world, 'log_cobalt', cx - 1.6, 0.2 + 0.59, cz + 1.2, { ry: 0.2 });
    createCrate(s, world, 'crate_cobalt_inside', cx + 4.35, 0.2, cz - 1.5, 3, { ry: -0.2 });
    createPickup(s, world, 'radflush', 1, cx + 0.8, 0.2 + 0.05, cz + 1.7);
    createPickup(s, world, 'ammo_rifle', 12, cx - 4.3, 0.2 + 0.05, cz - 1.2);
    // interior lighting
    s.box(2.0, 0.08, 0.24, M.emGreen, cx, 0.2 + H - 0.35, cz - 0.3, { collide: false });
    createGlowSprite(s, world, cx + 1.6, 0.2 + 2.5, cz + 0.1, 0x8bff4e, 5.0, 0.3, { pulse: 1.7, amount: 0.24 });
    addPointLight(s, world, cx + 0.8, 0.2 + 2.7, cz - 0.4, 0x9dff58, 24, 13, { pulse: 1.5, depth: 0.2 });
    world.markers.cobaltLog = s.toWorld(cx - 1.6, 1.1, cz + 1.2);
    world.markers.cobalt = s.toWorld(cx, 5.5, cz);
  }

  // --- Exterior props --------------------------------------------------------
  // Outer exclusion warning gate at north side
  for (const ox of [-3.4, 3.4]) {
    s.box(0.34, 4.7, 0.34, M.panelDark, ox, 2.35, -18.2, { collide: true, tag: 'prop' });
    s.box(0.42, 1.3, 0.42, M.hazard, ox, 0.68, -18.2, { collide: false, uv: 1.0 });
  }
  s.sign(['COBALT-9'], 6.6, 2.2, 0, 3.65, -18.42, {
    ry: Math.PI,
    color: '#e3ff4c',
    font: '900 82px Orbitron, sans-serif',
    px: 768,
    py: 256,
    sub: 'EXCLUSION ZONE · RADIATION HAZARD · NO ENTRY',
    bg: 'rgba(10,12,6,0.82)',
    border: 'rgba(227,255,76,0.6)',
  });
  s.box(6.8, 2.3, 0.14, M.panelDark, 0, 3.65, -18.34, { collide: false, uv: 0.4 });
  // blinking hazard beacons on gate posts
  for (const ox of [-3.4, 3.4]) {
    s.box(0.2, 0.2, 0.2, M.emAmber, ox, 4.86, -18.2, { collide: false });
    createGlowSprite(s, world, ox, 4.88, -18.2, 0xffb238, 2.2, 0.65, { pulse: 3.2, amount: 0.45 });
  }
  // Toxic barrels around the pools
  for (const [bx, bz, toxic] of [[-12.6, 6.2, true], [-12.0, 7.2, true], [-11.2, 5.9, true], [13.6, 4.6, true], [14.3, 3.7, true], [13.2, 2.9, false], [-1.6, -3.6, true], [0.6, 11.4, false], [16.2, -6.4, true], [-17.0, 0.2, false], [-17.9, 1.1, true]]) {
    addBarrel(s, world, bx, 0.05, bz, { toxic, glow: toxic });
  }
  s.collider(-12.0, 6.4, 2.2, 2.4, 0, 1.2, 0, 'prop');
  s.collider(13.8, 3.7, 1.9, 2.0, 0, 1.2, 0, 'prop');
  // Vent stacks
  for (const [vx, vz] of [[14.5, 8.2], [-18.2, -5.2]]) {
    const stack = makeCyl(0.55, 0.8, 5.4, 12, M.panelRust, { uvScale: 0.4 });
    stack.position.set(vx, 2.8, vz);
    s.group.add(stack);
    const cap = makeCyl(0.78, 0.55, 0.45, 12, M.panelDark, { uvScale: 0.5 });
    cap.position.set(vx, 5.6, vz);
    s.group.add(cap);
    s.collider(vx, vz, 1.5, 1.5, 0, 5, 0, 'prop');
    createGlowSprite(s, world, vx, 6.1, vz, 0x8dff58, 3.4, 0.45, { pulse: 1.9, amount: 0.32 });
  }
  // Abandoned hazmat truck
  const truck = new THREE.Group();
  truck.position.set(15.3, 0, -11.8);
  truck.rotation.y = 0.7;
  const tb = makeBox(2.6, 1.5, 5.2, M.cream, 0.4);
  tb.position.y = 1.45;
  truck.add(tb);
  const tcab = makeBox(2.4, 1.45, 1.6, M.panelDark, 0.5);
  tcab.position.set(0, 1.36, 3.3);
  truck.add(tcab);
  const tband = makeBox(2.65, 0.6, 5.25, M.hazard, 0.9);
  tband.position.y = 1.75;
  truck.add(tband);
  for (const wz of [-1.8, 1.0, 3.3]) {
    for (const wx of [-1.3, 1.3]) {
      const wh = makeCyl(0.62, 0.62, 0.4, 14, M.rubber, { uvScale: 0.7 });
      wh.rotation.z = Math.PI / 2;
      wh.position.set(wx, 0.62, wz);
      truck.add(wh);
    }
  }
  truck.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  s.group.add(truck);
  s.collider(15.3, -11.8, 3.2, 7.6, 0, 2.7, 0.7, 'prop');
  createCrate(s, world, 'crate_cobalt_yard', -14.5, 0.06, -1.8, 2, { ry: 0.35 });
  createPickup(s, world, 'ammo_pistol', 10, -14.4, 0.2, -3.4);
  createPickup(s, world, 'o2cell', 1, 1.6, 0.2, -8.8);
  createPickup(s, world, 'chemicals', 2, 2.4, 0.2, -8.4);
  addDebris(s, world, -8.4, 0.03, -3.2, 10, 4.5, [M.concrete, M.panelRust, M.rockDark]);
  addDebris(s, world, 10.6, 0.03, 10.4, 8, 3.6, [M.panelDark, M.hazard, M.concrete]);
  addBarrel(s, world, 16.9, 0.05, -2.8, {});
  addBarrel(s, world, 17.6, 0.05, -3.6, { toxic: true, glow: true });

  // Radiation zones
  const p1 = s.toWorld(-4.2, 0, 4.6);
  const p2 = s.toWorld(9.2, 0, 3.2);
  world.radZones.push({ x: poi.x, z: poi.z, r: 31, strength: 0.85, name: 'COBALT-9 EXCLUSION ZONE' });
  world.radZones.push({ x: p1.x, z: p1.z, r: 13.5, strength: 3.4, name: 'CONTAMINATED COOLANT POOL' });
  world.radZones.push({ x: p2.x, z: p2.z, r: 8.5, strength: 2.6, name: 'CONTAMINATED COOLANT POOL' });
  // strong green light over the main pool
  addPointLight(s, world, -4.2, 2.3, 4.6, 0x8dff55, 36, 24, { pulse: 1.7, depth: 0.22 });
  world.markers.cobaltEntry = s.toWorld(0, 5.5, -17);
}

// ---------------------------------------------------------------------------
// ECHO-7 RELAY & BASALT CAVE
// ---------------------------------------------------------------------------
export function buildEcho(world) {
  const M = world.M;
  const poi = world.poi('echo');
  const s = new Site(world, poi, 0.12);
  const F = 0.16;

  // Relay tower
  buildLatticeTower(s, world, 8.8, 3.8, 20, 2.35, { dishMat: M.panel });

  // Relay bunker
  {
    const cx = -8.2;
    const cz = 4.2;
    const hw = 3.2;
    const hd = 2.5;
    const H = 3.05;
    const y0 = 0.12;
    s.box(hw * 2 + 0.4, 0.3, hd * 2 + 0.4, M.concreteDark, cx, 0.07, cz, { collide: false, uv: 0.3 });
    s.box(hw * 2, 0.14, hd * 2, M.floorConcrete, cx, 0.1, cz, { collide: false, uv: 0.45 });
    s.addFloor(cx, cz, hw * 2 - 0.2, hd * 2 - 0.2, 0.2);
    wallX(s, world, cx - hw, cx + hw, cz - hd, y0, H, 0.3, M.panel, []);
    wallX(s, world, cx - hw, cx + hw, cz + hd, y0, H, 0.3, M.panelRust, [{ c: cx, w: 2.25, bottom: 0, top: 2.5 }]);
    wallZ(s, world, cz - hd, cz + hd, cx - hw, y0, H, 0.3, M.panelRust, [{ c: cz, w: 1.7, bottom: 1.25, top: 2.45, glass: true }], { glass: M.glass });
    wallZ(s, world, cz - hd, cz + hd, cx + hw, y0, H, 0.3, M.panelRust, [{ c: cz + 0.3, w: 1.7, bottom: 1.25, top: 2.45, glass: true }], { glass: M.glass });
    s.box(hw * 2 + 0.5, 0.26, hd * 2 + 0.5, M.panelDark, cx, y0 + H + 0.13, cz, { collide: false, uv: 0.3 });
    for (const ox of [-1.5, 1.5]) s.box(0.24, 2.56, 0.42, M.hazard, cx + ox, y0 + 1.28, cz + hd, { collide: false, uv: 1.0 });
    s.sign(['RELAY ECHO-7'], 3.8, 0.78, cx, y0 + H + 0.72, cz + hd + 0.05, { color: '#ffb35c', font: '700 50px Orbitron, sans-serif', px: 640, py: 128, sub: 'LONG-RANGE TELEMETRY · KEEP CLEAR' });
    s.box(0.15, 3.6, 0.15, M.panelDark, -10.2, 1.8, cz + hd + 0.15, { collide: false });
    createGlowSprite(s, world, -10.2, 3.8, cz + hd + 0.15, 0xffa13c, 2.2, 0.5, { pulse: 2.2, amount: 0.35 });
    // interior
    addConsole(s, world, 'hazard', cx, 0.2, cz - 1.55, { w: 2.0 });
    createCrate(s, world, 'crate_echo', cx + 2.35, 0.2, cz + 1.25, 2, { ry: -0.2 });
    addChair(s, world, cx, 0.2, cz - 0.7, Math.PI);
    s.box(1.8, 0.07, 0.2, M.emAmber, cx, 0.2 + H - 0.22, cz + 0.7, { collide: false });
    createGlowSprite(s, world, cx, 0.2 + H - 0.35, cz + 0.7, 0xffa64a, 2.4, 0.46, { pulse: 2.5, amount: 0.25 });
    createPickup(s, world, 'electronics', 2, cx - 2.4, 0.2 + 0.05, cz - 1.5);
    createPickup(s, world, 'chemicals', 1, cx + 1.2, 0.2 + 0.05, cz + 1.6);
  }

  // --- Basalt cave (tunnel embedded in a boulder mound) ----------------------
  const CX = 0;
  const zEnter = -6.8;
  const zBack = -21.2;
  const caveLen = zEnter - zBack; // positive
  // floor & floor override
  s.box(4.4, 0.16, caveLen + 0.6, M.floorConcrete, CX, 0.08, (zEnter + zBack) / 2, { collide: false, uv: 0.36 });
  s.addFloor(CX, (zEnter + zBack) / 2, 4.2, caveLen + 0.8, 0.17);
  // tunnel walls built from irregular rock blocks
  const segCount = 8;
  for (let i = 0; i < segCount; i++) {
    const z = zEnter - 6 + 0.5 - i * ((caveLen - 0.5) / (segCount - 1));
    const segLen = caveLen / segCount + 0.26;
    for (const side of [-1, 1]) {
      const w = 1.25 + world.rng() * 0.25;
      const h = 3.1 + world.rng() * 0.5;
      const block = makeBox(w, h, segLen, side > 0 ? M.rockDark : M.rock, 0.35);
      block.position.set(CX + side * (2.3 + w * 0.25), 1.42, z);
      block.rotation.z = side * (world.rng() - 0.5) * 0.08;
      block.rotation.y = (world.rng() - 0.5) * 0.12;
      s.group.add(block);
    }
    const roof = makeBox(5.8, 1.1, segLen, M.rockDark, 0.3);
    roof.position.set(CX, 3.32 + (world.rng() - 0.5) * 0.25, z);
    roof.rotation.z = (world.rng() - 0.5) * 0.1;
    s.group.add(roof);
    // collapse small roof blocks decorative
    if (i % 3 === 0) {
      const topRock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M.rockDark);
      topRock.position.set(CX + (world.rng() - 0.5) * 1.5, 4.4, z);
      topRock.scale.set(2.2 + world.rng(), 1.5 + world.rng() * 0.6, 1.9);
      topRock.rotation.set(world.rng() * 2, world.rng() * 2, world.rng() * 2);
      topRock.castShadow = true;
      s.group.add(topRock);
    }
  }
  // cave colliders: side walls and back wall
  s.collider(CX - 2.95, (zEnter + zBack) / 2, 1.3, caveLen + 1.2, 0, 4.2, 0, 'cave');
  s.collider(CX + 2.95, (zEnter + zBack) / 2, 1.3, caveLen + 1.2, 0, 4.2, 0, 'cave');
  s.collider(CX, zBack - 0.45, 5.4, 1.2, 0, 4.2, 0, 'cave');
  // entrance boulders / arch
  for (const [ox, oy, oz, sc] of [[-3.5, 1.8, zEnter + 0.5, 2.7], [3.5, 2.0, zEnter + 0.5, 2.9], [0, 5.1, zEnter + 0.1, 3.3], [-3.2, 4.3, zEnter - 0.4, 2.2], [3.3, 4.4, zEnter - 0.4, 2.3], [-4.4, 3.0, zEnter - 3.5, 3.2], [4.5, 3.2, zEnter - 3.6, 3.4]]) {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M.rockDark);
    rock.position.set(CX + ox, oy, oz);
    rock.scale.set(sc, sc * 0.86, sc);
    rock.rotation.set(ox, oy, oz);
    rock.castShadow = rock.receiveShadow = true;
    s.group.add(rock);
  }
  s.collider(CX - 3.8, zEnter + 0.2, 2.6, 2.6, 0, 4.5, 0, 'rock');
  s.collider(CX + 3.8, zEnter + 0.2, 2.6, 2.6, 0, 4.5, 0, 'rock');
  // big mound boulders covering roof and sides
  const moundDefs = [
    [-5.4, 3.2, -11.5, 4.1], [5.2, 3.6, -11.0, 4.4], [-5.8, 3.8, -17.0, 4.6], [5.6, 4.0, -17.5, 4.8],
    [-3.2, 6.8, -12.5, 4.2], [3.3, 6.9, -13.2, 4.4], [0, 8.0, -16.5, 4.8], [-4.6, 6.2, -20.0, 4.9],
    [4.8, 6.0, -20.5, 5.0], [0, 6.4, -23.8, 5.6], [-7.0, 2.2, -22.5, 4.2], [7.2, 2.5, -22.2, 4.4],
  ];
  for (const [mx, my, mz, sc] of moundDefs) {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M.rockDark);
    rock.position.set(mx, my, mz);
    rock.scale.set(sc, sc * 0.82, sc);
    rock.rotation.set(mx * 0.3, my, mz * 0.2);
    rock.castShadow = rock.receiveShadow = true;
    s.group.add(rock);
  }
  s.collider(CX - 6.8, -13.5, 3.2, 13.0, 0, 8, 0, 'rock');
  s.collider(CX + 6.8, -13.5, 3.2, 13.0, 0, 8, 0, 'rock');
  // Cave decoration: crystals, hive growth, stalagmites
  for (const [cx, cy, cz, sc, ry] of [[-1.7, 0.45, -10.2, 0.6, 0.4], [-1.5, 0.35, -13.4, 0.45, 1.4], [1.72, 0.5, -15.2, 0.7, 2.2], [1.5, 0.32, -11.4, 0.42, 0.8], [-1.3, 1.9, -19.2, 0.45, 1.7], [1.3, 0.4, -18.6, 0.55, 2.8]]) {
    const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.5, 6), M.crystal);
    crystal.position.set(cx, cy + 0.45, cz);
    crystal.scale.setScalar(sc * 1.5);
    crystal.rotation.set((world.rng() - 0.5) * 0.6, ry, cx < 0 ? 0.45 : -0.45);
    s.group.add(crystal);
    createGlowSprite(s, world, cx, cy + 0.55, cz, 0x43d9ff, 1.6 * sc + 0.6, 0.42, { pulse: 2.1 + world.rng(), amount: 0.28 });
  }
  // fungal growths on wall
  for (const [gx, gy, gz, sc] of [[1.85, 1.2, -12.6, 0.5], [-1.85, 1.5, -16.3, 0.65], [1.6, 2.1, -19.4, 0.45]]) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), M.egg);
    egg.position.set(gx, gy, gz);
    egg.scale.set(sc * 0.7, sc, sc * 0.7);
    s.group.add(egg);
    createGlowSprite(s, world, gx, gy, gz, 0x9dff5a, 1.6, 0.3, { pulse: 2.4, amount: 0.3 });
  }
  // crystals inside floor cluster (visual, non-colliding small)
  addDebris(s, world, 0.2, 0.18, -12.8, 7, 1.7, [M.rockDark, M.rock, M.rockDark]);
  // far-end supplies & log
  createDatapad(s, world, 'log_echo', 0.55, 1.02, -19.85, { ry: 0.1 });
  s.box(1.05, 0.8, 0.75, M.panelRust, 0.55, 0.56, -19.9, { collide: true, tag: 'prop', uv: 0.7 });
  createPickup(s, world, 'biomatter', 2, -1.35, 0.2, -18.7);
  createPickup(s, world, 'electronics', 1, 1.35, 0.2, -17.3);
  createPickup(s, world, 'ammo_rifle', 10, -1.2, 0.2, -15.4);
  createPickup(s, world, 'medkit', 1, 0.9, 0.2, -20.3);
  addPointLight(s, world, 0, 2.35, -17.6, 0x43d9ff, 20, 15, { pulse: 1.8, depth: 0.22 });
  createGlowSprite(s, world, 0, 2.1, -18.6, 0x3fd0ff, 5.2, 0.22, { pulse: 1.9, amount: 0.22 });
  // Entrance sign & hazard frame
  for (const ox of [-2.05, 2.05]) {
    s.box(0.22, 3.0, 0.22, M.panelRust, CX + ox * 1.48, 1.5, zEnter + 1.1, { collide: true, tag: 'prop' });
  }
  s.sign(['ECHO-7 BASALT CAVERN'], 4.6, 0.85, CX, 4.35, zEnter + 1.35, {
    color: '#ffb55c',
    font: '700 44px Orbitron, sans-serif',
    px: 640,
    py: 128,
    sub: 'UNSTABLE GEOLOGY · BIOHAZARD SURVEY SITE',
  });
  // Crates/barrels outside
  createCrate(s, world, 'crate_echo_yard', 4.3, 0.05, 1.4, 2, { ry: 0.3 });
  addBarrel(s, world, -4.6, 0.05, 0.8, {});
  addBarrel(s, world, 5.4, 0.05, 0.5, { mat: M.hullAccent });
  addDebris(s, world, 0.5, 0.05, 1.5, 12, 5.0, [M.rockDark, M.rock, M.panelRust]);
  createPickup(s, world, 'water', 1, -5.6, 0.2, 7.0);
  createPickup(s, world, 'scrap', 2, 6.8, 0.2, 6.5);

  world.markers.echoLog = s.toWorld(0.55, 1.5, -19.85);
  world.markers.echo = s.toWorld(0, 7.5, 1.5);
}
