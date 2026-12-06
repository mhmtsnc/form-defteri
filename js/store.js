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
      settings: { sound: true, vibrate: true, wake: true, autoDeduct: true, nextIdx: 0, lastBackup: null },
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
        used: {},
        waist: {},
      },
      pantry: [],
      shop: { items: [], day: 6, time: '10:00' },
      meals: [],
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
      S.shop = Object.assign(defaults().shop, d.shop || {});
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

  function buildItem(p) {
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
  }
  function defaultPlanItem(exId) {
    const e = ex(exId);
    if (e.type === 'cardio') return { ex: exId, sets: 1, min: 10, max: 10, rest: 0, note: '' };
    if (e.type === 'time') return { ex: exId, sets: 3, min: 30, max: 45, rest: 60, note: '' };
    return { ex: exId, sets: 3, min: 8, max: 12, rest: 90, note: '' };
  }
  // dayIdx: program günü; -1: serbest antrenman; opts.items: hazır liste (geçmişten tekrar)
  function startWorkout(dayIdx, opts) {
    opts = opts || {};
    const day = dayIdx >= 0 ? S.program.days[dayIdx] : null;
    if (dayIdx >= 0 && !day) return null;
    const plan = opts.items || (day ? day.items : []);
    S.active = { id: uid(), day: day ? day.id : 'S', dayIdx, name: opts.name || (day ? day.name : 'Serbest antrenman'), start: new Date().toISOString(), items: plan.map(buildItem), rest: null };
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
    if (n && a.dayIdx >= 0) S.settings.nextIdx = (a.dayIdx + 1) % n;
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
    const e = Object.assign({ id: uid(), t: Date.now() }, entry);
    if (entry.foodId) {
      const f = S.nut.foods.find((x) => x.id === entry.foodId);
      if (f) f.used = Date.now(); else S.nut.used[entry.foodId] = Date.now();
      if (S.settings.autoDeduct !== false && entry.g) e.ded = deduct(entry.foodId, entry.g);
    }
    d.items.push(e);
    save();
    return e;
  }
  function removeFoodEntry(k, id) {
    const d = ensureDay(k);
    const e = d.items.find((x) => x.id === id);
    if (e && e.ded) e.ded.forEach((x) => { const p = S.pantry.find((q) => q.id === x.pid); if (p) p.qty = round1(p.qty + x.g); });
    d.items = d.items.filter((x) => x.id !== id);
    save();
  }
  // Kilerden düş: son tüketim tarihi en yakın olandan başlar.
  function deduct(foodId, g) {
    const list = S.pantry.filter((p) => p.foodId === foodId && p.qty > 0).sort((a, b) => (a.exp || '9999') < (b.exp || '9999') ? -1 : 1);
    const out = []; let left = g;
    for (const p of list) { if (left <= 0) break; const take = Math.min(p.qty, left); p.qty = round1(p.qty - take); left -= take; out.push({ pid: p.id, g: take }); }
    return out;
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
    const ad = adaptive();
    if (ad.ok) {
      const cur = avgTarget(), want = ad.tdee - (n.profile.deficit || 0);
      let delta = Math.round((want - cur) / 50) * 50; delta = Math.max(-300, Math.min(300, delta));
      const base = `Son 14 günde ortalama ${fmt(ad.intake)} kcal yedin, kilon haftada ${fmt(Math.abs(ad.rate), 1)} kg ${ad.rate > 0 ? 'arttı' : 'azaldı'}. Buna göre gerçek günlük harcaman yaklaşık ${fmt(ad.tdee)} kcal.`;
      if (Math.abs(delta) >= 100) return { state: 'suggest', delta, rate: ad.rate, tdee: ad.tdee, text: `${base} Günde ${fmt(n.profile.deficit)} kcal açık için ortalama hedefi ${delta > 0 ? '+' : ''}${delta} kcal değiştirmeyi öneriyorum (${delta > 0 ? 'karbonhidrata eklenerek' : 'karbonhidrattan düşülerek'}).` };
      return { state: 'ok', rate: ad.rate, tdee: ad.tdee, text: `${base} Hedeflerin buna uygun, değişiklik gerekmiyor.` };
    }
    const a = windowAvg(today, 7), b = windowAvg(addDays(today, -7), 7);
    if (a.n < 4 || b.n < 4) return { state: 'data', need: 'Öneri için son iki haftanın her birinde en az 4 tartı kaydı gerekli. Öğünlerini de düzenli girersen öneri yediklerine göre daha isabetli olur.' };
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


  // ---------- Besin listesi (kullanıcı + temel liste) ----------
  const BASE = (window.BASE_FOODS || []).map((r) => ({ id: 'u' + r[7], name: r[0], p: r[1], c: r[2], f: r[3], cat: r[4], unit: r[5], ug: r[6], base: true }));
  function food(id) { return (S.nut.foods.find((f) => f.id === id)) || BASE.find((f) => f.id === id) || null; }
  function allFoods() {
    const names = new Set(S.nut.foods.map((f) => f.name.toLocaleLowerCase('tr')));
    return S.nut.foods.concat(BASE.filter((b) => !names.has(b.name.toLocaleLowerCase('tr'))));
  }
  function foodUsed(f) { return f.used || S.nut.used[f.id] || 0; }

  // ---------- Kiler ve haftalık ihtiyaç ----------
  function stockOf(foodId) { return S.pantry.filter((p) => p.foodId === foodId).reduce((a, p) => a + (p.qty || 0), 0); }
  function addPantry(foodId, name, g, exp) {
    const ex0 = S.pantry.find((p) => p.foodId && p.foodId === foodId && (p.exp || '') === (exp || ''));
    if (ex0) ex0.qty = round1(ex0.qty + g);
    else S.pantry.push({ id: uid(), foodId, name, qty: round1(g), min: 0, exp: exp || null });
    save();
  }
  function mealMacros(m) {
    const t = { p: 0, c: 0, f: 0 };
    m.items.forEach((it) => { const f = food(it.foodId); if (!f) return; const x = foodMacros(f, it.g); t.p += x.p; t.c += x.c; t.f += x.f; });
    t.kcal = kcal(t.p, t.c, t.f); return t;
  }
  function planWeek() {
    const need = {}; const t = { p: 0, c: 0, f: 0 };
    S.meals.forEach((m) => {
      const n = m.perWeek || 0; if (!n) return;
      m.items.forEach((it) => { need[it.foodId] = (need[it.foodId] || 0) + it.g * n; });
      const mm = mealMacros(m); t.p += mm.p * n; t.c += mm.c * n; t.f += mm.f * n;
    });
    const day = { p: t.p / 7, c: t.c / 7, f: t.f / 7 }; day.kcal = kcal(day.p, day.c, day.f);
    const T = S.nut.targets; const tgt = { p: (4 * T.train.p + 3 * T.rest.p) / 7, c: (4 * T.train.c + 3 * T.rest.c) / 7, f: (4 * T.train.f + 3 * T.rest.f) / 7 };
    tgt.kcal = kcal(tgt.p, tgt.c, tgt.f);
    return { need, day, tgt };
  }
  // Alınacaklar: haftalık plan ihtiyacı + en az stok - mevcut stok
  function buyList() {
    const { need } = planWeek();
    const ids = new Set(Object.keys(need));
    S.pantry.forEach((p) => { if (p.foodId && p.min > 0) ids.add(p.foodId); });
    const out = [];
    ids.forEach((id) => {
      const f = food(id); if (!f) return;
      const min = S.pantry.filter((p) => p.foodId === id).reduce((m, p) => Math.max(m, p.min || 0), 0);
      const stock = stockOf(id);
      const want = (need[id] || 0) + min - stock;
      if (want <= 0.5) return;
      let buy;
      if (f.pkg) buy = Math.ceil(want / f.pkg) * f.pkg;
      else if (f.unit && f.ug) buy = Math.ceil(want / f.ug) * f.ug;
      else buy = Math.ceil(want / 50) * 50;
      out.push({ foodId: id, name: f.name, need: Math.round(need[id] || 0), stock: Math.round(stock), min, buy: Math.round(buy), cat: f.cat || 'Diğer' });
    });
    return out.sort((a, b) => (a.cat + a.name).localeCompare(b.cat + b.name, 'tr'));
  }

  // ---------- Akıllı harcama tahmini ----------
  // Son 14 günde yenen ortalama kalori ile tartı eğilimini karşılaştırır (1 kg ≈ 7700 kcal).
  function adaptive() {
    const today = dkey();
    let kc = 0, n = 0;
    for (let i = 1; i <= 14; i++) { const k = addDays(today, -i); if (dayLog(k).items.length >= 2) { kc += totals(k).kcal; n++; } }
    if (n < 10) return { ok: false, n };
    const a = windowAvg(addDays(today, -1), 7), b = windowAvg(addDays(today, -8), 7);
    if (a.n < 4 || b.n < 4) return { ok: false, n, weights: false };
    const rate = a.avg - b.avg;
    const tdee = Math.round(kc / n - (rate / 7) * 7700);
    return { ok: true, tdee, intake: Math.round(kc / n), rate, n };
  }
  function avgTarget() { const T = S.nut.targets; return Math.round((4 * kcal(T.train.p, T.train.c, T.train.f) + 3 * kcal(T.rest.p, T.rest.c, T.rest.f)) / 7); }

  // ---------- Haftalık özet ----------
  function weekSummary(ws) {
    const we = addDays(ws, 7);
    const sess = S.sessions.filter((x) => { const k = dkey(x.start); return k >= ws && k < we; });
    let kc = 0, p = 0, n = 0;
    for (let i = 0; i < 7; i++) { const k = addDays(ws, i); if (dayLog(k).items.length) { const t = totals(k); kc += t.kcal; p += t.p; n++; } }
    const w = windowAvg(addDays(ws, 6), 7);
    const waists = Object.keys(S.nut.waist).filter((k) => k >= ws && k < we).sort();
    return { ws, workouts: sess.length, kcal: n ? Math.round(kc / n) : null, p: n ? Math.round(p / n) : null, days: n, w: w.avg, waist: waists.length ? S.nut.waist[waists[waists.length - 1]] : null };
  }

  window.Store = {
    load, save, get S() { return S; }, replaceAll, exportObj, validBackup, defaults,
    uid, dkey, parseKey, addDays, daysBetween, weekStart, kcal, e1rm, fmt, round1,
    allEx, ex, doneSets, sortedSessions, lastEntry, suggestion, startWorkout, buildItem, defaultPlanItem, finishWorkout, sessionStats, weekCounts, exHistory,
    dayLog, ensureDay, dayType, setDayType, target, totals, addFoodEntry, removeFoodEntry, foodMacros, food, allFoods, foodUsed, stockOf, addPantry, mealMacros, planWeek, buyList, adaptive, avgTarget, weekSummary, windowAvg, weightAvg, adjustCheck, applyAdjust, calcTargets,
  };
})();
