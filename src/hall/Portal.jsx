import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import PortalWindow from './PortalWindow';
import { AdditiveBlending, Color, MathUtils, Object3D } from 'three';
import { WORLDS } from '../worlds';
import { sound } from '../audio';
import { useStore } from '../store';
import { dl } from '../i18n';

export const PORTAL_RADIUS = 1.55;
export const PORTAL_Y = 2.25;
export const PORTAL_Z = -10.3;
export const portalX = i => -8.25 + i * 5.5;
export const FONT = '/fonts/manrope-latin-600-normal.woff';
export const FONT_SERIF = '/fonts/playfair-display-latin-500-normal.woff';
export const FONT_MONO = '/fonts/dm-mono-latin-400-normal.woff';

const vortexVertex = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const vortexFragment = /* glsl */ `
uniform float uTime; uniform vec3 uColor; uniform vec3 uColor2; uniform float uHover; uniform float uDive;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 p = vUv*2.0-1.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  float speed = 0.35 + uHover*0.8 + uDive*3.0;
  float swirl = a + r*5.0 - uTime*speed*2.0;
  float n = noise(vec2(swirl*1.6, r*7.0 - uTime*speed*1.4));
  float n2 = noise(vec2(a*3.0 + uTime*.6, r*16.0));
  float inner = 0.74 - uHover*0.03;
  float band = smoothstep(inner - 0.07, inner + 0.02, r) * smoothstep(0.98, 0.84, r);
  float sparks = smoothstep(.72, .95, n2) * smoothstep(.7, .86, r) * smoothstep(1.0, .9, r);
  vec3 col = mix(uColor, uColor2, n);
  float glow = band * (0.4 + n*0.9) + sparks*1.4;
  float sheen = smoothstep(inner, 0.0, r) * (0.02 + uHover*0.05 + uDive*0.55) * (0.6 + 0.4*sin(swirl*2.0));
  vec3 outc = col * glow * (1.3 + uHover*1.2 + uDive*2.0) + mix(col, vec3(1.0), .5) * sheen;
  gl_FragColor = vec4(outc, clamp(glow + sheen, 0.0, 1.0));
}`;

function Vortex({ color, color2, hover, dive }) {
  const mat = useRef();
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uColor: { value: new Color(color) }, uColor2: { value: new Color(color2) },
    uHover: { value: 0 }, uDive: { value: 0 },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  useFrame((_, d) => {
    const u = mat.current?.uniforms;
    if (!u) return;
    u.uTime.value += d;
    u.uHover.value = MathUtils.damp(u.uHover.value, hover ? 1 : 0, 6, d);
    u.uDive.value = MathUtils.damp(u.uDive.value, dive ? 1 : 0, 3, d);
  });
  return (
    <mesh position={[0, 0, 0.02]}>
      <planeGeometry args={[PORTAL_RADIUS * 2.7, PORTAL_RADIUS * 2.7]} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={vortexVertex} fragmentShader={vortexFragment} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

/** Motes of light spiralling into the portal. */
function Inflow({ color, hover }) {
  const ref = useRef();
  const count = 40;
  const data = useMemo(() => Array.from({ length: count }, (_, i) => ({ a: (i / count) * Math.PI * 2, off: Math.random(), s: 0.5 + Math.random() })), []);
  const o = useMemo(() => new Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    data.forEach((d, i) => {
      const k = (t * 0.18 * d.s * (hover ? 2.2 : 1) + d.off) % 1;
      const r = PORTAL_RADIUS * (1.9 - k * 1.1);
      const a = d.a + k * 3;
      o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.9 - k * 0.9);
      o.scale.setScalar(0.025 * (1 - k * 0.6));
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.85} />
    </instancedMesh>
  );
}

const gold = { color: '#c9a560', metalness: 0.95, roughness: 0.22 };

function GildedFrame({ color }) {
  const beads = useMemo(() => Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2), []);
  return (
    <group>
      <mesh>
        <torusGeometry args={[PORTAL_RADIUS + 0.12, 0.13, 20, 128]} />
        <meshStandardMaterial {...gold} />
      </mesh>
      <mesh position={[0, 0, -0.04]}>
        <torusGeometry args={[PORTAL_RADIUS + 0.34, 0.09, 16, 128]} />
        <meshStandardMaterial {...gold} roughness={0.3} />
      </mesh>
      {beads.map(a => (
        <mesh key={a} position={[Math.cos(a) * (PORTAL_RADIUS + 0.235), Math.sin(a) * (PORTAL_RADIUS + 0.235), 0.04]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      ))}
      {/* keystone */}
      <mesh position={[0, PORTAL_RADIUS + 0.42, 0.05]}>
        <boxGeometry args={[0.36, 0.46, 0.22]} />
        <meshStandardMaterial {...gold} />
      </mesh>
      <mesh position={[0, PORTAL_RADIUS + 0.42, 0.17]}>
        <octahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Portal({ decade, index, onEnter, diving }) {
  const [hover, setHover] = useState(false);
  const lang = useStore(s => s.lang);
  const ring = useRef();
  const light = useRef();
  const World = WORLDS[decade.env];
  const active = diving === decade.id;

  useFrame(({ clock }, d) => {
    if (ring.current) ring.current.rotation.z += d * (index % 2 ? -0.15 : 0.15) * (hover ? 3 : 1);
    if (light.current) light.current.intensity = MathUtils.damp(light.current.intensity, hover ? 16 : 7 + Math.sin(clock.elapsedTime * 2 + index) * 1.5, 6, d);
  });

  const enter = e => {
    e.stopPropagation();
    if (e.delta > 8) return; // drag, not click
    onEnter(decade, index);
  };

  return (
    <group position={[portalX(index), PORTAL_Y, PORTAL_Z]}>
      {/* recessed alcove behind the frame */}
      <mesh position={[0, -0.2, -0.45]}>
        <cylinderGeometry args={[PORTAL_RADIUS + 0.55, PORTAL_RADIUS + 0.55, 0.6, 64, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#d9cfbf" side={2} roughness={0.9} />
      </mesh>
      {/* plinth */}
      <mesh position={[0, -PORTAL_Y + 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[(PORTAL_RADIUS + 0.6) * 2, 0.24, 1.2]} />
        <meshStandardMaterial color="#e8e0d2" roughness={0.45} />
      </mesh>
      <mesh position={[0, -PORTAL_Y + 0.25, 0.3]}>
        <boxGeometry args={[(PORTAL_RADIUS + 0.4) * 2, 0.025, 0.04]} />
        <meshBasicMaterial color={decade.color} toneMapped={false} />
      </mesh>
      {/* pilasters */}
      {[-1, 1].map(s => (
        <group key={s} position={[s * (PORTAL_RADIUS + 0.62), -0.85, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 2.9, 0.36]} />
            <meshStandardMaterial color="#efe8dc" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[0.46, 0.14, 0.46]} />
            <meshStandardMaterial {...gold} />
          </mesh>
          <mesh position={[0, -1.4, 0]}>
            <boxGeometry args={[0.46, 0.16, 0.46]} />
            <meshStandardMaterial {...gold} />
          </mesh>
        </group>
      ))}

      {/* the living window into the decade's world */}
      <PortalWindow
        scale={0.6}
        shape={<circleGeometry args={[PORTAL_RADIUS, 96]} />}
        onClick={enter}
        onPointerOver={e => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; sound.tick(900 + index * 160); }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      >
        <group position={[0, -PORTAL_Y, -5]}>
          <World lite />
        </group>
      </PortalWindow>
      <Vortex color={decade.color} color2={decade.color2} hover={hover} dive={active} />
      <Inflow color={decade.color} hover={hover || active} />
      <GildedFrame color={decade.color} />
      <group ref={ring} position={[0, 0, 0.12]}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * (PORTAL_RADIUS - 0.02), Math.sin(a) * (PORTAL_RADIUS - 0.02), 0]} rotation={[0, 0, a]}>
              <boxGeometry args={[0.1, 0.022, 0.02]} />
              <meshBasicMaterial color={i % 3 ? '#fff4da' : decade.color2} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <pointLight ref={light} position={[0, 0, 1.4]} color={decade.color} intensity={7} distance={7} />

      {/* brass plaque */}
      <group position={[0, -PORTAL_Y + 0.62, 0.62]} rotation={[-0.35, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.7, 0.46, 0.04]} />
          <meshStandardMaterial color="#b8924f" metalness={0.9} roughness={0.3} />
        </mesh>
        <Text font={FONT_SERIF} position={[0, 0.07, 0.025]} fontSize={0.15} color="#21180c" anchorX="center" anchorY="middle">
          {decade.years}
        </Text>
        <Text font={FONT} position={[0, -0.11, 0.025]} fontSize={0.055} color="#3a2a12" anchorX="center" anchorY="middle" letterSpacing={0.12}>
          {`${lang === 'fr' ? 'SALLE' : 'ROOM'} ${decade.number} · ${dl(decade, 'envName', lang).toUpperCase()}`}
        </Text>
      </group>
    </group>
  );
}
