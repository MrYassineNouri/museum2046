import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MeshReflectorMaterial, Sparkles, Stars } from '@react-three/drei';
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import { decades } from '../data/decades';
import Portal, { PORTAL_Z, portalX } from './Portal';

function DomeRib({ points, color }) {
  const curve = useMemo(() => new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))), [points]);
  return (
    <mesh>
      <tubeGeometry args={[curve, 64, 0.035, 8, false]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} metalness={0.5} roughness={0.24} />
    </mesh>
  );
}

function ArchiveGlobe() {
  const globe = useRef();
  const orbit = useRef();
  useFrame(({ clock }, d) => {
    if (globe.current) globe.current.rotation.y += d * 0.12;
    if (orbit.current) orbit.current.rotation.y = -clock.elapsedTime * 0.4;
  });
  return (
    <group position={[0, 0, -2.6]}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.94, 1.12, 0.3, 64]} />
        <meshStandardMaterial color="#101f2b" metalness={0.82} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.9, 0.94, 0.055, 64]} />
        <meshStandardMaterial color="#60d8ff" emissive="#28a7ff" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      <group ref={globe} position={[0, 1.35, 0]}>
        <mesh>
          <sphereGeometry args={[0.68, 48, 32]} />
          <meshStandardMaterial color="#0874a4" emissive="#068cff" emissiveIntensity={1.1} metalness={0.42} roughness={0.2} />
        </mesh>
        <mesh scale={1.01}>
          <icosahedronGeometry args={[0.685, 3]} />
          <meshBasicMaterial color="#a2efff" transparent opacity={0.55} wireframe />
        </mesh>
        <mesh rotation={[0.38, 0, 0.2]}>
          <torusGeometry args={[0.91, 0.014, 8, 128]} />
          <meshBasicMaterial color="#c2f4ff" toneMapped={false} />
        </mesh>
        <mesh rotation={[-0.42, 0.35, -0.2]}>
          <torusGeometry args={[1.04, 0.012, 8, 128]} />
          <meshBasicMaterial color="#ffc778" toneMapped={false} />
        </mesh>
      </group>
      {/* four orbiting motes — one per decade */}
      <group ref={orbit} position={[0, 1.35, 0]}>
        {decades.map((d, i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <mesh key={d.id} position={[Math.cos(a) * 1.25, Math.sin(a * 2) * 0.2, Math.sin(a) * 1.25]}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <meshBasicMaterial color={d.color} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <pointLight position={[0, 1.5, 0.4]} color="#38bfff" intensity={8} distance={8} />
    </group>
  );
}

function Floor({ quality }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
      <planeGeometry args={[30, 27]} />
      {quality === 'high' ? (
        <MeshReflectorMaterial
          resolution={512}
          blur={[300, 80]}
          mixBlur={1}
          mixStrength={2.2}
          roughness={0.75}
          depthScale={0.8}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#0d1e2c"
          metalness={0.6}
          mirror={0.6}
        />
      ) : (
        <meshStandardMaterial color="#14283a" roughness={0.3} metalness={0.5} />
      )}
    </mesh>
  );
}

/** Light trails on the floor guiding the visitor to each portal. */
function FloorGuides() {
  const g = useRef();
  useFrame(({ clock }) => {
    g.current?.children.forEach((m, i) => {
      const k = i % 10;
      m.material.opacity = 0.15 + 0.6 * Math.max(0, Math.sin(clock.elapsedTime * 2.4 - k * 0.6));
    });
  });
  return (
    <group ref={g}>
      {decades.flatMap((d, i) =>
        Array.from({ length: 10 }, (_, k) => {
          const t = k / 9;
          const x = MathUtils.lerp(0, portalX(i), t);
          const z = MathUtils.lerp(4.5, PORTAL_Z + 1.4, t);
          return (
            <mesh key={`${d.id}-${k}`} position={[x, 0.01, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.07, 12]} />
              <meshBasicMaterial color={d.color} transparent opacity={0.4} toneMapped={false} />
            </mesh>
          );
        }),
      )}
    </group>
  );
}

/** Animates the camera through the chosen portal. */
export function PortalDive({ target, onDone }) {
  const { camera } = useThree();
  const state = useRef(null);
  useFrame((_, delta) => {
    if (!target) return;
    if (!state.current || state.current.id !== target.id) {
      state.current = {
        id: target.id,
        t: 0,
        from: camera.position.clone(),
        fromRot: { x: camera.rotation.x, y: camera.rotation.y },
        fov: camera.fov,
        done: false,
      };
    }
    const s = state.current;
    s.t = Math.min(1, s.t + Math.min(delta, 0.05) / 1.7);
    // ease-in-out with a strong push at the end
    const e = s.t < 0.5 ? 4 * s.t * s.t * s.t : 1 - Math.pow(-2 * s.t + 2, 3) / 2;
    const end = new Vector3(target.x, 1.66, PORTAL_Z + 0.15);
    camera.position.lerpVectors(s.from, end, e);
    // shortest yaw back to facing forward
    const yaw = Math.atan2(Math.sin(s.fromRot.y), Math.cos(s.fromRot.y));
    camera.rotation.set(MathUtils.lerp(s.fromRot.x, 0, e), MathUtils.lerp(yaw, 0, e), 0);
    camera.fov = MathUtils.lerp(s.fov, s.fov + 22, Math.pow(s.t, 3));
    camera.updateProjectionMatrix();
    if (s.t >= 1 && !s.done) {
      s.done = true;
      onDone?.(target);
    }
  });
  return null;
}

export default function HallWorld({ onEnter, diving, quality }) {
  const lite = true;
  return (
    <>
      <color attach="background" args={['#06101a']} />
      <fog attach="fog" args={['#06101a', 22, 46]} />
      <ambientLight intensity={1.1} color="#d8ebff" />
      <directionalLight position={[0, 10, 7]} intensity={1.6} color="#fff3dc" />
      <pointLight position={[-7, 5, -1]} color="#4ac7ff" intensity={13} distance={15} />
      <pointLight position={[7, 5, -1]} color="#ffbc6e" intensity={12} distance={15} />
      <Stars radius={58} depth={35} count={1200} factor={2.6} saturation={0.4} fade speed={0.3} />
      {[-8, -4, 0, 4, 8].map(z => (
        <DomeRib key={`x${z}`} points={[[-12, 4, z], [-9, 7.4, z], [-5, 9.1, z], [0, 10.4, z], [5, 9.1, z], [9, 7.4, z], [12, 4, z]]} color="#55aeea" />
      ))}
      {[-9, -6, -3, 3, 6, 9].map(x => (
        <DomeRib key={`z${x}`} points={[[x, 4, -10], [x, 7.2, -7], [x, 9.3, -3], [x, 10.2, 0], [x, 9.3, 3], [x, 7.2, 7], [x, 4, 10]]} color="#c2a978" />
      ))}
      <mesh position={[0, -0.4, 0]}>
        <sphereGeometry args={[14, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color="#0d3151" transparent opacity={0.18} side={2} depthWrite={false} />
      </mesh>
      <Floor quality={quality} />
      {Array.from({ length: 15 }, (_, i) => {
        const n = i - 7;
        return (
          <group key={n}>
            <mesh position={[n * 2, 0.003, 0]}>
              <boxGeometry args={[0.018, 0.004, 25]} />
              <meshBasicMaterial color="#8acbe9" transparent opacity={0.16} />
            </mesh>
            <mesh position={[0, 0.003, n * 2]}>
              <boxGeometry args={[29, 0.004, 0.018]} />
              <meshBasicMaterial color="#8acbe9" transparent opacity={0.14} />
            </mesh>
          </group>
        );
      })}
      <FloorGuides />
      {[[-14, 2.5, 0], [14, 2.5, 0], [0, 2.5, -12]].map((p, i) => (
        <group key={i} position={p} rotation={[0, i < 2 ? Math.PI / 2 : 0, 0]}>
          <mesh>
            <boxGeometry args={[25, 5, 0.4]} />
            <meshStandardMaterial color="#263746" roughness={0.48} metalness={0.42} />
          </mesh>
          <mesh position={[0, -2.35, 0.3]}>
            <boxGeometry args={[24, 0.08, 0.12]} />
            <meshStandardMaterial color="#d2ae72" emissive="#e6ad59" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
          <mesh position={[0, 2.35, 0.3]}>
            <boxGeometry args={[24, 0.04, 0.08]} />
            <meshStandardMaterial color="#6bdcff" emissive="#6bdcff" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[-10, -5, 5, 10].map(x => (
        <group key={x} position={[x, 0, 3]}>
          <mesh position={[0, 2.3, 0]}>
            <boxGeometry args={[0.4, 4.6, 0.54]} />
            <meshStandardMaterial color="#7d8a8d" metalness={0.65} roughness={0.26} />
          </mesh>
          <mesh position={[0, 4.5, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.15, 24]} />
            <meshStandardMaterial color="#c6a667" emissive="#f0bd65" emissiveIntensity={0.9} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 4.2, 0]} color="#ffdda3" intensity={2.4} distance={6} />
        </group>
      ))}
      <ArchiveGlobe />
      {decades.map((d, i) => (
        <Portal key={d.id} decade={d} index={i} onEnter={onEnter} diving={diving} lite={lite} />
      ))}
      <Sparkles count={90} scale={[26, 8, 20]} position={[0, 4, -2]} size={1.8} speed={0.25} color="#bfe9ff" opacity={0.6} />
    </>
  );
}
