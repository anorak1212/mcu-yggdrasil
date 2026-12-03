import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, Sparkles, useGLTF } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { LOGO, swapExtension } from "../lib/assets";
import { branches, branchTitles } from "../lib/canon";
import type { EmblemKey } from "../lib/frame";
import {
  CAMERA_LINE,
  CAMERA_TREE,
  EMBLEM_3D,
  FOCUS_OFFSET,
  MONOLITH,
} from "../lib/space";
import { buildTreeGeometry } from "./tree";
import { asset } from "../lib/asset";

type Mode = "line" | "tree";

interface Props {
  mode: Mode;
  focus: EmblemKey | null;
  progress: number;
  tear: boolean;
  reduced: boolean;
  doom?: boolean;
  paused?: boolean;
  onFocus: (key: EmblemKey) => void;
}

const ACCENT: Record<EmblemKey, string> = {
  ff: "#fbbf24",
  spiderman: "#38bdf8",
  xmen: "#a855f7",
  avengers: "#10b981",
};

const ORDER: EmblemKey[] = ["avengers", "spiderman", "ff", "xmen"];

const GLB_URL = asset("/models/yggdrasil.glb");

/* ------------------------------------------------------------------ fondo */

const glowCache = new Map<string, THREE.CanvasTexture>();

function glowTexture(rgb: string) {
  const cached = glowCache.get(rgb);
  if (cached) return cached;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, `rgba(${rgb},0.55)`);
    grad.addColorStop(0.45, `rgba(${rgb},0.2)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  glowCache.set(rgb, texture);
  return texture;
}

const NEBULAE: Array<{ rgb: string; position: [number, number, number]; scale: [number, number] }> = [
  { rgb: "14,165,233", position: [-7, 2.4, -13], scale: [24, 15] },
  { rgb: "139,92,246", position: [7.5, 1.2, -14], scale: [22, 16] },
  { rgb: "16,185,129", position: [0.5, -4, -11], scale: [20, 13] },
  { rgb: "245,158,11", position: [2.5, 4.6, -16], scale: [16, 11] },
];

function Nebulae({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const textures = useMemo(() => NEBULAE.map((item) => glowTexture(item.rgb)), []);

  useFrame(({ clock }) => {
    if (!group.current || reduced) return;
    const t = clock.elapsedTime;
    group.current.rotation.z = Math.sin(t * 0.02) * 0.05;
    group.current.position.y = Math.sin(t * 0.05) * 0.4;
  });

  return (
    <group ref={group}>
      {NEBULAE.map((item, index) => (
        <sprite key={item.rgb} position={item.position} scale={[item.scale[0], item.scale[1], 1]}>
          <spriteMaterial
            map={textures[index]}
            transparent
            opacity={0.7}
            depthWrite={false}
            depthTest={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

function StarField({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);

  const { positions, colors } = useMemo(() => {
    const count = 2500;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 56;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 2] = -26 + Math.random() * 28;
      const roll = Math.random();
      const tint = roll > 0.94 ? [1, 0.85, 0.52] : roll > 0.78 ? [1, 0.93, 0.82] : [0.76, 0.86, 1];
      col[i * 3] = tint[0];
      col[i * 3 + 1] = tint[1];
      col[i * 3 + 2] = tint[2];
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame(({ clock }) => {
    if (!group.current || reduced) return;
    group.current.rotation.z = clock.elapsedTime * 0.004;
  });

  return (
    <group ref={group}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.055}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}

/* ------------------------------------------------------ actos I y II (3D) */

const FILAMENTS = [0, 1, 2].map((seed) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i += 1) {
    const x = -22 + (i / 48) * 44;
    pts.push(
      new THREE.Vector3(
        x,
        Math.sin(i * 0.42 + seed * 2.1) * 0.09,
        Math.cos(i * 0.3 + seed * 1.4) * 0.07,
      ),
    );
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.014, 4, false);
});

const BEAM_SEEDS = Array.from({ length: 200 }, () => ({
  x: (Math.random() - 0.5) * 44,
  y: (Math.random() - 0.5) * 0.42,
  z: (Math.random() - 0.5) * 0.9,
  speed: 1.6 + Math.random() * 3.4,
}));

function Fracture({ active, reduced }: { active: boolean; reduced: boolean }) {
  const sparks = useMemo(() => {
    const group = new THREE.Group();
    const lines: THREE.Line[] = [];
    const timings = Array.from({ length: 16 }, (_, i) => ({
      phase: i * 1.73,
      speed: 1.8 + (i % 5) * 0.42,
      reach: 2.2 + (i % 4) * 0.55,
    }));

    timings.forEach((_, index) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(10 * 3), 3));
      const material = new THREE.LineBasicMaterial({
        color: index % 2 === 0 ? "#a855f7" : "#38bdf8",
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const line = new THREE.Line(geometry, material);
      group.add(line);
      lines.push(line);
    });

    group.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 20),
        new THREE.MeshBasicMaterial({ color: "#ddd6fe", toneMapped: false }),
      ),
    );
    group.add(new THREE.PointLight("#a855f7", 12, 7));
    group.position.set(3.6, 0, 0.1);

    return { group, lines, timings };
  }, []);

  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    sparks.timings.forEach((timing, index) => {
      const line = sparks.lines[index];
      const attribute = line.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let p = 0; p < 10; p += 1) {
        const u = p / 9;
        const y = (u - 0.5) * timing.reach * 2 + Math.sin(t * timing.speed + timing.phase + p) * 0.16;
        const x = Math.sin(t * timing.speed * 0.7 + timing.phase * 2.3 + p * 1.37) * (0.2 + u * 0.55);
        attribute.setXYZ(p, x, y, (index - 8) * 0.015);
      }
      attribute.needsUpdate = true;
    });
  });

  return <primitive object={sparks.group} visible={active} />;
}

function SacredBeam({
  progress,
  tear,
  reduced,
}: {
  progress: number;
  tear: boolean;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const array = new Float32Array(BEAM_SEEDS.length * 3);
    BEAM_SEEDS.forEach((seed, index) => {
      array[index * 3] = seed.x;
      array[index * 3 + 1] = seed.y;
      array[index * 3 + 2] = seed.z;
    });
    return array;
  }, []);

  useFrame((_, delta) => {
    if (group.current) {
      group.current.position.x = -progress * 6;
      group.current.position.z = -3.2;
    }
    if (reduced || !dust.current) return;
    const step = Math.min(delta, 0.05);
    for (let i = 0; i < BEAM_SEEDS.length; i += 1) {
      const seed = BEAM_SEEDS[i];
      seed.x += seed.speed * step;
      if (seed.x > 22) seed.x = -22;
      positions[i * 3] = seed.x;
      positions[i * 3 + 1] = seed.y + Math.sin(seed.x * 0.35 + seed.speed) * 0.04;
    }
    (dust.current.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <group ref={group}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 44, 20, 1, true]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 44, 12]} />
        <meshBasicMaterial color="#fff6dd" toneMapped={false} />
      </mesh>
      {FILAMENTS.map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <meshBasicMaterial
            color={index === 1 ? "#ffffff" : "#f59e0b"}
            transparent
            opacity={index === 1 ? 0.75 : 0.55}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      <points ref={dust}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.07}
          sizeAttenuation
          color="#ffe7b0"
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
      <Fracture active={tear} reduced={reduced} />
    </group>
  );
}

/* ------------------------------------------------------------- acto III */

const treeCache: { value: ReturnType<typeof buildTreeGeometry> | null } = { value: null };

function treeGeometry() {
  if (!treeCache.value) treeCache.value = buildTreeGeometry();
  return treeCache.value;
}

function YggdrasilTree({ reduced }: { reduced: boolean }) {
  const model = useMemo(treeGeometry, []);
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!group.current || reduced) return;
    const t = clock.elapsedTime;
    group.current.rotation.y = Math.sin(t * 0.12) * 0.075;
    group.current.position.y = Math.sin(t * 0.5) * 0.05;
  });

  return (
    <group ref={group}>
      <mesh geometry={model.emerald}>
        <meshStandardMaterial color="#0a2c25" emissive="#10b981" emissiveIntensity={1.15} roughness={0.5} metalness={0.12} />
      </mesh>
      <mesh geometry={model.mint}>
        <meshStandardMaterial color="#0f332c" emissive="#34d399" emissiveIntensity={0.95} roughness={0.45} metalness={0.08} />
      </mesh>
      <mesh geometry={model.gold}>
        <meshStandardMaterial color="#3a2b10" emissive="#fbbf24" emissiveIntensity={1.45} roughness={0.35} metalness={0.3} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[model.leaves, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.3}
          sizeAttenuation
          map={glowTexture("167,243,208")}
          color="#c7ffe9"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
      {[
        ["14,165,233", [-1.8, 2.6, -1.4], 8],
        ["16,185,129", [0.2, 2.2, -1.0], 9],
        ["139,92,246", [2.0, 2.8, -1.6], 8],
      ].map(([rgb, pos, size]) => (
        <sprite key={rgb as string} position={pos as [number, number, number]} scale={[size as number, (size as number) * 0.8, 1]}>
          <spriteMaterial map={glowTexture(rgb as string)} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
      <Sparkles count={50} scale={[7.5, 6.5, 5]} position={[0, 0.6, 0]} size={2.6} speed={0.25} color="#a7f3d0" opacity={0.6} />
    </group>
  );
}

function GltfYggdrasil() {
  const { scene } = useGLTF(GLB_URL);
  return <primitive object={scene} position={[0, -3.2, 0]} />;
}

function useGlbAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(GLB_URL, { method: "HEAD" })
      .then((response) => {
        const type = response.headers.get("content-type") ?? "";
        if (alive) setAvailable(response.ok && !type.includes("text/html"));
      })
      .catch(() => {
        if (alive) setAvailable(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  return available;
}

function Emblems({ focus, onFocus }: { focus: EmblemKey | null; onFocus: (key: EmblemKey) => void }) {
  return (
    <>
      {ORDER.map((key) => {
        const branch = branches[key];
        const count = branchTitles(key).length;
        const dim = focus !== null && focus !== key;
        return (
          <Html
            key={key}
            center
            position={EMBLEM_3D[key]}
            zIndexRange={[12, 0]}
            style={{ pointerEvents: "auto" }}
          >
            <button
              type="button"
              className={`emblem emblem--portal${focus === key ? " emblem--active" : ""}${dim ? " emblem--dim" : ""}`}
              style={{ color: ACCENT[key] }}
              onClick={() => onFocus(key)}
              aria-pressed={focus === key}
              aria-label={`Abrir la rama ${branch.label}`}
            >
              <span className="emblem__halo" aria-hidden="true" />
              <span className="emblem__mark">
                <img
                  src={LOGO[key]}
                  alt=""
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  onError={swapExtension}
                />
              </span>
              <span className="emblem__label">
                {branch.label}
                <small>{count} títulos</small>
              </span>
            </button>
          </Html>
        );
      })}
    </>
  );
}

const TUBE_CURVES = ORDER.map((key) => {
  const from = new THREE.Vector3(...EMBLEM_3D[key]);
  const to = new THREE.Vector3(...MONOLITH);
  const mid = from.clone().lerp(to, 0.5);
  mid.y += 0.85;
  mid.z -= 0.5;
  return new THREE.CatmullRomCurve3([from, mid, to]);
});

function ConvergenceTubes({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!group.current || reduced) return;
    const t = clock.elapsedTime;
    group.current.children.forEach((child, index) => {
      const mesh = child as THREE.Mesh;
      const material = mesh.material as THREE.MeshBasicMaterial;
      material.opacity = 0.32 + 0.28 * (0.5 + 0.5 * Math.sin(t * 1.6 + index * 1.2));
    });
  });

  return (
    <group ref={group}>
      {TUBE_CURVES.map((curve, index) => (
        <mesh key={index}>
          <tubeGeometry args={[curve, 64, 0.03, 6, false]} />
          <meshBasicMaterial
            color={ACCENT[ORDER[index]]}
            transparent
            opacity={0.5}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function Monolith({ reduced }: { reduced: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    if (ring.current) ring.current.rotation.z = t * 0.5;
    if (ring2.current) ring2.current.rotation.x = Math.PI / 2 + Math.sin(t * 0.6) * 0.4;
  });

  return (
    <group position={MONOLITH}>
      <mesh>
        <sphereGeometry args={[0.32, 24, 24]} />
        <meshBasicMaterial color="#fff7e0" toneMapped={false} />
      </mesh>
      <sprite scale={[3.4, 3.4, 1]}>
        <spriteMaterial map={glowTexture("251,191,36")} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <mesh ref={ring}>
        <torusGeometry args={[0.7, 0.02, 8, 72]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.8} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={ring2} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.014, 8, 72]} />
        <meshBasicMaterial color="#a7f3d0" transparent opacity={0.6} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <pointLight color="#fbbf24" intensity={18} distance={8} />
    </group>
  );
}

function YggdrasilScene({
  focus,
  onFocus,
  reduced,
}: {
  focus: EmblemKey | null;
  onFocus: (key: EmblemKey) => void;
  reduced: boolean;
}) {
  const hasGlb = useGlbAvailable();

  return (
    <group>
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 3, 4]} intensity={26} color="#fbbf24" distance={14} />
      <pointLight position={[-3, 0, 3]} intensity={16} color="#10b981" distance={11} />
      <pointLight position={[3, 1, 2]} intensity={12} color="#a855f7" distance={10} />

      {hasGlb ? (
        <Suspense fallback={<YggdrasilTree reduced={reduced} />}>
          <GltfYggdrasil />
        </Suspense>
      ) : (
        <YggdrasilTree reduced={reduced} />
      )}

      <Emblems focus={focus} onFocus={onFocus} />
      <ConvergenceTubes reduced={reduced} />
      <Monolith reduced={reduced} />
    </group>
  );
}

/* -------------------------------------------------------------- cámara */

function CameraRig({ mode, focus, reduced, doom }: { mode: Mode; focus: EmblemKey | null; reduced: boolean; doom: boolean }) {
  const camera = useThree((state) => state.camera);
  const controls = useRef<OrbitControlsImpl>(null);
  const goalPosition = useRef(new THREE.Vector3(...CAMERA_LINE.position));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_LINE.target));
  const settled = useRef(false);

  useEffect(() => {
    if (mode === "line") {
      goalPosition.current.set(...CAMERA_LINE.position);
      goalTarget.current.set(...CAMERA_LINE.target);
    } else if (focus) {
      const [x, y, z] = EMBLEM_3D[focus];
      goalPosition.current.set(x + FOCUS_OFFSET[0], y + FOCUS_OFFSET[1], z + FOCUS_OFFSET[2]);
      goalTarget.current.set(x, y, z);
    } else {
      // En el Acto IV el panel ocupa la derecha: se desplaza el árbol a la izquierda.
      const shift = doom ? 3.2 : 0;
      goalPosition.current.set(CAMERA_TREE.position[0] + shift, CAMERA_TREE.position[1], CAMERA_TREE.position[2]);
      goalTarget.current.set(CAMERA_TREE.target[0] + shift, CAMERA_TREE.target[1], CAMERA_TREE.target[2]);
    }
    settled.current = false;
  }, [mode, focus, doom]);

  useFrame((_, delta) => {
    if (settled.current) return;
    const k = reduced ? 1 : 1 - Math.pow(0.0035, Math.min(delta, 0.05));
    camera.position.lerp(goalPosition.current, k);
    if (controls.current) {
      controls.current.target.lerp(goalTarget.current, k);
      controls.current.update();
    }
    if (camera.position.distanceTo(goalPosition.current) < 0.04) settled.current = true;
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={mode === "tree"}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.45}
      zoomSpeed={0.7}
      minDistance={3.4}
      maxDistance={17}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.72}
    />
  );
}

/* ------------------------------------------------------------- escena */

export default function CosmicScene({ mode, focus, progress, tear, reduced, doom = false, paused = false, onFocus }: Props) {
  return (
    <Canvas
      frameloop={paused ? "never" : "always"}
      dpr={[1, 1.25]}
      camera={{ fov: 48, near: 0.1, far: 120, position: CAMERA_TREE.position }}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false }}
      onCreated={({ gl }) => {
        gl.setClearColor("#02040a");
      }}
    >
      <color attach="background" args={["#02040a"]} />
      <fog attach="fog" args={["#02040a", 14, 42]} />

      <Nebulae reduced={reduced} />
      <StarField reduced={reduced} />
      <Sparkles count={60} scale={[30, 16, 18]} position={[0, 0, -6]} size={1.8} speed={0.2} color="#dbeafe" opacity={0.4} />

      {mode === "line" ? <SacredBeam progress={progress} tear={tear} reduced={reduced} /> : null}
      {mode === "tree" ? <YggdrasilScene focus={focus} onFocus={onFocus} reduced={reduced} /> : null}

      <CameraRig mode={mode} focus={focus} reduced={reduced} doom={doom} />

      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={0.2} intensity={1.4} mipmapBlur />
      </EffectComposer>
    </Canvas>
  );
}
