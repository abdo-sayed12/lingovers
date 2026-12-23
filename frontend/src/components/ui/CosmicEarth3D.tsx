import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function createPaperEdgesTexture(compact: boolean): THREE.CanvasTexture {
  const w = compact ? 128 : 256;
  const h = compact ? 64 : 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7decb';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const shade = 212 + Math.floor(Math.sin(y * 1.7) * 14);
      ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 22})`;
      ctx.fillRect(0, y, w, 1);
    }
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(60,42,24,0.22)');
    grad.addColorStop(0.15, 'rgba(60,42,24,0)');
    grad.addColorStop(0.85, 'rgba(60,42,24,0)');
    grad.addColorStop(1, 'rgba(60,42,24,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLeatherCoverTextures(baseHex: string, compact: boolean, goldHex = '#d4af37'): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const s = compact ? 128 : 256;
  const sc = s / 256;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = s;
  mapCanvas.height = s;
  const mctx = mapCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = s;
  bumpCanvas.height = s;
  const bctx = bumpCanvas.getContext('2d');

  if (mctx && bctx) {
    mctx.fillStyle = baseHex;
    mctx.fillRect(0, 0, s, s);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, s, s);

    const dots = compact ? 1100 : 3200;
    for (let i = 0; i < dots; i += 1) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const sz = 1 + Math.random() * 1.5;
      const bright = Math.random() > 0.5;
      mctx.fillStyle = bright ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
      mctx.fillRect(x, y, sz, sz);
      bctx.fillStyle = bright ? '#9a9a9a' : '#646464';
      bctx.fillRect(x, y, sz, sz);
    }

    const crease = mctx.createLinearGradient(0, 0, 32 * sc, 0);
    crease.addColorStop(0, 'rgba(0,0,0,0.35)');
    crease.addColorStop(0.55, 'rgba(0,0,0,0.12)');
    crease.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = crease;
    mctx.fillRect(0, 0, 32 * sc, s);

    mctx.strokeStyle = goldHex;
    mctx.globalAlpha = 0.65;
    mctx.lineWidth = Math.max(1.5, 3 * sc);
    mctx.strokeRect(22 * sc, 18 * sc, 212 * sc, 220 * sc);
    mctx.lineWidth = Math.max(1, 1.5 * sc);
    mctx.strokeRect(30 * sc, 26 * sc, 196 * sc, 204 * sc);

    mctx.fillStyle = goldHex;
    mctx.globalAlpha = 0.72;
    mctx.fillRect(72 * sc, 74 * sc, 112 * sc, Math.max(2, 5 * sc));
    mctx.globalAlpha = 0.48;
    mctx.fillRect(92 * sc, 90 * sc, 72 * sc, Math.max(1.5, 3 * sc));
    mctx.globalAlpha = 1;

    bctx.strokeStyle = '#383838';
    bctx.lineWidth = Math.max(1.5, 3 * sc);
    bctx.strokeRect(22 * sc, 18 * sc, 212 * sc, 220 * sc);
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, bumpMap };
}

function createPlanetaryRingTexture(compact: boolean): THREE.CanvasTexture {
  const size = compact ? 256 : 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const maxR = size / 2;
    ctx.clearRect(0, 0, size, size);

    for (let r = Math.floor(maxR * 0.68); r < maxR; r += 1) {
      const t = (r - maxR * 0.68) / (maxR * 0.32);
      const edgeFade = Math.sin(t * Math.PI);
      const gap = Math.abs(t - 0.62) < 0.045 ? 0.14 : 1.0;
      const subGap = Math.abs(t - 0.31) < 0.02 ? 0.35 : 1.0;
      const ripple = 0.55 + 0.3 * Math.sin(t * 42) + 0.15 * Math.cos(t * 95);
      const alpha = Math.max(0, Math.min(0.46, edgeFade * ripple * gap * subGap * 0.42));

      const red = Math.round(196 + t * 38);
      const green = Math.round(186 + t * 24);
      const blue = Math.round(176 + (1 - t) * 42);

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRealistic3DBook(
  coverColorHex: string,
  paperTex: THREE.CanvasTexture,
  ribbonHex: number,
  compact: boolean,
  disposables: { dispose: () => void }[],
): THREE.Group {
  const book = new THREE.Group();

  const { map: coverMap, bumpMap: coverBump } = createLeatherCoverTextures(coverColorHex, compact);
  disposables.push(coverMap, coverBump);

  const pageMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.9,
    metalness: 0.0,
  });
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.036, 0.204), pageMat);
  pages.position.x = 0.004;
  book.add(pages);

  const coverMat = new THREE.MeshStandardMaterial({
    map: coverMap,
    bumpMap: coverBump,
    bumpScale: 0.008,
    roughness: 0.76,
    metalness: 0.08,
  });

  const topBoard = new THREE.Mesh(new THREE.BoxGeometry(0.174, 0.0075, 0.22), coverMat);
  topBoard.position.y = 0.021;
  book.add(topBoard);

  const bottomBoard = new THREE.Mesh(new THREE.BoxGeometry(0.174, 0.0075, 0.22), coverMat);
  bottomBoard.position.y = -0.021;
  book.add(bottomBoard);

  const spineSegs = compact ? 10 : 16;
  const spineGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.22, spineSegs, 1, false, Math.PI * 0.5, Math.PI);
  spineGeo.rotateX(Math.PI / 2);
  const spine = new THREE.Mesh(spineGeo, coverMat);
  spine.position.x = -0.084;
  book.add(spine);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.3,
    metalness: 0.88,
  });
  [-0.072, 0, 0.072].forEach((zPos) => {
    const ribGeo = new THREE.CylinderGeometry(0.0265, 0.0265, 0.007, 10, 1, false, Math.PI * 0.55, Math.PI * 0.9);
    ribGeo.rotateX(Math.PI / 2);
    const rib = new THREE.Mesh(ribGeo, goldMat);
    rib.position.set(-0.084, 0, zPos);
    book.add(rib);
    disposables.push(ribGeo);
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonHex,
    roughness: 0.6,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.042), ribbonMat);
  ribbon.position.set(0.02, -0.002, 0.116);
  ribbon.rotation.x = Math.PI * 0.45;
  ribbon.rotation.z = 0.12;
  book.add(ribbon);

  disposables.push(pageMat, coverMat, goldMat, ribbonMat, spineGeo);
  return book;
}

/**
 * High-Refresh-Rate (60Hz–144Hz delta-time) 3D Photorealistic Earth with
 * adaptive mobile/desktop LOD, IntersectionObserver auto-pause, natural
 * planetary dust rings, and 6 leather-bound hardcover books.
 */
export function CosmicEarth3D({ size = 340 }: { size?: number }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const compact = size < 210 || window.innerWidth < 768;
    const disposables: { dispose: () => void }[] = [];

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.32, 5.08);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !compact,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.5));
    renderer.setSize(size, size);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.78));

    const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.75);
    sunLight.position.set(5.5, 3.6, 4.8);
    scene.add(sunLight);

    const coolBounce = new THREE.DirectionalLight(0x7dd3fc, 0.9);
    coolBounce.position.set(-4.5, -1.8, 2.6);
    scene.add(coolBounce);

    const warmRim = new THREE.PointLight(0xfde68a, 1.4, 16);
    warmRim.position.set(-2.8, 2.4, -2.5);
    scene.add(warmRim);

    const system = new THREE.Group();
    system.rotation.z = -0.17;
    scene.add(system);

    const loader = new THREE.TextureLoader();
    const earthTex = loader.load(compact ? '/earth-texture-512.webp' : '/earth-texture.webp');
    earthTex.colorSpace = THREE.SRGBColorSpace;
    earthTex.anisotropy = compact ? 2 : 6;
    disposables.push(earthTex);

    const sphereSegs = compact ? 36 : 56;
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1.04, sphereSegs, sphereSegs),
      new THREE.MeshStandardMaterial({
        map: earthTex,
        bumpMap: earthTex,
        bumpScale: 0.032,
        emissiveMap: earthTex,
        emissive: new THREE.Color(0xfde68a),
        emissiveIntensity: 0.24,
        roughness: 0.54,
        metalness: 0.08,
      }),
    );
    system.add(earth);

    const atmoMaterial = new THREE.ShaderMaterial({
      uniforms: {
        c: { value: 0.48 },
        p: { value: 3.5 },
        glowColor: { value: new THREE.Color(0x60a5fa) },
        rimColor: { value: new THREE.Color(0x93c5fd) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float c;
        uniform float p;
        uniform vec3 glowColor;
        uniform vec3 rimColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(max(0.0, c - dot(vNormal, vViewDir)), p);
          vec3 col = mix(glowColor, rimColor, clamp(fresnel * 1.3, 0.0, 1.0));
          gl_FragColor = vec4(col, fresnel * 0.78);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    disposables.push(atmoMaterial);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.135, compact ? 28 : 48, compact ? 28 : 48), atmoMaterial);
    system.add(atmo);

    const haze = new THREE.Mesh(
      new THREE.SphereGeometry(1.056, compact ? 24 : 40, compact ? 24 : 40),
      new THREE.MeshPhongMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.065,
        shininess: 30,
        depthWrite: false,
      }),
    );
    system.add(haze);

    const ringSystem = new THREE.Group();
    ringSystem.rotation.x = 1.24;
    ringSystem.rotation.y = 0.2;
    system.add(ringSystem);

    const ringTex = createPlanetaryRingTexture(compact);
    disposables.push(ringTex);

    const dustRingMat = new THREE.MeshStandardMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.82,
      roughness: 0.85,
      metalness: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dustRing = new THREE.Mesh(new THREE.PlaneGeometry(3.04, 3.04), dustRingMat);
    ringSystem.add(dustRing);
    disposables.push(dustRingMat);

    const filamentSpecs = [
      { inner: 1.255, outer: 1.264, color: 0xe2c792, opacity: 0.34 },
      { inner: 1.415, outer: 1.423, color: 0xcbd5e1, opacity: 0.26 },
    ];
    filamentSpecs.forEach((f) => {
      const fMat = new THREE.MeshStandardMaterial({
        color: f.color,
        roughness: 0.35,
        metalness: 0.82,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: f.opacity,
        depthWrite: false,
      });
      ringSystem.add(new THREE.Mesh(new THREE.RingGeometry(f.inner, f.outer, compact ? 64 : 112), fMat));
      disposables.push(fMat);
    });

    const dustCount = compact ? 100 : 200;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const angle = (i / dustCount) * Math.PI * 2 + Math.random() * 0.25;
      const r = 1.18 + Math.random() * 0.34;
      dustPositions[i * 3] = Math.cos(angle) * r;
      dustPositions[i * 3 + 1] = Math.sin(angle) * r;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.055;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustPointsMat = new THREE.PointsMaterial({
      color: 0xf5e6c8,
      size: 0.017,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    ringSystem.add(new THREE.Points(dustGeo, dustPointsMat));
    disposables.push(dustGeo, dustPointsMat);

    const paperTex = createPaperEdgesTexture(compact);
    disposables.push(paperTex);

    const bookBindings: { cover: string; ribbon: number; scale: number }[] = [
      { cover: '#4c1622', ribbon: 0xd4af37, scale: 1.04 },
      { cover: '#172846', ribbon: 0xb91c1c, scale: 0.96 },
      { cover: '#1a3a30', ribbon: 0xeab308, scale: 1.0 },
      { cover: '#3f2618', ribbon: 0xd97706, scale: 0.94 },
      { cover: '#272936', ribbon: 0xc084fc, scale: 1.02 },
      { cover: '#5c3c1e', ribbon: 0x991b1b, scale: 0.92 },
    ];

    const orbitingBooks = bookBindings.map((binding, idx) => {
      const mesh = createRealistic3DBook(binding.cover, paperTex, binding.ribbon, compact, disposables);
      mesh.scale.setScalar(binding.scale);
      const orbitRadius = 1.26 + (idx % 3) * 0.075;
      const angle = (idx / bookBindings.length) * Math.PI * 2;
      const speed = 0.28 + (idx % 2) * 0.1; // rad/sec (frame-rate independent!)
      ringSystem.add(mesh);
      return { mesh, orbitRadius, angle, speed, phase: idx * 1.15 };
    });

    // Delta-time physics (silky smooth at 60Hz, 90Hz, 120Hz, 144Hz)
    let velY = 0.27;
    let velX = 0;
    const baseVelY = 0.27;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let elapsed = 0;
    let lastNow = performance.now();
    let rafId = 0;
    let isVisible = true;

    const domEl = renderer.domElement;
    domEl.style.cursor = 'grab';
    domEl.style.touchAction = 'none';

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      domEl.style.cursor = 'grabbing';
      domEl.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.48;
      velX = dy * 0.36;
      system.rotation.y += dx * 0.008;
      system.rotation.x = Math.max(-0.8, Math.min(0.8, system.rotation.x + dy * 0.006));
    };

    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      domEl.style.cursor = 'grab';
      try {
        domEl.releasePointerCapture(e.pointerId);
      } catch {}
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointercancel', onPointerUp);

    const animate = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      if (!dragging) {
        system.rotation.y += velY * dt;
        system.rotation.x = Math.max(-0.8, Math.min(0.8, system.rotation.x + velX * dt));
        const damp = 1 - Math.exp(-2.2 * dt);
        velY += (baseVelY - velY) * damp;
        velX *= Math.exp(-5.0 * dt);
        system.rotation.x += (0.08 - system.rotation.x) * (1 - Math.exp(-1.5 * dt));
      }

      earth.rotation.y += 0.16 * dt;
      haze.rotation.y += 0.24 * dt;
      dustRing.rotation.z += 0.05 * dt;
      system.position.y = Math.sin(elapsed * 1.05) * 0.05;

      orbitingBooks.forEach((b) => {
        b.angle += (b.speed + Math.abs(velY) * 0.25) * dt;
        b.mesh.position.set(
          Math.cos(b.angle) * b.orbitRadius,
          Math.sin(b.angle) * b.orbitRadius,
          Math.sin(elapsed * 1.5 + b.phase) * 0.05,
        );
        b.mesh.rotation.x = Math.PI * 0.48 + Math.sin(elapsed * 0.9 + b.phase) * 0.22;
        b.mesh.rotation.z = b.angle + Math.PI * 0.5;
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    // Auto-pause WebGL loop whenever scrolled out of view -> massive battery & FPS gain
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        isVisible = visible;
        if (visible && rafId === 0) {
          lastNow = performance.now();
          rafId = requestAnimationFrame(animate);
        }
      },
      { rootMargin: '120px' },
    );
    io.observe(container);

    rafId = requestAnimationFrame(animate);

    return () => {
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointercancel', onPointerUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [size]);

  return (
    <div
      ref={mountRef}
      style={{ width: size, height: size, contain: 'strict', willChange: 'transform' }}
      title="Grab & spin the 3D Earth!"
      className="select-none"
    />
  );
}
