/* هدهد ۲.۳ — فاز ۴ «بومی اندروید»: پل JS ↔ اندروید (window.HodhodNative) برای
 *   ۱) یادآوری روزانه‌ی آفلاین (اعلان)، ۲) ویجت صفحه‌ی خانه (زنجیره + «بیت روز»)، ۳) کارنامه‌ی هفتگیِ قابل اشتراک (PNG).
 * بیرون از اندروید (مرورگر/آزمون) همه‌چیز بی‌خطر کار می‌کند: یادآوری فقط ذخیره، اشتراک ← Web Share یا دانلود.
 * به کلیدهای قبلی دست نمی‌زند؛ داده‌ی تازه فقط در کلید تازه:
 *   adabiat12.native.v1 = { v:1, last:'HH:MM'|null (آخرین ساعت یادآوری، برای روشن‌کردن دوباره),
 *                           wk:{ 'Y-M-D': [پاسخ‌ها, درست‌ها, درسک‌های تمام‌شده] } (حداکثر ۲۱ روز؛ برای کارنامه‌ی هفتگی) }
 * API: window.HN (در node بی‌اثر). */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  var NK = 'adabiat12.native.v1';
  var MASCOT_SVG = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256"><defs><clipPath id="fc"><path d="M0,0 C-17,-22 -17,-64 0,-88 C17,-64 17,-22 0,0Z"/></clipPath><g id="feather"><g clip-path="url(#fc)"><rect x="-20" y="-95" width="40" height="100" fill="#F28A1E"/><rect x="0" y="-95" width="20" height="100" fill="#E0761A"/><rect x="-20" y="-66" width="40" height="7" fill="#FFF4E6"/><rect x="-20" y="-95" width="40" height="29" fill="#2A211F"/></g></g></defs><path d="M196,176 C222,178 244,196 250,222 C232,214 212,206 190,200Z" fill="#2A211F"/><path d="M214,186 C228,192 238,202 242,212 L234,209 C228,200 220,194 210,191Z" fill="#FFF4E6"/><path d="M132,214 l-4,20 M156,214 l2,20" stroke="#3A2A24" stroke-width="7" stroke-linecap="round"/><path d="M118,236 h18 M148,236 h18" stroke="#3A2A24" stroke-width="7" stroke-linecap="round"/><ellipse cx="152" cy="168" rx="64" ry="54" fill="#E8A066"/><ellipse cx="134" cy="184" rx="40" ry="32" fill="#F7C99C"/><clipPath id="wc"><path d="M146,146 C180,128 222,144 224,186 C200,204 162,200 146,184 C138,172 138,156 146,146Z"/></clipPath><g clip-path="url(#wc)"><rect x="130" y="120" width="110" height="100" fill="#2A211F"/><path d="M150,158 C176,150 204,156 228,170 L228,178 C204,165 176,160 150,166Z" fill="#FFF4E6"/><path d="M156,178 C180,172 204,178 228,192 L228,200 C204,187 180,181 156,186Z" fill="#FFF4E6"/><path d="M170,140 C190,136 210,142 228,152 L228,159 C210,149 190,144 170,147Z" fill="#FFF4E6"/></g><use xlink:href="#feather" transform="translate(91.5,74.4) rotate(-38) scale(0.6)"/><use xlink:href="#feather" transform="translate(99.7,69.8) rotate(-20) scale(0.68)"/><use xlink:href="#feather" transform="translate(109.0,68.0) rotate(-2) scale(0.74)"/><use xlink:href="#feather" transform="translate(118.3,69.2) rotate(16) scale(0.76)"/><use xlink:href="#feather" transform="translate(126.8,73.1) rotate(34) scale(0.73)"/><use xlink:href="#feather" transform="translate(133.6,79.5) rotate(52) scale(0.67)"/><use xlink:href="#feather" transform="translate(138.2,87.7) rotate(70) scale(0.58)"/><circle cx="110" cy="98" r="46" fill="#F4B37C"/><path d="M76,96 C54,102 34,118 20,144 C40,126 56,116 80,111Z" fill="#3A2A24"/><circle cx="96" cy="90" r="16.5" fill="#FFFFFF"/><circle cx="92" cy="92" r="9.5" fill="#1E1715"/><circle cx="89" cy="88" r="3.6" fill="#FFFFFF"/><ellipse cx="117" cy="113" rx="9" ry="5.5" fill="#EE7F5E" opacity=".5"/></svg>';
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function nat() { var N = window.HodhodNative; return N && typeof N.setReminder === 'function' ? N : null; }
  function dayStr(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dayNum(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }

  /* ---------- ذخیره‌ی کلید تازه ---------- */
  var ST = { v: 1, last: null, wk: {} };
  try { var raw = JSON.parse(localStorage.getItem(NK) || 'null'); if (raw && typeof raw === 'object') { ST.last = typeof raw.last === 'string' ? raw.last : null; ST.wk = raw.wk && typeof raw.wk === 'object' ? raw.wk : {}; } } catch (e) { }
  function save() {
    var keys = Object.keys(ST.wk), cut = dayNum(new Date()) - 21;
    keys.forEach(function (k) { var p = k.split('-'); if (dayNum(new Date(+p[0], +p[1] - 1, +p[2])) < cut) delete ST.wk[k]; });
    try { localStorage.setItem(NK, JSON.stringify(ST)); } catch (e) { }
  }
  function rec(d) { var k = dayStr(d || new Date()); return ST.wk[k] || (ST.wk[k] = [0, 0, 0]); }
  function noteAnswer(ok) { var r = rec(); r[0]++; if (ok) r[1]++; save(); }
  function noteTopic() { rec()[2]++; save(); }
  function weekSums(keys) { var s = { ans: 0, cor: 0, topics: 0 }; keys.forEach(function (k) { var r = ST.wk[k]; if (r) { s.ans += r[0]; s.cor += r[1]; s.topics += r[2]; } }); return s; }

  /* ---------- ۱) یادآوری ---------- */
  function parseHM(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? [+m[1], +m[2]] : null; }
  // remind: 'HH:MM' یا null. ask: فقط وقتی کاربر خودش روشن کرده (درخواست مجوز اعلان روی اندروید ۱۳+)
  // خروجی: 'granted' | 'asking' | 'ask' | 'denied' | 'off' | 'web'
  function applyReminder(remind, ask) {
    var hm = parseHM(remind);
    if (hm) { ST.last = remind; save(); }
    var N = nat(); if (!N) return hm ? 'web' : 'off';
    try { var last = parseHM(ST.last) || [19, 0]; return String(N.setReminder(hm ? hm[0] : last[0], hm ? hm[1] : last[1], !!hm, !!ask)); } catch (e) { return 'web'; }
  }
  function notifState() { var N = nat(); if (!N) return 'web'; try { return String(N.notifState()); } catch (e) { return 'web'; } }
  function testReminder() { var N = nat(); if (!N) return 'web'; try { return String(N.testReminder()); } catch (e) { return 'web'; } }
  function openSettings() { var N = nat(); if (N) try { N.openNotifSettings(); } catch (e) { } }

  /* ---------- ۲) «بیت روز» از محتوای موجود (کارت‌های مثالِ درس‌به‌درس که با ~ شروع می‌شوند) ---------- */
  var POOL = null;
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function baytPool() {
    if (POOL) return POOL;
    var out = [], seen = {}, c = window.ADB && ADB.content && ADB.content.dars;
    (c ? c.units : []).forEach(function (u) {
      var src = String(u.title || '').trim();
      u.topics.forEach(function (t) {
        (t.cards || []).forEach(function (cd) {
          if (cd.k !== 'ex' || typeof cd.b !== 'string' || cd.b.charAt(0) !== '~') return;
          var line = cd.b.split('\n')[0].slice(1), parts = line.split(' / ');
          if (parts.length !== 2) return;
          var a = parts[0].trim(), b = parts[1].trim();
          if (a.length < 8 || b.length < 8 || a.length > 30 || b.length > 30) return;
          if (/[*\[\]…()«»"0-9۰-۹]|\.\.\./.test(a + b)) return;
          if (seen[a + b]) return; seen[a + b] = 1;
          out.push([a, b, src]);
        });
      });
    });
    var r = rng(1405);   // ترتیب ثابت و درهم (روزهای پشت‌سرهم از درس‌های مختلف)؛ اندروید همان pool را می‌گیرد
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = out[i]; out[i] = out[j]; out[j] = x; }
    POOL = out.slice(0, 400);
    return POOL;
  }
  function baytOfDay(d) { var P = baytPool(); if (!P.length) return null; var n = dayNum(d || new Date()); return P[((n % P.length) + P.length) % P.length]; }

  /* وضعیت برای ویجت و اعلان: { remind, streak, last, best, freeze, goalDate } (+ pool فقط بار اول در هر اجرا) */
  var poolSent = false;
  function push(status) {
    var N = nat(); if (!N || typeof N.pushStatus !== 'function') return false;
    var o = {}; Object.keys(status).forEach(function (k) { o[k] = status[k]; });
    if (!poolSent) { o.pool = baytPool(); poolSent = true; }
    try { N.pushStatus(JSON.stringify(o)); return true; } catch (e) { return false; }
  }

  /* ---------- ۳) کارنامه‌ی هفتگی روی بوم (۱۰۸۰×۱۳۵۰، ۴:۵) ---------- */
  var W = 1080, H = 1350;
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function star8(ctx, cx, cy, R) {
    ctx.beginPath();
    for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, r = i % 2 ? R * .62 : R; ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    ctx.closePath();
  }
  function loadImg(src) { return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; }); }
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['400 40px Lalezar', '900 40px Vazirmatn', '700 40px Vazirmatn', '400 40px Vazirmatn'].map(function (f) { return document.fonts.load(f, 'هدهد ۱۲۳'); })).catch(function () { });
  }
  function fitText(ctx, txt, font, size, maxW) { var s = size; do { ctx.font = font.replace('{s}', s); s -= 2; } while (ctx.measureText(txt).width > maxW && s > 14); }
  /* d = { range, xp, days:[{label,xp,today}], active, acc|null, ans, streak, valley, valleyN, lessons, line } */
  function drawReport(d) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    return Promise.all([fonts(), loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MASCOT_SVG))]).then(function (r) {
      var mascot = r[1];
      ctx.direction = 'rtl';
      // پس‌زمینه: فیروزه‌ای + نقش ستاره‌ی هشت‌پر کاشی
      var g = ctx.createRadialGradient(W * .7, H * .12, 60, W * .5, H * .5, H * .85);
      g.addColorStop(0, '#16B0AA'); g.addColorStop(.55, '#0A7C7C'); g.addColorStop(1, '#065E5E');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 3;
      for (var y = -40; y < H + 80; y += 150) for (var x = (y / 150 % 2 ? 75 : 0) - 40; x < W + 80; x += 150) { star8(ctx, x, y, 46); ctx.stroke(); }
      // سربرگ
      ctx.textAlign = 'right'; ctx.fillStyle = '#FFFFFF';
      ctx.font = '400 96px Lalezar, Vazirmatn'; ctx.fillText('کارنامه‌ی هفتگی', W - 70, 150);
      ctx.font = '700 38px Vazirmatn'; ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fillText(d.range, W - 72, 212);
      // نشان هدهد (بالا چپ)
      ctx.textAlign = 'left'; ctx.font = '400 54px Lalezar, Vazirmatn'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('هدهد', 70, 132);
      ctx.font = '700 24px Vazirmatn'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText('ادبیات فارسی دوازدهم', 70, 172);
      // کارت سفید
      var cx = 56, cy = 262, cw = W - 112, ch = 818;
      ctx.fillStyle = 'rgba(0,0,0,.16)'; rr(ctx, cx, cy + 14, cw, ch, 48); ctx.fill();
      ctx.fillStyle = '#FFFDF6'; rr(ctx, cx, cy, cw, ch, 48); ctx.fill();
      // امتیاز این هفته
      ctx.textAlign = 'right'; ctx.fillStyle = '#5B6670'; ctx.font = '700 34px Vazirmatn'; ctx.fillText('امتیاز این هفته', cx + cw - 56, cy + 78);
      ctx.fillStyle = '#B57A00'; fitText(ctx, fa(d.xp), '400 {s}px Lalezar, Vazirmatn', 150, 520); ctx.fillText(fa(d.xp), cx + cw - 52, cy + 222);
      // نمودار هفت روز (چپ)
      var bx = cx + 56, bw = 420, by = cy + 60, bh = 170, mx = Math.max(1, Math.max.apply(null, d.days.map(function (q) { return q.xp; })));
      var slot = bw / 7;
      d.days.forEach(function (q, i) {
        var X = bx + (6 - i) * slot + slot * .18, w = slot * .64, h = q.xp > 0 ? Math.max(14, q.xp / mx * bh) : 8;
        ctx.fillStyle = q.xp > 0 ? (q.today ? '#F2A900' : '#0A9C96') : '#E3E0D6';
        rr(ctx, X, by + bh - h, w, h, Math.min(12, w / 2, h / 2)); ctx.fill();
        ctx.fillStyle = q.today ? '#B57A00' : '#7A8590'; ctx.textAlign = 'center';
        for (var fs = 24; fs > 12; fs--) { ctx.font = (q.today ? '900' : '700') + ' ' + fs + 'px Vazirmatn'; if (ctx.measureText(q.label).width <= slot - 2) break; }
        ctx.fillText(q.label, X + w / 2, by + bh + 40);
      });
      // کاشی‌های آمار ۳×۲
      var tiles = [
        ['روزهای فعال', fa(d.active) + ' از ۷', '#0A7C7C'],
        ['دقت پاسخ‌ها', d.acc == null ? '—' : fa(d.acc) + '٪', '#1E8E3E'],
        ['زنجیره', fa(d.streak) + ' روز', '#E2600A'],
        ['وادی', d.valley, '#6B4BB8'],
        ['درسک تمام‌شده', fa(d.lessons), '#0A7C7C'],
        ['پاسخ این هفته', fa(d.ans), '#2A5DB0']
      ];
      var tx0 = cx + 40, ty0 = cy + 330, tg = 24, tw = (cw - 80 - tg * 2) / 3, th = 196;
      tiles.forEach(function (t, i) {
        var col = i % 3, row = Math.floor(i / 3), X = tx0 + (2 - col) * (tw + tg), Y = ty0 + row * (th + tg);
        ctx.fillStyle = '#F2EFE4'; rr(ctx, X, Y, tw, th, 30); ctx.fill();
        ctx.fillStyle = t[2]; rr(ctx, X, Y, tw, 10, 5); ctx.fill();
        ctx.textAlign = 'center'; ctx.fillStyle = t[2];
        fitText(ctx, t[1], '400 {s}px Lalezar, Vazirmatn', 70, tw - 30); ctx.fillText(t[1], X + tw / 2, Y + 112);
        ctx.fillStyle = '#5B6670'; ctx.font = '700 28px Vazirmatn'; ctx.fillText(t[0], X + tw / 2, Y + 162);
      });
      if (d.valleyN) { ctx.fillStyle = '#7A8590'; ctx.font = '700 24px Vazirmatn'; ctx.textAlign = 'right'; ctx.fillText('وادی ' + fa(d.valleyN) + ' از ۷ · هفت وادی عطار', cx + cw - 56, cy + ch - 26); }
      // هدهد + حباب
      var my = cy + ch + 20;
      if (mascot) ctx.drawImage(mascot, 44, my - 26, 250, 250);
      var bx2 = 330, bwid = W - 70 - bx2, by2 = my + 14, bht = 140;
      ctx.fillStyle = '#FFFFFF'; rr(ctx, bx2, by2, bwid, bht, 40); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx2 + 6, by2 + 84); ctx.lineTo(bx2 - 34, by2 + 112); ctx.lineTo(bx2 + 18, by2 + 112); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#16323A'; ctx.textAlign = 'right'; fitText(ctx, d.line, '900 {s}px Vazirmatn', 40, bwid - 60); ctx.fillText(d.line, bx2 + bwid - 34, by2 + 86);
      // پانویس
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '700 28px Vazirmatn';
      ctx.fillText('هدهد · قدم‌به‌قدم تا نهایی', W / 2 + 140, H - 30);
      return cv;
    });
  }

  /* ۳.۷: کارنامه‌ی تصویری اشتراکی به اندازه‌ی استوری (۱۰۸۰×۱۹۲۰) برای آزمون آنلاین، شبیه‌ساز نهایی و تست‌های چالشی
   * d = { theme:'teal'|'chal', kicker, title, sub, name, big, bigSub, pct (0..100|null), rows:[{n, p (0..1), v}], date, line } */
  var LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256">   <defs>     <clipPath id="fc"><path d="M0,0 C-17,-22 -17,-64 0,-88 C17,-64 17,-22 0,0Z"/></clipPath>     <g id="feather">       <g clip-path="url(#fc)">         <rect x="-20" y="-95" width="40" height="100" fill="#F28A1E"/>         <rect x="0" y="-95" width="20" height="100" fill="#E0761A"/>         <rect x="-20" y="-66" width="40" height="7" fill="#FFF4E6"/>         <rect x="-20" y="-95" width="40" height="29" fill="#2A211F"/>       </g>     </g><clipPath id="sq"><rect x="8" y="8" width="240" height="240" rx="58"/></clipPath>   </defs>   <g clip-path="url(#sq)">     <rect x="0" y="0" width="256" height="256" fill="#13A8A2"/>     <circle cx="214" cy="46" r="72" fill="#1DB5AE"/>     <use xlink:href="#feather" transform="translate(107.0,114.8) rotate(-36) scale(0.78)"/>     <use xlink:href="#feather" transform="translate(119.8,108.3) rotate(-18) scale(0.9)"/>     <use xlink:href="#feather" transform="translate(134.0,106.0) rotate(0) scale(0.98)"/>     <use xlink:href="#feather" transform="translate(148.2,108.3) rotate(18) scale(1)"/>     <use xlink:href="#feather" transform="translate(161.0,114.8) rotate(36) scale(0.96)"/>     <use xlink:href="#feather" transform="translate(171.2,125.0) rotate(54) scale(0.88)"/>     <use xlink:href="#feather" transform="translate(177.7,137.8) rotate(72) scale(0.76)"/>     <ellipse cx="154" cy="270" rx="100" ry="78" fill="#E8A066"/>     <clipPath id="bodyc"><ellipse cx="154" cy="270" rx="100" ry="78"/></clipPath>     <clipPath id="wingc"><ellipse cx="0" cy="0" rx="66" ry="44" transform="translate(222,262) rotate(-28)"/></clipPath>     <g clip-path="url(#bodyc)"><g clip-path="url(#wingc)">       <rect x="140" y="200" width="140" height="130" fill="#2A211F"/>       <g fill="none" stroke="#FFF4E6" stroke-width="9">         <circle cx="260" cy="300" r="62"/><circle cx="260" cy="300" r="86"/>       </g>     </g></g>     <circle cx="134" cy="152" r="62" fill="#F4B37C"/>     <path d="M88,146 C60,154 38,174 22,208 C46,186 66,172 92,165Z" fill="#3A2A24"/>     <circle cx="116" cy="139" r="21" fill="#FFFFFF"/>     <circle cx="111" cy="141" r="12" fill="#1E1715"/>     <circle cx="107" cy="136" r="4.5" fill="#FFFFFF"/>     <ellipse cx="143" cy="171" rx="11" ry="6.5" fill="#EE7F5E" opacity=".5"/>   </g> </svg>';
  function drawStory(d) {
    var SW = 1080, SH = 1920, cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
    var ctx = cv.getContext('2d'), chal = d.theme === 'chal';
    var C = chal ? { a: '#0B1230', b: '#151F4D', c: '#05081A', ink: '#FFF6DC', soft: 'rgba(255,230,170,.78)', card: '#111A3F', cardInk: '#FFF2CC', cardSub: '#C9B98A', acc: '#F2C14E', acc2: '#C98A12', bar: 'rgba(255,255,255,.12)', pat: 'rgba(242,193,78,.08)' }
      : { a: '#16B0AA', b: '#0A7C7C', c: '#065E5E', ink: '#FFFFFF', soft: 'rgba(255,255,255,.86)', card: '#FFFDF6', cardInk: '#1E2A30', cardSub: '#5B6670', acc: '#B57A00', acc2: '#0A7C7C', bar: '#E6ECEA', pat: 'rgba(255,255,255,.07)' };
    var mas = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MASCOT_SVG), logo = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LOGO_SVG);
    return Promise.all([fonts(), loadImg(mas), loadImg(logo)]).then(function (r) {
      ctx.direction = 'rtl';
      var g = ctx.createRadialGradient(SW * .7, SH * .1, 60, SW * .5, SH * .5, SH * .9);
      g.addColorStop(0, C.a); g.addColorStop(.55, C.b); g.addColorStop(1, C.c);
      ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
      ctx.strokeStyle = C.pat; ctx.lineWidth = 3;
      for (var y = -40; y < SH + 80; y += 160) for (var x = (y / 160 % 2 ? 80 : 0) - 40; x < SW + 80; x += 160) { star8(ctx, x, y, 50); ctx.stroke(); }
      // سربرگ: لوگو + نام برنامه
      if (r[2]) ctx.drawImage(r[2], SW - 70 - 120, 110, 120, 120);
      ctx.textAlign = 'right'; ctx.fillStyle = C.ink; ctx.font = '400 76px Lalezar, Vazirmatn'; ctx.fillText('هدهد', SW - 216, 178);
      ctx.font = '700 30px Vazirmatn'; ctx.fillStyle = C.soft; ctx.fillText('ادبیات فارسی دوازدهم', SW - 218, 222);
      ctx.textAlign = 'left'; ctx.font = '700 30px Vazirmatn'; ctx.fillText(d.date || '', 70, 178);
      // عنوان
      ctx.textAlign = 'right'; ctx.fillStyle = chal ? C.acc : C.ink;
      ctx.font = '700 40px Vazirmatn'; ctx.fillText(d.kicker || 'کارنامه', SW - 72, 350);
      ctx.fillStyle = C.ink; fitText(ctx, d.title || '', '400 {s}px Lalezar, Vazirmatn', 92, SW - 150); ctx.fillText(d.title || '', SW - 70, 460);
      if (d.sub) { ctx.fillStyle = C.soft; fitText(ctx, d.sub, '700 {s}px Vazirmatn', 36, SW - 150); ctx.fillText(d.sub, SW - 72, 522); }
      // کارت نمره
      var cx = 60, cy = 590, cw = SW - 120, ch = 560;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(ctx, cx, cy + 16, cw, ch, 56); ctx.fill();
      ctx.fillStyle = C.card; rr(ctx, cx, cy, cw, ch, 56); ctx.fill();
      if (chal) { ctx.strokeStyle = C.acc; ctx.lineWidth = 5; rr(ctx, cx + 3, cy + 3, cw - 6, ch - 6, 54); ctx.stroke(); }
      ctx.fillStyle = C.cardSub; ctx.font = '700 36px Vazirmatn'; ctx.textAlign = 'right';
      ctx.fillText(d.name ? d.name : 'کارنامه‌ی من', cx + cw - 60, cy + 88);
      ctx.fillStyle = C.acc; fitText(ctx, d.big || '', '400 {s}px Lalezar, Vazirmatn', 220, 560); ctx.fillText(d.big || '', cx + cw - 56, cy + 330);
      ctx.fillStyle = C.cardSub; ctx.font = '700 40px Vazirmatn'; ctx.fillText(d.bigSub || '', cx + cw - 62, cy + 400);
      // حلقه‌ی درصد (چپ)
      if (d.pct != null) {
        var rx = cx + 230, ry = cy + 270, R = 150, p = Math.max(0, Math.min(1, d.pct / 100));
        ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.strokeStyle = C.bar; ctx.beginPath(); ctx.arc(rx, ry, R, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = chal ? C.acc : C.acc2; ctx.beginPath(); ctx.arc(rx, ry, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.002, p)); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = C.cardInk; ctx.font = '400 100px Lalezar, Vazirmatn'; ctx.fillText(fa(Math.round(d.pct)) + '٪', rx, ry + 34);
      }
      if (d.line) { ctx.textAlign = 'right'; ctx.fillStyle = C.cardInk; fitText(ctx, d.line, '700 {s}px Vazirmatn', 38, cw - 120); ctx.fillText(d.line, cx + cw - 60, cy + ch - 60); }
      // درصد هر بخش
      var rows = (d.rows || []).slice(0, 7), ty = cy + ch + 90;
      if (rows.length) {
        ctx.textAlign = 'right'; ctx.fillStyle = C.ink; ctx.font = '400 54px Lalezar, Vazirmatn'; ctx.fillText('درصد هر بخش', SW - 72, ty); ty += 50;
        var rh = Math.min(92, Math.floor(420 / rows.length));
        rows.forEach(function (w, i) {
          var yy = ty + i * rh, bx = 120, bw = 470, pp = Math.max(0, Math.min(1, w.p));
          ctx.textAlign = 'right'; ctx.fillStyle = C.ink; fitText(ctx, w.n, '700 {s}px Vazirmatn', 36, 330); ctx.fillText(w.n, SW - 72, yy + 46);
          ctx.fillStyle = chal ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.22)'; rr(ctx, bx, yy + 22, bw, 28, 14); ctx.fill();
          ctx.fillStyle = pp >= .7 ? (chal ? C.acc : '#7CE3A0') : pp >= .45 ? '#FFD27A' : '#FF9C8A'; if (pp > 0) { rr(ctx, bx + bw * (1 - pp), yy + 22, Math.max(28, bw * pp), 28, 14); ctx.fill(); }
          ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '700 32px Vazirmatn'; ctx.fillText(w.v != null ? w.v : fa(Math.round(pp * 100)) + '٪', 66, yy + 46);
        });
      }
      // هدهد + پانویس
      if (r[1]) ctx.drawImage(r[1], 70, SH - 360, 280, 280);
      ctx.textAlign = 'right'; ctx.fillStyle = C.ink; ctx.font = '400 58px Lalezar, Vazirmatn'; ctx.fillText(chal ? 'هر کسی از پسش برنمی‌آید!' : 'قدم‌به‌قدم تا نهایی', SW - 72, SH - 220);
      ctx.font = '700 30px Vazirmatn'; ctx.fillStyle = C.soft; ctx.fillText('اپ آموزشی آفلاین «هدهد»', SW - 72, SH - 165);
      return cv;
    });
  }
  function canvasData(cv) { try { return cv.toDataURL('image/png'); } catch (e) { return null; } }
  // اشتراک: اندروید ← برگه‌ی اشتراک سیستم؛ مرورگر ← Web Share (با فایل) یا دانلود
  function share(cv, text) {
    var url = canvasData(cv); if (!url) return Promise.resolve('error');
    var N = nat();
    if (N && typeof N.shareImage === 'function') { try { return Promise.resolve(String(N.shareImage(url, text || '')) === 'ok' ? 'native' : 'error'); } catch (e) { } }
    return new Promise(function (res) { cv.toBlob(function (b) { res(b); }, 'image/png'); }).then(function (blob) {
      var file = blob && typeof File === 'function' ? new File([blob], 'hodhod-karnameh.png', { type: 'image/png' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], text: text || '' }).then(function () { return 'webshare'; }, function () { return 'cancel'; });
      }
      return download(url);
    });
  }
  function download(url) {
    var a = document.createElement('a'); a.href = url; a.download = 'hodhod-karnameh.png'; document.body.appendChild(a); a.click(); a.remove();
    return Promise.resolve('download');
  }

  window.HN = {
    has: function () { return !!nat(); }, store: function () { return ST; },
    applyReminder: applyReminder, notifState: notifState, testReminder: testReminder, openSettings: openSettings,
    noteAnswer: noteAnswer, noteTopic: noteTopic, weekSums: weekSums,
    baytPool: baytPool, baytOfDay: baytOfDay, push: push,
    drawReport: drawReport, drawStory: drawStory, canvasData: canvasData, share: share, download: download,
    onPerm: null, onResume: null     // app.js مقدار می‌دهد؛ MainActivity صدا می‌زند
  };
})();
