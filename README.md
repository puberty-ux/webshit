# BS CARD — Riad wedding invitation

A single premium digital wedding invitation in Persian (فارسی) and English, built with plain HTML, CSS and JavaScript. It needs no server, no build step and no framework, so it works on GitHub Pages or any static host.

**Live:** https://puberty-ux.github.io/webshit/

The design is a white Moroccan riad, with:

- an embossed ivory envelope and a pearl wax seal that you tap or drag to crack open
- ivory silk curtains, a champagne chandelier, palms and a white palace
- white flowers and soft daylight

The sections sit one under another and scroll down like a normal web page. In Persian the text reads right-to-left.

## For a new customer: edit one file

Everything about the couple lives in **`wedding-data.js`**. You never need to touch the HTML, CSS or JavaScript.

1. Open `wedding-data.js`.
2. Change the values:
   - names
   - Persian and English texts
   - date and time
   - venue and map link
   - photos
   - music
   - programme
   - dress code
   - RSVP phone number
3. Save the file and open `index.html` in a browser to preview it.
4. Publish by uploading or committing the files to GitHub. GitHub Pages updates in about a minute.

Each field in the file has a comment that says what it does and how to write it.

Rules that keep the file working:

- Text goes between quotes.
- Every line inside `{ }` ends with a comma.
- Dates are written `YYYY-MM-DD`.
- Times are written `HH:MM` (24-hour clock).

If the file has a typing mistake, the page shows a short message instead of breaking. The browser console says which value is wrong.

### Photos and music

- Put the customer's photos in `assets/photos/` and list them under `photos.gallery`. Use `gallery: []` to hide the gallery page.
- `photos.hero` replaces the palace drawing behind the names. A wide picture works best.
- `venue.photo` is the picture inside the arched window on the venue page.
- To use a song, put an `.mp3` in `assets/music/` and set `music.source`. Leave it as `''` to play the built-in soft oud melody, which needs no file.
- `music.enabled: false` hides the music button.

### Handy links

- `index.html?lang=en` opens the invitation in English first. `?lang=fa` opens it in Persian.
- `index.html?guest=Ali` writes "For Ali" (تقدیم به Ali) on the envelope. You can send each guest a personal link this way.

The language a guest picks is remembered on their device.

## Persian dates and numbers

With `calendarType: 'solar'`, Persian dates use the solar calendar. `solarMonthNames` chooses the month names:

- `'afghan'` gives حمل، ثور…
- `'iranian'` gives فروردین، اردیبهشت…

The Gregorian date can also be shown on the save-the-date card. All numbers in Persian use Persian digits (۰۱۲۳…).

Fonts:

- Persian: Noto Nastaliq Urdu for names and headings, Vazirmatn for reading text.
- English: Pinyon Script, Cormorant Garamond and Jost.

## RSVP: what it really does (please read)

This is a static website, so there is **no server and no database**. Guests' replies are **not** stored online.

1. A guest fills in the form. Their reply is saved only in **their own browser** (localStorage).
2. The guest taps **WhatsApp**, **SMS** or **email**. That opens their own app with the reply already written, addressed to the number or address in `wedding-data.js`.
3. The couple receives replies **only** through those messages.

The page tells guests this clearly. The "replies saved on this device" list and the CSV download only show replies made on that same phone or computer. The couple cannot see them anywhere else.

If you later want replies collected in one place, you would need a form service or a backend. Supabase or Google Forms are examples.

## Files

```
index.html         page structure (no customer content)
wedding-data.js    ALL customer content: edit this
app.js             logic: language, dates, envelope, pages, countdown, scratch card, map, gallery, music, RSVP
styles.css         look: palette, fonts, layout, animations, RTL
assets/images/     the Riad artwork in white / ivory / champagne
assets/photos/     gallery photos (sample photos included)
assets/music/      optional song files
assets/source/     the original blush/sepia Riad artwork (not loaded, for reference)
```

`wedding-data.js` must be loaded before `app.js`. This is already set in `index.html`.

## Backup of the old multi-design version

The previous VowCraft version, with eight designs, the builder and the Walima page, is saved on the branch **`backup/vowcraft-before-bs-card`**:
https://github.com/puberty-ux/webshit/tree/backup/vowcraft-before-bs-card
