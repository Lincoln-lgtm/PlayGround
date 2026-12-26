import * as THREE from 'three';
import { mulberry32, clamp } from './noise.js';
import { makeTextTexture, makeConsoleTexture } from './textures.js';
import { LOG_DEFS } from './story.js';

export const UP = new THREE.Vector3(0, 1, 0);

export function makeBox(w, h, d, material, uvScale = 0.33) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (uvScale) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const face = Math.floor(i / 4);
      let su, sv;
      if (face <= 1) {
        su = d * uvScale;
        sv = h * uvScale;
      } else if (face <= 3) {
        su = w * uvScale;
        sv = d * uvScale;
      } else {
        su = w * uvScale;
        sv = h * uvScale;
      }
      uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    }
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeCyl(radiusTop, radiusBottom, height, segments, material, opts = {}) {
  const { openEnded = false, uvScale = 0.28, thetaStart = 0, thetaLength = Math.PI * 2, uvOnlySide = false } = opts;
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments, 1, openEnded, thetaStart, thetaLength);
  if (uvScale) {
    const uv = geo.attributes.uv;
    const sideCount = openEnded ? uv.count : Math.floor(uv.count * 0.62);
    const circumference = Math.PI * (radiusTop + radiusBottom);
    for (let i = 0; i < uv.count; i++) {
      if (uvOnlySide && i >= sideCount) continue;
      uv.setXY(i, uv.getX(i) * circumference * uvScale, uv.getY(i) * height * uvScale);
    }
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function scaleGeometryUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}

export function makeSphere(r, ws, hs, material, phiStart, phiLength, thetaStart, thetaLength) {
  const geo = new THREE.SphereGeometry(r, ws, hs, phiStart, phiLength, thetaStart, thetaLength);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function beamBetween(site, a, b, thickness, material, opts = {}) {
  const p1 = a.isVector3 ? a : new THREE.Vector3(a[0], a[1], a[2]);
  const p2 = b.isVector3 ? b : new THREE.Vector3(b[0], b[1], b[2]);
  const dir = p2.clone().sub(p1);
  const len = dir.length();
  const mesh = makeBox(thickness, len, thickness, material, opts.uvScale ?? 0.4);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  mesh.castShadow = opts.cast ?? true;
  site.group.add(mesh);
  return mesh;
}

export function createMaterials(tx) {
  const M = {};
  const std = (opts) => new THREE.MeshStandardMaterial(opts);
  M.terrain = std({
    map: tx.terrain.map,
    bumpMap: tx.terrain.bump,
    bumpScale: 1.4,
    vertexColors: true,
    roughness: 0.97,
    metalness: 0.02,
    color: 0xffffff,
  });
  M.panel = std({ map: tx.metal.map, bumpMap: tx.metal.bump, bumpScale: 0.9, roughness: 0.6, metalness: 0.55, color: 0xd8d2ca });
  M.panelLight = std({ map: tx.metal.map, bumpMap: tx.metal.bump, bumpScale: 0.7, roughness: 0.58, metalness: 0.38, color: 0xf0e0ca });
  M.panelDark = std({ map: tx.darkMetal.map, bumpMap: tx.darkMetal.bump, bumpScale: 0.8, roughness: 0.46, metalness: 0.72, color: 0xe0e5ea });
  M.panelRust = std({ map: tx.rustMetal.map, bumpMap: tx.rustMetal.bump, bumpScale: 0.8, roughness: 0.82, metalness: 0.35, color: 0xe0c6b4 });
  M.concrete = std({ map: tx.concrete.map, roughness: 0.9, metalness: 0.06, color: 0xd0c2b2 });
  M.concreteDark = std({ map: tx.concrete.map, roughness: 0.9, metalness: 0.08, color: 0x857b72 });
  M.floor = std({ map: tx.floor, roughness: 0.48, metalness: 0.62, color: 0xd6d6d6, bumpMap: tx.floor, bumpScale: 0.35 });
  M.floorConcrete = std({ map: tx.concrete.map, roughness: 0.86, metalness: 0.05, color: 0x9c9288 });
  M.hazard = std({ map: tx.hazard, roughness: 0.62, metalness: 0.28, color: 0xffffff });
  M.rock = std({ map: tx.rock.map, bumpMap: tx.rock.bump, bumpScale: 1.8, roughness: 0.96, metalness: 0.03, color: 0xd7c4b4 });
  M.rockDark = std({ map: tx.rock.map, bumpMap: tx.rock.bump, bumpScale: 1.9, roughness: 0.95, metalness: 0.04, color: 0x8e7c72 });
  M.hull = std({ map: tx.darkMetal.map, bumpMap: tx.darkMetal.bump, bumpScale: 0.7, roughness: 0.38, metalness: 0.82, color: 0xc9d1d8 });
  M.hullShell = std({ map: tx.darkMetal.map, bumpMap: tx.darkMetal.bump, bumpScale: 0.7, roughness: 0.4, metalness: 0.8, color: 0xbcc6cf, side: THREE.DoubleSide });
  M.hullAccent = std({ map: tx.metal.map, bumpMap: tx.metal.bump, bumpScale: 0.5, roughness: 0.55, metalness: 0.36, color: 0xc45b32 });
  M.cream = std({ map: tx.metal.map, bumpMap: tx.metal.bump, bumpScale: 0.5, roughness: 0.62, metalness: 0.26, color: 0xe0cfb4 });
  M.rubber = std({ color: 0x131315, roughness: 0.96, metalness: 0.02 });
  M.cloth = std({ color: 0x574737, roughness: 1, metalness: 0 });
  M.tarp = std({ color: 0x39463c, roughness: 0.95, metalness: 0 });
  M.glass = std({ color: 0x11202c, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.4, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
  M.black = std({ color: 0x050506, roughness: 0.95, metalness: 0.1 });
  M.organic = std({ map: tx.hive, roughness: 0.56, metalness: 0.12, color: 0xffffff });
  M.organicDark = std({ map: tx.hive, roughness: 0.52, metalness: 0.18, color: 0x8b7d7a, side: THREE.DoubleSide });
  M.chitin = std({ map: tx.chitin, roughness: 0.36, metalness: 0.25, color: 0xffffff });
  M.chitinDark = std({ map: tx.chitinDark, roughness: 0.3, metalness: 0.35, color: 0xffffff });
  M.chitinRed = std({ map: tx.chitinRed, roughness: 0.34, metalness: 0.3, color: 0xffffff });
  M.egg = std({ color: 0x9bff6c, roughness: 0.25, metalness: 0.0, emissive: 0x4fa52c, emissiveIntensity: 1.35, transparent: true, opacity: 0.82 });
  M.eggAmber = std({ color: 0xffb347, roughness: 0.25, metalness: 0.0, emissive: 0xb85a12, emissiveIntensity: 1.25, transparent: true, opacity: 0.86 });
  M.em = (color, intensity = 3, base = 0x0a0a0a, extra = {}) =>
    std({ color: base, emissive: color, emissiveIntensity: intensity, roughness: 0.35, metalness: 0.1, ...extra });
  M.emWarm = M.em(0xffa64a, 3.4);
  M.emRed = M.em(0xff2f1f, 4.0);
  M.emCyan = M.em(0x3fe6ff, 3.0);
  M.emGreen = M.em(0x7dff4c, 3.3);
  M.emAmber = M.em(0xffb02e, 3.2);
  M.emBlue = M.em(0x5a8dff, 3.0);
  M.emWhite = M.em(0xfff1dc, 3.6);
  M.pool = new THREE.MeshBasicMaterial({ color: 0x7dff4a, transparent: true, opacity: 0.72, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
  M.crystal = std({ color: 0x3fd9ff, emissive: 0x1cb6ff, emissiveIntensity: 2.4, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.86 });
  M._screens = {};
  return M;
}

const COLOR_HEX = {
  warm: 0xffb060,
  amber: 0xffaa30,
  red: 0xff3828,
  cyan: 0x45e8ff,
  green: 0x8dff5e,
  blue: 0x6b9cff,
  white: 0xfff0d8,
};

export const COLOR = COLOR_HEX;

export function createGlowSprite(site, world, lx, ly, lz, color, size = 1, opacity = 0.7, opts = {}) {
  const mat = new THREE.SpriteMaterial({
    map: world.tx.glow,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: opts.depthTest ?? true,
    toneMapped: false,
    fog: false,
  });
  mat.color.multiplyScalar(opts.boost ?? 1.35);
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(lx, ly, lz);
  sprite.scale.set(size, size, 1);
  site.group.add(sprite);
  if (opts.pulse) {
    world.pulsers.push({ sprite, base: size, baseOpacity: opacity, speed: opts.pulse, phase: opts.phase ?? world.rng() * 6.28, amount: opts.amount ?? 0.18 });
  }
  return sprite;
}

export function addPointLight(site, world, lx, ly, lz, color, intensity, distance, opts = {}) {
  const light = new THREE.PointLight(color, intensity, distance, opts.decay ?? 1.65);
  light.position.set(lx, ly, lz);
  site.group.add(light);
  world.lights.push(light);
  if (opts.flicker) {
    world.flickers.push({
      light,
      base: intensity,
      phase: world.rng() * 50,
      speed: opts.speed ?? 8.5,
      depth: opts.depth ?? 0.38,
      kind: 'flicker',
    });
  } else if (opts.pulse) {
    world.flickers.push({ light, base: intensity, phase: world.rng() * 6.28, speed: opts.pulse, depth: opts.depth ?? 0.18, kind: 'pulse' });
  }
  return light;
}

export class Site {
  constructor(world, poi, rot = 0) {
    this.world = world;
    this.poi = poi;
    this.id = poi.id;
    this.x = poi.x;
    this.z = poi.z;
    this.baseY = poi.baseY;
    this.rot = rot;
    this.cos = Math.cos(rot);
    this.sin = Math.sin(rot);
    this.group = new THREE.Group();
    this.group.position.set(poi.x, poi.baseY, poi.z);
    this.group.rotation.y = rot;
    this.group.name = `site_${poi.id}`;
    world.scene.add(this.group);
    world.sites[poi.id] = this;
  }

  toWorld(lx, ly, lz) {
    return new THREE.Vector3(
      this.x + this.cos * lx + this.sin * lz,
      this.baseY + ly,
      this.z - this.sin * lx + this.cos * lz
    );
  }

  toLocal(wx, wz) {
    const dx = wx - this.x;
    const dz = wz - this.z;
    return { x: dx * this.cos - dz * this.sin, z: dx * this.sin + dz * this.cos };
  }

  box(w, h, d, material, lx, ly, lz, opts = {}) {
    const mesh = makeBox(w, h, d, material, opts.uv ?? 0.33);
    mesh.position.set(lx, ly, lz);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = opts.cast ?? true;
    mesh.receiveShadow = opts.receive ?? true;
    (opts.parent || this.group).add(mesh);
    if (opts.collide) this.collider(lx, lz, w, d, ly - h / 2, ly + h / 2, opts.ry || 0, opts.tag || 'prop');
    return mesh;
  }

  collider(lx, lz, w, d, minY, maxY, ry = 0, tag = 'wall') {
    const wx = this.x + this.cos * lx + this.sin * lz;
    const wz = this.z - this.sin * lx + this.cos * lz;
    const rot = this.rot + ry;
    const c = {
      x: wx,
      z: wz,
      hx: w / 2,
      hz: d / 2,
      rot,
      cos: Math.cos(rot),
      sin: Math.sin(rot),
      minY: this.baseY + minY,
      maxY: this.baseY + maxY,
      tag,
    };
    this.world.colliders.push(c);
    return c;
  }

  addFloor(lx, lz, w, d, topY, ry = 0) {
    const wx = this.x + this.cos * lx + this.sin * lz;
    const wz = this.z - this.sin * lx + this.cos * lz;
    const rot = this.rot + ry;
    this.world.floors.push({ x: wx, z: wz, hx: w / 2, hz: d / 2, rot, cos: Math.cos(rot), sin: Math.sin(rot), topY: this.baseY + topY });
  }

  add(mesh, lx = 0, ly = 0, lz = 0, opts = {}) {
    mesh.position.set(lx, ly, lz);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    (opts.parent || this.group).add(mesh);
    return mesh;
  }

  sign(lines, w, h, lx, ly, lz, opts = {}) {
    const tex = makeTextTexture(lines, {
      bg: opts.bg ?? 'rgba(0,0,0,0)',
      color: opts.color ?? '#ffb15c',
      font: opts.font ?? '700 56px Orbitron, sans-serif',
      border: opts.border ?? null,
      sub: opts.sub ?? null,
      subColor: opts.subColor ?? '#ffd9a6',
      width: opts.px ?? 640,
      height: opts.py ?? 160,
      align: opts.align ?? 'center',
      glow: opts.glow ?? true,
    });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, opacity: opts.opacity ?? 1 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(lx, ly, lz);
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rx) mesh.rotation.x = opts.rx;
    this.group.add(mesh);
    return mesh;
  }
}

export function renderKindColor(kind) {
  const map = {
    ammo_rifle: 0xffb35a,
    ammo_pistol: 0x53e3ff,
    ammo_shell: 0xff6852,
    repairkit: 0xffd15c,
    medkit: 0x69ffc0,
    ration: 0xffb04a,
    water: 0x55cfff,
    o2cell: 0x9fdcff,
    scrap: 0xcab59f,
    electronics: 0x5fe4ff,
    chemicals: 0xffd15c,
    fiber: 0xf0d8b0,
    biomatter: 0x9dff5e,
  };
  return map[kind] ?? 0xffffff;
}

export function createPickup(site, world, kind, amount, lx, ly, lz, opts = {}) {
  world.pickupCounter = (world.pickupCounter || 0) + 1;
  const id = opts.id || `pickup_${site.id}_${world.pickupCounter}`;
  const g = new THREE.Group();
  g.position.set(lx, ly, lz);
  g.rotation.y = opts.ry ?? world.rng() * 6.28;
  const M = world.M;
  const addM = (w, h, d, mat, x, y, z, r = 0) => {
    const m = makeBox(w, h, d, mat, 0.8);
    m.position.set(x, y, z);
    if (r) m.rotation.y = r;
    g.add(m);
    return m;
  };
  switch (kind) {
    case 'ammo_rifle':
    case 'ammo_pistol':
    case 'ammo_shell': {
      const accent = kind === 'ammo_rifle' ? M.emAmber : kind === 'ammo_pistol' ? M.emCyan : M.emRed;
      addM(0.42, 0.22, 0.28, M.panelDark, 0, 0.11, 0);
      addM(0.43, 0.045, 0.29, accent, 0, 0.16, 0);
      for (let i = 0; i < 3; i++) {
        const b = makeCyl(0.025, 0.025, 0.12, 6, kind === 'ammo_shell' ? M.hullAccent : M.cream, { uvScale: 0 });
        b.position.set(-0.1 + i * 0.1, 0.27, 0.02);
        g.add(b);
      }
      break;
    }
    case 'repairkit': {
      addM(0.44, 0.2, 0.28, M.panelRust, 0, 0.1, 0);
      addM(0.45, 0.05, 0.29, M.emAmber, 0, 0.17, 0);
      addM(0.12, 0.07, 0.12, M.panelDark, 0, 0.25, 0);
      break;
    }
    case 'medkit': {
      addM(0.4, 0.26, 0.22, M.cream, 0, 0.13, 0);
      addM(0.2, 0.055, 0.03, M.emGreen, 0, 0.14, 0.12);
      addM(0.055, 0.2, 0.03, M.emGreen, 0, 0.14, 0.12);
      break;
    }
    case 'ration': {
      addM(0.36, 0.14, 0.26, M.panelRust, 0, 0.08, 0);
      addM(0.37, 0.05, 0.27, M.emAmber, 0, 0.13, 0);
      break;
    }
    case 'water': {
      const c = makeCyl(0.085, 0.1, 0.34, 10, M.panelLight, { uvScale: 0.7 });
      c.position.y = 0.17;
      g.add(c);
      const band = makeCyl(0.1, 0.1, 0.06, 10, M.emCyan, { uvScale: 0 });
      band.position.y = 0.2;
      g.add(band);
      break;
    }
    case 'o2cell': {
      const c = makeCyl(0.1, 0.1, 0.36, 12, M.cream, { uvScale: 0.7 });
      c.position.y = 0.18;
      g.add(c);
      const cap = makeCyl(0.06, 0.09, 0.08, 10, M.panelDark, { uvScale: 0 });
      cap.position.y = 0.4;
      g.add(cap);
      const band = makeCyl(0.105, 0.105, 0.05, 12, M.emCyan, { uvScale: 0 });
      band.position.y = 0.25;
      g.add(band);
      break;
    }
    case 'scrap': {
      addM(0.34, 0.08, 0.24, M.panelRust, 0, 0.06, 0, 0.3);
      addM(0.22, 0.1, 0.2, M.panelDark, 0.08, 0.14, 0.03, -0.4);
      addM(0.18, 0.18, 0.04, M.panel, -0.08, 0.12, 0.02, 0.8);
      break;
    }
    case 'electronics': {
      addM(0.32, 0.16, 0.24, M.panelDark, 0, 0.08, 0);
      addM(0.26, 0.035, 0.03, M.emCyan, 0, 0.12, 0.12);
      addM(0.06, 0.06, 0.03, M.emGreen, 0.08, 0.07, 0.125);
      break;
    }
    case 'chemicals': {
      for (const s of [-0.09, 0.09]) {
        const c = makeCyl(0.07, 0.08, 0.26, 8, M.panelLight, { uvScale: 0.7 });
        c.position.set(s, 0.13, 0);
        g.add(c);
        const band = makeCyl(0.082, 0.082, 0.06, 8, M.emAmber, { uvScale: 0 });
        band.position.set(s, 0.18, 0);
        g.add(band);
      }
      break;
    }
    case 'fiber': {
      const c = makeCyl(0.11, 0.11, 0.3, 10, M.cloth, { uvScale: 0.8 });
      c.rotation.z = Math.PI / 2;
      c.position.y = 0.11;
      g.add(c);
      break;
    }
    case 'biomatter':
    default: {
      const c = makeCyl(0.11, 0.12, 0.26, 10, M.panelDark, { uvScale: 0.7 });
      c.position.y = 0.13;
      g.add(c);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), M.emGreen);
      orb.position.y = 0.3;
      g.add(orb);
      break;
    }
  }
  // Soft pickup halo
  const haloMat = new THREE.SpriteMaterial({
    map: world.tx.glow,
    color: renderKindColor(kind),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 0.2, 0);
  halo.scale.set(0.9, 0.9, 1);
  g.add(halo);
  site.group.add(g);
  const pos = site.toWorld(lx, ly, lz);
  const entry = {
    id,
    kind,
    amount: amount ?? 1,
    pos,
    local: { lx, ly, lz },
    mesh: g,
    site,
    baseLy: ly,
    phase: world.rng() * 6.28,
    taken: false,
  };
  world.pickups.push(entry);
  return entry;
}

export function rollLoot(tier, rnd) {
  const loot = { resources: {}, items: {}, ammo: {} };
  const addRes = (k, a, b) => {
    const n = a + Math.floor(rnd() * (b - a + 1));
    if (n > 0) loot.resources[k] = (loot.resources[k] || 0) + n;
  };
  const addItem = (k, n = 1) => {
    loot.items[k] = (loot.items[k] || 0) + n;
  };
  const addAmmo = (k, a, b) => {
    const n = a + Math.floor(rnd() * (b - a + 1));
    if (n > 0) loot.ammo[k] = (loot.ammo[k] || 0) + n;
  };
  if (tier === 1) {
    addRes('scrap', 1, 3);
    if (rnd() < 0.7) addRes('chemicals', 1, 2);
    if (rnd() < 0.5) addRes('fiber', 1, 2);
    if (rnd() < 0.4) addRes('electronics', 1, 1);
    if (rnd() < 0.35) addRes('biomatter', 1, 1);
    const roll = rnd();
    if (roll < 0.4) addAmmo('rifle', 5, 10);
    else if (roll < 0.65) addAmmo('pistol', 4, 8);
    else if (roll < 0.84) addAmmo('shell', 2, 4);
    if (rnd() < 0.5) addItem(['medkit', 'ration', 'water', 'o2cell'][Math.floor(rnd() * 4)], 1);
  } else if (tier === 2) {
    addRes('scrap', 2, 4);
    addRes('chemicals', 1, 3);
    addRes('fiber', 1, 2);
    if (rnd() < 0.65) addRes('electronics', 1, 2);
    if (rnd() < 0.55) addRes('biomatter', 1, 2);
    addAmmo('rifle', 8, 16);
    if (rnd() < 0.6) addAmmo('pistol', 6, 12);
    if (rnd() < 0.55) addAmmo('shell', 3, 6);
    addItem(['medkit', 'o2cell', 'water'][Math.floor(rnd() * 3)], 1);
    if (rnd() < 0.6) addItem(rnd() < 0.5 ? 'ration' : 'water', 1);
    if (rnd() < 0.3) addItem('radflush', 1);
  } else {
    addRes('scrap', 3, 6);
    addRes('chemicals', 2, 4);
    addRes('fiber', 2, 3);
    addRes('electronics', 2, 3);
    addRes('biomatter', 1, 3);
    addAmmo('rifle', 16, 28);
    addAmmo('pistol', 10, 18);
    addAmmo('shell', 5, 9);
    addItem('medkit', 1);
    addItem('o2cell', 1);
    addItem('water', 1);
    if (rnd() < 0.75) addItem('repairkit', 1);
    if (rnd() < 0.65) addItem(rnd() < 0.5 ? 'ration' : 'radflush', 1);
  }
  return loot;
}

export function createCrate(site, world, id, lx, ly, lz, tier = 1, opts = {}) {
  const M = world.M;
  const ry = opts.ry ?? 0;
  const g = new THREE.Group();
  g.position.set(lx, ly, lz);
  g.rotation.y = ry;
  const bodyMat = opts.mat || (tier >= 3 ? M.panelDark : M.cream);
  const body = makeBox(1.18, 0.7, 0.82, bodyMat, 0.85);
  body.position.y = 0.37;
  g.add(body);
  for (const sx of [-0.52, 0.52]) {
    const strap = makeBox(0.1, 0.73, 0.86, M.panelDark, 0.9);
    strap.position.set(sx, 0.37, 0);
    g.add(strap);
  }
  const stripe = makeBox(1.19, 0.09, 0.835, M.hazard, 1.5);
  stripe.position.y = 0.58;
  g.add(stripe);
  const lidPivot = new THREE.Group();
  lidPivot.position.y = 0.78;
  const lid = makeBox(1.22, 0.13, 0.86, opts.mat || M.panelDark, 0.85);
  lid.position.y = 0.02;
  lidPivot.add(lid);
  g.add(lidPivot);
  const latch = makeBox(0.22, 0.16, 0.07, M.panel, 0.9);
  latch.position.set(0, 0.66, 0.44);
  g.add(latch);
  const led = makeBox(0.12, 0.05, 0.03, M.emCyan, 0);
  led.position.set(0.32, 0.66, 0.44);
  g.add(led);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: world.tx.glow, color: 0x64f2d2, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })
  );
  halo.position.set(0, 0.95, 0);
  halo.scale.set(1.1, 1.1, 1);
  g.add(halo);
  site.group.add(g);
  site.collider(lx, lz, 1.18, 0.82, ly, ly + 0.86, ry, 'prop');
  const entry = {
    id,
    kind: 'crate',
    pos: site.toWorld(lx, ly + 0.45, lz),
    radius: 2.45,
    tier,
    opened: false,
    active: true,
    lidPivot,
    halo,
    ledger: led,
    group: g,
    loot: opts.loot || rollLoot(tier, world.rng),
    site,
  };
  world.interactables.push(entry);
  return entry;
}

export function markCrateOpened(entry) {
  entry.opened = true;
  entry.active = false;
  if (entry.lidPivot) {
    entry.lidPivot.rotation.x = -2.05;
    entry.lidPivot.position.z = -0.05;
  }
  if (entry.halo) entry.halo.visible = false;
  if (entry.ledger) entry.ledger.material = entry.ledger.material;
  if (entry.ledger && entry.site) {
    entry.ledger.material = entry.site.world.M.emRed;
  }
}

export function createDatapad(site, world, logId, lx, ly, lz, opts = {}) {
  const def = LOG_DEFS[logId];
  const M = world.M;
  const g = new THREE.Group();
  g.position.set(lx, ly, lz);
  g.rotation.y = opts.ry ?? 0;
  const pad = makeBox(0.44, 0.055, 0.3, M.panelDark, 1.4);
  g.add(pad);
  const screen = makeBox(0.34, 0.02, 0.22, opts.organic ? M.emGreen : M.emCyan, 0);
  screen.position.y = 0.038;
  g.add(screen);
  g.rotation.z = -0.06;
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: world.tx.glow, color: opts.organic ? 0x8dff5e : 0x4de8ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })
  );
  halo.position.set(0, 0.16, 0);
  halo.scale.set(0.95, 0.95, 1);
  g.add(halo);
  site.group.add(g);
  const entry = {
    id: logId,
    kind: 'log',
    logId,
    pos: site.toWorld(lx, ly + 0.14, lz),
    radius: 2.35,
    active: true,
    sprite: halo,
    mesh: g,
    title: def?.title || 'DATA PAD',
  };
  world.interactables.push(entry);
  return entry;
}

export function createCore(site, world, coreId, lx, ly, lz, opts = {}) {
  const M = world.M;
  const g = new THREE.Group();
  g.position.set(lx, ly, lz);
  g.rotation.y = opts.ry ?? 0;
  // cradle
  const base = makeCyl(0.34, 0.42, 0.16, 12, M.panelDark, { uvScale: 0.8 });
  base.position.y = 0.08;
  g.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 24), M.emCyan);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.22;
  g.add(ring);
  // data core cylinder
  const coreMat = coreId === 'wreck' ? M.emGreen : coreId === 'mine' ? M.emAmber : M.emCyan;
  const core = makeCyl(0.16, 0.16, 0.46, 10, M.panelLight, { uvScale: 1 });
  core.position.y = 0.48;
  g.add(core);
  for (const y of [0.34, 0.48, 0.62]) {
    const band = makeCyl(0.18, 0.18, 0.05, 10, coreMat, { uvScale: 0 });
    band.position.y = y;
    g.add(band);
  }
  const cap = makeCyl(0.13, 0.18, 0.08, 10, M.panelDark, { uvScale: 0 });
  cap.position.y = 0.75;
  g.add(cap);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: world.tx.glow, color: coreId === 'wreck' ? 0x8dff5e : coreId === 'mine' ? 0xffb23f : 0x4de8ff, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })
  );
  halo.position.set(0, 0.5, 0);
  halo.scale.set(1.7, 1.7, 1);
  g.add(halo);
  site.group.add(g);
  const entry = {
    id: `core_${coreId}`,
    kind: 'core',
    coreId,
    pos: site.toWorld(lx, ly + 0.45, lz),
    radius: 2.8,
    active: true,
    sprite: halo,
    mesh: g,
    title: opts.title || 'RECOVER DATA CORE',
  };
  world.interactables.push(entry);
  return entry;
}

export function addConsole(site, world, kind, lx, ly, lz, opts = {}) {
  const M = world.M;
  const w = opts.w ?? 2.2;
  const ry = opts.ry ?? 0;
  const g = new THREE.Group();
  g.position.set(lx, ly, lz);
  g.rotation.y = ry;
  const body = makeBox(w, 0.92, 0.72, M.panelDark, 0.7);
  body.position.y = 0.46;
  g.add(body);
  const top = makeBox(w + 0.08, 0.12, 0.84, M.panel, 0.8);
  top.position.set(0, 0.96, 0.03);
  top.rotation.x = 0.16;
  g.add(top);
  const screenMat = new THREE.MeshBasicMaterial({ map: makeConsoleTexture(kind, 512, 320), toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, w * 0.45), screenMat);
  screen.position.set(0, 1.36, -0.2);
  screen.rotation.x = -0.14;
  g.add(screen);
  const screenBack = makeBox(w * 0.78, w * 0.5, 0.09, M.panelDark, 0.7);
  screenBack.position.set(0, 1.34, -0.28);
  screenBack.rotation.x = -0.14;
  g.add(screenBack);
  const stand = makeBox(0.3, 0.5, 0.2, M.panelDark, 0.8);
  stand.position.set(0, 1.1, -0.3);
  g.add(stand);
  // keyboard strip
  const keys = makeBox(w * 0.6, 0.035, 0.24, M.panelDark, 1);
  keys.position.set(0, 1.03, 0.34);
  g.add(keys);
  for (let i = 0; i < 5; i++) {
    const key = makeBox(0.07, 0.02, 0.04, i === 0 ? M.emCyan : M.panel, 0);
    key.position.set(-w * 0.25 + i * w * 0.125, 1.06, 0.34);
    g.add(key);
  }
  site.group.add(g);
  if (opts.collide !== false) site.collider(lx, lz, w, 0.72, 0, 1.15, ry, 'prop');
  return g;
}

export function addChair(site, world, lx, ly, lz, ry = 0, mat = null) {
  const M = world.M;
  const g = new THREE.Group();
  g.position.set(lx, ly, lz);
  g.rotation.y = ry;
  const seat = makeBox(0.55, 0.1, 0.55, mat || M.cloth, 1.2);
  seat.position.y = 0.5;
  g.add(seat);
  const back = makeBox(0.55, 0.62, 0.09, mat || M.cloth, 1.2);
  back.position.set(0, 0.84, -0.26);
  back.rotation.x = -0.1;
  g.add(back);
  const pole = makeCyl(0.045, 0.05, 0.42, 8, M.panelDark, { uvScale: 0.8 });
  pole.position.y = 0.24;
  g.add(pole);
  const base = makeCyl(0.28, 0.3, 0.06, 10, M.panelDark, { uvScale: 0.8 });
  base.position.y = 0.04;
  g.add(base);
  site.group.add(g);
  return g;
}

export function addBarrel(site, world, lx, ly, lz, opts = {}) {
  const M = world.M;
  const mat = opts.toxic ? M.panelRust : opts.mat || [M.panelRust, M.hullAccent, M.panelDark][Math.floor(world.rng() * 3)];
  const r = new THREE.Group();
  r.position.set(lx, ly, lz);
  r.rotation.y = world.rng() * 6.28;
  if (opts.tilt) r.rotation.z = opts.tilt;
  const body = makeCyl(0.38, 0.38, 1.08, 14, mat, { uvScale: 0.6 });
  body.position.y = 0.54;
  r.add(body);
  for (const y of [0.18, 0.9]) {
    const rib = makeCyl(0.41, 0.41, 0.08, 14, M.panelDark, { uvScale: 0.6 });
    rib.position.y = y;
    r.add(rib);
  }
  const band = makeCyl(0.39, 0.39, 0.2, 14, opts.toxic ? M.emGreen : M.hazard, { uvScale: 0.6 });
  band.position.y = 0.56;
  r.add(band);
  const top = makeCyl(0.3, 0.34, 0.06, 14, opts.toxic ? M.emGreen : M.panelDark, { uvScale: 0.7 });
  top.position.y = 1.1;
  r.add(top);
  site.group.add(r);
  if (opts.collide !== false) site.collider(lx, lz, 0.72, 0.72, ly, ly + 1.08, 0, 'prop');
  if (opts.glow) createGlowSprite(site, world, lx, ly + 0.85, lz, 0x8dff5a, 2.2, 0.45, { pulse: 2.2, amount: 0.25 });
  return r;
}

export function buildLatticeTower(site, world, lx, lz, height = 18, baseHalf = 2.3, opts = {}) {
  const M = world.M;
  const mat = opts.mat || M.panelDark;
  const topHalf = baseHalf * 0.38;
  const levels = 5;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const legAt = (c, y) => {
    const t = y / height;
    const h = baseHalf + (topHalf - baseHalf) * t;
    return [lx + c[0] * h, y, lz + c[1] * h];
  };
  for (const c of corners) beamBetween(site, legAt(c, 0), legAt(c, height), 0.2, mat);
  for (let l = 1; l <= levels; l++) {
    const y = (height / levels) * l;
    for (let i = 0; i < 4; i++) {
      const a = corners[i];
      const b = corners[(i + 1) % 4];
      beamBetween(site, legAt(a, y), legAt(b, y), 0.12, mat);
      const yPrev = (height / levels) * (l - 1);
      beamBetween(site, legAt(a, yPrev), legAt(b, y), 0.075, mat);
      beamBetween(site, legAt(b, yPrev), legAt(a, y), 0.075, mat);
    }
  }
  // Top platform
  site.box(baseHalf * 0.85 + 0.4, 0.22, baseHalf * 0.85 + 0.4, mat, lx, height + 0.1, lz, { collide: false });
  // Mast
  const mast = makeCyl(0.07, 0.11, 4.2, 8, M.panelDark, { uvScale: 0.6 });
  mast.position.set(lx, height + 2.2, lz);
  site.group.add(mast);
  // Dish
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.38), opts.dishMat || M.panelLight);
  dish.material = (opts.dishMat || M.panelLight).clone();
  dish.material.side = THREE.DoubleSide;
  dish.material.metalness = 0.6;
  dish.position.set(lx + 0.65, height - 1.0, lz + 0.15);
  dish.rotation.set(-1.15, 0.5, 0.55);
  dish.castShadow = true;
  site.group.add(dish);
  const dishStem = makeCyl(0.045, 0.045, 1.25, 6, M.panelDark, { uvScale: 0.6 });
  dishStem.position.set(lx + 0.65, height - 1.0, lz + 0.15);
  dishStem.rotation.set(-1.15, 0.5, 0.55);
  site.group.add(dishStem);
  // Blinker
  const blinker = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), M.emRed);
  blinker.position.set(lx, height + 4.4, lz);
  site.group.add(blinker);
  createGlowSprite(site, world, lx, height + 4.4, lz, 0xff3a22, 2.8, 0.75, { pulse: 2.6, amount: 0.45 });
  createGlowSprite(site, world, lx, height + 4.4, lz, 0xff3a22, 5.5, 0.18, { pulse: 2.6, amount: 0.5 });
  site.collider(lx, lz, baseHalf * 1.75, baseHalf * 1.75, 0, 3, 0, 'prop');
  return { dish, blinker };
}

export function buildDome(site, world, cx, cz, r, opts = {}) {
  const M = world.M;
  const h = opts.h ?? 3.2;
  const gapHalf = opts.gapHalf ?? 0.25;
  const mat = opts.mat || M.panel;
  const shellMat = opts.shellMat || M.panelRust;
  const floorsMat = opts.floorMat || M.floorConcrete;
  const arc = Math.PI * 2 - gapHalf * 2;
  // floor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(r * 0.99, 32), floorsMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.1, cz);
  floor.receiveShadow = true;
  site.group.add(floor);
  // ring base
  const baseRing = makeCyl(r * 1.045, r * 1.07, 0.55, 36, M.concreteDark, { openEnded: true, uvScale: 0.3, thetaStart: gapHalf, thetaLength: arc });
  baseRing.position.set(cx, 0.28, cz);
  site.group.add(baseRing);
  // wall shell
  const wallGeo = new THREE.CylinderGeometry(r, r, h, 36, 1, true, gapHalf, arc);
  scaleGeometryUV(wallGeo, 2 * Math.PI * r * 0.22, h * 0.22);
  const wall = new THREE.Mesh(wallGeo, shellMat);
  wall.position.set(cx, h / 2 + 0.1, cz);
  wall.castShadow = true;
  wall.receiveShadow = true;
  site.group.add(wall);
  // rings
  for (const y of [0.6, h * 0.55, h - 0.05]) {
    const ringGeo = new THREE.TorusGeometry(r + 0.03, 0.075, 6, 40, arc);
    ringGeo.rotateZ(Math.PI / 2 + gapHalf);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, M.panelDark);
    ring.position.set(cx, y + 0.1, cz);
    site.group.add(ring);
  }
  // hemisphere roof
  if (!opts.noRoof) {
    const hemiGeo = new THREE.SphereGeometry(r, 36, 14, Math.PI / 2 + gapHalf, arc, 0, Math.PI / 2);
    scaleGeometryUV(hemiGeo, 2 * Math.PI * r * 0.22, Math.PI * r * 0.5 * 0.22);
    const hemi = new THREE.Mesh(hemiGeo, mat);
    hemi.position.set(cx, h + 0.1, cz);
    hemi.castShadow = true;
    hemi.receiveShadow = true;
    site.group.add(hemi);
    if (opts.collapsed) {
      hemi.rotation.z = opts.collapsedTilt ?? 0.25;
      hemi.rotation.x = opts.collapsedTiltX ?? 0.12;
      hemi.position.y -= 0.4;
      hemi.scale.set(1, 0.82, 1);
    }
  }
  // door frames
  const edgeA = gapHalf;
  const edgeB = Math.PI * 2 - gapHalf;
  for (const a of [edgeA, edgeB]) {
    const px = cx + Math.sin(a) * r;
    const pz = cz + Math.cos(a) * r;
    const col = makeBox(0.28, h + 0.45, 0.55, M.panelDark, 0.4);
    col.position.set(px, (h + 0.45) / 2, pz);
    col.rotation.y = a;
    site.group.add(col);
    const strip = makeBox(0.3, 2.2, 0.58, M.hazard, 1.2);
    strip.position.set(px, 1.15, pz);
    strip.rotation.y = a;
    site.group.add(strip);
  }
  // lintel across entrance
  const p1 = new THREE.Vector3(cx + Math.sin(edgeA) * r, h + 0.25, cz + Math.cos(edgeA) * r);
  const p2 = new THREE.Vector3(cx + Math.sin(edgeB) * r, h + 0.25, cz + Math.cos(edgeB) * r);
  beamBetween(site, p1, p2, 0.32, M.panelDark);
  // side/back collision arc segments (leave gap open)
  const segs = opts.segColliders ?? 9;
  const step = arc / segs;
  for (let i = 0; i < segs; i++) {
    const a1 = gapHalf + i * step;
    const a2 = a1 + step;
    const ax = cx + Math.sin(a1) * r;
    const az = cz + Math.cos(a1) * r;
    const bx = cx + Math.sin(a2) * r;
    const bz = cz + Math.cos(a2) * r;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz) + 0.18;
    const ry = Math.atan2(-dz, dx);
    site.collider(mx, mz, len, 0.45, 0, h + 0.3, ry, 'dome');
  }
  // interior ribs along ceiling (visual)
  if (!opts.noRibs) {
    const ribAngles = opts.ribAngles || [-0.9, 0.2, 1.0];
    for (const a of ribAngles) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(r - 0.09, 0.07, 5, 24, Math.PI), M.panelDark);
      rib.position.set(cx, 0.1, cz);
      rib.rotation.y = -(Math.PI / 2) + a;
      site.group.add(rib);
    }
  }
  return { floor, wall, topY: h + r + 0.1 };
}

export function addDebris(site, world, lx, ly, lz, count = 6, radius = 2.5, mats = null) {
  const M = world.M;
  const mats3 = mats || [M.panel, M.panelRust, M.panelDark, M.rock];
  const rnd = world.rng;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * radius;
    const w = 0.2 + rnd() * 0.8;
    const h = 0.08 + rnd() * 0.25;
    const dd = 0.2 + rnd() * 0.7;
    const m = makeBox(w, h, dd, mats3[Math.floor(rnd() * mats3.length)], 0.8);
    m.position.set(lx + Math.cos(a) * d, ly + h * 0.5 + (rnd() < 0.25 ? 0.15 : 0), lz + Math.sin(a) * d);
    m.rotation.set((rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5);
    site.group.add(m);
  }
}

export function wallX(site, world, x0, x1, z, y0, h, thick, mat, openings = [], opts = {}) {
  const sorted = [...openings].sort((a, b) => a.c - b.c);
  const place = (xa, xb, ya, yb) => {
    if (xb - xa < 0.02 || yb - ya < 0.02) return;
    site.box(xb - xa, yb - ya, thick, mat, (xa + xb) / 2, y0 + (ya + yb) / 2, z, {
      collide: true,
      tag: opts.tag || 'wall',
      uv: opts.uv ?? 0.33,
    });
  };
  let cur = x0;
  for (const o of sorted) {
    const a = o.c - o.w / 2;
    const b = o.c + o.w / 2;
    place(cur, a, 0, h);
    const bot = o.bottom ?? 0;
    const top = o.top ?? h;
    if (bot > 0) place(a, b, 0, bot);
    if (top < h) place(a, b, top, h);
    if (o.glass && opts.glass) {
      site.box(o.w - 0.04, Math.max(0.1, top - bot - 0.05), 0.05, opts.glass, o.c, y0 + (bot + top) / 2, z, { collide: false, cast: false, uv: 0 });
    }
    cur = b;
  }
  place(cur, x1, 0, h);
}

export function wallZ(site, world, z0, z1, x, y0, h, thick, mat, openings = [], opts = {}) {
  const sorted = [...openings].sort((a, b) => a.c - b.c);
  const place = (za, zb, ya, yb) => {
    if (zb - za < 0.02 || yb - ya < 0.02) return;
    site.box(thick, yb - ya, zb - za, mat, x, y0 + (ya + yb) / 2, (za + zb) / 2, {
      collide: true,
      tag: opts.tag || 'wall',
      uv: opts.uv ?? 0.33,
    });
  };
  let cur = z0;
  for (const o of sorted) {
    const a = o.c - o.w / 2;
    const b = o.c + o.w / 2;
    place(cur, a, 0, h);
    const bot = o.bottom ?? 0;
    const top = o.top ?? h;
    if (bot > 0) place(a, b, 0, bot);
    if (top < h) place(a, b, top, h);
    if (o.glass && opts.glass) {
      site.box(0.05, Math.max(0.1, top - bot - 0.05), o.w - 0.04, opts.glass, x, y0 + (bot + top) / 2, o.c, { collide: false, cast: false, uv: 0 });
    }
    cur = b;
  }
  place(cur, z1, 0, h);
}

export function pointInOBB(col, x, z) {
  const dx = x - col.x;
  const dz = z - col.z;
  const lx = dx * col.cos - dz * col.sin;
  const lz = dx * col.sin + dz * col.cos;
  return Math.abs(lx) <= col.hx && Math.abs(lz) <= col.hz ? { lx, lz } : null;
}
