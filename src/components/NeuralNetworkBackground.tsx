"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface NetworkTierConfig {
  nodeCount: number;
  maxDist: number;
  maxConnectionsPerNode: number;
  pulseCount: number;
  dustCount: number;
}

function getTierConfig(width: number): NetworkTierConfig {
  if (width < 640) {
    return {
      nodeCount: 82,
      maxDist: 3.1,
      maxConnectionsPerNode: 3,
      pulseCount: 24,
      dustCount: 70,
    };
  }
  if (width < 1024) {
    return {
      nodeCount: 132,
      maxDist: 3.05,
      maxConnectionsPerNode: 4,
      pulseCount: 42,
      dustCount: 110,
    };
  }
  return {
    nodeCount: 196,
    maxDist: 2.95,
    maxConnectionsPerNode: 4,
    pulseCount: 68,
    dustCount: 165,
  };
}

// Custom ShaderMaterial for crisp glowing pulsing neural nodes (no external texture needed)
const NODE_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vPulse;
  uniform float uTime;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    float pulse = 0.78 + 0.22 * sin(uTime * 1.45 + aPhase);
    vPulse = pulse;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float distAtten = clamp(14.0 / max(-mvPosition.z, 1.0), 0.45, 2.2);
    gl_PointSize = aSize * pulse * distAtten * uPixelRatio;
  }
`;

const NODE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vPulse;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Bright hot center + smooth exponential electric glow halo
    float core = smoothstep(0.18, 0.0, d);
    float halo = exp(-d * 6.4) * 0.85;
    float alpha = (core + halo) * vPulse;
    vec3 color = mix(vColor, vec3(0.88, 0.98, 1.0), core * 0.75);
    gl_FragColor = vec4(color, alpha);
  }
`;

// Traveling luminous signal shader (bright cyan-white head)
const SIGNAL_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  uniform float uPixelRatio;

  void main() {
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float distAtten = clamp(15.0 / max(-mvPosition.z, 1.0), 0.55, 2.4);
    gl_PointSize = aSize * distAtten * uPixelRatio;
  }
`;

const SIGNAL_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.16, 0.0, d);
    float glow = exp(-d * 5.2);
    vec3 col = mix(vColor, vec3(0.95, 1.0, 1.0), core * 0.9);
    gl_FragColor = vec4(col, core + glow * 0.9);
  }
`;

interface SceneData {
  basePositions: Float32Array;
  positions: Float32Array;
  velocities: Float32Array;
  phases: Float32Array;
  sizes: Float32Array;
  nodeColors: Float32Array;
  edges: Array<{ a: number; b: number; baseAlpha: number }>;
  linePositions: Float32Array;
  lineColors: Float32Array;
  signalEdges: Int32Array;
  signalProgress: Float32Array;
  signalSpeeds: Float32Array;
  signalPositions: Float32Array;
  signalColors: Float32Array;
  signalSizes: Float32Array;
  dustBase: Float32Array;
  dustPositions: Float32Array;
  dustPhases: Float32Array;
  dustSizes: Float32Array;
  dustColors: Float32Array;
}

// Seeded PRNG so the neural topology is deterministic and balanced on every mount
function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildNetworkData(config: NetworkTierConfig): SceneData {
  const rand = createRng(42026);
  const { nodeCount, maxDist, maxConnectionsPerNode, pulseCount, dustCount } = config;

  const basePositions = new Float32Array(nodeCount * 3);
  const positions = new Float32Array(nodeCount * 3);
  const velocities = new Float32Array(nodeCount * 3);
  const phases = new Float32Array(nodeCount);
  const sizes = new Float32Array(nodeCount);
  const nodeColors = new Float32Array(nodeCount * 3);

  const cCyan = new THREE.Color("#06B6D4");
  const cBrightCyan = new THREE.Color("#38BDF8");
  const cBlue = new THREE.Color("#2563EB");
  const cDeepBlue = new THREE.Color("#3B82F6");
  const cVioletTint = new THREE.Color("#7C3AED");
  const tmpColor = new THREE.Color();

  // Create 3 distinct Z-depth layers for realistic cinematic perspective
  for (let i = 0; i < nodeCount; i++) {
    const layer = i % 3;
    const spreadX = layer === 0 ? 15.5 : layer === 1 ? 18.5 : 22.0;
    const spreadY = layer === 0 ? 9.2 : layer === 1 ? 11.2 : 13.0;
    const zBase = layer === 0 ? 2.4 : layer === 1 ? -1.4 : -5.6;

    const x = (rand() - 0.5) * spreadX;
    const y = (rand() - 0.5) * spreadY;
    const z = zBase + (rand() - 0.5) * 3.0;

    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    velocities[i * 3] = (rand() - 0.5) * 0.22;
    velocities[i * 3 + 1] = (rand() - 0.5) * 0.18;
    velocities[i * 3 + 2] = (rand() - 0.5) * 0.14;

    phases[i] = rand() * Math.PI * 2;
    sizes[i] = layer === 0 ? 11 + rand() * 10 : layer === 1 ? 8.5 + rand() * 8 : 6.5 + rand() * 6;

    const roll = rand();
    if (roll < 0.34) tmpColor.copy(cCyan);
    else if (roll < 0.62) tmpColor.copy(cBrightCyan);
    else if (roll < 0.82) tmpColor.copy(cDeepBlue);
    else if (roll < 0.94) tmpColor.copy(cBlue);
    else tmpColor.copy(cVioletTint);

    nodeColors[i * 3] = tmpColor.r;
    nodeColors[i * 3 + 1] = tmpColor.g;
    nodeColors[i * 3 + 2] = tmpColor.b;
  }

  // Build luminous edges between nearby nodes
  const edges: Array<{ a: number; b: number; baseAlpha: number }> = [];
  const degree = new Int32Array(nodeCount);
  const maxDistSq = maxDist * maxDist;

  for (let i = 0; i < nodeCount; i++) {
    if (degree[i] >= maxConnectionsPerNode) continue;
    const ax = basePositions[i * 3];
    const ay = basePositions[i * 3 + 1];
    const az = basePositions[i * 3 + 2];

    for (let j = i + 1; j < nodeCount; j++) {
      if (degree[i] >= maxConnectionsPerNode) break;
      if (degree[j] >= maxConnectionsPerNode) continue;

      const dx = ax - basePositions[j * 3];
      const dy = ay - basePositions[j * 3 + 1];
      const dz = az - basePositions[j * 3 + 2];
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < maxDistSq) {
        const d = Math.sqrt(dSq);
        const baseAlpha = Math.max(0.14, 1 - d / maxDist);
        edges.push({ a: i, b: j, baseAlpha });
        degree[i]++;
        degree[j]++;
      }
    }
  }

  const linePositions = new Float32Array(edges.length * 6);
  const lineColors = new Float32Array(edges.length * 6);

  // Initialize travelling signals along selected edges
  const actualPulses = Math.min(pulseCount, Math.max(1, edges.length));
  const signalEdges = new Int32Array(actualPulses);
  const signalProgress = new Float32Array(actualPulses);
  const signalSpeeds = new Float32Array(actualPulses);
  const signalPositions = new Float32Array(actualPulses * 3);
  const signalColors = new Float32Array(actualPulses * 3);
  const signalSizes = new Float32Array(actualPulses);

  for (let p = 0; p < actualPulses; p++) {
    signalEdges[p] = Math.floor(rand() * edges.length);
    signalProgress[p] = rand();
    signalSpeeds[p] = 0.22 + rand() * 0.42;
    signalSizes[p] = 10 + rand() * 9;
    const isCyan = rand() > 0.32;
    const col = isCyan ? cBrightCyan : cCyan;
    signalColors[p * 3] = col.r;
    signalColors[p * 3 + 1] = col.g;
    signalColors[p * 3 + 2] = col.b;
  }

  // Ambient cyan dust particles for volumetric depth
  const dustBase = new Float32Array(dustCount * 3);
  const dustPositions = new Float32Array(dustCount * 3);
  const dustPhases = new Float32Array(dustCount);
  const dustSizes = new Float32Array(dustCount);
  const dustColors = new Float32Array(dustCount * 3);

  for (let i = 0; i < dustCount; i++) {
    const x = (rand() - 0.5) * 26;
    const y = (rand() - 0.5) * 16;
    const z = -9 + rand() * 14;
    dustBase[i * 3] = x;
    dustBase[i * 3 + 1] = y;
    dustBase[i * 3 + 2] = z;
    dustPositions[i * 3] = x;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = z;
    dustPhases[i] = rand() * Math.PI * 2;
    dustSizes[i] = 2.6 + rand() * 4.2;
    const col = rand() > 0.4 ? cCyan : cDeepBlue;
    dustColors[i * 3] = col.r;
    dustColors[i * 3 + 1] = col.g;
    dustColors[i * 3 + 2] = col.b;
  }

  return {
    basePositions,
    positions,
    velocities,
    phases,
    sizes,
    nodeColors,
    edges,
    linePositions,
    lineColors,
    signalEdges,
    signalProgress,
    signalSpeeds,
    signalPositions,
    signalColors,
    signalSizes,
    dustBase,
    dustPositions,
    dustPhases,
    dustSizes,
    dustColors,
  };
}

function NeuralNetworkScene({
  config,
  pointerRef,
}: {
  config: NetworkTierConfig;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const { camera, gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const nodesGeomRef = useRef<THREE.BufferGeometry>(null);
  const linesGeomRef = useRef<THREE.BufferGeometry>(null);
  const signalsGeomRef = useRef<THREE.BufferGeometry>(null);
  const dustGeomRef = useRef<THREE.BufferGeometry>(null);
  const elapsedRef = useRef(0);

  const data = useMemo(() => buildNetworkData(config), [config]);

  const nodeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
    }),
    [gl]
  );

  const signalUniforms = useMemo(
    () => ({
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
    }),
    [gl]
  );

  const dustUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
    }),
    [gl]
  );

  useFrame((_, rawDelta) => {
    // Clamp delta to avoid jumps when switching browser tabs
    const delta = Math.min(rawDelta, 0.05);
    elapsedRef.current += delta;
    const t = elapsedRef.current;

    nodeUniforms.uTime.value = t;
    dustUniforms.uTime.value = t;

    const {
      basePositions,
      positions,
      phases,
      edges,
      linePositions,
      lineColors,
      nodeColors,
      signalEdges,
      signalProgress,
      signalSpeeds,
      signalPositions,
      dustBase,
      dustPositions,
      dustPhases,
    } = data;

    // 1. Smooth continuous floating movement for every neural node
    const count = config.nodeCount;
    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const p = phases[i];
      positions[idx] = basePositions[idx] + Math.sin(t * 0.34 + p) * 0.42;
      positions[idx + 1] = basePositions[idx + 1] + Math.cos(t * 0.28 + p * 1.17) * 0.34;
      positions[idx + 2] = basePositions[idx + 2] + Math.sin(t * 0.22 + p * 0.83) * 0.28;
    }

    if (nodesGeomRef.current) {
      const posAttr = nodesGeomRef.current.attributes.position as THREE.BufferAttribute;
      posAttr.needsUpdate = true;
    }

    // 2. Sync thin luminous connection lines + subtle organic shimmer
    for (let e = 0; e < edges.length; e++) {
      const edge = edges[e];
      const ai = edge.a * 3;
      const bi = edge.b * 3;
      const li = e * 6;

      linePositions[li] = positions[ai];
      linePositions[li + 1] = positions[ai + 1];
      linePositions[li + 2] = positions[ai + 2];
      linePositions[li + 3] = positions[bi];
      linePositions[li + 4] = positions[bi + 1];
      linePositions[li + 5] = positions[bi + 2];

      const pulse = 0.55 + 0.45 * Math.sin(t * 0.9 + e * 0.31);
      const strength = edge.baseAlpha * 0.56 * pulse;

      lineColors[li] = nodeColors[ai] * strength;
      lineColors[li + 1] = nodeColors[ai + 1] * strength;
      lineColors[li + 2] = nodeColors[ai + 2] * strength;
      lineColors[li + 3] = nodeColors[bi] * strength;
      lineColors[li + 4] = nodeColors[bi + 1] * strength;
      lineColors[li + 5] = nodeColors[bi + 2] * strength;
    }

    if (linesGeomRef.current) {
      (linesGeomRef.current.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (linesGeomRef.current.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }

    // 3. Animate glowing signals continuously along connection edges (no restarts)
    if (edges.length > 0) {
      for (let s = 0; s < signalEdges.length; s++) {
        let prog = signalProgress[s] + delta * signalSpeeds[s];
        if (prog >= 1) {
          prog -= 1;
          // Hop cleanly to another connected edge so signals flow organically
          signalEdges[s] = (signalEdges[s] + 17 + s * 3) % edges.length;
        }
        signalProgress[s] = prog;

        const edge = edges[signalEdges[s]];
        const ai = edge.a * 3;
        const bi = edge.b * 3;
        const si = s * 3;

        signalPositions[si] = positions[ai] + (positions[bi] - positions[ai]) * prog;
        signalPositions[si + 1] = positions[ai + 1] + (positions[bi + 1] - positions[ai + 1]) * prog;
        signalPositions[si + 2] = positions[ai + 2] + (positions[bi + 2] - positions[ai + 2]) * prog;
      }

      if (signalsGeomRef.current) {
        (signalsGeomRef.current.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }

    // 4. Slow volumetric cyan dust drift
    for (let i = 0; i < dustPhases.length; i++) {
      const idx = i * 3;
      const p = dustPhases[i];
      dustPositions[idx] = dustBase[idx] + Math.sin(t * 0.14 + p) * 0.55;
      dustPositions[idx + 1] = dustBase[idx + 1] + Math.cos(t * 0.12 + p) * 0.42;
      dustPositions[idx + 2] = dustBase[idx + 2];
    }
    if (dustGeomRef.current) {
      (dustGeomRef.current.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // 5. Continuous subtle cinematic camera motion + dampened pointer parallax
    const targetX = Math.sin(t * 0.11) * 1.15 + pointerRef.current.x * 1.35;
    const targetY = Math.cos(t * 0.085) * 0.65 + pointerRef.current.y * 0.85;
    const targetZ = 9.8 + Math.sin(t * 0.07) * 0.65;

    const lerpAmt = 1 - Math.exp(-delta * 1.8);
    camera.position.x += (targetX - camera.position.x) * lerpAmt;
    camera.position.y += (targetY - camera.position.y) * lerpAmt;
    camera.position.z += (targetZ - camera.position.z) * lerpAmt;
    camera.lookAt(0, 0, -1.6);

    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.055) * 0.09;
      groupRef.current.rotation.x = Math.cos(t * 0.045) * 0.035;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Connection lines */}
      <lineSegments>
        <bufferGeometry ref={linesGeomRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[data.linePositions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[data.lineColors, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>

      {/* Glowing pulsing neural nodes */}
      <points>
        <bufferGeometry ref={nodesGeomRef}>
          <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[data.sizes, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[data.phases, 1]} />
          <bufferAttribute attach="attributes-aColor" args={[data.nodeColors, 3]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={NODE_VERTEX_SHADER}
          fragmentShader={NODE_FRAGMENT_SHADER}
          uniforms={nodeUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Luminous traveling signals along edges */}
      <points>
        <bufferGeometry ref={signalsGeomRef}>
          <bufferAttribute attach="attributes-position" args={[data.signalPositions, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[data.signalSizes, 1]} />
          <bufferAttribute attach="attributes-aColor" args={[data.signalColors, 3]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={SIGNAL_VERTEX_SHADER}
          fragmentShader={SIGNAL_FRAGMENT_SHADER}
          uniforms={signalUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Subtle cyan ambient dust particles */}
      <points>
        <bufferGeometry ref={dustGeomRef}>
          <bufferAttribute attach="attributes-position" args={[data.dustPositions, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[data.dustSizes, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[data.dustPhases, 1]} />
          <bufferAttribute attach="attributes-aColor" args={[data.dustColors, 3]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={NODE_VERTEX_SHADER}
          fragmentShader={NODE_FRAGMENT_SHADER}
          uniforms={dustUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

function checkWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

function FallbackBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 nf-mesh-dark"
    >
      <div className="dot-grid-dark absolute inset-0 opacity-45" />
      <div className="absolute -left-24 top-16 h-96 w-96 rounded-full bg-[#2563EB]/25 blur-[110px] animate-float-slow" />
      <div className="absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-[#06B6D4]/22 blur-[110px] animate-float-reverse" />
    </div>
  );
}

export function NeuralNetworkBackground() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [config, setConfig] = useState<NetworkTierConfig>(() => getTierConfig(1280));
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSupported(!reduced && checkWebGLAvailable());
    setConfig(getTierConfig(window.innerWidth));

    const handleResize = () => {
      setConfig(getTierConfig(window.innerWidth));
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerRef.current.x = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerRef.current.y = -(e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handleMove);
    };
  }, []);

  if (supported === false || contextLost) {
    return <FallbackBackdrop />;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 bg-[#050918]"
    >
      {/* Subtle cinematic deep-navy + electric-blue glow beneath WebGL */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 60% at 50% 35%, rgba(37, 99, 235, 0.20) 0%, rgba(6, 182, 212, 0.09) 42%, rgba(8, 11, 31, 0.96) 82%, #050918 100%)",
        }}
      />

      {supported && (
        <Canvas
          className="h-full w-full"
          dpr={[1, 2]}
          camera={{ position: [0, 0, 9.8], fov: 56, near: 0.1, far: 60 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            preserveDrawingBuffer: false,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener("webglcontextlost", onLost, false);
            canvas.addEventListener("webglcontextrestored", onRestored, false);
          }}
        >
          <fog attach="fog" args={["#050918", 9, 24]} />
          <NeuralNetworkScene config={config} pointerRef={pointerRef} />
        </Canvas>
      )}

      {/* Soft cinematic readability vignette so foreground text always pops */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 45%, rgba(5, 9, 24, 0.12) 0%, rgba(5, 9, 24, 0.48) 70%, rgba(5, 9, 24, 0.80) 100%)",
        }}
      />
    </div>
  );
}
