import { Meteors } from './ambience';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { AdditiveBlending, Color, DoubleSide, Object3D } from 'three';
import { rng, SkyDome } from './shared';

function Platform() {
  const rim = useRef();
  useFrame(({ clock }) => {
    if (rim.current) rim.current.material.emissiveIntensity = 2 + Math.sin(clock.elapsedTime * 1.5) * 0.6;
  });
  return (
    <group>
      <mesh position={[0, -0.6, -4]} receiveShadow>
        <cylinderGeometry args={[13, 9, 1.2, 96]} />
        <meshStandardMaterial color="#0b1622" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, -2.6, -4]}>
        <coneGeometry args={[9, 7, 64, 1, true]} />
        <meshStandardMaterial color="#08111b" metalness={0.7} roughness={0.5} side={DoubleSide} />
      </mesh>
      <mesh ref={rim} position={[0, 0.02, -4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[12.7, 13, 128]} />
        <meshStandardMaterial color="#42e4d1" emissive="#42e4d1" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      {[3, 6, 9].map((r, i) => (
        <mesh key={r} position={[0, 0.015, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r, r + 0.03, 128]} />
          <meshBasicMaterial color={i === 1 ? '#c58bff' : '#42e4d1'} transparent opacity={0.35} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Dish({ position, rotation = 0, size = 1, speed = 0.1, phase = 0 }) {
  const head = useRef();
  useFrame(({ clock }) => {
    if (head.current) {
      head.current.rotation.y = rotation + Math.sin(clock.elapsedTime * speed + phase) * 0.6;
      head.current.rotation.x = -0.7 + Math.sin(clock.elapsedTime * speed * 0.7 + phase) * 0.15;
    }
  });
  return (
    <group position={position} scale={size}>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.18, 0.35, 2, 10]} />
        <meshStandardMaterial color="#5b6f7c" metalness={0.8} roughness={0.3} />
      </mesh>
      <group ref={head} position={[0, 2.1, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <sphereGeometry args={[1.5, 32, 12, 0, Math.PI * 2, 0, 0.9]} />
          <meshStandardMaterial color="#c9dbe3" metalness={0.85} roughness={0.22} side={DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.95]}>
          <cylinderGeometry args={[0.02, 0.02, 1.9, 6]} />
          <meshStandardMaterial color="#94a6b1" />
        </mesh>
        <mesh position={[0, 0, 1.9]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshBasicMaterial color="#42e4d1" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function RingedPlanet() {
  const g = useRef();
  useFrame((_, d) => { if (g.current) g.current.rotation.y += d * 0.02; });
  return (
    <group ref={g} position={[-32, 26, -60]} rotation={[0.3, 0, 0.35]}>
      <mesh>
        <sphereGeometry args={[9, 48, 48]} />
        <meshStandardMaterial color="#5a3fa0" emissive="#2a1650" emissiveIntensity={0.6} roughness={0.8} fog={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2.2, 0, 0]}>
        <ringGeometry args={[11.5, 17, 96]} />
        <meshBasicMaterial color="#c58bff" transparent opacity={0.35} side={DoubleSide} fog={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2.2, 0, 0]}>
        <ringGeometry args={[12.2, 12.6, 96]} />
        <meshBasicMaterial color="#e2ccff" transparent opacity={0.6} side={DoubleSide} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Crystalline molecules orbiting the platform. */
function Orbiters({ count }) {
  const ref = useRef();
  const data = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: count }, () => ({ rad: 14 + r() * 10, y: 1 + r() * 12, speed: (0.03 + r() * 0.06) * (r() > 0.5 ? 1 : -1), a: r() * Math.PI * 2, s: 0.15 + r() * 0.45, spin: r() * 2 }));
  }, [count]);
  const o = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    const c = new Color();
    data.forEach((_, i) => ref.current.setColorAt(i, c.set(i % 3 ? '#42e4d1' : '#c58bff')));
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [data]);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    data.forEach((d, i) => {
      const a = d.a + t * d.speed;
      o.position.set(Math.cos(a) * d.rad, d.y + Math.sin(t * 0.5 + i) * 0.4, Math.sin(a) * d.rad - 4);
      o.rotation.set(t * d.spin, t * d.spin * 0.7, 0);
      o.scale.setScalar(d.s);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.5} metalness={0.3} roughness={0.15} flatShading toneMapped={false} />
    </instancedMesh>
  );
}

/** A slow aurora curtain behind the observatory. */
function Aurora() {
  const mat = useRef();
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame((_, d) => { if (mat.current) mat.current.uniforms.uTime.value += d; });
  return (
    <mesh position={[0, 14, -45]}>
      <planeGeometry args={[120, 26, 1, 1]} />
      <shaderMaterial
        ref={mat}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `}
        fragmentShader={`
          varying vec2 vUv; uniform float uTime;
          void main(){
            float x = vUv.x*6.0;
            float wave = sin(x*1.3 + uTime*.35)*.12 + sin(x*2.7 - uTime*.22)*.06;
            float band = smoothstep(.0,.35, vUv.y - (.25+wave)) * smoothstep(.95,.45, vUv.y - wave);
            float stripes = .55 + .45*sin(vUv.x*140.0 + sin(uTime*.4+vUv.x*9.0)*4.0);
            vec3 col = mix(vec3(.26,.89,.82), vec3(.77,.55,1.0), vUv.y + wave);
            float edge = smoothstep(0.0,.12,vUv.x)*smoothstep(1.0,.88,vUv.x);
            gl_FragColor = vec4(col * band * stripes * edge * .55, 1.0);
          }`}
      />
    </mesh>
  );
}

export default function Cosmos({ lite = false }) {
  return (
    <>
      <color attach="background" args={['#02040b']} />
      <fog attach="fog" args={['#050a18', 30, 110]} />
      <SkyDome top="#03030c" mid="#0a1430" bottom="#010208" nebula={1.1} neb1="#1fb9b0" neb2="#8a4dff" stars={1.2} sun="#42e4d1" sunDir={[0.3, 0.25, -1]} sunSize={0.6} />
      <ambientLight intensity={0.45} color="#a9fff2" />
      <hemisphereLight args={['#6fe9ff', '#1a0f2c', 0.7]} />
      <directionalLight position={[8, 14, 6]} intensity={1.2} color="#dff9ff" />
      <pointLight position={[0, 5, -8]} color="#42e4d1" intensity={30} distance={22} />
      <pointLight position={[-8, 3, -2]} color="#c58bff" intensity={18} distance={16} />
      <Platform />
      <Aurora />
      <RingedPlanet />
      <Dish position={[-8.5, 0, -9]} rotation={0.6} size={1.1} speed={0.12} />
      <Dish position={[8.5, 0, -10]} rotation={-0.6} size={1.25} speed={0.1} phase={2} />
      {!lite && <Dish position={[-6, 0, 2]} rotation={0.9} size={0.7} speed={0.15} phase={4} />}
      {!lite && <Dish position={[7, 0, 3]} rotation={-0.9} size={0.8} speed={0.13} phase={1} />}
      <Orbiters count={lite ? 26 : 60} />
      <Meteors count={lite ? 3 : 6} />
      <Sparkles count={lite ? 50 : 150} scale={[30, 12, 30]} position={[0, 5, -4]} size={2.5} speed={0.25} color="#a9fff2" />
    </>
  );
}
