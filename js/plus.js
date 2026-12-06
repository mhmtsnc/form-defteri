/* Form Defteri: Mutfak (haftalık plan, kiler, alışveriş), barkod, haftalık özet. */
(function () {
  'use strict';
  const U = window.UI; const St = U.St; const S = U.S;
  const { $, esc, fmt, num, I, sheet, closeSheet, confirmBox, top, toast, save, go, buzz } = U;
  const view = () => $('#view');
  const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  window.TABMAP = { mutfak: 'mutfak' };

  // ---------- Yardımcılar ----------
  function qtyTxt(foodId, g) {
    const f = St.food(foodId);
    g = Math.round(g || 0);
    if (f && f.unit && f.ug) { const n = Math.round((g / f.ug) * 10) / 10; return `${fmt(n)} ${esc(f.unit)} (${fmt(g)} g)`; }
    return g >= 1000 ? fmt(Math.round(g / 100) / 10) + ' kg' : fmt(g) + ' g';
  }
  const daysTo = (k) => St.daysBetween(St.dkey(), k);
  function expBadge(exp) {
    if (!exp) return '';
    const d = daysTo(exp);
    if (d < 0) return `<span class="pill bad">Tarihi geçti</span>`;
    if (d <= 2) return `<span class="pill warn">${d === 0 ? 'Bugün' : d + ' gün'}</span>`;
    const dd = St.parseKey(exp); return `<span class="pill">${dd.getDate()} ${U.AY3[dd.getMonth()]}</span>`;
  }
  function macroLine(m) { return `<span class="p">P ${fmt(Math.round(m.p))}</span> · <span class="c">K ${fmt(Math.round(m.c))}</span> · <span class="f">Y ${fmt(Math.round(m.f))}</span> · ${fmt(St.kcal(m.p, m.c, m.f))} kcal`; }

  // ---------- Besin seçici (arama + barkod) ----------
  function foodListHtml(q) {
    const ql = (q || '').toLocaleLowerCase('tr');
    const list = St.allFoods().filter((x) => !ql || x.name.toLocaleLowerCase('tr').includes(ql))
      .sort((a, b) => St.foodUsed(b) - St.foodUsed(a) || a.name.localeCompare(b.name, 'tr')).slice(0, 80);
    return list.length ? list.map((x) => `<button class="li" data-food="${x.id}"><div class="grow"><b>${esc(x.name)}</b><div class="mac tnum">100 g: <span class="p">P ${fmt(x.p)}</span> · <span class="c">K ${fmt(x.c)}</span> · <span class="f">Y ${fmt(x.f)}</span> · ${fmt(St.kcal(x.p, x.c, x.f))} kcal${x.base ? ' · <span class="dim">' + esc(x.cat) + '</span>' : ''}</div></div><span class="chev">${I.chev}</span></button>`).join('')
      : `<div class="empty sm">Bulunamadı. Barkod okutabilir ya da yeni besin tanımlayabilirsin.</div>`;
  }
  // onPick(food, sheetEl) ; extraTop: html
  function pickerSheet(title, onPick, extraTop) {
    const sh = sheet(`<h2>${esc(title)}</h2><div class="row"><input class="inp grow" id="fq" placeholder="Ara: tavuk, yulaf, muz..." autocomplete="off"><button class="iconbtn big" data-scan aria-label="Barkod okut">${I.scan}</button></div>
      ${extraTop || ''}<div class="list" id="fl">${foodListHtml('')}</div><a class="btn ghost" href="#/besinler/yeni">${I.plus} Yeni besin tanımla</a>`);
    $('#fq', sh).oninput = (e) => { $('#fl', sh).innerHTML = foodListHtml(e.target.value); };
    sh.addEventListener('click', (e) => {
      if (e.target.closest('[data-scan]')) { closeSheet(); scan((f) => onPick(f, null)); return; }
      const b = e.target.closest('[data-food]'); if (!b) return;
      onPick(St.food(b.dataset.food), sh);
    });
    return sh;
  }
  // Beslenme: besin ekle
  function foodSheet(k) {
    const meals = S().meals;
    const extra = meals.length ? `<div><div class="label" style="margin-bottom:8px">Öğünlerim, tek dokunuşla</div><div class="chips">${meals.map((m) => `<button class="chip add" data-meal="${m.id}">${I.plus}${esc(m.name)} · ${fmt(St.mealMacros(m).kcal)} kcal</button>`).join('')}</div></div>` : '';
    const sh = pickerSheet('Besin ekle', (f, el) => {
      if (!el) { el = sheet('<div></div>'); }
      U.amountStep(el, f, k);
    }, extra);
    sh.addEventListener('click', (e) => {
      const m = e.target.closest('[data-meal]'); if (!m) return;
      const meal = S().meals.find((x) => x.id === m.dataset.meal);
      meal.items.forEach((it) => { const f = St.food(it.foodId); if (f) St.addFoodEntry(k, Object.assign({ name: f.name, g: it.g, foodId: f.id }, St.foodMacros(f, it.g))); });
      buzz(15); closeSheet(); toast(`${meal.name} eklendi`); U.renderNutrition();
    });
  }
  // Genel: besin + miktar seç
  function pickFoodAmount(title, cb) {
    pickerSheet(title, (f, el) => { if (!el) el = sheet('<div></div>'); U.amountStep(el, f, cb); });
  }

  // ---------- Barkod ----------
  let stream = null;
  function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
  function scan(cb) {
    const can = 'BarcodeDetector' in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    const sh = sheet(`<h2>Barkod okut</h2>${can ? `<div class="cam"><video id="cv" playsinline muted></video><div class="aim"></div></div><p class="mu sm center" id="cst">Barkodu çerçevenin içine getir.</p>` : '<p class="mu sm">Bu tarayıcı kamerayla barkod okumayı desteklemiyor. Barkod numarasını elle yazabilirsin.</p>'}
      <div class="row"><input class="inp grow tnum" id="bc" inputmode="numeric" placeholder="Barkod numarası"><button class="btn sm pri" id="bgo">Ara</button></div>`);
    const prevClose = U.closeSheet;
    let done = false;
    const finish = (code) => { if (done) return; done = true; stopCam(); buzz(40); lookup(code, cb); };
    $('#bgo', sh).onclick = () => { const c = $('#bc', sh).value.replace(/\D/g, ''); if (c.length < 6) { toast('Geçerli bir barkod yaz.'); return; } finish(c); };
    const obs = new MutationObserver(() => { if (!document.body.contains(sh)) { stopCam(); done = true; obs.disconnect(); } });
    obs.observe(document.body, { childList: true });
    if (!can) return;
    (async () => {
      try {
        const fm = await BarcodeDetector.getSupportedFormats();
        const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'].filter((x) => fm.includes(x)) });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        const v = $('#cv', sh); v.srcObject = stream; await v.play();
        const loop = async () => {
          if (done || !stream) return;
          try { const r = await det.detect(v); if (r.length) { finish(r[0].rawValue); return; } } catch (e) { /* kare atla */ }
          setTimeout(loop, 180);
        };
        loop();
      } catch (e) {
        const st = $('#cst', sh); if (st) st.textContent = 'Kamera açılamadı. İzin verilmediyse tarayıcı ayarlarından kamera iznini aç ya da numarayı elle yaz.';
      }
    })();
    void prevClose;
  }
  async function lookup(code, cb) {
    const local = S().nut.foods.find((f) => f.barcode === code);
    if (local) { closeSheet(); toast(local.name); cb(local); return; }
    const sh = sheet(`<h2>Ürün aranıyor</h2><p class="mu">Barkod ${esc(code)} Open Food Facts'te aranıyor...</p>`);
    let prod = null, err = null;
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_pl,product_name_en,product_name_tr,brands,nutriments,product_quantity,quantity`, { signal: ctl.signal });
      clearTimeout(t);
      const j = await r.json();
      if (j && j.status === 1 && j.product) prod = j.product;
    } catch (e) { err = e; }
    if (!document.body.contains(sh)) return;
    const n = (prod && prod.nutriments) || {};
    const name = prod ? [prod.product_name_tr || prod.product_name || prod.product_name_pl || prod.product_name_en || '', prod.brands ? '(' + String(prod.brands).split(',')[0].trim() + ')' : ''].join(' ').trim() : '';
    const val = (x) => (x == null || isNaN(x) ? '' : fmt(Math.round(Number(x) * 10) / 10));
    $('.in', sh).innerHTML = `<h2>${prod ? 'Ürün bulundu' : 'Ürün bulunamadı'}</h2>
      <p class="mu sm">${prod ? 'Değerler Open Food Facts gönüllülerince girildi. Paketteki etiketle karşılaştır, gerekirse düzelt.' : err ? 'İnternet bağlantısı yok ya da yanıt gelmedi. Değerleri paketin etiketinden girebilirsin.' : 'Bu barkod veritabanında yok. Değerleri paketin etiketinden girebilirsin; bir dahaki sefere telefonun hatırlar.'}</p>
      <label class="field"><span>Ad</span><input class="inp" id="pn" value="${esc(name)}" placeholder="Ürün adı"></label>
      <div class="label">100 g için</div>
      <div class="grid3"><label class="field"><span>Protein g</span><input class="inp tnum" id="pp" inputmode="decimal" value="${val(n.proteins_100g)}"></label><label class="field"><span>Karb. g</span><input class="inp tnum" id="pc" inputmode="decimal" value="${val(n.carbohydrates_100g)}"></label><label class="field"><span>Yağ g</span><input class="inp tnum" id="pf" inputmode="decimal" value="${val(n.fat_100g)}"></label></div>
      <label class="field"><span>Paket boyutu (g)</span><input class="inp tnum" id="pk" inputmode="decimal" value="${prod && prod.product_quantity ? val(prod.product_quantity) : ''}"></label>
      <button class="btn pri" id="psave">Kaydet ve devam et</button>`;
    $('#psave', sh).onclick = () => {
      const nm = $('#pn', sh).value.trim(); const p = num($('#pp', sh).value), c = num($('#pc', sh).value), f = num($('#pf', sh).value);
      if (!nm) { toast('Ad gir.'); return; }
      if (p == null || c == null || f == null) { toast('Protein, karbonhidrat ve yağ değerlerini gir.'); return; }
      const food = { id: St.uid(), name: nm, p, c, f, unit: '', ug: 0, pkg: num($('#pk', sh).value) || 0, barcode: code, src: prod ? 'Open Food Facts' : 'Etiket' };
      S().nut.foods.push(food); save(); closeSheet(); cb(food);
    };
  }

  // ---------- Mutfak sayfası ----------
  function seg(on) {
    return `<div class="seg segl" style="margin-bottom:14px"><a href="#/mutfak/plan" class="${on === 'plan' ? 'on' : ''}">Plan</a><a href="#/mutfak/kiler" class="${on === 'kiler' ? 'on' : ''}">Kiler</a><a href="#/mutfak/liste" class="${on === 'liste' ? 'on' : ''}">Alışveriş</a></div>`;
  }
  U.routes.mutfak = (args) => {
    const t = args[0] || 'plan';
    if (t === 'ogun') return mealEditor(args[1]);
    if (t === 'kiler') return renderPantry();
    if (t === 'liste') return renderShop();
    return renderPlan();
  };

  // ===== Plan =====
  function cmpRow(lbl, v, t, unit) {
    const d = Math.round(v - t); const pct = t ? Math.abs(d) / t : 0;
    const cls = pct <= 0.05 ? 'ok' : pct <= 0.12 ? 'warn' : 'bad';
    return `<div class="cmp"><span>${lbl}</span><b class="tnum">${fmt(Math.round(v))}${unit}</b><span class="mu tnum">/ ${fmt(Math.round(t))}${unit}</span><span class="tag ${cls} tnum">${d > 0 ? '+' : ''}${fmt(d)}</span></div>`;
  }
  function renderPlan() {
    const meals = S().meals;
    const pw = St.planWeek();
    let h = top('Mutfak', 'Haftalık plan, kiler ve alışveriş') + seg('plan');
    h += '<div class="stack">';
    if (!meals.length) {
      h += `<div class="card hero stack"><h2>Yeme alışkanlığını tanımla</h2><p class="mu sm">Sık yediğin öğünleri ve haftada kaç kez yediğini gir. Uygulama bunu makro hedeflerinle karşılaştırır, haftalık ne kadar alman gerektiğini hesaplar ve kilerdekileri düşerek alışveriş listesini çıkarır.</p>
        <button class="btn pri" data-act="sample">Hedeflerime göre örnek plan oluştur</button><a class="btn" href="#/mutfak/ogun/yeni">${I.plus} Kendi öğünümü ekle</a></div>`;
    } else {
      h += `<div class="card"><div class="row"><div class="label grow">Plan, günlük ortalama</div><span class="mu xs">hedef: haftalık ortalama</span></div>
        <div class="stack" style="gap:6px;margin-top:10px">${cmpRow('Kalori', pw.day.kcal, pw.tgt.kcal, '')}${cmpRow('Protein', pw.day.p, pw.tgt.p, ' g')}${cmpRow('Karbonhidrat', pw.day.c, pw.tgt.c, ' g')}${cmpRow('Yağ', pw.day.f, pw.tgt.f, ' g')}</div>
        <p class="mu xs" style="margin-top:10px">${Math.abs(pw.day.kcal - pw.tgt.kcal) <= pw.tgt.kcal * 0.05 ? 'Planın hedeflerine uygun.' : 'Öğünlerdeki gramları ya da haftalık tekrar sayısını değiştirerek hedefe yaklaşabilirsin.'}</p></div>`;
      h += meals.map((m) => { const mm = St.mealMacros(m); return `<div class="card meal"><a class="row" href="#/mutfak/ogun/${m.id}" style="text-decoration:none;color:inherit"><div class="grow"><b>${esc(m.name)}</b><p class="mac tnum">${macroLine(mm)}</p><p class="mu xs">${m.items.map((it) => { const f = St.food(it.foodId); return f ? esc(f.name) + ' ' + fmt(it.g) + ' g' : ''; }).filter(Boolean).join(' · ') || 'Boş öğün'}</p></div>${I.chev}</a>
        <div class="row stepper"><span class="mu sm grow">Haftada</span><button class="rb" data-act="pw" data-id="${m.id}" data-d="-1" aria-label="Azalt">−</button><b class="tnum">${m.perWeek} kez</b><button class="rb" data-act="pw" data-id="${m.id}" data-d="1" aria-label="Artır">+</button></div></div>`; }).join('');
      h += `<a class="btn" href="#/mutfak/ogun/yeni">${I.plus} Yeni öğün</a><a class="btn pri" href="#/mutfak/liste">${I.cart} Bu plana göre alışveriş listesi</a>`;
    }
    h += '</div>';
    view().innerHTML = h;
    view().onclick = (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'pw') { const m = S().meals.find((x) => x.id === b.dataset.id); m.perWeek = Math.max(0, Math.min(21, (m.perWeek || 0) + Number(b.dataset.d))); save(); renderPlan(); }
      if (b.dataset.act === 'sample') { samplePlan(); save(); toast('Örnek plan oluşturuldu'); renderPlan(); }
    };
  }
  function findFood(names) {
    const all = St.allFoods();
    for (const n of names) { const f = all.find((x) => x.name === n); if (f) return f.id; }
    return null;
  }
  function samplePlan() {
    const M = (name, perWeek, items) => ({ id: St.uid(), name, perWeek, items: items.map(([names, g]) => ({ foodId: findFood(names), g })).filter((x) => x.foodId) });
    S().meals = [
      M('Kahvaltı', 7, [[['Yulaf ezmesi'], 70], [['Süzme yoğurt (yağsız)'], 200], [['Muz'], 120], [['Yumurta'], 110]]),
      M('Öğle: tavuk ve pirinç', 7, [[['Tavuk göğsü (çiğ)'], 180], [['Pirinç (çiğ)', 'Pirinç, beyaz (çiğ)'], 80], [['Zeytinyağı'], 15], [['Domates'], 150], [['Salatalık'], 150]]),
      M('Akşam: kıyma ve patates', 7, [[['Dana kıyma (%10 yağlı)', 'Dana kıyma %10 yağlı (çiğ)'], 150], [['Patates (çiğ)'], 250], [['Brokoli'], 150]]),
      M('Ara öğün', 7, [[['Whey protein (ortalama)', 'Whey protein tozu'], 30], [['Badem'], 25], [['Elma'], 180]]),
    ];
  }
  function mealEditor(id) {
    const isNew = id === 'yeni';
    let m = isNew ? null : S().meals.find((x) => x.id === id);
    if (!isNew && !m) { go('#/mutfak/plan'); return; }
    if (isNew) { m = { id: St.uid(), name: 'Yeni öğün', perWeek: 7, items: [] }; S().meals.push(m); save(); location.replace('#/mutfak/ogun/' + m.id); return; }
    const mm = St.mealMacros(m);
    let h = top(m.name, 'Öğün', '#/mutfak/plan');
    h += `<div class="stack"><label class="field"><span>Öğün adı</span><input class="inp" id="mn" value="${esc(m.name)}"></label>
      <div class="card"><div class="row"><div class="big tnum" style="font-size:30px">${fmt(mm.kcal)}</div><span class="mu">kcal</span></div><p class="mac tnum" style="margin-top:6px">${macroLine(mm)}</p></div>
      <div class="card list" style="padding:0 16px">${m.items.length ? m.items.map((it, i) => { const f = St.food(it.foodId); if (!f) return ''; const x = St.foodMacros(f, it.g); return `<div class="li"><button class="grow" data-act="g" data-i="${i}" style="background:none;border:0;text-align:left;padding:0;color:inherit"><b>${esc(f.name)}</b><p class="mu sm tnum">${qtyTxt(f.id, it.g)} · ${fmt(St.kcal(x.p, x.c, x.f))} kcal</p></button><button class="x" data-act="del" data-i="${i}" aria-label="Çıkar">${I.x}</button></div>`; }).join('') : '<div class="empty">Henüz besin yok.</div>'}</div>
      <button class="btn pri" data-act="add">${I.plus} Besin ekle</button>
      <div class="card row stepper"><span class="grow"><b>Haftada kaç kez?</b><p class="mu xs">Alışveriş hesabı buna göre yapılır</p></span><button class="rb" data-act="pw" data-d="-1">−</button><b class="tnum">${m.perWeek}</b><button class="rb" data-act="pw" data-d="1">+</button></div>
      <button class="btn" data-act="today">Bugünün öğünlerine ekle</button>
      <button class="btn danger" data-act="delmeal">Öğünü sil</button></div>`;
    view().innerHTML = h;
    $('#mn').onchange = (e) => { m.name = e.target.value.trim() || m.name; save(); };
    view().onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act; const i = Number(b.dataset.i);
      if (a === 'add') pickFoodAmount('Öğüne besin ekle', (f, g) => { m.items.push({ foodId: f.id, g }); save(); mealEditor(m.id); });
      if (a === 'g') { const f = St.food(m.items[i].foodId); const el = sheet('<div></div>'); U.amountStep(el, f, (ff, g) => { m.items[i].g = g; save(); mealEditor(m.id); }); const gi = $('#fg', el); if (gi) { gi.value = m.items[i].g; gi.dispatchEvent(new Event('input')); } }
      if (a === 'del') { m.items.splice(i, 1); save(); mealEditor(m.id); }
      if (a === 'pw') { m.perWeek = Math.max(0, Math.min(21, m.perWeek + Number(b.dataset.d))); save(); mealEditor(m.id); }
      if (a === 'today') { const k = St.dkey(); m.items.forEach((it) => { const f = St.food(it.foodId); if (f) St.addFoodEntry(k, Object.assign({ name: f.name, g: it.g, foodId: f.id }, St.foodMacros(f, it.g))); }); toast(`${m.name} bugüne eklendi`); }
      if (a === 'delmeal' && await confirmBox('Öğün silinsin mi?', m.name + ' planından çıkarılacak.', 'Sil', true)) { S().meals = S().meals.filter((x) => x.id !== m.id); save(); go('#/mutfak/plan'); }
    };
  }

  // ===== Kiler =====
  function renderPantry() {
    const P = S().pantry;
    let h = top('Mutfak', 'Evdeki besinler') + seg('kiler');
    h += `<div class="stack"><div class="btns"><button class="btn pri" data-act="add">${I.plus} Ürün ekle</button><button class="btn" data-act="scan">${I.scan} Barkod</button></div>`;
    const soon = P.filter((p) => p.qty > 0 && p.exp && daysTo(p.exp) <= 2);
    if (soon.length) h += `<div class="card warm"><div class="label acc">Son tüketimi yaklaşanlar</div><p class="sm" style="margin-top:6px">${soon.map((p) => esc(p.name)).join(', ')}</p></div>`;
    if (!P.length) h += `<div class="card empty">Kiler boş. Alışverişten sonra aldıklarını ekle ya da alışveriş listesinde "Alınanları kilere aktar"ı kullan.</div>`;
    else {
      const groups = {};
      P.slice().sort((a, b) => a.name.localeCompare(b.name, 'tr')).forEach((p) => { const f = St.food(p.foodId); const c = (f && f.cat) || 'Diğer'; (groups[c] = groups[c] || []).push(p); });
      Object.keys(groups).sort((a, b) => a.localeCompare(b, 'tr')).forEach((c) => {
        h += `<div><div class="label" style="margin:4px 0 8px">${esc(c)}</div><div class="card list" style="padding:0 16px">${groups[c].map((p) => `<button class="li" data-p="${p.id}"><div class="grow"><b class="${p.qty <= 0 ? 'mu' : ''}">${esc(p.name)}</b><p class="mu sm tnum">${p.qty > 0 ? qtyTxt(p.foodId, p.qty) : 'Bitti'}${p.min ? ' · en az ' + qtyTxt(p.foodId, p.min) : ''}</p></div>${expBadge(p.exp)}${p.min && p.qty < p.min ? '<span class="pill warn">Az</span>' : ''}</button>`).join('')}</div></div>`;
      });
    }
    h += `<p class="mu xs">Öğün eklediğinde aynı besin kilerde varsa miktarı otomatik düşülür (Ayarlar'dan kapatılabilir). Pişmiş/çiğ farkına dikkat: kilerde "Pirinç (çiğ)" varsa öğünü de çiğ gramajla gir.</p></div>`;
    view().innerHTML = h;
    view().onclick = (e) => {
      const b = e.target.closest('[data-act]');
      if (b && b.dataset.act === 'add') pickFoodAmount('Kilere ekle', (f, g) => expSheet(f, g));
      if (b && b.dataset.act === 'scan') scan((f) => { const el = sheet('<div></div>'); U.amountStep(el, f, (ff, g) => expSheet(ff, g)); if (f.pkg) { const gi = $('#fg', el); gi.value = f.pkg; gi.dispatchEvent(new Event('input')); } });
      const p = e.target.closest('[data-p]'); if (p) pantrySheet(S().pantry.find((x) => x.id === p.dataset.p));
    };
  }
  function expSheet(f, g) {
    const sh = sheet(`<h2>${esc(f.name)}</h2><p class="mu sm">${qtyTxt(f.id, g)} kilere eklenecek.</p>
      <label class="field"><span>Son tüketim tarihi (isteğe bağlı)</span><input class="inp" type="date" id="ex"></label>
      <button class="btn pri" id="exok">Kilere ekle</button>`);
    $('#exok', sh).onclick = () => { St.addPantry(f.id, f.name, g, $('#ex', sh).value || null); closeSheet(); toast('Kilere eklendi'); renderPantry(); };
  }
  function pantrySheet(p) {
    const f = St.food(p.foodId);
    const unit = f && f.unit && f.ug ? `<p class="mu xs">1 ${esc(f.unit)} = ${fmt(f.ug)} g</p>` : '';
    const sh = sheet(`<h2>${esc(p.name)}</h2>
      <div class="grid2"><label class="field"><span>Evdeki miktar (g)</span><input class="inp tnum" id="pq" inputmode="decimal" value="${fmt(Math.round(p.qty))}"></label>
      <label class="field"><span>En az bulunsun (g)</span><input class="inp tnum" id="pm" inputmode="decimal" value="${p.min ? fmt(p.min) : ''}" placeholder="0"></label></div>${unit}
      <label class="field"><span>Son tüketim tarihi</span><input class="inp" type="date" id="pe" value="${p.exp || ''}"></label>
      <div class="btns"><button class="btn ghost" id="pz">Bitti</button><button class="btn pri" id="ps">Kaydet</button></div>
      <button class="btn danger" id="pd">Kilerden sil</button>`);
    $('#ps', sh).onclick = () => { p.qty = Math.max(0, num($('#pq', sh).value) || 0); p.min = Math.max(0, num($('#pm', sh).value) || 0); p.exp = $('#pe', sh).value || null; save(); closeSheet(); renderPantry(); };
    $('#pz', sh).onclick = () => { p.qty = 0; save(); closeSheet(); renderPantry(); };
    $('#pd', sh).onclick = () => { S().pantry = S().pantry.filter((x) => x.id !== p.id); save(); closeSheet(); renderPantry(); };
  }

  // ===== Alışveriş =====
  function renderShop() {
    const sh0 = S().shop; const buy = St.buyList();
    const inList = new Set(sh0.items.filter((x) => !x.done && x.foodId).map((x) => x.foodId));
    const fresh = buy.filter((b) => !inList.has(b.foodId));
    let h = top('Mutfak', 'Alışveriş listesi') + seg('liste');
    h += '<div class="stack">';
    if (!S().meals.length) h += `<div class="card"><p class="mu sm">Plana göre otomatik hesap için önce <a href="#/mutfak/plan">Plan</a> sekmesinde öğünlerini tanımla. Elle de ürün ekleyebilirsin.</p></div>`;
    else if (fresh.length) {
      h += `<div class="card"><div class="row"><div class="label grow">Plana göre alınacaklar</div><span class="mu xs">7 günlük ihtiyaç − kiler</span></div><div class="list">${fresh.map((b) => `<label class="li chk"><input type="checkbox" data-buy="${b.foodId}" checked><div class="grow"><b>${esc(b.name)}</b><p class="mu xs tnum">İhtiyaç ${qtyTxt(b.foodId, b.need)}${b.min ? ' + en az ' + qtyTxt(b.foodId, b.min) : ''} · ${b.stock > 0 ? 'evde ' + qtyTxt(b.foodId, b.stock) : 'evde yok'}</p></div><b class="tnum acc">${qtyTxt(b.foodId, b.buy)}</b></label>`).join('')}</div>
        <button class="btn pri" data-act="addbuy">Seçilenleri listeye ekle</button></div>`;
    } else h += `<div class="card"><p class="sm ok">Bu haftanın planı için evde yeterli besin var ya da hepsi listede.</p></div>`;
    const open = sh0.items.filter((x) => !x.done), done = sh0.items.filter((x) => x.done);
    h += `<div class="card"><div class="row"><div class="label grow">Listem</div>${sh0.items.length ? `<button class="lnk" data-act="share">Paylaş</button>` : ''}</div>
      <div class="row" style="margin-top:10px"><input class="inp grow" id="ni" placeholder="Ürün ekle (örn. deterjan)"><button class="iconbtn big" data-act="addman" aria-label="Ekle">${I.plus}</button></div>
      <div class="list">${open.concat(done).map((x) => `<div class="li shop ${x.done ? 'got' : ''}"><button class="ckb" data-act="tog" data-id="${x.id}" aria-label="Alındı">${I.check}</button><div class="grow"><b>${esc(x.name)}</b>${x.qty ? `<p class="mu sm tnum">${qtyTxt(x.foodId, x.qty)}</p>` : ''}</div><button class="x" data-act="rm" data-id="${x.id}" aria-label="Sil">${I.x}</button></div>`).join('') || '<div class="empty sm">Liste boş.</div>'}</div>
      ${done.length ? `<button class="btn" data-act="topantry">${I.check} Alınanları kilere aktar (${done.length})</button>` : ''}</div>`;
    h += `<div class="card stack"><div class="label">Haftalık alışveriş hatırlatması</div>
      <div class="grid2"><label class="field"><span>Gün</span><select class="inp" id="sd">${GUNLER.map((g, i) => `<option value="${i}" ${sh0.day === i ? 'selected' : ''}>${g}</option>`).join('')}</select></label><label class="field"><span>Saat</span><input class="inp" type="time" id="stm" value="${sh0.time}"></label></div>
      <p class="mu xs">Uygulama kapalıyken bildirim gönderemediği için hatırlatmayı telefonunun takvimine ekliyoruz. Takvim seni o gün ve saatte uyarır. Uygulamayı açtığında da Bugün ekranında hatırlatma görürsün.</p>
      <button class="btn pri" data-act="gcal">Google Takvim'e ekle</button><button class="btn ghost" data-act="ics">Takvim dosyası indir (.ics)</button></div>`;
    h += '</div>';
    view().innerHTML = h;
    $('#sd').onchange = (e) => { sh0.day = Number(e.target.value); save(); };
    $('#stm').onchange = (e) => { sh0.time = e.target.value || '10:00'; save(); };
    $('#ni').onkeydown = (e) => { if (e.key === 'Enter') addManual(); };
    function addManual() { const v = $('#ni').value.trim(); if (!v) return; sh0.items.push({ id: St.uid(), name: v, foodId: null, qty: null, done: false }); save(); renderShop(); }
    view().onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act;
      if (a === 'addman') addManual();
      if (a === 'addbuy') {
        const sel = Array.from(view().querySelectorAll('[data-buy]')).filter((c) => c.checked).map((c) => c.dataset.buy);
        buy.filter((x) => sel.includes(x.foodId)).forEach((x) => sh0.items.push({ id: St.uid(), name: x.name, foodId: x.foodId, qty: x.buy, done: false }));
        save(); toast(sel.length + ' ürün listeye eklendi'); renderShop();
      }
      if (a === 'tog') { const x = sh0.items.find((y) => y.id === b.dataset.id); x.done = !x.done; buzz(15); save(); renderShop(); }
      if (a === 'rm') { sh0.items = sh0.items.filter((y) => y.id !== b.dataset.id); save(); renderShop(); }
      if (a === 'topantry') {
        const got = sh0.items.filter((x) => x.done);
        got.forEach((x) => { if (x.foodId && x.qty) St.addPantry(x.foodId, x.name, x.qty, null); });
        sh0.items = sh0.items.filter((x) => !x.done); save();
        toast(got.filter((x) => x.foodId && x.qty).length + ' ürün kilere eklendi'); renderShop();
      }
      if (a === 'share') {
        const txt = 'Alışveriş listesi\n' + sh0.items.filter((x) => !x.done).map((x) => '- ' + x.name + (x.qty ? ': ' + qtyTxt(x.foodId, x.qty).replace(/&[^;]+;/g, '') : '')).join('\n');
        try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast('Liste kopyalandı'); } } catch (er) { /* vazgeçildi */ }
      }
      if (a === 'gcal' || a === 'ics') remind(a);
    };
  }
  function nextDate(day, time) {
    const [hh, mm] = (time || '10:00').split(':').map(Number);
    const d = new Date(); d.setSeconds(0, 0);
    let add = (day - d.getDay() + 7) % 7;
    if (add === 0 && (d.getHours() > hh || (d.getHours() === hh && d.getMinutes() >= mm))) add = 7;
    d.setDate(d.getDate() + add); d.setHours(hh, mm);
    return d;
  }
  const stamp = (d) => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
  function remind(kind) {
    const sh0 = S().shop; const s = nextDate(sh0.day, sh0.time); const e = new Date(s.getTime() + 30 * 60000);
    const title = 'Haftalık alışveriş (Form Defteri)';
    const details = 'Form Defteri > Mutfak > Alışveriş listesini aç. Plana göre alınacaklar orada hazır.';
    const rule = 'RRULE:FREQ=WEEKLY;BYDAY=' + BYDAY[sh0.day];
    if (kind === 'gcal') {
      const url = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + stamp(s) + '/' + stamp(e) + '&details=' + encodeURIComponent(details) + '&recur=' + encodeURIComponent(rule);
      window.open(url, '_blank');
      return;
    }
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Form Defteri//TR', 'BEGIN:VEVENT', 'UID:' + St.uid() + '@form-defteri', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART:' + stamp(s), 'DTEND:' + stamp(e), rule, 'SUMMARY:' + title, 'DESCRIPTION:' + details, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:' + title, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'alisveris-hatirlatma.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Dosya indirildi, açınca takvime eklenir');
  }

  // ---------- Bugün ve İlerleme kartları ----------
  function todayCards() {
    const s = S(); let h = '';
    const today = new Date();
    const open = s.shop.items.filter((x) => !x.done).length;
    const need = s.meals.length ? St.buyList().length : 0;
    if (today.getDay() === s.shop.day && (open || need)) {
      h += `<a class="card tap row" href="#/mutfak/liste"><span class="ic2">${I.cart}</span><div class="grow"><b>Bugün alışveriş günü</b><p class="mu sm">${open ? open + ' ürün listede' : ''}${open && need ? ' · ' : ''}${need ? need + ' ürün plana göre eksik' : ''}</p></div>${I.chev}</a>`;
    }
    const soon = s.pantry.filter((p) => p.qty > 0 && p.exp && daysTo(p.exp) <= 2);
    if (soon.length) h += `<a class="card tap row" href="#/mutfak/kiler"><span class="ic2">${I.info}</span><div class="grow"><b>Son tüketimi yaklaşıyor</b><p class="mu sm">${soon.slice(0, 3).map((p) => esc(p.name)).join(', ')}${soon.length > 3 ? ' ve ' + (soon.length - 3) + ' ürün daha' : ''}</p></div>${I.chev}</a>`;
    return h;
  }
  function diffTag(a, b, dec, unit, goodDown) {
    if (a == null || b == null) return '';
    const d = a - b; if (Math.abs(d) < (dec ? 0.05 : 0.5)) return '<small class="mu">aynı</small>';
    const good = goodDown ? d < 0 : d > 0;
    return `<small class="${good ? 'ok' : 'mu'}">${d > 0 ? '+' : ''}${fmt(dec ? Math.round(d * 10) / 10 : Math.round(d), dec ? 1 : 0)}${unit || ''}</small>`;
  }
  function progressCards() {
    const ws = St.addDays(St.weekStart(St.dkey()), -7);
    const a = St.weekSummary(ws), b = St.weekSummary(St.addDays(ws, -7));
    const d0 = St.parseKey(ws), d1 = St.parseKey(St.addDays(ws, 6));
    let h = `<div class="card"><div class="row"><div class="label grow">Geçen hafta</div><span class="mu xs">${d0.getDate()} ${U.AY3[d0.getMonth()]} – ${d1.getDate()} ${U.AY3[d1.getMonth()]}</span></div>
      <div class="wsum"><div><b class="tnum">${a.workouts}<span class="mu">/4</span></b><small>Antrenman</small>${diffTag(a.workouts, b.workouts)}</div>
      <div><b class="tnum">${a.kcal != null ? fmt(a.kcal) : '–'}</b><small>Ort. kcal</small>${a.days ? `<small class="mu">${a.days} gün kayıt</small>` : ''}</div>
      <div><b class="tnum">${a.p != null ? a.p + ' g' : '–'}</b><small>Ort. protein</small>${diffTag(a.p, b.p, false, ' g')}</div>
      <div><b class="tnum">${a.w ? fmt(a.w, 1) : '–'}</b><small>Kilo ort.</small>${diffTag(a.w, b.w, true, ' kg', true)}</div>
      <div><b class="tnum">${a.waist ? fmt(a.waist) : '–'}</b><small>Bel (cm)</small>${diffTag(a.waist, b.waist, true, ' cm', true)}</div></div></div>`;
    const W = S().nut.waist; const keys = Object.keys(W).sort();
    if (keys.length) {
      h += `<div class="card stack"><div class="row"><div class="label grow">Bel çevresi</div><b class="tnum">${fmt(W[keys[keys.length - 1]])} cm</b></div>${keys.length > 1 ? U.lineChart([{ pts: keys.map((k) => [St.parseKey(k).getTime(), W[k]]), dots: true }], { h: 150, minPad: 0.5 }) : '<p class="mu sm">Haftada bir ölç; ikinci ölçümden sonra grafik çıkar.</p>'}</div>`;
    }
    return h;
  }

  window.Plus = { foodSheet, pickFoodAmount, scan, todayCards, progressCards, qtyTxt };
})();
