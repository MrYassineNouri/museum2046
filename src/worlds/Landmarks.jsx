import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';

const Std = props => <meshStandardMaterial metalness={0.4} roughness={0.3} {...props} />;

function Phone({ color }) {
  return (
    <group rotation={[0.08, -0.22, 0.04]}>
      <mesh><boxGeometry args={[1.15, 2.2, 0.12]} /><Std color="#c3cac5" metalness={0.85} roughness={0.15} /></mesh>
      <mesh position={[0, 0.05, 0.065]}><boxGeometry args={[1.0, 1.75, 0.01]} /><meshStandardMaterial color="#0c1a2a" emissive={color} emissiveIntensity={0.9} toneMapped={false} /></mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-0.3 + (i % 3) * 0.3, 0.6 - Math.floor(i / 3) * 0.32, 0.075]}>
          <boxGeometry args={[0.2, 0.2, 0.01]} />
          <meshBasicMaterial color={['#ffd36e', '#7fe3ff', '#ff8fb1', '#8df0a5'][i % 4]} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, -0.95, 0.07]}><circleGeometry args={[0.07, 20]} /><Std color="#e9e4d8" /></mesh>
    </group>
  );
}

function Higgs({ color }) {
  const g = useRef();
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => { if (i > 0) c.rotation.set(clock.elapsedTime * (0.6 + i * 0.13), clock.elapsedTime * 0.4 * i, 0); });
  });
  return (
    <group ref={g}>
      <mesh><sphereGeometry args={[0.22, 24, 24]} /><meshBasicMaterial color="#fff5d5" toneMapped={false} /></mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i}><torusGeometry args={[0.6 + i * 0.16, 0.025, 8, 80]} /><meshStandardMaterial color={i % 2 ? color : '#ffd9a0'} emissive={i % 2 ? color : '#ffb460'} emissiveIntensity={1.6} toneMapped={false} /></mesh>
      ))}
    </group>
  );
}

function Telescope({ color }) {
  return (
    <group rotation={[0.5, 0, -0.3]}>
      <mesh><cylinderGeometry args={[0.42, 0.42, 2.2, 32]} /><Std color="#d4d9dc" metalness={0.9} roughness={0.2} /></mesh>
      <mesh position={[0, 1.12, 0]}><cylinderGeometry args={[0.38, 0.38, 0.04, 32]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      {[-1, 1].map(s => (
        <mesh key={s} position={[s * 1.05, 0, 0]}><boxGeometry args={[1.2, 1.6, 0.03]} /><meshStandardMaterial color="#20306e" emissive="#3a59ff" emissiveIntensity={0.5} metalness={0.9} roughness={0.1} /></mesh>
      ))}
    </group>
  );
}

function Comet() {
  return (
    <group>
      <mesh scale={[1.4, 0.8, 0.75]} rotation={[0.25, 0.1, -0.12]}><icosahedronGeometry args={[0.8, 2]} /><Std color="#7d705d" roughness={0.95} metalness={0.05} flatShading /></mesh>
      <mesh position={[0.95, 0.35, 0]} scale={[0.7, 0.55, 0.55]}><icosahedronGeometry args={[0.8, 2]} /><Std color="#6b604f" roughness={0.95} metalness={0.05} flatShading /></mesh>
      <mesh position={[0.2, 0.82, 0.25]} rotation={[0.4, 0, -0.2]}><octahedronGeometry args={[0.13, 0]} /><meshStandardMaterial color="#d8e3d4" emissive="#a4dff4" emissiveIntensity={1.2} toneMapped={false} /></mesh>
      <mesh position={[-2, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.7, 3.2, 24, 1, true]} /><meshBasicMaterial color="#bfefff" transparent opacity={0.12} depthWrite={false} side={2} /></mesh>
    </group>
  );
}

function Ligo({ color }) {
  const waves = useRef();
  useFrame(({ clock }) => {
    waves.current?.children.forEach((m, i) => {
      const t = (clock.elapsedTime * 0.5 + i / 4) % 1;
      m.scale.setScalar(0.3 + t * 2.4);
      m.material.opacity = (1 - t) * 0.7;
    });
  });
  return (
    <group>
      <mesh position={[0, -0.6, 0]}><boxGeometry args={[0.35, 0.35, 0.35]} /><meshStandardMaterial color="#f0b86c" emissive="#dc7b28" emissiveIntensity={1} /></mesh>
      <mesh position={[1.2, -0.6, 0]}><boxGeometry args={[2.4, 0.12, 0.12]} /><Std color="#d6d6c4" /></mesh>
      <mesh position={[0, -0.6, -1.2]}><boxGeometry args={[0.12, 0.12, 2.4]} /><Std color="#d6d6c4" /></mesh>
      <group position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh><sphereGeometry args={[0.16, 16, 16]} /><meshBasicMaterial color="#111" /></mesh>
        <mesh position={[0.35, 0, 0]}><sphereGeometry args={[0.13, 16, 16]} /><meshBasicMaterial color="#111" /></mesh>
        <group ref={waves}>
          {[0, 1, 2, 3].map(i => (
            <mesh key={i}><ringGeometry args={[0.95, 1, 64]} /><meshBasicMaterial color={color} transparent toneMapped={false} side={2} /></mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function BlackHole() {
  const disk = useRef();
  useFrame((_, d) => { if (disk.current) disk.current.rotation.z += d * 0.8; });
  return (
    <group>
      <mesh><sphereGeometry args={[0.7, 40, 40]} /><meshBasicMaterial color="#000" /></mesh>
      <mesh ref={disk} rotation={[1.2, 0.2, 0]}>
        <torusGeometry args={[1.15, 0.22, 24, 120]} />
        <meshStandardMaterial color="#ffbd77" emissive="#ff7a2e" emissiveIntensity={2.6} toneMapped={false} />
      </mesh>
      <mesh><torusGeometry args={[0.78, 0.04, 12, 120]} /><meshBasicMaterial color="#fff0d6" toneMapped={false} /></mesh>
    </group>
  );
}

function Helix({ color, protein = false }) {
  return (
    <group>
      {Array.from({ length: 22 }, (_, i) => {
        const t = i * 0.36;
        const y = (i - 10.5) * 0.12;
        const a = [Math.cos(t) * 0.6, y, Math.sin(t) * 0.6];
        const b = [-a[0], y, -a[2]];
        if (protein) {
          const r = 0.45 + Math.sin(i * 0.9) * 0.25;
          return <mesh key={i} position={[Math.cos(t * 1.7) * r, y, Math.sin(t * 1.7) * r]}><sphereGeometry args={[0.12, 14, 14]} /><meshStandardMaterial color={i % 3 ? color : '#ffd9a0'} emissive={color} emissiveIntensity={0.5} /></mesh>;
        }
        return (
          <group key={i}>
            <mesh position={a}><sphereGeometry args={[0.085, 14, 14]} /><meshStandardMaterial color={i % 2 ? color : '#e8d4b0'} emissive={color} emissiveIntensity={0.5} /></mesh>
            <mesh position={b}><sphereGeometry args={[0.085, 14, 14]} /><meshStandardMaterial color={i % 2 ? '#b3edcf' : '#e4a3ba'} emissive={color} emissiveIntensity={0.4} /></mesh>
            <mesh position={[0, y, 0]} rotation={[0, -t, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 1.2, 6]} /><meshBasicMaterial color="#f1e4cc" /></mesh>
          </group>
        );
      })}
    </group>
  );
}

function Helicopter({ color }) {
  const rotor = useRef();
  useFrame((_, d) => { if (rotor.current) rotor.current.rotation.y += d * 18; });
  return (
    <group>
      <mesh><boxGeometry args={[0.5, 0.4, 0.5]} /><Std color="#d9d2c4" /></mesh>
      {[0, 1, 2, 3].map(i => (
        <mesh key={i} position={[Math.cos(i * 1.57 + 0.78) * 0.35, -0.45, Math.sin(i * 1.57 + 0.78) * 0.35]} rotation={[Math.sin(i * 1.57 + 0.78) * 0.3, 0, -Math.cos(i * 1.57 + 0.78) * 0.3]}>
          <cylinderGeometry args={[0.02, 0.02, 0.7, 6]} /><Std color="#c8c8c8" />
        </mesh>
      ))}
      <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.03, 0.03, 0.7, 8]} /><Std color="#999" /></mesh>
      <group ref={rotor} position={[0, 0.75, 0]}>
        <mesh><boxGeometry args={[2.4, 0.02, 0.14]} /><Std color="#333" /></mesh>
        <mesh position={[0, 0.16, 0]} rotation={[0, 1.2, 0]}><boxGeometry args={[2.4, 0.02, 0.14]} /><Std color="#333" /></mesh>
      </group>
      <mesh position={[0, 0.95, 0]}><boxGeometry args={[0.35, 0.02, 0.25]} /><meshStandardMaterial color="#20306e" emissive={color} emissiveIntensity={0.5} /></mesh>
    </group>
  );
}

function Webb() {
  return (
    <group>
      {Array.from({ length: 7 }, (_, i) => {
        const a = i === 0 ? 0 : ((i - 1) * Math.PI) / 3;
        const r = i === 0 ? 0 : 0.6;
        return (
          <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.08, 6]} />
            <meshStandardMaterial color="#f1c663" emissive="#c5861f" emissiveIntensity={0.6} metalness={0.95} roughness={0.12} />
          </mesh>
        );
      })}
      <mesh position={[0, -1.2, -0.3]} rotation={[0.2, 0, 0]}><boxGeometry args={[2.6, 0.03, 1.4]} /><meshStandardMaterial color="#e2b8ff" emissive="#9c6bff" emissiveIntensity={0.4} metalness={0.9} roughness={0.1} /></mesh>
    </group>
  );
}

function Probe({ color }) {
  return (
    <group rotation={[0.2, 0.4, 0]}>
      <mesh><cylinderGeometry args={[0.35, 0.35, 1, 16]} /><Std color="#c9ccd1" metalness={0.85} /></mesh>
      <mesh position={[0, 0.65, 0]} rotation={[Math.PI, 0, 0]}><sphereGeometry args={[0.7, 32, 8, 0, Math.PI * 2, 0, 0.8]} /><Std color="#eaeaea" side={2} /></mesh>
      {[-1, 1].map(s => (
        <group key={s} position={[s * 1.9, 0, 0]}>
          <mesh><boxGeometry args={[3, 0.02, 0.8]} /><meshStandardMaterial color="#1c2a5e" emissive={color} emissiveIntensity={0.35} metalness={0.9} roughness={0.15} /></mesh>
        </group>
      ))}
    </group>
  );
}

function Energy({ color }) {
  const g = useRef();
  useFrame(({ clock }) => {
    g.current?.children.forEach((m, i) => { if (m.material) m.material.emissiveIntensity = 0.6 + Math.max(0, Math.sin(clock.elapsedTime * 3 - i)) * 2; });
  });
  return (
    <group ref={g}>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.1, Math.sin(i * 2) * 0.15, Math.sin(a) * 1.1]}>
            <octahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} toneMapped={false} />
          </mesh>
        );
      })}
      <mesh><icosahedronGeometry args={[0.45, 1]} /><meshStandardMaterial color="#fff6d0" emissive="#ffd36e" emissiveIntensity={1.5} toneMapped={false} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.1, 0.02, 8, 80]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
    </group>
  );
}

function Globe({ color }) {
  return (
    <group>
      <mesh><sphereGeometry args={[0.95, 40, 32]} /><meshStandardMaterial color="#1e7f6a" emissive="#0f5a4a" emissiveIntensity={0.6} roughness={0.5} /></mesh>
      <mesh scale={1.02}><icosahedronGeometry args={[0.95, 2]} /><meshBasicMaterial color={color} wireframe transparent opacity={0.5} /></mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const a = i * 2.4, b = Math.sin(i * 1.7) * 1.1;
        return <mesh key={i} position={[Math.cos(a) * Math.cos(b) * 1, Math.sin(b) * 1, Math.sin(a) * Math.cos(b) * 1]}><sphereGeometry args={[0.05, 8, 8]} /><meshBasicMaterial color="#fff3b0" toneMapped={false} /></mesh>;
      })}
    </group>
  );
}

function Commons({ color }) {
  return (
    <group>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[0, -0.8 + i * 0.4, 0]} rotation={[0, i * 0.35, 0]}>
          <boxGeometry args={[1.6 - i * 0.22, 0.12, 1.6 - i * 0.22]} />
          <meshStandardMaterial color={i % 2 ? color : '#fff1d0'} emissive={color} emissiveIntensity={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.3, 0]}><sphereGeometry args={[0.22, 20, 20]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
    </group>
  );
}

function Archive({ color }) {
  return (
    <group>
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1, Math.sin(i) * 0.2, Math.sin(a) * 1]} rotation={[0, -a, 0.2]}>
            <boxGeometry args={[0.08, 1.1, 0.7]} />
            <meshStandardMaterial color="#fff0dc" emissive={color} emissiveIntensity={0.7} />
          </mesh>
        );
      })}
      <mesh><octahedronGeometry args={[0.45, 0]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} toneMapped={false} flatShading /></mesh>
    </group>
  );
}

function Landscape({ color }) {
  return (
    <group position={[0, -0.6, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.6, 48]} /><meshStandardMaterial color="#2f6b46" /></mesh>
      {Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.1, r = 0.4 + (i % 4) * 0.3;
        return (
          <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
            <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.03, 0.05, 0.4, 6]} /><Std color="#7a5a3a" /></mesh>
            <mesh position={[0, 0.5, 0]}><icosahedronGeometry args={[0.22, 0]} /><meshStandardMaterial color={i % 3 ? '#5fbf6d' : color} flatShading /></mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0.6]}><planeGeometry args={[0.2, 3.2]} /><meshStandardMaterial color="#6fc3ff" emissive="#3aa0ff" emissiveIntensity={0.6} /></mesh>
    </group>
  );
}

function OceanNet({ color }) {
  const g = useRef();
  useFrame(({ clock }) => { if (g.current) g.current.position.y = Math.sin(clock.elapsedTime) * 0.1; });
  return (
    <group ref={g}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.5, 1.5, 6, 1]} /><meshStandardMaterial color="#2c6fa8" emissive="#1d4f80" emissiveIntensity={0.6} side={2} /></mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return <mesh key={i} position={[Math.cos(a) * 1.5, 0.2, Math.sin(a) * 1.5]}><sphereGeometry args={[0.1, 12, 12]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>;
      })}
      <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.04, 0.04, 1.2, 8]} /><Std color="#ddd" /></mesh>
      <mesh position={[0, 1.25, 0]}><sphereGeometry args={[0.14, 16, 16]} /><meshBasicMaterial color="#fff" toneMapped={false} /></mesh>
    </group>
  );
}

const MAP = {
  phone: Phone, higgs: Higgs, telescope: Telescope, comet: Comet, ligo: Ligo, blackhole: BlackHole,
  mrna: Helix, genome: Helix, crispr: Helix, protein: p => <Helix {...p} protein />, helicopter: Helicopter,
  webb: Webb, probe: Probe, energy: Energy, climate: Globe, commons: Commons, archive: Archive,
  landscape: Landscape, ocean: OceanNet,
};

/**
 * Presents the current event's sculpture and morphs (shrink → swap → grow with a spin)
 * when the visitor changes chapter.
 */
export function LandmarkStage({ scene, color }) {
  const [shown, setShown] = useState(scene);
  const target = useRef(1);
  const scale = useRef(0);
  const g = useRef();
  useEffect(() => {
    if (scene !== shown) target.current = 0;
  }, [scene, shown]);
  useFrame(({ clock }, delta) => {
    const d = Math.min(delta, 0.05);
    scale.current = MathUtils.damp(scale.current, target.current, 9, d);
    if (target.current === 0 && scale.current < 0.02) {
      setShown(scene);
      target.current = 1;
    }
    if (g.current) {
      const s = MathUtils.smootherstep(scale.current, 0, 1);
      g.current.scale.setScalar(Math.max(0.0001, s));
      g.current.rotation.y = clock.elapsedTime * 0.25 + (1 - s) * 3;
      g.current.position.y = Math.sin(clock.elapsedTime * 0.9) * 0.12;
    }
  });
  const Comp = MAP[shown] || Energy;
  return (
    <group ref={g}>
      <Comp color={color} />
    </group>
  );
}
