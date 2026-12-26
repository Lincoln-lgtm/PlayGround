import * as THREE from 'three';
import { Site, makeBox, makeCyl, createGlowSprite, addPointLight } from './worldkit.js';

// ---------------------------------------------------------------------------
// THE DEEP HIVE — QUEEN'S NEST
// ---------------------------------------------------------------------------
export function buildHive(world) {
  const M = world.M;
  const poi = world.poi('hive');
  const s = new Site(world, poi, 0);
  const rng = world.rng;
  const gy = (lx, lz) => world.heightAt(s.x + lx, s.z + lz) - s.baseY;

  // A ground-hugging organic carpet that follows the sinkhole bowl
  function organicPatch(radius, mat, yOff = 0.06, lx = 0, lz = 0) {
    const geo = new THREE.RingGeometry(0.05, radius, 64, 12);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + lx;
      const z = pos.getZ(i) + lz;
      pos.setY(i, gy(x, z) + yOff);
      pos.setX(i, x);
      pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    s.group.add(mesh);
    return mesh;
  }
  organicPatch(22.5, M.organic, 0.07);
  organicPatch(12.5, M.organicDark, 0.1, 2, -2);
  const slimeMat = new THREE.MeshStandardMaterial({
    color: 0x26331b,
    roughness: 0.22,
    metalness: 0.12,
    emissive: 0x1b3a12,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.9,
  });
  organicPatch(3.0, slimeMat, 0.13, 5.2, 7.0);
  organicPatch(3.6, slimeMat, 0.13, -7.5, -4.6);
  organicPatch(2.2, slimeMat, 0.13, 2.4, -12.0);

  // Queen dais
  const cgy = gy(0, 0);
  const dais = new THREE.Mesh(new THREE.SphereGeometry(5.7, 28, 14), M.organic);
  dais.scale.set(1, 0.14, 1);
  dais.position.set(0, cgy + 0.12, 0);
  dais.castShadow = true;
  dais.receiveShadow = true;
  s.group.add(dais);
  const daisRim = new THREE.Mesh(new THREE.TorusGeometry(5.45, 0.22, 8, 40), M.chitinDark);
  daisRim.rotation.x = Math.PI / 2;
  daisRim.position.set(0, cgy + 0.18, 0);
  s.group.add(daisRim);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.7 + (i % 3) * 0.5, 7), M.chitinDark);
    horn.position.set(Math.sin(a) * 5.5, cgy + 0.72, Math.cos(a) * 5.5);
    horn.rotation.set(Math.cos(a) * -0.55, 0, Math.sin(a) * 0.55);
    horn.castShadow = true;
    s.group.add(horn);
  }

  // --- Chitin pillars encircling the arena (entrance gap to the south) --------
  const pillarCount = 22;
  for (let i = 0; i < pillarCount; i++) {
    const a = 0.5 + (i + 0.5) * ((Math.PI * 2 - 1.0) / pillarCount);
    const rad = 27.5 + (rng() - 0.5) * 2.6;
    const px = Math.sin(a) * rad;
    const pz = Math.cos(a) * rad;
    const height = 5.4 + rng() * 6.2;
    const baseR = 1.05 + rng() * 0.85;
    const geo = new THREE.CylinderGeometry(baseR * 0.24, baseR, height, 7, 4, false);
    // organic twist
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const y = pos.getY(v);
      const t = (y + height / 2) / height;
      const tw = t * (0.7 + (i % 3) * 0.25);
      const x = pos.getX(v), z = pos.getZ(v);
      pos.setX(v, x * Math.cos(tw) - z * Math.sin(tw));
      pos.setZ(v, x * Math.sin(tw) + z * Math.cos(tw));
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, i % 3 === 0 ? M.organicDark : M.organic);
    const gBase = gy(px, pz);
    const lean = 0.1 + rng() * 0.18;
    mesh.position.set(px, gBase + height / 2 - 0.45, pz);
    mesh.rotation.x = lean * Math.cos(a);
    mesh.rotation.z = -lean * Math.sin(a);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    s.group.add(mesh);
    // collar spikes at base
    for (let k = 0; k < 3; k++) {
      const sa = a + (k - 1) * 0.34;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.1 + rng() * 1.4, 6), M.chitinDark);
      spike.position.set(px + Math.sin(sa) * baseR * 0.9, gBase + 0.8, pz + Math.cos(sa) * baseR * 0.9);
      spike.rotation.set(Math.cos(sa) * 0.5, 0, -Math.sin(sa) * 0.5);
      spike.castShadow = true;
      s.group.add(spike);
    }
    // glowing lesions on some pillars
    if (i % 3 === 1) {
      const lx = px * 0.94;
      const lz = pz * 0.94;
      createGlowSprite(s, world, lx, gBase + 2.6 + rng() * 2, lz, 0xffa64a, 2.1, 0.38, { pulse: 1.9 + rng(), amount: 0.32 });
    }
    s.collider(px, pz, baseR * 1.55, baseR * 1.55, 0, 8, 0, 'prop');
  }

  // --- Huge boulder wall around the northern rim -----------------------------
  const rockCount = 20;
  for (let i = 0; i < rockCount; i++) {
    const a = 0.62 + (i + 0.5) * ((Math.PI * 2 - 1.24) / rockCount) + (rng() - 0.5) * 0.07;
    const rad = 35.5 + rng() * 5.5;
    const px = Math.sin(a) * rad;
    const pz = Math.cos(a) * rad;
    const sc = 4.6 + rng() * 3.6;
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), i % 4 === 0 ? M.rock : M.rockDark);
    const gBase = gy(px, pz);
    rock.position.set(px, gBase + sc * 0.3, pz);
    rock.scale.set(sc, sc * (0.72 + rng() * 0.32), sc);
    rock.rotation.set(rng() * 2, rng() * 6, rng() * 2);
    rock.castShadow = true;
    rock.receiveShadow = true;
    s.group.add(rock);
    s.collider(px, pz, sc * 1.35, sc * 1.25, 0, sc * 1.3, 0, 'rock');
  }
  // Second layer of jagged boulders behind the first, forming a dark wall silhouette
  for (let i = 0; i < 14; i++) {
    const a = 0.85 + (i + 0.5) * ((Math.PI * 2 - 1.7) / 14) + (rng() - 0.5) * 0.1;
    const rad = 41.0 + rng() * 5.0;
    const px = Math.sin(a) * rad;
    const pz = Math.cos(a) * rad;
    const sc = 5.5 + rng() * 4.5;
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M.rockDark);
    rock.position.set(px, gy(px, pz) + sc * 0.5, pz);
    rock.scale.set(sc, sc * (0.9 + rng() * 0.4), sc);
    rock.rotation.set(rng() * 2, rng() * 6, rng() * 2);
    rock.castShadow = true;
    s.group.add(rock);
  }

  // Overhanging ceiling slabs (collapsed cave roof) to make the nest feel subterranean
  const overhangs = [
    { lx: -17.5, ly: 12.5, lz: -12, sx: 12.5, sy: 2.0, sz: 10.5, rz: 0.18, ry: 0.3 },
    { lx: 17.0, ly: 11.0, lz: -15, sx: 11.5, sy: 1.9, sz: 11.5, rz: -0.2, ry: -0.4 },
    { lx: 0, ly: 15.5, lz: -26, sx: 17.0, sy: 2.3, sz: 9.5, rz: 0.02, ry: 0.1 },
    { lx: -10, ly: 9.6, lz: -22, sx: 7.0, sy: 1.4, sz: 6.0, rz: 0.12, ry: 0.5 },
  ];
  for (const o of overhangs) {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M.rockDark);
    rock.position.set(o.lx, cgy + o.ly, o.lz);
    rock.scale.set(o.sx, o.sy, o.sz);
    rock.rotation.set(0.2, o.ry, o.rz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    s.group.add(rock);
  }

  // --- Giant resin columns ---------------------------------------------------
  for (const [cx, cz, hgt] of [[-16.0, -4.5, 11.5], [16.5, -7.5, 10.5], [-6.0, -23.0, 12.0]]) {
    const gBase = gy(cx, cz);
    const col = makeCyl(0.85, 1.65, hgt, 9, M.organic, { uvScale: 0.22 });
    col.position.set(cx, gBase + hgt / 2 - 0.3, cz);
    col.rotation.z = (rng() - 0.5) * 0.16;
    s.group.add(col);
    s.collider(cx, cz, 2.6, 2.6, 0, 9, 0, 'prop');
    for (let k = 0; k < 3; k++) {
      const a = rng() * 6.28;
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.62 + rng() * 0.32, 12, 9), k === 0 ? M.egg : M.eggAmber);
      egg.position.set(cx + Math.cos(a) * 1.25, gBase + 1.8 + k * 1.55, cz + Math.sin(a) * 1.25);
      egg.scale.y = 1.25;
      s.group.add(egg);
      createGlowSprite(s, world, egg.position.x, egg.position.y, egg.position.z, k === 0 ? 0x9dff62 : 0xffa84a, 2.4 + rng(), 0.42, { pulse: 1.8 + rng(), amount: 0.3 });
    }
  }

  // --- Egg sac clusters around the arena -------------------------------------
  let clusterColliders = 0;
  for (let i = 0; i < 16; i++) {
    const a = 0.74 + (i + 0.5) * ((Math.PI * 2 - 1.48) / 16) + (rng() - 0.5) * 0.14;
    const rad = 14.2 + rng() * 7.2;
    const px = Math.sin(a) * rad;
    const pz = Math.cos(a) * rad;
    const gBase = gy(px, pz);
    const n = 2 + Math.floor(rng() * 3);
    let biggest = 0;
    for (let k = 0; k < n; k++) {
      const ox = (rng() - 0.5) * 1.8;
      const oz = (rng() - 0.5) * 1.8;
      const size = 0.48 + rng() * 0.62;
      biggest = Math.max(biggest, size);
      const egg = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), rng() < 0.62 ? M.egg : M.eggAmber);
      egg.position.set(px + ox, gBase + size * 0.72, pz + oz);
      egg.scale.set(size * 0.82, size * 1.18, size * 0.82);
      egg.castShadow = true;
      egg.receiveShadow = true;
      s.group.add(egg);
      // stem
      const stem = makeCyl(size * 0.22, size * 0.5, size * 1.2, 6, M.organicDark, { uvScale: 0.5 });
      stem.position.set(px + ox, gBase + size * 0.25, pz + oz);
      s.group.add(stem);
    }
    const col = rng() < 0.5 ? 0x9dff62 : 0xffa84a;
    createGlowSprite(s, world, px, gBase + 1.15, pz, col, 2.6 + rng() * 1.6, 0.46, { pulse: 1.5 + rng() * 1.2, amount: 0.3 });
    createGlowSprite(s, world, px, gBase + 0.75, pz, col, 4.8 + rng() * 2.0, 0.13, { pulse: 1.5 + rng() * 1.2, amount: 0.35 });
    if (biggest > 0.82 && clusterColliders < 9) {
      s.collider(px, pz, 2.2, 2.2, 0, 1.6, 0, 'prop');
      clusterColliders++;
    }
  }
  // Foreground egg cluster just inside the entrance, as a visual landmark
  for (let k = 0; k < 4; k++) {
    const ox = -4.2 + (k % 2) * 1.25 + (rng() - 0.5) * 0.4;
    const oz = 24.2 + Math.floor(k / 2) * 1.35 + (rng() - 0.5) * 0.3;
    const size = 0.72 + rng() * 0.5;
    const gBase = gy(ox, oz);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), k === 1 ? M.eggAmber : M.egg);
    egg.position.set(ox, gBase + size * 0.72, oz);
    egg.scale.set(size * 0.85, size * 1.15, size * 0.85);
    s.group.add(egg);
    createGlowSprite(s, world, ox, gBase + 1.0, oz, k === 1 ? 0xffa84a : 0x9dff62, 2.4, 0.4, { pulse: 2.0 + k * 0.4, amount: 0.3 });
  }
  s.collider(-3.6, 24.8, 2.9, 2.9, 0, 1.8, 0, 'prop');

  // Hive tendrils / fleshy growths near entrance and dais
  for (const [tx, tz, sc] of [[6.5, 23.5, 1.5], [-8.6, 20.5, 1.9], [9.8, 13.0, 1.3], [-12.0, 9.0, 1.6], [3.2, -9.4, 2.2]]) {
    const gBase = gy(tx, tz);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.9, 7), M.organic);
    t.position.set(tx, gBase + 0.8 * sc, tz);
    t.scale.setScalar(sc);
    t.rotation.set((rng() - 0.5) * 0.7, rng() * 6, (rng() - 0.5) * 0.7);
    t.castShadow = true;
    s.group.add(t);
    createGlowSprite(s, world, tx, gBase + 0.5, tz, 0x8dff5e, 1.8 * sc, 0.22, { pulse: 2.2 + rng(), amount: 0.3 });
  }

  // Low-lying green miasma sprites
  for (const [fx, fz, fs, fo] of [[-6, 2, 10, 0.075], [7, -4, 11, 0.07], [0, -9, 9, 0.075], [-11, -8, 8, 0.06], [9, 8, 7, 0.055]]) {
    createGlowSprite(s, world, fx, gy(fx, fz) + 2.2, fz, 0x7ae05a, fs, fo, { pulse: 0.8, amount: 0.3 });
  }
  createGlowSprite(s, world, 0, cgy + 2.6, 0, 0x9dff62, 8.5, 0.14, { pulse: 1.3, amount: 0.3 });

  // Practical lights
  addPointLight(s, world, -10.5, gy(-10.5, -2.5) + 4.2, -2.5, 0x8dff5a, 38, 31, { pulse: 1.45, depth: 0.24 });
  addPointLight(s, world, 10.5, gy(10.5, -7.5) + 3.8, -7.5, 0xffa748, 30, 27, { pulse: 1.9, depth: 0.28 });

  // Entrance sign
  {
    const sz = 39.0;
    const sgy = gy(0, sz);
    for (const ox of [-3.3, 3.3]) {
      s.box(0.3, 4.6, 0.3, M.panelRust, ox, sgy + 2.3, sz, { collide: true, tag: 'prop' });
      s.box(0.36, 1.2, 0.36, M.hazard, ox, sgy + 0.62, sz, { collide: false, uv: 1.0 });
    }
    s.box(7.1, 0.3, 0.34, M.panelDark, 0, sgy + 4.45, sz, { collide: false });
    s.sign(['THE DEEP HIVE'], 6.4, 1.9, 0, sgy + 3.35, sz + 0.24, {
      color: '#ff7042',
      font: '900 72px Orbitron, sans-serif',
      px: 768,
      py: 230,
      sub: 'QUARANTINE · ORGANIC INFESTATION · TURN BACK',
      bg: 'rgba(9,7,6,0.78)',
      border: 'rgba(255,112,66,0.5)',
    });
    s.box(6.6, 2.0, 0.12, M.panelDark, 0, sgy + 3.35, sz + 0.16, { collide: false, uv: 0.4 });
  }

  world.hiveCenter = { x: s.x, z: s.z, y: s.baseY + cgy };
  world.markers.hiveQueen = new THREE.Vector3(s.x, s.baseY + cgy + 2.6, s.z);
  world.markers.hive = new THREE.Vector3(s.x, s.baseY + cgy + 10, s.z + 10);
  world.hive = s;
}
