import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function create3DBook(coverHex: number, accentHex: number): THREE.Group {
  const book = new THREE.Group();

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.038, 0.21),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.3,
      roughness: 0.35,
    }),
  );
  book.add(pages);

  const coverMat = new THREE.MeshStandardMaterial({
    color: coverHex,
    emissive: accentHex,
    emissiveIntensity: 0.4,
    roughness: 0.28,
    metalness: 0.25,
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
 * True Three.js 3D Volumetric Planet Earth wrapped with our high-detail
 * cosmic night-Earth texture + compact Saturn orbital rings + 6 orbiting 3D books
 * sized cleanly so rings & books hug the globe without overlapping nearby learners.
 */
export function CosmicEarth3D({ size = 320 }: { size?: number }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.32, 5.1);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Rich cosmic lighting
    scene.add(new THREE.AmbientLight(0xd8b4fe, 1.35));
    const keyLight = new THREE.PointLight(0x93c5fd, 2.8, 20);
    keyLight.position.set(4, 3, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xf472b6, 2.4, 20);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    const system = new THREE.Group();
    system.rotation.z = -0.18;
    scene.add(system);

    // 1. High-detail 3D Earth Sphere using our generated cosmic holographic map texture
    const loader = new THREE.TextureLoader();
    const earthTex = loader.load('/earth-texture.webp');
    earthTex.colorSpace = THREE.SRGBColorSpace;
    earthTex.anisotropy = 8;

    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 64, 64),
      new THREE.MeshStandardMaterial({
        map: earthTex,
        emissiveMap: earthTex,
        emissive: new THREE.Color(0xc4b5fd),
        emissiveIntensity: 0.42,
        roughness: 0.38,
        metalness: 0.15,
      }),
    );
    system.add(earth);

    // 2. Subtle atmospheric glow shell
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(1.08, 48, 48),
      new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
        transparent: true,
        opacity: 0.16,
        side: THREE.BackSide,
      }),
    );
    system.add(atmo);

    // 3. Compact Saturn-style glowing orbital rings (tightly hugging the Earth)
    const ringSystem = new THREE.Group();
    ringSystem.rotation.x = 1.24;
    ringSystem.rotation.y = 0.2;
    system.add(ringSystem);

    const ringConfigs = [
      { inner: 1.22, outer: 1.255, color: 0xa78bfa, opacity: 0.55 },
      { inner: 1.31, outer: 1.335, color: 0x38bdf8, opacity: 0.48 },
      { inner: 1.40, outer: 1.43, color: 0xf472b6, opacity: 0.45 },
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

    // Compact stardust ring particles
    const starCount = 180;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const angle = (i / starCount) * Math.PI * 2 + Math.random() * 0.2;
      const r = 1.18 + Math.random() * 0.3;
      starPositions[i * 3] = Math.cos(angle) * r;
      starPositions[i * 3 + 1] = Math.sin(angle) * r;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.09;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    ringSystem.add(
      new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfde68a, size: 0.026, transparent: true, opacity: 0.85 })),
    );

    // 4. Six compact 3D volumetric books orbiting tightly on the Saturn rings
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
      const orbitRadius = 1.26 + (idx % 3) * 0.085;
      const angle = (idx / bookColors.length) * Math.PI * 2;
      const speed = 0.0055 + (idx % 2) * 0.002;
      ringSystem.add(mesh);
      return { mesh, orbitRadius, angle, speed, phase: idx * 1.1 };
    });

    // Rotational physics state (grab & spin with inertia)
    let velY = 0.005;
    let velX = 0;
    const baseVelY = 0.005;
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
      } catch { }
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

      earth.rotation.y += 0.003;
      system.position.y = Math.sin(t * 1.1) * 0.06;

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
