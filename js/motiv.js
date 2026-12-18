/* هدهد ۲.۲ — فاز ۳ «انگیزش»: منطق خالص (بدون رابط) برای
 *   شمارش معکوس امتحان + برنامه‌ی روزانه، مأموریت‌های روزانه، «یخ‌زدن زنجیره»،
 *   سطح‌ها به نام هفت وادی عطار، «نقاط ضعف من» و آنبوردینگ.
 * به کلیدهای قبلی (adabiat12.v1.state، adabiat12.gami.v1، adabiat12.prefs.v1) دست نمی‌زند؛ داده‌ی تازه در دو کلید تازه:
 *
 *   adabiat12.onboard.v1 = { v:1, done:bool, how:'flow'|'skip'|'migrated', track:'nahayi'|'konkur'|'both',
 *                            minutes:5|10|20|null, remind:'HH:MM'|null, exam:'YYYY-MM-DD' (میلادی)، at:ms }
 *   adabiat12.motiv.v1   = { v:1,
 *                            spent: n,                       ← امتیازِ خرج‌شده در فروشگاه (S.xp هرگز کم نمی‌شود؛ موجودی = S.xp − spent)
 *                            freeze: { held:0..2, bought:n, used:['Y-M-D'], notice:{n,date}|null },
 *                            lvl: n|null,                    ← آخرین وادیِ اعلام‌شده (برای لحظه‌ی ارتقا)
 *                            day: { date, ans, cor, rev, cards, topics, xp, combo },   ← شمارنده‌های امروز برای مأموریت‌ها
 *                            missions: { date, list:[{id, done:ms|0}], bonus:ms|0 },
 *                            plan: { date, per },            ← تعداد درسکِ پیشنهادیِ امروز (در طول روز ثابت می‌ماند)
 *                            miss: { qid: n } }              ← تعداد اشتباهِ هر سؤال/کارت (برای «نقاط ضعف من»؛ حداکثر ۵۰۰)
 * API: window.ADB.motiv (در node بی‌اثر نیست ولی چیزی را اجرا نمی‌کند). */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var ADB = root.ADB = root.ADB || {};
  var OK = 'adabiat12.onboard.v1', MK = 'adabiat12.motiv.v1';
  var DAY = 86400000;
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function ls() { try { return root.localStorage || null; } catch (e) { return null; } }
  function readJSON(k) { var s = ls(); if (!s) return null; try { return JSON.parse(s.getItem(k) || 'null'); } catch (e) { return null; } }
  function writeJSON(k, v) { var s = ls(); if (!s) return; try { s.setItem(k, JSON.stringify(v)); } catch (e) { /* حافظه پر */ } }

  /* ---------- تاریخ شمسی (الگوریتم jalaali، بدون کتابخانه) ---------- */
  var JM = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  var BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  function div(a, b) { return ~~(a / b); }
  function mod(a, b) { return a - ~~(a / b) * b; }
  function jalCal(jy) {
    var bl = BREAKS.length, gy = jy + 621, leapJ = -14, jp = BREAKS[0], jm, jump, leap, n, i;
    for (i = 1; i < bl; i += 1) { jm = BREAKS[i]; jump = jm - jp; if (jy < jm) break; leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm; }
    n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    var leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    var march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4); if (leap === -1) leap = 4;
    return { leap: leap, gy: gy, march: march };
  }
  function g2d(gy, gm, gd) {
    var d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  }
  function d2g(jdn) {
    var j = 4 * jdn + 139361631; j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    var i = div(mod(j, 1461), 4) * 5 + 308, gd = div(mod(i, 153), 5) + 1, gm = mod(div(i, 153), 12) + 1, gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { gy: gy, gm: gm, gd: gd };
  }
  function j2d(jy, jm, jd) { var r = jalCal(jy); return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1; }
  function d2j(jdn) {
    var gy = d2g(jdn).gy, jy = gy - 621, r = jalCal(jy), jdn1f = g2d(gy, 3, r.march), jd, jm, k = jdn - jdn1f;
    if (k >= 0) {
      if (k <= 185) { jm = 1 + div(k, 31); jd = mod(k, 31) + 1; return { jy: jy, jm: jm, jd: jd }; }
      k -= 186;
    } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
    jm = 7 + div(k, 30); jd = mod(k, 30) + 1;
    return { jy: jy, jm: jm, jd: jd };
  }
  function toJalali(gy, gm, gd) { return d2j(g2d(gy, gm, gd)); }
  function toGregorian(jy, jm, jd) { return d2g(j2d(jy, jm, jd)); }
  function jMonthLength(jy, jm) { if (jm <= 6) return 31; if (jm <= 11) return 30; return jalCal(jy).leap === 0 ? 30 : 29; }
  function iso(g) { return g.gy + '-' + ('0' + g.gm).slice(-2) + '-' + ('0' + g.gd).slice(-2); }
  function isoFromJ(jy, jm, jd) { return iso(toGregorian(jy, jm, jd)); }
  function parseISO(s) { var p = String(s || '').split('-'); return p.length === 3 ? { gy: +p[0], gm: +p[1], gd: +p[2] } : null; }
  function jOf(isoStr) { var g = parseISO(isoStr); return g ? toJalali(g.gy, g.gm, g.gd) : null; }
  function fmtJ(isoStr, withYear) { var j = jOf(isoStr); if (!j) return ''; return fa(j.jd) + ' ' + JM[j.jm - 1] + (withYear === false ? '' : ' ' + fa(j.jy)); }
  function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function isoMs(s) { var g = parseISO(s); return g ? new Date(g.gy, g.gm - 1, g.gd).getTime() : NaN; }
  function daysUntil(isoStr, now) { return Math.round((isoMs(isoStr) - midnight(now || new Date())) / DAY); }
  function dayStr(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dayMs(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }

  /* تاریخ‌های پیشنهادی امتحان (تقریبی؛ کاربر در آنبوردینگ/تنظیمات عوض می‌کند).
   * نهایی فارسی دوازدهم: نوبت دی (نیم‌سال اول) و خرداد (نیم‌سال دوم/جامع). */
  var EXAM_PRESETS = {
    nahayi: [{ k: 'dey', n: 'نهایی دی', j: [1405, 10, 15] }, { k: 'khordad', n: 'نهایی خرداد', j: [1406, 3, 1] }],
    konkur: [{ k: 'konkur', n: 'کنکور', j: [1406, 2, 10] }]
  };
  function presetsFor(track) { return track === 'konkur' ? EXAM_PRESETS.konkur : track === 'both' ? EXAM_PRESETS.nahayi.concat(EXAM_PRESETS.konkur) : EXAM_PRESETS.nahayi; }
  // پیش‌فرض: امتحان جامع (نهایی خرداد، یا کنکور) در نزدیک‌ترین سالی که دست‌کم ۷ روز تا آن مانده.
  // نوبت دی فقط به‌صورت گزینه‌ی سریع پیشنهاد می‌شود (نیمی از کتاب را می‌پوشاند).
  function defaultExam(track, now) {
    now = now || new Date();
    var L = presetsFor(track === 'konkur' ? 'konkur' : 'nahayi'), p = L[L.length - 1], s = null;
    for (var y = -1; y < 3; y++) { s = isoFromJ(p.j[0] + y, p.j[1], p.j[2]); if (daysUntil(s, now) >= 7) return s; }
    return s;
  }
  // تاریخ پیشنهادیِ یک گزینه‌ی سریع، به نزدیک‌ترین سالِ آینده منتقل‌شده
  function presetISO(p, now) {
    now = now || new Date(); var s = null;
    for (var y = -1; y < 3; y++) { s = isoFromJ(p.j[0] + y, p.j[1], p.j[2]); if (daysUntil(s, now) >= 1) return s; }
    return s;
  }
  function examLabel(track) { return track === 'konkur' ? 'کنکور' : 'امتحان نهایی'; }

  /* ---------- آنبوردینگ ---------- */
  var MIN_GOAL = { 5: 20, 10: 40, 20: 80 };   // دقیقه ← هدف روزانه (امتیاز؛ همان S.goal). تقریباً ۴ امتیاز در دقیقه
  function goalToMinutes(g) { return g <= 25 ? 5 : g <= 50 ? 10 : 20; }
  function loadOnboard() {
    var o = readJSON(OK);
    if (!o || typeof o !== 'object') return null;
    if (['nahayi', 'konkur', 'both'].indexOf(o.track) < 0) o.track = 'nahayi';
    if (!parseISO(o.exam)) o.exam = defaultExam(o.track);
    return o;
  }
  function saveOnboard(o) { o.v = 1; writeJSON(OK, o); }

  /* ---------- وضعیت فاز ۳ ---------- */
  function blank() { return { v: 1, spent: 0, freeze: { held: 0, bought: 0, used: [], notice: null }, lvl: null, day: null, missions: null, plan: null, miss: {} }; }
  function load() {
    var M = readJSON(MK), b = blank();
    if (!M || typeof M !== 'object') return b;
    M = Object.assign(b, M);
    M.freeze = Object.assign(blank().freeze, M.freeze || {});
    if (!Array.isArray(M.freeze.used)) M.freeze.used = [];
    if (!M.miss || typeof M.miss !== 'object') M.miss = {};
    M.spent = Math.max(0, +M.spent || 0);
    return M;
  }
  function save(M) {
    var ks = Object.keys(M.miss);
    if (ks.length > 500) { ks.sort(function (a, b) { return M.miss[a] - M.miss[b]; }); ks.slice(0, ks.length - 500).forEach(function (k) { delete M.miss[k]; }); }
    if (M.freeze.used.length > 60) M.freeze.used = M.freeze.used.slice(-60);
    writeJSON(MK, M);
  }
  function blankDay(date) { return { date: date, ans: 0, cor: 0, rev: 0, cards: 0, topics: 0, xp: 0, combo: 0 }; }
  function rollDay(M, today) { if (!M.day || M.day.date !== today) M.day = blankDay(today); return M.day; }

  /* ---------- سطح‌ها: هفت وادی منطق‌الطیر عطار ---------- */
  var LEVELS = [
    { n: 'طلب', min: 0, d: 'آغاز راه؛ خواستن و جست‌وجو.' },
    { n: 'عشق', min: 500, d: 'شوقی که راه را آسان می‌کند.' },
    { n: 'معرفت', min: 1500, d: 'هر کس به اندازه‌ی خودش می‌شناسد؛ تو حالا بیشتر.' },
    { n: 'استغنا', min: 3000, d: 'بی‌نیازی؛ دل به راه می‌دهی، نه به پاداش.' },
    { n: 'توحید', min: 5500, d: 'درس‌ها به هم وصل می‌شوند و یکی می‌شوند.' },
    { n: 'حیرت', min: 9000, d: 'شگفتی از آن‌چه آموخته‌ای.' },
    { n: 'فقر و فنا', min: 14000, d: 'پایان راه؛ سی‌مرغ، سیمرغ را می‌یابند.' }
  ];
  function levelOf(xp) {
    xp = Math.max(0, +xp || 0);
    var i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].min) i++;
    var L = LEVELS[i], nx = LEVELS[i + 1] || null;
    return { i: i, n: L.n, d: L.d, min: L.min, next: nx, toNext: nx ? nx.min - xp : 0, pct: nx ? (xp - L.min) / (nx.min - L.min) : 1 };
  }

  /* ---------- یخ‌زدن زنجیره ---------- */
  var FREEZE_PRICE = 200, FREEZE_MAX = 2;
  function balance(M, S) { return Math.max(0, (S.xp || 0) - (M.spent || 0)); }
  function canBuy(M, S) { return M.freeze.held < FREEZE_MAX && balance(M, S) >= FREEZE_PRICE; }
  function buyFreeze(M, S) {
    if (!canBuy(M, S)) return false;
    M.freeze.held += 1; M.freeze.bought = (M.freeze.bought || 0) + 1; M.spent += FREEZE_PRICE;
    return true;
  }
  /* اگر روز(های) گذشته بی‌فعالیت مانده و به همان تعداد «یخ» داریم، مصرف می‌شود و S.streak.last به دیروز می‌رود
   * (قالب S.streak همان {count,last,best}؛ تعداد روزهای زنجیره با روزِ یخ‌زده بالا نمی‌رود ولی نمی‌شکند). */
  function applyFreeze(M, S, now) {
    now = now || new Date();
    if (!S.streak || !S.streak.count || !S.streak.last) return 0;
    var y = midnight(now) - DAY, last = dayMs(S.streak.last);
    var gap = Math.round((y - last) / DAY);   // تعداد روزهای ازدست‌رفته (۰ = دیروز فعال بوده)
    if (!(gap > 0) || gap > M.freeze.held) return 0;
    for (var i = 1; i <= gap; i++) M.freeze.used.push(dayStr(new Date(last + i * DAY + 3 * 3600000)));
    M.freeze.held -= gap;
    S.streak.last = dayStr(new Date(y + 3 * 3600000));
    M.freeze.notice = { n: gap, date: dayStr(now) };
    return gap;
  }
  function isFrozen(M, key) { return M.freeze.used.indexOf(key) >= 0; }

  /* ---------- مأموریت‌های روزانه ---------- */
  // هر مأموریت: f = شمارنده‌ی امروز، n = هدف، x = پاداش (امتیاز)
  var POOL = {
    a: [
      { id: 'topic1', f: 'topics', n: 1, x: 25, t: 'یه درسک تمام کن' },
      { id: 'cards8', f: 'cards', n: 8, x: 15, t: '۸ کارت آموزشی بخوان' },
      { id: 'cards5', f: 'cards', n: 5, x: 10, t: '۵ کارت آموزشی بخوان' },
      { id: 'topic2', f: 'topics', n: 2, x: 40, t: 'دو درسک تمام کن' }
    ],
    b: [
      { id: 'rev10', f: 'rev', n: 10, x: 20, t: '۱۰ لغت/سؤال مرور کن' },
      { id: 'ans10', f: 'ans', n: 10, x: 15, t: 'به ۱۰ سؤال جواب بده' },
      { id: 'cor8', f: 'cor', n: 8, x: 20, t: '۸ پاسخ درست بده' },
      { id: 'rev5', f: 'rev', n: 5, x: 10, t: '۵ لغت/سؤال مرور کن' },
      { id: 'ans20', f: 'ans', n: 20, x: 25, t: 'به ۲۰ سؤال جواب بده' }
    ],
    c: [
      { id: 'combo5', f: 'combo', n: 5, x: 20, t: '۵ درست پشت‌سرهم' },
      { id: 'xp60', f: 'xp', n: 60, x: 15, t: '۶۰ امتیاز بگیر' },
      { id: 'combo3', f: 'combo', n: 3, x: 10, t: '۳ درست پشت‌سرهم' },
      { id: 'combo8', f: 'combo', n: 8, x: 30, t: '۸ درست پشت‌سرهم' },
      { id: 'xp100', f: 'xp', n: 100, x: 25, t: '۱۰۰ امتیاز بگیر' }
    ]
  };
  var BYID = {}; Object.keys(POOL).forEach(function (k) { POOL[k].forEach(function (m) { BYID[m.id] = m; }); });
  var ALL_BONUS = 30;
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // انتخاب قطعی برای هر روز: یکی از هر دسته (یادگیری، مرور/پاسخ، چالش)
  function pickMissions(date) { return ['a', 'b', 'c'].map(function (k) { var L = POOL[k]; return L[hash(date + ':' + k) % L.length].id; }); }
  function ensureMissions(M, today) {
    if (!M.missions || M.missions.date !== today) M.missions = { date: today, list: pickMissions(today).map(function (id) { return { id: id, done: 0 }; }), bonus: 0 };
    return M.missions;
  }
  function missionView(M, today) {
    var ms = ensureMissions(M, today), d = rollDay(M, today);
    return ms.list.map(function (e) { var m = BYID[e.id] || POOL.a[0], v = Math.min(m.n, d[m.f] || 0); return { id: m.id, t: m.t, n: m.n, x: m.x, v: v, done: !!e.done, pct: v / m.n }; });
  }
  // مأموریت‌هایی که تازه کامل شده‌اند (علامت می‌خورند؛ پاداش را app.js می‌دهد). all = هر سه همین حالا کامل شد
  function claimMissions(M, today) {
    var ms = ensureMissions(M, today), d = rollDay(M, today), got = [];
    ms.list.forEach(function (e) { var m = BYID[e.id]; if (m && !e.done && (d[m.f] || 0) >= m.n) { e.done = Date.now(); got.push(m); } });
    var all = false;
    if (!ms.bonus && ms.list.every(function (e) { return e.done; })) { ms.bonus = Date.now(); all = true; }
    return { got: got, all: all };
  }

  /* ---------- نقاط ضعف من ---------- */
  /* امتیاز ضعف هر سؤال/کارت: جعبه‌ی لایتنر (۱ ضعیف‌تر از ۳)، موعدِ رسیده، تعداد اشتباه‌های ثبت‌شده؛
   * اگر کمتر از ۸ مورد بود، از درسک‌هایی که تمرینشان زیر ۶۰٪ بوده سؤال اضافه می‌شود. */
  function weakIds(S, M, exists, topicsLow, max) {
    max = max || 15;
    var sc = {}, now = Date.now();
    Object.keys(S.leitner || {}).forEach(function (id) {
      if (!exists(id)) return; var L = S.leitner[id];
      sc[id] = (sc[id] || 0) + (10 - 3 * (L.box || 1)) - 2 * (L.streak || 0) + (L.due <= now ? 2 : 0);
    });
    Object.keys(M.miss || {}).forEach(function (id) { if (!exists(id) || !M.miss[id]) return; sc[id] = (sc[id] || 0) + 3 * Math.min(5, M.miss[id]); });
    var ids = Object.keys(sc).filter(function (id) { return sc[id] > 0; });
    ids.sort(function (a, b) { return sc[b] - sc[a] || (hash(a) - hash(b)); });
    ids = ids.slice(0, max);
    if (ids.length < 8 && topicsLow) {
      var have = {}; ids.forEach(function (i) { have[i] = 1; });
      topicsLow().some(function (qids) { qids.forEach(function (q) { if (ids.length < Math.min(max, 10) && !have[q]) { have[q] = 1; ids.push(q); } }); return ids.length >= Math.min(max, 10); });
    }
    return ids;
  }
  function noteAnswer(M, id, ok) {
    if (!id) return;
    if (ok) { if (M.miss[id]) { M.miss[id] -= 1; if (M.miss[id] <= 0) delete M.miss[id]; } }
    else M.miss[id] = Math.min(9, (M.miss[id] || 0) + 1);
  }

  /* ---------- برنامه تا امتحان ---------- */
  var PLAN_MODULES = ['dars', 'grammar', 'arayeh', 'kenayeh', 'tarikh', 'vazhe', 'iham', 'esteare'];   // بانک سؤال و آزمون‌ها برای روزهای آخر
  var RESERVE = 10;   // ده روز آخر: مرور نقاط ضعف و شبیه‌ساز نهایی
  function planPer(remaining, daysLeft) {
    if (remaining <= 0 || daysLeft <= 0) return 0;
    var study = daysLeft - RESERVE;
    if (study <= 0) return 0;
    return Math.max(1, Math.ceil(remaining / study));
  }

  ADB.motiv = {
    OK: OK, MK: MK, fa: fa,
    JM: JM, toJalali: toJalali, toGregorian: toGregorian, jMonthLength: jMonthLength, isoFromJ: isoFromJ, jOf: jOf, fmtJ: fmtJ, daysUntil: daysUntil,
    EXAM_PRESETS: EXAM_PRESETS, presetsFor: presetsFor, presetISO: presetISO, defaultExam: defaultExam, examLabel: examLabel,
    MIN_GOAL: MIN_GOAL, goalToMinutes: goalToMinutes, loadOnboard: loadOnboard, saveOnboard: saveOnboard,
    load: load, save: save, rollDay: rollDay,
    LEVELS: LEVELS, levelOf: levelOf,
    FREEZE_PRICE: FREEZE_PRICE, FREEZE_MAX: FREEZE_MAX, balance: balance, canBuy: canBuy, buyFreeze: buyFreeze, applyFreeze: applyFreeze, isFrozen: isFrozen,
    POOL: POOL, ALL_BONUS: ALL_BONUS, pickMissions: pickMissions, ensureMissions: ensureMissions, missionView: missionView, claimMissions: claimMissions,
    weakIds: weakIds, noteAnswer: noteAnswer,
    PLAN_MODULES: PLAN_MODULES, RESERVE: RESERVE, planPer: planPer
  };
})();
