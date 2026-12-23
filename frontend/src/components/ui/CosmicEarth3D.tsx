import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function create3DBook(coverHex: number, accentHex: number): THREE.Group {
  const book = new THREE.Group();

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.038, 0.21),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.22,
      roughness: 0.42,
    }),
  );
  book.add(pages);

  const coverMat = new THREE.MeshStandardMaterial({
    color: coverHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.28,
  });

  const topCover = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.011, 0.225), coverMat);
  topCover.position.y = 0.022;
  book.add(topCover);

  const bottomCover = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.011, 0.225), coverMat);
  bottomCover.position.y = -0.022;
  book.add(bottomCover);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.055, 0.225), coverMat);
  spine.position.x = -0.084;
  book.add(spine);

  return book;
}

/**
 * Photorealistic Three.js 3D Volumetric Planet Earth with Rayleigh Fresnel
 * atmospheric rim shader, surface relief bump mapping, directional sunlight,
 * compact Saturn orbital rings, 6 orbiting 3D books, and real inertia drag physics.
 */
export function CosmicEarth3D({ size = 340 }: { size?: number }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.3, 5.05);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio orbital sunlight + atmospheric scatter fill
    scene.add(new THREE.AmbientLight(0xc7d2fe, 0.72));

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 2.5);
    sunLight.position.set(5.5, 3.2, 4.8);
    scene.add(sunLight);

    const coolBounce = new THREE.DirectionalLight(0x60a5fa, 0.95);
    coolBounce.position.set(-4.5, -1.5, 2.5);
    scene.add(coolBounce);

    const violetRim = new THREE.PointLight(0xa855f7, 1.8, 18);
    violetRim.position.set(-3.2, 2.6, -2.5);
    scene.add(violetRim);

    const system = new THREE.Group();
    system.rotation.z = -0.18;
    scene.add(system);

    // 1. Photorealistic 3D Earth Sphere with relief bump & warm twilight city lights
    const loader = new THREE.TextureLoader();
    const earthTex = loader.load('/earth-texture.webp');
    earthTex.colorSpace = THREE.SRGBColorSpace;
    earthTex.anisotropy = 8;

    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1.04, 72, 72),
      new THREE.MeshStandardMaterial({
        map: earthTex,
        bumpMap: earthTex,
        bumpScale: 0.032,
        emissiveMap: earthTex,
        emissive: new THREE.Color(0xfde68a),
        emissiveIntensity: 0.28,
        roughness: 0.52,
        metalness: 0.1,
      }),
    );
    system.add(earth);

    // 2. Real Fresnel Atmospheric Rim Glow Shader (sky-blue to deep violet limb scatter)
    const atmoMaterial = new THREE.ShaderMaterial({
      uniforms: {
        c: { value: 0.48 },
        p: { value: 3.4 },
        glowColor: { value: new THREE.Color(0x60a5fa) },
        rimColor: { value: new THREE.Color(0xa855f7) },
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
          vec3 col = mix(glowColor, rimColor, clamp(fresnel * 1.4, 0.0, 1.0));
          gl_FragColor = vec4(col, fresnel * 0.85);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.14, 64, 64), atmoMaterial);
    system.add(atmo);

    // Subtle thin orbital cloud/haze sheen layer rotating independently
    const haze = new THREE.Mesh(
      new THREE.SphereGeometry(1.058, 48, 48),
      new THREE.MeshPhongMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.075,
        shininess: 35,
        depthWrite: false,
      }),
    );
    system.add(haze);

    // 3. Compact Saturn-style glowing orbital rings (kept intact)
    const ringSystem = new THREE.Group();
    ringSystem.rotation.x = 1.24;
    ringSystem.rotation.y = 0.2;
    system.add(ringSystem);

    const ringConfigs = [
      { inner: 1.24, outer: 1.27, color: 0xa78bfa, opacity: 0.52 },
      { inner: 1.33, outer: 1.352, color: 0x38bdf8, opacity: 0.46 },
      { inner: 1.42, outer: 1.445, color: 0xf59e0b, opacity: 0.42 },
    ];
    ringConfigs.forEach((rc) => {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(rc.inner, rc.outer, 96),
        new THREE.MeshBasicMaterial({
          color: rc.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: rc.opacity,
        }),
      );
      ringSystem.add(mesh);
    });

    // Subtle stardust orbital particles
    const starCount = 160;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const angle = (i / starCount) * Math.PI * 2 + Math.random() * 0.2;
      const r = 1.2 + Math.random() * 0.3;
      starPositions[i * 3] = Math.cos(angle) * r;
      starPositions[i * 3 + 1] = Math.sin(angle) * r;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    ringSystem.add(
      new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfde68a, size: 0.022, transparent: true, opacity: 0.8 })),
    );

    // 4. Six 3D volumetric books orbiting on the Saturn rings
    const bookColors: [number, number][] = [
      [0x7c3aed, 0xa78bfa],
      [0xec4899, 0xf472b6],
      [0x0ea5e9, 0x38bdf8],
      [0xf59e0b, 0xfbbf24],
      [0x14b8a6, 0x2dd4bf],
      [0x6366f1, 0x818cf8],
    ];

    const orbitingBooks = bookColors.map(([cover, accent], idx) => {
      const mesh = create3DBook(cover, accent);
      const orbitRadius = 1.28 + (idx % 3) * 0.082;
      const angle = (idx / bookColors.length) * Math.PI * 2;
      const speed = 0.0055 + (idx % 2) * 0.002;
      ringSystem.add(mesh);
      return { mesh, orbitRadius, angle, speed, phase: idx * 1.1 };
    });

    // Rotational physics state (grab & spin with real inertia)
    let velY = 0.0048;
    let velX = 0;
    const baseVelY = 0.0048;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let t = 0;
    let rafId = 0;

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
      velY = dx * 0.008;
      velX = dy * 0.006;
      system.rotation.y += velY;
      system.rotation.x = Math.max(-0.8, Math.min(0.8, system.rotation.x + velX));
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

    const animate = () => {
      t += 0.016;
      if (!dragging) {
        system.rotation.y += velY;
        system.rotation.x = Math.max(-0.8, Math.min(0.8, system.rotation.x + velX));
        velY += (baseVelY - velY) * 0.03;
        velX *= 0.92;
        system.rotation.x += (0.08 - system.rotation.x) * 0.02;
      }

      earth.rotation.y += 0.0028;
      haze.rotation.y += 0.0042;
      system.position.y = Math.sin(t * 1.1) * 0.055;

      orbitingBooks.forEach((b) => {
        b.angle += b.speed + Math.abs(velY) * 0.3;
        b.mesh.position.set(
          Math.cos(b.angle) * b.orbitRadius,
          Math.sin(b.angle) * b.orbitRadius,
          Math.sin(t * 1.7 + b.phase) * 0.06,
        );
        b.mesh.rotation.x = Math.PI * 0.5 + Math.sin(t + b.phase) * 0.25;
        b.mesh.rotation.z = b.angle + Math.PI * 0.5;
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointercancel', onPointerUp);
      earthTex.dispose();
      atmoMaterial.dispose();
      renderer.dispose();
    };
  }, [size]);

  return (
    <div
      ref={mountRef}
      style={{ width: size, height: size }}
      title="Grab & spin the 3D Earth!"
      className="select-none"
    />
  );
}
