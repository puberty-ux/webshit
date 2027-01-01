/* =====================================================================
   BS CARD — wedding-data.js
   ---------------------------------------------------------------------
   THIS IS THE ONLY FILE YOU EDIT FOR A NEW CUSTOMER.

   How to use it:
     1. Change the values below (keep the quotes ' ' around text).
     2. Every text has a Persian version (fa) and an English version (en).
     3. Save the file, open index.html to preview, then publish.

   Rules that keep the file working:
     • Text goes between quotes:  'like this'
     • Every line inside a { } block ends with a comma ,
     • Dates are written  'YYYY-MM-DD'  (Gregorian), e.g. '2027-05-21'.
       The invitation shows them in the Persian solar calendar
       automatically when calendarType is 'solar'.
     • Times are written in 24-hour form  'HH:MM', e.g. '18:30'.
     • To hide an optional text, leave it empty: ''
     • Photos and music are file paths inside the project, e.g.
       'assets/photos/couple.webp', or full https:// links.
   ===================================================================== */

window.WEDDING_DATA = {

  /* ------------------------------------------------------------------
     THE COUPLE
     ------------------------------------------------------------------ */
  couple: {
    bride: { fa: 'شیرین', en: 'Shirin' },
    groom: { fa: 'آرش',  en: 'Arash' },

    // Whose name is written first: 'bride' or 'groom'.
    firstName: 'bride',

    // Small line under each name in the invitation letter (parents).
    // Leave both texts empty ('') to hide.
    brideFamily: { fa: 'دختر خانوادهٔ محترم کریمی', en: 'Daughter of the Karimi family' },
    groomFamily: { fa: 'پسر خانوادهٔ محترم احمدی', en: 'Son of the Ahmadi family' },

    // Letters pressed into the wax seal. Leave '' to use the first
    // letter of each name automatically.
    monogram: { fa: '', en: '' }
  },

  /* ------------------------------------------------------------------
     LANGUAGE
     ------------------------------------------------------------------ */
  // Language shown first: 'fa' (Persian, right-to-left) or 'en' (English).
  language: 'fa',

  // Languages offered in the FA / EN switcher.
  // Use ['fa'] or ['en'] to show only one language (the switcher hides).
  languages: ['fa', 'en'],

  /* ------------------------------------------------------------------
     DATE & TIME
     ------------------------------------------------------------------ */
  event: {
    date: '2027-05-21',          // Gregorian date of the wedding (YYYY-MM-DD)
    time: '18:00',               // start time, 24-hour clock (HH:MM)
    durationHours: 6,            // how long the party lasts (hours); not shown on the page right now
    timeZone: 'Asia/Kabul',      // time zone of the venue, e.g. 'Asia/Tehran', 'Europe/Istanbul'

    // How dates are written in Persian:
    //   'solar'     → Persian solar calendar  (e.g. ۳۱ ثور ۱۴۰۶)
    //   'gregorian' → Gregorian calendar in Persian (e.g. ۲۱ مه ۲۰۲۷)
    calendarType: 'solar',

    // Month names for the solar calendar:
    //   'afghan'  → حمل، ثور، جوزا …
    //   'iranian' → فروردین، اردیبهشت، خرداد …
    solarMonthNames: 'afghan',

    // Also show the Gregorian date under the Persian date on the
    // "save the date" card (true / false).
    showGregorianToo: true
  },

  /* ------------------------------------------------------------------
     VENUE
     ------------------------------------------------------------------ */
  venue: {
    name:    { fa: 'تالار قصر سپید', en: 'The White Palace Hall' },
    address: { fa: 'کابل، کارته سه، جادهٔ دارالامان', en: 'Darulaman Road, Karte Se, Kabul' },

    // Link opened by the "Directions" button. Paste a Google Maps share
    // link here. Leave '' to build one from the coordinates or address.
    mapUrl: '',

    // Optional coordinates (decimal). They place the pin on the small
    // map exactly. Use null to search by the address instead.
    latitude: 34.4728,
    longitude: 69.1259,

    // Picture in the arched window of the venue page.
    photo: 'assets/images/palace-venue.webp'
  },

  /* ------------------------------------------------------------------
     INVITATION TEXTS
     ------------------------------------------------------------------ */
  invitation: {
    // Written above the letter (Arabic, same for both languages).
    // Leave '' to hide.
    bismillah: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',

    fa: {
      title:    'دعوت‌نامهٔ جشن عروسی',                         // small line on the hero and letter
      greeting: 'با سپاس از خداوند مهربان، به همراه خانواده‌هایمان',  // line above the names
      message:  'افتخار داریم شما عزیزان را به جشن پیوند زندگی‌مان دعوت کنیم. حضور گرم شما شادی این روز را کامل می‌کند.',
      closing:  'چشم‌به‌راه دیدار شما هستیم',                     // last page
      dateCardNote: 'روز ما'                                         // shown on the scratch card
    },
    en: {
      title:    'Wedding Invitation',
      greeting: 'With gratitude to God, together with our families',
      message:  'We would be honoured to have you celebrate the beginning of our new life together. Your presence will make our day complete.',
      closing:  'We look forward to celebrating with you',
      dateCardNote: 'Our day'
    }
  },

  /* ------------------------------------------------------------------
     PHOTOS
     ------------------------------------------------------------------ */
  photos: {
    // Background picture of the first page (between the curtains).
    // A wide picture works best. Keep the default for the palace drawing.
    hero: 'assets/images/palace-hero.webp',

    // Photo gallery page. Add, remove or reorder photos freely.
    // Use an empty list  gallery: []  to hide the gallery page.
    gallery: [
      { src: 'assets/photos/arch.webp',       alt: { fa: 'طاق گل‌های سپید', en: 'White floral arch' } },
      { src: 'assets/photos/chandelier.webp', alt: { fa: 'سالن جشن',        en: 'The reception hall' } },
      { src: 'assets/photos/evening.webp',    alt: { fa: 'شب جشن',          en: 'The evening' } },
      { src: 'assets/photos/garden.webp',     alt: { fa: 'باغ',             en: 'The garden' } }
    ]
  },

  /* ------------------------------------------------------------------
     MUSIC
     ------------------------------------------------------------------ */
  music: {
    enabled: true,   // false hides the music button completely

    // Path or link to an .mp3 file, e.g. 'assets/music/song.mp3'.
    // Leave '' to play the built-in soft oud melody (no file needed).
    source: '',

    volume: 0.6      // 0 (silent) to 1 (full)
  },

  /* ------------------------------------------------------------------
     PROGRAMME OF THE DAY
     Add or remove items. Each item has a time and texts in fa & en.
     'date' is optional — use it only for events on another day.
     ------------------------------------------------------------------ */
  schedule: [
    {
      time: '18:00',
      title:       { fa: 'خوش‌آمدگویی به مهمانان', en: 'Welcome of guests' },
      description: { fa: 'شربت و شیرینی در باغ',    en: 'Sherbet and sweets in the garden' }
    },
    {
      time: '19:00',
      title:       { fa: 'مراسم عقد',               en: 'Nikah ceremony' },
      description: { fa: 'در حضور خانواده‌ها',       en: 'In the presence of our families' }
    },
    {
      time: '20:30',
      title:       { fa: 'شام',                     en: 'Dinner' },
      description: { fa: '',                        en: '' }
    },
    {
      time: '22:00',
      title:       { fa: 'برش کیک و جشن',          en: 'Cake & celebration' },
      description: { fa: 'موسیقی و پایکوبی',        en: 'Music and dancing' }
    }
  ],

  /* ------------------------------------------------------------------
     DRESS CODE (optional page)
     ------------------------------------------------------------------ */
  dressCode: {
    enabled: true,   // false hides the dress-code page
    style:     { fa: 'رسمی و شیک',                        en: 'Formal' },
    intro:     { fa: 'لطفاً با رنگ‌های روشن و آرام تشریف بیاورید.', en: 'We kindly invite you to dress in soft, light tones.' },
    ladies:    { fa: 'لباس بلند یا نیمه‌بلند به رنگ‌های عاجی، شیری و طلایی ملایم.', en: 'Long or midi dresses in ivory, cream or soft champagne.' },
    gentlemen: { fa: 'کت‌وشلوار تیره با پیراهن سفید.',          en: 'A dark suit with a white shirt.' },
    note:      { fa: '',                                     en: '' },
    // Colour circles. Use any colour code (#rrggbb) and a name.
    palette: [
      { color: '#fffdf8', name: { fa: 'سپید',  en: 'White' } },
      { color: '#f3ead9', name: { fa: 'عاجی',  en: 'Ivory' } },
      { color: '#e6d5b4', name: { fa: 'شامپاینی', en: 'Champagne' } },
      { color: '#c8b48a', name: { fa: 'طلایی ملایم', en: 'Soft gold' } }
    ]
  },

  /* ------------------------------------------------------------------
     RSVP (reply form)
     IMPORTANT: this is a static website without a server. A guest's
     reply is saved only in that guest's own browser and is then SENT
     to you by WhatsApp, SMS or e-mail when the guest taps a button.
     You receive replies in your WhatsApp / SMS / e-mail — nowhere else.
     ------------------------------------------------------------------ */
  rsvp: {
    enabled: true,               // false hides the RSVP page
    deadline: '2027-05-01',      // "please reply by" date (YYYY-MM-DD), or ''
    whatsappNumber: '93700000000', // international format, digits only (no +, no spaces)
    smsNumber: '',               // phone for SMS replies, or '' to use the WhatsApp number
    email: '',                   // e-mail for replies, or '' to hide the e-mail button
    maxGuests: 4,                // the most people one reply may include
    askMeal: false               // true shows a meal-preference question
  }
};
