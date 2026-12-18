/* انگیزش (فاز ۱، نسخه‌ی 1.21.0): نشان‌ها، روزهای فعال، درسک‌های تمام‌شده، آخرین ماژول.
 * داده در کلید جداگانه‌ی localStorage «adabiat12.gami.v1» ذخیره می‌شود و به کلید اصلی
 * «adabiat12.v1.state» دست نمی‌زند. امتیاز (S.xp)، زنجیره (S.streak)، هدف روزانه (S.goal/S.daily)
 * همان فیلدهای قبلی وضعیت اصلی‌اند.
 *
 * G = { v:1, seeded:bool,
 *       days:   { 'YYYY-M-D': xp }    ← امتیاز هر روز (حداکثر ۷۰ روز اخیر؛ برای نوار هفته)
 *       done:   { 'm:t': ms }          ← زمانِ اولین «تمام شدن» هر درسک (برای پاداش یک‌باره)
 *       badges: { id: ms }             ← زمان گرفتن هر نشان
 *       goalDays: n                    ← تعداد روزهایی که هدف روزانه کامل شد
 *       last:   { m, t }               ← آخرین ماژول/درسکِ بازشده (برای «ادامه بده»)
 *       view:   { m: 'path'|'list' }   ← حالت نمایش فهرست هر ماژول }
 */
(function () {
  'use strict';
  var ADB = window.ADB = window.ADB || {};
  var KEY = 'adabiat12.gami.v1';

  function blank() { return { v: 1, seeded: false, days: {}, done: {}, badges: {}, goalDays: 0, last: null, view: {} }; }
  function load() {
    var G;
    try { var raw = localStorage.getItem(KEY); G = raw ? Object.assign(blank(), JSON.parse(raw)) : blank(); } catch (e) { G = blank(); }
    ['days', 'done', 'badges', 'view'].forEach(function (k) { if (!G[k] || typeof G[k] !== 'object') G[k] = {}; });
    return G;
  }
  function save(G) {
    // فقط ۷۰ روز اخیر نگه داشته می‌شود
    var keys = Object.keys(G.days);
    if (keys.length > 70) {
      keys.sort(function (a, b) { return dayMs(a) - dayMs(b); });
      keys.slice(0, keys.length - 70).forEach(function (k) { delete G.days[k]; });
    }
    try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { /* حافظه پر */ }
  }
  function dayStr(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dayMs(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }

  /* نشان‌ها. p(c) = پیشرفت از ۰ تا ۱؛ c = { S, G, doneCount, unitsDone, masteredTopics, examsDone } */
  var BADGES = [
    { id: 'first', i: '🌱', n: 'اولین قدم', d: 'اولین درسک را تمام کن', p: function (c) { return Math.min(1, c.doneCount); } },
    { id: 'topics10', i: '📚', n: 'ده درسک', d: '۱۰ درسک را تمام کن', p: function (c) { return c.doneCount / 10; }, of: 10, v: function (c) { return c.doneCount; } },
    { id: 'topics50', i: '🏛️', n: 'پنجاه درسک', d: '۵۰ درسک را تمام کن', p: function (c) { return c.doneCount / 50; }, of: 50, v: function (c) { return c.doneCount; } },
    { id: 'unit', i: '📖', n: 'یک درس کامل', d: 'همه‌ی درسک‌های یک درس (بخش) را تمام کن', p: function (c) { return Math.min(1, c.unitsDone); } },
    { id: 'master', i: '⭐', n: 'مسلط', d: 'بر یک درسک مسلط شو (همه‌ی کارت‌ها + ۸۰٪ در تمرین)', p: function (c) { return Math.min(1, c.masteredTopics); } },
    { id: 'streak3', i: '🔥', n: 'سه روز پیاپی', d: '۳ روز پشت‌سرهم درس بخوان', p: function (c) { return (c.S.streak.best || 0) / 3; }, of: 3, v: function (c) { return c.S.streak.best || 0; } },
    { id: 'streak7', i: '🚀', n: 'یک هفته‌ی کامل', d: '۷ روز پشت‌سرهم درس بخوان', p: function (c) { return (c.S.streak.best || 0) / 7; }, of: 7, v: function (c) { return c.S.streak.best || 0; } },
    { id: 'streak30', i: '👑', n: 'یک ماه پیاپی', d: '۳۰ روز پشت‌سرهم درس بخوان', p: function (c) { return (c.S.streak.best || 0) / 30; }, of: 30, v: function (c) { return c.S.streak.best || 0; } },
    { id: 'goal', i: '🎯', n: 'هدف‌گیر', d: 'هدف روزانه را کامل کن', p: function (c) { return Math.min(1, c.G.goalDays + (c.S.daily && c.S.daily.hit ? 1 : 0)); } },
    { id: 'exam', i: '⏱️', n: 'اولین آزمون', d: 'یک آزمون آنلاین یا شبیه‌ساز نهایی را تمام کن', p: function (c) { return Math.min(1, c.examsDone); } },
    { id: 'exam10', i: '🎓', n: 'آزمون‌باز', d: '۱۰ آزمون را تمام کن', p: function (c) { return c.examsDone / 10; }, of: 10, v: function (c) { return c.examsDone; } },
    { id: 'correct100', i: '✅', n: 'صد پاسخ درست', d: 'به ۱۰۰ سؤال درست جواب بده', p: function (c) { return c.S.correct / 100; }, of: 100, v: function (c) { return c.S.correct; } },
    { id: 'correct500', i: '💎', n: 'پانصد پاسخ درست', d: 'به ۵۰۰ سؤال درست جواب بده', p: function (c) { return c.S.correct / 500; }, of: 500, v: function (c) { return c.S.correct; } },
    { id: 'memory', i: '🧠', n: 'حافظه‌ی قوی', d: '۱۰ مورد را در جعبه‌ی لایتنر «یادگرفته» کن', p: function (c) { return (c.S.mastered || 0) / 10; }, of: 10, v: function (c) { return c.S.mastered || 0; } },
    { id: 'xp1000', i: '🌟', n: 'هزار امتیاز', d: 'در مجموع ۱۰۰۰ امتیاز بگیر', p: function (c) { return c.S.xp / 1000; }, of: 1000, v: function (c) { return c.S.xp; } }
  ];

  /* هفت روز اخیر (قدیمی ← امروز) برای نوار هفته */
  var WD = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه']; // getDay: 0 = یکشنبه
  function week(G) {
    var out = [], d = new Date();
    for (var i = 6; i >= 0; i--) {
      var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
      var k = dayStr(x);
      out.push({ key: k, label: WD[x.getDay()], xp: G.days[k] || 0, today: i === 0 });
    }
    return out;
  }

  /* مقداردهی اولیه از پیشرفت قبلی (فقط یک بار): روزهای زنجیره، درسک‌های تمام‌شده، نشان‌های گرفته‌شده بدون اعلان */
  function seed(G, S, todayStr, isDone, allTopicList) {
    if (G.seeded) return false;
    if (S.streak && S.streak.last && S.streak.count) {
      var base = dayMs(S.streak.last), n = Math.min(S.streak.count, 14);
      for (var i = 0; i < n; i++) { var k = dayStr(new Date(base - i * 86400000 + 3600000 * 2)); if (!G.days[k]) G.days[k] = 1; }
    }
    if (S.daily && S.daily.date && S.daily.xp) G.days[S.daily.date] = Math.max(G.days[S.daily.date] || 0, S.daily.xp);
    allTopicList.forEach(function (t) { if (isDone(t)) G.done[t.module + ':' + t.id] = Date.now(); });
    G.seeded = true;
    return true;
  }

  ADB.gami = { KEY: KEY, load: load, save: save, BADGES: BADGES, week: week, seed: seed, dayStr: dayStr };
})();
