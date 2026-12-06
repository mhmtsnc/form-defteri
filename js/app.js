/* Form Defteri: arayüz. Sade JS, kütüphane yok. */
(function () {
  'use strict';
  const St = window.Store;
  St.load();
  const S = () => St.S;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = St.fmt;
  const num = (v) => { if (v == null) return null; const s = String(v).trim().replace(',', '.'); if (s === '') return null; const n = Number(s); return isFinite(n) ? n : null; };
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const AY3 = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const GUN3 = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const longDate = (d) => { d = new Date(d); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${GUN[d.getDay()]}`; };
  const hm = (d) => { d = new Date(d); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const restTxt = (s) => (s >= 60 ? (s % 60 ? mmss(s) : s / 60 + ' dk') : s + ' sn');
  const repTxt = (t, type) => { const u = type === 'time' ? ' sn' : type === 'cardio' ? ' dk' : ''; return (t.min === t.max ? t.min : t.min + '–' + t.max) + u; };
  const planTxt = (t, type) => (type === 'cardio' ? repTxt(t, type) : `${t.sets} × ${repTxt(t, type)}`);

  // ---------- İkonlar (özgün, basit çizgiler) ----------
  const I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>',
    hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M8 14h3M8 17h6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16M6 15l4-4 3 3 5-6"/></svg>',
    food: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12h16a8 8 0 0 1-16 0zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10l6 6 6-6"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16l6-6 4 4 6-6M14 8h6v6"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M9 9h6M9 13h4"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
    apple: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 7c-2-2-7-1.5-7 4 0 4 3 9 5 9 1 0 1.3-.6 2-.6s1 .6 2 .6c2 0 5-5 5-9 0-5.5-5-6-7-4zM12 7c0-2 1-3.5 3-4"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h2l2 10h11l2-7H7"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M17 9v6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  };

  // ---------- Altyapı ----------
  const app = $('#app');
  const view = () => $('#view');
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function save() { if (!St.save()) toast('Kaydedilemedi: telefon depolaması dolu olabilir.'); }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }

  let sheetClose = null;
  function sheet(html, onMount) {
    closeSheet(true);
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    const sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog');
    sh.innerHTML = `<div class="grab"></div><div class="in">${html}</div>`;
    document.body.append(scrim, sh);
    requestAnimationFrame(() => { scrim.classList.add('on'); sh.classList.add('on'); });
    scrim.addEventListener('click', () => closeSheet());
    sheetClose = () => { scrim.classList.remove('on'); sh.classList.remove('on'); setTimeout(() => { scrim.remove(); sh.remove(); }, 260); };
    if (onMount) onMount(sh);
    return sh;
  }
  function closeSheet() { if (sheetClose) { sheetClose(); sheetClose = null; } }
  function confirmBox(title, text, ok, danger) {
    return new Promise((res) => {
      let done = false;
      const sh = sheet(`<h2>${esc(title)}</h2>${text ? `<p class="mu">${esc(text)}</p>` : ''}
        <div class="btns"><button class="btn ghost" data-r="0">Vazgeç</button><button class="btn ${danger ? 'danger' : 'pri'}" data-r="1">${esc(ok || 'Tamam')}</button></div>`);
      sh.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; done = true; closeSheet(); res(b.dataset.r === '1'); });
      const prev = sheetClose; sheetClose = () => { prev(); if (!done) res(false); };
    });
  }
  function top(title, sub, backHash, extra) {
    return `<header class="top">${backHash ? `<a class="iconbtn" href="${backHash}" aria-label="Geri">${I.back}</a>` : ''}
      <div class="t"><h1>${esc(title)}</h1>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${extra || ''}</header>`;
  }

  function progSeg(on) {
    return `<div class="seg segl" style="margin-bottom:14px"><a href="#/ilerleme" class="${on === 'ilerleme' ? 'on' : ''}">Grafikler</a><a href="#/gecmis" class="${on === 'gecmis' ? 'on' : ''}">Geçmiş</a></div>`;
  }
  // Alt sayfayı aşağı sürükleyerek kapatma
  document.addEventListener('touchstart', (e) => {
    const sh = e.target.closest('.sheet'); if (!sh || sh.scrollTop > 0) return;
    const y0 = e.touches[0].clientY; let dy = 0;
    const mv = (ev) => { dy = ev.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; } };
    const end = () => { sh.style.transition = ''; sh.removeEventListener('touchmove', mv); sh.removeEventListener('touchend', end); if (dy > 110) closeSheet(); else sh.style.transform = ''; };
    sh.addEventListener('touchmove', mv, { passive: true }); sh.addEventListener('touchend', end);
  }, { passive: true });

  // ---------- Ses, titreşim, ekran ----------
  let actx = null, scheduled = [];
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function beepAt(when, freq, len) {
    const c = audio(); if (!c) return null;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(0.5, when + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, when + len);
    o.connect(g).connect(c.destination); o.start(when); o.stop(when + len + 0.05);
    return o;
  }
  function cancelBeeps() { scheduled.forEach((o) => { try { o.stop(); } catch (e) { /* */ } }); scheduled = []; }
  function scheduleBeeps(sec) {
    cancelBeeps();
    if (!S().settings.sound) return;
    const c = audio(); if (!c) return;
    const t0 = c.currentTime + Math.max(0, sec);
    [0, 0.35, 0.7].forEach((d, i) => { const o = beepAt(t0 + d, i === 2 ? 1180 : 880, 0.22); if (o) scheduled.push(o); });
  }
  function buzz(p) { if (S().settings.vibrate && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* */ } } }
  let wakeLock = null;
  async function wake(on) {
    try {
      if (on && S().settings.wake && 'wakeLock' in navigator && document.visibilityState === 'visible') { if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } }
      else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S().active && curRoute === 'workout') { wake(true); restTick(); } });

  // ---------- Grafikler ----------
  function lineChart(series, o) {
    o = o || {};
    const W = 340, H = o.h || 190, L = 38, R = 10, T = 12, B = 26;
    const all = series.flatMap((s) => s.pts);
    if (!all.length) return '<div class="empty sm">Henüz veri yok.</div>';
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= 86400000; x1 += 86400000; }
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    const padY = Math.max((y1 - y0) * 0.15, o.minPad || 1); y0 -= padY; y1 += padY;
    const X = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R), Y = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
    let g = '';
    for (let i = 0; i <= 3; i++) { const v = y0 + ((y1 - y0) * i) / 3; g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(Math.round(v * 10) / 10)}</text>`; }
    const xl = o.xlab || ((x) => { const d = new Date(x); return d.getDate() + ' ' + AY3[d.getMonth()]; });
    const ticks = [x0, (x0 + x1) / 2, x1];
    ticks.forEach((t, i) => { g += `<text x="${X(t)}" y="${H - 6}" text-anchor="${['start', 'middle', 'end'][i]}">${xl(t)}</text>`; });
    series.forEach((s) => {
      if (!s.pts.length) return;
      const d = s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
      if (s.line !== false) g += `<path class="${s.cls || 'ln'}" d="${d}"/>`;
      if (s.dots) s.pts.forEach((p) => { g += `<circle class="${s.dotCls || 'pt'}" cx="${X(p[0])}" cy="${Y(p[1])}" r="${s.r || 4}"/>`; });
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}">${g}</svg>`;
  }
  function barChart(vals, labels, goal) {
    const W = 340, H = 170, L = 26, R = 6, T = 10, B = 24;
    const max = Math.max(goal || 0, ...vals, 1);
    const bw = (W - L - R) / vals.length;
    const Y = (v) => T + (1 - v / max) * (H - T - B);
    let g = '';
    for (let v = 0; v <= max; v += max > 6 ? 2 : 1) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
    vals.forEach((v, i) => {
      const x = L + i * bw + bw * 0.18, w = bw * 0.64;
      if (v > 0) g += `<rect class="cb ${goal && v >= goal ? 'hit' : ''}" x="${x}" y="${Y(v)}" width="${w}" height="${Y(0) - Y(v)}" rx="4"/>`;
      if (labels[i]) g += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${labels[i]}</text>`;
    });
    if (goal) g += `<line class="goal" x1="${L}" x2="${W - R}" y1="${Y(goal)}" y2="${Y(goal)}"/>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}">${g}</svg>`;
  }

  // ---------- Yönlendirme ----------
  let curRoute = '';
  const routes = {
    '': renderToday, bugun: renderToday, antrenman: renderWorkout, ozet: renderSummary,
    gecmis: renderHistory, ilerleme: renderProgress, beslenme: renderNutrition, menu: renderMenu,
    kutuphane: renderLibrary, program: renderProgram, besinler: renderFoods, hedefler: renderTargets,
    yedek: renderBackup, ayarlar: renderSettings, hakkinda: renderAbout,
  };
  function route() {
    closeSheet();
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    let name = parts[0] || '';
    if (name === 'antrenman' && !S().active) { location.replace('#/bugun'); return; }
    curRoute = name === 'antrenman' ? 'workout' : name;
    document.body.classList.toggle('workout', name === 'antrenman');
    wake(name === 'antrenman');
    const fn = routes[name] || renderToday;
    app.innerHTML = `<div id="view"></div>`;
    fn(parts.slice(1));
    const tabKey = Object.assign({ '': 'bugun', bugun: 'bugun', ozet: 'bugun', gecmis: 'ilerleme', ilerleme: 'ilerleme', beslenme: 'beslenme', besinler: 'beslenme', hedefler: 'beslenme' }, window.TABMAP || {})[name] || 'menu';
    $$('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.k === tabKey));
    if (name !== 'antrenman') { $('#wfoot').innerHTML = ''; }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  // ================= BUGÜN =================
  let pickIdx = null;
  function ring(pct, inner, size, cls) {
    size = size || 64;
    const sw = size >= 100 ? 10 : 7;
    const r = size / 2 - sw / 2 - 1, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct || 0));
    const off = c * (1 - p);
    return `<div class="ring ${cls || ''}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}"><circle class="rt" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${sw}"/>`
      + `<circle class="rv" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${sw}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" style="--c:${c.toFixed(1)};--o:${off.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><span>${inner || ''}</span></div>`;
  }
  function renderToday() {
    const s = S();
    const days = s.program.days;
    const today = St.dkey();
    const pk = s.settings.pick && s.settings.pick.d === today && days[s.settings.pick.i] ? s.settings.pick.i : null;
    if (pickIdx == null) pickIdx = pk;
    const nextI = Math.min(s.settings.nextIdx, days.length - 1);
    const idx = pickIdx != null && days[pickIdx] ? pickIdx : nextI;
    const day = days[idx];
    const dayCards = (cur, act) => `<div class="dcards" role="radiogroup" aria-label="Antrenman günü">${days.map((d, i) => `<button class="dcard ${i === cur ? 'on' : ''}" role="radio" aria-checked="${i === cur}" data-act="${act}" data-i="${i}"><b>${esc(d.id)}</b><span>${esc(d.name)}</span>${i === nextI ? '<small>Sıradaki</small>' : '<small>&nbsp;</small>'}</button>`).join('')}</div>`;
    const wc = St.weekCounts(1)[0].count;
    const last = St.sortedSessions()[0];
    const tg = St.target(today), tt = St.totals(today);
    let h = top('Bugün', longDate(new Date()));
    h += '<div class="stack">';
    if (s.active) {
      const dn = s.active.items.reduce((n, i) => n + St.doneSets(i).length, 0), all = s.active.items.reduce((n, i) => n + i.sets.length, 0);
      h += `<div class="card hero stack"><div class="label">Devam eden antrenman</div><h2 class="dname">${esc(s.active.name)}</h2>
        <p class="mu sm">${hm(s.active.start)} itibarıyla · ${dn}/${all} set</p>
        <a class="btn pri xl" href="#/antrenman">${I.play} Devam et</a>
        ${dn === 0 && s.active.dayIdx >= 0 ? `<div><div class="label" style="margin-bottom:8px">Yanlış gün mü? Başka güne geç</div>${dayCards(s.active.dayIdx, 'switch')}</div>` : ''}</div>`;
    } else if (day) {
      const est = Math.round(day.items.reduce((m, p) => { const e = St.ex(p.ex); return m + (e.type === 'cardio' ? p.max * 60 : p.sets * (45 + p.rest)); }, 0) / 60 / 5) * 5;
      h += `<div class="card hero"><div class="label" style="margin-bottom:10px">Bugün hangi antrenman?</div>${dayCards(idx, 'pick')}
        <div class="row" style="margin-top:14px"><div class="label grow">${idx === nextI ? 'Sıradaki antrenman' : 'Seçtiğin antrenman'}</div><span class="pill">~${est} dk</span></div>
        <h2 class="dname">${esc(day.name)}</h2><p class="mu sm">${esc(day.id)} günü · ${day.items.length} hareket${day.sub ? ' · ' + esc(day.sub) : ''}</p>
        <details class="more"><summary>Hareketleri göster</summary><div class="exlist">${day.items.map((p) => { const e = St.ex(p.ex); return `<div><b>${esc(e.name)}</b><span class="mu tnum">${planTxt(p, e.type)}</span></div>`; }).join('')}</div></details>
        <button class="btn pri xl" data-act="start" data-i="${idx}">${I.play} Antrenmanı başlat</button>
        <div class="center"><button class="lnk" data-act="free">${I.plus} Serbest antrenman</button></div></div>`;
    } else {
      h += `<div class="card"><p>Programında gün yok.</p><div class="sp"></div><a class="btn" href="#/program">Programı düzenle</a></div>`;
    }
    const left = Math.max(0, tg.kcal - tt.kcal);
    h += `<div class="tiles"><a class="tile" href="#/ilerleme">${ring(wc / 4, `<b class="tnum">${wc}</b><small>/4</small>`, 64, 'ok')}<div><b>Bu hafta</b><small>${last ? 'Son: ' + new Date(last.start).getDate() + ' ' + AY3[new Date(last.start).getMonth()] : 'Henüz yok'}</small></div></a>
      <a class="tile" href="#/beslenme">${ring(tt.kcal / tg.kcal, `<b class="tnum" style="font-size:13px">${Math.round((tt.kcal / tg.kcal) * 100) || 0}%</b>`, 64)}<div><b class="tnum">${fmt(left)}</b><small>kcal kaldı</small></div></a></div>`;
    if (s.sessions.length < 8 && !s.settings.tipDone) {
      h += `<div class="card tip"><div class="row"><span class="acc">${I.info.replace('<svg', '<svg width="22" height="22"')}</span><h3 class="grow">Dönüş dönemi</h3><button class="x" data-act="tipx" aria-label="Kapat">${I.x}</button></div>
        <p class="mu sm" style="margin-top:6px">İlk 2 hafta eski kilolarının yaklaşık yüzde 80'iyle çalış, setleri tükenmeden 2 ile 3 tekrar önce bitir.</p></div>`;
    }
    if (window.Plus) h += window.Plus.todayCards();
    const lb = s.settings.lastBackup;
    if (s.sessions.length && (!lb || St.daysBetween(St.dkey(lb), today) >= 14)) {
      h += `<a class="card tap row" href="#/yedek"><span class="acc">${I.save.replace('<svg', '<svg width="22" height="22"')}</span><div class="grow"><b>Yedek alma zamanı</b><p class="mu sm">${lb ? 'Son yedek ' + longDate(lb) : 'Henüz yedek almadın'}</p></div>${I.chev}</a>`;
    }
    h += '</div>';
    view().innerHTML = h;
    view().onclick = (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'pick') { pickIdx = Number(b.dataset.i); s.settings.pick = { i: pickIdx, d: today }; save(); buzz(10); renderToday(); }
      if (b.dataset.act === 'switch') { const i = Number(b.dataset.i); if (i !== s.active.dayIdx) { St.startWorkout(i); openIdx = null; toast(`${days[i].name} başlatıldı`); renderToday(); } }
      if (b.dataset.act === 'tipx') { s.settings.tipDone = true; save(); b.closest('.card').remove(); }
      if (b.dataset.act === 'start') { audio(); buzz(20); St.startWorkout(Number(b.dataset.i)); pickIdx = null; s.settings.pick = null; save(); openIdx = null; go('#/antrenman'); }
      if (b.dataset.act === 'free') { audio(); St.startWorkout(-1); pickIdx = null; openIdx = null; go('#/antrenman'); }
    };
  }
  function macroRings(tt, tg) {
    const one = (k, lbl, v, t) => `<div class="mr ${k} ${v > t * 1.05 ? 'over' : ''}">${ring(v / t, `<b class="tnum">${fmt(Math.round(v))}</b>`, 66)}<small>${lbl}</small><small class="dim tnum">/ ${t} g</small></div>`;
    return `<div class="mrs">${one('p', 'Protein', tt.p, tg.p)}${one('c', 'Karbonhidrat', tt.c, tg.c)}${one('f', 'Yağ', tt.f, tg.f)}</div>`;
  }
  function macroBars(tt, tg) { return macroRings(tt, tg); }

  // ================= ANTRENMAN MODU =================
  let restTimer = null, dingUntil = 0, dingTimer = null, openIdx = null;
  const isDone = (it) => { const d = St.doneSets(it).length; return d > 0 && d === it.sets.length; };
  const firstOpen = (a) => { const i = a.items.findIndex((it) => !isDone(it)); return i < 0 ? 0 : i; };
  function renderWorkout() {
    const a = S().active;
    if (openIdx == null || openIdx >= a.items.length) openIdx = firstOpen(a);
    let h = `<div class="wtop"><div class="row"><div class="grow"><h2>${esc(a.name)}</h2><div class="clock tnum" id="clock"></div></div>
      <button class="btn sm pri" data-act="finish">Bitir</button></div><div class="wprog"><i id="wprog"></i></div></div>`;
    h += a.items.map((it, i) => `<div class="excard ${i === openIdx ? 'open' : ''} ${isDone(it) ? 'done' : ''}" id="ex${i}">${i === openIdx ? exCard(it, i) : exRow(it, i)}</div>`).join('');
    if (!a.items.length) h += `<div class="card empty">Serbest antrenman. Aşağıdan hareket ekleyerek başla.</div>`;
    h += `<div class="stack" style="margin-top:6px"><button class="btn" data-act="addex">${I.plus} Hareket ekle</button><button class="btn ghost" data-act="finish">${I.check} Antrenmanı bitir</button><button class="btn quiet" data-act="cancel">Antrenmanı iptal et</button></div><div style="height:130px"></div>`;
    view().innerHTML = h;
    bindWorkout();
    restTick();
    clockTick();
  }
  function exRow(it, i) {
    const e = St.ex(it.ex), done = St.doneSets(it).length;
    return `<button class="exrow" data-act="open"><div class="thumb sm">${Figures.svg(e, { animate: false })}</div><div class="grow"><b>${esc(e.name)}</b><small class="tnum">${planTxt(it.tgt, e.type)}</small></div>
      <span class="cnt ${isDone(it) ? 'ok' : ''} tnum">${isDone(it) ? I.check : done + '/' + it.sets.length}</span></button>`;
  }
  function exCard(it, i) {
    const e = St.ex(it.ex), t = it.tgt;
    const done = St.doneSets(it).length;
    const nokg = e.type === 'time' || e.type === 'cardio';
    const repLbl = e.type === 'time' ? 'Saniye' : e.type === 'cardio' ? 'Dakika' : 'Tekrar';
    const kgLbl = e.type === 'bodyweight' ? '+kg' : 'kg';
    let h = `<div class="exhead"><button class="thumb" data-act="info" data-ex="${esc(it.ex)}" aria-label="Nasıl yapılır">${Figures.svg(e)}</button>
      <div class="grow"><h3>${esc(e.name)}</h3><p class="mu sm tnum">${planTxt(t, e.type)}${t.rest ? ' · ' + restTxt(t.rest) + ' dinlenme' : ''}</p></div>
      <span class="cnt ${isDone(it) ? 'ok' : ''} tnum">${done}/${it.sets.length}</span><button class="x" data-act="exmenu" aria-label="Hareket seçenekleri">${I.dots}</button></div>`;
    if (it.sug) h += `<div class="sug ${it.sug.up ? 'up' : ''}">${it.sug.up ? I.trend : I.info}<span>${esc(it.sug.text)}</span></div>`;
    if (t.note) h += `<div class="note">${esc(t.note)}</div>`;
    h += `<div class="sets"><div class="srow hd ${nokg ? 'nokg' : ''}"><span>Set</span><span>Önceki</span>${nokg ? '' : `<span>${kgLbl}</span>`}<span>${repLbl}</span><span></span></div>`;
    it.sets.forEach((st, j) => {
      const pv = it.prev[j];
      const pvTxt = pv ? (nokg ? fmt(pv.reps) + (e.type === 'time' ? ' sn' : ' dk') : (pv.kg ? fmt(pv.kg) + ' × ' : (e.type === 'bodyweight' ? 'VA × ' : '')) + fmt(pv.reps)) : '–';
      const phReps = pv ? pv.reps : t.max;
      h += `<div class="srow ${nokg ? 'nokg' : ''} ${st.done ? 'ok' : ''}" data-s="${j}"><span class="sn">${j + 1}</span><span class="pv tnum">${pvTxt}</span>
        ${nokg ? '' : `<input class="si tnum" inputmode="decimal" enterkeyhint="next" data-f="kg" value="${st.kg != null ? fmt(st.kg) : ''}" placeholder="${pv && pv.kg ? fmt(pv.kg) : '0'}" aria-label="Set ${j + 1} kilo">`}
        <input class="si tnum" inputmode="numeric" enterkeyhint="done" data-f="reps" value="${st.reps != null ? st.reps : ''}" placeholder="${phReps}" aria-label="Set ${j + 1} ${repLbl}">
        <button class="ck" data-act="done" aria-label="Set ${j + 1} tamam">${I.check}</button></div>`;
    });
    h += `</div><div class="setbtns"><button class="lnk" data-act="addset">${I.plus} Set ekle</button>${it.sets.length > 1 ? `<button class="lnk" data-act="delset">Son seti sil</button>` : ''}</div>`;
    return h;
  }
  function setOpen(i, scroll) {
    const a = S().active;
    const prev = openIdx;
    openIdx = i;
    if (prev != null && prev !== i && $('#ex' + prev)) { const c = $('#ex' + prev); c.classList.remove('open'); c.classList.toggle('done', isDone(a.items[prev])); c.innerHTML = exRow(a.items[prev], prev); }
    const c = $('#ex' + i); if (!c) return;
    c.classList.add('open'); c.innerHTML = exCard(a.items[i], i);
    if (scroll) { const y = c.getBoundingClientRect().top + window.scrollY - 96; window.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  function nextSetLabel(a) {
    for (let i = 0; i < a.items.length; i++) {
      const j = a.items[i].sets.findIndex((s) => !s.done);
      if (j >= 0 && (i >= openIdx || i === openIdx)) return `${St.ex(a.items[i].ex).name} · Set ${j + 1}`;
    }
    const i2 = a.items.findIndex((it) => it.sets.some((s) => !s.done));
    return i2 >= 0 ? `${St.ex(a.items[i2].ex).name}` : 'Son set bitti';
  }
  function bindWorkout() {
    const v = view();
    v.oninput = (e) => {
      const inp = e.target.closest('.si'); if (!inp) return;
      const card = inp.closest('.excard'); const i = Number(card.id.slice(2)); const j = Number(inp.closest('.srow').dataset.s);
      const st = S().active.items[i].sets[j];
      const n = num(inp.value);
      st[inp.dataset.f] = inp.dataset.f === 'reps' && n != null ? Math.round(n) : n;
      save();
    };
    v.onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      const a = S().active;
      const card = b.closest('.excard'); const i = card ? Number(card.id.slice(2)) : -1;
      const it = i >= 0 ? a.items[i] : null;
      if (act === 'open') { setOpen(i, true); return; }
      if (act === 'addex') { exPickerSheet((exId) => { a.items.push(St.buildItem(St.defaultPlanItem(exId))); save(); openIdx = a.items.length - 1; renderWorkout(); setOpen(openIdx, true); }); return; }
      if (act === 'exmenu') { exMenu(i); return; }
      if (act === 'done') {
        audio();
        const row = b.closest('.srow'); const j = Number(row.dataset.s); const st = it.sets[j];
        const e2 = St.ex(it.ex);
        if (!st.done) {
          const kgI = $('[data-f="kg"]', row), rI = $('[data-f="reps"]', row);
          if (kgI && num(kgI.value) == null) st.kg = num(kgI.placeholder) || 0;
          if (num(rI.value) == null) st.reps = Math.round(num(rI.placeholder) || 0);
          if (e2.type === 'weight' && !st.kg) { toast('Önce kiloyu gir.'); st.kg = null; return; }
          st.done = true;
          const nx = it.sets[j + 1];
          if (nx && !nx.done && nx.kg == null) nx.kg = st.kg;
          buzz(30);
          save();
          card.innerHTML = exCard(it, i);
          if (it.tgt.rest > 0) startRest(it.tgt.rest);
          if (isDone(it)) {
            card.classList.add('done');
            const nxt = a.items.findIndex((x, k) => k > i && !isDone(x));
            const target = nxt >= 0 ? nxt : a.items.findIndex((x) => !isDone(x));
            if (target >= 0) setTimeout(() => { if (S().active === a && openIdx === i) setOpen(target, true); if (a.rest) restTick(true); }, 420);
          }
        } else { st.done = false; save(); card.classList.remove('done'); card.innerHTML = exCard(it, i); }
        clockTick();
        return;
      }
      if (act === 'addset') { const l = it.sets[it.sets.length - 1]; it.sets.push({ kg: l ? l.kg : null, reps: null, done: false }); save(); card.classList.remove('done'); card.innerHTML = exCard(it, i); clockTick(); return; }
      if (act === 'delset') { if (it.sets.length > 1) { it.sets.pop(); save(); card.innerHTML = exCard(it, i); clockTick(); } return; }
      if (act === 'info') { exInfoSheet(b.dataset.ex); return; }
      if (act === 'cancel') {
        if (await confirmBox('Antrenman iptal edilsin mi?', 'Bu antrenmanda girdiğin setler silinir.', 'İptal et', true)) {
          S().active = null; stopRest(); save(); go('#/bugun');
        }
        return;
      }
      if (act === 'finish') {
        const done = a.items.reduce((n, x) => n + St.doneSets(x).length, 0);
        const all = a.items.reduce((n, x) => n + x.sets.length, 0);
        if (!done) { if (await confirmBox('Hiç set tamamlanmadı', 'Kaydedilecek bir şey yok. Antrenman kapatılsın mı?', 'Kapat', true)) { S().active = null; stopRest(); save(); go('#/bugun'); } return; }
        const msg = done < all ? `${all - done} set tamamlanmadı, bunlar kaydedilmeyecek.` : 'Tüm setler tamam.';
        if (await confirmBox('Antrenmanı bitir', msg, 'Kaydet ve bitir')) {
          stopRest();
          const sess = St.finishWorkout();
          go(sess ? '#/ozet/' + sess.id : '#/bugun');
        }
      }
    };
  }
  function exMenu(i) {
    const a = S().active; const it = a.items[i]; const e = St.ex(it.ex);
    const hasDone = St.doneSets(it).length > 0;
    const sh = sheet(`<h2>${esc(e.name)}</h2>
      <div class="list">
        <button class="li" data-m="swap"><span class="ic">${I.edit}</span><div class="grow"><b>Hareketi değiştir</b><p class="mu sm">Alet doluysa ya da başka bir hareket yapmak istersen</p></div></button>
        <button class="li" data-m="up" ${i === 0 ? 'disabled' : ''}><span class="ic">${I.up}</span><div class="grow"><b>Yukarı taşı</b></div></button>
        <button class="li" data-m="down" ${i === a.items.length - 1 ? 'disabled' : ''}><span class="ic">${I.down}</span><div class="grow"><b>Aşağı taşı</b></div></button>
        <button class="li" data-m="del"><span class="ic">${I.x}</span><div class="grow"><b>Bu antrenmandan çıkar</b></div></button>
      </div>
      ${it.tgt.rest || e.type !== 'cardio' ? `<div><div class="label" style="margin-bottom:8px">Dinlenme süresi</div><div class="chips">${[0, 45, 60, 75, 90, 120, 150, 180].map((r) => `<button class="chip ${it.tgt.rest === r ? 'on' : ''}" data-rest="${r}">${r ? restTxt(r) : 'Yok'}</button>`).join('')}</div></div>` : ''}`);
    sh.onclick = async (ev) => {
      const r = ev.target.closest('[data-rest]');
      if (r) { it.tgt.rest = Number(r.dataset.rest); save(); closeSheet(); toast('Dinlenme: ' + (it.tgt.rest ? restTxt(it.tgt.rest) : 'yok')); setOpen(i); return; }
      const b = ev.target.closest('[data-m]'); if (!b || b.disabled) return;
      const m = b.dataset.m;
      if (m === 'up' || m === 'down') { const j = m === 'up' ? i - 1 : i + 1; [a.items[i], a.items[j]] = [a.items[j], a.items[i]]; save(); closeSheet(); openIdx = j; renderWorkout(); return; }
      if (m === 'del') {
        closeSheet();
        if (hasDone && !await confirmBox('Hareket çıkarılsın mı?', 'Bu harekette tamamladığın setler de silinir.', 'Çıkar', true)) return;
        a.items.splice(i, 1); save(); openIdx = null; renderWorkout(); return;
      }
      if (m === 'swap') {
        closeSheet();
        exPickerSheet(async (exId) => {
          if (hasDone && !await confirmBox('Hareket değiştirilsin mi?', 'Bu harekette tamamladığın setler silinir.', 'Değiştir', true)) return;
          const t = it.tgt; const ne = St.ex(exId);
          const plan = ne.type === e.type ? { ex: exId, sets: it.sets.length, min: t.min, max: t.max, rest: t.rest, note: '' } : St.defaultPlanItem(exId);
          a.items[i] = St.buildItem(plan); save(); openIdx = i; renderWorkout(); setOpen(i, true);
          const day = a.dayIdx >= 0 ? S().program.days[a.dayIdx] : null;
          const pi = day ? day.items.findIndex((x) => x.ex === it.ex) : -1;
          if (pi >= 0 && await confirmBox('Programda da değiştirilsin mi?', `${day.name} gününde ${e.name} yerine bundan sonra ${ne.name} gelsin mi?`, 'Programa kaydet')) {
            Object.assign(day.items[pi], { ex: exId }); if (ne.type !== e.type) Object.assign(day.items[pi], plan); save(); toast('Program güncellendi');
          }
        });
      }
    };
  }
  function clockTick() {
    const c = $('#clock'); const a = S().active;
    if (!c || !a) return;
    const s = (Date.now() - new Date(a.start)) / 1000;
    const done = a.items.reduce((n, x) => n + St.doneSets(x).length, 0), all = a.items.reduce((n, x) => n + x.sets.length, 0);
    const hh = Math.floor(s / 3600);
    c.textContent = `${hh ? hh + ':' : ''}${String(Math.floor((s % 3600) / 60)).padStart(hh ? 2 : 1, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')} · ${done}/${all} set`;
    const p = $('#wprog'); if (p) p.style.width = (all ? (done / all) * 100 : 0) + '%';
  }
  setInterval(() => { if (curRoute === 'workout') clockTick(); }, 1000);

  function startRest(sec) {
    const a = S().active;
    a.rest = { end: Date.now() + sec * 1000, total: sec };
    save();
    scheduleBeeps(sec);
    dingUntil = 0;
    restTick(true);
  }
  function stopRest() { const a = S().active; if (a) a.rest = null; cancelBeeps(); clearInterval(restTimer); restTimer = null; const f = $('#wfoot'); if (f) f.innerHTML = ''; }
  const RC = 2 * Math.PI * 21;
  function restTick(rebuild) {
    const f = $('#wfoot'); const a = S().active;
    if (!f || !a || curRoute !== 'workout') return;
    const r = a.rest;
    if (!r) { clearInterval(restTimer); restTimer = null; if (Date.now() > dingUntil) f.innerHTML = ''; return; }
    const left = (r.end - Date.now()) / 1000;
    if (left <= 0) {
      a.rest = null; save();
      clearInterval(restTimer); restTimer = null;
      buzz([300, 150, 300, 150, 300]);
      dingUntil = Date.now() + 4000;
      f.innerHTML = `<div class="in"><div class="rest ding"><span class="rdot">${I.check}</span><div class="grow"><div class="tm">Hazır</div><div class="xs">${esc(nextSetLabel(a))}</div></div><button class="rb" data-r="close">Tamam</button></div></div>`;
      clearTimeout(dingTimer); dingTimer = setTimeout(() => { const ff = $('#wfoot'); if (ff && S().active && !S().active.rest) ff.innerHTML = ''; }, 4000);
      return;
    }
    if (rebuild || !f.querySelector('.rest:not(.ding)')) {
      clearTimeout(dingTimer);
      f.innerHTML = `<div class="in"><div class="rest"><svg class="rring" viewBox="0 0 50 50"><circle class="rt" cx="25" cy="25" r="21"/><circle class="rv" id="rbar" cx="25" cy="25" r="21" stroke-dasharray="${RC.toFixed(1)}" transform="rotate(-90 25 25)"/></svg>
        <div class="grow"><div class="tm tnum" id="rt"></div><div class="xs mu" id="rnext">Sıradaki: ${esc(nextSetLabel(a))}</div></div>
        <button class="rb" data-r="-15" aria-label="15 saniye azalt">−15</button><button class="rb" data-r="15" aria-label="15 saniye ekle">+15</button><button class="rb pri" data-r="skip">Atla</button></div></div>`;
    }
    if (!restTimer) restTimer = setInterval(restTick, 250);
    const rt = $('#rt'); if (rt) rt.textContent = mmss(left);
    const rb = $('#rbar'); if (rb) rb.style.strokeDashoffset = (RC * (1 - Math.max(0, left / r.total))).toFixed(1);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#wfoot [data-r]'); if (!b) return;
    const a = S().active; const v = b.dataset.r;
    if (v === 'close') { dingUntil = 0; $('#wfoot').innerHTML = ''; return; }
    if (!a || !a.rest) return;
    if (v === 'skip') { stopRest(); save(); return; }
    a.rest.end += Number(v) * 1000; a.rest.total = Math.max(1, a.rest.total + Number(v)); save();
    scheduleBeeps((a.rest.end - Date.now()) / 1000);
    restTick();
  });

  // ---------- Hareket bilgi kartı ----------
  function exInfoHtml(e, big) {
    return `<div class="${big ? 'figbig' : 'figbig'}">${Figures.svg(e)}</div>
      <div><div class="label">Hedef kaslar</div><div class="row wrap" style="margin-top:8px">${e.primary.map((m) => `<span class="pill ac">${esc(m)}</span>`).join('')}${(e.secondary || []).map((m) => `<span class="pill">${esc(m)}</span>`).join('')}</div></div>
      ${e.steps && e.steps.length ? `<div><div class="label" style="margin-bottom:8px">Yapılışı</div><ol class="steps">${e.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
      ${e.tip ? `<div class="sug"><span class="acc">${I.info}</span><span>${esc(e.tip)}</span></div>` : ''}`;
  }
  function exInfoSheet(id) {
    const e = St.ex(id);
    sheet(`<h2>${esc(e.name)}</h2>${exInfoHtml(e)}<button class="btn" data-close>Kapat</button>`, (sh) => {
      sh.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) closeSheet(); });
    });
  }

  // ================= ÖZET =================
  function renderSummary(args) {
    const s = S().sessions.find((x) => x.id === args[0]);
    if (!s) { go('#/bugun'); return; }
    const st = St.sessionStats(s);
    let h = top('Antrenman kaydedildi', longDate(s.start));
    h += `<div class="stack"><div class="card hero"><h2>${esc(s.day)} · ${esc(s.name)}</h2><div class="sp"></div>
      <div class="stat3"><div><b class="tnum">${st.mins} dk</b><small>Süre</small></div><div><b class="tnum">${st.sets}</b><small>Set</small></div><div><b class="tnum">${fmt(st.vol)}</b><small>Hacim (kg)</small></div></div></div>`;
    if (s.prs && s.prs.length) h += `<div class="card"><div class="label">Yeni rekorlar</div><div class="list">${s.prs.map((p) => `<div class="li"><span class="ic">${I.trend}</span><div class="grow"><b>${esc(St.ex(p.ex).name)}</b><p class="mu sm tnum">${fmt(p.kg)} kg × ${p.reps}</p></div></div>`).join('')}</div></div>`;
    const ups = s.items.map((it) => ({ it, sug: St.suggestion(it.ex, it.tgt) })).filter((x) => x.sug && x.sug.up);
    h += `<div class="card"><div class="label">Bir sonraki sefer</div>${ups.length ? `<div class="list">${ups.map((x) => `<div class="li"><span class="ic">${I.up}</span><div class="grow"><b>${esc(St.ex(x.it.ex).name)}</b><p class="mu sm">${esc(x.sug.text)}</p></div></div>`).join('')}</div>` : '<p class="mu sm" style="margin-top:8px">Bu sefer kilo artışı yok. Tüm setlerde hedef tekrarın üst sınırına ulaştığın hareketlerde artış önereceğim.</p>'}</div>`;
    h += `<a class="btn pri xl" href="#/bugun">Tamam</a></div>`;
    view().innerHTML = h;
  }

  // ================= GEÇMİŞ =================
  function renderHistory(args) {
    if (args[0]) return renderSession(args[0]);
    const ss = St.sortedSessions();
    let h = top('İlerleme') + progSeg('gecmis');
    if (!ss.length) { view().innerHTML = h + '<div class="card empty">Henüz kayıtlı antrenman yok. İlk antrenmanını bitirdiğinde burada görünecek.</div>'; return; }
    let month = '';
    h += '<div class="stack">';
    let open = false;
    ss.forEach((s) => {
      const d = new Date(s.start); const m = AYLAR[d.getMonth()] + ' ' + d.getFullYear();
      if (m !== month) { if (open) h += '</div></div>'; h += `<div><div class="label" style="margin:6px 0 8px">${m}</div><div class="card list" style="padding:0 16px">`; month = m; open = true; }
      const st = St.sessionStats(s);
      h += `<a class="li" href="#/gecmis/${s.id}"><div class="date"><b>${d.getDate()}</b><small>${GUN3[d.getDay()]}</small></div><div class="grow"><b>${esc(s.day)} · ${esc(s.name)}</b><p class="mu sm tnum">${st.mins} dk · ${st.sets} set · ${fmt(st.vol)} kg</p></div><span class="chev">${I.chev}</span></a>`;
    });
    if (open) h += '</div></div>';
    h += '</div>';
    view().innerHTML = h;
  }
  let sessDraft = null;
  function renderSession(id, edit) {
    const s0 = S().sessions.find((x) => x.id === id);
    if (!s0) { go('#/gecmis'); return; }
    if (!edit) sessDraft = null;
    else if (!sessDraft || sessDraft.id !== id) sessDraft = { id, items: JSON.parse(JSON.stringify(s0.items)) };
    const s = edit ? Object.assign({}, s0, { items: sessDraft.items.filter(Boolean) }) : s0;
    if (edit) sessDraft.items = s.items;
    const st = St.sessionStats(s);
    let h = top(`${s.day} · ${s.name}`, longDate(s.start) + ', ' + hm(s.start), '#/gecmis', edit ? '' : `<button class="btn sm ghost" data-act="edit">Düzenle</button>`);
    h += `<div class="stack">${edit ? '<p class="mu sm">Kilo ve tekrarları düzelt, set ya da hareket sil. Bitince Kaydet\'e bas.</p>' : `<div class="stat3"><div><b class="tnum">${st.mins} dk</b><small>Süre</small></div><div><b class="tnum">${st.sets}</b><small>Set</small></div><div><b class="tnum">${fmt(st.vol)}</b><small>Hacim (kg)</small></div></div>`}`;
    s.items.forEach((it, i) => {
      const e = St.ex(it.ex); const nokg = e.type === 'time' || e.type === 'cardio';
      h += `<div class="card" data-i="${i}"><div class="row"><div class="thumb" style="width:52px;height:52px">${Figures.svg(e, { animate: false })}</div><div class="grow"><h3>${esc(e.name)}</h3><p class="mu sm">Hedef ${planTxt(it.tgt, e.type)}</p></div>${edit ? `<button class="x" data-act="delex" aria-label="Hareketi sil">${I.x}</button>` : ''}</div>`;
      if (edit) {
        h += `<div class="sets">${it.sets.map((x, j) => `<div class="srow ${nokg ? 'nokg' : ''}" data-s="${j}"><span class="sn">${j + 1}</span><span></span>${nokg ? '' : `<input class="si tnum" inputmode="decimal" data-f="kg" value="${x.kg != null ? fmt(x.kg) : ''}" aria-label="kilo">`}<input class="si tnum" inputmode="numeric" data-f="reps" value="${x.reps != null ? x.reps : ''}" aria-label="tekrar"><button class="ck" data-act="delset" aria-label="Seti sil">${I.x}</button></div>`).join('')}</div>
          <div class="setbtns"><button class="lnk" data-act="addset">${I.plus} Set ekle</button></div>`;
      } else {
        h += `<div class="stack" style="gap:4px;margin-top:10px">${it.sets.map((x, j) => `<div class="kv tnum"><span class="mu">Set ${j + 1}</span><b>${setTxt(x, e)}</b></div>`).join('')}</div>`;
      }
      h += '</div>';
    });
    if (edit) h += `<div class="btns"><button class="btn ghost" data-act="cancel">Vazgeç</button><button class="btn pri" data-act="save">Kaydet</button></div>`;
    else h += `<button class="btn pri" data-act="repeat">${I.play} Bu antrenmanı tekrarla</button><button class="btn danger" data-act="del">${I.x} Bu antrenmanı sil</button>`;
    h += '</div>';
    view().innerHTML = h;
    const draft = edit ? sessDraft.items : null;
    if (edit) {
      view().oninput = (e) => {
        const inp = e.target.closest('.si'); if (!inp) return;
        const i = Number(inp.closest('[data-i]').dataset.i), j = Number(inp.closest('.srow').dataset.s);
        const n = num(inp.value); draft[i].sets[j][inp.dataset.f] = inp.dataset.f === 'reps' && n != null ? Math.round(n) : n;
      };
    }
    view().onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      const card = b.closest('[data-i]'); const i = card ? Number(card.dataset.i) : -1;
      if (act === 'edit') { renderSession(id, true); return; }
      if (act === 'cancel') { renderSession(id); return; }
      if (edit && act === 'delset') { const j = Number(b.closest('.srow').dataset.s); draft[i].sets.splice(j, 1); b.closest('.srow').remove(); if (!draft[i].sets.length) { draft[i] = null; card.remove(); } return; }
      if (edit && act === 'addset') { const l = draft[i].sets[draft[i].sets.length - 1] || { kg: null, reps: null }; draft[i].sets.push({ kg: l.kg, reps: l.reps, done: true }); renderSession(id, true); return; }
      if (edit && act === 'delex') { draft[i] = null; card.remove(); return; }
      if (edit && act === 'save') {
        s0.items = draft.filter((x) => x && x.sets.length).map((x) => Object.assign(x, { sets: x.sets.filter((y) => y.reps != null) })).filter((x) => x.sets.length);
        save(); toast('Antrenman güncellendi'); renderSession(id); return;
      }
      if (act === 'repeat') {
        if (S().active) { toast('Önce devam eden antrenmanı bitir.'); return; }
        const items = s.items.map((x) => ({ ex: x.ex, sets: x.sets.length, min: x.tgt.min, max: x.tgt.max, rest: x.tgt.rest, note: x.tgt.note || '' }));
        const di = S().program.days.findIndex((d) => d.id === s.day);
        audio(); St.startWorkout(-1, { items, name: s.name }); if (di >= 0) { S().active.dayIdx = di; S().active.day = s.day; save(); }
        openIdx = null; go('#/antrenman'); return;
      }
      if (act === 'del' && await confirmBox('Antrenman silinsin mi?', 'Bu işlem geri alınamaz.', 'Sil', true)) {
        S().sessions = S().sessions.filter((x) => x.id !== id); save(); toast('Silindi'); go('#/gecmis');
      }
    };
  }
  function setTxt(x, e) {
    if (e.type === 'time') return fmt(x.reps) + ' sn';
    if (e.type === 'cardio') return fmt(x.reps) + ' dk';
    if (e.type === 'bodyweight') return (x.kg ? '+' + fmt(x.kg) + ' kg × ' : '') + x.reps + ' tekrar';
    return `${fmt(x.kg)} kg × ${x.reps}`;
  }

  // ================= İLERLEME =================
  let progEx = null;
  function renderProgress() {
    const s = S();
    let h = top('İlerleme') + progSeg('ilerleme');
    if (window.Plus) h += window.Plus.progressCards();
    const wk = St.weekCounts(12);
    h += `<div class="stack"><div class="card"><div class="row"><div class="label grow">Haftalık antrenman</div><span class="mu sm">hedef 4</span></div>
      ${barChart(wk.map((w) => w.count), wk.map((w, i) => (i % 2 === 1 || i === 11 ? St.parseKey(w.start).getDate() + ' ' + AY3[St.parseKey(w.start).getMonth()] : '')), 4)}</div>`;
    const withData = St.allEx().filter((e) => e.type !== 'cardio' && s.sessions.some((x) => x.items.some((i) => i.ex === e.id)));
    if (!progEx || !withData.find((e) => e.id === progEx)) progEx = withData[0] ? withData[0].id : null;
    h += `<div class="card stack"><div class="label">Hareket bazında</div>`;
    if (!withData.length) h += '<p class="mu sm">İlk antrenmandan sonra burada her hareket için kilo grafiği görünecek.</p>';
    else {
      const e = St.ex(progEx);
      const hist = St.exHistory(progEx);
      h += `<select class="inp" id="progsel">${withData.map((x) => `<option value="${x.id}" ${x.id === progEx ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`;
      const pts = hist.map((p) => [St.parseKey(p.date).getTime(), p.top]);
      const series = [{ pts, dots: true }];
      if (e.type === 'weight') series.push({ pts: hist.map((p) => [St.parseKey(p.date).getTime(), p.e1rm]), cls: 'ln2', dots: hist.length === 1, dotCls: 'pt3', r: 3 });
      h += lineChart(series, { minPad: 2.5 });
      h += `<div class="legend"><span><i style="background:var(--ac)"></i>${e.type === 'weight' ? 'En ağır set (kg)' : e.type === 'time' ? 'En uzun süre (sn)' : 'En çok tekrar'}</span>${e.type === 'weight' ? '<span><i style="background:var(--cp)"></i>Tahmini 1 tekrar maks.</span>' : ''}</div>`;
      if (hist.length) {
        const best = hist.reduce((m, p) => (p.e1rm > m.e1rm ? p : m), hist[0]);
        const lastH = hist[hist.length - 1];
        h += `<div class="stat3"><div><b class="tnum">${fmt(lastH.top)}</b><small>Son (${e.type === 'weight' ? 'kg' : e.type === 'time' ? 'sn' : 'tekrar'})</small></div><div><b class="tnum">${fmt(Math.max(...hist.map((p) => p.top)))}</b><small>En iyi</small></div><div><b class="tnum">${e.type === 'weight' ? fmt(best.e1rm) : hist.length}</b><small>${e.type === 'weight' ? 'Tahmini maks.' : 'Antrenman'}</small></div></div>`;
      }
    }
    h += '</div>';
    // Vücut ağırlığı
    const today = St.dkey();
    const wpts = [], apts = [];
    for (let i = 89; i >= 0; i--) {
      const k = St.addDays(today, -i); const w = s.nut.weights[k];
      if (w) { wpts.push([St.parseKey(k).getTime(), w]); }
      const av = St.weightAvg(k);
      if (av && w) apts.push([St.parseKey(k).getTime(), Math.round(av * 10) / 10]);
    }
    const avNow = St.weightAvg(today), av4 = St.weightAvg(St.addDays(today, -28));
    h += `<div class="card stack"><div class="row"><div class="label grow">Vücut ağırlığı</div><a class="btn sm ghost" href="#/beslenme">Tartı gir</a></div>
      ${wpts.length ? lineChart([{ pts: wpts, line: false, dots: true, dotCls: 'pt2', r: 3 }, { pts: apts }], { minPad: 0.5 }) + `<div class="legend"><span><i style="background:#7d828c"></i>Günlük tartı</span><span><i style="background:var(--ac)"></i>7 günlük ortalama</span></div>` : '<p class="mu sm">Beslenme ekranından sabah tartını gir; 7 günlük ortalama burada görünecek.</p>'}
      ${avNow ? `<div class="stat3"><div><b class="tnum">${fmt(avNow, 1)}</b><small>7 gün ort. (kg)</small></div><div><b class="tnum">${av4 ? (avNow - av4 > 0 ? '+' : '') + fmt(avNow - av4, 1) : '–'}</b><small>4 haftada</small></div><div><b class="tnum">${Object.keys(s.nut.weights).length}</b><small>Kayıt</small></div></div>` : ''}</div>`;
    // Beslenme uyumu
    let n = 0, sk = 0, sp = 0, tk = 0;
    for (let i = 0; i < 7; i++) { const k = St.addDays(today, -i); if (St.dayLog(k).items.length) { n++; const t = St.totals(k); sk += t.kcal; sp += t.p; tk += St.target(k).kcal; } }
    h += `<div class="card"><div class="label">Son 7 gün beslenme</div>${n ? `<div class="sp"></div><div class="stat3"><div><b class="tnum">${fmt(Math.round(sk / n))}</b><small>Ort. kcal</small></div><div><b class="tnum">${fmt(Math.round(tk / n))}</b><small>Ort. hedef</small></div><div><b class="tnum">${Math.round(sp / n)} g</b><small>Ort. protein</small></div></div><p class="mu xs" style="margin-top:8px">${n} günlük kayda göre.</p>` : '<p class="mu sm" style="margin-top:8px">Henüz beslenme kaydı yok.</p>'}</div>`;
    h += '</div>';
    view().innerHTML = h;
    const sel = $('#progsel'); if (sel) sel.onchange = () => { progEx = sel.value; renderProgress(); };
  }

  // ================= BESLENME =================
  let nutDate = null;
  function recentFoods(limit) {
    const out = [], seen = new Set();
    const keys = Object.keys(S().nut.days).sort().reverse();
    for (const k of keys) {
      const items = S().nut.days[k].items.slice().reverse();
      for (const it of items) {
        if (!it.foodId || !it.g) continue;
        if (seen.has(it.foodId) || !St.food(it.foodId)) continue;
        seen.add(it.foodId); out.push(it);
        if (out.length >= limit) return out;
      }
    }
    return out;
  }
  function renderNutrition() {
    const s = S();
    const today = St.dkey();
    if (!nutDate) nutDate = today;
    const k = nutDate;
    const tg = St.target(k), tt = St.totals(k), log = St.dayLog(k);
    const type = St.dayType(k);
    const isToday = k === today;
    const dd = St.parseKey(k);
    let h = top('Beslenme', isToday ? 'Bugün, ' + dd.getDate() + ' ' + AYLAR[dd.getMonth()] : longDate(dd),
      null, `<button class="iconbtn" data-act="prev" aria-label="Önceki gün">${I.left}</button><button class="iconbtn" data-act="next" aria-label="Sonraki gün" ${isToday ? 'disabled style="opacity:.3"' : ''}>${I.right}</button>`);
    h += `<div class="stack"><div class="seg"><button class="${type === 'train' ? 'on' : ''}" data-act="type" data-t="train">Antrenman günü</button><button class="${type === 'rest' ? 'on' : ''}" data-act="type" data-t="rest">Dinlenme günü</button></div>`;
    const left = tg.kcal - tt.kcal;
    h += `<div class="card hero nsum"><div class="row" style="gap:18px">${ring(tt.kcal / tg.kcal, `<b class="tnum">${fmt(Math.abs(left))}</b><small>${left >= 0 ? 'kcal kaldı' : 'kcal fazla'}</small>`, 132, left < 0 ? 'over' : '')}
      <div class="grow stack" style="gap:12px"><div class="kv2 tnum"><span class="mu">Yenen</span> <b>${fmt(tt.kcal)}</b></div><div class="kv2 tnum"><span class="mu">Hedef</span> <b>${fmt(tg.kcal)}</b></div><div class="kv2 tnum"><span class="mu">Gün</span> <b>${type === 'train' ? 'Antrenman' : 'Dinlenme'}</b></div></div></div>
      ${macroRings(tt, tg)}</div>`;
    const rec = isToday ? recentFoods(6) : [];
    if (rec.length) h += `<div><div class="label" style="margin:0 0 8px">Tek dokunuşla tekrar ekle</div><div class="chips">${rec.map((r) => `<button class="chip add" data-act="re" data-f="${r.foodId}" data-g="${r.g}">${I.plus}${esc(r.name)} · ${fmt(r.g)} g</button>`).join('')}</div></div>`;
    h += `<div class="btns"><button class="btn pri" data-act="add">${I.plus} Besin ekle</button><button class="btn" data-act="quick">Hızlı makro</button></div>`;
    h += `<div class="card"><div class="row"><div class="label grow">Öğünler</div>${log.items.length ? `<span class="mu xs">${log.items.length} kayıt</span>` : ''}</div>${log.items.length ? `<div>${log.items.map((it) => `<div class="foodrow"><div class="grow"><b>${esc(it.name || 'Hızlı ekleme')}</b>${it.g ? ` <span class="mu sm">${fmt(it.g)} g</span>` : ''}<div class="mac tnum"><span class="p">P ${fmt(St.round1(it.p))}</span> · <span class="c">K ${fmt(St.round1(it.c))}</span> · <span class="f">Y ${fmt(St.round1(it.f))}</span> · ${fmt(St.kcal(it.p, it.c, it.f))} kcal</div></div><button class="x" data-act="delitem" data-id="${it.id}" aria-label="Sil">${I.x}</button></div>`).join('')}</div>`
      : `<p class="mu sm" style="margin-top:8px">${isToday ? 'Bugün henüz bir şey eklemedin.' : 'Bu gün için kayıt yok.'}</p>`}
      ${!log.items.length && St.dayLog(St.addDays(k, -1)).items.length ? `<div class="sp"></div><button class="lnk" data-act="copy">Önceki günün öğünlerini kopyala</button>` : ''}</div>`;
    const w = s.nut.weights[k]; const av = St.weightAvg(k);
    h += `<button class="card tap row" data-act="weight"><span class="ic2">${I.trend}</span><div class="grow"><b>Tartı, bel ve adım</b><p class="mu sm tnum">${w ? fmt(w) + ' kg' : 'Bugünkü tartı girilmedi'}${av ? ' · 7 gün ort. ' + fmt(av, 1) + ' kg' : ''}${log.steps ? ' · ' + fmt(log.steps) + ' adım' : ''}${s.nut.waist[k] ? ' · bel ' + fmt(s.nut.waist[k]) + ' cm' : ''}</p></div>${I.chev}</button>`;
    const adj = St.adjustCheck();
    if (adj.state === 'suggest') h += `<div class="card warm"><div class="label acc">Ayar önerisi</div><p style="margin:8px 0 12px">${esc(adj.text)}</p><div class="btns"><button class="btn ghost" data-act="snooze">Şimdilik değil</button><button class="btn pri" data-act="apply" data-d="${adj.delta}">Uygula</button></div></div>`;
    else if (adj.state === 'ok') h += `<div class="card"><div class="label ok">İlerleme kontrolü</div><p class="sm" style="margin-top:6px">${esc(adj.text)}</p><div class="sp"></div><button class="lnk" data-act="okadj">Anladım</button></div>`;
    else if (adj.state === 'data') h += `<p class="mu xs center">${esc(adj.need)}</p>`;
    else h += `<p class="mu xs center">Kalori ayar önerisi ${adj.days} gün sonra, tartı ortalamalarına göre yapılacak.</p>`;
    h += `<div class="card list" style="padding:0 16px"><a class="li" href="#/besinler"><span class="ic">${I.apple}</span><div class="grow"><b>Besinlerim</b><p class="mu sm">${s.nut.foods.length} besin</p></div><span class="chev">${I.chev}</span></a>
      <a class="li" href="#/hedefler"><span class="ic">${I.target}</span><div class="grow"><b>Makro hedefleri</b><p class="mu sm tnum">Antrenman ${fmt(St.kcal(s.nut.targets.train.p, s.nut.targets.train.c, s.nut.targets.train.f))} · Dinlenme ${fmt(St.kcal(s.nut.targets.rest.p, s.nut.targets.rest.c, s.nut.targets.rest.f))} kcal</p></div><span class="chev">${I.chev}</span></a></div>`;
    h += '</div>';
    view().innerHTML = h;
    view().onclick = (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'prev') { nutDate = St.addDays(k, -1); renderNutrition(); }
      if (act === 'next' && !isToday) { nutDate = St.addDays(k, 1); renderNutrition(); }
      if (act === 'type') { St.setDayType(k, b.dataset.t); save(); renderNutrition(); }
      if (act === 'add') addFoodSheet(k);
      if (act === 'quick') quickSheet(k);
      if (act === 'weight') weightSheet(k);
      if (act === 're') {
        const f = St.food(b.dataset.f); const g = Number(b.dataset.g);
        if (f) { St.addFoodEntry(k, Object.assign({ name: f.name, g, foodId: f.id }, St.foodMacros(f, g))); buzz(15); toast(`${f.name} eklendi`); renderNutrition(); }
      }
      if (act === 'delitem') { St.removeFoodEntry(k, b.dataset.id); renderNutrition(); }
      if (act === 'copy') { const src = St.dayLog(St.addDays(k, -1)).items; src.forEach((x) => St.addFoodEntry(k, { name: x.name, g: x.g, p: x.p, c: x.c, f: x.f, foodId: x.foodId })); toast(src.length + ' öğe kopyalandı'); renderNutrition(); }
      if (act === 'apply') { St.applyAdjust(Number(b.dataset.d)); toast('Hedefler güncellendi'); renderNutrition(); }
      if (act === 'snooze') { s.nut.snooze = today; save(); renderNutrition(); }
      if (act === 'okadj') { s.nut.lastAdjust = today; save(); renderNutrition(); }
    };
  }
  function weightSheet(k) {
    const s = S(); const w = s.nut.weights[k]; const log = St.dayLog(k);
    const sh = sheet(`<h2>Tartı, bel ve adım</h2><p class="mu sm">Her sabah, tuvaletten sonra ve kahvaltıdan önce tartıl. Uygulama 7 günlük ortalamaya bakar.</p>
      <div class="grid2"><label class="field"><span>Kilo (kg)</span><input class="inp tnum" id="wt" inputmode="decimal" value="${w ? fmt(w) : ''}" placeholder="${fmt(s.nut.profile.weight)}"></label>
      <label class="field"><span>Adım (isteğe bağlı)</span><input class="inp tnum" id="steps" inputmode="numeric" value="${log.steps || ''}" placeholder="7500"></label></div>
      <label class="field"><span>Bel çevresi (cm, haftada bir yeterli)</span><input class="inp tnum" id="waist" inputmode="decimal" value="${s.nut.waist[k] ? fmt(s.nut.waist[k]) : ''}" placeholder="Göbek hizasından, nefes verince"></label>
      <button class="btn pri" id="wsave">Kaydet</button>`);
    $('#wsave', sh).onclick = () => {
      const wv = num($('#wt', sh).value), sv = num($('#steps', sh).value);
      if (wv != null && (wv < 30 || wv > 300)) { toast('Kilo değeri geçersiz görünüyor.'); return; }
      if (wv != null) s.nut.weights[k] = wv; else delete s.nut.weights[k];
      St.ensureDay(k).steps = sv != null ? Math.round(sv) : null;
      const wa = num($('#waist', sh).value); if (wa != null && wa > 40 && wa < 200) s.nut.waist[k] = wa; else if (wa == null) delete s.nut.waist[k];
      if (wv != null && k === St.dkey()) s.nut.profile.weight = wv;
      save(); closeSheet(); toast('Kaydedildi'); renderNutrition();
    };
  }
  function addFoodSheet(k) { window.Plus.foodSheet(k); }
  function amountStep(sh, f, k) {
    const quick = f.unit && f.ug ? [1, 2, 3].map((n) => `<button class="chip" data-g="${n * f.ug}">${n} ${esc(f.unit)}</button>`).join('') : '';
    $('.in', sh).innerHTML = `<h2>${esc(f.name)}</h2>
      <label class="field"><span>Miktar (gram)</span><input class="inp tnum" id="fg" inputmode="decimal" value="${f.ug || 100}"></label>
      <div class="chips">${quick}${[50, 100, 150, 200, 250].map((g) => `<button class="chip" data-g="${g}">${g} g</button>`).join('')}</div>
      <div class="card" id="fprev"></div>
      <div class="btns"><button class="btn ghost" data-x="back">Geri</button><button class="btn pri" data-x="add">Ekle</button></div>`;
    const upd = () => {
      const g = num($('#fg', sh).value) || 0; const m = St.foodMacros(f, g);
      $('#fprev', sh).innerHTML = `<div class="row"><div class="big tnum" style="font-size:32px">${fmt(St.kcal(m.p, m.c, m.f))}</div><span class="mu">kcal</span></div><div class="mac tnum" style="margin-top:6px;font-size:15px"><span class="p">Protein ${fmt(m.p)} g</span> · <span class="c">Karb. ${fmt(m.c)} g</span> · <span class="f">Yağ ${fmt(m.f)} g</span></div>`;
    };
    upd();
    $('#fg', sh).oninput = upd;
    sh.onclick = (e) => {
      const c = e.target.closest('[data-g]'); if (c) { $('#fg', sh).value = c.dataset.g; upd(); return; }
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'back') { closeSheet(); if (typeof k !== 'function') addFoodSheet(k); return; }
      if (typeof k === 'function') { const g0 = num($('#fg', sh).value); if (!g0 || g0 <= 0) { toast('Miktar gir.'); return; } closeSheet(); k(f, g0); return; }
      const g = num($('#fg', sh).value);
      if (!g || g <= 0) { toast('Miktar gir.'); return; }
      St.addFoodEntry(k, Object.assign({ name: f.name, g, foodId: f.id }, St.foodMacros(f, g)));
      buzz(15); closeSheet(); toast('Eklendi'); renderNutrition();
    };
  }
  function quickSheet(k) {
    const sh = sheet(`<h2>Hızlı makro</h2><p class="mu sm">Restoran yemeği ya da etiketten okuduğun toplam değerler için.</p>
      <label class="field"><span>Ad (isteğe bağlı)</span><input class="inp" id="qn" placeholder="Öğle yemeği"></label>
      <div class="grid3"><label class="field"><span>Protein g</span><input class="inp tnum" id="qp" inputmode="decimal"></label><label class="field"><span>Karb. g</span><input class="inp tnum" id="qc" inputmode="decimal"></label><label class="field"><span>Yağ g</span><input class="inp tnum" id="qf" inputmode="decimal"></label></div>
      <p class="mu tnum" id="qk">0 kcal</p><button class="btn pri" id="qa">Ekle</button>`);
    const vals = () => [num($('#qp', sh).value) || 0, num($('#qc', sh).value) || 0, num($('#qf', sh).value) || 0];
    sh.oninput = () => { const v = vals(); $('#qk', sh).textContent = fmt(St.kcal(...v)) + ' kcal'; };
    $('#qa', sh).onclick = () => {
      const v = vals(); if (!v[0] && !v[1] && !v[2]) { toast('En az bir değer gir.'); return; }
      St.addFoodEntry(k, { name: $('#qn', sh).value.trim() || 'Hızlı ekleme', p: v[0], c: v[1], f: v[2] });
      closeSheet(); toast('Eklendi'); renderNutrition();
    };
  }

  // ---------- Besinlerim ----------
  function renderFoods(args) {
    const s = S();
    if (args[0]) return foodForm(args[0] === 'yeni' ? null : s.nut.foods.find((f) => f.id === args[0]));
    let h = top('Besinlerim', s.nut.foods.length + ' besin', '#/beslenme');
    h += `<div class="stack"><a class="btn pri" href="#/besinler/yeni">${I.plus} Yeni besin</a>
      <p class="mu xs">Burada kendi eklediğin ve barkodla okuttuğun besinler var. Ayrıca 176 temel besin (USDA) "Besin ekle" aramasında hazır. Değerler yaklaşıktır, paket etiketi varsa ona göre düzelt.</p>
      <div class="card list" style="padding:0 16px">${s.nut.foods.slice().sort((a, b) => a.name.localeCompare(b.name, 'tr')).map((f) => `<a class="li" href="#/besinler/${f.id}"><div class="grow"><b>${esc(f.name)}</b><div class="mac tnum">100 g: <span class="p">P ${fmt(f.p)}</span> · <span class="c">K ${fmt(f.c)}</span> · <span class="f">Y ${fmt(f.f)}</span> · ${fmt(St.kcal(f.p, f.c, f.f))} kcal${f.unit ? ` · 1 ${esc(f.unit)} = ${fmt(f.ug)} g` : ''}</div></div><span class="chev">${I.chev}</span></a>`).join('')}</div></div>`;
    view().innerHTML = h;
  }
  function foodForm(f) {
    const isNew = !f;
    f = f || { name: '', p: '', c: '', f: '', unit: '', ug: '' };
    let h = top(isNew ? 'Yeni besin' : 'Besini düzenle', '100 gram için değerler', '#/besinler');
    h += `<div class="stack"><label class="field"><span>Ad</span><input class="inp" id="fn" value="${esc(f.name)}" placeholder="Örn. Lor peyniri"></label>
      <div class="grid3"><label class="field"><span>Protein g</span><input class="inp tnum" id="fp" inputmode="decimal" value="${fmt(f.p)}"></label><label class="field"><span>Karb. g</span><input class="inp tnum" id="fc" inputmode="decimal" value="${fmt(f.c)}"></label><label class="field"><span>Yağ g</span><input class="inp tnum" id="ff" inputmode="decimal" value="${fmt(f.f)}"></label></div>
      <p class="mu tnum" id="fk"></p>
      <div class="label">Porsiyon (isteğe bağlı)</div>
      <div class="grid2"><label class="field"><span>Birim adı</span><input class="inp" id="fu" value="${esc(f.unit)}" placeholder="adet, dilim, kutu"></label><label class="field"><span>1 birim kaç gram</span><input class="inp tnum" id="fug" inputmode="decimal" value="${f.ug ? fmt(f.ug) : ''}"></label></div>
      <label class="field"><span>Paket boyutu (g, alışveriş listesi için, isteğe bağlı)</span><input class="inp tnum" id="fpkg" inputmode="decimal" value="${f.pkg ? fmt(f.pkg) : ''}" placeholder="Örn. 500"></label>
      ${f.barcode ? `<p class="mu xs">Barkod: ${esc(f.barcode)}${f.src ? ' · Kaynak: ' + esc(f.src) : ''}</p>` : ''}
      <button class="btn pri" id="fsave">Kaydet</button>${isNew ? '' : `<button class="btn danger" id="fdel">Besini sil</button>`}</div>`;
    view().innerHTML = h;
    const upd = () => { $('#fk').textContent = '100 g = ' + fmt(St.kcal(num($('#fp').value), num($('#fc').value), num($('#ff').value))) + ' kcal'; };
    upd(); view().oninput = upd;
    $('#fsave').onclick = () => {
      const name = $('#fn').value.trim();
      const p = num($('#fp').value) || 0, c = num($('#fc').value) || 0, fa = num($('#ff').value) || 0;
      if (!name) { toast('Ad gir.'); return; }
      if (p + c + fa > 101) { toast('100 g için toplam makro 100 g\'ı geçemez.'); return; }
      const unit = $('#fu').value.trim(), ug = num($('#fug').value) || 0;
      const pkg = num($('#fpkg').value) || 0;
      if (isNew) S().nut.foods.push({ id: St.uid(), name, p, c, f: fa, unit: ug ? unit : '', ug: unit ? ug : 0, pkg });
      else Object.assign(f, { name, p, c, f: fa, unit: ug ? unit : '', ug: unit ? ug : 0, pkg });
      save(); toast('Kaydedildi'); go('#/besinler');
    };
    if (!isNew) $('#fdel').onclick = async () => { if (await confirmBox('Besin silinsin mi?', 'Daha önce eklediğin öğün kayıtları etkilenmez.', 'Sil', true)) { S().nut.foods = S().nut.foods.filter((x) => x.id !== f.id); save(); go('#/besinler'); } };
  }

  // ---------- Makro hedefleri ----------
  function renderTargets() {
    const n = S().nut; const pr = n.profile;
    const T = n.targets;
    let h = top('Makro hedefleri', 'Antrenman ve dinlenme günü döngüsü', '#/beslenme');
    const tRow = (key, lbl) => `<div class="card stack"><div class="row"><h3 class="grow">${lbl}</h3><span class="pill ac tnum" id="k_${key}">${fmt(St.kcal(T[key].p, T[key].c, T[key].f))} kcal</span></div>
      <div class="grid3"><label class="field"><span>Protein g</span><input class="inp tnum" data-k="${key}" data-m="p" inputmode="numeric" value="${T[key].p}"></label><label class="field"><span>Karb. g</span><input class="inp tnum" data-k="${key}" data-m="c" inputmode="numeric" value="${T[key].c}"></label><label class="field"><span>Yağ g</span><input class="inp tnum" data-k="${key}" data-m="f" inputmode="numeric" value="${T[key].f}"></label></div></div>`;
    h += `<div class="stack">${tRow('train', 'Antrenman günü')}${tRow('rest', 'Dinlenme günü')}<button class="btn pri" id="tsave">Hedefleri kaydet</button>
      <div class="card stack"><div class="label">Yeniden hesapla</div><p class="mu sm">Kilon değiştikçe buradan yeni hedef hesaplayabilirsin. Mifflin-St Jeor formülü, protein 2 g/kg.</p>
      <div class="grid2"><label class="field"><span>Yaş</span><input class="inp tnum" id="pa" inputmode="numeric" value="${pr.age}"></label><label class="field"><span>Cinsiyet</span><select class="inp" id="ps"><option value="m" ${pr.sex === 'm' ? 'selected' : ''}>Erkek</option><option value="f" ${pr.sex === 'f' ? 'selected' : ''}>Kadın</option></select></label>
      <label class="field"><span>Boy (cm)</span><input class="inp tnum" id="ph" inputmode="numeric" value="${pr.height}"></label><label class="field"><span>Kilo (kg)</span><input class="inp tnum" id="pw" inputmode="decimal" value="${fmt(pr.weight)}"></label></div>
      <label class="field"><span>Günlük hareket</span><select class="inp" id="pact">${[[1.35, 'Masa başı, az yürüyüş + 4 antrenman'], [1.5, 'Masa başı + 4 antrenman (önerilen)'], [1.6, 'Gün içinde çok yürüyorum + 4 antrenman'], [1.75, 'Ayakta iş + 4 antrenman']].map(([v, l]) => `<option value="${v}" ${pr.activity === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span>Günlük açık (kcal)</span><input class="inp tnum" id="pd" inputmode="numeric" value="${pr.deficit}"></label>
      <div id="pcalc" class="mu sm"></div><button class="btn" id="pcalcbtn">Hesapla ve yukarıya uygula</button></div>
      ${(() => { const ad = St.adaptive(); return `<div class="card stack"><div class="label">Akıllı harcama tahmini</div>${ad.ok ? `<div class="big tnum" style="font-size:32px">${fmt(ad.tdee)} <span class="mu" style="font-size:16px">kcal/gün</span></div><p class="mu sm">Son 14 günde ortalama ${fmt(ad.intake)} kcal yedin, kilon haftada ${fmt(Math.abs(ad.rate), 1)} kg ${ad.rate > 0 ? 'arttı' : 'azaldı'}. Formülün tahmini: ${fmt(St.calcTargets(pr).tdee)} kcal.</p>` : `<p class="mu sm">Son 14 günün en az 10'unda öğün ve iki haftada en az 4'er tartı girince, yediklerin ve kilo değişimin karşılaştırılarak gerçek harcaman hesaplanacak. Şu an ${ad.n} gün kayıt var.</p>`}</div>`; })()}
      <p class="mu xs">Bu hesaplama genel bir tahmindir, tıbbi tavsiye değildir.</p></div>`;
    view().innerHTML = h;
    view().oninput = (e) => {
      const i = e.target.closest('[data-k]'); if (!i) return;
      const k = i.dataset.k; const v = (m) => num($(`[data-k="${k}"][data-m="${m}"]`).value) || 0;
      $('#k_' + k).textContent = fmt(St.kcal(v('p'), v('c'), v('f'))) + ' kcal';
    };
    $('#tsave').onclick = () => {
      ['train', 'rest'].forEach((k) => ['p', 'c', 'f'].forEach((m) => { const v = num($(`[data-k="${k}"][data-m="${m}"]`).value); if (v != null) T[k][m] = Math.round(v); }));
      save(); toast('Hedefler kaydedildi'); go('#/beslenme');
    };
    $('#pcalcbtn').onclick = () => {
      Object.assign(pr, { age: num($('#pa').value) || pr.age, sex: $('#ps').value, height: num($('#ph').value) || pr.height, weight: num($('#pw').value) || pr.weight, activity: Number($('#pact').value), deficit: num($('#pd').value) || 0 });
      const r = St.calcTargets(pr);
      ['train', 'rest'].forEach((k) => ['p', 'c', 'f'].forEach((m) => { $(`[data-k="${k}"][data-m="${m}"]`).value = r[k][m]; }));
      view().oninput({ target: $('[data-k="train"]') }); view().oninput({ target: $('[data-k="rest"]') });
      $('#pcalc').textContent = `Bazal metabolizma ${fmt(r.bmr)} kcal, günlük harcama ${fmt(r.tdee)} kcal, hedef ortalama ${fmt(r.avg)} kcal. Kaydetmek için "Hedefleri kaydet"e bas.`;
      save();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }

  // ================= MENÜ =================
  function renderMenu() {
    const it = (href, ic, t, sub) => `<a class="li" href="${href}"><span class="ic">${ic}</span><div class="grow"><b>${t}</b><p class="mu sm">${sub}</p></div><span class="chev">${I.chev}</span></a>`;
    view().innerHTML = top('Menü') + `<div class="stack"><div class="card list" style="padding:0 16px">
      ${it('#/kutuphane', I.book, 'Egzersiz kütüphanesi', St.allEx().length + ' hareket, çizim ve yapılış')}
      ${it('#/program', I.list, 'Programı düzenle', S().program.days.length + ' gün')}
      ${it('#/mutfak/plan', I.list, 'Haftalık plan ve öğünlerim', S().meals.length + ' öğün')}
      ${it('#/mutfak/kiler', I.cart, 'Kiler ve alışveriş', S().pantry.length + ' ürün kilerde')}
      ${it('#/besinler', I.apple, 'Besinlerim', S().nut.foods.length + ' besin')}
      ${it('#/hedefler', I.target, 'Makro hedefleri', 'Antrenman ve dinlenme günü')}</div>
      <div class="card list" style="padding:0 16px">${it('#/yedek', I.save, 'Yedekleme', 'Dosyaya aktar ve geri yükle')}${it('#/ayarlar', I.gear, 'Ayarlar', 'Ses, titreşim, ekran')}${it('#/hakkinda', I.info, 'Hakkında', 'Sürüm ve lisanslar')}</div></div>`;
  }

  // ================= KÜTÜPHANE =================
  let libGroup = 'Tümü', libQ = '';
  function renderLibrary(args) {
    if (args[0] === 'yeni') return customExForm();
    if (args[0]) return renderExDetail(args[0]);
    const groups = ['Tümü', 'Göğüs', 'Sırt', 'Omuz', 'Kol', 'Bacak', 'Kalça', 'Karın', 'Kardiyo'];
    let h = top('Kütüphane', St.allEx().length + ' hareket', '#/menu');
    h += `<div class="stack"><input class="inp" id="lq" placeholder="Hareket ara" value="${esc(libQ)}" autocomplete="off"><div class="chips">${groups.map((g) => `<button class="chip ${g === libGroup ? 'on' : ''}" data-g="${g}">${g}</button>`).join('')}</div><div class="lib" id="libgrid"></div>
      <a class="btn ghost" href="#/kutuphane/yeni">${I.plus} Kendi hareketini ekle</a></div>`;
    view().innerHTML = h;
    const fill = () => {
      const q = libQ.toLocaleLowerCase('tr');
      const list = St.allEx().filter((e) => (libGroup === 'Tümü' || (e.groups || []).includes(libGroup)) && (!q || e.name.toLocaleLowerCase('tr').includes(q) || (e.primary || []).join(' ').toLocaleLowerCase('tr').includes(q)));
      $('#libgrid').innerHTML = list.length ? list.map((e) => `<a href="#/kutuphane/${e.id}">${Figures.svg(e, { animate: false })}<b>${esc(e.name)}</b><small>${esc((e.primary || []).join(', '))}</small></a>`).join('') : '<div class="empty" style="grid-column:1/-1">Bulunamadı.</div>';
    };
    fill();
    $('#lq').oninput = (e) => { libQ = e.target.value; fill(); };
    view().onclick = (e) => { const c = e.target.closest('[data-g]'); if (!c) return; libGroup = c.dataset.g; $$('.chip', view()).forEach((x) => x.classList.toggle('on', x === c)); fill(); };
  }
  function renderExDetail(id) {
    const e = St.ex(id);
    const hist = St.exHistory(id);
    let h = top(e.name, (e.groups || []).join(', '), '#/kutuphane');
    h += `<div class="stack">${exInfoHtml(e, true)}`;
    if (hist.length) {
      const lastH = hist[hist.length - 1];
      h += `<div class="card stack"><div class="label">Senin kayıtların</div>${hist.length > 1 ? lineChart([{ pts: hist.map((p) => [St.parseKey(p.date).getTime(), p.top]), dots: true }], { h: 150, minPad: 2.5 }) : ''}
        <div class="kv"><span class="mu">Son</span><b class="tnum">${longDate(St.parseKey(lastH.date))}: ${lastH.sets.map((x) => setTxt(x, e)).join(', ')}</b></div></div>`;
    }
    h += `<button class="btn" data-act="addprog">${I.plus} Programa ekle</button>`;
    if (e.custom) h += `<button class="btn danger" data-act="delex">Bu hareketi sil</button>`;
    h += '</div>';
    view().innerHTML = h;
    view().onclick = async (ev) => {
      const b = ev.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'addprog') pickDaySheet(id);
      if (b.dataset.act === 'delex') {
        if (await confirmBox('Hareket silinsin mi?', 'Programdan da çıkarılır. Geçmiş kayıtlar korunur.', 'Sil', true)) {
          S().customEx = S().customEx.filter((x) => x.id !== id);
          S().program.days.forEach((d) => { d.items = d.items.filter((x) => x.ex !== id); });
          save(); go('#/kutuphane');
        }
      }
    };
  }
  function pickDaySheet(exId) {
    const days = S().program.days;
    const sh = sheet(`<h2>Hangi güne eklensin?</h2><div class="list">${days.map((d, i) => `<button class="li" data-i="${i}"><div class="grow"><b>${esc(d.id)} · ${esc(d.name)}</b><p class="mu sm">${d.items.length} hareket</p></div><span class="chev">${I.chev}</span></button>`).join('')}</div>`);
    sh.onclick = (e) => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const d = days[Number(b.dataset.i)]; const ex = St.ex(exId);
      d.items.push(ex.type === 'cardio' ? { ex: exId, sets: 1, min: 10, max: 10, rest: 0, note: '' } : { ex: exId, sets: 3, min: 8, max: 12, rest: 90, note: '' });
      save(); closeSheet(); toast(`${d.id} gününe eklendi`);
    };
  }
  function customExForm() {
    let h = top('Yeni hareket', 'Kütüphaneye kendi hareketini ekle', '#/kutuphane');
    const groups = ['Göğüs', 'Sırt', 'Omuz', 'Kol', 'Bacak', 'Kalça', 'Karın', 'Kardiyo'];
    h += `<div class="stack"><label class="field"><span>Ad</span><input class="inp" id="cn" placeholder="Örn. Pec Deck"></label>
      <div class="grid2"><label class="field"><span>Grup</span><select class="inp" id="cg">${groups.map((g) => `<option>${g}</option>`).join('')}</select></label>
      <label class="field"><span>Tür</span><select class="inp" id="ct"><option value="weight">Ağırlıklı</option><option value="bodyweight">Vücut ağırlığı</option><option value="time">Süreli (sn)</option><option value="cardio">Kardiyo (dk)</option></select></label></div>
      <div class="grid2"><label class="field"><span>Hedef kaslar</span><input class="inp" id="cm" placeholder="Göğüs, ön omuz"></label><label class="field"><span>Artış adımı (kg)</span><input class="inp tnum" id="ci" inputmode="decimal" value="2,5"></label></div>
      <label class="field"><span>Yapılışı (her satır bir adım)</span><textarea class="inp" id="cs"></textarea></label>
      <button class="btn pri" id="csave">Kaydet</button></div>`;
    view().innerHTML = h;
    $('#csave').onclick = () => {
      const name = $('#cn').value.trim(); if (!name) { toast('Ad gir.'); return; }
      const e = { id: 'c_' + St.uid(), custom: true, name, groups: [$('#cg').value], primary: $('#cm').value.split(',').map((x) => x.trim()).filter(Boolean), secondary: [], type: $('#ct').value, inc: num($('#ci').value) || 0, steps: $('#cs').value.split('\n').map((x) => x.trim()).filter(Boolean), tip: '' };
      S().customEx.push(e); save(); toast('Eklendi'); go('#/kutuphane/' + e.id);
    };
  }

  // ================= PROGRAM =================
  function renderProgram(args) {
    if (args[0]) return renderDay(args[0]);
    const p = S().program;
    let h = top('Program', 'Antrenmanlar sırayla döner', '#/menu');
    h += `<div class="stack"><div class="card list" style="padding:0 16px">${p.days.map((d, i) => `<div class="li"><a class="grow" href="#/program/${encodeURIComponent(d.id)}" style="color:inherit;text-decoration:none"><b>${esc(d.id)} · ${esc(d.name)}</b><p class="mu sm">${d.items.length} hareket${i === S().settings.nextIdx ? ' · <span class="acc">sıradaki</span>' : ''}</p></a>
      <div class="mini"><button data-act="up" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Yukarı">${I.up}</button><button data-act="down" data-i="${i}" ${i === p.days.length - 1 ? 'disabled' : ''} aria-label="Aşağı">${I.down}</button></div></div>`).join('')}</div>
      <button class="btn" data-act="addday">${I.plus} Gün ekle</button>
      <label class="field"><span>Sıradaki antrenman</span><select class="inp" id="nextsel">${p.days.map((d, i) => `<option value="${i}" ${i === S().settings.nextIdx ? 'selected' : ''}>${esc(d.id)} · ${esc(d.name)}</option>`).join('')}</select></label>
      <button class="btn ghost" data-act="reset">Varsayılan programa dön</button></div>`;
    view().innerHTML = h;
    $('#nextsel').onchange = (e) => { S().settings.nextIdx = Number(e.target.value); save(); toast('Sıradaki antrenman değişti'); };
    view().onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const i = Number(b.dataset.i); const a = b.dataset.act;
      if (a === 'up' || a === 'down') { const j = a === 'up' ? i - 1 : i + 1; [p.days[i], p.days[j]] = [p.days[j], p.days[i]]; save(); renderProgram([]); }
      if (a === 'addday') {
        const used = new Set(p.days.map((d) => d.id)); let id = 'E'; for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') if (!used.has(c)) { id = c; break; }
        p.days.push({ id, name: 'Yeni gün', sub: '', items: [] }); save(); go('#/program/' + id);
      }
      if (a === 'reset' && await confirmBox('Varsayılan programa dönülsün mü?', 'Programda yaptığın değişiklikler silinir. Geçmiş kayıtların korunur.', 'Sıfırla', true)) {
        S().program = JSON.parse(JSON.stringify(window.DATA.PROGRAM)); S().settings.nextIdx = 0; save(); renderProgram([]);
      }
    };
  }
  function renderDay(id) {
    const p = S().program; const di = p.days.findIndex((d) => d.id === id); const d = p.days[di];
    if (!d) { go('#/program'); return; }
    let h = top(`${d.id} · ${d.name}`, d.items.length + ' hareket', '#/program');
    h += `<div class="stack"><div class="grid2"><label class="field"><span>Gün adı</span><input class="inp" id="dn" value="${esc(d.name)}"></label><label class="field"><span>Kısa not</span><input class="inp" id="ds" value="${esc(d.sub || '')}"></label></div>
      <div class="card list" style="padding:0 12px">${d.items.length ? d.items.map((it, i) => { const e = St.ex(it.ex); return `<div class="li"><div class="thumb" style="width:48px;height:48px">${Figures.svg(e, { animate: false })}</div><button class="grow" data-act="edit" data-i="${i}" style="background:none;border:0;text-align:left;padding:0"><b style="font-size:15.5px">${esc(e.name)}</b><p class="mu sm tnum">${planTxt(it, e.type)}${it.rest ? ' · ' + restTxt(it.rest) : ''}</p></button>
        <div class="mini"><button data-act="up" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Yukarı">${I.up}</button><button data-act="down" data-i="${i}" ${i === d.items.length - 1 ? 'disabled' : ''} aria-label="Aşağı">${I.down}</button><button class="del" data-act="del" data-i="${i}" aria-label="Çıkar">${I.x}</button></div></div>`; }).join('') : '<div class="empty">Bu günde hareket yok.</div>'}</div>
      <button class="btn pri" data-act="add">${I.plus} Hareket ekle</button>
      ${p.days.length > 1 ? `<button class="btn danger" data-act="delday">Bu günü sil</button>` : ''}</div>`;
    view().innerHTML = h;
    $('#dn').onchange = (e) => { d.name = e.target.value.trim() || d.name; save(); };
    $('#ds').onchange = (e) => { d.sub = e.target.value.trim(); save(); };
    view().onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const i = Number(b.dataset.i); const a = b.dataset.act;
      if (a === 'up' || a === 'down') { const j = a === 'up' ? i - 1 : i + 1; [d.items[i], d.items[j]] = [d.items[j], d.items[i]]; save(); renderDay(id); }
      if (a === 'del') { const e2 = St.ex(d.items[i].ex); if (await confirmBox('Hareket çıkarılsın mı?', e2.name + ' bu günden çıkarılacak.', 'Çıkar', true)) { d.items.splice(i, 1); save(); renderDay(id); } }
      if (a === 'edit') itemSheet(d, i, () => renderDay(id));
      if (a === 'add') exPickerSheet((exId) => { const ex = St.ex(exId); d.items.push(ex.type === 'cardio' ? { ex: exId, sets: 1, min: 10, max: 10, rest: 0, note: '' } : { ex: exId, sets: 3, min: 8, max: 12, rest: 90, note: '' }); save(); renderDay(id); itemSheet(d, d.items.length - 1, () => renderDay(id)); });
      if (a === 'delday' && await confirmBox('Gün silinsin mi?', `${d.id} · ${d.name} programdan çıkarılacak.`, 'Sil', true)) {
        p.days.splice(di, 1); if (S().settings.nextIdx >= p.days.length) S().settings.nextIdx = 0; save(); go('#/program');
      }
    };
  }
  function itemSheet(d, i, after) {
    const it = d.items[i]; const e = St.ex(it.ex);
    const cardio = e.type === 'cardio';
    const u = e.type === 'time' ? 'sn' : cardio ? 'dk' : 'tekrar';
    const sh = sheet(`<h2>${esc(e.name)}</h2>
      ${cardio ? `<label class="field"><span>Süre (dk)</span><input class="inp tnum" id="imin" inputmode="numeric" value="${it.min}"></label>` : `
      <div class="grid3"><label class="field"><span>Set</span><input class="inp tnum" id="isets" inputmode="numeric" value="${it.sets}"></label><label class="field"><span>En az ${u}</span><input class="inp tnum" id="imin" inputmode="numeric" value="${it.min}"></label><label class="field"><span>En çok ${u}</span><input class="inp tnum" id="imax" inputmode="numeric" value="${it.max}"></label></div>
      <div class="grid2"><label class="field"><span>Dinlenme (sn)</span><input class="inp tnum" id="irest" inputmode="numeric" value="${it.rest}"></label><label class="field"><span>Artış adımı (${e.type === 'time' ? 'sn' : 'kg'})</span><input class="inp tnum" id="iinc" inputmode="decimal" value="${fmt(it.inc != null ? it.inc : e.inc)}"></label></div>
      <div class="chips">${[60, 75, 90, 120, 150, 180].map((s) => `<button class="chip" data-rest="${s}">${restTxt(s)}</button>`).join('')}</div>`}
      <label class="field"><span>Not</span><input class="inp" id="inote" value="${esc(it.note || '')}" placeholder="Örn. süperset"></label>
      <button class="btn pri" id="isave">Kaydet</button>`);
    sh.onclick = (ev) => { const c = ev.target.closest('[data-rest]'); if (c) $('#irest', sh).value = c.dataset.rest; };
    $('#isave', sh).onclick = () => {
      const v = (id2, def) => { const el = $(id2, sh); const n = el ? num(el.value) : null; return n == null ? def : n; };
      if (cardio) { const m = Math.max(1, Math.round(v('#imin', it.min))); Object.assign(it, { sets: 1, min: m, max: m, rest: 0 }); }
      else {
        let mn = Math.max(1, Math.round(v('#imin', it.min))), mx = Math.max(1, Math.round(v('#imax', it.max)));
        if (mx < mn) [mn, mx] = [mx, mn];
        Object.assign(it, { sets: Math.min(10, Math.max(1, Math.round(v('#isets', it.sets)))), min: mn, max: mx, rest: Math.max(0, Math.round(v('#irest', it.rest))) });
        const inc = v('#iinc', null); if (inc != null) it.inc = inc;
      }
      it.note = $('#inote', sh).value.trim();
      save(); closeSheet(); after();
    };
  }
  function exPickerSheet(cb) {
    const list = (q) => St.allEx().filter((e) => !q || e.name.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')) || (e.groups || []).join(' ').toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')))
      .map((e) => `<button class="li" data-ex="${e.id}"><div class="thumb" style="width:48px;height:48px">${Figures.svg(e, { animate: false })}</div><div class="grow"><b>${esc(e.name)}</b><p class="mu sm">${esc((e.primary || []).join(', '))}</p></div></button>`).join('');
    const sh = sheet(`<h2>Hareket ekle</h2><input class="inp" id="pq" placeholder="Ara: göğüs, squat..." autocomplete="off"><div class="list" id="pl">${list('')}</div>`);
    $('#pq', sh).oninput = (e) => { $('#pl', sh).innerHTML = list(e.target.value); };
    sh.onclick = (e) => { const b = e.target.closest('[data-ex]'); if (!b) return; closeSheet(); cb(b.dataset.ex); };
  }

  // ================= YEDEK =================
  function renderBackup() {
    const s = S();
    let h = top('Yedekleme', 'Verin sadece bu telefonda', '#/menu');
    h += `<div class="stack"><div class="card stack"><h3>Dosyaya aktar</h3><p class="mu sm">Tüm antrenman, program ve beslenme verin tek bir dosyaya kaydedilir. Dosyayı Google Drive'a ya da kendine e-postayla göndermen önerilir.</p>
      <div class="kv"><span class="mu">İçerik</span><b class="tnum">${s.sessions.length} antrenman, ${Object.keys(s.nut.days).length} beslenme günü</b></div>
      <div class="kv"><span class="mu">Son yedek</span><b>${s.settings.lastBackup ? longDate(s.settings.lastBackup) : 'Hiç'}</b></div>
      <button class="btn pri" id="bexp">${I.save} Yedek dosyasını indir</button>${navigator.canShare ? `<button class="btn" id="bshare">Paylaş (Drive, e-posta)</button>` : ''}</div>
      <div class="card stack"><h3>Geri yükle</h3><p class="mu sm">Daha önce aldığın yedek dosyasını seç. Bu telefondaki mevcut verinin yerine geçer.</p>
      <label class="btn" for="bimp">Yedek dosyası seç</label><input type="file" id="bimp" accept=".json,application/json" hidden></div></div>`;
    view().innerHTML = h;
    const blob = () => new Blob([JSON.stringify(St.exportObj(), null, 1)], { type: 'application/json' });
    const fname = () => `form-defteri-yedek-${St.dkey()}.json`;
    const mark = () => { S().settings.lastBackup = new Date().toISOString(); save(); };
    $('#bexp').onclick = () => {
      mark();
      const url = URL.createObjectURL(blob()); const a = document.createElement('a'); a.href = url; a.download = fname(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000); toast('Yedek indirildi'); setTimeout(renderBackup, 400);
    };
    const sb = $('#bshare');
    if (sb) sb.onclick = async () => {
      mark();
      const file = new File([blob()], fname(), { type: 'application/json' });
      try { if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Form Defteri yedeği' }); else toast('Paylaşım desteklenmiyor, indirmeyi kullan.'); } catch (e) { /* vazgeçildi */ }
      renderBackup();
    };
    $('#bimp').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      let obj;
      try { obj = JSON.parse(await f.text()); } catch (er) { toast('Dosya okunamadı.'); return; }
      if (!St.validBackup(obj)) { toast('Bu bir Form Defteri yedeği değil.'); return; }
      const d = obj.data;
      if (await confirmBox('Yedek geri yüklensin mi?', `${d.sessions.length} antrenman içeren yedek, bu telefondaki verinin yerine geçecek. ${obj.exported ? 'Yedek tarihi: ' + longDate(obj.exported) + '.' : ''}`, 'Geri yükle', true)) {
        try { St.replaceAll(obj); toast('Yedek geri yüklendi'); go('#/bugun'); } catch (er) { toast(er.message); }
      }
    };
  }

  // ================= AYARLAR =================
  function renderSettings() {
    const st = S().settings;
    const sw = (k, t, sub) => `<div class="switch"><div><b>${t}</b><p class="mu sm">${sub}</p></div><button class="tgl ${st[k] ? 'on' : ''}" data-k="${k}" aria-label="${t}" aria-pressed="${!!st[k]}"></button></div>`;
    view().innerHTML = top('Ayarlar', '', '#/menu') + `<div class="stack"><div class="card" style="padding:4px 16px">
      ${sw('sound', 'Dinlenme sesi', 'Dinlenme bitince 3 kısa bip')}${sw('vibrate', 'Titreşim', 'Set tamamlanınca ve dinlenme bitince')}${sw('wake', 'Ekranı açık tut', 'Antrenman sırasında ekran kararmasın')}${sw('autoDeduct', 'Yediklerimi kilerden düş', 'Öğün eklerken aynı besin kilerde varsa miktarı azaltılır')}</div>
      <button class="btn" id="tsound">Sesi ve titreşimi dene</button>
      <p class="mu xs">Not: Telefon sessiz moddaysa ya da ekran kilitliyse ses çalmayabilir. Antrenman sırasında ekranı açık tutma ayarı bu yüzden önerilir.</p>
      <div class="sp"></div><button class="btn danger" id="wipe">Tüm verileri sil</button></div>`;
    view().onclick = async (e) => {
      const t = e.target.closest('.tgl');
      if (t) { st[t.dataset.k] = !st[t.dataset.k]; save(); t.classList.toggle('on', st[t.dataset.k]); return; }
      if (e.target.closest('#tsound')) { const c = audio(); if (c) [0, 0.35, 0.7].forEach((d, i) => beepAt(c.currentTime + 0.05 + d, i === 2 ? 1180 : 880, 0.22)); buzz([300, 150, 300]); }
      if (e.target.closest('#wipe')) {
        if (await confirmBox('Tüm veriler silinsin mi?', 'Antrenmanlar, program değişiklikleri ve beslenme kayıtları kalıcı olarak silinir. Önce yedek almanı öneririm.', 'Devam', true)
          && await confirmBox('Emin misin?', 'Bu işlem geri alınamaz.', 'Evet, hepsini sil', true)) {
          try { localStorage.removeItem('formdefteri.v1'); } catch (er) { /* */ }
          St.load(); toast('Tüm veriler silindi'); go('#/bugun');
        }
      }
    };
  }
  function renderAbout() {
    view().innerHTML = top('Hakkında', '', '#/menu') + `<div class="stack"><div class="card stack"><h3>Form Defteri</h3><p class="mu sm">Kişisel antrenman ve beslenme defteri. Sunucu, hesap ya da reklam yok; tüm veri yalnızca bu telefondaki tarayıcı depolamasında tutulur ve internetsiz çalışır.</p>
      <div class="kv"><span class="mu">Sürüm</span><b>${window.APP_VERSION || ''}</b></div></div>
      <div class="card stack"><h3>Görseller ve veriler</h3><p class="mu sm">Egzersiz çizimleri ve ikonlar bu uygulama için özgün olarak kodla çizildi; dış kaynaklı görsel kullanılmadı.</p>
      <p class="mu sm">Temel besin listesi: USDA FoodData Central (SR Legacy), kamu malı (CC0). Karbonhidrat değerleri Avrupa etiketleriyle uyum için lif hariç verilmiştir.</p>
      <p class="mu sm">Barkodla okutulan ürün bilgileri: Open Food Facts katkıcıları, Open Database License (ODbL) ile. openfoodfacts.org</p>
      <p class="mu sm">Kalori hedefleri Mifflin-St Jeor formülüne dayanan genel tahminlerdir; tıbbi tavsiye değildir.</p></div></div>`;
  }

  // ---------- Başlat ----------
  document.body.insertAdjacentHTML('beforeend', `<nav class="tabs"><div class="in">
    <a href="#/bugun" data-k="bugun">${I.home}<span>Bugün</span></a>
    <a href="#/ilerleme" data-k="ilerleme">${I.chart}<span>İlerleme</span></a><a href="#/beslenme" data-k="beslenme">${I.food}<span>Beslenme</span></a>
    <a href="#/mutfak" data-k="mutfak">${I.cart}<span>Mutfak</span></a>
    <a href="#/menu" data-k="menu">${I.menu}<span>Menü</span></a></div></nav><div id="wfoot" class="wfoot"></div><div id="toast" class="toast" role="status"></div>`);
  document.addEventListener('click', (e) => { const t = e.target.closest('.tabs a'); if (t && t.dataset.k === 'beslenme') nutDate = null; });
  window.UI = { S, St, $, $$, esc, fmt, num, I, sheet, closeSheet, confirmBox, top, toast, save, go, ring, buzz, lineChart, routes, longDate, AY3, AYLAR, amountStep, exPickerSheet, renderNutrition, route };
  document.addEventListener('DOMContentLoaded', () => {
    if (!location.hash && S().active) location.replace('#/antrenman');
    route();
  });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
