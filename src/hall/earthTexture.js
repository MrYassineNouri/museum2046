import { CanvasTexture, SRGBColorSpace } from 'three';
import { geoEquirectangular, geoGraticule10, geoPath } from 'd3-geo';
import { rng } from '../worlds/shared';

// Paint on the CPU: a GPU-backed 2D canvas defers all its drawing to the first texture
// upload, which froze the page for seconds on integrated GPUs.
const CPU2D = { willReadFrequently: true };

let pending;
let ready = null;

/** The finished textures if they were already painted (no wait on a return visit). */
export const earthReady = () => ready;

/**
 * Paints an Earth from the Natural Earth country shapes already shipped for the
 * world map (so it works offline): ocean with continental shelves, land tinted by
 * climate band, polar ice, thin borders, a separate cloud layer and city lights.
 */
export function loadEarth() {
  if (pending) return pending;
  pending = Promise.all([import('world-atlas/countries-50m.json'), import('topojson-client')]).then(([m, topo]) => {
    const world = m.default || m;
    const land = topo.feature(world, world.objects.land || world.objects.countries);
    const borders = topo.mesh(world, world.objects.countries, (a, b) => a !== b);
    const W = 2048, H = 1024;
    const proj = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]);
    const r = rng(2046);

    /* ── land mask (used for city lights) ── */
    const maskC = document.createElement('canvas');
    maskC.width = W; maskC.height = H;
    const mg = maskC.getContext('2d', CPU2D);
    mg.fillStyle = '#000'; mg.fillRect(0, 0, W, H);
    mg.fillStyle = '#fff';
    mg.beginPath(); geoPath(proj, mg)(land); mg.fill();
    const mask = mg.getImageData(0, 0, W, H).data;
    const isLand = (x, y) => mask[((y | 0) * W + (x | 0)) * 4] > 128;

    /* ── colour map ── */
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', CPU2D);
    const path = geoPath(proj, g);
    const ocean = g.createLinearGradient(0, 0, 0, H);
    ocean.addColorStop(0, '#163f66');
    ocean.addColorStop(0.5, '#1d6aa6');
    ocean.addColorStop(1, '#163f66');
    g.fillStyle = ocean;
    g.fillRect(0, 0, W, H);
    // continental shelf: a soft turquoise halo around the coasts
    g.save();
    g.shadowColor = 'rgba(80,190,210,.75)';
    g.shadowBlur = 18;
    g.fillStyle = '#2b7fa0';
    g.beginPath(); path(land); g.fill();
    g.restore();
    // land tinted by latitude: ice, tundra, forest, steppe, desert, rainforest
    g.save();
    g.beginPath(); path(land); g.clip();
    const lat = g.createLinearGradient(0, 0, 0, H);
    [
      [0.0, '#f4f7fa'], [0.09, '#e8eef2'], [0.14, '#8c8a6e'], [0.2, '#4f6b3a'], [0.3, '#5d7a3c'],
      [0.36, '#a39062'], [0.41, '#c9a86a'], [0.47, '#3f7a35'], [0.53, '#3a7432'], [0.59, '#c2a066'],
      [0.66, '#8d8a55'], [0.74, '#5b7342'], [0.84, '#9aa39a'], [0.9, '#eef3f6'], [1, '#ffffff'],
    ].forEach(([o, col]) => lat.addColorStop(o, col));
    g.fillStyle = lat;
    g.fillRect(0, 0, W, H);
    // relief speckle
    for (let i = 0; i < 26000; i++) {
      const x = r() * W, y = r() * H;
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,240,.06)' : 'rgba(30,25,10,.09)';
      g.fillRect(x, y, 2 + r() * 5, 1 + r() * 3);
    }
    g.restore();
    g.strokeStyle = 'rgba(255,248,225,.28)';
    g.lineWidth = 0.8;
    g.beginPath(); path(borders); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.05)';
    g.lineWidth = 1;
    g.beginPath(); path(geoGraticule10()); g.stroke();

    /* ── city lights (emissive) ── */
    const n = document.createElement('canvas');
    n.width = W; n.height = H;
    const ng = n.getContext('2d', CPU2D);
    ng.fillStyle = '#000'; ng.fillRect(0, 0, W, H);
    for (let i = 0, placed = 0; i < 90000 && placed < 5200; i++) {
      const x = r() * W, y = H * (0.16 + r() * 0.62);
      if (!isLand(x, y)) continue;
      placed++;
      const a = 0.25 + r() * 0.75;
      ng.fillStyle = `rgba(255,${190 + (r() * 50) | 0},120,${a})`;
      ng.fillRect(x, y, 1 + r() * 1.6, 1 + r() * 1.2);
    }

    /* ── clouds (alpha) ── */
    const cl = document.createElement('canvas');
    cl.width = 1024; cl.height = 512;
    const cg = cl.getContext('2d', CPU2D);
    // alphaMap reads the green channel: paint white clouds on black
    cg.fillStyle = '#000';
    cg.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 900; i++) {
      const x = r() * 1024, y = 512 * (0.08 + r() * 0.84);
      const rad = 6 + r() * 28;
      const gr = cg.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(255,255,255,${0.08 + r() * 0.16})`);
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      cg.fillStyle = gr;
      cg.beginPath(); cg.ellipse(x, y, rad * (1.5 + r() * 2), rad, 0, 0, 7); cg.fill();
    }

    const tex = (canvas, srgb = true) => {
      const t = new CanvasTexture(canvas);
      if (srgb) t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    ready = { map: tex(c), lights: tex(n), clouds: tex(cl) };
    return ready;
  });
  return pending;
}
