import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { rng } from '../worlds/shared';

// Paint on the CPU: a GPU-backed 2D canvas defers all its drawing to the first texture
// upload, which froze the page for seconds on integrated GPUs.
const CPU2D = { willReadFrequently: true };

const cache = {};
function make(key, w, h, draw, repeat) {
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d', CPU2D), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  cache[key] = t;
  return t;
}

function veins(g, w, h, r, color, n, width) {
  g.strokeStyle = color;
  for (let i = 0; i < n; i++) {
    g.lineWidth = width * (0.4 + r());
    g.globalAlpha = 0.15 + r() * 0.35;
    g.beginPath();
    let x = r() * w, y = r() * h;
    g.moveTo(x, y);
    for (let k = 0; k < 14; k++) {
      x += (r() - 0.4) * w * 0.12;
      y += (r() - 0.5) * h * 0.12;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** Checkerboard marble: cream Carrara + dark Verde, with veins. */
export function marbleFloor() {
  return make('floor', 1024, 1024, (g, w, h) => {
    const r = rng(12);
    const n = 4;
    const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dark = (x + y) % 2 === 1;
      const grad = g.createLinearGradient(x * s, y * s, x * s + s, y * s + s);
      grad.addColorStop(0, dark ? '#25332f' : '#efe9df');
      grad.addColorStop(1, dark ? '#1a2522' : '#e2dacb');
      g.fillStyle = grad;
      g.fillRect(x * s, y * s, s, s);
      g.save();
      g.beginPath();
      g.rect(x * s, y * s, s, s);
      g.clip();
      veins(g, w, h, r, dark ? '#7fa596' : '#a89f8f', 10, 2.2);
      g.restore();
    }
    g.strokeStyle = '#b8995a';
    g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
    }
  }, [7, 6]);
}

export function plaster() {
  return make('plaster', 512, 512, (g, w, h) => {
    const r = rng(4);
    g.fillStyle = '#efe6d6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(120,100,70,.05)';
      g.fillRect(r() * w, r() * h, 2, 2);
    }
  }, [6, 2]);
}

/** Procedural "paintings" — one per theme, like a real gallery hang. */
export function painting(kind) {
  return make(`paint-${kind}`, 512, 360, (g, w, h) => {
    const r = rng(kind.length * 31 + 7);
    const sky = (a, b) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, a);
      gr.addColorStop(1, b);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    };
    if (kind === 'city') {
      sky('#081430', '#1c3c6e');
      for (let i = 0; i < 26; i++) {
        const bw = 14 + r() * 30, bh = 60 + r() * 220, x = r() * w;
        g.fillStyle = `hsl(215,45%,${8 + r() * 10}%)`;
        g.fillRect(x, h - bh, bw, bh);
        for (let k = 0; k < bh / 9; k++) if (r() > 0.5) { g.fillStyle = r() > 0.8 ? '#ffd38a' : '#7fdcff'; g.fillRect(x + 3 + r() * (bw - 6), h - bh + k * 9 + 3, 3, 3); }
      }
    } else if (kind === 'cosmos') {
      sky('#020410', '#0d1a3a');
      for (let i = 0; i < 6; i++) {
        const gr = g.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 120 + r() * 120);
        gr.addColorStop(0, i % 2 ? 'rgba(66,228,209,.45)' : 'rgba(150,90,255,.45)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${r()})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
      g.fillStyle = '#000'; g.beginPath(); g.arc(w * 0.62, h * 0.48, 38, 0, 7); g.fill();
      g.strokeStyle = '#ffb460'; g.lineWidth = 9; g.beginPath(); g.ellipse(w * 0.62, h * 0.48, 80, 22, -0.3, 0, 7); g.stroke();
    } else if (kind === 'garden') {
      sky('#8fa4ff', '#ffcf9f');
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(w * 0.75, h * 0.3, 30, 0, 7); g.fill();
      [['#6aae58', 0.55], ['#4f9a52', 0.68], ['#3b7f47', 0.8]].forEach(([c, y]) => {
        g.fillStyle = c; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 16) g.lineTo(x, h * y + Math.sin(x * 0.02 + y * 9) * 22);
        g.lineTo(w, h); g.fill();
      });
      for (let i = 0; i < 3; i++) { const x = 80 + i * 150; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, h * 0.6); g.lineTo(x, h * 0.3); g.stroke(); for (let k = 0; k < 3; k++) { const a = k * 2.09 + i; g.beginPath(); g.moveTo(x, h * 0.3); g.lineTo(x + Math.cos(a) * 34, h * 0.3 + Math.sin(a) * 34); g.stroke(); } }
    } else if (kind === 'ocean') {
      sky('#2b1b5a', '#ff9a7a');
      g.fillStyle = '#ffd59a'; g.beginPath(); g.arc(w / 2, h * 0.58, 46, 0, 7); g.fill();
      const sea = g.createLinearGradient(0, h * 0.6, 0, h);
      sea.addColorStop(0, '#c2477a'); sea.addColorStop(1, '#2a0f3d');
      g.fillStyle = sea; g.fillRect(0, h * 0.6, w, h);
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,220,160,.6)'; g.fillRect(w / 2 - 60 + r() * 120, h * 0.62 + r() * h * 0.35, 20 + r() * 30, 2); }
      for (let i = 0; i < 5; i++) { const x = r() * w, hh = 40 + r() * 90; g.fillStyle = 'rgba(255,150,180,.7)'; g.beginPath(); g.moveTo(x, h * 0.6); g.lineTo(x + 10, h * 0.6 - hh); g.lineTo(x + 20, h * 0.6); g.fill(); }
    } else if (kind === 'moon') {
      sky('#0b1f5c', '#1e3a8a');
      g.fillStyle = '#f6f1b4'; g.beginPath(); g.arc(w * 0.32, h * 0.45, 90, 0, 7); g.fill();
      g.fillStyle = 'rgba(200,190,110,.6)';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * 0.32 + (r() - 0.5) * 120, h * 0.45 + (r() - 0.5) * 120, 6 + r() * 14, 0, 7); g.fill(); }
      g.fillStyle = '#ffd34d'; g.font = '700 44px Manrope, sans-serif'; g.fillText('2026', w * 0.58, h * 0.52);
      g.font = '500 16px Manrope, sans-serif'; g.fillStyle = '#fff'; g.fillText('20e édition', w * 0.6, h * 0.62);
    } else if (kind === 'tunnel') {
      sky('#0e1a2b', '#1f3550');
      for (let i = 12; i > 0; i--) { g.strokeStyle = `rgba(255,${190 - i * 8},90,${0.08 + (12 - i) * 0.05})`; g.lineWidth = 6; g.beginPath(); g.ellipse(w / 2, h / 2 + 30, i * 22, i * 16, 0, Math.PI, 0); g.stroke(); }
      g.fillStyle = '#d9e3ec'; g.fillRect(w / 2 - 70, h / 2 + 20, 140, 30); g.fillStyle = '#c4213a'; g.fillRect(w / 2 - 70, h / 2 + 40, 140, 5);
    } else if (kind === 'dna') {
      sky('#071a1a', '#0e2f3a');
      for (let i = 0; i < 40; i++) { const y = i * 9, a = i * 0.35; g.fillStyle = '#42e4d1'; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 90, y, 5, 0, 7); g.fill(); g.fillStyle = '#ff8fb1'; g.beginPath(); g.arc(w / 2 - Math.cos(a) * 90, y, 5, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 90, y); g.lineTo(w / 2 - Math.cos(a) * 90, y); g.stroke(); }
    } else {
      sky('#1b1e2c', '#38304a');
      for (let i = 0; i < 30; i++) { g.fillStyle = `hsla(${r() * 360},70%,60%,.5)`; g.fillRect(r() * w, r() * h, 20 + r() * 80, 20 + r() * 80); }
    }
    // varnish + canvas grain
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.04})`; g.fillRect(r() * w, r() * h, 1, 1); }
  });
}

export function feltTexture() {
  return make('felt', 512, 512, (g, w, h) => {
    const r = rng(77);
    const gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.7);
    gr.addColorStop(0, '#13724a');
    gr.addColorStop(1, '#0a3f2a');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(r() * w, r() * h, 1, 1); }
    g.strokeStyle = '#e7c46a'; g.lineWidth = 3;
    g.beginPath(); g.arc(w / 2, h * 0.15, w * 0.62, 0.35 * Math.PI, 0.65 * Math.PI); g.stroke();
    g.fillStyle = '#e7c46a'; g.font = '600 22px Manrope, sans-serif'; g.textAlign = 'center';
    g.fillText('CASINO DU TEMPS', w / 2, h * 0.58);
    g.font = '400 13px Manrope, sans-serif'; g.fillText('BLACKJACK PAYS 3 TO 2 · 2026 = ZÉRO VERT', w / 2, h * 0.64);
    for (let i = 0; i < 5; i++) { const a = 0.38 * Math.PI + i * 0.065 * Math.PI; g.strokeRect(w / 2 + Math.cos(a) * w * 0.48 - 18, h * 0.15 + Math.sin(a) * w * 0.48 - 26, 36, 52); }
  });
}

/** Honed travertine slabs laid in a running bond, with the stone's little pores. */
export function travertineFloor() {
  return make('travertine', 1024, 1024, (g, w, h) => {
    const r = rng(41);
    const rows = 2, s = h / rows;
    for (let y = 0; y < rows; y++) {
      const off = y % 2 ? s / 2 : 0;
      for (let x = -1; x < 2; x++) {
        const x0 = x * s + off;
        const l = 74 + r() * 6;
        const grad = g.createLinearGradient(x0, y * s, x0 + s, y * s + s);
        grad.addColorStop(0, `hsl(34,28%,${l}%)`);
        grad.addColorStop(1, `hsl(34,26%,${l - 5}%)`);
        g.fillStyle = grad;
        g.fillRect(x0, y * s, s, s);
        g.save();
        g.beginPath(); g.rect(x0, y * s, s, s); g.clip();
        // bedding lines of the stone
        for (let k = 0; k < 26; k++) {
          g.strokeStyle = `rgba(150,120,80,${0.04 + r() * 0.07})`;
          g.lineWidth = 1 + r() * 4;
          g.beginPath();
          const yy = y * s + r() * s;
          g.moveTo(x0, yy);
          for (let t = 0; t <= 8; t++) g.lineTo(x0 + (t / 8) * s, yy + Math.sin(t + k) * 6 + (r() - 0.5) * 8);
          g.stroke();
        }
        // pores
        for (let k = 0; k < 160; k++) {
          g.fillStyle = `rgba(120,95,60,${0.15 + r() * 0.25})`;
          g.beginPath();
          g.ellipse(x0 + r() * s, y * s + r() * s, 1 + r() * 5, 0.6 + r() * 1.4, 0, 0, 7);
          g.fill();
        }
        g.restore();
        // grout
        g.strokeStyle = '#a8957a';
        g.lineWidth = 3;
        g.strokeRect(x0, y * s, s, s);
      }
    }
  }, [7, 6]);
}

/** Ashlar stone blocks for the portal wall. */
export function ashlarWall() {
  return make('ashlar', 1024, 512, (g, w, h) => {
    const r = rng(9);
    const rows = 4, rh = h / rows;
    for (let y = 0; y < rows; y++) {
      const bw = w / 3, off = y % 2 ? bw / 2 : 0;
      for (let x = -1; x < 4; x++) {
        const l = 82 + r() * 7;
        g.fillStyle = `hsl(38,24%,${l}%)`;
        g.fillRect(x * bw + off, y * rh, bw, rh);
        for (let k = 0; k < 900; k++) {
          g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(110,90,60,.07)';
          g.fillRect(x * bw + off + r() * bw, y * rh + r() * rh, 2, 2);
        }
        g.strokeStyle = '#b9a685';
        g.lineWidth = 4;
        g.strokeRect(x * bw + off, y * rh, bw, rh);
      }
    }
  }, [5, 2]);
}

/** Burgundy runner with a gold Greek-key border. */
export function carpetRunner() {
  return make('carpet', 256, 1024, (g, w, h) => {
    const r = rng(5);
    g.fillStyle = '#5a1420';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? '255,200,200' : '0,0,0'},${r() * 0.06})`;
      g.fillRect(r() * w, r() * h, 1, 2);
    }
    g.fillStyle = '#2a0a10';
    g.fillRect(0, 0, 26, h); g.fillRect(w - 26, 0, 26, h);
    g.strokeStyle = '#c9a560';
    g.lineWidth = 3;
    [10, w - 10].forEach(x => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); });
    [34, w - 34].forEach(x => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); });
    // centre medallions
    for (let y = 64; y < h; y += 128) {
      g.save(); g.translate(w / 2, y); g.rotate(Math.PI / 4);
      g.strokeStyle = '#c9a560cc'; g.lineWidth = 3; g.strokeRect(-22, -22, 44, 44);
      g.fillStyle = '#7a1e2c'; g.fillRect(-14, -14, 28, 28);
      g.restore();
    }
  }, [1, 3]);
}

/** Soft warm pool of light thrown on the wall by a picture light. */
export function lightWash() {
  return make('wash', 256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.08, 4, w / 2, h * 0.3, h * 0.75);
    gr.addColorStop(0, 'rgba(255,226,170,.9)');
    gr.addColorStop(0.45, 'rgba(255,214,150,.35)');
    gr.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
}
