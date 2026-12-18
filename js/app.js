/* برنامه‌ی «ادبیات دوازدهم» — موتور رابط کاربری (بدون وابستگی خارجی)
 * مسیرها (hash):
 *   #/                      صفحه‌ی اصلی
 *   #/m/<module>            فهرست درس‌های یک ماژول
 *   #/t/<module>/<topic>    صفحه‌ی یک درس
 *   #/learn/<m>/<t>/<i>     کارت آموزشی شماره‌ی i
 *   #/quiz/<m>/<t>          تمرین درس
 *   #/review                مرور اشتباهات (لایتنر؛ سؤال‌ها و فلش‌کارت‌ها)
 *   #/cards/<m>/<t>         فلش‌کارت لایتنرِ یک درس (topic.items)
 *   #/cards/<m>             مرور لایتنرِ فلش‌کارت‌های کل ماژول
 *   #/list/<m>/<t>          فهرست کامل فلش‌کارت‌های یک درس با جعبه‌ی هرکدام
 *   #/m/azmoon · #/xs/<set> · #/xrun · #/xr/<set>/<n>/<k>   آزمون آنلاین زمان‌دار و کارنامه
 *   #/m/nahayi · #/nv/<id> · #/nrun · #/ngrade · #/nr/<id>/<k>  آزمون شبیه‌ساز نهایی
 */
(function () {
  'use strict';

  /* ---------- ابزارها ---------- */
  var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return FA_DIGITS[d]; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inline(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\[\[(.+?)\]\]/g, '<mark>$1</mark>');
  }
  function rich(text, spans) {   // spans: خط‌های غیربیت به‌صورت <span class="ql"> (صورت سؤال)
    var out = '', run = '';
    String(text).split('\n').forEach(function (line) {
      var B = parseBayt(line);
      if (B && !B.prose) { run += baytHTML(B); return; }
      if (run) { out += '<div class="dgroup">' + run + '</div>'; run = ''; }
      out += B ? baytHTML(B) : spans ? '<span class="ql">' + inline(line) + '</span>' : '<p>' + inline(line) + '</p>';
    });
    return out + (run ? '<div class="dgroup">' + run + '</div>' : '');
  }
  /* ---------- بیت به شکل دیوان (۲.۴) ----------
   * قرارداد موجود محتوا (بدون تغییر فایل‌های محتوا): خطی که با «~» شروع شود بیت است و مصراع‌ها با « / » جدا می‌شوند.
   * در صورت سؤال‌ها گاهی برچسب پیش از «~» می‌آید («الف) ~…»، «۳) ~…»). « / » داخل کمانک (گزینه‌های املا/آرایه) جداکننده نیست.
   * پانوشت‌ها: «← …» در انتهای خط و کمانکِ پایانیِ دارای عدد (تاریخ امتحان) با قلم متن زیر بیت می‌آیند.
   * نمایش: دو مصراع هم‌عرض و کشیده (justify) کنار هم؛ اگر جا نشد (گوشی)، پلکانی (دومی با تورفتگی از راست). fitBayts اندازه را تنظیم می‌کند. */
  var BAYT_RE = /^\s*((?:[\u0622-\u06CC]{1,3}|[\u06F0-\u06F90-9]{1,2})\)\s*)?~(.*)$/;
  function splitTop(s) {
    var out = [], d = 0, last = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '(') d++; else if (ch === ')') d = Math.max(0, d - 1);
      else if (d === 0 && ch === '/' && s.charAt(i - 1) === ' ' && s.charAt(i + 1) === ' ') { out.push(s.slice(last, i - 1)); last = i + 2; }
    }
    out.push(s.slice(last)); return out.map(function (x) { return x.trim(); });
  }
  function parseBayt(line) {
    var m = BAYT_RE.exec(String(line)); if (!m) return null;
    var body = m[2], note = '';
    var ar = body.indexOf(' ← '); if (ar > 0) { note = body.slice(ar + 1).trim(); body = body.slice(0, ar); }
    // کمانک پایانی: تاریخ امتحان یا نام شاعر/یادداشت ← زیر بیت؛ گزینه‌های «الف / ب» داخل کمانک در مصراع می‌مانند
    var tp = /\s*(\([^()]*\))\s*$/.exec(body);
    if (tp && (/[0-9\u06F0-\u06F9]/.test(tp[1]) || tp[1].indexOf('/') < 0) && tp.index > 0) { note = tp[1] + (note ? ' ' + note : ''); body = body.slice(0, tp.index); }
    var parts = splitTop(body.trim()).filter(function (x, i, a) { return x || a.length === 1; });
    var single = parts.length === 1;
    return { lab: m[1] ? m[1].trim() : '', m: parts, note: note, prose: single && (parts[0].length > 56 || /[.؟!:]$/.test(parts[0])) };
  }
  function misraHTML(t) { return inline(t).replace(/\(([^()]*)\)/g, '<span class="bpar">($1)</span>'); }
  function baytHTML(B) {
    var single = B.m.length === 1;
    if (B.prose) return '<div class="verse">' + (B.lab ? '<span class="blab">' + esc(B.lab) + '</span> ' : '') + '<span class="misra">' + inline(B.m[0]) + '</span>' + (B.note ? '<span class="bnote">' + inline(B.note) + '</span>' : '') + '</div>';
    var cls = B.m.length === 2 ? 'bayt' : single ? 'bayt one' : 'bayt multi';
    return '<div class="divan ' + cls + '">' + (B.lab ? '<span class="blab">' + esc(B.lab) + '</span>' : '') +
      '<div class="bm">' + B.m.map(function (t, i) { var blank = !t || /^[.…\s]+$/.test(t); return '<span class="misra m' + (i + 1) + (blank ? ' blank' : '') + '"' + (blank ? ' aria-label="جای خالی"' : '') + '><span class="mt">' + (blank ? '\u00A0' : misraHTML(t)) + '</span></span>'; }).join('') + '</div>' +
      (B.note ? '<div class="bnote">' + inline(B.note) + '</div>' : '') + '</div>';
  }
  /* در صورت سؤال‌ها (بانک سؤال، شبیه‌ساز) بیت گاهی بی «~» در خطی جدا آمده: «الف) مصراع / مصراع» یا «مصراع / مصراع» داخل «».
   * فقط از خط دوم به بعد، دقیقاً دو مصراعِ ۶ تا ۴۸ نویسه (جداکننده‌ی بیرون از کمانک)، بی رقم و «؟»/«:»/«=»، و اگر «» دارد کل خط داخل آن باشد. */
  var LAB_RE = /^\s*((?:[\u0622-\u06CC]{1,3}|[\u06F0-\u06F90-9]{1,2})\)\s*)?(.*)$/;
  function stemPrep(s) {
    return String(s).split('\n').map(function (l, i) {
      if (!i || BAYT_RE.test(l) || l.indexOf(' / ') < 0) return l;
      var m = LAB_RE.exec(l), body = m[2].trim();
      if (body.indexOf('«') >= 0 || body.indexOf('»') >= 0) { if (!/^«[^«»]+»$/.test(body)) return l; body = body.slice(1, -1).trim(); }
      if (/[0-9\u06F0-\u06F9؟?:=]/.test(body)) return l;
      var parts = splitTop(body);
      if (parts.length !== 2 || parts.some(function (p) { return p.length > 48 || (p.length < 6 && !/^[.…]+$/.test(p)); })) return l;
      return (m[1] || '') + '~' + body;
    }).join('\n');
  }
  // صورت سؤال: اگر خطی بیت بود، هر خط جدا (بیت‌ها دیوانی)؛ وگرنه همان قبلی
  function stemHTML(s) {
    s = stemPrep(s);
    var L = String(s).split('\n'), any = L.some(function (l) { return BAYT_RE.test(l); });
    if (!any) return '<p class="qtext">' + inline(s) + '</p>';
    return '<div class="qtext has-bayt">' + rich(s, true) + '</div>';
  }
  /* اندازه‌گیری و چیدمان بیت‌ها پس از رندر: کنار هم اگر هر مصراع در نیمه جا شود (تا ۹۰٪ اندازه)، وگرنه پلکانی؛
   * عرض بیت به اندازه‌ی بلندترین مصراع (کمی کشیده‌تر) تا فاصله‌ها بیش از حد باز نشوند. */
  function fitBayts(root) {
    var groups = (root || document).querySelectorAll('.dgroup'); if (!groups.length) return;
    var items = [];
    groups.forEach(function (g) {
      var ds = g.querySelectorAll('.divan'), bms = g.querySelectorAll('.bm');
      g.classList.remove('side', 'stk', 'wrap'); g.style.removeProperty('--bs'); g.style.removeProperty('--bw');
      g.classList.add('meas');
      items.push({ g: g, ds: ds, bms: bms, two: Array.prototype.every.call(ds, function (d) { return d.classList.contains('bayt') && !d.classList.contains('one') && !d.classList.contains('multi'); }) });
    });
    items.forEach(function (x) {   // همه‌ی خواندن‌ها پشت هم (بدون چیدمان دوباره در هر گروه)
      x.avail = x.bms[0] ? x.bms[0].clientWidth : 0; x.nat = 0;
      x.g.querySelectorAll('.mt').forEach(function (t) { x.nat = Math.max(x.nat, t.getBoundingClientRect().width / zr()); });
      x.nat = Math.ceil(x.nat * 1.03) + 2;   // حاشیه‌ی اطمینان (گردکردن زیرپیکسلی و کشش justify)
      x.gap = x.bms[0] ? parseFloat(getComputedStyle(x.bms[0]).columnGap) || 30 : 30;
    });
    items.forEach(function (x) {
      var g = x.g; g.classList.remove('meas');
      if (!x.avail || !x.nat) { g.classList.add('stk'); return; }
      var side = (x.avail - x.gap) / 2;
      if (x.two && x.nat <= side) { g.classList.add('side'); g.style.setProperty('--bw', Math.min(x.avail, Math.ceil(x.nat * 1.08) * 2 + x.gap) + 'px'); return; }
      if (x.two && x.nat * .9 <= side) { g.classList.add('side'); g.style.setProperty('--bs', (side / x.nat).toFixed(3)); return; }
      var stkW = x.two ? x.avail * .86 : x.avail;
      if (x.nat <= stkW) { g.classList.add('stk'); if (x.two) g.style.setProperty('--bw', Math.min(x.avail, Math.ceil(x.nat * 1.08 / .86)) + 'px'); return; }
      var k = stkW / x.nat;
      if (k >= .74) { g.classList.add('stk'); g.style.setProperty('--bs', k.toFixed(3)); return; }
      g.classList.add('stk', 'wrap'); g.style.setProperty('--bs', '.82');
    });
    // بازبینی: اگر مصراعی هنوز دو خط شد (شکل‌دهی نستعلیق با اندازه‌ی کوچک‌تر خطی نیست)، کمی کوچک‌تر
    items.forEach(function (x) {
      var g = x.g; if (g.classList.contains('wrap') || !x.avail) return;
      for (var round = 0; round < 3; round++) {
        var worst = 1;
        g.querySelectorAll('.misra').forEach(function (m) { var t = m.querySelector('.mt'); if (t && t.getClientRects().length > 1) { worst = Math.min(worst, m.clientWidth / (t.getBoundingClientRect().width / zr() + 1)); } });
        if (worst >= 1) return;
        var bs = parseFloat(g.style.getPropertyValue('--bs')) || 1, nb = Math.max(.7, bs * Math.min(.97, worst * .97));
        g.style.setProperty('--bs', nb.toFixed(3));
        if (nb <= .7) { g.classList.add('wrap'); return; }
      }
    });
  }
  var fitT = null;
  function fitSoon() { clearTimeout(fitT); fitT = setTimeout(function () { fitBayts(document.getElementById('app')); }, 120); }
  window.addEventListener('resize', function () { fitSoon(); if (app && app.querySelector('.vmap')) drawRoadsSoon(); });
  document.addEventListener('toggle', fitSoon, true);   // پاسخ‌نامه‌ی <details> شبیه‌ساز
  if (document.fonts) {
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitSoon);
    if (document.fonts.load) document.fonts.load('400 20px HodhodNastaliq', 'بیت').then(fitSoon, function () { });
  }
  function $(sel) { return document.querySelector(sel); }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function yesterdayStr() { var d = new Date(); d.setDate(d.getDate() - 1); return todayStr(d); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var LETTERS = ['۱', '۲', '۳', '۴'];
  var DAY = 86400000;

  /* ---------- ذخیره‌سازی (localStorage با کلید نسخه‌دار) ---------- */
  var STORE_KEY = 'adabiat12.v1.state';
  function defaultState() {
    var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return {
      v: 1,
      xp: 0,
      streak: { count: 0, last: null, best: 0 },
      daily: { date: null, xp: 0, hit: false },
      goal: 30,
      theme: 'dark',   // ۳.۹: پیش‌فرض حالت شب (لاجوردی-بنفش)
      topics: {},        // [topicKey] = { read: {i:1}, best: 0, last: null, attempts: 0, mastered: false }
      leitner: {},       // [qid|fid] = { box: 1..3, due: ms, streak: n }
      cardDone: {},      // [fid] = 1 ← فلش‌کارتی که «یادگرفته» شد (تا دوباره «تازه» حساب نشود)
      mastered: 0,       // تعداد سؤال‌هایی که از جعبه‌ی لایتنر بیرون آمده‌اند
      answered: 0,
      correct: 0,
      lastTopic: null,
      exams: {},         // [set:n] = { a: [کارنامه‌ها، حداکثر ۱۰], best: درصد }
      run: null,         // آزمونِ در جریان
      sims: {},          // [simId] = { a: [کارنامه‌ها]، best: نمره از ۲۰ }
      sim: null,         // شبیه‌سازِ در جریان
      simGrade: null     // تصحیحِ در جریان
    };
  }
  var S;
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      S = raw ? Object.assign(defaultState(), JSON.parse(raw)) : defaultState();
    } catch (e) { S = defaultState(); }
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* حافظه پر یا غیرفعال */ } }
  load();

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', S.theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', S.theme === 'dark' ? '#15123A' : '#2F7A00');
  }
  applyTheme();

  /* ---------- داده ---------- */
  function topicKey(m, t) { return m + ':' + t; }
  function getTopic(m, t) {
    var c = ADB.content[m]; if (!c) return null;
    for (var i = 0; i < c.units.length; i++) for (var j = 0; j < c.units[i].topics.length; j++) if (c.units[i].topics[j].id === t) return c.units[i].topics[j];
    return null;
  }
  function allTopics(m) { var out = []; (ADB.content[m] ? ADB.content[m].units : []).forEach(function (u) { u.topics.forEach(function (t) { out.push(t); }); }); return out; }
  function activeModules() { return ADB.modules.filter(function (m) { return m.status === 'active'; }); }
  var QINDEX = null;
  function qIndex() {
    if (QINDEX) return QINDEX;
    QINDEX = {};
    activeModules().forEach(function (m) { allTopics(m.id).forEach(function (t) { t.questions.forEach(function (q) { QINDEX[q.id] = q; }); }); });
    return QINDEX;
  }
  // فهرست فلش‌کارت‌ها (topic.items) با شناسه‌ی <m>:<t>:f<n>
  var IINDEX = null;
  function iIndex() {
    if (IINDEX) return IINDEX;
    IINDEX = {};
    activeModules().forEach(function (m) { allTopics(m.id).forEach(function (t) { (t.items || []).forEach(function (it) { IINDEX[it.id] = it; }); }); });
    return IINDEX;
  }
  function anyIndex(id) { return qIndex()[id] || iIndex()[id]; }
  function isCard(x) { return !!x && x.kind === 'card'; }
  function moduleHasItems(m) { return allTopics(m).some(function (t) { return t.items && t.items.length; }); }
  // وضعیت لایتنرِ یک فلش‌کارت: 'new' | 1..3 | 'done'
  function cardBox(id) { var L = S.leitner[id]; if (L) return L.box; return S.cardDone && S.cardDone[id] ? 'done' : 'new'; }
  function boxBadge(id) {
    var b = cardBox(id), now = Date.now();
    if (b === 'new') return '<span class="bx bx-new">✨ تازه</span>';
    if (b === 'done') return '<span class="bx bx-done">🌟 یادگرفته</span>';
    var due = S.leitner[id].due <= now;
    return '<span class="bx bx-' + b + '">🗃️ جعبه‌ی ' + fa(b) + (due ? ' · آماده' : '') + '</span>';
  }
  function tState(m, t) {
    var k = topicKey(m, t);
    if (!S.topics[k]) S.topics[k] = { read: {}, best: 0, last: null, attempts: 0, mastered: false };
    return S.topics[k];
  }
  function readCount(t) { var st = S.topics[topicKey(t.module, t.id)]; return st ? Object.keys(st.read).length : 0; }
  function topicProgress(t) {
    var st = S.topics[topicKey(t.module, t.id)];
    if (!st) return 0;
    if (st.mastered) return 1;
    var r = Math.min(1, Object.keys(st.read).length / t.cards.length);
    return 0.5 * r + 0.5 * (st.best / 100);
  }
  function moduleProgress(m) {
    var ts = allTopics(m); if (!ts.length) return 0;
    return ts.reduce(function (a, t) { return a + topicProgress(t); }, 0) / ts.length;
  }
  function overallProgress() {
    var ts = []; activeModules().forEach(function (m) { ts = ts.concat(allTopics(m.id)); });
    if (!ts.length) return 0;
    return ts.reduce(function (a, t) { return a + topicProgress(t); }, 0) / ts.length;
  }
  function dueList() {
    var now = Date.now(), idx = qIndex();
    var ix = iIndex();
    return Object.keys(S.leitner).filter(function (id) { return (idx[id] || ix[id]) && S.leitner[id].due <= now; });
  }
  function topicEntries(t) { return t.questions.concat(t.items || []); }
  function topicDue(t) { var now = Date.now(); return topicEntries(t).filter(function (q) { var L = S.leitner[q.id]; return L && L.due <= now; }).length; }
  function topicInBox(t) { return topicEntries(t).filter(function (q) { return S.leitner[q.id]; }).length; }
  function itemsDue(items) { var now = Date.now(); return items.filter(function (it) { var L = S.leitner[it.id]; return L && L.due <= now; }); }
  function moduleItems(m) { var out = []; allTopics(m).forEach(function (t) { out = out.concat(t.items || []); }); return out; }

  /* ---------- مسیر یادگیری و انگیزش (gami.js؛ کلید جداگانه‌ی adabiat12.gami.v1) ---------- */
  var GM = ADB.gami, G = GM.load();
  // کاهش حرکت: از ۲.۱ قابل تنظیم (HD در fx.js؛ پیش‌فرض پیروی از prefers-reduced-motion)
  // ۳.۷: نسبت پیکسل دیداری به واحد CSS (zoom روی <html>)؛ getBoundingClientRect/clientX/innerWidth دیداری‌اند، style و offset* واحد CSS
  function zr() { var b = document.body; if (!b || !b.offsetWidth) return window.__hdZ || 1; var r = b.getBoundingClientRect().width / b.offsetWidth; return r > 0 ? r : 1; }
  function RM() { return window.HD ? HD.reduced() : !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function saveG() { GM.save(G); }
  function modById(mid) { return ADB.modules.filter(function (m) { return m.id === mid; })[0]; }
  // ماژول‌های «درس‌محور» (دارای بخش و درسک)؛ آزمون آنلاین و شبیه‌ساز جدا هستند
  function isPathModule(mid) { var m = modById(mid); return !!m && m.status === 'active' && mid !== 'azmoon' && mid !== 'nahayi' && allTopics(mid).length > 0; }
  function pathModules() { return activeModules().filter(function (m) { return isPathModule(m.id); }); }
  function getUnit(mid, uid) { var c = ADB.content[mid]; return c ? c.units.filter(function (u) { return u.id === uid; })[0] : null; }
  // درسکِ «تمام‌شده»: مسلط، یا همه‌ی کارت‌ها خوانده و تمرینش دست‌کم یک بار تا آخر انجام شده
  function topicDone(t) {
    var st = S.topics[topicKey(t.module, t.id)];
    if (!st) return false;
    return !!st.mastered || (Object.keys(st.read).length >= t.cards.length && st.attempts > 0);
  }
  // درسک بعدیِ تمام‌نشده در یک ماژول، بعد از درسک after (دور می‌زند)؛ null یعنی همه تمام شده
  function nextTopic(mid, after) {
    var ts = allTopics(mid); if (!ts.length) return null;
    var start = 0;
    if (after) for (var i = 0; i < ts.length; i++) if (ts[i].id === after) { start = i + 1; break; }
    for (var k = 0; k < ts.length; k++) { var t = ts[(start + k) % ts.length]; if (!topicDone(t)) return t; }
    return null;
  }
  // درسکِ «فعلی» مسیر: آخرین درسکِ بازشده اگر تمام نشده، وگرنه بعدی
  function currentTopic(mid) {
    var lt = G.last && G.last.m === mid && G.last.t ? G.last.t : (S.lastTopic && S.lastTopic.m === mid ? S.lastTopic.t : null);
    if (lt) { var t = getTopic(mid, lt); if (t && !topicDone(t)) return t; }
    return nextTopic(mid, lt);
  }
  // مستقیم به اولین کارتِ نخوانده، وگرنه تمرین
  function topicHref(t) {
    var st = S.topics[topicKey(t.module, t.id)];
    if (!st) return '#/learn/' + t.module + '/' + t.id + '/0';
    for (var i = 0; i < t.cards.length; i++) if (!st.read[i]) return '#/learn/' + t.module + '/' + t.id + '/' + i;
    return '#/quiz/' + t.module + '/' + t.id;
  }
  function setLast(m, t) { G.last = { m: m, t: t || null }; saveG(); }
  function continueTarget() {
    var mid = G.last && isPathModule(G.last.m) ? G.last.m : S.lastTopic && isPathModule(S.lastTopic.m) ? S.lastTopic.m : null;
    if (mid) { var t = currentTopic(mid); if (t) return { t: t, fresh: false }; }
    // شروع تازه (یا ماژول قبلی تمام شده): درس‌به‌درس، بعد بقیه
    var order = ['dars'].concat(pathModules().map(function (m) { return m.id; }));
    for (var i = 0; i < order.length; i++) { if (!isPathModule(order[i])) continue; var t2 = nextTopic(order[i]); if (t2) return { t: t2, fresh: !mid }; }
    return null;
  }
  function badgeCtx() {
    var doneCount = Object.keys(G.done).length, unitsDone = 0, masteredTopics = 0, examsDone = 0;
    pathModules().forEach(function (m) {
      ADB.content[m.id].units.forEach(function (u) {
        if (u.topics.length && u.topics.every(function (t) { return G.done[topicKey(m.id, t.id)]; })) unitsDone++;
      });
    });
    Object.keys(S.topics).forEach(function (k) { if (S.topics[k] && S.topics[k].mastered) masteredTopics++; });
    [S.exams || {}, S.sims || {}].forEach(function (o) { Object.keys(o).forEach(function (k) { examsDone += (o[k] && o[k].a ? o[k].a.length : 0); }); });
    return { S: S, G: G, doneCount: doneCount, unitsDone: unitsDone, masteredTopics: masteredTopics, examsDone: examsDone };
  }
  var freshBadges = []; // نشان‌های گرفته‌شده از آخرین بار (برای صفحه‌ی جشن)
  function checkBadges(silent) {
    var c = badgeCtx(), got = [];
    GM.BADGES.forEach(function (b) { if (!G.badges[b.id] && b.p(c) >= 1) { G.badges[b.id] = Date.now(); got.push(b); } });
    if (!got.length) return got;
    saveG();
    if (!silent) {
      freshBadges = freshBadges.concat(got);
      setTimeout(function () { HD.sfx('badge'); HD.buzz('badge'); toast('نشان تازه: ' + got.map(function (b) { return b.n; }).join('، '), bicon(got[0])); }, 1700);
    }
    return got;
  }
  // اولین بار که درسکی تمام می‌شود: +۳۰ امتیاز (یک‌بار برای هر درسک)
  var DONE_XP = 30;
  function markDone(t) {
    var k = topicKey(t.module, t.id);
    if (G.done[k] || !topicDone(t)) return false;
    G.done[k] = Date.now(); saveG();
    addXP(DONE_XP);
    motivEvt('topic');
    if (HNX) HNX.noteTopic();
    return true;
  }
  // مقداردهی اولیه از پیشرفت قبلی (یک بار، بی‌صدا)
  (function () {
    var list = []; pathModules().forEach(function (m) { list = list.concat(allTopics(m.id)); });
    if (GM.seed(G, S, todayStr(), topicDone, list)) { checkBadges(true); saveG(); }
  })();

  /* ---------- فاز ۳ «انگیزش» (۲.۲؛ motiv.js، کلیدهای تازه‌ی adabiat12.motiv.v1 و adabiat12.onboard.v1) ---------- */
  var MV = ADB.motiv, M = MV.load(), OB = MV.loadOnboard();
  function saveM() { MV.save(M); }
  function hasProgress() { return (S.xp || 0) > 0 || (S.answered || 0) > 0 || Object.keys(S.topics || {}).length > 0; }
  // کاربر قبلی (پیشرفت دارد) آنبوردینگ نمی‌بیند؛ پیش‌فرض‌ها از هدف فعلی‌اش ساخته می‌شود (بعداً در تنظیمات قابل تغییر)
  function needOnboard() {
    if (OB && OB.done) return false;
    if (hasProgress()) {
      OB = { done: true, how: 'migrated', track: 'nahayi', minutes: MV.goalToMinutes(S.goal), remind: null, exam: MV.defaultExam('nahayi'), at: Date.now() };
      MV.saveOnboard(OB); return false;
    }
    return true;
  }
  function track() { return OB && OB.track || 'nahayi'; }
  function examISO() { return OB && OB.exam || MV.defaultExam(track()); }
  // یخ زنجیره: اگر دیروز (یا چند روز) جا مانده و یخ داریم، خودکار مصرف می‌شود
  function checkFreeze() { var n = MV.applyFreeze(M, S); if (n) { save(); saveM(); } return n; }
  (function () {
    if (M.lvl == null) { M.lvl = MV.levelOf(S.xp).i; saveM(); }   // مهاجرت بی‌صدا: وادی فعلی اعلام‌شده حساب می‌شود
    needOnboard();
    checkFreeze();
  })();

  /* ---------- فاز ۴ «بومی اندروید» (۲.۳؛ native.js، کلید تازه‌ی adabiat12.native.v1) ----------
   * وضعیت زنجیره/هدف برای اعلان و ویجت به اندروید فرستاده می‌شود؛ یادآوری از OB.remind (قالب قبلی) خوانده می‌شود. */
  var HNX = window.HN || null, nsTimer = null;
  function nativeStatus() { return { remind: OB && OB.remind || null, streak: S.streak.count || 0, last: S.streak.last || '', best: S.streak.best || 0, freeze: M.freeze.held || 0, goalDate: S.daily.hit ? S.daily.date || '' : '', dxp: S.daily.xp || 0, goal: S.goal || 30, dday: S.daily.date || '', lv: MV.levelOf(S.xp).n, nest: nestStage(streakShown()) }; }
  function nativeSync() { clearTimeout(nsTimer); if (HNX) HNX.push(nativeStatus()); }
  function nativeSyncSoon() { clearTimeout(nsTimer); nsTimer = setTimeout(nativeSync, 1200); }
  var remindState = HNX ? HNX.applyReminder(OB && OB.remind || null, false) : 'web';   // تنظیم دوباره‌ی زنگ بدون پرسش
  function setRemind(v, ask) {
    OB = OB || { done: true, how: 'settings', track: 'nahayi', exam: examISO() };
    OB.remind = v || null; MV.saveOnboard(OB);
    remindState = HNX ? HNX.applyReminder(OB.remind, ask) : 'web';
    nativeSync();
    return remindState;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) nativeSync(); });

  /* ---------- انگیزش: امتیاز، زنجیره، هدف روزانه ---------- */
  function rolloverDaily() {
    var td = todayStr();
    if (S.daily.date !== td) S.daily = { date: td, xp: 0, hit: false };
    checkFreeze();
  }
  function streakShown() {
    var td = todayStr();
    if (S.streak.last === td || S.streak.last === yesterdayStr()) return S.streak.count;
    return 0;
  }
  // src === 'mission': پاداش مأموریت (در شمارنده‌ی «امتیاز امروز» مأموریت‌ها حساب نمی‌شود)
  function addXP(n, evt, src) {
    if (n > 0) setTimeout(hcCheer, 50);
    if (!n) return;
    rolloverDaily();
    var td = todayStr();
    if (S.streak.last !== td) {
      S.streak.count = (S.streak.last === yesterdayStr()) ? S.streak.count + 1 : 1;
      S.streak.last = td;
      S.streak.best = Math.max(S.streak.best || 0, S.streak.count);
      if (S.streak.count > 1) setTimeout(function () { toast(fa(S.streak.count) + ' روز پشت‌سرهم! ادامه بده', ic('flame')); }, 900);
    }
    S.xp += n;
    S.daily.xp += n;
    G.days[td] = (G.days[td] || 0) + n;
    if (!S.daily.hit && S.daily.xp >= S.goal) {
      S.daily.hit = true;
      G.goalDays = (G.goalDays || 0) + 1;
      // لحظه‌ی زنجیره: وسط تمرین به تعویق می‌افتد تا جریان پاسخ‌دادن قطع نشود (در صفحه‌ی نتیجه نشان داده می‌شود)
      queueMoment(streakMoment);
    }
    // وادی‌ها (۲.۲): ارتقا ← لحظه‌ی وادی تازه (مثل لحظه‌ی زنجیره، وسط تمرین به تعویق می‌افتد)
    if (src !== 'mission') MV.rollDay(M, td).xp += n;
    var lv = MV.levelOf(S.xp).i;
    if (M.lvl == null) M.lvl = lv; else if (lv > M.lvl) { M.lvl = lv; queueMoment(levelMoment); }
    save(); saveG(); saveM();
    checkBadges();
    if (evt) floatXP('+' + fa(n), evt);
    if (src !== 'mission') checkMissions();
    nativeSyncSoon();
  }

  /* ---------- مأموریت‌های روزانه (۲.۲) ---------- */
  // رویدادهای موجود ← شمارنده‌های امروز: answer (هر پاسخ؛ rev در مرور/فلش‌کارت/نقاط ضعف)، card (کارت آموزشی تازه‌خوانده)، topic (درسک تمام‌شده)
  function motivEvt(kind, d) {
    var day = MV.rollDay(M, todayStr());
    if (kind === 'answer') { day.ans++; if (d.ok) day.cor++; if (d.rev) day.rev++; day.combo = Math.max(day.combo, d.combo || 0); MV.noteAnswer(M, d.id, d.ok); }
    else if (kind === 'card') day.cards++;
    else if (kind === 'topic') day.topics++;
    saveM();
    checkMissions();
  }
  function checkMissions() {
    var r = MV.claimMissions(M, todayStr());
    if (!r.got.length && !r.all) return;
    saveM();
    var xp = r.got.reduce(function (a, m) { return a + m.x; }, 0) + (r.all ? MV.ALL_BONUS : 0);
    addXP(xp, null, 'mission');
    missionPop(r, xp);
  }
  var mpopTimer = null;
  function missionPop(r, xp) {
    var old = $('.mpop'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'mpop'; el.setAttribute('role', 'status');
    var names = r.got.map(function (m) { return m.t; }).join('، ');
    el.innerHTML = HD.mascot('happy', { size: 46 }) + '<div class="mp-tx"><b>' + (r.all ? 'هر سه مأموریت امروز انجام شد!' : 'مأموریت انجام شد!') + '</b>' +
      (names ? '<small>' + esc(names) + '</small>' : '') + '</div><span class="mp-xp">+' + fa(xp) + '</span>';
    document.body.appendChild(el);
    HD.sfx('badge'); HD.buzz('badge');
    if (r.all) confetti();
    clearTimeout(mpopTimer); mpopTimer = setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, 2800);
  }
  function floatXP(text, evt) {
    var el = document.createElement('div');
    el.className = 'xp-float';
    el.textContent = text + ' امتیاز';
    var zk = zr(), VW = window.innerWidth / zk, VH = window.innerHeight / zk;
    var x = evt && evt.clientX ? evt.clientX / zk : VW / 2;
    var y = evt && evt.clientY ? evt.clientY / zk : VH / 2;
    el.style.left = Math.max(10, Math.min(VW - 120, x - 40)) + 'px';
    el.style.top = (y - 30) + 'px';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 1000);
  }
  var toastTimer;
  function toast(msg, icon) {
    var old = $('.toast'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
    if (icon) el.insertAdjacentHTML('afterbegin', icon);
    document.body.appendChild(el);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.remove(); }, 2600);
  }

  /* لحظه‌ی زنجیره (۲.۱): اولین بار در روز که هدف روزانه کامل می‌شود */
  /* صف لحظه‌ها (۲.۲): زنجیره و وادی تازه پشت هم؛ وسط تمرین/فلش‌کارت/آنبوردینگ صبر می‌کنند تا صفحه‌ی نتیجه (flushMoment) */
  var momentQ = [], momentTimer = null;
  function inSession() { return !!app.querySelector('.qcard, .fcard-wrap, .onb'); }
  function queueMoment(fn) {
    if (momentQ.indexOf(fn) < 0) momentQ.push(fn);
    if (!inSession() && !$('.moment')) setTimeout(nextMoment, 400);
  }
  function nextMoment() { if ($('.moment') || !momentQ.length || inSession()) return; momentQ.shift()(); }
  function streakMoment() {
    closeMoment(true);
    var n = Math.max(1, S.streak.count || 1);
    var el = document.createElement('div'); el.className = 'moment'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="moment-card"><div class="mo-flame">' + ic('flame') + '</div><div class="mo-n">' + fa(n) + '</div>' +
      '<h3>زنجیره‌ات شد ' + fa(n) + ' روز!</h3><p>هدف امروز کامل شد؛ فردا هم یک سر بزن تا شعله روشن بماند.</p>' +
      '<button class="btn" data-act="moment-close">ادامه</button></div>';
    el.addEventListener('click', function (e) { if (e.target === el) closeMoment(); });
    document.body.appendChild(el);
    HD.sfx('streak'); HD.buzz('celebrate');
    confetti();
    momentTimer = setTimeout(closeMoment, 3600);
  }
  // quiet = بسته شدن به خاطر رندر صفحه‌ی تازه (لحظه‌ی بعدی صف را باز نمی‌کند)
  function closeMoment(quiet) { clearTimeout(momentTimer); var m = $('.moment'); if (m) { m.remove(); if (!quiet) setTimeout(nextMoment, 350); } }
  function flushMoment(delay) { if (momentQ.length) setTimeout(nextMoment, delay || 1600); }
  /* لحظه‌ی وادی تازه (۲.۲): هدهد جشن، نام وادی و نردبان هفت وادی */
  function levelMoment() {
    closeMoment(true);
    var L = MV.levelOf(S.xp);
    var el = document.createElement('div'); el.className = 'moment lvl-moment'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="moment-card lvl-card">' + HD.mascot('celebrate', { size: 104, cls: 'lvl-masc' }) +
      '<div class="lvl-kicker">وادی ' + fa(L.i + 1) + ' از ' + fa(MV.LEVELS.length) + '</div><h3>رسیدی به وادی «' + esc(L.n) + '»!</h3><p>' + esc(L.d) + '</p>' +
      valleyLadder(L.i) + '<button class="btn" data-act="moment-close">ادامه</button></div>';
    el.addEventListener('click', function (e) { if (e.target === el) closeMoment(); });
    document.body.appendChild(el);
    HD.sfx('fanfare'); HD.buzz('celebrate');
    confetti();
    momentTimer = setTimeout(closeMoment, 5200);
  }
  // نردبان هفت وادی (نقطه‌ها؛ وادی فعلی روشن و نامش زیرش)
  function valleyLadder(cur, full) {
    return '<div class="vlad' + (full ? ' full' : '') + '">' + MV.LEVELS.map(function (L, i) {
      return '<span class="vl' + (i < cur ? ' past' : i === cur ? ' cur' : '') + '"><i>' + (i < cur ? ic('check') : fa(i + 1)) + '</i>' + (full || i === cur ? '<small>' + esc(L.n) + '</small>' : '') + '</span>';
    }).join('') + '</div>';
  }

  /* کاغذرنگی (بدون کتابخانه) */
  function confetti() {
    if (RM()) return;
    var c = document.createElement('canvas'); c.id = 'confetti'; document.body.appendChild(c);
    var ctx = c.getContext('2d'), W = c.width = window.innerWidth, H = c.height = window.innerHeight;
    var colors = ['#13A8A2', '#0A7C7C', '#F2B33D', '#E89B23', '#FFD27A', '#7FD6D0', '#F28A1E'];
    var P = []; for (var i = 0; i < 90; i++) P.push({ x: W / 2 + (Math.random() - .5) * 80, y: H * .32, vx: (Math.random() - .5) * 12, vy: -Math.random() * 13 - 4, s: Math.random() * 7 + 5, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colors[i % colors.length], o: i % 3 === 0 });
    var t0 = performance.now();
    (function frame(t) {
      ctx.clearRect(0, 0, W, H);
      P.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; if (p.o) { ctx.beginPath(); ctx.arc(0, 0, p.s / 2.6, 0, 6.283); ctx.fill(); } else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (t - t0 < 2200) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }

  /* ---------- لایتنر ---------- */
  // جعبه‌ی ۱: همین حالا دوباره پرسیده می‌شود؛ پاسخ درست ← جعبه‌ی ۲ (فردا)؛ دوباره درست ← جعبه‌ی ۳ (۳ روز بعد)؛
  // سومین پاسخ درستِ پشت‌سرهم ← «مسلط» و خروج از جعبه.
  var BOX_DELAY = { 1: 0, 2: DAY, 3: 3 * DAY };
  // فلش‌کارت تازه‌ای که «بلد بودم» بخورد مستقیم به جعبه‌ی ۲ می‌رود (create=true).
  function leitnerWrong(qid) {
    S.leitner[qid] = { box: 1, due: Date.now(), streak: 0 };
    if (S.cardDone && S.cardDone[qid]) delete S.cardDone[qid];
  }
  function leitnerRight(qid, create) {
    var L = S.leitner[qid];
    if (!L && create) L = S.leitner[qid] = { box: 1, due: Date.now(), streak: 0 };
    if (!L) return null;
    L.streak += 1;
    if (L.streak >= 3) {
      delete S.leitner[qid]; S.mastered += 1;
      if (create) { S.cardDone = S.cardDone || {}; S.cardDone[qid] = 1; }
      return 'mastered';
    }
    L.box = Math.min(3, L.box + 1);
    L.due = Date.now() + BOX_DELAY[L.box];
    return 'up';
  }

  /* ---------- اجزای رابط ---------- */
  var ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>'
  };
  /* مجموعه‌ی آیکن‌های خطی یکدست (۲.۰، هدهد): ۲۴×۲۴، خط ۲، سرِ گرد. ic(name) ← <svg class="ic"> */
  var IC = {
    home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    review: '<path d="M20 11a8 8 0 0 0-14.6-4.4L3 9M3 4v5h5M4 13a8 8 0 0 0 14.6 4.4L21 15M21 20v-5h-5"/>',
    exam: '<path d="M9 3.5h6v3H9z"/><path d="M8.5 5H6.5a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5h-2"/><path d="M8.5 13.5l2.5 2.5 4.5-4.5"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/><circle cx="12" cy="12" r="7"/>',
    book: '<path d="M2.5 5.5c3-1.2 6-1 9.5 1 3.5-2 6.5-2.2 9.5-1V19c-3-1.2-6-1-9.5 1-3.5-2-6.5-2.2-9.5-1z"/><path d="M12 6.5V20"/>',
    tree: '<rect x="8.5" y="3" width="7" height="4.5" rx="1.2"/><rect x="2.5" y="16.5" width="7" height="4.5" rx="1.2"/><rect x="14.5" y="16.5" width="7" height="4.5" rx="1.2"/><path d="M12 7.5v4M6 16.5V11.5h12v5"/>',
    flower: '<circle cx="12" cy="12" r="2.4"/><path d="M12 9.6C10.2 7 10.6 3.5 12 3.5s1.8 3.5 0 6.1M14.4 12c2.6-1.8 6.1-1.4 6.1 0s-3.5 1.8-6.1 0M12 14.4c1.8 2.6 1.4 6.1 0 6.1s-1.8-3.5 0-6.1M9.6 12C7 13.8 3.5 13.4 3.5 12S7 10.2 9.6 12"/>',
    scroll: '<path d="M8 3.5h10.5A2 2 0 0 1 20.5 5.5V7H17"/><path d="M17 5.5V18.5a2 2 0 0 1-2 2H6a2.5 2.5 0 0 1-2.5-2.5V17H13v1.5a2 2 0 0 0 2 2"/><path d="M6 17V5.5a2 2 0 0 1 2-2 2 2 0 0 1 2 2V7M9.5 10.5h4.5M9.5 13.5h4.5"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2v.5h5V16c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
    words: '<path d="M4 4.5h16a1 1 0 0 1 1 1V15a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z"/><path d="M7.5 9h9M7.5 12h5.5"/>',
    venn: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
    moon: '<path d="M20 13.5A8 8 0 1 1 10.5 4a6.3 6.3 0 0 0 9.5 9.5z"/><path d="M17 3.5v3M15.5 5h3"/>',
    layers: '<path d="M3 7.5l9-4.5 9 4.5-9 4.5z"/><path d="M3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M10 2.5h4M12 2.5v3.5M18.5 6l1.5-1.5"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    /* آیکن‌های توپر (برای آمار) */
    flame: '<path class="f1" d="M12 22c4.1 0 7-2.9 7-6.9 0-4.7-3.6-6.9-4.6-11.4-2.1 1.6-3.1 3.7-3.1 6.1-1-.8-1.7-2-1.9-3.4C7.2 8.3 5 11 5 15.1 5 19.1 7.9 22 12 22z"/><path class="f2" d="M12 22c-1.9 0-3.3-1.3-3.3-3.2 0-2.1 1.9-3.2 3.3-5.2 1.4 2 3.3 3.1 3.3 5.2 0 1.9-1.4 3.2-3.3 3.2z"/>',
    star: '<path class="f1" d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>',
    crown: '<path class="f1" d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    /* ۲.۱: آیکن نشان‌ها، نوع کارت‌ها و تنظیمات (خطی) */
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4 3-6.5 8-6.5 0 4.5-3 6.5-8 6.5zM12 14.5c0-3-2.4-5-6.5-5 0 3.5 2.4 5 6.5 5z"/>',
    books: '<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M16.2 4.8l3.8-1 3 15.5-3.8 1z" transform="translate(-2 0)"/>',
    columns: '<path d="M3 9l9-5 9 5zM4 20h16M5 9v9M9.5 9v9M14.5 9v9M19 9v9"/>',
    bookopen: '<path d="M2.5 5.5c3-1.2 6-1 9.5 1 3.5-2 6.5-2.2 9.5-1V19c-3-1.2-6-1-9.5 1-3.5-2-6.5-2.2-9.5-1z"/><path d="M12 6.5V20"/>',
    staro: '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>',
    flameo: '<path d="M12 22c4.1 0 7-2.9 7-6.9 0-4.7-3.6-6.9-4.6-11.4-2.1 1.6-3.1 3.7-3.1 6.1-1-.8-1.7-2-1.9-3.4C7.2 8.3 5 11 5 15.1 5 19.1 7.9 22 12 22z"/><path d="M12 22c-1.9 0-3.3-1.3-3.3-3.2 0-2.1 1.9-3.2 3.3-5.2 1.4 2 3.3 3.1 3.3 5.2 0 1.9-1.4 3.2-3.3 3.2z"/>',
    rocket: '<path d="M12 3c3.5 2 5 5.5 5 9.5l-2.5 3h-5L7 12.5C7 8.5 8.5 5 12 3z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M9.5 15.5L7 20l3-1.5M14.5 15.5L17 20l-3-1.5M7 12.5L4 14v3l3.5-1.5M17 12.5l3 1.5v3l-3.5-1.5"/>',
    crowno: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    gem: '<path d="M6 3.5h12l3.5 5L12 21 2.5 8.5z"/><path d="M2.5 8.5h19M9 3.5l-1.5 5L12 21l4.5-12.5L15 3.5"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/><path d="M12 9h-2M12 14h-2.5M12 9h2M12 14h2.5"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2 2.2.8-2.2.8L19 22l-.8-2.2-2.2-.8 2.2-.8z"/>',
    pen: '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M13.5 7l3 3M4 20h7"/>',
    alert: '<path d="M12 3.5L22 20H2z"/><path d="M12 10v4.5M12 17.3v.2"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    vibrate: '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 8v8M2 10v4M19.5 8v8M22 10v4"/>',
    motion: '<circle cx="15" cy="12" r="5"/><path d="M3 9h5M2 12h5M3 15h5"/>',
    moonl: '<path d="M20 13.5A8 8 0 1 1 10.5 4a6.3 6.3 0 0 0 9.5 9.5z"/>',
    sunl: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    /* ۲.۲: انگیزش */
    snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.5 4L12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5M4.2 10.5l3.4-.9-.9-3.4M19.8 13.5l-3.4.9.9 3.4M4.2 13.5l3.4.9-.9 3.4M19.8 10.5l-3.4-.9.9-3.4"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17.2h2"/>',
    bolt: '<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/>',
    flag: '<path d="M5 21V4M5 4.5c4-2 7 2 11 0 1-.5 2-.8 3-.5v9c-1-.3-2 0-3 .5-4 2-7-2-11 0"/>',
    shop: '<path d="M4 9h16l-1.2 11H5.2z"/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    share: '<path d="M12 3v12"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/>',
    mount: '<path d="M2.5 20l7-12 4 6.5 2.5-3.5 5.5 9z"/><path d="M8 10.5l1.5 1.2 1.5-1.2"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>',
    user: '<circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c1.2-4 4.4-6 8-6s6.8 2 8 6"/>',
    camera: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>'
  };
  // آیکن نشان‌ها بر اساس شناسه (بی‌تغییر gami.js؛ اگر نشان تازه‌ای آیکن نداشت، همان ایموجی‌اش)
  var BICON = { first: 'sprout', topics10: 'books', topics50: 'columns', unit: 'bookopen', master: 'staro', streak3: 'flameo', streak7: 'rocket', streak30: 'crowno', goal: 'target', exam: 'timer', exam10: 'cap', correct100: 'check', correct500: 'gem', memory: 'brain', xp1000: 'sparkle' };
  function bicon(b) { var A = window.HDART && HDART.badge(b.id); if (A) return A; return BICON[b.id] ? ic(BICON[b.id]) : '<span class="emo">' + b.i + '</span>'; }
  function ic(name, cls) { return '<svg class="ic ic-' + name + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (IC[name] || '') + '</svg>'; }
  // آیکن هر ماژول بر اساس شناسه (بدون تغییر modules.js)
  var MICON = { dars: 'book', grammar: 'tree', arayeh: 'flower', tarikh: 'scroll', kenayeh: 'bulb', vazhe: 'words', iham: 'venn', esteare: 'moon', bank: 'layers', azmoon: 'timer', nahayi: 'cap' };
  function micon(m) { return MICON[m.id] ? ic(MICON[m.id]) : '<span class="emo">' + m.icon + '</span>'; }
  function ring(pct, size, stroke, cls, label) {
    var r = (size - stroke) / 2, C = 2 * Math.PI * r, off = C * (1 - Math.max(0, Math.min(1, pct)));
    return '<div class="ring ' + (cls || '') + '" style="width:' + size + 'px;height:' + size + 'px">' +
      '<svg width="' + size + '" height="' + size + '"><circle class="bg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke-width="' + stroke + '"/>' +
      '<circle class="fg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>' +
      '<div class="label">' + (label != null ? label : fa(Math.round(pct * 100)) + '٪') + '</div></div>';
  }
  function topbar(title, sub, backHref) {
    return '<header class="topbar">' +
      (backHref ? '<a class="icon-btn" href="' + backHref + '" aria-label="بازگشت">' + ICON.back + '</a>' : '') +
      '<h1>' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</h1>' +
      '<button class="icon-btn" data-act="theme" aria-label="حالت شب">' + (S.theme === 'dark' ? ICON.sun : ICON.moon) + '</button>' +
      '</header>';
  }
  var KIND = { exp: { n: 'توضیح', i: ic('book') }, ex: { n: 'نمونه', i: ic('pen') }, tip: { n: 'نکته‌ی تستی', i: ic('target') }, trap: { n: 'دام رایج', i: ic('alert') } };

  /* ---------- صفحه‌ها ---------- */
  var app = document.getElementById('app');
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { }   // ۲.۴: اسکرول را خود اپ تعیین می‌کند (گره‌ی فعلی نقشه)
  // گذار صفحه‌ها (۲.۱): navDir را مسیریاب تعیین می‌کند ('f' جلو، 'b' عقب، 'q' سؤال بعدی)؛ در RTL جلو از چپ وارد می‌شود
  var navDir = '';
  function render(html, dir) {
    clearFbar(); closeMoment(true);
    var d = dir || navDir; navDir = '';
    app.innerHTML = '<div class="view' + (d && !RM() ? ' go-' + d : '') + '">' + html + '</div>'; window.scrollTo(0, 0); if (bnav) updateNav(); animateIn(app); pillUpdate(); hcAfterRender(); ui37After();
    fitBayts(app); if (app.querySelector('.vmap')) drawRoads();
    if (app.querySelector('.statbar')) { try { guideMaybe(); hoopoeMaybe(); } catch (e) {} }
    // لحظه‌ی مانده در صف (مثلاً پس از ترک تمرین)؛ صفحه‌های نتیجه خودشان flushMoment را صدا می‌زنند
    if (momentQ.length && !inSession() && !app.querySelector('.celeb, .result')) setTimeout(nextMoment, 700);
  }
  function clearFbar() { var f = document.getElementById('fbar'); if (f) f.remove(); document.body.classList.remove('has-fbar'); }
  // نوارها و حلقه‌های پیشرفت از مقدار قبلی (data-from یا صفر) تا مقدار واقعی پر می‌شوند
  function animateIn(root) {
    if (RM()) return;
    var bars = root.querySelectorAll('.bar > i, .cont-bar > i'), rings = root.querySelectorAll('.ring:not(.mini) .fg');
    if (!bars.length && !rings.length) return;
    var bw = [], ro = [];
    bars.forEach(function (b, i) { bw[i] = b.style.width; b.style.transition = 'none'; b.style.width = b.getAttribute('data-from') || '0%'; });
    rings.forEach(function (r, i) { ro[i] = r.getAttribute('stroke-dashoffset'); r.style.transition = 'none'; r.style.strokeDashoffset = r.getAttribute('stroke-dasharray'); });
    void root.offsetWidth;
    requestAnimationFrame(function () {
      bars.forEach(function (b, i) { b.style.transition = ''; b.style.width = bw[i]; });
      rings.forEach(function (r, i) { r.style.transition = ''; r.style.strokeDashoffset = ro[i]; });
    });
  }
  function countUp(el, to) {
    if (!el) return;
    if (RM() || to <= 0) { el.textContent = '+' + fa(to); return; }
    var t0 = performance.now(), D = 800;
    (function f(t) { var k = Math.min(1, (t - t0) / D); el.textContent = '+' + fa(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); })(t0);
  }
  function weekStrip(cls) {
    return '<div class="wstrip ' + (cls || '') + '">' + GM.week(G).map(function (d) {
      var fz = !(d.xp > 0) && MV.isFrozen(M, d.key);   // روزِ یخ‌زده (۲.۲)
      return '<span class="wd' + (d.xp > 0 ? ' on' : '') + (fz ? ' frz' : '') + (d.today ? ' today' : '') + '"><i>' + (window.HDART ? HDART.day(d.label) : '') + (d.xp > 0 ? '<em class="wd-st">' + ic('flame') + '</em>' : fz ? '<em class="wd-st">' + ic('snow') + '</em>' : '') + '</i><small>' + d.label + '</small></span>';
    }).join('') + '</div>';
  }

  /* ---------- برنامه تا امتحان (۲.۲) ---------- */
  function planInfo() {
    var td = todayStr(), exam = examISO(), dl = MV.daysUntil(exam);
    var mods = MV.PLAN_MODULES.filter(isPathModule), remaining = 0;
    mods.forEach(function (mid) { allTopics(mid).forEach(function (t) { if (!topicDone(t)) remaining++; }); });
    // درسک‌هایی که امروز واقعاً تمام شد (شمارنده‌ی امروزِ motiv؛ نه درسک‌هایی که مهاجرت gami امروز علامت زده)
    var doneToday = MV.rollDay(M, td).topics || 0;
    if (!M.plan || M.plan.date !== td) { M.plan = { date: td, per: MV.planPer(remaining + doneToday, dl) }; saveM(); }
    var per = M.plan.per, want = Math.max(1, per - doneToday), sugg = [];
    // پیشنهادها: درسکِ «ادامه بده» (اگر در ماژول‌های برنامه است)، بعد درسک‌های بعدی همان ماژول، بعد ماژول‌های بعدی
    var ct = continueTarget(), startMod = ct && mods.indexOf(ct.t.module) >= 0 ? ct.t.module : mods[0], seen = {};
    var order = [startMod].concat(mods.filter(function (m) { return m !== startMod; }));
    order.forEach(function (mid) {
      var t = mid === startMod && ct && ct.t.module === mid ? ct.t : nextTopic(mid), guard = 0;
      while (t && sugg.length < want && !seen[t.module + t.id] && guard++ < 400) { seen[t.module + t.id] = 1; sugg.push(t); t = nextTopic(mid, t.id); }
    });
    var mode = dl < 0 ? 'past' : dl === 0 ? 'today' : remaining === 0 ? 'alldone' : per === 0 ? 'final' : 'study';
    return { exam: exam, dl: dl, remaining: remaining, per: per, doneToday: doneToday, sugg: sugg, mode: mode };
  }
  function countdownHTML() {
    var P = planInfo(), lbl = MV.examLabel(track()), href = '#/weak', line = '', foot = '', prog = '';
    if (P.mode === 'study') {
      var ok = P.doneToday >= P.per;
      href = P.sugg.length ? topicHref(P.sugg[0]) : '#/weak';
      line = '<span>' + (ok ? 'برنامه‌ی امروز کامل شد ✓' : 'برنامه‌ی امروز: ' + fa(P.per) + ' درسک') + '</span><span class="cd-pv">' + fa(Math.min(P.doneToday, P.per)) + '/' + fa(P.per) + '</span>';
      prog = '<div class="bar' + (ok ? ' green' : '') + '"><i style="width:' + Math.round(Math.min(1, P.doneToday / P.per) * 100) + '%"></i></div>';
      foot = P.sugg.length ? '<span class="cd-next">' + (ok ? 'اضافه: ' : 'بعدی: ') + '<b>' + esc(P.sugg[0].title) + '</b></span><span class="cd-go">' + (ok ? 'باز هم' : 'شروع') + ' ‹</span>' : '';
    } else if (P.mode === 'final' || P.mode === 'alldone') {
      line = '<span>' + (P.mode === 'final' ? 'روزهای آخر: مرور نقاط ضعف و شبیه‌ساز' : 'همه‌ی درسک‌ها تمام شد؛ حالا مرور') + '</span>';
      foot = '<span class="cd-next">پیشنهاد امروز: <b>نقاط ضعف من</b></span><span class="cd-go">شروع ‹</span>';
    } else if (P.mode === 'today') {
      line = '<span>امروز روز امتحان است؛ موفق باشی!</span>'; href = '#/weak';
      foot = '<span class="cd-next">یک مرور سبک: <b>نقاط ضعف من</b></span><span class="cd-go">‹</span>';
    }
    if (P.mode === 'past') {
      return '<button type="button" class="card cd past" data-act="exam-date"><div class="cd-top"><span class="cd-ic">' + ic('cal') + '</span><span class="cd-tx"><b>' + lbl + ' گذشت</b><small>تاریخ امتحان بعدی را بگذار تا برنامه‌ی تازه بسازم</small></span></div></button>';
    }
    return '<a class="card cd" href="' + href + '"><div class="cd-top"><span class="cd-n">' + fa(Math.max(0, P.dl)) + '</span><span class="cd-tx"><b>روز تا ' + lbl + '</b><small>' + MV.fmtJ(P.exam) + '</small></span><span class="cd-ic">' + ic('cal') + '</span></div>' +
      '<div class="cd-plan">' + line + '</div>' + prog + (foot ? '<div class="cd-foot">' + foot + '</div>' : '') + '</a>';
  }
  function missionsHTML() {
    var L = MV.missionView(M, todayStr()), nd = L.filter(function (m) { return m.done; }).length;
    return '<div class="card ms"><div class="ms-head"><b>' + ic('flag') + 'مأموریت‌های امروز</b><span class="' + (nd === L.length ? 'all' : '') + '">' + fa(nd) + '/' + fa(L.length) + '</span></div>' +
      L.map(function (m) {
        return '<div class="mi' + (m.done ? ' done' : '') + '"><span class="mi-ck">' + (m.done ? ic('check') : '') + '</span><span class="mi-b"><span class="mi-t">' + esc(m.t) + '</span>' +
          '<span class="mi-bar"><i style="width:' + Math.round(m.pct * 100) + '%"></i></span></span><span class="mi-v">' + (m.done ? '+' + fa(m.x) : fa(m.v) + '/' + fa(m.n)) + '</span></div>';
      }).join('') + (nd === L.length ? '<div class="ms-all">هر سه انجام شد · +' + fa(MV.ALL_BONUS) + ' جایزه گرفتی</div>' : '') + '</div>';
  }
  function weakCount() { return weakList().length; }

  function viewHome() {
    if (tourNeeded()) return viewTour();
    if (placeNeeded()) return viewPlaceIntro(true);
    if (needOnboard()) return viewOnboard();
    rolloverDaily();
    var pct = overallProgress(), due = dueList().length, inBox = Object.keys(S.leitner).filter(function (id) { return anyIndex(id); }).length;
    var goalPct = Math.min(1, S.daily.xp / S.goal);
    var h = new Date().getHours();
    var hello = h < 12 ? 'صبح بخیر ☀️' : h < 17 ? 'روزت بخیر 🌤️' : 'عصرت بخیر 🌙';
    if (PROF.first) hello = hello.replace(/ (\S+)$/, '، ' + esc(PROF.first) + ' $1');
    var streak = streakShown(), litToday = S.streak.last === todayStr();
    var LV = MV.levelOf(S.xp);
    var html = '<header class="topbar home-top"><div class="brand"><img class="brand-logo" src="img/logo.svg" alt="" width="46" height="46"><h1 class="brand-name">هدهد <span class="brand-en">HodHod</span><small>ادبیات فارسی دوازدهم</small></h1></div>' +
      '<div class="top-acts"><button class="icon-btn" data-act="theme" aria-label="حالت شب">' + (S.theme === 'dark' ? ICON.sun : ICON.moon) + '</button>' +
      '<button type="button" class="av-btn" data-act="profile" aria-label="پروفایل من">' + avatar(PROF, 40) + (CH.open ? '<span class="av-elite" title="نخبه">' + ic('crown') + '</span>' : '') + '</button></div></header>';
    // نوار آمار بالا: زنجیره (+ یخ‌ها)، امتیاز (+ وادی و پیشرفت تا وادی بعد)، حلقه‌ی هدف امروز
    html += '<div class="statbar">' +
      '<a class="sb sb-streak' + (litToday ? ' lit' : '') + '" href="#/badges" aria-label="زنجیره' + (M.freeze.held ? '، ' + fa(M.freeze.held) + ' یخ' : '') + '">' +
      (M.freeze.held ? '<span class="sb-frz" title="یخ زنجیره">' + ic('snow') + fa(M.freeze.held) + '</span>' : '') +
      '<span class="sb-top">' + ic('flame') + '<b>' + fa(streak) + '</b></span><small>روز پیاپی</small></a>' +
      '<a class="sb sb-xp" href="#/badges" aria-label="امتیاز و وادی"><span class="sb-top">' + ic('star') + '<b>' + fa(S.xp) + '</b></span><small>وادی ' + esc(LV.n) + '</small>' +
      '<span class="sb-lvl" aria-hidden="true"><i style="width:' + Math.round(LV.pct * 100) + '%"></i></span></a>' +
      '<button type="button" class="sb sb-goal" data-act="settings" aria-label="هدف امروز"><span class="sb-top">' + ring(goalPct, 28, 5, 'goal-ring' + (S.daily.hit ? ' hit' : ''), S.daily.hit ? ic('check') : '') +
      '<b>' + fa(Math.min(S.daily.xp, S.goal)) + '/' + fa(S.goal) + '</b></span><small>هدف امروز</small></button></div>';
    // هدهدِ خانه (۲.۱): نگران وقتی زنجیره هست و هدف امروز نه؛ خواب در شب دیروقت؛ وگرنه آرام
    var mState = 'idle', mSet = 'idle';
    if (S.daily.hit) { mSet = 'done'; mState = 'proud'; }
    else if (streak > 0) { mState = 'worried'; mSet = 'worried'; }
    if (!S.daily.hit && streak === 0 && (h >= 23 || h < 5)) { mState = 'sleep'; mSet = 'sleep'; }
    var say = HD.line(mSet, streak), mProp = '';
    // ۳.۷: حالت زمانی — ۵ تا ۱۰ صبح چای، ۰ تا ۵ بامداد خواب‌آلود، کمتر از ۷ روز تا امتحان/کنکور با کتاب
    var exD = Math.min(MV.daysUntil(examISO()), NT.konkur ? MV.daysUntil(NT.konkur) : 999);
    if (h < 5) { mState = 'sleep'; say = 'برو بخواب! مغزت شب‌ها درس‌ها رو مرتب می‌کنه'; }
    else if (exD >= 0 && exD < 7) { mProp = 'book'; say = fa(exD) + ' روز مونده؛ با هم مرور کنیم'; }
    else if (h < 10) { mProp = 'tea'; say = 'صبح بخیر! یه چای و یه درسک؟'; }
    var fn = M.freeze.notice;
    if (fn && fn.date === todayStr() && !fn.seen) { say = fn.n > 1 ? fa(fn.n) + ' یخ مصرف شد؛ زنجیره‌ات سالم ماند!' : 'دیروز جا ماندی، ولی یخ زنجیره نجاتش داد!'; mState = 'happy'; fn.seen = 1; saveM(); }
    html += HD.mascot(mState, { size: 72, cls: 'home-masc', say: esc(say), prop: mProp });
    html += chalBannerHTML();
    // ۳.۱۸: لانه و بازی پرواز
    var nsI = nestStage(streak), nsB = streak === 0 && (S.streak.best || 0) > 0, pzB = pzStore().best || 0;
    html += '<div class="fun-row"><a class="card fun-c fun-nest' + (nsB ? ' broken' : '') + '" href="#/laneh"><span class="fun-art">' + nestSVG(nsI, nsB) + '</span><span class="fun-tx"><b>لانه‌ی هدهد</b><small>' + (nsB ? 'لانه ریخت؛ از نو بسازیم' : esc(NEST[nsI].n) + (NEST[nsI + 1] ? ' · ' + fa(NEST[nsI + 1].min - streak) + ' روز تا بعدی' : '')) + '</small></span></a>' +
      '<a class="card fun-c fun-pz" href="#/parvaz"><span class="fun-art pz-mini">☁️<span>' + HD.mascot('happy', { size: 46 }) + '</span>☁️</span><span class="fun-tx"><b>پرواز هدهد</b><small>' + (pzB ? 'رکورد: ' + fa(pzB) : 'بازی سریع بین درس‌ها') + '</small></span></a></div>';
    // کارت بزرگ «ادامه بده»
    var ct = continueTarget();
    if (ct) {
      var t = ct.t, mod = modById(t.module), u = getUnit(t.module, t.unit), tp = topicProgress(t), rc = readCount(t);
      var started = !!S.topics[topicKey(t.module, t.id)] && (rc > 0 || S.topics[topicKey(t.module, t.id)].attempts > 0);
      var step = rc < t.cards.length ? 'کارت ' + fa(Math.min(rc + 1, t.cards.length)) + ' از ' + fa(t.cards.length) : 'نوبت تمرین · ' + fa(t.questions.length) + ' سؤال';
      html += '<a class="cont" href="' + topicHref(t) + '"><div class="cont-hello">' + hello + '</div>' +
        '<div class="cont-kicker">' + (started ? 'ادامه بده' : ct.fresh ? 'از اینجا شروع کن' : 'درسک بعدی') + '</div>' +
        '<div class="cont-main"><span class="cont-ic medal">' + t.icon + '</span><div class="cont-tx"><b>' + esc(t.title) + '</b>' +
        '<small>' + (mod ? esc(mod.title) : '') + (u ? ' · ' + esc(u.title) : '') + '</small></div></div>' +
        '<div class="cont-prog"><div class="cont-bar"><i style="width:' + Math.round(tp * 100) + '%"></i></div><span>' + fa(Math.round(tp * 100)) + '٪</span></div>' +
        '<div class="cont-foot"><span class="cont-step">' + step + '</span><span class="cont-btn">' + (started ? 'ادامه بده' : 'شروع کن') + ' <b>‹</b></span></div></a>';
    } else {
      html += '<div class="cont done-all"><div class="cont-kicker">همه‌ی درسک‌ها تمام شد!</div><div class="cont-step">حالا با مرور و آزمون‌ها آماده‌ی امتحان بمان.</div></div>';
    }
    // فشرده: شمارش معکوس + برنامه‌ی امروز، مأموریت‌ها (۲.۲)
    html += '<div class="mrow">' + countdownHTML() + missionsHTML() + '</div>';
    html += nightCardHTML();
    html += placeCardHTML();
    if (S.run && ADB.examSets[S.run.set]) {
      html += '<a class="card review-cta xresume" href="#/xrun"><div class="ic">' + ic('timer') + '</div><div class="tx"><b>آزمونِ نیمه‌تمام</b><span>' + esc(ADB.examSets[S.run.set].exams[S.run.n].title) + ' · ' + mmss(xLeft()) + ' مانده</span></div><span class="chev">‹</span></a>';
    }
    var wk = weakCount();
    html += '<div class="duo"><a class="card review-cta tile" href="#/review"><div class="ic">' + ic('review') + (due ? '<span class="badge">' + fa(due) + '</span>' : '') + '</div>' +
      '<div class="tx"><b>مرور اشتباهات</b><span>' + (due ? fa(due) + ' مورد آماده' : inBox ? 'امروز مروری نیست' : 'هنوز خالی است') + '</span></div></a>' +
      '<a class="card review-cta tile t-weak" href="#/weak"><div class="ic">' + ic('bolt') + '</div><div class="tx"><b>نقاط ضعف من</b><span>' + (wk ? fa(wk) + ' سؤال برای تقویت' : 'هنوز پیدا نشده') + '</span></div></a></div>';
    html += toolsHTML();
    html += '<div class="section-title">بخش‌ها <span class="count">پیشرفت کل ' + fa(Math.round(pct * 100)) + '٪</span></div><div class="grid">';
    ADB.modules.forEach(function (m) {
      var active = m.status === 'active';
      var mp = active ? moduleProgress(m.id) : 0;
      html += '<' + (active ? 'a href="#/m/' + m.id + '"' : 'button type="button" data-act="soon"') + ' class="mod mod-' + m.color + ' mid-' + m.id + (active ? '' : ' disabled') + '">' +
        (active ? '' : '<span class="soon">به‌زودی</span>') +
        '<div class="mi">' + micon(m) + '</div><h3>' + esc(m.title) + '</h3><p>' + esc(m.desc) + '</p>' +
        (active ? '<div class="bar"><i style="width:' + (mp * 100) + '%"></i></div>' : '') +
        '</' + (active ? 'a' : 'button') + '>';
    });
    html += '</div>';
    html += '<div class="card week-card"><div class="wc-head"><b>این هفته</b><a class="wc-rep" href="#/report">' + ic('share') + 'کارنامه‌ی هفتگی</a><span class="wc-sub">' + (litToday ? 'زنجیره‌ی امروز روشن است' : streak ? 'امروز یک تمرین کوتاه، زنجیره حفظ می‌شود' : 'با یک تمرین، زنجیره را روشن کن') + '</span></div>' + weekStrip() + '</div>';
    html += '<div class="foot-note">هدهد · ادبیات فارسی دوازدهم · قدم‌به‌قدم تا نهایی<br>همه‌ی محتوا آفلاین است؛ پیشرفتت فقط روی همین دستگاه ذخیره می‌شود.</div>';
    render(html);
  }

  /* ---------- آنبوردینگ (۲.۲): هدف ← وقت روزانه ← ساعت یادآوری ← اولین درسک ---------- */
  var OBS = null;   // وضعیت موقتِ آنبوردینگ
  var OB_TRACKS = [{ v: 'nahayi', n: 'امتحان نهایی', s: 'نمره‌ی ۲۰ در نهایی فارسی ۳', i: 'cap' }, { v: 'konkur', n: 'کنکور', s: 'تست‌های ادبیات کنکور', i: 'target' }, { v: 'both', n: 'هر دو', s: 'نهایی و کنکور با هم', i: 'mount' }];
  var OB_MIN = [{ v: 5, n: 'آرام', s: 'روزی یک درسک کوتاه' }, { v: 10, n: 'منظم', s: 'پیشنهاد هدهد' }, { v: 20, n: 'جدی', s: 'تمرین کامل هر روز' }];
  var OB_TIMES = ['07:00', '14:00', '17:00', '19:00', '21:00', '22:30'];
  function viewOnboard(step) {
    if (!OBS) OBS = { step: 0, track: 'nahayi', minutes: 10, remind: '19:00', exam: MV.defaultExam('nahayi'), examSet: false };
    if (step != null) OBS.step = step;
    var st = OBS.step, html = '<div class="onb">';
    html += '<div class="onb-top"><div class="onb-dots">' + [0, 1, 2].map(function (i) { return '<i class="' + (i < st ? 'past' : i === st ? 'cur' : '') + '"></i>'; }).join('') + '</div>' +
      (st > 0 ? '<button type="button" class="onb-back" data-act="ob-step" data-v="' + (st - 1) + '">قبلی</button>' : '<button type="button" class="onb-back" data-act="ob-skip">رد شدن</button>') + '</div>';
    var say = st === 0 ? 'سلام! من هدهدم؛ تا روز امتحان کنارتم. هدفت چیه؟' : st === 1 ? 'روزی چقدر وقت داری؟ کم ولی هر روز، بهتر از زیاد و گاه‌به‌گاهه' : 'کِی بهت سر بزنم؟ (یادآوری از نسخه‌ی بعد فعال می‌شه)';
    html += HD.mascot(st === 2 ? 'happy' : 'idle', { size: 96, cls: 'onb-masc', say: esc(say) });
    if (st === 0) {
      html += '<h2 class="onb-h">هدفت چیه؟</h2><div class="onb-opts">' + OB_TRACKS.map(function (o) {
        return '<button type="button" class="onb-opt' + (OBS.track === o.v ? ' on' : '') + '" data-act="ob-track" data-v="' + o.v + '"><span class="oo-ic">' + ic(o.i) + '</span><span class="oo-tx"><b>' + o.n + '</b><small>' + o.s + '</small></span><span class="oo-ck">' + ic('check') + '</span></button>';
      }).join('') + '</div>';
      html += '<button type="button" class="onb-exam" data-act="exam-date" data-ob="1">' + ic('cal') + '<span>تاریخ ' + MV.examLabel(OBS.track) + ': <b>' + MV.fmtJ(OBS.exam) + '</b> · ' + fa(Math.max(0, MV.daysUntil(OBS.exam))) + ' روز دیگر</span><small>تغییر</small></button>';
    } else if (st === 1) {
      html += '<h2 class="onb-h">هدف روزانه</h2><div class="onb-opts">' + OB_MIN.map(function (o) {
        return '<button type="button" class="onb-opt' + (OBS.minutes === o.v ? ' on' : '') + '" data-act="ob-min" data-v="' + o.v + '"><span class="oo-ic oo-num">' + fa(o.v) + '<small>دقیقه</small></span><span class="oo-tx"><b>' + o.n + '</b><small>' + o.s + ' · ' + fa(MV.MIN_GOAL[o.v]) + ' امتیاز در روز</small></span><span class="oo-ck">' + ic('check') + '</span></button>';
      }).join('') + '</div>';
    } else {
      html += '<h2 class="onb-h">ساعت یادآوری</h2><div class="onb-times">' + OB_TIMES.map(function (t) {
        return '<button type="button" class="' + (OBS.remind === t ? 'on' : '') + '" data-act="ob-time" data-v="' + t + '">' + fa(t) + '</button>';
      }).join('') + '<button type="button" class="' + (!OBS.remind ? 'on' : '') + '" data-act="ob-time" data-v="">نمی‌خواهم</button></div>' +
        '<p class="onb-note">' + ic('bell') + 'هر روز همین ساعت، هدهد با یک اعلان کوتاه صدایت می‌کند' + (HNX ? ' (گوشی اجازه‌ی اعلان را می‌پرسد)' : '') + '. از تنظیمات هم عوضش می‌کنی.</p>';
    }
    html += '<button type="button" class="btn onb-next" data-act="' + (st < 2 ? 'ob-step' : 'ob-done') + '" data-v="' + (st + 1) + '">' + (st < 2 ? 'ادامه' : 'شروع اولین درسک') + ' <b>‹</b></button>';
    html += '</div>';
    render(html);
  }
  function finishOnboard(skip) {
    var o = OBS || { track: 'nahayi', minutes: null, remind: null, exam: MV.defaultExam('nahayi') };
    OB = { done: true, how: skip ? 'skip' : 'flow', track: o.track, minutes: skip ? null : o.minutes, remind: skip ? null : (o.remind || null), exam: o.exam, at: Date.now() };
    MV.saveOnboard(OB);
    if (!skip && MV.MIN_GOAL[o.minutes]) { S.goal = MV.MIN_GOAL[o.minutes]; rolloverDaily(); S.daily.hit = S.daily.xp >= S.goal; save(); }
    OBS = null;
    if (OB.remind) setRemind(OB.remind, true);   // یادآوری روزانه (۲.۳): روی اندروید ۱۳+ مجوز اعلان پرسیده می‌شود
    if (skip) return go('#/');
    var ct = continueTarget();
    HD.sfx('fanfare');
    go(ct ? topicHref(ct.t) : '#/');
  }

  /* انتخاب تاریخ امتحان (شمسی): گزینه‌های سریع + روز/ماه/سال */
  function examSheet(fromOb) {
    var cur = fromOb && OBS ? OBS.exam : examISO(), j = MV.jOf(cur), tr = fromOb && OBS ? OBS.track : track();
    var y0 = MV.toJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()).jy;
    var presets = MV.presetsFor(tr).map(function (p) { var s = MV.presetISO(p); return '<button type="button" class="' + (s === cur ? 'on' : '') + '" data-act="exam-preset" data-v="' + s + '" data-ob="' + (fromOb ? 1 : 0) + '">' + esc(p.n) + '<small>' + MV.fmtJ(s) + '</small></button>'; }).join('');
    function sel(id, from, to, v, lab) { var o = ''; for (var i = from; i <= to; i++) o += '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + (lab ? lab(i) : fa(i)) + '</option>'; return '<select id="' + id + '">' + o + '</select>'; }
    sheet('<h3>' + ic('cal') + 'تاریخ ' + MV.examLabel(tr) + '</h3><p class="muted">تاریخ‌های پیشنهادی تقریبی‌اند؛ با اعلام برنامه‌ی رسمی، دقیقش را بگذار.</p>' +
      '<div class="xpre">' + presets + '</div>' +
      '<div class="jdate">' + sel('jd-d', 1, 31, j.jd) + sel('jd-m', 1, 12, j.jm, function (i) { return MV.JM[i - 1]; }) + sel('jd-y', y0, y0 + 2, Math.max(y0, Math.min(y0 + 2, j.jy))) + '</div>' +
      '<div class="actions two mt"><button class="btn" data-act="exam-save" data-ob="' + (fromOb ? 1 : 0) + '">ثبت تاریخ</button><button class="btn secondary" data-act="' + (fromOb ? 'close' : 'settings') + '">بازگشت</button></div>');
  }
  function setExam(isoStr, fromOb) {
    if (fromOb && OBS) { OBS.exam = isoStr; OBS.examSet = true; closeSheet(); return viewOnboard(); }
    OB = OB || { done: true, how: 'settings', track: 'nahayi' }; OB.exam = isoStr; MV.saveOnboard(OB);
    M.plan = null; saveM();
    toast('تاریخ امتحان: ' + MV.fmtJ(isoStr), ic('cal'));
    settings();
    if (!location.hash.replace(/^#\/?/, '')) viewHome();
  }

  /* ---------- نقاط ضعف من (۲.۲) ---------- */
  function weakList() {
    return MV.weakIds(S, M, function (id) { return !!anyIndex(id); }, function () {
      // درسک‌هایی که تمرینشان زیر ۶۰٪ بوده (ضعیف‌ترین اول)
      var low = [];
      Object.keys(S.topics).forEach(function (k) {
        var st = S.topics[k]; if (!st || !st.attempts || st.mastered || st.best >= 60) return;
        var p = k.split(':'), t = getTopic(p[0], p[1]); if (t && isPathModule(p[0])) low.push({ b: st.best, q: t.questions.map(function (q) { return q.id; }) });
      });
      low.sort(function (a, b) { return a.b - b.b; });
      return low.map(function (x) { return x.q; });
    }, 15);
  }
  function startWeak() {
    var ids = weakList();
    if (!ids.length) {
      return render(topbar('نقاط ضعف من', '', '#/review') + '<div class="card empty">' + HD.mascot('happy', { size: 96, cls: 'sheet-masc' }) + '<h3>هنوز نقطه‌ضعفی پیدا نکردم!</h3><p>هر سؤالی که اشتباه بزنی یا تمرینی که کمتر از ۶۰٪ بشود، این‌جا جمع می‌شود تا ضعیف‌ترین‌ها را با هم تمرین کنیم.</p><a class="btn" href="#/">برو سراغ درس امروز</a></div>');
    }
    freshBadges = [];
    Q = { mode: 'weak', list: ids.map(anyIndex), i: 0, correct: 0, wrongIds: [], xp: 0, requeued: {}, answered: false, mastered: 0, combo: 0, t0: Date.now() };
    viewQuestion();
  }
  function isRev() { return Q && (Q.mode === 'review' || Q.mode === 'weak' || Q.mode === 'night'); }
  function revBack() { return Q && Q.mode === 'night' ? '#/' : '#/review'; }
  function revTitle() { return Q && Q.mode === 'night' ? 'بازه‌ی امشب' : Q && Q.mode === 'weak' ? 'نقاط ضعف من' : 'مرور اشتباهات'; }


  function viewModule(mid) {
    var mod = ADB.modules.filter(function (m) { return m.id === mid; })[0];
    if (!mod || mod.status !== 'active') return go('#/');
    if (mid === 'azmoon') return viewExamHome();
    if (mid === 'nahayi') return viewSimHome();
    var c = ADB.content[mid], ts = allTopics(mid);
    var mastered = ts.filter(function (t) { var s = S.topics[topicKey(mid, t.id)]; return s && s.mastered; }).length;
    var qn = ts.reduce(function (a, t) { return a + t.questions.length; }, 0);
    var html = topbar(mod.title, fa(ts.length) + ' درس · ' + fa(qn) + ' سؤال', '#/');
    html += '<div class="card goal"><div class="goal-icon" style="background:var(--green-soft)">🏅</div><div class="goal-body"><div class="t">تسلط بر درس‌ها<span>' + fa(mastered) + ' از ' + fa(ts.length) + '</span></div>' +
      '<div class="bar green"><i style="width:' + (moduleProgress(mid) * 100) + '%"></i></div></div></div>';
    if (moduleHasItems(mid)) {
      var mItems = moduleItems(mid), mDue = itemsDue(mItems).length;
      var mNew = mItems.filter(function (it) { return cardBox(it.id) === 'new'; }).length;
      html += '<a class="btn flash" href="#/cards/' + mid + '">🔁 مرور لایتنر این بخش <small>(' + fa(mDue) + ' آماده' + (!mDue && mNew ? ' · ' + fa(mNew) + ' تازه' : '') + ')</small></a>';
    }
    if (!ts.length) html += '<div class="card empty"><div class="emo">🌱</div><h3>به‌زودی</h3><p>درس‌های این بخش در حال آماده شدن است.</p></div>';
    if (ts.length) {
      if (!G.last || G.last.m !== mid) setLast(mid, null);
      var mode = G.view[mid] === 'list' ? 'list' : 'path';
      html += '<div class="seg viewseg"><button data-act="view-mode" data-m="' + mid + '" data-v="path" class="' + (mode === 'path' ? 'on' : '') + '">' + ic('mount') + ' نقشه‌ی وادی‌ها</button>' +
        '<button data-act="view-mode" data-m="' + mid + '" data-v="list" class="' + (mode === 'list' ? 'on' : '') + '">☰ فهرست</button></div>';
      if (mode === 'path') {
        html += pathHTML(mid);
        render(html);
        // خودکار تا گره‌ی فعلی (وسط صفحه)
        var cur = app.querySelector('.pnode.s-cur');
        if (cur) { var r = cur.getBoundingClientRect(); if (r.top > window.innerHeight * .62 || r.top < 0) window.scrollTo(0, Math.max(0, window.pageYOffset + r.top + r.height / 2 - window.innerHeight * .48)); }
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (app.querySelector('.vmap')) drawRoads(); });
        return;
      }
    }
    c.units.forEach(function (u, ui) {
      html += '<div class="unit-head"><span class="num">' + fa(ui + 1) + '</span><div><h3>' + esc(u.title) + '</h3><p>' + esc(u.subtitle || '') + '</p></div></div>';
      u.topics.forEach(function (t) {
        var st = S.topics[topicKey(mid, t.id)] || { read: {}, best: 0, attempts: 0 };
        var rc = Object.keys(st.read).length, p = topicProgress(t), due = topicDue(t);
        var tags = '';
        tags += '<span class="tag' + (rc >= t.cards.length ? ' read' : '') + '">📖 ' + (rc >= t.cards.length ? 'خوانده شد' : fa(rc) + ' از ' + fa(t.cards.length) + ' کارت') + '</span>';
        tags += st.attempts ? '<span class="tag score">📝 بهترین: ' + fa(st.best) + '٪</span>' : '<span class="tag">📝 ' + fa(t.questions.length) + ' سؤال</span>';
        if (t.items && t.items.length) tags += '<span class="tag cards">🗂️ ' + fa(t.items.length) + ' فلش‌کارت</span>';
        if (st.mastered) tags += '<span class="tag master">⭐ مسلط</span>';
        if (due) tags += '<span class="tag due">🔁 ' + fa(due) + ' مرور</span>';
        if (!topicOpen(t)) { html += '<button type="button" class="topic t-locked" data-act="unl-ask" data-m="' + mid + '" data-t="' + t.id + '"><span class="ti">🔒</span><span class="tb"><b>' + esc(t.title) + '</b><span class="tags"><span class="tag">قفل · با تمام کردن درسک‌های قبلی باز می‌شود</span></span></span></button>'; return; }
        html += '<a class="topic" href="#/t/' + mid + '/' + t.id + '"><span class="ti medal">' + t.icon + '</span><span class="tb"><b>' + esc(t.title) + '</b><span class="tags">' + tags + '</span></span>' +
          ring(p, 44, 5, 'mini' + (st.mastered ? ' done' : ''), st.mastered ? '✓' : fa(Math.round(p * 100))) + '</a>';
      });
    });
    render(html);
  }

  /* نقشه‌ی مسیر هفت وادی (۲.۴؛ جانشین مسیر ۱.۲۱): درسک‌های هر ماژول به ترتیب کتاب، گره‌های گرد سه‌بعدی روی جاده‌ای مارپیچ،
   * در هفت بخشِ «وادی» عطار (MV.LEVELS) با منظره و رنگ خودشان (js/valleys.js + app.css). نگاشت درسک ← وادی (valleyOf):
   * تقسیم مساوی به ترتیب کتاب؛ n ≥ ۷ ← floor(j×7/n) (هر وادی دست‌کم یک درسک، اندازه‌ها حداکثر یکی فرق دارند)؛
   * n < ۷ ← round(j×6/(n−1)) (اولی همیشه «طلب» و آخری «فقر و فنا»؛ وادی‌های خالی نمایش داده نمی‌شوند).
   * سربرگ بخش‌های (unit) کتاب داخل وادی‌ها به‌صورت برچسب کوچک می‌ماند. وضعیت‌ها همان قبلی‌اند:
   * s-done (تمام‌شده؛ تاج اگر مسلط، ستاره‌ها از بهترین نمره)، s-cur (فعلی: تپنده + هدهد + «شروع/ادامه»)، s-prog (شروع‌شده)، s-lock (نرسیده؛ قفل نیست). */
  var WIND = [0, 1, 1.6, 1, 0, -1, -1.6, -1];
  function valleyOf(j, n) { return n >= 7 ? Math.floor(j * 7 / n) : n <= 1 ? 0 : Math.round(j * 6 / (n - 1)); }
  function starsOf(st) { if (!st || !st.attempts) return 0; return st.best >= 90 ? 3 : st.best >= 70 ? 2 : 1; }
  function pathHTML(mid) {
    var cur = currentTopic(mid), c = ADB.content[mid], list = [];
    c.units.forEach(function (u, ui) { u.topics.forEach(function (t, ti) { list.push({ t: t, u: u, ui: ui, first: ti === 0 }); }); });
    var n = list.length, groups = [[], [], [], [], [], [], []], multiUnit = c.units.length > 1, row = 0;
    list.forEach(function (x, j) { groups[valleyOf(j, n)].push(x); });
    var h = '<div class="vmap">';
    groups.forEach(function (g, vi) {
      if (!g.length) return;
      var L = MV.LEVELS[vi], nd = g.filter(function (x) { return topicDone(x.t); }).length, all = nd === g.length;
      var u0 = g[0].u, u1 = g[g.length - 1].u;
      var range = multiUnit ? (u0 === u1 ? u0.title : u0.title + ' تا ' + u1.title) : '';
      h += '<section class="valley v-' + HV.KEYS[vi] + (all ? ' v-all' : '') + '" data-v="' + vi + '" aria-label="وادی ' + esc(L.n) + '">' +
        '<header class="vhead">' + HV.scene(vi) +
        '<div class="vplaque"><small>وادی ' + fa(vi + 1) + ' از ۷</small><h3>' + esc(L.n) + '</h3></div>' +
        '<span class="vcount">' + (all ? ic('check') : '') + fa(nd) + '/' + fa(g.length) + '</span></header>' +
        '<div class="vbody">' + HV.body(vi) +
        '<p class="vcap">' + esc(L.d) + (range ? '<small>' + esc(range) + '</small>' : '') + '</p><div class="pnodes">';
      g.forEach(function (x, gi) {
        var t = x.t;
        if (multiUnit && x.first) h += '<div class="ulabel"><span>بخش ' + fa(x.ui + 1) + '</span>' + esc(x.u.title) + '</div>';
        var st = S.topics[topicKey(mid, t.id)], done = topicDone(t), p = topicProgress(t);
        var open = topicOpen(t), cls = done ? 's-done' : !open ? 's-lock s-locked' : cur && cur.id === t.id ? 's-cur' : p > 0 ? 's-prog' : 's-lock';
        var mastered = !!(st && st.mastered), k = WIND[row++ % WIND.length], stars = done ? starsOf(st) : 0;
        var core = done ? ic(mastered ? 'crown' : 'check', 'pn-ic') : !open ? '<span class="pn-lk">🔒</span>' : ic('star', 'pn-ic');
        var state = done ? (mastered ? 'مسلط' : 'تمام‌شده') : cls === 's-cur' ? 'درسک فعلی' : p > 0 ? 'شروع‌شده' : 'هنوز شروع نشده';
        if (!open) state = 'قفل';
        h += (open ? '<a class="pnode ' + cls + (mastered ? ' s-master' : '') + '" href="#/t/' + mid + '/' + t.id + '"' : '<button type="button" class="pnode ' + cls + '" data-act="unl-ask" data-m="' + mid + '" data-t="' + t.id + '"') + ' style="--k:' + k + '" aria-label="' + esc(t.title) + '، ' + state + '">' +
          (cls === 's-cur' ? '<span class="pn-tip">' + (p > 0 ? 'ادامه' : 'شروع') + '</span>' : '') +
          '<span class="pn-ring" style="--p:' + Math.round((done ? 1 : p) * 100) + '%"><span class="pn-core">' + core + '</span>' +
          (cls === 's-cur' ? HD.mascot('idle', { size: 66, cls: 'pn-masc ' + (k > 0 ? 'side-l' : 'side-r') }) : '') + '</span>' +
          (stars ? '<span class="pn-stars" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<i class="' + (i < stars ? 'on' : '') + '">' + ic('star') + '</i>'; }).join('') + '</span>' : '') +
          '<span class="pn-label">' + esc(t.title) + '</span>' + (open ? '</a>' : '</button>');
      });
      h += '</div></div></section>';
    });
    return h + '<div class="path-end">' + ic('trophy') + ' پایان سفر: قاف</div></div>';
  }
  // جاده‌ی مارپیچ پشت گره‌ها: پس از چیدمان، از مرکز گره‌ها (بدون اثر انیمیشن‌ها: offsetTop + --k) یک منحنی نرم
  function drawRoads() {
    var bodies = app.querySelectorAll('.vbody');
    bodies.forEach(function (b) {
      var svg = b.querySelector('.vbg'); if (!svg) return;
      var W = b.clientWidth, H = b.clientHeight, amp = parseFloat(getComputedStyle(b.querySelector('.pnodes') || b).getPropertyValue('--amp')) || 52;
      var pts = [];
      b.querySelectorAll('.pnode').forEach(function (nd) {
        var core = nd.querySelector('.pn-core'), y = 0, el = core;
        while (el && el !== b) { y += el.offsetTop; el = el.offsetParent; }
        if (el !== b) return;
        pts.push([W / 2 + (parseFloat(nd.style.getPropertyValue('--k')) || 0) * amp, y + core.offsetHeight / 2]);
      });
      if (!pts.length) return;
      var d = 'M' + pts[0][0].toFixed(1) + ' ' + Math.max(0, pts[0][1] - 60).toFixed(1) + ' L' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], c2 = pts[i], dy = (c2[1] - a[1]) / 2;
        d += ' C' + a[0].toFixed(1) + ' ' + (a[1] + dy).toFixed(1) + ' ' + c2[0].toFixed(1) + ' ' + (c2[1] - dy).toFixed(1) + ' ' + c2[0].toFixed(1) + ' ' + c2[1].toFixed(1);
      }
      var last = pts[pts.length - 1]; d += ' L' + last[0].toFixed(1) + ' ' + Math.min(H, last[1] + 70).toFixed(1);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
      svg.querySelector('.vroad').setAttribute('d', d); svg.querySelector('.vroad2').setAttribute('d', d);
    });
  }
  var roadT = null;
  function drawRoadsSoon() { clearTimeout(roadT); roadT = setTimeout(drawRoads, 150); }

  function viewTopic(mid, tid) {
    var t = getTopic(mid, tid); if (!t) return go('#/m/' + mid);
    S.lastTopic = { m: mid, t: tid }; save(); setLast(mid, tid);
    var st = tState(mid, tid), rc = Object.keys(st.read).length;
    var firstUnread = 0; for (var i = 0; i < t.cards.length; i++) { if (!st.read[i]) { firstUnread = i; break; } if (i === t.cards.length - 1) firstUnread = 0; }
    var html = topbar(t.title, '', '#/m/' + mid);
    html += '<div class="card topic-hero"><div class="big medal">' + t.icon + '</div><h2>' + esc(t.title) + '</h2>' +
      '<p>' + (st.mastered ? '⭐ این درس را مسلط شده‌ای' : 'برای تسلط: همه‌ی کارت‌ها را بخوان و در تمرین دست‌کم ۸۰٪ بگیر') + '</p>' +
      '<div class="stats3"><div class="stat"><b>' + fa(rc) + ' از ' + fa(t.cards.length) + '</b><span>کارت خوانده‌شده</span></div>' +
      '<div class="stat"><b>' + (st.attempts ? fa(st.best) + '٪' : '—') + '</b><span>بهترین نمره</span></div>' +
      '<div class="stat"><b>' + fa(topicInBox(t)) + '</b><span>در جعبه‌ی مرور</span></div></div></div>';
    if (t.items && t.items.length) {
      var nNew = 0, nDone = 0, nBox = 0, nDue = itemsDue(t.items).length;
      t.items.forEach(function (it) { var b = cardBox(it.id); if (b === 'new') nNew++; else if (b === 'done') nDone++; else nBox++; });
      html += '<a class="btn flash" href="#/cards/' + mid + '/' + tid + '">🗂️ فلش‌کارت لایتنر <small>(' + fa(t.items.length) + ')</small></a>' +
        '<div class="fsum"><span class="bx bx-1">🔁 ' + fa(nDue) + ' آماده</span><span class="bx bx-new">✨ ' + fa(nNew) + ' تازه</span><span class="bx bx-3">🗃️ ' + fa(nBox) + ' در جعبه</span><span class="bx bx-done">🌟 ' + fa(nDone) + ' یادگرفته</span>' +
        '<a class="fsum-link" href="#/list/' + mid + '/' + tid + '">📋 فهرست کامل ‹</a></div>';
    }
    html += '<div class="actions two"><a class="btn" href="#/learn/' + mid + '/' + tid + '/' + firstUnread + '">📖 ' + (rc === 0 ? 'شروع درس' : rc < t.cards.length ? 'ادامه‌ی درس' : 'مرور درس') + ' <small>(' + fa(t.cards.length) + ' کارت)</small></a>' +
      '<a class="btn teal" href="#/quiz/' + mid + '/' + tid + '">✏️ تمرین <small>(' + (mid === 'bank' ? fa(bankOpenQs(t).length) + ' از ' + fa(t.questions.length) : fa(t.questions.length)) + ' سؤال)</small></a></div>';
    if (mid === 'bank' && bankOpenQs(t).length < t.questions.length) html += '<p class="muted center unl-note">🔒 سؤال‌ها مرحله‌به‌مرحله باز می‌شوند: به هر سؤال که جواب بدهی، سؤال بعدی باز می‌شود.</p>';
    html += '<div class="section-title">کارت‌های درس</div><div class="card card-list">';
    t.cards.forEach(function (c, i) {
      var k = KIND[c.k];
      html += '<a class="li' + (st.read[i] ? ' done' : '') + '" href="#/learn/' + mid + '/' + tid + '/' + i + '"><span class="dot">✓</span><span class="h">' + esc(c.h) + '</span><span class="kind k-' + c.k + '" style="background:var(--ksoft);color:var(--kc)">' + k.i + ' ' + k.n + '</span></a>';
    });
    html += '</div>';
    render(html);
  }

  var lastCardIdx = null;
  function viewLearn(mid, tid, idx) {
    var t = getTopic(mid, tid); if (!t) return go('#/m/' + mid);
    idx = Math.max(0, Math.min(t.cards.length - 1, parseInt(idx, 10) || 0));
    var st = tState(mid, tid), c = t.cards[idx], k = KIND[c.k];
    if (!G.last || G.last.m !== mid || G.last.t !== tid) { S.lastTopic = { m: mid, t: tid }; save(); setLast(mid, tid); }
    var dir = lastCardIdx == null ? '' : idx > lastCardIdx ? 'anim-next' : idx < lastCardIdx ? 'anim-prev' : '';
    lastCardIdx = idx;
    var html = topbar(t.title, 'کارت ' + fa(idx + 1) + ' از ' + fa(t.cards.length), '#/t/' + mid + '/' + tid);
    html += '<div class="lesson-progress">' + t.cards.map(function (_, i) { return '<i class="' + (i === idx ? 'cur' : st.read[i] ? 'read' : '') + '"></i>'; }).join('') + '</div>';
    html += '<article class="lcard k-' + c.k + ' ' + dir + '" id="lcard">' + HV.sarlowh() + '<div class="khead"><span class="kbadge">' + k.i + ' ' + k.n + '</span><span class="kno">' + (st.read[idx] ? '✓ خوانده شد' : '') + '</span></div>' +
      '<h3>' + esc(c.h) + '</h3><div class="rich">' + rich(c.b) + '</div></article>';
    var isLast = idx === t.cards.length - 1;
    html += '<div class="lesson-nav">' +
      (idx > 0 ? '<a class="btn secondary" href="#/learn/' + mid + '/' + tid + '/' + (idx - 1) + '">قبلی</a>' : '<a class="btn secondary" href="#/t/' + mid + '/' + tid + '">فهرست</a>') +
      '<button class="btn' + (isLast ? ' teal' : '') + '" data-act="read" data-m="' + mid + '" data-t="' + tid + '" data-i="' + idx + '">' + (isLast ? 'خواندم ✓ برو به تمرین' : 'خواندم ✓ بعدی') + '</button></div>';
    html += '<div class="swipe-hint">برای جابه‌جایی بین کارت‌ها می‌توانی انگشتت را بکشی</div>';
    render(html, dir ? "none" : "");   // کارت خودش می‌لغزد؛ گذار صفحه تکرار نشود
    attachSwipe($('#lcard'), function (d) {
      // در راست‌به‌چپ: کشیدن به راست ← کارت بعد
      if (d > 0 && idx < t.cards.length - 1) go('#/learn/' + mid + '/' + tid + '/' + (idx + 1));
      if (d < 0 && idx > 0) go('#/learn/' + mid + '/' + tid + '/' + (idx - 1));
    });
  }
  function attachSwipe(el, cb) {
    if (!el) return; var x0 = null, y0 = null;
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) cb(dx); x0 = null;
    }, { passive: true });
  }
  function markRead(mid, tid, idx, evt) {
    var t = getTopic(mid, tid), st = tState(mid, tid);
    if (!st.read[idx]) { st.read[idx] = 1; save(); addXP(2, evt); motivEvt('card'); }
    checkMastery(t);
    if (markDone(t)) toast('✅ درسک «' + t.title + '» تمام شد! +' + fa(DONE_XP) + ' امتیاز');
    if (idx < t.cards.length - 1) go('#/learn/' + mid + '/' + tid + '/' + (idx + 1));
    else {
      if (Object.keys(st.read).length >= t.cards.length) toast('📖 همه‌ی کارت‌های این درس را خواندی!');
      go('#/quiz/' + mid + '/' + tid);
    }
  }
  function checkMastery(t, quiet) {
    var st = tState(t.module, t.id);
    if (st.mastered) return false;
    if (Object.keys(st.read).length >= t.cards.length && st.best >= 80) {
      st.mastered = true; save();
      addXP(50);
      if (!quiet) setTimeout(function () { celebrate(t); }, 350);
      return true;
    }
    return false;
  }
  function celebrate(t) {
    confetti();
    HD.sfx('fanfare'); HD.buzz('celebrate');
    sheet('<div class="celebrate">' + HD.mascot('celebrate', { size: 110, cls: 'sheet-masc' }) + '<h3>آفرین! مسلط شدی</h3><p>درس «' + esc(t.title) + '» را کامل خواندی و در تمرینش عالی بودی. ۵۰ امتیاز جایزه گرفتی!</p>' +
      '<button class="btn" data-act="close">ادامه می‌دهم</button></div>');
  }

  /* ---------- جلسه‌ی پرسش (مشترک بین تمرین و مرور) ---------- */
  var Q = null; // { mode, mid, tid, list:[q], i, correct, wrong:[], xp, requeued:{} }
  function startQuiz(mid, tid) {
    var t = getTopic(mid, tid); if (!t) return go('#/');
    S.lastTopic = { m: mid, t: tid }; save(); setLast(mid, tid);
    freshBadges = [];
    Q = { mode: 'quiz', mid: mid, tid: tid, list: mid === 'bank' ? bankOpenQs(t) : shuffle(t.questions), i: 0, correct: 0, wrongIds: [], xp: 0, requeued: {}, answered: false, combo: 0, t0: Date.now() };
    viewQuestion();
  }
  function startReview() {
    var ids = shuffle(dueList()).slice(0, 20);
    Q = { mode: 'review', list: ids.map(anyIndex), i: 0, correct: 0, wrongIds: [], xp: 0, requeued: {}, answered: false, mastered: 0, combo: 0, t0: Date.now() };
    viewQuestion();
  }
  /* ---------- فلش‌کارت لایتنر ---------- */
  var SESSION_MAX = 20;
  // جلسه‌ی یک درس: اول آماده‌ها، بعد تازه‌ها (به ترتیب کتاب)، بعد بقیه؛ جلسه‌ی ماژول: آماده‌ها، وگرنه تازه‌ها
  function cardSessionList(mid, tid, onlyIds) {
    if (onlyIds) return onlyIds.map(anyIndex).filter(isCard).slice(0, SESSION_MAX);
    var items = tid ? ((getTopic(mid, tid) || {}).items || []) : moduleItems(mid);
    var due = shuffle(itemsDue(items));
    var fresh = items.filter(function (it) { return cardBox(it.id) === 'new'; });
    if (!tid) return (due.length ? due : fresh).slice(0, SESSION_MAX);
    var dueSet = {}; due.concat(fresh).forEach(function (it) { dueSet[it.id] = 1; });
    var rest = items.filter(function (it) { return !dueSet[it.id]; }).sort(function (a, b) {
      var La = S.leitner[a.id], Lb = S.leitner[b.id];
      return (La ? La.due : Infinity) - (Lb ? Lb.due : Infinity);
    });
    return due.concat(fresh, rest).slice(0, SESSION_MAX);
  }
  function startCards(mid, tid, onlyIds) {
    var mod = ADB.modules.filter(function (m) { return m.id === mid; })[0];
    if (!mod || (tid && !getTopic(mid, tid))) return go('#/');
    if (tid) { S.lastTopic = { m: mid, t: tid }; save(); }
    var list = cardSessionList(mid, tid, onlyIds);
    Q = { mode: 'cards', mid: mid, tid: tid || null, list: list, i: 0, correct: 0, wrongIds: [], xp: 0, requeued: {}, answered: false, mastered: 0, combo: 0, t0: Date.now() };
    if (!list.length) {
      var back = tid ? '#/t/' + mid + '/' + tid : '#/m/' + mid;
      return render(topbar('فلش‌کارت لایتنر', mod.title, back) +
        '<div class="card empty"><div class="emo">🗂️</div><h3>' + (moduleItems(mid).length ? 'امروز کارتی برای مرور نمانده!' : 'هنوز فلش‌کارتی نیست') + '</h3><p>' +
        (moduleItems(mid).length ? 'همه‌ی کارت‌های آماده را مرور کرده‌ای؛ بقیه در روزهای آینده آماده می‌شوند.' : 'کارت‌های این بخش به‌زودی اضافه می‌شوند.') + '</p><a class="btn secondary" href="' + back + '">بازگشت</a></div>');
    }
    viewQuestion();
  }
  function viewFlash() {
    var q = Q.list[Q.i], total = Q.list.length, t = getTopic(q.module, q.topic);
    var mod = ADB.modules.filter(function (m) { return m.id === q.module; })[0];
    Q.answered = false; Q.flipped = false; Q.order = null;
    var back = isRev() ? revBack() : Q.tid ? '#/t/' + Q.mid + '/' + Q.tid : '#/m/' + Q.mid;
    var title = isRev() ? revTitle() : 'فلش‌کارت: ' + (Q.tid ? t.title : mod.title);
    var html = topbar(title, isRev() || !Q.tid ? t.title : '', back);
    html += '<div class="qhead"><span class="n">' + fa(Q.i + 1) + ' از ' + fa(total) + '</span><div class="bar"><i data-from="' + (Math.max(0, Q.i - 1) / total * 100) + '%" style="width:' + (Q.i / total * 100) + '%"></i></div><span class="n qok">' + ic('check') + fa(Q.correct) + '</span></div>';
    html += '<div class="fcard-wrap"><div class="fcard" id="fcard" data-act="flip" role="button" aria-label="برگرداندن کارت">' +
      '<div class="fface front"><div class="fhead">' + boxBadge(q.id) + '<span class="fmod">' + (mod ? mod.icon + ' ' + esc(mod.title) : '') + '</span></div>' +
      '<div class="ffront rich">' + rich(q.f) + '</div><div class="fhint">👆 برای دیدن پاسخ بزن</div></div>' +
      '<div class="fface back" aria-hidden="true"><div class="fhead"><span class="bx bx-3">💡 پاسخ</span><span class="fmod">' + esc(t.title) + '</span></div>' +
      '<div class="fq rich">' + rich(q.f) + '</div><div class="fback rich">' + rich(q.b) + '</div>' +
      (q.x ? '<div class="fctx"><div class="l">در متن کتاب</div><div class="rich">' + rich(q.x) + '</div></div>' : '') + '</div>' +
      '</div></div>';
    html += '<div class="fctl" id="fctl"><button class="btn teal" data-act="flip">نمایش پاسخ</button></div>';
    render(html);
    attachSwipe($('#fcard'), function () { flip(); });
  }
  function flip() {
    var c = $('#fcard'); if (!c || Q.answered) return;
    Q.flipped = !Q.flipped;
    c.classList.toggle('flipped', Q.flipped); fitSoon();
    c.querySelector('.front').setAttribute('aria-hidden', Q.flipped ? 'true' : 'false');
    c.querySelector('.back').setAttribute('aria-hidden', Q.flipped ? 'false' : 'true');
    if (Q.flipped && !$('#fgrade')) {
      $('#fctl').innerHTML = '<div class="selfgrade" id="fgrade"><button class="btn bad" data-act="fgrade" data-ok="0">✗ بلد نبودم</button><button class="btn good" data-act="fgrade" data-ok="1">✓ بلد بودم</button></div>';
    }
  }
  function cardGrade(ok, evt) {
    if (Q.answered || !Q.flipped) return; Q.answered = true;
    var q = Q.list[Q.i], info = recordAnswer(q, ok, evt);
    if (ok) { HD.sfx(Q.combo === 5 || Q.combo === 10 ? 'combo' : 'correct'); HD.buzz('correct'); } else { HD.sfx('wrong'); HD.buzz('wrong'); }
    $('#fctl').innerHTML = '<div class="verdict ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✅ ' : '📌 ') + '<span style="font-weight:700">' + esc(info.note) + '</span>' +
      (info.xp ? '<span class="xp">+' + fa(info.xp) + '</span>' : '') + '</div>';
    var at = Q.i;
    setTimeout(function () { if (Q && Q.i === at && Q.answered) { Q.i += 1; viewQuestion(); } }, 650);
  }

  /* ---------- ۳.۱۷: کمک هدهد — دو گزینه‌ی غلط را با منقارش برمی‌دارد ---------- */
  var HINT_PRICE = 20;
  function hintRow() {
    var bal = MV.balance(M, S);
    return '<div class="hint-row" id="hintrow"><span class="hint-m">' + HD.mascot('thinking', { size: 48 }) + '</span><button type="button" class="btn ghost pill hint-btn' + (bal < HINT_PRICE ? ' off' : '') + '" data-act="hint">🪶 کمک هدهد <small>' + ic('star') + fa(HINT_PRICE) + '</small></button><small class="hint-tx">دو گزینه‌ی غلط حذف می‌شود</small></div>';
  }
  function useHint() {
    var q = Q && Q.list[Q.i], row = $('#hintrow'); if (!q || q.t !== 'mc' || Q.answered || !row || row.classList.contains('used')) return;
    var m = row.querySelector('.masc'), bal = MV.balance(M, S);
    if (bal < HINT_PRICE) { toast('موجودی کافی نیست؛ با چند جواب درست جمعش کن', ic('star')); if (m) { HD.setMascot(m, 'sad'); HD.sing('sad', m); } return; }
    M.spent += HINT_PRICE; saveM(); Q.hints = (Q.hints || 0) + 1;
    var wrong = shuffle([0, 1, 2, 3].filter(function (i) { return i !== q.a; })).slice(0, 2);
    row.classList.add('used');
    if (m) { HD.setMascot(m, 'excited'); m.classList.add('rx-jump'); HD.sing('curious', m); }
    wrong.forEach(function (oi, k) {
      var b = $('#opts .opt[data-o="' + oi + '"]'); if (!b) return;
      setTimeout(function () { b.classList.add('cut'); b.disabled = true; b.setAttribute('aria-disabled', 'true'); var f = document.createElement('span'); f.className = 'cut-f'; f.textContent = '🪶'; b.appendChild(f); }, 260 + k * 320);
    });
    var bt = row.querySelector('.hint-btn'); if (bt) { bt.disabled = true; bt.innerHTML = '🪶 دو گزینه رفت! حالا تو انتخاب کن'; }
    var tx = row.querySelector('.hint-tx'); if (tx) tx.textContent = '';
  }
  function viewQuestion() {
    if (!Q) return go('#/');
    if (Q.i >= Q.list.length) return viewResult();
    if (isCard(Q.list[Q.i])) return viewFlash();
    var q = Q.list[Q.i], total = Q.list.length;
    Q.answered = false;
    Q.order = q.t === 'mc' ? shuffle([0, 1, 2, 3]) : null;
    var t = getTopic(q.module, q.topic);
    var back = Q.mode === 'quiz' ? '#/t/' + Q.mid + '/' + Q.tid : revBack();
    var html = topbar(Q.mode === 'quiz' ? 'تمرین: ' + t.title : revTitle(), isRev() ? t.title : '', back);
    html += '<div class="qhead"><span class="n">' + fa(Q.i + 1) + ' از ' + fa(total) + '</span><div class="bar"><i data-from="' + (Math.max(0, Q.i - 1) / total * 100) + '%" style="width:' + (Q.i / total * 100) + '%"></i></div><span class="n qok">' + ic('check') + fa(Q.correct) + '</span>' + comboHTML() + '</div>';
    html += '<div class="qcard" id="qcard">';
    if (q.src) html += '<div class="qsrc">🪪 ' + esc(q.src) + (q.bar ? ' <span class="qbar">بارم ' + esc(q.bar) + '</span>' : '') + '</div>';
    if (q.t === 'mc') {
      html += '<span class="qtype">' + ic('target') + ' تستی (چهارگزینه‌ای)</span>' + stemHTML(q.q) + '<div class="opts" id="opts">' +
        Q.order.map(function (oi, pos) { return '<button class="opt" data-act="pick" data-o="' + oi + '"><span class="on">' + LETTERS[pos] + '</span><span class="ot">' + inline(q.o[oi]) + '</span></button>'; }).join('') + '</div>' + hintRow();
    } else {
      html += '<span class="qtype sa">✍️ پاسخ کوتاه (سبک نهایی)</span>' + stemHTML(q.q) + '' +
        '<textarea class="sa-input" id="sa" placeholder="پاسخت را اینجا بنویس (اختیاری)، بعد پاسخ درست را ببین…"></textarea>' +
        '<div class="qfoot" id="safoot"><button class="btn teal" data-act="reveal">نمایش پاسخ</button></div>';
    }
    html += '<div id="after"></div></div>';
    render(html, Q.i > 0 ? 'q' : '');
  }
  // شماره‌ی گزینه‌ها در «روش حل» با ترتیب درهم‌شده‌ی نمایش هماهنگ می‌شود
  function remapOpt(txt) {
    if (!Q || !Q.order) return txt;
    var D = '۰۱۲۳۴';
    return txt.replace(/(گزینه(?:\u200c|\s)?(?:ی|ٔ)?\s*)([۱-۴1-4])(?![0-9۰-۹])/g, function (m, pre, d) {
      var n = D.indexOf(d); if (n < 0) n = +d; var pos = Q.order.indexOf(n - 1);
      return pos < 0 ? m : pre + LETTERS[pos];
    });
  }
  function solveHTML(q) {
    return '<div class="solve"><h4>' + ic('compass') + ' روش حل</h4><ol>' + q.s.map(function (s) { return '<li>' + inline(q.t === 'mc' ? remapOpt(s) : s) + '</li>'; }).join('') + '</ol></div>';
  }
  function recordAnswer(q, ok, evt) {
    S.answered += 1; if (ok) S.correct += 1;
    unlNoteQ(q);
    Q.combo = ok ? (Q.combo || 0) + 1 : 0;
    var xp = 0, note = '';
    if (ok) {
      Q.correct += 1;
      xp = isRev() ? 5 : Q.mode === 'cards' ? 3 : (q.t === 'mc' ? 10 : 8);
      var r = leitnerRight(q.id, isCard(q));
      if (r === 'mastered') { note = isCard(q) ? '🌟 این کارت را یاد گرفتی!' : '🌟 این سؤال از جعبه‌ی مرور بیرون آمد!'; if (Q.mode !== 'quiz') Q.mastered += 1; }
      else if (r === 'up') note = 'رفت به جعبه‌ی ' + fa(S.leitner[q.id].box) + ' لایتنر';
    } else {
      Q.wrongIds.push(q.id);
      leitnerWrong(q.id);
      var again = Q.mode !== 'quiz' && !Q.requeued[q.id];
      note = Q.mode === 'quiz' ? 'به «مرور اشتباهات» اضافه شد' : isCard(q) ? (again ? 'جعبه‌ی ۱؛ آخر همین جلسه دوباره می‌آید' : 'جعبه‌ی ۱؛ به‌زودی دوباره می‌بینی‌اش') : 'دوباره در همین جلسه پرسیده می‌شود';
      if (again) { Q.requeued[q.id] = 1; Q.list.push(q); }
    }
    save();
    if (xp) { Q.xp += xp; addXP(xp, evt); }
    motivEvt('answer', { id: q.id, ok: ok, rev: Q.mode !== 'quiz', combo: Q.combo });
    if (HNX) HNX.noteAnswer(ok);
    hcMood();
    return { xp: xp, note: note };
  }
  /* ---------- بازخورد پاسخ (۲.۱): رنگ + پاپ/لرزش، صدا، لرزش گوشی، هدهد، نوار پایینِ فنری، شمارنده‌ی شعله ---------- */
  function comboHTML() {
    var n = Q && Q.combo || 0; if (n < 3) return '<span class="combo" id="combo" hidden></span>';
    return '<span class="combo' + (n >= 5 ? ' hot' : '') + '" id="combo" style="--cs:' + (1 + Math.min(n - 3, 7) * .045).toFixed(3) + '">' + ic('flame') + fa(n) + ' پشت‌سرهم</span>';
  }
  function updateCombo(bump) {
    var el = $('#combo'); if (!el) return;
    var tmp = document.createElement('div'); tmp.innerHTML = comboHTML(); var nw = tmp.firstChild;
    el.replaceWith(nw);
    if (bump && Q.combo >= 3 && !RM()) nw.classList.add('bump');
  }
  // اثرهای حسی پاسخ؛ برمی‌گرداند حالت و جمله‌ی هدهد
  // ۳.۱۵: واکنشِ هدهد به جواب‌ها — ری‌اکشن‌های متنوع، بمبِ هیجان برای درست، حرص برای غلط
  var AFX = { prev: 0, wrongRun: 0, lastOk: '', lastNo: '' };
  function pickNew(arr, key) { var x, k = 0; do { x = arr[Math.floor(Math.random() * arr.length)]; k++; } while (arr.length > 1 && x === AFX[key] && k < 6); AFX[key] = x; return x; }
  var OK_MOVES = ['r-spin', 'r-flap', 'rx-jump', 'r-dance', 'rx-flip', 'rx-clap', 'rx-wiggle'];
  var NO_MOVES = ['rx-stomp', 'rx-shake', 'rx-facepalm', 'r-dizzy', 'rx-steam'];
  // ۳.۱۶: گزینه‌های هدهد (شدت واکنش، عصبانیت، بمب) روی خروجیِ واکنش اعمال می‌شود
  function answerFx(ok) {
    var o = answerFx0(ok), pf = HD.prefs(), v = pf.vibe;
    if (!ok && !pf.anger && o.st === 'angry') { o.st = 'sad'; o.say = HD.line('sad'); o.sing = o.sing === 'angry' ? 'sad' : o.sing; o.cls = 'rx-nod'; }
    if (!ok && !pf.anger && o.then === 'angry') { o.then = 'sad'; o.sing2 = 'sad'; o.cls = 'rx-nod'; }
    if (v === 'calm') {
      if (o.st === 'hype') { o.st = 'happy'; o.sing = 'happy'; o.word = ''; }
      o.cls = ok ? 'rx-flap' : 'rx-nod'; o.boom = o.boom ? 1 : 0; o.bad = o.bad ? 1 : 0; if (o.boom && !o.word) o.boom = 0;
    } else if (v === 'max') {
      if (ok) { o.boom = Math.min(3, (o.boom || 1) + 1); if (!o.word) o.word = ['بوم!', 'عالی!', 'ایول!', 'هورا!', 'ترکوندی!'][Math.floor(Math.random() * 5)]; if (o.st === 'happy') { o.st = 'hype'; o.sing = 'hype'; } }
      else o.bad = 2;
    }
    if (!pf.boom) { o.boom = 0; o.bad = o.bad ? 1 : 0; }
    return o;
  }
  function answerFx0(ok) {
    var n = Q.combo || 0, prev = AFX.prev, wr = AFX.wrongRun;
    AFX.prev = ok ? n : 0; AFX.wrongRun = ok ? 0 : wr + 1;
    if (ok) {
      if (n === 5 || n === 10 || (n > 10 && n % 5 === 0)) { HD.sfx(n >= 10 ? 'combo10' : 'combo'); HD.buzz('combo'); }
      else { HD.sfx('correct'); HD.buzz('correct'); }
      updateCombo(true);
      if (n === 5) toast('۵ تا پشت‌سرهم! هدهد آتیش گرفت', ic('flame'));
      rxNote(true);
      var fire = n >= 5 ? ' rx-fire' : '';
      if (n >= 10 && n % 5 === 0) return { cls: 'r-spin' + fire, st: 'celebrate', say: HD.line('combo', n), sing: 'party', boom: 3, word: fa(n) + ' تایی!' };
      if (n === 5) return { cls: 'rx-flip' + fire, st: 'excited', say: HD.line('excited'), sing: 'excited', boom: 2, word: 'بوووم!' };
      if (n === 3) return { cls: 'rx-jump', st: 'proud', say: HD.line('proud'), sing: 'proud', boom: 2, word: 'سه‌تایی!' };
      if (wr >= 2) return { cls: 'rx-flip', st: 'hype', say: HD.line('comeback'), sing: 'hype', boom: 2, word: 'برگشتی!' };
      var hype = Math.random() < .45;
      return { cls: pickNew(OK_MOVES, 'lastOk') + fire, st: hype ? 'hype' : 'happy', say: hype ? HD.line('hype') : (n >= 3 && Math.random() < .6 ? HD.line('combo', n) : HD.line('happy')), sing: hype ? 'hype' : (Math.random() < .5 ? 'happy' : ''), boom: hype ? 2 : 1, word: hype ? ['بوم!', 'عالی!', 'ایول!', 'هورا!'][Math.floor(Math.random() * 4)] : '' };
    }
    HD.sfx('wrong'); HD.buzz('wrong'); updateCombo(false); rxNote(false);
    if (prev >= 3) return { cls: 'rx-stomp', st: 'surprised', then: 'angry', say: HD.line('broke', prev), sing: 'surprised', sing2: 'angry', bad: 2 };
    if (wr >= 1) return { cls: 'rx-nod', st: 'thinking', say: HD.line('again'), sing: 'curious', bad: 1 };
    var mad = Math.random() < .55;
    return { cls: mad ? pickNew(NO_MOVES, 'lastNo') : 'rx-nod', st: mad ? 'angry' : 'sad', say: mad ? HD.line('angry') : HD.line('sad'), sing: mad ? 'angry' : (Math.random() < .5 ? 'sad' : ''), bad: mad ? 2 : 1 };
  }
  // بمبِ هیجان: حلقه‌ی موج، جرقه‌ها و کلمه‌ی پاپ‌آپ از روی هدهد؛ lvl ۳ = کاغذرنگی و لرزش صفحه
  function boomAt(el, lvl, word) {
    if (!el || RM()) return;
    var r = el.getBoundingClientRect(), zk = zr(), x = (r.left + r.width / 2) / zk, y = (r.top + r.height / 2) / zk;
    var b = document.createElement('div'); b.className = 'hd-boom lv' + lvl; b.style.left = x + 'px'; b.style.top = y + 'px';
    var cols = ['#F2B33D', '#FFD27A', '#F28A1E', '#58CC02', '#7FD6D0', '#FF6B6B'], h = '<i class="bm-ring"></i>' + (lvl > 1 ? '<i class="bm-ring r2"></i>' : '');
    for (var i = 0, N = lvl === 1 ? 8 : 16; i < N; i++) h += '<i class="bm-p" style="--a:' + Math.round(i * 360 / N + Math.random() * 14) + 'deg;--d:' + Math.round(50 + Math.random() * 40 + lvl * 18) + 'px;--c:' + cols[i % cols.length] + ';--s:' + (5 + Math.round(Math.random() * 5)) + 'px"></i>';
    if (word) h += '<b class="bm-w">' + esc(word) + '</b>';
    b.innerHTML = h; document.body.appendChild(b);
    setTimeout(function () { b.remove(); }, 1400);
    if (lvl >= 2) { document.body.classList.remove('hd-flash-ok'); void document.body.offsetWidth; document.body.classList.add('hd-flash-ok'); setTimeout(function () { document.body.classList.remove('hd-flash-ok'); }, 600); }
    if (lvl >= 3) { confetti(); document.body.classList.add('hd-quake'); setTimeout(function () { document.body.classList.remove('hd-quake'); }, 600); }
  }
  function badAt(fbar, lvl) {
    if (!fbar || RM()) return;
    fbar.classList.add('fb-shake');
    if (lvl >= 2) { document.body.classList.remove('hd-flash-no'); void document.body.offsetWidth; document.body.classList.add('hd-flash-no'); setTimeout(function () { document.body.classList.remove('hd-flash-no'); }, 650); }
  }
  function nextLabel() { return Q.i + 1 >= Q.list.length ? 'دیدن نتیجه' : 'ادامه'; }
  function showFbar(ok, info, fx) {
    clearFbar();
    var el = document.createElement('div');
    el.id = 'fbar'; el.className = 'fbar ' + (ok ? 'ok' : 'no'); el.setAttribute('role', 'status');
    el.innerHTML = '<div class="fbar-in"><div class="fb-row">' + HD.mascot(fx.st, { size: 64, cls: fx.cls }) +
      '<div class="fb-tx"><div class="fb-head"><span class="fb-badge">' + ic(ok ? 'check' : 'x') + (ok ? 'درست بود!' : 'اشتباه بود') + '</span>' +
      (info.xp ? '<span class="fb-xp">+' + fa(info.xp) + ' امتیاز</span>' : '') + '</div>' +
      '<div class="fb-say">' + esc(fx.say) + '</div>' + (info.note ? '<div class="fb-note">' + esc(info.note) + '</div>' : '') + '</div></div>' +
      '<button class="btn" data-act="next">' + nextLabel() + '</button></div>';
    document.body.appendChild(el);
    document.body.classList.add('has-fbar');
    var fm = el.querySelector('.masc');
    if (fx.sing) setTimeout(function () { if (fm.isConnected) HD.sing(fx.sing, fm); }, 380);
    if (fx.then) setTimeout(function () { if (!fm.isConnected) return; HD.setMascot(fm, fx.then); fm.classList.add('rx-steam'); if (fx.sing2) HD.sing(fx.sing2, fm); }, 1100);
    if (fx.boom) setTimeout(function () { if (fm.isConnected) boomAt(fm, fx.boom, fx.word); }, 120);
    if (fx.bad) badAt(el, fx.bad);
    document.documentElement.style.setProperty('--fbar-h', el.offsetHeight + 'px');
  }
  function pick(oi, evt) {
    if (Q.answered) return; Q.answered = true;
    var q = Q.list[Q.i], ok = oi === q.a;
    var opts = $('#opts'); opts.classList.add('locked');
    opts.querySelectorAll('.opt').forEach(function (b) {
      var o = +b.getAttribute('data-o');
      if (o === q.a) b.classList.add('correct');
      else if (o === oi) b.classList.add('wrong');
    });
    var cb = opts.querySelector('.opt.correct'); if (cb && ok) cb.classList.add('pop');
    var info = recordAnswer(q, ok, evt);
    var fx = answerFx(ok);
    $('#after').innerHTML = (ok ? '' : HD.mascot('thinking', { size: 46, cls: 'solve-masc', say: esc(HD.line('thinking')) })) + solveHTML(q) + noteBox(q.id, qMeta(q));
    showFbar(ok, info, fx);
    if (!ok) setTimeout(function () { var a = $('#after'); if (a) a.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'nearest' }); }, 200);
  }
  function reveal() {
    var q = Q.list[Q.i];
    HD.sfx('tap');
    $('#safoot').innerHTML = HD.mascot('thinking', { size: 46, cls: 'solve-masc', say: esc(HD.line('thinking')) }) + '<div class="answer-box"><div class="l">پاسخ درست</div><div class="a">' + inline(q.a) + '</div></div>' + solveHTML(q) + noteBox(q.id, qMeta(q)) +
      '<p class="muted center" style="margin:12px 0 0">پاسخت را با پاسخ درست مقایسه کن و صادقانه نمره بده:</p>' +
      '<div class="selfgrade"><button class="btn good" data-act="self" data-ok="1">درست گفتم ✓</button><button class="btn bad" data-act="self" data-ok="0">اشتباه بود ✗</button></div>';
    var sa = $('#sa'); if (sa) sa.setAttribute('readonly', 'readonly');
    setTimeout(function () { var a = $('#safoot'); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 150);
  }
  function selfGrade(ok, evt) {
    if (Q.answered) return; Q.answered = true;
    var q = Q.list[Q.i];
    var info = recordAnswer(q, ok, evt);
    var sg = $('.selfgrade'); if (sg) sg.remove();
    var sm = $('#safoot .solve-masc'); if (sm) sm.remove();
    var ab = $('#safoot .answer-box'); if (ab) { ab.classList.add('selfgrade-mark'); ab.style.borderColor = ok ? 'var(--green)' : 'var(--red)'; }
    showFbar(ok, info, answerFx(ok));
  }
  function viewResult() {
    var total = Q.list.length;
    if (Q.mode === 'night') return nightResult();
    if (Q.mode === 'quiz') {
      var t = getTopic(Q.mid, Q.tid), st = tState(Q.mid, Q.tid);
      var pct = Math.round(Q.correct / total * 100);
      st.attempts += 1; st.last = pct; var newBest = pct > st.best; if (newBest) st.best = pct; save();
      var xp0 = S.xp;
      addXP(20);
      var op0 = unlOpenIds(Q.mid), mastered = checkMastery(t, true), doneNow = markDone(t), opened = unlOpenIds(Q.mid).filter(function (id) { return op0.indexOf(id) < 0; });
      Q.xp += S.xp - xp0;
      viewCelebrate({ t: t, pct: pct, correct: Q.correct, total: total, xp: Q.xp, newBest: newBest && st.attempts > 1, mastered: mastered, doneNow: doneNow, opened: opened, wrong: Q.wrongIds.length, ms: Date.now() - (Q.t0 || Date.now()) });
    } else if (Q.mode === 'cards') {
      var wrongU = Q.wrongIds.filter(function (id, i, a) { return a.indexOf(id) === i; });
      var known = Q.list.length - Q.wrongIds.length, scope = Q.tid ? getTopic(Q.mid, Q.tid) : null;
      var modT = ADB.modules.filter(function (m) { return m.id === Q.mid; })[0];
      var backC = Q.tid ? '#/t/' + Q.mid + '/' + Q.tid : '#/m/' + Q.mid;
      var good = known >= Q.list.length * .7;
      var html3 = topbar('پایان فلش‌کارت', scope ? scope.title : modT.title, backC);
      html3 += '<div class="card result"><div class="res-masc">' + HD.mascot(good ? 'celebrate' : 'happy', { size: 104 }) + '</div><h2>' + (good ? 'آفرین! خوب پیش رفتی' : 'تمرین، یادت می‌ماند') + '</h2>' +
        '<div class="fres"><div class="box ok"><b>' + fa(Q.correct) + '</b><span>✓ بلد بودم</span></div><div class="box no"><b>' + fa(Q.wrongIds.length) + '</b><span>✗ بلد نبودم</span></div><div class="box"><b>' + fa(Q.mastered) + '</b><span>🌟 یادگرفته</span></div></div>' +
        '<p class="muted mt">+' + fa(Q.xp) + ' امتیاز' + (wrongU.length ? ' · ' + fa(wrongU.length) + ' کارت به جعبه‌ی ۱ رفت' : '') + '</p></div>';
      html3 += '<div class="actions two"><button class="btn teal" data-act="cards-more">▶ ادامه</button>' +
        (wrongU.length ? '<button class="btn plum" data-act="cards-wrong">🔁 مرور اشتباه‌ها <small>(' + fa(wrongU.length) + ')</small></button>' : '') +
        '</div><div class="actions mt"><a class="btn secondary" href="' + backC + '">بازگشت</a></div>';
      Q.lastWrong = wrongU;
      render(html3);
      HD.sfx(good ? 'fanfare' : 'correct');
      if (good && Q.list.length >= 5) confetti();
      flushMoment();
    } else {
      var weak = Q.mode === 'weak';
      var html2 = topbar(weak ? 'نقاط ضعف من' : 'پایان مرور', '', '#/');
      var remain = weak ? weakList().length : dueList().length;
      html2 += '<div class="card result"><div class="res-masc">' + HD.mascot(Q.correct >= total * .7 ? 'celebrate' : 'happy', { size: 104 }) + '</div><h2>' + (weak ? 'یک قدم قوی‌تر شدی!' : 'مرور تمام شد') + '</h2><p>' + fa(Q.correct) + ' پاسخ درست از ' + fa(total) + ' پرسش' + (Q.mastered ? ' · ' + fa(Q.mastered) + ' مورد برای همیشه یاد گرفته شد!' : '') + '</p>' +
        '<p class="muted mt">+' + fa(Q.xp) + ' امتیاز' + (remain ? ' · هنوز ' + fa(remain) + (weak ? ' سؤال برای تقویت مانده' : ' مورد آماده‌ی مرور است') : '') + '</p></div>';
      html2 += '<div class="actions">' + (remain ? '<button class="btn plum" data-act="' + (weak ? 'weak-start' : 'review-start') + '">' + (weak ? 'یک دور دیگر' : 'ادامه‌ی مرور') + '</button>' : '') + '<a class="btn secondary" href="#/">صفحه‌ی اصلی</a></div>';
      render(html2);
      HD.sfx(Q.correct >= total * .7 ? 'fanfare' : 'correct');
      if (Q.mastered) confetti();
      flushMoment();
    }
  }

  /* صفحه‌ی جشن پایان درسک: امتیاز، دقت، زنجیره، هدف روزانه، نشان‌های تازه و دکمه‌ی «درسک بعدی» */
  function viewCelebrate(r) {
    var t = r.t, mid = t.module;
    // درسک بعدی به ترتیب مسیر (اولین درسکِ تمام‌نشده بعد از همین)
    var nx = nextTopic(mid, t.id);
    if (nx && nx.id === t.id) nx = null;
    var good = r.pct >= 70;
    var title = r.mastered ? 'آفرین! مسلط شدی' : r.doneNow ? 'درسک تمام شد!' : r.pct >= 90 ? 'فوق‌العاده!' : good ? 'خیلی خوب!' : r.pct >= 50 ? 'نیمه‌ی راهی!' : 'شروع خوبی بود';
    var msg = r.pct >= 90 ? 'آماده‌ی امتحانی؛ برو سراغ درسک بعدی.' : good ? 'با مرور اشتباه‌ها کامل می‌شود.' : r.pct >= 50 ? 'کارت‌های درس را یک بار دیگر ببین و دوباره تمرین کن.' : 'اشکال ندارد؛ کارت‌ها را بخوان و دوباره امتحان کن.';
    var stars = r.pct >= 90 ? 3 : r.pct >= 70 ? 2 : 1;
    var party = r.pct >= 50 || r.doneNow || r.mastered;
    var secs = Math.max(1, Math.round(r.ms / 1000));
    var goalPct = Math.min(1, S.daily.xp / S.goal);
    var html = topbar('پایان درسک', t.title, '#/m/' + mid);
    html += '<div class="celeb"><div class="celeb-hero">' + HD.mascot(party ? 'celebrate' : 'happy', { size: 138, say: esc(HD.line(party ? 'celebrate' : 'low')) }) + '</div>' +
      '<h2>' + title + '</h2><p class="celeb-msg">«' + esc(t.title) + '» · ' + msg + '</p>' +
      '<div class="stars" aria-label="' + fa(stars) + ' ستاره از ۳">' + [0, 1, 2].map(function (i) { return '<span class="st' + (i < stars ? ' on' : '') + '" style="animation-delay:' + (0.55 + i * 0.28).toFixed(2) + 's">' + ic('star') + '</span>'; }).join('') + '</div>' +
      '<div class="celeb-stats">' +
      '<div class="cs cs-xp"><span class="cs-ic">' + ic('star') + '</span><b id="cxp">+' + fa(r.xp) + '</b><small>امتیاز</small></div>' +
      '<div class="cs cs-acc"><span class="cs-ic">' + ic('target') + '</span><b id="cacc">' + fa(r.pct) + '٪</b><small>دقت · ' + fa(r.correct) + ' از ' + fa(r.total) + '</small></div>' +
      '<div class="cs cs-time"><span class="cs-ic">' + ic('clock') + '</span><b id="ctime">' + mmss(secs) + '</b><small>زمان</small></div></div>' +
      '<div class="celeb-goal"><div class="t"><span>هدف امروز</span><span>' + (S.daily.hit ? '✓ کامل شد' : fa(Math.min(S.daily.xp, S.goal)) + ' از ' + fa(S.goal)) + '</span></div><div class="bar"><i style="width:' + Math.round(goalPct * 100) + '%"></i></div></div>' +
      weekStrip('mini') +
      (r.mastered ? '<div class="celeb-note master">بر این درسک مسلط شدی · +۵۰ امتیاز جایزه</div>' : r.doneNow ? '<div class="celeb-note">این درسک تمام شد · +' + fa(DONE_XP) + ' امتیاز جایزه</div>' : '') +
      (r.newBest ? '<div class="celeb-note best">رکورد تازه در این تمرین!</div>' : '') +
      (r.opened && r.opened.length ? '<div class="celeb-note unl">🔓 باز شد: ' + r.opened.map(function (id) { var x = getTopic(mid, id); return '«' + esc(x ? x.title : id) + '»'; }).join('، ') + '</div>' : '') +
      (freshBadges.length ? '<div class="celeb-badges">' + freshBadges.map(function (b) { return '<span class="cb"><i>' + bicon(b) + '</i>نشان تازه: ' + esc(b.n) + '</span>'; }).join('') + '</div>' : '') +
      '</div>';
    html += '<div class="actions">' +
      (nx ? '<a class="btn next-btn" href="' + topicHref(nx) + '"><span>ادامه<small>درسک بعدی: ' + esc(nx.title) + '</small></span><b>‹</b></a>'
          : '<a class="btn next-btn" href="#/m/' + mid + '"><span>ادامه<small>همه‌ی درسک‌های این بخش تمام شد؛ بازگشت به مسیر</small></span><b>‹</b></a>') +
      (r.wrong ? '<a class="btn plum" href="#/review">مرور اشتباهات <small>(' + fa(r.wrong) + ')</small></a>' : '') +
      '<div class="actions two"><a class="btn secondary" href="#/m/' + mid + '">بازگشت به مسیر</a><button class="btn secondary" data-act="retry">↻ دوباره تمرین کن</button></div></div>';
    render(html);
    countUp($('#cxp'), r.xp);
    countTo($('#cacc'), r.pct, function (v) { return fa(v) + '٪'; });
    countTo($('#ctime'), secs, mmss);
    HD.sfx(party ? 'fanfare' : 'correct'); HD.buzz(party ? 'celebrate' : 'light');
    if (r.pct >= 60 || r.doneNow || r.mastered) setTimeout(confetti, 250);
    // پس از پایان جشن، هدهد آرام می‌شود
    setTimeout(function () { var m = $('.celeb-hero .masc'); if (m && party) HD.setMascot(m, 'happy'); }, 2600);
    flushMoment(2200);
    freshBadges = [];
  }
  function countTo(el, to, fmt) {
    if (!el) return;
    if (RM() || to <= 0) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), D = 900;
    el.textContent = fmt(0);
    (function f(t) { var k = Math.min(1, (t - t0) / D); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); })(t0);
  }

  /* نشان‌ها و آمار */
  /* ---------- ۳.۱۸: لانه‌ی هدهد — با زنجیره‌ی روزها ساخته می‌شود ---------- */
  var NEST = [
    { min: 0, n: 'شاخه‌ی خالی', d: 'هنوز چیزی نساخته‌ایم. با اولین روز مطالعه، اولین شاخه‌ی لانه را می‌آوریم.' },
    { min: 1, n: 'چند شاخه', d: 'شروع خوبی بود! هر روز که بیایی، یک شاخه‌ی تازه.' },
    { min: 3, n: 'لانه‌ی کوچک', d: 'لانه شکل گرفت. حالا گرم و امن شده.' },
    { min: 7, n: 'تخم طلایی', d: 'یک هفته پشت سر هم! یک تخم کوچک توی لانه است.' },
    { min: 14, n: 'جوجه‌هدهد', d: 'تخم شکست! جوجه‌ات هر روز منتظر توست.' },
    { min: 30, n: 'کاخ هدهد', d: 'یک ماه بی‌وقفه. لانه‌ات پر از گل و فانوس شده.' }
  ];
  function nestStage(n) { var i = 0; while (i + 1 < NEST.length && n >= NEST[i + 1].min) i++; return i; }
  function nestMood() {
    var n = streakShown(), lit = S.streak.last === todayStr(), h = new Date().getHours();
    if (n === 0 && (S.streak.best || 0) > 0) return { st: 'sad', say: 'زنجیره شکست و لانه ریخت… بیا از نو بسازیمش' };
    if (n === 0) return { st: 'thinking', say: 'یه درسک بخون تا اولین شاخه رو بیارم!' };
    if (lit) return { st: S.daily.hit ? 'proud' : 'happy', say: S.daily.hit ? 'امروز عالی بودی؛ لانه گرم و نرمه' : 'امروز اومدی! لانه سر جاشه' };
    if (h >= 18) return { st: 'worried', say: 'امروز هنوز نیومدی… لانه داره سرد می‌شه' };
    return { st: 'idle', say: 'امروز هم یه شاخه بیاریم؟' };
  }
  function nestSVG(i, broken) {
    var s = '<svg class="nest-svg" viewBox="0 0 400 240" aria-hidden="true">';
    s += '<path class="nb-branch" d="M-10,200 C80,186 160,196 230,190 C300,184 350,170 420,176 L420,192 C350,188 300,200 230,206 C160,212 80,204 -10,216Z"/>';
    s += '<path class="nb-twig" d="M300,182 q20,-30 50,-40 M318,170 q8,-14 24,-18 M90,196 q-10,-26 -36,-34"/>';
    s += '<g class="nb-leaf"><ellipse cx="350" cy="140" rx="16" ry="8" transform="rotate(-20 350 140)"/><ellipse cx="54" cy="160" rx="14" ry="7" transform="rotate(25 54 160)"/><ellipse cx="342" cy="152" rx="11" ry="6" transform="rotate(30 342 152)"/></g>';
    if (broken) {
      s += '<g class="nb-fall">' + [[150, 222, 20], [190, 228, -15], [232, 224, 40], [260, 230, -30], [175, 234, 70]].map(function (t) { return '<path d="M' + (t[0] - 14) + ',' + t[1] + ' h28" transform="rotate(' + t[2] + ' ' + t[0] + ' ' + t[1] + ')"/>'; }).join('') + '</g>';
    }
    if (i >= 1) {
      var tw = i === 1 ? 5 : i === 2 ? 11 : 16;
      s += '<g class="nb-sticks">';
      for (var k = 0; k < tw; k++) { var a = (k * 37) % 30 - 15, y = 186 - (k % 4) * 6, x = 200 + ((k * 53) % 90) - 45; s += '<path d="M' + (x - 34) + ',' + y + ' L' + (x + 34) + ',' + (y + 2) + '" transform="rotate(' + a + ' ' + x + ' ' + y + ')"/>'; }
      s += '</g>';
    }
    if (i >= 2) s += '<path class="nb-bowl" d="M128,170 Q200,236 272,170 Q262,198 200,204 Q138,198 128,170Z"/><path class="nb-rim" d="M128,170 Q200,150 272,170 Q200,186 128,170Z"/>';
    if (i === 3) s += '<g class="nb-egg"><ellipse cx="200" cy="164" rx="17" ry="22"/><circle cx="194" cy="156" r="3"/><circle cx="206" cy="168" r="2.5"/><circle cx="196" cy="174" r="2"/></g>';
    if (i >= 4) s += '<g class="nb-chick"><path d="M180,150 l6,-18 8,14 6,-16 6,16 8,-12 2,18" fill="#F08A2A"/><circle cx="200" cy="164" r="22" fill="#F7C38A"/><circle cx="192" cy="160" r="5" fill="#1E1715"/><circle cx="190.5" cy="158.5" r="1.6" fill="#fff"/><path d="M180,166 q-14,4 -20,12 q14,-2 22,-6z" fill="#3A2A24"/><path class="nb-shell" d="M176,176 l8,-8 6,8 6,-8 8,8 8,-8 6,8 v12 h-42z" fill="#FFF4E0" stroke="#D9C6A0" stroke-width="2"/></g>';
    if (i >= 5) {
      s += '<g class="nb-flowers">' + [[138, 168], [262, 168], [160, 186], [240, 186]].map(function (p) { return '<g transform="translate(' + p[0] + ' ' + p[1] + ')">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-7" rx="4.5" ry="7" transform="rotate(' + a + ')"/>'; }).join('') + '<circle r="3.5" fill="#FFD23F"/></g>'; }).join('') + '</g>';
      s += '<g class="nb-lantern"><path d="M330,178 v-12" stroke="#6B4A2B" stroke-width="4"/><path d="M322,140 h16 l-3,-6 h-10z" fill="#9A6A12"/><rect x="320" y="140" width="20" height="26" rx="6" fill="#F2B33D" stroke="#9A6A12" stroke-width="2"/><circle class="nb-glow" cx="330" cy="153" r="20" fill="#FFD27A" opacity=".35"/></g>';
    }
    return s + '</svg>';
  }
  function viewNest() {
    var n = streakShown(), i = nestStage(n), st = NEST[i], nx = NEST[i + 1], md = nestMood(), broken = n === 0 && (S.streak.best || 0) > 0;
    var html = topbar('لانه‌ی هدهد', fa(n) + ' روز پیاپی · ' + st.n, '#/');
    html += '<div class="card nest-stage nest-' + i + (broken ? ' broken' : '') + '"><div class="nest-sky"></div>' + nestSVG(i, broken) +
      '<div class="nest-bird">' + HD.mascot(md.st, { size: 104, say: esc(md.say), cls: 'nest-masc' }) + '</div></div>';
    html += '<div class="card nest-info"><b>' + esc(st.n) + '</b><p>' + esc(st.d) + '</p>' +
      (nx ? '<div class="bar gold"><i style="width:' + Math.round((n - st.min) / (nx.min - st.min) * 100) + '%"></i></div><small>' + fa(nx.min - n) + ' روز دیگر تا «' + esc(nx.n) + '»</small>' : '<small>بالاترین مرحله‌ی لانه! بهترین زنجیره‌ات: ' + fa(S.streak.best || 0) + ' روز</small>') +
      (S.streak.last === todayStr() ? '' : '<a class="btn" href="' + (continueTarget() ? topicHref(continueTarget().t) : '#/') + '">یه درسک بخون تا لانه گرم بمونه</a>') + '</div>';
    html += '<div class="section-title">مرحله‌های لانه</div><div class="nest-steps">' + NEST.map(function (x, k) {
      return '<div class="ns' + (k <= i ? ' on' : '') + (k === i ? ' cur' : '') + '"><span class="ns-n">' + (k <= i ? '✓' : fa(x.min)) + '</span><b>' + esc(x.n) + '</b><small>' + (x.min ? fa(x.min) + ' روز' : 'شروع') + '</small></div>';
    }).join('') + '</div>';
    html += '<p class="shop-note">اگر یک روز جا بمانی، یخ زنجیره لانه را نجات می‌دهد؛ اگر نه، لانه می‌ریزد و از نو ساخته می‌شود.</p>';
    render(html);
    var m = $('.nest-masc');
    if (m && !RM()) setTimeout(function () { m.classList.add(md.st === 'sad' || md.st === 'worried' ? 'rx-nod' : 'rx-jump'); HD.sing(md.st === 'sad' ? 'sad' : md.st === 'worried' ? 'curious' : md.st === 'proud' ? 'proud' : 'hello', m); }, 350);
  }

  /* ---------- ۳.۱۸: بازی «پرواز هدهد» — از ابری رد شو که جواب درست را دارد ---------- */
  var PZK = 'adabiat12.parvaz.v1', PZ = null;
  function pzStore() { try { var o = JSON.parse(localStorage.getItem(PZK) || 'null'); if (o && typeof o === 'object') return o; } catch (e) { } return { best: 0, day: '', xp: 0, plays: 0 }; }
  function pzSave(o) { try { localStorage.setItem(PZK, JSON.stringify(o)); } catch (e) { } }
  function pzBank() {
    var out = [];
    pathModules().forEach(function (m) {
      (ADB.content[m.id].units || []).forEach(function (u) {
        u.topics.forEach(function (t) {
          (t.questions || []).forEach(function (q) {
            if (q.t !== 'mc' || !q.o || q.o.length < 4) return;
            var opts = q.o.map(function (o) { return plain(String(o)).replace(/\s+/g, ' '); });
            if (opts.some(function (o) { return !o || o.length > 26; })) return;
            var st = qShort(q.q); if (st.length > 90) return;
            out.push({ q: st, a: opts[q.a], w: opts.filter(function (o, i) { return i !== q.a; }) });
          });
        });
      });
    });
    return out;
  }
  function viewParvaz() {
    stopParvaz();
    var ps = pzStore();
    var html = topbar('پرواز هدهد', 'از ابرِ جواب درست رد شو', '#/');
    html += '<div class="pz-wrap"><div class="pz-stage" id="pz"><div class="pz-hills"></div><div class="pz-hills h2"></div>' +
      '<div class="pz-hud"><span class="pz-hearts" id="pzh">❤️❤️❤️</span><span class="pz-score" id="pzs">۰</span></div>' +
      '<div class="pz-q" id="pzq"></div><div class="pz-bird" id="pzb">' + HD.mascot('happy', { size: 76, cls: 'pz-masc' }) + '</div>' +
      '<div class="pz-over" id="pzo"><div class="pz-card">' + HD.mascot('excited', { size: 96 }) + '<h3>پرواز هدهد</h3><p>سؤال بالای صفحه را بخوان. نیمه‌ی بالا یا پایین صفحه را لمس کن تا هدهد از ابرِ جواب درست رد شود.</p>' +
      '<p class="pz-best">بهترین رکورد: <b>' + fa(ps.best || 0) + '</b></p><button type="button" class="btn" data-act="pz-start">شروع پرواز</button></div></div></div></div>';
    render(html);
    var stg = $('#pz');
    if (stg) stg.addEventListener('pointerdown', function (e) {
      if (!PZ || !PZ.on) return;
      var r = stg.getBoundingClientRect(); PZ.lane = (e.clientY - r.top) < r.height / 2 ? 0 : 1;
      var b = $('#pzb .masc'); if (b) { b.classList.remove('r-flap'); void b.offsetWidth; b.classList.add('r-flap'); }
    });
  }
  function stopParvaz() { if (PZ) { PZ.on = false; cancelAnimationFrame(PZ.raf); } }
  function pzStart() {
    var bank = pzBank(), stg = $('#pz'); if (!stg) return;
    if (bank.length < 4) { toast('هنوز سؤال کافی برای بازی نیست'); return; }
    stopParvaz();
    PZ = { on: true, bank: shuffle(bank), qi: 0, lane: 0, y: 0, score: 0, hearts: 3, combo: 0, speed: 110, gate: null, t: 0, raf: 0, xp: 0, right: 0 };
    $('#pzo').classList.add('gone'); $('#pzh').textContent = '❤️❤️❤️'; $('#pzs').textContent = fa(0);
    HD.sing('call', $('#pzb .masc'));
    pzGate(); PZ.t = performance.now(); PZ.raf = requestAnimationFrame(pzTick);
  }
  function pzGate() {
    var stg = $('#pz'), old = stg.querySelector('.pz-gate'); if (old) old.remove();
    if (PZ.qi >= PZ.bank.length) { PZ.bank = shuffle(PZ.bank); PZ.qi = 0; }
    var Qz = PZ.bank[PZ.qi++], wrong = Qz.w[Math.floor(Math.random() * Qz.w.length)], up = Math.random() < .5;
    PZ.gate = { x: -150, ans: up ? 0 : 1, done: false };
    $('#pzq').innerHTML = '<span>' + esc(Qz.q) + '</span>';
    var g = document.createElement('div'); g.className = 'pz-gate';
    g.innerHTML = '<div class="pz-c up"><span>' + esc(up ? Qz.a : wrong) + '</span></div><div class="pz-c dn"><span>' + esc(up ? wrong : Qz.a) + '</span></div>';
    stg.appendChild(g); PZ.gate.el = g;
  }
  function pzTick(now) {
    if (!PZ || !PZ.on) return;
    var dt = Math.min(.05, (now - PZ.t) / 1000); PZ.t = now;
    var stg = $('#pz'); if (!stg) { stopParvaz(); return; }
    var W = stg.clientWidth, H = stg.clientHeight, bird = $('#pzb');
    var ty = PZ.lane === 0 ? H * .36 : H * .76; PZ.y += (ty - PZ.y) * Math.min(1, dt * 7);
    if (bird) bird.style.transform = 'translateY(' + (PZ.y - 38).toFixed(1) + 'px)';
    var g = PZ.gate;
    if (g) {
      g.x += PZ.speed * dt; g.el.style.transform = 'translateX(' + g.x.toFixed(1) + 'px)';
      var bx = W - 120;
      if (!g.done && g.x + 130 >= bx) { g.done = true; pzJudge(PZ.lane === g.ans, g); }
      if (g.x > W + 20) pzGate();
    }
    PZ.raf = requestAnimationFrame(pzTick);
  }
  function pzJudge(ok, g) {
    var b = $('#pzb .masc'), cl = g.el.querySelector(g.ans === 0 ? '.up' : '.dn'), mine = g.el.querySelector(PZ.lane === 0 ? '.up' : '.dn');
    if (cl) cl.classList.add('right');
    if (ok) {
      PZ.combo++; PZ.right++; PZ.score += 10 + Math.min(20, (PZ.combo - 1) * 5); PZ.speed = Math.min(260, PZ.speed + 7);
      $('#pzs').textContent = fa(PZ.score);
      if (b) { HD.setMascot(b, PZ.combo >= 3 ? 'hype' : 'happy'); b.classList.remove('rx-flip', 'r-spin'); void b.offsetWidth; b.classList.add(PZ.combo % 3 === 0 ? 'rx-flip' : 'r-spin'); }
      HD.sing(PZ.combo >= 3 ? 'hype' : 'happy', b); HD.buzz('correct');
      if (HD.prefs().boom) boomAt(b, PZ.combo >= 5 ? 3 : PZ.combo >= 3 ? 2 : 1, PZ.combo >= 3 ? fa(PZ.combo) + ' تایی!' : '');
    } else {
      PZ.combo = 0; PZ.hearts--; $('#pzh').textContent = '❤️'.repeat(Math.max(0, PZ.hearts)) + '🤍'.repeat(3 - Math.max(0, PZ.hearts));
      if (mine) mine.classList.add('wrong');
      if (b) { HD.setMascot(b, HD.prefs().anger ? 'angry' : 'sad'); b.classList.remove('r-dizzy'); void b.offsetWidth; b.classList.add('r-dizzy'); }
      HD.sing(HD.prefs().anger ? 'angry' : 'sad', b); HD.buzz('wrong');
      var stg = $('#pz'); if (stg && !RM()) { stg.classList.remove('hurt'); void stg.offsetWidth; stg.classList.add('hurt'); }
      if (PZ.hearts <= 0) return setTimeout(pzEnd, 700);
    }
    setTimeout(function () { if (b && PZ && PZ.on) { HD.setMascot(b, 'happy'); b.className = b.className.replace(/\b(r|rx)-[a-z]+\b/g, '').trim(); } }, 1100);
  }
  function pzEnd() {
    if (!PZ) return; stopParvaz();
    var ps = pzStore(), td = todayStr(); if (ps.day !== td) { ps.day = td; ps.xp = 0; }
    var gain = Math.max(0, Math.min(PZ.right, 25 - ps.xp)), rec = PZ.score > (ps.best || 0);
    ps.xp += gain; ps.plays = (ps.plays || 0) + 1; if (rec) ps.best = PZ.score; pzSave(ps);
    if (gain) addXP(gain, null, 'game');
    var o = $('#pzo'); if (!o) return;
    o.innerHTML = '<div class="pz-card">' + HD.mascot(rec ? 'celebrate' : PZ.right >= 5 ? 'proud' : 'sad', { size: 96, cls: 'pz-endm' }) + '<h3>' + (rec ? 'رکورد تازه!' : 'پرواز تمام شد') + '</h3>' +
      '<p class="pz-res"><b>' + fa(PZ.score) + '</b> امتیاز بازی · ' + fa(PZ.right) + ' جواب درست</p>' +
      '<p class="pz-best">' + (gain ? '+' + fa(gain) + ' امتیاز به موجودی‌ات اضافه شد' : ps.xp >= 25 ? 'سقف امتیاز امروزِ بازی پر شده؛ فقط برای رکورد بازی کن' : '') + '</p>' +
      '<p class="pz-best">بهترین رکورد: <b>' + fa(ps.best) + '</b></p><div class="actions two"><button type="button" class="btn" data-act="pz-start">دوباره</button><a class="btn secondary" href="#/">خانه</a></div></div>';
    o.classList.remove('gone');
    var em = $('.pz-endm'); if (em) { HD.sing(rec ? 'party' : PZ.right >= 5 ? 'proud' : 'sad', em); if (rec && HD.prefs().boom) boomAt(em, 3, 'رکورد!'); }
  }
  /* ---------- ۳.۱۷: کمد لباس هدهد — خرید از «موجودی» (مثل یخ زنجیره، امتیاز کل کم نمی‌شود) ---------- */
  var KAMAD = [
    { id: 'glasses', n: 'عینک مطالعه', d: 'برای شب‌های دستور زبان', p: 150 },
    { id: 'bowtie', n: 'پاپیون بنفش', d: 'شیک برای روز امتحان', p: 200 },
    { id: 'scarf', n: 'شال‌گردن قرمز', d: 'گرم و نرم برای زمستان', p: 250 },
    { id: 'flower', n: 'گل سر', d: 'یک شکوفه پشت تاج', p: 300 },
    { id: 'headphones', n: 'هدفون', d: 'آواز هدهد با بیس بیشتر!', p: 450 },
    { id: 'turban', n: 'دستار عطار', d: 'یادگار شیخ نیشابور', p: 600 },
    { id: 'gradcap', n: 'کلاه فارغ‌التحصیلی', d: 'برای قبولی در کنکور', p: 800 },
    { id: 'crown', n: 'تاج سیمرغ', d: 'فقط برای مسافران وادی‌های بالا', p: 1500, lvl: 4 }
  ];
  var KD_PREV = null;
  function viewKamad() {
    var bal = MV.balance(M, S), own = HD.owned(), on = HD.wear(), lv = MV.levelOf(S.xp).i;
    var pv = KD_PREV || on;
    var it = KAMAD.filter(function (k) { return k.id === pv; })[0];
    var html = topbar('کمد هدهد', fa(own.filter(function (x) { return KAMAD.some(function (k) { return k.id === x; }); }).length) + ' از ' + fa(KAMAD.length) + ' لباس', '#/badges');
    html += '<div class="card kd-stage"><div class="kd-spot"></div>' + HD.mascot(pv ? 'proud' : 'idle', { size: 170, wear: pv || null, cls: 'kd-big' }) +
      '<div class="kd-cap"><b>' + (it ? esc(it.n) : 'بدون لباس') + '</b><small>' + (it ? esc(it.d) : 'یک لباس را لمس کن تا امتحانش کنی') + '</small></div>' +
      '<span class="shop-bal">' + ic('star') + 'موجودی: ' + fa(bal) + '</span></div>';
    html += '<div class="kd-grid">' + KAMAD.map(function (k) {
      var has = own.indexOf(k.id) >= 0, worn = on === k.id, lock = !has && k.lvl && lv < k.lvl, cant = !has && !lock && bal < k.p;
      var btn = worn ? '<button type="button" class="btn ghost pill" data-act="kd-off">درآوردن</button>'
        : has ? '<button type="button" class="btn pill" data-act="kd-wear" data-v="' + k.id + '">بپوش</button>'
        : lock ? '<button type="button" class="btn ghost pill off" data-act="kd-lock" data-v="' + k.id + '">🔒 وادی ' + esc(MV.LEVELS[k.lvl].n) + '</button>'
        : '<button type="button" class="btn pill buy' + (cant ? ' off' : '') + '" data-act="kd-buy" data-v="' + k.id + '">' + ic('star') + fa(k.p) + '</button>';
      return '<div class="kd-it' + (worn ? ' worn' : '') + (pv === k.id ? ' sel' : '') + (lock ? ' lk' : '') + '"><button type="button" class="kd-tap" data-act="kd-try" data-v="' + k.id + '" aria-label="امتحان ' + esc(k.n) + '">' +
        HD.mascot('idle', { size: 92, wear: k.id }) + '</button><b>' + esc(k.n) + '</b>' + (worn ? '<span class="kd-on">پوشیده</span>' : has ? '<span class="kd-on own">مال توست</span>' : '') + btn + '</div>';
    }).join('') + '</div>';
    html += '<p class="shop-note">امتیازِ هر جواب درست به موجودی اضافه می‌شود. خرید لباس از امتیاز کل و وادی‌ات کم نمی‌کند.</p>';
    render(html);
  }
  function kdAct(act, v) {
    var k = KAMAD.filter(function (x) { return x.id === v; })[0], big;
    if (act === 'kd-try') { KD_PREV = v; viewKamad(); big = $('.kd-big'); if (big) { big.classList.add('rx-wiggle'); HD.sing('curious', big); } return; }
    if (act === 'kd-off') { HD.setWear(null); KD_PREV = null; viewKamad(); toast('هدهد لباسش را درآورد'); return; }
    if (act === 'kd-wear') { HD.setWear(v); KD_PREV = v; viewKamad(); big = $('.kd-big'); if (big) { big.classList.add('rx-clap'); HD.sing('proud', big); } return; }
    if (act === 'kd-lock') { toast('این یکی وقتی باز می‌شود که به وادی «' + MV.LEVELS[k.lvl].n + '» برسی', ic('mount')); return; }
    if (act === 'kd-buy' && k) {
      var bal = MV.balance(M, S);
      if (bal < k.p) { KD_PREV = v; viewKamad(); toast('موجودی کافی نیست؛ ' + fa(k.p - bal) + ' امتیاز دیگر لازم است', ic('star')); big = $('.kd-big'); if (big) { HD.setMascot(big, 'sad'); HD.sing('sad', big); } return; }
      M.spent += k.p; saveM(); HD.addOwn(v); HD.setWear(v); KD_PREV = v;
      viewKamad(); HD.sfx('badge'); HD.buzz('badge'); toast('«' + k.n + '» مال هدهد شد!', ic('shop'));
      big = $('.kd-big'); if (big) { HD.setMascot(big, 'hype'); big.classList.add('rx-flip'); HD.sing('hype', big); boomAt(big, 3, 'مبارکه!'); }
    }
  }
  function viewBadges() {
    var c = badgeCtx(), got = GM.BADGES.filter(function (b) { return G.badges[b.id]; }).length;
    var html = topbar('نشان‌ها و آمار', fa(got) + ' از ' + fa(GM.BADGES.length) + ' نشان', '#/');
    html += '<div class="bstats"><div><b>' + ic('star') + ' ' + fa(S.xp) + '</b><span>امتیاز کل</span></div><div><b>' + ic('flame') + ' ' + fa(S.streak.best || 0) + '</b><span>بهترین زنجیره</span></div>' +
      '<div><b>' + ic('check') + ' ' + fa(S.correct) + '</b><span>پاسخ درست</span></div><div><b>' + ic('books') + ' ' + fa(c.doneCount) + '</b><span>درسک تمام‌شده</span></div></div>';
    html += '<a class="card rep-cta" href="#/report"><span class="rc-ic">' + ic('share') + '</span><span class="rc-tx"><b>کارنامه‌ی هفتگی</b><small>امتیاز، روزهای فعال و دقت این هفته؛ به‌صورت تصویر بفرست</small></span><span class="chev">‹</span></a>';
    // وادی‌ها (۲.۲)
    var LV = MV.levelOf(S.xp);
    html += '<div class="card lvcard"><div class="lv-head"><span class="lv-ic">' + ic('mount') + '</span><div class="lv-tx"><small>وادی ' + fa(LV.i + 1) + ' از ' + fa(MV.LEVELS.length) + ' · هفت وادی عطار</small><b>' + esc(LV.n) + '</b><span>' + esc(LV.d) + '</span></div></div>' +
      '<div class="bar gold"><i style="width:' + Math.round(LV.pct * 100) + '%"></i></div><div class="lv-next">' + (LV.next ? fa(LV.toNext) + ' امتیاز تا وادی «' + esc(LV.next.n) + '»' : 'به پایان راه رسیدی؛ سی‌مرغ، سیمرغ را یافت!') + '</div>' + valleyLadder(LV.i, true) + '</div>';
    // فروشگاه: یخ زنجیره (۲.۲) — امتیاز کل کم نمی‌شود؛ از «موجودی» خرج می‌شود
    var bal = MV.balance(M, S), full = M.freeze.held >= MV.FREEZE_MAX, can = MV.canBuy(M, S);
    html += '<div class="card shop" id="shop"><div class="shop-head"><b>' + ic('shop') + 'فروشگاه</b><span class="shop-bal">' + ic('star') + 'موجودی: ' + fa(bal) + '</span></div>' +
      '<div class="shop-item"><span class="frz-ic">' + ic('snow') + '</span><div class="si-tx"><b>یخ زنجیره</b><small>اگر یک روز جا بمانی، خودکار مصرف می‌شود و زنجیره‌ات نمی‌شکند. حداکثر ' + fa(MV.FREEZE_MAX) + ' تا.</small>' +
      '<span class="frz-held">' + [0, 1].map(function (i) { return '<i class="' + (i < M.freeze.held ? 'on' : '') + '">' + ic('snow') + '</i>'; }).join('') + '<em>' + fa(M.freeze.held) + ' از ' + fa(MV.FREEZE_MAX) + ' داری</em></span></div>' +
      '<button type="button" class="btn buy' + (can ? '' : ' off') + '" data-act="buy-freeze"' + (can ? '' : ' aria-disabled="true"') + '>' + (full ? 'پُر است' : fa(MV.FREEZE_PRICE) + ' امتیاز') + '</button></div>' +
      '<a class="shop-item kd-link" href="#/kamad"><span class="kd-mini">' + HD.mascot('happy', { size: 54 }) + '</span><div class="si-tx"><b>کمد هدهد</b><small>عینک، پاپیون، هدفون، دستار و تاج سیمرغ</small></div><span class="btn pill">باز کن</span></a>' +
      '<p class="shop-note">خرید از امتیاز کل و وادی‌ات کم نمی‌کند؛ فقط از موجودی خرج می‌شود.' + (M.freeze.used.length ? ' تا حالا ' + fa(M.freeze.used.length) + ' روز با یخ نجات پیدا کرده.' : '') + '</p></div>';
    html += '<div class="card week-card"><div class="wc-head"><b>این هفته</b><span>' + ic('flame') + ' ' + fa(streakShown()) + ' روز پیاپی</span></div>' + weekStrip() + '</div>';
    html += '<div class="section-title">نشان‌ها</div><div class="bgrid">';
    GM.BADGES.forEach(function (b) {
      var on = !!G.badges[b.id], p = Math.max(0, Math.min(1, b.p(c)));
      html += '<div class="bdg' + (on ? ' on' : '') + '"><span class="bi">' + bicon(b) + '</span><b>' + esc(b.n) + '</b><small>' + esc(b.d) + '</small>' +
        (on ? '<span class="bwhen">✓ گرفته شد</span>' : b.of ? '<div class="bar"><i style="width:' + Math.round(p * 100) + '%"></i></div><span class="bwhen">' + fa(Math.min(b.v(c), b.of)) + ' از ' + fa(b.of) + '</span>' : '<span class="bwhen">🔒 هنوز نه</span>') + '</div>';
    });
    html += '</div>';
    render(html);
  }

  /* ---------- کارنامه‌ی هفتگی (۲.۳): تصویر PNG روی بوم + اشتراک (اندروید: برگه‌ی اشتراک؛ مرورگر: Web Share یا دانلود) ---------- */
  var REPORT_CV = null;
  function reportData() {
    var days = GM.week(G), keys = days.map(function (d) { return d.key; });
    var ws = HNX ? HNX.weekSums(keys) : { ans: 0, cor: 0, topics: 0 };
    var today = MV.rollDay(M, todayStr());
    // پیش از ۲.۳ شمارنده‌ی هفتگی نبود؛ دست‌کم شمارنده‌های امروزِ motiv حساب شود
    var ans = Math.max(ws.ans, today.ans || 0), cor = ws.ans >= (today.ans || 0) ? ws.cor : today.cor || 0;
    var xp = days.reduce(function (a, d) { return a + (d.xp || 0); }, 0), active = days.filter(function (d) { return d.xp > 0; }).length;
    var LV = MV.levelOf(S.xp), streak = streakShown();
    var j0 = MV.toJalali.apply(null, keys[0].split('-').map(Number)), j1 = MV.toJalali.apply(null, keys[6].split('-').map(Number));
    var range = j0.jm === j1.jm ? fa(j0.jd) + ' تا ' + fa(j1.jd) + ' ' + MV.JM[j1.jm - 1] + ' ' + fa(j1.jy) : fa(j0.jd) + ' ' + MV.JM[j0.jm - 1] + ' تا ' + fa(j1.jd) + ' ' + MV.JM[j1.jm - 1] + ' ' + fa(j1.jy);
    var line = active >= 7 ? 'یک هفته‌ی کامل! بهت افتخار می‌کنم' : active >= 5 ? 'هفته‌ی پرباری بود؛ همین فرمون!' : active >= 3 ? 'خوب بود؛ هفته‌ی بعد یک روز بیشتر؟' : active >= 1 ? 'شروع کردی؛ ادامه‌اش با هم!' : 'این هفته را با هم شروع کنیم؟';
    return { range: range, xp: xp, days: days.map(function (d) { return { label: d.label, xp: d.xp || 0, today: d.today }; }), active: active,
      acc: ans ? Math.round(cor / ans * 100) : null, ans: ans, streak: streak, valley: LV.n, valleyN: LV.i + 1,
      lessons: Math.max(ws.topics, today.topics || 0), line: line };
  }
  function viewReport() {
    var d = reportData();
    var html = topbar('کارنامه‌ی هفتگی', d.range, '#/badges');
    html += '<div class="rep-wrap"><div class="rep-frame" id="repFrame"><div class="rep-ph">' + HD.mascot('thinking', { size: 72 }) + '<span>در حال ساختن کارنامه…</span></div></div>' +
      '<div class="rep-stats sr-only" aria-label="خلاصه‌ی هفته">' +
      '<span><b>' + fa(d.xp) + '</b>امتیاز</span><span><b>' + fa(d.active) + '/۷</b>روز فعال</span><span><b>' + (d.acc == null ? '—' : fa(d.acc) + '٪') + '</b>دقت</span>' +
      '<span><b>' + fa(d.streak) + '</b>زنجیره</span><span><b>' + esc(d.valley) + '</b>وادی</span><span><b>' + fa(d.lessons) + '</b>درسک</span></div>' +
      '<div class="actions rep-actions"><button type="button" class="btn" data-act="report-share" id="repShare" disabled>' + ic('share') + 'اشتراک‌گذاری' + '</button>' +
      (HNX && !HNX.has() ? '<button type="button" class="btn secondary" data-act="report-save" id="repSave" disabled>ذخیره‌ی تصویر</button>' : '') + '</div>' +
      '<p class="muted center rep-note">تصویر روی همین دستگاه ساخته می‌شود؛ فقط وقتی خودت بفرستی جایی می‌رود.</p></div>';
    render(html);
    REPORT_CV = null;
    if (!HNX) return;
    HNX.drawReport(d).then(function (cv) {
      var fr = $('#repFrame'); if (!fr) return;
      REPORT_CV = cv;
      var url = HNX.canvasData(cv);
      fr.innerHTML = url ? '<img class="rep-img" src="' + url + '" alt="کارنامه‌ی هفتگی: ' + fa(d.xp) + ' امتیاز، ' + fa(d.active) + ' روز فعال از ۷">' : '';
      if (!url) { fr.appendChild(cv); cv.className = 'rep-img'; }
      ['#repShare', '#repSave'].forEach(function (s) { var b = $(s); if (b) b.disabled = false; });
    });
  }
  function shareReport() {
    if (!HNX || !REPORT_CV) return;
    HNX.share(REPORT_CV, 'کارنامه‌ی هفتگی من در «هدهد» — ادبیات فارسی دوازدهم').then(function (r) {
      if (r === 'download') toast('تصویر کارنامه ذخیره شد', ic('share'));
      else if (r === 'error') toast('ساختن تصویر ممکن نشد', ic('share'));
    });
  }

  function viewReview() {
    var due = dueList(), all = Object.keys(S.leitner).filter(function (id) { return anyIndex(id); });
    var dueCards = due.filter(function (id) { return isCard(anyIndex(id)); }).length;
    var boxes = { 1: 0, 2: 0, 3: 0 };
    all.forEach(function (id) { boxes[S.leitner[id].box] += 1; });
    var html = topbar('مرور اشتباهات', 'جعبه‌ی لایتنر', '#/');
    var wk = weakCount();
    html += '<a class="card weak-cta" href="#/weak"><span class="wc-ic">' + ic('bolt') + '</span><span class="wc-tx"><b>نقاط ضعف من</b><small>' + (wk ? fa(wk) + ' سؤالی که بیشتر از همه اشتباه زده‌ای، در یک جلسه' : 'از اشتباه‌ها و تمرین‌های ضعیف ساخته می‌شود') + '</small></span><span class="chev">‹</span></a>';
    if (!all.length) {
      html += '<div class="card empty"><div class="emo">🗃️</div><h3>جعبه‌ات خالی است</h3><p>هر سؤالی که در تمرین‌ها اشتباه جواب بدهی، اینجا می‌آید تا با فاصله‌ی زمانی دوباره بپرسیمش و برای همیشه یادت بماند.</p><a class="btn" href="#/m/grammar">برو سراغ تمرین‌ها</a></div>';
    } else {
      html += '<div class="card"><div class="goal"><div class="goal-icon" style="background:var(--plum-soft)">🔁</div><div class="goal-body"><div class="t">' + (due.length ? fa(due.length) + ' مورد آماده‌ی مرور' + (dueCards ? '<span>' + fa(due.length - dueCards) + ' سؤال · ' + fa(dueCards) + ' کارت</span>' : '') : 'امروز مروری نمانده!') + '</div>' +
        '<div class="muted">' + (due.length ? 'بیشترین تأثیر را مرور همین امروز دارد.' : 'سؤال‌های بعدی در روزهای آینده آماده می‌شوند.') + '</div></div></div>' +
        '<div class="leitner"><div class="box"><b>' + fa(boxes[1]) + '</b><span>جعبه‌ی ۱<br>همین حالا</span></div><div class="box"><b>' + fa(boxes[2]) + '</b><span>جعبه‌ی ۲<br>فردا</span></div><div class="box"><b>' + fa(boxes[3]) + '</b><span>جعبه‌ی ۳<br>۳ روز بعد</span></div><div class="box" style="background:var(--green-soft)"><b>' + fa(S.mastered) + '</b><span>یادگرفته<br>۳ بار درست</span></div></div></div>';
      html += '<button class="btn plum" data-act="review-start"' + (due.length ? '' : ' disabled') + '>شروع مرور' + (due.length ? ' (' + fa(Math.min(20, due.length)) + ' مورد)' : '') + '</button>';
      html += '<p class="muted center mt">پاسخ اشتباه ← برگشت به جعبه‌ی ۱ و پرسش دوباره · پاسخ درست ← جعبه‌ی بعد · سه بار درستِ پشت‌سرهم ← یادگرفته</p>';
      // فهرست درس‌هایی که سؤال در جعبه دارند
      var per = {};
      all.forEach(function (id) { var q = anyIndex(id); var k = q.module + '/' + q.topic; per[k] = (per[k] || 0) + 1; });
      var keys = Object.keys(per);
      if (keys.length) {
        html += '<div class="section-title">به تفکیک درس</div>';
        keys.forEach(function (k) {
          var p = k.split('/'), t = getTopic(p[0], p[1]);
          html += '<a class="topic" href="#/t/' + p[0] + '/' + p[1] + '"><span class="ti medal">' + t.icon + '</span><span class="tb"><b>' + esc(t.title) + '</b><span class="tags"><span class="tag due">' + fa(per[k]) + ' مورد در جعبه</span></span></span><span class="chev">‹</span></a>';
        });
      }
    }
    render(html);
  }

  function viewList(mid, tid) {
    var t = getTopic(mid, tid); if (!t) return go('#/m/' + mid);
    var items = t.items || [];
    var html = topbar('فهرست کامل', t.title + ' · ' + fa(items.length) + ' کارت', '#/t/' + mid + '/' + tid);
    if (!items.length) return render(html + '<div class="card empty"><div class="emo">📋</div><h3>این درس فلش‌کارت ندارد</h3></div>');
    html += '<a class="btn flash" href="#/cards/' + mid + '/' + tid + '">🗂️ فلش‌کارت لایتنر <small>(' + fa(items.length) + ')</small></a>';
    html += '<div class="vlist">';
    items.forEach(function (it, i) {
      html += '<div class="vi"><div class="vh"><span class="vn">' + fa(i + 1) + '</span><div class="vf rich">' + rich(it.f) + '</div>' + boxBadge(it.id) + '</div>' +
        '<div class="vb rich">' + rich(it.b) + '</div>' + (it.x ? '<div class="vx rich">' + rich(it.x) + '</div>' : '') + '</div>';
    });
    html += '</div>';
    render(html);
  }

  /* ---------- مودال‌ها ---------- */
  function sheet(inner) {
    closeSheet();
    var bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.innerHTML = '<div class="sheet" role="dialog">' + inner + '</div>';
    bg.addEventListener('click', function (e) { if (e.target === bg) closeSheet(); });
    document.body.appendChild(bg);
  }
  function closeSheet() { var s = $('.sheet-bg'); if (s) s.remove(); }
  /* یادآوری روزانه (۲.۳): کلید روشن/خاموش + ساعت (انتخاب ساعت یعنی روشن) + وضعیت مجوز اعلان */
  function remindRows() {
    var on = !!(OB && OB.remind), cur = on ? OB.remind : (HNX && HNX.store().last) || '19:00';
    var st = HNX ? HNX.notifState() : 'web', sub, extra = '';
    if (!on) sub = 'هر روز در ساعتی که بخواهی، هدهد صدایت می‌کند';
    else if (st === 'web') sub = 'هر روز ساعت ' + fa(cur) + ' · اعلان فقط در اپ اندروید می‌آید';
    else if (st === 'granted') sub = 'هر روز ساعت ' + fa(cur) + ' · اگر هدف امروز کامل باشد، مزاحمت نمی‌شود';
    else if (st === 'ask') { sub = 'برای یادآوری، اجازه‌ی اعلان لازم است'; extra = '<button type="button" class="btn ghost pill" data-act="notif-ask">اجازه بده</button>'; }
    else { sub = 'اعلان‌های هدهد در تنظیمات گوشی خاموش است'; extra = '<button type="button" class="btn ghost pill" data-act="notif-settings">تنظیمات گوشی</button>'; }
    var opts = '', seen = false;
    for (var hh = 6; hh <= 23; hh++) ['00', '30'].forEach(function (mm) { var v = ('0' + hh).slice(-2) + ':' + mm; if (v === cur) seen = true; opts += '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + fa(v) + '</option>'; });
    if (!seen) opts += '<option value="' + cur + '" selected>' + fa(cur) + '</option>';
    return '<div class="row rem-row"><span class="rl"><span>' + ic('bell') + 'یادآوری روزانه</span><small class="rem-sub' + (on && st !== 'granted' && st !== 'web' ? ' warn' : '') + '">' + sub + '</small></span>' +
      '<button type="button" class="tog' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="یادآوری روزانه" data-act="remind-tog"></button></div>' +
      '<div class="row rem-time' + (on ? '' : ' off') + '"><span class="rl"><span>ساعت یادآوری</span></span><span class="rem-act">' + extra +
      (on && st === 'granted' ? '<button type="button" class="btn ghost pill" data-act="remind-test">امتحان</button>' : '') +
      '<select class="tsel" data-chg="remind" aria-label="ساعت یادآوری">' + opts + '</select></span></div>';
  }
  function refreshSettings() { if ($('.sheet .rem-row')) settings(); }
  if (HNX) {
    HNX.onPerm = function (st) { remindState = st; refreshSettings(); toast(st === 'granted' ? 'یادآوری روشن شد؛ هر روز ساعت ' + fa(OB && OB.remind || '') : 'بدون اجازه‌ی اعلان، یادآوری نمی‌آید', ic('bell')); };
    HNX.onResume = function () { nativeSync(); refreshSettings(); };
  }
  // ۳.۱۶: بخش «هدهد من» در تنظیمات — آواز، بلندی، شدت واکنش، عصبانیت، بمب، و پیش‌نمایش زنده
  function hdOptsHTML(pf) {
    function seg(k, opts, cur) { return '<div class="seg">' + opts.map(function (o) { return '<button data-act="hd-opt" data-k="' + k + '" data-v="' + o[0] + '" class="' + (String(cur) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
    function t(k, on, label, sub) { return '<div class="row"><span class="rl"><span>' + label + '</span><small>' + sub + '</small></span><button type="button" class="tog' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + label + '" data-act="pref" data-k="' + k + '"><i></i></button></div>'; }
    return '<div class="hd-opts"><div class="hdo-head">' + HD.mascot('idle', { size: 76, cls: 'hdo-masc' }) + '<div><b>هدهدِ من</b><small>هر واکنش رو اینجا امتحان کن</small></div></div>' +
      '<div class="hdo-try">' + [['hype', 'هیجان'], ['happy', 'شاد'], ['proud', 'مغرور'], ['angry', 'عصبانی'], ['sad', 'غمگین'], ['surprised', 'جا خورده'], ['sing', 'آواز'], ['celebrate', 'جشن']].map(function (x) { return '<button type="button" class="hdo-b" data-act="hd-try" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="row"><span class="rl"><span>شدت واکنش</span><small>' + ({ calm: 'آروم و بی‌سروصدا', normal: 'متعادل', max: 'هر جواب درست یه بمب!' })[pf.vibe] + '</small></span>' + seg('vibe', [['calm', 'آرام'], ['normal', 'معمولی'], ['max', 'انفجاری']], pf.vibe) + '</div>' +
      t('song', pf.song, 'آواز هدهد', 'هوپ‌هوپ‌هوپ هنگام جواب‌ها، سلام و جشن') +
      (pf.song ? '<div class="row"><span>بلندی آواز</span>' + seg('vol', [[1, 'کم'], [2, 'متوسط'], [3, 'زیاد']], pf.vol) + '</div>' : '') +
      t('anger', pf.anger, 'حرص خوردن سر غلط', 'سرخ شدن، بخار و پا کوبیدن؛ خاموش = فقط غمگین') +
      t('boom', pf.boom, 'بمب هیجان', 'انفجار جرقه، کلمه‌ی پاپ‌آپ و فلش صفحه') +
      '</div>';
  }
  // ۳.۱۶: کارهای بیکاری هدهدِ خانه: دور و بر را نگاه می‌کند، پرهایش را مرتب می‌کند، خمیازه، تکان تاج، پرش کوچک
  (function idleLife() {
    var MOVES = ['id-look', 'id-preen', 'id-yawn', 'id-flick', 'id-hop', 'id-look', 'id-flick'];
    function tick() {
      setTimeout(tick, 7000 + Math.random() * 6000);
      if (document.hidden || RM()) return;
      var m = document.querySelector('.home-masc'); if (!m) return;
      var st = m.getAttribute('data-state');
      if (['idle', 'worried', 'proud'].indexOf(st) < 0 || /\b(r|rx)-|singing|hp-call/.test(m.className)) return;
      var k = MOVES[Math.floor(Math.random() * MOVES.length)];
      m.classList.add(k); setTimeout(function () { m.classList.remove(k); }, 1900);
    }
    setTimeout(tick, 6000);
  })();
  function hdTryLater(v) { setTimeout(function () { hdTry(v); }, 120); }
  function hdTry(v) {
    var m = document.querySelector('.hdo-masc'); if (!m) return;
    m.className = m.className.replace(/\b(r|rx)-[a-z]+\b/g, '').trim();
    var map = { hype: ['hype', 'rx-flip', 'hype', 2, 'بوم!'], happy: ['happy', 'rx-jump', 'happy', 1, ''], proud: ['proud', 'rx-clap', 'proud', 1, ''], angry: ['angry', 'rx-stomp', 'angry', 0, ''], sad: ['sad', 'rx-nod', 'sad', 0, ''], surprised: ['surprised', 'rx-wiggle', 'surprised', 0, ''], sing: ['idle', '', 'call', 0, ''], celebrate: ['celebrate', 'r-spin', 'party', 3, 'هوپ هوپ هورا!'] };
    var x = map[v] || map.happy, pf = HD.prefs();
    if (v === 'angry' && !pf.anger) x = map.sad;
    HD.setMascot(m, x[0]); if (x[1]) { void m.offsetWidth; m.classList.add(x[1]); }
    HD.sing(x[2], m); HD.buzz(v === 'angry' || v === 'sad' ? 'wrong' : 'correct');
    if (x[3] && pf.boom) boomAt(m, x[3], x[4]);
    clearTimeout(m._tr); m._tr = setTimeout(function () { m.className = m.className.replace(/\b(r|rx)-[a-z]+\b/g, '').trim(); HD.setMascot(m, 'idle'); }, 2600);
  }
  function settings() {
    var goals = [20, 30, 40, 60, 80]; if (goals.indexOf(S.goal) < 0) { goals.push(S.goal); goals.sort(function (a, b) { return a - b; }); }
    var pf = HD.prefs();
    function tog(k, on, label, sub, icn) { return '<div class="row"><span class="rl"><span>' + ic(icn) + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><button type="button" class="tog' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + label + '" data-act="pref" data-k="' + k + '"></button></div>'; }
    sheet('<h3>' + ic('gear') + 'تنظیمات</h3>' + profileRow() +
      '<div class="row"><span>حالت نمایش</span><div class="seg"><button data-act="set-theme" data-v="light" class="' + (S.theme === 'light' ? 'on' : '') + '">روز</button><button data-act="set-theme" data-v="dark" class="' + (S.theme === 'dark' ? 'on' : '') + '">شب</button></div></div>' +
      '<div class="row"><span>هدف روزانه (امتیاز)</span><div class="seg">' + goals.map(function (g) { return '<button data-act="set-goal" data-v="' + g + '" class="' + (S.goal === g ? 'on' : '') + '">' + fa(g) + '</button>'; }).join('') + '</div></div>' +
      '<div class="row"><span class="rl"><span>' + ic('target') + 'هدف من</span></span><div class="seg">' + OB_TRACKS.map(function (o) { return '<button data-act="set-track" data-v="' + o.v + '" class="' + (track() === o.v ? 'on' : '') + '">' + o.n.replace('امتحان ', '') + '</button>'; }).join('') + '</div></div>' +
      '<div class="row"><span class="rl"><span>' + ic('cal') + 'تاریخ ' + MV.examLabel(track()) + '</span><small>' + fa(Math.max(0, MV.daysUntil(examISO()))) + ' روز دیگر</small></span><button type="button" class="btn ghost pill" data-act="exam-date">' + MV.fmtJ(examISO()) + '</button></div>' +
      remindRows() +
      ui37FsRow() +
      tog('sound', pf.sound, 'صدا', 'دینگِ پاسخ درست، جشن و نشان‌ها', 'sound') +
      hdOptsHTML(pf) +
      tog('haptic', pf.haptic, 'لرزش', 'لرزش کوتاه هنگام پاسخ', 'vibrate') +
      '<div class="row"><span class="rl"><span>' + ic('pen') + 'خط نستعلیق برای بیت‌ها</span><small>بیت‌ها مثل دیوان؛ دو مصراع هم‌اندازه</small></span><button type="button" class="tog' + (pf.nastaliq ? ' on' : '') + '" role="switch" aria-checked="' + (pf.nastaliq ? 'true' : 'false') + '" aria-label="خط نستعلیق برای بیت‌ها" data-act="pref-nq"></button></div>' +
      tog('reduce', pf.reduce, 'کاهش حرکت', pf.reduceAuto && pf.reduce ? 'طبق تنظیم دستگاه روشن است' : 'بدون پرش، کاغذرنگی و گذار؛ رنگ‌ها می‌مانند', 'motion') +
      '<div class="row"><span>آمار کلی</span><span class="muted">' + fa(S.answered) + ' پاسخ · ' + fa(S.answered ? Math.round(S.correct / S.answered * 100) : 0) + '٪ درست · بهترین زنجیره ' + fa(S.streak.best || 0) + ' روز</span></div>' +
      hcSettingsHTML() +
      '<div class="row"><span class="rl"><span>' + ic('timer') + 'تایمر و آمار مطالعه</span><small>پومودورو، و این‌که چه ساعتی و چقدر از اپ استفاده کرده‌ای</small></span><a class="btn ghost pill" href="#/stats" data-act="close">آمار</a></div>' +
      '<div class="row"><span class="rl"><span>' + ic('pen') + 'یادداشت‌های من</span><small>' + fa(Object.keys(NOTES).length) + ' یادداشت روی سؤال‌ها</small></span><a class="btn ghost pill" href="#/notes" data-act="close">دیدن</a></div>' +
      '<div class="row"><span class="rl"><span>' + ic('target') + 'آزمون تعیین سطح</span><small>' + (PL.attempts.length ? 'آخرین نمره‌ی سطح: ' + fa(pAnalyze(PL.attempts[PL.attempts.length - 1]).wpct) + '٪' : '۳۰ سؤال دستور و آرایه، با کارنامه‌ی تحلیلی') + '</small></span><button type="button" class="btn ghost pill" data-act="p-open">' + (PL.attempts.length ? 'کارنامه' : 'شروع') + '</button></div>' +
      '<div class="row"><span class="rl"><span>' + ic('compass') + 'راهنمای اپ</span><small>معرفی چندصفحه‌ای هدهد و روش استفاده</small></span><button type="button" class="btn ghost pill" data-act="tour-replay">دیدن دوباره</button></div>' +
      '<div class="row"><span>پاک کردن همه‌ی پیشرفت</span><button class="btn ghost" style="width:auto;color:var(--red)" data-act="reset">پاک کن</button></div>' +
      '<button class="btn secondary mt" data-act="close">بستن</button>');
  }

  /* ---------- آزمون آنلاین (زمان‌دار، با کارنامه) ----------
   * #/m/azmoon            فهرست ۲۰ مبحث
   * #/xs/<set>            پنج آزمونِ یک مبحث
   * #/xrun                آزمونِ در جریان (S.run)
   * #/xr/<set>/<n>/<k>    کارنامه‌ی k-امین شرکت در آزمون n
   */
  var XCAT = {
    vazhe: { n: 'معنی واژه', g: 'زبانی' }, imla: { n: 'املا', g: 'زبانی' }, dastur: { n: 'دستور زبان', g: 'زبانی' },
    araye: { n: 'آرایه', g: 'ادبی' }, tarikh: { n: 'تاریخ ادبیات', g: 'ادبی' },
    mani: { n: 'معنی بیت', g: 'فکری' }, mafhoum: { n: 'مفهوم و قرابت', g: 'فکری' }
  };
  var XORDER = ['vazhe', 'imla', 'dastur', 'araye', 'tarikh', 'mani', 'mafhoum'];
  var xTimer = null;
  function xKey(id, n) { return id + ':' + n; }
  function xRec(id, n) { S.exams = S.exams || {}; var k = xKey(id, n); return S.exams[k] || (S.exams[k] = { a: [], best: null }); }
  function xLeft() { return S.run ? Math.max(0, Math.ceil((S.run.start + S.run.dur * 1000 - Date.now()) / 1000)) : 0; }
  function mmss(sec) { var m = Math.floor(sec / 60), s = sec % 60; return fa(m) + ':' + fa(s < 10 ? '0' + s : s); }
  function stopXTimer() { if (xTimer) { clearInterval(xTimer); xTimer = null; } }
  function xPct(c, w, total) { return Math.round((3 * c - w) / (3 * total) * 100); }

  // سوئیچ دو نوع آزمون (زبانه‌ی «آزمون» در نوار پایین به هر دو می‌رسد)
  function examSwitch(cur) {
    return '<div class="seg exswitch">' +
      '<a href="#/m/azmoon" class="' + (cur === 'azmoon' ? 'on' : '') + '">' + ic('timer') + ' آزمون آنلاین</a>' +
      '<a href="#/m/nahayi" class="' + (cur === 'nahayi' ? 'on' : '') + '">' + ic('cap') + ' شبیه‌ساز نهایی</a></div>';
  }
  function viewExamHome() {
    var subs = ADB.examSubjects, ready = subs.filter(function (s) { return ADB.examSets[s.id]; });
    var html = topbar('آزمون آنلاین', fa(subs.length) + ' مبحث · هر مبحث ۵ آزمون ۱۵ سؤالی در ۵ سطح', '#/') + examSwitch('azmoon');
    if (S.run) {
      var rs = ADB.examSets[S.run.set];
      html += '<a class="card review-cta xresume" href="#/xrun"><div class="ic">⏱️</div><div class="tx"><b>آزمونِ نیمه‌تمام</b><span>' + esc(rs.title) + ' · ' + esc(rs.exams[S.run.n].title) + ' · ' + mmss(xLeft()) + ' مانده</span></div><span class="chev">‹</span></a>';
    }
    html += '<div class="card xintro"><div class="xi-row"><span>📝 ۱۵ سؤال چهارگزینه‌ای</span><span>📈 ۵ سطح: ساده تا دشوار</span><span>📊 کارنامه‌ی کامل</span></div>' +
      '<p>هر آزمون زمان دارد؛ با تمام شدن زمان یا زدن «پایان آزمون»، کارنامه‌ات نمایش داده می‌شود. درصد با نمره‌ی منفی (هر ۳ غلط، یک درست را پاک می‌کند) حساب می‌شود.</p></div>';
    html += '<div class="section-title">مبحث‌ها <span class="count">' + fa(ready.length) + ' آماده از ' + fa(subs.length) + '</span></div>';
    subs.forEach(function (s) {
      var set = ADB.examSets[s.id];
      if (!set) {
        html += '<button type="button" class="topic disabled" data-act="soon"><span class="ti medal">' + s.icon + '</span><span class="tb"><b>' + esc(s.title) + '</b><span class="tags"><span class="tag">به‌زودی</span></span></span></button>';
        return;
      }
      var done = 0, best = null;
      set.exams.forEach(function (ex, n) { var r = xRec(s.id, n); if (r.a.length) done++; if (r.best != null && (best == null || r.best > best)) best = r.best; });
      var tags = '<span class="tag">📝 ' + fa(set.exams.length) + ' آزمون</span>' + (done ? '<span class="tag read">✓ ' + fa(done) + ' داده‌شده</span>' : '') + (best != null ? '<span class="tag score">🏅 بهترین: ' + fa(best) + '٪</span>' : '');
      html += '<a class="topic" href="#/xs/' + s.id + '"><span class="ti medal">' + (set.icon || s.icon) + '</span><span class="tb"><b>' + esc(set.title) + '</b><span class="tags">' + tags + '</span></span>' +
        ring(done / set.exams.length, 44, 5, 'mini' + (done === set.exams.length ? ' done' : ''), done === set.exams.length ? '✓' : fa(done) + '/' + fa(set.exams.length)) + '</a>';
    });
    render(html);
  }

  function viewExamSet(id) {
    var set = ADB.examSets[id]; if (!set) return go('#/m/azmoon');
    var html = topbar(set.title, 'آزمون آنلاین · ' + fa(set.exams.length) + ' آزمون', '#/m/azmoon');
    set.exams.forEach(function (ex, n) {
      var r = xRec(id, n), last = r.a.length ? r.a[r.a.length - 1] : null;
      html += '<div class="card xexam"><div class="xe-head"><span class="xe-n">' + fa(n + 1) + '</span><div><b>' + esc(ex.title) + '</b><small>' + fa(ex.q.length) + ' سؤال · ' + fa(Math.round(ex.time / 60)) + ' دقیقه · ' + esc(ex.level || '') + '</small></div></div>';
      if (!xOpen(id, n)) { html = html.replace(/<div class="card xexam">(?![\s\S]*<div class="card xexam">)/, '<div class="card xexam x-locked">') + '<button class="btn secondary" data-act="x-lock">🔒 با دادن آزمون قبلی باز می‌شود</button></div>'; return; }
      if (last) {
        html += '<div class="xe-stats"><span>آخرین: <b>' + fa(last.c) + ' از ' + fa(ex.q.length) + '</b> (' + fa(last.p) + '٪)</span><span>بهترین: <b>' + fa(r.best) + '٪</b></span><span>' + fa(r.a.length) + ' بار</span></div>' +
          '<div class="actions two"><button class="btn teal" data-act="x-start" data-s="' + id + '" data-n="' + n + '">↻ دوباره</button><a class="btn secondary" href="#/xr/' + id + '/' + n + '/' + (r.a.length - 1) + '">📊 کارنامه</a></div>';
      } else {
        html += '<button class="btn" data-act="x-start" data-s="' + id + '" data-n="' + n + '">▶ شروع آزمون</button>';
      }
      html += '</div>';
    });
    render(html);
  }

  function askStart(id, n) {
    var set = ADB.examSets[id], ex = set.exams[n];
    if (!xOpen(id, n)) { toast('اول آزمون قبلی این مبحث را بده', '🔒'); return; }
    if (S.run) {
      var rs = ADB.examSets[S.run.set];
      sheet('<h3>⏱️ یک آزمون نیمه‌تمام داری</h3><p class="muted">' + esc(rs.title) + ' · ' + esc(rs.exams[S.run.n].title) + '</p>' +
        '<div class="actions"><a class="btn" href="#/xrun">ادامه‌ی همان آزمون</a><button class="btn bad" data-act="x-finish-go" data-s="' + id + '" data-n="' + n + '">پایان آن و شروع این آزمون</button><button class="btn secondary" data-act="close">انصراف</button></div>');
      return;
    }
    sheet('<h3>📝 ' + esc(ex.title) + '</h3><p class="muted">' + esc(set.title) + '</p>' +
      '<ul class="xrules"><li>' + fa(ex.q.length) + ' سؤال چهارگزینه‌ای</li><li>زمان: ' + fa(Math.round(ex.time / 60)) + ' دقیقه؛ با پایان زمان، آزمون خودکار بسته می‌شود.</li><li>می‌توانی بین سؤال‌ها جابه‌جا شوی، جواب را عوض کنی یا با دوباره زدن همان گزینه، پاکش کنی.</li><li>درصد با نمره‌ی منفی: هر ۳ پاسخ غلط، یک پاسخ درست را خنثی می‌کند.</li></ul>' +
      '<div class="actions"><button class="btn" data-act="x-go" data-s="' + id + '" data-n="' + n + '">▶ شروع؛ زمان از همین لحظه</button><button class="btn secondary" data-act="close">بعداً</button></div>');
  }
  function startExam(id, n) {
    var ex = ADB.examSets[id].exams[n];
    S.run = { set: id, n: n, start: Date.now(), dur: ex.time, i: 0, ans: ex.q.map(function () { return -1; }), flag: ex.q.map(function () { return 0; }), order: ex.q.map(function () { return shuffle([0, 1, 2, 3]); }) };
    save(); closeSheet(); go('#/xrun');
  }

  function viewRun() {
    if (!S.run) return go('#/m/azmoon');
    if (xLeft() <= 0) return finishExam(true);
    var R = S.run, set = ADB.examSets[R.set], ex = set.exams[R.n], q = ex.q[R.i], tot = ex.q.length;
    var answered = R.ans.filter(function (a) { return a >= 0; }).length;
    var html = '<header class="topbar xbar"><button class="icon-btn" data-act="x-leave" aria-label="بیرون">' + ICON.back + '</button>' +
      '<h1>' + esc(ex.title) + '<small>' + esc(set.title) + '</small></h1><span class="xtimer" id="xtimer">⏱️ ' + mmss(xLeft()) + '</span></header>';
    html += '<div class="qhead"><span class="n">سؤال ' + fa(R.i + 1) + ' از ' + fa(tot) + '</span><div class="bar"><i id="xprog" style="width:' + (answered / tot * 100) + '%"></i></div><span class="n" id="xcount">✍️ ' + fa(answered) + '</span></div>';
    html += '<div class="qcard"><div class="xq-top"><span class="qtype">' + esc(XCAT[q.c] ? XCAT[q.c].n : 'سؤال') + '</span>' +
      '<button class="xflag' + (R.flag[R.i] ? ' on' : '') + '" data-act="x-flag">' + (R.flag[R.i] ? '🚩 علامت خورده' : '🏳️ علامت برای بعد') + '</button></div>' +
      '' + stemHTML(q.q) + '<div class="opts" id="xopts">' +
      R.order[R.i].map(function (oi, pos) { return '<button class="opt' + (R.ans[R.i] === oi ? ' chosen' : '') + '" data-act="x-pick" data-o="' + oi + '"><span class="on">' + LETTERS[pos] + '</span><span class="ot">' + inline(q.o[oi]) + '</span></button>'; }).join('') + '</div>' +
      '<div class="xnav"><button class="btn secondary" data-act="x-move" data-d="-1"' + (R.i === 0 ? ' disabled' : '') + '>› قبلی</button>' +
      (R.i + 1 < tot ? '<button class="btn" data-act="x-move" data-d="1">بعدی ‹</button>' : '<button class="btn good" data-act="x-end">پایان آزمون</button>') + '</div></div>';
    html += '<div class="section-title">نقشه‌ی سؤال‌ها</div><div class="xgrid" id="xgrid">' + xGrid() + '</div>';
    html += '<div class="xlegend"><span><i class="lg a"></i>پاسخ داده</span><span><i class="lg f"></i>علامت</span><span><i class="lg"></i>بی‌پاسخ</span></div>';
    html += '<button class="btn bad mt" data-act="x-end">⏹ پایان آزمون و دیدن کارنامه</button>';
    render(html);
    stopXTimer();
    xTimer = setInterval(function () {
      var left = xLeft(), el = document.getElementById('xtimer');
      if (!S.run) return stopXTimer();
      if (left <= 0) { stopXTimer(); toast('⏰ زمان آزمون تمام شد'); return finishExam(true); }
      if (el) { el.textContent = '⏱️ ' + mmss(left); el.classList.toggle('warn', left <= 60); }
    }, 1000);
  }
  function xGrid() {
    var R = S.run;
    return R.ans.map(function (a, i) { return '<button class="xg' + (a >= 0 ? ' a' : '') + (R.flag[i] ? ' f' : '') + (i === R.i ? ' cur' : '') + '" data-act="x-jump" data-i="' + i + '">' + fa(i + 1) + '</button>'; }).join('');
  }
  function xPick(oi) {
    var R = S.run; if (!R) return;
    R.ans[R.i] = R.ans[R.i] === oi ? -1 : oi; save();
    document.querySelectorAll('#xopts .opt').forEach(function (b) { b.classList.toggle('chosen', +b.getAttribute('data-o') === R.ans[R.i]); });
    var answered = R.ans.filter(function (a) { return a >= 0; }).length;
    $('#xgrid').innerHTML = xGrid(); $('#xcount').textContent = '✍️ ' + fa(answered); $('#xprog').style.width = (answered / R.ans.length * 100) + '%';
  }
  function xMove(i) { var R = S.run; if (!R) return; R.i = Math.max(0, Math.min(R.ans.length - 1, i)); save(); viewRun(); }
  function askEnd() {
    var R = S.run; if (!R) return;
    var blank = R.ans.filter(function (a) { return a < 0; }).length, fl = R.flag.filter(Boolean).length;
    sheet('<h3>⏹ آزمون تمام شود؟</h3><p class="muted">' + (blank ? fa(blank) + ' سؤال بی‌پاسخ مانده' : 'به همه‌ی سؤال‌ها پاسخ داده‌ای') + (fl ? ' · ' + fa(fl) + ' سؤال علامت دارد' : '') + ' · ' + mmss(xLeft()) + ' وقت مانده</p>' +
      '<div class="actions"><button class="btn good" data-act="x-finish">بله، کارنامه را نشان بده</button><button class="btn secondary" data-act="close">برگرد به آزمون</button></div>');
  }
  function finishExam(auto, noNav) {
    stopXTimer();
    var R = S.run; if (!R) return go('#/m/azmoon');
    var ex = ADB.examSets[R.set].exams[R.n], c = 0, w = 0, b = 0;
    ex.q.forEach(function (q, i) { if (R.ans[i] < 0) b++; else if (R.ans[i] === q.a) c++; else w++; });
    var used = Math.min(R.dur, Math.round((Date.now() - R.start) / 1000));
    var p = xPct(c, w, ex.q.length);
    var rec = xRec(R.set, R.n), prevBest = rec.best;
    rec.a.push({ d: Date.now(), ans: R.ans, order: R.order, used: used, c: c, w: w, b: b, p: p, auto: !!auto });
    if (rec.a.length > 10) rec.a.shift();
    rec.newBest = prevBest == null || p > prevBest;
    if (prevBest == null || p > prevBest) rec.best = p;
    var set = R.set, n = R.n; S.run = null; save();
    closeSheet();
    if (c) addXP(c * 2 + 10);
    if (noNav) return;
    go('#/xr/' + set + '/' + n + '/' + (rec.a.length - 1));
  }

  function viewExamResult(id, n, k, filter) {
    var set = ADB.examSets[id]; if (!set) return go('#/m/azmoon');
    n = +n; var ex = set.exams[n], rec = xRec(id, n); k = k == null || k === '' ? rec.a.length - 1 : +k;
    var at = rec.a[k]; if (!at) return go('#/xs/' + id);
    var tot = ex.q.length, raw = at.c / tot * 20;
    var emo = at.p >= 85 ? '🏆' : at.p >= 65 ? '🎉' : at.p >= 40 ? '💪' : '🌱';
    var msg = at.p >= 85 ? 'عالی! برای امتحان آماده‌ای.' : at.p >= 65 ? 'خیلی خوب؛ اشتباه‌ها را مرور کن تا کامل شود.' : at.p >= 40 ? 'نیمه‌ی راهی؛ درس را یک بار دیگر بخوان و دوباره بزن.' : 'اشکالی ندارد؛ اول کارت‌های درس را بخوان، بعد دوباره امتحان کن.';
    var prev = k > 0 ? rec.a[k - 1] : null;
    var html = topbar('کارنامه', set.title + ' · ' + ex.title, '#/xs/' + id);
    html += '<div class="card result xres"><div class="emo">' + emo + '</div><h2>نمره: ' + fa(Math.round(raw * 100) / 100) + ' از ۲۰</h2><p>' + msg + '</p>' +
      ring(Math.max(0, at.p) / 100, 120, 12, '', fa(at.p) + '٪<small>درصد</small>') +
      '<div class="fres"><div class="box ok"><b>' + fa(at.c) + '</b><span>✓ درست</span></div><div class="box no"><b>' + fa(at.w) + '</b><span>✗ غلط</span></div><div class="box"><b>' + fa(at.b) + '</b><span>○ نزده</span></div></div>' +
      '<p class="muted mt">⏱️ زمان: ' + mmss(at.used) + ' از ' + mmss(ex.time) + (at.auto ? ' (زمان تمام شد)' : '') +
      (prev ? ' · دفعه‌ی قبل: ' + fa(prev.p) + '٪ ' + (at.p > prev.p ? '📈' : at.p < prev.p ? '📉' : '') : '') +
      (k === rec.a.length - 1 && rec.newBest && rec.a.length > 1 ? ' · 🎖️ رکورد تازه!' : '') + '</p></div>';
    // بر اساس حوزه
    var per = {};
    ex.q.forEach(function (q, i) { var x = per[q.c] || (per[q.c] = { t: 0, c: 0 }); x.t++; if (at.ans[i] === q.a) x.c++; });
    html += '<div class="card"><h3 class="xh">📊 کارنامه بر اساس حوزه</h3>';
    XORDER.forEach(function (c) {
      var x = per[c]; if (!x) return;
      var r = x.c / x.t;
      html += '<div class="xrow"><span class="xl">' + XCAT[c].n + ' <small>(' + XCAT[c].g + ')</small></span><div class="bar' + (r >= .7 ? ' green' : '') + '"><i style="width:' + (r * 100) + '%"></i></div><span class="xv">' + fa(x.c) + '/' + fa(x.t) + '</span></div>';
    });
    var weak = XORDER.filter(function (c) { return per[c] && per[c].c / per[c].t < .5; });
    if (weak.length) html += '<p class="muted mt">👈 بیشتر روی این‌ها کار کن: ' + weak.map(function (c) { return XCAT[c].n; }).join('، ') + '</p>';
    html += '</div>';
    html += '<div class="actions two"><button class="btn teal" data-act="x-start" data-s="' + id + '" data-n="' + n + '">↻ دوباره همین آزمون</button>' +
      (n + 1 < set.exams.length ? '<button class="btn" data-act="x-start" data-s="' + id + '" data-n="' + (n + 1) + '">▶ آزمون بعدی</button>' : '<a class="btn secondary" href="#/m/azmoon">مبحث‌های دیگر</a>') + '</div>';
    // پاسخ‌نامه
    filter = filter || 'all';
    var fl = { all: 'همه', wrong: 'غلط‌ها', blank: 'نزده‌ها' };
    html += '<div class="section-title">🧾 پاسخ‌نامه‌ی تشریحی</div><div class="seg xseg">' + Object.keys(fl).map(function (f) { return '<button data-act="x-filter" data-f="' + f + '" data-s="' + id + '" data-n="' + n + '" data-k="' + k + '" class="' + (filter === f ? 'on' : '') + '">' + fl[f] + '</button>'; }).join('') + '</div>';
    var shown = 0;
    ex.q.forEach(function (q, i) {
      var ch = at.ans[i], st = ch < 0 ? 'blank' : ch === q.a ? 'ok' : 'wrong';
      if (filter === 'wrong' && st !== 'wrong') return;
      if (filter === 'blank' && st !== 'blank') return;
      shown++;
      var ord = at.order[i];
      html += '<div class="card xans ' + st + '"><div class="xa-head"><span class="xa-n">' + fa(i + 1) + '</span><span class="tag">' + XCAT[q.c].n + '</span><span class="xa-st">' + (st === 'ok' ? '✅ درست' : st === 'wrong' ? '❌ غلط' : '○ نزده') + '</span></div>' +
        '' + stemHTML(q.q) + '<div class="opts locked">' +
        ord.map(function (oi, pos) { return '<div class="opt' + (oi === q.a ? ' correct' : oi === ch ? ' wrong' : '') + '"><span class="on">' + LETTERS[pos] + '</span><span class="ot">' + inline(q.o[oi]) + '</span></div>'; }).join('') +
        '</div><div class="solve"><h4>🧭 پاسخ تشریحی</h4><p>' + inline(q.s) + '</p></div>' + noteBox(q.id || 'x:' + id + ':' + n + ':' + i, { q: qShort(q.q), src: set.title + ' · ' + ex.title, h: '#/xs/' + id }) + '</div>';
    });
    if (!shown) html += '<div class="card empty"><div class="emo">🎯</div><h3>' + (filter === 'wrong' ? 'هیچ غلطی نداشتی!' : 'سؤال نزده نداشتی!') + '</h3></div>';
    if (rec.a.length > 1) {
      html += '<div class="section-title">📈 سابقه‌ی این آزمون</div><div class="card">' + rec.a.map(function (a, j) {
        var d = new Date(a.d);
        return '<a class="xhist' + (j === k ? ' cur' : '') + '" href="#/xr/' + id + '/' + n + '/' + j + '"><span>' + fa(j + 1) + '. ' + fa(d.getMonth() + 1) + '/' + fa(d.getDate()) + ' ' + fa(d.getHours()) + ':' + fa(('0' + d.getMinutes()).slice(-2)) + '</span><span>' + fa(a.c) + ' درست · ' + fa(a.p) + '٪</span></a>';
      }).reverse().join('') + '</div>';
    }
    render(html);
    if (k === rec.a.length - 1 && at.p >= 85 && Date.now() - at.d < 5000) confetti();
  }

  /* ---------- آزمون شبیه‌ساز نهایی (برگه‌ی کامل، تشریحی، خودتصحیح) ----------
   * #/m/nahayi            فهرست برگه‌ها
   * #/nv/<id>             دیدن برگه و پاسخ‌نامه (بدون زمان)
   * #/nrun                آزمونِ در جریان (S.sim)
   * #/ngrade              تصحیح با پاسخ‌نامه (S.simGrade)
   * #/nr/<id>/<k>         کارنامه‌ی k-امین شرکت
   */
  var nTimer = null, nSaveT = null;
  function simById(id) { return (ADB.simExams || []).filter(function (e) { return e.id === id; })[0]; }
  function nRec(id) { S.sims = S.sims || {}; return S.sims[id] || (S.sims[id] = { a: [], best: null }); }
  function nLeft() { return S.sim ? Math.max(0, Math.ceil((S.sim.start + S.sim.dur * 1000 - Date.now()) / 1000)) : 0; }
  function hmmss(sec) { var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? fa(h) + ':' + fa(m < 10 ? '0' + m : m) : fa(m)) + ':' + fa(s < 10 ? '0' + s : s); }
  function stopNTimer() { if (nTimer) { clearInterval(nTimer); nTimer = null; } }
  function fnum(x) { return fa(String(Math.round(x * 100) / 100)).replace('.', '٫'); }
  function simItems(ex) { var out = []; ex.parts.forEach(function (p, pi) { p.items.forEach(function (it) { out.push({ it: it, pi: pi }); }); }); return out; }
  function nItemHead(it) {
    return '<div class="nq-head"><span class="nq-n">' + fa(it.k) + '</span>' + (it.l ? '<span class="tag">' + esc(it.l) + '</span>' : '') + '<span class="nq-bar">بارم ' + fnum(it.bar) + '</span></div>';
  }

  function viewSimHome() {
    var list = ADB.simExams || [];
    var html = topbar('آزمون شبیه‌ساز نهایی', fa(list.length) + ' برگه‌ی کامل · نمره از ۲۰', '#/') + examSwitch('nahayi');
    if (S.sim && simById(S.sim.id)) {
      html += '<a class="card review-cta xresume" href="#/nrun"><div class="ic">🎓</div><div class="tx"><b>آزمونِ نیمه‌تمام</b><span>' + esc(simById(S.sim.id).title) + ' · ' + hmmss(nLeft()) + ' مانده</span></div><span class="chev">‹</span></a>';
    }
    if (S.simGrade && simById(S.simGrade.id)) {
      html += '<a class="card review-cta xresume" href="#/ngrade"><div class="ic">✍️</div><div class="tx"><b>تصحیحِ نیمه‌تمام</b><span>' + esc(simById(S.simGrade.id).title) + '</span></div><span class="chev">‹</span></a>';
    }
    html += '<div class="card xintro"><div class="xi-row"><span>📄 برگه‌ی کامل نهایی</span><span>⏱️ زمان واقعی</span><span>✍️ تصحیح با پاسخ‌نامه</span></div>' +
      '<p>مثل جلسه‌ی امتحان: سؤال‌ها تشریحی‌اند؛ پاسخ را روی کاغذ یا در کادر هر سؤال بنویس. بعد از پایان زمان، پاسخ‌نامه‌ی رسمی را می‌بینی و به هر سؤال، طبق بارمش نمره می‌دهی تا نمره‌ات از ۲۰ حساب شود.</p></div>';
    html += '<div class="section-title">برگه‌ها <span class="count">' + fa(list.length) + '</span></div>';
    list.forEach(function (ex, i) {
      var r = nRec(ex.id), last = r.a.length ? r.a[r.a.length - 1] : null;
      if (!nOpen(ex.id)) { html += '<div class="card xexam x-locked"><div class="xe-head"><span class="xe-n">' + fa(i + 1) + '</span><div><b>' + esc(ex.title) + '</b><small>' + fa(ex.count) + ' سؤال · ' + fa(ex.time) + ' دقیقه</small></div></div><button class="btn secondary" data-act="n-lock">🔒 با دادن برگه‌های قبلی باز می‌شود</button></div>'; return; }
      html += '<div class="card xexam"><div class="xe-head"><span class="xe-n">' + fa(i + 1) + '</span><div><b>' + esc(ex.title) + '</b><small>' + fa(ex.count) + ' سؤال · ' + fa(ex.time) + ' دقیقه · ' + fnum(ex.total) + ' نمره</small></div></div>';
      if (last) html += '<div class="xe-stats"><span>آخرین: <b>' + fnum(last.score) + ' از ۲۰</b></span><span>بهترین: <b>' + fnum(r.best) + '</b></span><span>' + fa(r.a.length) + ' بار</span></div>';
      html += '<div class="actions two"><button class="btn' + (last ? ' teal' : '') + '" data-act="n-start" data-id="' + ex.id + '">' + (last ? '↻ دوباره' : '▶ شروع آزمون') + '</button>' +
        (last ? '<a class="btn secondary" href="#/nr/' + ex.id + '/' + (r.a.length - 1) + '">📊 کارنامه</a>' : '<a class="btn secondary" href="#/nv/' + ex.id + '">📄 برگه و پاسخ‌نامه</a>') + '</div></div>';
    });
    if (!list.length) html += '<div class="card empty"><div class="emo">📄</div><h3>هنوز برگه‌ای اضافه نشده</h3></div>';
    render(html);
  }

  function viewSimSheet(id) {
    var ex = simById(id); if (!ex) return go('#/m/nahayi');
    if (!nOpen(id)) { toast('این برگه هنوز قفل است', '🔒'); return go('#/m/nahayi'); }
    var html = topbar(ex.title, 'برگه و پاسخ‌نامه · بدون زمان', '#/m/nahayi');
    html += '<div class="card nsrc"><p class="muted">' + fa(ex.count) + ' سؤال · ' + fa(ex.time) + ' دقیقه · ' + fnum(ex.total) + ' نمره. برای دیدن پاسخ هر سؤال، روی «پاسخ‌نامه» بزن.</p></div>';
    ex.parts.forEach(function (p) {
      html += '<div class="section-title">' + esc(p.t) + '</div>';
      p.items.forEach(function (it) {
        html += '<div class="card nq">' + nItemHead(it) + '<div class="qtext nq-q">' + rich(stemPrep(it.q)) + '</div>' +
          '<details class="nans"><summary>🔑 پاسخ‌نامه</summary><div class="nans-b">' + rich(it.a) + (it.n ? '<p class="muted">💡 ' + inline(it.n) + '</p>' : '') + '</div>' + noteBox('n:' + ex.id + ':' + it.k, { q: qShort(it.q), src: ex.title, h: '#/nv/' + ex.id }) + '</details></div>';
      });
    });
    html += '<button class="btn mt" data-act="n-start" data-id="' + id + '">▶ همین برگه را با زمان امتحان بده</button>';
    render(html);
  }

  function askSimStart(id) {
    var ex = simById(id);
    if (!nOpen(id)) { toast('با دادن برگه‌های قبلی، این برگه باز می‌شود', '🔒'); return; }
    if (S.sim) {
      sheet('<h3>🎓 یک آزمون نیمه‌تمام داری</h3><p class="muted">' + esc(simById(S.sim.id) ? simById(S.sim.id).title : '') + '</p>' +
        '<div class="actions"><a class="btn" href="#/nrun">ادامه‌ی همان آزمون</a><button class="btn bad" data-act="n-drop-go" data-id="' + id + '">رها کن و این را شروع کن</button><button class="btn secondary" data-act="close">انصراف</button></div>');
      return;
    }
    sheet('<h3>🎓 ' + esc(ex.title) + '</h3>' +
      '<ul class="xrules"><li>' + fa(ex.count) + ' سؤال تشریحی، ' + fnum(ex.total) + ' نمره</li><li>زمان: ' + fa(ex.time) + ' دقیقه (مثل جلسه‌ی نهایی)</li><li>پاسخ‌ها را روی کاغذ یا در کادر زیر هر سؤال بنویس؛ نوشته‌هایت ذخیره می‌شود.</li><li>بعد از پایان، با پاسخ‌نامه‌ی رسمی خودت را صادقانه تصحیح کن.</li></ul>' +
      '<div class="actions"><button class="btn" data-act="n-go" data-id="' + id + '">▶ شروع؛ زمان از همین لحظه</button><button class="btn secondary" data-act="close">بعداً</button></div>');
  }
  function startSim(id) {
    var ex = simById(id);
    S.sim = { id: id, start: Date.now(), dur: ex.time * 60, ans: {} };
    save(); closeSheet(); go('#/nrun');
  }

  function viewSimRun() {
    if (!S.sim || !simById(S.sim.id)) { S.sim = null; return go('#/m/nahayi'); }
    if (nLeft() <= 0) return finishSim(true);
    var ex = simById(S.sim.id), A = S.sim.ans;
    var html = '<header class="topbar xbar"><button class="icon-btn" data-act="n-leave" aria-label="بیرون">' + ICON.back + '</button>' +
      '<h1>' + esc(ex.title) + '<small>آزمون شبیه‌ساز نهایی</small></h1><span class="xtimer" id="ntimer">⏱️ ' + hmmss(nLeft()) + '</span></header>';
    html += '<div class="card nsrc"><p class="muted">' + fa(ex.count) + ' سؤال · ' + fnum(ex.total) + ' نمره · ' + fa(ex.time) + ' دقیقه</p></div>';
    ex.parts.forEach(function (p) {
      html += '<div class="section-title">' + esc(p.t) + '</div>';
      p.items.forEach(function (it) {
        html += '<div class="card nq">' + nItemHead(it) + '<div class="qtext nq-q">' + rich(stemPrep(it.q)) + '</div>' +
          '<textarea class="sa-input nq-in" data-k="' + it.k + '" placeholder="پاسخت را اینجا بنویس (یا روی کاغذ)…">' + esc(A[it.k] || '') + '</textarea></div>';
      });
    });
    html += '<button class="btn good mt" data-act="n-end">⏹ پایان آزمون و تصحیح</button>';
    render(html);
    document.querySelectorAll('.nq-in').forEach(function (t) {
      t.addEventListener('input', function () {
        if (!S.sim) return;
        S.sim.ans[t.getAttribute('data-k')] = t.value;
        clearTimeout(nSaveT); nSaveT = setTimeout(save, 400);
      });
    });
    stopNTimer();
    nTimer = setInterval(function () {
      var left = nLeft(), el = document.getElementById('ntimer');
      if (!S.sim) return stopNTimer();
      if (left <= 0) { stopNTimer(); toast('⏰ زمان آزمون تمام شد'); return finishSim(true); }
      if (el) { el.textContent = '⏱️ ' + hmmss(left); el.classList.toggle('warn', left <= 300); }
    }, 1000);
  }
  function askSimEnd() {
    if (!S.sim) return;
    var ex = simById(S.sim.id), wrote = Object.keys(S.sim.ans).filter(function (k) { return String(S.sim.ans[k]).trim(); }).length;
    sheet('<h3>⏹ آزمون تمام شود؟</h3><p class="muted">' + hmmss(nLeft()) + ' وقت مانده · در کادر ' + fa(wrote) + ' سؤال از ' + fa(ex.count) + ' چیزی نوشته‌ای</p>' +
      '<div class="actions"><button class="btn good" data-act="n-finish">بله، برو به تصحیح</button><button class="btn secondary" data-act="close">برگرد به آزمون</button></div>');
  }
  function finishSim(auto) {
    stopNTimer(); clearTimeout(nSaveT);
    var R = S.sim; if (!R) return go('#/m/nahayi');
    var used = Math.min(R.dur, Math.round((Date.now() - R.start) / 1000));
    S.simGrade = { id: R.id, ans: R.ans, used: used, auto: !!auto, g: {} };
    S.sim = null; save(); closeSheet();
    go('#/ngrade');
  }

  function nGradeTotal(G) { return Object.keys(G.g).reduce(function (a, k) { return a + (+G.g[k] || 0); }, 0); }
  function nSteps(bar) { var out = []; for (var v = 0; v <= bar + 1e-9; v += 0.25) out.push(Math.round(v * 100) / 100); return out; }
  function viewSimGrade() {
    var G = S.simGrade; if (!G || !simById(G.id)) { S.simGrade = null; return go('#/m/nahayi'); }
    var ex = simById(G.id), graded = Object.keys(G.g).length;
    var html = topbar('تصحیح برگه', ex.title, '#/m/nahayi');
    html += '<div class="card nsum" id="nsum"><b>نمره‌ی تا اینجا: <span id="ntot">' + fnum(nGradeTotal(G)) + '</span> از ' + fnum(ex.total) + '</b><span class="muted" id="ncnt">' + fa(graded) + ' از ' + fa(ex.count) + ' سؤال تصحیح شده</span></div>';
    html += '<p class="muted">پاسخ خودت را با پاسخ‌نامه مقایسه کن و برای هر سؤال، نمره‌ای بین صفر تا بارمش انتخاب کن.</p>';
    ex.parts.forEach(function (p) {
      html += '<div class="section-title">' + esc(p.t) + '</div>';
      p.items.forEach(function (it) {
        var mine = String(G.ans[it.k] || '').trim(), gv = G.g[it.k];
        html += '<div class="card nq' + (gv != null ? ' graded' : '') + '" id="nq' + it.k + '">' + nItemHead(it) + '<div class="qtext nq-q">' + rich(stemPrep(it.q)) + '</div>' +
          '<div class="nmine"><h4>✍️ پاسخ تو</h4>' + (mine ? '<p>' + esc(mine).replace(/\n/g, '<br>') + '</p>' : '<p class="muted">در کادر چیزی ننوشتی (اگر روی کاغذ نوشتی، با آن مقایسه کن).</p>') + '</div>' +
          '<div class="nans-b open"><h4>🔑 پاسخ‌نامه</h4>' + rich(it.a) + (it.n ? '<p class="muted">💡 ' + inline(it.n) + '</p>' : '') + '</div>' +
          '<div class="ngrade"><span>نمره‌ی تو:</span><div class="nsteps">' + nSteps(it.bar).map(function (v) {
            return '<button class="' + (gv === v ? 'on' : '') + '" data-act="n-grade" data-k="' + it.k + '" data-v="' + v + '">' + fnum(v) + '</button>';
          }).join('') + '</div></div></div>';
      });
    });
    html += '<button class="btn good mt" data-act="n-save">✓ ثبت نمره و دیدن کارنامه</button>';
    render(html);
  }
  function simGradeSet(k, v) {
    var G = S.simGrade; if (!G) return;
    G.g[k] = v; save();
    var card = document.getElementById('nq' + k);
    if (card) { card.classList.add('graded'); card.querySelectorAll('.nsteps button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-v') === v); }); }
    var ex = simById(G.id);
    $('#ntot').textContent = fnum(nGradeTotal(G));
    $('#ncnt').textContent = fa(Object.keys(G.g).length) + ' از ' + fa(ex.count) + ' سؤال تصحیح شده';
  }
  function askSimSave() {
    var G = S.simGrade, ex = simById(G.id), left = ex.count - Object.keys(G.g).length;
    if (left > 0) {
      sheet('<h3>✍️ ' + fa(left) + ' سؤال هنوز نمره ندارد</h3><p class="muted">سؤال‌های بی‌نمره صفر حساب می‌شوند.</p>' +
        '<div class="actions"><button class="btn good" data-act="n-save-go">ثبت با همین نمره‌ها</button><button class="btn secondary" data-act="close">برگرد و تصحیح کن</button></div>');
      return;
    }
    saveSim();
  }
  function saveSim() {
    var G = S.simGrade; if (!G) return;
    var ex = simById(G.id), score = Math.round(nGradeTotal(G) * 100) / 100;
    var rec = nRec(G.id), prevBest = rec.best;
    rec.a.push({ d: Date.now(), used: G.used, auto: G.auto, score: score, g: G.g, ans: G.ans });
    if (rec.a.length > 10) rec.a.shift();
    rec.newBest = prevBest == null || score > prevBest;
    if (rec.newBest) rec.best = score;
    S.simGrade = null; save(); closeSheet();
    addXP(Math.round(score) + 10);
    go('#/nr/' + ex.id + '/' + (rec.a.length - 1));
  }

  function viewSimResult(id, k) {
    var ex = simById(id); if (!ex) return go('#/m/nahayi');
    var rec = nRec(id); k = k == null || k === '' ? rec.a.length - 1 : +k;
    var at = rec.a[k]; if (!at) return go('#/m/nahayi');
    var p = at.score / ex.total;
    var emo = p >= .9 ? '🏆' : p >= .75 ? '🎉' : p >= .5 ? '💪' : '🌱';
    var msg = p >= .9 ? 'عالی! برای نهایی آماده‌ای.' : p >= .75 ? 'خیلی خوب؛ سؤال‌هایی که نمره کم کردی را مرور کن.' : p >= .5 ? 'نیمه‌ی راهی؛ درس‌های ضعیف را دوباره بخوان و برگه‌ی بعدی را بزن.' : 'اشکالی ندارد؛ با درس‌به‌درس و بانک سؤال شروع کن و دوباره بیا.';
    var prev = k > 0 ? rec.a[k - 1] : null;
    var html = topbar('کارنامه‌ی شبیه‌ساز', ex.title, '#/m/nahayi');
    html += '<div class="card result xres"><div class="emo">' + emo + '</div><h2>نمره: ' + fnum(at.score) + ' از ۲۰</h2><p>' + msg + '</p>' +
      ring(p, 120, 12, '', fnum(at.score) + '<small>از ۲۰</small>') +
      '<p class="muted mt">⏱️ زمان: ' + hmmss(at.used) + ' از ' + hmmss(ex.time * 60) + (at.auto ? ' (زمان تمام شد)' : '') +
      (prev ? ' · دفعه‌ی قبل: ' + fnum(prev.score) + ' ' + (at.score > prev.score ? '📈' : at.score < prev.score ? '📉' : '') : '') +
      (k === rec.a.length - 1 && rec.newBest && rec.a.length > 1 ? ' · 🎖️ رکورد تازه!' : '') + '</p></div>';
    html += '<div class="card"><h3 class="xh">📊 نمره‌ی هر بخش</h3>';
    ex.parts.forEach(function (pt) {
      var t = 0, got = 0;
      pt.items.forEach(function (it) { t += it.bar; got += +at.g[it.k] || 0; });
      var r = t ? got / t : 0;
      html += '<div class="xrow"><span class="xl">' + esc(pt.t) + '</span><div class="bar' + (r >= .75 ? ' green' : '') + '"><i style="width:' + (r * 100) + '%"></i></div><span class="xv">' + fnum(got) + '/' + fnum(t) + '</span></div>';
    });
    html += '</div>';
    html += '<div class="actions two"><button class="btn teal" data-act="n-start" data-id="' + id + '">↻ دوباره همین برگه</button><a class="btn secondary" href="#/m/nahayi">برگه‌های دیگر</a></div>';
    var lost = [];
    simItems(ex).forEach(function (x) { var g = +at.g[x.it.k] || 0; if (g < x.it.bar) lost.push(x.it); });
    html += '<div class="section-title">🧾 سؤال‌هایی که نمره کم کردی <span class="count">' + fa(lost.length) + '</span></div>';
    if (!lost.length) html += '<div class="card empty"><div class="emo">🎯</div><h3>همه را کامل گرفتی!</h3></div>';
    lost.forEach(function (it) {
      var mine = String((at.ans || {})[it.k] || '').trim();
      html += '<div class="card nq">' + nItemHead(it) + '<div class="nq-got">نمره‌ی تو: ' + fnum(+at.g[it.k] || 0) + ' از ' + fnum(it.bar) + '</div><div class="qtext nq-q">' + rich(it.q) + '</div>' +
        (mine ? '<div class="nmine"><h4>✍️ پاسخ تو</h4><p>' + esc(mine).replace(/\n/g, '<br>') + '</p></div>' : '') +
        '<div class="nans-b open"><h4>🔑 پاسخ‌نامه</h4>' + rich(it.a) + (it.n ? '<p class="muted">💡 ' + inline(it.n) + '</p>' : '') + '</div>' + noteBox('n:' + ex.id + ':' + it.k, { q: qShort(it.q), src: ex.title, h: '#/nv/' + ex.id }) + '</div>';
    });
    if (rec.a.length > 1) {
      html += '<div class="section-title">📈 سابقه‌ی این برگه</div><div class="card">' + rec.a.map(function (a, j) {
        var d = new Date(a.d);
        return '<a class="xhist' + (j === k ? ' cur' : '') + '" href="#/nr/' + id + '/' + j + '"><span>' + fa(j + 1) + '. ' + fa(d.getMonth() + 1) + '/' + fa(d.getDate()) + ' ' + fa(d.getHours()) + ':' + fa(('0' + d.getMinutes()).slice(-2)) + '</span><span>' + fnum(a.score) + ' از ۲۰</span></a>';
      }).reverse().join('') + '</div>';
    }
    render(html);
    if (k === rec.a.length - 1 && p >= .9 && Date.now() - at.d < 5000) confetti();
  }

  /* ---------- رویدادها ---------- */
  function refreshThemeIcons() {
    document.querySelectorAll('[data-act="theme"]').forEach(function (b) { b.innerHTML = S.theme === 'dark' ? ICON.sun : ICON.moon; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); route(); return; }
    if (a && a.getAttribute('href') === '#/' && !location.hash.replace(/^#\/?/, '')) { e.preventDefault(); route(); return; }
    var el = e.target.closest('[data-act]');
    // صدای لمس ملایم برای دکمه‌ها و پیوندهای اصلی (پاسخ‌ها صدای خودشان را دارند)
    var tp = e.target.closest('.btn, .bn, .seg button, .icon-btn, .tog, .cont, .mod, .pnode, .topic, .li');
    if (tp && !(el && /^(pick|self|fgrade|next|pref)$/.test(el.getAttribute('data-act')))) HD.sfx('tap');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act37(act, el)) return;
    if (act250(act, el)) return;
    if (actPlace(act, el)) return;
    if (actChal(act, el)) return;
    if (act270(act, el)) return;
    if (act280(act, el)) return;
    if (act290(act, el)) return;
    switch (act) {
      case 'theme': S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); refreshThemeIcons(); break;
      case 'settings': settings(); break;
      case 'view-mode': G.view[el.dataset.m] = el.dataset.v; saveG(); viewModule(el.dataset.m); break;
      case 'soon': toast('این بخش به‌زودی اضافه می‌شود ✨'); break;
      case 'read': markRead(el.dataset.m, el.dataset.t, +el.dataset.i, e); break;
      case 'pick': pick(+el.dataset.o, e); break;
      case 'reveal': reveal(); break;
      case 'self': selfGrade(el.dataset.ok === '1', e); break;
      case 'next': Q.i += 1; viewQuestion(); break;
      case 'retry': startQuiz(Q.mid, Q.tid); break;
      case 'review-start': startReview(); break;
      case 'weak-start': startWeak(); break;
      case 'ob-track': OBS.track = el.dataset.v; if (!OBS.examSet) OBS.exam = MV.defaultExam(OBS.track); viewOnboard(); break;
      case 'ob-min': OBS.minutes = +el.dataset.v; viewOnboard(); break;
      case 'ob-time': OBS.remind = el.dataset.v || null; viewOnboard(); break;
      case 'ob-step': viewOnboard(+el.dataset.v); break;
      case 'ob-skip': finishOnboard(true); break;
      case 'ob-done': finishOnboard(false); break;
      case 'exam-date': examSheet(el.dataset.ob === '1'); break;
      case 'exam-preset': setExam(el.dataset.v, el.dataset.ob === '1'); break;
      case 'exam-save':
        var jy = +$('#jd-y').value, jm = +$('#jd-m').value, jd = Math.min(+$('#jd-d').value, MV.jMonthLength(jy, jm));
        setExam(MV.isoFromJ(jy, jm, jd), el.dataset.ob === '1'); break;
      case 'set-track':
        OB = OB || { done: true, how: 'settings' }; var oldDef = MV.defaultExam(OB.track || 'nahayi');
        OB.track = el.dataset.v; if (!OB.exam || OB.exam === oldDef) OB.exam = MV.defaultExam(OB.track);
        MV.saveOnboard(OB); M.plan = null; saveM(); settings(); if (!location.hash.replace(/^#\/?/, '')) viewHome(); break;
      case 'buy-freeze':
        if (MV.buyFreeze(M, S)) { saveM(); HD.sfx('badge'); HD.buzz('badge'); toast('یخ زنجیره خریدی! حالا ' + fa(M.freeze.held) + ' تا داری', ic('snow')); viewBadges(); var sh = $('#shop'); if (sh) { sh.classList.add('bought'); } }
        else toast(M.freeze.held >= MV.FREEZE_MAX ? 'بیشتر از ' + fa(MV.FREEZE_MAX) + ' یخ نمی‌شود نگه داشت' : 'موجودی کافی نیست؛ ' + fa(MV.FREEZE_PRICE - MV.balance(M, S)) + ' امتیاز دیگر لازم است', ic('snow'));
        break;
      case 'flip': flip(); break;
      case 'fgrade': e.stopPropagation(); cardGrade(el.dataset.ok === '1', e); break;
      case 'cards-more': startCards(Q.mid, Q.tid); break;
      case 'cards-wrong': startCards(Q.mid, Q.tid, Q.lastWrong); break;
      case 'close': closeSheet(); break;
      case 'remind-tog':
        if (OB && OB.remind) { setRemind(null, false); toast('یادآوری خاموش شد', ic('bell')); }
        else { var rs = setRemind((HNX && HNX.store().last) || '19:00', true); if (rs !== 'asking') toast('یادآوری: هر روز ساعت ' + fa(OB.remind), ic('bell')); }
        settings(); break;
      case 'notif-ask': setRemind(OB && OB.remind || '19:00', true); break;
      case 'notif-settings': if (HNX) HNX.openSettings(); break;
      case 'remind-test': if (HNX && HNX.testReminder() === 'ok') toast('اعلان نمونه فرستاده شد', ic('bell')); else refreshSettings(); break;
      case 'report-share': shareReport(); break;
      case 'report-save': if (HNX && REPORT_CV) HNX.download(HNX.canvasData(REPORT_CV)); break;
      case 'moment-close': closeMoment(); break;
      case 'pref-nq':
        HD.setPref('nastaliq', !HD.prefs().nastaliq); settings(); fitBayts(app); break;
      case 'hd-opt':
        var hk = el.dataset.k, hv = el.dataset.v; HD.setPref(hk, hk === 'vol' ? +hv : hv);
        if (hk === 'vol') HD.sing('hello'); if (hk === 'vibe') hdTryLater(hv === 'max' ? 'hype' : hv === 'calm' ? 'happy' : 'proud');
        settings(); break;
      case 'hd-try': hdTry(el.dataset.v); break;
      case 'kd-try': case 'kd-off': case 'kd-wear': case 'kd-lock': case 'kd-buy': kdAct(act, el.dataset.v); break;
      case 'hint': useHint(); break;
      case 'pz-start': pzStart(); break;
      case 'pref':
        var pk = el.dataset.k, pv = !HD.prefs()[pk]; HD.setPref(pk, pv);
        if (pk === 'sound' && pv) HD.sfx('correct');
        if (pk === 'song' && pv) HD.sing('hello');
        if (pk === 'anger' && pv) hdTryLater('angry');
        if (pk === 'boom' && pv) hdTryLater('hype');
        if (pk === 'haptic' && pv) HD.buzz('correct');
        settings(); break;
      case 'n-start': askSimStart(el.dataset.id); break;
      case 'n-go': startSim(el.dataset.id); break;
      case 'n-drop-go': S.sim = null; save(); startSim(el.dataset.id); break;
      case 'n-end': askSimEnd(); break;
      case 'n-finish': finishSim(false); break;
      case 'n-leave': go('#/m/nahayi'); toast('⏱️ زمان آزمون همچنان می‌گذرد'); break;
      case 'n-grade': simGradeSet(el.dataset.k, +el.dataset.v); break;
      case 'n-save': askSimSave(); break;
      case 'n-save-go': saveSim(); break;
      case 'x-start': askStart(el.dataset.s, +el.dataset.n); break;
      case 'x-go': startExam(el.dataset.s, +el.dataset.n); break;
      case 'x-finish-go': finishExam(false, true); startExam(el.dataset.s, +el.dataset.n); break;
      case 'x-pick': xPick(+el.dataset.o); break;
      case 'x-move': xMove(S.run.i + (+el.dataset.d)); break;
      case 'x-jump': xMove(+el.dataset.i); break;
      case 'x-flag': S.run.flag[S.run.i] = S.run.flag[S.run.i] ? 0 : 1; save(); viewRun(); break;
      case 'x-end': askEnd(); break;
      case 'x-finish': finishExam(false); break;
      case 'x-leave': go('#/m/azmoon'); toast('⏱️ زمان آزمون همچنان می‌گذرد'); break;
      case 'x-filter': viewExamResult(el.dataset.s, el.dataset.n, el.dataset.k, el.dataset.f); break;
      case 'set-theme': S.theme = el.dataset.v; save(); applyTheme(); refreshThemeIcons(); settings(); break;
      case 'set-goal': S.goal = +el.dataset.v; rolloverDaily(); S.daily.hit = S.daily.xp >= S.goal; save(); if (!location.hash.replace(/^#\/?/, '')) route(); settings(); break;
      case 'reset':
        if (confirm('همه‌ی پیشرفت، امتیازها و جعبه‌ی مرور پاک شود؟')) { var th = S.theme; S = defaultState(); S.theme = th; save(); G = GM.load(); G = Object.assign(G, { days: {}, done: {}, badges: {}, goalDays: 0, last: null, seeded: true }); saveG(); M = MV.load(); M = Object.assign(M, { spent: 0, freeze: { held: 0, bought: 0, used: [], notice: null }, lvl: 0, day: null, missions: null, plan: null, miss: {} }); saveM(); closeSheet(); go('#/'); route(); toast('پیشرفت پاک شد'); }
        break;
    }
  });

  // تغییر مقدار در فرم‌ها (۲.۲): ساعت یادآوری در تنظیمات
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-chg]'); if (!el) return;
    if (el.getAttribute('data-chg') === 'remind') {
      var wasOn = !!(OB && OB.remind);
      setRemind(el.value || null, !wasOn || remindState === 'ask');   // انتخاب ساعت = روشن کردن
      toast(OB.remind ? 'یادآوری: هر روز ساعت ' + fa(OB.remind) : 'یادآوری خاموش شد', ic('bell'));
      if (!wasOn) settings(); else refreshSettings();
    }
  });

  /* ---------- ۲.۵: معارفه‌ی چندصفحه‌ای، پروفایل، «از هدهد بپرس» ----------
   * کلیدهای تازه: adabiat12.tour.v1 (معارفه دیده شد)، adabiat12.profile.v1 (نام، نام خانوادگی، عکس؛ فقط همین دستگاه)،
   * adabiat12.ask.v1 (جست‌وجوهای اخیر). مسیرهای تازه: #/tour (دیدن دوباره‌ی معارفه)، #/ask (جست‌وجوی سراسری). */
  var TOUR_KEY = 'adabiat12.tour.v1', PROF_KEY = 'adabiat12.profile.v1', ASK_KEY = 'adabiat12.ask.v1';
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var TOUR = lsGet(TOUR_KEY), PROF = lsGet(PROF_KEY) || {};
  // فقط نصب تازه معارفه را خودکار می‌بیند؛ کاربر قبلی (آنبوردینگ یا پیشرفت دارد) نه، ولی از تنظیمات می‌تواند ببیند
  function tourNeeded() {
    if (TOUR && TOUR.done) return false;
    if ((OB && OB.done) || hasProgress()) { TOUR = { done: true, how: 'migrated', at: Date.now() }; lsSet(TOUR_KEY, TOUR); return false; }
    return true;
  }
  var TOUR_SL = [
    { m: 'happy', h: 'سلام! من هدهدم', b: 'ادبیات فارسی دوازدهم را قدم‌به‌قدم با هم می‌خوانیم، تا روز امتحان نهایی و کنکور.',
      pts: [['book', 'همه‌ی درس‌های کتاب، درس‌به‌درس'], ['cap', 'سؤال‌های نهایی سال‌های قبل با پاسخ'], ['sparkle', 'همه‌چیز آفلاین؛ بدون اینترنت']] },
    { i: 'mount', h: 'نقشه‌ی هفت وادی', b: 'هر بخش اپ یک نقشه است؛ درسک‌ها به ترتیب کتاب روی جاده‌ی هفت وادی عطار چیده شده‌اند.',
      pts: [['bookopen', 'هر درسک: اول کارت‌های آموزشی، بعد تمرین'], ['star', 'با هر پاسخ درست امتیاز می‌گیری و وادی‌به‌وادی جلو می‌روی'], ['crown', 'درسکِ تمام‌شده تاج می‌گیرد']] },
    { i: 'review', h: 'مرور هوشمند', b: 'هر چه را اشتباه زدی، هدهد سرِ وقت دوباره جلویت می‌گذارد (جعبه‌ی لایتنر).',
      pts: [['layers', 'فلش‌کارت واژه‌ها و مفهوم‌ها'], ['target', '«نقاط ضعف من» برای تمرین هدفمند'], ['brain', 'هر روز چند دقیقه مرور، به‌جای شب امتحان']] },
    { i: 'exam', h: 'آزمون‌ها', b: 'وقتی آماده شدی، خودت را بسنج.',
      pts: [['timer', 'آزمون آنلاین زمان‌دار با کارنامه'], ['cap', 'شبیه‌ساز نهایی: برگه‌ی کامل و تصحیح با پاسخ‌نامه'], ['layers', 'بانک سؤال نهایی‌های قبل']] },
    { i: 'search', h: 'از هدهد بپرس', b: 'هر واژه، بیت، شاعر یا آرایه‌ای را بنویس؛ هدهد در کل اپ می‌گردد و جوابش را نشانت می‌دهد.',
      pts: [['words', 'معنی واژه‌ها'], ['book', 'درس‌ها و کارت‌های آموزشی'], ['pen', 'سؤال‌های نهایی با پاسخ']] },
    { i: 'flame', h: 'هر روز، کمی', b: 'زنجیره‌ی روزها، هدف روزانه و یادآوری کمکت می‌کنند هر روز سر بزنی.',
      pts: [['flame', 'زنجیره‌ی روزها و یخ زنجیره'], ['bell', 'یادآوری روزانه و ویجت صفحه‌ی خانه'], ['share', 'کارنامه‌ی هفتگی برای اشتراک']] },
    { prof: 1 }
  ];

  /* تصویرسازی صفحه‌های معارفه (۲.۶): SVG درون‌خطی با رنگ‌های پوسته (روز و شب)، هدهد روی صحنه */
  function tourScene(i) {
    function F(v, o) { return ' style="fill:var(--' + v + ')' + (o != null ? ';opacity:' + o : '') + '"'; }
    function K(v, w) { return ' style="fill:none;stroke:var(--' + v + ');stroke-width:' + (w || 3) + ';stroke-linecap:round;stroke-linejoin:round"'; }
    var spark = function (x, y, s, c) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 -10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"' + F(c || 'saffron') + '/>'; };
    var bg = '<circle cx="160" cy="100" r="88"' + F('primary-soft') + '/>';
    var S = '', M = '';
    if (i === 0) {   // خوش‌آمد: کتاب باز، بیت‌ها و ستاره‌ها
      S = bg + '<path d="M60 150c34-14 66-12 100 4 34-16 66-18 100-4v18c-34-14-66-12-100 4-34-16-66-18-100-4z"' + F('primary') + '/>' +
        '<path d="M66 146c32-12 62-10 94 4v-74c-32-14-62-16-94-4z"' + F('surface') + '/><path d="M254 146c-32-12-62-10-94 4v-74c32-14 62-16 94-4z"' + F('surface') + '/>' +
        '<g' + K('line', 4) + '><path d="M80 92c20-6 40-6 64 0M80 108c20-6 40-6 64 0M80 124c20-6 40-6 64 0M176 92c24-6 44-6 64 0M176 108c24-6 44-6 64 0M176 124c24-6 44-6 64 0"/></g>' +
        spark(40, 50, 1.3) + spark(282, 44, 1) + spark(274, 112, .8, 'teal') + spark(50, 120, .7, 'rose');
      M = HD.mascot('happy', { size: 104, cls: 'ts-masc ts-c' });
    } else if (i === 1) {   // نقشه‌ی هفت وادی: کوه‌ها، جاده‌ی پیچان، هفت ایستگاه و تاج
      S = bg + '<path d="M18 168l62-86 40 50 34-44 52 66 40-52 56 66z"' + F('primary', .22) + '/><path d="M150 168l46-60 30 34 26-30 50 56z"' + F('teal', .18) + '/>' +
        '<path d="M40 166C90 160 70 130 116 128s70 14 92-8 4-42 40-50 34-14 30-32"' + K('saffron', 6) + ' stroke-dasharray="2 12"/>';
      var N = [[40, 166], [86, 146], [124, 128], [170, 130], [206, 112], [222, 80], [262, 64]];
      N.forEach(function (p, k) { S += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (k === 6 ? 15 : 11) + '" style="fill:var(--' + (k < 3 ? 'primary' : 'surface') + ');stroke:var(--' + (k < 3 ? 'primary' : 'line') + ');stroke-width:4"/>' +
        (k < 3 ? '<path d="M' + (p[0] - 5) + ' ' + p[1] + 'l3.5 3.5 6.5-6.5"' + K('surface', 3) + '/>' : '<text x="' + p[0] + '" y="' + (p[1] + 4.5) + '" text-anchor="middle" font-size="12" font-weight="900"' + F('ink3') + '>' + fa(k + 1) + '</text>'); });
      S += '<path d="M248 44l7 6 7-10 7 10 7-6-3 14h-22z"' + F('saffron') + '/>' + spark(296, 30, .8) + spark(30, 60, .7, 'teal');
      M = HD.mascot('idle', { size: 62, cls: 'ts-masc ts-road' });
    } else if (i === 2) {   // مرور هوشمند: جعبه‌های لایتنر و کارت‌هایی که برمی‌گردند
      S = bg;
      [0, 1, 2, 3, 4].forEach(function (k) {
        var x = 46 + k * 48, h = 34 + k * 8, y = 168 - h;
        S += '<rect x="' + x + '" y="' + y + '" width="40" height="' + h + '" rx="7"' + F(k === 4 ? 'saffron' : 'primary', k === 4 ? 1 : .35 + k * .15) + '/>' +
          '<rect x="' + (x + 6) + '" y="' + (y - 12) + '" width="28" height="18" rx="4"' + F('surface') + ' stroke-width="2" style="fill:var(--surface);stroke:var(--line)"/>' +
          '<text x="' + (x + 20) + '" y="' + (y + h / 2 + 6) + '" text-anchor="middle" font-size="15" font-weight="900" style="fill:#fff">' + fa(k + 1) + '</text>';
      });
      S += '<path d="M250 70C220 22 110 18 76 72"' + K('teal', 5) + '/><path d="M66 60l9 14 14-6"' + K('teal', 5) + '/>' +
        '<g transform="rotate(-12 160 40)"><rect x="140" y="26" width="40" height="28" rx="6"' + ' style="fill:var(--surface);stroke:var(--teal);stroke-width:3"/><text x="160" y="47" text-anchor="middle" font-size="18" font-weight="900"' + F('teal') + '>؟</text></g>' +
        spark(282, 120, .8) + spark(30, 100, .7, 'rose');
      M = '';
    } else if (i === 3) {   // آزمون‌ها: برگه، تیک‌ها، کرنومتر و نمره‌ی ۲۰
      S = bg + '<rect x="78" y="30" width="118" height="146" rx="12"' + ' style="fill:var(--surface);stroke:var(--line);stroke-width:3"/>' +
        '<rect x="112" y="22" width="50" height="16" rx="6"' + F('primary') + '/>';
      [62, 92, 122, 152].forEach(function (y, k) {
        S += '<circle cx="176" cy="' + y + '" r="9"' + F(k === 2 ? 'red' : 'green', .18) + '/>' + (k === 2 ? '<path d="M172 ' + (y - 4) + 'l8 8M180 ' + (y - 4) + 'l-8 8"' + K('red', 3) + '/>' : '<path d="M171 ' + y + 'l3.5 3.5 6.5-6.5"' + K('green', 3) + '/>') +
          '<path d="M96 ' + y + 'h56"' + K('line', 5) + '/>';
      });
      S += '<circle cx="236" cy="104" r="40"' + ' style="fill:var(--surface);stroke:var(--teal);stroke-width:7"/><path d="M236 104V80M236 104l16 10"' + K('ink', 5) + '/><rect x="228" y="54" width="16" height="10" rx="3"' + F('teal') + '/>' +
        '<g transform="rotate(10 252 40)"><circle cx="262" cy="40" r="22"' + F('saffron') + '/><text x="262" y="47" text-anchor="middle" font-size="19" font-weight="900" style="fill:#fff">' + fa(20) + '</text></g>' + spark(46, 60, .9);
      M = '';
    } else if (i === 4) {   // از هدهد بپرس: ذره‌بین روی یک کارت بیت
      S = bg + '<rect x="56" y="56" width="168" height="104" rx="14"' + ' style="fill:var(--surface);stroke:var(--line);stroke-width:3"/>' +
        '<g' + K('line', 5) + '><path d="M76 82h56M150 82h56M76 106h56M150 106h56M76 132h90"/></g><path d="M150 106h36"' + ' style="fill:none;stroke:var(--mark);stroke-width:9;stroke-linecap:round"/>' +
        '<circle cx="196" cy="104" r="34"' + ' style="fill:var(--surface);fill-opacity:.55;stroke:var(--primary);stroke-width:8"/><path d="M221 129l34 34"' + K('primary', 12) + '/>' +
        '<g transform="translate(256 38)"><path d="M-26 -16h52a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-30l-12 10v-10h-10a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10z"' + F('teal') + '/><text x="0" y="8" text-anchor="middle" font-size="20" font-weight="900" style="fill:#fff">؟</text></g>' + spark(40, 46, .9) + spark(40, 168, .6, 'rose');
      M = HD.mascot('happy', { size: 58, cls: 'ts-masc ts-ask' });
    } else if (i === 5) {   // هر روز کمی: هفت روز با شعله، زنگ یادآوری
      S = bg;
      for (var k = 0; k < 7; k++) {
        var x = 52 + k * 36, on = k < 5, today = k === 4;
        S += '<rect x="' + (x - 14) + '" y="96" width="28" height="44" rx="14"' + F(on ? 'saffron' : 'bg2', on ? (today ? 1 : .35) : 1) + '/>' +
          (on ? '<path transform="translate(' + x + ' 118) scale(.62)" d="M0 16c7 0 12-5 12-12 0-8-6-12-8-19-4 3-5 6-5 10-2-1-3-3-3-6-5 4-8 9-8 15 0 7 5 12 12 12z" style="fill:' + (today ? '#fff' : 'var(--saffron)') + '"/>' : '<circle cx="' + x + '" cy="118" r="5"' + F('line') + '/>');
      }
      S += '<g transform="translate(160 54) rotate(-10)"><path d="M-20 14v-12a20 20 0 0 1 40 0v12l6 8h-52z"' + F('teal') + '/><circle cx="0" cy="28" r="6"' + F('teal') + '/></g>' +
        '<path d="M120 40c-6 4-8 10-8 16M200 40c6 4 8 10 8 16"' + K('teal', 4) + '/>' + spark(44, 60, 1) + spark(280, 64, .8, 'rose') + spark(284, 160, .7);
      M = '';
    }
    return '<svg class="scene" viewBox="0 0 320 190" aria-hidden="true">' + S + '</svg>' + M;
  }
  var TS = null, PD = null;   // وضعیت معارفه؛ پیش‌نویس فرم پروفایل
  function viewTour(i) {
    if (!TS) TS = { i: 0, replay: false };
    if (i != null) TS.i = Math.max(0, Math.min(TOUR_SL.length - 1, i));
    var n = TOUR_SL.length, st = TS.i, sl = TOUR_SL[st], last = st === n - 1;
    var html = '<div class="onb tour" data-step="' + st + '">';
    html += '<div class="onb-top"><div class="onb-dots">' + TOUR_SL.map(function (x, k) { return '<i class="' + (k < st ? 'past' : k === st ? 'cur' : '') + '"></i>'; }).join('') + '</div>' +
      (!last ? '<button type="button" class="onb-back" data-act="tour-skip">رد شدن</button>' : '') + '</div>';
    if (sl.prof) {
      if (!PD) PD = { first: PROF.first || '', last: PROF.last || '', photo: PROF.photo || '' };
      html += HD.mascot('happy', { size: 80, cls: 'onb-masc', say: 'آخرین قدم! خودت را معرفی کن؛ اختیاری است' });
      html += '<h2 class="onb-h">پروفایل من</h2>' + profForm();
      html += '<button type="button" class="btn onb-next" data-act="tour-prof">ذخیره و شروع <b>‹</b></button>' +
        '<button type="button" class="btn ghost tour-later" data-act="tour-done">بعداً</button>';
    } else {
      html += '<div class="tour-slide"><div class="tour-scene ts-' + st + '">' + tourScene(st) + '</div>' +
        '<h2 class="onb-h">' + esc(sl.h) + '</h2><p class="tour-b">' + esc(sl.b) + '</p>' +
        '<ul class="tour-pts">' + sl.pts.map(function (p) { return '<li><span class="tp-ic">' + ic(p[0]) + '</span><span>' + esc(p[1]) + '</span></li>'; }).join('') + '</ul></div>';
      html += '<div class="tour-nav">' + (st > 0 ? '<button type="button" class="btn secondary tour-prev" data-act="tour-go" data-v="' + (st - 1) + '">قبلی</button>' : '') +
        '<button type="button" class="btn onb-next" data-act="tour-go" data-v="' + (st + 1) + '">ادامه <b>‹</b></button></div>';
    }
    html += '</div>';
    render(html);
  }
  function tourDone(how) {
    TOUR = { done: true, how: how, at: Date.now() }; lsSet(TOUR_KEY, TOUR);
    TS = null; PD = null;
    if (location.hash === '#/tour') history.back(); else go('#/');
  }
  // کشیدن انگشت روی معارفه: به راست = بعدی (راست‌به‌چپ)، به چپ = قبلی
  (function () {
    var x0 = null, y0 = null;
    document.addEventListener('touchstart', function (e) { if (!document.querySelector('.tour .tour-slide')) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (x0 == null || !TS) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      HD.sfx('tap'); viewTour(TS.i + (dx > 0 ? 1 : -1));
    }, { passive: true });
  })();

  /* پروفایل: نام، نام خانوادگی و عکس؛ بدون نام کاربری و رمز، فقط روی همین دستگاه */
  function profName(p) { p = p || PROF; return ((p.first || '') + ' ' + (p.last || '')).trim(); }
  function avatar(p, size, cls) {
    p = p || PROF; size = size || 40;
    if (p.photo) return '<img class="avatar' + (cls ? ' ' + cls : '') + '" src="' + p.photo + '" width="' + size + '" height="' + size + '" alt="">';
    var ini = (p.first || '').trim().charAt(0) + ((p.last || '').trim() ? '‌' + p.last.trim().charAt(0) : '');
    return '<span class="avatar av-ini' + (cls ? ' ' + cls : '') + '" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.4) + 'px">' + (ini.trim() ? esc(ini) : ic('user')) + '</span>';
  }
  function profForm() {
    var d = PD;
    return '<div class="pform"><div class="pf-ph"><button type="button" class="pf-photo" data-act="prof-photo" aria-label="انتخاب عکس پروفایل">' + avatar(d, 104) + '<span class="pf-cam">' + ic('camera') + '</span></button>' +
      '<button type="button" class="pf-rm' + (d.photo ? '' : ' hide') + '" data-act="prof-rmphoto">حذف عکس</button></div>' +
      '<label class="pf-f"><span>نام</span><input id="pf-first" type="text" maxlength="30" autocomplete="given-name" value="' + esc(d.first) + '" placeholder="مثلاً محمد"></label>' +
      '<label class="pf-f"><span>نام خانوادگی</span><input id="pf-last" type="text" maxlength="40" autocomplete="family-name" value="' + esc(d.last) + '" placeholder="مثلاً احمدی"></label>' +
      '<p class="onb-note">' + ic('lock') + 'نام و عکست فقط روی همین گوشی ذخیره می‌شود؛ نه نام کاربری لازم است نه رمز.</p>' +
      '<input id="pf-file" type="file" accept="image/*" hidden></div>';
  }
  function readPF() {
    var f = $('#pf-first'), l = $('#pf-last'); if (!PD) return;
    if (f) PD.first = f.value.replace(/\s+/g, ' ').trim().slice(0, 30);
    if (l) PD.last = l.value.replace(/\s+/g, ' ').trim().slice(0, 40);
  }
  function setPDPhoto(url) {
    if (!PD) return; PD.photo = url || ''; readPF();
    var b = $('.pf-photo'); if (b) b.innerHTML = avatar(PD, 104) + '<span class="pf-cam">' + ic('camera') + '</span>';
    var r = $('.pf-rm'); if (r) r.classList.toggle('hide', !PD.photo);
  }
  // عکس را مربعی (برش از وسط) و ۲۵۶ پیکسلی می‌کند تا در حافظه جا شود
  function shrinkPhoto(src, cb) {
    var img = new Image();
    img.onload = function () {
      try {
        var s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 256;
        c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 256, 256);
        cb(c.toDataURL('image/jpeg', 0.85));
      } catch (e) { toast('این عکس باز نشد'); }
    };
    img.onerror = function () { toast('این عکس باز نشد'); };
    img.src = src;
  }
  // پاسخ انتخاب عکس از اندروید (MainActivity → HP.onPhoto)
  window.HP = { onPhoto: function (dataUrl) { if (dataUrl) shrinkPhoto(dataUrl, setPDPhoto); } };
  function pickPhoto() {
    readPF();
    var N = window.HodhodNative;
    if (N && typeof N.pickPhoto === 'function') { try { N.pickPhoto(); return; } catch (e) { /* مرورگر */ } }
    var f = $('#pf-file'); if (f) { f.value = ''; f.click(); }
  }
  function saveProfile() {
    readPF();
    var np = { first: PD.first, last: PD.last, photo: PD.photo, at: Date.now() };
    if (!lsSet(PROF_KEY, np)) { toast('حافظه پر است؛ عکس کوچک‌تری انتخاب کن'); return false; }
    PROF = np; return true;
  }
  function profileSheet() {
    PD = { first: PROF.first || '', last: PROF.last || '', photo: PROF.photo || '' };
    sheet('<h3>' + ic('user') + 'پروفایل من</h3>' + profForm() +
      '<div class="actions two mt"><button class="btn" data-act="prof-save">ذخیره</button><button class="btn secondary" data-act="close">بستن</button></div>');
  }
  function profileRow() {
    var nm = profName();
    return '<div class="row prof-row"><span class="rl pr-who">' + avatar(PROF, 44) + '<span><b>' + (nm ? esc(nm) : 'پروفایل من') + eliteChip() + '</b><small>' + (nm ? 'نام و عکس روی همین گوشی' : 'نام و عکست را اضافه کن') + '</small></span></span>' +
      '<button type="button" class="btn ghost pill" data-act="profile">' + (nm || PROF.photo ? 'ویرایش' : 'افزودن') + '</button></div>';
  }

  /* ---------- «از هدهد بپرس»: جست‌وجوی سراسری و آفلاین در کل محتوا ---------- */
  var SIX = null, ASK = { q: '', f: 'all', more: {} }, askTimer = null;
  var ASK_G = [
    { k: 'vazhe', n: 'واژه و معنی', i: 'words', max: 8 },
    { k: 'dars', n: 'درس‌ها و کارت‌های آموزشی', i: 'book', max: 8 },
    { k: 'soal', n: 'سؤال‌ها با پاسخ', i: 'pen', max: 6 }
  ];
  var ASK_SUGG = ['اعانت', 'حس‌آمیزی', 'سیمرغ', 'کباب غاز', 'سعدی', 'ایهام', 'مباهات', 'واو عطف'];
  function plain(s) { return String(s == null ? '' : s).replace(/\[\[|\]\]|\*\*/g, '').replace(/^~\s*/gm, '').replace(/[ \t]+/g, ' ').trim(); }
  function nz(s) {
    return String(s == null ? '' : s).replace(/\[\[|\]\]|\*\*|~/g, ' ')
      .replace(/[\u064B-\u065F\u0670\u0640\u200f\u200e]/g, '')
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ۀة]/g, 'ه').replace(/[أإٱآ]/g, 'ا').replace(/ؤ/g, 'و')
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); }).replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/\u200c/g, '').replace(/[«»"'،؛:.!؟?()\[\]{}\/\\\-–—_…]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function modTitle(id) { for (var i = 0; i < ADB.modules.length; i++) if (ADB.modules[i].id === id) return ADB.modules[i].title; return ''; }
  function buildIndex() {
    var out = [];
    function add(e) { e.nt = nz(e.t); e.n = e.nt + ' ' + nz(e.s) + ' ' + nz(e.x || '') + ' ' + nz(e.ans || ''); out.push(e); }
    Object.keys(ADB.content).forEach(function (mid) {
      var mt = modTitle(mid); if (!mt || /آزمایشی/.test(mt)) return;
      (ADB.content[mid].units || []).forEach(function (u) {
        (u.topics || []).forEach(function (t) {
          var where = mt + ' · ' + plain(t.title);
          add({ g: 'dars', t: plain(t.title), s: plain(u.title), meta: mt, href: '#/t/' + mid + '/' + t.id, w: 3 });
          (t.cards || []).forEach(function (c, i) { add({ g: 'dars', t: plain(c.h), s: plain(c.b), meta: where, href: '#/learn/' + mid + '/' + t.id + '/' + i, w: 2 }); });
          (t.items || []).forEach(function (it) { add({ g: 'vazhe', t: plain(it.f), s: plain(it.b), x: plain(it.x || ''), meta: where, href: '#/list/' + mid + '/' + t.id, w: 3 }); });
          (t.questions || []).forEach(function (q) {
            if (q.auto) return;
            var ans = q.t === 'mc' && q.o ? q.o[q.a] : q.a;
            add({ g: 'soal', t: plain(q.q), s: '', ans: plain(Array.isArray(ans) ? ans.join('\n') : ans), sol: (q.s || []).map(plain), meta: (q.src ? plain(q.src) : where), href: '#/t/' + mid + '/' + t.id, w: 1 });
          });
        });
      });
    });
    (ADB.simExams || []).forEach(function (ex) {
      ex.parts.forEach(function (p) { p.items.forEach(function (it) { add({ g: 'soal', t: plain(it.q), s: '', ans: plain(it.a), meta: 'شبیه‌ساز نهایی · ' + ex.title, href: '#/nv/' + ex.id, w: 1 }); }); });
    });
    Object.keys(ADB.examSets || {}).forEach(function (sid) {
      var set = ADB.examSets[sid];
      (set.exams || []).forEach(function (ex) { (ex.q || []).forEach(function (q) { add({ g: 'soal', t: plain(q.q), s: '', ans: q.o ? plain(q.o[q.a]) : '', meta: 'آزمون آنلاین · ' + plain(set.title || ''), w: 1 }); }); });
    });
    return out;
  }
  function askSearch(q) {
    if (!SIX) SIX = buildIndex();
    var nq = nz(q), toks = nq.split(' ').filter(Boolean); if (!toks.length) return null;
    var res = { vazhe: [], dars: [], soal: [] };
    for (var i = 0; i < SIX.length; i++) {
      var e = SIX[i], ok = true;
      for (var j = 0; j < toks.length; j++) if (e.n.indexOf(toks[j]) < 0) { ok = false; break; }
      if (!ok) continue;
      var sc = e.w;
      if (e.nt === nq) sc += 100; else if (e.nt.indexOf(nq) === 0) sc += 60; else if (e.nt.indexOf(nq) >= 0) sc += 40;
      else { var tt = 0; toks.forEach(function (tk) { if (e.nt.indexOf(tk) >= 0) tt++; }); sc += tt * 10; }
      sc -= Math.min(20, e.nt.length / 40);
      res[e.g].push({ e: e, sc: sc });
    }
    Object.keys(res).forEach(function (k) { res[k].sort(function (a, b) { return b.sc - a.sc; }); });
    return res;
  }
  // برجسته کردن واژه‌های جست‌وجو در متن (تطبیق ساده‌ی متنِ خام)
  function hl(text, q) {
    var h = esc(text), toks = String(q).replace(/\u200c/g, ' ').split(/\s+/).filter(function (t) { return t.length > 1; });
    toks.sort(function (a, b) { return b.length - a.length; }).forEach(function (t) {
      var et = esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try { h = h.replace(new RegExp('(' + et + ')(?![^<]*>)', 'g'), '<mark>$1</mark>'); } catch (e) { /* بی‌اثر */ }
    });
    return h.replace(/\n/g, '<br>');
  }
  function clip(s, q, n) {
    s = String(s || ''); n = n || 150; if (s.length <= n) return s;
    var toks = String(q).split(/\s+/).filter(Boolean), at = -1;
    for (var i = 0; i < toks.length && at < 0; i++) at = s.indexOf(toks[i]);
    if (at < 0 || at < n * 0.6) return s.slice(0, n) + '…';
    var st = Math.max(0, at - Math.round(n * 0.35)); return '…' + s.slice(st, st + n) + (st + n < s.length ? '…' : '');
  }
  function askRecent() { var r = lsGet(ASK_KEY); return Array.isArray(r) ? r : []; }
  function askRemember(q) {
    q = String(q || '').trim(); if (q.length < 2) return;
    var r = askRecent().filter(function (x) { return x !== q; }); r.unshift(q); lsSet(ASK_KEY, r.slice(0, 8));
  }
  function viewAsk() {
    var html = '<div class="ask">' +
      '<div class="ask-head">' + HD.mascot('idle', { size: 64, cls: 'ask-masc', say: profName() && PROF.first ? esc(PROF.first) + '، چی می‌خوای بدونی؟' : 'چی می‌خوای بدونی؟' }) + '<h1 class="ask-h">از هدهد بپرس</h1></div>' +
      '<label class="ask-box">' + ic('search') + '<input id="ask-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="واژه، بیت، شاعر، آرایه…" value="' + esc(ASK.q) + '" data-chg="ask"></label>' +
      '<div class="seg ask-f">' + [['all', 'همه'], ['vazhe', 'واژه'], ['dars', 'درس'], ['soal', 'سؤال']].map(function (f) { return '<button type="button" data-act="ask-f" data-v="' + f[0] + '" class="' + (ASK.f === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<div id="ask-res" aria-live="polite"></div></div>';
    render(html);
    askRender();
    if (!ASK.q) { var inp = $('#ask-q'); if (inp) setTimeout(function () { try { inp.focus(); } catch (e) { /* */ } }, 60); }
  }
  function chips(list, cls) { return '<div class="ask-chips">' + list.map(function (s) { return '<button type="button" class="' + (cls || '') + '" data-act="ask-set" data-v="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>'; }
  function askRender() {
    var box = $('#ask-res'); if (!box) return;
    var q = ASK.q.trim();
    if (nz(q).length < 2) {
      var rc = askRecent(), h = '';
      if (rc.length) h += '<div class="ask-sub"><b>' + ic('clock') + 'جست‌وجوهای اخیر</b><button type="button" class="ask-clear" data-act="ask-clear">پاک کن</button></div>' + chips(rc, 'rc');
      h += '<div class="ask-sub"><b>' + ic('sparkle') + 'مثلاً بپرس</b></div>' + chips(ASK_SUGG);
      h += '<p class="ask-tip">' + ic('bulb') + 'هدهد در همه‌ی بخش‌ها می‌گردد: واژه‌نامه، درس‌به‌درس، آرایه، دستور، تاریخ ادبیات، کنایه، بانک سؤال و آزمون‌ها؛ بدون اینترنت.</p>';
      box.innerHTML = h; return;
    }
    if (!SIX) box.innerHTML = '<p class="ask-tip">' + ic('timer') + 'هدهد دارد کتاب‌ها را ورق می‌زند…</p>';
    setTimeout(function () {
      if (!$('#ask-res') || ASK.q.trim() !== q) return;
      var res = askSearch(q), h = '', total = 0;
      ASK_G.forEach(function (g) {
        if (ASK.f !== 'all' && ASK.f !== g.k) return;
        var arr = res[g.k]; if (!arr.length) return; total += arr.length;
        var lim = ASK.more[g.k] || ASK.f === g.k ? 60 : g.max;
        h += '<section class="ask-g"><h2>' + ic(g.i) + g.n + ' <small>' + fa(arr.length > 300 ? '۳۰۰+' : arr.length) + '</small></h2>';
        arr.slice(0, lim).forEach(function (r, idx) {
          var e = r.e;
          if (g.k === 'soal') {
            var aid = 'a' + idx;
            h += '<div class="card ask-it ask-q"><div class="aq-q">' + hl(clip(e.t, q, 260), q) + '</div><div class="aq-meta">' + esc(e.meta) + '</div>' +
              '<button type="button" class="btn ghost pill aq-btn" data-act="ask-ans" data-v="' + aid + '">نمایش پاسخ</button>' +
              '<div class="aq-a hide" id="ans-' + g.k + aid + '"><b>پاسخ:</b> ' + hl(e.ans || '', q) + (e.sol && e.sol.length ? '<div class="aq-sol">' + e.sol.map(function (s) { return '<p>' + hl(s, q) + '</p>'; }).join('') + '</div>' : '') +
              (e.href ? '<a class="aq-go" href="' + e.href + '">رفتن به این بخش ‹</a>' : '') + '</div></div>';
          } else if (g.k === 'vazhe') {
            h += '<a class="card ask-it ask-w" href="' + e.href + '"><b>' + hl(e.t, q) + '</b><span class="aw-m">' + hl(clip(e.s, q, 160), q) + '</span>' +
              (e.x ? '<span class="aw-x">' + hl(clip(e.x, q, 140), q) + '</span>' : '') + '<small>' + esc(e.meta) + '</small></a>';
          } else {
            h += '<a class="card ask-it ask-d" href="' + e.href + '"><b>' + hl(e.t, q) + '</b>' + (e.s ? '<span>' + hl(clip(e.s, q, 170), q) + '</span>' : '') + '<small>' + esc(e.meta) + '</small><span class="chev">‹</span></a>';
          }
        });
        if (arr.length > lim) h += '<button type="button" class="btn secondary ask-more" data-act="ask-more" data-v="' + g.k + '">نمایش بیشتر (' + fa(arr.length - lim) + ' مورد دیگر)</button>';
        h += '</section>';
      });
      if (!total) h = '<div class="ask-none">' + HD.mascot('sad', { size: 72, cls: 'ask-masc' }) + '<p>هدهد چیزی برای «' + esc(q) + '» پیدا نکرد.</p><small>املای دیگری امتحان کن، یا فقط بخشی از واژه را بنویس.</small></div>';
      $('#ask-res').innerHTML = h;
    }, SIX ? 0 : 30);
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'ask-q') {
      ASK.q = e.target.value; ASK.more = {};
      clearTimeout(askTimer); askTimer = setTimeout(askRender, 160);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'ask-q' && e.key === 'Enter') { e.preventDefault(); askRemember(ASK.q); e.target.blur(); }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.ask-it, .aq-btn'); if (a) askRemember(ASK.q);
  }, true);
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'pf-file' && e.target.files && e.target.files[0]) {
      var fr = new FileReader(); fr.onload = function () { shrinkPhoto(fr.result, setPDPhoto); }; fr.readAsDataURL(e.target.files[0]);
    }
  });
  // کنش‌های تازه؛ اگر کنشی مال این بخش باشد true برمی‌گرداند
  function act250(act, el) {
    switch (act) {
      case 'tour-go': viewTour(+el.dataset.v); return true;
      case 'tour-skip': viewTour(TOUR_SL.length - 1); return true;
      case 'tour-done': tourDone(TS && TS.replay ? 'replay' : 'later'); return true;
      case 'tour-prof': if (saveProfile()) { if (profName()) toast('خوش آمدی، ' + PROF.first + '!'); tourDone(TS && TS.replay ? 'replay' : 'flow'); } return true;
      case 'tour-replay': closeSheet(); TS = { i: 0, replay: true }; PD = null; go('#/tour'); return true;
      case 'profile': closeSheet(); profileSheet(); return true;
      case 'prof-photo': pickPhoto(); return true;
      case 'prof-rmphoto': setPDPhoto(''); return true;
      case 'prof-save': if (saveProfile()) { closeSheet(); toast('پروفایل ذخیره شد', ic('check')); if (!location.hash.replace(/^#\/?/, '')) viewHome(); } return true;
      case 'ask-f': ASK.f = el.dataset.v; ASK.more = {}; document.querySelectorAll('.ask-f button').forEach(function (b) { b.classList.toggle('on', b === el); }); askRender(); return true;
      case 'ask-set': ASK.q = el.dataset.v; ASK.more = {}; var inp = $('#ask-q'); if (inp) inp.value = ASK.q; askRemember(ASK.q); askRender(); return true;
      case 'ask-more': ASK.more[el.dataset.v] = 1; askRender(); return true;
      case 'ask-clear': lsSet(ASK_KEY, []); askRender(); return true;
      case 'ask-ans': var box = el.parentNode.querySelector('.aq-a'); if (box) { var on = box.classList.toggle('hide'); el.textContent = on ? 'نمایش پاسخ' : 'پنهان کردن پاسخ'; } return true;
    }
    return false;
  }

  /* ---------- نوار ناوبری پایین (۲.۰) ----------
   * پنج زبانه؛ در درس، تمرین، فلش‌کارت و آزمونِ در جریان پنهان می‌شود (body.nav-off). */
  var NAV = [
    { k: 'home', h: '#/', i: 'home', n: 'خانه' },
    { k: 'review', h: '#/review', i: 'review', n: 'مرور' },
    { k: 'ask', h: '#/ask', i: 'search', n: 'از هدهد بپرس' },
    { k: 'exam', h: '#/m/azmoon', i: 'exam', n: 'آزمون' },
    { k: 'badges', h: '#/badges', i: 'trophy', n: 'نشان‌ها' },
    { k: 'settings', act: 'settings', i: 'gear', n: 'تنظیمات' }
  ];
  var bnav = document.createElement('nav');
  bnav.className = 'bnav'; bnav.setAttribute('aria-label', 'ناوبری اصلی');
  bnav.innerHTML = '<div class="bnav-in">' + NAV.map(function (t) {
    var inner = '<span class="bn-ic">' + ic(t.i) + '</span><span class="bn-tx">' + t.n + '</span>';
    return t.act ? '<button type="button" class="bn bn-' + t.k + '" data-act="' + t.act + '">' + inner + '</button>'
                 : '<a class="bn bn-' + t.k + '" href="' + t.h + '">' + inner + '</a>';
  }).join('') + '</div>';
  document.body.appendChild(bnav);
  var NAV_OFF = { learn: 1, quiz: 1, cards: 1, xrun: 1, nrun: 1, ngrade: 1, prun: 1, arun: 1, crun: 1 };
  function updateNav() {
    var p = location.hash.replace(/^#\/?/, '').split('/'), r = p[0];
    // جلسه‌ی مرور/تمرین بدون تغییر hash هم نوار را پنهان می‌کند
    var off = !!NAV_OFF[r] || !!app.querySelector('.qcard, .fcard-wrap, .lcard, .celeb, .onb');
    document.body.classList.toggle('nav-off', off);
    var k = !r ? 'home' : r === 'review' ? 'review' : r === 'ask' ? 'ask' : r === 'badges' ? 'badges'
      : (r === 'm' && (p[1] === 'azmoon' || p[1] === 'nahayi')) || r === 'xs' || r === 'xr' || r === 'nv' || r === 'nr' ? 'exam' : '';
    bnav.querySelectorAll('.bn').forEach(function (b) { b.classList.toggle('on', !!k && b.classList.contains('bn-' + k)); });
  }

  /* ---------- مسیریاب ---------- */
  function go(h) { if (location.hash !== h) location.hash = h; else route(); }

  /* ---------- آزمون تعیین سطح (۲.۶) ----------
   * #/place          معرفی آزمون (پس از معارفه برای نصب تازه؛ «رد شدن» دارد)
   * #/prun           آزمونِ در جریان (۳۰ سؤال، ۳۰ دقیقه، دستور و آرایه)
   * #/pr/<k>         کارنامه‌ی تحلیلیِ k-امین شرکت
   * کلید: adabiat12.place.v1 = { seen, skipped, hideCard, run, attempts:[{at, ans, conf, time, used, auto}] }
   * conf[i] = ۱ مطمئن | ۰ «مطمئن نیستم» ؛ time[i] = ثانیه‌های صرف‌شده روی سؤال i */
  var PL_KEY = 'adabiat12.place.v1', PLD = ADB.placement;
  var PL = lsGet(PL_KEY) || { attempts: [] };
  if (!PL.attempts) PL.attempts = [];
  function plSave() { lsSet(PL_KEY, PL); }
  var pTimer = null;
  function stopPTimer() { if (pTimer) { clearInterval(pTimer); pTimer = null; } }
  // ترتیب سؤال‌ها: آسان ← دشوار، یک‌درمیان دستور و آرایه
  var PORDER = null;
  function pOrder() {
    if (PORDER) return PORDER;
    PORDER = [];
    [1, 2, 3].forEach(function (lv) {
      var d = [], a = [];
      PLD.q.forEach(function (q, i) { if (q.lv === lv) (q.g === 'dastur' ? d : a).push(i); });
      for (var k = 0; k < Math.max(d.length, a.length); k++) { if (k < d.length) PORDER.push(d[k]); if (k < a.length) PORDER.push(a[k]); }
    });
    return PORDER;
  }
  function placeNeeded() {
    if (!PLD || PL.seen || PL.attempts.length || PL.run) return false;
    if ((OB && OB.done) || hasProgress()) return false;   // کاربر قبلی: کارت خانه به‌جای صفحه‌ی خودکار
    return true;
  }
  function pLeft() { return PL.run ? Math.max(0, Math.ceil((PL.run.start + PLD.minutes * 60000 - Date.now()) / 1000)) : 0; }
  var LVN = { 1: 'آسان', 2: 'متوسط', 3: 'دشوار' };
  function lvDots(lv) { return '<span class="lvd lv' + lv + '" aria-label="' + LVN[lv] + '"><i></i><i></i><i></i><b>' + LVN[lv] + '</b></span>'; }

  // ---- تصویرسازی (SVG درون‌خطی با رنگ‌های پوسته؛ در حالت شب هم درست) ----
  function plArt() {
    return '<svg class="scene" viewBox="0 0 320 190" aria-hidden="true">' +
      '<circle cx="160" cy="98" r="86" style="fill:var(--primary-soft)"/>' +
      '<rect x="62" y="118" width="22" height="46" rx="5" style="fill:var(--saffron)" opacity=".85"/><rect x="92" y="96" width="22" height="68" rx="5" style="fill:var(--teal)" opacity=".85"/><rect x="122" y="76" width="22" height="88" rx="5" style="fill:var(--primary)"/>' +
      '<path d="M54 166h112" style="stroke:var(--ink3)" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="222" cy="86" r="50" style="fill:var(--surface);stroke:var(--red)" stroke-width="8"/><circle cx="222" cy="86" r="31" style="fill:var(--surface);stroke:var(--red)" stroke-width="8"/><circle cx="222" cy="86" r="11" style="fill:var(--red)"/>' +
      '<path d="M222 86l52-40" style="stroke:var(--ink)" stroke-width="5" stroke-linecap="round"/><path d="M262 40l20-4-6 18z" style="fill:var(--saffron)"/><path d="M266 50l16-2-4 14z" style="fill:var(--saffron)" opacity=".7"/>' +
      '<g style="fill:var(--saffron)"><path d="M40 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M286 132l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g></svg>';
  }

  function viewPlaceIntro(auto) {
    var last = PL.attempts[PL.attempts.length - 1];
    var html = auto ? '<div class="onb place-intro">' : topbar(PLD.title, fa(PLD.q.length) + ' سؤال · ' + fa(PLD.minutes) + ' دقیقه', '#/');
    if (!auto) html += '<div class="place-intro">';
    if (auto) html += '<div class="onb-top"><div class="onb-dots"><i class="cur"></i></div><button type="button" class="onb-back" data-act="p-skip">رد شدن</button></div>';
    html += '<div class="tour-scene">' + plArt() + '</div>';
    html += '<h2 class="onb-h pl-h">' + (auto ? 'اول ببینیم کجایی!' : PLD.title) + '</h2>' +
      '<p class="tour-b">با یک آزمون کوتاه از <b>دستور زبان</b> و <b>آرایه‌های ادبی</b>، هدهد می‌فهمد چه چیزهایی را خوب بلدی و کجا باید بیشتر وقت بگذاری؛ بعد یک کارنامه‌ی کامل و برنامه‌ی مطالعه‌ی مخصوص خودت می‌گیری.</p>';
    html += '<div class="pl-chips"><span>' + ic('pen') + fa(PLD.q.length) + ' سؤال</span><span>' + ic('timer') + fa(PLD.minutes) + ' دقیقه</span><span>' + ic('layers') + 'آسان تا دشوار</span></div>';
    html += '<ul class="tour-pts">' +
      '<li><span class="tp-ic">' + ic('tree') + '</span><span>۱۵ سؤال دستور: جمله، گروه اسمی، نقش‌ها، فعل، «را» و «که»، واژه‌شناسی</span></li>' +
      '<li><span class="tp-ic">' + ic('flower') + '</span><span>۱۵ سؤال آرایه: تشبیه، استعاره و مجاز، کنایه و تلمیح، جناس، تضاد و پارادوکس، ایهام و …</span></li>' +
      '<li><span class="tp-ic">' + ic('alert') + '</span><span>اگر جوابی را حدس زدی، «مطمئن نیستم» را بزن تا کارنامه دقیق‌تر شود</span></li>' +
      '<li><span class="tp-ic">' + ic('target') + '</span><span>نمره‌ی منفی ندارد؛ آن‌چه نمی‌دانی را خالی بگذار</span></li></ul>';
    if (PL.run) html += '<button type="button" class="btn onb-next" data-act="p-resume">ادامه‌ی آزمون · ' + mmss(pLeft()) + ' مانده <b>‹</b></button>';
    else html += '<button type="button" class="btn onb-next" data-act="p-start">شروع آزمون <b>‹</b></button>';
    if (auto) html += '<button type="button" class="btn ghost tour-later" data-act="p-skip">بعداً؛ از صفحه‌ی خانه هم می‌شود</button>';
    else if (last) html += '<a class="btn secondary mt" href="#/pr/' + (PL.attempts.length - 1) + '">' + ic('exam') + 'دیدن آخرین کارنامه</a>';
    html += '</div>';
    render(html);
  }
  function pStart() {
    var n = PLD.q.length;
    PL.run = { start: Date.now(), i: 0, ans: fill(n, -1), conf: fill(n, 1), time: fill(n, 0), flag: fill(n, 0), t0: Date.now() };
    PL.seen = true; plSave(); go('#/prun');
  }
  function fill(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
  // زمانِ صرف‌شده روی سؤال فعلی را ثبت می‌کند (هر بار که از سؤال بیرون می‌رویم)
  function pTick() {
    var R = PL.run; if (!R) return;
    var now = Date.now(), qi = pOrder()[R.i];
    if (R.t0) R.time[qi] += Math.max(0, Math.min(1800, Math.round((now - R.t0) / 1000)));
    R.t0 = now;
  }
  function viewPRun() {
    var R = PL.run; if (!R) return go('#/place');
    if (pLeft() <= 0) return pFinish(true);
    R.t0 = Date.now();
    var O = pOrder(), qi = O[R.i], q = PLD.q[qi], tot = O.length;
    var answered = R.ans.filter(function (a) { return a >= 0; }).length;
    var html = '<header class="topbar xbar"><button class="icon-btn" data-act="p-leave" aria-label="بیرون">' + ICON.back + '</button>' +
      '<h1>' + esc(PLD.title) + '<small>دستور زبان و آرایه‌های ادبی</small></h1><span class="xtimer" id="ptimer">' + mmss(pLeft()) + '</span></header>';
    html += '<div class="qhead"><span class="n">سؤال ' + fa(R.i + 1) + ' از ' + fa(tot) + '</span><div class="bar"><i id="pprog" style="width:' + (answered / tot * 100) + '%"></i></div><span class="n" id="pcount">' + fa(answered) + ' پاسخ</span></div>';
    html += '<div class="qcard"><div class="xq-top"><span class="qtype">' + ic(q.g === 'dastur' ? 'tree' : 'flower') + PLD.groups[q.g].n + '</span>' + lvDots(q.lv) +
      '<button class="xflag' + (R.flag[qi] ? ' on' : '') + '" data-act="p-flag">' + ic('flag') + (R.flag[qi] ? 'علامت خورده' : 'علامت') + '</button></div>' +
      stemHTML(q.q) + '<div class="opts" id="popts">' +
      q.o.map(function (o, oi) { return '<button class="opt' + (R.ans[qi] === oi ? ' chosen' : '') + '" data-act="p-pick" data-o="' + oi + '"><span class="on">' + LETTERS[oi] + '</span><span class="ot">' + inline(o) + '</span></button>'; }).join('') + '</div>' +
      '<button type="button" class="pconf' + (R.conf[qi] ? '' : ' on') + '" id="pconf" data-act="p-conf"' + (R.ans[qi] < 0 ? ' disabled' : '') + '><span class="pc-box">' + ic('check') + '</span>مطمئن نیستم؛ حدس زدم</button>' +
      '<div class="xnav"><button class="btn secondary" data-act="p-move" data-d="-1"' + (R.i === 0 ? ' disabled' : '') + '>› قبلی</button>' +
      (R.i + 1 < tot ? '<button class="btn" data-act="p-move" data-d="1">بعدی ‹</button>' : '<button class="btn good" data-act="p-end">پایان آزمون</button>') + '</div></div>';
    html += '<div class="section-title">نقشه‌ی سؤال‌ها</div><div class="xgrid" id="pgrid">' + pGrid() + '</div>';
    html += '<div class="xlegend"><span><i class="lg a"></i>پاسخ داده</span><span><i class="lg f"></i>علامت</span><span><i class="lg"></i>بی‌پاسخ</span></div>';
    html += '<button class="btn bad mt" data-act="p-end">پایان آزمون و دیدن کارنامه</button>';
    render(html);
    stopPTimer();
    pTimer = setInterval(function () {
      var left = pLeft(), el = document.getElementById('ptimer');
      if (!PL.run) return stopPTimer();
      if (left <= 0) { stopPTimer(); toast('⏰ زمان تمام شد؛ کارنامه آماده است'); return pFinish(true); }
      if (el) { el.textContent = mmss(left); el.classList.toggle('warn', left <= 120); }
    }, 1000);
  }
  function pGrid() {
    var R = PL.run, O = pOrder();
    return O.map(function (qi, i) { return '<button class="xg' + (R.ans[qi] >= 0 ? ' a' : '') + (R.flag[qi] ? ' f' : '') + (i === R.i ? ' cur' : '') + '" data-act="p-jump" data-i="' + i + '">' + fa(i + 1) + '</button>'; }).join('');
  }
  function pPick(oi) {
    var R = PL.run; if (!R) return;
    var qi = pOrder()[R.i];
    R.ans[qi] = R.ans[qi] === oi ? -1 : oi;
    if (R.ans[qi] < 0) R.conf[qi] = 1;
    plSave();
    document.querySelectorAll('#popts .opt').forEach(function (b) { b.classList.toggle('chosen', +b.getAttribute('data-o') === R.ans[qi]); });
    var c = $('#pconf'); if (c) { c.disabled = R.ans[qi] < 0; c.classList.toggle('on', !R.conf[qi]); }
    var answered = R.ans.filter(function (a) { return a >= 0; }).length;
    $('#pgrid').innerHTML = pGrid(); $('#pcount').textContent = fa(answered) + ' پاسخ'; $('#pprog').style.width = (answered / R.ans.length * 100) + '%';
  }
  function pMove(i) { var R = PL.run; if (!R) return; pTick(); R.i = Math.max(0, Math.min(pOrder().length - 1, i)); plSave(); viewPRun(); }
  function pAskEnd() {
    var R = PL.run; if (!R) return;
    var blank = R.ans.filter(function (a) { return a < 0; }).length;
    sheet('<h3>آزمون تمام شود؟</h3><p class="muted">' + (blank ? fa(blank) + ' سؤال بی‌پاسخ مانده' : 'به همه‌ی سؤال‌ها پاسخ داده‌ای') + ' · ' + mmss(pLeft()) + ' وقت مانده</p>' +
      '<div class="actions"><button class="btn good" data-act="p-finish">بله، کارنامه را نشان بده</button><button class="btn secondary" data-act="close">برگرد به آزمون</button></div>');
  }
  function pFinish(auto) {
    stopPTimer();
    var R = PL.run; if (!R) return go('#/place');
    pTick();
    var used = Math.min(PLD.minutes * 60, Math.round((Date.now() - R.start) / 1000));
    PL.attempts.push({ at: Date.now(), ans: R.ans, conf: R.conf, time: R.time, used: used, auto: !!auto });
    if (PL.attempts.length > 12) PL.attempts.shift();
    PL.run = null; PL.seen = true; plSave(); closeSheet();
    var A = pAnalyze(PL.attempts[PL.attempts.length - 1]);
    // پیش از آنبوردینگ امتیاز نمی‌دهیم (وگرنه کاربر «قدیمی» حساب می‌شود و آنبوردینگ رد می‌شود)
    if (!(OB && OB.done)) PL.thenOnboard = true; else if (A.c) addXP(A.c * 2 + 15);
    plSave();
    go('#/pr/' + (PL.attempts.length - 1));
  }

  // ---- تحلیل ----
  function pAnalyze(at) {
    var Q = PLD.q, A = { c: 0, w: 0, b: 0, n: Q.length, wsum: 0, wmax: 0, sureRight: 0, guessRight: 0, sureWrong: 0, guessWrong: 0,
      g: {}, lv: {}, k: {}, units: {}, topics: {}, mis: [], fastWrong: 0, slow: 0, time: 0 };
    Q.forEach(function (q, i) {
      var ch = at.ans[i], ok = ch === q.a, bl = ch < 0, sure = !!at.conf[i], t = at.time[i] || 0;
      // امتیاز تسلط: درست و مطمئن ۱ ، درست با حدس ۰٫۵ ، غلط یا نزده ۰
      var sc = ok ? (sure ? 1 : 0.5) : 0;
      if (bl) A.b++; else if (ok) A.c++; else A.w++;
      A.wmax += q.lv; if (ok) A.wsum += q.lv;
      if (ok && sure) A.sureRight++; else if (ok) A.guessRight++; else if (!bl && sure) A.sureWrong++; else if (!bl) A.guessWrong++;
      A.time += t;
      if (!bl && !ok && t > 0 && t < 25) A.fastWrong++;
      if (t >= 120) A.slow++;
      function acc(map, key) { var x = map[key] || (map[key] = { n: 0, c: 0, s: 0, t: 0 }); x.n++; if (ok) x.c++; x.s += sc; x.t += t; }
      acc(A.g, q.g); acc(A.lv, q.lv); acc(A.k, q.k);
      var uk = q.g + ':' + q.u; acc(A.units, uk);
      var st = bl ? 'blank' : ok ? (sure ? 'master' : 'lucky') : (sure ? 'miscon' : 'unsure');
      A.topics[q.g + ':' + q.t] = { q: q, i: i, st: st, ch: ch, t: t };
      if (!bl && !ok && q.m && q.m[ch]) A.mis.push({ q: q, i: i, txt: q.m[ch], sure: sure });
    });
    A.pct = Math.round(A.c / A.n * 100);
    A.wpct = Math.round(A.wsum / A.wmax * 100);
    A.answered = A.c + A.w;
    return A;
  }
  function pLevel(p) {
    if (p >= 85) return { n: 'استاد', d: 'دستور و آرایه را عمیق می‌شناسی؛ فقط تست‌های ترکیبی و دام‌ها را صیقل بده.', m: 'celebrate', c: 'lv-a' };
    if (p >= 65) return { n: 'پیشرفته', d: 'پایه‌ات محکم است؛ با چند مبحث هدفمند به سطح استاد می‌رسی.', m: 'happy', c: 'lv-b' };
    if (p >= 40) return { n: 'متوسط', d: 'نیمی از راه را آمده‌ای؛ مبحث‌های قرمز را با درسک‌ها از پایه بخوان.', m: 'idle', c: 'lv-c' };
    return { n: 'تازه‌کار', d: 'اشکالی ندارد؛ از اول هر بخش، درسک‌به‌درسک جلو برو. هدهد کنارت است.', m: 'worried', c: 'lv-d' };
  }
  function unitInfo(g, u) {
    var mid = PLD.groups[g].mod, units = ADB.content[mid] ? ADB.content[mid].units : [];
    for (var i = 0; i < units.length; i++) if (units[i].id === u) return units[i];
    return null;
  }
  function uStatus(r) { return r >= 0.8 ? 'kam' : r >= 0.5 ? 'morur' : 'ziad'; }
  var UST = { kam: { n: 'کم بخوان', d: 'مسلطی', c: 'ok' }, morur: { n: 'مرور کن', d: 'نیمه‌مسلط', c: 'mid' }, ziad: { n: 'زیاد بخوان', d: 'اولویت', c: 'no' } };
  var TST = {
    miscon: { n: 'بدفهمی', d: 'با اطمینان غلط زدی؛ یعنی چیزی را اشتباه یاد گرفته‌ای', c: 'no', p: 1 },
    unsure: { n: 'ناآشنا', d: 'با حدس غلط زدی', c: 'no', p: 2 },
    blank: { n: 'بی‌پاسخ', d: 'جواب ندادی', c: 'no', p: 2 },
    lucky: { n: 'شانسی', d: 'درست ولی با حدس؛ هنوز مطمئن نیستی', c: 'mid', p: 3 },
    master: { n: 'مسلط', d: 'درست و با اطمینان', c: 'ok', p: 9 }
  };
  function tMinutes(t) { return Math.max(4, Math.round(t.cards.length * 1.2 + t.questions.length * 0.7)); }
  // برنامه‌ی مطالعه: اول بدفهمی‌ها، بعد ناآشنا/نزده (دشوارتر آخر)، بعد شانسی‌ها؛ سپس درس‌های آزموده‌نشده‌ی بخش‌های قرمز
  function pPlan(A) {
    var list = [];
    Object.keys(A.topics).forEach(function (k) {
      var x = A.topics[k], st = TST[x.st]; if (st.p > 3) return;
      var mid = PLD.groups[x.q.g].mod, t = getTopic(mid, x.q.t); if (!t) return;
      list.push({ t: t, mid: mid, st: x.st, pr: st.p * 10 + x.q.lv, why: st.n, min: tMinutes(t) });
    });
    list.sort(function (a, b) { return a.pr - b.pr; });
    var tested = {}; PLD.q.forEach(function (q) { tested[q.g + ':' + q.t] = 1; });
    var extra = [];
    Object.keys(A.units).forEach(function (uk) {
      var r = A.units[uk].s / A.units[uk].n; if (uStatus(r) !== 'ziad') return;
      var p = uk.split(':'), u = unitInfo(p[0], p[1]); if (!u) return;
      u.topics.forEach(function (t) { if (!tested[p[0] + ':' + t.id]) extra.push({ t: t, mid: PLD.groups[p[0]].mod, st: 'unit', why: 'هم‌بخشِ مبحث‌های ضعیف', min: tMinutes(t) }); });
    });
    return { main: list, extra: extra, min: list.reduce(function (s, x) { return s + x.min; }, 0) + extra.reduce(function (s, x) { return s + x.min; }, 0) };
  }
  function pctBar(r, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + Math.round(r * 100) + '%"></i></div>'; }
  function rCls(r) { return r >= 0.8 ? 'green' : r >= 0.5 ? 'amber' : 'redb'; }

  function viewPResult(k, filter) {
    if (!PL.attempts.length) return go('#/place');
    k = k == null || k === '' || isNaN(+k) ? PL.attempts.length - 1 : Math.max(0, Math.min(PL.attempts.length - 1, +k));
    var at = PL.attempts[k], A = pAnalyze(at), L = pLevel(A.wpct), Q = PLD.q;
    var prev = k > 0 ? pAnalyze(PL.attempts[k - 1]) : null;
    var fresh = PL.thenOnboard && k === PL.attempts.length - 1;
    var html = topbar('کارنامه‌ی تعیین سطح', jDate(at.at), fresh ? '' : '#/');
    // ۱. سربرگ
    html += '<div class="card result pres ' + L.c + '">' + HD.mascot(L.m, { size: 86, cls: 'pr-masc' }) +
      '<div class="pr-lvl"><small>سطح تو</small><b>' + L.n + '</b></div><p class="pr-d">' + L.d + '</p>' +
      '<div class="pr-rings">' + ring(A.wpct / 100, 112, 12, '', fa(A.wpct) + '٪<small>نمره‌ی سطح</small>') +
      '<div class="pr-side"><div><b>' + fa(A.c) + '</b><span>درست</span></div><div><b>' + fa(A.w) + '</b><span>غلط</span></div><div><b>' + fa(A.b) + '</b><span>نزده</span></div></div></div>' +
      '<p class="muted pr-foot">' + ic('clock') + 'زمان: ' + mmss(at.used) + ' از ' + fa(PLD.minutes) + ':۰۰' + (at.auto ? ' (وقت تمام شد)' : '') +
      ' · درصد ساده: ' + fa(A.pct) + '٪' + (prev ? ' · دفعه‌ی قبل: ' + fa(prev.wpct) + '٪ ' + (A.wpct > prev.wpct ? '▲' : A.wpct < prev.wpct ? '▼' : '') : '') + '</p>' +
      '<p class="pr-note">نمره‌ی سطح وزن‌دار است: سؤال آسان ۱، متوسط ۲ و دشوار ۳ امتیاز.</p></div>';
    if (fresh) html += '<button type="button" class="btn onb-next pr-go" data-act="p-continue">ادامه: تنظیم هدف و شروع <b>‹</b></button>';
    // ۲. دستور در برابر آرایه
    html += '<div class="section-title">' + ic('venn') + 'دستور در برابر آرایه</div><div class="duo pr-duo">';
    ['dastur', 'arayeh'].forEach(function (g) {
      var x = A.g[g], r = x ? x.s / x.n : 0, pv = prev && prev.g[g] ? prev.g[g].s / prev.g[g].n : null;
      html += '<div class="card pr-g pr-' + g + '"><div class="pg-ic">' + ic(g === 'dastur' ? 'tree' : 'flower') + '</div><b>' + PLD.groups[g].n + '</b>' +
        ring(r, 74, 9, rCls(r), fa(Math.round(r * 100)) + '٪') + '<span class="pg-s">' + fa(x ? x.c : 0) + ' از ' + fa(x ? x.n : 0) + ' درست</span>' +
        '<span class="pchip ' + UST[uStatus(r)].c + '">' + UST[uStatus(r)].n + '</span>' + (pv != null ? '<small class="pg-d">' + (r > pv ? '▲ ' : r < pv ? '▼ ' : '') + fa(Math.round(Math.abs(r - pv) * 100)) + '٪ نسبت به قبل</small>' : '') + '</div>';
    });
    html += '</div>';
    var gd = A.g.dastur ? A.g.dastur.s / A.g.dastur.n : 0, ga = A.g.arayeh ? A.g.arayeh.s / A.g.arayeh.n : 0;
    html += '<p class="pr-say">' + ic('bulb') + (Math.abs(gd - ga) < 0.12 ? 'دستور و آرایه‌ات هم‌ترازند؛ وقتت را بر اساس مبحث‌های قرمز پایین تقسیم کن.' :
      (gd > ga ? 'آرایه‌ها جای کار بیشتری دارند؛ از هر ۳ ساعت مطالعه، حدود ۲ ساعت را به آرایه بده.' : 'دستور زبان جای کار بیشتری دارد؛ از هر ۳ ساعت مطالعه، حدود ۲ ساعت را به دستور بده.')) + '</p>';
    // ۳. نقشه‌ی مبحث‌ها (بخش‌به‌بخش)
    html += '<div class="section-title">' + ic('mount') + 'نقشه‌ی مبحث‌ها: چه چیزی را چقدر بخوانی</div>';
    ['dastur', 'arayeh'].forEach(function (g) {
      html += '<div class="card pr-map"><h3 class="xh">' + ic(g === 'dastur' ? 'tree' : 'flower') + PLD.groups[g].n + '</h3>';
      var uks = Object.keys(A.units).filter(function (uk) { return uk.indexOf(g + ':') === 0; });
      uks.sort(function (a, b) { return a.localeCompare(b); });
      uks.forEach(function (uk) {
        var x = A.units[uk], r = x.s / x.n, us = UST[uStatus(r)], u = unitInfo(g, uk.split(':')[1]);
        html += '<details class="pu"' + (uStatus(r) === 'ziad' ? ' open' : '') + '><summary><span class="pu-t">' + esc(u ? u.title : uk) + '</span>' + pctBar(r, rCls(r)) + '<span class="pchip ' + us.c + '">' + us.n + '</span></summary><div class="pu-b">';
        Q.forEach(function (q) {
          if (q.g + ':' + q.u !== uk) return;
          var tx = A.topics[q.g + ':' + q.t], ts = TST[tx.st], t = getTopic(PLD.groups[g].mod, q.t);
          html += '<a class="pt ' + ts.c + '" href="' + (t ? '#/t/' + t.module + '/' + t.id : '#/m/' + PLD.groups[g].mod) + '"><span class="pt-ic">' + ic(ts.c === 'ok' ? 'check' : ts.c === 'mid' ? 'alert' : 'x') + '</span>' +
            '<span class="pt-tx"><b>' + esc(t ? t.title : q.t) + '</b><small>' + ts.n + ' · ' + LVN[q.lv] + ' · ' + fa(tx.t) + ' ثانیه</small></span><span class="chev">‹</span></a>';
        });
        html += '</div></details>';
      });
      html += '</div>';
    });
    html += '<div class="pr-legend"><span class="pchip no">زیاد بخوان</span>زیر ۵۰٪ <span class="pchip mid">مرور کن</span>۵۰ تا ۸۰٪ <span class="pchip ok">کم بخوان</span>بالای ۸۰٪</div>';
    // ۴. برنامه‌ی پیشنهادی
    var P = pPlan(A), goalMin = (OB && OB.minutes) || MV.goalToMinutes(S.goal) || 10;
    html += '<div class="section-title">' + ic('flag') + 'برنامه‌ی مطالعه‌ی پیشنهادی</div><div class="card pr-plan">';
    if (!P.main.length && !P.extra.length) {
      html += '<p>' + ic('crown') + 'هیچ مبحث ضعیفی پیدا نشد! برو سراغ <a href="#/m/azmoon">آزمون‌های آنلاین</a> و <a href="#/m/nahayi">شبیه‌ساز نهایی</a>.</p>';
    } else {
      html += '<p class="pp-sum">حدود <b>' + fa(P.min) + ' دقیقه</b> مطالعه‌ی هدفمند؛ با روزی ' + fa(goalMin) + ' دقیقه یعنی حدود <b>' + fa(Math.max(1, Math.ceil(P.min / goalMin))) + ' روز</b>. به همین ترتیب جلو برو:</p><ol class="pp-list">';
      P.main.forEach(function (x) {
        html += '<li><a href="' + topicHref(x.t) + '"><span class="pp-t"><b>' + esc(x.t.title) + '</b><small>' + (x.mid === 'grammar' ? 'دستور زبان' : 'آرایه‌ها') + ' · حدود ' + fa(x.min) + ' دقیقه</small></span><span class="pchip ' + TST[x.st].c + '">' + x.why + '</span></a></li>';
      });
      html += '</ol>';
      if (P.extra.length) {
        html += '<p class="pp-ex">بعد از آن، درس‌های دیگرِ بخش‌های قرمز (در آزمون نبودند ولی به همان مبحث‌ها تکیه دارند):</p><div class="pp-more">' +
          P.extra.map(function (x) { return '<a class="pchip" href="' + topicHref(x.t) + '">' + esc(x.t.title) + '</a>'; }).join('') + '</div>';
      }
      var first = P.main[0] || P.extra[0];
      html += '<a class="btn mt" href="' + topicHref(first.t) + '">شروع از «' + esc(first.t.title) + '» <b>‹</b></a>';
    }
    html += '</div>';
    // ۵. الگوی پاسخ‌دادن (اطمینان)
    html += '<div class="section-title">' + ic('brain') + 'الگوی پاسخ‌دادن تو</div><div class="card pr-conf"><div class="pc-grid">' +
      '<div class="pcx ok"><b>' + fa(A.sureRight) + '</b><span>درست و مطمئن</span><small>واقعاً بلدی</small></div>' +
      '<div class="pcx mid"><b>' + fa(A.guessRight) + '</b><span>درست با حدس</span><small>شانسی؛ مرور لازم</small></div>' +
      '<div class="pcx no"><b>' + fa(A.sureWrong) + '</b><span>غلط ولی مطمئن</span><small>بدفهمی؛ خطرناک‌ترین</small></div>' +
      '<div class="pcx no2"><b>' + fa(A.guessWrong + A.b) + '</b><span>غلط با حدس یا نزده</span><small>هنوز نخوانده‌ای</small></div></div>';
    var cs = [];
    if (A.sureWrong >= 3) cs.push('در ' + fa(A.sureWrong) + ' سؤال با اطمینان اشتباه کردی؛ یعنی چند تعریف را غلط یاد گرفته‌ای. «دام رایج» هر درس را حتماً بخوان.');
    if (A.guessRight >= 3) cs.push(fa(A.guessRight) + ' جواب درستت حدسی بود؛ نمره‌ی واقعی‌ات کمی پایین‌تر از درصدت است. این مبحث‌ها را مرور کن تا جواب‌ها قطعی شوند.');
    if (A.fastWrong >= 3) cs.push(fa(A.fastWrong) + ' سؤال را زیر ۲۵ ثانیه و غلط زدی؛ کمی عجله داری. صورت سؤال، به‌خصوص «نیست / ندارد» را دو بار بخوان.');
    if (A.slow >= 3) cs.push('روی ' + fa(A.slow) + ' سؤال بیش از دو دقیقه ماندی؛ در امتحان اصلی سؤالِ گیرکرده را علامت بزن و برو جلو.');
    if (A.b >= 5) cs.push(fa(A.b) + ' سؤال را نزدی؛ کارنامه آن مبحث‌ها را «نخوانده» حساب کرده و در برنامه گذاشته.');
    if (!cs.length) cs.push(A.sureRight >= 20 ? 'پاسخ‌هایت دقیق و سنجیده است؛ اطمینانت با دانسته‌هایت جور است.' : 'الگوی پاسخ‌دادنت متعادل است؛ روی مبحث‌های قرمز تمرکز کن.');
    html += '<ul class="pr-tips">' + cs.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
    // ۶. دشواری و نوع مهارت
    html += '<div class="section-title">' + ic('layers') + 'دشواری و نوع مهارت</div><div class="card pr-lv">';
    [1, 2, 3].forEach(function (lv) {
      var x = A.lv[lv]; if (!x) return; var r = x.c / x.n;
      html += '<div class="xrow"><span class="xl">' + lvDots(lv) + '</span>' + pctBar(r, rCls(r)) + '<span class="xv">' + fa(x.c) + ' از ' + fa(x.n) + '<small>' + fa(Math.round(x.t / x.n)) + ' ثانیه برای هر سؤال</small></span></div>';
    });
    var e = A.lv[1] ? A.lv[1].c / A.lv[1].n : 0, hd = A.lv[3] ? A.lv[3].c / A.lv[3].n : 0, md = A.lv[2] ? A.lv[2].c / A.lv[2].n : 0;
    html += '<p class="pr-say sm">' + ic('bulb') + (e < 0.7 ? 'چند سؤال آسان را از دست دادی؛ پیش از تست‌های سخت، کارت‌های «توضیح» هر درس را از اول بخوان.' :
      hd >= md && hd >= 0.6 ? 'سؤال‌های دشوار را هم خوب زدی؛ وقت تست‌های ترکیبی و شبیه‌ساز نهایی است.' :
      hd < 0.4 ? 'پایه‌ات خوب است ولی سؤال‌های دشوار هنوز سخت‌اند؛ روی «نکته‌ی تستی» و «دام رایج» درس‌ها تمرکز کن.' : 'از آسان تا دشوار پیشرفتت طبیعی است؛ برنامه‌ی بالا را دنبال کن.') + '</p>';
    html += '<div class="pr-skills">';
    Object.keys(PLD.skills).forEach(function (sk) {
      var x = A.k[sk]; if (!x) return; var r = x.c / x.n;
      html += '<div class="psk"><span class="psk-t"><b>' + PLD.skills[sk].n + '</b><small>' + PLD.skills[sk].d + '</small></span>' + pctBar(r, rCls(r)) + '<span class="xv">' + fa(Math.round(r * 100)) + '٪</span></div>';
    });
    html += '</div>';
    var kd = A.k.def ? A.k.def.c / A.k.def.n : 0, kt = A.k.trap ? A.k.trap.c / A.k.trap.n : 0, kc = A.k.count ? A.k.count.c / A.k.count.n : 0;
    html += '<p class="pr-say sm">' + ic('target') + (kd - kt >= 0.25 ? 'تعریف‌ها را بلدی ولی در تمایزهای ظریف می‌لغزی؛ گزینه‌های «نزدیک به هم» را در تمرین‌ها با دقت مقایسه کن.' :
      kc < 0.5 ? 'در شمارش (جمله، ترکیب، حذف) دقیق‌تر باش؛ همیشه اول فعل‌ها را علامت بزن، بعد بشمار.' :
      kd < 0.6 ? 'هنوز بعضی تعریف‌ها جا نیفتاده‌اند؛ اول کارت‌های آموزشی، بعد تمرین.' : 'مهارت‌هایت متعادل است.') + '</p></div>';
    // ۷. برداشت‌های نادرست
    if (A.mis.length) {
      html += '<div class="section-title">' + ic('alert') + 'برداشت‌های نادرستی که پیدا شد</div><div class="card pr-mis"><ul>';
      var seen = {}, cnt = 0;
      A.mis.sort(function (a, b) { return (b.sure ? 1 : 0) - (a.sure ? 1 : 0); }).forEach(function (x) {
        var key = x.txt; if (seen[key] || cnt >= 8) return; seen[key] = 1; cnt++;
        var t = getTopic(PLD.groups[x.q.g].mod, x.q.t);
        html += '<li class="' + (x.sure ? 'sure' : '') + '"><span>' + esc(x.txt) + (x.sure ? ' <em>با اطمینان</em>' : '') + '</span>' + (t ? '<a href="' + topicHref(t) + '">' + esc(t.title) + ' ‹</a>' : '') + '</li>';
      });
      html += '</ul></div>';
    }
    // ۸. نقاط قوت
    var strong = Object.keys(A.units).filter(function (uk) { return A.units[uk].s / A.units[uk].n >= 0.8; });
    if (strong.length) {
      html += '<div class="section-title">' + ic('crown') + 'نقاط قوت</div><div class="card pr-str"><div class="pp-more">' +
        strong.map(function (uk) { var p = uk.split(':'), u = unitInfo(p[0], p[1]); return '<span class="pchip ok">' + esc(u ? u.title : uk) + '</span>'; }).join('') +
        '</div><p class="muted">این بخش‌ها را فقط با مرور هوشمند و آزمون‌ها تازه نگه دار؛ وقت اصلی‌ات را جای دیگر بگذار.</p></div>';
    }
    html += '<div class="actions two"><button class="btn teal" data-act="p-again">آزمون دوباره</button><a class="btn secondary" href="#/m/grammar">بخش دستور</a></div>';
    // ۹. پاسخ‌نامه
    filter = filter || 'all';
    var fl = { all: 'همه', wrong: 'غلط و نزده', guess: 'حدسی‌ها' };
    html += '<div class="section-title">' + ic('exam') + 'پاسخ‌نامه‌ی تشریحی</div><div class="seg xseg">' + Object.keys(fl).map(function (f) { return '<button data-act="p-filter" data-f="' + f + '" data-k="' + k + '" class="' + (filter === f ? 'on' : '') + '">' + fl[f] + '</button>'; }).join('') + '</div>';
    var shown = 0;
    pOrder().forEach(function (qi, n) {
      var q = Q[qi], ch = at.ans[qi], st = ch < 0 ? 'blank' : ch === q.a ? 'ok' : 'wrong', gs = ch >= 0 && !at.conf[qi];
      if (filter === 'wrong' && st === 'ok') return;
      if (filter === 'guess' && !gs) return;
      shown++;
      html += '<div class="card xans ' + st + '"><div class="xa-head"><span class="xa-n">' + fa(n + 1) + '</span><span class="tag">' + PLD.groups[q.g].n + '</span>' + lvDots(q.lv) +
        '<span class="xa-st">' + (st === 'ok' ? 'درست' : st === 'wrong' ? 'غلط' : 'نزده') + (gs ? ' · حدسی' : '') + '</span></div>' + stemHTML(q.q) + '<div class="opts locked">' +
        q.o.map(function (o, oi) { return '<div class="opt' + (oi === q.a ? ' correct' : oi === ch ? ' wrong' : '') + '"><span class="on">' + LETTERS[oi] + '</span><span class="ot">' + inline(o) + '</span></div>'; }).join('') +
        '</div><div class="solve"><h4>پاسخ تشریحی</h4><p>' + inline(q.s) + '</p>' + (st === 'wrong' && q.m && q.m[ch] ? '<p class="pr-why">' + ic('alert') + esc(q.m[ch]) + '</p>' : '') + '</div>' + noteBox(q.id, { q: qShort(q.q), src: PLD.title, h: '#/pr/' + k }) + '</div>';
    });
    if (!shown) html += '<div class="card empty"><h3>' + (filter === 'guess' ? 'هیچ جواب حدسی نداشتی!' : 'همه را درست زدی!') + '</h3></div>';
    if (PL.attempts.length > 1) {
      html += '<div class="section-title">' + ic('review') + 'سابقه‌ی آزمون تعیین سطح</div><div class="card">' + PL.attempts.map(function (a, j) {
        var x = pAnalyze(a);
        return '<a class="xhist' + (j === k ? ' cur' : '') + '" href="#/pr/' + j + '"><span>' + fa(j + 1) + '. ' + jDate(a.at) + '</span><span>' + fa(x.c) + ' درست · ' + fa(x.wpct) + '٪ · ' + pLevel(x.wpct).n + '</span></a>';
      }).reverse().join('') + '</div>';
    }
    render(html);
    if (k === PL.attempts.length - 1 && A.wpct >= 85 && Date.now() - at.at < 5000) confetti();
  }
  function jDate(ms) {
    try { return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms)); }
    catch (e) { var d = new Date(ms); return fa(d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate()); }
  }
  // کارت صفحه‌ی خانه: برای کسی که آزمون نداده (یا رد کرده)، و پس از آزمون پیوند کارنامه
  function placeCardHTML() {
    if (!PLD) return '';
    if (PL.run) return '<a class="card review-cta pl-card" href="#/prun"><div class="ic">' + ic('target') + '</div><div class="tx"><b>آزمون تعیین سطحِ نیمه‌تمام</b><span>' + mmss(pLeft()) + ' مانده</span></div><span class="chev">‹</span></a>';
    if (PL.attempts.length) return '';
    if (PL.hideCard) return '';
    return '<div class="card review-cta pl-card"><a class="pl-in" href="#/place"><div class="ic">' + ic('target') + '</div><div class="tx"><b>آزمون تعیین سطح</b><span>۳۰ دقیقه، دستور و آرایه؛ بعد کارنامه و برنامه‌ی مخصوص خودت</span></div><span class="chev">‹</span></a>' +
      '<button type="button" class="pl-x" data-act="p-hide" aria-label="بستن">' + ic('x') + '</button></div>';
  }
  function actPlace(act, el) {
    switch (act) {
      case 'p-start': pStart(); return true;
      case 'p-resume': go('#/prun'); return true;
      case 'p-skip': PL.seen = true; PL.skipped = true; plSave(); toast('هر وقت خواستی، از صفحه‌ی خانه یا تنظیمات'); go('#/'); return true;
      case 'p-pick': pPick(+el.dataset.o); return true;
      case 'p-conf': {
        var R = PL.run; if (!R) return true; var qi = pOrder()[R.i]; if (R.ans[qi] < 0) return true;
        R.conf[qi] = R.conf[qi] ? 0 : 1; plSave(); el.classList.toggle('on', !R.conf[qi]); return true;
      }
      case 'p-flag': { var R2 = PL.run; if (!R2) return true; var q2 = pOrder()[R2.i]; R2.flag[q2] = R2.flag[q2] ? 0 : 1; plSave(); pTick(); viewPRun(); return true; }
      case 'p-move': pMove(PL.run.i + (+el.dataset.d)); return true;
      case 'p-jump': pMove(+el.dataset.i); return true;
      case 'p-end': pAskEnd(); return true;
      case 'p-finish': pFinish(false); return true;
      case 'p-leave': pTick(); plSave(); stopPTimer(); toast('آزمون نگه داشته شد؛ زمان همچنان می‌گذرد'); go('#/'); return true;
      case 'p-filter': viewPResult(el.dataset.k, el.dataset.f); return true;
      case 'p-again': closeSheet(); go('#/place'); return true;
      case 'p-continue': PL.thenOnboard = false; plSave(); go('#/'); return true;
      case 'p-hide': PL.hideCard = true; plSave(); toast('از تنظیمات ← «آزمون تعیین سطح» هم در دسترس است'); route(); return true;
      case 'p-open': closeSheet(); go(PL.attempts.length ? '#/pr/' + (PL.attempts.length - 1) : '#/place'); return true;
    }
    return false;
  }


  /* ---------- ۳.۰: تست‌های چالشی کنکوری ----------
   * محتوا: ADB.chalesh (js/content/chalesh.js) = { minutes, count, pass, gate:[{id,n,c,q,o,x}], q:[{id,n,c,q,o,a,s}] }
   * باز شدن: قبولی در آزمون ورودی (۳۰ سؤال تصادفی از بانک gate، ۳۰ دقیقه، حداقل ۸۰٪) یا رسیدن به وادی هفتم (فقر و فنا).
   * پس از آزمون ورودی فقط درصد و تحلیل مبحثی نشان داده می‌شود؛ پاسخ‌نامه و کلید هرگز.
   * کلید: adabiat12.chal.v1 = { open, how:'gate'|'valley', at, run:{start, ids, ord, ans, i, flag}, tries:[{at, c, n, pct, used, auto, top:{c:[درست، کل]}}], done:{<id>:{p, ok, at, n}} }
   * مسیرها: #/chal (معرفی یا فهرست)، #/crun (آزمون ورودی)، #/cres (نتیجه‌ی آخرین آزمون)، #/cq/<i> (سؤال i بخش چالشی) */
  var CH_KEY = 'adabiat12.chal.v1', CHD = ADB.chalesh;
  var CH = lsGet(CH_KEY) || {};
  if (!CH.tries) CH.tries = []; if (!CH.done) CH.done = {};
  function chSave() { lsSet(CH_KEY, CH); }
  var chTimer = null;
  function stopCTimer() { if (chTimer) { clearInterval(chTimer); chTimer = null; } }
  var CHC = {
    vazhe: { n: 'معنی واژه', tip: 'معنی واژه‌های مهم کتاب (واژه‌نامه‌ی آخر کتاب) را دقیق و با تفاوت‌های ظریفشان مرور کن؛ در تست‌های سخت، معنی نزدیک ولی نادرست دام اصلی است.' },
    imla: { n: 'املا و هم‌آوا', tip: 'واژه‌های هم‌آوا (خوار/خار، صبا/سبا، قالب/غالب) را با معنی‌شان در جمله بسنج؛ املای درست به معنای جمله وابسته است، نه به شکل آشنای واژه.' },
    dastur: { n: 'دستور زبان', tip: 'نقش‌ها را با جابه‌جا کردن و حذف اجزای جمله بیازما؛ فعل اسنادی/غیراسنادی، وابسته‌ی وابسته و نوع «را» و «که» پرتکرارترین دام‌های کنکورند.' },
    araye: { n: 'آرایه‌های ادبی', tip: 'برای هر آرایه نشانه‌ی قطعی داشته باش (ایهام = دو معنی هم‌زمان، حسن تعلیل = علت ادبی غیرواقعی، جناس تام/ناقص) و همه‌ی آرایه‌های یک بیت را تا آخر بررسی کن، نه فقط اولین را.' },
    tarikh: { n: 'تاریخ ادبیات', tip: 'نام اثر، نویسنده و قالب (نظم/نثر، مثنوی/غزل) را با هم حفظ کن؛ دام رایج جابه‌جایی آثار هم‌دوره و هم‌موضوع است.' },
    mafhoum: { n: 'مفهوم و قرابت معنایی', tip: 'اول پیام اصلی هر بیت را در یک جمله‌ی ساده‌ی امروزی بنویس، بعد مقایسه کن؛ واژه‌های مشترک گول‌زننده‌اند و ملاک، پیام است نه واژه.' },
    mani: { n: 'معنی و درک متن', tip: 'جمله را به ترتیب دستوری (نهاد، مفعول، فعل) بازچینی کن و معنی تک‌تک واژه‌های کهن را در نظر بگیر؛ گزینه‌های غلط معمولاً فقط در یک واژه خطا دارند.' }
  };
  function chGateA(it) { return (((it.x - 3 * it.n - 1) % 4) + 4) % 4; }
  function chOpen() {
    if (CH.open) return true;
    if (MV.levelOf(S.xp).i >= 6) { CH.open = true; CH.how = 'valley'; CH.at = Date.now(); chSave(); return true; }
    return false;
  }
  function cLeft() { return CH.run ? Math.max(0, Math.ceil((CH.run.start + CHD.minutes * 60000 - Date.now()) / 1000)) : 0; }
  function chOpt(o) { return inline(o).replace(/ \/\/ /g, '<br>'); }
  function chArt() {
    return '<svg class="scene" viewBox="0 0 320 190" aria-hidden="true">' +
      '<circle cx="160" cy="100" r="86" style="fill:var(--primary-soft)"/>' +
      '<path d="M70 166 L132 70 L160 108 L196 52 L262 166 Z" style="fill:var(--primary)" opacity=".9"/>' +
      '<path d="M196 52 L212 76 L204 72 L196 84 L188 72 L180 78 Z" style="fill:var(--surface)" opacity=".9"/>' +
      '<path d="M196 52 V24" style="stroke:var(--ink)" stroke-width="3" stroke-linecap="round"/><path d="M196 24 L222 31 L196 39 Z" style="fill:var(--red)"/>' +
      '<path d="M54 166h212" style="stroke:var(--ink3)" stroke-width="3" stroke-linecap="round"/>' +
      '<g style="fill:var(--saffron)"><path d="M58 60l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M272 92l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M110 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></svg>';
  }
  // تخته‌ی کلاس: «# سرتیتر»، «- فهرست»، «~بیت»، بقیه بند
  function boardHTML(s, remap) {
    var out = '', ul = '', run = '';
    function flush() { if (ul) { out += '<ul>' + ul + '</ul>'; ul = ''; } if (run) { out += '<div class="dgroup">' + run + '</div>'; run = ''; } }
    String(s).split('\n').forEach(function (line) {
      var t = line.trim(); if (!t) return;
      if (remap) t = remap(t);
      var B = /^~/.test(t) ? parseBayt(t) : null;
      if (B && !B.prose) { if (ul) { out += '<ul>' + ul + '</ul>'; ul = ''; } run += baytHTML(B); return; }
      if (/^- /.test(t)) { if (run) { out += '<div class="dgroup">' + run + '</div>'; run = ''; } ul += '<li>' + inline(t.slice(2)) + '</li>'; return; }
      flush();
      if (/^# /.test(t)) out += '<h4 class="bd-h">' + inline(t.slice(2)) + '</h4>';
      else out += B ? baytHTML(B) : '<p>' + inline(t) + '</p>';
    });
    flush();
    return '<div class="board">' + out + '</div>';
  }

  function viewChal() {
    if (!CHD) return go('#/');
    if (!chOpen()) return viewChalIntro();
    var n = CHD.q.length, done = 0, ok = 0;
    CHD.q.forEach(function (q) { var d = CH.done[q.id]; if (d) { done++; if (d.ok) ok++; } });
    var html = topbar(CHD.title, fa(n) + ' تست سخت با تحلیل کلاس‌گونه', '#/');
    html += '<div class="card ch-head"><div class="ch-badge">' + ic('crown') + '</div><div class="tx"><b>' + (CH.how === 'valley' ? 'با رسیدن به وادی فقر و فنا باز شد' : 'با قبولی در آزمون ورودی باز شد') + '</b>' +
      '<span>' + fa(done) + ' از ' + fa(n) + ' حل شده · ' + fa(ok) + ' درست در اولین تلاش</span></div></div>';
    html += '<div class="bar ch-bar"><i style="width:' + (n ? done / n * 100 : 0) + '%"></i></div>' + chRankHTML();
    var next = -1; CHD.q.some(function (q, i) { if (!CH.done[q.id]) { next = i; return true; } return false; });
    if (next >= 0) html += '<a class="btn mt" href="#/cq/' + next + '">' + (done ? 'ادامه از تست ' + fa(next + 1) : 'شروع از تست ۱') + ' <b>‹</b></a>';
    html += '<p class="muted ch-note">هر تست یک کلاس درس است: اول خودت جواب بده، بعد تخته‌ی تحلیل باز می‌شود. سؤال‌های تازه کم‌کم اضافه می‌شوند.</p>';
    html += '<div class="section-title">همه‌ی تست‌ها</div><div class="xgrid ch-grid">' + CHD.q.map(function (q, i) {
      var d = CH.done[q.id];
      return '<a class="xg' + (d ? (d.ok ? ' ok' : ' no') : '') + '" href="#/cq/' + i + '" aria-label="تست ' + fa(i + 1) + '">' + fa(i + 1) + '</a>';
    }).join('') + '</div>';
    html += '<div class="xlegend"><span><i class="lg ok"></i>درست</span><span><i class="lg no"></i>نادرست</span><span><i class="lg"></i>حل‌نشده</span></div>';
    if (CH.tries.length) html += '<a class="btn secondary mt" href="#/cres">' + ic('exam') + 'سابقه‌ی آزمون ورودی</a>';
    render(html);
  }
  function viewChalIntro() {
    var last = CH.tries[CH.tries.length - 1], best = 0;
    CH.tries.forEach(function (t) { if (t.pct > best) best = t.pct; });
    var L = MV.levelOf(S.xp);
    var html = topbar(CHD.title, 'قفل · فقط برای آماده‌ترها', '#/') + '<div class="place-intro ch-intro">';
    html += '<div class="tour-scene">' + chArt() + '</div>';
    html += '<h2 class="onb-h pl-h">' + ic('lock') + ' ' + esc(CHD.title) + '</h2>' +
      '<p class="tour-b">تست‌های جامع، بسیار سخت و چالشی ادبیات فارسی دوازدهم، هر کدام با تحلیلی مثل یک کلاس درس پای تخته. هر کسی از پسش برنمی‌آید؛ برای باز شدن، باید خودت را ثابت کنی.</p>';
    html += '<div class="pl-chips"><span>' + ic('pen') + fa(CHD.count) + ' سؤال</span><span>' + ic('timer') + fa(CHD.minutes) + ' دقیقه</span><span>' + ic('target') + 'قبولی ' + fa(CHD.pass) + '٪</span></div>';
    html += '<ul class="tour-pts">' +
      '<li><span class="tp-ic">' + ic('exam') + '</span><span>آزمون ورودی: ' + fa(CHD.count) + ' تست سخت که هر بار از بانک سؤال به‌طور تصادفی چیده می‌شود</span></li>' +
      '<li><span class="tp-ic">' + ic('target') + '</span><span>با دست‌کم ' + fa(CHD.pass) + '٪ (' + fa(Math.ceil(CHD.count * CHD.pass / 100)) + ' پاسخ درست) این بخش برای همیشه باز می‌شود</span></li>' +
      '<li><span class="tp-ic">' + ic('alert') + '</span><span>پس از آزمون فقط درصد و تحلیل مبحث‌ها را می‌بینی؛ پاسخ‌نامه نشان داده نمی‌شود</span></li>' +
      '<li><span class="tp-ic">' + ic('review') + '</span><span>هر چند بار که بخواهی می‌توانی دوباره شرکت کنی</span></li>' +
      '<li><span class="tp-ic">' + ic('crown') + '</span><span>راه دیگر: رسیدن به وادی هفتم، «فقر و فنا» (الان در وادی ' + esc(L.n) + ')</span></li></ul>';
    if (CH.run) html += '<button type="button" class="btn onb-next" data-act="c-resume">ادامه‌ی آزمون · ' + mmss(cLeft()) + ' مانده <b>‹</b></button>';
    else html += '<button type="button" class="btn onb-next" data-act="c-start">' + (CH.tries.length ? 'شرکت دوباره' : 'شروع آزمون ورودی') + ' <b>‹</b></button>';
    if (last) html += '<a class="btn secondary mt" href="#/cres">' + ic('exam') + 'آخرین نتیجه: ' + fa(last.pct) + '٪' + (CH.tries.length > 1 ? ' · بهترین ' + fa(best) + '٪' : '') + '</a>';
    html += '</div>';
    render(html);
  }
  function cStart() {
    var ids = shuffle(CHD.gate.map(function (q, i) { return i; })).slice(0, Math.min(CHD.count, CHD.gate.length));
    CH.run = { start: Date.now(), ids: ids, ord: ids.map(function () { return shuffle([0, 1, 2, 3]); }), ans: fill(ids.length, -1), flag: fill(ids.length, 0), i: 0 };
    chSave(); go('#/crun');
  }
  function viewCRun() {
    var R = CH.run; if (!R) return go('#/chal');
    if (cLeft() <= 0) return cFinish(true);
    var tot = R.ids.length, q = CHD.gate[R.ids[R.i]], ord = R.ord[R.i];
    var answered = R.ans.filter(function (a) { return a >= 0; }).length;
    var html = '<header class="topbar xbar"><button class="icon-btn" data-act="c-leave" aria-label="بیرون">' + ICON.back + '</button>' +
      '<h1>آزمون ورودی<small>' + esc(CHD.title) + '</small></h1><span class="xtimer" id="ctimer">' + mmss(cLeft()) + '</span></header>';
    html += '<div class="qhead"><span class="n">سؤال ' + fa(R.i + 1) + ' از ' + fa(tot) + '</span><div class="bar"><i id="cprog" style="width:' + (answered / tot * 100) + '%"></i></div><span class="n" id="ccount">' + fa(answered) + ' پاسخ</span></div>';
    html += '<div class="qcard"><div class="xq-top"><span class="qtype">' + ic('target') + (CHC[q.c] ? CHC[q.c].n : '') + '</span>' +
      '<button class="xflag' + (R.flag[R.i] ? ' on' : '') + '" data-act="c-flag">' + ic('flag') + (R.flag[R.i] ? 'علامت خورده' : 'علامت') + '</button></div>' +
      stemHTML(q.q) + '<div class="opts" id="copts">' +
      ord.map(function (oi, pos) { return '<button class="opt' + (R.ans[R.i] === oi ? ' chosen' : '') + '" data-act="c-pick" data-o="' + oi + '"><span class="on">' + LETTERS[pos] + '</span><span class="ot">' + chOpt(q.o[oi]) + '</span></button>'; }).join('') + '</div>' +
      '<div class="xnav"><button class="btn secondary" data-act="c-move" data-d="-1"' + (R.i === 0 ? ' disabled' : '') + '>› قبلی</button>' +
      (R.i + 1 < tot ? '<button class="btn" data-act="c-move" data-d="1">بعدی ‹</button>' : '<button class="btn good" data-act="c-end">پایان آزمون</button>') + '</div></div>';
    html += '<div class="section-title">نقشه‌ی سؤال‌ها</div><div class="xgrid" id="cgrid">' + cGrid() + '</div>';
    html += '<div class="xlegend"><span><i class="lg a"></i>پاسخ داده</span><span><i class="lg f"></i>علامت</span><span><i class="lg"></i>بی‌پاسخ</span></div>';
    html += '<button class="btn bad mt" data-act="c-end">پایان آزمون و دیدن نتیجه</button>';
    render(html);
    stopCTimer();
    chTimer = setInterval(function () {
      var left = cLeft(), el = document.getElementById('ctimer');
      if (!CH.run) return stopCTimer();
      if (left <= 0) { stopCTimer(); toast('⏰ زمان تمام شد'); return cFinish(true); }
      if (el) { el.textContent = mmss(left); el.classList.toggle('warn', left <= 120); }
    }, 1000);
  }
  function cGrid() {
    var R = CH.run;
    return R.ids.map(function (x, i) { return '<button class="xg' + (R.ans[i] >= 0 ? ' a' : '') + (R.flag[i] ? ' f' : '') + (i === R.i ? ' cur' : '') + '" data-act="c-jump" data-i="' + i + '">' + fa(i + 1) + '</button>'; }).join('');
  }
  function cPick(oi) {
    var R = CH.run; if (!R) return;
    R.ans[R.i] = R.ans[R.i] === oi ? -1 : oi; chSave();
    document.querySelectorAll('#copts .opt').forEach(function (b) { b.classList.toggle('chosen', +b.getAttribute('data-o') === R.ans[R.i]); });
    var answered = R.ans.filter(function (a) { return a >= 0; }).length;
    $('#cgrid').innerHTML = cGrid(); $('#ccount').textContent = fa(answered) + ' پاسخ'; $('#cprog').style.width = (answered / R.ans.length * 100) + '%';
  }
  function cMove(i) { var R = CH.run; if (!R) return; R.i = Math.max(0, Math.min(R.ids.length - 1, i)); chSave(); viewCRun(); }
  function cAskEnd() {
    var R = CH.run; if (!R) return;
    var blank = R.ans.filter(function (a) { return a < 0; }).length;
    sheet('<h3>آزمون تمام شود؟</h3><p class="muted">' + (blank ? fa(blank) + ' سؤال بی‌پاسخ مانده' : 'به همه‌ی سؤال‌ها پاسخ داده‌ای') + ' · ' + mmss(cLeft()) + ' وقت مانده</p>' +
      '<div class="actions"><button class="btn good" data-act="c-finish">بله، نتیجه را نشان بده</button><button class="btn secondary" data-act="close">برگرد به آزمون</button></div>');
  }
  function cFinish(auto) {
    stopCTimer();
    var R = CH.run; if (!R) return go('#/chal');
    var c = 0, blank = 0, top = {};
    R.ids.forEach(function (gi, i) {
      var q = CHD.gate[gi], ok = R.ans[i] === chGateA(q);
      if (!top[q.c]) top[q.c] = [0, 0];
      top[q.c][1]++; if (ok) { top[q.c][0]++; c++; }
      if (R.ans[i] < 0) blank++;
    });
    var n = R.ids.length, pct = Math.round(c / n * 100);
    var used = Math.min(CHD.minutes * 60, Math.round((Date.now() - R.start) / 1000));
    CH.tries.push({ at: Date.now(), c: c, n: n, pct: pct, blank: blank, used: used, auto: !!auto, top: top });
    if (CH.tries.length > 30) CH.tries.shift();
    CH.run = null;
    var passed = pct >= CHD.pass;
    if (passed && !CH.open) { CH.open = true; CH.how = 'gate'; CH.at = Date.now(); CH.fresh = true; }
    chSave(); closeSheet();
    if (c) addXP(c * 2 + (passed ? 40 : 0));
    go('#/cres');
  }
  function viewCRes() {
    var t = CH.tries[CH.tries.length - 1]; if (!t) return go('#/chal');
    var passed = t.pct >= CHD.pass, need = Math.ceil(t.n * CHD.pass / 100);
    var html = topbar('نتیجه‌ی آزمون ورودی', jDate(t.at), '#/chal');
    html += '<div class="card ch-res ' + (passed ? 'pass' : 'fail') + '"><div class="ch-pct">' + fa(t.pct) + '٪</div>' +
      '<b>' + (passed ? 'قبول شدی! بخش «' + esc(CHD.title) + '» برایت باز شد.' : 'این بار نه؛ برای قبولی ' + fa(CHD.pass) + '٪ لازم است.') + '</b>' +
      '<span>' + fa(t.c) + ' درست از ' + fa(t.n) + (passed ? '' : '؛ ' + fa(need - t.c) + ' پاسخ درست دیگر کم داشتی') + '</span></div>';
    if (passed) html += '<a class="btn good mt" href="#/chal">ورود به تست‌های چالشی <b>‹</b></a>';
    // چرا قبول نشدی: تحلیل مبحثی (بدون کلید و بدون نشان دادن سؤال‌ها)
    var rows = Object.keys(t.top).map(function (k) { var v = t.top[k]; return { k: k, ok: v[0], n: v[1], p: Math.round(v[0] / v[1] * 100) }; })
      .sort(function (a, b) { return a.p - b.p; });
    html += '<div class="section-title">' + (passed ? 'کارنامه‌ی مبحثی' : 'چرا قبول نشدی؟') + '</div><div class="card ch-tops">' + rows.map(function (r) {
      return '<div class="ch-top"><span class="ch-tn">' + esc(CHC[r.k] ? CHC[r.k].n : r.k) + '</span><div class="bar"><i class="' + (r.p >= 80 ? 'g' : r.p >= 50 ? 'm' : 'b') + '" style="width:' + r.p + '%"></i></div><span class="ch-tv">' + fa(r.ok) + '/' + fa(r.n) + '</span></div>';
    }).join('') + '</div>';
    if (!passed) {
      var why = [];
      var weak = rows.filter(function (r) { return r.p < 70; });
      if (t.blank >= 4) why.push('<b>' + fa(t.blank) + ' سؤال را بی‌پاسخ گذاشتی.</b> در این آزمون نمره‌ی منفی نیست؛ وقتی بین دو گزینه مانده‌ای، حذف گزینه و انتخاب آگاهانه به نفع توست.');
      if (t.auto || t.used >= CHD.minutes * 60 - 30) why.push('<b>وقت کم آوردی.</b> هر تست به‌طور میانگین یک دقیقه وقت دارد؛ تست‌های مفهومی طولانی را علامت بزن و آخر سر برگرد.');
      else if (t.used < CHD.minutes * 60 * 0.4 && t.pct < 60) why.push('<b>خیلی سریع تمام کردی</b> (' + fa(Math.round(t.used / 60)) + ' دقیقه). این تست‌ها دام دارند؛ همه‌ی گزینه‌ها را تا آخر بخوان، حتی وقتی اولی درست به نظر می‌رسد.');
      weak.forEach(function (r) { if (CHC[r.k]) why.push('<b>' + esc(CHC[r.k].n) + ' (' + fa(r.p) + '٪):</b> ' + esc(CHC[r.k].tip)); });
      if (!weak.length) why.push('ضعف بزرگی در یک مبحث نداری؛ فاصله‌ات کم است. با دقت بیشتر روی جزئیات (واژه‌ی کلیدی صورت سؤال، «به‌جز»، «نادرست») قبول می‌شوی.');
      html += '<div class="card ch-why"><ul>' + why.map(function (w) { return '<li>' + w + '</li>'; }).join('') + '</ul>' +
        '<p class="muted">پاسخ‌نامه عمداً نشان داده نمی‌شود تا آزمون بعدی واقعاً سنجش باشد. سؤال‌ها هر بار تصادفی چیده می‌شوند.</p></div>';
      html += '<button type="button" class="btn mt" data-act="c-start">شرکت دوباره <b>‹</b></button>';
    }
    if (CH.tries.length > 1) {
      html += '<div class="section-title">' + ic('review') + 'سابقه</div><div class="card">' + CH.tries.map(function (a, j) {
        return '<div class="xhist"><span>' + fa(j + 1) + '. ' + jDate(a.at) + '</span><span>' + fa(a.c) + ' درست · ' + fa(a.pct) + '٪' + (a.pct >= CHD.pass ? ' ✓' : '') + '</span></div>';
      }).reverse().join('') + '</div>';
    }
    render(html);
    if (passed && CH.fresh) { CH.fresh = false; chSave(); confetti(); }
  }
  function viewCQ(i) {
    if (!chOpen()) return go('#/chal');
    i = Math.max(0, Math.min(CHD.q.length - 1, +i || 0));
    var q = CHD.q[i], d = CH.done[q.id];
    var html = topbar('تست ' + fa(i + 1) + ' از ' + fa(CHD.q.length), (CHC[q.c] ? CHC[q.c].n : '') + ' · ' + esc(CHD.title), '#/chal');
    html += '<div class="qcard ch-q">' + stemHTML(q.q) + '<div class="opts">' + q.o.map(function (o, oi) {
      var cls = '';
      if (d) { if (oi === q.a) cls = ' correct'; else if (oi === d.p) cls = ' wrong'; }
      return '<button class="opt' + cls + '"' + (d ? ' disabled' : ' data-act="cq-pick" data-i="' + i + '" data-o="' + oi + '"') + '><span class="on">' + LETTERS[oi] + '</span><span class="ot">' + chOpt(o) + '</span></button>';
    }).join('') + '</div>';
    if (d) html += '<div class="ch-verdict ' + (d.ok ? 'ok' : 'no') + '">' + (d.ok ? ic('check') + 'درست جواب دادی' : ic('x') + 'پاسخ درست: گزینه‌ی ' + LETTERS[q.a]) + '</div>';
    html += '</div>';
    if (d) {
      html += '<div class="section-title">' + ic('bulb') + 'کلاس درس این تست</div>' + boardHTML(q.s);
      html += (typeof noteBox === 'function' ? noteBox(q.id, { q: q.q, src: CHD.title, h: '#/cq/' + i }) : '');
      html += '<button type="button" class="btn ghost mt" data-act="cq-reset" data-i="' + i + '">' + ic('review') + 'پاک کردن پاسخ و حل دوباره</button>';
    } else {
      html += '<p class="muted ch-note">اول خودت جواب بده؛ بعد تخته‌ی تحلیل باز می‌شود.</p>';
    }
    html += '<div class="xnav mt"><a class="btn secondary' + (i === 0 ? ' disabled' : '') + '" href="#/cq/' + Math.max(0, i - 1) + '">› قبلی</a>' +
      (i + 1 < CHD.q.length ? '<a class="btn" href="#/cq/' + (i + 1) + '">بعدی ‹</a>' : '<a class="btn" href="#/chal">فهرست</a>') + '</div>';
    render(html);
  }
  function cqPick(i, oi) {
    var q = CHD.q[i]; if (!q || CH.done[q.id]) return;
    var ok = oi === q.a, first = !CH.seen || !CH.seen[q.id];
    CH.seen = CH.seen || {}; CH.seen[q.id] = 1;
    CH.done[q.id] = { p: oi, ok: ok, at: Date.now() };
    chSave();
    var r0 = chRank(chOk() - (ok ? 1 : 0)).cur;
    if (first) addXP(ok ? 8 : 2);
    HD.sfx(ok ? 'correct' : 'wrong'); HD.buzz(ok ? 'correct' : 'wrong');
    var cls = rxNote(ok);
    viewCQ(i);
    var v = $('.ch-verdict'); if (v) v.insertAdjacentHTML('afterbegin', HD.mascot(ok ? 'happy' : 'sad', { size: 44, cls: 'cv-m ' + cls }));
    var r1 = chRank().cur;
    if (ok && r1 && r1 !== r0) { setTimeout(function () { HD.sfx('rank'); HD.buzz('rank'); goldConfetti(); toast('رتبه‌ی تازه: ' + r1.n + '!', ic('gem')); }, 500); }
  }
  function chalTileHTML() {
    if (!CHD) return '';
    var open = chOpen(), n = CHD.q.length, done = 0;
    if (open) CHD.q.forEach(function (q) { if (CH.done[q.id]) done++; });
    return '<a class="card review-cta tile t-chal' + (open ? '' : ' locked') + '" href="#/chal"><div class="ic">' + ic(open ? 'crown' : 'lock') + '</div><div class="tx"><b>' + esc(CHD.title) + '</b><span>' +
      (CH.run ? 'آزمون ورودی · ' + mmss(cLeft()) + ' مانده' : open ? fa(done) + ' از ' + fa(n) + ' تست' : 'قفل؛ با آزمون ورودی باز می‌شود') + '</span></div></a>';
  }
  function actChal(act, el) {
    switch (act) {
      case 'c-start': closeSheet(); cStart(); return true;
      case 'c-resume': go('#/crun'); return true;
      case 'c-pick': cPick(+el.dataset.o); return true;
      case 'c-flag': { var R = CH.run; if (!R) return true; R.flag[R.i] = R.flag[R.i] ? 0 : 1; chSave(); viewCRun(); return true; }
      case 'c-move': cMove(CH.run.i + (+el.dataset.d)); return true;
      case 'c-jump': cMove(+el.dataset.i); return true;
      case 'c-end': cAskEnd(); return true;
      case 'c-finish': cFinish(false); return true;
      case 'c-leave': chSave(); stopCTimer(); toast('آزمون نگه داشته شد؛ زمان همچنان می‌گذرد'); go('#/'); return true;
      case 'cq-pick': cqPick(+el.dataset.i, +el.dataset.o); return true;
      case 'cq-reset': { var q = CHD.q[+el.dataset.i]; if (q) { delete CH.done[q.id]; chSave(); viewCQ(+el.dataset.i); } return true; }
    }
    return false;
  }


  /* ---------- ۲.۷: یادداشت شخصی سؤال‌ها، ثبت زمان استفاده، تایمر پومودورو و آمار مطالعه ----------
   * کلیدها: adabiat12.notes.v1 = { <شناسه‌ی سؤال>: { t متن، at زمان، q خلاصه‌ی صورت سؤال، src منبع، h پیوند } }
   *         adabiat12.usage.v1 = { s: [[شروع، پایان] ...] }  (میلی‌ثانیه؛ هر بار که اپ روی صفحه است؛ ۱۲۰ روز)
   *         adabiat12.pomo.v1  = { cfg:{w,s,l,n,auto}, run, next, cycle, tag, log:[{ph, segs:[[s,e]], plan, done, tag}] }
   * مسیرها: #/pomo (تایمر)، #/stats (آمار)، #/notes (یادداشت‌های من) */
  var NOTE_KEY = 'adabiat12.notes.v1', NOTES = lsGet(NOTE_KEY) || {}, NMETA = {};
  function noteBox(id, meta) {
    if (!id) return '';
    NMETA[id] = meta || {};
    return '<div class="unote" data-nid="' + esc(id) + '">' + noteInner(id) + '</div>';
  }
  function noteInner(id) {
    var n = NOTES[id];
    if (n) return '<div class="un-view"><div class="un-h">' + ic('pen') + '<b>یادداشت من</b><small>' + jDate(n.at) + '</small></div><p>' + esc(n.t).replace(/\n/g, '<br>') + '</p>' +
      '<div class="un-acts"><button type="button" data-act="note-edit">ویرایش</button><button type="button" class="un-del" data-act="note-del">حذف</button></div></div>';
    return '<button type="button" class="un-add" data-act="note-edit">' + ic('pen') + '<span><b>یادداشت شخصی</b><small>نکته، ترفند یا دلیل اشتباهت را برای خودت بنویس</small></span><i>+</i></button>';
  }
  function noteEdit(box) {
    var id = box.getAttribute('data-nid'), n = NOTES[id];
    box.innerHTML = '<div class="un-edit"><div class="un-h">' + ic('pen') + '<b>یادداشت من</b><small>فقط روی همین دستگاه</small></div>' +
      '<textarea class="un-ta" maxlength="1500" rows="4" placeholder="مثلاً: «را» این‌جا فک اضافه است؛ دندانِ گرگ">' + (n ? esc(n.t) : '') + '</textarea>' +
      '<div class="un-acts"><button type="button" class="btn pill" data-act="note-save">ذخیره</button><button type="button" class="btn ghost pill" data-act="note-cancel">انصراف</button></div></div>';
    var ta = box.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    setTimeout(function () { ta.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); }, 250);
  }
  function noteSave(box) {
    var id = box.getAttribute('data-nid'), t = (box.querySelector('textarea').value || '').trim(), m = NMETA[id] || {}, old = NOTES[id] || {};
    if (!t) delete NOTES[id];
    else NOTES[id] = { t: t, at: Date.now(), q: m.q || old.q || '', src: m.src || old.src || '', h: m.h || old.h || '' };
    lsSet(NOTE_KEY, NOTES); box.innerHTML = noteInner(id);
    toast(t ? 'یادداشت ذخیره شد' : 'یادداشت پاک شد'); HD.sfx('tap');
    if (location.hash === '#/notes' && !t) viewNotes();
  }
  function noteDel(box) {
    var id = box.getAttribute('data-nid');
    delete NOTES[id]; lsSet(NOTE_KEY, NOTES); box.innerHTML = noteInner(id); toast('یادداشت پاک شد');
    if (location.hash.indexOf('#/notes') === 0) viewNotes();
  }
  function qShort(s) { s = plain(String(s || '').replace(/~/g, '')).replace(/\s+/g, ' ').trim(); return s.length > 160 ? s.slice(0, 158) + '…' : s; }
  // متادیتای یادداشت برای سؤال‌های درس و مرور (شناسه = <ماژول>:<درس>:…)
  function qMeta(q) {
    var p = String(q.id || '').split(':'), t = p.length > 1 ? getTopic(p[0], p[1]) : null, m = t ? modById(p[0]) : null;
    return { q: qShort(q.q || q.f), src: t ? (m ? m.title + ' · ' : '') + t.title : '', h: t ? '#/t/' + p[0] + '/' + p[1] : '' };
  }
  var NQ = '';
  function viewNotes() {
    var ids = Object.keys(NOTES).sort(function (a, b) { return NOTES[b].at - NOTES[a].at; });
    var q = NQ.trim();
    var shown = q ? ids.filter(function (id) { var n = NOTES[id]; return (n.t + ' ' + n.q + ' ' + n.src).indexOf(q) >= 0; }) : ids;
    var html = topbar('یادداشت‌های من', fa(ids.length) + ' یادداشت', '#/');
    if (!ids.length) {
      html += '<div class="card empty">' + HD.mascot('idle', { size: 90, cls: 'sheet-masc' }) + '<h3>هنوز یادداشتی ننوشته‌ای</h3><p>بعد از جواب دادن به هر سؤال (در تمرین، مرور، آزمون‌ها و پاسخ‌نامه‌ها)، زیر پاسخ تشریحی دکمه‌ی «یادداشت شخصی» هست. هر نکته‌ای بنویسی این‌جا جمع می‌شود.</p><a class="btn" href="#/">برو سراغ تمرین</a></div>';
      return render(html);
    }
    html += '<div class="notes-search">' + ic('search') + '<input id="notes-q" type="search" placeholder="جست‌وجو در یادداشت‌ها" value="' + esc(NQ) + '"></div><div id="notes-list">' + notesList(shown) + '</div>';
    render(html);
  }
  function notesList(ids) {
    if (!ids.length) return '<p class="muted center">یادداشتی با این واژه پیدا نشد.</p>';
    return ids.map(function (id) {
      var n = NOTES[id]; NMETA[id] = { q: n.q, src: n.src, h: n.h };
      return '<div class="card note-card">' + (n.src ? '<span class="tag">' + esc(n.src) + '</span>' : '') + '<p class="nc-q">' + esc(n.q || 'سؤال') + '</p>' + noteBox(id, NMETA[id]) +
        (n.h ? '<a class="nc-go" href="' + n.h + '">رفتن به ' + (n.h.indexOf('#/t/') === 0 ? 'درس' : 'آزمون') + ' ‹</a>' : '') + '</div>';
    }).join('');
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'notes-q') {
      NQ = e.target.value;
      var ids = Object.keys(NOTES).sort(function (a, b) { return NOTES[b].at - NOTES[a].at; }), q = NQ.trim();
      $('#notes-list').innerHTML = notesList(q ? ids.filter(function (id) { var n = NOTES[id]; return (n.t + ' ' + n.q + ' ' + n.src).indexOf(q) >= 0; }) : ids);
    }
  });

  // ---- ثبت زمان استفاده از اپ ----
  var USE_KEY = 'adabiat12.usage.v1', USE = lsGet(USE_KEY) || { s: [] }, useCur = null;
  if (!USE.s) USE.s = [];
  function useSave() {
    var cut = Date.now() - 120 * 864e5;
    while (USE.s.length && USE.s[0][1] < cut) USE.s.shift();
    if (USE.s.length > 4000) USE.s.splice(0, USE.s.length - 4000);
    lsSet(USE_KEY, USE);
  }
  function useBegin() {
    var now = Date.now(), last = USE.s[USE.s.length - 1];
    if (last && now - last[1] < 90000 && now >= last[1]) useCur = last; else { useCur = [now, now]; USE.s.push(useCur); }
    useSave();
  }
  function useBeat() { if (!useCur) return; useCur[1] = Date.now(); useSave(); }
  function useEnd() { useBeat(); useCur = null; }
  document.addEventListener('visibilitychange', function () { if (document.hidden) useEnd(); else { useBegin(); poTick(); } });
  window.addEventListener('pagehide', useEnd);
  if (!document.hidden) useBegin();
  setInterval(function () { if (!document.hidden) { if (!useCur) useBegin(); else useBeat(); } }, 15000);

  // ---- تایمر پومودورو ----
  var PO_KEY = 'adabiat12.pomo.v1', PO = lsGet(PO_KEY) || {};
  PO.cfg = PO.cfg || { w: 25, s: 5, l: 15, n: 4, auto: false };
  PO.log = PO.log || []; PO.cycle = PO.cycle || 0; PO.next = PO.next || 'w';
  var PH = { w: { n: 'تمرکز', c: 'w' }, s: { n: 'استراحت کوتاه', c: 's' }, l: { n: 'استراحت بلند', c: 'l' } };
  var PTAGS = ['درس‌به‌درس', 'دستور', 'آرایه', 'واژه و املا', 'تاریخ ادبیات', 'تست و آزمون', 'مرور'];
  function poSave() {
    var cut = Date.now() - 180 * 864e5;
    while (PO.log.length && PO.log[0].segs.length && PO.log[0].segs[0][0] < cut) PO.log.shift();
    lsSet(PO_KEY, PO);
  }
  function phDur(ph) { return (PO.cfg[ph] || 25) * 60; }
  function segSecs(segs, now) { return segs.reduce(function (s, g) { return s + ((g[1] || now) - g[0]) / 1000; }, 0); }
  function poLeft(now) { var R = PO.run; if (!R) return phDur(PO.next); return Math.max(0, R.dur - segSecs(R.segs, now || Date.now())); }
  function poOpen() { var R = PO.run; return R && R.segs.length && !R.segs[R.segs.length - 1][1]; }
  function nat2() { var N = window.HodhodNative; return N && typeof N.setTimer === 'function' ? N : null; }
  function poAlarm() {
    var N = nat2(); if (!N) return;
    try {
      if (PO.run && poOpen()) {
        var at = Date.now() + poLeft() * 1000, w = PO.run.ph === 'w';
        N.setTimer(String(Math.round(at)), w ? 'وقت استراحت! ☕' : 'استراحت تمام شد 🪶', w ? fa(PO.cfg.w) + ' دقیقه تمرکز کامل شد. آفرین!' : 'برگردیم سر درس؟', true);
      } else N.cancelTimer();
    } catch (e) { }
  }
  function poStart(ph, at) {
    ph = ph || PO.next || 'w'; at = at || Date.now();
    PO.run = { ph: ph, dur: phDur(ph), segs: [[at, 0]], tag: PO.tag || '' };
    poSave(); poAlarm();
  }
  function poPause() { var R = PO.run; if (!poOpen()) return; R.segs[R.segs.length - 1][1] = Date.now(); poSave(); poAlarm(); }
  function poResume() { var R = PO.run; if (!R || poOpen()) return; R.segs.push([Date.now(), 0]); poSave(); poAlarm(); }
  function poLog(R, done) {
    var segs = R.segs.filter(function (g) { return g[1] - g[0] >= 1000; });
    if (!segs.length) return;
    if (!done && R.ph === 'w' && segSecs(segs) < 60) return;   // کمتر از یک دقیقه تمرکز ثبت نمی‌شود
    PO.log.push({ ph: R.ph, segs: segs, plan: R.dur, done: !!done, tag: R.tag || '' });
  }
  // پایان فاز؛ done=true یعنی زمانش کامل شد. آخرین بخش دقیقاً در لحظه‌ی پایان بسته می‌شود (حتی اگر اپ پس‌زمینه بوده)
  function poFinish(done, quiet) {
    var R = PO.run; if (!R) return;
    var now = Date.now(), endAt = now;
    if (poOpen()) {
      var g = R.segs[R.segs.length - 1];
      if (done) { var before = segSecs(R.segs.slice(0, -1)); endAt = Math.min(now, g[0] + Math.max(0, R.dur - before) * 1000); }
      g[1] = endAt;
    }
    poLog(R, done);
    var nx;
    if (R.ph === 'w') { if (done) PO.cycle++; nx = done && PO.cycle % PO.cfg.n === 0 ? 'l' : 's'; }
    else nx = 'w';
    PO.run = null; PO.next = done ? nx : (R.ph === 'w' ? 'w' : 'w');
    if (!done && R.ph === 'w') PO.next = 'w';
    poSave();
    if (done && PO.cfg.auto && now - endAt < 3 * 3600e3) poStart(PO.next, endAt);
    else poAlarm();
    if (done && !quiet) {
      HD.sfx('fanfare'); HD.buzz('combo');
      toast(R.ph === 'w' ? 'تمرکز کامل شد! وقت ' + PH[nx].n : 'استراحت تمام شد؛ برگردیم سر درس');
    }
    poRefresh(true);
  }
  function poTick() {
    var guard = 0;
    while (PO.run && poOpen() && poLeft() <= 0 && guard++ < 20) poFinish(true, guard > 1);
    poRefresh(false);
  }
  setInterval(poTick, 1000);
  function poRefresh(full) {
    pillUpdate();
    if (location.hash !== '#/pomo' || !$('#po-time')) return;
    if (full) return viewPomo();
    var left = Math.ceil(poLeft()), R = PO.run, tot = R ? R.dur : phDur(PO.next);
    $('#po-time').textContent = mmss(left);
    var fg = document.querySelector('#po-ring .fg');
    if (fg) { var C = parseFloat(fg.getAttribute('stroke-dasharray')); fg.style.strokeDashoffset = (C * (1 - left / tot)).toFixed(1); }
  }
  function pillUpdate() {
    var el = document.getElementById('pomo-pill'), show = PO.run && location.hash !== '#/pomo' && !document.body.classList.contains('has-fbar');
    if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('a'); el.id = 'pomo-pill'; el.href = '#/pomo'; document.body.appendChild(el); }
    el.className = 'pomo-pill ph-' + PO.run.ph + (poOpen() ? '' : ' paused');
    el.innerHTML = ic(PO.run.ph === 'w' ? 'timer' : 'moonl') + '<b>' + mmss(Math.ceil(poLeft())) + '</b><span>' + (poOpen() ? PH[PO.run.ph].n : 'مکث') + '</span>';
  }
  function hm(ms) { var d = new Date(ms); return fa(('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2)); }
  function fdur(sec) {
    var m = Math.round(sec / 60);
    if (sec > 0 && m < 1) return 'کمتر از ۱ دقیقه';
    var h = Math.floor(m / 60); m = m % 60;
    return h ? fa(h) + ' ساعت' + (m ? ' و ' + fa(m) + ' دقیقه' : '') : fa(m) + ' دقیقه';
  }
  function fdurS(sec) { var m = Math.round(sec / 60), h = Math.floor(m / 60); return h ? fa(h) + ':' + fa(('0' + (m % 60)).slice(-2)) : fa(m) + 'د'; }
  function dayStart(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); }
  function addDays(ms, k) { var x = new Date(ms); x.setDate(x.getDate() + k); return x.getTime(); }
  // بازه‌ها: [{s, e, k: 'app'|'w'|'b', tag, done}] بریده‌شده به [a, b)
  function clipR(list, a, b) {
    var out = [];
    list.forEach(function (x) { var s = Math.max(a, x.s), e = Math.min(b, x.e); if (e > s) out.push({ s: s, e: e, k: x.k, tag: x.tag, done: x.done, full: x }); });
    return out;
  }
  function appRanges() {
    var now = Date.now();
    return USE.s.map(function (g) { return { s: g[0], e: Math.max(g[0], g === useCur ? now : g[1]), k: 'app' }; });
  }
  function focusRanges() {
    var out = [];
    PO.log.forEach(function (L) { if (L.ph !== 'w') return; L.segs.forEach(function (g) { out.push({ s: g[0], e: g[1], k: 'w', tag: L.tag, done: L.done }); }); });
    if (PO.run && PO.run.ph === 'w') PO.run.segs.forEach(function (g) { out.push({ s: g[0], e: g[1] || Date.now(), k: 'w', tag: PO.run.tag, live: 1 }); });
    return out;
  }
  function sumSec(rs) { return rs.reduce(function (s, r) { return s + (r.e - r.s) / 1000; }, 0); }
  function dayStats(d0) {
    var d1 = addDays(d0, 1), app = clipR(appRanges(), d0, d1).filter(function (r) { return r.e - r.s >= 20000; }), foc = clipR(focusRanges(), d0, d1);
    var poms = PO.log.filter(function (L) { return L.ph === 'w' && L.done && L.segs[L.segs.length - 1][1] >= d0 && L.segs[L.segs.length - 1][1] < d1; });
    return { app: app, foc: foc, appSec: sumSec(app), focSec: sumSec(foc), poms: poms.length, logs: PO.log.filter(function (L) { var e = L.segs[L.segs.length - 1][1]; return e >= d0 && e < d1; }) };
  }
  var WDF = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
  function jDay(ms) { try { return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long' }).format(new Date(ms)); } catch (e) { return jDate(ms); } }

  function viewPomo() {
    var R = PO.run, ph = R ? R.ph : PO.next, left = Math.ceil(poLeft()), tot = R ? R.dur : phDur(ph), open = poOpen();
    var html = topbar('تایمر مطالعه', 'پومودورو · ' + fa(PO.cfg.w) + '/' + fa(PO.cfg.s) + ' دقیقه', '#/');
    html += '<div class="card po-card ph-' + ph + '"><div class="po-phases">' + ['w', 's', 'l'].map(function (k) {
      return '<button type="button" class="' + (k === ph ? 'on' : '') + '" data-act="po-phase" data-v="' + k + '"' + (R ? ' disabled' : '') + '>' + PH[k].n + '</button>'; }).join('') + '</div>';
    html += '<div class="po-ringw" id="po-ring">' + ring(left / tot, 232, 14, 'po-ring', '<b id="po-time">' + mmss(left) + '</b><small>' + (R ? (open ? PH[ph].n : 'مکث') : 'آماده‌ی ' + PH[ph].n) + '</small>') + '</div>';
    html += '<div class="po-dots" aria-label="چرخه">' + Array.apply(null, Array(PO.cfg.n)).map(function (x, i) { return '<i class="' + (i < PO.cycle % PO.cfg.n || (PO.cycle && PO.cycle % PO.cfg.n === 0 && ph === 'l') ? 'on' : '') + '"></i>'; }).join('') +
      '<span>' + fa(PO.cycle % PO.cfg.n) + ' از ' + fa(PO.cfg.n) + ' تا استراحت بلند</span></div>';
    html += '<div class="po-btns">' +
      (!R ? '<button type="button" class="btn po-main" data-act="po-start">شروع ' + PH[ph].n + '</button>' :
        open ? '<button type="button" class="btn secondary po-main" data-act="po-pause">مکث</button>' : '<button type="button" class="btn po-main" data-act="po-resume">ادامه</button>') +
      (R ? '<button type="button" class="btn ghost" data-act="po-stop">توقف</button><button type="button" class="btn ghost" data-act="po-skip">بعدی</button>' : '') + '</div>';
    if (ph === 'w') html += '<div class="po-tags"><small>موضوع این جلسه:</small>' + PTAGS.map(function (t) { return '<button type="button" class="' + ((R ? R.tag : PO.tag) === t ? 'on' : '') + '" data-act="po-tag" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
    html += '<p class="po-tip">' + ic('bulb') + (R && ph === 'w' ? 'در همین مدت می‌توانی در اپ درس بخوانی؛ تایمر پایین صفحه می‌ماند و آخر جلسه خبرت می‌کند.' : 'هر ' + fa(PO.cfg.w) + ' دقیقه تمرکز، ' + fa(PO.cfg.s) + ' دقیقه استراحت؛ بعد از هر ' + fa(PO.cfg.n) + ' جلسه، ' + fa(PO.cfg.l) + ' دقیقه استراحت بلند.') + '</p></div>';
    var T = dayStats(dayStart(Date.now()));
    html += '<a class="card po-today" href="#/stats"><div><b>' + fdurS(T.focSec) + '</b><span>تمرکز امروز</span></div><div><b>' + fa(T.poms) + '</b><span>پومودوروی کامل</span></div><div><b>' + fdurS(T.appSec) + '</b><span>در اپ امروز</span></div><span class="chev">‹</span></a>';
    html += '<div class="section-title">' + ic('gear') + 'تنظیم زمان‌ها</div><div class="card po-cfg">' +
      poStep('w', 'تمرکز', 10, 90, 5) + poStep('s', 'استراحت کوتاه', 3, 20, 1) + poStep('l', 'استراحت بلند', 10, 40, 5) + poStep('n', 'استراحت بلند بعد از', 2, 8, 1, 'جلسه') +
      '<div class="po-pre"><small>آماده:</small><button type="button" data-act="po-pre" data-v="25,5,15,4">۲۵ / ۵</button><button type="button" data-act="po-pre" data-v="50,10,20,3">۵۰ / ۱۰</button><button type="button" data-act="po-pre" data-v="90,20,30,2">۹۰ / ۲۰</button></div>' +
      '<button type="button" class="row tog-row" data-act="po-auto"><span class="rl"><span>شروع خودکار مرحله‌ی بعد</span><small>بعد از تمرکز، استراحت خودش شروع شود و برعکس</small></span><span class="tog' + (PO.cfg.auto ? ' on' : '') + '"></span></button></div>';
    html += '<a class="btn secondary mt" href="#/stats">' + ic('cal') + 'آمار کامل مطالعه و زمان استفاده</a>';
    render(html);
  }
  function poStep(k, n, mn, mx, st, unit) {
    return '<div class="po-step"><span>' + n + '</span><div class="ps-c"><button type="button" data-act="po-cfg" data-k="' + k + '" data-d="' + st + '" data-mx="' + mx + '" data-mn="' + mn + '"' + (PO.cfg[k] >= mx ? ' disabled' : '') + '>+</button><b>' + fa(PO.cfg[k]) + ' <small>' + (unit || 'دقیقه') + '</small></b>' +
      '<button type="button" data-act="po-cfg" data-k="' + k + '" data-d="' + (-st) + '" data-mx="' + mx + '" data-mn="' + mn + '"' + (PO.cfg[k] <= mn ? ' disabled' : '') + '>−</button></div></div>';
  }

  // ---- آمار ----
  var STV = { m: 'day', d: 0 };
  function viewStats() {
    var today = dayStart(Date.now());
    var html = topbar('آمار مطالعه', 'زمان استفاده از اپ و تمرکز', '#/pomo');
    html += '<div class="seg st-seg">' + [['day', 'روز'], ['week', 'هفته'], ['month', '۳۰ روز']].map(function (x) { return '<button data-act="st-mode" data-v="' + x[0] + '" class="' + (STV.m === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (STV.m === 'day') {
      var d0 = addDays(today, STV.d), D = dayStats(d0), wd = WDF[new Date(d0).getDay()];
      html += '<div class="st-nav"><button type="button" class="icon-btn" data-act="st-day" data-v="-1" aria-label="روز قبل">' + ICON.back + '</button><div><b>' + (STV.d === 0 ? 'امروز' : STV.d === -1 ? 'دیروز' : wd) + '</b><small>' + wd + ' ' + jDay(d0) + '</small></div>' +
        '<button type="button" class="icon-btn st-next" data-act="st-day" data-v="1"' + (STV.d >= 0 ? ' disabled' : '') + ' aria-label="روز بعد">' + ICON.back + '</button></div>';
      html += '<div class="st-tiles"><div class="card"><b>' + fdurS(D.appSec) + '</b><span>در اپ</span></div><div class="card"><b>' + fdurS(D.focSec) + '</b><span>تمرکز</span></div><div class="card"><b>' + fa(D.poms) + '</b><span>پومودورو</span></div></div>';
      if (D.app.length) html += '<p class="st-span">' + ic('clock') + 'اولین ورود ' + hm(D.app[0].s) + ' · آخرین خروج ' + hm(D.app[D.app.length - 1].e) + ' · ' + fa(D.app.length) + ' بار باز کردن</p>';
      html += '<div class="card st-tl"><h3 class="xh">خط زمانی روز</h3>' + timeline(D, d0) + '<div class="tl-leg"><span><i class="a"></i>استفاده از اپ</span><span><i class="f"></i>تمرکز (پومودورو)</span></div></div>';
      var items = D.app.map(function (r) { return { s: r.s, e: r.e, k: 'app' }; });
      D.logs.forEach(function (L) { items.push({ s: L.segs[0][0], e: L.segs[L.segs.length - 1][1], k: L.ph, sec: segSecs(L.segs), done: L.done, tag: L.tag, paused: L.segs.length > 1 }); });
      items.sort(function (a, b) { return a.s - b.s || (a.k === 'app' ? -1 : 1); });
      html += '<div class="section-title">' + ic('review') + 'جلسه‌ها به ترتیب ساعت</div>';
      if (!items.length) html += '<div class="card empty"><p>' + (STV.d === 0 ? 'امروز هنوز چیزی ثبت نشده.' : 'در این روز چیزی ثبت نشده.') + '</p></div>';
      else html += '<div class="card st-list">' + items.map(function (x) {
        var lab = x.k === 'app' ? 'در اپ' : x.k === 'w' ? 'تمرکز' + (x.tag ? ' · ' + esc(x.tag) : '') : PH[x.k].n;
        return '<div class="sl k-' + x.k + '"><span class="sl-ic">' + ic(x.k === 'app' ? 'book' : x.k === 'w' ? 'timer' : 'moonl') + '</span><span class="sl-t"><b>' + hm(x.s) + ' تا ' + hm(x.e) + '</b><small>' + lab + (x.paused ? ' · با مکث' : '') + '</small></span>' +
          '<span class="sl-d">' + fdur(x.sec != null ? x.sec : (x.e - x.s) / 1000) + (x.k !== 'app' ? (x.done ? ' ✓' : ' · نیمه‌کاره') : '') + '</span></div>';
      }).join('') + '</div>';
    } else {
      var n = STV.m === 'week' ? 7 : 30, days = [];
      for (var i = n - 1; i >= 0; i--) { var a = addDays(today, -i); days.push({ d: a, S: dayStats(a) }); }
      var tApp = 0, tFoc = 0, tPom = 0, active = 0, best = null, mx = 1;
      days.forEach(function (x) { tApp += x.S.appSec; tFoc += x.S.focSec; tPom += x.S.poms; if (x.S.appSec + x.S.focSec > 60) active++; if (!best || x.S.focSec + x.S.appSec > best.S.focSec + best.S.appSec) best = x; mx = Math.max(mx, x.S.appSec, x.S.focSec); });
      html += '<div class="st-tiles"><div class="card"><b>' + fdurS(tApp) + '</b><span>در اپ</span></div><div class="card"><b>' + fdurS(tFoc) + '</b><span>تمرکز</span></div><div class="card"><b>' + fa(tPom) + '</b><span>پومودورو</span></div></div>';
      html += '<p class="st-span">' + ic('cal') + fa(active) + ' روز فعال از ' + fa(n) + ' · میانگین روز فعال ' + fdur(active ? (tApp) / active : 0) + ' در اپ' + (best && best.S.appSec + best.S.focSec > 60 ? ' · بهترین روز: ' + WDF[new Date(best.d).getDay()] + ' ' + jDay(best.d) : '') + '</p>';
      html += '<div class="card st-bars"><h3 class="xh">روزبه‌روز</h3>' + days.slice().reverse().map(function (x, j) {
        return '<button type="button" class="sb-row" data-act="st-go" data-v="' + Math.round((x.d - today) / 864e5) + '"><span class="sb-l"><b>' + WDF[new Date(x.d).getDay()] + '</b><small>' + jDay(x.d) + '</small></span><span class="sb-b"><i class="a" style="width:' + (x.S.appSec ? Math.max(1.5, x.S.appSec / mx * 100) : 0).toFixed(1) + '%"></i><i class="f" style="width:' + (x.S.focSec ? Math.max(1.5, x.S.focSec / mx * 100) : 0).toFixed(1) + '%"></i></span><span class="sb-v">' + fdurS(x.S.appSec) + '<small>' + fdurS(x.S.focSec) + '</small></span></button>';
      }).join('') + '<div class="tl-leg"><span><i class="a"></i>در اپ</span><span><i class="f"></i>تمرکز</span></div></div>';
      // ساعت‌های پرکار
      var hrs = []; for (var h = 0; h < 24; h++) hrs.push(0);
      var a0 = addDays(today, -(n - 1)), a1 = addDays(today, 1);
      clipR(appRanges(), a0, a1).concat(clipR(focusRanges(), a0, a1)).forEach(function (r) {
        for (var t = r.s; t < r.e;) { var d = new Date(t), hh = d.getHours(), nxt = new Date(d); nxt.setMinutes(60, 0, 0); var e = Math.min(r.e, nxt.getTime()); hrs[hh] += (e - t) / 1000; t = e; }
      });
      var hmx = Math.max.apply(null, hrs) || 1, top = hrs.indexOf(Math.max.apply(null, hrs));
      html += '<div class="card st-heat"><h3 class="xh">ساعت‌های پرکار</h3><div class="hm">' + hrs.map(function (v, h) { return '<i style="--v:' + (v / hmx).toFixed(2) + '" title="' + fa(h) + '"></i>'; }).join('') + '</div><div class="hm-ax"><span>۰</span><span>۶</span><span>۱۲</span><span>۱۸</span><span>۲۴</span></div>' +
        (Math.max.apply(null, hrs) > 60 ? '<p class="muted">بیشترین مطالعه‌ات بین ساعت ' + fa(top) + ' تا ' + fa(top + 1) + ' است.</p>' : '<p class="muted">هنوز داده‌ی کافی نیست.</p>') + '</div>';
      // موضوع‌ها
      var tags = {};
      PO.log.forEach(function (L) { if (L.ph !== 'w') return; var e = L.segs[L.segs.length - 1][1]; if (e < a0) return; var k = L.tag || 'بدون موضوع'; tags[k] = (tags[k] || 0) + segSecs(L.segs); });
      var tk = Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; });
      if (tk.length) { var tmx = tags[tk[0]]; html += '<div class="card"><h3 class="xh">تمرکز بر اساس موضوع</h3>' + tk.map(function (k) { return '<div class="xrow"><span class="xl">' + esc(k) + '</span><div class="bar"><i style="width:' + (tags[k] / tmx * 100) + '%"></i></div><span class="xv st-xv">' + fdurS(tags[k]) + '</span></div>'; }).join('') + '</div>'; }
    }
    html += '<p class="muted center st-note">زمان استفاده وقتی ثبت می‌شود که اپ روی صفحه باز است. همه‌چیز فقط روی همین دستگاه می‌ماند.</p>';
    render(html);
  }
  function timeline(D, d0) {
    var W = 864e5, bar = function (r, cls) { return '<i class="' + cls + '" style="right:' + ((r.s - d0) / W * 100).toFixed(2) + '%;width:' + Math.max(.4, (r.e - r.s) / W * 100).toFixed(2) + '%"></i>'; };
    return '<div class="tl"><div class="tl-r">' + D.app.map(function (r) { return bar(r, 'a'); }).join('') + '</div><div class="tl-r">' + D.foc.map(function (r) { return bar(r, 'f'); }).join('') + '</div>' +
      '<div class="tl-ax">' + [0, 3, 6, 9, 12, 15, 18, 21, 24].map(function (h) { return '<span style="right:' + (h / 24 * 100) + '%">' + fa(h) + '</span>'; }).join('') + '</div></div>';
  }
  function act270(act, el) {
    switch (act) {
      case 'note-edit': noteEdit(el.closest('.unote')); return true;
      case 'note-save': noteSave(el.closest('.unote')); return true;
      case 'note-cancel': { var b = el.closest('.unote'); b.innerHTML = noteInner(b.getAttribute('data-nid')); return true; }
      case 'note-del': noteDel(el.closest('.unote')); return true;
      case 'po-start': poStart(); HD.buzz('correct'); viewPomo(); return true;
      case 'po-pause': poPause(); viewPomo(); return true;
      case 'po-resume': poResume(); viewPomo(); return true;
      case 'po-stop': poFinish(false); toast('جلسه متوقف شد' ); return true;
      case 'po-skip': { var R = PO.run; if (!R) return true; poFinish(false); PO.next = R.ph === 'w' ? 's' : 'w'; poSave(); viewPomo(); return true; }
      case 'po-phase': if (!PO.run) { PO.next = el.dataset.v; poSave(); viewPomo(); } return true;
      case 'po-tag': { var v = el.dataset.v, cur = PO.run ? PO.run.tag : PO.tag; v = cur === v ? '' : v; PO.tag = v; if (PO.run) PO.run.tag = v; poSave(); viewPomo(); return true; }
      case 'po-cfg': { var k = el.dataset.k; PO.cfg[k] = Math.max(+el.dataset.mn, Math.min(+el.dataset.mx, PO.cfg[k] + (+el.dataset.d))); poSave(); viewPomo(); return true; }
      case 'po-pre': { var p = el.dataset.v.split(',').map(Number); PO.cfg.w = p[0]; PO.cfg.s = p[1]; PO.cfg.l = p[2]; PO.cfg.n = p[3]; poSave(); viewPomo(); return true; }
      case 'po-auto': PO.cfg.auto = !PO.cfg.auto; poSave(); viewPomo(); return true;
      case 'st-mode': STV.m = el.dataset.v; viewStats(); return true;
      case 'st-day': STV.d = Math.min(0, STV.d + (+el.dataset.v)); viewStats(); return true;
      case 'st-go': STV.m = 'day'; STV.d = +el.dataset.v; viewStats(); return true;
    }
    return false;
  }
  function toolsHTML() {
    var R = PO.run, T = dayStats(dayStart(Date.now())), nn = Object.keys(NOTES).length;
    return '<div class="duo tools">' + '<a class="card review-cta tile t-pomo" href="#/pomo"><div class="ic">' + ic('timer') + '</div><div class="tx"><b>تایمر مطالعه</b><span>' + (R ? mmss(Math.ceil(poLeft())) + ' · ' + (poOpen() ? PH[R.ph].n : 'مکث') : T.focSec >= 60 ? fdur(T.focSec) + ' تمرکز امروز' : 'پومودورو و آمار') + '</span></div></a>' +
      '<a class="card review-cta tile t-notes" href="#/notes"><div class="ic">' + ic('pen') + '</div><div class="tx"><b>یادداشت‌های من</b><span>' + (nn ? fa(nn) + ' یادداشت' : 'نکته‌های خودت روی سؤال‌ها') + '</span></div></a>' +
      '<a class="card review-cta tile t-finder" href="#/finder"><div class="ic">' + ic('search') + '</div><div class="tx"><b>آرایه‌یاب و نقش‌یاب</b><span>لمس کن و پیدا کن</span></div></a>' +
      '<a class="card review-cta tile t-book" href="#/book"><div class="ic">' + ic('book') + '</div><div class="tx"><b>کتاب درسی ۱۴۰۵</b><span>PDF رسمی فارسی ۳</span></div></a>' +
      '<a class="card review-cta tile t-arena" href="#/arena"><div class="ic">' + ic('flame') + '</div><div class="tx"><b>میدان رقابت</b><span>' + (AR.played ? fa(AR.wins) + ' برد از ' + fa(AR.played) : 'دوئل با پرندگان') + '</span></div></a>'+ '</div>';
  }


  /* ---------- ۲.۸: هدهدِ همراه، آرایه‌یاب و نقش‌یاب لمسی، میدان رقابت ----------
   * کلیدها: adabiat12.hdc.v1 = { p: 'off'|'low'|'mid'|'high' (حضور هدهد)، skin }
   *         adabiat12.finder.v1 = { a:{<id>:{ok, at}}, n:{<id>:{c, t, at}} }
   *         adabiat12.arena.v1 = { played, wins, streak, best, hist:[{d, mode, n, cor, rank, of, ace}] }
   * مسیرها: #/finder، #/fa (آرایه‌یاب)، #/fn (نقش‌یاب)، #/arena، #/arun، #/ares */

  // ===== هدهدِ همراه =====
  var HC_KEY = 'adabiat12.hdc.v1', HC = lsGet(HC_KEY) || {};
  HC.p = HC.p || 'mid'; HC.skin = HC.skin || 'def';
  var SKINS = [{ id: 'def', n: 'طبیعی', lv: 0 }, { id: 'firooze', n: 'فیروزه‌ای', lv: 1 }, { id: 'shab', n: 'شب‌پر', lv: 2 }, { id: 'zar', n: 'زرنگار', lv: 4 }, { id: 'simorgh', n: 'سیمرغی', lv: 6 }];
  function hcSave() { lsSet(HC_KEY, HC); }
  function hcLv() { try { return MV.levelOf(S.xp).i; } catch (e) { return 0; } }
  function applySkin() {
    var de = document.documentElement, sk = HC.skin;
    var it = SKINS.filter(function (x) { return x.id === sk; })[0];
    if (!it || hcLv() < it.lv) sk = 'def';
    SKINS.forEach(function (x) { de.classList.toggle('skin-' + x.id, x.id === sk && sk !== 'def'); });
    de.classList.toggle('hd-gild', hcLv() >= 3);
  }
  function hcMood() {
    var de = document.documentElement, h = new Date().getHours(), fire = Q && Q.combo >= 5;
    de.classList.toggle('crest-fire', !!fire);
    de.classList.toggle('crest-calm', !fire && (h >= 23 || h < 5));
  }
  var hcEl = null, hcXY = [0, 0], hcFace = 1, hcMoveT = 0, hcSayT = 0, hcLastIn = Date.now(), hcBusy = 0, hcHomeVis = false, hcObs = null;
  var HC_OK = { '': 1, m: 1, pomo: 1, stats: 1, notes: 1, arena: 1, finder: 1, ares: 1, ach: 1, shop: 1, weak: 1 };
  var HC_LINES = {
    tap: ['جانم؟ 🪶', 'قوقو! این‌جام', 'تاجم رو دیدی؟', 'یه درسک بزنیم؟', 'من خبر از سبا آوردم، تو خبر از درس؟', 'قلقلکم نده!', 'هدهد در خدمت شما!', 'بریم سراغ یه آرایه‌یابی؟', 'سیمرغ منتظره؛ آماده‌ی دوئلی؟'],
    pet: ['آخ جون، نوازش! 💛', 'ممنون، حالم خوب شد', 'تو بهترین هم‌سفری', 'بال‌هام گرم شد!'],
    dizzy: ['سرم گیج رفت! 😵‍💫', 'یواش‌تر! پرهام ریخت', 'وای چرخیدم!'],
    yawn: ['خمیازه… یه تمرین بزنیم بیدار شم؟', 'حوصله‌م سر رفت؛ بریم سراغ درس؟', 'من این‌جا منتظرم…'],
    focus: ['تمرکز کن؛ من ساکتم 🤫', 'دارم مراقبم کسی مزاحمت نشه', 'عینکم رو زدم، باهات می‌خونم'],
    rest: ['استراحته؛ یه کم آب بخور', 'چشم‌هات رو یه دقیقه ببند', 'من یه چرت کوچیک می‌زنم…'],
    morning: ['صبح بخیر! ذهن صبح تیزه', 'اول صبح، بهترین وقت حفظ کردنه'],
    night: ['دیروقته؛ مرور کوتاه و بعد خواب', 'مغزت شب‌ها درس‌ها رو مرتب می‌کنه'],
    cheer: ['ایول! امتیاز گرفتی', 'همین‌طوری ادامه بده!', 'دیدی می‌تونی؟']
  };
  function hcPick(k) { var L = HC_LINES[k]; return L[Math.floor(Math.random() * L.length)]; }
  function hcBase() {
    var h = new Date().getHours();
    if (PO.run && PO.run.ph !== 'w' && poOpen()) return 'sleep';
    if (h >= 23 || h < 5) return 'sleep';
    var st = typeof streakShown === 'function' ? streakShown() : 0;
    if (h >= 19 && st > 0 && S.streak && S.streak.last !== todayStr()) return 'worried';
    return 'idle';
  }
  function hcAcc(el) {
    var head = el.querySelector('.m-head'), all = el.querySelector('.m-all'); if (!head || !all) return;
    el.querySelectorAll('.hd-acc').forEach(function (x) { x.remove(); });
    var d = new Date(), mo = d.getMonth() + 1, dd = d.getDate(), h = d.getHours();
    if (PO.run && PO.run.ph === 'w') head.insertAdjacentHTML('beforeend', '<g class="hd-acc acc-glass" fill="none" stroke="#1E1715" stroke-width="4"><circle cx="96" cy="91" r="19"/><circle cx="134" cy="94" r="13"/><path d="M115,92 Q118,88 121,93"/></g>');
    else if (h >= 23 || h < 5) head.insertAdjacentHTML('beforeend', '<g class="hd-acc acc-cap"><path d="M78,58 Q112,6 150,52 Z" fill="#5B6BB5"/><circle cx="154" cy="50" r="8" fill="#FFF4E6"/><path d="M76,58 Q113,48 152,54" stroke="#FFF4E6" stroke-width="6" fill="none"/></g>');
    if ((mo === 12 && dd >= 19 && dd <= 22)) all.insertAdjacentHTML('beforeend', '<g class="hd-acc acc-anar"><circle cx="70" cy="214" r="20" fill="#C62F3B"/><path d="M62,196 l4,-8 4,6 4,-6 4,8z" fill="#8E1E28"/><circle cx="64" cy="208" r="4" fill="#F07882" opacity=".7"/></g>');
    if ((mo === 3 && dd >= 19) || (mo === 4 && dd <= 2)) all.insertAdjacentHTML('beforeend', '<g class="hd-acc acc-sabze"><path d="M48,236 h44 l-5,-14 h-34z" fill="#C98A4B"/><path d="M54,222 q2,-22 4,0 M62,222 q1,-28 4,0 M70,222 q2,-24 4,0 M78,222 q2,-20 4,0" stroke="#3BA55C" stroke-width="4" fill="#3BA55C"/></g>');
  }
  function hcSay(txt, ms) {
    if (!hcEl) return;
    var b = hcEl.querySelector('.hc-bub'); b.textContent = txt; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    clearTimeout(hcSayT); hcSayT = setTimeout(function () { if (hcEl) hcEl.querySelector('.hc-bub').classList.remove('on'); }, ms || 3200);
  }
  function hcState(st, cls, ms) {
    if (!hcEl) return;
    var m = hcEl.querySelector('.masc'); HD.setMascot(m, st);
    if (cls) { m.classList.remove('r-spin', 'r-dance', 'r-flap', 'r-dizzy', 'r-pet', 'r-peek'); void m.offsetWidth; m.classList.add(cls); }
    clearTimeout(hcBusy);
    hcBusy = setTimeout(function () { if (!hcEl) return; var mm = hcEl.querySelector('.masc'); mm.classList.remove('r-spin', 'r-dance', 'r-flap', 'r-dizzy', 'r-pet', 'r-peek'); HD.setMascot(mm, hcBase()); hcBusy = 0; }, ms || 1800);
  }
  function hcAnchors() {
    var zk = zr(), W = innerWidth / zk, H = innerHeight / zk, nav = document.body.classList.contains('nav-off') ? 0 : 74, s = 70;
    var bot = H - nav - s - 22;
    return [[14, bot], [W - s - 14, bot], [W - s * .55, H * .42], [-s * .45, H * .56], [W * .5 - s / 2, bot]];
  }
  function hcMove(i, instant) {
    if (!hcEl) return;
    var A = hcAnchors(); if (i == null) { var cur = hcEl._a; do { i = Math.floor(Math.random() * A.length); } while (A.length > 1 && i === cur); }
    hcEl._a = i;
    var to = A[i], dx = to[0] - hcXY[0];
    hcFace = Math.abs(dx) > 4 ? (dx > 0 ? -1 : 1) : hcFace;
    if (i === 2) hcFace = 1; if (i === 3) hcFace = -1;
    hcEl.classList.toggle('peek', i === 2 || i === 3);
    if (!instant && !RM()) { hcEl.classList.add('flying'); setTimeout(function () { if (hcEl) hcEl.classList.remove('flying'); }, 1300); }
    hcXY = to;
    hcEl.style.transform = 'translate(' + Math.round(to[0]) + 'px,' + Math.round(to[1]) + 'px)';
    hcEl.querySelector('.m-fig').style.transform = 'scaleX(' + hcFace + ')';
    hcEl.classList.toggle('bub-r', to[0] < innerWidth / zr() / 2);
  }
  function hcShow() {
    if (!hcEl) {
      hcEl = document.createElement('div'); hcEl.id = 'hdc'; hcEl.className = 'hdc';
      hcEl.innerHTML = '<div class="hc-bub" role="status"></div>' + HD.mascot(hcBase(), { size: 70, cls: 'hc-m' });
      document.body.appendChild(hcEl);
      hcAcc(hcEl); hcMove(HC.p === 'low' ? 0 : 1, true);
      requestAnimationFrame(function () { if (hcEl) hcEl.classList.add('in'); });
    }
  }
  function hcHide() { if (hcEl) { hcEl.remove(); hcEl = null; } }
  function hcRoute() {
    var h = location.hash.replace(/^#\/?/, '').split('/')[0];
    var ok = HC.p !== 'off' && HC_OK[h] && !document.body.classList.contains('has-fbar') && !document.querySelector('.sheet-bg') && !(h === '' && hcHomeVis);
    if (ok) hcShow(); else hcHide();
    if (hcEl) { HD.setMascot(hcEl.querySelector('.masc'), hcBusy ? hcEl.querySelector('.masc').getAttribute('data-state') : hcBase()); hcAcc(hcEl); }
  }
  function hcAfterRender() {
    applySkin(); hcMood();
    if (hcObs) { hcObs.disconnect(); hcObs = null; }
    var hm = document.querySelector('.home-masc');
    hcHomeVis = !!hm;
    if (hm && window.IntersectionObserver) {
      hcObs = new IntersectionObserver(function (en) { hcHomeVis = en[0].isIntersecting; hcRoute(); if (!hcHomeVis && hcEl && !RM()) { hcState('happy', 'r-flap', 1200); } }, { threshold: .1 });
      hcObs.observe(hm);
    }
    hcRoute();
  }
  // حلقه‌ی زندگی: جابه‌جایی، حرف زدن، خمیازه
  var hcNextMove = Date.now() + 9000, hcNextTalk = Date.now() + 16000, hcYawned = false;
  setInterval(function () {
    if (document.hidden) return;
    hcRoute();
    if (!hcEl) return;
    var now = Date.now(), per = { low: 70, mid: 32, high: 14 }[HC.p] || 32;
    if (now > hcNextMove && !hcBusy) { if (!RM()) hcMove(); hcNextMove = now + per * 1000 * (.7 + Math.random() * .6); }
    if (now > hcNextTalk && HC.p !== 'low' && !hcBusy) {
      var h = new Date().getHours(), k = PO.run ? (PO.run.ph === 'w' ? 'focus' : 'rest') : h < 10 && h >= 5 ? 'morning' : h >= 22 ? 'night' : null;
      hcSay(k ? hcPick(k) : HD.line(hcBase() === 'worried' ? 'worried' : 'idle', typeof streakShown === 'function' ? streakShown() : 0));
      hcNextTalk = now + per * 1700 * (.7 + Math.random() * .6);
    }
    if (!hcYawned && now - hcLastIn > 40000 && !PO.run) { hcYawned = true; hcState('sleep', null, 2600); hcSay(hcPick('yawn')); }
  }, 1000);
  var hcTaps = [], hcPress = 0, hcPressed = false;
  document.addEventListener('pointerdown', function (e) {
    hcLastIn = Date.now(); hcYawned = false;
    // نگاه به جای لمس
    document.querySelectorAll('.hdc .m-pupil, .home-masc .m-pupil').forEach(function (pu) {
      var r = pu.closest('.m-fig').getBoundingClientRect(), cx = r.left + r.width * .37, cy = r.top + r.height * .35;
      var dx = e.clientX - cx, dy = e.clientY - cy, L = Math.hypot(dx, dy) || 1, f = pu.closest('.hdc') ? hcFace : 1;
      pu.style.transform = 'translate(' + (dx / L * 4 * f).toFixed(1) + 'px,' + (dy / L * 4).toFixed(1) + 'px)';
    });
    var fig = e.target.closest && e.target.closest('.hdc .m-fig, .home-masc .m-fig, .hc-tap .m-fig');
    if (!fig) return;
    hcPressed = false; clearTimeout(hcPress);
    hcPress = setTimeout(function () { hcPressed = true; hcPet(fig.closest('.masc')); }, 600);
  }, { passive: true });
  document.addEventListener('pointerup', function () { clearTimeout(hcPress); }, { passive: true });
  document.addEventListener('click', function (e) {
    var fig = e.target.closest && e.target.closest('.hdc .m-fig, .home-masc .m-fig, .hc-tap .m-fig');
    if (!fig || hcPressed) return;
    if (fig.closest('.home-masc')) { HD.sing(['hello', 'curious', 'happy', 'call'][Math.floor(Math.random() * 4)], fig.closest('.masc')); HD.buzz('light'); hcReact(fig.closest('.masc'), 'happy', 'r-flap', ''); homeTap(); return; }
    var m = fig.closest('.masc'), now = Date.now();
    hcTaps = hcTaps.filter(function (t) { return now - t < 1400; }); hcTaps.push(now);
    HD.sfx('tap'); HD.buzz('light');
    if (hcTaps.length >= 4) { hcTaps = []; hcReact(m, 'sad', 'r-dizzy', hcPick('dizzy')); return; }
    var R = [['happy', 'r-flap'], ['celebrate', 'r-dance'], ['happy', 'r-spin'], ['thinking', null], ['happy', null]];
    var r = R[Math.floor(Math.random() * R.length)];
    hcReact(m, r[0], r[1], hcPick('tap'));
  });
  function hcReact(m, st, cls, say) {
    if (m.closest('.hdc')) { hcState(st, cls, 1900); hcSay(say); return; }
    HD.setMascot(m, st, m.querySelector('.m-bubble') ? say : null);
    if (cls) { m.classList.remove('r-spin', 'r-dance', 'r-flap', 'r-dizzy', 'r-pet'); void m.offsetWidth; m.classList.add(cls); }
    clearTimeout(m._t); m._t = setTimeout(function () { m.classList.remove('r-spin', 'r-dance', 'r-flap', 'r-dizzy', 'r-pet'); HD.setMascot(m, 'idle'); }, 1900);
  }
  function hcPet(m) {
    HD.buzz('correct');
    var fig = m.querySelector('.m-fig');
    for (var i = 0; i < 5; i++) { var hrt = document.createElement('span'); hrt.className = 'hc-heart'; hrt.textContent = '♥'; hrt.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px'); hrt.style.animationDelay = (i * .12) + 's'; fig.appendChild(hrt); setTimeout(function (x) { return function () { x.remove(); }; }(hrt), 1600); }
    hcReact(m, 'happy', 'r-pet', hcPick('pet'));
  }
  function hcCheer() { if (hcEl && !hcBusy && HC.p !== 'off') { hcState('happy', 'r-flap', 1300); if (HC.p === 'high') hcSay(hcPick('cheer'), 1800); } }
  addEventListener('resize', function () { if (hcEl) hcMove(hcEl._a, true); });

  // ===== آرایه‌یاب و نقش‌یاب =====
  var FD_KEY = 'adabiat12.finder.v1', FD = lsGet(FD_KEY) || {}; FD.a = FD.a || {}; FD.n = FD.n || {};
  var FX = null;   // جلسه‌ی جاری
  var LCOL = { 'تشبیه': 1, 'استعاره': 2, 'تشخیص': 3, 'کنایه': 4, 'تناسب': 5, 'تضاد': 6, 'جناس': 7, 'تکرار': 8 };
  function fdData() { return ADB.finder || { araye: [], naqsh: [], labels: [], roles: [] }; }
  function viewFinder() {
    var D = fdData(), na = D.araye.length, nn = D.naqsh.length;
    var da = Object.keys(FD.a).filter(function (k) { return FD.a[k].ok; }).length, dn = Object.keys(FD.n).filter(function (k) { return FD.n[k].c === FD.n[k].t; }).length;
    var html = topbar('آرایه‌یاب و نقش‌یاب', 'لمس کن، پیدا کن، یاد بگیر', '#/');
    html += '<a class="card fd-hub fd-a" href="#/fa"><div class="fd-ill">' + fdIll('a') + '</div><div class="tx"><b>آرایه‌یاب</b><span>واژه‌ها را لمس کن و آرایه‌ی پنهان را نام ببر</span><small>' + fa(da) + ' از ' + fa(na) + ' بیت کامل حل شده</small></div><span class="chev">‹</span></a>';
    html += '<a class="card fd-hub fd-n" href="#/fn"><div class="fd-ill">' + fdIll('n') + '</div><div class="tx"><b>نقش‌یاب</b><span>نقش هر واژه را روی جمله بچسبان</span><small>' + fa(dn) + ' از ' + fa(nn) + ' جمله بی‌اشتباه</small></div><span class="chev">‹</span></a>';
    html += '<div class="card fd-how"><h3 class="xh">' + ic('bulb') + 'چطور کار می‌کند؟</h3><ol><li>در آرایه‌یاب واژه‌های یک آرایه را لمس کن تا رنگی شوند، بعد نام آرایه را از پایین بزن.</li><li>در نقش‌یاب روی هر واژه بزن و نقشش را انتخاب کن؛ آخر سر «بررسی» را بزن.</li><li>ذره‌بین یک سرنخ می‌دهد ولی امتیاز آن مورد نصف می‌شود.</li></ol><p class="muted">همه‌ی بیت‌ها و جمله‌ها از خودِ کتاب فارسی ۳ است (ستایش تا نیایش). ⚠️ برچسب آرایه‌ها و نقش‌ها را هدهد زده؛ اگر جایی با نظر دبیرت فرق داشت، حرف دبیرت مقدم است.</p></div>';
    render(html);
  }
  function fdIll(k) {
    return k === 'a' ? '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="14" width="24" height="12" rx="6" fill="var(--plum-soft)"/><rect x="32" y="14" width="28" height="12" rx="6" fill="var(--plum)"/><rect x="4" y="34" width="30" height="12" rx="6" fill="var(--saffron)"/><rect x="38" y="34" width="22" height="12" rx="6" fill="var(--bg2)"/><circle cx="46" cy="46" r="9" fill="none" stroke="var(--ink)" stroke-width="3.5"/><path d="M52 52l7 7" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="12" width="16" height="12" rx="5" fill="var(--teal)"/><rect x="24" y="12" width="16" height="12" rx="5" fill="var(--saffron)"/><rect x="44" y="12" width="16" height="12" rx="5" fill="var(--plum)"/><path d="M12 28v10M32 28v10M52 28v10" stroke="var(--ink3)" stroke-width="3" stroke-linecap="round"/><rect x="2" y="40" width="20" height="10" rx="5" fill="var(--bg2)"/><rect x="22" y="40" width="20" height="10" rx="5" fill="var(--bg2)"/><rect x="42" y="40" width="20" height="10" rx="5" fill="var(--bg2)"/></svg>';
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fdStart(kind) {
    var D = fdData(), list = kind === 'a' ? D.araye : D.naqsh, st = kind === 'a' ? FD.a : FD.n;
    // اول نادیده‌ها و ناقص‌ها، بعد بقیه
    var fresh = shuffle(list.filter(function (x) { var r = st[x.id]; return !r || (kind === 'a' ? !r.ok : r.c !== r.t); })), old = shuffle(list.filter(function (x) { return fresh.indexOf(x) < 0; }));
    FX = { k: kind, items: fresh.concat(old).slice(0, 5), i: 0, xp: 0, ok: 0 };
    fdItem();
  }
  function fdItem() {
    var it = FX.items[FX.i];
    if (FX.k === 'a') FX.cur = { toks: it.m.map(function (m) { return m.split(' ').map(function (t) { return t.replace(/_/g, ' '); }); }), sel: [], found: [], miss: 0, hint: {}, shown: false };
    else FX.cur = { set: {}, act: -1, checked: false };
  }
  function viewFA() {
    if (!FX || FX.k !== 'a') fdStart('a');
    if (FX.i >= FX.items.length) return fdDone();
    var it = FX.items[FX.i], C = FX.cur, D = fdData(), n = 0, done = C.found.length === it.x.length || C.shown;
    var html = topbar('آرایه‌یاب', 'بیت ' + fa(FX.i + 1) + ' از ' + fa(FX.items.length), '#/finder');
    html += '<div class="fd-prog"><i style="width:' + (FX.i / FX.items.length * 100) + '%"></i></div>';
    html += '<div class="card fd-card"><div class="fd-goal">' + (done ? ic('check') + 'همه‌ی آرایه‌ها پیدا شد' : ic('search') + fa(it.x.length) + ' آرایه در این بیت پنهان است · ' + fa(C.found.length) + ' پیدا شد') + '</div>';
    html += '<div class="fd-bayt">' + C.toks.map(function (row) {
      return '<div class="fd-m">' + row.map(function (t) {
        var idx = n++, f = C.found.filter(function (g) { return g.idx.indexOf(idx) >= 0; }), cl = 'fd-t';
        if (C.sel.indexOf(idx) >= 0) cl += ' sel';
        if (f.length) cl += ' got c' + LCOL[it.x[f[f.length - 1].x].t];
        if (C.hint[idx]) cl += ' hint';
        return '<button type="button" class="' + cl + '" data-act="fa-tok" data-i="' + idx + '"' + (done ? ' disabled' : '') + '>' + esc(t) + (f.length ? '<small>' + f.map(function (g) { return esc(it.x[g.x].t); }).join('، ') + '</small>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('') + '</div><div class="fd-src">' + esc(it.src) + '</div></div>';
    if (!done) {
      html += '<div class="fd-pal' + (C.sel.length ? ' on' : '') + '"><small>' + (C.sel.length ? 'این واژه‌ها کدام آرایه‌اند؟' : 'اول واژه‌های یک آرایه را لمس کن') + '</small><div>' + D.labels.map(function (l) { return '<button type="button" class="lb c' + LCOL[l] + '" data-act="fa-lab" data-v="' + esc(l) + '"' + (C.sel.length ? '' : ' disabled') + '>' + esc(l) + '</button>'; }).join('') + '</div></div>';
      html += '<div class="fd-tools"><button type="button" class="btn ghost pill" data-act="fa-hint">' + ic('search') + 'ذره‌بین</button><button type="button" class="btn ghost pill" data-act="fa-clear"' + (C.sel.length ? '' : ' disabled') + '>پاک کردن انتخاب</button><button type="button" class="btn ghost pill" data-act="fa-show">نشانم بده</button></div>';
    }
    if (C.found.length || C.shown) {
      html += '<div class="section-title">' + ic('compass') + 'آرایه‌ها</div><div class="card fd-ex">' + it.x.map(function (x, xi) {
        var got = C.found.some(function (g) { return g.x === xi; });
        if (!got && !C.shown) return '';
        return '<div class="fx-row"><span class="lb c' + LCOL[x.t] + '">' + esc(x.t) + '</span><p>' + (got ? '' : '<b class="fx-miss">پیدا نکردی: </b>') + esc(x.s) + '</p></div>';
      }).join('') + '</div>';
    }
    if (done) html += noteBox('fa:' + it.id, { q: it.m.join(' / ').replace(/_/g, ' '), src: 'آرایه‌یاب · ' + it.src, h: '#/finder' }) + '<button class="btn mt" data-act="fd-next">' + (FX.i + 1 >= FX.items.length ? 'دیدن نتیجه' : 'بیت بعدی') + '</button>';
    render(html);
  }
  function faMatch(it, C, lab) {
    var words = C.sel.map(function (i) { return faTok(C, i); });
    var res = { ok: -1, near: false };
    it.x.forEach(function (x, xi) {
      if (res.ok >= 0 || x.t !== lab || C.found.some(function (g) { return g.x === xi; })) return;
      var pool = x.k.concat(x.w), need = x.k.slice(), extra = false;
      words.forEach(function (w) { var a = need.indexOf(w); if (a >= 0) { need.splice(a, 1); var b = pool.indexOf(w); pool.splice(b, 1); } else { var c = pool.indexOf(w); if (c >= 0) pool.splice(c, 1); else extra = true; } });
      if (!need.length && !extra) res.ok = xi;
      else if (x.k.some(function (k) { return words.indexOf(k) >= 0; })) res.near = true;
    });
    return res;
  }
  function faTok(C, i) { var flat = [].concat.apply([], C.toks); return flat[i]; }
  function faLabel(lab) {
    var it = FX.items[FX.i], C = FX.cur, r = faMatch(it, C, lab);
    if (r.ok >= 0) {
      var x = it.x[r.ok], pts = C.hint[r.ok + 'x'] ? 2 : 4;
      C.found.push({ x: r.ok, idx: C.sel.slice() }); C.sel = [];
      FX.xp += pts; HD.sfx('correct'); HD.buzz('correct');
      if (C.found.length === it.x.length) { finishFA(true); HD.sfx('fanfare'); }
      viewFA(); toast('درست! ' + x.t + ' · +' + fa(pts));
      return;
    }
    C.miss++; HD.sfx('wrong'); HD.buzz('wrong');
    var tried = it.x.some(function (x) { return x.t === lab && !C.found.some(function (g) { return it.x[g.x] === x; }); });
    toast(r.near ? 'نزدیک شدی! واژه‌ها را کم یا زیاد کن' : tried ? '«' + lab + '» این‌جاست، ولی نه با این واژه‌ها' : 'این واژه‌ها «' + lab + '» نیستند');
    var pal = document.querySelector('.fd-bayt'); if (pal && !RM()) { pal.classList.remove('shake'); void pal.offsetWidth; pal.classList.add('shake'); }
  }
  function finishFA(ok) {
    var it = FX.items[FX.i], C = FX.cur;
    var prev = FD.a[it.id] || {}; FD.a[it.id] = { ok: !!(ok && !C.shown) || prev.ok, at: Date.now() }; lsSet(FD_KEY, FD);
    if (ok && !C.shown) FX.ok++;
  }
  function faHint() {
    var it = FX.items[FX.i], C = FX.cur, flat = [].concat.apply([], C.toks);
    var xi = -1; it.x.some(function (x, i) { if (!C.found.some(function (g) { return g.x === i; })) { xi = i; return true; } return false; });
    if (xi < 0) return;
    var w = it.x[xi].k[0], idx = flat.indexOf(w);
    C.hint = {}; C.hint[idx] = 1; C.hint[xi + 'x'] = 1;
    viewFA(); toast('سرنخ: یکی از واژه‌های «' + it.x[xi].t + '» می‌درخشد');
  }
  function viewFN() {
    if (!FX || FX.k !== 'n') fdStart('n');
    if (FX.i >= FX.items.length) return fdDone();
    var it = FX.items[FX.i], C = FX.cur, D = fdData();
    var need = it.w.filter(function (w) { return w[1] !== '-'; }).length, set = Object.keys(C.set).length;
    var html = topbar('نقش‌یاب', 'جمله‌ی ' + fa(FX.i + 1) + ' از ' + fa(FX.items.length), '#/finder');
    html += '<div class="fd-prog"><i style="width:' + (FX.i / FX.items.length * 100) + '%"></i></div>';
    html += '<div class="card fd-card"><div class="fd-goal">' + (C.checked ? ic('check') + fa(C.score) + ' از ' + fa(need) + ' نقش درست' : ic('target') + 'نقش ' + fa(need) + ' واژه را مشخص کن · ' + fa(set) + ' انجام شد') + '</div><div class="fd-sent">' +
      it.w.map(function (w, i) {
        if (w[1] === '-') return '<span class="fn-t x">' + esc(w[0]) + '</span>';
        var r = C.set[i], cl = 'fn-t' + (C.act === i ? ' act' : '') + (r ? ' has' : '');
        if (C.checked) cl += w[1].split('/').indexOf(r) >= 0 ? ' ok' : ' no';
        return '<button type="button" class="' + cl + '" data-act="fn-tok" data-i="' + i + '"' + (C.checked ? ' disabled' : '') + '><b>' + esc(w[0]) + '</b><small>' + (r ? esc(r) : '؟') + (C.checked && w[1].split('/').indexOf(r) < 0 ? '<em>' + esc(w[1].split('/')[0]) + '</em>' : '') + '</small></button>';
      }).join('') + '</div></div>';
    if (!C.checked) {
      html += '<div class="fd-pal' + (C.act >= 0 ? ' on' : '') + '"><small>' + (C.act >= 0 ? 'نقش «' + esc(it.w[C.act][0]) + '» چیست؟' : 'روی یک واژه بزن') + '</small><div>' + D.roles.map(function (r) { return '<button type="button" class="lb r" data-act="fn-role" data-v="' + esc(r) + '"' + (C.act >= 0 ? '' : ' disabled') + '>' + esc(r) + '</button>'; }).join('') + '</div></div>';
      html += '<button class="btn mt" data-act="fn-check"' + (set < need ? ' disabled' : '') + '>بررسی</button>';
    } else {
      html += '<div class="card fd-ex"><p>' + esc(it.s) + '</p></div>' + noteBox('fn:' + it.id, { q: it.w.map(function (w) { return w[0]; }).join(' '), src: 'نقش‌یاب', h: '#/finder' }) +
        '<button class="btn mt" data-act="fd-next">' + (FX.i + 1 >= FX.items.length ? 'دیدن نتیجه' : 'جمله‌ی بعدی') + '</button>';
    }
    render(html);
  }
  function fnCheck() {
    var it = FX.items[FX.i], C = FX.cur, sc = 0, t = 0;
    it.w.forEach(function (w, i) { if (w[1] === '-') return; t++; if (w[1].split('/').indexOf(C.set[i]) >= 0) sc++; });
    C.checked = true; C.score = sc; FX.xp += sc * 2; if (sc === t) FX.ok++;
    var prev = FD.n[it.id]; if (!prev || sc >= prev.c) FD.n[it.id] = { c: sc, t: t, at: Date.now() }; lsSet(FD_KEY, FD);
    if (sc === t) { HD.sfx('fanfare'); HD.buzz('combo'); } else { HD.sfx(sc >= t / 2 ? 'correct' : 'wrong'); }
    viewFN();
  }
  function fdDone() {
    var k = FX.k, xp = FX.xp;
    if (xp && !FX.paid) { FX.paid = 1; addXP(xp); }
    var html = topbar(k === 'a' ? 'آرایه‌یاب' : 'نقش‌یاب', 'نتیجه‌ی جلسه', '#/finder');
    html += '<div class="celeb"><div class="celeb-hero">' + HD.mascot(FX.ok >= FX.items.length - 1 ? 'celebrate' : 'happy', { size: 120, cls: 'hc-tap', say: esc(FX.ok === FX.items.length ? 'همه رو بی‌نقص حل کردی!' : 'آفرین! ' + fa(FX.ok) + ' مورد بی‌اشتباه') }) + '</div>' +
      '<div class="st-tiles"><div class="card"><b>' + fa(FX.ok) + '/' + fa(FX.items.length) + '</b><span>بی‌اشتباه</span></div><div class="card"><b>+' + fa(xp) + '</b><span>امتیاز</span></div></div></div>' +
      '<div class="actions two"><button class="btn" data-act="fd-again" data-v="' + k + '">یک دور دیگر</button><a class="btn secondary" href="#/finder">برگشت</a></div>';
    render(html);
  }

  // ===== میدان رقابت =====
  var AR_KEY = 'adabiat12.arena.v1', AR = lsGet(AR_KEY) || {}; AR.played = AR.played || 0; AR.wins = AR.wins || 0; AR.streak = AR.streak || 0; AR.hist = AR.hist || [];
  AR.mode = AR.mode || 'race'; AR.n = AR.n || 10; AR.topic = AR.topic || 'all'; AR.unit = AR.unit || 'all'; AR.tp = AR.tp || 'all';
  var BIRDS = [
    { id: 'kabk', n: 'کبک', e: '🐦', c: '#C9A27E', say: ['قدم‌به‌قدم میام!', 'منم دارم یاد می‌گیرم'] },
    { id: 'kabootar', n: 'کبوتر', e: '🕊️', c: '#9FB4D9', say: ['آروم و پیوسته', 'نامه‌م رو رسوندم، جوابم رو هم!'] },
    { id: 'jogd', n: 'جغد', e: '🦉', c: '#8C7A6B', say: ['شب‌ها درس خوندم', 'هوم… این یکی رو بلد بودم'] },
    { id: 'tooti', n: 'طوطی', e: '🦜', c: '#3BA55C', say: ['من حفظش بودم!', 'تکرار کن، تکرار کن!'] },
    { id: 'bolbol', n: 'بلبل', e: '🐤', c: '#E6A23C', say: ['گل من کجاست؟ آهان، جواب!', 'با عشق جواب دادم'] },
    { id: 'tavoos', n: 'طاووس', e: '🦚', c: '#2E8CA8', say: ['دیدی چقدر زیبا جواب دادم؟', 'به پرهام نگاه کن!'] },
    { id: 'baz', n: 'باز', e: '🦅', c: '#7A5230', say: ['تیز و سریع!', 'شکار بعدی؟'] },
    { id: 'simorgh', n: 'سیمرغ', e: '✨', c: '#B04FC9', say: ['از قاف آمده‌ام', 'سی مرغ باید باشی تا مرا ببری', 'هنوز راه داری'] }
  ];
  var TOPICS = [['all', 'همه'], ['dastur', 'دستور'], ['araye', 'آرایه'], ['vazhe', 'واژه'], ['imla', 'املا'], ['mani', 'معنی'], ['mafhoum', 'مفهوم'], ['tarikh', 'تاریخ ادبیات']];
  function arSkill() {
    var p = S.answered >= 20 ? S.correct / S.answered : null;
    var pl = PL && PL.attempts && PL.attempts.length ? PL.attempts[PL.attempts.length - 1] : null, pp = null;
    try { if (pl) pp = pAnalyze(pl).wpct / 100; } catch (e) { }
    var v = p != null && pp != null ? p * .6 + pp * .4 : p != null ? p : pp != null ? pp : .55;
    return Math.max(.3, Math.min(.95, v));
  }
  function arAce(p) { var lv = hcLv(); return p >= .85 || lv >= 5 ? 'simorgh' : p >= .7 ? 'baz' : 'tavoos'; }
  function bird(id) { return BIRDS.filter(function (b) { return b.id === id; })[0]; }
  function arRivals(mode) {
    var p = arSkill(), ace = bird(arAce(p)), rs = [{ b: ace, p: 1, ace: true, lo: 2.5, hi: 7 }];
    if (mode === 'race') {
      var ai = BIRDS.indexOf(ace), pool = shuffle(BIRDS.slice(0, ai)).slice(0, 2);
      rs.push({ b: pool[0], p: Math.min(.93, p + .06), lo: 4, hi: 13 });
      rs.push({ b: pool[1], p: Math.max(.25, p - .14), lo: 5, hi: 16 });
    }
    return rs.map(function (r) { return { b: r.b, p: r.p, ace: !!r.ace, lo: r.lo, hi: r.hi, score: 0, ans: [], t: 0 }; });
  }
  // ۲.۹: سؤال‌های میدان از تمرین‌های «درس‌به‌درس»؛ فقط درسک‌های باز (مرحله‌به‌مرحله)، فقط تستی
  function arSolve(q, ord) {
    var D = '۰۱۲۳۴', s = Array.isArray(q.s) ? q.s.join(' ') : String(q.s || '');
    return s.replace(/(گزینه(?:\u200c|\s)?(?:ی|ٔ)?\s*)([۱-۴1-4])(?![0-9۰-۹])/g, function (m, pre, d) { var n = D.indexOf(d); if (n < 0) n = +d; var pos = ord.indexOf(n - 1); return pos < 0 ? m : pre + LETTERS[pos]; });
  }
  function arUnits() { return (ADB.content.dars ? ADB.content.dars.units : []).map(function (u) { return { u: u, open: u.topics.filter(topicOpen) }; }); }
  function arPool() {
    var out = [];
    arUnits().forEach(function (x) {
      if (AR.unit !== 'all' && x.u.id !== AR.unit) return;
      x.open.forEach(function (t) {
        if (AR.unit !== 'all' && AR.tp !== 'all' && t.id !== AR.tp) return;
        t.questions.forEach(function (q) { if (q.t === 'mc' && q.o && q.o.length === 4) out.push({ q: q, key: q.id, set: x.u.title + ' · ' + t.title }); });
      });
    });
    return out;
  }
  var A = null, arTick = 0;
  var AR_T = 20;
  function arStart() {
    var pool = arPool(); if (!pool.length) { toast('این مبحث هنوز سؤال بازی ندارد'); return; }
    var qs = shuffle(pool).slice(0, AR.n).map(function (x) { return { q: x.q, key: x.key, set: x.set, ord: shuffle([0, 1, 2, 3]) }; });
    A = { mode: AR.mode, n: qs.length, qs: qs, i: 0, me: { score: 0, ans: [], t: 0 }, rv: arRivals(AR.mode), phase: 'q', t0: 0 };
    go('#/arun');
  }
  function arBeginQ() {
    A.phase = 'q'; A.t0 = Date.now(); A.pick = null;
    A.rv.forEach(function (r) { r.at = (r.lo + Math.random() * (r.hi - r.lo)) * 1000; r.done = false; });
    clearInterval(arTick); arTick = setInterval(arLoop, 200);
  }
  function arLoop() {
    if (!A || A.phase !== 'q' || location.hash !== '#/arun') { clearInterval(arTick); return; }
    var el = Date.now() - A.t0, left = Math.max(0, AR_T * 1000 - el);
    var tb = $('#ar-tbar'); if (tb) tb.style.transform = 'scaleX(' + (left / (AR_T * 1000)).toFixed(3) + ')';
    var tt = $('#ar-tt'); if (tt) tt.textContent = fa(Math.ceil(left / 1000));
    A.rv.forEach(function (r, i) { if (!r.done && el >= r.at) { r.done = true; var d = $('#ar-st' + i); if (d) { d.className = 'ar-st done'; d.textContent = 'جواب داد'; } } });
    if (left <= 0) arAnswer(-1);
  }
  function arAnswer(oi) {
    if (!A || A.phase !== 'q') return;
    clearInterval(arTick);
    var Qx = A.qs[A.i], q = Qx.q, el = Math.min(AR_T * 1000, Date.now() - A.t0), ok = oi >= 0 && Qx.ord[oi] === q.a;
    A.phase = 'r'; A.pick = oi;
    A.me.ans.push(oi < 0 ? -1 : Qx.ord[oi]); A.me.t += el; if (ok) A.me.score++;
    var last = A.i === A.n - 1, perfect = A.me.score === A.i + 1;
    A.rv.forEach(function (r) {
      var rok;
      if (r.ace) rok = !(last && perfect);                       // قانون میدان: حریف برتر فقط وقتی می‌بازد که همه‌ی جواب‌های تو درست باشد
      else { var lv = { 1: 0, 2: .05, 3: .1 }[q.level || 2] || 0; rok = Math.random() < r.p - lv; }
      r.ans.push(rok); if (rok) r.score++; r.t += Math.min(r.at, AR_T * 1000);
    });
    if (ok) { HD.sfx('correct'); HD.buzz('correct'); } else { HD.sfx('wrong'); HD.buzz('wrong'); }
    rxNote(ok);
    var who = A.rv[Math.floor(Math.random() * A.rv.length)];
    A.react = { i: A.rv.indexOf(who), t: last && perfect && who.ace ? 'وای! این یکی از دستم رفت…' : who.ans[A.i] ? who.b.say[Math.floor(Math.random() * who.b.say.length)] : 'اِ… این رو اشتباه زدم' };
    viewArun();
  }
  function arLanes() {
    var rows = [{ me: 1, n: profName() && PROF.first ? PROF.first : 'تو', score: A.me.score }].concat(A.rv.map(function (r, i) { return { r: r, i: i, n: r.b.n, score: r.score }; }));
    return '<div class="ar-lanes">' + rows.map(function (x) {
      var pct = x.score / A.n * 100, st = '';
      if (!x.me) {
        if (A.phase === 'q') st = '<span class="ar-st' + (x.r.done ? ' done' : '') + '" id="ar-st' + x.i + '">' + (x.r.done ? 'جواب داد' : 'در حال فکر…') + '</span>';
        else st = '<span class="ar-st ' + (x.r.ans[A.i] ? 'ok' : 'no') + '">' + (x.r.ans[A.i] ? '✓ درست' : '✗ غلط') + '</span>';
      } else if (A.phase === 'r') st = '<span class="ar-st ' + (A.me.ans[A.i] === A.qs[A.i].q.a ? 'ok' : 'no') + '">' + (A.me.ans[A.i] === A.qs[A.i].q.a ? '✓ درست' : A.pick < 0 ? '⏱ وقت تمام' : '✗ غلط') + '</span>';
      return '<div class="ar-lane' + (x.me ? ' me' : '') + (x.r && x.r.ace ? ' ace' : '') + '"><span class="ar-av" style="' + (x.me ? '' : '--bc:' + x.r.b.c) + '">' + (x.me ? HD.mascot('idle', { size: 30 }) : x.r.b.e) + '</span>' +
        '<span class="ar-info"><b>' + esc(x.n) + (x.r && x.r.ace ? ' <i>حریف برتر</i>' : '') + '</b><span class="ar-track"><i style="width:' + pct + '%"></i></span></span><span class="ar-sc">' + fa(x.score) + '</span>' + st +
        (A.phase === 'r' && A.react && !x.me && A.react.i === x.i ? '<span class="ar-say">' + esc(A.react.t) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function viewArun() {
    if (!A) return go('#/arena');
    if (A.i >= A.n) return go('#/ares');
    var Qx = A.qs[A.i], q = Qx.q, r = A.phase === 'r';
    var html = '<div class="ar-top"><button type="button" class="icon-btn" data-act="ar-quit" aria-label="خروج">' + ic('x') + '</button><b>' + (A.mode === 'duel' ? 'دوئل' : 'مسابقه‌ی پرندگان') + '</b><span>سؤال ' + fa(A.i + 1) + ' از ' + fa(A.n) + '</span></div>';
    html += arLanes();
    html += '<div class="card ar-q">' + (r ? '' : '<div class="ar-timer"><i id="ar-tbar"></i><span id="ar-tt">' + fa(AR_T) + '</span></div>') + '<div class="qtext">' + rich(stemPrep ? stemPrep(q.q) : q.q) + '</div><div class="opts' + (r ? ' locked' : '') + '" id="ar-opts">' +
      Qx.ord.map(function (o, i) { var cl = 'opt'; if (r) { if (o === q.a) cl += ' correct'; else if (i === A.pick) cl += ' wrong'; } return '<button type="button" class="' + cl + '" data-act="ar-pick" data-o="' + i + '"><span class="opt-l">' + LETTERS[i] + '</span><span class="opt-t">' + inline(q.o[o]) + '</span></button>'; }).join('') + '</div></div>';
    if (r) html += '<details class="card ar-sol"><summary>' + ic('compass') + 'پاسخ تشریحی</summary><p>' + inline(arSolve(q, Qx.ord)) + '</p>' + noteBox('ar:' + Qx.key, { q: qShort(q.q), src: 'میدان رقابت · ' + Qx.set, h: '#/arena' }) + '</details>' +
      '<button class="btn mt" data-act="ar-next">' + (A.i + 1 >= A.n ? 'دیدن نتیجه' : 'سؤال بعدی') + '</button>';
    render(html);
    if (!r) arBeginQ();
  }
  function arRank() {
    // تساوی با حریف عادی به نفع تو؛ برای جلو زدن از حریف برتر باید امتیازت بیشتر باشد
    var all = [{ me: 1, s: A.me.score, t: A.me.t }].concat(A.rv.map(function (r) { return { r: r, s: r.score, t: r.t }; }));
    all.sort(function (a, b) { if (b.s !== a.s) return b.s - a.s; if (a.me && b.r && b.r.ace) return 1; if (b.me && a.r && a.r.ace) return -1; if (a.me) return -1; if (b.me) return 1; return a.t - b.t; });
    return all;
  }
  function viewAres() {
    if (!A) return go('#/arena');
    var all = arRank(), rank = all.findIndex(function (x) { return x.me; }) + 1, win = rank === 1, ace = A.rv[0];
    if (!A.saved) {
      A.saved = 1; AR.played++; if (win) { AR.wins++; AR.streak++; } else AR.streak = 0;
      AR.best = Math.max(AR.best || 0, AR.streak);
      AR.hist.push({ d: Date.now(), mode: A.mode, n: A.n, cor: A.me.score, rank: rank, of: all.length, ace: ace.b.id }); if (AR.hist.length > 60) AR.hist.shift();
      lsSet(AR_KEY, AR);
      A.xp = win ? 30 + A.n * 2 : [0, 0, 12, 8, 5][rank] || 5;
      A.xp += A.me.score; addXP(A.xp);
      if (win) { HD.sfx('fanfare'); HD.buzz('celebrate'); }
    }
    var html = topbar('نتیجه‌ی ' + (A.mode === 'duel' ? 'دوئل' : 'مسابقه'), fa(A.me.score) + ' از ' + fa(A.n) + ' درست', '#/arena');
    html += '<div class="celeb"><div class="celeb-hero">' + HD.mascot(win ? 'celebrate' : 'thinking', { size: 120, cls: 'hc-tap', say: esc(win ? 'همه رو درست زدی و ' + ace.b.n + ' رو بردی! 🏆' : 'برای بردن ' + ace.b.n + ' باید همه‌ی سؤال‌ها رو درست بزنی؛ این بار ' + fa(A.me.score) + ' از ' + fa(A.n)) }) + '</div></div>';
    html += '<div class="card ar-pod">' + all.map(function (x, i) {
      return '<div class="pod' + (x.me ? ' me' : '') + '"><span class="pod-r">' + fa(i + 1) + '</span><span class="ar-av" style="' + (x.me ? '' : '--bc:' + x.r.b.c) + '">' + (x.me ? HD.mascot('happy', { size: 30 }) : x.r.b.e) + '</span><b>' + esc(x.me ? 'تو' : x.r.b.n) + '</b><span class="pod-s">' + fa(x.s) + ' از ' + fa(A.n) + '</span></div>';
    }).join('') + '</div>';
    html += '<div class="st-tiles"><div class="card"><b>+' + fa(A.xp) + '</b><span>امتیاز</span></div><div class="card"><b>' + fa(AR.wins) + '</b><span>کل بردها</span></div><div class="card"><b>' + fa(AR.streak) + '</b><span>برد پیاپی</span></div></div>';
    html += '<div class="actions two"><button class="btn" data-act="ar-again">↻ انتقام / دوباره</button><a class="btn secondary" href="#/arena">میدان</a></div>';
    html += '<div class="section-title">' + ic('review') + 'پاسخ‌نامه</div>' + A.qs.map(function (Qx, i) {
      var q = Qx.q, mine = A.me.ans[i], ok = mine === q.a;
      return '<details class="card ar-sol"><summary><span class="xs ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✗') + '</span>' + fa(i + 1) + '. ' + esc(qShort(q.q).slice(0, 70)) + '</summary><p><b>پاسخ درست:</b> ' + inline(q.o[q.a]) + (ok || mine < 0 ? '' : '<br><b>پاسخ تو:</b> ' + inline(q.o[mine])) + '</p><p>' + inline(arSolve(q, Qx.ord)) + '</p>' + noteBox('ar:' + Qx.key, { q: qShort(q.q), src: 'میدان رقابت · ' + Qx.set, h: '#/arena' }) + '</details>';
    }).join('');
    render(html);
  }
  function viewArena() {
    var p = arSkill(), ace = bird(arAce(p));
    var html = topbar('میدان رقابت', 'دوئل و مسابقه با پرندگان منطق‌الطیر', '#/');
    html += '<div class="card ar-hero"><div class="ar-vs"><span class="hc-tap">' + HD.mascot('happy', { size: 76 }) + '</span><b>VS</b><span class="ar-av big" style="--bc:' + ace.c + '">' + ace.e + '</span></div>' +
      '<p class="ar-ace">حریف برترت: <b>' + esc(ace.n) + '</b> · یک پله بالاتر از سطح تو</p><p class="ar-rule">' + ic('crown') + 'قانون میدان: فقط وقتی اول می‌شوی که <b>همه‌ی سؤال‌ها را درست</b> جواب بدهی.</p></div>';
    html += '<div class="section-title">نوع رقابت</div><div class="seg st-seg"><button data-act="ar-set" data-k="mode" data-v="duel" class="' + (AR.mode === 'duel' ? 'on' : '') + '">دوئل دونفره</button><button data-act="ar-set" data-k="mode" data-v="race" class="' + (AR.mode === 'race' ? 'on' : '') + '">مسابقه‌ی پرندگان</button></div>' +
      '<p class="muted ar-desc">' + (AR.mode === 'duel' ? 'تو و ' + esc(ace.n) + '، رودررو.' : 'تو، ' + esc(ace.n) + ' و دو پرنده‌ی هم‌سطح تو؛ هر جواب درست یک قدم جلو.') + ' هر سؤال ' + fa(AR_T) + ' ثانیه وقت دارد.</p>';
    html += '<div class="section-title">تعداد سؤال</div><div class="seg st-seg">' + [5, 10, 15].map(function (n) { return '<button data-act="ar-set" data-k="n" data-v="' + n + '" class="' + (AR.n === n ? 'on' : '') + '">' + fa(n) + ' سؤال</button>'; }).join('') + '</div>';
    var us = arUnits(), cu = us.filter(function (x) { return x.u.id === AR.unit; })[0];
    if (AR.unit !== 'all' && (!cu || !cu.open.length)) { AR.unit = 'all'; AR.tp = 'all'; cu = null; }
    html += '<div class="section-title">درس <span class="count">سؤال‌ها از تمرین‌های درس‌به‌درس</span></div><div class="po-tags ar-topics">' +
      '<button type="button" class="' + (AR.unit === 'all' ? 'on' : '') + '" data-act="ar-set" data-k="unit" data-v="all">همه‌ی درس‌های باز</button>' +
      us.map(function (x) { var lk = !x.open.length; return '<button type="button" class="' + (AR.unit === x.u.id ? 'on' : '') + (lk ? ' lk' : '') + '" data-act="' + (lk ? 'ar-lock' : 'ar-set') + '" data-k="unit" data-v="' + x.u.id + '">' + (lk ? '🔒 ' : '') + esc(x.u.title.replace(/:.*/, '')) + '</button>'; }).join('') + '</div>';
    if (cu) {
      html += '<div class="section-title">مبحث <span class="count">' + esc(cu.u.title) + '</span></div><div class="po-tags ar-topics">' +
        '<button type="button" class="' + (AR.tp === 'all' ? 'on' : '') + '" data-act="ar-set" data-k="tp" data-v="all">همه‌ی مبحث‌های باز</button>' +
        cu.u.topics.map(function (t) { var lk = !topicOpen(t); return '<button type="button" class="' + (AR.tp === t.id ? 'on' : '') + (lk ? ' lk' : '') + '" data-act="' + (lk ? 'ar-lock' : 'ar-set') + '" data-k="tp" data-v="' + t.id + '">' + (lk ? '🔒 ' : '') + esc(t.title) + '</button>'; }).join('') + '</div>';
    }
    var pn = arPool().length;
    html += '<p class="muted ar-desc">' + fa(pn) + ' سؤال تستی در این انتخاب' + (pn < AR.n ? '؛ رقابت با همین ' + fa(pn) + ' سؤال برگزار می‌شود' : '') + '. با باز شدن درسک‌های تازه، سؤال‌های بیشتری به میدان می‌آیند.</p>';
    html += '<button class="btn mt ar-go" data-act="ar-start">' + ic('flame') + 'شروع رقابت</button>';
    if (AR.played) {
      html += '<div class="st-tiles mt"><div class="card"><b>' + fa(AR.played) + '</b><span>بازی</span></div><div class="card"><b>' + fa(AR.wins) + '</b><span>برد</span></div><div class="card"><b>' + fa(AR.best || 0) + '</b><span>بهترین برد پیاپی</span></div></div>';
      html += '<div class="card st-list">' + AR.hist.slice(-5).reverse().map(function (h) {
        var b = bird(h.ace) || BIRDS[0];
        return '<div class="sl"><span class="sl-ic ar-mini" style="--bc:' + b.c + '">' + b.e + '</span><span class="sl-t"><b>' + (h.mode === 'duel' ? 'دوئل با ' : 'مسابقه با ') + esc(b.n) + '</b><small>' + jDay(h.d) + ' · ' + hm(h.d) + '</small></span><span class="sl-d">' + (h.rank === 1 ? '🏆 برد' : 'رتبه‌ی ' + fa(h.rank)) + ' · ' + fa(h.cor) + '/' + fa(h.n) + '</span></div>';
      }).join('') + '</div>';
    }
    html += '<p class="muted center st-note">حریف‌ها مجازی‌اند و سطحشان از روی دقت پاسخ‌های خودت تنظیم می‌شود.</p>';
    render(html);
  }
  window.HDT = { arena: function () { return A; }, rank: function () { return arRank(); } };   // برای آزمون خودکار
  function act280(act, el) {
    switch (act) {
      case 'fa-tok': { var C = FX.cur, i = +el.dataset.i, k = C.sel.indexOf(i); if (k >= 0) C.sel.splice(k, 1); else C.sel.push(i); HD.sfx('tap'); viewFA(); return true; }
      case 'fa-lab': faLabel(el.dataset.v); return true;
      case 'fa-clear': FX.cur.sel = []; viewFA(); return true;
      case 'fa-hint': faHint(); return true;
      case 'fa-show': FX.cur.shown = true; FX.cur.sel = []; finishFA(false); viewFA(); return true;
      case 'fn-tok': FX.cur.act = +el.dataset.i; HD.sfx('tap'); viewFN(); return true;
      case 'fn-role': {
        var C2 = FX.cur, it = FX.items[FX.i]; if (C2.act < 0) return true;
        C2.set[C2.act] = el.dataset.v; HD.sfx('tap');
        var nx = -1; for (var j = 1; j <= it.w.length; j++) { var c = (C2.act + j) % it.w.length; if (it.w[c][1] !== '-' && !C2.set[c]) { nx = c; break; } }
        C2.act = nx; viewFN(); return true;
      }
      case 'fn-check': fnCheck(); return true;
      case 'fd-next': FX.i++; if (FX.i < FX.items.length) fdItem(); (FX.k === 'a' ? viewFA : viewFN)(); return true;
      case 'fd-again': FX = null; fdStart(el.dataset.v); (el.dataset.v === 'a' ? viewFA : viewFN)(); return true;
      case 'ar-set': { var key = el.dataset.k, v = el.dataset.v; AR[key] = key === 'n' ? +v : v; if (key === 'unit') AR.tp = 'all'; lsSet(AR_KEY, AR); viewArena(); return true; }
      case 'ar-lock': toast('این بخش هنوز قفل است؛ درسک‌هایش را در «درس‌به‌درس» باز کن', '🔒'); return true;
      case 'ar-start': case 'ar-again': arStart(); return true;
      case 'ar-pick': arAnswer(+el.dataset.o); return true;
      case 'ar-next': A.i++; A.phase = 'q'; viewArun(); return true;
      case 'ar-quit':
        sheet('<h3>از رقابت بیرون می‌روی؟</h3><p class="muted">این بازی نیمه‌کاره حساب نمی‌شود و امتیازی هم نمی‌گیری.</p><div class="actions"><button class="btn bad" data-act="ar-quit-go">بله، خروج</button><button class="btn secondary" data-act="close">ادامه می‌دهم</button></div>');
        return true;
      case 'ar-quit-go': closeSheet(); clearInterval(arTick); A = null; go('#/arena'); return true;
      case 'hc-p': HC.p = el.dataset.v; hcSave(); hcRoute(); settings(); return true;
      case 'hc-skin': { var sk = SKINS.filter(function (x) { return x.id === el.dataset.v; })[0]; if (hcLv() < sk.lv) { toast('این پوسته از وادی ' + fa(sk.lv + 1) + ' باز می‌شود'); return true; } HC.skin = sk.id; hcSave(); applySkin(); settings(); return true; }
    }
    return false;
  }
  function hcSettingsHTML() {
    var lv = hcLv();
    return '<div class="row"><span class="rl"><span>' + ic('sparkle') + 'حضور هدهد</span><small>چقدر روی صفحه بچرخد و حرف بزند</small></span><div class="seg">' + [['off', 'خاموش'], ['low', 'کم'], ['mid', 'معمولی'], ['high', 'زیاد']].map(function (x) { return '<button data-act="hc-p" data-v="' + x[0] + '" class="' + (HC.p === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="row hc-skins"><span class="rl"><span>' + ic('crown') + 'پوسته‌ی هدهد</span><small>با رسیدن به وادی‌های بالاتر باز می‌شوند</small></span><div class="sk-row">' + SKINS.map(function (x) {
        var lock = lv < x.lv, on = HC.skin === x.id || (x.id === 'def' && !SKINS.some(function (y) { return y.id === HC.skin && lv >= y.lv && y.id !== 'def'; }));
        return '<button type="button" class="sk sk-' + x.id + (on ? ' on' : '') + (lock ? ' lock' : '') + '" data-act="hc-skin" data-v="' + x.id + '"><span class="sk-dot"></span><small>' + (lock ? '🔒 ' : '') + x.n + '</small></button>';
      }).join('') + '</div></div>';
  }


  /* ---------- ۲.۹: باز شدن مرحله‌به‌مرحله ----------
   * درسک‌ها: درسک‌های تمام‌شده و شروع‌شده همیشه بازند؛ از دورترین درسک تمام‌شده، ۳ درسک بعدی هم باز است
   * (کاربر تازه: ۳ درسک اول هر بخش). «بانک سؤال» قفل درسک ندارد اما سؤال‌هایش ۴تا۴تا باز می‌شوند
   * (هر سؤالی که جواب بدهی یکی بعدی را باز می‌کند). آزمون آنلاین: در هر مبحث ۲ آزمون جلوتر از آخرین آزمونِ داده‌شده؛
   * شبیه‌ساز نهایی: ۳ برگه جلوتر. راه زودتر: آزمون کوتاه ۳ سؤالی همان درسک (هر ۳ درست ← باز).
   * کلید adabiat12.unlock.v1 = { t: {topicKey: 1}, q: {topicKey: {qid: 1}} } */
  var UNL_KEY = 'adabiat12.unlock.v1', UNL = lsGet(UNL_KEY) || {}; UNL.t = UNL.t || {}; UNL.q = UNL.q || {};
  var UNL_AHEAD = 3, UNL_Q = 4, UNL_X = 2, UNL_N = 3;
  function unlSave() { lsSet(UNL_KEY, UNL); }
  function unlFree(mid) { return mid === 'bank' || mid === 'azmoon' || mid === 'nahayi'; }
  function tStarted(t) { var st = S.topics[topicKey(t.module, t.id)]; return !!st && (Object.keys(st.read || {}).length > 0 || st.attempts > 0); }
  function unlHi(mid) { var ts = allTopics(mid), hi = -1; for (var i = 0; i < ts.length; i++) if (topicDone(ts[i])) hi = i; return hi; }
  function topicOpen(t) {
    if (!t || unlFree(t.module)) return true;
    if (UNL.t[topicKey(t.module, t.id)] || topicDone(t) || tStarted(t)) return true;
    var ts = allTopics(t.module), j = ts.indexOf(t);
    return j <= unlHi(t.module) + UNL_AHEAD;
  }
  function unlOpenIds(mid) { return allTopics(mid).filter(topicOpen).map(function (t) { return t.id; }); }
  // چند درسک مانده تا این یکی باز شود
  function unlNeed(t) { var ts = allTopics(t.module), j = ts.indexOf(t); return Math.max(1, j - UNL_AHEAD - unlHi(t.module)); }
  // سؤال‌های «بانک سؤال»: جواب‌داده‌ها + ۴ تای بعدی، به ترتیب کتاب
  function bankOpenQs(t) {
    var seen = UNL.q[topicKey(t.module, t.id)] || {}, n = 0;
    t.questions.forEach(function (q) { if (seen[q.id]) n++; });
    var lim = n + UNL_Q, out = [], k = 0;
    t.questions.forEach(function (q) { if (seen[q.id]) out.push(q); else if (k < UNL_Q && out.length < lim) { out.push(q); k++; } });
    return out;
  }
  function unlNoteQ(q) {
    if (!q || q.module !== 'bank') return;
    var k = topicKey(q.module, q.topic), m = UNL.q[k] || (UNL.q[k] = {});
    if (!m[q.id]) { m[q.id] = 1; unlSave(); }
  }
  function xOpen(sid, n) { var set = ADB.examSets[sid], hi = -1; set.exams.forEach(function (ex, i) { if (xRec(sid, i).a.length) hi = i; }); return n <= hi + UNL_X || !!xRec(sid, n).a.length; }
  function nOpen(id) {
    var list = ADB.simExams || [], hi = -1, j = -1;
    list.forEach(function (ex, i) { if (nRec(ex.id).a.length) hi = i; if (ex.id === id) j = i; });
    return j < 0 || j <= hi + UNL_N || !!nRec(id).a.length;
  }
  function lockIc() { return '<span class="lk-ic">🔒</span>'; }
  // ورود مستقیم (از خانه، جست‌وجو، کارنامه‌ی تعیین سطح…) به درسک قفل ← نقشه + برگه‌ی قفل
  function unlGuard(p) {
    if (!/^(t|learn|quiz|cards|list)$/.test(p[0]) || !p[2]) return false;
    var t = getTopic(p[1], p[2]); if (!t || topicOpen(t)) return false;
    try { history.replaceState(null, '', '#/m/' + p[1]); } catch (e) { /* */ }
    viewModule(p[1]); unlSheet(p[1], p[2]); return true;
  }
  function unlSheet(mid, tid) {
    var t = getTopic(mid, tid); if (!t) return;
    var need = unlNeed(t), mcs = t.questions.filter(function (q) { return q.t === 'mc'; });
    HD.sfx('tap');
    sheet('<div class="unl-sh">' + HD.mascot('thinking', { size: 84, cls: 'sheet-masc', say: 'این درسک هنوز قفله!' }) + '<h3>' + lockIc() + esc(t.title) + '</h3>' +
      '<p class="muted">برای باز شدنش ' + (need === 1 ? 'درسک قبلی' : fa(need) + ' درسک قبلی') + ' را تمام کن (همه‌ی کارت‌ها + یک دور تمرین). با تمام شدن هر درسک، درسک‌های بعدی خودشان باز می‌شوند.</p>' +
      (mcs.length >= 3 ? '<div class="card unl-fast"><b>' + ic('flame') + 'می‌خواهی زودتر بازش کنی؟</b><p>آزمون کوتاه ۳ سؤالی از همین درسک؛ اگر هر ۳ را درست بزنی، باز می‌شود.</p><button class="btn teal" data-act="unl-test" data-m="' + mid + '" data-t="' + tid + '">شروع آزمون کوتاه</button></div>' : '') +
      '<div class="actions"><button class="btn secondary" data-act="close">باشه</button></div></div>');
  }
  var UT = null;   // آزمون کوتاه باز کردن
  function unlTest(mid, tid) {
    var t = getTopic(mid, tid); if (!t) return;
    UT = { m: mid, t: tid, qs: shuffle(t.questions.filter(function (q) { return q.t === 'mc'; })).slice(0, 3).map(function (q) { return { q: q, ord: shuffle([0, 1, 2, 3]) }; }), i: 0, ok: 0, pick: null };
    unlQView();
  }
  function unlQView() {
    if (!UT) return;
    var t = getTopic(UT.m, UT.t);
    if (UT.i >= UT.qs.length) {
      var win = UT.ok === UT.qs.length;
      if (win) { UNL.t[topicKey(UT.m, UT.t)] = 1; unlSave(); HD.sfx('fanfare'); HD.buzz('celebrate'); confetti(); }
      else { HD.sfx('wrong'); }
      sheet('<div class="unl-sh">' + HD.mascot(win ? 'celebrate' : 'sad', { size: 84, cls: 'sheet-masc' }) + '<h3>' + (win ? 'باز شد! 🔓' : fa(UT.ok) + ' از ۳ درست') + '</h3>' +
        '<p class="muted">' + (win ? '«' + esc(t.title) + '» حالا باز است.' : 'برای باز شدن باید هر ۳ را درست بزنی. درسک‌های قبلی را تمام کن یا دوباره امتحان کن.') + '</p>' +
        '<div class="actions">' + (win ? '<a class="btn" href="#/t/' + UT.m + '/' + UT.t + '">برو به درسک</a>' : '<button class="btn teal" data-act="unl-test" data-m="' + UT.m + '" data-t="' + UT.t + '">دوباره امتحان کن</button>') + '<button class="btn secondary" data-act="unl-close">بستن</button></div></div>');
      return;
    }
    var X = UT.qs[UT.i], q = X.q, r = UT.pick != null;
    sheet('<div class="unl-q"><div class="unl-qh"><b>' + lockIc() + 'آزمون کوتاه</b><span>' + fa(UT.i + 1) + ' از ۳</span></div><div class="qtext">' + stemHTML(q.q) + '</div><div class="opts' + (r ? ' locked' : '') + '">' +
      X.ord.map(function (o, i) { var cl = 'opt'; if (r) { if (o === q.a) cl += ' correct'; else if (i === UT.pick) cl += ' wrong'; } return '<button type="button" class="' + cl + '" data-act="unl-pick" data-o="' + i + '"><span class="on">' + LETTERS[i] + '</span><span class="ot">' + inline(q.o[o]) + '</span></button>'; }).join('') + '</div>' +
      (r ? '<button class="btn mt" data-act="unl-next">' + (UT.i + 1 >= UT.qs.length ? 'نتیجه' : 'بعدی') + '</button>' : '') + '</div>');
  }
  function unlPick(i) {
    if (!UT || UT.pick != null) return;
    var X = UT.qs[UT.i], ok = X.ord[i] === X.q.a; UT.pick = i; if (ok) UT.ok++;
    HD.sfx(ok ? 'correct' : 'wrong'); HD.buzz(ok ? 'correct' : 'wrong'); rxNote(ok);
    unlQView();
  }

  /* ---------- ۲.۹: کتاب درسی ۱۴۰۵ (پیوند به فایل رسمی) ---------- */
  var BOOK = { page: 'http://www.chap.sch.ir/books/14350', pdf: 'http://www.chap.sch.ir/sites/default/files/lbooks/1405-1406/710/C112201.pdf', size: '۸ مگابایت' };
  function viewBook() {
    var html = topbar('کتاب درسی فارسی ۳', 'چاپ ۱۴۰۵ · سال تحصیلی ۱۴۰۵-۱۴۰۶', '#/');
    html += '<div class="card book-hero">' + HD.mascot('happy', { size: 88, say: 'کتاب رو همیشه دم دستت داشته باش!' }) +
      '<h2>فارسی (۳) · پایه‌ی دوازدهم</h2><p class="muted">کد کتاب ۱۱۲۲۰۱ · مشترک همه‌ی رشته‌ها · فایل رسمی سازمان پژوهش و برنامه‌ریزی آموزشی (chap.sch.ir) · حدود ' + BOOK.size + '</p>' +
      '<a class="btn" href="' + BOOK.pdf + '" target="_blank" rel="noopener">' + ic('book') + 'باز کردن PDF کتاب</a>' +
      '<a class="btn secondary mt" href="' + BOOK.page + '" target="_blank" rel="noopener">صفحه‌ی کتاب در پایگاه کتاب‌های درسی</a></div>' +
      '<p class="muted center st-note">برای باز شدن فایل، اینترنت لازم است. فایل در مرورگر یا برنامه‌ی PDF گوشی باز می‌شود و می‌توانی ذخیره‌اش کنی.</p>';
    render(html);
  }

  function act290(act, el) {
    switch (act) {
      case 'unl-ask': unlSheet(el.dataset.m, el.dataset.t); return true;
      case 'unl-test': unlTest(el.dataset.m, el.dataset.t); return true;
      case 'unl-pick': unlPick(+el.dataset.o); return true;
      case 'unl-next': UT.i++; UT.pick = null; unlQView(); return true;
      case 'unl-close': var m = UT && UT.m; UT = null; closeSheet(); if (m && /^#\/m\//.test(location.hash)) viewModule(m); return true;
      case 'x-lock': toast('اول آزمون قبلی این مبحث را بده تا این یکی باز شود', '🔒'); return true;
      case 'n-lock': toast('با دادن برگه‌های قبلی، این برگه باز می‌شود', '🔒'); return true;
    }
    return false;
  }

  /* ---------- ۳.۷: اندازه‌ی نوشته، بنر/قفل/رتبه‌ی تست‌های چالشی، واکنش هدهد، لمس هدهد خانه، بازه‌ی شبانه ----------
   * کلیدها: adabiat12.ui.v1 = { v:1, fs: 0.9|1|1.15 } (index.html مقیاس را از آن می‌خواند)
   *         adabiat12.chalwow.v1 = { seen: ms } (لحظه‌ی باز شدن چالشی دیده شد)
   *         adabiat12.night.v1 = { v:1, konkur: 'YYYY-MM-DD'|null, days:{'Y-M-D':{c,n,at}}, streak:{count,last,best} }
   * مسیر تازه: #/night (بازه‌ی امشب) */
  var UI_KEY = 'adabiat12.ui.v1', UI = lsGet(UI_KEY) || { v: 1, fs: 1 };
  var FS = [{ v: 0.9, n: 'کوچک' }, { v: 1, n: 'معمولی' }, { v: 1.15, n: 'بزرگ' }];
  var LMODES = [{ v: 'phone', n: 'گوشی' }, { v: 'tab', n: 'تبلت' }];
  function ui37FsRow() {
    var lm = UI.mode === 'phone' ? 'phone' : 'tab';
    return '<div class="row"><span class="rl"><span>' + ic('compass') + 'راهنمای بخش‌ها</span><small>هدهد دوباره هر بخش خانه را معرفی می‌کند</small></span><button type="button" class="btn ghost pill" data-act="ui-guide">دیدن</button></div>' +
      '<div class="row"><span class="rl"><span>' + ic('grid') + 'چیدمان صفحه</span><small>' + (lm === 'tab' ? 'تبلت: ستون‌های بیشتر، نوشته‌ی ریزتر' : 'گوشی: همان ظاهر گوشی، بزرگ‌شده') + '</small></span><div class="seg">' +
      LMODES.map(function (f) { return '<button data-act="ui-mode" data-v="' + f.v + '" class="' + (lm === f.v ? 'on' : '') + '">' + f.n + '</button>'; }).join('') + '</div></div>' +
      '<div class="row"><span class="rl"><span>' + ic('pen') + 'اندازه‌ی نوشته</span><small>کل صفحه کمی کوچک‌تر یا بزرگ‌تر</small></span><div class="seg">' +
      FS.map(function (f) { return '<button data-act="ui-fs" data-v="' + f.v + '" class="' + ((+UI.fs || 1) === f.v ? 'on' : '') + '">' + f.n + '</button>'; }).join('') + '</div></div>' +
      '<div class="row"><span class="rl"><span>' + ic('cal') + 'تاریخ کنکور</span><small>' + (NT.konkur ? fa(Math.max(0, MV.daysUntil(NT.konkur))) + ' روز دیگر' : 'اختیاری؛ برای شمارش معکوس در خانه') + '</small></span><button type="button" class="btn ghost pill" data-act="konkur-date">' + (NT.konkur ? MV.fmtJ(NT.konkur) : 'تنظیم') + '</button></div>';
  }

  /* ---------- ۳.۱۰: راهنمای بخش‌ها با هدهد (بار اول خانه؛ از تنظیمات دوباره) — کلید adabiat12.guide.v1 ----------
   * هر گام: نورافکن روی یک بخش خانه + هدهد با حباب توضیح + صدای هدهد. */
  var GD_KEY = 'adabiat12.guide.v1', GD = lsGet(GD_KEY) || {}, GDI = -1;
  var GD_STEPS = [
    { s: null, t: 'سلام! من هدهدم، راهنمای تو. بیا با هم یه دور توی خانه بزنیم تا ببینی هر بخش به چه کاری میاد.' },
    { s: '.statbar', t: 'این سه شمارنده حال‌وروزت رو نشون می‌دن: شعله = روزهای پیاپی که درس خوندی، ستاره = امتیاز و «وادی»ات، حلقه = هدف امروز.' },
    { s: '.home-masc', t: 'این خودمم! هر بار بهم دست بزنی یه نکته، بیت یا سؤال کوتاه بهت می‌دم.' },
    { s: '.chal-banner', t: 'تست‌های چالشی کنکور: سخت‌ترین تست‌ها. اول آزمون ورودی رو قبول شو تا قفلش باز بشه و رتبه بگیری.' },
    { s: '.cont', t: '«ادامه بده»: درسک بعدیِ مسیرت. هر درسک اول کارت‌های آموزشیه، بعد تمرین.' },
    { s: '.mrow', t: 'شمارش معکوس تا امتحان، برنامه‌ی امروز و مأموریت‌های روزانه؛ انجامشون بدی امتیاز اضافه می‌گیری.' },
    { s: '.night-card', t: 'بازه‌ی امشب: هر شب ۱۰ سؤال قاطی از همه‌ی بخش‌ها، مخصوص خودت.' },
    { s: '.duo:not(.tools)', t: 'مرور اشتباهات: هر چی غلط زدی سرِ وقت برمی‌گرده. نقاط ضعف: تمرین هدفمند روی ضعیف‌ترین مبحث‌هات.' },
    { s: '.duo.tools', t: 'جعبه‌ابزار: تایمر مطالعه، یادداشت‌هات، میدان رقابت با پرنده‌ها، آرایه‌یاب و کتاب درسی.' },
    { s: '.grid', t: 'بخش‌های درسی: درس‌به‌درس، دستور، آرایه، قرابت، تاریخ ادبیات، آزمون‌ها و بانک سؤال؛ هر کدوم یه نقشه‌ی جدا داره.' },
    { s: '.bnav', t: 'نوار پایین: خانه، مرور، «از هدهد بپرس» برای جست‌وجوی هر واژه و بیت، آزمون‌ها، نشان‌ها و تنظیمات.' },
    { s: null, t: 'همین! هر وقت خواستی از تنظیمات دوباره راهنما رو ببین. بزن بریم سراغ اولین درسک!' }
  ];
  function guideStop(done) {
    GDI = -1; var o = document.getElementById('gd'); if (o) o.remove();
    document.querySelectorAll('.gd-on').forEach(function (e) { e.classList.remove('gd-on'); });
    if (done) { GD = { done: true, at: Date.now() }; lsSet(GD_KEY, GD); }
  }
  function guideShow(i) {
    if (location.hash.replace(/^#\/?/, '')) { guideStop(false); return; }
    if (i >= GD_STEPS.length) { HD.sfx('fanfare'); return guideStop(true); }
    GDI = i; var st = GD_STEPS[i], el = st.s ? document.querySelector(st.s) : null;
    if (st.s && !el) return guideShow(i + 1);
    document.querySelectorAll('.gd-on').forEach(function (e) { e.classList.remove('gd-on'); });
    var o = document.getElementById('gd');
    if (!o) { o = document.createElement('div'); o.id = 'gd'; o.className = 'gd'; document.body.appendChild(o); }
    var hole = '';
    if (el) {
      el.classList.add('gd-on');
      if (!el.closest('.bnav')) el.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' });
    }
    var last = i === GD_STEPS.length - 1;
    o.innerHTML = '<div class="gd-hole"></div><div class="gd-box' + (el ? '' : ' center') + '">' +
      HD.mascot(last ? 'happy' : i === 0 ? 'happy' : 'idle', { size: 76, cls: 'gd-masc' }) +
      '<div class="gd-say"><b>' + (i === 0 ? 'راهنمای هدهد' : fa(i) + ' از ' + fa(GD_STEPS.length - 2)) + '</b><p>' + esc(st.t) + '</p>' +
      '<div class="gd-acts"><button type="button" class="btn gd-next" data-gd="next">' + (last ? 'شروع کنیم' : i === 0 ? 'بزن بریم' : 'بعدی') + ' <b>‹</b></button>' +
      (last ? '' : '<button type="button" class="btn ghost gd-skip" data-gd="skip">رد شدن</button>') + '</div></div></div>';
    function place() {
      var h = o.querySelector('.gd-hole'), bx = o.querySelector('.gd-box'); if (!h || !bx) return;
      if (!el) { h.style.cssText = 'left:50%;top:40%;width:0;height:0;border-width:0'; return; }
      var r = el.getBoundingClientRect(), pad = 6, z = zr();
      h.style.cssText = 'left:' + ((r.left - pad) / z) + 'px;top:' + ((r.top - pad) / z) + 'px;width:' + ((r.width + pad * 2) / z) + 'px;height:' + ((r.height + pad * 2) / z) + 'px';
      var below = r.top + r.height / 2 < window.innerHeight / 2;
      bx.classList.toggle('at-top', !below); bx.classList.toggle('at-bot', below);
    }
    place(); setTimeout(place, 350); setTimeout(place, 700);
    HD.sfx(i % 3 === 0 ? 'hoopoe' : 'tap'); HD.buzz('light');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-gd]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.gd === 'skip') { HD.sfx('tap'); guideStop(true); } else guideShow(GDI + 1);
  }, true);
  addEventListener('scroll', function () { if (GDI >= 0) { var o = document.getElementById('gd'); var el = GD_STEPS[GDI] && GD_STEPS[GDI].s && document.querySelector(GD_STEPS[GDI].s); if (o && el) { var h = o.querySelector('.gd-hole'), r = el.getBoundingClientRect(), z = zr(); h.style.top = ((r.top - 6) / z) + 'px'; h.style.left = ((r.left - 6) / z) + 'px'; } } }, { passive: true });
  function guideMaybe() {
    if (GD.done || GDI >= 0 || location.hash.replace(/^#\/?/, '')) return;
    if (!document.querySelector('.statbar')) return;
    setTimeout(function () { if (!GD.done && GDI < 0 && document.querySelector('.statbar') && !document.querySelector('.sheet, .moment, .celeb')) guideShow(0); }, 900);
  }
  window.hdGuide = function () { GD = {}; go('#/'); setTimeout(function () { guideShow(0); }, 500); };
  // هدهد گاهی صدا می‌دهد: ورود به خانه، حداکثر هر ۴ دقیقه یک بار، با احتمال ۳۵٪
  var hpLast = 0;
  function hoopoeMaybe() {
    if (location.hash.replace(/^#\/?/, '') || GDI >= 0) return;
    var n = Date.now(); if (n - hpLast < 240000 || Math.random() > .35) return; hpLast = n;
    setTimeout(function () { var m = document.querySelector('.home-masc'); HD.sing(new Date().getHours() >= 22 || new Date().getHours() < 5 ? 'sleepy' : 'call', m); if (m) { m.classList.remove('hp-call'); void m.offsetWidth; m.classList.add('hp-call'); } }, 800);
  }
  window.addEventListener('hashchange', function () { if (GDI >= 0 && location.hash.replace(/^#\/?/, '')) guideStop(false); });
  window.addEventListener('hdfit', function () { route(); });

  // ===== بازه‌ی شبانه =====
  var NT_KEY = 'adabiat12.night.v1', NT = lsGet(NT_KEY) || {};
  NT.v = 1; NT.days = NT.days || {}; NT.streak = NT.streak || { count: 0, last: null, best: 0 }; if (NT.konkur === undefined) NT.konkur = null;
  function ntSave() { lsSet(NT_KEY, NT); }
  var NT_MODS = ['dars', 'grammar', 'arayeh', 'tarikh', 'kenayeh', 'qarabat', 'vazhe', 'iham', 'esteare', 'vabaste'];
  function dnum(d) { d = d || new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function srng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var MCBY = null;
  function mcByModule() {
    if (MCBY) return MCBY; MCBY = {};
    activeModules().forEach(function (m) { if (m.id === 'bank') return; var L = []; allTopics(m.id).forEach(function (t) { t.questions.forEach(function (q) { if (q.t === 'mc' && q.o && q.o.length === 4) L.push(q); }); }); if (L.length) MCBY[m.id] = L; });
    return MCBY;
  }
  function nightList(d) {
    var B = mcByModule(), mods = NT_MODS.filter(function (m) { return B[m]; }), r = srng(dnum(d) * 7919 + 17), out = [], seen = {};
    if (!mods.length) return out;
    for (var i = 0; out.length < 10 && i < 40; i++) {
      var L = B[mods[i % mods.length]], q = L[Math.floor(r() * L.length)];
      if (!seen[q.id]) { seen[q.id] = 1; out.push(q); }
    }
    return out;
  }
  function ntStreak() { var s = NT.streak; return s.last === todayStr() || s.last === yesterdayStr() ? s.count : 0; }
  function startNight() {
    var L = nightList(); if (!L.length) return go('#/');
    freshBadges = [];
    var rq = {}; L.forEach(function (q) { rq[q.id] = 1; });
    Q = { mode: 'night', list: L, i: 0, correct: 0, wrongIds: [], xp: 0, requeued: rq, answered: false, mastered: 0, combo: 0, t0: Date.now() };
    viewQuestion();
  }
  function nightResult() {
    var td = todayStr(), total = Q.list.length, first = !NT.days[td];
    if (first) {
      NT.days[td] = { c: Q.correct, n: total, at: Date.now() };
      var s = NT.streak; s.count = s.last === yesterdayStr() ? s.count + 1 : s.last === td ? s.count : 1; s.last = td; s.best = Math.max(s.best || 0, s.count);
      var ks = Object.keys(NT.days); if (ks.length > 90) ks.sort(function (a, b) { return NT.days[a].at - NT.days[b].at; }).slice(0, ks.length - 90).forEach(function (k) { delete NT.days[k]; });
      ntSave(); addXP(15);
    }
    var p = Math.round(Q.correct / total * 100), good = p >= 70;
    var html = topbar('بازه‌ی امشب', MV.fmtJ(new Date().toISOString().slice(0, 10)), '#/');
    html += '<div class="card result"><div class="res-masc">' + HD.mascot(good ? 'celebrate' : 'happy', { size: 104 }) + '</div><h2>' + fa(Q.correct) + ' از ' + fa(total) + ' درست</h2>' +
      '<p>' + (good ? 'شب خوبی بود! فردا شب ده سؤال تازه منتظرته.' : 'خوب بود؛ اشتباه‌ها رفتند توی جعبه‌ی مرور.') + '</p>' +
      '<div class="fres"><div class="box ok"><b>' + fa(p) + '٪</b><span>دقت</span></div><div class="box"><b>' + fa(ntStreak()) + '</b><span>شب پیاپی</span></div><div class="box"><b>' + fa(NT.streak.best || 0) + '</b><span>بهترین</span></div></div>' +
      (first ? '' : '<p class="muted mt">بازه‌ی امروز را قبلاً ثبت کرده بودی؛ این دور فقط تمرین بود.</p>') + '</div>';
    html += '<div class="actions">' + (Q.wrongIds.length ? '<a class="btn plum" href="#/review">مرور اشتباه‌ها</a>' : '') + '<a class="btn secondary" href="#/">خانه</a></div>';
    render(html); HD.sfx(good ? 'fanfare' : 'correct'); if (good) confetti(); flushMoment();
  }
  function nightCardHTML() {
    var td = todayStr(), r = NT.days[td], st = ntStreak(), kd = NT.konkur ? MV.daysUntil(NT.konkur) : null;
    return '<a class="card night-card" href="#/night"><div class="nc-ic">' + ic('moonl') + '</div><div class="nc-tx"><b>بازه‌ی امشب</b><span>' +
      (r ? 'امشب ' + fa(r.c) + ' از ' + fa(r.n) + ' · فردا شب ده سؤال تازه' : '۱۰ سؤال قاطی از همه‌ی بخش‌ها، مخصوص امروز') + (st ? ' · ' + fa(st) + ' شب پیاپی' : '') + '</span></div>' +
      (kd != null && kd >= 0 ? '<div class="nc-cd"><b>' + fa(kd) + '</b><small>روز تا کنکور</small></div>' : '<span class="chev">‹</span>') + '</a>';
  }
  function konkurSheet() {
    var j = MV.jOf(NT.konkur || new Date().toISOString().slice(0, 10)) || [1406, 2, 10];
    var jy = j.jy || j[0], jm = j.jm || j[1], jd = j.jd || j[2];
    function opt(a, b, v, f) { var o = ''; for (var i = a; i <= b; i++) o += '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + (f ? f(i) : fa(i)) + '</option>'; return o; }
    var MN = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
    sheet('<h3>' + ic('cal') + 'تاریخ کنکور</h3><p class="muted">شمارش معکوس روی کارت «بازه‌ی امشب» در خانه.</p><div class="row"><select class="tsel" id="kd">' + opt(1, 31, jd) + '</select><select class="tsel" id="km">' + opt(1, 12, jm, function (i) { return MN[i - 1]; }) + '</select><select class="tsel" id="ky">' + opt(1405, 1407, jy) + '</select></div>' +
      '<div class="actions two mt"><button class="btn" data-act="konkur-set">ذخیره</button><button class="btn secondary" data-act="konkur-clear">پاک کردن تاریخ</button></div>');
  }

  // ===== تست‌های چالشی: رتبه‌ها، بنر خانه، لحظه‌ی باز شدن =====
  var RANKS = [{ n: 'برنز', k: 25, c: '#C98552' }, { n: 'نقره', k: 100, c: '#BFC8D2' }, { n: 'طلا', k: 250, c: '#F2C14E' }, { n: 'الماس', k: 500, c: '#7FE0F5' }];
  function chOk() { var n = 0; if (CHD) CHD.q.forEach(function (q) { var d = CH.done[q.id]; if (d && d.ok) n++; }); return n; }
  function chRank(ok) { ok = ok == null ? chOk() : ok; var cur = null, nx = RANKS[0]; RANKS.forEach(function (r, i) { if (ok >= r.k) { cur = r; nx = RANKS[i + 1] || null; } }); var lo = cur ? cur.k : 0; return { cur: cur, next: nx, ok: ok, pct: nx ? (ok - lo) / (nx.k - lo) : 1 }; }
  var CH_LINES = ['این تست‌ها برای کسانی است که از «خوب» راضی نمی‌شوند.', 'کنکور با تست ساده نمی‌آید سراغت؛ تو هم ساده نرو سراغش.', 'هر دام این بخش، یک دام کمتر سر جلسه.', 'سیمرغ شدن یعنی از هفت وادی سخت گذشتن.', 'اگر از این‌ها رد شوی، کنکور برایت آشناست.', 'نترس؛ اشتباه این‌جا ارزان‌ترین اشتباه زندگی‌ات است.', 'سخت‌ترین تست‌ها، شیرین‌ترین درست‌ها.', 'آماده‌ای خودت را ثابت کنی؟'];
  function chLine() { return CH_LINES[dnum() % CH_LINES.length]; }
  var SHIELD = '<svg class="cb-emb" viewBox="0 0 64 72" aria-hidden="true"><defs><linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE7A3"/><stop offset=".5" stop-color="#E2A93B"/><stop offset="1" stop-color="#9A6A12"/></linearGradient></defs>' +
    '<path d="M32 3 L59 13 V33 C59 50 47 63 32 69 C17 63 5 50 5 33 V13 Z" fill="#0E1740" stroke="url(#cbg)" stroke-width="4"/>' +
    '<path d="M18 40 L21 24 L27 31 L32 20 L37 31 L43 24 L46 40 Z" fill="url(#cbg)"/><rect x="18" y="41" width="28" height="5" rx="2" fill="url(#cbg)"/><circle cx="32" cy="29" r="2.5" fill="#C62F3B"/></svg>';
  var CHAIN = '<svg class="cb-lock" viewBox="0 0 64 72" aria-hidden="true"><g fill="none" stroke="#E2A93B" stroke-width="4"><ellipse cx="9" cy="40" rx="7" ry="4.5" transform="rotate(-30 9 40)"/><ellipse cx="55" cy="40" rx="7" ry="4.5" transform="rotate(30 55 40)"/></g>' +
    '<path class="lk-sh" d="M20 32 V22 a12 12 0 0 1 24 0 V32" fill="none" stroke="#E2A93B" stroke-width="6" stroke-linecap="round"/><rect x="14" y="31" width="36" height="30" rx="6" fill="#E2A93B"/><circle cx="32" cy="43" r="4.5" fill="#0E1740"/><path d="M32 46 v7" stroke="#0E1740" stroke-width="4" stroke-linecap="round"/></svg>';
  function chalBannerHTML() {
    if (!CHD) return '';
    var open = chOpen(), total = CHD.q.length + CHD.gate.length, html;
    if (open) {
      var R = chRank(), solved = 0; CHD.q.forEach(function (q) { if (CH.done[q.id]) solved++; });
      html = '<a class="chal-banner open" href="#/chal">' + SHIELD + '<div class="cb-tx"><small>بخش نخبه‌ها' + (R.cur ? ' · رتبه‌ی <b style="color:' + R.cur.c + '">' + R.cur.n + '</b>' : '') + '</small><b>' + esc(CHD.title) + '</b>' +
        '<span>' + fa(solved) + ' از ' + fa(CHD.q.length) + ' حل شده · ' + (R.next ? fa(R.next.k - R.ok) + ' درست تا ' + R.next.n : 'بالاترین رتبه!') + '</span>' +
        '<div class="cb-bar"><i style="width:' + Math.round(R.pct * 100) + '%"></i></div></div><span class="cb-go">‹</span></a>';
    } else {
      var best = 0; CH.tries.forEach(function (t) { if (t.pct > best) best = t.pct; });
      var LV = MV.levelOf(S.xp), prog = CH.tries.length ? Math.min(1, best / CHD.pass) : 0;
      var how = CH.run ? 'آزمون ورودی در جریان · ' + mmss(cLeft()) + ' مانده'
        : CH.tries.length ? 'بهترین تلاش ' + fa(best) + '٪ · ' + fa(Math.max(0, CHD.pass - best)) + '٪ تا شایستگی'
        : 'قدم ۱: آزمون ورودی ' + fa(CHD.count) + ' تستی · قدم ۲: دست‌کم ' + fa(CHD.pass) + '٪';
      html = '<a class="chal-banner locked" href="#/chal">' + CHAIN + '<div class="cb-tx"><small>قفل · فقط برای آماده‌ترها</small><b>' + fa(total) + ' تست کنکوری منتظر توست</b>' +
        '<span>' + how + '</span><div class="cb-bar"><i style="width:' + Math.round(prog * 100) + '%"></i></div>' +
        '<em class="cb-say">' + HD.mascot('thinking', { size: 26, cls: 'cb-m' }) + esc(chLine()) + '</em>' +
        (CH.tries.length ? '' : '<small class="cb-alt">یا رسیدن به وادی فقر و فنا (الان: ' + esc(LV.n) + ')</small>') + '</div><span class="cb-go">‹</span></a>';
    }
    return html;
  }
  var WOW_KEY = 'adabiat12.chalwow.v1', WOW = lsGet(WOW_KEY) || {};
  function eliteChip() { return CHD && CH.open ? '<span class="elite-chip">' + ic('crown') + 'نخبه</span>' : ''; }
  function chalWow() {
    if (WOW.seen || !CHD || !CH.open || inSession() || document.querySelector('.chal-wow')) return;
    if (/^#\/(crun|prun|xrun|nrun|arun)/.test(location.hash)) return;
    WOW.seen = Date.now(); lsSet(WOW_KEY, WOW);
    var el = document.createElement('div'); el.className = 'chal-wow'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="cw-in"><div class="cw-lock">' + CHAIN + '</div><div class="cw-m">' + HD.mascot('celebrate', { size: 130, wear: 'crown' }) + '</div>' +
      '<h2>قفل شکست!</h2><p>تست‌های چالشی کنکوری برایت باز شد. از این به بعد نشان <b>«نخبه»</b> کنار پروفایلت است.</p>' + eliteChip() +
      '<a class="btn cw-go" href="#/chal" data-act="wow-close">ورود به تست‌های چالشی ‹</a><button class="btn ghost" data-act="wow-close">بعداً</button></div>';
    document.body.appendChild(el);
    HD.sfx('unlock'); HD.buzz('unlock');
    setTimeout(function () { el.classList.add('broke'); goldConfetti(); }, RM() ? 0 : 650);
  }
  function goldConfetti() {
    if (RM()) return;
    var c = document.createElement('canvas'); c.id = 'confetti'; document.body.appendChild(c);
    var ctx = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, k = zr();
    var cols = ['#F2C14E', '#FFE7A3', '#E2A93B', '#C98A12', '#FFF6DC'], P = [];
    for (var i = 0; i < 110; i++) P.push({ x: W / 2 + (Math.random() - .5) * 120 * k, y: H * .35, vx: (Math.random() - .5) * 14 * k, vy: (-Math.random() * 14 - 4) * k, s: (Math.random() * 7 + 5) * k, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function f(t) { ctx.clearRect(0, 0, W, H); P.forEach(function (p) { p.vy += .35 * k; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }); if (t - t0 < 2600) requestAnimationFrame(f); else c.remove(); })(t0);
  }
  function chRankHTML() {
    var R = chRank();
    return '<div class="card ch-rank"><div class="cr-row">' + RANKS.map(function (r) { return '<span class="cr-b' + (R.ok >= r.k ? ' on' : '') + '" style="--rc:' + r.c + '">' + ic('gem') + '<b>' + r.n + '</b><small>' + fa(r.k) + '</small></span>'; }).join('') + '</div>' +
      '<div class="cr-tx">' + (R.cur ? 'رتبه‌ی تو: <b>' + R.cur.n + '</b>' : 'هنوز رتبه نداری') + ' · ' + fa(R.ok) + ' تست درست' + (R.next ? ' · ' + fa(R.next.k - R.ok) + ' تا ' + R.next.n : '') + '</div>' +
      '<div class="bar"><i style="width:' + Math.round(R.pct * 100) + '%"></i></div></div>';
  }

  // ===== واکنش هدهد به پاسخ (همه‌جا) =====
  var RX = { n: 0 };
  function rxNote(ok) {
    RX.n = ok ? RX.n + 1 : 0;
    if (ok && RX.n === 5) toast('۵ تا پشت‌سرهم! هدهد آتیش گرفت', ic('flame'));
    document.documentElement.classList.toggle('crest-fire', RX.n >= 5);
    if (hcEl && !hcBusy) hcState(ok ? 'happy' : 'sad', ok ? 'rx-flap' : 'rx-nod', 1200);
    return ok ? (RX.n >= 5 ? 'rx-flap rx-fire' : 'rx-flap') : 'rx-nod';
  }

  // ===== لمس هدهد خانه: بیت روز ← نکته‌ی کنکوری ← سؤال ۱۰ ثانیه‌ای =====
  var HT = { i: 0, q: null, t: null };
  var TIPS = null;
  function tipPool() { if (TIPS) return TIPS; TIPS = []; activeModules().forEach(function (m) { allTopics(m.id).forEach(function (t) { (t.cards || []).forEach(function (c) { if (c.k === 'tip' && typeof c.b === 'string' && c.b.length < 420) TIPS.push({ b: c.b, t: t.title }); }); }); }); return TIPS; }
  function homeTap() {
    var k = HT.i++ % 3;
    clearInterval(HT.t);
    if (k === 0) {
      var B = HNX && HNX.baytOfDay ? HNX.baytOfDay() : null;
      if (!B) { k = 1; } else {
        sheet('<h3>' + ic('pen') + 'بیت روز</h3>' + '<div class="rich">' + rich('~' + B[0] + ' / ' + B[1]) + '</div><p class="muted center">' + esc(B[2] || '') + '</p><p class="muted center">دوباره لمسم کن: یک نکته‌ی کنکوری!</p><button class="btn secondary mt" data-act="close">بستن</button>');
        fitBayts(document.querySelector('.sheet')); return;
      }
    }
    if (k === 1) {
      var P = tipPool(); if (!P.length) return;
      var T = P[Math.floor(Math.random() * P.length)];
      sheet('<h3>' + ic('target') + 'نکته‌ی کنکوری</h3><div class="card tipcard rich">' + rich(T.b) + '</div><p class="muted">از درسک «' + esc(T.t) + '»</p><p class="muted center">لمس بعدی: سؤال ۱۰ ثانیه‌ای!</p><button class="btn secondary mt" data-act="close">بستن</button>');
      fitBayts(document.querySelector('.sheet')); return;
    }
    var B2 = mcByModule(), ks = Object.keys(B2); if (!ks.length) return;
    var L = B2[ks[Math.floor(Math.random() * ks.length)]], q = L[Math.floor(Math.random() * L.length)];
    HT.q = { q: q, ord: shuffle([0, 1, 2, 3]), left: 10, done: false };
    sheet('<h3>' + ic('timer') + 'سؤال ۱۰ ثانیه‌ای <span class="hq-t" id="hqt">' + fa(10) + '</span></h3><div class="hq-bar"><i id="hqb"></i></div>' + stemHTML(q.q) +
      '<div class="opts" id="hqo">' + HT.q.ord.map(function (oi, pos) { return '<button class="opt" data-act="hq-pick" data-o="' + oi + '"><span class="on">' + LETTERS[pos] + '</span><span class="ot">' + inline(q.o[oi]) + '</span></button>'; }).join('') + '</div><div id="hqf"></div>');
    fitBayts(document.querySelector('.sheet'));
    HT.t = setInterval(function () {
      if (!HT.q || HT.q.done || !$('#hqt')) return clearInterval(HT.t);
      HT.q.left--; $('#hqt').textContent = fa(Math.max(0, HT.q.left)); var b = $('#hqb'); if (b) b.style.width = (HT.q.left * 10) + '%';
      if (HT.q.left <= 3 && HT.q.left > 0) HD.sfx('tick');
      if (HT.q.left <= 0) hqPick(-1);
    }, 1000);
  }
  function hqPick(oi) {
    var X = HT.q; if (!X || X.done) return; X.done = true; clearInterval(HT.t);
    var ok = oi === X.q.a;
    document.querySelectorAll('#hqo .opt').forEach(function (b) { var o = +b.getAttribute('data-o'); b.disabled = true; if (o === X.q.a) b.classList.add('correct'); else if (o === oi) b.classList.add('wrong'); });
    HD.sfx(ok ? 'correct' : 'wrong'); HD.buzz(ok ? 'correct' : 'wrong');
    var cls = rxNote(ok); if (ok) addXP(5);
    var f = $('#hqf'); if (f) f.innerHTML = '<div class="hq-res ' + (ok ? 'ok' : 'no') + '">' + HD.mascot(ok ? 'happy' : 'sad', { size: 54, cls: cls }) + '<b>' + (oi < 0 ? 'وقت تمام شد!' : ok ? 'آفرین! +۵ امتیاز' : 'نه؛ پاسخ درست سبز شد') + '</b></div>' + solveHTML(X.q) + '<div class="actions two mt"><button class="btn" data-act="hq-again">یکی دیگه</button><button class="btn secondary" data-act="close">بستن</button></div>';
  }

  function act37(act, el) {
    switch (act) {
      case 'ui-guide': closeSheet(); window.hdGuide(); return true;
      case 'ui-mode': UI.v = 1; UI.mode = el.dataset.v === 'tab' ? 'tab' : 'phone'; lsSet(UI_KEY, UI); closeSheet(); if (window.__hdFit) window.__hdFit(); setTimeout(settings, 60); return true;
      case 'ui-fs': UI.v = 1; UI.fs = +el.dataset.v; lsSet(UI_KEY, UI); closeSheet(); if (window.__hdFit) window.__hdFit(); setTimeout(settings, 60); return true;
      case 'konkur-date': konkurSheet(); return true;
      case 'konkur-set': { var y = +$('#ky').value, m = +$('#km').value, d = +$('#kd').value; NT.konkur = MV.isoFromJ(y, m, Math.min(d, MV.jMonthLength(y, m))); ntSave(); closeSheet(); toast('تاریخ کنکور ذخیره شد', ic('cal')); route(); return true; }
      case 'konkur-clear': NT.konkur = null; ntSave(); closeSheet(); route(); return true;
      case 'wow-close': { var w = $('.chal-wow'); if (w) w.remove(); return el.tagName === 'A' ? false : true; }
      case 'hq-pick': hqPick(+el.dataset.o); return true;
      case 'hq-again': HT.i = 2; homeTap(); return true;
    }
    return false;
  }
  function ui37After() {
    var h = location.hash;
    document.body.classList.toggle('chal-theme', /^#\/(chal|cq|crun|cres)(\/|$)/.test(h));
    if (chOpen()) setTimeout(chalWow, 400);
  }

  // جهت گذار: اگر hash تازه همان یکی‌مانده‌به‌آخرِ پشته باشد «عقب»، وگرنه «جلو»
  var navStack = [location.hash || '#/'];
  window.addEventListener('hashchange', function () {
    var h = location.hash || '#/';
    if (navStack.length > 1 && navStack[navStack.length - 2] === h) { navStack.pop(); navDir = 'b'; }
    else if (navStack[navStack.length - 1] !== h) { navStack.push(h); if (navStack.length > 60) navStack.shift(); navDir = 'f'; }
  });
  function route() {
    closeSheet(); closeMoment(true); stopParvaz(); stopXTimer(); stopNTimer(); stopPTimer(); stopCTimer();
    if (CH.run && cLeft() <= 0 && location.hash !== '#/crun') { toast('⏰ زمان آزمون ورودی تمام شد'); return cFinish(true); }
    if (PL.run && pLeft() <= 0 && location.hash !== '#/prun') { toast('⏰ زمان آزمون تعیین سطح تمام شد'); return pFinish(true); }
    if (S.sim && nLeft() <= 0 && location.hash !== '#/nrun') { toast('⏰ زمان آزمون شبیه‌ساز تمام شد؛ برو به تصحیح'); return finishSim(true); }
    if (S.run && xLeft() <= 0 && location.hash !== '#/xrun') { toast('⏰ زمان آزمون تمام شد؛ کارنامه آماده است'); return finishExam(true); }
    var h = location.hash.replace(/^#\/?/, ''), p = h.split('/');
    if (document.body) document.body.setAttribute('data-pg', p[0] || 'home');
    if (p[0] !== 'learn') lastCardIdx = null;
    if (!h) return viewHome();
    if (unlGuard(p)) return;
    if (p[0] === 'book') return viewBook();
    if (p[0] === 'm') return viewModule(p[1]);
    if (p[0] === 't') return viewTopic(p[1], p[2]);
    if (p[0] === 'learn') return viewLearn(p[1], p[2], p[3]);
    if (p[0] === 'quiz') return startQuiz(p[1], p[2]);
    if (p[0] === 'review') return viewReview();
    if (p[0] === 'weak') return startWeak();
    if (p[0] === 'ask') return viewAsk();
    if (p[0] === 'place') return viewPlaceIntro(false);
    if (p[0] === 'pomo') return viewPomo();
    if (p[0] === 'stats') return viewStats();
    if (p[0] === 'notes') return viewNotes();
    if (p[0] === 'finder') return viewFinder();
    if (p[0] === 'fa') return viewFA();
    if (p[0] === 'fn') return viewFN();
    if (p[0] === 'arena') return viewArena();
    if (p[0] === 'arun') return viewArun();
    if (p[0] === 'ares') return viewAres();
    if (p[0] === 'prun') return viewPRun();
    if (p[0] === 'night') return startNight();
    if (p[0] === 'chal') return viewChal();
    if (p[0] === 'crun') return viewCRun();
    if (p[0] === 'cres') return viewCRes();
    if (p[0] === 'cq') return viewCQ(p[1]);
    if (p[0] === 'pr') return viewPResult(p[1]);
    if (p[0] === 'tour') { if (!TS) TS = { i: 0, replay: true }; return viewTour(); }
    if (p[0] === 'welcome') { OBS = null; return viewOnboard(0); }
    if (p[0] === 'badges') return viewBadges();
    if (p[0] === 'kamad') return viewKamad();
    if (p[0] === 'laneh') return viewNest();
    if (p[0] === 'parvaz') return viewParvaz();
    if (p[0] === 'report') return viewReport();
    if (p[0] === 'cards') return startCards(p[1], p[2]);
    if (p[0] === 'list') return viewList(p[1], p[2]);
    if (p[0] === 'xs') return viewExamSet(p[1]);
    if (p[0] === 'xrun') return viewRun();
    if (p[0] === 'xr') return viewExamResult(p[1], p[2], p[3]);
    if (p[0] === 'nv') return viewSimSheet(p[1]);
    if (p[0] === 'nrun') return viewSimRun();
    if (p[0] === 'ngrade') return viewSimGrade();
    if (p[0] === 'nr') return viewSimResult(p[1], p[2]);
    viewHome();
  }
  window.addEventListener('hashchange', route);
  HD.initSprite();
  route();
  nativeSync();   // ۲.۳: وضعیت و بیت‌ها برای ویجت/اعلان (فقط در اپ اندروید)

  // صفحه‌ی آغاز (splash): حدود یک ثانیه پس از شروع بارگذاری محو می‌شود
  (function () {
    var sp = document.getElementById('splash'); if (!sp) return;
    var t0 = window.__hdStart || Date.now(), wait = RM() ? 300 : Math.max(150, 1000 - (Date.now() - t0));
    setTimeout(function () { sp.classList.add('out'); setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 450); }, wait);
  })();

  // برای آزمون خودکار
  window.ADB_APP = { state: function () { return S; }, gami: function () { return G; }, motiv: function () { return M; }, onboard: function () { return OB; }, weakList: weakList, planInfo: planInfo, levelMoment: levelMoment, currentQ: function () { return Q && Q.list[Q.i]; }, session: function () { return Q; }, fa: fa, dueList: dueList, cardBox: cardBox, streakMoment: streakMoment, reportData: reportData, nativeStatus: nativeStatus, remindState: function () { return remindState; } };
})();
