import { CloudBank, FlyingCars, Rain } from './ambience';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Grid, Sparkles, MeshReflectorMaterial } from '@react-three/drei';
import { AdditiveBlending, CanvasTexture, Color, Object3D, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';
import { rng, SkyDome } from './shared';

// Paint on the CPU: a GPU-backed 2D canvas defers all its drawing to the first texture
// upload, which froze the page for seconds on integrated GPUs.
const CPU2D = { willReadFrequently: true };

function windowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d', CPU2D);
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128);
  const r = rng(7);
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) {
    const v = r();
    if (v > 0.45) {
      g.fillStyle = v > 0.9 ? '#ffd38a' : v > 0.7 ? '#8fdcff' : '#2f6c9a';
      g.fillRect(x, y, 4, 5);
    }
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(2, 3);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Layout of towers along both sides of a central avenue. */
function useTowers(count) {
  return useMemo(() => {
    const r = rng(42);
    const list = [];
    let tries = 0;
    while (list.length < count && tries < 2000) {
      tries++;
      const x = (r() - 0.5) * 70;
      const z = -r() * 70 + 12;
      if (Math.abs(x) < 6.5 && z > -26) continue; // keep the avenue clear
      if (Math.hypot(x, z + 34) < 7) continue; // space for the spire
      const h = 3 + Math.pow(r(), 2.2) * 22 + (Math.abs(x) > 18 ? 6 : 0);
      const w = 1.4 + r() * 2.6;
      const d = 1.4 + r() * 2.6;
      list.push({ x, z, h, w, d, tint: r() });
    }
    return list;
  }, [count]);
}

function Towers({ count }) {
  const towers = useTowers(count);
  const ref = useRef();
  const tex = useMemo(windowTexture, []);
  useLayoutEffect(() => {
    const o = new Object3D();
    const c = new Color();
    towers.forEach((t, i) => {
      o.position.set(t.x, t.h / 2, t.z);
      o.scale.set(t.w, t.h, t.d);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      c.set(t.tint > 0.75 ? '#1d2c4d' : t.tint > 0.4 ? '#122036' : '#0d1729');
      ref.current.setColorAt(i, c);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [towers]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, towers.length]} castShadow={false}>
      <boxGeometry />
      <meshStandardMaterial emissiveMap={tex} emissive="#ffffff" emissiveIntensity={1.6} metalness={0.6} roughness={0.35} />
    </instancedMesh>
  );
}

/** Rooftop beacons + light pillars. */
function Beacons({ count }) {
  const towers = useTowers(count);
  const tall = useMemo(() => towers.filter(t => t.h > 13).slice(0, 18), [towers]);
  const group = useRef();
  useFrame(({ clock }) => {
    group.current?.children.forEach((m, i) => {
      if (m.material) m.material.opacity = 0.35 + Math.sin(clock.elapsedTime * 2 + i) * 0.25;
    });
  });
  return (
    <group ref={group}>
      {tall.map((t, i) => (
        <mesh key={i} position={[t.x, t.h + 6, t.z]}>
          <cylinderGeometry args={[0.05, 0.12, 12, 6, 1, true]} />
          <meshBasicMaterial color={i % 3 ? '#48bfff' : '#f6c876'} transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Data packets travelling along network links between rooftops. */
function Packets({ count, links = 26 }) {
  const towers = useTowers(count);
  const routes = useMemo(() => {
    const r = rng(9);
    const tall = towers.filter(t => t.h > 8);
    return Array.from({ length: Math.min(links, tall.length - 1) }, () => {
      const a = tall[Math.floor(r() * tall.length)];
      const b = tall[Math.floor(r() * tall.length)];
      return { a: new Vector3(a.x, a.h + 0.4, a.z), b: new Vector3(b.x, b.h + 0.4, b.z), speed: 0.12 + r() * 0.25, off: r() };
    }).filter(l => l.a.distanceTo(l.b) > 4);
  }, [towers, links]);
  const ref = useRef();
  const lines = useMemo(() => routes.flatMap(r => [r.a.x, r.a.y, r.a.z, r.b.x, r.b.y, r.b.z]), [routes]);
  const tmp = useMemo(() => ({ o: new Object3D(), v: new Vector3() }), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    routes.forEach((r, i) => {
      const t = (clock.elapsedTime * r.speed + r.off) % 1;
      tmp.v.lerpVectors(r.a, r.b, t);
      tmp.v.y += Math.sin(t * Math.PI) * 2.5;
      tmp.o.position.copy(tmp.v);
      tmp.o.updateMatrix();
      ref.current.setMatrixAt(i, tmp.o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, routes.length]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshBasicMaterial color="#bff0ff" toneMapped={false} />
      </instancedMesh>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(lines), 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#48bfff" transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} />
      </lineSegments>
    </group>
  );
}

/** The broadcast spire at the end of the avenue. */
function Spire() {
  const rings = useRef();
  useFrame(({ clock }) => {
    if (!rings.current) return;
    rings.current.children.forEach((m, i) => {
      const t = (clock.elapsedTime * 0.35 + i / 3) % 1;
      m.position.y = 4 + t * 30;
      m.scale.setScalar(1 + t * 3);
      m.material.opacity = (1 - t) * 0.8;
    });
  });
  return (
    <group position={[0, 0, -34]}>
      <mesh position={[0, 16, 0]}>
        <cylinderGeometry args={[0.6, 2.4, 32, 6]} />
        <meshStandardMaterial color="#0f1d33" emissive="#123a66" emissiveIntensity={0.6} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 35, 0]}>
        <octahedronGeometry args={[1.4, 0]} />
        <meshBasicMaterial color="#9fe6ff" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 35, 2]} color="#48bfff" intensity={60} distance={60} />
      <group ref={rings}>
        {[0, 1, 2].map(i => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.6, 0.05, 6, 48]} />
            <meshBasicMaterial color="#48bfff" transparent opacity={0.6} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Light strips running down the avenue toward the spire. */
function Avenue() {
  const strips = useRef();
  useFrame(({ clock }) => {
    strips.current?.children.forEach((m, i) => {
      m.material.opacity = 0.35 + 0.35 * Math.max(0, Math.sin(clock.elapsedTime * 3 - i * 0.55));
    });
  });
  return (
    <group ref={strips}>
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[0, 0.02, 6 - i * 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 1.2]} />
          <meshBasicMaterial color="#f6c876" transparent opacity={0.5} toneMapped={false} />
        </mesh>
      ))}
      {[-4.4, 4.4].map(x => (
        <mesh key={x} position={[x, 0.03, -10]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.06, 40]} />
          <meshBasicMaterial color="#48bfff" transparent opacity={0.8} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function City({ lite = false }) {
  const count = lite ? 90 : 170;
  return (
    <>
      <color attach="background" args={['#040814']} />
      <fog attach="fog" args={['#071027', 14, lite ? 60 : 75]} />
      <SkyDome top="#02030a" mid="#0c1d3d" bottom="#03050c" sun="#2f6cff" sunDir={[0, 0.05, -1]} sunSize={0.4} stars={0.9} />
      <ambientLight intensity={0.5} color="#9ec9ff" />
      <hemisphereLight args={['#4a7dff', '#0a0f1c', 0.6]} />
      <directionalLight position={[-6, 12, 6]} intensity={0.8} color="#b9d4ff" />
      <pointLight position={[0, 4, -6]} color="#48bfff" intensity={20} distance={18} />
      <Grid
        position={[0, 0.005, 0]}
        args={[120, 120]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#123a66"
        sectionSize={5}
        sectionThickness={1.1}
        sectionColor="#48bfff"
        fadeDistance={lite ? 45 : 60}
        fadeStrength={1.4}
        infiniteGrid
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -20]}>
        <planeGeometry args={[160, 160]} />
        {lite ? (
          <meshStandardMaterial color="#050b18" metalness={0.85} roughness={0.35} />
        ) : (
          <MeshReflectorMaterial color="#060c1a" metalness={0.6} roughness={0.55} blur={[320, 90]} resolution={512} mixBlur={1.2} mixStrength={2.4} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3} mirror={0.4} />
        )}
      </mesh>
      <Avenue />
      <Towers count={count} />
      <Beacons count={count} />
      <Packets count={count} links={lite ? 14 : 30} />
      <Spire />
      <Sparkles count={lite ? 40 : 120} scale={[30, 10, 40]} position={[0, 5, -10]} size={2.2} speed={0.4} color="#8fdcff" />
      <FlyingCars count={lite ? 12 : 28} />
      <Rain count={lite ? 500 : 1600} />
      {!lite && <CloudBank count={7} y={30} color="#1b2c55" opacity={0.55} speed={0.4} seed={11} />}
    </>
  );
}
