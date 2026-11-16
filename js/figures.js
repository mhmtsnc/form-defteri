/* Form Defteri: özgün, parametrik hareket çizimleri (SVG + SMIL animasyon).
   Her egzersiz iki poz (p0, p1) ile tanımlanır; açılar derece, SVG koordinatı (0 = sağ, 90 = aşağı).
   Tüm çizimler bu uygulama için sıfırdan üretilir; dış görsel kullanılmaz. */
(function () {
  'use strict';
  const L = { T: 52, UA: 28, FA: 26, TH: 40, SH: 38, FT: 12, HEAD: 15, HR: 9, SW: 13, HW: 8 };
  const rad = (a) => (a * Math.PI) / 180;
  const V = (a, l) => [Math.cos(rad(a)) * l, Math.sin(rad(a)) * l];
  const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
  const sub = (p, v) => [p[0] - v[0], p[1] - v[1]];
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerpAng = (a, b, k) => {
    let d = ((b - a + 540) % 360) - 180;
    return a + d * k;
  };

  function ik(root, target, l1, l2, bend) {
    let dx = target[0] - root[0], dy = target[1] - root[1];
    let d = Math.hypot(dx, dy);
    const max = l1 + l2 - 0.01;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    if (d < 1) d = 1;
    const base = Math.atan2(dy, dx);
    const a = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const c1 = [root[0] + Math.cos(base - a) * l1, root[1] + Math.sin(base - a) * l1];
    const c2 = [root[0] + Math.cos(base + a) * l1, root[1] + Math.sin(base + a) * l1];
    let mid;
    if (bend === 'up') mid = c1[1] < c2[1] ? c1 : c2;
    else if (bend === 'down') mid = c1[1] > c2[1] ? c1 : c2;
    else if (bend === 'back') mid = c1[0] < c2[0] ? c1 : c2;
    else mid = c1[0] > c2[0] ? c1 : c2;
    const end = [root[0] + dx, root[1] + dy];
    return [mid, end];
  }

  // Pozdan eklem noktalarını hesapla.
  function solve(p, view) {
    const P = {};
    const front = view === 'front';
    P.hip = [0, 0];
    P.shoulder = add(P.hip, V(p.t, L.T));
    const off = front ? L.SW : 0;
    P.shR = add(P.shoulder, [off, 0]);
    P.shL = add(P.shoulder, [-off, 0]);
    P.hipR = add(P.hip, [front ? L.HW : 0, 0]);
    P.hipL = add(P.hip, [front ? -L.HW : 0, 0]);
    P.neck = add(P.shoulder, V(p.t, 5));
    P.head = add(P.shoulder, V(p.t + (p.hd || 0), L.HEAD));
    P.elbow = add(P.shR, V(p.ua, L.UA));
    P.hand = add(P.elbow, V(p.fa, L.FA));
    P.knee = add(P.hipR, V(p.th, L.TH));
    P.ankle = add(P.knee, V(p.sh, L.SH));
    P.toe = add(P.ankle, V(p.ft == null ? (front ? 20 : 0) : p.ft, L.FT));
    if (front) {
      P.elbow2 = add(P.shL, V(180 - p.ua, L.UA));
      P.hand2 = add(P.elbow2, V(180 - p.fa, L.FA));
      P.knee2 = add(P.hipL, V(180 - p.th, L.TH));
      P.ankle2 = add(P.knee2, V(180 - p.sh, L.SH));
      P.toe2 = add(P.ankle2, V(180 - (p.ft == null ? 20 : p.ft), L.FT));
    } else {
      if (p.ua2 != null) { P.elbow2 = add(P.shoulder, V(p.ua2, L.UA)); P.hand2 = add(P.elbow2, V(p.fa2, L.FA)); }
      if (p.th2 != null) {
        P.knee2 = add(P.hip, V(p.th2, L.TH)); P.ankle2 = add(P.knee2, V(p.sh2, L.SH));
        P.toe2 = add(P.ankle2, V(p.ft2 == null ? 0 : p.ft2, L.FT));
      }
    }
    // Sabitleme: belirtilen nokta verilen koordinata gelsin.
    const a = p.a || ['hip', 100, 100];
    const ref = P[a[0]];
    const shift = [a[1] - ref[0], a[2] - ref[1]];
    Object.keys(P).forEach((k) => { P[k] = add(P[k], shift); });
    // Ters kinematik hedefleri (mutlak koordinat)
    if (p.foot) {
      const [k, an] = ik(P.hipR, p.foot, L.TH, L.SH, p.kb || 'fwd');
      P.knee = k; P.ankle = an;
      P.toe = add(an, V(p.ft == null ? 0 : p.ft, L.FT));
    }
    if (p.foot2) {
      const [k, an] = ik(P.hipL, p.foot2, L.TH, L.SH, p.kb2 || 'fwd');
      P.knee2 = k; P.ankle2 = an;
      P.toe2 = add(an, V(p.ft2 == null ? 0 : p.ft2, L.FT));
    }
    if (p.handTo) {
      const t = p.handTo;
      const tgt = t[0] === 'abs' ? [t[1], t[2]] : add(P[t[0]], [t[1], t[2]]);
      const [e, h] = ik(P.shR, tgt, L.UA, L.FA, p.eb || 'down');
      P.elbow = e; P.hand = h;
    }
    return P;
  }

  const ease = (k) => 0.5 - Math.cos(Math.PI * k) / 2;

  function interpPose(p0, p1, k) {
    const o = {};
    const keys = new Set([...Object.keys(p0), ...Object.keys(p1)]);
    keys.forEach((key) => {
      const a = p0[key], b = p1[key] == null ? p0[key] : p1[key];
      if (a == null) { o[key] = b; return; }
      if (typeof a === 'number') o[key] = lerpAng(a, b, k);
      else if (Array.isArray(a)) {
        o[key] = a.map((v, i) => (typeof v === 'number' ? lerp(v, b[i], k) : v));
      } else o[key] = a;
    });
    return o;
  }

  const FR = 9; // her yön için kare sayısı
  function frames(fig) {
    const p1 = fig.p1 || fig.p0;
    const out = [];
    for (let i = 0; i < FR; i++) out.push(solve(interpPose(fig.p0, p1, ease(i / (FR - 1))), fig.view));
    return out.concat(out.slice(0, -1).reverse()); // gidiş + dönüş
  }

  const r1 = (n) => Math.round(n * 10) / 10;
  const DUR = 3.2;

  function anim(attr, vals) {
    const first = vals[0];
    if (vals.every((v) => v === first)) return '';
    return `<animate attributeName="${attr}" values="${vals.join(';')}" dur="${DUR}s" repeatCount="indefinite"/>`;
  }
  function seg(F, a, b, cls, animate) {
    if (!F[0][a] || !F[0][b]) return '';
    const g = (k, i) => r1(F[0][k][i]);
    let s = `<line class="${cls}" x1="${g(a, 0)}" y1="${g(a, 1)}" x2="${g(b, 0)}" y2="${g(b, 1)}">`;
    if (animate) {
      s += anim('x1', F.map((f) => r1(f[a][0]))) + anim('y1', F.map((f) => r1(f[a][1])));
      s += anim('x2', F.map((f) => r1(f[b][0]))) + anim('y2', F.map((f) => r1(f[b][1])));
    }
    return s + '</line>';
  }
  function dot(F, k, r, cls, animate, off) {
    if (!F[0][k]) return '';
    const o = off || [0, 0];
    let s = `<circle class="${cls}" r="${r}" cx="${r1(F[0][k][0] + o[0])}" cy="${r1(F[0][k][1] + o[1])}">`;
    if (animate) s += anim('cx', F.map((f) => r1(f[k][0] + o[0]))) + anim('cy', F.map((f) => r1(f[k][1] + o[1])));
    return s + '</circle>';
  }
  function rectAt(F, k, w, h, cls, animate, off) {
    const o = off || [0, 0];
    const X = (f) => r1(f[k][0] + o[0] - w / 2), Y = (f) => r1(f[k][1] + o[1] - h / 2);
    let s = `<rect class="${cls}" width="${w}" height="${h}" rx="3" x="${X(F[0])}" y="${Y(F[0])}">`;
    if (animate) s += anim('x', F.map(X)) + anim('y', F.map(Y));
    return s + '</rect>';
  }
  function fixedLine(F, from, k, cls, animate, off) {
    const o = off || [0, 0];
    let s = `<line class="${cls}" x1="${from[0]}" y1="${from[1]}" x2="${r1(F[0][k][0] + o[0])}" y2="${r1(F[0][k][1] + o[1])}">`;
    if (animate) s += anim('x2', F.map((f) => r1(f[k][0] + o[0]))) + anim('y2', F.map((f) => r1(f[k][1] + o[1])));
    return s + '</line>';
  }
  function angLine(F, k, ang, len, cls, animate, off) {
    const o = off || [0, 0];
    const v = V(ang, len / 2);
    const pts = (f) => [r1(f[k][0] + o[0] - v[0]), r1(f[k][1] + o[1] - v[1]), r1(f[k][0] + o[0] + v[0]), r1(f[k][1] + o[1] + v[1])];
    const p = pts(F[0]);
    let s = `<line class="${cls}" x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}">`;
    if (animate) {
      const all = F.map(pts);
      ['x1', 'y1', 'x2', 'y2'].forEach((at, i) => { s += anim(at, all.map((q) => q[i])); });
    }
    return s + '</line>';
  }

  function scene(items) {
    return (items || []).map((it) => {
      const [k, ...a] = it;
      if (k === 'bench') { // x, w, y
        const [x, w, y] = a;
        return `<rect class="eqf" x="${x}" y="${y}" width="${w}" height="7" rx="3"/><line class="eqs" x1="${x + 8}" y1="${y + 7}" x2="${x + 8}" y2="180"/><line class="eqs" x1="${x + w - 8}" y1="${y + 7}" x2="${x + w - 8}" y2="180"/>`;
      }
      if (k === 'line') return `<line class="eqs" x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}"/>`;
      if (k === 'thick') return `<line class="eqt" x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}"/>`;
      if (k === 'rect') return `<rect class="eqf" x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="3"/>`;
      if (k === 'pulley') return `<circle class="eqp" cx="${a[0]}" cy="${a[1]}" r="5"/>`;
      if (k === 'ring') return `<circle class="eqr" cx="${a[0]}" cy="${a[1]}" r="${a[2]}"/>`;
      if (k === 'bar') return `<line class="acc" x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[1]}"/>`;
      return '';
    }).join('');
  }

  function props(F, list, animate) {
    return (list || []).map((pr) => {
      const [k, at, ...a] = pr;
      if (!F[0][at]) return '';
      if (k === 'bb') return dot(F, at, a[0] || 14, 'plate', animate, a[1]) + dot(F, at, 3, 'hub', animate, a[1]);
      if (k === 'db') return dot(F, at, 6, 'dbp', animate, a[0]);
      if (k === 'pad') return rectAt(F, at, a[0] || 12, a[1] || 12, 'pad', animate, a[2]);
      if (k === 'cable') return fixedLine(F, a[0], at, 'cable', animate);
      if (k === 'lever') return fixedLine(F, a[0], at, 'lever', animate);
      if (k === 'handle') return angLine(F, at, a[0] == null ? 90 : a[0], a[1] || 14, 'handle', animate);
      if (k === 'plate') return angLine(F, at, a[0], a[1] || 40, 'lever', animate, a[2]);
      return '';
    }).join('');
  }

  function body(F, view, animate) {
    const front = view === 'front';
    let s = '';
    // Arka uzuvlar (soluk)
    const far = front ? 'limb' : 'limb far';
    if (F[0].knee2) s += seg(F, front ? 'hipL' : 'hip', 'knee2', far, animate) + seg(F, 'knee2', 'ankle2', far, animate) + seg(F, 'ankle2', 'toe2', far + ' foot', animate);
    if (F[0].elbow2) s += seg(F, front ? 'shL' : 'shoulder', 'elbow2', far, animate) + seg(F, 'elbow2', 'hand2', far, animate);
    if (front) s += seg(F, 'shL', 'shR', 'torso', animate) + seg(F, 'hipL', 'hipR', 'torso', animate);
    s += seg(F, 'hip', 'shoulder', 'torso', animate);
    s += dot(F, 'head', L.HR, 'head', animate);
    s += seg(F, 'hipR', 'knee', 'limb', animate) + seg(F, 'knee', 'ankle', 'limb', animate) + seg(F, 'ankle', 'toe', 'limb foot', animate);
    s += seg(F, 'shR', 'elbow', 'limb', animate) + seg(F, 'elbow', 'hand', 'limb', animate);
    return s;
  }

  const cache = {};
  function svg(ex, opts) {
    const o = opts || {};
    const animate = o.animate !== false;
    const key = ex.id + (animate ? ':a' : ':s');
    if (cache[key]) return cache[key];
    let out;
    if (!ex.fig) {
      out = `<svg class="fig" viewBox="0 0 200 200" role="img" aria-label="${ex.name}"><rect class="bg" width="200" height="200" rx="24"/>`
        + `<g transform="translate(100 100) rotate(-30)"><rect class="eqf" x="-46" y="-5" width="92" height="10" rx="5"/><rect class="acc-f" x="-44" y="-22" width="14" height="44" rx="4"/><rect class="acc-f" x="30" y="-22" width="14" height="44" rx="4"/></g></svg>`;
    } else {
      const f = ex.fig;
      const F = frames(f);
      const isBack = (p) => p[0] === 'cable' || p[0] === 'lever' || p[p.length - 1] === 'back';
      const back = (f.props || []).filter(isBack);
      const fore = (f.props || []).filter((p) => !isBack(p));
      out = `<svg class="fig" viewBox="0 0 200 200" role="img" aria-label="${ex.name}"><rect class="bg" width="200" height="200" rx="24"/>`
        + (f.noFloor ? '' : '<line class="floor" x1="12" y1="181" x2="188" y2="181"/>')
        + scene(f.scene) + props(F, back, animate) + body(F, f.view, animate) + props(F, fore, animate) + '</svg>';
    }
    cache[key] = out;
    return out;
  }

  window.Figures = { svg, solve };
})();
