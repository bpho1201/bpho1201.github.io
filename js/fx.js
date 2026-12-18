/* هدهد ۲.۱ — «حس و حرکت»: تنظیمات حس (صدا/لرزش/کاهش حرکت)، ماسکاتِ زنده، صداهای ساخته‌شده با Web Audio و لرزش.
 * فقط رابط کاربری؛ به محتوا و کلیدهای قبلی دست نمی‌زند. تنظیمات در کلید تازه‌ی adabiat12.prefs.v1.
 * API: window.HD = { prefs, setPref, reduced, mascot(state, opts), setMascot(el, state, line), line(state, n),
 *                    sfx(name), buzz(name), initSprite() } */
(function () {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;   // اجرا در node (validate.js)
  var PK = 'adabiat12.prefs.v1';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var P = { sound: true, haptic: true, reduce: null, nastaliq: true, song: true, vibe: 'normal', anger: true, boom: true, vol: 2 };   // reduce: null = پیروی از سیستم؛ nastaliq (۲.۴): خط نستعلیق برای بیت‌ها
  try { var raw = JSON.parse(localStorage.getItem(PK) || 'null'); if (raw && typeof raw === 'object') { if (typeof raw.sound === 'boolean') P.sound = raw.sound; if (typeof raw.haptic === 'boolean') P.haptic = raw.haptic; if (typeof raw.reduce === 'boolean') P.reduce = raw.reduce; if (typeof raw.nastaliq === 'boolean') P.nastaliq = raw.nastaliq; if (typeof raw.song === 'boolean') P.song = raw.song; if (raw.vibe === 'calm' || raw.vibe === 'normal' || raw.vibe === 'max') P.vibe = raw.vibe; if (typeof raw.anger === 'boolean') P.anger = raw.anger; if (typeof raw.boom === 'boolean') P.boom = raw.boom; if (raw.vol === 1 || raw.vol === 2 || raw.vol === 3) P.vol = raw.vol; } } catch (e) { }
  function savePrefs() { try { localStorage.setItem(PK, JSON.stringify(P)); } catch (e) { } }
  function reduced() { return P.reduce === true || (P.reduce === null && !!(mq && mq.matches)); }
  function applyMotion() { document.documentElement.classList.toggle('rm', reduced()); }
  applyMotion();
  function applyNq() { document.documentElement.classList.toggle('nq-off', !P.nastaliq); }
  applyNq();
  if (mq && mq.addEventListener) mq.addEventListener('change', applyMotion);

  /* ---------- جمله‌های ماسکات (متن رابط، نه محتوای آموزشی) ---------- */
  var LINES = {
    hype: ['بوووم! ترکوندی!', 'هوپ هوپ هورااا!', 'عالیییی! پرام سیخ شد', 'این دیگه شاهکار بود!', 'وای! برق‌آسا بود', 'دمت گرم! قلبم وایساد', 'ایول! بزن که بریم'],
    angry: ['اَه! این یکی رو باید می‌زدیم!', 'هوووف… حرصم گرفت! بیا روش حلش رو ببینیم', 'ای بابا! این سؤال دام داشت', 'پرام از حرص سیخ شد! دفعه‌ی بعد مال ماست', 'گرررر… این سؤال رو یادم می‌مونه!', 'نه نه نه! ولی عیبی نداره، جبران می‌کنیم'],
    proud: ['سه تا پشت‌سرهم! تاجم رو ببین', 'هوپ هوپ! داری گرم می‌شی', 'این شد یه چیزی!', 'به خودت افتخار کن', 'سه‌تایی شد؛ بریم برای پنج‌تایی'],
    excited: ['پنج تا پشت‌سرهم! پرهام سیخ شد', 'آتیش گرفتی! هوپ هوپ هوپ', 'بی‌نظیری امروز!', 'همه‌ی پرنده‌ها دارن نگات می‌کنن'],
    broke: ['ای وای! زنجیره‌ی {n}تایی شکست؛ دوباره می‌سازیمش', 'حیف شد! ولی {n} تا درست زدی، کم نیست', 'نزدیک بود! از نو شروع کنیم'],
    again: ['دو تا پشت‌سرهم؟ یه نفس بکش و آروم‌تر بخون', 'عجله نکن؛ اول صورت سؤال رو کامل بخون', 'روش حل این یکی رو با دقت ببین، کمکت می‌کنه'],
    comeback: ['دیدی تونستی!', 'برگشتی! همینه', 'آفرین، از اشتباه درس گرفتی'],
    idle: ['سلام! بزن بریم سراغ درس امروز', 'یه درسک کوتاه، یه قدم جلوتر', 'هر روز کمی، آخرش خیلی', 'آماده‌ای؟ من که آماده‌ام!', 'امروز چی یاد بگیریم؟', 'قدم‌به‌قدم تا نهایی', 'ده دقیقه وقت داری؟ کافیه', 'مرور امروز، نمره‌ی فردا', 'یه تمرین کوتاه بزنیم؟', 'با هم پیش می‌ریم'],
    done: ['هدف امروز کامل شد! آفرین', 'امروز عالی بودی', 'زنجیره‌ت امروز روشنه 🔥', 'بیشتر بخونی، جلوتری', 'فردا هم منتظرتم', 'امروز رو بردی!', 'یه مرور اضافه؟ ضرر نداره', 'کار امروزت تمومه؛ دمت گرم'],
    happy: ['آفرین! همین‌طور ادامه بده', 'درسته! عالی بود', 'دقیقاً همین!', 'دمت گرم!', 'ایول، درست زدی', 'همینه! ذهنت خوب کار می‌کنه', 'بی‌نقص!', 'یکی دیگه هم درست!', 'خوب فکر کردی', 'حرف نداشت', 'کاملاً درسته'],
    combo: ['{n} تا پشت‌سرهم! 🔥', 'داری می‌درخشی؛ {n} تا پشت‌سرهم!', '{n} تا بی‌اشتباه! ادامه بده', 'زنجیره‌ی درست‌ها: {n} 🔥', 'رکورد بزن! {n} تا پشت‌سرهم', 'نفس‌گیره! {n} تا درست', 'این فرمون رو نگه دار؛ {n} تا!', 'کسی جلودارت نیست! {n} تا'],
    thinking: ['بیا با هم ببینیم چطور حل می‌شه', 'روش حل رو قدم‌به‌قدم بخون', 'جوابت رو با پاسخ درست مقایسه کن', 'نکته‌ش توی روش حله', 'صادقانه نمره بده؛ به نفع خودته', 'یه لحظه فکر کنیم…', 'این یکی ارزش دقت داره', 'کلیدواژه‌ها رو پیدا کن'],
    sad: ['اشکال نداره، روش حلش رو ببین', 'عیبی نداره؛ از اشتباه بهتر یاد می‌گیریم', 'نزدیک بودی! روش حل رو ببین', 'این یکی رو با هم مرور می‌کنیم', 'غلط زدن بخشی از یادگرفتنه', 'نگران نباش، دفعه‌ی بعد درست می‌زنی', 'روش حل رو بخون، بعد بریم بعدی', 'می‌ره توی جعبه‌ی مرور؛ یادت می‌مونه', 'اشتباه امروز، درستِ فردا', 'آروم و با دقت؛ ادامه بده'],
    worried: ['امروز هنوز هدفت مونده', 'زنجیره‌ی {n} روزه‌ت رو نگه داریم؟', 'فقط چند امتیاز تا هدف امروز', 'یه درسک کوتاه، زنجیره سالم می‌مونه', 'دلم برای زنجیره‌ت شور می‌زنه!', 'قبل از خواب یه تمرین کوچیک بزنیم؟', 'امروز رو از دست نده', 'پنج دقیقه کافیه تا هدفت کامل شه'],
    celebrate: ['عالی بود! به خودت افتخار کن', 'یه درسک دیگه هم تموم شد!', 'این‌جوری تا نهایی چیزی نمونده', 'کارت فوق‌العاده بود', 'ایول! بریم درسک بعدی؟', 'داری حرفه‌ای می‌شی', 'تلاشت نتیجه داد', 'همین فرمون برو جلو'],
    low: ['شروع خوبی بود؛ دوباره امتحان کنیم؟', 'کارت‌ها رو یه بار دیگه ببین، بعد تمرین', 'هر تلاشی یه قدم جلوتره', 'اشتباه‌ها رو مرور کنیم، بهتر می‌شه', 'عجله نکن؛ دفعه‌ی بعد بهتره', 'من کنارتم؛ دوباره بزن', 'یاد گرفتن همینه؛ ادامه بده', 'مرور اشتباه‌ها معجزه می‌کنه'],
    sleep: ['زززز… فردا دوباره می‌بینمت', 'دیروقته؛ استراحت هم بخشی از درسه', 'خواب خوب، حافظه‌ی بهتر', 'شب بخیر! فردا ادامه می‌دیم', 'یه مرور کوتاه و بعد بخواب', 'مغزت شب‌ها درس‌ها رو مرتب می‌کنه', 'من یه چرت کوچیک می‌زنم…', 'فردا صبح با انرژی برگرد']
  };
  var lastLine = {};
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function line(set, n) {
    var L = LINES[set] || LINES.idle, i, tries = 0;
    do { i = Math.floor(Math.random() * L.length); tries++; } while (L.length > 1 && i === lastLine[set] && tries < 6);
    lastLine[set] = i;
    return L[i].replace('{n}', fa(n == null ? '' : n));
  }

  /* ---------- ماسکات: SVG درون‌خطی از روی design/logo-A.svg ---------- */
  var SPRITE = '<svg id="hd-sprite" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false" xmlns:xlink="http://www.w3.org/1999/xlink"><defs>' +
    '<clipPath id="hd-fc"><path d="M0,0 C-17,-22 -17,-64 0,-88 C17,-64 17,-22 0,0Z"/></clipPath>' +
    '<g id="hd-feather"><g clip-path="url(#hd-fc)"><rect x="-20" y="-95" width="40" height="100" style="fill:var(--hc1,#F28A1E)"/><rect x="0" y="-95" width="20" height="100" style="fill:var(--hc2,#E0761A)"/><rect x="-20" y="-66" width="40" height="7" style="fill:var(--hcw,#FFF4E6)"/><rect x="-20" y="-95" width="40" height="29" style="fill:var(--hct,#2A211F)"/></g></g>' +
    '<clipPath id="hd-wc"><path d="M146,146 C180,128 222,144 224,186 C200,204 162,200 146,184 C138,172 138,156 146,146Z"/></clipPath>' +
    '<g id="hd-wing"><g clip-path="url(#hd-wc)"><rect x="130" y="120" width="110" height="100" style="fill:var(--hw,#2A211F)"/>' +
    '<path d="M150,158 C176,150 204,156 228,170 L228,178 C204,165 176,160 150,166Z" fill="#FFF4E6"/><path d="M156,178 C180,172 204,178 228,192 L228,200 C204,187 180,181 156,186Z" fill="#FFF4E6"/><path d="M170,140 C190,136 210,142 228,152 L228,159 C210,149 190,144 170,147Z" fill="#FFF4E6"/></g></g>' +
    '</defs></svg>';
  function initSprite() { if (!document.getElementById('hd-sprite')) document.body.insertAdjacentHTML('afterbegin', SPRITE); }
  var CREST = [[91.5, 74.4, -38, .6], [99.7, 69.8, -20, .68], [109, 68, -2, .74], [118.3, 69.2, 16, .76], [126.8, 73.1, 34, .73], [133.6, 79.5, 52, .67], [138.2, 87.7, 70, .58]];
  var SVG = '<svg class="m-svg" viewBox="0 0 256 256" overflow="visible" aria-hidden="true" focusable="false" xmlns:xlink="http://www.w3.org/1999/xlink">' +
    '<ellipse class="m-shadow" cx="146" cy="242" rx="56" ry="7"/>' +
    '<g class="m-burst"><circle cx="140" cy="140" r="92" fill="none" stroke="#FFD27A" stroke-width="5" stroke-dasharray="14 18"/>' + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(function (a) { return '<path d="M140,24 l7,22 h-14z" fill="#F2B33D" transform="rotate(' + a + ' 140 140)"/>'; }).join('') + '</g>' +
    '<g class="m-all">' +
    '<g class="m-wing2"><use xlink:href="#hd-wing"/></g>' +
    '<g class="m-tail"><path d="M196,176 C222,178 244,196 250,222 C232,214 212,206 190,200Z" style="fill:var(--hw,#2A211F)"/><path d="M214,186 C228,192 238,202 242,212 L234,209 C228,200 220,194 210,191Z" fill="#FFF4E6"/></g>' +
    '<g class="m-legs" stroke="#3A2A24" stroke-width="7" stroke-linecap="round"><path d="M132,214 l-4,20 M156,214 l2,20"/><path d="M118,236 h18 M148,236 h18"/></g>' +
    '<g class="m-bodyg"><ellipse cx="152" cy="168" rx="64" ry="54" style="fill:var(--hb1,#E8A066)"/><ellipse cx="134" cy="184" rx="40" ry="32" style="fill:var(--hb2,#F7C99C)"/></g>' +
    '<g class="m-wing"><use xlink:href="#hd-wing"/></g>' +
    '<g class="m-head">' +
    '<g class="m-crest">' + CREST.map(function (c) { return '<use xlink:href="#hd-feather" transform="translate(' + c[0] + ',' + c[1] + ') rotate(' + c[2] + ') scale(' + c[3] + ')"/>'; }).join('') + '</g>' +
    '<circle cx="110" cy="98" r="46" style="fill:var(--hh,#F4B37C)"/>' +
    '<circle class="m-flush" cx="110" cy="98" r="46" fill="#E5402C"/>' +
    '<ellipse class="m-throat" cx="100" cy="132" rx="20" ry="13" style="fill:var(--hb2,#F7C99C)"/>' +
    '<path class="m-jaw" d="M78,108 C60,114 42,126 26,142 C44,130 60,122 80,114Z" fill="#2A1E1A"/>' +
    '<g class="m-beak"><path d="M76,96 C54,102 34,118 20,144 C40,126 56,116 80,111Z" fill="#3A2A24"/></g>' +
    '<g class="m-eye"><circle cx="96" cy="90" r="16.5" fill="#FFFFFF"/><g class="m-pupil"><circle cx="92" cy="92" r="9.5" fill="#1E1715"/><circle cx="89" cy="88" r="3.6" fill="#FFFFFF"/></g></g>' +
    '<path class="m-eye-happy" d="M81,95 Q96,76 111,95" fill="none" stroke="#1E1715" stroke-width="6" stroke-linecap="round"/>' +
    '<path class="m-eye-shut" d="M81,90 Q96,102 111,90" fill="none" stroke="#1E1715" stroke-width="5.5" stroke-linecap="round"/>' +
    '<path class="m-brow" d="M80,73 Q94,69 110,61" fill="none" stroke="#3A2A24" stroke-width="5" stroke-linecap="round"/>' +
    '<path class="m-brow-x" d="M78,66 L114,80" fill="none" stroke="#1E1715" stroke-width="7" stroke-linecap="round"/>' +
    '<path class="m-eye-star" d="M96,72 l5,12 13,1 -10,8 3,13 -11,-7 -11,7 3,-13 -10,-8 13,-1z" fill="#F2B33D" stroke="#9A6A12" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<g class="m-steam" fill="#E6E9F2"><g class="st1"><circle cx="150" cy="58" r="9"/><circle cx="160" cy="50" r="7"/><circle cx="146" cy="47" r="6"/></g><g class="st2"><circle cx="64" cy="58" r="8"/><circle cx="56" cy="49" r="6"/><circle cx="68" cy="46" r="5"/></g></g>' +
    '<g class="m-vein" stroke="#C62F3B" stroke-width="4" stroke-linecap="round" fill="none"><path d="M128,66 q4,-6 8,0 M132,58 v6 M124,62 h-6"/></g>' +
    '<ellipse class="m-cheek" cx="117" cy="113" rx="9" ry="5.5" fill="#EE7F5E" opacity=".5"/>' +
    '<path class="m-drop" d="M150,70 C156,80 158,86 154,90 C150,93 145,90 146,84 C146,80 148,76 150,70Z" fill="#7FD6F0"/>' +
    '<!--W-->' +
    '</g>' +
    '<g class="m-zzz" fill="#7C8BC9" font-family="Lalezar, Vazirmatn, sans-serif" font-weight="900"><text x="150" y="58" font-size="26">z</text><text x="170" y="36" font-size="20">z</text><text x="186" y="18" font-size="15">z</text></g>' +
    '<!--P-->' +
    '</g>' +
    '<g class="m-notes" fill="#F2B33D" font-family="Vazirmatn, sans-serif" font-weight="900"><text class="n1" x="14" y="96" font-size="30">♪</text><text class="n2" x="34" y="70" font-size="24">♫</text><text class="n3" x="4" y="58" font-size="20">♪</text></g>' +
    '<g class="m-q"><circle cx="42" cy="44" r="24" fill="#FFFFFF" stroke="#0A7C7C" stroke-width="4"/><text x="42" y="58" text-anchor="middle" font-size="36" font-family="Lalezar, Vazirmatn, sans-serif" fill="#0A7C7C">؟</text></g>' +
    '<g class="m-spark" fill="#F2B33D"><path d="M30,60 l4,10 10,4 -10,4 -4,10 -4,-10 -10,-4 10,-4z"/><path d="M220,40 l3,8 8,3 -8,3 -3,8 -3,-8 -8,-3 8,-3z"/><path d="M236,120 l2.5,6 6,2.5 -6,2.5 -2.5,6 -2.5,-6 -6,-2.5 6,-2.5z"/></g>' +
    '</svg>';
  /* ---------- ۳.۷: کمد لباس (adabiat12.wardrobe.v1) و وسیله‌های زمانی؛ SVG روی همان ماسکات در همه‌جا ---------- */
  var WK = 'adabiat12.wardrobe.v1', WEAR = null, OWN = [];
  try { var wr = JSON.parse(localStorage.getItem(WK) || 'null'); if (wr && typeof wr.on === 'string') WEAR = wr.on; if (wr && Array.isArray(wr.own)) OWN = wr.own.filter(function (x) { return typeof x === 'string'; }); } catch (e) { }
  // ۳.۱۷: آن‌چه پیش از کمد لباس پوشیده بود، مال خودش حساب شود
  if (WEAR && OWN.indexOf(WEAR) < 0) OWN.push(WEAR);
  var WEARS = {
    glasses: '<g class="hd-wear w-glasses"><circle cx="96" cy="91" r="19" fill="rgba(190,230,255,.28)" stroke="#1E1715" stroke-width="4.5"/><circle cx="135" cy="94" r="12.5" fill="rgba(190,230,255,.22)" stroke="#1E1715" stroke-width="4.5"/><path d="M115,90 Q118.5,85 122.5,91" fill="none" stroke="#1E1715" stroke-width="4"/><path d="M147,93 L156,90" stroke="#1E1715" stroke-width="4" stroke-linecap="round"/><path d="M86,82 Q92,78 99,80" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>',
    scarf: '<g class="hd-wear w-scarf"><path d="M74,128 Q112,152 160,134 L163,150 Q112,172 72,144Z" fill="#C62F3B"/><path d="M80,136 Q112,154 158,140" fill="none" stroke="#F2B33D" stroke-width="3.5" stroke-dasharray="6 7"/><path d="M134,146 L146,190 L131,192 L123,151Z" fill="#A72430"/><path d="M128,183 l2,9 M134,182 l2,9 M140,181 l2,9" stroke="#F2B33D" stroke-width="3" stroke-linecap="round"/></g>',
    gradcap: '<g class="hd-wear w-gradcap"><path d="M82,58 v14 q30,14 60,0 v-14" fill="#1E1715"/><path d="M52,52 L112,30 L172,52 L112,74Z" fill="#26201E" stroke="#3A322F" stroke-width="2"/><circle cx="112" cy="52" r="4.5" fill="#F2B33D"/><path d="M112,52 Q150,54 160,62 L162,86" fill="none" stroke="#F2B33D" stroke-width="3.5"/><path d="M156,84 h12 l-2,14 h-8z" fill="#F2B33D"/></g>',
    crown: '<g class="hd-wear w-crown"><path d="M80,66 L84,36 L98,52 L112,28 L126,52 L140,36 L144,66Z" fill="#F2B33D" stroke="#9A6A12" stroke-width="3" stroke-linejoin="round"/><path d="M80,66 h64 v8 h-64z" fill="#D9961F" stroke="#9A6A12" stroke-width="2.5"/><circle cx="112" cy="50" r="5" fill="#C62F3B"/><circle cx="94" cy="58" r="3.5" fill="#1F8FD6"/><circle cx="130" cy="58" r="3.5" fill="#1F8FD6"/><path d="M90,44 l2,-6 M134,44 l-2,-6" stroke="#FFF4C8" stroke-width="2.5" stroke-linecap="round"/></g>'
  };
  // ۳.۱۷: لباس‌های تازه‌ی کمد
  WEARS.bowtie = '<g class="hd-wear w-bowtie"><path d="M106,148 L84,136 Q80,148 84,160Z" fill="#7B4FC9" stroke="#4A2C86" stroke-width="3" stroke-linejoin="round"/><path d="M114,148 L136,136 Q140,148 136,160Z" fill="#7B4FC9" stroke="#4A2C86" stroke-width="3" stroke-linejoin="round"/><circle cx="110" cy="148" r="7" fill="#9C72E6" stroke="#4A2C86" stroke-width="3"/><circle cx="92" cy="144" r="2.4" fill="#E9DDFF"/><circle cx="128" cy="144" r="2.4" fill="#E9DDFF"/><circle cx="91" cy="153" r="2.4" fill="#E9DDFF"/><circle cx="129" cy="153" r="2.4" fill="#E9DDFF"/></g>';
  WEARS.flower = '<g class="hd-wear w-flower" transform="translate(142 70)">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse cx="0" cy="-11" rx="7" ry="10" fill="#FF7FA8" stroke="#C2457A" stroke-width="2" transform="rotate(' + a + ')"/>'; }).join('') + '<circle r="6.5" fill="#FFD23F" stroke="#B88A12" stroke-width="2"/><path d="M-6,14 q-8,8 -18,6 q6,-10 18,-6z" fill="#3BA55C"/></g>';
  WEARS.headphones = '<g class="hd-wear w-headphones"><path d="M78,92 Q78,40 118,42 Q154,44 152,96" fill="none" stroke="#2B2F3A" stroke-width="9" stroke-linecap="round"/><path d="M78,92 Q78,40 118,42 Q154,44 152,96" fill="none" stroke="#4C5568" stroke-width="3" stroke-linecap="round"/><rect x="138" y="86" width="24" height="32" rx="11" fill="#E5402C" stroke="#2B2F3A" stroke-width="4"/><rect x="144" y="93" width="12" height="18" rx="6" fill="#FF8A6E"/></g>';
  WEARS.turban = '<g class="hd-wear w-turban"><path d="M66,74 Q70,34 112,30 Q156,32 160,76 Q112,58 66,74Z" fill="#F4F1EA" stroke="#B8AE98" stroke-width="3"/><path d="M70,66 Q112,44 156,68 M74,56 Q112,36 152,58" fill="none" stroke="#D8CFBB" stroke-width="3"/><circle cx="112" cy="46" r="7" fill="#1F8FD6" stroke="#B88A12" stroke-width="2.5"/><path d="M112,39 q6,-16 -2,-24" fill="none" stroke="#C62F3B" stroke-width="3.5" stroke-linecap="round"/></g>';
  var PROPS = {
    tea: '<g class="hd-prop p-tea"><path class="p-steam" d="M50,150 q-8,-10 0,-20 q8,-10 0,-20 M64,150 q-8,-10 0,-20 q8,-10 0,-20" fill="none" stroke="#B9C3CC" stroke-width="3.5" stroke-linecap="round"/><path d="M36,158 h44 l-6,34 q-16,8 -32,0z" fill="#FFFFFF" stroke="#7A4A2B" stroke-width="3"/><path d="M40,166 h36 l-3,18 q-15,6 -30,0z" fill="#B8551E" opacity=".9"/><path d="M80,166 q14,2 10,14 q-3,8 -12,6" fill="none" stroke="#7A4A2B" stroke-width="4"/><path d="M28,196 h60" stroke="#7A4A2B" stroke-width="4" stroke-linecap="round"/></g>',
    book: '<g class="hd-prop p-book"><path d="M30,178 l40,-10 40,10 v40 l-40,-10 -40,10z" fill="#0A7C7C" stroke="#064F4F" stroke-width="3" stroke-linejoin="round"/><path d="M70,168 v40" stroke="#064F4F" stroke-width="3"/><path d="M38,186 l24,-6 M38,196 l24,-6 M78,180 l24,6 M78,190 l24,6" stroke="#E6FBF8" stroke-width="3" stroke-linecap="round"/></g>'
  };
  function wearSVG(w) { return WEARS[w] || ''; }
  function wSave() { try { localStorage.setItem(WK, JSON.stringify({ v: 1, on: WEAR, own: OWN })); } catch (e) { } }
  function setWear(w) { WEAR = WEARS[w] ? w : null; if (WEAR && OWN.indexOf(WEAR) < 0) OWN.push(WEAR); wSave(); }
  function addOwn(w) { if (WEARS[w] && OWN.indexOf(w) < 0) { OWN.push(w); wSave(); } }
  function svgFor(o) { var w = o.wear === undefined ? WEAR : o.wear; return SVG.replace('<!--W-->', wearSVG(w)).replace('<!--P-->', PROPS[o.prop] || ''); }

  var STATES = ['idle', 'happy', 'thinking', 'sad', 'worried', 'celebrate', 'sleep', 'proud', 'excited', 'surprised', 'angry', 'hype'];
  /* opts: { size: px, say: متن حباب, cls: کلاس اضافه, bubble: 'side'|'top'|false } */
  function mascot(state, opts) {
    opts = opts || {};
    var s = opts.size || 96;
    var w = opts.wear === undefined ? WEAR : opts.wear;
    return '<div class="masc s-' + (state || 'idle') + (opts.cls ? ' ' + opts.cls : '') + (w && WEARS[w] ? ' w-on wear-' + w : '') + '" data-state="' + (state || 'idle') + '">' +
      '<div class="m-fig" style="width:' + s + 'px;height:' + s + 'px">' + svgFor(opts) + '</div>' +
      (opts.say ? '<div class="m-bubble" role="status">' + opts.say + '</div>' : '') + '</div>';
  }
  function setMascot(el, state, say) {
    if (!el) return;
    STATES.forEach(function (k) { el.classList.remove('s-' + k); });
    void el.offsetWidth;                      // انیمیشن از نو شروع شود
    el.classList.add('s-' + state); el.setAttribute('data-state', state);
    if (say != null) {
      var b = el.querySelector('.m-bubble');
      if (!b) { b = document.createElement('div'); b.className = 'm-bubble'; b.setAttribute('role', 'status'); el.appendChild(b); }
      b.textContent = say; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    }
  }

  /* ---------- صدا: سنتز در لحظه با Web Audio (صفر بایت فایل) ---------- */
  var AC = null, master = null;
  function ctx() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try { AC = new C(); master = AC.createGain(); master.gain.value = 0.22; master.connect(AC.destination); } catch (e) { AC = null; }
    return AC;
  }
  // نت با پوش نرم: f فرکانس، t شروع (ثانیه از حالا)، d طول، v بلندی، type موج، f2 لغزش فرکانس
  function tone(f, t, d, v, type, f2) {
    var c = AC, o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + t;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + 0.03);
  }
  var SFX = {
    tap: function () { tone(1650, 0, 0.045, 0.06, 'sine', 1400); },
    correct: function () { tone(1046.5, 0, 0.16, 0.5, 'sine'); tone(1568, 0.075, 0.38, 0.45, 'sine'); tone(3136, 0.075, 0.2, 0.05, 'sine'); },
    wrong: function () { tone(311, 0, 0.16, 0.38, 'triangle', 262); tone(233, 0.13, 0.24, 0.34, 'triangle', 196); },
    combo: function () { [1046.5, 1318.5, 1568].forEach(function (f, i) { tone(f, i * 0.07, 0.18, 0.36, 'sine'); }); tone(2093, 0.21, 0.32, 0.22, 'sine'); },
    combo10: function () { [1046.5, 1318.5, 1568, 2093].forEach(function (f, i) { tone(f, i * 0.065, 0.2, 0.36, 'sine'); tone(f * 2, i * 0.065, 0.12, 0.04, 'sine'); }); tone(2637, 0.28, 0.45, 0.2, 'sine'); },
    fanfare: function () { [523.25, 659.25, 783.99].forEach(function (f, i) { tone(f, i * 0.11, 0.2, 0.34, 'triangle'); }); [523.25, 659.25, 783.99, 1046.5].forEach(function (f) { tone(f, 0.36, 0.75, 0.2, 'sine'); }); tone(2093, 0.4, 0.5, 0.06, 'sine'); },
    badge: function () { [1568, 2093, 2637, 3136].forEach(function (f, i) { tone(f, i * 0.06, 0.4, 0.18, 'sine'); }); },
    unlock: function () { tone(523.25, 0, 0.12, 0.22, 'triangle'); tone(783.99, 0.09, 0.14, 0.24, 'triangle'); [1046.5, 1318.5, 1568, 2093].forEach(function (f, i) { tone(f, 0.2 + i * 0.07, 0.34, 0.2, 'sine'); }); tone(4186, 0.5, 0.4, 0.03, 'sine'); },
    rank: function () { [659.25, 830.61, 987.77, 1318.5].forEach(function (f, i) { tone(f, i * 0.09, 0.3, 0.24, 'triangle'); }); [1318.5, 1661.2, 1975.5].forEach(function (f) { tone(f, 0.4, 0.7, 0.12, 'sine'); }); },
    hoopoe: function () { song('call'); },
    tick: function () { tone(1200, 0, 0.03, 0.05, 'square', 900); },
    streak: function () { tone(392, 0, 0.5, 0.25, 'triangle', 784); [783.99, 987.77, 1174.66].forEach(function (f, i) { tone(f, 0.32 + i * 0.09, 0.3, 0.28, 'sine'); }); }
  };
  /* ---------- ۳.۱۴: آوازِ هدهد — «هوپ‌هوپ‌هوپ» توخالی و بم، مثل هدهدِ واقعی (Upupa epops) ----------
     هر «هوپ»: پایه‌ی سینوسی ~۴۰۰–۵۲۰ هرتز با لغزش کوچکِ رو به پایین، هارمونیک دوم ضعیف، صافیِ پایین‌گذر،
     کمی نفس (نویز باندگذر)؛ فاصله‌ی نت‌ها ~۰٫۲۵ ثانیه، مثل آواز اصلی. */
  var NOISE = null;
  function noiseBuf(c) { if (NOISE) return NOISE; var n = c.sampleRate * 0.4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; NOISE = b; return b; }
  function hoop(t, f, d, v, f2) {
    v = v * [0, .45, .8, 1.15][P.vol || 2];
    var c = AC, t0 = c.currentTime + t, end = t0 + d;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.7;
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.035); g.gain.setValueAtTime(v, t0 + d * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    lp.connect(g); g.connect(master);
    [[1, 1], [2, 0.16], [3, 0.04]].forEach(function (h) {
      var o = c.createOscillator(), og = c.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f * h[0] * 1.03, t0); o.frequency.exponentialRampToValueAtTime(f * h[0], t0 + 0.04);
      o.frequency.exponentialRampToValueAtTime((f2 || f * 0.93) * h[0], end);
      og.gain.value = h[1]; o.connect(og); og.connect(lp); o.start(t0); o.stop(end + 0.05);
    });
    try { var ns = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain(); ns.buffer = noiseBuf(c); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
      ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(v * 0.09, t0 + 0.03); ng.gain.exponentialRampToValueAtTime(0.0001, end);
      ns.connect(bp); bp.connect(ng); ng.connect(master); ns.start(t0); ns.stop(end + 0.05); } catch (e) { }
  }
  function chirp(t, f1, f2, d, v) { tone(f1, t, d, v * [0, .45, .8, 1.15][P.vol || 2], 'sine', f2); }
  // هر آواز: [زمانِ شروع، فرکانس، طول، بلندی، فرکانسِ پایان]؛ dur: طول کل برای انیمیشن نوک
  var SONGS = {
    call: { n: [[0, 470, .13, .5], [.26, 470, .13, .5], [.52, 470, .14, .5]], dur: .75 },
    hello: { n: [[0, 480, .12, .45], [.24, 500, .14, .45]], dur: .45 },
    happy: { n: [[0, 470, .11, .45], [.2, 490, .11, .45], [.4, 515, .13, .48]], dur: .6 },
    proud: { n: [[0, 470, .12, .48], [.24, 470, .12, .48], [.48, 470, .12, .48], [.8, 560, .16, .45, 540]], dur: 1 },
    excited: { n: [[0, 480, .09, .42], [.15, 500, .09, .42], [.3, 520, .09, .44], [.45, 545, .09, .44], [.6, 580, .16, .46, 600]], c: [[.82, 1400, 2100, .08, .05], [.92, 1500, 2300, .08, .05]], dur: 1.05 },
    party: { n: [[0, 470, .12, .48], [.24, 470, .12, .48], [.48, 470, .12, .48], [.95, 520, .12, .48], [1.19, 520, .12, .48], [1.43, 560, .18, .5, 600]], c: [[1.7, 1500, 2400, .07, .05], [1.79, 1600, 2500, .07, .05], [1.88, 1700, 2700, .09, .05]], dur: 2 },
    sad: { n: [[0, 440, .22, .38, 400], [.38, 400, .34, .34, 340]], dur: .8 },
    sleepy: { n: [[0, 400, .4, .25, 360]], dur: .5 },
    curious: { n: [[0, 430, .2, .42, 540]], dur: .3 },
    angry: { n: [[0, 380, .07, .5, 330], [.1, 380, .07, .5, 330], [.2, 375, .07, .5, 325], [.34, 340, .16, .5, 280]], dur: .55 },
    hype: { n: [[0, 500, .07, .44], [.1, 530, .07, .44], [.2, 560, .07, .46], [.3, 600, .14, .48, 640]], c: [[.46, 1500, 2600, .07, .06], [.55, 1700, 2900, .08, .06], [.66, 2000, 3200, .1, .05]], dur: .8 },
    surprised: { n: [], c: [[0, 1200, 1900, .07, .06]], n2: [[.12, 560, .12, .45, 520]], dur: .3 }
  };
  function song(kind) {
    var S = SONGS[kind] || SONGS.call;
    (S.n || []).concat(S.n2 || []).forEach(function (x) { hoop(x[0], x[1], x[2], x[3], x[4]); });
    (S.c || []).forEach(function (x) { chirp(x[0], x[1], x[2], x[3], x[4]); });
    return S;
  }
  var lastSing = 0;
  // kind: نوع آواز؛ el: عنصر .masc برای باز شدن نوک، پف گلو و نت‌ها
  function sing(kind, el) {
    var S = SONGS[kind] || SONGS.call, now = Date.now();
    if (now - lastSing < 250) return 0; lastSing = now;
    if (el && !reduced()) {
      el.classList.remove('singing'); void el.offsetWidth; el.classList.add('singing');
      el.style.setProperty('--hoops', Math.max(1, (S.n || []).length + (S.n2 || []).length));
      clearTimeout(el._sg); el._sg = setTimeout(function () { el.classList.remove('singing'); }, S.dur * 1000 + 250);
    }
    if (!P.sound || !P.song) return S.dur;
    var c = ctx(); if (!c) return S.dur;
    try { if (c.state === 'suspended') c.resume(); song(kind); } catch (e) { }
    return S.dur;
  }
  function sfx(name) {
    if (name === 'hoopoe') { if (!P.song) return; name = 'hoopoe'; }
    if (!P.sound || !SFX[name]) return;
    var c = ctx(); if (!c) return;
    try { if (c.state === 'suspended') c.resume(); SFX[name](); } catch (e) { }
  }
  // AudioContext باید با لمس کاربر باز شود (سیاست autoplay)
  function unlock() { var c = ctx(); if (c && c.state === 'suspended') { try { c.resume(); } catch (e) { } } }
  document.addEventListener('pointerdown', unlock, { passive: true, capture: true });

  /* ---------- لرزش: پل بومی اندروید (HodhodNative)، وگرنه navigator.vibrate ---------- */
  var HAP = { unlock: [20, 50, 20, 50, 80], rank: [16, 40, 30], light: [12], correct: [14], wrong: [28, 60, 28], combo: [16, 40, 16, 40, 26], celebrate: [20, 60, 40, 60, 60], badge: [10, 40, 10] };
  function buzz(name) {
    if (!P.haptic) return;
    var p = HAP[name] || HAP.light;
    try {
      if (window.HodhodNative && window.HodhodNative.vibrate) { window.HodhodNative.vibrate(p.join(',')); return; }
      if (navigator.vibrate) navigator.vibrate(p.length === 1 ? p[0] : p);
    } catch (e) { }
  }

  window.HD = {
    prefs: function () { return { sound: P.sound, song: P.song, vibe: P.vibe, anger: P.anger, boom: P.boom, vol: P.vol, haptic: P.haptic, reduce: reduced(), reduceAuto: P.reduce === null, nastaliq: P.nastaliq }; },
    setPref: function (k, v) { if (k in P) { P[k] = v; savePrefs(); if (k === 'reduce') applyMotion(); if (k === 'nastaliq') applyNq(); } },
    wear: function () { return WEAR; }, setWear: setWear, WEARS: Object.keys(WEARS), owned: function () { return OWN.slice(); }, addOwn: addOwn,
    reduced: reduced, mascot: mascot, setMascot: setMascot, line: line, sfx: sfx, sing: sing, buzz: buzz, initSprite: initSprite, LINES: LINES
  };
})();
