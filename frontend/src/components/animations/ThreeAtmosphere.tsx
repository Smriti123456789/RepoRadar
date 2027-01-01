import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "../../hooks/useReducedMotion";

/**
 * Scroll-reactive 3D Three.js particle morph engine:
 *   0.00 -> 0.25 (Scene 1): Calm drifting atmospheric studio dust
 *   0.25 -> 0.58 (Scene 2): Turbulent expanding swarm (codebase chaos)
 *   0.58 -> 0.85 (Scene 3-4): Converges into a structured 3D architecture lattice
 */
export function ThreeAtmosphere() {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    if (!container || reducedMotion) return;

    const isMobile = window.innerWidth < 640;
    const particleCount = isMobile ? 192 : 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      58,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.z = 13;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const calmPos = new Float32Array(particleCount * 3);
    const chaosPos = new Float32Array(particleCount * 3);
    const gridPos = new Float32Array(particleCount * 3);
    const currentPos = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const palette = [
      new THREE.Color("#38D9F5"), // electric cyan
      new THREE.Color("#7EE8FF"), // ice cyan highlight
      new THREE.Color("#FF2E9F"), // hot neon pink
      new THREE.Color("#FF62BA"), // bright rose highlight
    ];

    const cols = isMobile ? 8 : 12;
    const rows = isMobile ? 6 : 8;
    const layers = Math.max(1, Math.ceil(particleCount / (cols * rows)));

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;

      // State 1: Calm ambient room dust
      calmPos[i3] = (Math.random() - 0.5) * 26;
      calmPos[i3 + 1] = (Math.random() - 0.5) * 16;
      calmPos[i3 + 2] = (Math.random() - 0.5) * 14;

      // State 2: Turbulent expanding radial burst (chaos)
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 5 + Math.random() * 11;
      chaosPos[i3] = Math.sin(phi) * Math.cos(theta) * radius * 1.4;
      chaosPos[i3 + 1] = Math.sin(phi) * Math.sin(theta) * radius;
      chaosPos[i3 + 2] = Math.cos(phi) * radius * 0.9;

      // State 3: Structured 3D architecture lattice
      const layer = Math.floor(i / (cols * rows));
      const rem = i % (cols * rows);
      const row = Math.floor(rem / cols);
      const col = rem % cols;
      gridPos[i3] = (col - (cols - 1) / 2) * 1.65;
      gridPos[i3 + 1] = (row - (rows - 1) / 2) * 1.25;
      gridPos[i3 + 2] = (layer - (layers - 1) / 2) * 2.1;

      currentPos[i3] = calmPos[i3];
      currentPos[i3 + 1] = calmPos[i3 + 1];
      currentPos[i3 + 2] = calmPos[i3 + 2];

      const c = palette[i % palette.length];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    const geometry = new THREE.BufferGeometry();
    const positionAttr = new THREE.BufferAttribute(currentPos, 3);
    geometry.setAttribute("position", positionAttr);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: isMobile ? 0.11 : 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // Dual counter-rotating cyan & neon-pink rings during transformation
    const ringGeo = new THREE.RingGeometry(4.6, 4.7, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38d9f5,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    scene.add(ring);

    const pinkRingGeo = new THREE.RingGeometry(5.1, 5.18, 96);
    const pinkRingMat = new THREE.MeshBasicMaterial({
      color: 0xff2e9f,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const pinkRing = new THREE.Mesh(pinkRingGeo, pinkRingMat);
    scene.add(pinkRing);

    let scrollRatio = 0;
    let smoothedScroll = 0;

    const onScroll = () => {
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollRatio = Math.min(1, Math.max(0, window.scrollY / max));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const onResize = () => {
      if (!container) return;
      camera.aspect =
        container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const smoothstep = (edge0: number, edge1: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      smoothedScroll += (scrollRatio - smoothedScroll) * 0.08;

      const chaosMix = smoothstep(0.14, 0.36, smoothedScroll);
      const gridMix = smoothstep(0.5, 0.78, smoothedScroll);

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        // Blend calm -> chaos -> structured lattice
        const cx = calmPos[i3] + (chaosPos[i3] - calmPos[i3]) * chaosMix;
        const cy = calmPos[i3 + 1] + (chaosPos[i3 + 1] - calmPos[i3 + 1]) * chaosMix;
        const cz = calmPos[i3 + 2] + (chaosPos[i3 + 2] - calmPos[i3 + 2]) * chaosMix;

        const drift = (1 - gridMix) * Math.sin(t * 0.6 + i * 0.17) * 0.16;

        currentPos[i3] = cx + (gridPos[i3] - cx) * gridMix + drift;
        currentPos[i3 + 1] =
          cy + (gridPos[i3 + 1] - cy) * gridMix + Math.cos(t * 0.5 + i * 0.13) * 0.08;
        currentPos[i3 + 2] = cz + (gridPos[i3 + 2] - cz) * gridMix;
      }
      positionAttr.needsUpdate = true;

      // Subtle ring emerges during Scene 3 transformation
      const ringPeak =
        smoothstep(0.38, 0.56, smoothedScroll) *
        (1 - smoothstep(0.75, 0.92, smoothedScroll));
      ringMat.opacity = ringPeak * 0.42;
      ring.scale.setScalar(0.85 + ringPeak * 0.45);
      ring.rotation.z = t * 0.18 + smoothedScroll * 2.5;
      ring.rotation.x = Math.sin(smoothedScroll * Math.PI) * 0.45;

      pinkRingMat.opacity = ringPeak * 0.36;
      pinkRing.scale.setScalar(0.9 + ringPeak * 0.48);
      pinkRing.rotation.z = -t * 0.14 - smoothedScroll * 2.1;
      pinkRing.rotation.y = Math.cos(smoothedScroll * Math.PI) * 0.38;

      points.rotation.y = t * 0.02 + smoothedScroll * 1.15;
      points.rotation.x =
        Math.sin(t * 0.12) * 0.05 + smoothstep(0.5, 0.85, smoothedScroll) * 0.24;
      camera.position.z = 13 - smoothedScroll * 2.2;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      material.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      pinkRingGeo.dispose();
      pinkRingMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-10 opacity-50"
      aria-hidden="true"
    />
  );
}
