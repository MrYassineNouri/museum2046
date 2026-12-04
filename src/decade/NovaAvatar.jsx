import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';

function Bot({ light }) {
  const bot = useRef();
  const eyes = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (bot.current) {
      bot.current.position.y = Math.sin(t * 1.3) * 0.06;
      bot.current.rotation.y = Math.sin(t * 0.5) * 0.25;
    }
    // blink every few seconds
    if (eyes.current) eyes.current.scale.y = t % 4 < 0.12 ? 0.1 : 1;
  });
  return (
    <group ref={bot}>
      <mesh position={[0, -0.06, 0]}>
        <capsuleGeometry args={[0.22, 0.34, 5, 12]} />
        <meshStandardMaterial color="#225148" emissive="#39c9a0" emissiveIntensity={0.28} metalness={0.55} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.34, 0]}>
        <sphereGeometry args={[0.25, 24, 20]} />
        <meshStandardMaterial color="#286456" emissive="#6be7bc" emissiveIntensity={0.38} metalness={0.38} />
      </mesh>
      <mesh position={[0, 0.34, 0.205]}>
        <sphereGeometry args={[0.16, 20, 16]} />
        <meshBasicMaterial color="#071411" />
      </mesh>
      <group ref={eyes} position={[0, 0.37, 0.34]}>
        <mesh position={[-0.06, 0, 0]}><sphereGeometry args={[0.024, 10, 10]} /><meshBasicMaterial color="#cfff83" /></mesh>
        <mesh position={[0.06, 0, 0]}><sphereGeometry args={[0.024, 10, 10]} /><meshBasicMaterial color="#cfff83" /></mesh>
      </group>
      <mesh position={[0, 0.66, 0]}><cylinderGeometry args={[0.008, 0.008, 0.14, 6]} /><meshBasicMaterial color="#8de5c1" /></mesh>
      <mesh position={[0, 0.74, 0]}><sphereGeometry args={[0.03, 10, 10]} /><meshBasicMaterial color={light} /></mesh>
      <pointLight position={[0, 0.2, 0.4]} color="#59e5b7" intensity={1.2} distance={2} />
    </group>
  );
}

export default function NovaAvatar({ background = '#0c1713', light = '#7bedc3' }) {
  return (
    <Canvas camera={{ position: [0, 0.35, 1.8], fov: 43 }} dpr={[1, 1.25]} frameloop="always">
      <color attach="background" args={[background]} />
      <ambientLight intensity={1.15} />
      <pointLight position={[1, 2, 2]} color={light} intensity={2.3} />
      <Bot light={light} />
    </Canvas>
  );
}
