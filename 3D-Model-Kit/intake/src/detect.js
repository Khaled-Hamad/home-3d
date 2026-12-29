  // ======================================================================================================
  // Layout detection: walls, room areas, doors and windows from a floor-plan image.
  // Works on an ImageData-like {data, width, height}; every coordinate it returns is in that image's pixels.
  // ======================================================================================================
  const DETECT = (() => {
    const tnow = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    function sat(M, W, H) {
      const w1 = W + 1, S = new Int32Array(w1 * (H + 1));
      for (let y = 0; y < H; y++) {
        let row = 0;
        const o = (y + 1) * w1, p = y * w1, m = y * W;
        for (let x = 0; x < W; x++) { row += M[m + x]; S[o + x + 1] = S[p + x + 1] + row; }
      }
      return S;
    }
    const boxSum = (S, w1, x0, y0, x1, y1) => S[y1 * w1 + x1] - S[y0 * w1 + x1] - S[y1 * w1 + x0] + S[y0 * w1 + x0];
    // erosion with a k x k square; outside the image counts as set when outsideSet is true
    function erode(M, W, H, k, outsideSet) {
      const out = new Uint8Array(W * H);
      if (k <= 1) { out.set(M); return out; }
      const S = sat(M, W, H), w1 = W + 1, a = (k - 1) >> 1;
      for (let y = 0; y < H; y++) {
        const y0 = y - a, y1 = y0 + k;
        if (!outsideSet && (y0 < 0 || y1 > H)) continue;
        const cy0 = y0 < 0 ? 0 : y0, cy1 = y1 > H ? H : y1;
        for (let x = 0; x < W; x++) {
          const x0 = x - a, x1 = x0 + k;
          if (!outsideSet && (x0 < 0 || x1 > W)) continue;
          const cx0 = x0 < 0 ? 0 : x0, cx1 = x1 > W ? W : x1;
          if (boxSum(S, w1, cx0, cy0, cx1, cy1) === (cx1 - cx0) * (cy1 - cy0)) out[y * W + x] = 1;
        }
      }
      return out;
    }
    // dilation with the reflected k x k square (so that dilate(erode(M)) is an opening)
    function dilate(M, W, H, k) {
      const out = new Uint8Array(W * H);
      if (k <= 1) { out.set(M); return out; }
      const S = sat(M, W, H), w1 = W + 1, a = (k - 1) >> 1, b = k - 1 - a;
      for (let y = 0; y < H; y++) {
        const cy0 = y - b < 0 ? 0 : y - b, cy1 = y + a + 1 > H ? H : y + a + 1;
        for (let x = 0; x < W; x++) {
          const cx0 = x - b < 0 ? 0 : x - b, cx1 = x + a + 1 > W ? W : x + a + 1;
          if (boxSum(S, w1, cx0, cy0, cx1, cy1) > 0) out[y * W + x] = 1;
        }
      }
      return out;
    }
    const openM = (M, W, H, k) => dilate(erode(M, W, H, k, false), W, H, k);
    // closing on a padded copy, so shapes near the image border are not glued to it
    function closeM(M, W, H, k) {
      const p = k + 2, W2 = W + 2 * p, H2 = H + 2 * p, P = new Uint8Array(W2 * H2);
      for (let y = 0; y < H; y++) P.set(M.subarray(y * W, y * W + W), (y + p) * W2 + p);
      const C = erode(dilate(P, W2, H2, k), W2, H2, k, false), out = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) out.set(C.subarray((y + p) * W2 + p, (y + p) * W2 + p + W), y * W);
      return out;
    }
    // closing along one direction only: bridges gaps between collinear wall pieces (doors) without filling rooms
    function close1D(M, W, H, k, horizontal) {
      const out = new Uint8Array(W * H), A = horizontal ? H : W, B = horizontal ? W : H, a = (k - 1) >> 1, b = k - 1 - a;
      const at = (i, j) => horizontal ? i * W + j : j * W + i;
      const ps = new Int32Array(B + 1), dl = new Uint8Array(B), pd = new Int32Array(B + 1);
      for (let i = 0; i < A; i++) {
        for (let j = 0; j < B; j++) ps[j + 1] = ps[j] + M[at(i, j)];
        if (ps[B] === 0) continue;
        for (let j = 0; j < B; j++) { const lo = Math.max(0, j - b), hi = Math.min(B, j + a + 1); dl[j] = ps[hi] - ps[lo] > 0 ? 1 : 0; }
        for (let j = 0; j < B; j++) pd[j + 1] = pd[j] + dl[j];
        for (let j = 0; j < B; j++) { const lo = j - a, hi = j + b + 1; if (lo < 0 || hi > B) { out[at(i, j)] = M[at(i, j)]; continue; } out[at(i, j)] = pd[hi] - pd[lo] === hi - lo ? 1 : 0; }
      }
      return out;
    }
    function label(M, W, H, conn8) {
      const N = W * H, lab = new Int32Array(N), stack = new Int32Array(N), areas = [0], boxes = [null];
      let n = 0;
      for (let i = 0; i < N; i++) {
        if (!M[i] || lab[i]) continue;
        n++;
        let sp = 0, area = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
        stack[sp++] = i; lab[i] = n;
        while (sp) {
          const p = stack[--sp], x = p % W, y = (p - x) / W;
          area++;
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          const l = x > 0, r = x < W - 1, u = y > 0, d = y < H - 1;
          let q;
          if (l) { q = p - 1; if (M[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; } }
          if (r) { q = p + 1; if (M[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; } }
          if (u) { q = p - W; if (M[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; } }
          if (d) { q = p + W; if (M[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; } }
          if (conn8) {
            if (l && u) { q = p - W - 1; if (M[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; } }
            if (r && u) { q = p - W + 1; if (M[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; } }
            if (l && d) { q = p + W - 1; if (M[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; } }
            if (r && d) { q = p + W + 1; if (M[q] && !lab[q]) { lab[q] = n; stack[sp++] = q; } }
          }
        }
        areas.push(area); boxes.push([x0, y0, x1 + 1, y1 + 1]);
      }
      return { lab, n, areas, boxes };
    }
    // 1 where M is set, or where the background cannot be reached from the image border
    function fillHoles(M, W, H) {
      const N = W * H, out = new Uint8Array(N).fill(1), stack = new Int32Array(N);
      let sp = 0;
      const seed = (p) => { if (!M[p] && out[p]) { out[p] = 0; stack[sp++] = p; } };
      for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
      for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
      while (sp) {
        const p = stack[--sp], x = p % W;
        let q;
        if (x > 0) { q = p - 1; if (!M[q] && out[q]) { out[q] = 0; stack[sp++] = q; } }
        if (x < W - 1) { q = p + 1; if (!M[q] && out[q]) { out[q] = 0; stack[sp++] = q; } }
        if (p >= W) { q = p - W; if (!M[q] && out[q]) { out[q] = 0; stack[sp++] = q; } }
        if (p < N - W) { q = p + W; if (!M[q] && out[q]) { out[q] = 0; stack[sp++] = q; } }
      }
      return out;
    }
    function otsu(hist, total) {
      let sum = 0;
      for (let t = 0; t < 256; t++) sum += t * hist[t];
      let sumB = 0, wB = 0, best = -1, th = 128;
      for (let t = 0; t < 256; t++) {
        wB += hist[t];
        if (!wB) continue;
        const wF = total - wB;
        if (!wF) break;
        sumB += t * hist[t];
        const mB = sumB / wB, mF = (sum - sumB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
        if (v > best) { best = v; th = t; }
      }
      return th;
    }
    // walls hold the most ink in runs as long as their thickness: use that to size the thin-line filter
    function estimateK(D, W, H) {
      const h = new Float64Array(64);
      for (let y = 0; y < H; y++) {
        let run = 0;
        const o = y * W;
        for (let x = 0; x <= W; x++) {
          if (x < W && D[o + x]) run++;
          else if (run) { if (run < 64) h[run] += run; run = 0; }
        }
      }
      for (let x = 0; x < W; x++) {
        let run = 0;
        for (let y = 0; y <= H; y++) {
          if (y < H && D[y * W + x]) run++;
          else if (run) { if (run < 64) h[run] += run; run = 0; }
        }
      }
      let best = 0, t = 0;
      for (let L = 3; L < 64; L++) if (h[L] > best) { best = h[L]; t = L; }
      return { k: Math.max(2, Math.min(12, Math.round(t * 0.45))), thick: t };
    }
    // largest all-ones rectangle in a binary grid (histogram method)
    function largestRect(cell, cols, rows) {
      const hgt = new Int32Array(cols), st = new Int32Array(cols + 1);
      let best = null;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) hgt[x] = cell[y * cols + x] ? hgt[x] + 1 : 0;
        let sp = 0;
        for (let x = 0; x <= cols; x++) {
          const hx = x < cols ? hgt[x] : 0;
          while (sp && hgt[st[sp - 1]] >= hx) {
            const top = st[--sp], ht = hgt[top], left = sp ? st[sp - 1] + 1 : 0, a = ht * (x - left);
            if (ht && (!best || a > best.area)) best = { area: a, x0: left, x1: x, y0: y + 1 - ht, y1: y + 1 };
          }
          st[sp++] = x;
        }
      }
      return best;
    }
    // a room area as up to 6 rectangles, plus the point deepest inside it (for its label)
    function decompose(reg, id, box, W, g, minCellArea) {
      const [bx0, by0, bx1, by1] = box, cols = Math.max(1, Math.ceil((bx1 - bx0) / g)), rows = Math.max(1, Math.ceil((by1 - by0) / g));
      const cell = new Uint8Array(cols * rows);
      let total = 0;
      for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
        let c = 0, t = 0;
        const ys = by0 + cy * g, ye = Math.min(by1, ys + g), xs = bx0 + cx * g, xe = Math.min(bx1, xs + g);
        for (let y = ys; y < ye; y++) for (let x = xs; x < xe; x++) { t++; if (reg[y * W + x] === id) c++; }
        if (t && c * 2 >= t) { cell[cy * cols + cx] = 1; total++; }
      }
      // label point: the cell farthest from the edge of the area (chessboard distance)
      const dist = new Int32Array(cols * rows);
      let lab = [(bx0 + bx1) / 2, (by0 + by1) / 2], dmax = -1;
      {
        const q = new Int32Array(cols * rows);
        let qh = 0, qt = 0;
        for (let i = 0; i < cols * rows; i++) {
          const cx = i % cols, cy = (i - cx) / cols;
          if (!cell[i]) continue;
          let edge = cx === 0 || cy === 0 || cx === cols - 1 || cy === rows - 1;
          if (!edge) for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if (!cell[(cy + dy) * cols + cx + dx]) { edge = true; break; }
          if (edge) { dist[i] = 1; q[qt++] = i; } else dist[i] = 0;
        }
        while (qh < qt) {
          const i = q[qh++], cx = i % cols, cy = (i - cx) / cols;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
            const j = ny * cols + nx;
            if (cell[j] && !dist[j]) { dist[j] = dist[i] + 1; q[qt++] = j; }
          }
        }
        for (let i = 0; i < cols * rows; i++) if (cell[i] && dist[i] > dmax) { dmax = dist[i]; const cx = i % cols, cy = (i - cx) / cols; lab = [bx0 + (cx + 0.5) * g, by0 + (cy + 0.5) * g]; }
      }
      const parts = [];
      let left = total;
      while (parts.length < 6 && left > 0) {
        const R = largestRect(cell, cols, rows);
        if (!R || R.area < minCellArea) break;
        parts.push([bx0 + R.x0 * g, by0 + R.y0 * g, Math.min(bx1, bx0 + R.x1 * g), Math.min(by1, by0 + R.y1 * g)]);
        for (let y = R.y0; y < R.y1; y++) for (let x = R.x0; x < R.x1; x++) cell[y * cols + x] = 0;
        left -= R.area;
        if (left < total * 0.04) break;
      }
      return { parts, label: lab };
    }
    // merge runs of set pixels (along x for horizontal walls, along y for vertical ones) into rectangles
    function runRects(M, W, H, horizontal, minLen, tol) {
      const A = horizontal ? H : W, B = horizontal ? W : H, rects = [];
      let active = [];
      for (let a = 0; a <= A; a++) {
        const runs = [];
        if (a < A) {
          let s = -1;
          for (let b = 0; b <= B; b++) {
            const v = b < B && (horizontal ? M[a * W + b] : M[b * W + a]);
            if (v && s < 0) s = b;
            else if (!v && s >= 0) { if (b - s >= minLen) runs.push([s, b]); s = -1; }
          }
        }
        const next = [];
        for (const r of active) r.used = false;
        for (const run of runs) {
          let m = null;
          for (const r of active) if (!r.used && Math.abs(r.s - run[0]) <= tol && Math.abs(r.e - run[1]) <= tol) { m = r; break; }
          if (m) { m.used = true; m.a1 = a + 1; m.ss += run[0]; m.ee += run[1]; m.n++; next.push(m); }
          else next.push({ s: run[0], e: run[1], ss: run[0], ee: run[1], n: 1, a0: a, a1: a + 1, used: true });
        }
        for (const r of active) if (!r.used) rects.push(r);
        active = next;
      }
      return rects.map((r) => {
        const s = Math.round(r.ss / r.n), e = Math.round(r.ee / r.n);
        return horizontal ? [s, r.a0, e, r.a1] : [r.a0, s, r.a1, e];
      });
    }
    const rArea = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
    const rOverlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

    function run(img, opt) {
      opt = opt || {};
      const t0 = tnow(), W = img.width, H = img.height, N = W * H, px = img.data;
      // 1. ink: dark pixels (global threshold for clean plans, local threshold for photos)
      const Lum = new Uint8Array(N), hist = new Float64Array(256);
      for (let i = 0, j = 0; i < N; i++, j += 4) {
        let l = (px[j] * 299 + px[j + 1] * 587 + px[j + 2] * 114) / 1000;
        const al = px[j + 3];
        if (al < 255) l = 255 - (255 - l) * al / 255;
        const v = l < 0 ? 0 : l > 255 ? 255 : Math.round(l);
        Lum[i] = v; hist[v]++;
      }
      let c = 0, p75 = 255;
      for (let t = 0; t < 256; t++) { c += hist[t]; if (c >= N * 0.75) { p75 = t; break; } }
      const photo = opt.photo === 'on' ? true : opt.photo === 'off' ? false : p75 < 215;
      const sens = Number(opt.sensitivity) || 0;
      const D = new Uint8Array(N);
      let T = 0;
      if (!photo) {
        T = Math.max(70, Math.min(200, otsu(hist, N) + sens));
        for (let i = 0; i < N; i++) D[i] = Lum[i] < T ? 1 : 0;
      } else {
        const w1 = W + 1, S = new Float64Array(w1 * (H + 1));
        for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += Lum[y * W + x]; S[(y + 1) * w1 + x + 1] = S[y * w1 + x + 1] + row; } }
        const r = Math.max(8, Math.round(Math.min(W, H) / 24)), f = 0.84 + sens / 250;
        for (let y = 0; y < H; y++) {
          const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
          for (let x = 0; x < W; x++) {
            const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1), n = (x1 - x0) * (y1 - y0);
            const s = S[y1 * w1 + x1] - S[y0 * w1 + x1] - S[y1 * w1 + x0] + S[y0 * w1 + x0];
            D[y * W + x] = Lum[y * W + x] * n < s * f ? 1 : 0;
          }
        }
      }
      // 2. walls: keep ink thicker than the thin-line filter (removes text, dimensions, furniture and door swings)
      const est = estimateK(D, W, H);
      // without a scale line, assume the most common wall is about 14 cm thick (checked against the building size below)
      let ppm = opt.pxPerM > 0 ? opt.pxPerM : 0, ppmEstimated = false;
      if (!ppm && est.thick >= 3) { ppm = Math.max(Math.max(W, H) / 70, Math.min(Math.max(W, H) / 6, est.thick / 0.14)); ppmEstimated = true; }
      const k = ppm ? Math.max(2, Math.round(ppm * (opt.minWallCm || 5) / 100)) : est.k;
      let src = D;
      if (opt.style === 'outline') src = closeM(D, W, H, ppm ? Math.max(3, Math.round(0.16 * ppm)) : Math.max(3, Math.round(est.thick * 1.6) || 3 * k));
      let Wm = openM(src, W, H, k);
      const comp = label(Wm, W, H, true);
      if (!comp.n) return { walls: [], openings: [], regions: [], footprint: null, info: { photo, T, k, ms: Math.round(tnow() - t0), note: 'No walls were found.' } };
      let big = 1;
      for (let i = 2; i <= comp.n; i++) if (comp.areas[i] > comp.areas[big]) big = i;
      const margin = ppm ? 0.3 * ppm : 8, minLen = ppm ? 0.3 * ppm : 4 * k;
      // the building's extent: every long wall piece, not only the largest one (doors and windows break the outline)
      const bb = comp.boxes[big].slice();
      for (let i = 1; i <= comp.n; i++) { const b = comp.boxes[i]; if (Math.max(b[2] - b[0], b[3] - b[1]) >= 3 * minLen || comp.areas[i] >= comp.areas[big] * 0.2) { bb[0] = Math.min(bb[0], b[0]); bb[1] = Math.min(bb[1], b[1]); bb[2] = Math.max(bb[2], b[2]); bb[3] = Math.max(bb[3], b[3]); } }
      const keep = new Uint8Array(comp.n + 1);
      for (let i = 1; i <= comp.n; i++) {
        const b = comp.boxes[i], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, size = Math.max(b[2] - b[0], b[3] - b[1]);
        const inside = cx > bb[0] - margin && cx < bb[2] + margin && cy > bb[1] - margin && cy < bb[3] + margin;
        if (i === big || comp.areas[i] >= comp.areas[big] * 0.04 || (inside && size >= minLen)) keep[i] = 1;
      }
      for (let i = 0; i < N; i++) Wm[i] = keep[comp.lab[i]] ? 1 : 0;
      // 3. the building outline: close the wall outline (bridges windows and doors), fill it, keep the largest part
      const kBig = ppm ? Math.round(4 * ppm) : Math.round(Math.max(bb[2] - bb[0], bb[3] - bb[1]) / 5);
      let F = fillHoles(closeM(Wm, W, H, Math.max(5, kBig)), W, H);
      {
        const fl = label(F, W, H, false);
        let fb = 1;
        for (let i = 2; i <= fl.n; i++) if (fl.areas[i] > fl.areas[fb]) fb = i;
        for (let i = 0; i < N; i++) F[i] = fl.lab[i] === fb ? 1 : 0;
      }
      let fx0 = W, fy0 = H, fx1 = 0, fy1 = 0, fArea = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (F[y * W + x]) { fArea++; if (x < fx0) fx0 = x; if (x > fx1) fx1 = x; if (y < fy0) fy0 = y; if (y > fy1) fy1 = y; }
      for (let i = 0; i < N; i++) if (!F[i]) Wm[i] = 0;
      const footprint = [fx0, fy0, fx1 + 1, fy1 + 1];
      // 5. walls as rectangles: horizontal runs, vertical runs, then the short pieces left over
      const minT = ppm ? Math.max(k + 1, Math.round(0.07 * ppm)) : k + 1, Lmin = Math.max(3 * k, ppm ? Math.round(0.3 * ppm) : 4 * k), tol = Math.max(2, k);
      let walls = [];
      for (const r of runRects(Wm, W, H, true, Lmin, tol)) if (r[3] - r[1] >= minT) walls.push(r);
      for (const r of runRects(Wm, W, H, false, Lmin, tol)) if (r[2] - r[0] >= minT) walls.push(r);
      walls.sort((a, b) => rArea(b) - rArea(a));
      const keptW = [];
      for (const r of walls) if (!keptW.some((o) => rOverlap(o, r) >= rArea(r) * 0.85)) keptW.push(r);
      walls = keptW;
      {
        const cov = new Uint8Array(N);
        for (const r of walls) for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) cov[y * W + x] = 1;
        const rest = new Uint8Array(N);
        for (let i = 0; i < N; i++) rest[i] = Wm[i] && !cov[i] ? 1 : 0;
        const rl = label(rest, W, H, true), minStub = ppm ? Math.pow(0.07 * ppm, 2) : minT * minT;
        const th = walls.map((r) => Math.min(r[2] - r[0], r[3] - r[1])).sort((x, y) => x - y), medT = th.length ? th[th.length >> 1] : minT;
        const minStubT = Math.max(2, Math.round(0.4 * medT), minT - 1, ppm ? Math.round(0.065 * ppm) : 0);
        for (let i = 1; i <= rl.n; i++) {
          const b = rl.boxes[i];
          const solid = rl.areas[i] / Math.max(1, (b[2] - b[0]) * (b[3] - b[1]));
          if (rl.areas[i] >= minStub && b[2] - b[0] >= minStubT && b[3] - b[1] >= minStubT && solid >= 0.6) walls.push(b.slice());
        }
      }
      // a clean wall mask drawn from the rectangles: text, door leaves and furniture lines are gone
      const Wc = new Uint8Array(N);
      for (const r of walls) for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) Wc[y * W + x] = 1;
      // 6. openings: gaps along a wall's band that have free floor on both sides
      const WS = sat(Wm, W, H), WSc = sat(Wc, W, H), DS = sat(D, W, H), FS = sat(F, W, H), w1 = W + 1;
      const minGap = ppm ? 0.5 * ppm : 3 * k, maxGap = ppm ? 3.6 * ppm : Math.max(12 * k, (fx1 - fx0) / 4), doorMax = ppm ? 1.3 * ppm : maxGap * 0.36, side = Math.max(2, Math.round(ppm ? 0.2 * ppm : 2 * k));
      const gaps = [];
      const bandCov = (horizontal, pos, b0, b1) => horizontal ? boxSum(WS, w1, pos, b0, pos + 1, b1) / (b1 - b0) : boxSum(WS, w1, b0, pos, b1, pos + 1) / (b1 - b0);
      // what lies just outside the band at the far end of a gap: nothing (the same wall continues), one side
      // (a corner or a T-junction) or both sides (a wall crossing the band, so this is not a gap in one wall)
      const cont = Math.max(2, Math.round(ppm ? 0.06 * ppm : k));
      function sidesAt(horizontal, a0, a1, b0, b1) {
        const lim = horizontal ? H : W, n = Math.max(1, (a1 - a0) * side);
        const one = (s0, s1) => {
          s0 = Math.max(0, s0); s1 = Math.min(lim, s1);
          if (s1 <= s0) return 0;
          return (horizontal ? boxSum(WS, w1, a0, s0, a1, s1) : boxSum(WS, w1, s0, a0, s1, a1)) / ((a1 - a0) * (s1 - s0));
        };
        return (one(b0 - side, b0) > 0.5 ? 1 : 0) + (one(b1, b1 + side) > 0.5 ? 1 : 0) + (n ? 0 : 0);
      }
      function tryGap(horizontal, a0, a1, b0, b1, farA0, farA1) {
        const len = a1 - a0;
        if (len < minGap || len > maxGap) return;
        // window glass or a closed door leaf shows as long lines across the gap
        let groups = 0, inLine = false;
        const lo = Math.max(0, b0 - 1), hi = Math.min(horizontal ? H : W, b1 + 1), g0 = a0 + Math.max(1, Math.round(len * 0.06)), g1 = a1 - Math.max(1, Math.round(len * 0.06));
        for (let s = lo; s < hi; s++) {
          const dark = horizontal ? boxSum(DS, w1, g0, s, g1, s + 1) : boxSum(DS, w1, s, g0, s + 1, g1);
          const isLine = dark >= (g1 - g0) * 0.65;
          if (isLine && !inLine) groups++;
          inLine = isLine;
        }
        const sides = sidesAt(horizontal, farA0, farA1, b0, b1);
        if (sides === 2) {
          // a wall crosses the line here: only a door-sized gap with a door leaf or swing drawn beside it counts
          if (len > doorMax) return;
          // a door leaf: a line of ink (not wall) running away from one end of the gap, about as long as the gap
          const lim2 = horizontal ? H : W, limA = horizontal ? W : H, st = 3, need = Math.max(3, Math.round(len * 0.6));
          const frac = (hg, s0, s1) => {
            s0 = Math.max(0, s0); s1 = Math.min(lim2, s1); if (s1 <= s0) return 0;
            const g0 = Math.max(0, hg - st), g1 = Math.min(limA, hg + st + 1);
            let rows = 0;
            for (let q = s0; q < s1; q++) { const dk = horizontal ? boxSum(DS, w1, g0, q, g1, q + 1) - boxSum(WSc, w1, g0, q, g1, q + 1) : boxSum(DS, w1, q, g0, q + 1, g1) - boxSum(WSc, w1, q, g0, q + 1, g1); if (dk > 0) rows++; }
            return rows / (s1 - s0);
          };
          let leaf = false;
          for (const hg of [a0, a1 - 1]) for (const [s0, s1] of [[b0 - need, b0], [b1, b1 + need]]) if (frac(hg, s0, s1) >= 0.8) leaf = true;
          if (!leaf && groups !== 1) return;
        }
        const m0 = Math.round(a0 + len * 0.2), m1 = Math.round(a1 - len * 0.2);
        if (m1 <= m0) return;
        const t = b1 - b0;
        const inBand = horizontal ? boxSum(WSc, w1, a0, b0, a1, b1) : boxSum(WSc, w1, b0, a0, b1, a1);
        if (inBand > len * t * 0.3) return;
        const sideStat = (s0, s1) => {
          if (s0 < 0 || s1 > (horizontal ? H : W)) return { inF: 0, wall: 0 };
          const n = (m1 - m0) * (s1 - s0);
          const f = horizontal ? boxSum(FS, w1, m0, s0, m1, s1) : boxSum(FS, w1, s0, m0, s1, m1);
          const wl = horizontal ? boxSum(WSc, w1, m0, s0, m1, s1) : boxSum(WSc, w1, s0, m0, s1, m1);
          return { inF: f / n, wall: wl / n };
        };
        const A = sideStat(b0 - side, b0 - 1 > b0 - side ? b0 - 1 : b0), B = sideStat(b1 + 1, b1 + side);
        if (A.wall > 0.3 || B.wall > 0.3) return;
        if (A.inF < 0.5 && B.inF < 0.5) return;
        const ext = A.inF < 0.5 || B.inF < 0.5;
        let kind;
        if (groups >= 2) kind = 'window';
        else if (groups === 1) kind = len <= doorMax ? 'door' : 'window';
        else kind = len <= doorMax ? 'door' : ext ? 'window' : 'opening';
        gaps.push({ kind, axis: horizontal ? 'h' : 'v', r: horizontal ? [a0, b0, a1, b1] : [b0, a0, b1, a1], ext, lines: groups });
      }
      for (const r of walls) {
        const horizontal = r[2] - r[0] >= r[3] - r[1];
        const b0 = horizontal ? r[1] : r[0], b1 = horizontal ? r[3] : r[2];
        if (b1 - b0 < 2) continue;
        const start = horizontal ? r[0] : r[1], end = horizontal ? r[2] : r[3], lim = horizontal ? W : H;
        if (end - start < (b1 - b0) * 1.5) continue;   // short stubs: their gaps are found from the long walls
        for (let a = end; a < Math.min(lim, end + maxGap + 1); a++) if (bandCov(horizontal, a, b0, b1) >= 0.5) { tryGap(horizontal, end, a, b0, b1, a, Math.min(lim, a + cont)); break; }
        for (let a = start - 1; a >= Math.max(0, start - maxGap - 1); a--) if (bandCov(horizontal, a, b0, b1) >= 0.5) { tryGap(horizontal, a + 1, start, b0, b1, Math.max(0, a + 1 - cont), a + 1); break; }
      }
      const openings = [];
      for (const gp of gaps) {
        const dup = openings.some((o) => o.axis === gp.axis && rOverlap(o.r, gp.r) >= Math.min(rArea(o.r), rArea(gp.r)) * 0.5);
        if (!dup) openings.push(gp);
      }
      // 4. room areas: close door openings, take the separate spaces as seeds, then grow them back into all free floor
      const kDoor = ppm ? Math.round((opt.doorCm || 105) / 100 * ppm) : Math.max(5, Math.round(Math.min(fx1 - fx0, fy1 - fy0) / 9));
      // doors closed: collinear gaps along each wall, plus every door or opening found above
      const Hm = new Uint8Array(N), Vm = new Uint8Array(N);
      for (const r of walls) { const M = r[2] - r[0] >= r[3] - r[1] ? Hm : Vm; for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) M[y * W + x] = 1; }
      const Hc = close1D(Hm, W, H, kDoor, true), Vc = close1D(Vm, W, H, kDoor, false);
      const G = closeM(Wc, W, H, kDoor);
      for (let i = 0; i < N; i++) if (Hc[i] || Vc[i]) G[i] = 1;
      for (const o of openings) if (o.kind === 'door') { const r = o.r; for (let y = Math.max(0, r[1]); y < Math.min(H, r[3]); y++) for (let x = Math.max(0, r[0]); x < Math.min(W, r[2]); x++) G[y * W + x] = 1; }
      const free = new Uint8Array(N), seedM = new Uint8Array(N);
      for (let i = 0; i < N; i++) { free[i] = F[i] && !Wc[i] ? 1 : 0; seedM[i] = F[i] && !G[i] ? 1 : 0; }
      const sl = label(seedM, W, H, false);
      if (opt.debug) opt.debug.masks = { W, H, D: Array.from(D), Wm: Array.from(Wm), G: Array.from(G), seeds: Array.from(sl.lab) };
      const minRoom = ppm ? 0.6 * ppm * ppm : fArea * 0.003, minSeed = ppm ? 0.5 * ppm * ppm : fArea * 0.0025;
      const reg = new Int32Array(N), q = new Int32Array(N);
      let qh = 0, qt = 0, nr = 0;
      const map = new Int32Array(sl.n + 1);
      for (let i = 1; i <= sl.n; i++) if (sl.areas[i] >= minSeed) map[i] = ++nr;
      for (let i = 0; i < N; i++) if (map[sl.lab[i]]) { reg[i] = map[sl.lab[i]]; q[qt++] = i; }
      while (qh < qt) {
        const p = q[qh++], r = reg[p], x = p % W;
        let n2;
        if (x > 0) { n2 = p - 1; if (free[n2] && !reg[n2]) { reg[n2] = r; q[qt++] = n2; } }
        if (x < W - 1) { n2 = p + 1; if (free[n2] && !reg[n2]) { reg[n2] = r; q[qt++] = n2; } }
        if (p >= W) { n2 = p - W; if (free[n2] && !reg[n2]) { reg[n2] = r; q[qt++] = n2; } }
        if (p < N - W) { n2 = p + W; if (free[n2] && !reg[n2]) { reg[n2] = r; q[qt++] = n2; } }
      }
      {
        const left = new Uint8Array(N);
        for (let i = 0; i < N; i++) left[i] = free[i] && !reg[i] ? 1 : 0;
        const ll = label(left, W, H, false);
        const m2 = new Int32Array(ll.n + 1);
        for (let i = 1; i <= ll.n; i++) if (ll.areas[i] >= minRoom) m2[i] = ++nr;
        for (let i = 0; i < N; i++) if (m2[ll.lab[i]]) reg[i] = m2[ll.lab[i]];
      }
      const area = new Float64Array(nr + 1), edge = new Float64Array(nr + 1), outside = new Float64Array(nr + 1), box = [];
      for (let r = 0; r <= nr; r++) box.push([W, H, 0, 0]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = y * W + x, r = reg[p];
        if (!r) continue;
        area[r]++;
        const b = box[r];
        if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x + 1 > b[2]) b[2] = x + 1; if (y + 1 > b[3]) b[3] = y + 1;
        const nb = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];
        for (const n2 of nb) {
          if (n2 < 0) { edge[r]++; outside[r]++; continue; }
          if (reg[n2] !== r) { edge[r]++; if (!F[n2]) outside[r]++; }
        }
      }
      const g = Math.max(2, Math.round(ppm ? 0.05 * ppm : k));
      const minCells = Math.max(2, Math.round((ppm ? 0.25 * ppm * ppm : minRoom * 0.4) / (g * g)));
      const regions = [];
      for (let r = 1; r <= nr; r++) {
        if (area[r] < minRoom) continue;
        if (edge[r] && outside[r] / edge[r] > 0.35) continue;
        const d = decompose(reg, r, box[r], W, g, minCells);
        if (!d.parts.length) continue;
        regions.push({ parts: d.parts, label: d.label, area: area[r], box: box[r] });
      }
      return {
        walls, openings, regions, footprint,
        info: { photo, T, k, thick: est.thick, kDoor, kBig, ppm: Math.round(ppm * 100) / 100, ppmEstimated, ms: Math.round(tnow() - t0), walls: walls.length, rooms: regions.length, doors: openings.filter((o) => o.kind === 'door').length, windows: openings.filter((o) => o.kind === 'window').length }
      };
    }
    // room areas from walls the owner has corrected: doors and windows close the walls, the free floor between them is the rooms
    function areas(walls, closers, W, H, opt) {
      opt = opt || {};
      const N = W * H, G = new Uint8Array(N), Hm = new Uint8Array(N), Vm = new Uint8Array(N);
      const fillR = (M, r) => { const x0 = Math.max(0, Math.floor(r[0])), y0 = Math.max(0, Math.floor(r[1])), x1 = Math.min(W, Math.ceil(r[2])), y1 = Math.min(H, Math.ceil(r[3])); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) M[y * W + x] = 1; };
      for (const r of walls) { fillR(G, r); fillR(r[2] - r[0] >= r[3] - r[1] ? Hm : Vm, r); }
      for (const r of closers) fillR(G, r);
      const ppm = opt.pxPerM || 0;
      const F0 = fillHoles(closeM(G, W, H, ppm ? Math.max(5, Math.round(1.2 * ppm)) : Math.max(5, Math.round(Math.max(W, H) / 12))), W, H);
      const fl = label(F0, W, H, false);
      let fb = 1; for (let i = 2; i <= fl.n; i++) if (fl.areas[i] > fl.areas[fb]) fb = i;
      const F = new Uint8Array(N); let fx0 = W, fy0 = H, fx1 = 0, fy1 = 0;
      for (let i = 0; i < N; i++) if (fl.lab[i] === fb) { F[i] = 1; const x = i % W, y = (i - x) / W; if (x < fx0) fx0 = x; if (x > fx1) fx1 = x; if (y < fy0) fy0 = y; if (y > fy1) fy1 = y; }
      // the same door closing as when reading the plan, so doors the owner did not draw still separate rooms
      const kDoor = ppm ? Math.round(1.05 * ppm) : Math.max(5, Math.round(Math.min(fx1 - fx0, fy1 - fy0) / 9));
      const Gs = closeM(G, W, H, kDoor), Hc = close1D(Hm, W, H, kDoor, true), Vc = close1D(Vm, W, H, kDoor, false);
      const G2 = closeM(G, W, H, ppm ? Math.max(3, Math.round(0.3 * ppm)) : 5);
      const free = new Uint8Array(N), seedM = new Uint8Array(N);
      for (let i = 0; i < N; i++) { free[i] = F[i] && !G2[i] ? 1 : 0; seedM[i] = F[i] && !(Gs[i] || Hc[i] || Vc[i] || G2[i]) ? 1 : 0; }
      const fArea = fl.areas[fb] || 1, minRoom = ppm ? 0.5 * ppm * ppm : fArea * 0.003, minSeed = ppm ? 0.4 * ppm * ppm : fArea * 0.0025;
      const sl = label(seedM, W, H, false), reg = new Int32Array(N), q = new Int32Array(N);
      let qh = 0, qt = 0, nr = 0;
      const map = new Int32Array(sl.n + 1);
      for (let i = 1; i <= sl.n; i++) if (sl.areas[i] >= minSeed) map[i] = ++nr;
      for (let i = 0; i < N; i++) if (map[sl.lab[i]]) { reg[i] = map[sl.lab[i]]; q[qt++] = i; }
      while (qh < qt) {
        const p = q[qh++], r = reg[p], x = p % W; let n2;
        if (x > 0) { n2 = p - 1; if (free[n2] && !reg[n2]) { reg[n2] = r; q[qt++] = n2; } }
        if (x < W - 1) { n2 = p + 1; if (free[n2] && !reg[n2]) { reg[n2] = r; q[qt++] = n2; } }
        if (p >= W) { n2 = p - W; if (free[n2] && !reg[n2]) { reg[n2] = r; q[qt++] = n2; } }
        if (p < N - W) { n2 = p + W; if (free[n2] && !reg[n2]) { reg[n2] = r; q[qt++] = n2; } }
      }
      const area = new Float64Array(nr + 1), box = []; for (let r = 0; r <= nr; r++) box.push([W, H, 0, 0]);
      for (let i = 0; i < N; i++) { const r = reg[i]; if (!r) continue; area[r]++; const x = i % W, y = (i - x) / W, b = box[r]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x + 1 > b[2]) b[2] = x + 1; if (y + 1 > b[3]) b[3] = y + 1; }
      const g = Math.max(2, Math.round(ppm ? 0.05 * ppm : Math.max(W, H) / 400));
      const out = [];
      for (let r = 1; r <= nr; r++) {
        if (area[r] < minRoom) continue;
        const d = decompose(reg, r, box[r], W, g, Math.max(2, Math.round((ppm ? 0.2 * ppm * ppm : minRoom * 0.4) / (g * g))));
        if (d.parts.length) out.push({ parts: d.parts, label: d.label, area: area[r] });
      }
      if (opt.debug) opt.debug.n = out.length;
      return out;
    }
    return { run, areas };
  })();
