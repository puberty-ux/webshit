# VowCraft 💌

Interactive digital wedding invitations that feel like a luxury mobile story — made with plain HTML, CSS and JavaScript. No server, no build step, no accounts.

## Three designs

Tap **Designs** (top right) to switch between them with a smooth animated transition:

- **Atelier** — cream cotton-paper envelope with an ivory wax seal, watercolour greenery and a gold chandelier, a long garden table, a framed countdown and the day's schedule in an olive-green arch.
- **Riad** — blush envelope with embossed flowers and a gold wax seal, curtains, chandelier, palms and a palace in warm sepia, a Moroccan arch with *Bismillah*, and a French-style RSVP.
- **Classic** — linen envelope, arched photo with painted greenery and four colour themes.

## What's inside

- **Wax-seal envelope opening** — a textured linen envelope with an embossed wax seal. Tap the seal or drag it to crack it open; the flap lifts with a warm golden glow. (Curtain and crest openings are still available.)
- **Language switcher** — EN / FR / AR (and Urdu) buttons in the corner, plus a music on/off button
- **Photo hero** — an arched venue photo framed with greenery and flowers (or a chandelier), with the couple's names, date and venue
- **Scratch-to-reveal card** — scratch the gold foil with a finger or mouse (or tap "Reveal the date"), then confetti and a **Save to calendar (.ics)** button
- **Live countdown** — days, hours, minutes and seconds
- **Wedding-day schedule** — times, titles and short descriptions, grouped by day with ornamental dividers
- **Venue** — venue photo, address, map, **Get directions** (Apple Maps on iPhone, Google Maps elsewhere) and **Add to calendar**
- **Dress code** — overall style, separate notes for ladies and gentlemen, and round colour-palette swatches
- **RSVP** — name, attendance and number of guests with friendly error messages; replies are saved in the guest's browser and sent to you by WhatsApp, SMS or email in one tap; export replies as CSV
- **4 themes** — Botanical Sage & Gold, Warm Courtyard & Cream, Royal Ivory & Olive, Midnight Navy & Champagne
- **English, French, Arabic and Urdu** with right-to-left layout
- **Ambient music** generated live in the browser (no audio files)

## Make your own invitation

1. Open the site and tap **Customize**.
2. Edit the design, names, date, events, venue and RSVP details — the preview updates as you type.
3. Go to the **Share** tab and tap **Copy share link**. The whole invitation is packed inside that link, so you can send it on WhatsApp straight away.

Your edits are saved in your browser automatically. Use **Download .json** to back up a design and **Load .json** to bring it back.

## Put it online with GitHub Pages

1. In this repository on GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Pick the **main** branch and the **/ (root)** folder, then **Save**.
4. After a minute or two your site is live at `https://<your-username>.github.io/<repo-name>/`.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page structure: the invitation and the builder |
| `styles.css` | Themes, layout and animations |
| `app.js` | Everything interactive: scratch card, countdown, music, RSVP, builder, share links |

## Artwork credits

The painted artwork in `assets/tpl/` (chandeliers, curtains, palm, eucalyptus and olive branches, gowns, tuxedo, wax seal, palace and table scenes, embossed pattern) comes from [Pixabay](https://pixabay.com) under the free Pixabay Content License, recoloured and given a soft watercolour finish for VowCraft. Paper textures are generated.

## Photo credits

The sample photos in `assets/photos/` are free to use under the [Unsplash License](https://unsplash.com/license):

| File | Photographer |
| --- | --- |
| `evening.webp` | [Junior REIS](https://unsplash.com/@juniorreisfoto) |
| `arch.webp` | [Soulseeker – Creative Photography](https://unsplash.com/@soulseekerphoto) |
| `gazebo.webp` | [Jeremy Wong Weddings](https://unsplash.com/photos/gray-and-beige-gazebo-near-green-leafed-tree-K8KiCHh4WU4) |
| `chandelier.webp` | [Steven Van Elk](https://unsplash.com/photos/a-large-open-space-with-a-chandelier-hanging-from-the-ceiling-QRhcFu8CVpE) |
| `garden.webp` | [Jonathan Borba](https://unsplash.com/@jonathanborba) |
| `hall.webp` | [Justin Chien](https://unsplash.com/@justinchien) |

You can replace them with your own photos from the builder by pasting a photo link.
