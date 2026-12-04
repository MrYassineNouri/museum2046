import { Birds, CloudBank, Grass } from './ambience';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { Color, Float32BufferAttribute, Object3D, PlaneGeometry } from 'three';
import { rng, SkyDome } from './shared';

// Smooth rolling height field (flat around the visitor path).
export function hillHeight(x, z) {
  const base = Math.sin(x * 0.11) * 1.6 + Math.cos(z * 0.09 + 1.3) * 1.4 + Math.sin((x + z) * 0.05) * 2.2;
  const path = Math.min(1, Math.max(0, (Math.abs(x) - 3.5) / 9));
  const near = Math.min(1, Math.max(0, (Math.hypot(x, z + 2) - 8) / 14));
  return (base + 1.8) * Math.max(path, near) * (0.5 + 0.5 * Math.max(path, near));
}

function Hills() {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(180, 180, 140, 140);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const colors = [];
    const c = new Color();
    const a = new Color('#3f8f4f'), b = new Color('#a6d76a'), d = new Color('#2b6b46');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) - 10;
      const h = hillHeight(x, z);
      p.setY(i, h);
      const n = (Math.sin(x * 0.7) * Math.cos(z * 0.6) + 1) / 2;
      c.copy(a).lerp(b, Math.min(1, h / 6)).lerp(d, n * 0.35);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, -10]} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.9} metalness={0} />
    </mesh>
  );
}

function Path() {
  return (
    <group>
      {Array.from({ length: 22 }, (_, i) => {
        const z = 7 - i * 1.25;
        const x = Math.sin(i * 0.5) * 0.25;
        return (
          <mesh key={i} position={[x, 0.04, z]} rotation={[-Math.PI / 2, 0, (i % 3) * 0.2]} receiveShadow>
            <circleGeometry args={[0.55 + (i % 2) * 0.12, 7]} />
            <meshStandardMaterial color="#e9dcc0" roughness={0.8} />
          </mesh>
        );
      })}
    </group>
  );
}

function useScatter(count, seed, minClear = 4.2) {
  return useMemo(() => {
    const r = rng(seed);
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < 5000) {
      const x = (r() - 0.5) * 90;
      const z = -r() * 80 + 14;
      if (Math.abs(x) < minClear && z > -30) continue;
      if (Math.hypot(x, z + 2) < minClear * 2.2) continue; // open meadow around the exhibit
      if (Math.hypot(x, z + 8) < 6) continue;
      out.push({ x, z, y: hillHeight(x, z + 10 - 10), s: 0.7 + r() * 1.1, r: r() });
    }
    return out;
  }, [count, seed, minClear]);
}

function Trees({ count }) {
  const pts = useScatter(count, 3, 7);
  const trunks = useRef();
  const crowns = useRef();
  useLayoutEffect(() => {
    const o = new Object3D();
    const c = new Color();
    pts.forEach((p, i) => {
      o.position.set(p.x, p.y + 0.8 * p.s, p.z);
      o.scale.set(p.s, p.s, p.s);
      o.rotation.set(0, p.r * 6, 0);
      o.updateMatrix();
      trunks.current.setMatrixAt(i, o.matrix);
      o.position.set(p.x, p.y + 2.1 * p.s, p.z);
      o.scale.set(p.s * 1.1, p.s * (1.1 + p.r * 0.6), p.s * 1.1);
      o.updateMatrix();
      crowns.current.setMatrixAt(i, o.matrix);
      c.set(p.r > 0.8 ? '#f4a6c8' : p.r > 0.55 ? '#7ccf6a' : p.r > 0.25 ? '#4fae5b' : '#2f8a55');
      crowns.current.setColorAt(i, c);
    });
    trunks.current.instanceMatrix.needsUpdate = true;
    crowns.current.instanceMatrix.needsUpdate = true;
    if (crowns.current.instanceColor) crowns.current.instanceColor.needsUpdate = true;
  }, [pts]);
  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, pts.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.18, 1.6, 6]} />
        <meshStandardMaterial color="#7a5a3a" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, pts.length]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.75} flatShading />
      </instancedMesh>
    </group>
  );
}

function Flowers({ count }) {
  const pts = useScatter(count, 11, 1.6);
  const ref = useRef();
  useLayoutEffect(() => {
    const o = new Object3D();
    const c = new Color();
    const palette = ['#ffd36e', '#ff8fb1', '#b9a6ff', '#ffffff', '#ff9a5c'];
    pts.forEach((p, i) => {
      o.position.set(p.x * 0.5, hillHeight(p.x * 0.5, p.z) + 0.12, p.z);
      o.scale.setScalar(0.08 + p.r * 0.07);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(i, c.set(palette[i % palette.length]));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [pts]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, pts.length]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.25} roughness={0.6} />
    </instancedMesh>
  );
}

function Turbine({ position, scale = 1, speed = 0.8 }) {
  const rotor = useRef();
  useFrame((_, d) => { if (rotor.current) rotor.current.rotation.z += d * speed; });
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.28, 10, 10]} />
        <meshStandardMaterial color="#f3f1ea" roughness={0.4} />
      </mesh>
      <mesh position={[0, 10, 0.2]}>
        <boxGeometry args={[0.45, 0.45, 1]} />
        <meshStandardMaterial color="#f3f1ea" roughness={0.4} />
      </mesh>
      <group ref={rotor} position={[0, 10, 0.75]}>
        {[0, 1, 2].map(i => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]} position={[0, 0, 0]}>
            <boxGeometry args={[0.22, 4.2, 0.05]} />
            <meshStandardMaterial color="#ffffff" roughness={0.35} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.22, 0.5, 12]} />
          <meshStandardMaterial color="#a696ff" emissive="#a696ff" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function SolarArray({ position, rotation = 0 }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} position={[(i % 3) * 1.6 - 1.6, 0, Math.floor(i / 3) * 1.4]}>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.8, 6]} />
            <meshStandardMaterial color="#cfd6d3" />
          </mesh>
          <mesh position={[0, 0.85, 0]} rotation={[-0.6, 0, 0]}>
            <boxGeometry args={[1.4, 0.04, 1]} />
            <meshStandardMaterial color="#27306b" emissive="#3b4cc0" emissiveIntensity={0.35} metalness={0.9} roughness={0.15} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A greenhouse dome in the distance — the "commons". */
function Greenhouse() {
  return (
    <group position={[0, hillHeight(0, -36) - 0.5, -36]}>
      <mesh>
        <sphereGeometry args={[7, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d9fff0" transparent opacity={0.25} metalness={0.2} roughness={0.05} />
      </mesh>
      <mesh>
        <sphereGeometry args={[7.02, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.45} />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <icosahedronGeometry args={[2.6, 1]} />
        <meshStandardMaterial color="#5fbf6d" flatShading />
      </mesh>
      <pointLight position={[0, 4, 0]} color="#ffd9a0" intensity={30} distance={16} />
    </group>
  );
}

export default function Garden({ lite = false }) {
  return (
    <>
      <color attach="background" args={['#f2b99a']} />
      <fog attach="fog" args={['#f0c2a8', 22, lite ? 75 : 95]} />
      <SkyDome top="#6d79d8" mid="#ffc59a" bottom="#f5b893" sun="#fff1c4" sunDir={[0.55, 0.12, -1]} sunSize={2.4} />
      <ambientLight intensity={0.6} color="#fff0dd" />
      <hemisphereLight args={['#bcd0ff', '#5e8c4a', 1.1]} />
      <directionalLight position={[20, 14, -18]} intensity={2.4} color="#ffe2b0" castShadow={!lite} shadow-mapSize={[1024, 1024]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} />
      <Hills />
      <Path />
      <Trees count={lite ? 70 : 150} />
      <Flowers count={lite ? 80 : 220} />
      <Turbine position={[-14, hillHeight(-14, -8), -18]} scale={1.3} speed={0.7} />
      <Turbine position={[16, hillHeight(16, -14), -24]} scale={1.6} speed={0.55} />
      <Turbine position={[-26, hillHeight(-26, -30), -40]} scale={1.9} speed={0.6} />
      {!lite && <Turbine position={[30, hillHeight(30, -36), -46]} scale={2.1} speed={0.5} />}
      <SolarArray position={[-7.5, hillHeight(-7.5, 0) + 0.02, -2]} rotation={0.3} />
      <SolarArray position={[8, hillHeight(8, -6) + 0.02, -6]} rotation={-0.4} />
      <Greenhouse />
      {!lite && <Grass count={6000} heightAt={hillHeight} />}
      <CloudBank count={lite ? 6 : 10} y={26} color="#fff1e6" opacity={0.8} seed={4} />
      <Birds count={lite ? 6 : 12} center={[4, 12, -34]} radius={16} color="#5a3a4a" />
      <Sparkles count={lite ? 60 : 180} scale={[34, 8, 40]} position={[0, 3, -8]} size={3} speed={0.35} color="#fff3b0" />
    </>
  );
}
