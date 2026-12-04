import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { ACESFilmicToneMapping, HalfFloatType, WebGLRenderTarget } from 'three';
import { decades } from '../data/decades';
import { getState, setState, useStore } from '../store';
import Explorer from '../three/Explorer';
import MuseumHall, { BENCHES, SCULPTURES } from '../hall/MuseumHall';
import { PortalDive } from '../hall/HallWorld';
import { PORTAL_Z, portalX } from '../hall/Portal';
import { portalTargets } from '../hall/PortalWindow';
import { WORLDS, WORLD_BLOOM } from '../worlds';
import { LandmarkStage } from '../worlds/Landmarks';
import { Pedestal } from '../worlds/shared';
import { loadEarth } from '../hall/earthTexture';

/** Live yaw of the camera, read by the HUD compass without React renders. */
export const view = { yaw: 0 };

export const CASINO_POS = { x: -6.4, z: 3.4 };
const HALL_COLLIDERS = [
  { x: CASINO_POS.x, z: CASINO_POS.z, r: 1.75 },
  { x: 0, z: -1, r: 1.25 }, // archive globe case
  ...SCULPTURES.map(s => ({ x: s.x, z: s.z, r: 0.75 })),
  ...BENCHES.flatMap(b => [-0.7, 0.7].map(o => ({ x: b.x, z: b.z + o, r: 0.6 }))),
];

/**
 * Wraps a scene. On unmount it frees geometry but NOT materials: three.js deletes a
 * shader program once no material uses it, so disposing them meant every return to
 * the hall (or a room) recompiled every shader, a 1-2 s freeze. Kept alive, the next
 * mount reuses the compiled programs. It also reports when the scene has drawn a few
 * frames, so the warp tunnel only opens on a scene that is ready.
 */
function SceneRoot({ children }) {
  const ref = useRef();
  useEffect(() => {
    const root = ref.current;
    return () => root?.traverse(o => o.geometry?.dispose?.());
  }, []);
  return (
    <group ref={ref} dispose={null}>
      {children}
      <FrameReady onReady={() => setState({ stageReady: true })} frames={6} />
    </group>
  );
}

function FrameReady({ onReady, frames = 4 }) {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === frames) onReady?.();
  });
  return null;
}

/**
 * The hall is static, so its shadow map only needs a few renders (and again
 * when the day/night lighting changes). Rooms keep live shadows.
 */
function StaticShadows({ live = false }) {
  const { gl } = useThree();
  const theme = useStore(s => s.theme);
  const left = useRef(20);
  const first = useRef(true);
  useEffect(() => {
    gl.shadowMap.autoUpdate = live;
    gl.shadowMap.needsUpdate = true;
    // on mount a couple of refreshes are enough; a day/night switch needs the whole blend
    left.current = first.current ? 12 : 150;
    first.current = false;
    return () => { gl.shadowMap.autoUpdate = true; };
  }, [gl, live, theme]);
  useFrame(() => {
    if (live || left.current <= 0) return;
    left.current--;
    if (left.current % 5 === 0) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

/**
 * Builds every shader of the hall BEFORE the first frame is drawn.
 * The hall needs ~75 shader programs; on integrated GPUs each takes ~150 ms, and
 * drawing a frame with an unbuilt shader freezes the page until it is ready (that was
 * the stuck transition). Here the canvas does not draw yet (frameloop "never"), and
 * compileAsync lets the driver build them in parallel without blocking the page.
 * Shaders are built for an off-screen target, exactly as the post-processing and the
 * portal windows will draw them, so the variants match.
 */
function Warmup() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (getState().hallWarm) return undefined;
    let alive = true;
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const warm = async () => {
      // the Earth is painted first (slowest asset), then given a moment to mount
      await Promise.race([loadEarth().catch(() => {}), sleep(6000)]);
      await sleep(300);
      if (!alive) return;
      try {
        scene.traverse(o => {
          const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          mats.forEach(m => {
            for (const key of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap']) if (m[key]?.isTexture) gl.initTexture(m[key]);
          });
        });
        // create every program (cheap), for the targets they will really be drawn into
        const rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType });
        const prev = gl.getRenderTarget();
        const mats = new Set();
        gl.setRenderTarget(rt);
        gl.compile(scene, camera).forEach(m => mats.add(m));
        portalTargets.forEach(p => {
          gl.setRenderTarget(p.fbo);
          gl.compile(p.scene, camera).forEach(m => mats.add(m));
        });
        gl.setRenderTarget(prev);
        rt.dispose();
        // then finish them ONE at a time: the browser's real shader build happens on first
        // use and blocks, so doing them one per task keeps the welcome page responsive
        const programs = new Set();
        mats.forEach(m => { const prog = gl.properties.get(m).currentProgram; if (prog) programs.add(prog); });
        let done = 0;
        let slice = performance.now();
        for (const prog of programs) {
          if (!alive) return;
          // yield to the page about every 40 ms (not after every shader: timers are
          // clamped, and throttled in background tabs, which made this slow)
          if (performance.now() - slice > 40) {
            await sleep(0);
            slice = performance.now();
          }
          prog.getUniforms();
          done++;
          if (done % 4 === 0) setState({ hallWarmPct: Math.round((done / programs.size) * 100) });
        }
      } catch {
        /* warming is best-effort */
      }
      if (alive) setState({ hallWarm: true });
    };
    warm();
    // never hold the visit forever
    const safety = setTimeout(() => setState({ hallWarm: true }), 25000);
    return () => { alive = false; clearTimeout(safety); };
  }, [gl, scene, camera]);
  return null;
}

/** Each scene restores a clean camera (the portal dive widens the FOV). */
function CameraReset({ fov = 60, far = 220 }) {
  const { camera, scene, gl } = useThree();
  useEffect(() => {
    scene.environmentIntensity = 1;
    if (import.meta.env.DEV) window.__three = { scene, camera, gl };
    camera.fov = fov;
    camera.far = far;
    camera.updateProjectionMatrix();
  }, [camera, fov, far]);
  return null;
}

/** Welcome “attract mode”: a slow cinematic drift through the gallery. */
function AttractCamera() {
  const { camera } = useThree();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.06;
    const x = Math.sin(t * 2.1) * 4.2;
    const z = 8.5 + Math.sin(t * 1.3) * 2.4;
    const y = 2.6 + Math.sin(t * 1.7) * 0.35;
    camera.position.x += (x - camera.position.x) * 0.02;
    camera.position.y += (y - camera.position.y) * 0.02;
    camera.position.z += (z - camera.position.z) * 0.02;
    const tx = Math.sin(t * 1.1) * 6, ty = 2.2, tz = -10.3;
    const dx = tx - camera.position.x, dz = tz - camera.position.z;
    camera.rotation.order = 'YXZ';
    camera.rotation.set(Math.atan2(ty - camera.position.y, Math.hypot(dx, dz)), Math.atan2(-dx, -dz), 0);
  });
  return null;
}

function HallScene({ hold, intro, onEnter, onCasino, quality }) {
  const diving = useStore(s => s.diving);
  const theme = useStore(s => s.theme);
  const last = useRef(undefined);

  const onMove = (pos, yaw) => {
    view.yaw = yaw;
    let near = null;
    decades.forEach((d, i) => {
      const dx = pos.x - portalX(i);
      const dist = Math.hypot(dx, pos.z - PORTAL_Z);
      if (dist < 3.6) near = i;
      if (dist < 1.35 && Math.abs(dx) < 1.3 && !getState().diving && !getState().casinoOpen) onEnter(d, i);
    });
    if (near == null && Math.hypot(pos.x - CASINO_POS.x, pos.z - CASINO_POS.z) < 3.3) near = 'casino';
    if (near !== last.current) {
      last.current = near;
      setState({ nearby: near });
    }
  };

  return (
    <>
      <CameraReset />
      <StaticShadows />
      <Warmup />
      <MuseumHall onEnter={onEnter} diving={diving?.id} quality={quality} onCasino={onCasino} />
      <Explorer
        bounds={12.6}
        boundsZ={[-10.6, 11.8]}
        start={[0, 1.66, 9]}
        pitchStart={0.04}
        enabled={!diving && !hold}
        hold={hold}
        intro={intro}
        colliders={HALL_COLLIDERS}
        onMove={onMove}
      />
      <PortalDive target={diving} />
      {hold && <AttractCamera />}
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={theme === 'dark' ? 0.95 : 0.55} luminanceThreshold={theme === 'dark' ? 0.55 : 0.8} luminanceSmoothing={0.25} />
        <Vignette offset={0.32} darkness={theme === 'dark' ? 0.72 : 0.45} />
      </EffectComposer>
    </>
  );
}

function RoomScene({ decade, arrival }) {
  const eventIndex = useStore(s => s.eventIndex);
  const enabled = useStore(s => s.roomLook);
  const event = decade.events[eventIndex] || decade.events[0];
  const World = WORLDS[decade.env];
  const bloom = WORLD_BLOOM[decade.env];
  const intro = arrival === 'portal' ? { from: [0, 1.66, 10.5], pitch: 0, duration: 1.9 } : { from: [0, 7, 22], pitch: -0.28, duration: 2.8 };
  return (
    <>
      <CameraReset far={420} />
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
        colliders={[{ x: -1.3, z: -3, r: 1.3 }]}
        onMove={(_, yaw) => (view.yaw = yaw)}
      />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={bloom.intensity} luminanceThreshold={bloom.threshold} luminanceSmoothing={0.2} />
        <Noise opacity={0.025} />
        <Vignette offset={0.25} darkness={0.75} />
      </EffectComposer>
      <FrameReady onReady={() => setState({ roomReady: true })} />
    </>
  );
}

/**
 * One WebGL canvas for the whole visit. Hall and rooms swap inside it, so the
 * shaders compiled for the portal windows are reused when you step through:
 * no black frame, no compile hitch, no lost context.
 */
export default function Stage({ mode, decade, arrival, hold, hallIntro, onEnter, onCasino }) {
  const [quality, setQuality] = useState('high');
  const [dpr, setDpr] = useState(() => Math.min(1.5, window.devicePixelRatio || 1));
  // the hall draws nothing until its shaders are built (see Warmup)
  const warm = useStore(s => s.hallWarm);
  const frameloop = mode !== 'decade' && !warm ? 'never' : 'always';
  const intro =
    hallIntro.mode === 'return'
      ? { from: [portalX(hallIntro.index), 1.66, PORTAL_Z + 0.4], pitch: 0, duration: 2.2 }
      : hallIntro.mode === 'none'
        ? null
        : { from: [0, 7.5, 12.5], pitch: -0.34, duration: 2.1 };
  return (
    <div className="scene stage">
      <Canvas
        shadows
        camera={{ position: [0, 1.66, 9], fov: 60, near: 0.1, far: 220 }}
        dpr={dpr}
        frameloop={frameloop}
        gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, powerPreference: 'high-performance' }}
        // shader error checks force the browser to wait for each compile: dev only
        onCreated={({ gl }) => { gl.debug.checkShaderErrors = import.meta.env.DEV; }}
      >
        <PerformanceMonitor onDecline={() => { setQuality('low'); setDpr(1); }} flipflops={2} />
        <Suspense fallback={null}>
          {mode === 'decade' && decade ? (
            <SceneRoot key={`room-${decade.id}`}><RoomScene decade={decade} arrival={arrival} /></SceneRoot>
          ) : (
            <SceneRoot key={`hall-${hallIntro.mode}-${hallIntro.index}-${hallIntro.n || 0}`}>
              <HallScene hold={hold} intro={intro} onEnter={onEnter} onCasino={onCasino} quality={quality} />
            </SceneRoot>
          )}
          <FrameReady onReady={() => setState({ hallReady: true })} />
        </Suspense>
      </Canvas>
    </div>
  );
}
