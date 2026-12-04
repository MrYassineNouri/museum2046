import { useEffect, useRef, useState } from 'react';
import { useL } from '../i18n';

/** Live joystick value (-1..1), read by the Explorer every frame without React renders. */
export const stick = { x: 0, y: 0 };

const R = 44; // how far the knob can travel, in px

const isTouch = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);

/**
 * On-screen joystick for phones and tablets: thumb on the stick to walk,
 * drag anywhere else on the scene to look around.
 */
export default function TouchStick() {
  const L = useL();
  const [touch] = useState(isTouch);
  const [active, setActive] = useState(false);
  const [used, setUsed] = useState(false);
  const base = useRef();
  const knob = useRef();
  const id = useRef(null);

  const [lift, setLift] = useState(null);

  useEffect(() => () => { stick.x = 0; stick.y = 0; }, []);

  // in a room on a phone, the story panel covers the lower half: sit just above it
  useEffect(() => {
    if (!touch) return undefined;
    const place = () => {
      const side = document.querySelector('.event-side');
      const r = side?.getBoundingClientRect();
      setLift(r && r.top > window.innerHeight * 0.25 && r.top < window.innerHeight - 140 ? window.innerHeight - r.top + 12 : null);
    };
    place();
    const id = setInterval(place, 700);
    window.addEventListener('resize', place);
    return () => { clearInterval(id); window.removeEventListener('resize', place); };
  }, [touch]);

  if (!touch) return null;

  const update = e => {
    const r = base.current.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    stick.x = dx / R;
    stick.y = dy / R;
    knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const down = e => {
    e.preventDefault();
    e.stopPropagation();
    id.current = e.pointerId;
    try { base.current.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    setActive(true);
    setUsed(true);
    update(e);
  };
  const move = e => {
    if (e.pointerId !== id.current) return;
    e.stopPropagation();
    update(e);
  };
  const up = e => {
    if (e.pointerId !== id.current) return;
    id.current = null;
    stick.x = 0;
    stick.y = 0;
    knob.current.style.transform = '';
    setActive(false);
  };

  return (
    <div className="touch-stick-wrap" style={lift ? { bottom: lift } : undefined}>
      <div
        ref={base}
        className={`touch-stick ${active ? 'is-active' : ''}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        role="application"
        aria-label={L('Joystick : marcher', 'Joystick: walk')}
      >
        <i ref={knob} className="touch-knob" />
      </div>
      {!used && <span className="touch-hint">{L('Pouce ici pour marcher · glissez l’écran pour regarder', 'Thumb here to walk · drag the screen to look')}</span>}
    </div>
  );
}
