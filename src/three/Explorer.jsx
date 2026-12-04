import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { getState } from '../store';
import { stick } from '../components/TouchStick';

const isTyping = el => el?.matches?.('input,textarea,select,[contenteditable="true"]');
const KEYMAP = {
  w: 'f', z: 'f', arrowup: 'f',
  s: 'b', arrowdown: 'b',
  a: 'l', q: 'l', arrowleft: 'l',
  d: 'r', arrowright: 'r',
  shift: 'run',
};

/**
 * Smooth first-person explorer.
 * - WASD / ZQSD / arrows with acceleration + damping (no more jerky steps)
 * - drag (mouse or touch) or pointer-lock to look, eased toward a target
 * - gentle head bob while walking
 * - `enabled` lets cinematic camera moves take over
 * - `intro` flies the camera in from `intro.from` on mount
 */
export default function Explorer({
  bounds = 10,
  start = [0, 1.66, 5.2],
  pitchStart = 0,
  yawStart = 0,
  height = 1.66,
  speed = 3.4,
  enabled = true,
  intro = null,
  hold = false,
  colliders = null,
  boundsZ = null,
  onMove,
}) {
  const { camera, gl } = useThree();
  const keys = useRef({});
  const look = useRef({ yaw: yawStart, pitch: pitchStart, tYaw: yawStart, tPitch: pitchStart });
  const vel = useRef(new Vector3());
  const drag = useRef(null);
  const bob = useRef(0);
  const introT = useRef(intro ? 0 : 1);
  const introFrom = useRef(intro ? new Vector3(...intro.from) : null);
  const target = useRef(new Vector3(...start));

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    if (intro) {
      camera.position.set(...intro.from);
      look.current.pitch = intro.pitch ?? pitchStart;
    } else camera.position.set(...start);
    camera.rotation.set(look.current.pitch, look.current.yaw, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const down = e => {
      if (isTyping(e.target)) return;
      const k = KEYMAP[e.key.toLowerCase()];
      if (!k) return;
      if (k !== 'run') e.preventDefault();
      keys.current[k] = true;
    };
    const up = e => {
      const k = KEYMAP[e.key.toLowerCase()];
      if (k) keys.current[k] = false;
    };
    const blur = () => (keys.current = {});
    const move = e => {
      const L = look.current;
      if (document.pointerLockElement === gl.domElement) {
        L.tYaw -= e.movementX * 0.0022;
        L.tPitch = MathUtils.clamp(L.tPitch - e.movementY * 0.0018, -0.9, 0.75);
      } else if (drag.current && e.pointerId === drag.current.id) {
        L.tYaw -= (e.clientX - drag.current.x) * 0.0042;
        L.tPitch = MathUtils.clamp(L.tPitch - (e.clientY - drag.current.y) * 0.0032, -0.9, 0.75);
        drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      }
    };
    const startDrag = e => {
      if (document.pointerLockElement === gl.domElement) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (drag.current) return; // a second finger does not steal the look
      drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    const stopDrag = e => {
      if (!drag.current || e.pointerId === drag.current.id) drag.current = null;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    gl.domElement.addEventListener('pointerdown', startDrag);
    gl.domElement.style.touchAction = 'none';
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
      gl.domElement.removeEventListener('pointerdown', startDrag);
    };
  }, [gl]);

  const wish = useRef(new Vector3());
  const smoothDt = useRef(1 / 60);
  const extra = useRef({ roll: 0, fovKick: 0, baseY: height });

  useFrame((_, rawDelta) => {
    // smooth the frame time: uneven frames no longer turn into uneven steps
    smoothDt.current += (Math.min(rawDelta, 1 / 20) - smoothDt.current) * 0.25;
    const delta = Math.max(1 / 240, smoothDt.current);
    const L = look.current;
    const X = extra.current;

    // Cinematic intro fly-in
    if (introT.current < 1 && introFrom.current) {
      // wait while the hyperspace tunnel still covers the screen
      if (hold || getState().warping) return;
      // start the fly-in from wherever the camera is now (e.g. the welcome drift)
      if (introT.current === 0 && !X.started) {
        X.started = true;
        introFrom.current.copy(camera.position);
        X.yaw0 = Math.atan2(Math.sin(camera.rotation.y), Math.cos(camera.rotation.y));
        X.pitch0 = camera.rotation.x;
      }
      // smoothed frame time: a slow frame no longer turns into a jump
      introT.current = Math.min(1, introT.current + delta / (intro.duration ?? 2.4));
      const k = introT.current;
      // sine ease-in-out: a soft, even glide (lower peak speed than smootherstep)
      const t = 0.5 - 0.5 * Math.cos(Math.PI * k);
      camera.position.lerpVectors(introFrom.current, target.current, t);
      L.pitch = MathUtils.lerp(X.pitch0 ?? intro.pitch ?? pitchStart, pitchStart, t);
      L.tPitch = L.pitch;
      if (X.yaw0 != null) {
        L.yaw = MathUtils.lerp(X.yaw0, yawStart, t);
        L.tYaw = L.yaw;
      }
      camera.rotation.set(L.pitch, L.yaw, 0);
      X.baseY = camera.position.y;
      return;
    }
    if (!enabled) {
      vel.current.set(0, 0, 0);
      X.baseY = camera.position.y;
      return;
    }

    // Eased look (a bit softer when dragging than with pointer lock)
    const locked = document.pointerLockElement === gl.domElement;
    const lookEase = 1 - Math.exp(-delta * (locked ? 20 : 13));
    L.yaw += (L.tYaw - L.yaw) * lookEase;
    L.pitch += (L.tPitch - L.pitch) * lookEase;

    // Velocity-based walking with smooth acceleration / glide to a stop
    const k = keys.current;
    // keyboard + on-screen joystick (analog: a light push walks slowly)
    const fwd = MathUtils.clamp((k.f ? 1 : 0) - (k.b ? 1 : 0) - stick.y, -1, 1);
    const side = MathUtils.clamp((k.r ? 1 : 0) - (k.l ? 1 : 0) + stick.x, -1, 1);
    const push = Math.min(1, Math.hypot(fwd, side));
    const running = k.run && (fwd || side);
    const max = speed * (running ? 1.75 : 1);
    const w = wish.current.set(
      -Math.sin(L.yaw) * fwd + Math.cos(L.yaw) * side,
      0,
      -Math.cos(L.yaw) * fwd - Math.sin(L.yaw) * side,
    );
    if (w.lengthSq() > 1e-6) w.normalize().multiplyScalar(max * push);
    else w.set(0, 0, 0);
    vel.current.lerp(w, 1 - Math.exp(-delta * (w.lengthSq() ? 6.5 : 4.2)));
    if (vel.current.lengthSq() < 1e-5) vel.current.set(0, 0, 0);
    camera.position.x = MathUtils.clamp(camera.position.x + vel.current.x * delta, -bounds, bounds);
    const bz = boundsZ || [-bounds, bounds];
    camera.position.z = MathUtils.clamp(camera.position.z + vel.current.z * delta, bz[0], bz[1]);
    // soft circular colliders (tables, display cases…): slide around them
    if (colliders) for (const c of colliders) {
      const dx = camera.position.x - c.x, dz = camera.position.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r && d > 1e-4) {
        camera.position.x = c.x + (dx / d) * c.r;
        camera.position.z = c.z + (dz / d) * c.r;
      }
    }

    // gentle head bob, a slight lean into strafes, a small FOV kick when running
    const moving = vel.current.length();
    const m = Math.min(1, moving / speed);
    bob.current += delta * moving * 2.2;
    X.baseY += (height - X.baseY) * (1 - Math.exp(-delta * 6));
    camera.position.y = X.baseY + Math.sin(bob.current) * 0.022 * m;
    const sideVel = vel.current.x * Math.cos(L.yaw) - vel.current.z * Math.sin(L.yaw);
    X.roll += (-sideVel * 0.006 - X.roll) * (1 - Math.exp(-delta * 6));
    camera.rotation.set(L.pitch + Math.cos(bob.current * 2) * 0.0025 * m, L.yaw, X.roll + Math.sin(bob.current) * 0.003 * m);
    if (camera.isPerspectiveCamera) {
      const kick = running ? 5 : 0;
      const prev = X.fovKick;
      X.fovKick += (kick - X.fovKick) * (1 - Math.exp(-delta * 4));
      if (Math.abs(X.fovKick - prev) > 0.001) {
        camera.fov += X.fovKick - prev;
        camera.updateProjectionMatrix();
      }
    }
    onMove?.(camera.position, L.yaw);
  });

  return null;
}
