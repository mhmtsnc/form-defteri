/* Form Defteri: veri katmanı ve hesaplamalar. Tüm veri telefonda (localStorage). */
(function () {
  'use strict';
  const KEY = 'formdefteri.v1';
  const D = window.DATA;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = (n) => String(n).padStart(2, '0');
  const dkey = (d) => { d = d ? new Date(d) : new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
  const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
  const weekStart = (k) => { const d = parseKey(k); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return dkey(d); };
  const r5 = (n) => Math.round(n / 5) * 5;
  const kcal = (p, c, f) => Math.round(4 * (p || 0) + 4 * (c || 0) + 9 * (f || 0));
  const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + reps / 30) : 0);

  function defaults() {
    return {
      v: 1,
      created: dkey(),
      settings: { sound: true, vibrate: true, wake: true, nextIdx: 0, lastBackup: null },
      program: clone(D.PROGRAM),
      customEx: [],
      sessions: [],
      active: null,
      nut: {
        profile: clone(D.PROFILE),
        targets: clone(D.TARGETS),
        foods: D.FOODS.map((f) => Object.assign({ id: uid() }, f)),
        days: {},
        weights: {},
        start: dkey(),
        lastAdjust: null,
        snooze: null,
      },
    };
  }

  let S = null;
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* özel mod */ }
    const base = defaults();
    if (!raw) { S = base; return S; }
    try {
      const d = JSON.parse(raw);
      S = Object.assign(base, d);
      S.settings = Object.assign(defaults().settings, d.settings || {});
      S.nut = Object.assign(defaults().nut, d.nut || {});
    } catch (e) { S = base; }
    return S;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
  }
  function replaceAll(obj) {
    if (!validBackup(obj)) throw new Error('Geçersiz yedek dosyası');
    try { localStorage.setItem(KEY, JSON.stringify(obj.data)); } catch (e) { throw new Error('Kaydedilemedi'); }
    return load();
  }
  function validBackup(obj) {
    return obj && obj.app === 'form-defteri' && obj.data && Array.isArray(obj.data.sessions) && obj.data.program && Array.isArray(obj.data.program.days);
  }
  function exportObj() {
    return { app: 'form-defteri', exported: new Date().toISOString(), data: S };
  }

  // ---------- Egzersizler ----------
  function allEx() { return D.EXERCISES.concat(S.customEx || []); }
  function ex(id) { return allEx().find((e) => e.id === id) || { id, name: id, groups: [], primary: [], secondary: [], type: 'weight', inc: 2.5, steps: [], tip: '' }; }

  // ---------- Antrenman ----------
  const doneSets = (it) => (it.sets || []).filter((s) => s.done);
  function sortedSessions() { return S.sessions.slice().sort((a, b) => (a.start < b.start ? 1 : -1)); }
  function lastEntry(exId, excludeId) {
    for (const s of sortedSessions()) {
      if (s.id === excludeId) continue;
      const it = s.items.find((i) => i.ex === exId && doneSets(i).length);
      if (it) return { session: s, item: it };
    }
    return null;
  }

  function suggestion(exId, tgt) {
    const e = ex(exId);
    if (e.type === 'cardio') return null;
    const last = lastEntry(exId);
    if (!last) return null;
    const ds = doneSets(last.item);
    const inc = tgt.inc != null ? tgt.inc : e.inc;
    const work = ds.slice(0, tgt.sets);
    const hit = work.length >= tgt.sets && work.every((s) => (s.reps || 0) >= tgt.max);
    const topKg = Math.max(0, ...ds.map((s) => s.kg || 0));
    if (e.type === 'time') {
      const best = Math.max(...ds.map((s) => s.reps || 0));
      return hit ? { up: true, kg: null, reps: best + (inc || 5), text: `Geçen sefer hedefe ulaştın. Bu sefer ${best + (inc || 5)} sn dene.` }
        : { up: false, kg: null, text: 'Aynı süreyi hedefle, formu koru.' };
    }
    if (hit) {
      if (inc > 0) return { up: true, kg: round2(topKg + inc), text: `Geçen sefer tüm setlerde ${tgt.max} tekrar yaptın. Önerilen: ${fmt(round2(topKg + inc))} kg.` };
      return { up: true, kg: topKg, text: 'Hedefi aştın. Hareketi zorlaştır ya da tekrarları artır.' };
    }
    return { up: false, kg: topKg, text: e.type === 'bodyweight' && !topKg ? 'Geçen seferki tekrarları geçmeye çalış.' : `${fmt(topKg)} kg ile devam. Her sette ${tgt.max} tekrara ulaşınca artış önereceğim.` };
  }
  const round2 = (n) => Math.round(n * 100) / 100;
  function fmt(n, dec) {
    if (n == null || n === '' || isNaN(n)) return '';
    const d = dec == null ? (Math.round(n) === n ? 0 : (Math.round(n * 10) === n * 10 ? 1 : 2)) : dec;
    return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function startWorkout(dayIdx) {
    const day = S.program.days[dayIdx];
    if (!day) return null;
    const items = day.items.map((p) => {
      const e = ex(p.ex);
      const tgt = { sets: p.sets, min: p.min, max: p.max, rest: p.rest, note: p.note || '', inc: p.inc != null ? p.inc : e.inc };
      const sug = suggestion(p.ex, tgt);
      const last = lastEntry(p.ex);
      const prev = last ? doneSets(last.item).map((s) => ({ kg: s.kg, reps: s.reps })) : [];
      const sets = [];
      for (let i = 0; i < p.sets; i++) {
        const pv = prev[i] || prev[prev.length - 1];
        sets.push({ kg: sug && sug.kg != null ? sug.kg : (pv && pv.kg != null ? pv.kg : null), reps: null, done: false });
      }
      return { ex: p.ex, tgt, sug, prev, sets };
    });
    S.active = { id: uid(), day: day.id, dayIdx, name: day.name, start: new Date().toISOString(), items, rest: null };
    setDayType(dkey(), 'train', true);
    save();
    return S.active;
  }

  function finishWorkout() {
    const a = S.active;
    if (!a) return null;
    const items = a.items.map((it) => ({ ex: it.ex, tgt: it.tgt, sets: doneSets(it).map((s) => ({ kg: s.kg, reps: s.reps, done: true })) })).filter((it) => it.sets.length);
    if (!items.length) { S.active = null; save(); return null; }
    // Rekorlar
    const prs = [];
    items.forEach((it) => {
      const e = ex(it.ex);
      if (e.type !== 'weight') return;
      let prevBest = 0;
      S.sessions.forEach((s) => s.items.forEach((x) => { if (x.ex === it.ex) x.sets.forEach((st) => { prevBest = Math.max(prevBest, e1rm(st.kg, st.reps)); }); }));
      const best = it.sets.reduce((m, st) => Math.max(m, e1rm(st.kg, st.reps)), 0);
      const top = it.sets.reduce((m, st) => (e1rm(st.kg, st.reps) > e1rm(m.kg, m.reps) ? st : m), it.sets[0]);
      if (prevBest > 0 && best > prevBest + 0.01) prs.push({ ex: it.ex, kg: top.kg, reps: top.reps });
    });
    const sess = { id: a.id, day: a.day, name: a.name, start: a.start, end: new Date().toISOString(), items, prs };
    S.sessions.push(sess);
    const n = S.program.days.length;
    if (n) S.settings.nextIdx = (a.dayIdx + 1) % n;
    S.active = null;
    save();
    return sess;
  }

  function sessionStats(s) {
    let sets = 0, vol = 0;
    s.items.forEach((it) => { const e = ex(it.ex); it.sets.forEach((st) => { if (!st.done && st.done !== undefined) return; sets++; if (e.type === 'weight') vol += (st.kg || 0) * (st.reps || 0); }); });
    const mins = s.end ? Math.max(1, Math.round((new Date(s.end) - new Date(s.start)) / 60000)) : 0;
    return { sets, vol: Math.round(vol), mins };
  }

  function weekCounts(n) {
    const out = [];
    const ws = weekStart(dkey());
    for (let i = n - 1; i >= 0; i--) {
      const start = addDays(ws, -7 * i), end = addDays(start, 7);
      const c = S.sessions.filter((s) => { const k = dkey(s.start); return k >= start && k < end; }).length;
      out.push({ start, count: c });
    }
    return out;
  }

  function exHistory(exId) {
    const e = ex(exId);
    return S.sessions.slice().sort((a, b) => (a.start < b.start ? -1 : 1)).map((s) => {
      const it = s.items.find((i) => i.ex === exId);
      if (!it || !it.sets.length) return null;
      const top = Math.max(...it.sets.map((st) => (e.type === 'weight' ? st.kg || 0 : st.reps || 0)));
      const best = Math.max(...it.sets.map((st) => e1rm(st.kg, st.reps)));
      return { date: dkey(s.start), top, e1rm: Math.round(best * 10) / 10, sets: it.sets };
    }).filter(Boolean);
  }

  // ---------- Beslenme ----------
  function dayLog(k) { return S.nut.days[k] || { items: [], type: null, steps: null }; }
  function ensureDay(k) { if (!S.nut.days[k]) S.nut.days[k] = { items: [], type: null, steps: null }; return S.nut.days[k]; }
  function dayType(k) {
    const d = S.nut.days[k];
    if (d && d.type) return d.type;
    if (S.sessions.some((s) => dkey(s.start) === k)) return 'train';
    if (S.active && dkey(S.active.start) === k) return 'train';
    return 'rest';
  }
  function setDayType(k, t, auto) {
    const d = ensureDay(k);
    if (auto && d.typeManual) return;
    d.type = t; if (!auto) d.typeManual = true;
  }
  function target(k) { const t = S.nut.targets[dayType(k)]; return Object.assign({ kcal: kcal(t.p, t.c, t.f) }, t); }
  function totals(k) {
    const t = { p: 0, c: 0, f: 0 };
    dayLog(k).items.forEach((i) => { t.p += i.p; t.c += i.c; t.f += i.f; });
    t.kcal = kcal(t.p, t.c, t.f);
    return t;
  }
  function addFoodEntry(k, entry) {
    const d = ensureDay(k);
    d.items.push(Object.assign({ id: uid(), t: Date.now() }, entry));
    if (entry.foodId) { const f = S.nut.foods.find((x) => x.id === entry.foodId); if (f) f.used = Date.now(); }
    save();
  }
  function foodMacros(f, g) { const k = g / 100; return { p: round1(f.p * k), c: round1(f.c * k), f: round1(f.f * k) }; }
  const round1 = (n) => Math.round(n * 10) / 10;

  function weightAvg(k, span) {
    span = span || 7;
    const vals = [];
    for (let i = 0; i < span; i++) { const w = S.nut.weights[addDays(k, -i)]; if (w) vals.push(w); }
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  }
  function windowAvg(endKey, len) {
    const vals = [];
    for (let i = 0; i < len; i++) { const w = S.nut.weights[addDays(endKey, -i)]; if (w) vals.push(w); }
    return { n: vals.length, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
  }
  // 14 günde bir: son 7 gün ortalaması ile önceki 7 gün ortalaması karşılaştırılır.
  function adjustCheck() {
    const today = dkey();
    const n = S.nut;
    const since = n.lastAdjust || n.start;
    if (daysBetween(since, today) < 14) return { state: 'wait', days: 14 - daysBetween(since, today) };
    if (n.snooze && daysBetween(n.snooze, today) < 7) return { state: 'wait', days: 7 - daysBetween(n.snooze, today) };
    const a = windowAvg(today, 7), b = windowAvg(addDays(today, -7), 7);
    if (a.n < 4 || b.n < 4) return { state: 'data', need: 'Öneri için son iki haftanın her birinde en az 4 tartı kaydı gerekli.' };
    const rate = a.avg - b.avg;
    if (rate > -0.2) return { state: 'suggest', delta: -150, rate, text: `Son hafta ortalama kilon ${fmt(Math.abs(rate), 1)} kg ${rate > 0 ? 'arttı' : 'azaldı'}. Hedef haftada 0,3 ile 0,7 kg kayıp. Günlük kaloriyi 150 kcal azaltmayı öneriyorum (karbonhidrattan 40 g).` };
    if (rate < -1.0) return { state: 'suggest', delta: 150, rate, text: `Son hafta ortalama ${fmt(Math.abs(rate), 1)} kg kaybettin. Bu hızlı; kas kaybını önlemek için günlük kaloriyi 150 kcal artırmayı öneriyorum (karbonhidrata 40 g).` };
    return { state: 'ok', rate, text: `Haftalık değişim ${fmt(rate, 1)} kg. Hedef aralıktasın, değişiklik gerekmiyor.` };
  }
  function applyAdjust(delta) {
    const g = Math.round(delta / 4 / 5) * 5;
    ['train', 'rest'].forEach((t) => { S.nut.targets[t].c = Math.max(50, S.nut.targets[t].c + g); });
    S.nut.lastAdjust = dkey(); S.nut.snooze = null; save();
  }

  function calcTargets(pr) {
    const bmr = 10 * pr.weight + 6.25 * pr.height - 5 * pr.age + (pr.sex === 'f' ? -161 : 5);
    const tdee = bmr * pr.activity;
    const avg = tdee - pr.deficit;
    const diff = 370;
    const trainK = avg + (3 / 7) * diff, restK = avg - (4 / 7) * diff;
    const p = r5(2 * pr.weight);
    const ft = r5(0.8 * pr.weight), fr = r5(0.95 * pr.weight);
    const ct = r5((trainK - 4 * p - 9 * ft) / 4), cr = r5((restK - 4 * p - 9 * fr) / 4);
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), avg: Math.round(avg), train: { p, c: ct, f: ft }, rest: { p, c: cr, f: fr } };
  }

  window.Store = {
    load, save, get S() { return S; }, replaceAll, exportObj, validBackup, defaults,
    uid, dkey, parseKey, addDays, daysBetween, weekStart, kcal, e1rm, fmt, round1,
    allEx, ex, doneSets, sortedSessions, lastEntry, suggestion, startWorkout, finishWorkout, sessionStats, weekCounts, exHistory,
    dayLog, ensureDay, dayType, setDayType, target, totals, addFoodEntry, foodMacros, weightAvg, adjustCheck, applyAdjust, calcTargets,
  };
})();
