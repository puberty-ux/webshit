/* =====================================================================
   BS CARD — app.js
   ---------------------------------------------------------------------
   The logic of the Riad invitation. You do not need to edit this file
   for a new customer: every name, text, date, photo and setting comes
   from window.WEDDING_DATA (wedding-data.js, loaded before this file).

   Contents
     1. Helpers
     2. Interface texts (FA / EN)
     3. Reading wedding-data.js
     4. Language, dates & numbers
     5. Rendering the pages
     6. Countdown
     7. Sparkles (canvas effects)
     8. Scratch-to-reveal card
     9. Music
    10. Envelope & wax seal
    11. Book navigation & progress
    12. Calendar (.ics / Google)
    13. Venue map, dress tabs, gallery viewer
    14. RSVP
    15. Language switcher & start-up
   ===================================================================== */
(() => {
  'use strict';

  /* -------------------------------------------------------------------
     1. Helpers
     ------------------------------------------------------------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const TIME_RE = /^\d{2}:\d{2}$/;
  const BRAND = 'BS CARD';
  const DEFAULT_HERO = 'assets/images/palace-hero.webp';

  /** Create an element. Text always goes through textContent (never HTML). */
  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.append(c);
    return n;
  }
  /** Put text in a node; optionally hide the node when the text is empty. */
  function setText(node, text, hideIfEmpty = false) {
    if (!node) return;
    node.textContent = text || '';
    if (hideIfEmpty) node.hidden = !text;
  }
  /** Keep a name written in another script from flipping the punctuation around it. */
  const isolate = (s) => `\u2068${s}\u2069`;
  function vibrate(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* not supported */ } }

  /* -------------------------------------------------------------------
     2. Interface texts (FA / EN)
     The fixed labels of the template. Customer content lives in
     wedding-data.js, not here.
     ------------------------------------------------------------------- */
  const UI = {
    fa: {
      swipe: 'ورق بزنید', saveTheDate: 'این روز را به خاطر بسپارید', scratchTitle: 'بخراشید تا آشکار شود',
      scratchHint: 'اینجا را بخراشید', reveal: 'نمایش تاریخ', revealed: 'تاریخ آشکار شد',
      addToCal: 'افزودن به تقویم', gcal: 'تقویم گوگل', yourTime: 'به وقت شما: {t}',
      countdownKicker: 'شمارش معکوس', celebrationBegins: 'تا آغاز جشن',
      days: 'روز', hours: 'ساعت', minutes: 'دقیقه', seconds: 'ثانیه', married: 'جشن آغاز شده است',
      programKicker: 'برنامهٔ جشن', programTitle: 'برنامهٔ روز',
      venueKicker: 'محل برگزاری', venueTitle: 'جای دیدار ما', showMap: 'نمایش نقشه', hideMap: 'پنهان کردن نقشه',
      getDirections: 'مسیریابی', addCal: 'افزودن به تقویم', mapTitle: 'نقشهٔ محل برگزاری',
      galleryKicker: 'لحظه‌ها', galleryTitle: 'گالری',
      dressKicker: 'پوشش', dressTitle: 'شیوهٔ پوشش', ladies: 'بانوان', gentlemen: 'آقایان', palette: 'رنگ‌های پیشنهادی',
      rsvpKicker: 'پاسخ شما', rsvpTitle: 'لطفاً حضورتان را تأیید کنید', rsvpBy: 'لطفاً تا {date} پاسخ دهید',
      yourName: 'نام شما', attending: 'آیا تشریف می‌آورید؟', accept: 'با کمال میل می‌آیم', decline: 'متأسفانه نمی‌توانم بیایم',
      guests: 'تعداد نفرات', meal: 'ترجیح غذایی', mealStd: 'معمولی', mealVeg: 'گیاهی', mealKids: 'غذای کودک',
      note: 'پیامی برای عروس و داماد (اختیاری)', noteShort: 'پیام', save: 'ثبت پاسخ',
      rsvpHowItWorks: 'پاسخ شما خودکار فرستاده نمی‌شود؛ پس از ثبت، با دکمهٔ واتس‌اپ، پیامک یا ایمیل آن را برای عروس و داماد بفرستید.',
      sendWA: 'فرستادن با واتس‌اپ', sendSMS: 'فرستادن با پیامک', sendEmail: 'فرستادن با ایمیل',
      savedMsg: 'سپاس، {name}! پاسخ شما فقط روی همین دستگاه ذخیره شد. برای رسیدن آن به عروس و داماد، یکی از دکمه‌های زیر را بزنید.',
      responses: 'پاسخ‌های ثبت‌شده روی این دستگاه',
      localNote: 'این فهرست فقط در مرورگر همین دستگاه نگه‌داری می‌شود و عروس و داماد آن را نمی‌بینند، مگر اینکه پاسخ را برایشان بفرستید.',
      exportCsv: 'دریافت فایل CSV', clear: 'پاک کردن', confirmClear: 'همهٔ پاسخ‌های ذخیره‌شده روی این دستگاه پاک شوند؟',
      needName: 'لطفاً نام خود را بنویسید', needAttend: 'لطفاً بفرمایید که تشریف می‌آورید یا نه',
      saveFailed: 'ذخیره روی این دستگاه ممکن نشد؛ باز هم می‌توانید پاسخ را بفرستید.',
      reply: 'پاسخ', rsvpHead: 'تأیید حضور — جشن عروسی {couple}', weddingOf: 'جشن عروسی {couple}',
      sealHint: 'مُهر را لمس کنید یا بکشید', envFor: 'تقدیم به {name}', fromTime: 'از ساعت {t}',
      pageCount: '{i} از {n}', sep: '، ', rotate: 'برای دیدن دعوت‌نامه، گوشی را عمودی نگه دارید',
      aria_language: 'زبان', aria_music: 'موسیقی', aria_prevPage: 'صفحهٔ قبل', aria_nextPage: 'صفحهٔ بعد',
      aria_close: 'بستن', aria_fewer: 'کمتر', aria_more: 'بیشتر', aria_open: 'باز کردن دعوت‌نامه'
    },
    en: {
      swipe: 'Swipe', saveTheDate: 'Save the date', scratchTitle: 'Scratch to reveal',
      scratchHint: 'Scratch here', reveal: 'Reveal the date', revealed: 'The date is revealed',
      addToCal: 'Add to calendar', gcal: 'Google Calendar', yourTime: 'In your time zone: {t}',
      countdownKicker: 'Counting down', celebrationBegins: 'The celebration begins',
      days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds', married: 'The celebration has begun',
      programKicker: 'The celebration', programTitle: 'Order of the day',
      venueKicker: 'Where', venueTitle: 'The venue', showMap: 'Show the map', hideMap: 'Hide the map',
      getDirections: 'Directions', addCal: 'Add to calendar', mapTitle: 'Map of the venue',
      galleryKicker: 'Moments', galleryTitle: 'Gallery',
      dressKicker: 'Attire', dressTitle: 'Dress code', ladies: 'Ladies', gentlemen: 'Gentlemen', palette: 'Colour palette',
      rsvpKicker: 'Kindly reply', rsvpTitle: 'Kindly confirm your presence', rsvpBy: 'Please reply by {date}',
      yourName: 'Your name', attending: 'Will you attend?', accept: 'Joyfully accepts', decline: 'Regretfully declines',
      guests: 'Number of guests', meal: 'Meal preference', mealStd: 'Standard', mealVeg: 'Vegetarian', mealKids: "Children's menu",
      note: 'A note for the couple (optional)', noteShort: 'Note', save: 'Save my reply',
      rsvpHowItWorks: 'Your reply is not sent automatically. After saving, tap WhatsApp, SMS or email to send it to the couple.',
      sendWA: 'Send via WhatsApp', sendSMS: 'Send via SMS', sendEmail: 'Send via email',
      savedMsg: 'Thank you, {name}! Your reply is saved on this device only. Please tap a button below so it reaches the couple.',
      responses: 'Replies saved on this device',
      localNote: 'This list is kept only in this browser on this device. The couple cannot see it unless you send your reply.',
      exportCsv: 'Download CSV', clear: 'Clear', confirmClear: 'Delete all replies saved on this device?',
      needName: 'Please enter your name', needAttend: 'Please let us know if you can come',
      saveFailed: 'Could not save on this device — you can still send your reply.',
      reply: 'Reply', rsvpHead: "RSVP — {couple}'s wedding", weddingOf: "{couple}'s wedding",
      sealHint: 'Tap or drag the seal', envFor: 'For {name}', fromTime: 'from {t}',
      pageCount: '{i} / {n}', sep: ', ', rotate: 'Please turn your phone upright to view the invitation',
      aria_language: 'Language', aria_music: 'Music', aria_prevPage: 'Previous page', aria_nextPage: 'Next page',
      aria_close: 'Close', aria_fewer: 'Fewer guests', aria_more: 'More guests', aria_open: 'Open the invitation'
    }
  };
  const LANG_LABEL = { fa: 'فا', en: 'EN' };
  const LANG_NAME = { fa: 'فارسی', en: 'English' };

  /* -------------------------------------------------------------------
     3. Reading wedding-data.js
     Missing or mistyped values fall back to safe defaults and a warning
     is printed in the browser console, so the page never breaks.
     ------------------------------------------------------------------- */
  const RAW = window.WEDDING_DATA;
  if (!RAW || typeof RAW !== 'object') {
    document.body.innerHTML = '<p style="font:16px/1.6 system-ui;padding:24px;max-width:36em">wedding-data.js is missing or has a typing mistake (for example a missing comma or quote). Open the browser console to see where.</p>';
    throw new Error('BS CARD: window.WEDDING_DATA not found — check wedding-data.js');
  }
  const warn = (msg) => console.warn('BS CARD · wedding-data.js:', msg);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const arr = (v) => (Array.isArray(v) ? v : []);
  const txt = (v) => (typeof v === 'string' ? v.trim() : '');
  /** A bilingual text: { fa, en } (a plain string is used for both). */
  const bi = (v) => (typeof v === 'string' ? { fa: v.trim(), en: v.trim() } : { fa: txt(obj(v).fa), en: txt(obj(v).en) });
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

  const W = (function normalize(d) {
    const couple = obj(d.couple), ev = obj(d.event), venue = obj(d.venue), inv = obj(d.invitation);
    const photos = obj(d.photos), music = obj(d.music), dress = obj(d.dressCode), rsvp = obj(d.rsvp);
    const langs = arr(d.languages).filter((l) => l === 'fa' || l === 'en');
    const out = {
      bride: bi(couple.bride), groom: bi(couple.groom),
      brideFirst: couple.firstName !== 'groom',
      brideFamily: bi(couple.brideFamily), groomFamily: bi(couple.groomFamily),
      monogram: bi(couple.monogram),
      languages: langs.length ? Array.from(new Set(langs)) : ['fa', 'en'],
      date: txt(ev.date), time: txt(ev.time) || '18:00',
      duration: clamp(num(ev.durationHours) || 6, 1, 48),
      tz: txt(ev.timeZone) || 'Asia/Kabul',
      solar: ev.calendarType !== 'gregorian',
      monthNames: ev.solarMonthNames === 'iranian' ? 'iranian' : 'afghan',
      showGregorianToo: ev.showGregorianToo !== false,
      venueName: bi(venue.name), venueAddress: bi(venue.address),
      mapUrl: txt(venue.mapUrl), lat: num(venue.latitude), lng: num(venue.longitude),
      venuePhoto: txt(venue.photo),
      bismillah: txt(inv.bismillah),
      text: { fa: obj(inv.fa), en: obj(inv.en) },
      heroPhoto: txt(photos.hero) || DEFAULT_HERO,
      gallery: arr(photos.gallery).map((p) => (typeof p === 'string' ? { src: p.trim(), alt: bi('') } : { src: txt(obj(p).src), alt: bi(obj(p).alt) })).filter((p) => p.src),
      music: { enabled: music.enabled !== false, source: txt(music.source), volume: clamp(num(music.volume) ?? 0.6, 0, 1) },
      schedule: arr(d.schedule).map((s) => ({ time: txt(obj(s).time), date: txt(obj(s).date), title: bi(obj(s).title), description: bi(obj(s).description), location: bi(obj(s).location) })),
      dress: {
        enabled: !!d.dressCode && dress.enabled !== false,
        style: bi(dress.style), intro: bi(dress.intro), ladies: bi(dress.ladies), gentlemen: bi(dress.gentlemen), note: bi(dress.note),
        palette: arr(dress.palette).map((p) => ({ color: txt(obj(p).color), name: bi(obj(p).name) })).filter((p) => /^#[0-9a-f]{3,8}$/i.test(p.color))
      },
      rsvp: {
        enabled: !!d.rsvp && rsvp.enabled !== false,
        deadline: txt(rsvp.deadline),
        whatsapp: txt(rsvp.whatsappNumber).replace(/[^\d]/g, ''),
        sms: txt(rsvp.smsNumber).replace(/[^\d]/g, ''),
        email: txt(rsvp.email),
        maxGuests: clamp(Math.round(num(rsvp.maxGuests) || 4), 1, 20),
        askMeal: rsvp.askMeal === true
      }
    };
    out.lang = out.languages.includes(d.language) ? d.language : out.languages[0];
    if (!DATE_RE.test(out.date)) { warn(`event.date "${out.date}" should look like 2027-05-21`); out.date = new Date().toISOString().slice(0, 10); }
    if (!TIME_RE.test(out.time)) { warn(`event.time "${out.time}" should look like 18:00`); out.time = '18:00'; }
    try { new Intl.DateTimeFormat('en', { timeZone: out.tz }); } catch (e) { warn(`event.timeZone "${out.tz}" is not a valid time zone`); out.tz = 'UTC'; }
    if (out.rsvp.deadline && !DATE_RE.test(out.rsvp.deadline)) { warn('rsvp.deadline should look like 2027-05-01'); out.rsvp.deadline = ''; }
    out.schedule.forEach((s, i) => {
      if (s.time && !TIME_RE.test(s.time)) { warn(`schedule item ${i + 1}: time should look like 18:30`); s.time = ''; }
      if (s.date && !DATE_RE.test(s.date)) { warn(`schedule item ${i + 1}: date should look like 2027-05-21`); s.date = ''; }
    });
    if (!out.bride.fa && !out.bride.en) warn('couple.bride is empty');
    if (!out.groom.fa && !out.groom.en) warn('couple.groom is empty');
    return out;
  })(RAW);

  /* -------------------------------------------------------------------
     4. Language, dates & numbers
     ------------------------------------------------------------------- */
  let lang = W.lang;
  const isFa = () => lang === 'fa';
  const other = () => (isFa() ? 'en' : 'fa');
  /** Pick the current language from a { fa, en } text (falls back to the other language). */
  const L = (b) => (b ? b[lang] || b[other()] || '' : '');
  /** A text from wedding-data.js → invitation.fa / invitation.en */
  const content = (key) => txt(W.text[lang][key]) || txt(W.text[other()][key]);
  function t(key, vars) {
    let s = UI[lang][key] ?? UI.en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
    return s;
  }

  // Persian dates use the solar calendar (Afghan or Iranian month names) or the Gregorian one,
  // always with Persian digits (۰۱۲۳…). English uses the Gregorian calendar.
  const FA_REGION = () => (W.monthNames === 'iranian' ? 'fa-IR' : 'fa-AF');
  function dateLocale(calendar) {
    if (calendar === 'solar') return `${FA_REGION()}-u-ca-persian-nu-arabext`;
    return isFa() ? `${FA_REGION()}-u-ca-gregory-nu-arabext` : 'en-GB';
  }
  const mainCalendar = () => (isFa() && W.solar ? 'solar' : 'gregorian');

  /** Format a wall-clock date/time exactly as written in wedding-data.js (no time-zone shifting). */
  function fmtWall(date, time, opts, calendar = mainCalendar()) {
    if (!DATE_RE.test(date || '')) return '';
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = (time || '12:00').split(':').map(Number);
    const o = { timeZone: 'UTC', ...opts };
    if (o.hour) { if (isFa()) o.hourCycle = 'h23'; else o.hour12 = true; }
    try {
      const loc = dateLocale(calendar), when = new Date(Date.UTC(y, m - 1, d, hh, mm));
      const f = new Intl.DateTimeFormat(loc, o);
      if (!o.month || !loc.startsWith('fa')) return f.format(when);
      // Persian dates in their natural order: «جمعه ۳۱ ثور ۱۴۰۶»
      const p = Object.fromEntries(f.formatToParts(when).map((x) => [x.type, x.value]));
      return [p.weekday, p.day, p.month, p.year].filter(Boolean).join(' ');
    } catch (e) { return date; }
  }
  const LONG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const DMY = { day: 'numeric', month: 'long', year: 'numeric' };
  const HM = { hour: 'numeric', minute: '2-digit' };
  const fmtTime = (time, date = W.date) => fmtWall(date, time, HM);
  const fmtNum = (n, pad = 2) => new Intl.NumberFormat(isFa() ? 'fa-u-nu-arabext' : 'en-GB', { minimumIntegerDigits: pad, useGrouping: false }).format(n);
  /** The second calendar line: the Gregorian date under a Persian solar date, or the solar date in English mode. */
  function altDate() {
    if (!W.showGregorianToo || !W.solar) return '';
    return isFa() ? fmtWall(W.date, W.time, DMY, 'gregorian') : fmtWall(W.date, W.time, DMY, 'solar');
  }

  // Time zones: the wall-clock time at the venue → the real moment in time.
  function tzOffset(utcMs, tz) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(utcMs));
    const g = (ty) => Number(parts.find((p) => p.type === ty).value);
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second')) - utcMs;
  }
  function zonedTs(date, time, tz) {
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = time.split(':').map(Number);
    const guess = Date.UTC(y, m - 1, d, hh, mm);
    return guess - tzOffset(guess - tzOffset(guess, tz), tz);
  }
  const weddingTs = () => zonedTs(W.date, W.time, W.tz);

  const firstPerson = () => (W.brideFirst ? W.bride : W.groom);
  const secondPerson = () => (W.brideFirst ? W.groom : W.bride);
  const coupleNames = () => [L(firstPerson()), L(secondPerson())].filter(Boolean).join(isFa() ? ' و ' : ' & ');
  function monogram() {
    if (L(W.monogram)) return L(W.monogram);
    const a = Array.from(L(firstPerson()))[0] || '', b = Array.from(L(secondPerson()))[0] || '';
    return isFa() ? [a, b].filter(Boolean).join(' ') : (a + (a && b ? '&' : '') + b).toUpperCase();
  }
  function invitationId() {
    let h = 5381; const s = `${W.bride.en || W.bride.fa}|${W.groom.en || W.groom.fa}|${W.date}`;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  /* -------------------------------------------------------------------
     5. Rendering the pages
     ------------------------------------------------------------------- */
  const device = $('#device'), story = $('#story');
  // Optional personal greeting on the envelope: index.html?guest=Ali
  const guestName = (new URLSearchParams(location.search).get('guest') || '').trim().slice(0, 60);
  let guests = 1;            // RSVP guest counter (section 14)
  let lastReply = null;      // the reply saved in this visit (section 14)
  let opened = false;        // has the envelope been opened? (section 10)

  function renderInterfaceTexts() {
    document.documentElement.lang = lang;
    document.documentElement.dir = isFa() ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    $$('[data-ui-label]').forEach((n) => n.setAttribute('aria-label', t('aria_' + n.dataset.uiLabel)));
    $('#mapFrame').title = t('mapTitle');
    $('#mapToggle span').textContent = t($('.venue').classList.contains('map-open') ? 'hideMap' : 'showMap');
  }

  function renderHero() {
    const img = $('#heroImage');
    if (img.getAttribute('src') !== W.heroPhoto) img.setAttribute('src', W.heroPhoto);
    $('.riad-hero').classList.toggle('custom-photo', W.heroPhoto !== DEFAULT_HERO);
    setText($('#heroKicker'), content('title'), true);
    setText($('#heroNameFirst'), L(firstPerson()));
    setText($('#heroAmp'), isFa() ? 'و' : '&');
    setText($('#heroNameSecond'), L(secondPerson()));
    setText($('#heroDate'), fmtWall(W.date, W.time, DMY));
    setText($('#heroTime'), t('fromTime', { t: fmtTime(W.time) }));
  }

  function renderLetter() {
    setText($('#letterBismillah'), W.bismillah, true);
    setText($('#letterTitle'), content('title'), true);
    setText($('#letterGreeting'), content('greeting'), true);
    setText($('#letterParentsFirst'), L(W.brideFirst ? W.brideFamily : W.groomFamily), true);
    setText($('#letterNames'), coupleNames());
    setText($('#letterParentsSecond'), L(W.brideFirst ? W.groomFamily : W.brideFamily), true);
    setText($('#letterMessage'), content('message'), true);
    setText($('#letterWhen'), `${fmtWall(W.date, W.time, LONG)}${t('sep')}${t('fromTime', { t: fmtTime(W.time) })}`);
    setText($('#letterVenue'), [L(W.venueName), L(W.venueAddress)].filter(Boolean).join(t('sep')), true);
  }

  function renderEnvelope() {
    const mono = monogram();
    ['A', 'B'].forEach((h) => {
      const half = $('#seal' + h);
      if (!half.firstChild) half.append(el('img', { class: 'seal-img', src: 'assets/images/seal.webp', alt: '', draggable: 'false' }), el('span', { class: 'seal-txt' }));
      const label = $('.seal-txt', half);
      label.textContent = mono;
      label.classList.toggle('long', Array.from(mono.replace(/\s/g, '')).length > 3);
    });
    $('#sealBtn').setAttribute('aria-label', `${t('aria_open')} — ${coupleNames()}`);
    setText($('#envGuest'), guestName ? t('envFor', { name: isolate(guestName) }) : '', true);
  }

  function renderDate() {
    setText($('#scSecret'), content('dateCardNote'), true);
    setText($('#scDay'), fmtWall(W.date, W.time, { weekday: 'long' }));
    setText($('#scDate'), fmtWall(W.date, W.time, DMY));
    setText($('#scAltDate'), altDate(), true);
    $('#scAltDate').dir = 'rtl';   // this line is always written in Persian script
    setText($('#scTime'), fmtTime(W.time));
    setText($('#cdSub'), fmtWall(W.date, W.time, LONG));
    // Guests in another time zone also see the start time in their own zone.
    const local = $('#scLocal');
    local.hidden = true;
    try {
      const viewerTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const ts = weddingTs();
      if (viewerTz && viewerTz !== W.tz && tzOffset(ts, viewerTz) !== tzOffset(ts, W.tz)) {
        const s = new Intl.DateTimeFormat(isFa() ? `${FA_REGION()}-u-nu-arabext` : 'en-GB',
          { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...(isFa() ? { hourCycle: 'h23' } : { hour12: true }) }).format(new Date(ts));
        local.textContent = t('yourTime', { t: s });
        local.hidden = false;
      }
    } catch (e) { /* unknown time zone: skip the hint */ }
    $('#gcalBtn').href = gcalUrl();
  }

  function renderSchedule() {
    const ol = $('#timeline');
    ol.replaceChildren();
    let lastDay = W.date;
    W.schedule.forEach((ev) => {
      const date = ev.date || W.date;
      if (date !== lastDay) {
        lastDay = date;
        ol.append(el('li', { class: 'tl-day', role: 'presentation' },
          el('span', { class: 'tl-day-orn', 'aria-hidden': 'true' }),
          el('span', { class: 'tl-day-txt', text: fmtWall(date, '12:00', { weekday: 'long', day: 'numeric', month: 'long' }) }),
          el('span', { class: 'tl-day-orn', 'aria-hidden': 'true' })));
      }
      const desc = L(ev.description), where = L(ev.location);
      ol.append(el('li', { class: 'tl' },
        el('div', { class: 'tl-time', text: ev.time ? fmtTime(ev.time, date) : '' }),
        el('span', { class: 'tl-dot', 'aria-hidden': 'true' }),
        el('div', { class: 'tl-body' },
          el('h3', { text: L(ev.title) }),
          desc ? el('p', { class: 'tl-desc', text: desc }) : null,
          where ? el('p', { class: 'tl-meta', text: where }) : null)));
    });
    $('#s-program').hidden = W.schedule.length === 0;
  }

  // Map helpers
  const hasCoords = () => W.lat != null && W.lng != null;
  const mapQuery = () => [L(W.venueName), L(W.venueAddress)].filter(Boolean).join(', ');
  const IS_APPLE = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function directionsUrl() {
    if (W.mapUrl) return W.mapUrl;
    const dest = hasCoords() ? `${W.lat},${W.lng}` : mapQuery();
    if (!dest) return '';
    return IS_APPLE ? `https://maps.apple.com/?${new URLSearchParams({ daddr: dest, q: L(W.venueName) })}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
  }
  function mapEmbedUrl() {
    if (hasCoords()) {
      const dx = 0.006, dy = 0.004;
      const bbox = [W.lng - dx, W.lat - dy, W.lng + dx, W.lat + dy].map((n) => n.toFixed(5)).join(',');
      return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${W.lat.toFixed(5)},${W.lng.toFixed(5)}`;
    }
    const q = mapQuery();
    return q ? `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed` : '';
  }
  function renderVenue() {
    setText($('#venueName'), L(W.venueName), true);
    setText($('#venueAddress'), L(W.venueAddress), true);
    const img = $('#venuePhoto');
    $('#venuePhotoWrap').hidden = !W.venuePhoto;
    if (W.venuePhoto && img.getAttribute('src') !== W.venuePhoto) img.setAttribute('src', W.venuePhoto);
    img.alt = L(W.venueName);
    const dir = directionsUrl();
    $('#mapsBtn').hidden = !dir;
    if (dir) $('#mapsBtn').href = dir;
    const embed = mapEmbedUrl();
    $('#mapToggle').hidden = !embed;
    $('#mapWrap').hidden = !embed;
  }

  function renderGallery() {
    const ul = $('#galleryGrid');
    $('#s-gallery').hidden = W.gallery.length === 0;
    if (ul.childElementCount !== W.gallery.length) {
      ul.replaceChildren(...W.gallery.map((p, i) => el('li', { style: `--i:${i}` },
        el('button', { type: 'button', class: 'gal-item', 'data-i': String(i) }, el('img', { src: p.src, alt: '', loading: 'lazy', decoding: 'async' })))));
    }
    $$('.gal-item img', ul).forEach((img, i) => { img.alt = L(W.gallery[i].alt); });
  }

  function renderDress() {
    const d = W.dress;
    $('#s-dress').hidden = !d.enabled;
    if (!d.enabled) return;
    setText($('#dressStyle'), L(d.style), true);
    setText($('#dressIntro'), L(d.intro), true);
    setText($('#dressLadies'), L(d.ladies));
    setText($('#dressGents'), L(d.gentlemen));
    const both = !!L(d.ladies) && !!L(d.gentlemen);
    $('#dressTabs').hidden = !both;
    $('#dressLadiesCard').hidden = !L(d.ladies);
    $('#dressGentsCard').hidden = !L(d.gentlemen);
    if (!both) $('#dressCards').dataset.show = L(d.ladies) ? 'ladies' : 'gents';
    setText($('#dressNote'), L(d.note), true);
    const ul = $('#swatches');
    ul.replaceChildren(...d.palette.map((p, i) => {
      const dot = el('span', { class: 'sw-dot' });
      dot.style.setProperty('--c', p.color);
      return el('li', { class: 'swatch', style: `--i:${i}` }, dot, el('span', { class: 'sw-name', text: L(p.name) }));
    }));
    ul.hidden = !d.palette.length;
    $('.pal-k').hidden = !d.palette.length;
  }

  function renderRsvp() {
    const r = W.rsvp;
    $('#s-rsvp').hidden = !r.enabled;
    if (!r.enabled) return;
    setText($('#rsvpBy'), r.deadline ? t('rsvpBy', { date: fmtWall(r.deadline, '12:00', DMY) }) : '', true);
    updateGuestRow();
    $('#sendWA').hidden = !r.whatsapp;
    $('#sendSMS').hidden = !(r.sms || r.whatsapp);
    $('#sendMail').hidden = !r.email;
    renderSaved();
    renderSentReply();
  }

  function renderClosing() {
    setText($('#closingText'), content('closing'), true);
    setText($('#footNames'), coupleNames());
    document.title = `${coupleNames()} — ${BRAND}`;
  }

  function renderAll() {
    renderInterfaceTexts();
    renderHero();
    renderLetter();
    renderEnvelope();
    renderDate();
    renderSchedule();
    renderVenue();
    renderGallery();
    renderDress();
    renderRsvp();
    renderClosing();
    renderLangSwitch();
    tickCountdown(true);
    pagesChanged();
  }

  /* -------------------------------------------------------------------
     6. Countdown (golden rings that empty as time passes)
     ------------------------------------------------------------------- */
  const cdEls = { d: $('#cdD'), h: $('#cdH'), m: $('#cdM'), s: $('#cdS') };
  const RING_MAX = { d: 365, h: 24, m: 60, s: 60 };
  const cdPrev = {};
  function tickCountdown(force) {
    const diff = weddingTs() - Date.now();
    const done = diff <= 0;
    $('#cd').hidden = done;
    $('#cdDone').hidden = !done;
    if (done) return;
    const s = Math.floor(diff / 1000);
    const vals = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    for (const k in vals) {
      if (!force && cdPrev[k] === vals[k]) continue;
      const n = cdEls[k];
      n.textContent = fmtNum(vals[k]);
      if (!force && !REDUCE) { n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); }
      $('#ring' + k.toUpperCase()).style.strokeDashoffset = String(100 - clamp(vals[k] / RING_MAX[k], 0, 1) * 100);
      cdPrev[k] = vals[k];
    }
    $('#cd').setAttribute('aria-label', [['d', 'days'], ['h', 'hours'], ['m', 'minutes']].map(([k, w]) => `${fmtNum(vals[k], 1)} ${t(w)}`).join(t('sep')));
  }
  setInterval(() => tickCountdown(false), 1000);

  /* -------------------------------------------------------------------
     7. Sparkles (champagne glitter on a canvas over the invitation)
     ------------------------------------------------------------------- */
  const Fx = (() => {
    const cv = $('#fx'), ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, parts = [], raf = 0;
    function size() {
      const r = device.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2); w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    new ResizeObserver(size).observe(device);
    size();
    const GOLD = ['#f3e6c4', '#d9c189', '#fffaf0', '#c4a970', '#eadbb4'];
    const loop = () => { if (!raf) raf = requestAnimationFrame(step); };
    function sparkle(x, y, big) {
      parts.push({ star: true, x, y, vx: (Math.random() - 0.5) * 0.8, vy: -0.3 - Math.random() * 0.7, g: 0, drag: 1,
        r: (big ? 5 : 2.5) + Math.random() * (big ? 6 : 3), c: GOLD[Math.random() * GOLD.length | 0], life: 0, max: 45 + Math.random() * 40 });
      loop();
    }
    function burst(x, y) {
      const n = REDUCE ? 30 : 160;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 7;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.5, g: 0.07, drag: 0.97, s: 1 + Math.random() * 2.6,
          tw: Math.random() * 6, c: GOLD[i % GOLD.length], life: 0, max: 120 + Math.random() * 100 });
      }
      for (let i = 0; i < (REDUCE ? 6 : 28); i++) sparkle(x + (Math.random() - 0.5) * w * 0.8, y + (Math.random() - 0.5) * 200, true);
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
      ctx.clearRect(0, 0, w, h);
      parts = parts.filter((p) => p.life < p.max && p.y < h + 40);
      for (const p of parts) {
        p.life++; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy;
        ctx.globalAlpha = 1 - Math.max(0, (p.life - p.max * 0.7) / (p.max * 0.3));
        if (p.star) { drawStar(p.x, p.y, p.r * Math.sin(Math.PI * p.life / p.max), p.c); continue; }
        ctx.globalAlpha *= 0.55 + 0.45 * Math.sin(p.life * 0.4 + p.tw);   // twinkling glitter square
        ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4); ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (parts.length) loop();
    }
    /** Convert page coordinates to canvas coordinates. */
    function local(cx, cy) { const r = device.getBoundingClientRect(); return [cx - r.left, cy - r.top]; }
    return { burst, sparkle, local };
  })();

  /* -------------------------------------------------------------------
     8. Scratch-to-reveal card (champagne foil in a Moroccan arch)
     ------------------------------------------------------------------- */
  const Scratch = (() => {
    const wrap = $('#scratch'), cv = $('#scratchCanvas');
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    let w = 0, h = 0, dpr = 1, done = false, touched = false, drawing = false, last = null, moves = 0;
    function size(force) {
      const r = wrap.getBoundingClientRect();
      const nw = Math.round(r.width), nh = Math.round(r.height);
      if (!nw || !nh || (!force && nw === w && nh === h)) return;
      w = nw; h = nh; dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      touched = false;
      if (!done) paint();
    }
    function seeded(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
    function roundRect(x, y, ww, hh, rr) {
      ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + ww, y, x + ww, y + hh, rr); ctx.arcTo(x + ww, y + hh, x, y + hh, rr);
      ctx.arcTo(x, y + hh, x, y, rr); ctx.arcTo(x, y, x + ww, y, rr); ctx.closePath();
    }
    function paint() {
      const cs = getComputedStyle(document.documentElement);
      const a = cs.getPropertyValue('--foil-a').trim(), b = cs.getPropertyValue('--foil-b').trim(), ink = cs.getPropertyValue('--ink').trim();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, a); g.addColorStop(0.3, b); g.addColorStop(0.5, a); g.addColorStop(0.72, b); g.addColorStop(1, a);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const r = seeded(7);
      for (let i = 0; i < 700; i++) { ctx.fillStyle = `rgba(255,255,255,${(r() * 0.4).toFixed(2)})`; ctx.fillRect(r() * w, r() * h, 1.3, 1.3); }
      // a pattern of small white blossoms
      const stepPx = 46;
      for (let y = stepPx / 2; y < h + stepPx; y += stepPx) {
        for (let x = (y / stepPx % 2 ? stepPx / 2 : 0); x < w + stepPx; x += stepPx) {
          const s = 5 + r() * 3;
          ctx.save(); ctx.translate(x + (r() - 0.5) * 8, y + (r() - 0.5) * 8); ctx.rotate(r() * 6.28);
          ctx.fillStyle = 'rgba(255,255,255,.4)';
          for (let p = 0; p < 5; p++) { ctx.rotate(1.2566); ctx.beginPath(); ctx.ellipse(0, -s, s * 0.45, s * 0.9, 0, 0, 7); ctx.fill(); }
          ctx.fillStyle = 'rgba(140,110,50,.18)'; ctx.beginPath(); ctx.arc(0, 0, s * 0.35, 0, 7); ctx.fill();
          ctx.restore();
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
      ctx.strokeRect(14, 14, w - 28, h - 28); ctx.setLineDash([]);
      const pw = Math.min(w * 0.74, 250), ph = Math.max(56, h * 0.22);
      ctx.fillStyle = 'rgba(255,255,255,.66)';
      roundRect(w / 2 - pw / 2, h / 2 - ph / 2, pw, ph, ph / 2); ctx.fill();
      ctx.fillStyle = ink; ctx.globalAlpha = 0.8; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.direction = isFa() ? 'rtl' : 'ltr';
      ctx.font = isFa() ? `${Math.round(Math.min(w * 0.06, 20))}px "Noto Nastaliq Urdu", "Vazirmatn", serif`
        : `${Math.round(Math.min(w * 0.1, 34))}px "Pinyon Script", cursive`;
      ctx.fillText(t('scratchHint'), w / 2, h / 2 + (isFa() ? -3 : 2));
      ctx.globalAlpha = 1;
    }
    const pt = (e) => { const rc = cv.getBoundingClientRect(); return { x: e.clientX - rc.left, y: e.clientY - rc.top }; };
    function scratchLine(p, q) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = Math.max(30, w * 0.12); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x + 0.01, q.y); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    function check() {
      if (done) return;
      const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 23) { total++; if (data[i] < 40) clear++; }
      if (total && clear / total > 0.42) reveal();
    }
    cv.addEventListener('pointerdown', (e) => {
      if (done) return;
      drawing = true; touched = true;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      last = pt(e); scratchLine(last, last);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drawing && !done && e.pointerType === 'mouse' && e.buttons === 1) { drawing = touched = true; last = pt(e); } // mouse pressed outside, dragged in
      if (!drawing || done) return;
      e.preventDefault();
      const p = pt(e);
      scratchLine(last, p); last = p;
      if (++moves % 3 === 0 && !REDUCE) { const [x, y] = Fx.local(e.clientX, e.clientY); Fx.sparkle(x, y, false); }
      if (moves % 8 === 0) check();
    });
    const end = () => { if (drawing) { drawing = false; check(); } };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => cv.addEventListener(ev, end));
    function reveal() {
      if (done) return;
      done = true;
      wrap.classList.add('done');
      $('#revealRow').hidden = true;
      $('#calActions').hidden = false;
      $('#scLive').textContent = `${t('revealed')}: ${$('#scDate').textContent}${t('sep')}${$('#scTime').textContent}`;
      const r = wrap.getBoundingClientRect();
      const [x, y] = Fx.local(r.left + r.width / 2, r.top + r.height / 2);
      Fx.burst(x, y);
      Music.chime();
      vibrate(25);
    }
    new ResizeObserver(() => size(false)).observe(wrap);
    return { reveal, repaint() { if (!done && !touched) size(true); } };
  })();

  /* -------------------------------------------------------------------
     9. Music
     Plays the customer's file (music.source) or, without a file, a soft
     oud melody generated live with Web Audio — nothing to download.
     ------------------------------------------------------------------- */
  const Music = (() => {
    let on = false, ctx = null, master = null, wet = null, timer = 0, audio = null, fileFailed = false;
    let nextNote = 0, nextDrone = 0, stepN = 0, idx = 4;
    const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
    const HIJAZ = [50, 51, 54, 55, 57, 58, 60, 62, 63, 66];
    const RHYTHM = [0.5, 0.25, 0.25, 0.5, 0.5, 0.5, 0.25, 0.25, 1];
    const btn = $('#musicBtn');
    const useFile = () => !!W.music.source && !fileFailed;
    const setBtn = () => btn.setAttribute('aria-pressed', String(on));

    function setup() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      wet = ctx.createGain(); wet.gain.value = 0.5;           // a small feedback-delay "room"
      const delay = ctx.createDelay(1.5); delay.delayTime.value = 0.43;
      const fb = ctx.createGain(); fb.gain.value = 0.4;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
      wet.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(master);
      return true;
    }
    function pluck(t0, f, peak, len, cut, cutEnd) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2; o2.detune.value = 4;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut, t0); lp.frequency.exponentialRampToValueAtTime(cutEnd, t0 + len);
      g2.gain.value = 0.25;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(master); g.connect(wet);
      o.start(t0); o2.start(t0); o.stop(t0 + len + 0.05); o2.stop(t0 + len + 0.05);
    }
    function drum(t0, low) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(low ? 120 : 260, t0); o.frequency.exponentialRampToValueAtTime(low ? 55 : 140, t0 + 0.18);
      g.gain.setValueAtTime(low ? 0.14 : 0.045, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + (low ? 0.4 : 0.12));
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.45);
    }
    // Oud-like plucks in the Hijaz mode over a soft drone, with a frame drum.
    function schedule() {
      const now = ctx.currentTime;
      while (nextDrone < now + 1) {
        [38, 45].forEach((n) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = midi(n);
          g.gain.setValueAtTime(0, nextDrone); g.gain.linearRampToValueAtTime(0.035, nextDrone + 2); g.gain.setValueAtTime(0.035, nextDrone + 6); g.gain.linearRampToValueAtTime(0, nextDrone + 8.2);
          o.connect(g); g.connect(master); g.connect(wet); o.start(nextDrone); o.stop(nextDrone + 8.3);
        });
        nextDrone += 8;
      }
      while (nextNote < now + 1) {
        if (Math.random() > 0.12) {
          idx = clamp(idx + [-2, -1, -1, 1, 1, 2, 0][Math.random() * 7 | 0], 0, HIJAZ.length - 1);
          pluck(nextNote, midi(HIJAZ[idx]), 0.032, 1.3, 1700, 380);
        }
        if (stepN % 9 === 0) drum(nextNote, true);
        if (stepN % 9 === 4) drum(nextNote, false);
        nextNote += RHYTHM[stepN % RHYTHM.length] * 0.62; stepN++;
      }
    }
    function fadeAudio(to, ms, then) {
      const from = audio.volume, t0 = performance.now();
      const tick = () => { const k = Math.min(1, (performance.now() - t0) / ms); audio.volume = from + (to - from) * k; if (k < 1) requestAnimationFrame(tick); else if (then) then(); };
      tick();
    }
    function startFile() {
      if (!audio) {
        audio = new Audio(W.music.source); audio.loop = true; audio.preload = 'auto'; audio.volume = 0;
        audio.addEventListener('error', () => {
          warn(`music.source "${W.music.source}" could not be played — using the built-in melody instead`);
          fileFailed = true;
          if (on) { on = false; start(); }
        });
      }
      const p = audio.play();
      if (p && p.catch) p.catch(() => { if (!fileFailed) { on = false; setBtn(); } });
      fadeAudio(W.music.volume, 1500);
    }
    function startSynth() {
      if (!ctx && !setup()) { on = false; return; }
      ctx.resume();
      const now = ctx.currentTime;
      nextNote = now + 0.4; nextDrone = now + 0.05;
      master.gain.cancelScheduledValues(now); master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(W.music.volume * 1.2, now + 2.5);
      schedule(); timer = setInterval(schedule, 400);
    }
    function start() {
      if (on || !W.music.enabled) return;
      on = true;
      if (useFile()) startFile(); else startSynth();
      setBtn();
    }
    function stop() {
      if (!on) return;
      on = false;
      if (audio && !audio.paused) fadeAudio(0, 800, () => audio.pause());
      if (ctx) {
        clearInterval(timer);
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now); master.gain.setValueAtTime(master.gain.value, now); master.gain.linearRampToValueAtTime(0, now + 1.2);
        setTimeout(() => { if (!on && ctx) ctx.suspend(); }, 1400);
      }
      setBtn();
    }
    document.addEventListener('visibilitychange', () => {
      if (!on) return;
      if (document.hidden) { if (audio) audio.pause(); if (ctx) ctx.suspend(); }
      else if (useFile()) audio.play().catch(() => {});
      else if (ctx) ctx.resume();
    });
    btn.hidden = !W.music.enabled;
    btn.addEventListener('click', () => (on ? stop() : start()));
    return {
      start,
      /** A short oud flourish for happy moments (only while the built-in music plays). */
      chime() {
        if (!on || useFile() || !ctx) return;
        const t0 = ctx.currentTime + 0.05;
        [62, 63, 66, 67, 69].forEach((n, i) => pluck(t0 + i * 0.09, midi(n), 0.04, 1.2, 2200, 400));
      }
    };
  })();

  /* -------------------------------------------------------------------
     10. Envelope & wax seal
     Tap the seal, or drag it in any direction, to crack it open. The
     four embossed flaps burst open with rays of light.
     ------------------------------------------------------------------- */
  const intro = $('#intro'), env = $('#env'), sealBtn = $('#sealBtn');
  let drag = null, suppressClick = false;
  function openInvite() {
    if (opened) return;
    opened = true;
    Music.start();
    intro.classList.add('opening');
    if (!REDUCE) {
      const r = sealBtn.getBoundingClientRect();
      const [x, y] = Fx.local(r.left + r.width / 2, r.top + r.height / 2);
      for (let i = 0; i < 18; i++) Fx.sparkle(x + (Math.random() - 0.5) * 120, y + (Math.random() - 0.5) * 90, true);
      setTimeout(() => { for (let i = 0; i < 26; i++) Fx.sparkle(x + (Math.random() - 0.5) * 260, y - 40 + (Math.random() - 0.5) * 160, true); }, 750);
      setTimeout(() => { const d = device.getBoundingClientRect(); Fx.burst(d.width / 2, d.height * 0.45); }, 650);
      setTimeout(() => Music.chime(), 200);
      vibrate(18);
    }
    setTimeout(() => document.body.classList.add('opened'), REDUCE ? 0 : 1750);
    setTimeout(() => { intro.hidden = true; intro.classList.remove('opening'); }, REDUCE ? 400 : 2950);
  }
  function resetSealDrag() {
    ['--sx', '--sy', '--peek'].forEach((p) => env.style.removeProperty(p));
    env.classList.remove('dragging');
  }
  sealBtn.addEventListener('pointerdown', (e) => {
    if (opened) return;
    drag = { x: e.clientX, y: e.clientY, d: 0 };
    try { sealBtn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    env.classList.add('dragging');
  });
  sealBtn.addEventListener('pointermove', (e) => {
    if (!drag) return;
    e.preventDefault();
    let dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const dist = Math.hypot(dx, dy), max = 70;
    if (dist > max) { dx *= max / dist; dy *= max / dist; }
    drag.d = Math.max(drag.d, dist);
    env.style.setProperty('--sx', dx.toFixed(1) + 'px');
    env.style.setProperty('--sy', dy.toFixed(1) + 'px');
    env.style.setProperty('--peek', Math.min(1, dist / 70).toFixed(3));
  });
  sealBtn.addEventListener('pointerup', () => {
    if (!drag) return;
    const d = drag.d; drag = null;
    env.classList.remove('dragging');
    if (d > 34 || d < 8) { openInvite(); return; }   // a real drag, or a simple tap
    suppressClick = true;                               // a small wiggle springs back
    resetSealDrag();
  });
  sealBtn.addEventListener('pointercancel', () => { drag = null; resetSealDrag(); });
  sealBtn.addEventListener('click', (e) => { e.stopPropagation(); suppressClick = false; if (e.detail === 0) openInvite(); }); // keyboard
  intro.addEventListener('click', () => { if (suppressClick) { suppressClick = false; return; } openInvite(); });

  /* -------------------------------------------------------------------
     11. Book navigation & progress
     The pages sit side by side and snap like the pages of a book.
     ------------------------------------------------------------------- */
  let segs = [], bars = [], progRaf = 0;
  const visiblePages = () => $$('.page', story).filter((p) => !p.hidden);
  const bookIndex = () => Math.round(Math.abs(story.scrollLeft) / Math.max(1, story.clientWidth));
  function pagesChanged() {
    const next = $$('[data-seg]', story).filter((s) => !s.hidden);
    if (next.length !== segs.length || !next.every((s, i) => s === segs[i])) {
      segs = next;
      $('#progress').replaceChildren(...segs.map(() => el('i')));
      bars = $$('#progress i');
    }
    requestAnimationFrame(updateProgress);
  }
  /** The page-turn effect: while swiping, the leaving and arriving pages
      hinge on their shared edge like the leaves of a book (works in LTR and RTL). */
  function curlPages(pages) {
    const pos = Math.abs(story.scrollLeft) / Math.max(1, story.clientWidth);
    const rtl = isFa() ? -1 : 1;
    pages.forEach((p, i) => {
      const d = i - pos, k = Math.abs(d);
      if (REDUCE || k >= 1 || k < 0.002) {
        if (p.classList.contains('turning')) { p.classList.remove('turning'); p.style.transform = p.style.opacity = p.style.transformOrigin = ''; }
        return;
      }
      p.classList.add('turning');
      p.style.transformOrigin = (d > 0) === (rtl > 0) ? '0% 50%' : '100% 50%';
      p.style.transform = `perspective(1400px) rotateY(${((d > 0 ? -1 : 1) * rtl * 28 * k).toFixed(2)}deg) scale(${(1 - 0.1 * k).toFixed(3)})`;
      p.style.opacity = (1 - 0.75 * k).toFixed(3);
    });
  }
  function updateProgress() {
    progRaf = 0;
    const pages = visiblePages(), i = clamp(bookIndex(), 0, pages.length - 1), cur = pages[i];
    curlPages(pages);
    const si = segs.indexOf(cur), lastSeg = si >= 0 ? si : segs.length - 1;
    segs.forEach((s, k) => bars[k] && bars[k].style.setProperty('--p', k <= lastSeg ? '1' : '0'));
    $('#bookCount').textContent = t('pageCount', { i: fmtNum(i + 1, 1), n: fmtNum(pages.length, 1) });
    $('#bookPrev').disabled = i === 0;
    $('#bookNext').disabled = i === pages.length - 1;
  }
  function turnPage(dir) {
    const pages = visiblePages(), i = clamp(bookIndex() + dir, 0, pages.length - 1);
    pages[i].scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', inline: 'start', block: 'nearest' });
  }
  $('#bookPrev').addEventListener('click', () => turnPage(-1));
  $('#bookNext').addEventListener('click', () => turnPage(1));
  story.addEventListener('scroll', () => { if (!progRaf) progRaf = requestAnimationFrame(updateProgress); }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (!opened || !$('#lightbox').hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const fwd = isFa() ? 'ArrowLeft' : 'ArrowRight', back = isFa() ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd) turnPage(1); else if (e.key === back) turnPage(-1);
  });
  // Each page plays its entrance animation the first time it comes into view.
  const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) en.target.classList.add('in'); }), { root: story, threshold: 0.18 });
  $$('.page', story).forEach((p) => io.observe(p));

  /* -------------------------------------------------------------------
     12. Calendar (.ics file + Google Calendar link)
     ------------------------------------------------------------------- */
  const icsDate = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function icsFold(line) {
    const out = []; let cur = '';
    for (const ch of line) { if (new TextEncoder().encode(cur + ch).length > 74) { out.push(cur); cur = ' ' + ch; } else cur += ch; }
    out.push(cur);
    return out.join('\r\n');
  }
  function eventInfo() {
    const start = weddingTs();
    return {
      start, end: start + W.duration * 3600000,
      title: t('weddingOf', { couple: coupleNames() }),
      loc: [L(W.venueName), L(W.venueAddress)].filter(Boolean).join(', '),
      details: [content('message'), directionsUrl()].filter(Boolean).join('\n\n')
    };
  }
  function download(data, name, type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = el('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const fileSlug = () => ([W.bride.en, W.groom.en].filter(Boolean).join('-').toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '') || 'wedding').slice(0, 40);
  function downloadIcs() {
    const e = eventInfo();
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BS CARD//Invitation//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:${invitationId()}-${e.start}@bscard`, `DTSTAMP:${icsDate(Date.now())}`, `DTSTART:${icsDate(e.start)}`, `DTEND:${icsDate(e.end)}`,
      `SUMMARY:${icsEsc(e.title)}`, e.loc ? `LOCATION:${icsEsc(e.loc)}` : '', e.details ? `DESCRIPTION:${icsEsc(e.details)}` : '',
      hasCoords() ? `GEO:${W.lat};${W.lng}` : '',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(e.title)}`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'
    ].filter(Boolean).map(icsFold);
    download(lines.join('\r\n') + '\r\n', `${fileSlug()}-wedding.ics`, 'text/calendar;charset=utf-8');
  }
  function gcalUrl() {
    const e = eventInfo();
    return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${icsDate(e.start)}/${icsDate(e.end)}`, details: e.details, location: e.loc })}`;
  }
  $('#icsBtn').addEventListener('click', downloadIcs);
  $('#venueIcsBtn').addEventListener('click', downloadIcs);
  $('#revealBtn').addEventListener('click', () => Scratch.reveal());

  /* -------------------------------------------------------------------
     13. Venue map, dress tabs, gallery viewer
     ------------------------------------------------------------------- */
  $('#mapToggle').addEventListener('click', () => {
    const v = $('.venue'), open = !v.classList.contains('map-open');
    v.classList.toggle('map-open', open);
    $('#mapToggle').setAttribute('aria-expanded', String(open));
    $('#mapToggle span').textContent = t(open ? 'hideMap' : 'showMap');
    const src = mapEmbedUrl(), frame = $('#mapFrame');
    if (open && src && frame.getAttribute('src') !== src) frame.setAttribute('src', src); // the map loads only when asked for
  });

  $$('#dressTabs [data-dt]').forEach((b) => b.addEventListener('click', () => {
    $('#dressCards').dataset.show = b.dataset.dt;
    $$('#dressTabs [data-dt]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  }));

  const lightbox = $('#lightbox');
  let lightboxOpener = null;
  $('#galleryGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.gal-item');
    if (!b) return;
    const p = W.gallery[Number(b.dataset.i)];
    $('#lightboxImg').src = p.src; $('#lightboxImg').alt = L(p.alt);
    lightboxOpener = b;
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add('show'));
    $('#lightboxClose').focus({ preventScroll: true });
  });
  function closeLightbox() {
    lightbox.classList.remove('show');
    setTimeout(() => { lightbox.hidden = true; }, REDUCE ? 0 : 300);
    if (lightboxOpener) lightboxOpener.focus({ preventScroll: true });
  }
  lightbox.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lightbox.hidden) closeLightbox(); });

  /* -------------------------------------------------------------------
     14. RSVP
     There is no server. A reply is saved in the guest's own browser
     (localStorage) and the guest then sends it to the couple through
     WhatsApp, SMS or e-mail with one tap. The page says so clearly.
     ------------------------------------------------------------------- */
  const storeKey = () => `bscard:rsvp:${invitationId()}`;
  function loadReplies() { try { const a = JSON.parse(localStorage.getItem(storeKey())); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveReplies(list) { try { localStorage.setItem(storeKey(), JSON.stringify(list.slice(-200))); return true; } catch (e) { return false; } }
  const attending = () => { const s = $('input[name="rAttend"]:checked'); return s ? s.value : ''; };
  function updateGuestRow() {
    const yes = attending() === 'yes';
    $('#guestRow').hidden = !yes;
    $('#mealRow').hidden = !yes || !W.rsvp.askMeal;
    guests = clamp(guests, 1, W.rsvp.maxGuests);
    $('#rGuests').textContent = fmtNum(guests, 1);
    $('.stepper [data-step="-1"]').disabled = guests <= 1;
    $('.stepper [data-step="1"]').disabled = guests >= W.rsvp.maxGuests;
  }
  function replyText(r) {
    const yes = r.attending === 'yes';
    return [
      t('rsvpHead', { couple: coupleNames() }),
      `${t('yourName')}: ${r.name}`,
      `${t('reply')}: ${yes ? t('accept') : t('decline')}`,
      yes ? `${t('guests')}: ${fmtNum(r.guests, 1)}` : null,
      yes && W.rsvp.askMeal ? `${t('meal')}: ${t(r.meal)}` : null,
      r.note ? `${t('noteShort')}: ${r.note}` : null
    ].filter(Boolean).join('\n');
  }
  /** After saving: the thank-you note and the WhatsApp / SMS / e-mail links (in the current language). */
  function renderSentReply() {
    if (!lastReply) return;
    const msg = encodeURIComponent(replyText(lastReply));
    if (W.rsvp.whatsapp) $('#sendWA').href = `https://wa.me/${W.rsvp.whatsapp}?text=${msg}`;
    const sms = W.rsvp.sms || W.rsvp.whatsapp;
    if (sms) $('#sendSMS').href = `sms:+${sms}${IS_APPLE ? '&' : '?'}body=${msg}`;
    if (W.rsvp.email) $('#sendMail').href = `mailto:${encodeURIComponent(W.rsvp.email)}?subject=${encodeURIComponent(t('rsvpHead', { couple: coupleNames() }))}&body=${msg}`;
    $('#rsvpDoneMsg').textContent = t('savedMsg', { name: isolate(lastReply.name) });
    $('#rsvpDone').hidden = false;
  }
  function renderSaved() {
    const list = loadReplies();
    $('#savedCount').textContent = fmtNum(list.length, 1);
    $('#savedWrap').hidden = list.length === 0;
    $('#savedList').replaceChildren(...list.slice().reverse().map((r) => {
      const yes = r.attending === 'yes';
      return el('li', {}, el('b', { text: r.name }), ` — ${yes ? t('accept') : t('decline')}${yes ? ` · ${fmtNum(r.guests, 1)}` : ''}`);
    }));
  }
  function fieldError(input, errEl, msg) {
    errEl.textContent = msg || '';
    if (input) { input.classList.toggle('err', !!msg); input.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
  }
  $$('input[name="rAttend"]').forEach((r) => r.addEventListener('change', () => { updateGuestRow(); fieldError(null, $('#rAttendErr'), ''); $('#attendSet').classList.remove('err'); }));
  $('#rName').addEventListener('input', (e) => { if (e.target.value.trim()) fieldError(e.target, $('#rNameErr'), ''); });
  $$('.stepper button').forEach((b) => b.addEventListener('click', () => { guests = clamp(guests + Number(b.dataset.step), 1, W.rsvp.maxGuests); updateGuestRow(); }));
  const form = $('#rsvpForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = $('#rName'), name = nameEl.value.trim(), att = attending();
    fieldError(nameEl, $('#rNameErr'), name ? '' : t('needName'));
    fieldError(null, $('#rAttendErr'), att ? '' : t('needAttend'));
    $('#attendSet').classList.toggle('err', !att);
    const bad = !name ? nameEl : !att ? $('input[name="rAttend"]') : null;
    if (bad) { bad.focus({ preventScroll: true }); bad.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' }); return; }
    const r = { name: name.slice(0, 80), attending: att, guests: att === 'yes' ? guests : 0, meal: $('#rMeal').value, note: $('#rNote').value.trim().slice(0, 400), at: new Date().toISOString() };
    const list = loadReplies(); list.push(r);
    if (!saveReplies(list)) toast(t('saveFailed'));
    lastReply = r;
    renderSentReply();
    const st = $('#rsvpStamp'); st.classList.remove('stamp'); void st.offsetWidth; st.classList.add('stamp');
    setTimeout(() => { form.classList.remove('thud'); void form.offsetWidth; form.classList.add('thud'); vibrate(30); }, 380);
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
      .concat(loadReplies().map((r) => [r.name, r.attending === 'yes' ? 'Yes' : 'No', r.guests, W.rsvp.askMeal ? UI.en[r.meal] || '' : '', r.note, r.at]));
    download('\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), `${fileSlug()}-rsvps.csv`, 'text/csv;charset=utf-8');
  });
  $('#clearBtn').addEventListener('click', () => {
    if (!confirm(t('confirmClear'))) return;
    try { localStorage.removeItem(storeKey()); } catch (e) { /* ignore */ }
    renderSaved();
  });
  let toastTimer = 0;
  function toast(msg) {
    const n = $('#toast');
    n.textContent = msg; n.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => n.classList.remove('show'), 3200);
  }

  /* -------------------------------------------------------------------
     15. Language switcher & start-up
     Switching language re-renders every text in place — no reload. The
     guest's choice is remembered on their device and can also be set
     with a link: index.html?lang=en
     ------------------------------------------------------------------- */
  const LANG_KEY = 'bscard:lang';
  const switcher = $('#langSwitch');
  function renderLangSwitch() {
    switcher.hidden = W.languages.length < 2;
    if ($$('button', switcher).length !== W.languages.length) {
      switcher.dir = 'ltr';
      W.languages.forEach((l) => switcher.append(el('button', { type: 'button', 'data-lang': l, lang: l, text: LANG_LABEL[l] })));
    }
    $$('button', switcher).forEach((b, i) => {
      const onIt = b.dataset.lang === lang;
      b.setAttribute('aria-pressed', String(onIt));
      b.setAttribute('aria-label', LANG_NAME[b.dataset.lang]);
      if (onIt) switcher.style.setProperty('--ls-i', String(i));
    });
  }
  function setLanguage(l) {
    if (!W.languages.includes(l) || l === lang) return;
    const keep = bookIndex();
    lang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* private mode */ }
    document.body.classList.add('lang-swap');
    renderAll();
    Scratch.repaint();
    // keep the guest on the same page after the reading direction flips
    requestAnimationFrame(() => {
      const p = visiblePages()[keep];
      if (p) p.scrollIntoView({ behavior: 'auto', inline: 'start', block: 'nearest' });
      requestAnimationFrame(() => document.body.classList.remove('lang-swap'));
    });
  }
  switcher.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) setLanguage(b.dataset.lang); });

  (function boot() {
    const urlLang = new URLSearchParams(location.search).get('lang');
    let saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch (e) { /* private mode */ }
    if (W.languages.includes(urlLang)) lang = urlLang;
    else if (W.languages.includes(saved)) lang = saved;
    // The small ornament line between sections (a CSS mask).
    const orn = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 22'><path d='M0 11h56M94 11h56' stroke='black' stroke-width='1'/><path d='M58 11l4-4 4 4-4 4zM84 11l4-4 4 4-4 4z'/><path d='M75 2c4 5 4 13 0 18c-4-5-4-13 0-18zM66 11c5-4 13-4 18 0c-5 4-13 4-18 0z'/><circle cx='75' cy='11' r='1.8' fill='white'/></svg>";
    document.documentElement.style.setProperty('--orn', `url("data:image/svg+xml,${encodeURIComponent(orn)}")`);
    renderAll();
    if (document.fonts) document.fonts.ready.then(() => Scratch.repaint());
  })();
})();
