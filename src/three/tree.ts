import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Yggdrasil procedural en 3D.
 * Fibras del tronco trenzadas en hélice, raíces luminosas y una copa fractal
 * construida con CatmullRom + TubeGeometry. Se fusiona por paleta para dibujar
 * todo el árbol en tres llamadas.
 */

export interface TreeGeometry {
  emerald: THREE.BufferGeometry;
  mint: THREE.BufferGeometry;
  gold: THREE.BufferGeometry;
  leaves: Float32Array;
}

type Tone = "emerald" | "mint" | "gold";

interface Spec {
  pts: THREE.Vector3[];
  radius: number;
  tone: Tone;
}

const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function buildTreeGeometry(): TreeGeometry {
  const rand = rng(0x5eed1a);
  const specs: Spec[] = [];
  const leaves: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  // A) Raíces: se abren desde la base y se hunden en el vacío.
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 + rand() * 0.25;
    const reach = 1.5 + rand() * 1.8;
    const lift = rand() * 0.24;
    specs.push({
      pts: [
        new THREE.Vector3(0, -3.15, 0),
        new THREE.Vector3(Math.cos(angle) * reach * 0.38, -3.34 + lift * 0.3, Math.sin(angle) * reach * 0.38),
        new THREE.Vector3(Math.cos(angle) * reach * 0.72, -3.42 + lift * 0.6, Math.sin(angle) * reach * 0.72),
        new THREE.Vector3(Math.cos(angle) * reach, -3.28 + lift, Math.sin(angle) * reach),
      ],
      radius: 0.038 + rand() * 0.02,
      tone: i % 4 === 0 ? "gold" : "emerald",
    });
  }

  // B) Tronco trenzado: once hebras helicoidales con base ensanchada.
  for (let strand = 0; strand < 11; strand += 1) {
    const pts: THREE.Vector3[] = [];
    const phase = (strand / 11) * Math.PI * 2;
    const dir = strand % 2 === 0 ? 1 : -1;
    for (let i = 0; i <= 40; i += 1) {
      const t = i / 40;
      const y = -3.3 + t * 4.2;
      const angle = dir * t * 7.4 + phase;
      const flare = 1 + 0.9 * Math.pow(1 - t, 5);
      const waist = 0.34 * (1 - 0.35 * Math.sin(t * Math.PI)) * (1 - 0.42 * t) * flare;
      pts.push(new THREE.Vector3(Math.cos(angle) * waist, y, Math.sin(angle) * waist));
    }
    specs.push({
      pts,
      radius: strand % 4 === 0 ? 0.075 : 0.062,
      tone: strand % 4 === 0 ? "gold" : strand % 2 === 0 ? "emerald" : "mint",
    });
  }

  // C) Copa fractal: ramas curvas que se abren en volumen, con jitter por nivel.
  const grow = (
    start: THREE.Vector3,
    direction: THREE.Vector3,
    length: number,
    radius: number,
    depth: number,
  ) => {
    const steps = 6;
    const dir = direction.clone().normalize();
    const cursor = start.clone();
    const pts = [cursor.clone()];

    for (let s = 0; s < steps; s += 1) {
      dir.x += (rand() - 0.5) * 0.18;
      dir.y += (rand() - 0.5) * 0.1 + 0.025;
      dir.z += (rand() - 0.5) * 0.18;
      dir.normalize();
      cursor.addScaledVector(dir, length / steps);
      pts.push(cursor.clone());
    }

    const tone: Tone =
      depth === 1 ? "emerald" : depth === 2 ? (rand() > 0.35 ? "mint" : "gold") : rand() > 0.76 ? "gold" : "mint";

    specs.push({ pts, radius, tone });
    leaves.push(cursor.x, cursor.y, cursor.z);
    if (depth >= 2) {
      const cluster = depth >= 4 ? 16 : 7;
      for (let k = 0; k < cluster; k += 1) {
        leaves.push(
          cursor.x + (rand() - 0.5) * 0.7,
          cursor.y + (rand() - 0.3) * 0.6,
          cursor.z + (rand() - 0.5) * 0.7,
        );
      }
    }

    if (depth >= 5) return;
    const kids = depth === 1 ? 3 : 2;
    for (let k = 0; k < kids; k += 1) {
      const yaw = (k - (kids - 1) / 2) * 0.78 + (rand() - 0.5) * 0.5;
      const next = dir.clone().applyAxisAngle(up, yaw);
      next.y += 0.3;
      grow(cursor.clone(), next, length * (0.66 + rand() * 0.16), radius * 0.62, depth + 1);
    }
  };

  for (let i = 0; i < 11; i += 1) {
    const angle = (i / 11) * Math.PI * 2 + 0.35;
    const start = new THREE.Vector3(Math.cos(angle) * 0.16, 0.42 + rand() * 0.32, Math.sin(angle) * 0.16);
    const direction = new THREE.Vector3(Math.cos(angle) * 1.05, 1.2, Math.sin(angle) * 1.05);
    grow(start, direction, 1.35 + rand() * 0.25, 0.085, 1);
  }

  // D) Fusión por paleta.
  const buckets: Record<Tone, THREE.BufferGeometry[]> = { emerald: [], mint: [], gold: [] };
  for (const spec of specs) {
    const curve = new THREE.CatmullRomCurve3(spec.pts);
    const tubular = Math.min(48, Math.max(8, spec.pts.length * 3));
    buckets[spec.tone].push(new THREE.TubeGeometry(curve, tubular, spec.radius, 6, false));
  }

  const merge = (list: THREE.BufferGeometry[]) =>
    list.length ? (mergeGeometries(list, false) ?? new THREE.BufferGeometry()) : new THREE.BufferGeometry();

  return {
    emerald: merge(buckets.emerald),
    mint: merge(buckets.mint),
    gold: merge(buckets.gold),
    leaves: new Float32Array(leaves),
  };
}
