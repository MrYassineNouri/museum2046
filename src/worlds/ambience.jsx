import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, InstancedBufferAttribute, CanvasTexture, Color, DoubleSide, Object3D, SRGBColorSpace } from 'three';
import { rng } from './shared';

// Paint on the CPU: a GPU-backed 2D canvas defers all its drawing to the first texture
// upload, which froze the page for seconds on integrated GPUs.
const CPU2D = { willReadFrequently: true };

/*
 * “Living world” layers — everything procedural (no downloaded textures),
 * so every environment stays alive offline and inside the portal windows.
 */

/* ── Rain: one draw call, animated entirely in the vertex shader ── */
const rainVS = /* glsl */ `
uniform float uTime; uniform float uH; uniform float uSpeed;
attribute float aEnd;
varying float vA;
void main(){
  vec3 p = position;
  float y = mod(p.y - uTime * uSpeed, uH);
  p.y = y - aEnd * 0.55;
  p.x += aEnd * 0.06;
  vA = (1.0 - aEnd) * 0.55 + 0.1;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const rainFS = /* glsl */ `
uniform vec3 uColor; varying float vA;
void main(){ gl_FragColor = vec4(uColor, vA * 0.5); }`;

export function Rain({ count = 1400, area = [40, 50], height = 16, center = [0, 0, -10], color = '#9fd2ff', speed = 14 }) {
  const mat = useRef();
  const geo = useMemo(() => {
    const r = rng(77);
    const pos = new Float32Array(count * 6);
    const end = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const x = (r() - 0.5) * area[0], y = r() * height, z = (r() - 0.5) * area[1];
      pos.set([x, y, z, x, y, z], i * 6);
      end[i * 2] = 0;
      end[i * 2 + 1] = 1;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aEnd', new BufferAttribute(end, 1));
    return g;
  }, [count, area, height]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uH: { value: height }, uSpeed: { value: speed }, uColor: { value: new Color(color) } }), [height, speed, color]);
  useFrame((_, d) => (uniforms.uTime.value += Math.min(d, 0.05)));
  return (
    <lineSegments geometry={geo} position={center} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={rainVS} fragmentShader={rainFS} uniforms={uniforms} transparent depthWrite={false} blending={AdditiveBlending} />
    </lineSegments>
  );
}

/* ── Flying cars: emissive pods on sky lanes with light trails ── */
export function FlyingCars({ count = 26, seed = 5 }) {
  const ref = useRef();
  const trails = useRef();
  const dummy = useMemo(() => new Object3D(), []);
  const cars = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => {
      const lane = Math.floor(r() * 4);
      return {
        dir: r() > 0.5 ? 1 : -1,
        axis: lane % 2, // 0 = along x, 1 = along z
        y: 6 + lane * 2.6 + r() * 0.6,
        off: (r() - 0.5) * 36,
        speed: 6 + r() * 9,
        phase: r() * 200,
      };
    });
  }, [count, seed]);
  const colors = useMemo(() => {
    const c = new Float32Array(count * 3);
    const pal = ['#ff4d6d', '#48bfff', '#f6c876', '#b7f16c'].map(h => new Color(h));
    cars.forEach((_, i) => pal[i % pal.length].toArray(c, i * 3));
    return c;
  }, [cars, count]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    cars.forEach((c, i) => {
      const s = (((c.phase + t * c.speed) % 120) - 60) * c.dir;
      const x = c.axis === 0 ? s : c.off;
      const z = c.axis === 0 ? c.off - 14 : s - 14;
      dummy.position.set(x, c.y + Math.sin(t * 1.3 + i) * 0.15, z);
      dummy.rotation.set(0, c.axis === 0 ? (c.dir > 0 ? 0 : Math.PI) : c.dir > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(5, 0.25, 0.25);
      dummy.translateX(-2.6);
      dummy.updateMatrix();
      trails.current?.setMatrixAt(i, dummy.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    if (trails.current) trails.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={ref} args={[null, null, count]} frustumCulled={false}>
        <capsuleGeometry args={[0.16, 0.6, 4, 8]} onUpdate={g => g.rotateZ(Math.PI / 2)} />
        <meshBasicMaterial toneMapped={false} />
        <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />
      </instancedMesh>
      <instancedMesh ref={trails} args={[null, null, count]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial transparent opacity={0.35} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />
      </instancedMesh>
    </>
  );
}

/* ── Meteors: occasional streaks across the starfield ── */
export function Meteors({ count = 5 }) {
  const group = useRef();
  const state = useMemo(() => {
    const r = rng(19);
    return Array.from({ length: count }, (_, i) => ({ t: -r() * 6 - i * 1.7, r }));
  }, [count]);
  useFrame((_, d) => {
    group.current?.children.forEach((m, i) => {
      const s = state[i];
      s.t += Math.min(d, 0.05);
      if (s.t > 1.4) {
        s.t = -2 - s.r() * 5;
        s.x = (s.r() - 0.5) * 70;
        s.y = 20 + s.r() * 14;
        s.z = -40 - s.r() * 30;
      }
      const k = Math.max(0, s.t);
      m.visible = s.t > 0;
      m.position.set((s.x ?? 0) - k * 32, (s.y ?? 26) - k * 12, s.z ?? -50);
      m.material.opacity = Math.sin(Math.min(1, k / 1.4) * Math.PI) * 0.95;
    });
  });
  return (
    <group ref={group}>
      {state.map((_, i) => (
        <mesh key={i} rotation={[0, 0, Math.atan2(12, 32)]} visible={false}>
          <planeGeometry args={[7, 0.09]} />
          <meshBasicMaterial color="#e8fbff" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ── Birds: flapping V silhouettes circling on thermals ── */
export function Birds({ count = 14, center = [0, 9, -30], radius = 18, color = '#2b1630' }) {
  const group = useRef();
  const birds = useMemo(() => {
    const r = rng(41);
    return Array.from({ length: count }, () => ({ a: r() * Math.PI * 2, rad: radius * (0.6 + r() * 0.6), y: (r() - 0.5) * 4, s: 0.12 + r() * 0.1, f: 7 + r() * 4 }));
  }, [count, radius]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((b, i) => {
      const p = birds[i];
      const a = p.a + t * p.s;
      b.position.set(Math.cos(a) * p.rad, p.y + Math.sin(t * 0.7 + i) * 0.8, Math.sin(a) * p.rad * 0.6);
      b.rotation.y = -a;
      const flap = Math.sin(t * p.f + i) * 0.55;
      b.children[0].rotation.z = 0.25 + flap;
      b.children[1].rotation.z = -0.25 - flap;
    });
  });
  return (
    <group ref={group} position={center}>
      {birds.map((_, i) => (
        <group key={i} scale={0.55}>
          <mesh position={[-0.0, 0, 0]}><planeGeometry args={[0.9, 0.16]} onUpdate={g => g.translate(-0.45, 0, 0)} /><meshBasicMaterial color={color} side={DoubleSide} /></mesh>
          <mesh position={[0.0, 0, 0]}><planeGeometry args={[0.9, 0.16]} onUpdate={g => g.translate(0.45, 0, 0)} /><meshBasicMaterial color={color} side={DoubleSide} /></mesh>
        </group>
      ))}
    </group>
  );
}

/* ── Clouds: soft procedural billboards drifting slowly ── */
let cloudTex;
function cloudTexture() {
  if (cloudTex) return cloudTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d', CPU2D);
  const r = rng(9);
  for (let i = 0; i < 26; i++) {
    const x = 40 + r() * 176, y = 50 + r() * 40, rad = 18 + r() * 34;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  cloudTex = new CanvasTexture(c);
  cloudTex.colorSpace = SRGBColorSpace;
  return cloudTex;
}

export function CloudBank({ count = 9, y = 22, spread = 120, depth = -60, color = '#ffffff', opacity = 0.75, speed = 0.6, seed = 3 }) {
  const map = useMemo(cloudTexture, []);
  const group = useRef();
  const clouds = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({ x: (r() - 0.5) * spread, y: y + (r() - 0.5) * 8, z: depth - r() * 40, s: 14 + r() * 18, v: 0.5 + r() }));
  }, [count, y, spread, depth, seed]);
  useFrame((_, d) => {
    group.current?.children.forEach((m, i) => {
      m.position.x += clouds[i].v * speed * Math.min(d, 0.05);
      if (m.position.x > spread / 2 + 20) m.position.x = -spread / 2 - 20;
    });
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]} scale={[c.s, c.s / 2, 1]}>
          <planeGeometry />
          <meshBasicMaterial map={map} color={color} transparent opacity={opacity} depthWrite={false} fog={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ── Grass: thousands of blades swaying in the wind (vertex shader) ── */
const grassVS = /* glsl */ `
uniform float uTime;
varying float vH;
varying vec3 vTint;
attribute vec3 aTint;
#include <fog_pars_vertex>
void main(){
  vec4 wp = instanceMatrix * vec4(position, 1.0);
  float h = position.y;
  float w = sin(uTime * 1.6 + wp.x * 0.35 + wp.z * 0.22) * 0.5 + sin(uTime * 2.7 + wp.x * 0.9) * 0.18;
  wp.x += w * h * h * 0.9;
  wp.z += w * h * h * 0.35;
  vH = h;
  vTint = aTint;
  vec4 mvPosition = viewMatrix * modelMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const grassFS = /* glsl */ `
varying float vH; varying vec3 vTint;
#include <common>
#include <fog_pars_fragment>
void main(){
  vec3 base = vec3(0.16, 0.32, 0.12);
  vec3 col = mix(base, vTint, smoothstep(0.0, 1.0, vH));
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}`;

export function Grass({ count = 5000, heightAt, clear = 3.4, area = 46, seed = 13 }) {
  const ref = useRef();
  const { geo } = useMemo(() => {
    const g = new BufferGeometry();
    // tapered blade: 5 verts, height 1
    g.setAttribute('position', new BufferAttribute(new Float32Array([-0.05, 0, 0, 0.05, 0, 0, -0.035, 0.5, 0, 0.035, 0.5, 0, 0, 1, 0]), 3));
    g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    const tints = new Float32Array(count * 3);
    const r = rng(seed + 1);
    const pal = [new Color('#9fd35a'), new Color('#c4e07a'), new Color('#7fbf4a'), new Color('#e8d27a')];
    for (let i = 0; i < count; i++) pal[Math.floor(r() * pal.length)].toArray(tints, i * 3);
    g.setAttribute('aTint', new InstancedBufferAttribute(tints, 3));
    return { geo: g, tints };
  }, [count, seed]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, fogColor: { value: new Color() }, fogNear: { value: 1 }, fogFar: { value: 100 } }), []);
  const placed = useRef(false);
  useFrame((state, d) => {
    uniforms.uTime.value += Math.min(d, 0.05);
    const f = state.scene.fog;
    if (f) {
      uniforms.fogColor.value.copy(f.color);
      uniforms.fogNear.value = f.near;
      uniforms.fogFar.value = f.far;
    }
    if (!placed.current && ref.current) {
      placed.current = true;
      const r = rng(seed);
      const o = new Object3D();
      for (let i = 0; i < count; i++) {
        let x, z;
        do {
          x = (r() - 0.5) * area;
          z = 6 - r() * area;
        } while (Math.abs(x) < clear && z > -30);
        o.position.set(x, heightAt ? heightAt(x, z) - 0.02 : 0, z);
        o.rotation.set(0, r() * Math.PI, 0);
        const s = 0.35 + r() * 0.55;
        o.scale.set(1 + r(), s, 1);
        o.updateMatrix();
        ref.current.setMatrixAt(i, o.matrix);
      }
      ref.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <instancedMesh ref={ref} args={[geo, null, count]} frustumCulled={false}>
      <shaderMaterial vertexShader={grassVS} fragmentShader={grassFS} uniforms={uniforms} side={DoubleSide} fog />
    </instancedMesh>
  );
}
