import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useReducedMotion, useScroll } from 'framer-motion';
import { cn } from '@/lib/utils';

const coverVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const coverFragmentShader = `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageResolution;
  uniform float uDissolve;
  uniform vec2 uCenter;
  uniform float uTime;
  uniform float uGrayscale;
  uniform float uEdgeIntensity;
  uniform float uEdgeBrightness;
  varying vec2 vUv;

  mat3 sobelX = mat3(
    -1.0, 0.0, 1.0,
    -2.0, 0.0, 2.0,
    -1.0, 0.0, 1.0
  );

  mat3 sobelY = mat3(
    -1.0, -2.0, -1.0,
     0.0,  0.0,  0.0,
     1.0,  2.0,  1.0
  );

  float getLuminance(vec3 color) {
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  float sobel(sampler2D tex, vec2 uv, vec2 texelSize) {
    float gx = 0.0;
    float gy = 0.0;
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 offset = vec2(float(i), float(j)) * texelSize;
        float lum = getLuminance(texture2D(tex, uv + offset).rgb);
        gx += lum * sobelX[i + 1][j + 1];
        gy += lum * sobelY[i + 1][j + 1];
      }
    }
    return sqrt(gx * gx + gy * gy);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p * frequency);
      amplitude *= 0.5;
      frequency *= 2.0;
    }
    return value;
  }

  void main() {
    vec2 ratio = vec2(
      min((uResolution.x / uResolution.y) / (uImageResolution.x / uImageResolution.y), 1.0),
      min((uResolution.y / uResolution.x) / (uImageResolution.y / uImageResolution.x), 1.0)
    );

    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );

    vec4 texColor = texture2D(uTexture, uv);
    float gray = getLuminance(texColor.rgb);
    texColor.rgb = mix(texColor.rgb, vec3(gray), uGrayscale);

    vec2 centeredUv = vUv - uCenter;
    float aspect = uResolution.x / uResolution.y;
    centeredUv.x *= aspect;
    float dist = length(centeredUv);
    float angle = atan(centeredUv.y, centeredUv.x);

    float noiseScale = 6.0;
    vec2 pixelatedUv = floor(vUv * uResolution / noiseScale) * noiseScale / uResolution;
    float blockNoise = fbm(pixelatedUv * 100.0) * 0.15;
    float angularNoise = fbm(vec2(angle * 5.0, 0.0)) * 0.15;
    float noisyDist = dist + blockNoise + angularNoise;

    float maxDist = length(vec2(aspect * 0.5, 0.5));
    float normalizedDist = noisyDist / maxDist;
    float dissolveThreshold = uDissolve * 1.5;

    vec2 texelSize = 1.0 / uResolution;
    float edge = clamp(pow(sobel(uTexture, uv, texelSize), 0.7) * 2.0, 0.0, 1.0);
    float dissolveMask = smoothstep(dissolveThreshold - 0.03, dissolveThreshold, normalizedDist);

    vec3 edgeColor = vec3(0.96, 0.86, 1.0);
    vec3 baseColor = mix(texColor.rgb, vec3(0.035, 0.027, 0.078), uGrayscale);
    vec3 finalColor = baseColor + edgeColor * (edge * uEdgeIntensity * 2.0 * (1.0 + uGrayscale * 3.0)) * uEdgeBrightness;

    float edgeZoneWidth = 0.15 * (1.0 - uDissolve) + 0.02;
    float edgeZone =
      smoothstep(dissolveThreshold - edgeZoneWidth, dissolveThreshold - edgeZoneWidth + 0.04, normalizedDist) *
      smoothstep(dissolveThreshold + 0.02, dissolveThreshold - 0.02, normalizedDist);
    float sparkle = hash(floor(vUv * uResolution / 4.0)) * edgeZone;
    float edgeBrightness = (1.0 - uDissolve) * uEdgeBrightness * (1.0 + uGrayscale * 2.0);
    finalColor += vec3(1.0, 0.85, 0.45) * (sparkle * 3.0 * edgeBrightness);

    gl_FragColor = vec4(finalColor, dissolveMask * texColor.a);
  }
`;

const coverFragmentShaderReverse = `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageResolution;
  uniform float uEdgeIntensity;
  uniform float uDarkness;
  uniform float uGrayscale;
  varying vec2 vUv;

  mat3 sobelX = mat3(
    -1.0, 0.0, 1.0,
    -2.0, 0.0, 2.0,
    -1.0, 0.0, 1.0
  );

  mat3 sobelY = mat3(
    -1.0, -2.0, -1.0,
     0.0,  0.0,  0.0,
     1.0,  2.0,  1.0
  );

  float getLuminance(vec3 color) {
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  float sobel(sampler2D tex, vec2 uv, vec2 texelSize) {
    float gx = 0.0;
    float gy = 0.0;
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 offset = vec2(float(i), float(j)) * texelSize;
        float lum = getLuminance(texture2D(tex, uv + offset).rgb);
        gx += lum * sobelX[i + 1][j + 1];
        gy += lum * sobelY[i + 1][j + 1];
      }
    }
    return sqrt(gx * gx + gy * gy);
  }

  void main() {
    vec2 ratio = vec2(
      min((uResolution.x / uResolution.y) / (uImageResolution.x / uImageResolution.y), 1.0),
      min((uResolution.y / uResolution.x) / (uImageResolution.y / uImageResolution.x), 1.0)
    );

    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );

    vec4 texColor = texture2D(uTexture, uv);
    float gray = getLuminance(texColor.rgb);
    texColor.rgb = mix(texColor.rgb, vec3(gray), uGrayscale);

    vec2 texelSize = 1.0 / uResolution;
    float edge = clamp(pow(sobel(uTexture, uv, texelSize), 0.7) * 2.0, 0.0, 1.0);
    vec3 edgeColor = vec3(0.85, 0.75, 1.0);

    vec3 baseColor = mix(texColor.rgb, vec3(0.035, 0.027, 0.078), uDarkness);
    baseColor += edgeColor * (edge * uEdgeIntensity * 2.0);
    gl_FragColor = vec4(clamp(baseColor, 0.0, 1.0), texColor.a);
  }
`;

export interface ScrollDissolveRevealProps {
  imageFront: string;
  imageBack: string;
  titleFront?: string;
  titleBack?: string;
  subtitleFront?: string;
  subtitleBack?: string;
  className?: string;
  containerClassName?: string;
}

/**
 * Scroll-driven Sobel-Edge + FBM Pixel-Dissolve WebGL Transition.
 * Renders on-demand strictly when scrollYProgress changes (zero idle GPU burn).
 */
export function ScrollDissolveReveal({
  imageFront,
  imageBack,
  titleFront,
  titleBack,
  subtitleFront,
  subtitleBack,
  className,
  containerClassName,
}: ScrollDissolveRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  useEffect(() => {
    if (prefersReduced) return;
    const host = canvasHostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x090714, 1);

    const resize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      uniforms1.uResolution.value.set(w, h);
      uniforms2.uResolution.value.set(w, h);
    };

    const loader = new THREE.TextureLoader();
    const tex1 = loader.load(imageFront, () => {
      uniforms1.uImageResolution.value.set(tex1.image.width || 1280, tex1.image.height || 720);
      renderForProgress(scrollYProgress.get());
    });
    const tex2 = loader.load(imageBack, () => {
      uniforms2.uImageResolution.value.set(tex2.image.width || 1280, tex2.image.height || 720);
      renderForProgress(scrollYProgress.get());
    });
    tex1.colorSpace = THREE.SRGBColorSpace;
    tex2.colorSpace = THREE.SRGBColorSpace;

    const uniforms1 = {
      uTexture: { value: tex1 },
      uResolution: { value: new THREE.Vector2(host.clientWidth || 1280, host.clientHeight || 720) },
      uImageResolution: { value: new THREE.Vector2(1280, 720) },
      uDissolve: { value: 0.0 },
      uCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0.0 },
      uGrayscale: { value: 0.0 },
      uEdgeIntensity: { value: 0.0 },
      uEdgeBrightness: { value: 1.0 },
    };

    const uniforms2 = {
      uTexture: { value: tex2 },
      uResolution: { value: new THREE.Vector2(host.clientWidth || 1280, host.clientHeight || 720) },
      uImageResolution: { value: new THREE.Vector2(1280, 720) },
      uEdgeIntensity: { value: 0.6 },
      uDarkness: { value: 1.0 },
      uGrayscale: { value: 1.0 },
    };

    const matBack = new THREE.ShaderMaterial({
      vertexShader: coverVertexShader,
      fragmentShader: coverFragmentShaderReverse,
      uniforms: uniforms2,
      transparent: true,
    });
    const matFront = new THREE.ShaderMaterial({
      vertexShader: coverVertexShader,
      fragmentShader: coverFragmentShader,
      uniforms: uniforms1,
      transparent: true,
    });

    const planeGeo = new THREE.PlaneGeometry(2, 2);
    const meshBack = new THREE.Mesh(planeGeo, matBack);
    meshBack.position.z = -0.1;
    const meshFront = new THREE.Mesh(planeGeo, matFront);
    scene.add(meshBack, meshFront);

    host.innerHTML = '';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const renderForProgress = (progress: number) => {
      const p = Math.max(0, Math.min(1, progress));
      uniforms1.uDissolve.value = p;
      uniforms1.uGrayscale.value = Math.min(1.0, p / 0.4);
      uniforms1.uEdgeIntensity.value = p * 0.5;
      uniforms1.uEdgeBrightness.value = 1.0 - p;

      const accel = Math.min(1.0, p * 1.1);
      uniforms2.uEdgeIntensity.value = 0.6 * (1.0 - accel);
      uniforms2.uDarkness.value = 1.0 - accel;
      uniforms2.uGrayscale.value = 1.0 - accel;

      renderer.render(scene, camera);
    };

    resize();
    renderForProgress(scrollYProgress.get());

    const unsub = scrollYProgress.on('change', (v) => {
      renderForProgress(v);
    });
    window.addEventListener('resize', resize);

    return () => {
      unsub();
      window.removeEventListener('resize', resize);
      planeGeo.dispose();
      matFront.dispose();
      matBack.dispose();
      tex1.dispose();
      tex2.dispose();
      renderer.dispose();
    };
  }, [imageFront, imageBack, prefersReduced, scrollYProgress]);

  if (prefersReduced) {
    return (
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-white/10">
        <img src={imageBack} alt={titleBack || 'LingoVerse immersion'} className="h-[360px] w-full object-cover" />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn('relative h-[220vh] w-full', containerClassName)}>
      <div className={cn('sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden px-4 py-6 lg:px-8', className)}>
        <div className="relative h-[78vh] w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white/15 bg-[#090714] shadow-2xl shadow-black/70">
          <div ref={canvasHostRef} className="h-full w-full" />

          {/* Subtle gradient scrim + dual-phase editorial captions */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090714]/90 via-transparent to-[#090714]/40" />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center p-6 text-center sm:p-10">
            {titleFront && (
              <div className="mb-1 text-xs font-bold uppercase tracking-widest text-amber-300">
                {titleFront}
              </div>
            )}
            {titleBack && (
              <h2 className="font-impact text-2xl font-extrabold text-white sm:text-4xl">
                {titleBack}
              </h2>
            )}
            {(subtitleFront || subtitleBack) && (
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-200 sm:text-sm">
                {subtitleBack || subtitleFront}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
