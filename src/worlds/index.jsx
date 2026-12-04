import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette, Noise } from '@react-three/postprocessing';
import { ACESFilmicToneMapping } from 'three';
import City from './City';
import Cosmos from './Cosmos';
import Garden from './Garden';
import Ocean from './Ocean';
import { LandmarkStage } from './Landmarks';
import { Pedestal } from './shared';
import Explorer from '../three/Explorer';

export const WORLDS = { city: City, cosmos: Cosmos, garden: Garden, ocean: Ocean };

export const WORLD_BLOOM = {
  city: { intensity: 1.1, threshold: 0.55 },
  cosmos: { intensity: 1.0, threshold: 0.6 },
  garden: { intensity: 0.45, threshold: 0.9 },
  ocean: { intensity: 0.6, threshold: 0.85 },
};

function FrameReady({ onReady }) {
  const done = useRef(0);
  useFrame(() => {
    done.current++;
    if (done.current === 3) onReady?.();
  });
  return null;
}

/** Full-screen explorable environment for one decade. */
export function DecadeWorld({ decade, event, onReady, arriving = true, enabled = true, arrivalMode = 'direct' }) {
  const intro = !arriving ? null : arrivalMode === 'portal' ? { from: [0, 1.66, 10.5], pitch: 0, duration: 1.9 } : { from: [0, 7, 22], pitch: -0.28, duration: 2.8 };
  const World = WORLDS[decade.env];
  const bloom = WORLD_BLOOM[decade.env];
  return (
    <Canvas
      camera={{ position: [0, 1.66, 5], fov: 60, near: 0.1, far: 400 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, powerPreference: 'high-performance' }}
      shadows
    >
      <PerformanceMonitor />
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>
        <World />
        <group position={[-1.3, 0, -3]}>
          <Pedestal color={decade.color} />
          <group position={[0, 2.15, 0]}>
            <LandmarkStage scene={event.scene} color={decade.color} />
          </group>
          <pointLight position={[0, 3.5, 2]} color={decade.color} intensity={14} distance={9} />
        </group>
        <Explorer
          bounds={decade.env === 'cosmos' ? 8 : 9}
          start={[0, 1.66, 5]}
          pitchStart={-0.02}
          enabled={enabled}
          intro={intro}
        />
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={bloom.intensity} luminanceThreshold={bloom.threshold} luminanceSmoothing={0.2} />
          <Noise opacity={0.025} />
          <Vignette offset={0.25} darkness={0.75} />
        </EffectComposer>
        <FrameReady onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
