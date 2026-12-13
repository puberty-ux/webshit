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
    const s = tx(text || '');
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
  // Designs (templates)
  // ---------------------------------------------------------
  const TEMPLATES = {
    atelier: { thumb: 'assets/tpl/thumb-atelier.webp', seal: 'assets/tpl/seal-ivory.webp',
      v: { bg: '#e9e5da', paper: '#f7f3ea', paper2: '#f2ede2', ink: '#3b3d2b', muted: '#77765f', accent: '#6f7546', accent2: '#a3a97b', curtain: '#6b7045', curtain2: '#4d5231', foilA: '#d8ceb2', foilB: '#f5f0e3' } },
    riad: { thumb: 'assets/tpl/thumb-riad.webp', seal: 'assets/tpl/seal-gold.webp',
      v: { bg: '#ead9cc', paper: '#f7ebe3', paper2: '#f3e4da', ink: '#4a3426', muted: '#86695a', accent: '#a9803f', accent2: '#5f6236', curtain: '#b8906f', curtain2: '#7a5a42', foilA: '#c79d55', foilB: '#f2ddb0' } },
    classic: { thumb: 'assets/tpl/thumb-classic.webp', seal: '' },
    solene: { thumb: 'assets/tpl/thumb-solene.webp', seal: '',
      v: { bg: '#F4ECE1', paper: '#F9F4EC', paper2: '#F4ECE1', ink: '#1D1512', muted: '#6f5a50', accent: '#8B3A2B', accent2: '#b4485a', curtain: '#8B3A2B', curtain2: '#5c2219', foilA: '#c79d55', foilB: '#f2ddb0' } },
    vespera: { thumb: 'assets/tpl/thumb-vespera.webp', seal: '',
      v: { bg: '#0b0907', paper: '#15120f', paper2: '#1b1814', ink: '#f3e9d6', muted: '#b9ad98', accent: '#c9a046', accent2: '#3a5da8', curtain: '#1d2742', curtain2: '#0c1222', foilA: '#bfa06a', foilB: '#eedcab' } },
    verbena: { thumb: 'assets/tpl/thumb-verbena.webp', seal: '',
      v: { bg: '#f1e6d0', paper: '#f7efe2', paper2: '#efe5d2', ink: '#3b2a1f', muted: '#7a6553', accent: '#b4572e', accent2: '#7d8a3c', curtain: '#b4572e', curtain2: '#5a2a1c', foilA: '#e2b84d', foilB: '#f6e3a0' } },
    cedar: { thumb: 'assets/tpl/thumb-cedar.webp', seal: '',
      v: { bg: '#efe5d4', paper: '#f6efe2', paper2: '#ebe0cc', ink: '#2e2117', muted: '#6e5a48', accent: '#7a4a22', accent2: '#3f5a3a', curtain: '#3f5a3a', curtain2: '#2a1c12', foilA: '#c8a46a', foilB: '#efdcb5' } }
  };
  TEMPLATES.golestan = { thumb: 'assets/tpl/thumb-golestan.webp', seal: '',
    v: { bg: '#e9e1cf', paper: '#f7f1e3', paper2: '#f1e8d4', ink: '#1d2433', muted: '#5d6577', accent: '#1f4d8a', accent2: '#2a9a9e', curtain: '#1f3a6b', curtain2: '#12264a', foilA: '#c9962f', foilB: '#f1d998' } };
  const TEMPLATE_ORDER = ['golestan', 'solene', 'vespera', 'atelier', 'riad', 'verbena', 'cedar', 'classic'];

  // Sample text shown in the guest's language until the couple writes their own
  const SAMPLE = {
    'Ayesha': { fa: 'عایشه',  fr: 'Ayesha', ar: 'عائشة', ur: 'عائشہ' },
    'Omar': { fa: 'عمر',  fr: 'Omar', ar: 'عمر', ur: 'عمر' },
    'With the blessings of God & our families': { fa: 'با برکت خداوند و دعای خیر خانواده‌هایمان',  fr: 'Avec la bénédiction de Dieu et de nos familles', ar: 'بمباركة الله وعائلتينا', ur: 'اللہ اور ہمارے خاندانوں کی دعاؤں کے ساتھ' },
    'Daughter of Mr. & Mrs. Farid Karimi': { fa: 'دختر آقا و خانم فرید کریمی',  fr: 'Fille de M. et Mme Farid Karimi', ar: 'كريمة السيد والسيدة فريد كريمي', ur: 'دختر جناب و بیگم فرید کریمی' },
    'Son of Mr. & Mrs. Nasir Rahimi': { fa: 'پسر آقا و خانم ناصر رحیمی',  fr: 'Fils de M. et Mme Nasir Rahimi', ar: 'نجل السيد والسيدة ناصر رحيمي', ur: 'فرزند جناب و بیگم ناصر رحیمی' },
    'Request the honour of your presence as we begin our forever — an evening of love, laughter and feasting beneath the garden lights.': { fa: 'شما را به آغاز همیشه‌مان فرا می‌خوانند — شبی از عشق، خنده و ضیافت زیر چراغ‌های باغ.',
      fr: "Ont l'honneur de vous convier au début de leur éternité — une soirée d'amour, de rires et de festin sous les lumières du jardin.",
      ar: 'يتشرفان بدعوتكم لمشاركتهما بداية العمر — أمسية من الحب والفرح والولائم تحت أضواء الحديقة.',
      ur: 'آپ کو اپنی نئی زندگی کے آغاز پر مدعو کرتے ہیں — باغ کی روشنیوں تلے محبت، خوشی اور ضیافت کی ایک شام۔' },
    "We're getting married!": { fa: 'ما ازدواج می‌کنیم!',  fr: 'Nous nous marions !', ar: 'سنتزوج!', ur: 'ہماری شادی ہو رہی ہے!' },
    'Bagh-e Babur': { fa: 'باغ بابر',  fr: 'Bagh-e Babur', ar: 'حدائق بابر', ur: 'باغِ بابر' },
    "Babur's Garden, Kabul, Afghanistan": { fa: 'باغ بابر، کابل، افغانستان',  fr: 'Jardins de Babur, Kaboul, Afghanistan', ar: 'حدائق بابر، كابول، أفغانستان', ur: 'باغِ بابر، کابل، افغانستان' },
    'Mehendi Night': { fa: 'شب حنابندان',  fr: 'Soirée du henné', ar: 'ليلة الحناء', ur: 'مہندی کی رات' },
    'Karimi family courtyard': { fa: 'حیاط خانوادهٔ کریمی',  fr: 'Cour de la famille Karimi', ar: 'فناء عائلة كريمي', ur: 'کریمی خاندان کا صحن' },
    'Henna, music, dholki & sweets.': { fa: 'حنا، موسیقی، دایره و شیرینی.',  fr: 'Henné, musique, dholki et douceurs.', ar: 'حناء وموسيقى ودهولكي وحلويات.', ur: 'مہندی، موسیقی، ڈھولکی اور مٹھائیاں۔' },
    'Greens & florals': { fa: 'سبز و گل‌دار',  fr: 'Verts et motifs floraux', ar: 'الأخضر والزهور', ur: 'سبز اور پھول دار' },
    'Guest Arrival & Welcome Drinks': { fa: 'ورود مهمانان و نوشیدنی خوشامد',  fr: 'Accueil des invités et rafraîchissements', ar: 'وصول الضيوف ومشروبات الترحيب', ur: 'مہمانوں کی آمد اور استقبالیہ مشروبات' },
    'Garden gates': { fa: 'دروازه‌های باغ',  fr: 'Portes du jardin', ar: 'بوابات الحديقة', ur: 'باغ کے دروازے' },
    'Fresh juices, rose sherbet and live strings as you arrive.': { fa: 'آب‌میوهٔ تازه، شربت گلاب و موسیقی زنده هنگام ورود.',  fr: 'Jus frais, sorbet à la rose et quatuor à cordes à votre arrivée.', ar: 'عصائر طازجة وشراب الورد وموسيقى حية عند وصولكم.', ur: 'آمد پر تازہ جوس، گلاب کا شربت اور براہِ راست موسیقی۔' },
    'Nikah Ceremony': { fa: 'مراسم نکاح',  fr: 'Cérémonie du Nikah', ar: 'عقد القران', ur: 'نکاح' },
    'The Rose Pavilion': { fa: 'کوشک گل سرخ',  fr: 'Le Pavillon des Roses', ar: 'جناح الورد', ur: 'گلاب پویلین' },
    'Please be seated by 17:50.': { fa: 'لطفاً تا ساعت ۱۷:۵۰ در جای خود بنشینید.',  fr: 'Merci de vous installer avant 17h50.', ar: 'يرجى الجلوس قبل الساعة 17:50.', ur: 'براہ کرم 17:50 تک تشریف رکھیں۔' },
    'Group Photos': { fa: 'عکس‌های گروهی',  fr: 'Photos de groupe', ar: 'الصور الجماعية', ur: 'گروپ فوٹو' },
    'Upper terrace': { fa: 'تراس بالا',  fr: 'Terrasse haute', ar: 'الشرفة العلوية', ur: 'بالائی ٹیرس' },
    'Family first, then friends — golden hour!': { fa: 'اول خانواده، بعد دوستان — در ساعت طلایی!',  fr: "La famille d'abord, puis les amis — à l'heure dorée !", ar: 'العائلة أولاً ثم الأصدقاء — في الساعة الذهبية!', ur: 'پہلے خاندان، پھر دوست — سنہری گھڑی میں!' },
    'Cocktail Hour & Dinner': { fa: 'پذیرایی و شام',  fr: 'Cocktail et dîner', ar: 'الاستقبال والعشاء', ur: 'استقبالیہ اور عشائیہ' },
    'Terrace Lawn': { fa: 'چمن تراس',  fr: 'Pelouse de la terrasse', ar: 'حديقة الشرفة', ur: 'ٹیرس لان' },
    'Mocktails, a long-table feast and a few heartfelt speeches.': { fa: 'نوشیدنی‌های خنک، ضیافت بر میز بلند و چند سخن از دل.',  fr: 'Cocktails sans alcool, un festin à la grande table et quelques discours émouvants.', ar: 'مشروبات منعشة ومأدبة على طاولة طويلة وكلمات من القلب.', ur: 'مشروبات، لمبی میز پر ضیافت اور چند دلی تقاریر۔' },
    'Party & Dancing': { fa: 'جشن و پایکوبی',  fr: 'Fête et danse', ar: 'الحفل والرقص', ur: 'جشن اور رقص' },
    'Under the lights': { fa: 'زیر چراغ‌ها',  fr: 'Sous les lumières', ar: 'تحت الأضواء', ur: 'روشنیوں تلے' },
    'Music, dancing and sweets until late.': { fa: 'موسیقی، رقص و شیرینی تا پاسی از شب.',  fr: "Musique, danse et douceurs jusqu'au bout de la nuit.", ar: 'موسيقى ورقص وحلويات حتى ساعة متأخرة.', ur: 'دیر رات تک موسیقی، رقص اور مٹھائیاں۔' },
    'Formal · Black tie optional': { fa: 'رسمی و شیک',  fr: 'Tenue de soirée', ar: 'لباس رسمي', ur: 'رسمی لباس' },
    'Dress to celebrate! Think elegant evening wear in soft, garden-inspired tones.': { fa: 'برای جشن آراسته شوید! لباس شب شیک با رنگ‌های ملایمِ الهام‌گرفته از باغ.',  fr: 'Habillez-vous pour célébrer ! Une tenue de soirée élégante dans des tons doux inspirés du jardin.', ar: 'تأنقوا للاحتفال! ملابس سهرة أنيقة بألوان هادئة مستوحاة من الحدائق.', ur: 'جشن کے لیے تیار ہوں! باغ سے متاثر نرم رنگوں میں شاندار شام کا لباس۔' },
    'Floor-length gowns, elegant cocktail dresses or traditional formal wear. Choose comfortable heels — dinner is on the lawn.': { fa: 'پیراهن بلند، لباس مجلسی شیک یا لباس سنتی رسمی. کفش راحت بپوشید — شام روی چمن است.',  fr: 'Robes longues, robes de cocktail élégantes ou tenue traditionnelle. Préférez des talons confortables — le dîner a lieu sur la pelouse.', ar: 'فساتين طويلة أو فساتين سهرة أنيقة أو أزياء تقليدية رسمية. يُفضل كعب مريح — العشاء على العشب.', ur: 'لمبے گاؤن، خوبصورت کاک ٹیل لباس یا روایتی رسمی لباس۔ آرام دہ ہیل پہنیں — عشائیہ لان پر ہے۔' },
    'A dark suit or tuxedo with a tie, or a sherwani or other traditional formal attire.': { fa: 'کت‌وشلوار تیره یا تاکسیدو با کراوات، یا لباس رسمی سنتی.',  fr: 'Costume sombre ou smoking avec cravate, ou sherwani et autre tenue traditionnelle.', ar: 'بدلة داكنة أو بدلة سهرة مع ربطة عنق، أو شيرواني أو زي تقليدي رسمي.', ur: 'گہرے رنگ کا سوٹ یا ٹکسیڈو ٹائی کے ساتھ، یا شیروانی یا دیگر روایتی رسمی لباس۔' },
    'Kindly avoid white and ivory.': { fa: 'لطفاً از رنگ سفید و شیری پرهیز کنید.',  fr: "Merci d'éviter le blanc et l'ivoire.", ar: 'يرجى تجنب اللونين الأبيض والعاجي.', ur: 'براہ کرم سفید اور ہاتھی دانت رنگ سے گریز کریں۔' },
    'Sage': { fa: 'سبز مریمی',  fr: 'Sauge', ar: 'أخضر مريمي', ur: 'سیج' }, 'Champagne': { fa: 'شامپاینی',  fr: 'Champagne', ar: 'شمبانيا', ur: 'شیمپین' },
    'Blush': { fa: 'صورتی ملایم',  fr: 'Rose poudré', ar: 'وردي', ur: 'گلابی' }, 'Dusty blue': { fa: 'آبی غباری',  fr: 'Bleu poudré', ar: 'أزرق باهت', ur: 'ہلکا نیلا' },
    'Forest': { fa: 'سبز جنگلی',  fr: 'Vert forêt', ar: 'أخضر غامق', ur: 'گہرا سبز' }
  };
  const tx = (s) => (s && cfg.lang !== 'en' && SAMPLE[s] && SAMPLE[s][cfg.lang]) || s;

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
  const LANGS = ['en', 'fr', 'ar', 'fa', 'ur'];
  const RTL_LANGS = ['ar', 'fa', 'ur'];
  const LOCALES = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-u-nu-latn', fa: 'fa-AF', ur: 'ur-PK-u-nu-latn' };
  const LANG_CHIP = { en: 'EN', fr: 'FR', ar: 'AR', fa: 'FA', ur: 'UR' };
  const LANG_NAME = { en: 'English', fr: 'Français', ar: 'العربية', fa: 'فارسی', ur: 'اردو' };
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
      rsvpHead: "RSVP — {couple}'s wedding", withLove: 'With love,', madeWith: 'Made with VowCraft', weddingOf: "{couple}'s wedding",
      sealHint: 'Tap or drag the seal to open', envTo: 'To our dearest guest',
      dressKicker: 'Attire', dressTitle: 'Dress code', ladies: 'Ladies', gentlemen: 'Gentlemen', palette: 'Colour palette',
      getDirections: 'Get directions', appleMaps: 'Apple Maps', googleMaps: 'Google Maps', addCal: 'Add to calendar',
      needGuests: 'Please choose between 1 and {max} guests', needAttend: 'Please let us know if you can come',
      designs: 'Designs', chooseDesign: 'Choose a design', joyfully: 'Joyfully invite you to their wedding', fromTime: 'from {t}', weddingDay: 'Wedding day', celebrationBegins: 'The celebration begins', countdownWord: 'Countdown', cdKicker2: 'To the most special day of our lives', venueKicker2: "Where we'll celebrate our love", programTitle2: 'Order of the day', rsvpTitle2: 'Kindly confirm your presence', tplAtelier: 'Atelier', tplAtelierD: 'Cream cotton paper, ivory seal, watercolour greenery & olive', tplRiad: 'Riad', tplRiadD: 'Blush embossed envelope, gold seal, curtains & palace', tplClassic: 'Classic', tplClassicD: 'Linen envelope, arched photo & four colour themes', tapToTurn: 'Tap to turn the card', showMap: 'Show the map', hideMap: 'Hide the map', back: 'Back', next: 'Next', turnTitle: 'Turn the card', tplGolestan: 'Golestan', tplGolestanD: 'Persian garden — tiled doors, Hafez in Nastaliq, Isfahan pool & pomegranates'
    },
    fr: {
      together: 'Avec leurs familles', scroll: 'Défiler', invited: 'Vous êtes invités', tapOpen: 'Touchez pour ouvrir',
      saveTheDate: 'Réservez la date', scratchTitle: 'Grattez pour découvrir', scratchHint: 'Grattez ici', reveal: 'Révéler la date',
      revealed: 'La date est révélée', addToCal: 'Ajouter au calendrier (.ics)', gcal: 'Google Agenda', yourTime: 'Dans votre fuseau horaire : {t}',
      countdownKicker: 'Compte à rebours', countdownTitle: 'Avant le début de notre éternité',
      days: 'Jours', hours: 'Heures', minutes: 'Minutes', seconds: 'Secondes', married: 'La fête a commencé',
      programKicker: 'Les festivités', programTitle: 'Programme', programEmpty: 'Détails à venir.', preWedding: 'Avant le mariage', dress: 'Tenue',
      venueKicker: 'Où', venueTitle: 'Le lieu', openMaps: 'Ouvrir dans Plans',
      rsvpKicker: 'Merci de répondre', rsvpTitle: 'RSVP', rsvpBy: 'Merci de répondre avant le {date}',
      yourName: 'Votre nom', attending: 'Serez-vous des nôtres ?', accept: 'Accepte avec joie', decline: 'Décline avec regret',
      guests: "Nombre d'invités", meal: 'Préférence de repas', mealStd: 'Standard', mealVeg: 'Végétarien', mealKids: 'Menu enfant', mealNone: 'Aucune préférence',
      note: 'Un mot pour les mariés', save: 'Enregistrer ma réponse', reply: 'Réponse',
      sendWA: 'Envoyer par WhatsApp', sendSMS: 'Envoyer par SMS', sendEmail: 'Envoyer par e-mail',
      savedMsg: "Merci, {name} ! Votre réponse est enregistrée sur cet appareil — touchez ci-dessous pour l'envoyer aux mariés.",
      responses: 'Réponses enregistrées sur cet appareil', localNote: 'Stockées uniquement dans ce navigateur. Exportez-les en fichier tableur.',
      exportCsv: 'Exporter en CSV', clear: 'Effacer', none: "Aucune réponse pour l'instant.", needName: 'Veuillez indiquer votre nom',
      rsvpHead: 'RSVP — mariage de {couple}', withLove: 'Avec amour,', madeWith: 'Créé avec VowCraft', weddingOf: 'Mariage de {couple}',
      sealHint: 'Touchez ou faites glisser le sceau pour ouvrir', envTo: 'À notre cher invité',
      dressKicker: 'Tenue', dressTitle: 'Code vestimentaire', ladies: 'Mesdames', gentlemen: 'Messieurs', palette: 'Palette de couleurs',
      getDirections: 'Itinéraire', appleMaps: 'Plans (Apple)', googleMaps: 'Google Maps', addCal: 'Ajouter au calendrier',
      needGuests: 'Choisissez entre 1 et {max} invités', needAttend: 'Merci de nous dire si vous serez présent',
      designs: 'Modèles', chooseDesign: 'Choisissez un modèle', joyfully: 'Ont la joie de vous inviter à leur mariage', fromTime: 'à partir de {t}', weddingDay: 'Le jour J', celebrationBegins: 'La célébration commence', countdownWord: 'Compte à rebours', cdKicker2: 'Jusqu’au plus beau jour de notre vie', venueKicker2: 'Là où nous célébrerons notre amour', programTitle2: 'Chronologie de l’événement', rsvpTitle2: 'Confirmez votre présence', tplAtelier: 'Atelier', tplAtelierD: 'Papier coton crème, sceau ivoire, verdure à l’aquarelle', tplRiad: 'Riad', tplRiadD: 'Enveloppe gaufrée rose, sceau doré, rideaux et palais', tplClassic: 'Classique', tplClassicD: 'Enveloppe en lin, photo en arche et quatre thèmes', tapToTurn: 'Touchez pour retourner la carte', showMap: 'Voir la carte', hideMap: 'Masquer la carte', back: 'Retour', next: 'Suivant', turnTitle: 'Retournez la carte', tplGolestan: 'Golestan', tplGolestanD: 'Jardin persan — portes en faïence, Hafez en nastaliq, grenades'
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
      rsvpHead: 'تأكيد حضور — زفاف {couple}', withLove: 'مع الحب،', madeWith: 'صُنع باستخدام VowCraft', weddingOf: 'زفاف {couple}',
      sealHint: 'اضغط على الختم أو اسحبه للفتح', envTo: 'إلى ضيفنا العزيز',
      dressKicker: 'الأزياء', dressTitle: 'قواعد اللباس', ladies: 'السيدات', gentlemen: 'السادة', palette: 'لوحة الألوان',
      getDirections: 'الاتجاهات', appleMaps: 'خرائط Apple', googleMaps: 'خرائط Google', addCal: 'أضف إلى التقويم',
      needGuests: 'يرجى اختيار عدد بين 1 و{max}', needAttend: 'يرجى إخبارنا إن كنت ستحضر',
      designs: 'التصاميم', chooseDesign: 'اختر تصميماً', joyfully: 'يتشرفان بدعوتكم لحضور حفل زفافهما', fromTime: 'ابتداءً من {t}', weddingDay: 'يوم الزفاف', celebrationBegins: 'يبدأ الاحتفال', countdownWord: 'العد التنازلي', cdKicker2: 'حتى أجمل يوم في حياتنا', venueKicker2: 'حيث نحتفل بحبنا', programTitle2: 'برنامج الحفل', rsvpTitle2: 'نرجو تأكيد حضوركم', tplAtelier: 'أتيليه', tplAtelierD: 'ورق قطني كريمي وختم عاجي وخضرة مائية', tplRiad: 'رياض', tplRiadD: 'ظرف وردي منقوش وختم ذهبي وستائر وقصر', tplClassic: 'كلاسيكي', tplClassicD: 'ظرف كتان وصورة مقوسة وأربعة ألوان', tapToTurn: 'اضغط لقلب البطاقة', showMap: 'عرض الخريطة', hideMap: 'إخفاء الخريطة', back: 'رجوع', next: 'التالي', turnTitle: 'اقلب البطاقة', tplGolestan: 'گلستان', tplGolestanD: 'حديقة فارسية — أبواب من القاشاني وشعر حافظ بخط النستعليق ورمّان'
    },
    fa: {
      together: 'به همراه خانواده‌هایشان', scroll: 'پایین بروید', invited: 'شما دعوت شده‌اید', tapOpen: 'برای باز کردن لمس کنید',
      saveTheDate: 'این تاریخ را به خاطر بسپارید', scratchTitle: 'بخراشید تا آشکار شود', scratchHint: 'اینجا را بخراشید', reveal: 'نمایش تاریخ',
      revealed: 'تاریخ آشکار شد', addToCal: 'افزودن به تقویم (.ics)', gcal: 'تقویم گوگل', yourTime: 'به وقت محلی شما: {t}',
      countdownKicker: 'شمارش معکوس', countdownTitle: 'تا آغاز همیشهٔ ما',
      days: 'روز', hours: 'ساعت', minutes: 'دقیقه', seconds: 'ثانیه', married: 'جشن آغاز شده است',
      programKicker: 'جشن‌ها', programTitle: 'برنامه', programEmpty: 'جزئیات به‌زودی.', preWedding: 'پیش از عروسی', dress: 'پوشش',
      venueKicker: 'کجا', venueTitle: 'محل برگزاری', openMaps: 'باز کردن در نقشه',
      rsvpKicker: 'لطفاً پاسخ دهید', rsvpTitle: 'تأیید حضور', rsvpBy: 'لطفاً تا {date} پاسخ دهید',
      yourName: 'نام شما', attending: 'آیا تشریف می‌آورید؟', accept: 'با کمال میل می‌آیم', decline: 'متأسفانه نمی‌توانم بیایم',
      guests: 'تعداد مهمانان', meal: 'ترجیح غذایی', mealStd: 'معمولی', mealVeg: 'گیاهی', mealKids: 'غذای کودک', mealNone: 'فرقی نمی‌کند',
      note: 'پیامی برای عروس و داماد', save: 'ثبت پاسخ من', reply: 'پاسخ',
      sendWA: 'ارسال با واتس‌اپ', sendSMS: 'ارسال با پیامک', sendEmail: 'ارسال با ایمیل',
      savedMsg: 'سپاس، {name}! پاسخ شما روی این دستگاه ذخیره شد — برای فرستادن آن به عروس و داماد، دکمهٔ زیر را بزنید.',
      responses: 'پاسخ‌های ذخیره‌شده روی این دستگاه', localNote: 'فقط در همین مرورگر نگه‌داری می‌شود. می‌توانید آن‌ها را به‌صورت فایل جدول بگیرید.',
      exportCsv: 'دریافت CSV', clear: 'پاک کردن', none: 'هنوز پاسخی نیامده.', needName: 'لطفاً نام خود را بنویسید',
      rsvpHead: 'تأیید حضور — عروسی {couple}', withLove: 'با مهر،', madeWith: 'ساخته‌شده با VowCraft', weddingOf: 'عروسی {couple}',
      sealHint: 'مُهر را لمس کنید یا بکشید تا باز شود', envTo: 'به مهمان عزیزمان',
      dressKicker: 'پوشش', dressTitle: 'شیوهٔ پوشش', ladies: 'بانوان', gentlemen: 'آقایان', palette: 'رنگ‌های پیشنهادی',
      getDirections: 'مسیریابی', appleMaps: 'نقشهٔ اپل', googleMaps: 'نقشهٔ گوگل', addCal: 'افزودن به تقویم',
      needGuests: 'لطفاً عددی بین ۱ تا {max} انتخاب کنید', needAttend: 'لطفاً بگویید که تشریف می‌آورید یا نه',
      designs: 'طرح‌ها', chooseDesign: 'یک طرح انتخاب کنید', joyfully: 'با شادی شما را به جشن عروسی خود دعوت می‌کنند', fromTime: 'از ساعت {t}', weddingDay: 'روز عروسی', celebrationBegins: 'جشن آغاز می‌شود', countdownWord: 'شمارش معکوس', cdKicker2: 'تا زیباترین روز زندگی‌مان', venueKicker2: 'جایی که عشق‌مان را جشن می‌گیریم', programTitle2: 'برنامهٔ روز', rsvpTitle2: 'لطفاً حضورتان را تأیید کنید', tplAtelier: 'آتلیه', tplAtelierD: 'کاغذ کرم، مُهر عاجی، سبزهٔ آبرنگی و زیتون', tplRiad: 'ریاض', tplRiadD: 'پاکت صورتی برجسته، مُهر طلایی، پرده و کاخ', tplClassic: 'کلاسیک', tplClassicD: 'پاکت کتانی، عکس طاق‌دار و چهار رنگ', tapToTurn: 'برای برگرداندن کارت لمس کنید', showMap: 'نمایش نقشه', hideMap: 'پنهان کردن نقشه', back: 'قبلی', next: 'بعدی', turnTitle: 'کارت را برگردانید', tplGolestan: 'گلستان', tplGolestanD: 'باغ ایرانی — درهای کاشی، شعر حافظ به خط نستعلیق، حوض اصفهان و انار'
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
      rsvpHead: 'شرکت کی تصدیق — {couple} کی شادی', withLove: 'محبت کے ساتھ،', madeWith: 'VowCraft سے تیار کردہ', weddingOf: '{couple} کی شادی',
      sealHint: 'کھولنے کے لیے مہر کو دبائیں یا کھینچیں', envTo: 'ہمارے عزیز مہمان کے نام',
      dressKicker: 'لباس', dressTitle: 'لباس کا انداز', ladies: 'خواتین', gentlemen: 'حضرات', palette: 'پسندیدہ رنگ',
      getDirections: 'راستہ دیکھیں', appleMaps: 'ایپل میپس', googleMaps: 'گوگل میپس', addCal: 'کیلنڈر میں شامل کریں',
      needGuests: 'براہ کرم 1 سے {max} تک تعداد منتخب کریں', needAttend: 'براہ کرم بتائیں کہ کیا آپ شرکت کریں گے',
      designs: 'ڈیزائن', chooseDesign: 'ڈیزائن منتخب کریں', joyfully: 'آپ کو اپنی شادی میں خوشی سے مدعو کرتے ہیں', fromTime: '{t} سے', weddingDay: 'شادی کا دن', celebrationBegins: 'جشن کا آغاز', countdownWord: 'الٹی گنتی', cdKicker2: 'ہماری زندگی کے سب سے خاص دن تک', venueKicker2: 'جہاں ہم اپنی محبت کا جشن منائیں گے', programTitle2: 'تقریب کا پروگرام', rsvpTitle2: 'براہ کرم اپنی شرکت کی تصدیق کریں', tplAtelier: 'آتیلیے', tplAtelierD: 'کریمی کاغذ، ہاتھی دانت مہر، آبی رنگ کی ہریالی', tplRiad: 'ریاض', tplRiadD: 'گلابی ابھرا ہوا لفافہ، سنہری مہر، پردے اور محل', tplClassic: 'کلاسک', tplClassicD: 'لینن لفافہ، محراب والی تصویر اور چار تھیم', tapToTurn: 'کارڈ پلٹنے کے لیے دبائیں', showMap: 'نقشہ دکھائیں', hideMap: 'نقشہ چھپائیں', back: 'واپس', next: 'آگے', turnTitle: 'کارڈ پلٹیں', tplGolestan: 'گلستان', tplGolestanD: 'فارسی باغ — کاشی کے دروازے، حافظ کا شعر نستعلیق میں، انار'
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

  // Bundled photos (free Unsplash License — credits in README.md)
  const PHOTOS = {
    evening: { src: 'assets/photos/evening.webp', name: 'Evening lights' },
    arch: { src: 'assets/photos/arch.webp', name: 'Floral arch' },
    gazebo: { src: 'assets/photos/gazebo.webp', name: 'Garden gazebo' },
    chandelier: { src: 'assets/photos/chandelier.webp', name: 'Chandelier hall' },
    garden: { src: 'assets/photos/garden.webp', name: 'Garden aisle' },
    hall: { src: 'assets/photos/hall.webp', name: 'Banquet hall' }
  };
  const PHOTO_URL_RE = /^https:\/\/[^\s"'<>\\]{4,490}$/i;
  const validPhoto = (v, allowNone) => (allowNone && v === 'none') || Object.prototype.hasOwnProperty.call(PHOTOS, v) || PHOTO_URL_RE.test(v || '');
  const photoSrc = (v) => (PHOTOS[v] ? PHOTOS[v].src : (PHOTO_URL_RE.test(v || '') ? v : ''));

  const ENV_COLORS = {
    cream: { a: '#f4ead6', b: '#e6d6b8', c: '#cdb68f', ink: '#5a4630' },
    blush: { a: '#f5e3dc', b: '#e8c9be', c: '#d0a596', ink: '#6b4339' },
    ivory: { a: '#f8f4ea', b: '#ebe3d1', c: '#d2c6ad', ink: '#5b513f' },
    sage: { a: '#e3e8d8', b: '#cdd6bd', c: '#aab696', ink: '#3f4c37' },
    navy: { a: '#22304f', b: '#18233d', c: '#0e1628', ink: '#efe3c4' }
  };
  const SEAL_COLORS = {
    gold: ['#f6dc93', '#c9a046', '#7a581a'],
    ivory: ['#fffbf2', '#e6d9bd', '#a8946c'],
    burgundy: ['#c4505f', '#8b2232', '#46091a'],
    sage: ['#bccaa8', '#7b916d', '#3f5236'],
    navy: ['#6779a8', '#283a66', '#0d1633']
  };

  function defaults() {
    return {
      v: 3, template: 'atelier',
      theme: 'botanical', accent: '', accent2: '',
      lang: 'en', langs: ['en', 'fr', 'ar', 'fa'], rtl: false, music: true,
      intro: 'envelope', envColor: 'cream', sealColor: 'gold',
      showArt: true, heroStyle: 'photo', heroFrame: 'garland', heroPhoto: 'evening', venuePhoto: 'garden',
      showDress: true,
      dressStyle: 'Formal · Black tie optional',
      dressIntro: 'Dress to celebrate! Think elegant evening wear in soft, garden-inspired tones.',
      dressLadies: 'Floor-length gowns, elegant cocktail dresses or traditional formal wear. Choose comfortable heels — dinner is on the lawn.',
      dressGents: 'A dark suit or tuxedo with a tie, or a sherwani or other traditional formal attire.',
      dressNote: 'Kindly avoid white and ivory.',
      palette: [
        { c: '#7d9270', n: 'Sage' }, { c: '#c9a96e', n: 'Champagne' }, { c: '#e3bfb3', n: 'Blush' },
        { c: '#9aa9bd', n: 'Dusty blue' }, { c: '#2f4a3a', n: 'Forest' }
      ],
      maxGuests: 6,
      blessing: 'With the blessings of God & our families',
      nameA: 'Ayesha', nameB: 'Omar', monogram: '',
      parentsA: 'Daughter of Mr. & Mrs. Farid Karimi',
      parentsB: 'Son of Mr. & Mrs. Nasir Rahimi',
      welcome: 'Request the honour of your presence as we begin our forever — an evening of love, laughter and feasting beneath the garden lights.',
      scratchText: "We're getting married!",
      date: '2027-04-17', time: '17:00', tz: browserTz(), duration: 6,
      events: [
        { title: 'Mehendi Night', kind: 'pre', date: '2027-04-15', time: '19:00', location: 'Karimi family courtyard', notes: 'Henna, music, dholki & sweets.', dress: 'Greens & florals' },
        { title: 'Guest Arrival & Welcome Drinks', kind: 'main', date: '2027-04-17', time: '17:00', location: 'Garden gates', notes: 'Fresh juices, rose sherbet and live strings as you arrive.', dress: '' },
        { title: 'Nikah Ceremony', kind: 'main', date: '2027-04-17', time: '18:00', location: 'The Rose Pavilion', notes: 'Please be seated by 17:50.', dress: '' },
        { title: 'Group Photos', kind: 'main', date: '2027-04-17', time: '18:45', location: 'Upper terrace', notes: 'Family first, then friends — golden hour!', dress: '' },
        { title: 'Cocktail Hour & Dinner', kind: 'main', date: '2027-04-17', time: '19:30', location: 'Terrace Lawn', notes: 'Mocktails, a long-table feast and a few heartfelt speeches.', dress: '' },
        { title: 'Party & Dancing', kind: 'main', date: '2027-04-17', time: '21:30', location: 'Under the lights', notes: 'Music, dancing and sweets until late.', dress: '' }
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
    c.template = Object.prototype.hasOwnProperty.call(TEMPLATES, raw.template) ? raw.template : (raw.fromLink && !(raw.v >= 3) ? 'classic' : d.template);
    c.accent = HEX_RE.test(raw.accent) ? raw.accent : '';
    c.accent2 = HEX_RE.test(raw.accent2) ? raw.accent2 : '';
    c.lang = LANGS.includes(raw.lang) ? raw.lang : 'en';
    c.rtl = typeof raw.rtl === 'boolean' ? raw.rtl : RTL_LANGS.includes(c.lang);
    if (Array.isArray(raw.langs)) c.langs = LANGS.filter((l) => raw.langs.includes(l));
    // invitations saved before Persian existed kept the old EN/FR/AR list — add Persian to them
    if (Array.isArray(raw.langs) && !raw.faAdded && raw.langs.length === 3 && ['en', 'fr', 'ar'].every((l) => raw.langs.includes(l))) c.langs = LANGS.filter((l) => l !== 'ur' && (l === 'fa' || c.langs.includes(l)));
    c.faAdded = true;
    if (!c.langs.includes(c.lang)) c.langs = LANGS.filter((l) => l === c.lang || c.langs.includes(l));
    for (const k of ['music', 'showArt', 'meal', 'showDress']) if (typeof raw[k] === 'boolean') c[k] = raw[k];
    // Older links (v1) used the curtain by default — upgrade them to the envelope.
    c.intro = raw.intro === 'crest' ? 'crest' : (raw.intro === 'curtain' && raw.v >= 2 ? 'curtain' : 'envelope');
    if (Object.prototype.hasOwnProperty.call(ENV_COLORS, raw.envColor)) c.envColor = raw.envColor;
    if (Object.prototype.hasOwnProperty.call(SEAL_COLORS, raw.sealColor)) c.sealColor = raw.sealColor;
    if (['photo', 'illustration', 'none'].includes(raw.heroStyle)) c.heroStyle = raw.heroStyle;
    else if (raw.showArt === false) c.heroStyle = 'none';
    if (['garland', 'chandelier', 'none'].includes(raw.heroFrame)) c.heroFrame = raw.heroFrame;
    if (validPhoto(raw.heroPhoto)) c.heroPhoto = raw.heroPhoto;
    if (validPhoto(raw.venuePhoto, true)) c.venuePhoto = raw.venuePhoto;
    for (const [k, max] of Object.entries({ dressStyle: 60, dressIntro: 240, dressLadies: 240, dressGents: 240, dressNote: 140 })) if (k in raw) c[k] = str(raw[k], max);
    if (Array.isArray(raw.palette)) {
      c.palette = raw.palette.slice(0, 6).filter((p) => p && HEX_RE.test(p.c)).map((p) => ({ c: p.c.toLowerCase(), n: str(p.n, 24) }));
    }
    if ('maxGuests' in raw) c.maxGuests = clamp(Math.round(Number(raw.maxGuests)) || 6, 1, 20);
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
      if (o.hour) { if (cfg.lang === 'en') o.hour12 = true; else o.hourCycle = 'h23'; }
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

  function coupleNames() { return [tx(cfg.nameA), tx(cfg.nameB)].filter(Boolean).join(RTL_LANGS.includes(cfg.lang) ? ' و ' : ' & ') || 'Our'; }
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
    const classic = cfg.template === 'classic';
    const th = THEMES[cfg.theme];
    const v = { ...(classic ? th.v : TEMPLATES[cfg.template].v) };
    if (classic && cfg.accent) v.accent = cfg.accent;
    if (classic && cfg.accent2) v.accent2 = cfg.accent2;
    document.body.dataset.template = cfg.template;
    $$('.tpl-only').forEach((n) => { n.hidden = !n.dataset.tpl.split(' ').includes(cfg.template); });
    const root = document.documentElement.style;
    const map = { bg: '--bg', paper: '--paper', paper2: '--paper2', ink: '--ink', muted: '--muted', accent: '--accent', accent2: '--accent2', curtain: '--curtain', curtain2: '--curtain2', foilA: '--foil-a', foilB: '--foil-b' };
    for (const [k, prop] of Object.entries(map)) root.setProperty(prop, v[k]);
    root.setProperty('--accent-ink', readable(v.accent, v.paper));
    document.body.dataset.theme = cfg.theme;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = v.bg;
    // Paper grain + ornament as tiny SVG data URIs
    const g = classic && th.dark ? 1 : 0;
    const grain = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${g} 0 0 0 0 ${g} 0 0 0 0 ${g} 0 0 0 ${g ? '.05' : '.07'} 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
    root.setProperty('--grain', `url("data:image/svg+xml,${encodeURIComponent(grain)}")`);
    const env = ENV_COLORS[cfg.envColor] || ENV_COLORS.cream;
    root.setProperty('--env-a', env.a); root.setProperty('--env-b', env.b);
    root.setProperty('--env-c', env.c); root.setProperty('--env-ink', env.ink);
    root.setProperty('--liner', classic ? linerImage(v.accent, v.curtain2) : (cfg.template === 'riad' ? 'linear-gradient(180deg,#f7e8dc,#ecd2c0)' : 'linear-gradient(180deg,#fdfbf6,#f1ebde)'));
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

  function flower(x, y, r, i, cls = 'petal') {
    let p = '';
    for (let k = 0; k < 5; k++) {
      const a = k * 72 + (i * 23) % 72;
      p += `<ellipse class="${cls}" cx="0" cy="${(-r * 0.62).toFixed(1)}" rx="${(r * 0.42).toFixed(1)}" ry="${(r * 0.62).toFixed(1)}" transform="rotate(${a})"/>`;
    }
    return `<g transform="translate(${f1(x)} ${f1(y)})"><g class="pop" style="--i:${i}">${p}<circle class="fillA" r="${(r * 0.26).toFixed(1)}"/></g></g>`;
  }
  // Greenery & flowers spilling over the top of the arch photo
  function garlandSvg(kind) {
    let b = '';
    if (kind === 'garland') {
      b += branch([150, 18], [70, -6], [18, 120], 13, 0);
      b += branch([150, 18], [232, -6], [282, 120], 13, 0);
      b += branch([40, 70], [8, 160], [26, 250], 8, 6);
      b += branch([260, 70], [292, 160], [274, 250], 8, 6);
      b += branch([10, 352], [70, 330], [118, 362], 7, 10);
      b += branch([290, 352], [230, 330], [182, 362], 7, 10);
      b += flower(150, 16, 13, 14) + flower(124, 24, 8, 16, 'petal2') + flower(176, 24, 8, 16, 'petal2');
      b += flower(40, 66, 10, 18) + flower(260, 66, 10, 18) + flower(24, 92, 6, 20, 'petal2') + flower(276, 92, 6, 20, 'petal2');
      b += flower(150, 360, 9, 22) + flower(30, 350, 7, 21, 'petal2') + flower(270, 350, 7, 21, 'petal2');
    } else if (kind === 'chandelier') {
      b += `<path class="line draw" pathLength="1" d="M150 -40V22"/>`;
      b += `<path class="stem draw chain" pathLength="1" d="M150 22c-46 0-74 10-88 26M150 22c46 0 74 10 88 26M150 26c-26 2-40 12-46 24M150 26c26 2 40 12 46 24"/>`;
      b += `<path class="fillA pop" style="--i:1" d="M140 18h20l-4 10h-12z"/>`;
      [[62, 48], [104, 50], [196, 50], [238, 48], [150, 34]].forEach(([x, y], i) => {
        b += `<g class="pop" style="--i:${2 + i}"><rect class="fill2" x="${x - 2.5}" y="${y - 14}" width="5" height="12" rx="1"/><path class="flame" d="M${x} ${y - 24}c3 4 3 7 0 9c-3-2-3-5 0-9z"/><path class="fillA" d="M${x - 7} ${y - 2}h14l-3 4h-8z"/></g>`;
      });
      for (let i = 0; i < 9; i++) {
        const x = 70 + i * 20, y = 62 + Math.sin(i / 8 * Math.PI) * 14;
        b += `<path class="line" d="M${x} ${y - 10}V${y}"/><path class="crystal pop" style="--i:${7 + i}" d="M${x} ${y}l3 5-3 6-3-6z"/>`;
      }
      b += leaf(62, 352, -40, 1.1, 'l1', 18) + leaf(238, 352, -140, 1.1, 'l1', 18);
    }
    return b ? `<svg viewBox="0 0 300 380" preserveAspectRatio="xMidYMid meet" role="presentation">${b}</svg>` : '';
  }

  // A wobbly, 3D-looking wax seal
  function waxSealSvg(uid, colors, mono) {
    const [hi, mid, lo] = colors;
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pts = [];
    for (let k = 0; k < 22; k++) {
      const a = k / 22 * Math.PI * 2, r = 54 + (rnd() - 0.5) * 7 + (k % 5 === 0 ? 3 : 0);
      pts.push([60 + r * Math.cos(a), 60 + r * Math.sin(a)]);
    }
    let d = '';
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k], q = pts[(k + 1) % pts.length];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      d += (k === 0 ? `M${f1(mx)} ${f1(my)}` : '') + `Q${f1(q[0])} ${f1(q[1])} ${f1((q[0] + pts[(k + 2) % pts.length][0]) / 2)} ${f1((q[1] + pts[(k + 2) % pts.length][1]) / 2)}`;
    }
    const sprig = (sx, dir) => {
      let s = `<path d="M${sx} 84q${dir * 8} -16 ${dir * 2} -40" fill="none" stroke-width="1.6" stroke-linecap="round"/>`;
      for (let k = 0; k < 5; k++) {
        const y = 80 - k * 8, x = sx + dir * (6 - k * 1.1);
        s += `<path d="M${f1(x)} ${y}c${dir * 5} -2 ${dir * 7} -6 ${dir * 6} -9c${dir * -4} 1 ${dir * -6} 4 ${dir * -6} 9z" stroke="none"/>`;
      }
      return s;
    };
    const emboss = (dx, dy, col, op) =>
      `<g transform="translate(${dx} ${dy})" fill="${col}" stroke="${col}" opacity="${op}">${sprig(36, -1)}${sprig(84, 1)}<text x="60" y="71" text-anchor="middle" stroke="none" font-family="Pinyon Script, Aref Ruqaa, cursive" font-size="${Array.from(mono).length > 3 ? 20 : 28}" class="seal-mono"></text></g>`;
    return `<svg viewBox="0 0 120 120" role="presentation"><defs>
      <radialGradient id="sw${uid}" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient>
      <linearGradient id="sp${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${hi}"/></linearGradient>
      <radialGradient id="sh${uid}" cx="34%" cy="26%" r="40%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>
    <path d="${d}Z" fill="url(#sw${uid})"/>
    <circle cx="60" cy="60" r="39" fill="url(#sp${uid})"/>
    <circle cx="60" cy="60" r="39" fill="none" stroke="${lo}" stroke-width="2.2" opacity=".55" transform="translate(-.8 -.8)"/>
    <circle cx="60" cy="60" r="39" fill="none" stroke="${hi}" stroke-width="1.6" opacity=".7" transform="translate(.9 .9)"/>
    <circle cx="60" cy="60" r="33" fill="none" stroke="${lo}" stroke-width="1" stroke-dasharray="1.2 3.2" opacity=".6"/>
    ${emboss(0.9, 0.9, hi, 0.75)}${emboss(-0.7, -0.7, lo, 0.85)}${emboss(0, 0, mid, 1)}
    <ellipse cx="44" cy="34" rx="26" ry="16" fill="url(#sh${uid})" transform="rotate(-25 44 34)"/>
    </svg>`;
  }
  // Repeating botanical pattern for the envelope lining
  function linerImage(accent, bg) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><rect width='64' height='64' fill='${bg}'/><g fill='${accent}' opacity='.55'><path d='M16 22c4-6 10-7 14-6c-2 5-8 8-14 6z'/><path d='M16 22c-1-6-5-10-9-11c-1 5 3 10 9 11z'/><path d='M48 54c4-6 10-7 14-6c-2 5-8 8-14 6z'/><path d='M48 54c-1-6-5-10-9-11c-1 5 3 10 9 11z'/><circle cx='46' cy='18' r='2'/><circle cx='14' cy='50' r='2'/></g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  // ---------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------
  let fontsRequested = false, faFonts = false;
  function ensureArabicFonts() {
    if (cfg.lang === 'fa' && !faFonts) { faFonts = true; document.head.append(el('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;500;600;700&family=Vazirmatn:wght@300;400;500;600&display=swap' })); document.fonts && document.fonts.ready.then(() => Scratch.repaint()); }
    const needs = (cfg.lang !== 'en' && cfg.lang !== 'fr') || cfg.template === 'riad' || cfg.template === 'golestan' || ARABIC_RE.test([cfg.nameA, cfg.nameB, cfg.blessing, cfg.welcome, cfg.parentsA, cfg.parentsB].join(' '));
    if (!needs || fontsRequested) return;
    fontsRequested = true;
    document.head.append(el('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Aref+Ruqaa:wght@400;700&family=Noto+Nastaliq+Urdu:wght@400;600&display=swap' }));
    document.fonts && document.fonts.ready.then(() => Scratch.repaint());
  }

  function renderI18n() {
    document.documentElement.lang = cfg.lang;
    device.dir = cfg.rtl ? 'rtl' : 'ltr';
    const tk = 'i18n' + cfg.template[0].toUpperCase() + cfg.template.slice(1);
    $$('[data-i18n]', device).forEach((n) => { n.textContent = t(n.dataset[tk] || n.dataset.i18n); });
    $('#designBtn').hidden = isGuest;
    const box = $('#langs');
    const list = cfg.langs.length ? cfg.langs : [cfg.lang];
    box.hidden = list.length < 2;
    box.dir = 'ltr';
    box.replaceChildren(...list.map((l) => el('button', {
      type: 'button', 'data-lang': l, lang: l, 'aria-pressed': String(l === cfg.lang), 'aria-label': LANG_NAME[l], text: LANG_CHIP[l]
    })));
    ensureArabicFonts();
  }

  let artKey = '';
  function renderHero() {
    const art = $('#heroArt'), photoWrap = $('#heroPhotoWrap');
    const key = cfg.theme + '|' + cfg.heroStyle + '|' + cfg.heroFrame;
    if (key !== artKey) {
      artKey = key;
      art.innerHTML = cfg.heroStyle === 'illustration' ? heroSvg(cfg.theme) : '';
      $('#garland').innerHTML = cfg.heroFrame === 'garland'
        ? '<img class="gl-top" src="assets/tpl/garland.webp" alt="">'
        : cfg.heroFrame === 'chandelier' ? '<img class="gl-chand" src="assets/tpl/chandelier-gold.webp" alt="">' : '';
      photoWrap.dataset.frame = cfg.heroFrame;
    }
    art.hidden = cfg.heroStyle !== 'illustration';
    photoWrap.hidden = cfg.heroStyle !== 'photo';
    const img = $('#heroPhoto'), src = photoSrc(cfg.heroPhoto);
    if (cfg.heroStyle === 'photo' && src && img.getAttribute('src') !== src) img.setAttribute('src', src);
    img.alt = cfg.venueName ? `${cfg.venueName}` : '';
    const mono = monogram();
    $$('.mono', art).forEach((n) => { n.textContent = mono; });
    setText($('#blessing'), cfg.blessing, true);
    setText($('#nameA'), cfg.nameA);
    setText($('#nameB'), cfg.nameB);
    setText($('#parentsA'), cfg.parentsA, true);
    setText($('#parentsB'), cfg.parentsB, true);
    setText($('#welcome'), cfg.welcome, true);
    setText($('#footNames'), coupleNames());
    $('#heroDate').textContent = fmtWall(cfg.date, cfg.time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    setText($('#heroVenue'), cfg.venueName, true);
    $('.hm-sep').hidden = !cfg.venueName;
    // Intro (envelope, curtain or crest)
    const intro = $('#intro');
    intro.dataset.style = cfg.intro;
    const dateLong = fmtWall(cfg.date, cfg.time, { day: 'numeric', month: 'long', year: 'numeric' });
    if (!$('#introSeal').firstChild) $('#introSeal').innerHTML = sealSvg();
    $('#introSeal .mono').textContent = mono;
    setText($('#introNames'), coupleNames());
    $('#introDate').textContent = dateLong;
    setText($('#envNames'), coupleNames());
    $('#envDate').textContent = dateLong;
    setText($('#envLetterNames'), coupleNames());
    $('#envLetterDate').textContent = dateLong;
    // Real wax-seal images (cracked into two halves when opened)
    const tplSeal = TEMPLATES[cfg.template].seal;
    const sealSrc = tplSeal || `assets/tpl/seal-${cfg.sealColor}.webp`;
    const sprig = cfg.template === 'atelier';
    const sealKey = sealSrc + '|' + mono + '|' + sprig;
    if (sealKey !== sealKeyPrev) {
      sealKeyPrev = sealKey;
      ['A', 'B'].forEach((h) => {
        const half = $('#seal' + h);
        half.replaceChildren(
          el('img', { class: 'seal-img', src: sealSrc, alt: '', draggable: 'false' }),
          sprig ? el('img', { class: 'seal-sprig', src: 'assets/tpl/olive-sprig.webp', alt: '', draggable: 'false' })
                : el('span', { class: 'seal-txt', text: mono, 'data-c': cfg.template === 'classic' ? cfg.sealColor : 'gold' }));
      });
    }
    if (cfg.template === 'golestan') intro.dataset.style = 'doors';
    else if (cfg.template !== 'classic') intro.dataset.style = 'envelope';
    // Riad & Atelier hero + invitation letter
    const nA = tx(cfg.nameA), nB = tx(cfg.nameB);
    setText($('#rhNameA'), nA); setText($('#rhNameB'), nB);
    [['#ahNameA', nA], ['#ahNameB', nB]].forEach(([sel, txt], j) => {
      const node = $(sel);
      setText(node, txt);
      if (txt && !ARABIC_RE.test(txt)) node.replaceChildren(...Array.from(txt).map((ch, i) => el('span', { class: 'ch', style: `--c:${i + j * 6}`, text: ch })));
    });
    $('#rhDate').textContent = fmtWall(cfg.date, cfg.time, { day: 'numeric', month: 'long', year: 'numeric' });
    $('#rhTime').textContent = t('fromTime', { t: fmtWall(cfg.date, cfg.time, { hour: 'numeric', minute: '2-digit' }) });
    $('#ahDate').textContent = fmtWall(cfg.date, cfg.time, { month: 'long', day: 'numeric', year: 'numeric' });
    setText($('#ahVenue'), [cfg.venueName, (cfg.venueAddress || '').split(',').slice(-2, -1)[0]].filter(Boolean).map((x) => tx(x.trim())).join(' · ') || cfg.venueName, true);
    setText($('#ghNameA'), nA); setText($('#ghNameB'), nB);
    $('#ghDate').textContent = fmtWall(cfg.date, cfg.time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    setText($('#ghVenue'), cfg.venueName, true);
    setText($('#ltBlessing'), cfg.blessing, true);
    setText($('#ltParentsA'), cfg.parentsA, true);
    setText($('#ltParentsB'), cfg.parentsB, true);
    setText($('#ltNames'), coupleNames());
    setText($('#ltWelcome'), cfg.welcome, true);
    $('#ltWhen').textContent = fmtWall(cfg.date, cfg.time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + fmtWall(cfg.date, cfg.time, { hour: 'numeric', minute: '2-digit' });
    setText($('#ltVenue'), cfg.venueName, true);
    $('#sealBtn').setAttribute('aria-label', `${t('tapOpen')} — ${coupleNames()}`);
    document.title = `${coupleNames()} — Wedding Invitation`;
  }
  let sealKeyPrev = '';

  function renderDress() {
    const sec = $('#s-dress');
    sec.hidden = !cfg.showDress;
    setText($('#dressStyle'), cfg.dressStyle, true);
    setText($('#dressIntro'), cfg.dressIntro, true);
    setText($('#dressLadies'), cfg.dressLadies);
    setText($('#dressGents'), cfg.dressGents);
    $('#dressLadiesCard').hidden = !cfg.dressLadies;
    $('#dressGentsCard').hidden = !cfg.dressGents;
    setText($('#dressNote'), cfg.dressNote, true);
    const ul = $('#swatches');
    ul.replaceChildren(...cfg.palette.map((p, i) => {
      const dot = el('span', { class: 'sw-dot' });
      dot.style.setProperty('--c', p.c);
      return el('li', { class: 'swatch', style: `--i:${i}` }, dot, el('span', { class: 'sw-name', text: tx(p.n) || p.c.toUpperCase(), dir: 'auto' }));
    }));
    ul.hidden = !cfg.palette.length;
    $('.pal-k').hidden = !cfg.palette.length;
    segsChanged();
  }

  function renderDate() {
    setText($('#scSecret'), cfg.scratchText, true);
    setText($('#fcSecret'), cfg.scratchText, true);
    setText($('#fcNames'), coupleNames());
    $('#fcDay').textContent = fmtWall(cfg.date, cfg.time, { weekday: 'long' });
    $('#fcDate').textContent = fmtWall(cfg.date, cfg.time, { day: 'numeric', month: 'long', year: 'numeric' });
    $('#fcTime').textContent = fmtWall(cfg.date, cfg.time, { hour: 'numeric', minute: '2-digit' });
    $('#pcMark').textContent = fmtWall(cfg.date, cfg.time, { day: '2-digit', month: 'short', year: 'numeric' });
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
        const s = new Intl.DateTimeFormat(LOCALES[cfg.lang], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...(cfg.lang === 'en' ? { hour12: true } : { hourCycle: 'h23' }) }).format(new Date(ts));
        local.textContent = t('yourTime', { t: s });
        showLocal = true;
      }
    } catch (e) { /* ignore */ }
    local.hidden = !showLocal;
    $('#gcalBtn').href = gcalUrl();
  }

  function renderTimeline() {
    $('#tlArchDate').textContent = fmtWall(cfg.date, cfg.time, { month: 'long', day: 'numeric', year: 'numeric' });
    const ol = $('#timeline');
    ol.replaceChildren();
    let lastDay = null;
    cfg.events.forEach((ev) => {
      const date = ev.date || cfg.date;
      if (date !== lastDay) {
        lastDay = date;
        ol.append(el('li', { class: 'tl-day', role: 'presentation' },
          el('span', { class: 'tl-day-orn', 'aria-hidden': 'true' }),
          el('span', { class: 'tl-day-txt', text: fmtWall(date, '12:00', { weekday: 'long', day: 'numeric', month: 'long' }) }),
          el('span', { class: 'tl-day-orn', 'aria-hidden': 'true' })));
      }
      const badges = el('div', { class: 'badges' });
      if (ev.kind === 'pre') badges.append(el('span', { class: 'badge pre', html: ICON.leaf }, t('preWedding')));
      if (ev.dress) { const b = el('span', { class: 'badge', html: ICON.dress }); b.append(`${t('dress')}: ${tx(ev.dress)}`); badges.append(b); }
      const body = el('div', { class: 'tl-body' },
        el('h3', { text: tx(ev.title) || '—', dir: 'auto' }),
        ev.notes ? el('p', { class: 'tl-desc', text: tx(ev.notes), dir: 'auto' }) : null,
        badges.childNodes.length ? badges : null
      );
      if (ev.location) { const p = el('p', { class: 'tl-meta', html: ICON.pin }); p.append(el('span', { text: tx(ev.location), dir: 'auto' })); body.append(p); }
      ol.append(el('li', { class: 'tl' + (ev.kind === 'pre' ? ' pre' : '') },
        el('div', { class: 'tl-time', text: ev.time ? fmtWall(date, ev.time, { hour: 'numeric', minute: '2-digit' }) : '—' }),
        el('span', { class: 'tl-dot', 'aria-hidden': 'true' }),
        body));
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
  const IS_APPLE = /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) && (navigator.maxTouchPoints > 1 || /iPad|iPhone|iPod/.test(navigator.userAgent));
  function openMapsUrl() {
    if (cfg.mapsLink) return cfg.mapsLink;
    if (coordsOk()) return `https://www.google.com/maps/search/?api=1&query=${cfg.lat},${cfg.lng}`;
    const q = mapQueryText();
    return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : '';
  }
  function directionsUrl(provider) {
    const dest = coordsOk() ? `${cfg.lat},${cfg.lng}` : mapQueryText();
    if (!dest) return '';
    if (provider === 'apple') {
      const q = new URLSearchParams({ daddr: dest });
      if (cfg.venueName) q.set('q', cfg.venueName);
      return `https://maps.apple.com/?${q}`;
    }
    if (cfg.mapsLink) return cfg.mapsLink;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
  }
  let mapTimer = 0;
  function renderVenue(immediate) {
    setText($('#venueName'), cfg.venueName, true);
    setText($('#venueAddress'), cfg.venueAddress, true);
    const pWrap = $('#venuePhotoWrap'), pImg = $('#venuePhoto');
    const pSrc = cfg.template === 'riad' && cfg.venuePhoto === 'garden' ? 'assets/tpl/palace-venue.webp' : photoSrc(cfg.venuePhoto);
    pWrap.hidden = !pSrc;
    if (pSrc && pImg.getAttribute('src') !== pSrc) pImg.setAttribute('src', pSrc);
    pImg.alt = cfg.venueName || '';
    const google = directionsUrl('google'), apple = directionsUrl('apple');
    const btn = $('#mapsBtn');
    btn.hidden = !google;
    if (google) btn.href = IS_APPLE ? apple : google;
    $('#appleMapsLink').href = apple || '#';
    $('#googleMapsLink').href = google || '#';
    $('#gcalLink2').href = gcalUrl();
    $('.venue-links').hidden = !google;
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
    renderDress();
    renderRsvp();
    tickCountdown(true);
    syncStory();
    requestAnimationFrame(stackTops);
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
    const odo = cfg.template === 'atelier';
    const max = { d: 365, h: 24, m: 60, s: 60 };
    for (const k in vals) {
      if (force || cdPrev[k] !== vals[k]) {
        const n = cdEls[k], txt = fmtNum(vals[k]);
        if (odo && /^\d+$/.test(txt)) setOdometer(n, txt);
        else {
          n.textContent = txt;
          if (!force && !REDUCE) { n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); }
        }
        $('#ring' + k.toUpperCase()).style.strokeDashoffset = String(100 - clamp(vals[k] / max[k], 0, 1) * 100);
        cdPrev[k] = vals[k];
      }
    }
    $('#cd').setAttribute('aria-label', `${vals.d} ${t('days')}, ${vals.h} ${t('hours')}, ${vals.m} ${t('minutes')}`);
  }
  setInterval(() => tickCountdown(false), 1000);
  // Rolling digits: each digit is a strip 0–9 that slides into place
  function setOdometer(n, txt) {
    if (!n.classList.contains('odo') || n.childElementCount !== txt.length) {
      n.classList.add('odo'); n.textContent = '';
      for (let i = 0; i < txt.length; i++) {
        const strip = el('span', { class: 'od-strip' });
        for (let d = 0; d <= 9; d++) strip.append(el('span', { text: String(d) }));
        n.append(el('span', { class: 'od' }, strip));
      }
      n.setAttribute('aria-label', txt);
    }
    Array.from(n.children).forEach((c, i) => c.firstChild.style.transform = `translateY(${-Number(txt[i]) * 10}%)`);
    n.setAttribute('aria-label', txt);
  }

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
      const kind = (STORIES[cfg.template] || {}).fx || cfg.template;
      if (kind === 'golestan') return leaves(x, y, ['#a8323a', '#c9474f', '#e07b7f', '#c9962f', '#2a9a9e']);
      if (kind === 'atelier' || kind === 'leaves') return leaves(x, y);
      if (kind === 'riad' || kind === 'glitter') return glitter(x, y);
      const pal = palette(), n = REDUCE ? 36 : 150;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4, sp = 4 + Math.random() * 9;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.19, drag: 0.985, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
          w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, shape: Math.random() * 3 | 0, c: pal[i % pal.length], life: 0, max: 120 + Math.random() * 90, flip: Math.random() * 6 });
      }
      for (let i = 0; i < (REDUCE ? 6 : 26); i++) sparkle(x + (Math.random() - 0.5) * W * 0.7, y + (Math.random() - 0.5) * 160, true);
      loop();
    }
    // Atelier: soft falling leaves
    function leaves(x, y, palIn) {
      const pal = palIn || ['#6f7546', '#8a9460', '#a3a97b', '#5d6b3a', '#b9b98c'], n = REDUCE ? 14 : 56;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2, sp = 2 + Math.random() * 5;
        parts.push({ leaf: true, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.045, drag: 0.975, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.06,
          w: 6 + Math.random() * 6, h: 3 + Math.random() * 3, ph: Math.random() * 6, c: pal[i % pal.length], life: 0, max: 220 + Math.random() * 120 });
      }
      loop();
    }
    // Riad: golden glitter rain
    function glitter(x, y) {
      const pal = ['#f2d48a', '#c9a046', '#fff1c7', '#a9803f', '#e8c36a'], n = REDUCE ? 30 : 170;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 7;
        parts.push({ glit: true, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.5, g: 0.07, drag: 0.97, s: 1 + Math.random() * 2.6,
          tw: Math.random() * 6, c: pal[i % pal.length], life: 0, max: 120 + Math.random() * 100 });
      }
      for (let i = 0; i < (REDUCE ? 6 : 30); i++) sparkle(x + (Math.random() - 0.5) * W * 0.8, y + (Math.random() - 0.5) * 200, true);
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
        if (p.glit) { ctx.globalAlpha *= 0.55 + 0.45 * Math.sin(p.life * 0.4 + p.tw); ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4); ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); ctx.restore(); continue; }
        if (p.leaf) {
          p.x += Math.sin(p.life * 0.05 + p.ph) * 0.7; p.rot += p.vr + Math.sin(p.life * 0.04 + p.ph) * 0.02;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.moveTo(-p.w, 0); ctx.quadraticCurveTo(0, -p.h * 1.6, p.w, 0); ctx.quadraticCurveTo(0, p.h * 1.6, -p.w, 0); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-p.w, 0); ctx.lineTo(p.w, 0); ctx.stroke();
          ctx.restore(); continue;
        }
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
    // Plucked string / soft piano voice
    function pluck(t0, f, opt) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = opt.type || 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2; o2.detune.value = 4;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(opt.cut || 2400, t0); lp.frequency.exponentialRampToValueAtTime(opt.cutEnd || 500, t0 + opt.len);
      const g2 = ctx.createGain(); g2.gain.value = opt.h2 == null ? 0.3 : opt.h2;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(opt.peak, t0 + (opt.att || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + opt.len);
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(master); g.connect(wet);
      o.start(t0); o2.start(t0); o.stop(t0 + opt.len + 0.05); o2.stop(t0 + opt.len + 0.05);
    }
    function drum(t0, low) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(low ? 120 : 260, t0); o.frequency.exponentialRampToValueAtTime(low ? 55 : 140, t0 + 0.18);
      g.gain.setValueAtTime(low ? 0.16 : 0.05, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + (low ? 0.4 : 0.12));
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.45);
    }
    // Atelier: gentle piano arpeggios in a major key
    const AT_CH = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 69]];
    let atStep = 0;
    function atelierNotes(now) {
      while (nextChime < now + 1) {
        const ch = AT_CH[Math.floor(atStep / 8) % AT_CH.length];
        const pat = [0, 1, 2, 3, 2, 1, 3, 2][atStep % 8];
        const n = ch[pat] + (atStep % 8 === 6 ? 12 : 0);
        pluck(nextChime, midi(n), { type: 'sine', peak: 0.05, len: 2.4, cut: 3000, cutEnd: 900, h2: 0.18, att: 0.004 });
        if (atStep % 8 === 0) pluck(nextChime, midi(ch[0] - 24), { type: 'sine', peak: 0.05, len: 4, cut: 600, cutEnd: 300, h2: 0.1 });
        atStep++; nextChime += 0.46;
      }
    }
    // Riad: oud-like plucks in the Hijaz mode over a drone, with a soft frame drum
    const HIJAZ = [50, 51, 54, 55, 57, 58, 60, 62, 63, 66];
    let rdStep = 0, rdIdx = 4, nextDrone = 0;
    function riadNotes(now) {
      while (nextDrone < now + 1) {
        [38, 45].forEach((n) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = midi(n);
          g.gain.setValueAtTime(0, nextDrone); g.gain.linearRampToValueAtTime(0.035, nextDrone + 2); g.gain.setValueAtTime(0.035, nextDrone + 6); g.gain.linearRampToValueAtTime(0, nextDrone + 8.2);
          o.connect(g); g.connect(master); g.connect(wet); o.start(nextDrone); o.stop(nextDrone + 8.3);
        });
        nextDrone += 8;
      }
      const rhythm = [0.5, 0.25, 0.25, 0.5, 0.5, 0.5, 0.25, 0.25, 1];
      while (nextChime < now + 1) {
        const dur = rhythm[rdStep % rhythm.length];
        if (Math.random() > 0.12) {
          rdIdx = clamp(rdIdx + [-2, -1, -1, 1, 1, 2, 0][Math.random() * 7 | 0], 0, HIJAZ.length - 1);
          pluck(nextChime, midi(HIJAZ[rdIdx]), { type: 'sawtooth', peak: 0.032, len: 1.3, cut: 1700, cutEnd: 380, h2: 0.25, att: 0.003 });
        }
        if (rdStep % 9 === 0) drum(nextChime, true);
        if (rdStep % 9 === 4) drum(nextChime, false);
        rdStep++; nextChime += dur * 0.62;
      }
    }
    // Golestan: santur-like tremolo plucks in the Shur mode
    const SHUR = [62, 63, 65, 67, 69, 70, 72, 74, 75, 77];
    let saStep = 0, saIdx = 4;
    function santurNotes(now) {
      while (nextDrone < now + 1) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = midi(50);
        g.gain.setValueAtTime(0, nextDrone); g.gain.linearRampToValueAtTime(0.03, nextDrone + 2); g.gain.setValueAtTime(0.03, nextDrone + 6); g.gain.linearRampToValueAtTime(0, nextDrone + 8.2);
        o.connect(g); g.connect(master); g.connect(wet); o.start(nextDrone); o.stop(nextDrone + 8.3);
        nextDrone += 8;
      }
      while (nextChime < now + 1) {
        if (Math.random() > 0.15) {
          saIdx = clamp(saIdx + [-1, -1, 1, 1, 2, -2, 0][Math.random() * 7 | 0], 0, SHUR.length - 1);
          const f = midi(SHUR[saIdx]), reps = Math.random() < 0.35 ? 4 : 1;
          for (let r = 0; r < reps; r++) pluck(nextChime + r * 0.07, f, { type: 'triangle', peak: 0.03 * (r ? 0.7 : 1), len: 1.4, cut: 4200, cutEnd: 900, h2: 0.4, att: 0.002 });
        }
        saStep++; nextChime += [0.36, 0.36, 0.72, 0.36, 0.54][saStep % 5];
      }
    }
    function schedule() {
      const now = ctx.currentTime;
      const style = { atelier: 'piano', riad: 'oud', golestan: 'santur' }[cfg.template] || (STORIES[cfg.template] || {}).music || 'pad';
      if (style === 'santur') { santurNotes(now); return; }
      if (style === 'piano') { while (nextPad < now + 1) { pad(chordIdx++, nextPad); nextPad += 7.5; } atelierNotes(now); return; }
      if (style === 'oud') { riadNotes(now); return; }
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
      nextPad = now + 0.05; nextChime = now + 1.5; nextDrone = now + 0.05;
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
      chimeOnce() {
        if (!ctx || !on) return;
        const t0 = ctx.currentTime + 0.05;
        const st = { atelier: 'piano', riad: 'oud', golestan: 'oud' }[cfg.template] || (STORIES[cfg.template] || {}).music || 'pad';
        if (st === 'oud') [62, 63, 66, 67, 69].forEach((n, i) => pluck(t0 + i * 0.09, midi(n), { type: 'sawtooth', peak: 0.04, len: 1.2, cut: 2200, cutEnd: 400 }));
        else if (st === 'piano') [72, 76, 79, 84].forEach((n, i) => pluck(t0 + i * 0.12, midi(n), { type: 'sine', peak: 0.05, len: 2.2, cut: 3200, cutEnd: 900, h2: 0.2 }));
        else [81, 86, 90].forEach((n, i) => chime(t0 + i * 0.16, n));
      },
      restyle() { if (ctx && on) { const n = ctx.currentTime + 0.1; nextChime = n; nextPad = n; nextDrone = n; } }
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
    const env = intro.dataset.style === 'envelope';
    intro.classList.add('opening');
    if (env && !REDUCE) {
      const r = $('#sealBtn').getBoundingClientRect();
      const [x, y] = Fx.local(r.left + r.width / 2, r.top + r.height / 2);
      for (let i = 0; i < 18; i++) Fx.sparkle(x + (Math.random() - 0.5) * 120, y + (Math.random() - 0.5) * 90, true);
      setTimeout(() => { for (let i = 0; i < 26; i++) Fx.sparkle(x + (Math.random() - 0.5) * 260, y - 40 + (Math.random() - 0.5) * 160, true); }, 750);
      setTimeout(() => Music.chimeOnce(), 200);
      if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) { /* ignore */ }
    }
    const T = { classic: [1500, 2700], atelier: [2050, 3150], riad: [1750, 2950], golestan: [1250, 2350] }[cfg.template] || [1500, 2700];
    const doors = intro.dataset.style === 'doors';
    const tOpen = REDUCE ? 0 : (env || doors ? T[0] : 450);
    const tHide = REDUCE ? 400 : (env || doors ? T[1] : 1900);
    if (doors && !REDUCE) setTimeout(() => { const r = device.getBoundingClientRect(); Fx.burst(r.width / 2, r.height * 0.4); }, 700);
    if (env && !REDUCE && cfg.template === 'riad') setTimeout(() => { const r = device.getBoundingClientRect(); Fx.burst(r.width / 2, r.height * 0.45); }, 650);
    setTimeout(() => document.body.classList.add('opened'), tOpen);
    setTimeout(() => { intro.hidden = true; intro.classList.remove('opening'); }, tHide);
  }
  function resetScroll() { story.scrollTop = 0; story.scrollLeft = 0; $$('.page', story).forEach((pg) => { pg.scrollTop = 0; }); }
  function replayIntro() {
    if (isStory()) {
      opened = true; document.body.classList.add('opened'); intro.hidden = true;
      if (SS.active) SS.restart();
      Scratch.reset(); resetFlip();
      return;
    }
    opened = false;
    document.body.classList.remove('opened');
    resetScroll();
    resetFlip();
    intro.classList.remove('opening');
    resetSealDrag();
    intro.hidden = false;
    Scratch.reset();
  }

  // Wax seal: tap it, or drag it in any direction to break it open
  const sealBtn = $('#sealBtn'), envEl = $('#env');
  let drag = null, suppressClick = false;
  function resetSealDrag() {
    envEl.style.removeProperty('--sx'); envEl.style.removeProperty('--sy'); envEl.style.removeProperty('--peek');
    envEl.classList.remove('dragging');
  }
  sealBtn.addEventListener('pointerdown', (e) => {
    if (opened) return;
    drag = { x: e.clientX, y: e.clientY, d: 0 };
    try { sealBtn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    envEl.classList.add('dragging');
  });
  sealBtn.addEventListener('pointermove', (e) => {
    if (!drag) return;
    e.preventDefault();
    let dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const dist = Math.hypot(dx, dy), max = 70;
    if (dist > max) { dx *= max / dist; dy *= max / dist; }
    drag.d = Math.max(drag.d, dist);
    envEl.style.setProperty('--sx', dx.toFixed(1) + 'px');
    envEl.style.setProperty('--sy', dy.toFixed(1) + 'px');
    envEl.style.setProperty('--peek', Math.min(1, dist / 70).toFixed(3));
  });
  function endDrag() {
    if (!drag) return;
    const d = drag.d; drag = null;
    envEl.classList.remove('dragging');
    if (d > 34 || d < 8) { openInvite(); return; }   // a real drag, or a simple tap
    suppressClick = true;                               // small wiggle: spring back
    resetSealDrag();
  }
  sealBtn.addEventListener('pointerup', endDrag);
  sealBtn.addEventListener('pointercancel', () => { drag = null; resetSealDrag(); });
  sealBtn.addEventListener('click', (e) => { e.stopPropagation(); suppressClick = false; if (e.detail === 0) openInvite(); });
  intro.addEventListener('click', () => { if (suppressClick) { suppressClick = false; return; } openInvite(); });
  $('#openBtn').addEventListener('click', (e) => { e.stopPropagation(); openInvite(); });

  let segs = [], bars = [];
  function segsChanged() {
    const next = $$('[data-seg]', story).filter((s) => !s.hidden);
    if (next.length === segs.length && next.every((s, i) => s === segs[i])) return;
    segs = next;
    $('#progress').replaceChildren(...segs.map(() => el('i')));
    bars = $$('#progress i');
    buildSideDots();
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) en.target.classList.add('in'); });
  }, { root: story, threshold: 0.18 });
  $$('.page', story).forEach((p) => io.observe(p));

  let progRaf = 0;
  const visiblePages = () => $$('.page', story).filter((pg) => !pg.hidden);
  function bookIndex() { return Math.round(Math.abs(story.scrollLeft) / Math.max(1, story.clientWidth)); }
  function stackTops() {
    if (cfg.template !== 'golestan') { $$('.page', story).forEach((pg) => { pg.style.top = ''; }); return; }
    const h = story.clientHeight;
    $$('.page', story).forEach((pg) => { pg.style.top = Math.min(0, h - pg.offsetHeight) + 'px'; });
  }
  new ResizeObserver(() => stackTops()).observe(story);
  function updateProgress() {
    progRaf = 0;
    if (cfg.template === 'riad') {
      const pages = visiblePages(), i = clamp(bookIndex(), 0, pages.length - 1), cur = pages[i];
      const si = segs.indexOf(cur), lastSeg = si >= 0 ? si : segs.length - 1;
      segs.forEach((sg, k) => bars[k] && bars[k].style.setProperty('--p', k <= lastSeg ? '1' : '0'));
      $('#bookCount').textContent = `${i + 1} / ${pages.length}`;
      $('#bookPrev').disabled = i === 0; $('#bookNext').disabled = i === pages.length - 1;
      return;
    }
    const probe = story.scrollTop + story.clientHeight * 0.45;
    let active = 0;
    segs.forEach((sg, i) => {
      const p = clamp((probe - sg.offsetTop) / Math.max(1, sg.offsetHeight), 0, 1);
      if (bars[i]) bars[i].style.setProperty('--p', p.toFixed(3));
      if (probe >= sg.offsetTop) active = i;
    });
    if (cfg.template === 'atelier') {
      $$('#sideDots button').forEach((b, i) => b.setAttribute('aria-current', String(i === active)));
      const prog = $('#s-program');
      if (prog && !prog.hidden) {
        const r = prog.getBoundingClientRect(), sr = story.getBoundingClientRect();
        $('#tlLine').style.transform = `scaleY(${clamp((sr.bottom - r.top - 120) / Math.max(1, r.height - 80), 0, 1).toFixed(3)})`;
      }
    }
  }
  function buildSideDots() {
    const nav = $('#sideDots');
    nav.replaceChildren(...segs.map((sg, i) => el('button', { type: 'button', 'aria-label': `${i + 1}` })));
    $$('button', nav).forEach((b, i) => b.addEventListener('click', () => segs[i].scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' })));
    requestAnimationFrame(updateProgress);
  }
  function turnPage(dir) {
    const pages = visiblePages(), i = clamp(bookIndex() + dir, 0, pages.length - 1);
    pages[i].scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', inline: 'start', block: 'nearest' });
  }
  $('#bookPrev').addEventListener('click', () => turnPage(-1));
  $('#bookNext').addEventListener('click', () => turnPage(1));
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
  $('#venueIcsBtn').addEventListener('click', downloadIcs);
  $('#revealBtn').addEventListener('click', () => Scratch.reveal());
  const flip = $('#flipcard');
  function resetFlip() { flip.classList.remove('flipped'); flip.setAttribute('aria-pressed', 'false'); }
  function doFlip() {
    const on = !flip.classList.contains('flipped');
    flip.classList.toggle('flipped', on); flip.setAttribute('aria-pressed', String(on));
    if (on) setTimeout(() => Scratch.reveal(), REDUCE ? 0 : 600);
  }
  flip.addEventListener('click', doFlip);
  flip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doFlip(); } });

  // Riad: arched window that opens onto the map
  $('#mapToggle').addEventListener('click', () => {
    const v = $('.venue'), open = !v.classList.contains('map-open');
    v.classList.toggle('map-open', open);
    $('#mapToggle').setAttribute('aria-expanded', String(open));
    $('#mapToggle span').textContent = t(open ? 'hideMap' : 'showMap');
    if (open) renderVenue(true);
  });

  // Riad: Ladies / Gentlemen tabs — Atelier: swipeable lookbook
  $$('.dress-tabs [data-dt]').forEach((b) => b.addEventListener('click', () => {
    $('#dressCards').dataset.show = b.dataset.dt;
    $$('.dress-tabs [data-dt]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  }));
  $('#dressCards').addEventListener('scroll', () => {
    const c = $('#dressCards'), i = Math.round(Math.abs(c.scrollLeft) / Math.max(1, c.clientWidth * 0.8));
    $$('.lb-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
  }, { passive: true });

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
    const sel = $('input[name="rAttend"]:checked');
    const yes = !!sel && sel.value === 'yes';
    $('#guestRow').hidden = !yes;
    $('#mealRow').hidden = !yes || !cfg.meal;
    const g = $('#rGuests');
    g.max = cfg.maxGuests;
    if ((parseInt(g.value, 10) || 1) > cfg.maxGuests) g.value = cfg.maxGuests;
  }
  function fieldError(input, errEl, msg) {
    errEl.textContent = msg || '';
    if (input) { input.classList.toggle('err', !!msg); input.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
  }
  $$('input[name="rAttend"]').forEach((r) => r.addEventListener('change', () => { setGuestsEnabled(); fieldError(null, $('#rAttendErr'), ''); $('#attendSet').classList.remove('err'); }));
  $('#rName').addEventListener('input', (e) => { if (e.target.value.trim()) fieldError(e.target, $('#rNameErr'), ''); });
  $$('.stepper button').forEach((b) => b.addEventListener('click', () => {
    const inp = $('#rGuests');
    inp.value = clamp((parseInt(inp.value, 10) || 1) + Number(b.dataset.step), 1, cfg.maxGuests);
    fieldError(inp, $('#rGuestsErr'), '');
  }));
  const form = $('#rsvpForm');
  let wiz = 1;
  function wizShow(n) {
    wiz = n; form.dataset.wiz = String(n);
    $$('#wizDots i').forEach((d, i) => d.classList.toggle('on', i < n));
    $('#wizBack').disabled = n === 1;
  }
  function wizValid(n) {
    if (n === 1) { const ok = !!$('#rName').value.trim(); fieldError($('#rName'), $('#rNameErr'), ok ? '' : t('needName')); if (!ok) $('#rName').focus(); return ok; }
    if (n === 2) { const ok = !!$('input[name="rAttend"]:checked'); fieldError(null, $('#rAttendErr'), ok ? '' : t('needAttend')); $('#attendSet').classList.toggle('err', !ok); return ok; }
    if (n === 3) { const g = Number($('#rGuests').value); const ok = Number.isInteger(g) && g >= 1 && g <= cfg.maxGuests; fieldError($('#rGuests'), $('#rGuestsErr'), ok ? '' : t('needGuests', { max: cfg.maxGuests })); return ok; }
    return true;
  }
  const attendingNo = () => { const s = $('input[name="rAttend"]:checked'); return s && s.value === 'no'; };
  function wizNext() { if (!wizValid(wiz)) return; let n = wiz + 1; if (n === 3 && attendingNo()) n = 4; wizShow(Math.min(4, n)); const f = $(`[data-wiz="${wiz}"] input, [data-wiz="${wiz}"] textarea`, form); if (f && wiz !== 2) f.focus({ preventScroll: true }); }
  function wizBack() { let n = wiz - 1; if (n === 3 && attendingNo()) n = 2; wizShow(Math.max(1, n)); }
  $('#wizNext').addEventListener('click', wizNext);
  $('#wizBack').addEventListener('click', wizBack);
  $$('input[name="rAttend"]', form).forEach((r) => r.addEventListener('change', () => { if (cfg.template === 'atelier' && wiz === 2) setTimeout(wizNext, 280); }));
  wizShow(1);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (cfg.template === 'atelier' && wiz < 4) { wizNext(); return; }
    const nameEl = $('#rName'), guestsEl = $('#rGuests');
    const name = nameEl.value.trim();
    const sel = $('input[name="rAttend"]:checked');
    const attending = sel ? sel.value : '';
    const guests = Number(guestsEl.value);
    let firstBad = null;
    fieldError(nameEl, $('#rNameErr'), name ? '' : t('needName'));
    if (!name) firstBad = firstBad || nameEl;
    fieldError(null, $('#rAttendErr'), attending ? '' : t('needAttend'));
    $('#attendSet').classList.toggle('err', !attending);
    if (!attending) firstBad = firstBad || $('input[name="rAttend"]');
    const guestsOk = attending !== 'yes' || (Number.isInteger(guests) && guests >= 1 && guests <= cfg.maxGuests);
    fieldError(guestsEl, $('#rGuestsErr'), guestsOk ? '' : t('needGuests', { max: cfg.maxGuests }));
    if (!guestsOk) firstBad = firstBad || guestsEl;
    if (firstBad) { firstBad.focus({ preventScroll: true }); firstBad.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' }); return; }
    const r = {
      name: name.slice(0, 80), attending,
      guests: attending === 'yes' ? guests : 0,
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
    if (cfg.template === 'riad') {
      const st = $('#rsvpStamp'); st.classList.remove('stamp'); void st.offsetWidth; st.classList.add('stamp');
      setTimeout(() => { form.classList.remove('thud'); void form.offsetWidth; form.classList.add('thud'); if (navigator.vibrate) try { navigator.vibrate(30); } catch (er) { /* ignore */ } }, 380);
    }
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
  // ---------------------------------------------------------
  // Design chooser with a smooth circular wipe between designs
  // ---------------------------------------------------------
  const dsheet = $('#dsheet');
  function buildDesignCards() {
    $('#dsCards').replaceChildren(...TEMPLATE_ORDER.map((id) => {
      const key = 'tpl' + id[0].toUpperCase() + id.slice(1);
      const b = el('button', { type: 'button', class: 'ds-card', 'data-tpl-id': id, 'aria-pressed': String(id === cfg.template) },
        el('span', { class: 'ds-thumb' }, el('img', { src: TEMPLATES[id].thumb, alt: '', loading: 'lazy' })),
        el('span', { class: 'ds-name', text: t(key) }),
        el('span', { class: 'ds-desc', text: t(key + 'D') }));
      return b;
    }));
  }
  function openDesigns() {
    buildDesignCards();
    dsheet.hidden = false;
    requestAnimationFrame(() => dsheet.classList.add('show'));
    const cur = $('.ds-card[aria-pressed="true"]', dsheet), row = $('#dsCards');
    if (cur) row.scrollLeft += cur.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - cur.offsetWidth) / 2;
    setTimeout(() => { if (cur) cur.focus({ preventScroll: true }); }, 250);
  }
  function closeDesigns() {
    dsheet.classList.remove('show');
    setTimeout(() => { dsheet.hidden = true; }, REDUCE ? 0 : 380);
  }
  $('#designBtn').addEventListener('click', (e) => { e.stopPropagation(); openDesigns(); });
  dsheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-ds-close]')) { closeDesigns(); return; }
    const card = e.target.closest('[data-tpl-id]');
    if (!card) return;
    const r = card.getBoundingClientRect();
    closeDesigns();
    switchTemplate(card.dataset.tplId, r.left + r.width / 2, r.top + r.height / 2, true);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dsheet.hidden) closeDesigns(); });

  let switching = false;
  function switchTemplate(id, cx, cy, showOpening) {
    if (!TEMPLATES[id] || switching) return;
    if (id === cfg.template) return;
    switching = true;
    const wipe = $('#tplWipe');
    const dr = device.getBoundingClientRect();
    const x = (cx != null ? cx : dr.left + dr.width / 2) - dr.left, y = (cy != null ? cy : dr.top + dr.height / 2) - dr.top;
    const next = id === 'classic' ? THEMES[cfg.theme].v : TEMPLATES[id].v;
    wipe.style.setProperty('--wx', x + 'px'); wipe.style.setProperty('--wy', y + 'px');
    wipe.style.setProperty('--wc', next.paper); wipe.style.setProperty('--wc2', next.accent);
    wipe.classList.remove('out'); wipe.classList.add('in');
    const swap = () => {
      cfg.template = id;
      if (!isGuest) { markEdited(); }
      artKey = ''; sealKeyPrev = '';
      renderAll(); renderVenue(true); Scratch.repaint();
      if (drawer.classList.contains('open')) populateForm();
      if (showOpening) replayIntro(); else resetScroll();
      Music.restyle();
      buildSideDots();
      $$('.page', story).forEach((pg) => pg.classList.remove('in'));
      requestAnimationFrame(() => { $$('.page', story).forEach((pg) => { const b = pg.getBoundingClientRect(), sr = story.getBoundingClientRect(); if (b.top < sr.bottom && b.bottom > sr.top) pg.classList.add('in'); }); });
      wipe.classList.remove('in'); wipe.classList.add('out');
      setTimeout(() => { wipe.classList.remove('out'); switching = false; }, REDUCE ? 50 : 700);
    };
    setTimeout(swap, REDUCE ? 0 : 620);
  }

  function setLang(l) {
    if (!LANGS.includes(l) || l === cfg.lang) return;
    cfg.lang = l;
    cfg.rtl = RTL_LANGS.includes(cfg.lang);
    renderAll(); Scratch.repaint();
    if (drawer.classList.contains('open')) populateForm();
    if (!isGuest) saveDraft();
  }
  $('#langs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]');
    if (!b || b.dataset.lang === cfg.lang) return;
    cfg.lang = b.dataset.lang;
    cfg.rtl = RTL_LANGS.includes(cfg.lang);
    renderAll(); Scratch.repaint();
    if (drawer.classList.contains('open')) populateForm();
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
  $('#tplPicker').innerHTML = TEMPLATE_ORDER.map((id) =>
    `<label class="tp-card"><input type="radio" name="template" value="${id}" data-k="template"><img src="${TEMPLATES[id].thumb}" alt="" loading="lazy"><span>${I18N.en['tpl' + id[0].toUpperCase() + id.slice(1)]}</span></label>`
  ).join('');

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
      else if (k === 'heroPhotoUrl' || k === 'venuePhotoUrl') {
        const v = cfg[k === 'heroPhotoUrl' ? 'heroPhoto' : 'venuePhoto'];
        if (document.activeElement !== inp) inp.value = PHOTOS[v] || v === 'none' ? '' : v;
      }
      else if (document.activeElement !== inp) inp.value = cfg[k] != null ? cfg[k] : '';
    });
    $$('[data-lang-opt]', drawer).forEach((cb) => {
      cb.checked = cfg.langs.includes(cb.dataset.langOpt);
      cb.disabled = cb.dataset.langOpt === cfg.lang;
    });
    $('#envOpts').hidden = cfg.intro !== 'envelope' || cfg.template !== 'classic';
    $('#classicOnly').hidden = cfg.template !== 'classic';
    $('[data-k="intro"]', drawer).closest('.fld').hidden = cfg.template !== 'classic';
    $('[data-k="heroStyle"]', drawer).closest('.row2').hidden = cfg.template !== 'classic';
    $$('[data-pick="heroPhoto"], [data-k="heroPhotoUrl"]', drawer).forEach((n) => { (n.closest('.fld') || n).hidden = cfg.template !== 'classic'; });
    renderEventsEditor();
    renderPaletteEditor();
  }

  // Photo pickers (bundled photos + "no photo")
  $$('.photo-pick', drawer).forEach((box) => {
    const k = box.dataset.pick;
    const opts = Object.entries(PHOTOS).map(([id, ph]) =>
      `<label class="pp"><input type="radio" name="${k}" value="${id}" data-k="${k}"><img src="assets/photos/thumbs/${id}.webp" alt="" loading="lazy"><span>${ph.name}</span></label>`);
    if (box.dataset.none) opts.push(`<label class="pp none"><input type="radio" name="${k}" value="none" data-k="${k}"><i>∅</i><span>No photo</span></label>`);
    box.innerHTML = opts.join('');
  });

  // Colour palette editor
  function renderPaletteEditor() {
    const box = $('#palEdit');
    if (box.contains(document.activeElement)) return;
    box.replaceChildren(...cfg.palette.map((p, i) => {
      const row = el('div', { class: 'pal-row', 'data-pal': i },
        el('input', { type: 'color', 'data-pal-c': '', 'aria-label': `Colour ${i + 1}` }),
        el('input', { 'data-pal-n': '', maxlength: '24', placeholder: 'Colour name', 'aria-label': `Name of colour ${i + 1}` }),
        el('button', { type: 'button', class: 'pal-del', 'data-act': 'del-color', 'aria-label': `Remove colour ${i + 1}`, text: '✕' }));
      $('[data-pal-c]', row).value = p.c;
      $('[data-pal-n]', row).value = p.n;
      return row;
    }));
    $('[data-act="add-color"]', drawer).hidden = cfg.palette.length >= 6;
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
    else if (k === 'maxGuests') { cfg[k] = clamp(Math.round(v) || 1, 1, 20); setGuestsEnabled(); }
    else if (k === 'heroPhotoUrl' || k === 'venuePhotoUrl') {
      const target = k === 'heroPhotoUrl' ? 'heroPhoto' : 'venuePhoto';
      const url = String(v || '').trim();
      if (url && !PHOTO_URL_RE.test(url)) return;
      cfg[target] = url || (target === 'heroPhoto' ? 'evening' : 'garden');
      $$(`input[name="${target}"]`, drawer).forEach((r) => { r.checked = r.value === cfg[target]; });
      return;
    }
    else if (k === 'template') { switchTemplate(v, null, null, false); return; }
    else if (k === 'heroPhoto' || k === 'venuePhoto') { cfg[k] = v; const u = $(`[data-k="${k}Url"]`, drawer); if (u) u.value = ''; }
    else cfg[k] = v;
    if (k === 'lang' && cfg.lang !== prevLang) {
      cfg.rtl = RTL_LANGS.includes(cfg.lang);
      if (!cfg.langs.includes(cfg.lang)) cfg.langs = LANGS.filter((l) => l === cfg.lang || cfg.langs.includes(l));
      const cb = $('[data-k="rtl"]', drawer); if (cb) cb.checked = cfg.rtl;
      $$('[data-lang-opt]', drawer).forEach((c) => { c.checked = cfg.langs.includes(c.dataset.langOpt); c.disabled = c.dataset.langOpt === cfg.lang; });
    }
    if (k === 'intro') $('#envOpts').hidden = cfg.intro !== 'envelope';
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
    if (inp.dataset.langOpt) {
      const l = inp.dataset.langOpt;
      const set = new Set(cfg.langs);
      if (inp.checked) set.add(l); else if (l !== cfg.lang) set.delete(l);
      cfg.langs = LANGS.filter((x) => set.has(x));
    } else if (inp.closest('[data-pal]')) {
      const row = inp.closest('[data-pal]'), p = cfg.palette[Number(row.dataset.pal)];
      if (!p) return;
      if ('palC' in inp.dataset) { if (HEX_RE.test(inp.value)) p.c = inp.value.toLowerCase(); }
      else p.n = inp.value.slice(0, 24);
    } else if (inp.dataset.k) {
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
      case 'add-color':
        if (cfg.palette.length >= 6) return;
        cfg.palette.push({ c: '#d8c3a5', n: '' });
        renderPaletteEditor();
        break;
      case 'del-color': {
        const row = b.closest('[data-pal]');
        cfg.palette.splice(Number(row.dataset.pal), 1);
        b.blur(); renderPaletteEditor();
        break;
      }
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

  // =========================================================
  // KEEPSAKE STORIES — Solène, Vespera, Verbena, Cedar
  // One real object stays pinned while the sections glide past.
  // Scrolling pours ingredients in; then timed steps seal it,
  // set it on a platter and open it to reveal the invitation.
  // =========================================================
  const STORY_UI = {
    en: { ssRsvp: 'RSVP now', ssSchedule: 'Schedule', ssDress: 'Dress code', ssAddCal: 'Add to cal', ssConfirm: 'Confirm RSVP', ssSwipe: 'Swipe up', ssDetails: 'Invitation', ssMusic: 'Music', ssReplay: 'Replay', ssSeeYou: 'We cannot wait to celebrate with you.', ssDoors: 'Doors open at {t}.', ssLang: 'Language',
      tplSolene: 'Solène', tplSoleneD: 'A couture gift box fills with rose petals & silk, then opens on travertine', tplVespera: 'Vespera', tplVesperaD: 'Black lacquer box, gold leaf & cobalt ink — a night unveiled', tplVerbena: 'Verbena', tplVerbenaD: 'Terracotta urn of lemons, figs & rosemary under Mediterranean sun', tplCedar: 'Cedar', tplCedarD: 'Carved cedar chest with herbs & wood curls — rustic and warm' },
    fr: { ssRsvp: 'Répondre', ssSchedule: 'Programme', ssDress: 'Tenue', ssAddCal: 'Au calendrier', ssConfirm: 'Confirmer', ssSwipe: 'Glissez vers le haut', ssDetails: 'Invitation', ssMusic: 'Musique', ssReplay: 'Rejouer', ssSeeYou: 'Nous avons hâte de célébrer avec vous.', ssDoors: 'Ouverture des portes à {t}.', ssLang: 'Langue',
      tplSolene: 'Solène', tplSoleneD: 'Une boîte couture se remplit de pétales et de soie, puis s’ouvre sur le travertin', tplVespera: 'Vespera', tplVesperaD: 'Boîte laquée noire, feuille d’or et encre cobalt', tplVerbena: 'Verbena', tplVerbenaD: 'Jarre en terre cuite, citrons, figues et romarin', tplCedar: 'Cèdre', tplCedarD: 'Coffre en cèdre, herbes et copeaux de bois' },
    ar: { ssRsvp: 'أكّد حضورك', ssSchedule: 'البرنامج', ssDress: 'اللباس', ssAddCal: 'إلى التقويم', ssConfirm: 'تأكيد الحضور', ssSwipe: 'اسحب للأعلى', ssDetails: 'الدعوة', ssMusic: 'الموسيقى', ssReplay: 'إعادة', ssSeeYou: 'ننتظر بشوق أن نحتفل معكم.', ssDoors: 'تُفتح الأبواب الساعة {t}.', ssLang: 'اللغة',
      tplSolene: 'سولين', tplSoleneD: 'علبة هدايا تمتلئ ببتلات الورد والحرير ثم تنفتح على الرخام', tplVespera: 'فيسبيرا', tplVesperaD: 'علبة سوداء لامعة وورق ذهب وحبر كوبالتي', tplVerbena: 'فيربينا', tplVerbenaD: 'جرّة فخارية من الليمون والتين وإكليل الجبل', tplCedar: 'سيدار', tplCedarD: 'صندوق من خشب الأرز مع أعشاب ونجارة الخشب' },
    fa: { ssRsvp: 'تأیید حضور', ssSchedule: 'برنامه', ssDress: 'پوشش', ssAddCal: 'به تقویم', ssConfirm: 'تأیید نهایی', ssSwipe: 'به بالا بکشید', ssDetails: 'دعوت‌نامه', ssMusic: 'موسیقی', ssReplay: 'دوباره', ssSeeYou: 'بی‌صبرانه منتظر جشن گرفتن با شما هستیم.', ssDoors: 'درها ساعت {t} باز می‌شوند.', ssLang: 'زبان',
      tplSolene: 'سولن', tplSoleneD: 'جعبهٔ هدیه‌ای که از گلبرگ و ابریشم پر می‌شود و روی سنگ باز می‌شود', tplVespera: 'وسپرا', tplVesperaD: 'جعبهٔ لاکی سیاه، ورق طلا و جوهر لاجوردی', tplVerbena: 'وربنا', tplVerbenaD: 'کوزهٔ سفالی پر از لیمو، انجیر و رزماری', tplCedar: 'سرو', tplCedarD: 'صندوقچهٔ چوب سرو با گیاهان و تراشهٔ چوب' },
    ur: { ssRsvp: 'ابھی جواب دیں', ssSchedule: 'پروگرام', ssDress: 'لباس', ssAddCal: 'کیلنڈر میں', ssConfirm: 'تصدیق کریں', ssSwipe: 'اوپر سوائپ کریں', ssDetails: 'دعوت نامہ', ssMusic: 'موسیقی', ssReplay: 'دوبارہ', ssSeeYou: 'ہم آپ کے ساتھ جشن منانے کے منتظر ہیں۔', ssDoors: 'دروازے {t} بجے کھلیں گے۔', ssLang: 'زبان',
      tplSolene: 'سولین', tplSoleneD: 'گلاب کی پتیوں اور ریشم سے بھرا تحفے کا ڈبہ', tplVespera: 'ویسپیرا', tplVesperaD: 'سیاہ لاکھ کا ڈبہ، سونے کے ورق اور نیلی سیاہی', tplVerbena: 'وربینا', tplVerbenaD: 'لیموں، انجیر اور روزمیری سے بھرا مٹی کا گلدان', tplCedar: 'سیڈر', tplCedarD: 'دیودار کا صندوق، جڑی بوٹیاں اور لکڑی کے چھلکے' }
  };
  for (const l in STORY_UI) Object.assign(I18N[l], STORY_UI[l]);

  // Headlines: [s1, s2, s3, s4, s5a, s5b] per design and language ("/" = line break)
  const STORY_H = {
    solene: { en: ['Open/the/evening', 'Garden/at dusk', 'Notes/& accents', 'Sealed/for you', 'Ready/to unlock', 'See you/tonight'],
      fr: ['Ouvrez/la soirée', 'Jardin au/crépuscule', 'Notes/& détails', 'Scellé/pour vous', 'Prêt à/s’ouvrir', 'À ce/soir'],
      ar: ['افتحوا/الأمسية', 'حديقة/عند الغروب', 'لمسات/وتفاصيل', 'مختوم/لأجلكم', 'جاهز/للفتح', 'نراكم/الليلة'],
      fa: ['شب را/بگشایید', 'باغ/در غروب', 'نکته‌ها/و جزئیات', 'مُهرشده/برای شما', 'آمادهٔ/گشودن', 'امشب/می‌بینیمتان'],
      ur: ['شام کا/آغاز کریں', 'شام ڈھلے/باغ میں', 'نکات/و تفصیلات', 'آپ کے لیے/مہر بند', 'کھلنے کو/تیار', 'آج رات/ملتے ہیں'] },
    vespera: { en: ['A night/unveiled', 'After/dark', 'Black tie/& gold', 'Kept/in gold', 'Open/with love', 'Until/then'],
      fr: ['Une nuit/dévoilée', 'À la nuit/tombée', 'Noir/& or', 'Gardé/dans l’or', 'Ouvrez/avec amour', 'À très/bientôt'],
      ar: ['ليلة/تتكشّف', 'بعد/الغروب', 'الأسود/والذهبي', 'محفوظ/بالذهب', 'افتحوه/بحب', 'إلى/اللقاء'],
      fa: ['شبی/بی‌پرده', 'پس از/تاریکی', 'سیاه/و طلایی', 'در طلا/نگه‌داشته', 'با عشق/بگشایید', 'تا آن/شب'],
      ur: ['ایک رات/کی رونمائی', 'اندھیرے/کے بعد', 'سیاہ/اور سنہرا', 'سونے میں/محفوظ', 'محبت سے/کھولیں', 'تب تک/کے لیے'] },
    verbena: { en: ['Sun/& stone', 'The long/table', 'Linen/& lemons', 'Gathered/for you', 'Pour/the light', 'Salute!'],
      fr: ['Soleil/& pierre', 'La grande/table', 'Lin/& citrons', 'Réuni/pour vous', 'Versez/la lumière', 'Santé !'],
      ar: ['شمس/وحجر', 'المائدة/الطويلة', 'كتان/وليمون', 'جُمع/لأجلكم', 'اسكبوا/النور', 'في صحتكم!'],
      fa: ['آفتاب/و سنگ', 'سفرهٔ/بلند', 'کتان/و لیمو', 'گردآمده/برای شما', 'نور را/بریزید', 'به سلامتی!'],
      ur: ['دھوپ/اور پتھر', 'لمبی/میز', 'لینن/اور لیموں', 'آپ کے لیے/جمع', 'روشنی/انڈیلیں', 'سلامتی!'] },
    cedar: { en: ['Carved/with care', 'Into/the woods', 'Herbs/& embers', 'Locked/with love', 'Lift/the lid', 'Join us'],
      fr: ['Sculpté/avec soin', 'Au cœur/des bois', 'Herbes/& braises', 'Fermé/avec amour', 'Levez le/couvercle', 'Rejoignez-/nous'],
      ar: ['منحوت/بعناية', 'إلى/الغابة', 'أعشاب/وجمر', 'مغلق/بحب', 'ارفعوا/الغطاء', 'انضموا/إلينا'],
      fa: ['با مهر/تراشیده', 'به دل/جنگل', 'گیاه/و اخگر', 'با عشق/قفل شده', 'در را/بردارید', 'به ما/بپیوندید'],
      ur: ['پیار سے/تراشا', 'جنگل/کی طرف', 'جڑی بوٹیاں/اور انگارے', 'محبت سے/بند', 'ڈھکن/اٹھائیں', 'ہمارے/ساتھ آئیں'] }
  };

  const ellipsePts = (cx, cy, rx, ry, n = 18) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos(i / n * 2 * Math.PI), cy + ry * Math.sin(i / n * 2 * Math.PI)]);
  const SP = (n) => `assets/story/${n}.webp`;
  const STORIES = {
    solene: { img: SP('solene-box'), ratio: 764 / 900, size: 1,
      cut: [[0, 31.5], [78, 45.5], [100, 27]], mouth: [[2.5, 31.5], [45, 18.5], [97.5, 27.5], [78, 43.5]], splitX: 44,
      lift: { y: -0.3, x: 0.2, r: 11 }, finale: 'split', fill: '#7a2537', stream: ['#b4485a', '#7a2537'],
      sets: [['blossom-blush', 'blossom-blush', 'ribbon-rose'], ['ribbon-champagne', 'foil-0', 'foil-2', 'foil-4']], platter: SP('stone-cream'), fx: 'glitter', music: 'piano',
      fonts: 'family=Cormorant+Garamond:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600' },
    vespera: { img: SP('vespera-box'), ratio: 637 / 491, size: 1.12,
      cut: [[0, 55], [34, 82], [95, 60], [100, 58]], mouth: [[3, 56], [60, 41], [95, 60], [34, 80.5]], splitX: 100,
      lift: { y: -0.46, x: 0.16, r: 9 }, finale: 'lift', fill: '#b48a3c', stream: null,
      sets: [['blossom-ivory', 'blossom-ivory', 'foil-1'], ['foil-0', 'foil-1', 'foil-2', 'foil-3', 'foil-5', 'ribbon-champagne']], platter: SP('marble-black'), fx: 'glitter', music: 'pad',
      fonts: 'family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Manrope:wght@400;500;600' },
    verbena: { img: SP('verbena-urn'), ratio: 900 / 874, size: 1,
      cut: [[0, 8.6], [100, 8.6]], mouth: ellipsePts(50, 8.6, 33, 3.6), splitX: 100,
      lift: { y: -0.3, x: 0.2, r: 14 }, finale: 'tilt', fill: '#d4a93a', stream: ['#f2cf63', '#c98a1e'],
      sets: [['lemon', 'fig', 'lemon'], ['rosemary', 'rosemary', 'fig']], platter: SP('slate'), fx: 'leaves', music: 'piano',
      fonts: 'family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;1,9..144,400&family=DM+Sans:wght@400;500;600' },
    cedar: { img: SP('cedar-box'), ratio: 838 / 615, size: 1.14,
      cut: [[0, 60], [15, 65.5], [97, 43], [100, 42]], mouth: [[2.5, 58.5], [84, 37], [97, 43], [15, 65]], splitX: 100,
      lift: { hinge: true, y: -0.06, x: 0, r: 0 }, finale: 'hinge', fill: '#7a4a22', stream: null,
      sets: [['chip-0', 'chip-1', 'chip-2', 'rosemary'], ['chip-3', 'chip-4', 'chip-5', 'blossom-ivory', 'foil-3']], platter: SP('stone-cream'), fx: 'leaves', music: 'oud',
      fonts: 'family=DM+Serif+Display:ital@0;1&family=Work+Sans:wght@400;500;600' }
  };
  const isStory = () => !!STORIES[cfg.template];

  const SS = (() => {
    const root = $('#ss'), scroller = $('#ssScroller'), spacer = $('#ssSpacer');
    const obj = $('#ssObj'), lid = $('#ssLid'), bodyL = $('#ssBodyL'), bodyR = $('#ssBodyR');
    const mouth = $('#ssMouth'), fill = $('#ssFill'), card = $('#ssCard'), platter = $('#ssPlatter'), shadow = $('#ssShadow'), beams = $('#ssBeams');
    const cv = $('#ssFx'), cx2 = cv.getContext('2d');
    const T = [1, 2, 3, 4].map((i) => $('#ssT' + i)), B = [1, 2, 3, 4].map((i) => $('#ssB' + i));
    const g4 = $('#ssG4'), g5 = $('#ssG5'), h5a = $('#ssH5a'), h5b = $('#ssH5b'), nav = $('#ssNav');
    let lenis = null, raf = 0, active = false, S = null, key = '';
    let W = 0, H = 0, H2 = 0, NAVH = 64, MAXA = 0;
    let state = 3, Q1 = 0, Q2 = 0, P3 = 0, P4 = 0, anim = null, lastStep = 0, pending = 0, introT = 0, introDone = false, lidO = 0;
    let bottomSince = 0, last = 0, parts = [], sprites = {}, spawnAcc = 0, finaleFx = false;
    const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
    const lerp = (a, b, t) => a + (b - a) * t;
    const ss = (t) => t * t * (3 - 2 * t);
    const eo3 = (t) => 1 - Math.pow(1 - t, 3);
    const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    // polygon helpers (percent coordinates)
    const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(',')})`;
    function clipX(pts, sx, keepLeft) {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const ina = keepLeft ? a[0] <= sx : a[0] >= sx, inb = keepLeft ? b[0] <= sx : b[0] >= sx;
        if (ina) out.push(a);
        if (ina !== inb) { const t2 = (sx - a[0]) / (b[0] - a[0]); out.push([sx, a[1] + (b[1] - a[1]) * t2]); }
      }
      return out;
    }
    function setup() {
      S = STORIES[cfg.template];
      if (key === cfg.template) return;
      parts = [];
      key = cfg.template;
      [lid, bodyL, bodyR].forEach((p) => { $('img', p).src = S.img; });
      const lidPts = [[0, -2], [100, -2], ...S.cut.slice().reverse()];
      const bodyPts = [...S.cut, [100, 102], [0, 102]];
      lid.style.clipPath = poly(lidPts);
      bodyL.style.clipPath = poly(clipX(bodyPts, S.splitX + 0.4, true));
      bodyR.style.clipPath = S.splitX < 100 ? poly(clipX(bodyPts, S.splitX - 0.4, false)) : 'polygon(0 0,0 0,0 0)';
      mouth.style.clipPath = poly(S.mouth);
      const mx = S.mouth.map((p) => p[0]), my = S.mouth.map((p) => p[1]);
      S.mb = { x0: Math.min(...mx), x1: Math.max(...mx), y0: Math.min(...my), y1: Math.max(...my) };
      root.style.setProperty('--obj-ratio', S.ratio);
      root.dataset.tpl = key;
      card.style.setProperty('--card-y', ((S.mb.y0 + S.mb.y1) / 2) + '%');
      platter.style.backgroundImage = `url("${S.platter}")`;
      // ingredient sprites
      new Set(S.sets.flat()).forEach((n) => { if (!sprites[n]) { const im = new Image(); im.src = SP(n); sprites[n] = im; } });
      // design fonts
      if (!document.querySelector(`link[data-ssf="${key}"]`)) document.head.append(el('link', { rel: 'stylesheet', 'data-ssf': key, href: `https://fonts.googleapis.com/css2?${S.fonts}&display=swap` }));
    }

    function measure() {
      const r = device.getBoundingClientRect();
      W = r.width; H = r.height; H2 = H; NAVH = 64; MAXA = H + H2;
      spacer.style.height = (MAXA + H) + 'px';
      [T[1], B[1]].forEach((n) => { n.style.height = H2 + 'px'; });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const ow = objW();
      cv.width = Math.round(ow * 2.2 * dpr); cv.height = Math.round(ow / S.ratio * 3.6 * dpr);
      cv._dpr = dpr;
    }
    const objW = () => Math.min(W * 0.56, H * 0.29) * S.size;

    function renderText() {
      const hs = (STORY_H[key][cfg.lang] || STORY_H[key].en);
      const put = (n, s) => { n.replaceChildren(...s.split('/').flatMap((ln, i) => (i ? [el('br'), ln] : [ln]))); n.classList.toggle('is-arabic', ARABIC_RE.test(s)); };
      ['#ssH1', '#ssH2', '#ssH3', '#ssH4'].forEach((id, i) => put($(id), hs[i]));
      put(h5a, hs[4]); put(h5b, hs[5]);
      const main = cfg.events.filter((e) => (e.date || cfg.date) === cfg.date).slice(0, 3);
      const sched = main.map((e) => `${e.time ? fmtWall(e.date || cfg.date, e.time, { hour: 'numeric', minute: '2-digit' }) + ' · ' : ''}${tx(e.title)}`).join('\n');
      setText($('#ssP1'), cfg.welcome);
      $('#ssP2').textContent = sched || tx(cfg.welcome);
      setText($('#ssP3'), [tx(cfg.dressStyle), tx(cfg.dressIntro)].filter(Boolean).join(' — '));
      $('#ssP4').textContent = `${fmtWall(cfg.date, cfg.time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n${[tx(cfg.venueName), tx(cfg.venueAddress)].filter(Boolean).join(', ')}\n${t('ssDoors', { t: fmtWall(cfg.date, cfg.time, { hour: 'numeric', minute: '2-digit' }) })}`;
      $('#ssP5').textContent = `${cfg.rsvpBy ? t('rsvpBy', { date: fmtWall(cfg.rsvpBy, '12:00', { day: 'numeric', month: 'long' }) }) + '\n' : ''}${t('ssSeeYou')}`;
      $('#ssBrand').textContent = coupleNames();
      $('#ssBrand').classList.toggle('is-arabic', ARABIC_RE.test(coupleNames()));
      $('#ssBrandSub').textContent = [fmtWall(cfg.date, cfg.time, { month: 'long', day: 'numeric' }), tx(cfg.venueName)].filter(Boolean).join(' · ');
      $('#ssCardK').textContent = t('invited');
      setText($('#ssCardNames'), coupleNames());
      $('#ssCardDate').textContent = fmtWall(cfg.date, cfg.time, { day: 'numeric', month: 'long', year: 'numeric' });
      // menu languages
      $('#ssLangs').replaceChildren(el('span', { class: 'ss-ml', text: t('ssLang') }), ...cfg.langs.map((l) => el('button', { type: 'button', class: 'ss-pill', 'data-lang': l, 'aria-pressed': String(l === cfg.lang), text: LANG_NAME[l] })));
    }

    // ---------- intro & step machine ----------
    function startAnim(name, to, dur) {
      const from = name === 'P3' ? P3 : P4;
      const back = to < from;
      const d = (REDUCE ? 0.5 : dur * (back ? 0.7 : 1)) * Math.abs(to - from);
      anim = { name, from, to, t0: performance.now(), d: Math.max(0.05, d) * 1000 };
    }
    function remaining() { return anim ? Math.max(0, anim.t0 + anim.d - performance.now()) : 0; }
    const atBottom = () => !anim && sc() >= MAXA - 2 && Math.abs(lenis ? lenis.velocity : 0) < 0.5;
    const sc = () => (lenis ? lenis.scroll : scroller.scrollTop);
    function step(dir) {
      if (!active || !introDone) return;
      const now = performance.now();
      if (state === 3 && dir < 0) return;
      const wait = Math.max(lastStep + 1100 - now, remaining());
      if (wait > 0) { pending = dir; clearTimeout(step._t); step._t = setTimeout(() => { const d = pending; pending = 0; if (d) step(d); }, Math.max(wait, 120)); return; }
      if (state === 3) {
        if (!(Q2 >= 1 && sc() >= MAXA - 4)) return;
        state = 4; startAnim('P3', 1, 1.75); if (lenis) lenis.stop(); scroller.classList.add('locked');
      } else if (state === 4) {
        if (dir > 0) { state = 5; startAnim('P4', 1, 3.2); }
        else { state = 3; startAnim('P3', 0, 1.75); }
      } else if (state === 5) {
        if (dir < 0) { state = 4; startAnim('P4', 0, 3.2); }
        else return;
      }
      lastStep = now;
    }
    function nextSection() {
      if (state > 3 || sc() >= MAXA - 4) { step(1); return; }
      const target = sc() < H - 4 ? H : MAXA;
      if (lenis) lenis.scrollTo(target, { duration: target === H ? 1.3 : 1.1 }); else scroller.scrollTo({ top: target, behavior: 'smooth' });
    }

    // ---------- input ----------
    let wheelHist = [], wheelLast = 0, armed = true;
    scroller.addEventListener('wheel', (e) => {
      if (!active) return;
      if (state > 3 || !introDone) e.preventDefault();
      let d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? H : 1);
      const now = performance.now();
      if (now - wheelLast > 180) { wheelHist = []; armed = true; }
      wheelLast = now;
      const m = Math.abs(d), avg = wheelHist.length ? wheelHist.slice(-4).reduce((a, b) => a + b, 0) / Math.min(4, wheelHist.length) : 0;
      const prev = wheelHist[wheelHist.length - 1] || 0;
      if (m < prev * 0.97) armed = true;
      const impulse = armed && (!wheelHist.length || m > avg * 1.35 + 2);
      const sustained = wheelHist.length >= 2 && m >= avg * 0.98 && m >= 8 && now - lastStep >= 1100;
      wheelHist.push(m); if (wheelHist.length > 8) wheelHist.shift();
      if (impulse) armed = false;
      if (state === 3) { if (d > 0 && impulse && bottomSince && now - bottomSince > 250) step(1); }
      else if (impulse || sustained) step(Math.sign(d));
    }, { passive: false });
    let ty = 0, tx0 = 0;
    scroller.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; tx0 = e.touches[0].clientX; }, { passive: true });
    scroller.addEventListener('touchmove', (e) => { if (active && state > 3) e.preventDefault(); }, { passive: false });
    scroller.addEventListener('touchend', (e) => {
      if (!active) return;
      const t2 = e.changedTouches[0], dy = ty - t2.clientY, dx = tx0 - t2.clientX;
      if (Math.abs(dy) < 40 || Math.abs(dy) < Math.abs(dx)) return;
      if (state > 3) step(Math.sign(dy));
      else if (dy > 0 && sc() >= MAXA - 4) step(1);
    });
    document.addEventListener('keydown', (e) => {
      if (!active || !root.contains(document.activeElement) && document.activeElement !== document.body) return;
      if ($('#ssSheet').hidden === false || !$('#ssMenu').hidden) return;
      if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { if (state > 3 || sc() >= MAXA - 4) { e.preventDefault(); step(1); } }
      if (['ArrowUp', 'PageUp'].includes(e.key)) { if (state > 3) { e.preventDefault(); step(-1); } }
    });
    $('#ssChev').addEventListener('click', nextSection);

    // ---------- sheets & menu ----------
    const SHEETS = { rsvp: '#s-rsvp', program: '#s-program', dress: '#s-dress', venue: '#s-venue', date: '#s-date', countdown: '#s-countdown', letter: '#s-letter' };
    let sheetNode = null, sheetHome = null;
    function openSheet(kind) {
      closeMenu();
      const node = $(SHEETS[kind]); if (!node) return;
      closeSheet(true);
      sheetHome = document.createComment('sheet-home'); node.before(sheetHome);
      node.dataset.wasHidden = node.hidden ? '1' : '';
      node.hidden = false; node.classList.add('in');
      $('#ssSheetBody').append(node); sheetNode = node;
      const sh = $('#ssSheet'); sh.hidden = false;
      requestAnimationFrame(() => sh.classList.add('show'));
      $('#ssSheetBody').scrollTop = 0;
      if (kind === 'venue') renderVenue(true);
      if (kind === 'date') Scratch.repaint();
    }
    function closeSheet(instant) {
      const sh = $('#ssSheet');
      if (!sheetNode) { sh.hidden = true; return; }
      const node = sheetNode, home = sheetHome; sheetNode = null;
      const done = () => { home.replaceWith(node); node.hidden = !!node.dataset.wasHidden; if (!sheetNode) sh.hidden = true; };
      sh.classList.remove('show');
      if (instant || REDUCE) done(); else setTimeout(done, 380);
    }
    function closeMenu() { $('#ssMenu').classList.remove('show'); $('#ssBurger').setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!$('#ssMenu').classList.contains('show')) $('#ssMenu').hidden = true; }, 350); }
    $('#ssBurger').addEventListener('click', () => {
      const m = $('#ssMenu'), open = m.hidden || !m.classList.contains('show');
      if (open) { m.hidden = false; requestAnimationFrame(() => m.classList.add('show')); $('#ssBurger').setAttribute('aria-expanded', 'true'); }
      else closeMenu();
    });
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-ss-close]')) { closeSheet(); return; }
      const lb = e.target.closest('#ssLangs [data-lang]');
      if (lb) { setLang(lb.dataset.lang); return; }
      const b = e.target.closest('[data-ss-act]');
      if (!b) { if (e.target === $('#ssMenu')) closeMenu(); return; }
      const a = b.dataset.ssAct;
      if (a === 'ics') downloadIcs();
      else if (a === 'designs') { closeMenu(); openDesigns(); }
      else if (a === 'music') { Music.toggle(); }
      else if (a === 'replay') { closeMenu(); restart(); }
      else if (a === 'customize') { closeMenu(); openDrawer(); }
      else openSheet(a);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && active) { if (sheetNode) closeSheet(); else closeMenu(); } });

    // ---------- particles (ingredients falling into the object) ----------
    function spawn(set) {
      const names = S.sets[set], n = names[Math.random() * names.length | 0], ow = objW(), oh = ow / S.ratio;
      const mcx = (S.mb.x0 + S.mb.x1) / 200 * ow, mw = (S.mb.x1 - S.mb.x0) / 100 * ow;
      const big = /lemon|fig|rosemary/.test(n) ? 0.2 : /ribbon/.test(n) ? 0.24 : /blossom/.test(n) ? 0.15 : 0.08;
      parts.push({ n, x: mcx + (Math.random() - 0.5) * mw * 0.55, y: -oh * 1.9 - Math.random() * 40, vx: (Math.random() - 0.5) * 30, vy: 60 + Math.random() * 80,
        r: Math.random() * 6.28, vr: (Math.random() - 0.5) * (/ribbon|foil/.test(n) ? 5 : 2.4), s: ow * big * (0.75 + Math.random() * 0.5), sway: Math.random() * 6, ribbon: /ribbon/.test(n) });
    }
    function drawParts(dt, ow, oh) {
      const dpr = cv._dpr || 1, CW = cv.width / dpr, CH = cv.height / dpr;
      const ox = ow * 0.6, oy = oh * 2.6; // object origin inside the canvas
      cx2.setTransform(dpr, 0, 0, dpr, 0, 0); cx2.clearRect(0, 0, CW, CH);
      const my0 = S.mb.y0 / 100 * oh, myMid = (S.mb.y0 + S.mb.y1) / 200 * oh;
      // stream of nectar / honey while pouring
      const pouring = S.stream && Q1 > 0.02 && Q1 < 0.995 && Q2 <= 0;
      if (pouring || (S.stream && streamA > 0.01)) {
        streamA = lerp(streamA, pouring ? 1 : 0, Math.min(1, dt * 6));
        const mcx = (S.mb.x0 + S.mb.x1) / 200 * ow + ox, t0 = performance.now() / 1000;
        const g = cx2.createLinearGradient(0, 0, 0, oy + myMid);
        g.addColorStop(0, S.stream[0]); g.addColorStop(1, S.stream[1]);
        cx2.save(); cx2.globalAlpha = 0.85 * streamA; cx2.fillStyle = g; cx2.beginPath();
        const wid = ow * 0.035;
        for (let y = 0; y <= oy + myMid; y += 8) { const x = mcx + Math.sin(y * 0.03 + t0 * 6) * wid * 0.35; cx2.lineTo(x - wid * (0.6 + 0.4 * y / (oy + myMid)), y); }
        for (let y = oy + myMid; y >= 0; y -= 8) { const x = mcx + Math.sin(y * 0.03 + t0 * 6) * wid * 0.35; cx2.lineTo(x + wid * (0.6 + 0.4 * y / (oy + myMid)), y); }
        cx2.fill();
        cx2.globalAlpha = 0.35 * streamA; cx2.fillStyle = '#fff'; cx2.fillRect(mcx - wid * 0.15, 0, wid * 0.18, oy + myMid);
        cx2.restore();
      }
      if (!parts.length) return;
      cx2.save();
      cx2.beginPath(); cx2.rect(0, 0, CW, oy + my0 + 1);
      S.mouth.forEach(([x, y], i) => { const px = ox + x / 100 * ow, py = oy + y / 100 * oh; if (i) cx2.lineTo(px, py); else cx2.moveTo(px, py); });
      cx2.closePath(); cx2.clip();
      parts = parts.filter((p) => p.y < myMid + oh * 0.04);
      for (const p of parts) {
        p.vy += 520 * dt * (p.ribbon ? 0.45 : 1); p.vy = Math.min(p.vy, p.ribbon ? 260 : 700);
        p.x += (p.vx + Math.sin(performance.now() / 300 + p.sway) * (p.ribbon ? 40 : 14)) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        const im = sprites[p.n]; if (!im || !im.complete) continue;
        const s = p.s, k = s / Math.max(im.width, im.height);
        cx2.save(); cx2.translate(ox + p.x, oy + p.y); cx2.rotate(p.r);
        cx2.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
        cx2.restore();
      }
      cx2.restore();
    }
    let streamA = 0;

    // ---------- per-frame layout ----------
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (lenis) lenis.raf(now);
      const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      // intro: lid lifts open
      if (!introDone) {
        introT += dt;
        lidO = REDUCE ? 1 : eio(seg(introT, 0.35, 2.1));
        if (lidO >= 1) { introDone = true; if (lenis) lenis.start(); scroller.classList.remove('locked'); $('#ssSwipe').classList.add('show'); }
      }
      // timed steps
      if (anim) {
        const p = clamp((now - anim.t0) / anim.d, 0, 1), v = lerp(anim.from, anim.to, p);
        if (anim.name === 'P3') P3 = v; else P4 = v;
        if (p >= 1) { if (anim.name === 'P3' && anim.to === 0) { if (lenis) lenis.start(); scroller.classList.remove('locked'); } anim = null; }
      }
      const s = sc(), top2 = H - s, top3 = H + H2 - s;
      if (state === 3 && s >= MAXA - 2 && Math.abs(lenis ? lenis.velocity : 0) < 0.5) { if (!bottomSince) bottomSince = now; } else bottomSince = 0;
      // scroll-triggered beats
      const want1 = top2 < 0.5 * H, want2 = top3 < 0.45 * H;
      if (introDone) {
        if (want1 && Q1 < 1 && Q2 <= 0) Q1 += dt / (REDUCE ? 0.3 : 1.9);
        if (!want1 && Q2 <= 0 && Q1 > 0) Q1 -= dt / (1.9 * 0.6);
        if (want2 && Q1 >= 1 && Q2 < 1) Q2 += dt / (REDUCE ? 0.3 : 1.0);
        if (!want2 && Q2 > 0 && P3 <= 0) Q2 -= dt / (1.0 * 0.6);
        Q1 = clamp(Q1, 0, 1); Q2 = clamp(Q2, 0, 1);
      }
      // spawn ingredients while a beat is moving forward
      const pour1 = want1 && Q1 > 0 && Q1 < 1 && Q2 <= 0, pour2 = want2 && Q2 > 0 && Q2 < 1;
      if ((pour1 || pour2) && !REDUCE) { spawnAcc += dt * (pour1 ? 9 : 14); while (spawnAcc > 1) { spawnAcc--; spawn(pour1 ? 0 : 1); } }
      const c = eio(seg(P3, 0, 0.38));
      // panels
      const put = (n, y, vis) => { n.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; n.style.visibility = vis ? 'visible' : 'hidden'; };
      put(B[0], -s, s < H); put(T[0], -s, s < H);
      put(B[1], top2, top2 < H && top2 > -H2); put(T[1], top2, top2 < H && top2 > -H2);
      put(B[2], top3 + c * H, top3 < H && c < 1); put(T[2], top3 + c * H, top3 < H && c < 1);
      put(B[3], -H + c * H, c > 0); put(T[3], -H + c * H, c > 0);
      // section 4 → 5 text exchange
      const xo = seg(P4, 0, 0.15), xi = seg(P4, 0.09, 0.2), yy = ss(seg(P4, 0.92, 1));
      g4.style.opacity = (1 - ss(xo)).toFixed(3); g4.style.transform = `translateY(${(-xo * xo * H * 0.3).toFixed(1)}px)`;
      g5.style.opacity = ss(xi).toFixed(3); g5.style.transform = `translateY(${((1 - eo3(xi)) * H * 0.06).toFixed(1)}px)`; g5.style.visibility = xi > 0 ? 'visible' : 'hidden';
      h5a.style.opacity = (1 - yy).toFixed(3); h5b.style.opacity = yy.toFixed(3);
      // nav colour (instant switch)
      const navDark = c * H > NAVH * 0.5;
      nav.dataset.tone = navDark ? 'dark' : (top3 < NAVH ? 'c3' : 'c1');
      root.dataset.tone = navDark ? 'dark' : (top3 < H * 0.5 ? 'c3' : top2 < H * 0.5 ? 'c2' : 'c1');
      // object placement
      const ow = objW(), oh = ow / S.ratio, m = eio(seg(P4, 0.2, 0.58));
      const ax = W * 0.5, ay = H * 0.525, px = W * 0.5, py = H * 0.555;
      const ocx = lerp(ax, px, m), ocy = lerp(ay, py, m), osc = lerp(1, 0.9, m);
      const fin = eio(seg(P4, 0.63, 0.9));
      let rot = 0;
      if (S.finale === 'tilt') rot = -24 * fin;
      obj.style.width = ow + 'px'; obj.style.height = oh + 'px';
      obj.style.transform = `translate3d(${(ocx - ow / 2).toFixed(1)}px,${(ocy - oh / 2).toFixed(1)}px,0) scale(${osc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
      obj.style.filter = c > 0.001 ? `brightness(${(1 - 0.28 * c).toFixed(3)}) saturate(${(1 - 0.15 * c).toFixed(3)})` : '';
      // lid: open during intro → closes during P3 (0.38 → 1) → finale
      const close = eio(seg(P3, 0.38, 1));
      let o = lidO * (1 - close);
      const L = S.lift;
      let ly = L.y * oh * o, lx = L.x * ow * o, lr = L.r * o, lop = 1, lrx = L.hinge ? 62 * o : 0;
      if (S.finale === 'split' || S.finale === 'lift') { ly += -oh * (S.finale === 'lift' ? 1.05 : 0.6) * fin; lr += (S.finale === 'lift' ? 10 : -14) * fin; lop = 1 - seg(fin, 0.35, 1); }
      if (S.finale === 'hinge') lrx = Math.max(lrx, 74 * fin);
      if (S.finale === 'tilt') { ly += -oh * 0.5 * fin; lx += ow * 0.35 * fin; lr += 30 * fin; lop = 1 - seg(fin, 0.5, 1); }
      lid.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0) ${lrx ? `perspective(${(oh * 3).toFixed(0)}px) rotateX(${lrx.toFixed(2)}deg) ` : ''}rotate(${lr.toFixed(2)}deg)`;
      lid.style.opacity = lop.toFixed(3);
      if (S.finale === 'split') {
        bodyL.style.transform = `translate3d(${(-ow * 0.3 * fin).toFixed(1)}px,${(oh * 0.02 * fin).toFixed(1)}px,0) rotate(${(-16 * fin).toFixed(2)}deg)`;
        bodyR.style.transform = `translate3d(${(ow * 0.3 * fin).toFixed(1)}px,${(oh * 0.02 * fin).toFixed(1)}px,0) rotate(${(16 * fin).toFixed(2)}deg)`;
      } else { bodyL.style.transform = ''; bodyR.style.transform = ''; }
      const open = Math.max(o, S.finale === 'tilt' ? fin : 0, S.finale !== 'split' ? fin : 0);
      mouth.style.opacity = clamp(open * 1.4, 0, 1).toFixed(3);
      fill.style.opacity = clamp(Q1 * 0.55 + Q2 * 0.35, 0, 0.9).toFixed(3);
      fill.style.background = `radial-gradient(70% 90% at 50% 60%, ${S.fill}, color-mix(in srgb, ${S.fill} 55%, #000))`;
      // card reveal
      const cr = S.finale === 'split' ? fin : seg(fin, 0.2, 1);
      card.style.opacity = clamp(cr * 1.6, 0, 1).toFixed(3);
      const cardRise = S.finale === 'split' ? -0.12 : S.finale === 'tilt' ? -0.85 : -0.78;
      const cardX = S.finale === 'tilt' ? 0.26 : 0;
      card.style.transform = `translate(-50%,-50%) translate3d(${(ow * cardX * cr).toFixed(1)}px,${(oh * cardRise * eo3(cr)).toFixed(1)}px,0) rotate(${(S.finale === 'tilt' ? 24 * cr : 0).toFixed(2)}deg) scale(${(0.55 + 0.55 * eo3(cr)).toFixed(3)})`;
      card.style.zIndex = cr > 0.35 || S.finale === 'split' ? 6 : 2;
      beams.style.opacity = (S.finale === 'lift' || S.finale === 'hinge' ? seg(fin, 0.1, 0.6) : S.finale === 'split' ? seg(fin, 0.2, 0.8) * 0.7 : seg(fin, 0.2, 0.8) * 0.6).toFixed(3);
      beams.style.transform = `translate3d(${(ocx).toFixed(1)}px,${(ocy - oh * 0.2).toFixed(1)}px,0) translate(-50%,-50%) rotate(${(now / 80 % 360).toFixed(1)}deg)`;
      if (fin > 0.25 && !finaleFx) { finaleFx = true; const r2 = device.getBoundingClientRect(); Fx.burst(ocx, ocy - oh * 0.2); Music.chimeOnce(); }
      if (fin < 0.05) finaleFx = false;
      // platter & floor shadow
      const pw = ow * 1.5, ph = pw * 0.3;
      platter.style.width = pw + 'px'; platter.style.height = ph + 'px';
      platter.style.transform = `translate3d(${(px - pw / 2).toFixed(1)}px,${(lerp(H + ph, py + oh * 0.9 * 0.42, m) - ph / 2).toFixed(1)}px,0)`;
      platter.style.opacity = seg(P4, 0.15, 0.3).toFixed(3);
      shadow.style.width = ow * 1.1 + 'px'; shadow.style.height = ow * 0.22 + 'px';
      shadow.style.transform = `translate3d(${(ocx - ow * 0.55).toFixed(1)}px,${(ocy + oh * 0.43).toFixed(1)}px,0)`;
      shadow.style.opacity = (1 - m).toFixed(3);
      // ingredients canvas follows the object
      cv.style.width = ow * 2.2 + 'px'; cv.style.height = oh * 3.6 + 'px';
      cv.style.left = -ow * 0.6 + 'px'; cv.style.top = -oh * 2.6 + 'px';
      drawParts(dt, ow, oh);
      $('#ssChat').classList.toggle('light', root.dataset.tone === 'c2' || root.dataset.tone === 'dark');
      $('#ssSwipe').classList.toggle('show', introDone && s < 10 && state === 3);
    }

    function restart() {
      state = 3; Q1 = 0; Q2 = 0; P3 = 0; P4 = 0; anim = null; introT = 0; introDone = false; lidO = 0; parts = []; finaleFx = false; streamA = 0;
      if (lenis) { lenis.scrollTo(0, { immediate: true, force: true }); lenis.stop(); } else scroller.scrollTop = 0;
      scroller.classList.add('locked');
    }
    function start() {
      setup();
      root.hidden = false; active = true; document.body.classList.add('ss-on');
      measure(); renderText();
      if (!lenis && window.Lenis) {
        lenis = new window.Lenis({ wrapper: scroller, content: spacer, duration: 1.25, easing: (t2) => Math.min(1, 1.001 - Math.pow(2, -10 * t2)), smoothWheel: true, wheelMultiplier: 1, autoRaf: false });
      }
      restart();
      last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    function stop() {
      active = false; cancelAnimationFrame(raf); raf = 0; root.hidden = true; document.body.classList.remove('ss-on');
      closeSheet(true); closeMenu();
      if (lenis) { lenis.destroy(); lenis = null; }
    }
    new ResizeObserver(() => { if (active) measure(); }).observe(device);
    return { start, stop, renderText, restart, get active() { return active; }, get key() { return key; } };
  })();

  function syncStory() {
    if (isStory()) {
      opened = true; document.body.classList.add('opened'); intro.hidden = true;
      if (!SS.active || SS.key !== cfg.template) SS.start(); else SS.renderText();
      $('[data-ss-act="designs"]').hidden = isGuest;
      $('#ssCustomize span').textContent = isGuest ? 'Use This Design' : 'Customize';
    } else if (SS.active) SS.stop();
  }

  // ---------------------------------------------------------
  // Boot
  // ---------------------------------------------------------
  async function loadConfig() {
    let raw = null;
    isGuest = false;
    const m = location.hash.match(/[#&]i=([^&]+)/);
    if (m) {
      try { raw = await decodeCfg(m[1]); if (raw && typeof raw === 'object') raw.fromLink = true; isGuest = true; }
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
