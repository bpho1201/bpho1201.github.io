/* هسته‌ی داده‌ها: ثبت ماژول‌ها و محتوای آن‌ها.
 * این فایل باید پیش از فایل‌های محتوا بارگذاری شود.
 */
(function () {
  'use strict';
  var ADB = window.ADB = window.ADB || {};
  ADB.modules = ADB.modules || [];       // فهرست ماژول‌ها به ترتیب نمایش
  ADB.content = ADB.content || {};       // محتوای هر ماژول: { units: [...] }

  /** ثبت یک ماژول (کارت صفحه‌ی اصلی) */
  ADB.registerModule = function (m) {
    // m = { id, title, desc, icon, color, status: 'active' | 'soon' }
    ADB.modules.push(m);
    if (!ADB.content[m.id]) ADB.content[m.id] = { units: [] };
  };

  function cleanCtx(x) {
    // خط بیت (~مصراع / مصراع) را برای «روش حل» یک‌خطی می‌کند
    return String(x).split('\n').map(function (l) { return l.replace(/^~\s*/, ''); }).join(' ');
  }

  /* سؤال تستی خودکار برای هر فلش‌کارت (autoMc):
   * گزینه‌ها = معنی درست + ۳ معنی دیگر از همین درس (در صورت کمبود: درس‌های دیگرِ همین ماژول)،
   * انتخاب قطعی (بدون تصادف) بر اساس شماره‌ی کارت، همه‌ی گزینه‌ها متمایز. */
  function autoMc(moduleId, t, pool) {
    var items = t.items, n = items.length;
    items.forEach(function (it, i) {
      var right = String(it.b).trim(), picked = [], seen = {};
      seen[right] = 1;
      function tryAdd(b) {
        b = String(b).trim();
        if (picked.length < 3 && b && !seen[b]) { seen[b] = 1; picked.push(b); }
      }
      // همین درس: از یک نقطه‌ی شروعِ قطعی، با گام ثابت
      if (n > 1) {
        var start = (i * 7 + 3) % n;
        for (var k = 0; k < n && picked.length < 3; k++) {
          var j = (start + k * 5) % n;
          if (n % 5 === 0) j = (start + k) % n; // گام ۵ با n مضرب ۵ همه را نمی‌پوشاند
          if (j !== i) tryAdd(items[j].b);
        }
        for (var k2 = 1; k2 < n && picked.length < 3; k2++) tryAdd(items[(i + k2) % n].b);
      }
      // کمبود: معنی‌های درس‌های دیگرِ همین ماژول
      if (picked.length < 3 && pool.length) {
        var s2 = (i * 11 + t.id.length) % pool.length;
        for (var k3 = 0; k3 < pool.length && picked.length < 3; k3++) tryAdd(pool[(s2 + k3) % pool.length]);
      }
      if (picked.length < 3) return; // گزینه‌ی کافی نیست؛ سؤالی ساخته نمی‌شود
      var a = i % 4, o = picked.slice();
      o.splice(a, 0, right);
      var s = ['«' + it.f + '» در این درس یعنی «' + right + '».'];
      if (it.x) s.push('در متن: ' + cleanCtx(it.x));
      s.push('گزینه‌های دیگر معنی واژه‌های دیگرِ همین درس‌اند.');
      t.questions.push({ t: 'mc', q: 'معنی «' + it.f + '» چیست؟', o: o, a: a, s: s, id: moduleId + ':' + t.id + ':w' + (i + 1), auto: true });
    });
  }

  /** افزودن یک بخش (unit) شامل چند درس به یک ماژول */
  ADB.addUnit = function (moduleId, unit) {
    if (!ADB.content[moduleId]) ADB.content[moduleId] = { units: [] };
    unit.topics.forEach(function (t) {
      t.module = moduleId;
      t.unit = unit.id;
      t.questions = t.questions || [];
      t.cards = t.cards || [];
      // شناسه‌ی پایدار برای هر سؤال: moduleId:topicId:q<index>
      t.questions.forEach(function (q, i) {
        if (!q.id) q.id = moduleId + ':' + t.id + ':q' + (i + 1);
      });
      // فلش‌کارت‌ها: moduleId:topicId:f<index> — فقط به انتها اضافه کنید
      (t.items || []).forEach(function (it, i) {
        if (!it.id) it.id = moduleId + ':' + t.id + ':f' + (i + 1);
        it.kind = 'card';
        it.topic = t.id;
        it.module = moduleId;
      });
    });
    // سؤال‌های خودکار (پس از سؤال‌های دست‌نویس)؛ استخر جایگزین = معنی‌های کل ماژول تا این لحظه
    var pool = [];
    ADB.content[moduleId].units.concat([unit]).forEach(function (u) {
      u.topics.forEach(function (t) { (t.items || []).forEach(function (it) { pool.push(it.b); }); });
    });
    unit.topics.forEach(function (t) {
      if (t.autoMc && t.items && t.items.length) autoMc(moduleId, t, pool);
      t.questions.forEach(function (q) { q.topic = t.id; q.module = moduleId; });
    });
    ADB.content[moduleId].units.push(unit);
  };

  /* ---------- آزمون آنلاین ----------
   * ADB.examSubjects: فهرست ۹ مبحث (ترتیب نمایش). ADB.examSets[id]: مجموعه‌ی آزمون‌های هر مبحث.
   * set = { id, title, icon, exams: [{ title, level, time?(ثانیه، پیش‌فرض ۹۰۰), q: [{ c, q, o[4], a, s }] }] } */
  ADB.examSets = ADB.examSets || {};
  ADB.examSubjects = [
    { id: 's01', title: 'ستایش و درس ۱: ملکا ذکر تو گویم، شکر نعمت', icon: '🤲' },
    { id: 's02', title: 'درس ۲ و ۳: مست و هشیار، آزادی', icon: '🕊️' },
    { id: 's03', title: 'درس ۵ و ۶: دماوندیه، نی‌نامه', icon: '🏔️' },
    { id: 's04', title: 'درس ۷ و ۸: در حقیقت عشق، از پاریز تا پاریس', icon: '❤️' },
    { id: 's05', title: 'درس ۹ و ۱۰: کویر، فصل شکوفایی', icon: '🏜️' },
    { id: 's06', title: 'درس ۱۱ و ۱۲: آن شب عزیز، گذر سیاوش از آتش', icon: '🔥' },
    { id: 's07', title: 'درس ۱۳ و ۱۴: خوان هشتم، سی مرغ و سیمرغ', icon: '⚔️' },
    { id: 's08', title: 'درس ۱۶ و ۱۷: کباب غاز، خنده‌ی تو', icon: '🍗' },
    { id: 's09', title: 'درس ۱۸ و نیایش: عشق جاودانی، لطف تو', icon: '♾️' }
  ];
  ADB.addExamSet = function (set) {
    set.exams.forEach(function (ex, n) {
      ex.n = n; ex.time = ex.time || 900;
      ex.q.forEach(function (q, i) { q.id = 'x:' + set.id + ':' + (n + 1) + ':' + (i + 1); });
    });
    ADB.examSets[set.id] = set;
  };

  /* ---------- آزمون شبیه‌ساز نهایی ----------
   * ADB.simExams: برگه‌های کامل نهایی به ترتیب افزودن.
   * ex = { id, title, src, date?, time(دقیقه), parts: [{ t, items: [{ q, bar, a, l?, n? }] }] } */
  ADB.simExams = ADB.simExams || [];
  ADB.addSimExam = function (ex) {
    var k = 0, tot = 0;
    ex.parts.forEach(function (p) { p.items.forEach(function (it) { k++; it.k = k; it.id = 'n:' + ex.id + ':' + k; tot += +it.bar || 0; }); });
    ex.count = k; ex.total = Math.round(tot * 100) / 100; ex.time = ex.time || 90;
    ex.origTitle = ex.title; ex.origSrc = ex.src; ex.origDate = ex.date;
    ex.num = ADB.simExams.length + 1;
    ex.title = 'آزمون شماره ' + String(ex.num).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; });
    ex.src = ''; ex.date = '';
    ADB.simExams.push(ex);
  };
})();
