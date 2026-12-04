import { Birds, CloudBank } from './ambience';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { AdditiveBlending, Color, Object3D } from 'three';
import { rng, SkyDome } from './shared';

const SUN_DIR = [0, 0.06, -1];

function Water({ lite }) {
  const mat = useRef();
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uDeep: { value: new Color('#2a0f3d') },
    uShallow: { value: new Color('#c2477a') },
    uSun: { value: new Color('#ffcf8a') },
    uFog: { value: new Color('#ff9a7a') },
  }), []);
  useFrame((_, d) => { if (mat.current) mat.current.uniforms.uTime.value += d; });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, -40]}>
      <planeGeometry args={[260, 200, lite ? 96 : 180, lite ? 80 : 150]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          uniform float uTime; varying vec3 vWorld; varying float vH;
          float wave(vec2 p, vec2 dir, float freq, float speed, float amp){ return sin(dot(p, dir)*freq + uTime*speed)*amp; }
          void main(){
            vec3 p = position;
            float h = wave(p.xy, normalize(vec2(1.0,.6)), .18, 1.1, .32)
                    + wave(p.xy, normalize(vec2(-.7,1.0)), .31, 1.6, .16)
                    + wave(p.xy, normalize(vec2(.2,-1.0)), .67, 2.3, .06);
            p.z += h; vH = h;
            vec4 w = modelMatrix * vec4(p,1.0); vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`}
        fragmentShader={/* glsl */ `
          uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSun; uniform vec3 uFog;
          varying vec3 vWorld; varying float vH;
          void main(){
            vec3 dx = dFdx(vWorld); vec3 dy = dFdy(vWorld);
            vec3 n = normalize(cross(dx, dy));
            if (n.y < 0.0) n = -n;
            vec3 v = normalize(cameraPosition - vWorld);
            float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
            vec3 col = mix(uDeep, uShallow, clamp(fres*1.4 + vH*.6, 0.0, 1.0));
            vec3 l = normalize(vec3(0.0, .06, -1.0));
            vec3 r = reflect(-v, n);
            float spec = pow(max(dot(r, l), 0.0), 120.0);
            float path = exp(-abs(vWorld.x) * .06) * smoothstep(-160.0, 5.0, -vWorld.z);
            col += uSun * spec * 1.5 * (.3 + path * .7);
            col += uSun * path * .06;
            float dist = length(cameraPosition - vWorld);
            col = mix(col, uFog, smoothstep(30.0, 140.0, dist));
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

/** A glass pier the visitor walks on. */
function Pier() {
  const lights = useRef();
  useFrame(({ clock }) => {
    lights.current?.children.forEach((m, i) => {
      m.material.opacity = 0.5 + 0.5 * Math.max(0, Math.sin(clock.elapsedTime * 2.2 - i * 0.6));
    });
  });
  return (
    <group>
      <mesh position={[0, -0.12, -4]} receiveShadow>
        <boxGeometry args={[6, 0.2, 28]} />
        <meshStandardMaterial color="#3a2440" metalness={0.6} roughness={0.15} transparent opacity={0.85} />
      </mesh>
      {[-3, 3].map(x => (
        <mesh key={x} position={[x, 0.0, -4]}>
          <boxGeometry args={[0.06, 0.06, 28]} />
          <meshBasicMaterial color="#ffb86d" toneMapped={false} />
        </mesh>
      ))}
      <group ref={lights}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[i % 2 ? 2.8 : -2.8, 0.5, 8 - i * 2.4]}>
            <sphereGeometry args={[0.12, 12, 12]} />
            <meshBasicMaterial color="#ffd7a0" transparent toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Crystal archive towers rising from the sea. */
function Crystals({ count }) {
  const ref = useRef();
  const data = useMemo(() => {
    const r = rng(23);
    const out = [];
    while (out.length < count) {
      const x = (r() - 0.5) * 120;
      const z = -12 - r() * 90;
      if (Math.abs(x) < 7 && z > -40) continue;
      out.push({ x, z, h: 3 + Math.pow(r(), 1.6) * 18, w: 0.6 + r() * 1.4, spin: r() * 6, bob: r() * 6 });
    }
    return out;
  }, [count]);
  useLayoutEffect(() => {
    const c = new Color();
    data.forEach((d, i) => ref.current.setColorAt(i, c.set(i % 3 === 0 ? '#ff7aa8' : i % 3 === 1 ? '#ffb86d' : '#ffe1b8')));
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [data]);
  const o = useMemo(() => new Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    data.forEach((d, i) => {
      o.position.set(d.x, d.h * 0.45 + Math.sin(t * 0.4 + d.bob) * 0.3, d.z);
      o.rotation.set(0, d.spin + t * 0.05, 0);
      o.scale.set(d.w, d.h, d.w);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial emissive="#ff9a6e" emissiveIntensity={0.55} metalness={0.4} roughness={0.08} transparent opacity={0.9} flatShading />
    </instancedMesh>
  );
}

/** Floating lanterns slowly rising into the sunset. */
function Lanterns({ count }) {
  const ref = useRef();
  const data = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: count }, () => ({ x: (r() - 0.5) * 60, z: -r() * 60 + 4, off: r() * 30, speed: 0.25 + r() * 0.35, sway: r() * 6 }));
  }, [count]);
  const o = useMemo(() => new Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    data.forEach((d, i) => {
      const y = ((t * d.speed + d.off) % 30) - 1;
      o.position.set(d.x + Math.sin(t * 0.3 + d.sway) * 0.6, y, d.z);
      o.scale.setScalar(y < 0 ? 0.001 : 0.22);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <cylinderGeometry args={[0.8, 0.6, 1.4, 8]} />
      <meshBasicMaterial color="#ffc78a" toneMapped={false} />
    </instancedMesh>
  );
}

/** Floating island with the "archive" monolith at the horizon. */
function Monolith() {
  const halo = useRef();
  useFrame(({ clock }) => {
    if (halo.current) {
      halo.current.rotation.z = clock.elapsedTime * 0.1;
      halo.current.material.opacity = 0.4 + Math.sin(clock.elapsedTime) * 0.15;
    }
  });
  return (
    <group position={[0, 0, -48]}>
      <mesh position={[0, 4, 0]}>
        <coneGeometry args={[6, 9, 7]} />
        <meshStandardMaterial color="#2b1630" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 15, 0]}>
        <boxGeometry args={[2.2, 14, 0.6]} />
        <meshStandardMaterial color="#1a0f1f" emissive="#ff7aa8" emissiveIntensity={0.25} metalness={0.9} roughness={0.1} />
      </mesh>
      <mesh ref={halo} position={[0, 15, -0.5]}>
        <torusGeometry args={[7, 0.12, 8, 120]} />
        <meshBasicMaterial color="#ffd09a" transparent blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Ocean({ lite = false }) {
  return (
    <>
      <color attach="background" args={['#ff9a7a']} />
      <fog attach="fog" args={['#ff9a7a', 40, 150]} />
      <SkyDome top="#2b1b5a" mid="#ff9a7a" bottom="#5a1f4a" sun="#ffd59a" sunDir={SUN_DIR} sunSize={3.2} radius={120} stars={0.25} />
      <ambientLight intensity={0.55} color="#ffd6c4" />
      <hemisphereLight args={['#ffb3a0', '#3a1640', 0.9]} />
      <directionalLight position={[0, 6, -30]} intensity={2.2} color="#ffc98a" />
      <pointLight position={[0, 3, -6]} color="#ffb86d" intensity={18} distance={16} />
      <Water lite={lite} />
      <Pier />
      <Monolith />
      <Crystals count={lite ? 24 : 46} />
      <Lanterns count={lite ? 30 : 70} />
      <CloudBank count={lite ? 7 : 12} y={20} depth={-70} color="#ffc0a0" opacity={0.7} speed={0.35} seed={8} />
      <Birds count={lite ? 8 : 16} center={[0, 10, -36]} radius={22} />
      <Sparkles count={lite ? 40 : 110} scale={[30, 8, 30]} position={[0, 3, -8]} size={2.6} speed={0.3} color="#ffe0b0" />
    </>
  );
}
