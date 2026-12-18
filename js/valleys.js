/* هدهد ۲.۴ — نقشه‌ی مسیر هفت وادی (فقط رابط؛ بدون داده و بدون کلید ذخیره‌سازی)
 * window.HV = { KEYS, scene(i), body(i), sarlowh() }
 *  - scene(i): منظره‌ی درون‌خطی SVG سربرگ وادی i (۰ تا ۶). رنگ‌ها همه از متغیرهای CSS هر وادی
 *    (--sk1, --sk2, --l1, --l2, --l3, --ac, --ac2, --vink) تا روز و شب فقط در app.css عوض شوند.
 *  - body(i): لایه‌ی پس‌زمینه‌ی بدنه‌ی وادی (نقش تکرارشونده + جای جاده که app.js پس از چیدمان می‌کشد).
 *  - sarlowh(): سرلوح کوچک تزئینی بالای کارت درس (کاشی و ترنج، لاجوردی و طلایی).
 * در node (validate.js) بی‌اثر است.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  var KEYS = ['talab', 'eshgh', 'marefat', 'esteghna', 'tohid', 'heyrat', 'fana'];
  function F(v) { return ' style="fill:var(--' + v + ')"'; }
  function S(v, w) { return ' style="fill:none;stroke:var(--' + v + ');stroke-width:' + w + ';stroke-linecap:round;stroke-linejoin:round"'; }
  function sky(k) {
    return '<defs><linearGradient id="vs-' + k + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sk1)"/><stop offset="1" style="stop-color:var(--sk2)"/></linearGradient></defs>' +
      '<rect width="640" height="160" fill="url(#vs-' + k + ')"/>';
  }
  function star4(x, y, r, cls) { return '<path class="' + (cls || '') + '" d="M' + x + ' ' + (y - r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z"' + F('ac') + '/>'; }
  function flame(x, y, s, cls) {
    return '<g class="' + (cls || '') + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><g class="fl-in">' +
      '<path d="M0 0 C-17 -4 -20 -24 -8 -40 C-6 -30 0 -28 2 -34 C4 -46 0 -56 -4 -64 C14 -56 24 -36 20 -18 C18 -8 10 0 0 0Z"' + F('ac') + '/>' +
      '<path d="M0 0 C-9 -2 -11 -14 -4 -24 C-2 -18 2 -18 3 -22 C10 -16 12 -6 6 -2 C4 -1 2 0 0 0Z"' + F('ac2') + '/></g></g>';
  }
  function bird(x, y, s) { return '<path d="M' + (x - 7 * s).toFixed(1) + ' ' + y.toFixed(1) + ' Q' + (x - 3.5 * s).toFixed(1) + ' ' + (y - 5 * s).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + 0.5 * s).toFixed(1) + ' Q' + (x + 3.5 * s).toFixed(1) + ' ' + (y - 5 * s).toFixed(1) + ' ' + (x + 7 * s).toFixed(1) + ' ' + y.toFixed(1) + '"' + S('vink', 1.7) + '/>'; }
  /* منظره در viewBox ۶۴۰×۱۶۰: لایه‌های پهن (تپه، دشت، مه) با W() از ۴۰۰ به ۶۴۰ کشیده می‌شوند و عنصرهای اصلی (خورشید، گنبد…)
   * در گروه وسط (x از ۱۲۰ تا ۵۲۰). گوشی (slice) حدود x=۱۳۰..۵۱۰ را نشان می‌دهد، تبلت تقریباً همه را؛ گوشه‌ی بالا-راست زیر تابلوی نام است. */
  function W(d, fill, extra) { return '<path transform="scale(1.6 1)" d="' + d + '"' + (fill.charAt(0) === '#' ? ' fill="' + fill + '"' : F(fill)) + (extra || '') + '/>'; }
  function wrap(k, layers, focal) {
    return '<svg class="vscene" viewBox="0 0 640 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' + sky(k) + layers + '<g transform="translate(120 0)">' + (focal || '') + '</g></svg>';
  }
  var SCENES = [
    // ۱) طلب: بیابان، خورشید پایین، تپه‌های شنی، رد پا، نخل تنها
    function () {
      return wrap('talab',
        W('M0 112 L36 105 L64 107 L92 97 L126 101 L158 93 L198 104 L252 99 L300 107 L344 100 L400 108 V160 H0Z', 'l1') +
        '<g transform="translate(120 0)"><circle cx="110" cy="70" r="44"' + F('ac') + ' opacity=".22" class="v-glow"/><circle cx="110" cy="70" r="25"' + F('ac') + '/></g>' +
        W('M0 128 C60 106 112 106 172 122 C222 136 272 110 330 113 C360 114 386 121 400 125 V160 H0Z', 'l2'),
        '<path d="M322 130 C320 118 321 108 326 100" ' + S('vink', 3) + '/>' +
        '<path d="M326 100 q-14 -6 -24 4 M326 100 q-12 -12 -22 -10 M326 100 q2 -14 14 -16 M326 100 q12 -6 22 2 M326 100 q14 4 18 14"' + S('vink', 2.6) + '/>' +
        '<path d="M-120 146 C-20 131 90 134 190 145 C270 156 400 133 520 141 V160 H-120Z"' + F('l3') + '/>' +
        [[150, 152], [168, 148], [186, 150], [204, 146], [222, 149], [240, 145], [258, 148]].map(function (p, i) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="3.4" ry="1.8"' + F('ac2') + ' opacity="' + (0.75 - i * 0.07).toFixed(2) + '"/>'; }).join(''));
    },
    // ۲) عشق: آسمان گرم، شعله‌ها، پروانه‌ی گرد شعله، اخگرها
    function () {
      return wrap('eshgh',
        W('M0 118 C80 100 150 112 220 104 C290 96 340 108 400 102 V160 H0Z', 'l1') +
        W('M0 140 C90 128 160 134 200 136 C260 138 330 126 400 132 V160 H0Z', 'l2'),
        '<ellipse cx="206" cy="148" rx="120" ry="26"' + F('ac') + ' opacity=".25" class="v-glow"/>' +
        flame(176, 146, 0.9, 'fl fl1') + flame(206, 150, 1.25, 'fl fl2') + flame(236, 147, 0.8, 'fl fl3') +
        '<g class="moth"><g transform="translate(150 70)"><ellipse cx="-5" cy="0" rx="6" ry="4"' + F('vink') + ' transform="rotate(-25)"/><ellipse cx="5" cy="0" rx="6" ry="4"' + F('vink') + ' transform="rotate(25)"/><rect x="-1" y="-4" width="2" height="9" rx="1"' + F('vink') + '/></g></g>' +
        [[150, 100, 1.8], [250, 70, 1.4], [196, 52, 1.6], [226, 92, 1.2], [168, 78, 1.1]].map(function (e, i) { return '<circle class="emb e' + i + '" cx="' + e[0] + '" cy="' + e[1] + '" r="' + e[2] + '"' + F('ac2') + '/>'; }).join('') +
        '<path d="M-120 154 C0 148 200 152 520 148 V160 H-120Z"' + F('l3') + '/>');
    },
    // ۳) معرفت: آسمان شب و ستاره‌ها، هلال، راه‌های چندشاخه به سوی افق، فانوس
    function () {
      return wrap('marefat',
        '<g transform="translate(120 0)">' + star4(40, 30, 5, 'tw t1') + star4(196, 22, 4, 'tw t2') + star4(236, 46, 5, 'tw t3') + star4(330, 96, 3, 'tw t1') + star4(-60, 40, 4, 'tw t2') + star4(14, 80, 3, 'tw t3') + star4(178, 66, 3, 'tw t1') + star4(450, 30, 4, 'tw t3') +
        '<path d="M118 30 a24 24 0 1 0 22 32 a19 19 0 1 1 -22 -32Z"' + F('ac') + '/></g>' +
        W('M0 114 L50 100 L96 108 L150 94 L206 106 L262 96 L320 106 L400 98 V160 H0Z', 'l1') +
        W('M0 124 C100 114 300 114 400 122 V160 H0Z', 'l3'),
        '<path d="M200 160 C196 146 186 134 150 122 M200 160 C202 144 204 132 200 120 M200 160 C206 146 226 132 262 122 M200 160 C212 150 270 136 340 126 M200 160 C188 150 130 138 66 128"' + S('l2', 3.2) + '/>' +
        '<g transform="translate(262 118)"><circle cx="0" cy="-20" r="10"' + F('ac') + ' opacity=".3" class="v-glow"/><rect x="-1.2" y="-18" width="2.4" height="18"' + F('vink') + '/><rect x="-5" y="-26" width="10" height="11" rx="2"' + F('ac') + '/></g>');
    },
    // ۴) استغنا: دشت گسترده و آرام، خورشید کم‌رنگ، یک درخت تنها، چند پرنده
    function () {
      return wrap('esteghna',
        '<g transform="translate(120 0)"><circle cx="110" cy="66" r="22"' + F('ac') + ' opacity=".6"/></g>' +
        W('M0 116 C120 112 280 112 400 114 V160 H0Z', 'l1') +
        W('M0 128 C140 124 260 126 400 130 V160 H0Z', 'l2'),
        '<path d="M330 130 L330 106"' + S('vink', 2.4) + '/><path d="M330 114 L322 106 M330 110 L337 102"' + S('vink', 1.8) + '/>' +
        '<ellipse cx="330" cy="98" rx="15" ry="11"' + F('ac2') + '/>' +
        bird(200, 50, 1.1) + bird(222, 42, 0.8) + bird(180, 58, 0.7) +
        '<path d="M-120 146 C40 140 300 142 520 146 V160 H-120Z"' + F('l3') + '/>');
    },
    // ۵) توحید: گنبد فیروزه‌ای و دو مناره، نوار کاشی و ستاره‌ی هشت‌پر
    function () {
      var girih = function (x, y, r) { return '<g transform="translate(' + x + ' ' + y + ')"><rect x="' + (-r) + '" y="' + (-r) + '" width="' + 2 * r + '" height="' + 2 * r + '"' + F('ac') + '/><rect x="' + (-r) + '" y="' + (-r) + '" width="' + 2 * r + '" height="' + 2 * r + '"' + F('ac') + ' transform="rotate(45)"/></g>'; };
      return wrap('tohid',
        W('M0 122 C120 116 280 116 400 122 V160 H0Z', 'l1'),
        '<g transform="translate(-50 0)">' +
        '<circle cx="200" cy="80" r="72"' + F('ac2') + ' opacity=".18" class="v-glow"/>' +
        '<rect x="128" y="52" width="12" height="84" rx="2"' + F('l2') + '/><path d="M126 56 L134 36 L142 56Z"' + F('ac') + '/><rect x="125" y="70" width="18" height="5" rx="2"' + F('ac2') + '/>' +
        '<rect x="260" y="52" width="12" height="84" rx="2"' + F('l2') + '/><path d="M258 56 L266 36 L274 56Z"' + F('ac') + '/><rect x="257" y="70" width="18" height="5" rx="2"' + F('ac2') + '/>' +
        '<rect x="160" y="92" width="80" height="46"' + F('l2') + '/>' +
        '<path d="M156 94 C156 62 176 48 200 30 C224 48 244 62 244 94Z"' + F('ac') + '/>' +
        '<path d="M172 90 C174 66 186 54 200 42 C206 52 214 60 216 74"' + S('ac2', 2.2) + ' opacity=".7"/>' +
        '<path d="M200 30 L200 18"' + S('ac2', 2) + '/><circle cx="200" cy="16" r="3"' + F('ac2') + '/>' +
        '<rect x="156" y="92" width="88" height="7" rx="2"' + F('ac2') + '/>' +
        '<path d="M186 138 V120 a14 14 0 0 1 28 0 V138Z"' + F('vink') + ' opacity=".55"/>' +
        girih(172, 114, 4) + girih(228, 114, 4) + '</g>' +
        '<path d="M-120 140 C40 134 300 134 520 140 V160 H-120Z"' + F('l3') + '/>');
    },
    // ۶) حیرت: ماه بزرگ مهتابی، کوه‌های دور، نوارهای مه
    function () {
      return wrap('heyrat',
        '<g transform="translate(120 0)"><circle cx="118" cy="60" r="44"' + F('ac') + ' opacity=".2" class="v-glow"/><circle cx="118" cy="60" r="27"' + F('ac') + '/>' +
        '<circle cx="109" cy="54" r="5"' + F('ac2') + ' opacity=".5"/><circle cx="126" cy="68" r="3.5"' + F('ac2') + ' opacity=".5"/></g>' +
        W('M0 108 L46 86 L84 102 L130 76 L178 100 L224 88 L268 104 L318 82 L364 98 L400 90 V160 H0Z', 'l1') +
        W('M-40 106 C20 98 80 112 140 104 C200 96 260 110 320 102 C360 98 400 104 440 100 V116 H-40Z', '#FFFFFF', ' class="mist m1"') +
        W('M0 126 C80 116 160 128 240 120 C300 114 360 122 400 118 V160 H0Z', 'l2') +
        W('M-40 132 C30 124 90 138 160 130 C230 122 300 136 440 128 V144 H-40Z', '#FFFFFF', ' class="mist m2"') +
        W('M0 148 C120 142 280 146 400 144 V160 H0Z', 'l3'), '');
    },
    // ۷) فقر و فنا: نور طلایی که در افق حل می‌شود، پرتوها، ذره‌ها و سی مرغ رو به خورشید
    function () {
      var rays = ''; for (var i = 0; i < 15; i++) { var a = Math.PI * (i / 14); rays += '<path d="M200 128 L' + (200 + Math.cos(a) * 340).toFixed(1) + ' ' + (128 - Math.sin(a) * 340).toFixed(1) + '"' + S('ac', 7) + ' opacity=".15"/>'; }
      var dots = [[150, 92, 2.4], [170, 78, 1.8], [236, 84, 2.2], [258, 70, 1.6], [190, 60, 1.4], [222, 52, 1.2], [128, 70, 1.3], [280, 92, 1.8], [206, 38, 1]].map(function (d, i) { return '<circle class="dz d' + (i % 3) + '" cx="' + d[0] + '" cy="' + d[1] + '" r="' + d[2] + '"' + F('ac2') + '/>'; }).join('');
      var birds = ''; for (var b = 0; b < 9; b++) birds += bird(46 + b * 13 + (b % 2) * 5, 58 + (b % 3) * 7 + b * 3, 0.75);
      return wrap('fana', '',
        '<g class="rays">' + rays + '</g>' +
        '<circle cx="200" cy="128" r="58"' + F('ac') + ' opacity=".28" class="v-glow"/><circle cx="200" cy="128" r="32"' + F('ac') + '/>' + dots + birds +
        '<path d="M-120 132 C40 127 300 127 520 132 V160 H-120Z"' + F('l2') + ' opacity=".85"/>' +
        '<path d="M-120 147 C40 143 300 143 520 147 V160 H-120Z"' + F('l3') + '/>');
    }
  ];
  // نقش تکرارشونده‌ی بدنه‌ی هر وادی
  var MOTIF = [
    { w: 56, h: 40, d: '<path d="M6 26 q12 -10 24 0" ' + S('vmo', 1.6) + '/><path d="M34 12 q8 -6 16 0" ' + S('vmo', 1.4) + '/>' },
    { w: 48, h: 48, d: '<path d="M14 30 c-5 -2 -6 -8 -2 -13 c1 3 3 3 3 1 c4 3 5 8 3 11 c-1 1 -2 1 -4 1z"' + F('vmo') + '/><circle cx="36" cy="14" r="1.6"' + F('vmo') + '/>' },
    { w: 52, h: 52, d: star4(14, 16, 4).replace('var(--ac)', 'var(--vmo)') + '<circle cx="38" cy="38" r="1.4"' + F('vmo') + '/>' },
    { w: 72, h: 64, d: '<circle cx="18" cy="20" r="1.6"' + F('vmo') + '/><circle cx="54" cy="48" r="1.2"' + F('vmo') + '/>' },
    { w: 60, h: 60, d: '<g transform="translate(30 30)"><rect x="-7" y="-7" width="14" height="14" ' + S('vmo', 1.3) + '/><rect x="-7" y="-7" width="14" height="14" ' + S('vmo', 1.3) + ' transform="rotate(45)"/></g>' },
    { w: 64, h: 34, d: '<path d="M2 18 q8 -6 16 0 t16 0 t16 0 t16 0" ' + S('vmo', 1.3) + '/>' },
    { w: 46, h: 46, d: '<path d="M12 8 v8 M8 12 h8" ' + S('vmo', 1.4) + '/><circle cx="34" cy="32" r="1.8"' + F('vmo') + '/>' }
  ];
  function body(i) {
    var m = MOTIF[i], k = KEYS[i];
    return '<svg class="vbg" aria-hidden="true" focusable="false" preserveAspectRatio="none"><defs><pattern id="vp-' + k + '" width="' + m.w + '" height="' + m.h + '" patternUnits="userSpaceOnUse">' + m.d + '</pattern></defs>' +
      '<rect width="100%" height="100%" fill="url(#vp-' + k + ')"/><path class="vroad"/><path class="vroad2"/></svg>';
  }
  function scene(i) { return SCENES[i](); }
  // سرلوح: کتیبه‌ی لاجوردی با ترنج طلایی وسط و دو گل‌چهارپر کناری
  function sarlowh() {
    return '<svg class="sarlowh" viewBox="0 0 240 34" aria-hidden="true" focusable="false">' +
      '<path d="M8 30 H232 L222 12 C200 12 180 4 120 4 C60 4 40 12 18 12Z" style="fill:var(--sl-bg)"/>' +
      '<path d="M8 30 H232 L222 12 C200 12 180 4 120 4 C60 4 40 12 18 12Z" style="fill:none;stroke:var(--sl-gold);stroke-width:1.6"/>' +
      '<path d="M120 7 C136 7 150 13 156 19 C150 25 136 29 120 29 C104 29 90 25 84 19 C90 13 104 7 120 7Z" style="fill:var(--sl-gold)"/>' +
      '<path d="M120 11 C130 11 140 15 144 19 C140 23 130 26 120 26 C110 26 100 23 96 19 C100 15 110 11 120 11Z" style="fill:var(--sl-bg)"/>' +
      '<g transform="translate(120 18.5)" style="fill:var(--sl-gold)"><rect x="-4" y="-4" width="8" height="8"/><rect x="-4" y="-4" width="8" height="8" transform="rotate(45)"/></g>' +
      [52, 188].map(function (x) { return '<g transform="translate(' + x + ' 20)" style="fill:var(--sl-tile)"><circle r="3.2"/><circle cx="0" cy="-5.5" r="2.4"/><circle cx="0" cy="5.5" r="2.4"/><circle cx="-5.5" cy="0" r="2.4"/><circle cx="5.5" cy="0" r="2.4"/></g>'; }).join('') +
      '<path d="M26 26 H70 M170 26 H214" style="stroke:var(--sl-gold);stroke-width:1.2;stroke-dasharray:2 3"/>' +
      '</svg>';
  }
  window.HV = { KEYS: KEYS, scene: scene, body: body, sarlowh: sarlowh };
})();
