/**
 * Full-screen hyperspace tunnel used between worlds.
 * Built only from CSS transform/opacity animations, which the browser runs on the
 * compositor thread: the streaks keep flowing even while WebGL is busy compiling the
 * next world underneath, so the trip never looks frozen.
 * phase: 'in' (tunnel builds, screen covered) → 'out' (tunnel opens onto the new world).
 */
export default function WarpOverlay({ color = '#48bfff', color2 = '#ffffff', phase }) {
  return (
    <div className={`warp-overlay is-${phase || 'idle'}`} style={{ '--accent': color, '--accent2': color2 }} aria-hidden="true">
      <div className="warp-tunnel">
        {[0, 1, 2, 3].map(i => <i key={i} style={{ '--i': i }} />)}
      </div>
      <div className="warp-flash" />
    </div>
  );
}
