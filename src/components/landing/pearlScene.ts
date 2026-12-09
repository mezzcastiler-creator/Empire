// Real-time hero object: a liquid iridescent pearl with two orbit rings and drifting light dust.
// Loaded on demand (dynamic import) so three.js never weighs on the first paint.
// Phones get fewer vertices, fewer particles and a lower pixel ratio; rendering pauses off screen.

import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  DirectionalLight,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
} from "three";

export interface PearlHandle {
  /** 0 at the top of the hero, 1 once the hero has scrolled away. */
  setScroll(p: number): void;
  dispose(): void;
}

// Smooth 3D simplex noise (Ashima / Stefan Gustavson, MIT), used to make the surface breathe.
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float pearlField(vec3 p){
  return snoise(p*uFreq+vec3(0.,uTime*.22,uTime*.13))*.75+snoise(p*uFreq*2.1-vec3(uTime*.18))*.25;
}
vec3 pearlDisplace(vec3 p,vec3 n){return p+n*pearlField(p)*uAmp;}
`;

function haloTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,.35)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A dark photo studio with coloured softboxes: what the pearl reflects. */
function studioEnvironment(T: (typeof TONES)[PearlTone]): Scene {
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: new Color("#050507"), side: BackSide })));
  const box = (w: number, h: number, color: string, power: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(14, 3.5, "#fff1e0", 3.6, 0, 12, 3); // warm overhead softbox
  box(3.2, 18, T.left, 5.0, -12, 0, 3); // coloured strip, left
  box(3.2, 18, T.right, 3.6, 12, 1, -1); // coloured strip, right
  box(12, 2.5, "#f0d3a1", 1.2, 0, -11, 6); // champagne bounce from below
  box(5, 5, "#ffffff", 2.6, 6, 5, 11); // small key, front right
  box(8, 8, T.back, 1.4, -4, 2, -12); // glow behind
  return s;
}

// Two light setups: "iris" (lilac and aqua, the current home page) and "warm" (champagne and ember).
const TONES = {
  iris: { left: "#a996ff", right: "#86e0ea", back: "#6d55f0", rim: "#9d8cff", fill: "#7fe3ee", body: "#d8d2ec", ringA: "#cbbfff", ringB: "#9fe7ef", moonGlow: "#3a2f55", halo: "#e7dcff", dust: "#d8ceff" },
  warm: { left: "#f2a86c", right: "#f4dcc0", back: "#8a4320", rim: "#f0a46a", fill: "#f6e3c8", body: "#e9dfd2", ringA: "#ecc9a3", ringB: "#f4dcc0", moonGlow: "#3a2414", halo: "#f2dcc4", dust: "#efd9bf" },
} as const;
export type PearlTone = keyof typeof TONES;

export function createPearl(host: HTMLElement, opts: { small: boolean; tone?: PearlTone; onReady?: () => void }): PearlHandle {
  const { small } = opts;
  const T = TONES[opts.tone ?? "iris"];
  const renderer = new WebGLRenderer({ antialias: !small, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.6 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = studioEnvironment(T);
  const env = pmrem.fromScene(room, 0.035).texture;
  // The studio is only needed to bake the reflections; free it straight away.
  room.traverse((o) => {
    const m = o as Mesh;
    m.geometry?.dispose?.();
    (m.material as MeshBasicMaterial | undefined)?.dispose?.();
  });
  scene.environment = env;
  scene.environmentIntensity = 1;

  const camera = new PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0, 7.2);

  // Coloured studio lights give the pearl a lilac rim and a warm champagne highlight.
  const key = new DirectionalLight(new Color("#ffe2bf"), 0.9);
  key.position.set(3, 4, 4);
  const rim = new DirectionalLight(new Color(T.rim), 2.2);
  rim.position.set(-4, -1.5, -3);
  const fill = new DirectionalLight(new Color(T.fill), 0.5);
  fill.position.set(-3, 3, 2);
  scene.add(key, rim, fill);

  const rig = new Group();
  scene.add(rig);

  // ---- The pearl ----
  const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.16 }, uFreq: { value: 0.7 } };
  const material = new MeshPhysicalMaterial({
    color: new Color(T.body),
    metalness: 0.5,
    roughness: 0.07,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: 1,
    iridescenceIOR: 1.42,
    iridescenceThicknessMinimum: 220,
    iridescenceThicknessMaximum: 820,
    envMapIntensity: 1.1,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uTime;\nuniform float uAmp;\nuniform float uFreq;\n${NOISE}`)
      // Displace along the normal, then rebuild the normal from two displaced neighbours.
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        {
          vec3 t = normalize(cross(objectNormal, abs(objectNormal.y) < .99 ? vec3(0.,1.,0.) : vec3(1.,0.,0.)));
          vec3 b = normalize(cross(objectNormal, t));
          float e = .012;
          vec3 p0 = pearlDisplace(position, objectNormal);
          vec3 p1 = pearlDisplace(position + t * e, normalize(position + t * e));
          vec3 p2 = pearlDisplace(position + b * e, normalize(position + b * e));
          objectNormal = normalize(cross(p1 - p0, p2 - p0));
        }`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = pearlDisplace(position, normalize(position));");
  };
  const geo = new IcosahedronGeometry(1.18, small ? 40 : 72);
  const pearl = new Mesh(geo, material);
  rig.add(pearl);

  // ---- Orbit rings and a small moon ----
  const ringMat = new MeshBasicMaterial({ color: new Color(T.ringA), transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false });
  const ringA = new Mesh(new TorusGeometry(1.92, 0.0055, 6, 320), ringMat);
  ringA.rotation.set(1.28, 0.18, 0.2);
  const ringB = new Mesh(new TorusGeometry(2.1, 0.0035, 6, 320), ringMat.clone());
  (ringB.material as MeshBasicMaterial).opacity = 0.28;
  (ringB.material as MeshBasicMaterial).color = new Color(T.ringB);
  ringB.rotation.set(1.05, -0.42, -0.35);
  const orbit = new Group();
  orbit.add(ringA, ringB);
  rig.add(orbit);

  const moon = new Mesh(
    new SphereGeometry(0.075, 32, 32),
    new MeshPhysicalMaterial({ color: new Color("#fff4e2"), metalness: 0.2, roughness: 0.2, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.3, emissive: new Color(T.moonGlow), emissiveIntensity: 0.6 }),
  );
  ringA.add(moon);
  const moonGlow = new Points(
    new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0]), 3)),
    new PointsMaterial({ size: 0.9, map: haloTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending, color: new Color(T.halo), opacity: 0.55 }),
  );
  moon.add(moonGlow);

  // ---- Light dust ----
  const count = small ? 220 : 520;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 2.4 + Math.random() * 3.8;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7;
    pos[i * 3 + 2] = r * Math.cos(ph) - 1.2;
  }
  const dustGeo = new BufferGeometry().setAttribute("position", new BufferAttribute(pos, 3));
  const dust = new Points(
    dustGeo,
    new PointsMaterial({ size: small ? 0.05 : 0.04, map: haloTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending, color: new Color(T.dust), opacity: 0.7, sizeAttenuation: true }),
  );
  scene.add(dust);

  // ---- Interaction state ----
  let scroll = 0;
  let px = 0, py = 0, tx = 0, ty = 0;
  const onPointer = (e: PointerEvent) => {
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  if (!small) window.addEventListener("pointermove", onPointer, { passive: true });

  const resize = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camera.aspect = w / h;
    // Keep the pearl a constant share of the frame's shorter side.
    camera.position.z = w / h < 0.9 ? 8.4 : 7.2;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  let visible = true;
  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  });
  io.observe(host);
  const onVis = () => {
    if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop);
  };
  document.addEventListener("visibilitychange", onVis);

  const start = performance.now();
  let last = start;
  let raf = 0;
  let readySent = false;

  function loop(now: number) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;
    const intro = Math.min(1, t / 1.8);
    const ease = 1 - Math.pow(1 - intro, 4);

    // Liquid settles from a big wobble into a slow breath.
    uniforms.uTime.value = t;
    uniforms.uAmp.value = 0.032 + (1 - ease) * 0.13 + scroll * 0.05;

    px += (tx - px) * Math.min(1, dt * 3);
    py += (ty - py) * Math.min(1, dt * 3);

    const s = (0.72 + ease * 0.28) * (1 - scroll * 0.18);
    rig.scale.setScalar(s);
    rig.rotation.y = px * 0.35 + scroll * 0.9;
    rig.rotation.x = py * 0.22 + scroll * 0.35;
    rig.position.y = scroll * 0.6;
    pearl.rotation.y = t * 0.12;
    orbit.rotation.z = t * 0.05;
    ringA.rotation.z = 0.2 + t * 0.32;
    moon.position.set(1.92, 0, 0);
    ringB.rotation.z = -0.35 - t * 0.18;
    dust.rotation.y = t * 0.02 + px * 0.08;
    dust.rotation.x = py * 0.05;

    renderer.render(scene, camera);
    if (!readySent) {
      readySent = true;
      opts.onReady?.();
    }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    setScroll(p: number) {
      scroll = Math.max(0, Math.min(1, p));
    },
    dispose() {
      cancelAnimationFrame(raf);
      raf = 0;
      visible = false;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as MeshBasicMaterial | MeshBasicMaterial[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => {
          x.map?.dispose();
          x.dispose();
        });
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
