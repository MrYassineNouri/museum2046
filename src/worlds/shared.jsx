import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, AdditiveBlending } from 'three';

/** Deterministic pseudo random so worlds look identical in the portal and inside. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const skyVertex = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
}`;

const skyFragment = /* glsl */ `
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBottom;
uniform vec3 uSun; uniform vec3 uSunDir; uniform float uSunSize;
uniform float uNebula; uniform vec3 uNeb1; uniform vec3 uNeb2; uniform float uTime;
uniform float uStars;
varying vec3 vDir;
float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float v=0.0; float a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.02; a*=.5; } return v; }
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = h > 0.0 ? mix(uMid, uTop, pow(smoothstep(0.0, 1.0, h), 0.6)) : mix(uMid, uBottom, smoothstep(0.0, -0.35, h));
  // sun / glow
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSun * (pow(s, 900.0/uSunSize) * 2.6 + pow(s, 18.0) * .45 + pow(s, 3.0) * .12);
  // nebula
  if (uNebula > 0.0) {
    float n = fbm(d*2.4 + vec3(uTime*.006, 0.0, uTime*.004));
    float n2 = fbm(d*4.8 - vec3(0.0, uTime*.005, 0.0));
    vec3 neb = mix(uNeb1, uNeb2, smoothstep(.35,.75,n2));
    col += neb * smoothstep(.42, .9, n) * uNebula;
  }
  // stars
  if (uStars > 0.0) {
    vec3 g = floor(d*220.0);
    float st = hash(g);
    float tw = .6 + .4*sin(uTime*2.0 + st*80.0);
    col += vec3(step(.9965, st)) * tw * uStars * smoothstep(-.05, .25, h);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/** Big shader sky sphere: gradient + sun + optional nebula + twinkling stars. */
export function SkyDome({
  top = '#02040a', mid = '#0a1830', bottom = '#02040a',
  sun = '#000000', sunDir = [0, 0.1, -1], sunSize = 1,
  nebula = 0, neb1 = '#42e4d1', neb2 = '#a26bff', stars = 0, radius = 90,
}) {
  const mat = useRef();
  const uniforms = useMemo(() => ({
    uTop: { value: new Color(top) }, uMid: { value: new Color(mid) }, uBottom: { value: new Color(bottom) },
    uSun: { value: new Color(sun) }, uSunDir: { value: sunDir }, uSunSize: { value: sunSize },
    uNebula: { value: nebula }, uNeb1: { value: new Color(neb1) }, uNeb2: { value: new Color(neb2) },
    uTime: { value: 0 }, uStars: { value: stars },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  useFrame((_, d) => { if (mat.current) mat.current.uniforms.uTime.value += d; });
  return (
    <mesh scale={radius} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={skyVertex} fragmentShader={skyFragment} side={BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

/** Pedestal used to present an exhibit in every world. */
export function Pedestal({ color = '#48bfff', top = '#1a2633' }) {
  const ring = useRef();
  useFrame(({ clock }) => {
    if (ring.current) {
      ring.current.rotation.z = clock.elapsedTime * 0.4;
      ring.current.material.opacity = 0.55 + Math.sin(clock.elapsedTime * 2) * 0.2;
    }
  });
  return (
    <group>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.7, 1.95, 0.36, 64]} />
        <meshStandardMaterial color={top} metalness={0.75} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[1.62, 1.62, 0.025, 64]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} />
      </mesh>
      <mesh ref={ring} position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.9, 2.02, 64, 1, 0, Math.PI * 1.6]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} toneMapped={false} />
      </mesh>
      {/* light cone */}
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[1.4, 1.65, 4.4, 48, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.05} blending={AdditiveBlending} depthWrite={false} side={2} />
      </mesh>
    </group>
  );
}
