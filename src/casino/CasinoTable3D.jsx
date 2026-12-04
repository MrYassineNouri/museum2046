import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { AdditiveBlending, CanvasTexture, MathUtils, SRGBColorSpace } from 'three';
import { feltTexture } from '../hall/textures';
import { FONT, FONT_SERIF } from '../hall/Portal';
import { YEARS, yearColor } from './roulette';
import { sound } from '../audio';
import { useStore } from '../store';

// Paint on the CPU: a GPU-backed 2D canvas defers all its drawing to the first texture
// upload, which froze the page for seconds on integrated GPUs.
const CPU2D = { willReadFrequently: true };

function wheelTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d', CPU2D);
  const n = YEARS.length;
  g.translate(256, 256);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const col = yearColor(YEARS[i]);
    g.fillStyle = col === 'green' ? '#0f8a4a' : col === 'red' ? '#b3182f' : '#121212';
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 250, a0, a1); g.fill();
    g.save();
    g.rotate((a0 + a1) / 2);
    g.fillStyle = '#fff';
    g.font = '700 15px Manrope, sans-serif';
    g.textAlign = 'right';
    g.fillText(String(YEARS[i]).slice(2), 238, 5);
    g.restore();
  }
  g.fillStyle = '#c9a560'; g.beginPath(); g.arc(0, 0, 140, 0, 7); g.fill();
  g.fillStyle = '#3a2a14'; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.fill();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function Chips({ position, colors }) {
  return (
    <group position={position}>
      {colors.map((c, i) => (
        <mesh key={i} position={[0, 0.012 + i * 0.022, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 0.02, 24]} />
          <meshStandardMaterial color={c} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Card({ position, rotation, red, label }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.22, 0.004, 0.32]} />
        <meshStandardMaterial color="#fbf7ee" roughness={0.5} />
      </mesh>
      <Text font={FONT} position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.08} color={red ? '#b3182f' : '#111'} anchorX="center" anchorY="middle">
        {label}
      </Text>
    </group>
  );
}

function MiniNova() {
  const g = useRef();
  useFrame(({ clock }) => {
    if (g.current) {
      g.current.position.y = 1.35 + Math.sin(clock.elapsedTime * 1.5) * 0.05;
      g.current.rotation.y = Math.sin(clock.elapsedTime * 0.6) * 0.3;
    }
  });
  return (
    <group ref={g} position={[0, 1.35, -1.05]}>
      <mesh>
        <capsuleGeometry args={[0.2, 0.3, 6, 16]} />
        <meshStandardMaterial color="#1f5a4c" emissive="#2fb88f" emissiveIntensity={0.25} metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <sphereGeometry args={[0.24, 24, 20]} />
        <meshStandardMaterial color="#2a6e5d" emissive="#5fe0b9" emissiveIntensity={0.35} metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.38, 0.17]}>
        <sphereGeometry args={[0.16, 20, 16]} />
        <meshBasicMaterial color="#06130f" />
      </mesh>
      {[-0.06, 0.06].map(x => (
        <mesh key={x} position={[x, 0.41, 0.31]}>
          <sphereGeometry args={[0.024, 10, 10]} />
          <meshBasicMaterial color="#cfff83" toneMapped={false} />
        </mesh>
      ))}
      {/* croupier bow tie */}
      <mesh position={[-0.05, 0.13, 0.2]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.05, 0.09, 3]} /><meshStandardMaterial color="#c4213a" /></mesh>
      <mesh position={[0.05, 0.13, 0.2]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.05, 0.09, 3]} /><meshStandardMaterial color="#c4213a" /></mesh>
      <pointLight position={[0, 0.4, 0.5]} color="#5fe0b9" intensity={1.5} distance={2} />
    </group>
  );
}

export default function CasinoTable({ position, rotation = 0, onOpen }) {
  const felt = useMemo(feltTexture, []);
  const wheelTex = useMemo(wheelTexture, []);
  const wheel = useRef();
  const ball = useRef();
  const neon = useRef();
  const [hover, setHover] = useState(false);
  const lang = useStore(s => s.lang);
  const credits = useStore(s => s.credits);
  useFrame(({ clock }, d) => {
    if (wheel.current) wheel.current.rotation.y += d * (hover ? 1.6 : 0.5);
    if (ball.current) {
      const a = -clock.elapsedTime * (hover ? 3 : 1.2);
      ball.current.position.set(Math.cos(a) * 0.36, 0.95, Math.sin(a) * 0.36);
    }
    if (neon.current) neon.current.fillOpacity = MathUtils.damp(neon.current.fillOpacity ?? 1, hover ? 1 : 0.85 + Math.sin(clock.elapsedTime * 8) * 0.05, 8, d);
  });
  const click = e => {
    e.stopPropagation();
    if (e.delta > 8) return;
    sound.chips();
    onOpen?.();
  };
  return (
    <group
      position={position}
      rotation={[0, rotation, 0]}
      onClick={click}
      onPointerOver={e => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
    >
      {/* table: half-moon blackjack table */}
      <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.5, 1.5, 0.1, 64, 1, false, -Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#3d2418" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.915, 0]} receiveShadow>
        <cylinderGeometry args={[1.38, 1.38, 0.012, 64, 1, false, -Math.PI / 2, Math.PI]} />
        <meshStandardMaterial map={felt} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.91, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.45, 0.06, 12, 64, Math.PI]} />
        <meshStandardMaterial color="#2a160e" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.45, 0.55]} castShadow>
        <cylinderGeometry args={[0.18, 0.3, 0.85, 20]} />
        <meshStandardMaterial color="#c9a560" metalness={0.9} roughness={0.25} />
      </mesh>
      {/* time roulette wheel */}
      <group position={[-0.72, 0, 0.32]} scale={0.55}>
        <mesh ref={wheel} position={[0, 0.93, 0]}>
          <cylinderGeometry args={[0.55, 0.6, 0.06, 64]} />
          <meshStandardMaterial attach="material-0" color="#2a160e" />
          <meshStandardMaterial attach="material-1" map={wheelTex} roughness={0.35} metalness={0.1} />
          <meshStandardMaterial attach="material-2" color="#2a160e" />
        </mesh>
        <mesh ref={ball} position={[0.36, 0.95, 0]}>
          <sphereGeometry args={[0.025, 12, 12]} />
          <meshStandardMaterial color="#ffffff" metalness={0.3} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.99, 0]}>
          <coneGeometry args={[0.06, 0.12, 12]} />
          <meshStandardMaterial color="#c9a560" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      <Chips position={[0.55, 0.92, 0.22]} colors={['#b3182f', '#b3182f', '#111', '#0f8a4a', '#1f5fbf', '#e7c46a']} />
      <Chips position={[0.85, 0.92, 0.38]} colors={['#111', '#b3182f', '#111', '#b3182f']} />
      <Card position={[0.1, 0.925, 0.45]} rotation={[0, -0.2, 0]} label="A♠" />
      <Card position={[0.32, 0.925, 0.42]} rotation={[0, 0.15, 0]} red label="K♥" />
      <Card position={[-0.3, 0.925, 0.6]} rotation={[0, 0.3, 0]} red label="20·26" />
      <MiniNova />
      {/* hanging lamp */}
      <mesh position={[0, 3.2, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 2.2, 6]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, 2.05, 0]}>
        <coneGeometry args={[0.45, 0.3, 32, 1, true]} />
        <meshStandardMaterial color="#0d4d33" side={2} metalness={0.4} roughness={0.4} />
      </mesh>
      <pointLight position={[0, 1.85, 0]} color="#ffe2a8" intensity={hover ? 9 : 5} distance={4} castShadow={false} />
      <mesh position={[0, 1.35, 0]}>
        <coneGeometry args={[1.4, 1.1, 32, 1, true]} />
        <meshBasicMaterial color="#ffe2a8" transparent opacity={0.05} blending={AdditiveBlending} depthWrite={false} side={2} />
      </mesh>
      {/* neon sign */}
      <group position={[0, 2.55, -0.2]}>
        <Text ref={neon} font={FONT_SERIF} fontSize={0.24} color="#ff4d6d" anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor="#ffd0d8" outlineBlur={0.08}>
          {lang === 'fr' ? 'Casino du Temps' : 'Casino of Time'}
        </Text>
        <Text font={FONT} position={[0, -0.2, 0]} fontSize={0.07} color="#ffd34d" anchorX="center" anchorY="middle" letterSpacing={0.2}>
          {`${credits.toLocaleString()} ${lang === 'fr' ? 'JETONS' : 'CHIPS'} · ${lang === 'fr' ? 'CLIQUEZ POUR JOUER' : 'CLICK TO PLAY'}`}
        </Text>
      </group>
    </group>
  );
}
