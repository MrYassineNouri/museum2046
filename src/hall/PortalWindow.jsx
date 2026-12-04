import { useEffect, useMemo, useRef } from 'react';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import { useFBO } from '@react-three/drei';
import { Frustum, Matrix4, Scene, Vector2, Vector3 } from 'three';

const vs = /* glsl */ `
void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fs = /* glsl */ `
uniform sampler2D map;
uniform vec2 resolution;
void main(){
  vec2 uv = gl_FragCoord.xy / resolution;
  gl_FragColor = texture2D(map, uv);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const frustum = new Frustum();
const projView = new Matrix4();
const tmp = new Vector3();
const buf = new Vector2();

/** Every mounted window's scene + target, so the hall can build their shaders up front. */
export const portalTargets = new Set();

/**
 * A lightweight “window into another world”.
 * Unlike drei's MeshPortalMaterial (full-screen, 8× MSAA, every frame, per portal),
 * this renders the world at a fraction of the screen resolution, only when the
 * window is on screen, and at a lower rate when it is far away.
 */
export default function PortalWindow({ children, shape, scale = 0.55, sharp = false, ...meshProps }) {
  const mesh = useRef();
  const { size, viewport } = useThree();
  const k = sharp ? 1 : scale;
  const fbo = useFBO(Math.max(64, Math.round(size.width * viewport.dpr * k)), Math.max(64, Math.round(size.height * viewport.dpr * k)), { samples: 0, depthBuffer: true });
  const scene = useMemo(() => {
    const s = new Scene();
    s.matrixAutoUpdate = false;
    return s;
  }, []);
  const uniforms = useMemo(() => ({ map: { value: fbo.texture }, resolution: { value: new Vector2(1, 1) } }), [fbo]);
  const frame = useRef(0);

  useEffect(() => () => fbo.dispose(), [fbo]);
  useEffect(() => {
    const entry = { scene, fbo };
    portalTargets.add(entry);
    return () => portalTargets.delete(entry);
  }, [scene, fbo]);
  // free geometry on unmount but keep materials, so their compiled shaders are reused next time
  useEffect(() => () => scene.traverse(o => o.geometry?.dispose?.()), [scene]);

  useFrame(state => {
    const m = mesh.current;
    if (!m) return;
    frame.current++;
    const cam = state.camera;
    projView.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projView);
    // the first frames always render: every window's shaders compile while the screen is
    // still covered (welcome curtain / warp tunnel), never later when it swings into view
    const warm = frame.current <= 3;
    if (!warm && !frustum.intersectsObject(m)) return;
    // far-away windows refresh at half rate (the eye can't tell)
    const dist = cam.position.distanceTo(m.getWorldPosition(tmp));
    if (!warm && !sharp && dist > 9 && frame.current % 2) return;
    scene.matrixWorld.copy(m.matrixWorld);
    state.gl.getDrawingBufferSize(buf);
    uniforms.resolution.value.copy(buf);
    const prev = state.gl.getRenderTarget();
    state.gl.setRenderTarget(fbo);
    state.gl.clear();
    state.gl.render(scene, cam);
    state.gl.setRenderTarget(prev);
  });

  return (
    <>
      <mesh ref={mesh} {...meshProps}>
        {shape}
        <shaderMaterial vertexShader={vs} fragmentShader={fs} uniforms={uniforms} />
      </mesh>
      {createPortal(<group dispose={null}>{children}</group>, scene, { events: { enabled: false, priority: 0 } })}
    </>
  );
}
