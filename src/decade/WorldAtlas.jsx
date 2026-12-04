import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Globe2, LocateFixed, ZoomOut } from 'lucide-react';
import { geoContains, geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import { el, useL, useLang } from '../i18n';

const W = 1000;
const H = 520;
const projection = geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'Sphere' });
const path = geoPath(projection);
const SPHERE = path({ type: 'Sphere' });
const GRATICULE = path(geoGraticule10());
const EQUATOR = path({ type: 'LineString', coordinates: [[-180, 0], [-90, 0], [0, 0], [90, 0], [180, 0]] });
const TROPICS = [23.44, -23.44].map(lat => path({ type: 'LineString', coordinates: [[-180, lat], [-90, lat], [0, lat], [90, lat], [180, lat]] }));

// Natural Earth 1:50m countries, bundled with the app (works offline), loaded lazily.
let worldCache = null;
function useWorld() {
  const [world, setWorld] = useState(worldCache);
  useEffect(() => {
    if (worldCache) return;
    let alive = true;
    import('world-atlas/countries-50m.json').then(m => {
      const topo = m.default || m;
      const countries = feature(topo, topo.objects.countries).features.map(f => ({ id: f.id, name: f.properties?.name, f, d: path(f) }));
      const borders = path(mesh(topo, topo.objects.countries, (a, b) => a !== b));
      const coast = path(mesh(topo, topo.objects.countries, (a, b) => a === b));
      worldCache = { countries, borders, coast };
      if (alive) setWorld(worldCache);
    });
    return () => { alive = false; };
  }, []);
  return world;
}

/** Zoom transform that frames the given projected points. */
function frame(points) {
  if (!points.length) return { k: 1, x: 0, y: 0 };
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const bw = Math.max(x1 - x0, 140), bh = Math.max(y1 - y0, 90);
  const k = Math.min(4.2, Math.max(1, 0.62 * Math.min(W / bw, H / bh)));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  // keep the map edges inside the frame
  const x = Math.min(0, Math.max(W - W * k, W / 2 - cx * k));
  const y = Math.min(0, Math.max(H - H * k, H / 2 - cy * k));
  return { k, x, y };
}

export default function WorldAtlas({ decade, eventIndex, onSelect }) {
  const L = useL();
  const lang = useLang();
  const world = useWorld();
  const [focus, setFocus] = useState(true);
  const [hover, setHover] = useState(null);

  const locations = useMemo(
    () =>
      decade.events.flatMap((event, index) =>
        (event.locations || []).map((location, pointIndex) => {
          const [x, y] = projection([location.lng, location.lat]);
          return { x, y, location, event, eventIndex: index, pointIndex };
        }),
      ),
    [decade],
  );

  // countries that host an event of this room light up
  const hosts = useMemo(() => {
    if (!world) return {};
    const out = {};
    locations.forEach(l => {
      const c = world.countries.find(c => geoContains(c.f, [l.location.lng, l.location.lat]));
      if (c) out[c.id] = Math.max(out[c.id] ?? 0, l.eventIndex === eventIndex ? 2 : 1);
    });
    return out;
  }, [world, locations, eventIndex]);

  const active = locations.filter(l => l.eventIndex === eventIndex);
  const t = focus ? frame(active) : { k: 1, x: 0, y: 0 };
  const spring = { type: 'spring', stiffness: 70, damping: 20, mass: 0.9 };
  const at = p => ({ x: p.x * t.k + t.x, y: p.y * t.k + t.y });

  const routes = decade.events.map((event, index) => {
    const pts = (event.locations || []).map(p => [p.lng, p.lat]);
    return pts.length > 1 ? { index, d: path({ type: 'LineString', coordinates: pts }) } : null;
  }).filter(Boolean);

  const label = active[0];
  const labelPos = label ? at(label) : null;
  const hovered = hover != null ? locations[hover] : null;

  return (
    <div className={`world-atlas real ${decade.future ? 'is-scenario' : ''}`} style={{ '--accent': decade.color }}>
      <div className="atlas-head">
        <div>
          <span className="atlas-kicker"><Globe2 size={13} /> {decade.future ? L('ATLAS DES SCÉNARIOS FUTURS', 'FUTURE SCENARIO ATLAS') : L('HUMANITÉ · ATLAS DES ÉVÉNEMENTS', 'HUMANITY · EVENT ATLAS')}</span>
          <b>{decade.years} <i>·</i> {locations.length} {decade.future ? L('LIEUX ILLUSTRATIFS', 'ILLUSTRATIVE PINS') : L('LIEUX D’ÉVÉNEMENTS', 'EVENT LOCATIONS')}</b>
        </div>
        <div className="atlas-tools">
          <button className={focus ? 'is-on' : ''} onClick={() => setFocus(true)}><LocateFixed size={12} /> {L('CENTRER', 'FOCUS')}</button>
          <button className={!focus ? 'is-on' : ''} onClick={() => setFocus(false)}><ZoomOut size={12} /> {L('MONDE', 'WORLD')}</button>
          <span className="atlas-projection">{L('PROJECTION NATURAL EARTH', 'NATURAL EARTH PROJECTION')}</span>
        </div>
      </div>

      <div className="world-map-frame">
        <svg className="world-map" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${L('Carte du monde', 'World map')} · ${locations.length}`}>
          <defs>
            <radialGradient id={`ocean-${decade.id}`} cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#123a5c" />
              <stop offset="70%" stopColor="#0a2238" />
              <stop offset="100%" stopColor="#061626" />
            </radialGradient>
            <linearGradient id={`land-${decade.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2d4a5e" />
              <stop offset="100%" stopColor="#1f3647" />
            </linearGradient>
            <filter id={`glow-${decade.id}`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
            <clipPath id={`clip-${decade.id}`}><rect width={W} height={H} rx="14" /></clipPath>
          </defs>

          <g clipPath={`url(#clip-${decade.id})`}>
            <motion.g initial={false} animate={{ x: t.x, y: t.y, scale: t.k }} transition={spring} style={{ originX: 0, originY: 0 }}>
              <path d={SPHERE} fill={`url(#ocean-${decade.id})`} className="map-sphere" />
              <path d={GRATICULE} className="map-graticule" vectorEffect="non-scaling-stroke" />
              <path d={EQUATOR} className="map-equator" vectorEffect="non-scaling-stroke" />
              {TROPICS.map((d, i) => <path key={i} d={d} className="map-tropic" vectorEffect="non-scaling-stroke" />)}
              {world ? (
                <g className="map-land">
                  {world.countries.map((c, ci) => (
                    <path key={`${c.id ?? c.name}-${ci}`} d={c.d} fill={hosts[c.id] ? undefined : `url(#land-${decade.id})`} className={hosts[c.id] === 2 ? 'is-host is-active' : hosts[c.id] ? 'is-host' : ''} vectorEffect="non-scaling-stroke">
                      <title>{c.name}</title>
                    </path>
                  ))}
                  <path d={world.borders} className="map-borders" vectorEffect="non-scaling-stroke" />
                  <path d={world.coast} className="map-coast" vectorEffect="non-scaling-stroke" />
                </g>
              ) : (
                <text x={W / 2} y={H / 2} textAnchor="middle" className="map-loading">{L('CHARGEMENT DE LA CARTE…', 'LOADING MAP…')}</text>
              )}
              {routes.map(r => (
                <path key={r.index} d={r.d} className={`map-route ${r.index === eventIndex ? 'is-active' : ''}`} vectorEffect="non-scaling-stroke" />
              ))}
              <path d={SPHERE} className="map-sphere-edge" vectorEffect="non-scaling-stroke" />
            </motion.g>

            {/* pins stay the same size whatever the zoom */}
            {locations.map((p, i) => {
              const isActive = p.eventIndex === eventIndex;
              const q = at(p);
              return (
                <motion.g
                  key={`${p.eventIndex}-${p.pointIndex}`}
                  className={`map-pin ${isActive ? 'is-active' : ''}`}
                  initial={false}
                  animate={{ x: q.x, y: q.y }}
                  transition={spring}
                  role="button"
                  tabIndex="0"
                  aria-label={`${p.event.year}: ${el(decade, p.eventIndex, 'title', lang)} — ${p.location.name}`}
                  onClick={() => onSelect(p.eventIndex)}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(p.eventIndex);
                    }
                  }}
                >
                  {isActive && <circle r="16" className="pin-ripple" />}
                  {isActive && <circle r="26" className="pin-ripple late" />}
                  <circle r={isActive ? 12 : 8} className="pin-halo" filter={`url(#glow-${decade.id})`} />
                  <path d={isActive ? 'M0 0 C-3 -6 -10 -10 -10 -18 A10 10 0 1 1 10 -18 C10 -10 3 -6 0 0Z' : 'M0 0 C-2 -4 -7 -7 -7 -13 A7 7 0 1 1 7 -13 C7 -7 2 -4 0 0Z'} className="pin-body" />
                  <text y={isActive ? -14.5 : -10.5} textAnchor="middle" className="pin-number">{String(p.eventIndex + 1).padStart(2, '0')}</text>
                  <circle r="1.8" className="pin-dot" />
                </motion.g>
              );
            })}

            {/* label of the selected chapter */}
            {label && (
              <motion.g key={`${eventIndex}-${focus}`} className="map-callout" initial={{ opacity: 0, x: labelPos.x, y: labelPos.y + 10 }} animate={{ opacity: 1, x: labelPos.x, y: labelPos.y }} transition={spring}>
                <g transform={`translate(${labelPos.x > W - 260 ? -244 : 18}, ${labelPos.y < 80 ? 10 : -62})`}>
                  <rect width="226" height="46" rx="8" />
                  <text x="12" y="19" className="callout-year">{label.event.year}{active.length > 1 ? ` · ${active.length} ${L('LIEUX', 'SITES')}` : ''}</text>
                  <text x="12" y="35" className="callout-name">{label.location.name.length > 34 ? `${label.location.name.slice(0, 33)}…` : label.location.name}</text>
                </g>
              </motion.g>
            )}
            {hovered && hovered.eventIndex !== eventIndex && (() => {
              const q = at(hovered);
              return (
                <g className="map-tip" transform={`translate(${q.x}, ${q.y - 26})`} pointerEvents="none">
                  <text textAnchor="middle">{hovered.event.year} · {hovered.location.name}</text>
                </g>
              );
            })()}
          </g>
        </svg>
      </div>

      <div className="atlas-foot">
        <span className="atlas-location-count"><i />{locations.length} {L('LIEUX ÉPINGLÉS', 'PINNED LOCATIONS')} <b>·</b> {L('CHOISISSEZ UN POINT OU UN CHAPITRE', 'SELECT A POINT OR CHAPTER')}</span>
        <span className="atlas-meaning">{decade.future ? L('LIEUX ILLUSTRATIFS · PAS DES ÉVÉNEMENTS RÉELS', 'ILLUSTRATIVE SCENARIO PLACES · NOT REAL EVENTS') : L('DONNÉES NATURAL EARTH · LE POINT MARQUE LE SITE OU L’ÉQUIPE', 'NATURAL EARTH DATA · PIN MARKS THE SITE OR THE TEAM')}</span>
      </div>
    </div>
  );
}
