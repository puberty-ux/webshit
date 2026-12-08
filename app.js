/* =========================================================
   VowCraft — interactive digital wedding invitations
   Pure vanilla JS, no build step, no backend.
   ========================================================= */
(() => {
  'use strict';

  // ---------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const TIME_RE = /^\d{2}:\d{2}$/;
  const HEX_RE = /^#[0-9a-f]{6}$/i;
  const LS_DRAFT = 'vowcraft:draft:v1';

  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v; // static, trusted markup only
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.append(c);
    return n;
  }
  // All user-provided text goes through textContent (never innerHTML).
  function setText(node, text, hideIfEmpty = false) {
    const s = text || '';
    node.textContent = s;
    node.dir = 'auto'; // English text inside an RTL layout (and vice versa) keeps its punctuation right
    node.classList.toggle('is-arabic', ARABIC_RE.test(s));
    if (hideIfEmpty) node.hidden = !s;
  }
  const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');

  const ICON = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 1 1 13 0c0 4.9-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v12l-4 4H5z M15 20v-4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 9h8M8 13h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    dress: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3l3 3 3-3 4 3-2 4h-2l3 11H6l3-11H7L5 6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15z M5 19l8-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };

  // ---------------------------------------------------------
  // Themes
  // ---------------------------------------------------------
  const THEMES = {
    botanical: { name: 'Botanical Sage & Gold', dark: false,
      v: { bg: '#e7ebdd', paper: '#f8f7f0', paper2: '#eef1e5', ink: '#2c3628', muted: '#5b6654', accent: '#a9853f', accent2: '#7d9270', curtain: '#5f7656', curtain2: '#465b40', foilA: '#c4a257', foilB: '#efe1b0' } },
    courtyard: { name: 'Warm Courtyard & Cream', dark: false,
      v: { bg: '#f0e4d2', paper: '#fcf6ec', paper2: '#f6eadb', ink: '#3a271c', muted: '#735b49', accent: '#b8653a', accent2: '#cf9b3e', curtain: '#9a4b2b', curtain2: '#78381f', foilA: '#d09853', foilB: '#f6dfb3' } },
    royal: { name: 'Royal Ivory & Olive', dark: false,
      v: { bg: '#e6e5d8', paper: '#fbfaf2', paper2: '#f1efe3', ink: '#24261b', muted: '#5a5d47', accent: '#666b33', accent2: '#b4954f', curtain: '#3e4325', curtain2: '#2b2f19', foilA: '#b89f62', foilB: '#ede1b9' } },
    midnight: { name: 'Midnight Navy & Champagne', dark: true,
      v: { bg: '#0c1222', paper: '#141b30', paper2: '#18203a', ink: '#f2ead9', muted: '#b7b0a0', accent: '#d7b878', accent2: '#8fa5cf', curtain: '#0e1529', curtain2: '#070b17', foilA: '#bfa06a', foilB: '#eedcab' } }
  };

  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(hex) {
    return hexToRgb(hex).reduce((acc, c, i) => {
      c /= 255; c = c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      return acc + c * [0.2126, 0.7152, 0.0722][i];
    }, 0);
  }
  function contrast(a, b) { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); }
  function mix(a, b, t) {
    const x = hexToRgb(a), y = hexToRgb(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  // Darken/lighten a color until it is readable on the background.
  function readable(color, bg, target = 4.5) {
    const toward = lum(bg) > 0.35 ? '#000000' : '#ffffff';
    let c = color;
    for (let t = 0.05; t <= 1 && contrast(c, bg) < target; t += 0.05) c = mix(color, toward, t);
    return c;
  }

  // ---------------------------------------------------------
  // Translations (invitation side)
  // ---------------------------------------------------------
  const LOCALES = { en: 'en-GB', ar: 'ar', ur: 'ur-PK' };
  const LANG_CHIP = { en: 'EN', ar: 'ع', ur: 'اردو' };
  const I18N = {
    en: {
      together: 'Together with their families', scroll: 'Scroll', invited: "You're invited", tapOpen: 'Tap to open',
      saveTheDate: 'Save the date', scratchTitle: 'Scratch to reveal', scratchHint: 'Scratch here', reveal: 'Reveal the date',
      revealed: 'The date is revealed', addToCal: 'Save to calendar (.ics)', gcal: 'Google Calendar', yourTime: 'In your time zone: {t}',
      countdownKicker: 'Counting down', countdownTitle: 'Until our forever begins',
      days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds', married: 'The celebration has begun',
      programKicker: 'The celebrations', programTitle: 'Program', programEmpty: 'Details to follow.', preWedding: 'Pre-wedding', dress: 'Dress code',
      venueKicker: 'Where', venueTitle: 'The venue', openMaps: 'Open in Maps',
      rsvpKicker: 'Kindly reply', rsvpTitle: 'RSVP', rsvpBy: 'Please reply by {date}',
      yourName: 'Your name', attending: 'Will you attend?', accept: 'Joyfully accepts', decline: 'Regretfully declines',
      guests: 'Number of guests', meal: 'Meal preference', mealStd: 'Standard', mealVeg: 'Vegetarian', mealKids: "Children's menu", mealNone: 'No preference',
      note: 'A note for the couple', save: 'Save my reply', reply: 'Reply',
      sendWA: 'Send via WhatsApp', sendSMS: 'Send via SMS', sendEmail: 'Send via email',
      savedMsg: 'Thank you, {name}! Your reply is saved on this device — tap below to send it to the couple.',
      responses: 'Replies saved on this device', localNote: 'Stored only in this browser. Export them as a spreadsheet file.',
      exportCsv: 'Export CSV', clear: 'Clear', none: 'No replies yet.', needName: 'Please enter your name',
      rsvpHead: "RSVP — {couple}'s wedding", withLove: 'With love,', madeWith: 'Made with VowCraft', weddingOf: "{couple}'s wedding"
    },
    ar: {
      together: 'مع عائلتيهما', scroll: 'مرّر', invited: 'أنتم مدعوون', tapOpen: 'اضغط للفتح',
      saveTheDate: 'احفظوا التاريخ', scratchTitle: 'امسح لتكشف الموعد', scratchHint: 'امسح هنا', reveal: 'اكشف التاريخ',
      revealed: 'تم كشف التاريخ', addToCal: 'أضف إلى التقويم (.ics)', gcal: 'تقويم Google', yourTime: 'بتوقيتك المحلي: {t}',
      countdownKicker: 'العدّ التنازلي', countdownTitle: 'حتى يبدأ عمرنا معًا',
      days: 'أيام', hours: 'ساعات', minutes: 'دقائق', seconds: 'ثوانٍ', married: 'لقد بدأ الاحتفال',
      programKicker: 'الاحتفالات', programTitle: 'البرنامج', programEmpty: 'التفاصيل قريبًا.', preWedding: 'ما قبل الزفاف', dress: 'اللباس',
      venueKicker: 'المكان', venueTitle: 'مكان الحفل', openMaps: 'افتح في الخرائط',
      rsvpKicker: 'نرجو الرد', rsvpTitle: 'تأكيد الحضور', rsvpBy: 'يرجى الرد قبل {date}',
      yourName: 'اسمك', attending: 'هل ستحضر؟', accept: 'يقبل بكل سرور', decline: 'يعتذر بأسف',
      guests: 'عدد الضيوف', meal: 'تفضيل الطعام', mealStd: 'قائمة عادية', mealVeg: 'نباتي', mealKids: 'قائمة الأطفال', mealNone: 'لا تفضيل',
      note: 'رسالة إلى العروسين', save: 'احفظ ردّي', reply: 'الرد',
      sendWA: 'أرسل عبر واتساب', sendSMS: 'أرسل رسالة نصية', sendEmail: 'أرسل بالبريد',
      savedMsg: 'شكرًا لك يا {name}! تم حفظ ردّك على هذا الجهاز — اضغط أدناه لإرساله إلى العروسين.',
      responses: 'الردود المحفوظة على هذا الجهاز', localNote: 'محفوظة في هذا المتصفح فقط. يمكنك تصديرها كملف جدول.',
      exportCsv: 'تصدير CSV', clear: 'مسح', none: 'لا توجد ردود بعد.', needName: 'يرجى كتابة اسمك',
      rsvpHead: 'تأكيد حضور — زفاف {couple}', withLove: 'مع الحب،', madeWith: 'صُنع باستخدام VowCraft', weddingOf: 'زفاف {couple}'
    },
    ur: {
      together: 'اپنے خاندانوں کے ساتھ', scroll: 'نیچے جائیں', invited: 'آپ مدعو ہیں', tapOpen: 'کھولنے کے لیے دبائیں',
      saveTheDate: 'تاریخ یاد رکھیں', scratchTitle: 'تاریخ دیکھنے کے لیے کھرچیں', scratchHint: 'یہاں کھرچیں', reveal: 'تاریخ دکھائیں',
      revealed: 'تاریخ ظاہر ہو گئی', addToCal: 'کیلنڈر میں محفوظ کریں (.ics)', gcal: 'گوگل کیلنڈر', yourTime: 'آپ کے مقامی وقت میں: {t}',
      countdownKicker: 'الٹی گنتی', countdownTitle: 'ہمارے نئے سفر کے آغاز تک',
      days: 'دن', hours: 'گھنٹے', minutes: 'منٹ', seconds: 'سیکنڈ', married: 'جشن شروع ہو چکا ہے',
      programKicker: 'تقریبات', programTitle: 'پروگرام', programEmpty: 'تفصیلات جلد۔', preWedding: 'شادی سے پہلے', dress: 'لباس',
      venueKicker: 'مقام', venueTitle: 'تقریب کی جگہ', openMaps: 'نقشے میں کھولیں',
      rsvpKicker: 'براہ کرم جواب دیں', rsvpTitle: 'شرکت کی تصدیق', rsvpBy: 'براہ کرم {date} تک جواب دیں',
      yourName: 'آپ کا نام', attending: 'کیا آپ تشریف لائیں گے؟', accept: 'خوشی سے شرکت کریں گے', decline: 'معذرت، شرکت نہیں کر سکیں گے',
      guests: 'مہمانوں کی تعداد', meal: 'کھانے کی ترجیح', mealStd: 'عام', mealVeg: 'سبزی خور', mealKids: 'بچوں کا کھانا', mealNone: 'کوئی ترجیح نہیں',
      note: 'دولہا دلہن کے لیے پیغام', save: 'جواب محفوظ کریں', reply: 'جواب',
      sendWA: 'واٹس ایپ پر بھیجیں', sendSMS: 'ایس ایم ایس بھیجیں', sendEmail: 'ای میل بھیجیں',
      savedMsg: 'شکریہ {name}! آپ کا جواب اس ڈیوائس پر محفوظ ہو گیا ہے — اسے دولہا دلہن کو بھیجنے کے لیے نیچے دبائیں۔',
      responses: 'اس ڈیوائس پر محفوظ جوابات', localNote: 'صرف اسی براؤزر میں محفوظ ہیں۔ انہیں اسپریڈشیٹ فائل کے طور پر برآمد کریں۔',
      exportCsv: 'CSV برآمد کریں', clear: 'صاف کریں', none: 'ابھی کوئی جواب نہیں۔', needName: 'براہ کرم اپنا نام لکھیں',
      rsvpHead: 'شرکت کی تصدیق — {couple} کی شادی', withLove: 'محبت کے ساتھ،', madeWith: 'VowCraft سے تیار کردہ', weddingOf: '{couple} کی شادی'
    }
  };
  function t(key, vars) {
    let s = (I18N[cfg.lang] && I18N[cfg.lang][key]) || I18N.en[key] || key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : ''));
    return s;
  }

  // ---------------------------------------------------------
  // Config: defaults + validation
  // ---------------------------------------------------------
  function browserTz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } }
  function validTz(tz) {
    if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
    try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch (e) { return false; }
  }

  function defaults() {
    return {
      v: 1,
      theme: 'botanical', accent: '', accent2: '',
      lang: 'en', rtl: false, music: true, intro: 'curtain', showArt: true,
      blessing: 'With the blessings of God & our families',
      nameA: 'Ayesha', nameB: 'Omar', monogram: '',
      parentsA: 'Daughter of Mr. & Mrs. Farid Karimi',
      parentsB: 'Son of Mr. & Mrs. Nasir Rahimi',
      welcome: 'Request the honour of your presence as we begin our forever — an evening of love, laughter and feasting beneath the garden lights.',
      scratchText: "We're getting married!",
      date: '2027-04-17', time: '17:00', tz: browserTz(), duration: 6,
      events: [
        { title: 'Mehendi Night', kind: 'pre', date: '2027-04-15', time: '19:00', location: 'Karimi family courtyard', notes: 'Henna, music, dholki & sweets.', dress: 'Greens & florals' },
        { title: 'Haldi Morning', kind: 'pre', date: '2027-04-16', time: '10:00', location: 'Rahimi family home', notes: "Turmeric blessings — wear something you don't mind staining!", dress: 'Shades of yellow' },
        { title: 'Guest Arrival', kind: 'main', date: '2027-04-17', time: '17:00', location: 'Garden gates', notes: 'Welcome drinks & live strings.', dress: '' },
        { title: 'Nikah Ceremony', kind: 'main', date: '2027-04-17', time: '18:00', location: 'The Rose Pavilion', notes: '', dress: 'Formal or traditional' },
        { title: 'Reception & Dinner', kind: 'main', date: '2027-04-17', time: '19:30', location: 'Terrace Lawn', notes: 'Dinner, speeches & dancing under the lights.', dress: 'Black tie optional' }
      ],
      venueName: 'Bagh-e Babur',
      venueAddress: "Babur's Garden, Kabul, Afghanistan",
      lat: 34.5049, lng: 69.1588, mapQuery: '', mapsLink: '',
      rsvpPhone: '', rsvpEmail: '', rsvpBy: '2027-03-31', meal: true
    };
  }

  function normEvent(e) {
    e = e && typeof e === 'object' ? e : {};
    return {
      title: str(e.title, 80),
      kind: e.kind === 'pre' ? 'pre' : 'main',
      date: DATE_RE.test(e.date) ? e.date : '',
      time: TIME_RE.test(e.time) ? e.time : '',
      location: str(e.location, 140),
      notes: str(e.notes, 280),
      dress: str(e.dress, 60)
    };
  }

  // Treat every incoming config (link, file, storage) as untrusted.
  function normalize(raw) {
    const d = defaults();
    if (!raw || typeof raw !== 'object') return d;
    const c = { ...d };
    const texts = { nameA: 60, nameB: 60, monogram: 5, blessing: 140, parentsA: 140, parentsB: 140, welcome: 600,
      scratchText: 80, venueName: 120, venueAddress: 200, mapQuery: 200, rsvpEmail: 120 };
    for (const [k, max] of Object.entries(texts)) if (k in raw) c[k] = str(raw[k], max);
    c.theme = Object.prototype.hasOwnProperty.call(THEMES, raw.theme) ? raw.theme : d.theme;
    c.accent = HEX_RE.test(raw.accent) ? raw.accent : '';
    c.accent2 = HEX_RE.test(raw.accent2) ? raw.accent2 : '';
    c.lang = ['en', 'ar', 'ur'].includes(raw.lang) ? raw.lang : 'en';
    c.rtl = typeof raw.rtl === 'boolean' ? raw.rtl : c.lang !== 'en';
    for (const k of ['music', 'showArt', 'meal']) if (typeof raw[k] === 'boolean') c[k] = raw[k];
    c.intro = raw.intro === 'crest' ? 'crest' : 'curtain';
    if (DATE_RE.test(raw.date)) c.date = raw.date;
    if (TIME_RE.test(raw.time)) c.time = raw.time;
    if (validTz(raw.tz)) c.tz = raw.tz;
    if ('duration' in raw) c.duration = clamp(Math.round(Number(raw.duration)) || 6, 1, 24);
    for (const [k, lim] of [['lat', 90], ['lng', 180]]) {
      if (k in raw) { const n = raw[k] === null || raw[k] === '' ? NaN : Number(raw[k]); c[k] = Number.isFinite(n) && Math.abs(n) <= lim ? n : null; }
    }
    c.mapsLink = typeof raw.mapsLink === 'string' && /^https?:\/\//i.test(raw.mapsLink) ? str(raw.mapsLink, 500) : (('mapsLink' in raw) ? '' : d.mapsLink);
    if ('rsvpPhone' in raw) c.rsvpPhone = str(raw.rsvpPhone, 30).replace(/[^\d+ ]/g, '');
    if ('rsvpBy' in raw) c.rsvpBy = DATE_RE.test(raw.rsvpBy) ? raw.rsvpBy : '';
    if (Array.isArray(raw.events)) c.events = raw.events.slice(0, 24).map(normEvent);
    return c;
  }

  // ---------------------------------------------------------
  // Share-link encoding (deflate + base64url, in the URL hash)
  // ---------------------------------------------------------
  const b64u = {
    enc(bytes) {
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    dec(s) {
      s = s.replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      const bin = atob(s), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
  };
  async function pipeBytes(bytes, stream) {
    const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
    return new Uint8Array(await res.arrayBuffer());
  }
  async function encodeCfg(c) {
    const json = new TextEncoder().encode(JSON.stringify(c));
    if (typeof CompressionStream === 'function') {
      try { return 'z' + b64u.enc(await pipeBytes(json, new CompressionStream('deflate-raw'))); } catch (e) { /* fall through */ }
    }
    return 'j' + b64u.enc(json);
  }
  async function decodeCfg(s) {
    s = decodeURIComponent(s);
    const kind = s[0], body = b64u.dec(s.slice(1));
    let bytes;
    if (kind === 'z') {
      if (typeof DecompressionStream !== 'function') throw new Error('old-browser');
      bytes = await pipeBytes(body, new DecompressionStream('deflate-raw'));
    } else if (kind === 'j') bytes = body;
    else throw new Error('bad-link');
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  // ---------------------------------------------------------
  // Dates & time zones
  // ---------------------------------------------------------
  function tzOffset(utcMs, tz) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(new Date(utcMs));
    const g = (ty) => Number(parts.find((p) => p.type === ty).value);
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second')) - utcMs;
  }
  // Wall-clock date/time in a given zone -> absolute timestamp.
  function zonedTs(date, time, tz) {
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = (time || '00:00').split(':').map(Number);
    const guess = Date.UTC(y, m - 1, d, hh, mm);
    let ts = guess - tzOffset(guess, tz);
    ts = guess - tzOffset(ts, tz);
    return ts;
  }
  const weddingTs = () => zonedTs(cfg.date, cfg.time, cfg.tz);
  // Format a wall-clock date/time exactly as written (no zone shifting).
  function fmtWall(date, time, opts) {
    if (!DATE_RE.test(date || '')) return '';
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = (time || '12:00').split(':').map(Number);
    try {
      const o = { timeZone: 'UTC', ...opts };
      if (o.hour && cfg.lang === 'en') o.hour12 = true;
      return new Intl.DateTimeFormat(LOCALES[cfg.lang], o).format(new Date(Date.UTC(y, m - 1, d, hh, mm)));
    } catch (e) { return date; }
  }
  const fmtNum = (n) => new Intl.NumberFormat(LOCALES[cfg.lang], { minimumIntegerDigits: 2, useGrouping: false }).format(n);

  // ---------------------------------------------------------
  // State
  // ---------------------------------------------------------
  let cfg = defaults();
  let isGuest = false;
  let opened = false;

  const device = $('#device');
  const story = $('#story');

  function coupleNames() { return [cfg.nameA, cfg.nameB].filter(Boolean).join(' & ') || 'Our'; }
  function monogram() {
    if (cfg.monogram) return cfg.monogram;
    const a = Array.from((cfg.nameA || '').trim())[0] || '';
    const b = Array.from((cfg.nameB || '').trim())[0] || '';
    return (a + (a && b ? '&' : '') + b).toUpperCase();
  }
  function invId() {
    let h = 5381; const s = `${cfg.nameA}|${cfg.nameB}|${cfg.date}`;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  // ---------------------------------------------------------
  // Theme application
  // ---------------------------------------------------------
  function applyTheme() {
    const th = THEMES[cfg.theme];
    const v = { ...th.v };
    if (cfg.accent) v.accent = cfg.accent;
    if (cfg.accent2) v.accent2 = cfg.accent2;
    const root = document.documentElement.style;
    const map = { bg: '--bg', paper: '--paper', paper2: '--paper2', ink: '--ink', muted: '--muted', accent: '--accent', accent2: '--accent2', curtain: '--curtain', curtain2: '--curtain2', foilA: '--foil-a', foilB: '--foil-b' };
    for (const [k, prop] of Object.entries(map)) root.setProperty(prop, v[k]);
    root.setProperty('--accent-ink', readable(v.accent, v.paper));
    document.body.dataset.theme = cfg.theme;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = v.bg;
    // Paper grain + ornament as tiny SVG data URIs
    const g = th.dark ? 1 : 0;
    const grain = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${g} 0 0 0 0 ${g} 0 0 0 0 ${g} 0 0 0 ${th.dark ? '.05' : '.07'} 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
    root.setProperty('--grain', `url("data:image/svg+xml,${encodeURIComponent(grain)}")`);
  }
  (function setOrnament() {
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 22'><path d='M0 11h56M94 11h56' stroke='black' stroke-width='1'/><path d='M58 11l4-4 4 4-4 4zM84 11l4-4 4 4-4 4z'/><path d='M75 2c4 5 4 13 0 18c-4-5-4-13 0-18zM66 11c5-4 13-4 18 0c-5 4-13 4-18 0z'/><circle cx='75' cy='11' r='1.8' fill='white'/></svg>";
    document.documentElement.style.setProperty('--orn', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  })();

  // ---------------------------------------------------------
  // Hero illustration (generated SVG, static markup)
  // ---------------------------------------------------------
  const f1 = (n) => n.toFixed(1);
  function leaf(x, y, ang, s, cls, i) {
    return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(ang)}) scale(${s.toFixed(2)})"><path class="leaf ${cls}" style="--i:${i}" d="M0 0C4-4.6 10-5.2 16 0C10 5.2 4 4.6 0 0Z"/></g>`;
  }
  function branch(p0, p1, p2, n, startI) {
    let out = `<path class="stem draw" pathLength="1" d="M${p0} Q${p1} ${p2}"/>`;
    for (let k = 0; k < n; k++) {
      const tt = 0.1 + 0.86 * k / (n - 1), u = 1 - tt;
      const x = u * u * p0[0] + 2 * u * tt * p1[0] + tt * tt * p2[0];
      const y = u * u * p0[1] + 2 * u * tt * p1[1] + tt * tt * p2[1];
      const dx = 2 * u * (p1[0] - p0[0]) + 2 * tt * (p2[0] - p1[0]);
      const dy = 2 * u * (p1[1] - p0[1]) + 2 * tt * (p2[1] - p1[1]);
      const ang = Math.atan2(dy, dx) * 180 / Math.PI;
      const side = k % 2 ? 1 : -1;
      out += leaf(x, y, ang + side * 42, 1.2 - 0.5 * tt, k % 3 === 0 ? 'l2' : 'l1', startI + k);
    }
    return out;
  }
  function wreath(cx, cy, r, from, to, n, startI, dir) {
    let out = '';
    for (let k = 0; k < n; k++) {
      const a = (from + (to - from) * k / (n - 1)) * Math.PI / 180;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      const tang = a * 180 / Math.PI + dir * 90;
      const side = k % 2 ? 1 : -1;
      out += leaf(x, y, tang + side * 34, 0.95, k % 2 ? 'l1' : 'l2', startI + k);
    }
    return out;
  }
  function star(x, y, r, cls, i) {
    return `<path class="${cls}" style="--i:${i}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;
  }
  function heroSvg(theme) {
    let body = '', monoY = 134;
    if (theme === 'botanical') {
      body += `<circle class="soft" cx="160" cy="120" r="58"/>`;
      body += `<circle class="ring draw" pathLength="1" cx="160" cy="120" r="64"/><circle class="ring2" cx="160" cy="120" r="57"/>`;
      body += branch([64, 232], [30, 128], [128, 42], 12, 0);
      body += branch([256, 232], [290, 128], [192, 42], 12, 0);
      [[118, 50], [202, 50], [86, 120], [234, 120]].forEach(([x, y], i) => { body += `<circle class="fillA pop" style="--i:${14 + i}" cx="${x}" cy="${y}" r="3"/>`; });
    } else if (theme === 'royal') {
      body += `<circle class="soft" cx="160" cy="122" r="56"/>`;
      body += `<circle class="ring draw" pathLength="1" cx="160" cy="122" r="60"/><circle class="ring2" cx="160" cy="122" r="53"/>`;
      body += wreath(160, 122, 76, 112, 250, 11, 0, 1);
      body += wreath(160, 122, 76, 68, -70, 11, 0, -1);
      body += `<path class="fill2 pop" style="--i:12" d="M140 50L145 33L153 44L160 26L167 44L175 33L180 50Z"/>`;
      body += `<rect class="fillA pop" style="--i:13" x="139" y="52" width="42" height="4" rx="2"/>`;
      body += `<path class="line draw" pathLength="1" d="M104 206L216 206M112 206L100 218L120 218M208 206L220 218L200 218"/>`;
      monoY = 136;
    } else if (theme === 'courtyard') {
      body += `<path class="soft" d="M106 228V116A54 54 0 0 1 214 116V228Z"/>`;
      body += `<path class="ring draw" pathLength="1" d="M96 230V112A64 64 0 0 1 224 112V230"/>`;
      body += `<path class="stem draw" pathLength="1" d="M106 230V116A54 54 0 0 1 214 116V230"/>`;
      body += `<path class="line draw" pathLength="1" d="M160 50V74"/>`;
      body += `<path class="fillA pop" style="--i:2" d="M151 74h18l-3 24h-12z"/><path class="fill2 pop" style="--i:3" d="M148 72h24l-4-5h-16z"/>`;
      body += `<circle class="soft pop" style="--i:4" cx="160" cy="86" r="18"/>`;
      for (let i = 0; i < 9; i++) { const x = 84 + i * 19; body += `<path class="fill2 pop" style="--i:${5 + i}" d="M${x} 236l5-5 5 5-5 5z"/>`; }
      for (const [px, dir] of [[62, 1], [258, -1]]) {
        body += `<path class="fillA pop" style="--i:6" d="M${px - 13} 208h26l-4 22h-18z"/>`;
        for (let k = 0; k < 7; k++) body += leaf(px, 208, -160 + k * 23, 1.25, k % 2 ? 'l1' : 'l2', 7 + k);
      }
      monoY = 172;
    } else {
      body += `<path class="soft" d="M108 230V120A52 52 0 0 1 212 120V230Z"/>`;
      body += `<path class="ring draw" pathLength="1" d="M98 232V116A62 62 0 0 1 222 116V232"/>`;
      body += `<path class="fillA pop" style="--i:1" d="M174 52A22 22 0 1 0 174 92A17 17 0 1 1 174 52Z"/>`;
      [[60, 60, 5], [250, 44, 4], [270, 120, 6], [44, 150, 4], [86, 30, 3], [226, 196, 4], [92, 206, 5], [292, 70, 3], [26, 96, 3], [210, 26, 3]]
        .forEach(([x, y, r], i) => { body += star(x, y, r, 'fill2 twinkle', i); });
      monoY = 168;
    }
    body += `<text class="mono" x="160" y="${monoY}" text-anchor="middle"></text>`;
    return `<svg viewBox="0 0 320 244" role="presentation">${body}</svg>`;
  }
  function sealSvg() {
    return `<svg viewBox="0 0 160 160" role="presentation"><circle class="ring" cx="80" cy="80" r="44"/><circle class="ring" cx="80" cy="80" r="40" stroke-dasharray="2 4"/>${wreath(80, 80, 56, 115, 245, 9, 0, 1)}${wreath(80, 80, 56, 65, -65, 9, 0, -1)}<text class="mono" x="80" y="92" text-anchor="middle" style="font-size:34px"></text></svg>`;
  }

  // ---------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------
  let fontsRequested = false;
  function ensureArabicFonts() {
    if (fontsRequested) return;
    const needs = cfg.lang !== 'en' || ARABIC_RE.test([cfg.nameA, cfg.nameB, cfg.blessing, cfg.welcome, cfg.parentsA, cfg.parentsB].join(' '));
    if (!needs) return;
    fontsRequested = true;
    document.head.append(el('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Aref+Ruqaa:wght@400;700&family=Noto+Nastaliq+Urdu:wght@400;600&display=swap' }));
    document.fonts && document.fonts.ready.then(() => Scratch.repaint());
  }

  function renderI18n() {
    document.documentElement.lang = cfg.lang;
    device.dir = cfg.rtl ? 'rtl' : 'ltr';
    $$('[data-i18n]', device).forEach((n) => { n.textContent = t(n.dataset.i18n); });
    $('#langBtn').textContent = LANG_CHIP[cfg.lang];
    ensureArabicFonts();
  }

  let artKey = '';
  function renderHero() {
    const key = cfg.theme + '|' + cfg.showArt;
    const art = $('#heroArt');
    if (key !== artKey) {
      artKey = key;
      art.innerHTML = cfg.showArt ? heroSvg(cfg.theme) : '';
      art.hidden = !cfg.showArt;
    }
    const mono = monogram();
    $$('.mono', art).forEach((n) => { n.textContent = mono; });
    setText($('#blessing'), cfg.blessing, true);
    setText($('#nameA'), cfg.nameA);
    setText($('#nameB'), cfg.nameB);
    setText($('#parentsA'), cfg.parentsA, true);
    setText($('#parentsB'), cfg.parentsB, true);
    setText($('#welcome'), cfg.welcome, true);
    setText($('#footNames'), coupleNames());
    // Intro
    const intro = $('#intro');
    intro.dataset.style = cfg.intro;
    if (!$('#introSeal').firstChild) $('#introSeal').innerHTML = sealSvg();
    $('#introSeal .mono').textContent = mono;
    setText($('#introNames'), coupleNames());
    $('#introDate').textContent = fmtWall(cfg.date, cfg.time, { day: 'numeric', month: 'long', year: 'numeric' });
    document.title = `${coupleNames()} — Wedding Invitation`;
  }

  function renderDate() {
    setText($('#scSecret'), cfg.scratchText, true);
    $('#scDay').textContent = fmtWall(cfg.date, cfg.time, { weekday: 'long' });
    $('#scDate').textContent = fmtWall(cfg.date, cfg.time, { day: 'numeric', month: 'long', year: 'numeric' });
    $('#scTime').textContent = fmtWall(cfg.date, cfg.time, { hour: 'numeric', minute: '2-digit' });
    $('#cdSub').textContent = fmtWall(cfg.date, cfg.time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    // Local-time hint for guests in a different zone
    const local = $('#scLocal');
    const viewerTz = browserTz();
    let showLocal = false;
    try {
      const ts = weddingTs();
      if (viewerTz !== cfg.tz && tzOffset(ts, viewerTz) !== tzOffset(ts, cfg.tz)) {
        const s = new Intl.DateTimeFormat(LOCALES[cfg.lang], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: cfg.lang === 'en' ? true : undefined }).format(new Date(ts));
        local.textContent = t('yourTime', { t: s });
        showLocal = true;
      }
    } catch (e) { /* ignore */ }
    local.hidden = !showLocal;
    $('#gcalBtn').href = gcalUrl();
  }

  function renderTimeline() {
    const ol = $('#timeline');
    ol.replaceChildren();
    cfg.events.forEach((ev) => {
      const date = ev.date || cfg.date;
      const when = [fmtWall(date, ev.time, { weekday: 'short', day: 'numeric', month: 'short' }), ev.time ? fmtWall(date, ev.time, { hour: 'numeric', minute: '2-digit' }) : '']
        .filter(Boolean).join(' · ');
      const badges = el('div', { class: 'badges' });
      if (ev.kind === 'pre') badges.append(el('span', { class: 'badge pre', html: ICON.leaf }, t('preWedding')));
      if (ev.dress) { const b = el('span', { class: 'badge', html: ICON.dress }); b.append(`${t('dress')}: ${ev.dress}`); badges.append(b); }
      const card = el('div', { class: 'tl-card' },
        el('div', { class: 'tl-when', text: when }),
        el('h3', { text: ev.title || '—', dir: 'auto' }),
        badges.childNodes.length ? badges : null
      );
      if (ev.location) { const p = el('p', { class: 'tl-meta', html: ICON.pin }); p.append(el('span', { text: ev.location, dir: 'auto' })); card.append(p); }
      if (ev.notes) { const p = el('p', { class: 'tl-meta', html: ICON.note }); p.append(el('span', { text: ev.notes, dir: 'auto' })); card.append(p); }
      ol.append(el('li', { class: 'tl' + (ev.kind === 'pre' ? ' pre' : '') }, el('span', { class: 'tl-dot', 'aria-hidden': 'true' }), card));
    });
    $('#programEmpty').hidden = cfg.events.length > 0;
    ol.hidden = cfg.events.length === 0;
  }

  function coordsOk() { return Number.isFinite(cfg.lat) && Number.isFinite(cfg.lng); }
  function mapQueryText() { return (cfg.mapQuery || [cfg.venueName, cfg.venueAddress].filter(Boolean).join(', ')).trim(); }
  function mapEmbedUrl() {
    if (coordsOk()) {
      const dx = 0.006, dy = 0.004;
      const bbox = [cfg.lng - dx, cfg.lat - dy, cfg.lng + dx, cfg.lat + dy].map((n) => n.toFixed(5)).join(',');
      return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${cfg.lat.toFixed(5)},${cfg.lng.toFixed(5)}`;
    }
    const q = mapQueryText();
    return q ? `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed` : '';
  }
  function openMapsUrl() {
    if (cfg.mapsLink) return cfg.mapsLink;
    if (coordsOk()) return `https://www.google.com/maps/search/?api=1&query=${cfg.lat},${cfg.lng}`;
    const q = mapQueryText();
    return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : '';
  }
  let mapTimer = 0;
  function renderVenue(immediate) {
    setText($('#venueName'), cfg.venueName, true);
    setText($('#venueAddress'), cfg.venueAddress, true);
    const link = openMapsUrl();
    const btn = $('#mapsBtn');
    btn.hidden = !link;
    if (link) btn.href = link;
    const update = () => {
      const src = mapEmbedUrl();
      const frame = $('#mapFrame');
      $('#mapWrap').hidden = !src;
      if (src && frame.getAttribute('src') !== src) frame.setAttribute('src', src);
    };
    clearTimeout(mapTimer);
    if (immediate) update(); else mapTimer = setTimeout(update, 800);
  }

  function renderRsvp() {
    const by = $('#rsvpBy');
    by.textContent = cfg.rsvpBy ? t('rsvpBy', { date: fmtWall(cfg.rsvpBy, '12:00', { day: 'numeric', month: 'long', year: 'numeric' }) }) : '';
    by.hidden = !cfg.rsvpBy;
    setGuestsEnabled();
    $('#sendMail').hidden = !cfg.rsvpEmail;
    renderSaved();
  }

  function renderAll() {
    applyTheme();
    renderI18n();
    renderHero();
    renderDate();
    renderTimeline();
    renderVenue();
    renderRsvp();
    tickCountdown(true);
    $('#fabLabel').textContent = isGuest ? 'Use This Design' : 'Customize';
  }

  // ---------------------------------------------------------
  // Countdown
  // ---------------------------------------------------------
  const cdEls = { d: $('#cdD'), h: $('#cdH'), m: $('#cdM'), s: $('#cdS') };
  const cdPrev = {};
  function tickCountdown(force) {
    let diff;
    try { diff = weddingTs() - Date.now(); } catch (e) { diff = 0; }
    const done = diff <= 0;
    $('#cd').hidden = done;
    $('#cdDone').hidden = !done;
    if (done) return;
    const s = Math.floor(diff / 1000);
    const vals = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    for (const k in vals) {
      if (force || cdPrev[k] !== vals[k]) {
        const n = cdEls[k];
        n.textContent = fmtNum(vals[k]);
        if (!force && !REDUCE) { n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); }
        cdPrev[k] = vals[k];
      }
    }
    $('#cd').setAttribute('aria-label', `${vals.d} ${t('days')}, ${vals.h} ${t('hours')}, ${vals.m} ${t('minutes')}`);
  }
  setInterval(() => tickCountdown(false), 1000);

  // ---------------------------------------------------------
  // Confetti & sparkle FX
  // ---------------------------------------------------------
  const Fx = (() => {
    const cv = $('#fx'), ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, parts = [], raf = 0;
    function size() {
      const r = device.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    new ResizeObserver(size).observe(device);
    size();
    const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
    function palette() { return [css('--accent'), css('--accent2'), css('--foil-b'), css('--foil-a'), css('--paper')]; }
    function loop() { if (!raf) raf = requestAnimationFrame(step); }
    function sparkle(x, y, big) {
      parts.push({ x, y, vx: (Math.random() - 0.5) * 0.8, vy: -0.3 - Math.random() * 0.7, g: 0, drag: 1, star: true,
        r: (big ? 5 : 2.5) + Math.random() * (big ? 6 : 3), c: Math.random() < 0.5 ? css('--foil-a') : css('--accent'), life: 0, max: 45 + Math.random() * 40 });
      loop();
    }
    function burst(x, y) {
      const pal = palette(), n = REDUCE ? 36 : 150;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4, sp = 4 + Math.random() * 9;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.19, drag: 0.985, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
          w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, shape: Math.random() * 3 | 0, c: pal[i % pal.length], life: 0, max: 120 + Math.random() * 90, flip: Math.random() * 6 });
      }
      for (let i = 0; i < (REDUCE ? 6 : 26); i++) sparkle(x + (Math.random() - 0.5) * W * 0.7, y + (Math.random() - 0.5) * 160, true);
      loop();
    }
    function drawStar(x, y, r, c) {
      if (r <= 0) return;
      ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
    }
    function step() {
      raf = 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      parts = parts.filter((p) => p.life < p.max && p.y < H + 40);
      for (const p of parts) {
        p.life++; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy;
        ctx.globalAlpha = 1 - Math.max(0, (p.life - p.max * 0.7) / (p.max * 0.3));
        if (p.star) { drawStar(p.x, p.y, p.r * Math.sin(Math.PI * p.life / p.max), p.c); continue; }
        p.rot += p.vr; p.flip += 0.15;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.flip));
        ctx.fillStyle = p.c;
        if (p.shape === 0) ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        else { ctx.beginPath(); if (p.shape === 1) ctx.arc(0, 0, p.h * 0.7, 0, 7); else ctx.ellipse(0, 0, p.w * 0.7, p.h * 0.45, 0, 0, 7); ctx.fill(); }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (parts.length) loop();
    }
    function local(cx, cy) { const r = device.getBoundingClientRect(); return [cx - r.left, cy - r.top]; }
    return { burst, sparkle, local };
  })();

  // ---------------------------------------------------------
  // Scratch-to-reveal card
  // ---------------------------------------------------------
  const Scratch = (() => {
    const wrap = $('#scratch'), cv = $('#scratchCanvas');
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    let w = 0, h = 0, dpr = 1, done = false, touched = false, drawing = false, last = null, moves = 0;

    function size(force) {
      const r = wrap.getBoundingClientRect();
      const nw = Math.round(r.width), nh = Math.round(r.height);
      if (!nw || !nh) return;
      if (!force && nw === w && nh === h) return;
      w = nw; h = nh; dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      touched = false;
      if (!done) paint();
    }
    function rnd(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
    function paint() {
      const cs = getComputedStyle(document.documentElement);
      const a = cs.getPropertyValue('--foil-a').trim() || '#c4a257';
      const b = cs.getPropertyValue('--foil-b').trim() || '#efe1b0';
      const ink = cs.getPropertyValue('--curtain2').trim() || '#333';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, a); g.addColorStop(0.3, b); g.addColorStop(0.5, a); g.addColorStop(0.72, b); g.addColorStop(1, a);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const r = rnd(7);
      // glitter
      for (let i = 0; i < 700; i++) { ctx.fillStyle = `rgba(255,255,255,${(r() * 0.35).toFixed(2)})`; ctx.fillRect(r() * w, r() * h, 1.3, 1.3); }
      // floral pattern
      const step = 46;
      for (let y = step / 2; y < h + step; y += step) {
        for (let x = (y / step % 2 ? step / 2 : 0); x < w + step; x += step) {
          const fx = x + (r() - 0.5) * 8, fy = y + (r() - 0.5) * 8, s = 5 + r() * 3;
          ctx.save(); ctx.translate(fx, fy); ctx.rotate(r() * 6.28);
          ctx.fillStyle = 'rgba(255,255,255,.32)';
          for (let p = 0; p < 5; p++) { ctx.rotate(1.2566); ctx.beginPath(); ctx.ellipse(0, -s, s * 0.45, s * 0.9, 0, 0, 7); ctx.fill(); }
          ctx.fillStyle = 'rgba(120,80,20,.18)'; ctx.beginPath(); ctx.arc(0, 0, s * 0.35, 0, 7); ctx.fill();
          ctx.restore();
        }
      }
      // inner border
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
      ctx.strokeRect(14, 14, w - 28, h - 28); ctx.setLineDash([]);
      // label plate
      const pw = Math.min(w * 0.72, 250), ph = h * 0.34;
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      roundRect(w / 2 - pw / 2, h / 2 - ph / 2, pw, ph, ph / 2); ctx.fill();
      ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.85;
      const scriptFam = '"Pinyon Script", "Aref Ruqaa", "Noto Nastaliq Urdu", cursive';
      ctx.font = `${Math.round(Math.min(w * 0.1, 34))}px ${scriptFam}`;
      ctx.fillText(t('scratchHint'), w / 2, h / 2 + 2);
      ctx.globalAlpha = 1;
      // hand/finger hint arcs
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + ph / 2 + 18, 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    function roundRect(x, y, ww, hh, rr) {
      ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + ww, y, x + ww, y + hh, rr); ctx.arcTo(x + ww, y + hh, x, y + hh, rr);
      ctx.arcTo(x, y + hh, x, y, rr); ctx.arcTo(x, y, x + ww, y, rr); ctx.closePath();
    }
    function pt(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function scratchLine(a, b) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = Math.max(30, w * 0.12); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.01, b.y); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    function check() {
      if (done) return;
      const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 23) { total++; if (data[i] < 40) clear++; }
      if (total && clear / total > 0.5) reveal();
    }
    cv.addEventListener('pointerdown', (e) => {
      if (done) return;
      drawing = true; touched = true;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      last = pt(e); scratchLine(last, last);
      Music.unlock();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drawing || done) return;
      e.preventDefault();
      const p = pt(e);
      scratchLine(last, p); last = p;
      if (++moves % 3 === 0 && !REDUCE) { const [x, y] = Fx.local(e.clientX, e.clientY); Fx.sparkle(x, y, false); }
      if (moves % 8 === 0) check();
    });
    const end = () => { if (drawing) { drawing = false; check(); } };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('lostpointercapture', end);

    function reveal() {
      if (done) return;
      done = true;
      wrap.classList.add('done');
      $('#revealRow').hidden = true;
      $('#calActions').hidden = false;
      $('#scLive').textContent = `${t('revealed')}: ${$('#scDate').textContent}, ${$('#scTime').textContent}`;
      const wr = wrap.getBoundingClientRect();
      const [x, y] = Fx.local(wr.left + wr.width / 2, wr.top + wr.height / 2);
      Fx.burst(x, y);
      Music.chimeOnce();
      if (navigator.vibrate) try { navigator.vibrate(25); } catch (e) { /* ignore */ }
    }
    function reset() {
      done = false; wrap.classList.remove('done');
      $('#revealRow').hidden = false;
      $('#calActions').hidden = true;
      size(true);
    }
    new ResizeObserver(() => size(false)).observe(wrap);
    return { reveal, reset, repaint() { if (!done && !touched) size(true); } };
  })();

  // ---------------------------------------------------------
  // Ambient music (Web Audio — no audio files needed)
  // ---------------------------------------------------------
  const Music = (() => {
    let ctx = null, master = null, wet = null, on = false, timer = 0, chordIdx = 0, nextPad = 0, nextChime = 0;
    const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
    const CHORDS = [[50, 57, 62, 66, 69], [47, 54, 62, 66, 69], [43, 50, 59, 62, 66], [45, 52, 57, 61, 64]];
    const BELLS = [74, 76, 78, 81, 83, 86, 88, 90];
    function setup() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      // simple feedback-delay "room"
      wet = ctx.createGain(); wet.gain.value = 0.5;
      const delay = ctx.createDelay(1.5); delay.delayTime.value = 0.43;
      const fb = ctx.createGain(); fb.gain.value = 0.4;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
      wet.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(master);
      return true;
    }
    function pad(i, t0) {
      const notes = CHORDS[i % CHORDS.length], dur = 9.5;
      notes.forEach((n, j) => {
        [-6, 6].forEach((det) => {
          const o = ctx.createOscillator();
          o.type = j === 0 ? 'sine' : 'triangle';
          o.frequency.value = midi(j === 0 ? n - 12 : n);
          o.detune.value = det;
          const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 950;
          const g = ctx.createGain(); const peak = j === 0 ? 0.05 : 0.024;
          g.gain.setValueAtTime(0, t0);
          g.gain.linearRampToValueAtTime(peak, t0 + 3);
          g.gain.setValueAtTime(peak, t0 + dur - 3.5);
          g.gain.linearRampToValueAtTime(0, t0 + dur);
          o.connect(f); f.connect(g); g.connect(master); g.connect(wet);
          o.start(t0); o.stop(t0 + dur + 0.1);
        });
      });
    }
    function chime(t0, note) {
      const n = note || BELLS[Math.random() * BELLS.length | 0];
      [[1, 0.045, 3.2], [2.76, 0.012, 1.2], [5.4, 0.005, 0.7]].forEach(([mul, peak, len]) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(n) * mul;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
        o.connect(g); g.connect(master); g.connect(wet);
        o.start(t0); o.stop(t0 + len + 0.05);
      });
    }
    function schedule() {
      const now = ctx.currentTime;
      while (nextPad < now + 1) { pad(chordIdx++, nextPad); nextPad += 7.5; }
      while (nextChime < now + 1) { chime(nextChime); nextChime += 1.8 + Math.random() * 3.4; }
    }
    function setBtn() { $('#musicBtn').setAttribute('aria-pressed', String(on)); }
    function start() {
      if (!ctx && !setup()) return;
      ctx.resume();
      if (on) return;
      on = true;
      const now = ctx.currentTime;
      nextPad = now + 0.05; nextChime = now + 1.5;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0.75, now + 2.5);
      schedule(); timer = setInterval(schedule, 400);
      setBtn();
    }
    function stop() {
      if (!on) return;
      on = false; clearInterval(timer);
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 1.2);
      setTimeout(() => { if (!on && ctx) ctx.suspend(); }, 1400);
      setBtn();
    }
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend(); else if (on) ctx.resume();
    });
    return {
      start, stop,
      toggle() { on ? stop() : start(); },
      unlock() { if (ctx && on) ctx.resume(); },
      chimeOnce() { if (ctx && on) { const t0 = ctx.currentTime + 0.05; [81, 86, 90].forEach((n, i) => chime(t0 + i * 0.16, n)); } }
    };
  })();

  // ---------------------------------------------------------
  // Intro, story progress & scroll reveals
  // ---------------------------------------------------------
  const intro = $('#intro');
  function openInvite() {
    if (opened) return;
    opened = true;
    if (cfg.music) Music.start();
    intro.classList.add('opening');
    setTimeout(() => document.body.classList.add('opened'), REDUCE ? 0 : 450);
    setTimeout(() => { intro.hidden = true; intro.classList.remove('opening'); }, REDUCE ? 350 : 1900);
  }
  function replayIntro() {
    opened = false;
    document.body.classList.remove('opened');
    story.scrollTop = 0;
    intro.hidden = false;
    Scratch.reset();
  }
  intro.addEventListener('click', openInvite);
  $('#openBtn').addEventListener('click', (e) => { e.stopPropagation(); openInvite(); });

  const segs = $$('[data-seg]', story);
  $('#progress').replaceChildren(...segs.map(() => el('i')));
  const bars = $$('#progress i');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) en.target.classList.add('in'); });
  }, { root: story, threshold: 0.18 });
  $$('.page', story).forEach((p) => io.observe(p));

  let progRaf = 0;
  function updateProgress() {
    progRaf = 0;
    const probe = story.scrollTop + story.clientHeight * 0.45;
    segs.forEach((s, i) => {
      const p = clamp((probe - s.offsetTop) / Math.max(1, s.offsetHeight), 0, 1);
      bars[i].style.setProperty('--p', p.toFixed(3));
    });
  }
  story.addEventListener('scroll', () => { if (!progRaf) progRaf = requestAnimationFrame(updateProgress); }, { passive: true });

  // ---------------------------------------------------------
  // Calendar (.ics + Google Calendar)
  // ---------------------------------------------------------
  const icsDate = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function icsFold(line) {
    const out = []; let cur = '';
    for (const ch of line) {
      if (new TextEncoder().encode(cur + ch).length > 74) { out.push(cur); cur = ' ' + ch; } else cur += ch;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function eventInfo() {
    const start = weddingTs(), end = start + cfg.duration * 3600000;
    const title = t('weddingOf', { couple: coupleNames() });
    const loc = [cfg.venueName, cfg.venueAddress].filter(Boolean).join(', ');
    const details = [cfg.welcome, openMapsUrl()].filter(Boolean).join('\n\n');
    return { start, end, title, loc, details };
  }
  function downloadIcs() {
    const e = eventInfo();
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VowCraft//Invitation//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${invId()}-${e.start}@vowcraft`,
      `DTSTAMP:${icsDate(Date.now())}`,
      `DTSTART:${icsDate(e.start)}`,
      `DTEND:${icsDate(e.end)}`,
      `SUMMARY:${icsEsc(e.title)}`,
      e.loc ? `LOCATION:${icsEsc(e.loc)}` : '',
      e.details ? `DESCRIPTION:${icsEsc(e.details)}` : '',
      coordsOk() ? `GEO:${cfg.lat};${cfg.lng}` : '',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(e.title)}`, 'TRIGGER:-P1D', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].filter(Boolean).map(icsFold);
    download(lines.join('\r\n') + '\r\n', `${slug()}-wedding.ics`, 'text/calendar;charset=utf-8');
  }
  function gcalUrl() {
    try {
      const e = eventInfo();
      const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${icsDate(e.start)}/${icsDate(e.end)}`, details: e.details, location: e.loc });
      return `https://calendar.google.com/calendar/render?${q}`;
    } catch (err) { return '#'; }
  }
  $('#icsBtn').addEventListener('click', downloadIcs);
  $('#revealBtn').addEventListener('click', () => Scratch.reveal());

  // ---------------------------------------------------------
  // RSVP (stored locally, sent via WhatsApp / SMS / email)
  // ---------------------------------------------------------
  const rsvpKey = () => `vowcraft:rsvp:${invId()}`;
  function loadRsvps() { try { const a = JSON.parse(localStorage.getItem(rsvpKey())); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveRsvps(a) { try { localStorage.setItem(rsvpKey(), JSON.stringify(a.slice(-500))); } catch (e) { toast('Could not save on this device'); } }
  function rsvpText(r) {
    const yes = r.attending === 'yes';
    return [
      t('rsvpHead', { couple: coupleNames() }),
      `${t('yourName')}: ${r.name}`,
      `${t('reply')}: ${yes ? t('accept') : t('decline')}`,
      yes ? `${t('guests')}: ${r.guests}` : null,
      yes && cfg.meal ? `${t('meal')}: ${t(r.meal)}` : null,
      r.note ? `${t('note')}: ${r.note}` : null
    ].filter(Boolean).join('\n');
  }
  function renderSaved() {
    const list = loadRsvps();
    $('#savedCount').textContent = list.length;
    $('#savedWrap').hidden = list.length === 0;
    const ul = $('#savedList');
    ul.replaceChildren();
    list.slice().reverse().forEach((r) => {
      const yes = r.attending === 'yes';
      ul.append(el('li', {}, el('b', { text: r.name }), ` — ${yes ? t('accept') : t('decline')}${yes ? ` · ${r.guests}` : ''}`));
    });
  }
  function setGuestsEnabled() {
    const yes = $('input[name="rAttend"]:checked').value === 'yes';
    $('#guestRow').hidden = !yes;
    $('#mealRow').hidden = !yes || !cfg.meal;
  }
  $$('input[name="rAttend"]').forEach((r) => r.addEventListener('change', setGuestsEnabled));
  $$('.stepper button').forEach((b) => b.addEventListener('click', () => {
    const inp = $('#rGuests');
    inp.value = clamp((parseInt(inp.value, 10) || 1) + Number(b.dataset.step), 1, 20);
  }));
  $('#rsvpForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = $('#rName');
    const name = nameEl.value.trim();
    if (!name) { nameEl.classList.add('err'); nameEl.focus(); toast(t('needName')); return; }
    nameEl.classList.remove('err');
    const attending = $('input[name="rAttend"]:checked').value;
    const r = {
      name: name.slice(0, 80), attending,
      guests: attending === 'yes' ? clamp(parseInt($('#rGuests').value, 10) || 1, 1, 20) : 0,
      meal: $('#rMeal').value, note: $('#rNote').value.trim().slice(0, 400), at: new Date().toISOString()
    };
    const list = loadRsvps(); list.push(r); saveRsvps(list);
    const msg = rsvpText(r), enc = encodeURIComponent(msg);
    const phone = (cfg.rsvpPhone || '').replace(/[^\d]/g, '');
    $('#sendWA').href = `https://wa.me/${phone}?text=${enc}`;
    $('#sendSMS').href = `sms:${cfg.rsvpPhone ? '+' + phone : ''}?&body=${enc}`;
    if (cfg.rsvpEmail) $('#sendMail').href = `mailto:${encodeURIComponent(cfg.rsvpEmail)}?subject=${encodeURIComponent(t('rsvpHead', { couple: coupleNames() }))}&body=${enc}`;
    $('#rsvpDoneMsg').textContent = t('savedMsg', { name: r.name });
    $('#rsvpDone').hidden = false;
    renderSaved();
    const wr = $('#rsvpDone').getBoundingClientRect();
    const [x, y] = Fx.local(wr.left + wr.width / 2, wr.top);
    if (!REDUCE) for (let i = 0; i < 14; i++) Fx.sparkle(x + (Math.random() - 0.5) * 200, y + Math.random() * 40, true);
    $('#rsvpDone').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
  });
  function csvCell(v) {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  $('#csvBtn').addEventListener('click', () => {
    const rows = [['Name', 'Attending', 'Guests', 'Meal', 'Note', 'Saved at']]
      .concat(loadRsvps().map((r) => [r.name, r.attending === 'yes' ? 'Yes' : 'No', r.guests, I18N.en[r.meal] || '', r.note, r.at]));
    download('\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), `${slug()}-rsvps.csv`, 'text/csv;charset=utf-8');
  });
  $('#clearBtn').addEventListener('click', () => {
    if (!confirm('Delete all replies saved on this device?')) return;
    try { localStorage.removeItem(rsvpKey()); } catch (e) { /* ignore */ }
    renderSaved();
  });

  // ---------------------------------------------------------
  // Misc UI: toast, downloads, language & music chips
  // ---------------------------------------------------------
  let toastTimer = 0;
  function toast(msg) {
    const n = $('#toast');
    n.textContent = msg; n.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => n.classList.remove('show'), 2600);
  }
  function download(content, name, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = el('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function slug() {
    return (coupleNames().toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '') || 'vowcraft').slice(0, 40);
  }
  $('#musicBtn').addEventListener('click', () => Music.toggle());
  $('#langBtn').addEventListener('click', () => {
    const order = ['en', 'ar', 'ur'];
    cfg.lang = order[(order.indexOf(cfg.lang) + 1) % order.length];
    cfg.rtl = cfg.lang !== 'en';
    renderAll(); Scratch.repaint(); populateForm();
    if (!isGuest) saveDraft();
  });

  // ---------------------------------------------------------
  // Builder drawer
  // ---------------------------------------------------------
  const drawer = $('#drawer'), scrim = $('#scrim');
  const wide = matchMedia('(min-width: 1000px)');
  function openDrawer() {
    populateForm();
    drawer.classList.add('open'); drawer.classList.remove('peek');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    $('#fab').setAttribute('aria-expanded', 'true');
    scrim.hidden = wide.matches;
    if (!opened) openInvite();
    setTimeout(() => $('.tabs [aria-selected="true"]').focus({ preventScroll: true }), 300);
  }
  function closeDrawer() {
    drawer.classList.remove('open', 'peek');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    $('#fab').setAttribute('aria-expanded', 'false');
    scrim.hidden = true;
    $('#fab').focus({ preventScroll: true });
  }
  $('#fab').addEventListener('click', openDrawer);
  scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
    if ((e.key === 'Enter' || e.key === ' ') && !opened && !intro.hidden && document.activeElement === document.body) { e.preventDefault(); openInvite(); }
  });

  // Theme picker cards (static markup from the THEMES table)
  $('#themePicker').innerHTML = Object.entries(THEMES).map(([id, th]) =>
    `<label class="theme-card"><input type="radio" name="theme" value="${id}" data-k="theme"><span class="theme-sw"><i style="background:${th.v.paper}"></i><i style="background:${th.v.accent2}"></i><i style="background:${th.v.accent}"></i><i style="background:${th.v.curtain}"></i></span><span>${th.name}</span></label>`
  ).join('');

  // Time zone suggestions
  try {
    const zones = (Intl.supportedValuesOf && Intl.supportedValuesOf('timeZone')) || [];
    $('#tzList').replaceChildren(...zones.map((z) => el('option', { value: z })));
  } catch (e) { /* ignore */ }

  // Tabs
  $$('.tabs [data-tab]').forEach((b) => b.addEventListener('click', () => {
    $$('.tabs [data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
    $('.d-body').scrollTop = 0;
    if (drawer.classList.contains('peek')) drawer.classList.remove('peek');
  }));

  function populateForm() {
    const th = THEMES[cfg.theme].v;
    $$('[data-k]', drawer).forEach((inp) => {
      const k = inp.dataset.k;
      if (inp.type === 'radio') inp.checked = inp.value === cfg[k];
      else if (inp.type === 'checkbox') inp.checked = !!cfg[k];
      else if (k === 'accent') inp.value = cfg.accent || th.accent;
      else if (k === 'accent2') inp.value = cfg.accent2 || th.accent2;
      else if (k === 'lat' || k === 'lng') inp.value = Number.isFinite(cfg[k]) ? cfg[k] : '';
      else if (document.activeElement !== inp) inp.value = cfg[k] != null ? cfg[k] : '';
    });
    renderEventsEditor();
  }

  function readVal(inp) {
    if (inp.type === 'checkbox') return inp.checked;
    if (inp.type === 'number') return inp.value === '' ? null : Number(inp.value);
    return inp.value;
  }

  let draftTimer = 0;
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => { try { localStorage.setItem(LS_DRAFT, JSON.stringify(cfg)); } catch (e) { /* ignore */ } }, 300);
  }
  let renderRaf = 0;
  function scheduleRender() {
    if (renderRaf) return;
    renderRaf = requestAnimationFrame(() => { renderRaf = 0; renderAll(); });
  }
  function markEdited() {
    isGuest = false;
    saveDraft();
    $('#linkOut').value = '';
    $('#linkInfo').textContent = '';
    $('#openGuest').hidden = true;
  }

  function setField(k, v) {
    const prevTheme = cfg.theme, prevLang = cfg.lang;
    if (k === 'lat' || k === 'lng') cfg[k] = Number.isFinite(v) ? v : null;
    else if (k === 'duration') cfg[k] = clamp(Math.round(v) || 1, 1, 24);
    else if (k === 'tz') { if (validTz(v)) cfg.tz = v; else return; }
    else if (k === 'date' || k === 'rsvpBy') { if (v === '' && k === 'rsvpBy') cfg[k] = ''; else if (DATE_RE.test(v)) cfg[k] = v; else return; }
    else if (k === 'time') { if (TIME_RE.test(v)) cfg[k] = v; else return; }
    else if (k === 'mapsLink') cfg[k] = /^https?:\/\//i.test(v) ? v : '';
    else if (k === 'rsvpPhone') cfg[k] = String(v).replace(/[^\d+ ]/g, '');
    else cfg[k] = v;
    if (k === 'lang' && cfg.lang !== prevLang) { cfg.rtl = cfg.lang !== 'en'; const cb = $('[data-k="rtl"]', drawer); if (cb) cb.checked = cfg.rtl; }
    if (k === 'theme' && cfg.theme !== prevTheme) {
      const th = THEMES[cfg.theme].v;
      if (!cfg.accent) $('[data-k="accent"]', drawer).value = th.accent;
      if (!cfg.accent2) $('[data-k="accent2"]', drawer).value = th.accent2;
      requestAnimationFrame(() => Scratch.repaint());
    }
    if (k === 'accent' || k === 'accent2' || k === 'lang') requestAnimationFrame(() => Scratch.repaint());
    if (k === 'intro' && !opened) intro.dataset.style = cfg.intro;
    if (k === 'music') { if (cfg.music && opened) Music.start(); if (!cfg.music) Music.stop(); }
  }

  drawer.addEventListener('input', (e) => {
    const inp = e.target;
    if (inp.dataset.k) {
      setField(inp.dataset.k, readVal(inp));
    } else if (inp.dataset.f) {
      const card = inp.closest('[data-ev]');
      const ev = cfg.events[Number(card.dataset.ev)];
      if (!ev) return;
      const f = inp.dataset.f, v = inp.value;
      if (f === 'date') ev.date = DATE_RE.test(v) ? v : '';
      else if (f === 'time') ev.time = TIME_RE.test(v) ? v : '';
      else ev[f] = v;
      updateEvSummary(card, ev);
    } else return;
    markEdited();
    scheduleRender();
  });

  // Events editor
  function updateEvSummary(card, ev) {
    $('.ev-t', card).textContent = ev.title || 'Untitled event';
    $('.ev-m', card).textContent = [ev.date ? ev.date.slice(5).replace('-', '/') : '', ev.time].filter(Boolean).join(' ');
  }
  function renderEventsEditor(openIdx) {
    const list = $('#evList');
    const openSet = new Set($$('.ev[open]', list).map((d) => Number(d.dataset.ev)));
    if (openIdx != null) { openSet.clear(); openSet.add(openIdx); }
    list.replaceChildren();
    cfg.events.forEach((ev, i) => {
      const d = el('details', { class: 'ev', 'data-ev': i });
      d.innerHTML = `<summary><span class="ev-t"></span><span class="ev-m"></span><span class="ev-ctl">
        <button type="button" data-act="ev-up" aria-label="Move up"${i === 0 ? ' disabled' : ''}>↑</button>
        <button type="button" data-act="ev-down" aria-label="Move down"${i === cfg.events.length - 1 ? ' disabled' : ''}>↓</button>
        <button type="button" data-act="ev-del" aria-label="Remove event">✕</button></span></summary>
        <div class="ev-body">
          <label class="fld"><span>Title</span><input data-f="title" maxlength="80"></label>
          <div class="row2">
            <label class="fld"><span>Type</span><select data-f="kind"><option value="pre">Pre-wedding</option><option value="main">Main event</option></select></label>
            <label class="fld"><span>Dress code</span><input data-f="dress" maxlength="60"></label>
          </div>
          <div class="row2">
            <label class="fld"><span>Date</span><input type="date" data-f="date"></label>
            <label class="fld"><span>Time</span><input type="time" data-f="time"></label>
          </div>
          <label class="fld"><span>Place</span><input data-f="location" maxlength="140"></label>
          <label class="fld"><span>Notes</span><textarea data-f="notes" rows="2" maxlength="280"></textarea></label>
        </div>`;
      for (const f of ['title', 'kind', 'dress', 'date', 'time', 'location', 'notes']) $(`[data-f="${f}"]`, d).value = ev[f] || '';
      updateEvSummary(d, ev);
      if (openSet.has(i)) d.open = true;
      list.append(d);
    });
  }

  // Button actions inside the drawer
  drawer.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    const card = b.closest('[data-ev]');
    const i = card ? Number(card.dataset.ev) : -1;
    if (card) e.preventDefault(); // keep <details> from toggling
    switch (act) {
      case 'close': closeDrawer(); return;
      case 'peek': drawer.classList.toggle('peek'); return;
      case 'replay': closeDrawer(); replayIntro(); return;
      case 'reset-colors':
        cfg.accent = ''; cfg.accent2 = ''; populateForm(); requestAnimationFrame(() => Scratch.repaint()); break;
      case 'add-event':
        cfg.events.push({ title: 'New event', kind: 'main', date: cfg.date, time: '', location: '', notes: '', dress: '' });
        renderEventsEditor(cfg.events.length - 1);
        $('#evList .ev:last-child [data-f="title"]').select();
        break;
      case 'ev-up': case 'ev-down': {
        const j = act === 'ev-up' ? i - 1 : i + 1;
        if (j < 0 || j >= cfg.events.length) return;
        [cfg.events[i], cfg.events[j]] = [cfg.events[j], cfg.events[i]];
        renderEventsEditor(card.open ? j : undefined);
        break;
      }
      case 'ev-del':
        if (!confirm(`Remove "${cfg.events[i].title || 'this event'}"?`)) return;
        cfg.events.splice(i, 1); renderEventsEditor(); break;
      case 'copy-link': await copyLink(); return;
      case 'share': await shareLink(); return;
      case 'export':
        download(JSON.stringify(cfg, null, 2), `${slug()}-invitation.json`, 'application/json'); return;
      case 'import': $('#importFile').click(); return;
      case 'reset':
        if (!confirm('Reset to the sample invitation? Your current edits will be lost.')) return;
        cfg = defaults(); history.replaceState(null, '', location.pathname + location.search);
        populateForm(); requestAnimationFrame(() => Scratch.repaint()); break;
      default: return;
    }
    markEdited();
    scheduleRender();
  });

  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 200000) throw new Error('too big');
      cfg = normalize(JSON.parse(await file.text()));
      populateForm(); markEdited(); renderAll(); Scratch.repaint();
      toast('Design loaded');
    } catch (err) { toast('That file is not a VowCraft design'); }
  });

  // Share link
  async function buildLink() {
    const payload = await encodeCfg(cfg);
    return `${location.origin}${location.pathname}#i=${payload}`;
  }
  async function showLink() {
    const link = await buildLink();
    $('#linkOut').value = link;
    $('#linkInfo').textContent = link.length > 2000
      ? `${link.length} characters — a very long link. It works, but shortening the welcome message or notes makes it friendlier for SMS.`
      : `${link.length} characters. Anyone who opens it sees your invitation exactly like this.`;
    $('#openGuest').href = link;
    $('#openGuest').hidden = false;
    return link;
  }
  async function copyLink() {
    const link = await showLink();
    try { await navigator.clipboard.writeText(link); toast('Link copied — paste it into WhatsApp or anywhere'); }
    catch (e) { const ta = $('#linkOut'); ta.focus(); ta.select(); try { document.execCommand('copy'); toast('Link copied'); } catch (err) { toast('Select the link and copy it'); } }
  }
  async function shareLink() {
    const link = await showLink();
    if (navigator.share) {
      try { await navigator.share({ title: `${coupleNames()} — Wedding Invitation`, text: "You're invited 💌", url: link }); } catch (e) { /* cancelled */ }
    } else copyLink();
  }

  // ---------------------------------------------------------
  // Boot
  // ---------------------------------------------------------
  async function loadConfig() {
    let raw = null;
    isGuest = false;
    const m = location.hash.match(/[#&]i=([^&]+)/);
    if (m) {
      try { raw = await decodeCfg(m[1]); isGuest = true; }
      catch (e) { setTimeout(() => toast(e.message === 'old-browser' ? 'Please update your browser to open this invitation' : 'This invitation link looks incomplete'), 600); }
    }
    if (!raw) { try { raw = JSON.parse(localStorage.getItem(LS_DRAFT)); } catch (e) { raw = null; } }
    cfg = normalize(raw);
  }

  async function boot() {
    await loadConfig();
    artKey = '';
    renderAll();
    renderVenue(true);
    setGuestsEnabled();
    updateProgress();
    if (document.fonts) document.fonts.ready.then(() => Scratch.repaint());
  }
  window.addEventListener('hashchange', async () => {
    if (!/[#&]i=/.test(location.hash)) return;
    await boot();
    replayIntro();
    if (drawer.classList.contains('open')) populateForm();
  });

  boot();
})();
