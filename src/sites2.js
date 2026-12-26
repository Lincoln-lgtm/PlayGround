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
  buildDome,
} from './worldkit.js';
import { makeConsoleTexture } from './textures.js';

// ---------------------------------------------------------------------------
// RED BASIN MINING OUTPOST
// ---------------------------------------------------------------------------
export function buildMine(world) {
  const M = world.M;
  const poi = world.poi('mine');
  const s = new Site(world, poi, 0.12);
  const F = 0.14;

  // Yard slab
  s.box(27, 0.14, 21, M.floorConcrete, 0, 0.02, 1.5, { collide: false, uv: 0.27 });
  s.box(9, 0.05, 13, M.floorConcrete, 1.5, 0.1, -4.5, { collide: false, uv: 0.3 });

  // --- Headframe tower -------------------------------------------------------
  {
    const tx = -9.0;
    const tz = 0.5;
    const HH = 19.5;
    const baseCorners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const legAt = (c, frac) => {
      const hw = 3.3 + (1.55 - 3.3) * frac;
      return [tx + c[0] * hw, frac * HH, tz + c[1] * hw];
    };
    for (const c of baseCorners) beamBetween(s, legAt(c, 0), legAt(c, 1), 0.32, M.panelRust);
    for (let l = 1; l <= 5; l++) {
      const f = l / 5;
      const fp = (l - 1) / 5;
      for (let i = 0; i < 4; i++) {
        const a = baseCorners[i];
        const b = baseCorners[(i + 1) % 4];
        beamBetween(s, legAt(a, f), legAt(b, f), 0.17, M.panelDark);
        beamBetween(s, legAt(a, fp), legAt(b, f), 0.1, M.panelRust);
        beamBetween(s, legAt(b, fp), legAt(a, f), 0.1, M.panelRust);
      }
    }
    s.box(4.2, 0.35, 4.2, M.panelRust, tx, HH + 0.12, tz, { collide: false, uv: 0.4 });
    // Sheave wheel
    const wheel = new THREE.Group();
    wheel.position.set(tx, HH + 2.25, tz);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.22, 8, 28), M.panelDark);
    wheel.add(rim);
    for (let i = 0; i < 6; i++) {
      const spoke = makeBox(0.15, 3.6, 0.15, M.panelRust, 0.4);
      spoke.rotation.z = (i / 6) * Math.PI;
      wheel.add(spoke);
    }
    const hub = makeCyl(0.38, 0.38, 0.7, 12, M.panelRust, { uvScale: 0.6 });
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    s.group.add(wheel);
    world.rotors.push({ object: wheel, axis: 'z', speed: 0.55 });
    // Wheel support A-frame
    for (const ox of [-1.2, 1.2]) {
      beamBetween(s, [tx + ox, HH + 0.2, tz], [tx + ox * 0.55, HH + 2.25, tz], 0.22, M.panelRust);
    }
    beamBetween(s, [tx - 1.2, HH + 0.25, tz], [tx + 1.2, HH + 0.25, tz], 0.2, M.panelRust);
    // Cables down to winch shed
    beamBetween(s, [tx + 1.6, HH + 1.7, tz], [tx + 9.5, 3.2, tz + 3.0], 0.055, M.panelDark);
    beamBetween(s, [tx - 1.4, HH + 1.7, tz], [tx + 6.0, 2.6, tz + 2.4], 0.045, M.panelDark);
    // Top blinker and sign
    s.box(0.16, 2.2, 0.16, M.panelDark, tx, HH + 4.0, tz, { collide: false });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), M.emRed);
    b.position.set(tx, HH + 5.15, tz);
    s.group.add(b);
    createGlowSprite(s, world, tx, HH + 5.15, tz, 0xff3a22, 3.0, 0.75, { pulse: 2.4, amount: 0.5 });
    createGlowSprite(s, world, tx, HH + 5.15, tz, 0xff3a22, 6.0, 0.16, { pulse: 2.4, amount: 0.5 });
    s.sign(['RED BASIN // SHAFT 07'], 6.2, 0.95, tx, 9.6, tz + 3.2, {
      color: '#ffb65c',
      font: '700 52px Orbitron, sans-serif',
      px: 768,
      py: 128,
      sub: 'HEAVY RARE-EARTH EXTRACTION · DEEP SHAFT',
    });
    s.box(6.3, 1.0, 0.12, M.panelDark, tx, 9.6, tz + 3.12, { collide: false, uv: 0.4 });
    s.collider(tx, tz, 6.9, 6.9, 0, 5.5, 0, 'prop');
  }

  // --- Processing shed -------------------------------------------------------
  {
    const cx = 8.2;
    const cz = 4.8;
    const hw = 6.8;
    const hd = 4.9;
    const H = 4.7;
    const y0 = 0.12;
    s.box(hw * 2 + 0.5, 0.32, hd * 2 + 0.5, M.concreteDark, cx, 0.06, cz, { collide: false, uv: 0.3 });
    s.box(hw * 2, 0.14, hd * 2, M.floorConcrete, cx, 0.1, cz, { collide: false, uv: 0.4 });
    s.addFloor(cx, cz, hw * 2 - 0.2, hd * 2 - 0.2, 0.18);
    wallX(s, world, cx - hw, cx + hw, cz + hd, y0, H, 0.35, M.panelRust, [{ c: cx - 0.6, w: 5.8, bottom: 0, top: 3.65 }]);
    wallX(s, world, cx - hw, cx + hw, cz - hd, y0, H, 0.35, M.panelRust, [
      { c: cx - 3.2, w: 2.0, bottom: 1.4, top: 2.9, glass: true },
      { c: cx + 2.4, w: 2.0, bottom: 1.4, top: 2.9, glass: true },
    ], { glass: M.glass });
    wallZ(s, world, cz - hd, cz + hd, cx - hw, y0, H, 0.35, M.panelRust, []);
    wallZ(s, world, cz - hd, cz + hd, cx + hw, y0, H, 0.35, M.panelRust, []);
    // roof
    s.box(hw * 2 + 0.9, 0.3, hd * 2 + 0.8, M.panelRust, cx, y0 + H + 0.2, cz, { collide: false, uv: 0.28 });
    for (let i = -3; i <= 3; i++) {
      s.box(0.2, 0.13, hd * 2 + 1.0, M.panelDark, cx + i * 1.85, y0 + H + 0.42, cz, { collide: false });
    }
    for (const bx of [cx - 2.3, cx + 1.1]) {
      s.box(0.26, 3.7, 0.42, M.hazard, bx, y0 + 1.86, cz + hd, { collide: false, uv: 1.0 });
    }
    s.sign(['RED BASIN // ORE PROCESSING'], 7.4, 0.92, cx, y0 + H + 1.05, cz + hd + 0.05, {
      color: '#ffbd63',
      font: '700 48px Orbitron, sans-serif',
      px: 768,
      py: 128,
      sub: 'CRUSH · WASH · SEPARATE',
    });
    for (const px of [cx - 3.4, cx + 3.4]) s.box(0.14, 1.0, 0.14, M.panelDark, px, y0 + H + 0.52, cz + hd + 0.02, { collide: false });

    // Crusher machine
    const crusher = new THREE.Group();
    const drum = makeCyl(1.25, 1.25, 3.0, 18, M.panelDark, { uvScale: 0.45 });
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 1.85, 0);
    crusher.add(drum);
    for (const ox of [-1.45, 1.45]) {
      const ring = makeCyl(1.42, 1.42, 0.22, 18, M.panelRust, { uvScale: 0.5 });
      ring.rotation.z = Math.PI / 2;
      ring.position.set(ox, 1.85, 0);
      crusher.add(ring);
    }
    const hopper = makeCyl(2.0, 1.3, 1.5, 4, M.panelRust, { uvScale: 0.4, openEnded: true });
    hopper.rotation.y = Math.PI / 4;
    hopper.position.set(0, 3.65, 0);
    crusher.add(hopper);
    for (const [ox, oz] of [[-1.1, -0.9], [1.1, -0.9], [-1.1, 0.9], [1.1, 0.9]]) {
      const leg = makeBox(0.24, 2.5, 0.24, M.panelRust, 0.5);
      leg.position.set(ox * 1.25, 0.88, oz * 0.75);
      crusher.add(leg);
    }
    crusher.position.set(cx - 3.6, F, cz + 0.8);
    s.group.add(crusher);
    s.collider(cx - 3.6, cz + 0.8, 3.4, 2.6, F, F + 3.2, 0, 'prop');

    // Inclined conveyor
    const conv = new THREE.Group();
    const beltLen = 10.5;
    const belt = makeBox(beltLen, 0.26, 1.55, M.panelDark, 0.5);
    conv.add(belt);
    for (const sdz of [-0.82, 0.82]) {
      const rail = makeBox(beltLen, 0.42, 0.1, M.panelRust, 0.5);
      rail.position.set(0, 0.4, sdz);
      conv.add(rail);
    }
    for (let i = 0; i < 9; i++) {
      const ore = makeBox(0.35 + (i % 3) * 0.1, 0.22, 0.34, i % 2 ? M.rockDark : M.panelRust, 1.2);
      ore.position.set(-4.6 + i * 1.1, 0.26, -0.35 + (i % 3) * 0.35);
      ore.rotation.y = i * 0.7;
      conv.add(ore);
    }
    conv.position.set(cx - 0.6, F + 1.55, cz - 2.6);
    conv.rotation.z = 0.235;
    s.group.add(conv);
    // support legs
    for (const ox of [-4.3, -1.2, 3.8]) {
      s.box(0.24, 1.9 + Math.max(0, ox + 4) * 0.21, 0.24, M.panelRust, cx - 0.6 + ox, F + (1.9 + Math.max(0, ox + 4) * 0.21) / 2, cz - 2.6, { collide: false });
    }
    s.collider(cx - 0.6, cz - 2.6, 8.5, 1.9, F, F + 2.1, 0, 'prop');

    // Ore cart on rails
    for (const rx of [2.1, 3.3]) s.box(0.11, 0.08, 13.5, M.panelDark, rx, F + 0.03, cz + 0.6, { collide: false });
    for (let i = 0; i < 14; i++) s.box(1.35, 0.055, 0.12, M.panelRust, 2.7, F + 0.075, cz - 5.8 + i * 0.95, { collide: false });
    const cart = new THREE.Group();
    const bin = makeBox(1.65, 0.95, 1.15, M.panelRust, 0.6);
    bin.position.y = 0.82;
    cart.add(bin);
    const binInner = makeBox(1.45, 0.1, 0.95, M.emAmber, 0);
    binInner.position.y = 1.23;
    binInner.scale.set(1, 0.5, 1);
    cart.add(binInner);
    for (let i = 0; i < 5; i++) {
      const ore = makeBox(0.34, 0.24, 0.3, i % 2 ? M.rockDark : M.panelDark, 1.1);
      ore.position.set(-0.5 + i * 0.24, 1.3, (i % 2 ? 0.2 : -0.2));
      ore.rotation.y = i;
      cart.add(ore);
    }
    for (const wz of [-0.35, 0.35]) for (const wx of [-0.5, 0.5]) {
      const w = makeCyl(0.2, 0.2, 0.12, 10, M.panelDark, { uvScale: 0.7 });
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.25, wz * 1.35);
      cart.add(w);
    }
    cart.position.set(2.7, F, cz + 3.0);
    cart.rotation.y = 0.06;
    s.group.add(cart);
    s.collider(2.7, cz + 3.0, 1.75, 1.25, F, F + 1.3, 0, 'prop');

    // Crate stacks & supplies inside
    createCrate(s, world, 'crate_mine_shed1', cx + 4.9, F + 0.04, cz - 3.2, 2, { ry: 0.15 });
    createCrate(s, world, 'crate_mine_shed2', cx - 5.2, F + 0.04, cz - 3.1, 1, { ry: -0.25 });
    createPickup(s, world, 'ammo_shell', 5, cx + 0.4, F + 0.72, cz + 3.8);
    createPickup(s, world, 'chemicals', 2, cx + 4.6, F + 0.72, cz - 2.3);
    s.box(1.1, 0.55, 0.8, M.panel, cx + 0.4, F + 0.3, cz + 3.8, { collide: true, tag: 'prop', uv: 0.8 });

    // Hanging lamps
    for (const [lx, lz, em] of [[cx - 2.8, cz + 1.0, M.emWarm], [cx + 2.2, cz - 1.0, M.panel]]) {
      s.box(0.08, 1.0, 0.08, M.panelDark, lx, y0 + H - 0.55, lz, { collide: false });
      s.box(1.3, 0.12, 0.45, M.panelDark, lx, y0 + H - 1.06, lz, { collide: false });
      s.box(1.1, 0.06, 0.32, em, lx, y0 + H - 1.13, lz, { collide: false });
    }
    createGlowSprite(s, world, cx - 2.8, y0 + H - 1.25, cz + 1.0, 0xffa84c, 2.4, 0.5, { pulse: 3.2, amount: 0.25 });
    addPointLight(s, world, cx - 1.8, y0 + H - 1.4, cz + 0.8, 0xffa246, 34, 20, { flicker: true, speed: 6.8, depth: 0.32 });
  }

  // --- Control cabin ---------------------------------------------------------
  {
    const cx = 13.8;
    const cz = -5.2;
    const hw = 3.4;
    const hd = 2.7;
    const H = 3.15;
    const y0 = 0.12;
    s.box(hw * 2 + 0.4, 0.3, hd * 2 + 0.4, M.concreteDark, cx, 0.07, cz, { collide: false, uv: 0.3 });
    s.box(hw * 2, 0.14, hd * 2, M.floorConcrete, cx, 0.11, cz, { collide: false, uv: 0.45 });
    s.addFloor(cx, cz, hw * 2 - 0.2, hd * 2 - 0.2, 0.2);
    wallZ(s, world, cz - hd, cz + hd, cx - hw, y0, H, 0.3, M.panel, [{ c: cz + 0.2, w: 2.3, bottom: 0, top: 2.55 }]);
    wallZ(s, world, cz - hd, cz + hd, cx + hw, y0, H, 0.3, M.panel, []);
    wallX(s, world, cx - hw, cx + hw, cz - hd, y0, H, 0.3, M.panelRust, []);
    wallX(s, world, cx - hw, cx + hw, cz + hd, y0, H, 0.3, M.panelRust, [{ c: cx + 1.2, w: 1.8, bottom: 1.2, top: 2.45, glass: true }], { glass: M.glass });
    s.box(hw * 2 + 0.5, 0.26, hd * 2 + 0.5, M.panelDark, cx, y0 + H + 0.13, cz, { collide: false, uv: 0.3 });
    for (const pz of [cz - 1.25, cz + 1.65]) {
      s.box(0.42, 2.62, 0.24, M.hazard, cx - hw, y0 + 1.31, pz, { collide: false, uv: 1.0 });
    }
    s.sign(['ORE CONTROL'], 2.8, 0.62, cx - hw - 0.17, y0 + H + 0.55, cz, {
      ry: -Math.PI / 2,
      color: '#ffb55a',
      font: '700 48px Orbitron, sans-serif',
      px: 512,
      py: 128,
      sub: 'SHAFT 07 · TELEMETRY',
    });
    // Interior console faces west (-X) toward the door
    addConsole(s, world, 'mine', cx + hw - 0.72, 0.2, cz - 0.6, { w: 2.35, ry: -Math.PI / 2 });
    const desk = makeBox(1.0, 0.56, 2.3, M.panelDark, 0.5);
    desk.position.set(cx - 0.6, 0.2 + 0.28, cz - 1.65);
    s.group.add(desk);
    s.collider(cx - 0.6, cz - 1.65, 1.0, 2.3, 0.2, 0.84, 0, 'prop');
    createDatapad(s, world, 'log_mine', cx - 0.6, 0.2 + 0.59, cz - 1.8, { ry: 0.1 });
    createCore(s, world, 'mine', cx + hw - 0.95, 0.2 + 0.5, cz + 1.65, { ry: -Math.PI / 2 });
    s.box(1.0, 0.5, 1.25, M.panelDark, cx + hw - 0.95, 0.2 + 0.25, cz + 1.65, { collide: true, tag: 'prop', uv: 0.6 });
    addChair(s, world, cx + 0.6, 0.2, cz - 0.6, Math.PI / 2);
    createPickup(s, world, 'ammo_rifle', 8, cx - 0.6, 0.2 + 0.62, cz - 0.95);
    createCrate(s, world, 'crate_control', cx + 2.2, 0.2, cz - 1.75, 1, { ry: 0.15 });
    // Low amber lamp & glow
    s.box(0.5, 0.08, 0.28, M.emAmber, cx, y0 + H - 0.2, cz + 0.3, { collide: false });
    createGlowSprite(s, world, cx, y0 + H - 0.34, cz + 0.3, 0xffa23e, 1.9, 0.5, { pulse: 2.8, amount: 0.3 });
    addPointLight(s, world, cx - 0.3, y0 + H - 0.7, cz + 0.3, 0xffa040, 20, 12, { flicker: true, speed: 9.2, depth: 0.35 });
    world.markers.mineCore = s.toWorld(cx + hw - 0.95, 2.1, cz + 1.65);
    world.markers.mineLog = s.toWorld(cx - 0.6, 1.2, cz - 1.8);
  }

  // --- Ore silos -------------------------------------------------------------
  for (const [sx, sz, ht, label] of [[-2.6, -13.2, 10.5, '01'], [3.4, -13.5, 9.2, '02']]) {
    const r = 2.75;
    const body = makeCyl(r, r, ht, 22, M.panelRust, { uvScale: 0.4 });
    body.position.set(sx, ht / 2 + 1.6, sz);
    s.group.add(body);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r + 0.08, 2.2, 22), M.panelDark);
    cone.position.set(sx, ht + 2.7, sz);
    cone.castShadow = true;
    s.group.add(cone);
    for (const by of [1.8, 4.4, 7.2, ht + 1.0]) {
      const band = makeCyl(r + 0.06, r + 0.06, 0.22, 22, M.panelDark, { uvScale: 0.5 });
      band.position.set(sx, by, sz);
      s.group.add(band);
    }
    const stripe = makeCyl(r + 0.075, r + 0.075, 0.7, 22, M.hazard, { uvScale: 1.0 });
    stripe.position.set(sx, 2.9, sz);
    s.group.add(stripe);
    // legs
    for (const [ox, oz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      beamBetween(s, [sx + ox * r * 0.72, 0, sz + oz * r * 0.72], [sx + ox * r * 0.82, 2.4, sz + oz * r * 0.82], 0.2, M.panelDark);
    }
    // ladder
    for (const lx of [-0.3, 0.3]) s.box(0.07, ht + 1.0, 0.07, M.panelDark, sx + lx, ht / 2 + 2.1, sz + r + 0.12, { collide: false });
    for (let i = 0; i < 12; i++) s.box(0.62, 0.06, 0.06, M.panelDark, sx, 2.2 + i * 0.85, sz + r + 0.12, { collide: false });
    s.sign([`SILO ${label}`], 1.7, 0.6, sx, 5.9, sz + r + 0.05, { color: '#ffbd63', font: '700 58px Orbitron, sans-serif', px: 384, py: 128 });
    s.collider(sx, sz, r * 2.0, r * 2.0, 0, ht + 2, 0, 'prop');
  }

  // --- Bucket-wheel excavator -------------------------------------------------
  {
    const ex = new THREE.Group();
    ex.position.set(-19.2, 0.06, -8.2);
    ex.rotation.y = -0.35;
    const trackMat = M.panelDark;
    for (const tz of [-1.3, 1.3]) {
      const tr = makeBox(6.2, 0.95, 1.15, trackMat, 0.5);
      tr.position.set(0, 0.58, tz);
      ex.add(tr);
      for (const wx of [-2.5, 2.5]) {
        const wheel = makeCyl(0.62, 0.62, 1.24, 12, M.panelRust, { uvScale: 0.5 });
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.68, tz);
        ex.add(wheel);
      }
    }
    const base = makeBox(4.4, 0.42, 2.5, trackMat, 0.5);
    base.position.y = 1.25;
    ex.add(base);
    const body = makeBox(3.6, 1.65, 2.5, M.hullAccent, 0.45);
    body.position.set(-0.25, 2.28, 0);
    ex.add(body);
    const cab = makeBox(1.45, 1.2, 1.5, M.cream, 0.5);
    cab.position.set(0.72, 3.55, 0.38);
    ex.add(cab);
    const cabGlass = makeBox(1.3, 0.68, 1.36, M.glass, 0);
    cabGlass.position.set(0.84, 3.7, 0.38);
    ex.add(cabGlass);
    const counter = makeBox(1.5, 1.3, 2.35, trackMat, 0.5);
    counter.position.set(-2.15, 2.35, 0);
    ex.add(counter);
    // boom
    beamBetween({ group: ex }, [0.8, 2.9, 0], [6.2, 6.6, 0], 0.58, M.hullAccent);
    beamBetween({ group: ex }, [6.2, 6.6, 0], [5.2, 2.2, 0], 0.44, M.panelRust);
    // bucket wheel
    const bw = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.36, 8, 18), M.panelDark);
    bw.position.set(5.1, 1.95, 0);
    bw.rotation.y = Math.PI / 2;
    ex.add(bw);
    for (let i = 0; i < 8; i++) {
      const tooth = makeBox(0.55, 0.34, 0.5, M.panelRust, 0.7);
      const a = (i / 8) * Math.PI * 2;
      tooth.position.set(5.1, 1.95 + Math.sin(a) * 1.55, Math.cos(a) * 1.55);
      tooth.rotation.x = a;
      ex.add(tooth);
    }
    ex.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    s.group.add(ex);
    s.collider(-19.2, -8.2, 7.2, 4.6, 0, 5.8, -0.35, 'prop');
    createGlowSprite(s, world, -20.0, 4.6, -8.8, 0xffb458, 1.6, 0.38, { pulse: 2.2, amount: 0.3 });
  }

  // --- Floodlight mast -------------------------------------------------------
  {
    const fx = 0.6;
    const fz = 12.8;
    s.box(0.34, 8.6, 0.34, M.panelDark, fx, 4.3, fz, { collide: true, tag: 'prop' });
    s.box(3.1, 0.22, 0.26, M.panelDark, fx, 8.4, fz, { collide: false });
    for (const ox of [-1.15, 0, 1.15]) {
      const headD = makeBox(0.82, 0.56, 0.34, M.panelDark, 0.7);
      headD.position.set(fx + ox, 8.05, fz + 0.16);
      headD.rotation.x = 0.45;
      s.group.add(headD);
      const headL = makeBox(0.65, 0.4, 0.06, M.emWarm, 0);
      headL.position.set(fx + ox, 7.98, fz + 0.36);
      headL.rotation.x = 0.45;
      s.group.add(headL);
      createGlowSprite(s, world, fx + ox, 7.95, fz + 0.5, 0xffb260, 2.2, 0.6, { pulse: 7.2, amount: 0.1 });
    }
    addPointLight(s, world, fx, 8.0, fz + 0.9, 0xffb35a, 52, 34, { flicker: true, speed: 8.0, depth: 0.12 });
  }

  // --- Sealed adit (visual mine portal) --------------------------------------
  {
    const ax = -15.5;
    const az = 13.0;
    for (const ox of [-2.3, 2.3]) {
      s.box(0.62, 4.2, 0.8, M.panelRust, ax + ox, 2.1, az, { collide: true, tag: 'prop', uv: 0.5 });
      s.box(0.66, 1.2, 0.84, M.hazard, ax + ox, 0.7, az + 0.02, { collide: false, uv: 1.0 });
    }
    s.box(5.6, 0.62, 0.9, M.panelRust, ax, 4.35, az, { collide: false, uv: 0.5 });
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(4.05, 3.95), M.black);
    dark.position.set(ax, 2.05, az - 0.05);
    s.group.add(dark);
    s.collider(ax, az - 0.1, 4.4, 0.7, 0, 4.4, 0, 'prop');
    s.sign(['SHAFT 07 // SEALED'], 4.6, 0.85, ax, 4.3, az + 0.48, { color: '#ff8a4a', font: '700 46px Orbitron, sans-serif', px: 640, py: 128, sub: 'SEALED BY ORDER OF COLONIAL AUTHORITY' });
    // rock pile forming the hillside
    for (const [rx, ry, rz, sc] of [[-4.4, 2.2, -0.9, 3.2], [4.3, 2.5, -0.8, 3.5], [0, 5.9, -1.2, 4.2], [-3.2, 5.1, -1.6, 2.8], [3.3, 5.2, -1.4, 2.9], [0, 2.6, -2.1, 3.8]]) {
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M.rockDark);
      rock.position.set(ax + rx, ry, az + rz);
      rock.scale.set(sc, sc * 0.86, sc);
      rock.rotation.set(rx, ry, rz);
      rock.castShadow = rock.receiveShadow = true;
      s.group.add(rock);
    }
    s.collider(ax - 3.6, az - 1.1, 3.3, 3.2, 0, 4.4, 0, 'prop');
    s.collider(ax + 3.6, az - 1.1, 3.3, 3.2, 0, 4.4, 0, 'prop');
  }

  // Yard clutter
  addDebris(s, world, 3.5, 0.14, 7.8, 10, 4.2, [M.panelRust, M.panelDark, M.rockDark]);
  addDebris(s, world, -11.5, 0.14, 8.5, 8, 3.6, [M.rockDark, M.panelRust]);
  for (const [bx, bz, bt] of [[17.2, 1.6, false], [17.9, 2.4, false], [18.1, 0.8, true], [-5.2, 10.8, false], [-4.4, 11.4, false], [15.4, -1.3, true]]) {
    addBarrel(s, world, bx, 0.05, bz, { toxic: bt });
  }
  createCrate(s, world, 'crate_yard', 16.8, 0.06, 6.3, 2, { ry: 0.4 });
  createPickup(s, world, 'medkit', 1, 16.2, 0.2, -3.2);
  createPickup(s, world, 'water', 1, 10.2, 0.72, 9.0);
  createPickup(s, world, 'o2cell', 1, -4.8, 0.08, 1.6);

  // Loose rails out of the shed toward the silos
  for (const rx of [-0.3, 0.9]) s.box(0.09, 0.06, 14, M.panelDark, 1.9 + rx, 0.13, -3.2, { collide: false, ry: 0.03 });
  for (let i = 0; i < 12; i++) s.box(1.2, 0.05, 0.1, M.panelRust, 2.2 + i * 0.12, 0.17, -9.2 + i * 1.0, { collide: false, ry: 0.03 });

  world.markers.mine = s.toWorld(0, 9, 3.5);
}
