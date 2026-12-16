import { useEffect, useRef } from 'react';
import { experience } from '../content';

/*
 * Work history as a climb. A small height map is sliced into contour lines
 * (the same idea as the background), and each slice is drawn at its own
 * height. At the top of the section the view is straight down, so it reads
 * as a flat map. Scrolling tips the view over and the mountain stands up.
 */

const jobs = [...experience].reverse(); // oldest first, so the newest job is the summit
const N = 96;
const LEVELS = 22;
const hills = [
  [0.5, 0.34, 0.17, 1], [0.66, 0.58, 0.13, 0.52], [0.36, 0.7, 0.15, 0.34],
  [0.2, 0.34, 0.1, 0.3], [0.82, 0.3, 0.09, 0.32], [0.5, 0.5, 0.3, 0.16],
];
const height = (x: number, y: number) => {
  let h = 0;
  for (const [cx, cy, s, a] of hills) h += a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
  h += 0.018 * Math.sin(x * 23 + y * 9) + 0.018 * Math.sin(y * 27 - x * 11);
  const edge = Math.min(x, y, 1 - x, 1 - y) * 9;
  return (h * Math.min(1, edge)) / 1.22 - 0.02;
};

type Loop = Float32Array;
/** Marching squares, with the pieces joined into closed loops so they can be filled. */
function contours(level: number): Loop[] {
  const H = (i: number, j: number) => height(i / N, j / N) - level;
  const next = new Map<string, [string, number, number]>();
  const edge = (i: number, j: number, k: number): [string, number, number] => {
    const [a, b, c, d] = [[i, j, i + 1, j], [i + 1, j, i + 1, j + 1], [i, j + 1, i + 1, j + 1], [i, j, i, j + 1]][k];
    const p = H(a, b), q = H(c, d), t = p / (p - q);
    return [`${a},${b},${c},${d}`, (a + (c - a) * t) / N, (b + (d - b) * t) / N];
  };
  const table: Record<number, number[]> = {
    1: [3, 0], 2: [0, 1], 3: [3, 1], 4: [1, 2], 5: [3, 0, 1, 2], 6: [0, 2], 7: [3, 2],
    8: [2, 3], 9: [2, 0], 10: [0, 1, 2, 3], 11: [2, 1], 12: [1, 3], 13: [1, 0], 14: [0, 3],
  };
  const pos = new Map<string, [number, number]>();
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const c = (H(i, j) > 0 ? 1 : 0) | (H(i + 1, j) > 0 ? 2 : 0) | (H(i + 1, j + 1) > 0 ? 4 : 0) | (H(i, j + 1) > 0 ? 8 : 0);
      const t = table[c];
      if (!t) continue;
      for (let k = 0; k < t.length; k += 2) {
        const a = edge(i, j, t[k]), b = edge(i, j, t[k + 1]);
        pos.set(a[0], [a[1], a[2]]);
        next.set(a[0], b);
      }
    }
  const loops: Loop[] = [];
  while (next.size) {
    const start = next.keys().next().value as string;
    const pts: number[] = [];
    let k = start;
    while (next.has(k)) {
      const p = pos.get(k)!;
      pts.push(p[0], p[1]);
      const n = next.get(k)![0];
      next.delete(k);
      k = n;
    }
    if (pts.length > 10) loops.push(new Float32Array(pts));
  }
  return loops;
}

const way = [[0.16, 0.86], [0.25, 0.79], [0.36, 0.76], [0.47, 0.75], [0.58, 0.72], [0.69, 0.66], [0.71, 0.57], [0.64, 0.5], [0.57, 0.47], [0.49, 0.45], [0.46, 0.4], [0.5, 0.34]];
const STOPS = [0.2, 0.5, 0.76, 1];
const trail: [number, number][] = [];
for (let i = 0; i < way.length - 1; i++) {
  const [a, b, c, d] = [way[Math.max(0, i - 1)], way[i], way[i + 1], way[Math.min(way.length - 1, i + 2)]];
  for (let s = 0; s < 14; s++) {
    const t = s / 14;
    const f = (k: number) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
    trail.push([f(0), f(1)]);
  }
}
trail.push([0.5, 0.34]);

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.max(0, Math.min(1, t));

export function Climb() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<(HTMLSpanElement | null)[]>([]);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const c = canvas.current!, g = c.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const slices = Array.from({ length: LEVELS }, (_, i) => ({ z: i / LEVELS, loops: contours(0.012 + i / LEVELS) }));
    let w = 0, h = 0, raf = 0, shown = -1, seen = false;

    const progress = () => {
      // 0 when the first job reaches the middle of the screen, 1 when the last one does
      const mid = innerHeight * (innerWidth < 900 ? 0.72 : 0.56);
      const y = items.current.map((li) => { const r = li!.getBoundingClientRect(); return r.top + Math.min(r.height, 200) / 2; });
      if (y[0] > mid) return -clamp((y[0] - mid) / innerHeight);
      for (let i = 0; i < y.length - 1; i++) if (y[i + 1] > mid) return i + (mid - y[i]) / (y[i + 1] - y[i]);
      return y.length - 1;
    };

    const draw = (p: number) => {
      const t = clamp((p + 1) / jobs.length);
      const lift = ease(clamp((p + 0.75) / 1.15));
      const pitch = 1.0 * lift, yaw = -0.55 * lift + 0.75 * t * lift;
      const S = Math.min(w * (0.92 + 0.12 * lift), h * 1.05), cy = h * (0.5 + 0.16 * lift);
      const [cs, sn, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      const P = (x: number, y: number, z: number): [number, number] => {
        const a = x - 0.5, b = y - 0.5, X = a * cs - b * sn, Y = a * sn + b * cs;
        const d = 1 / (1.12 - 0.32 * Y * sp);
        return [w / 2 + X * S * d, cy + (Y * cp - z * 0.62 * sp) * S * d];
      };
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < slices.length; i++) {
        const { z, loops } = slices[i];
        g.beginPath();
        for (const L of loops) {
          for (let k = 0; k < L.length; k += 2) {
            const [x, y] = P(L[k], L[k + 1], z);
            if (k) g.lineTo(x, y); else g.moveTo(x, y);
          }
          g.closePath();
        }
        const v = Math.round(9 + z * 26);
        g.fillStyle = `rgb(${v},${v + 3},${v + 2})`;
        g.fill('evenodd');
        const major = i % 5 === 0;
        g.strokeStyle = `rgba(226,230,222,${(major ? 0.62 : 0.26) + z * 0.32})`;
        g.lineWidth = major ? 1.7 : 1;
        g.stroke();
      }
      // trail so far, then the part still ahead as dashes
      const at = p < 0 ? (1 + p) * STOPS[0] : STOPS[Math.floor(p)] + (STOPS[Math.min(3, Math.floor(p) + 1)] - STOPS[Math.floor(p)]) * (p % 1);
      const end = at * (trail.length - 1);
      const T = trail.map(([x, y]) => P(x, y, Math.max(0, height(x, y)) + 0.012));
      const line = (a: number, b: number) => { g.beginPath(); for (let i = a; i <= b; i++) g.lineTo(T[i][0], T[i][1]); g.stroke(); };
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = 'rgba(255,107,61,.5)'; g.lineWidth = 2.5; g.setLineDash([2, 8]); line(Math.floor(end), T.length - 1); g.setLineDash([]);
      g.strokeStyle = '#080909'; g.lineWidth = 8; line(0, Math.floor(end));
      g.strokeStyle = '#ff6b3d'; g.lineWidth = 4; line(0, Math.floor(end));
      STOPS.forEach((s, i) => {
        const [x, y] = T[Math.round(s * (T.length - 1))], on = at >= s - 0.05;
        g.beginPath(); g.arc(x, y, on ? 8 : 6, 0, 7); g.fillStyle = on ? '#ff6b3d' : '#080909'; g.fill();
        g.lineWidth = 3; g.strokeStyle = on ? '#f4f2ee' : '#ff6b3d'; g.stroke();
        const tag = tags.current[i]!;
        tag.style.transform = `translate(${i === 3 ? x - tag.offsetWidth - 14 : Math.min(w - tag.offsetWidth - 8, x + 16)}px,${y - 34}px)`;
        tag.style.opacity = on ? '1' : '0';
      });
      const now = Math.round(Math.max(0, p));
      items.current.forEach((li, i) => li!.toggleAttribute('data-now', i === now));
    };

    const loop = () => {
      raf = 0;
      if (!seen) return;
      const goal = progress();
      const p = calm || shown < -0.999 && goal < -0.999 ? goal : shown + (goal - shown) * 0.14;
      const settled = Math.abs(goal - p) < 0.0015;
      if (p !== shown || !settled) draw((shown = settled ? goal : p));
      if (!settled) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const ro = new ResizeObserver(() => {
      w = c.clientWidth; h = c.clientHeight;
      const d = Math.min(devicePixelRatio, 2);
      c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
      draw(shown);
    });
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); });
    ro.observe(c); io.observe(root.current!);
    addEventListener('scroll', kick, { passive: true });
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', kick); };
  }, []);

  return (
    <section id="experience" ref={root} className="relative scroll-mt-16 pt-24">
      <div className="mx-auto max-w-[1240px] px-5">
        <h2 className="head text-[clamp(2.4rem,5.4vw,4.6rem)]">The climb so far</h2>
        <p className="mt-5 max-w-xl text-lg text-muted">
          It starts at the bottom of the hill and works up. In a hurry? <a className="lnk text-paper" href="#latest">Skip to my most recent job</a>.
        </p>
      </div>
      <div className="mx-auto grid max-w-[1240px] px-5 min-[900px]:grid-cols-[1.35fr_1fr] min-[900px]:gap-12">
        <div className="sticky top-16 z-10 h-[44svh] bg-ink min-[900px]:h-[calc(100svh-4rem)]">
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label="A mountain drawn in contour lines, with a trail climbing through four jobs" />
          {jobs.map((j, i) => (
            <span key={j.org} aria-hidden="true" ref={(e) => { tags.current[i] = e; }} className="pointer-events-none absolute top-0 left-0 rounded-md bg-paper px-2.5 py-0.5 text-sm font-bold whitespace-nowrap text-ink opacity-0 transition-opacity duration-300">
              {j.org}
            </span>
          ))}
        </div>
        <ol className="pt-[8svh] pb-[30svh] min-[900px]:pt-[34svh] min-[900px]:pb-[38svh]">
          {jobs.map((j, i) => (
            <li key={j.org} id={i === jobs.length - 1 ? 'latest' : undefined} ref={(e) => { items.current[i] = e; }} className="mb-[34svh] scroll-mt-[62svh] opacity-45 transition-opacity duration-300 last:mb-0 data-now:opacity-100 min-[900px]:mb-[46svh] min-[900px]:scroll-mt-[36svh]">
              <p className="font-semibold text-trail">{j.period.replace(' - ', ' to ')}</p>
              <h3 className="head mt-2 text-[clamp(1.9rem,3.2vw,2.7rem)]">{j.org}</h3>
              <p className="mt-2 text-lg font-semibold">{j.title}</p>
              <p className="mt-3 text-muted">{j.note}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
