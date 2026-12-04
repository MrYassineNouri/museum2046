import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, Sparkles, Text } from '@react-three/drei';
import { AdditiveBlending, CatmullRomCurve3, Color, MathUtils, Shape, Vector3 } from 'three';
import { decades } from '../data/decades';
import { useStore } from '../store';
import { dl } from '../i18n';
import Portal, { FONT, FONT_SERIF, PORTAL_Z, portalX } from './Portal';
import { ashlarWall, carpetRunner, lightWash, painting, plaster, travertineFloor } from './textures';
import CasinoTable from '../casino/CasinoTable3D';
import { earthReady, loadEarth } from './earthTexture';

const W = 14; // half width
const H = 7.6; // wall height
const BACK = -11.4;
const FRONT = 13;
const MID = (FRONT + BACK) / 2;

const GOLD = { color: '#c9a560', metalness: 0.9, roughness: 0.28 };
const GALLERY_GREEN = '#36574c';

/** Layout shared with the Stage colliders. */
export const SCULPTURES = [
  { x: -3.4, z: 6.4, kind: 'knot', fr: 'Boucle infinie · bronze, 2031', en: 'Endless Loop · bronze, 2031' },
  { x: 3.4, z: 6.4, kind: 'stack', fr: 'Trois générations · marbre, 2044', en: 'Three Generations · marble, 2044' },
];
export const BENCHES = [
  { x: 7.2, z: 0.6 },
  { x: -7.4, z: -4.6 },
];

/** Smoothly blends day ↔ night lighting when the theme changes. */
function useNight() {
  const theme = useStore(s => s.theme);
  const k = useRef(theme === 'dark' ? 1 : 0);
  return { k, target: theme === 'dark' ? 1 : 0 };
}

function Lighting({ night }) {
  const { scene } = useThree();
  const hemi = useRef(), sun = useRef(), amb = useRef(), fill = useRef();
  const day = useMemo(() => ({ bg: new Color('#e9dfcf') }), []);
  const nightC = useMemo(() => ({ bg: new Color('#070c16') }), []);
  const tmp = useMemo(() => new Color(), []);
  useFrame((_, d) => {
    night.k.current = MathUtils.damp(night.k.current, night.target, 2.2, d);
    const k = night.k.current;
    if (hemi.current) hemi.current.intensity = MathUtils.lerp(0.85, 0.16, k);
    if (sun.current) sun.current.intensity = MathUtils.lerp(2.5, 0.22, k);
    if (amb.current) amb.current.intensity = MathUtils.lerp(0.42, 0.1, k);
    if (fill.current) fill.current.intensity = MathUtils.lerp(0, 16, k);
    tmp.copy(day.bg).lerp(nightC.bg, k);
    if (scene.background?.isColor) scene.background.copy(tmp);
    if (scene.fog) scene.fog.color.copy(tmp);
    scene.environmentIntensity = MathUtils.lerp(1, 0.12, k);
  });
  return (
    <>
      <color attach="background" args={['#e9dfcf']} />
      <fog attach="fog" args={['#e9dfcf', 28, 62]} />
      <hemisphereLight ref={hemi} args={['#fff6e6', '#8f7a5e', 1.0]} />
      <ambientLight ref={amb} intensity={0.42} color="#fff2df" />
      <directionalLight
        ref={sun}
        position={[3, 14, 4]}
        intensity={3.0}
        color="#fff0d2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0004}
      />
      <pointLight ref={fill} position={[0, 6.5, 0]} intensity={0} color="#8fb8ff" distance={30} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} color="#fff5e5" />
        <Lightformer form="rect" intensity={1.1} position={[-10, 3, 0]} rotation-y={Math.PI / 2} scale={[20, 4, 1]} color="#ffe2b8" />
        <Lightformer form="rect" intensity={1.1} position={[10, 3, 0]} rotation-y={-Math.PI / 2} scale={[20, 4, 1]} color="#ffe9cf" />
      </Environment>
    </>
  );
}

/* ───────────── floor ───────────── */

function Floor({ quality }) {
  const map = useMemo(travertineFloor, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, MID]} receiveShadow>
      <planeGeometry args={[W * 2, FRONT - BACK]} />
      {quality === 'high' ? (
        <MeshReflectorMaterial map={map} resolution={256} blur={[200, 60]} mixBlur={0.9} mixStrength={0.32} mirror={0.2} roughness={0.5} metalness={0.05} depthScale={0.4} minDepthThreshold={0.6} maxDepthThreshold={1.3} color="#e9dfd0" />
      ) : (
        <meshStandardMaterial map={map} roughness={0.42} metalness={0.03} />
      )}
    </mesh>
  );
}

/** A dark marble inlay ring and compass star around the archive globe, plus a border band. */
function FloorInlays() {
  const star = useMemo(() => {
    const s = new Shape();
    const n = 8;
    for (let i = 0; i <= n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 1.75 : 2.55;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    return s;
  }, []);
  const band = (w, d, x, z) => (
    <mesh key={`${x}${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.004, z]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color="#2c3b35" roughness={0.3} />
    </mesh>
  );
  const inset = 0.9;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1]} receiveShadow>
        <ringGeometry args={[2.7, 3.05, 96]} />
        <meshStandardMaterial color="#2c3b35" roughness={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -1]}>
        <ringGeometry args={[3.12, 3.17, 96]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1]} receiveShadow>
        <shapeGeometry args={[star]} />
        <meshStandardMaterial color="#b9a27a" roughness={0.35} metalness={0.2} />
      </mesh>
      {/* perimeter border band */}
      {band(W * 2 - inset * 2, 0.35, 0, FRONT - inset)}
      {band(W * 2 - inset * 2, 0.35, 0, BACK + inset)}
      {band(0.35, FRONT - BACK - inset * 2, -W + inset, MID)}
      {band(0.35, FRONT - BACK - inset * 2, W - inset, MID)}
    </group>
  );
}

/** Burgundy runner from the entrance to the globe. */
function Runner() {
  const map = useMemo(carpetRunner, []);
  const z0 = FRONT - 0.4, z1 = 2.3;
  return (
    <mesh position={[0, 0.012, (z0 + z1) / 2]} receiveShadow>
      <boxGeometry args={[2.6, 0.02, z0 - z1]} />
      <meshStandardMaterial map={map} color="#9c8a86" roughness={0.95} />
    </mesh>
  );
}

/* ───────────── walls ───────────── */

function WallSegment({ w, map, color, wains, children }) {
  return (
    <group>
      <mesh receiveShadow>
        <planeGeometry args={[w, H]} />
        <meshStandardMaterial map={map} color={color} roughness={0.9} />
      </mesh>
      {/* upper frieze in cream above the picture rail */}
      <mesh position={[0, H / 2 - 0.75, 0.02]}>
        <planeGeometry args={[w, 1.1]} />
        <meshStandardMaterial color="#efe5d3" roughness={0.8} />
      </mesh>
      <mesh position={[0, H / 2 - 1.32, 0.05]}>
        <boxGeometry args={[w, 0.07, 0.08]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* wainscot + dado rail + skirting */}
      <mesh position={[0, -H / 2 + 0.6, 0.03]}>
        <boxGeometry args={[w, 1.2, 0.06]} />
        <meshStandardMaterial color={wains} roughness={0.5} />
      </mesh>
      <mesh position={[0, -H / 2 + 1.22, 0.07]}>
        <boxGeometry args={[w, 0.07, 0.1]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0, -H / 2 + 0.09, 0.08]}>
        <boxGeometry args={[w, 0.18, 0.1]} />
        <meshStandardMaterial color="#1f1712" roughness={0.6} />
      </mesh>
      {/* crown moulding */}
      <mesh position={[0, H / 2 - 0.12, 0.12]}>
        <boxGeometry args={[w, 0.24, 0.24]} />
        <meshStandardMaterial color="#efe5d3" roughness={0.6} />
      </mesh>
      {children}
    </group>
  );
}

function Walls() {
  const tex = useMemo(plaster, []);
  const stone = useMemo(ashlarWall, []);
  const green = { map: tex, color: GALLERY_GREEN, wains: '#2a1e17' };
  return (
    <group>
      <group position={[0, H / 2, BACK]}>
        <WallSegment w={W * 2} map={stone} color="#ffffff" wains="#bfae90" />
      </group>
      <group position={[-W, H / 2, MID]} rotation={[0, Math.PI / 2, 0]}>
        <WallSegment w={FRONT - BACK} {...green} />
      </group>
      <group position={[W, H / 2, MID]} rotation={[0, -Math.PI / 2, 0]}>
        <WallSegment w={FRONT - BACK} {...green} />
      </group>
      <group position={[0, H / 2, FRONT]} rotation={[0, Math.PI, 0]}>
        <WallSegment w={W * 2} {...green}>
          <Doorway />
        </WallSegment>
      </group>
    </group>
  );
}

/** The grand entrance behind the visitor. */
function Doorway() {
  const lang = useStore(s => s.lang);
  return (
    <group position={[0, -H / 2, 0.05]}>
      <mesh position={[0, 2.3, 0]}>
        <boxGeometry args={[3.2, 4.6, 0.04]} />
        <meshStandardMaterial color="#120d0a" roughness={0.9} />
      </mesh>
      {[-1, 1].map(s => (
        <mesh key={s} position={[s * 1.78, 2.4, 0.1]}>
          <boxGeometry args={[0.36, 4.8, 0.2]} />
          <meshStandardMaterial color="#efe5d3" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 4.95, 0.12]}>
        <boxGeometry args={[4.3, 0.36, 0.26]} />
        <meshStandardMaterial color="#efe5d3" roughness={0.5} />
      </mesh>
      <mesh position={[0, 5.15, 0.24]}>
        <boxGeometry args={[4.3, 0.05, 0.04]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <Text font={FONT} position={[0, 4.95, 0.26]} fontSize={0.15} letterSpacing={0.4} color="#5a3f1d" anchorX="center" anchorY="middle">
        {lang === 'fr' ? 'ENTRÉE · SORTIE' : 'ENTRANCE · EXIT'}
      </Text>
    </group>
  );
}

/* ───────────── ceiling ───────────── */

function Ceiling({ night }) {
  const glass = useRef();
  const dayC = useMemo(() => new Color('#cfe8ff'), []);
  const nightC = useMemo(() => new Color('#0a1430'), []);
  useFrame(() => {
    if (glass.current) glass.current.color.copy(dayC).lerp(nightC, night.k.current);
  });
  const beams = [], rosettes = [];
  for (let x = -W + 2; x < W; x += 4) beams.push(<mesh key={`bx${x}`} position={[x, H - 0.2, MID]}><boxGeometry args={[0.34, 0.4, FRONT - BACK]} /><meshStandardMaterial color="#efe4d0" roughness={0.7} /></mesh>);
  for (let z = BACK + 2; z < FRONT; z += 4) beams.push(<mesh key={`bz${z}`} position={[0, H - 0.2, z]}><boxGeometry args={[W * 2, 0.4, 0.34]} /><meshStandardMaterial color="#efe4d0" roughness={0.7} /></mesh>);
  for (let x = -W + 4; x < W; x += 4)
    for (let z = BACK + 4; z < FRONT; z += 4) {
      if (Math.hypot(x, z + 1) < 5.6) continue; // the oculus
      rosettes.push(<mesh key={`r${x}${z}`} position={[x, H - 0.04, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.28, 0.28, 0.06, 16]} /><meshStandardMaterial {...GOLD} /></mesh>);
    }
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, MID]}>
        <planeGeometry args={[W * 2, FRONT - BACK]} />
        <meshStandardMaterial color="#d9ccb4" roughness={0.9} />
      </mesh>
      {beams}
      {rosettes}
      {/* glass oculus */}
      <mesh position={[0, H - 0.01, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.6, 64]} />
        <meshBasicMaterial ref={glass} color="#cfe8ff" toneMapped={false} />
      </mesh>
      <mesh position={[0, H - 0.42, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.6, 5.2, 64]} />
        <meshStandardMaterial {...GOLD} side={2} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[0, H - 0.05, -1]} rotation={[0, (i / 12) * Math.PI, 0]}>
          <boxGeometry args={[9.2, 0.05, 0.05]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      ))}
      {/* light shaft from the oculus */}
      <mesh position={[0, H / 2, -1]}>
        <cylinderGeometry args={[4.4, 5.6, H, 48, 1, true]} />
        <meshBasicMaterial color="#fff4d8" transparent opacity={0.025} blending={AdditiveBlending} depthWrite={false} side={2} />
      </mesh>
    </group>
  );
}

/** Brass chandelier: glows softly by day, lights the hall at night. */
function Chandelier({ position, night }) {
  const mats = useRef([]);
  const bulbs = 10;
  useFrame(() => {
    const k = night.k.current;
    mats.current.forEach(m => m && (m.emissiveIntensity = MathUtils.lerp(0.9, 3.2, k)));
  });
  return (
    <group position={position}>
      <mesh position={[0, (H - position[1]) / 2, 0]}>
        <cylinderGeometry args={[0.025, 0.025, H - position[1], 6]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.9, 0.035, 10, 64]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.45, 0]}>
        <torusGeometry args={[0.5, 0.03, 10, 48]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {Array.from({ length: bulbs }, (_, i) => {
        const a = (i / bulbs) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]}>
            <mesh position={[0, 0.07, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 0.14, 8]} />
              <meshStandardMaterial color="#f4ecdc" />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshStandardMaterial ref={m => (mats.current[i] = m)} color="#ffe7b8" emissive="#ffcf86" emissiveIntensity={0.9} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Fabric banners hung from the coffers, one per room. */
function Banners() {
  const lang = useStore(s => s.lang);
  const shape = useMemo(() => {
    const s = new Shape();
    const w = 0.65, h = 2.7;
    s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, -h); s.lineTo(0, -h + 0.35); s.lineTo(-w, -h); s.lineTo(-w, 0);
    return s;
  }, []);
  const ink = new Color('#15121c');
  return (
    <group>
      {decades.map((d, i) => {
        const side = i < 2 ? -1 : 1;
        const z = i % 2 ? 0.6 : -4.2;
        const cloth = new Color(d.color).lerp(ink, 0.5);
        const face = (back) => (
          <group rotation={[0, back ? Math.PI : 0, 0]} position={[0, 0, back ? -0.012 : 0.012]}>
            <Text font={FONT} position={[0, -0.42, 0]} fontSize={0.1} letterSpacing={0.35} color="#f3e3bf" anchorX="center" anchorY="middle">
              {`${lang === 'fr' ? 'SALLE' : 'ROOM'} ${d.number}`}
            </Text>
            <Text font={FONT_SERIF} position={[0, -0.95, 0]} fontSize={0.3} color="#ffffff" anchorX="center" anchorY="middle">
              {d.years.split(/[–—-]/)[0]}
            </Text>
            <Text font={FONT_SERIF} position={[0, -1.25, 0]} fontSize={0.14} color="#f3e3bf" anchorX="center" anchorY="middle">
              {`— ${d.years.split(/[–—-]/)[1] || ''}`}
            </Text>
            <Text font={FONT} position={[0, -1.72, 0]} fontSize={0.07} maxWidth={1.1} textAlign="center" letterSpacing={0.18} color="#f3e3bf" anchorX="center" anchorY="middle">
              {dl(d, 'envName', lang).toUpperCase()}
            </Text>
          </group>
        );
        return (
          <group key={d.id} position={[side * 10.68, H - 0.95, z]} rotation={[0, -side * Math.PI / 2, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.035, 0.035, 1.55, 10]} />
              <meshStandardMaterial {...GOLD} />
            </mesh>
            <mesh position={[0, -0.03, 0]}>
              <shapeGeometry args={[shape]} />
              <meshStandardMaterial color={cloth} roughness={0.85} side={2} />
            </mesh>
            <mesh position={[0, -0.2, 0.006]}>
              <planeGeometry args={[1.3, 0.03]} />
              <meshStandardMaterial {...GOLD} />
            </mesh>
            {face(false)}
          </group>
        );
      })}
    </group>
  );
}

/* ───────────── columns ───────────── */

function Column({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.6, 1.1]} />
        <meshStandardMaterial color="#e7dfd0" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.68, 0]}>
        <torusGeometry args={[0.44, 0.08, 12, 32]} />
        <meshStandardMaterial color="#e7dfd0" roughness={0.4} />
      </mesh>
      <mesh position={[0, H / 2, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.41, H - 1.6, 20]} />
        <meshStandardMaterial color="#f2ece2" roughness={0.32} flatShading />
      </mesh>
      <mesh position={[0, H - 0.78, 0]}>
        <cylinderGeometry args={[0.56, 0.38, 0.42, 24]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.45} />
      </mesh>
      <mesh position={[0, H - 0.52, 0]}>
        <boxGeometry args={[1.16, 0.16, 1.16]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    </group>
  );
}

/* ───────────── paintings ───────────── */

const PAINTINGS = [
  { kind: 'city', z: -7, side: -1, fr: 'Réseau néon, 2007', en: 'Neon Network, 2007' },
  { kind: 'dna', z: -1.5, side: -1, fr: 'La double hélice, 2022', en: 'The Double Helix, 2022' },
  { kind: 'moon', z: 4, side: -1, fr: 'Nuit de l’Info, 2026', en: 'Night of IT, 2026' },
  { kind: 'cosmos', z: -7, side: 1, fr: 'L’ombre de M87*, 2019', en: 'The Shadow of M87*, 2019' },
  { kind: 'tunnel', z: -1.5, side: 1, fr: 'Sous la Manche, 1994', en: 'Under the Channel, 1994' },
  { kind: 'garden', z: 4, side: 1, fr: 'Jardin réparé, 2032?', en: 'A Garden Repaired, 2032?' },
  { kind: 'ocean', z: 9.5, side: 1, fr: 'L’horizon, 2046?', en: 'The Horizon, 2046?' },
];

function Painting({ kind, z, side, label, night }) {
  const map = useMemo(() => painting(kind), [kind]);
  const wash = useMemo(lightWash, []);
  const glow = useRef(), lamp = useRef(), pool = useRef();
  useFrame(() => {
    const k = night.k.current;
    if (glow.current) glow.current.emissiveIntensity = MathUtils.lerp(0.1, 0.6, k);
    if (pool.current) pool.current.opacity = MathUtils.lerp(0.45, 0.85, k);
  });
  const trim = (w, h, x, y) => (
    <mesh key={`${x}${y}`} position={[x, y, 0.03]}>
      <boxGeometry args={[w, h, 0.04]} />
      <meshStandardMaterial {...GOLD} />
    </mesh>
  );
  const PW = 4.6, PH = 3.4; // moulded wall panel around the painting
  return (
    <group position={[side * (W - 0.02), 3.3, z]} rotation={[0, -side * Math.PI / 2, 0]}>
      {/* moulded panel */}
      {trim(PW, 0.05, 0, PH / 2)}
      {trim(PW, 0.05, 0, -PH / 2)}
      {trim(0.05, PH, -PW / 2, 0)}
      {trim(0.05, PH, PW / 2, 0)}
      {/* wall wash from the picture light */}
      <mesh position={[0, 0.25, 0.025]}>
        <planeGeometry args={[4.2, 3.2]} />
        <meshBasicMaterial ref={pool} map={wash} transparent opacity={0.45} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* frame: gilded outer moulding + dark liner */}
      <mesh position={[0, 0, 0.08]} castShadow>
        <boxGeometry args={[3.25, 2.4, 0.14]} />
        <meshStandardMaterial color="#b88d45" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.12]}>
        <boxGeometry args={[2.95, 2.1, 0.12]} />
        <meshStandardMaterial color="#2a2018" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0, 0.185]}>
        <planeGeometry args={[2.6, 1.8]} />
        <meshStandardMaterial ref={glow} map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.1} roughness={0.6} />
      </mesh>
      {/* brass picture light */}
      <group position={[0, 1.42, 0.2]}>
        <mesh position={[0, 0, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.3, 6]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
        <mesh position={[0, -0.02, 0.32]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 1.5, 12]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
        <mesh ref={lamp} position={[0, -0.07, 0.32]}>
          <boxGeometry args={[1.4, 0.012, 0.05]} />
          <meshBasicMaterial color="#fff1cf" toneMapped={false} />
        </mesh>
      </group>
      {/* label card */}
      <mesh position={[2.05, -0.85, 0.035]}>
        <boxGeometry args={[0.7, 0.34, 0.02]} />
        <meshStandardMaterial color="#f7f2e8" />
      </mesh>
      <Text font={FONT} position={[2.05, -0.85, 0.05]} fontSize={0.045} maxWidth={0.6} color="#2b2218" anchorX="center" anchorY="middle" textAlign="center">
        {label}
      </Text>
    </group>
  );
}

/* ───────────── furniture & exhibits ───────────── */

function Bench({ position, rotation = 0 }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.44, 0]} castShadow>
        <boxGeometry args={[2.4, 0.14, 0.72]} />
        <meshStandardMaterial color="#3b1d18" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[2.3, 0.05, 0.62]} />
        <meshStandardMaterial color="#2a1714" roughness={0.6} />
      </mesh>
      {[-1, 1].map(s => (
        <mesh key={s} position={[s * 1.02, 0.18, 0]} castShadow>
          <boxGeometry args={[0.1, 0.36, 0.62]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      ))}
    </group>
  );
}

function Sculpture({ x, z, kind, label }) {
  const art = useRef();
  useFrame((_, d) => {
    if (art.current && kind === 'knot') art.current.rotation.y += d * 0.25;
  });
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.95, 1.1, 0.95]} />
        <meshStandardMaterial color="#efe8dc" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.12, 0]}>
        <boxGeometry args={[1.05, 0.05, 1.05]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[1.08, 0.06, 1.08]} />
        <meshStandardMaterial color="#2c3b35" roughness={0.4} />
      </mesh>
      <group ref={art} position={[0, 1.15, 0]}>
        {kind === 'knot' ? (
          <mesh position={[0, 0.62, 0]} castShadow>
            <torusKnotGeometry args={[0.32, 0.1, 160, 18, 2, 3]} />
            <meshStandardMaterial color="#8a5a2b" metalness={0.85} roughness={0.32} />
          </mesh>
        ) : (
          <>
            {[[0.34, 0, 0.34], [0.25, 0.08, 0.86], [0.17, -0.05, 1.25]].map(([r, ox, y], i) => (
              <mesh key={i} position={[ox, y, 0]} castShadow>
                <sphereGeometry args={[r, 32, 24]} />
                <meshStandardMaterial color="#f4f0e8" roughness={0.25} />
              </mesh>
            ))}
          </>
        )}
      </group>
      <Text font={FONT} position={[0, 0.8, 0.48]} fontSize={0.05} maxWidth={0.85} textAlign="center" color="#4a3a22" anchorX="center" anchorY="middle">
        {label}
      </Text>
    </group>
  );
}

function Rope({ a, b }) {
  const curve = useMemo(() => {
    const A = new Vector3(...a), B = new Vector3(...b);
    const M = A.clone().lerp(B, 0.5);
    M.y -= 0.28;
    return new CatmullRomCurve3([A, M, B]);
  }, [a, b]);
  return (
    <mesh>
      <tubeGeometry args={[curve, 24, 0.035, 8, false]} />
      <meshStandardMaterial color="#8c1527" roughness={0.6} />
    </mesh>
  );
}
function Stanchion({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.18, 0.2, 0.04, 24]} />
        <meshStandardMaterial color="#c9a560" metalness={0.95} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 1, 12]} />
        <meshStandardMaterial color="#c9a560" metalness={0.95} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial color="#c9a560" metalness={0.95} roughness={0.2} />
      </mesh>
    </group>
  );
}

/** Velvet ropes flank each portal and leave the centre open so visitors can step in. */
function Ropes() {
  return (
    <group>
      {decades.map((d, i) => {
        const x = portalX(i);
        const z = PORTAL_Z + 1.6;
        const posts = [[x - 2.3, 0, z + 0.6], [x - 1.1, 0, z], [x + 1.1, 0, z], [x + 2.3, 0, z + 0.6]];
        return (
          <group key={d.id}>
            {posts.map((p, k) => <Stanchion key={k} position={p} />)}
            <Rope a={[x - 2.3, 1, z + 0.6]} b={[x - 1.1, 1, z]} />
            <Rope a={[x + 1.1, 1, z]} b={[x + 2.3, 1, z + 0.6]} />
          </group>
        );
      })}
    </group>
  );
}

const atmoVertex = /* glsl */ `
varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const atmoFragment = /* glsl */ `
varying vec3 vN; varying vec3 vV; uniform vec3 uColor;
void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(uColor * f * 1.6, f); }`;

/** A real Earth: Natural Earth coastlines, climate colours, clouds, city lights and a blue rim of atmosphere. */
function Earth({ night }) {
  // on a return visit the textures already exist: show them at once (no swap after the reveal)
  const [tex, setTex] = useState(earthReady);
  const surface = useRef(), clouds = useRef(), mat = useRef();
  const atmo = useMemo(() => ({ uColor: { value: new Color('#7cc8ff') } }), []);
  useEffect(() => {
    if (tex) return undefined;
    let alive = true;
    // painting the Earth takes a moment: do it while the browser is idle (the welcome page),
    // never in the middle of a camera move
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => loadEarth().then(t => alive && setTex(t)).catch(() => {}), { timeout: 1500 });
    return () => { alive = false; cancel(id); };
  }, []);
  useFrame((_, d) => {
    if (surface.current) surface.current.rotation.y += d * 0.1;
    if (clouds.current) clouds.current.rotation.y += d * 0.13;
    if (mat.current) mat.current.emissiveIntensity = MathUtils.lerp(0.35, 2.2, night.k.current);
  });
  return (
    <group rotation={[0, 0, 0.41]}>
      <mesh ref={surface} castShadow>
        <sphereGeometry args={[0.72, 96, 64]} />
        {tex ? (
          <meshStandardMaterial key="earth" ref={mat} color="#ffffff" map={tex.map} emissiveMap={tex.lights} emissive="#ffd7a0" emissiveIntensity={0.35} roughness={0.62} metalness={0.05} />
        ) : (
          <meshStandardMaterial key="ocean" color="#1a5f90" roughness={0.5} />
        )}
      </mesh>
      {tex && (
        <mesh ref={clouds} scale={1.018}>
          <sphereGeometry args={[0.72, 64, 48]} />
          <meshStandardMaterial alphaMap={tex.clouds} color="#ffffff" transparent depthWrite={false} roughness={1} />
        </mesh>
      )}
      <mesh scale={1.09}>
        <sphereGeometry args={[0.72, 48, 32]} />
        <shaderMaterial uniforms={atmo} vertexShader={atmoVertex} fragmentShader={atmoFragment} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function ArchiveGlobe({ night }) {
  const orbit = useRef();
  useFrame(({ clock }) => {
    if (orbit.current) orbit.current.rotation.y = -clock.elapsedTime * 0.4;
  });
  return (
    <group position={[0, 0, -1]}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[1.35, 1.4, 0.12, 64]} />
        <meshStandardMaterial color="#2c3b35" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.0, 1.15, 0.96, 64]} />
        <meshStandardMaterial color="#e9e1d3" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 0.05, 64]} />
        <meshStandardMaterial color="#c9a560" metalness={0.9} roughness={0.25} />
      </mesh>
      <group position={[0, 2.15, 0]}>
        <Earth night={night} />
        {/* brass meridian ring, like a classic library globe */}
        <group rotation={[0, 0, 0.41]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.84, 0.018, 8, 128, Math.PI * 1.6]} />
            <meshStandardMaterial color="#c9a560" metalness={0.95} roughness={0.2} />
          </mesh>
        </group>
      </group>
      <group ref={orbit} position={[0, 2.15, 0]}>
        {decades.map((d, i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <mesh key={d.id} position={[Math.cos(a) * 1.3, Math.sin(a * 2) * 0.2, Math.sin(a) * 1.3]}>
              <sphereGeometry args={[0.06, 12, 12]} />
              <meshBasicMaterial color={d.color} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      {/* glass display case with brass edges */}
      <mesh position={[0, 2.15, 0]}>
        <boxGeometry args={[2.2, 2.1, 2.2]} />
        <meshStandardMaterial color="#eaf4ff" metalness={0.9} roughness={0.05} transparent opacity={0.08} depthWrite={false} />
      </mesh>
      {[[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 2.15, z]}>
          <boxGeometry args={[0.04, 2.1, 0.04]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
      ))}
      <mesh position={[0, 3.2, 0]}>
        <boxGeometry args={[2.28, 0.05, 2.28]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    </group>
  );
}

function Inscription() {
  return (
    <group position={[0, 5.6, BACK + 0.08]}>
      <Text font={FONT_SERIF} fontSize={0.62} color="#6a4c22" anchorX="center" anchorY="middle" letterSpacing={0.2}>
        MUSÉE 2046
      </Text>
      <Text font={FONT} position={[0, -0.55, 0]} fontSize={0.16} color="#7a5a2a" anchorX="center" anchorY="middle" letterSpacing={0.4}>
        L’ARCHIVE DE L’HUMANITÉ · THE ARCHIVE OF HUMANITY
      </Text>
    </group>
  );
}

export default memo(MuseumHall);
function MuseumHall({ onEnter, diving, quality, onCasino }) {
  const night = useNight();
  const lang = useStore(s => s.lang);
  return (
    <>
      <Lighting night={night} />
      <Floor quality={quality} />
      <FloorInlays />
      <Runner />
      <Walls />
      <Ceiling night={night} />
      <Chandelier position={[-7, H - 1.9, 6.4]} night={night} />
      <Chandelier position={[7, H - 1.9, 6.4]} night={night} />
      <Banners />
      <Inscription />
      {[-11.2, 11.2].flatMap(x => [-8.5, -4.2, 0.6, 6.8].map(z => <Column key={`${x}${z}`} position={[x, 0, z]} />))}
      {PAINTINGS.map(p => (
        <Painting key={p.kind} {...p} label={lang === 'fr' ? p.fr : p.en} night={night} />
      ))}
      {BENCHES.map(b => <Bench key={b.x} position={[b.x, 0, b.z]} rotation={Math.PI / 2} />)}
      {SCULPTURES.map(s => <Sculpture key={s.kind} {...s} label={lang === 'fr' ? s.fr : s.en} />)}
      <Ropes />
      <ArchiveGlobe night={night} />
      {decades.map((d, i) => (
        <Portal key={d.id} decade={d} index={i} onEnter={onEnter} diving={diving} />
      ))}
      <CasinoTable position={[-6.4, 0, 3.4]} rotation={0.5} onOpen={onCasino} />
      <Sparkles count={60} scale={[9, 6, 9]} position={[0, 3.5, -1]} size={2.2} speed={0.2} color="#fff3d0" opacity={0.6} />
    </>
  );
}
