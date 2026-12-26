import * as THREE from 'three';
import { clamp, damp, lerp, smoothstep } from './noise.js';

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const SKY_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;
  uniform vec3 topColor;
  uniform vec3 horizonColor;
  uniform vec3 groundColor;
  uniform vec3 sunColor;
  uniform vec3 sunDir;
  uniform float nightFactor;
  uniform float storm;
  uniform float time;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      s += a * noise(p);
      p = p * 2.03 + vec2(11.7, 5.3);
      a *= 0.5;
    }
    return s;
  }
  float hash3(vec3 p) {
    return fract(sin(dot(p, vec3(17.1, 113.7, 57.3))) * 43758.5453);
  }
  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;
    float t = pow(clamp(h, 0.0, 1.0), 0.52);
    vec3 col = mix(horizonColor, topColor, t);

    // Wispy high-altitude dust bands
    vec2 uv = dir.xz / (abs(dir.y) + 0.24);
    float n = fbm(uv * 1.35 + vec2(time * 0.012, time * 0.004));
    float n2 = fbm(uv * 2.7 - vec2(time * 0.02, 0.0));
    float wisps = smoothstep(0.48, 0.82, n) * smoothstep(0.03, 0.28, h) * (1.0 - smoothstep(0.55, 0.95, h));
    vec3 wispCol = mix(horizonColor, vec3(1.0, 0.72, 0.5), 0.45) + sunColor * 0.1;
    col = mix(col, wispCol, wisps * (0.34 + storm * 0.35));
    // Lower dust haze
    float hazeBand = exp(-max(h, 0.0) * 7.5);
    col = mix(col, horizonColor * 1.03, hazeBand * (0.35 + storm * 0.4));

    // Sun + halo
    float s = max(dot(dir, sunDir), 0.0);
    float disk = smoothstep(0.99955, 0.99985, s);
    float halo = pow(s, 220.0) * 1.5 + pow(s, 28.0) * 0.55 + pow(s, 6.0) * 0.18;
    float sunVis = (1.0 - storm * 0.82) * smoothstep(-0.08, 0.06, sunDir.y);
    col += sunColor * (disk * 3.2 + halo) * sunVis;

    // Pale moon / Phobos during the night
    vec3 moonDir = normalize(vec3(-sunDir.x * 0.8 + 0.25, 0.45 - sunDir.y * 0.1, -sunDir.z * 0.5 - 0.4));
    float m = max(dot(dir, moonDir), 0.0);
    float moon = smoothstep(0.9992, 0.99965, m);
    col += vec3(0.7, 0.78, 0.92) * moon * 0.9 * nightFactor * (1.0 - storm * 0.8);
    col += vec3(0.35, 0.45, 0.7) * pow(m, 220.0) * 0.35 * nightFactor * (1.0 - storm * 0.6);

    // Stars
    vec3 g = dir * 290.0;
    vec3 cell = floor(g);
    float rnd = hash3(cell);
    float star = smoothstep(0.9972, 1.0, rnd);
    vec3 f = fract(g) - 0.5;
    star *= smoothstep(0.42, 0.05, length(f));
    float twinkle = 0.65 + 0.35 * sin(time * 2.3 + rnd * 60.0);
    float starMask = nightFactor * smoothstep(0.02, 0.25, h) * (1.0 - storm) * (1.0 - disk);
    col += vec3(0.78, 0.86, 1.0) * star * twinkle * starMask * 2.4;

    // Ground-side horizon (mostly hidden by terrain)
    if (h < 0.0) {
      col = mix(col, groundColor, smoothstep(0.0, -0.28, h));
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

const QUALITY_PRESETS = {
  high: { shadow: 2048, bloom: true, pixelRatio: 1.5 },
  balanced: { shadow: 1024, bloom: true, pixelRatio: 1.0 },
  low: { shadow: 0, bloom: false, pixelRatio: 0.85 },
};

export class Environment {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.timeOfDay = 16.15; // game hours
    this.dayLength = 1800; // real seconds per 24h
    this.storm = 0;
    this.targetStorm = 0;
    this.autoWeather = true;
    this.weatherTimer = 105;
    this.weatherPattern = ['clear', 'haze', 'clear', 'clear', 'storm', 'haze'];
    this.weatherIndex = 0;
    this.elapsed = 0;
    this.dayFactor = 1;
    this.nightFactor = 0;
    this.airTemp = -10;
    this.stormWarning = false;
    this.quality = 'balanced';

    this.uniforms = {
      topColor: { value: new THREE.Color(0x2a1a24) },
      horizonColor: { value: new THREE.Color(0xd98759) },
      groundColor: { value: new THREE.Color(0x2a140e) },
      sunColor: { value: new THREE.Color(0xffc58c) },
      sunDir: { value: new THREE.Vector3(0, 0.4, -0.4).normalize() },
      nightFactor: { value: 0 },
      storm: { value: 0 },
      time: { value: 0 },
    };

    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1200, 48, 24),
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        uniforms: this.uniforms,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -20;
    scene.add(this.sky);

    // Main directional light (sun / moon)
    this.sunLight = new THREE.DirectionalLight(0xffc18c, 2.8);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 240;
    this.sunLight.shadow.camera.left = -55;
    this.sunLight.shadow.camera.right = 55;
    this.sunLight.shadow.camera.top = 55;
    this.sunLight.shadow.camera.bottom = -55;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.035;
    this.sunLight.target.position.set(0, 0, 0);
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.hemi = new THREE.HemisphereLight(0xd9906a, 0x2c1611, 0.95);
    scene.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0x7f6e7e, 0.25);
    scene.add(this.ambient);

    this.fog = new THREE.FogExp2(0xc47f5e, 0.0026);
    scene.fog = this.fog;
    scene.background = new THREE.Color(0x1a0e0e);

    this._tmpTop = new THREE.Color();
    this._tmpHorizon = new THREE.Color();
    this._tmpSun = new THREE.Color();
    this._tmpFog = new THREE.Color();
    this._dayTop = new THREE.Color(0x37222d);
    this._dayHorizon = new THREE.Color(0xd78a5f);
    this._duskTop = new THREE.Color(0x24142a);
    this._duskHorizon = new THREE.Color(0xe46d3d);
    this._nightTop = new THREE.Color(0x050711);
    this._nightHorizon = new THREE.Color(0x22151f);
    this._stormTop = new THREE.Color(0x513527);
    this._stormHorizon = new THREE.Color(0x9b5e3d);
    this._daySun = new THREE.Color(0xffd2a0);
    this._duskSun = new THREE.Color(0xff8245);
    this._moon = new THREE.Color(0x7f9bdc);

    this.update(0, new THREE.Vector3(0, 0, 0), null, true);
  }

  setQuality(quality) {
    this.quality = QUALITY_PRESETS[quality] ? quality : 'balanced';
    const q = QUALITY_PRESETS[this.quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
    this.sunLight.castShadow = q.shadow > 0;
    if (q.shadow > 0) {
      this.sunLight.shadow.mapSize.set(q.shadow, q.shadow);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
  }

  setTime(hours) {
    this.timeOfDay = ((hours % 24) + 24) % 24;
    this.update(0, new THREE.Vector3(0, 0, 0), null, true);
  }

  setStorm(value, immediate = false) {
    this.targetStorm = clamp(value, 0, 1);
    if (immediate) this.storm = this.targetStorm;
    this.autoWeather = false;
  }

  getTimeString() {
    const h = Math.floor(this.timeOfDay);
    const m = Math.floor((this.timeOfDay - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  getWeatherLabel() {
    if (this.storm > 0.58) return 'DUST STORM';
    if (this.storm > 0.22) return 'DUST HAZE';
    return 'CLEAR';
  }

  update(dt, focusPos, camera, force = false) {
    this.elapsed += dt;
    this.timeOfDay = (this.timeOfDay + (dt * 24) / this.dayLength) % 24;

    if (this.autoWeather && dt > 0) {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        const mode = this.weatherPattern[this.weatherIndex % this.weatherPattern.length];
        this.weatherIndex++;
        this.targetStorm = mode === 'storm' ? 0.88 + Math.random() * 0.12 : mode === 'haze' ? 0.28 : 0;
        this.weatherTimer = mode === 'storm' ? 55 + Math.random() * 25 : 70 + Math.random() * 55;
        if (this.targetStorm > 0.5) this.stormWarning = true;
      }
    }
    this.storm = damp(this.storm, this.targetStorm, 0.33, dt);
    const storm = this.storm;

    const ang = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
    const sunDir = new THREE.Vector3(
      Math.cos(ang) * 0.94,
      Math.sin(ang) * 0.86,
      -Math.sin(ang) * 0.3 - 0.18
    ).normalize();
    const elev = sunDir.y;

    const dayW = smoothstep(-0.08, 0.24, elev);
    const duskW = clamp(1 - Math.abs(elev - 0.06) / 0.28, 0, 1);
    const nightW = 1 - smoothstep(-0.22, 0.03, elev);
    this.dayFactor = dayW;
    this.nightFactor = nightW;

    this._tmpTop.copy(this._nightTop).lerp(this._dayTop, dayW).lerp(this._duskTop, duskW * 0.72);
    this._tmpHorizon.copy(this._nightHorizon).lerp(this._dayHorizon, dayW).lerp(this._duskHorizon, duskW * 0.8);
    this._tmpSun.copy(this._moon).lerp(this._daySun, dayW).lerp(this._duskSun, duskW * 0.85);

    // Dust storm shifts the whole sky towards tarry ochre
    const stormTint = storm * (0.35 + dayW * 0.65);
    this._tmpTop.lerp(this._stormTop, stormTint * 0.85);
    this._tmpHorizon.lerp(this._stormHorizon, stormTint * 0.9);

    this.uniforms.topColor.value.copy(this._tmpTop);
    this.uniforms.horizonColor.value.copy(this._tmpHorizon);
    this.uniforms.groundColor.value.set(0x1c0c09).lerp(this._tmpHorizon, 0.18);
    this.uniforms.sunColor.value.copy(this._tmpSun);
    this.uniforms.sunDir.value.copy(sunDir);
    this.uniforms.nightFactor.value = nightW;
    this.uniforms.storm.value = storm;
    this.uniforms.time.value = this.elapsed;

    // Sun/moon light direction
    let lightDir;
    if (elev > -0.04) {
      lightDir = sunDir.clone();
      if (lightDir.y < 0.09) lightDir.y = 0.09;
      lightDir.normalize();
      this.sunLight.color.copy(this._tmpSun);
      this.sunLight.intensity = dayW * lerp(2.1, 3.3, clamp(elev * 2.2, 0, 1)) * (1 - storm * 0.62);
    } else {
      const moonDir = new THREE.Vector3(-sunDir.x * 0.8 + 0.25, 0.55, -sunDir.z * 0.5 - 0.4).normalize();
      lightDir = moonDir;
      this.sunLight.color.set(0x87a2e0);
      this.sunLight.intensity = 0.5 * (1 - storm * 0.55) + 0.08;
    }
    // A dusty fill so dusk/storm never goes pitch black
    if (storm > 0.4 && dayW > 0.1) {
      this.sunLight.intensity = Math.max(this.sunLight.intensity, 0.55);
      this.sunLight.color.lerp(new THREE.Color(0xd58a55), 0.45);
    }
    const fx = focusPos ? focusPos.x : 0;
    const fz = focusPos ? focusPos.z : 0;
    const fy = focusPos ? focusPos.y : 0;
    this.sunLight.target.position.set(fx, fy, fz);
    this.sunLight.position.set(fx + lightDir.x * 100, fy + lightDir.y * 100, fz + lightDir.z * 100);
    this.sunLight.target.updateMatrixWorld();

    // Fog & hemisphere
    this._tmpFog.copy(this._tmpHorizon).multiplyScalar(0.92);
    if (storm > 0.2) this._tmpFog.lerp(this._stormHorizon, storm * 0.45);
    this.fog.color.copy(this._tmpFog);
    this.fog.density = 0.0023 + storm * 0.0138 + nightW * 0.0008;
    this.scene.background.copy(this._tmpFog);

    this.hemi.color.copy(this._tmpHorizon).lerp(new THREE.Color(0x8ea4de), nightW * 0.65);
    this.hemi.groundColor.set(0x331913);
    this.hemi.intensity = lerp(0.36, 1.05, dayW) * (1 - storm * 0.18);
    this.ambient.color.set(0x8f7f98).lerp(new THREE.Color(0x52618c), nightW * 0.6);
    this.ambient.intensity = lerp(0.34, 0.25, dayW);

    // Air temperature in Celsius
    this.airTemp = -58 + dayW * 53 - storm * 14 + (1 - storm) * duskW * 4;

    if (camera) this.sky.position.copy(camera.position);
  }
}
