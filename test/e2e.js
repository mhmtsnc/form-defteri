// Uçtan uca test: node test/e2e.js [url] [ekran-görüntüsü-klasörü]
// Gerekli: Playwright + Chromium. Uygulamayı yerel bir HTTP sunucusundan açar.
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.argv[2] || 'http://localhost:8765/';
const OUT = process.argv[3] || '/tmp/fd-shots';
fs.mkdirSync(OUT, { recursive: true });
let n = 0;
const ok = (c, m) => { if (!c) throw new Error('BAŞARISIZ: ' + m); console.log('  ✓ ' + m); n++; };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  const conf = async () => { await page.locator('.sheet.on [data-r="1"]').click(); await page.waitForTimeout(350); };

  console.log('1. Açılış');
  await page.goto(URL);
  await page.waitForSelector('text=Sıradaki antrenman');
  ok(await page.locator('.dname:has-text("Üst Vücut 1")').count() === 1, 'Bugün ekranında A günü sırada');
  await shot('01-bugun');

  console.log('2. Antrenman: A günü');
  await page.locator('[data-act="start"]').click();
  await page.waitForSelector('#ex0');
  ok(page.url().includes('#/antrenman'), 'Antrenman moduna geçildi');
  const fillSet = async (i, j, kg, reps) => {
    const row = page.locator(`#ex${i} .srow[data-s="${j}"]`);
    if (kg != null) await row.locator('[data-f="kg"]').fill(String(kg));
    if (reps != null) await row.locator('[data-f="reps"]').fill(String(reps));
    await row.locator('[data-act="done"]').click();
  };
  for (let j = 0; j < 4; j++) await fillSet(0, j, j === 0 ? '60' : null, 8);
  ok(await page.locator('#ex0 .srow.ok').count() === 4, 'Bench 4 set tamam (kilo sonraki setlere taşındı)');
  ok(/Sıradaki: Barbell Row · Set 1/.test(await page.locator('#rnext').textContent()), 'Dinlenme çubuğu sıradaki seti gösteriyor');
  await page.waitForSelector('#ex1.open');
  ok(await page.locator('#ex0 .cnt.ok').count() === 1, 'Bitince hareket kapandı, sıradaki açıldı');
  ok(await page.locator('#wfoot .rest').count() === 1, 'Dinlenme sayacı başladı');
  const t1 = await page.locator('#rt').textContent();
  ok(/^2:[0-9]{2}$/.test(t1.trim()), 'Dinlenme 2:30 civarında: ' + t1);
  await page.locator('#wfoot [data-r="15"]').click();
  await shot('02-antrenman');
  await page.locator('#wfoot [data-r="skip"]').click();
  ok(await page.locator('#wfoot .rest').count() === 0, 'Dinlenme atlandı');
  for (let j = 0; j < 3; j++) await fillSet(1, j, j === 0 ? '50' : null, 7);
  await page.locator('#ex2 [data-act="open"]').click();
  await fillSet(2, 0, '16', 10);

  console.log('3. Antrenman ortasında sayfa yenileme');
  await page.reload();
  await page.waitForSelector('#ex0');
  ok(await page.locator('#ex0 .cnt.ok').count() === 1, 'Biten hareket yenilemeden sonra işaretli');
  ok((await page.locator('#ex2 .cnt').textContent()).trim() === '1/3', 'Omuz press 1/3 duruyor');
  ok(await page.locator('#ex1.open').count() === 1 && (await page.locator('#ex1 .cnt').textContent()).trim() === '3/4', 'İlk yarım kalan hareket (row, 3/4) açık geliyor');
  await page.locator('#ex0 [data-act="open"]').click();
  ok(await page.locator('#ex0 .srow.ok').count() === 4, 'Bench 4 set yenilemeden sonra duruyor');
  ok(await page.locator('#ex0 .srow[data-s="2"] [data-f="kg"]').inputValue() === '60', 'Girilen kilo duruyor (60)');
  ok(await page.locator('#wfoot .rest').count() === 1, 'Dinlenme sayacı yenilemeden sonra devam ediyor');

  console.log('4. Bitir');
  await page.locator('.wtop [data-act="finish"]').click();
  await conf();
  await page.waitForSelector('text=Antrenman kaydedildi');
  ok(await page.locator('text=Bench Press').count() >= 1, 'Özet ekranında bench için artış önerisi var');
  await shot('03-ozet');

  console.log('5. Yenileme sonrası veri');
  await page.goto(URL + '#/gecmis');
  await page.reload();
  await page.waitForSelector('.li');
  ok(await page.locator('a.li').count() === 1, 'Geçmişte 1 antrenman');
  await page.locator('a.li').first().click();
  await page.waitForSelector('text=Set 4');
  const txt = await page.locator('#view').innerText();
  ok(txt.includes('60 kg × 8') && txt.includes('50 kg × 7') && txt.includes('16 kg × 10'), 'Set detayları kayıtlı');
  ok(!txt.includes('Lat Pulldown'), 'Hiç set yapılmayan hareketler kaydedilmedi');
  await shot('04-gecmis-detay');

  console.log('6. Sıradaki gün ve öneriler');
  await page.goto(URL + '#/bugun');
  await page.waitForSelector('text=Sıradaki antrenman');
  ok(await page.locator('.dname:has-text("Alt Vücut 1")').count() === 1, 'Sıradaki antrenman B oldu');
  await page.locator('.dp[data-i="0"]').click();
  await page.locator('[data-act="start"]').click();
  await page.waitForSelector('#ex0');
  ok((await page.locator('#ex0 .srow[data-s="0"] .pv').textContent()).includes('60 × 8'), 'Önceki değer görünüyor: 60 × 8');
  ok(await page.locator('#ex0 .srow[data-s="0"] [data-f="kg"]').inputValue() === '62,5', 'Bench kilosu 62,5 olarak önerildi');
  await page.locator('#ex1 [data-act="open"]').click();
  ok((await page.locator('#ex1 .sug').textContent()).includes('50 kg ile devam'), 'Row hedefe ulaşmadı, aynı kilo önerisi');
  await shot('05-oneri');
  await page.locator('[data-act="cancel"]').click();
  await conf();
  ok(page.url().includes('#/bugun'), 'İptal edilen antrenman kapandı');

  console.log('7. Beslenme');
  await page.goto(URL + '#/beslenme');
  await page.waitForSelector('text=Besin ekle');
  ok(await page.locator('.seg button.on:has-text("Antrenman günü")').count() === 1, 'Antrenman yapılan gün otomatik "Antrenman günü"');
  ok((await page.locator('.hero').innerText()).includes('2.345'), 'Antrenman günü hedefi 2.345 kcal');
  await page.locator('[data-act="add"]').click();
  await page.locator('#fq').fill('tavuk göğsü (çiğ');
  await page.locator('[data-food]').first().click();
  await page.locator('#fg').fill('200');
  await page.locator('[data-x="add"]').click();
  await page.waitForTimeout(300);
  await page.locator('[data-act="quick"]').click();
  await page.locator('#qn').fill('Öğle');
  await page.locator('#qp').fill('40'); await page.locator('#qc').fill('80'); await page.locator('#qf').fill('20');
  await page.locator('#qa').click();
  await page.waitForTimeout(300);
  await page.locator('[data-act="weight"]').click();
  await page.locator('#wt').fill('79,6');
  await page.locator('#wsave').click();
  await page.waitForTimeout(300);
  await shot('06-beslenme');
  await page.reload();
  await page.waitForSelector('text=Öğünler');
  const nt = await page.locator('#view').innerText();
  ok(nt.includes('Tavuk göğsü (çiğ)') && nt.includes('Öğle'), 'Öğünler yenilemeden sonra duruyor');
  ok(/Yenen\s+887/.test(nt), 'Toplam kalori doğru (tavuk 200 g = 227 + hızlı makro 660 = 887 kcal)');
  ok(nt.includes('79,6 kg'), 'Tartı kaydı duruyor');
  await page.locator('[data-act="re"]').first().click();
  await page.waitForTimeout(300);
  ok(/Yenen\s+1.114/.test(await page.locator('#view').innerText()), 'Son yenen besin tek dokunuşla tekrar eklendi (887 + 227)');

  console.log('8. Diğer ekranlar');
  for (const [h, name, sel] of [['#/ilerleme', '07-ilerleme', 'text=Haftalık antrenman'], ['#/kutuphane', '08-kutuphane', '.lib a'], ['#/kutuphane/back_squat', '09-hareket', 'text=Yapılışı'], ['#/program/A', '10-program', 'text=Hareket ekle'], ['#/hedefler', '11-hedefler', 'text=Yeniden hesapla'], ['#/menu', '12-menu', 'text=Yedekleme']]) {
    await page.goto(URL + h); await page.waitForSelector(sel); await shot(name);
  }
  await page.goto(URL + '#/kutuphane'); await page.waitForSelector('.lib a');
  ok(await page.locator('.lib a').count() === 36, '36 hareket kütüphanede');
  await page.goto(URL + '#/hedefler'); await page.waitForSelector('#pcalcbtn');
  await page.locator('#pw').fill('80');
  await page.locator('#pcalcbtn').click();
  ok(await page.locator('[data-k="train"][data-m="c"]').inputValue() === '280' && await page.locator('[data-k="rest"][data-m="c"]').inputValue() === '165', 'Hesaplama 280 g / 165 g karbonhidrat verdi');

  console.log('9. Program düzenleme');
  await page.goto(URL + '#/program/A'); await page.waitForSelector('[data-act="add"]');
  const before = await page.locator('.card .li').count();
  await page.locator('[data-act="down"][data-i="0"]').click();
  ok((await page.locator('.card .li').first().innerText()).includes('Barbell Row'), 'Hareket aşağı taşındı');
  await page.locator('[data-act="add"]').click();
  await page.locator('#pq').fill('face');
  await page.locator('[data-ex="face_pull"]').click();
  await page.locator('#isets').fill('4');
  await page.locator('#isave').click();
  await page.waitForTimeout(300);
  ok(await page.locator('.card .li').count() === before + 1, 'Hareket eklendi');
  ok((await page.locator('.card .li').last().innerText()).includes('4 × 8–12'), 'Set sayısı değişti');
  await page.locator(`[data-act="del"][data-i="${before}"]`).click();
  await conf();
  ok(await page.locator('.card .li').count() === before, 'Hareket çıkarıldı');

  console.log('10. Yedekleme ve geri yükleme');
  await page.goto(URL + '#/yedek'); await page.waitForSelector('#bexp');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#bexp').click()]);
  const file = OUT + '/yedek.json';
  await dl.saveAs(file);
  const bk = JSON.parse(fs.readFileSync(file, 'utf8'));
  ok(bk.app === 'form-defteri' && bk.data.sessions.length === 1, 'Yedek dosyası 1 antrenman içeriyor');
  await page.evaluate(() => localStorage.clear());
  await page.goto(URL + '#/gecmis'); await page.reload(); await page.waitForSelector('text=Henüz kayıtlı antrenman yok');
  ok(true, 'Veri silindi');
  await page.goto(URL + '#/yedek'); await page.waitForSelector('#bimp', { state: 'attached' });
  await page.locator('#bimp').setInputFiles(file);
  await conf();
  await page.goto(URL + '#/gecmis'); await page.reload(); await page.waitForSelector('a.li');
  ok(await page.locator('a.li').count() === 1, 'Yedekten geri yüklendi');

  console.log('11. İnternetsiz çalışma');
  await page.goto(URL); await page.waitForTimeout(1500);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); await page.waitForTimeout(500);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('text=Bu hafta');
  ok(true, 'İnternet kapalıyken uygulama açıldı');
  await page.goto(URL + '#/kutuphane'); await page.waitForSelector('.lib a');
  ok(true, 'İnternet kapalıyken kütüphane açıldı');
  await ctx.setOffline(false);

  ok(errors.length === 0, 'Konsolda hata yok' + (errors.length ? ': ' + errors.join(' | ') : ''));
  console.log(`\nTüm kontroller geçti (${n}).`);
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
