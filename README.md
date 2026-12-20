# VowCraft 💌

Interactive digital wedding invitations that feel like a luxury mobile story — made with plain HTML, CSS and JavaScript. No server, no build step, no accounts.

## Eight designs

Tap **Designs** (top right) to switch between them with a smooth animated transition:

- **Golestan** — Persian garden: carved tile doors swing open onto an Isfahan reflecting pool inside a tiled pointed arch, a Hafez verse in Nastaliq, sections that stack like cards, a countdown set in eight-point stars, santur-style music and falling pomegranate petals.
- **Solène** — a real 3D blush-linen gift box with a champagne satin bow. Swipe and rose petals and silk curls fall inside; it closes, is set on a travertine platter, then its four walls fold open like a flower and the invitation card rises out to meet you.
- **Vespera** — a black lacquer box with gold edges and an ivory bow, lined in midnight velvet, filled with ivory blossoms and gold leaf; the lid lifts away on black marble.
- **Verbena** — a hand-painted terracotta urn with an olive garland, filled with lemons, figs and rosemary; the invitation rises out as a rolled scroll and unrolls in front of you.
- **Cedar** — a carved cedar chest with brass corners and a velvet-lined, hinged lid, filled with wood shavings and herbs.

The four 3D designs are drawn live with WebGL (no photos): every lid, wall, ribbon and petal moves like the real thing, with soft shadows and lighting. One swipe anywhere on the screen (or a mouse-wheel push, an arrow key, the arrow on the right or the dots at the bottom) moves to the next scene, and swiping down plays it backwards. The object always sits in the space between the headline and the text, on any screen size. Slow phones automatically get a lighter version, and phones without WebGL see a simple card instead.
- **Atelier** — cream cotton-paper envelope with an ivory wax seal, watercolour greenery and a gold chandelier, a long garden table, a framed countdown and the day's schedule in an olive-green arch.
- **Riad** — blush envelope with embossed flowers and a gold wax seal, curtains, chandelier, palms and a palace in warm sepia, a Moroccan arch with *Bismillah*, and a French-style RSVP.
- **Classic** — linen envelope, arched photo with painted greenery and four colour themes.

## Winter Walima page

A separate, ready-made invitation lives at **`/walima/`** (also linked as the last card in **Designs**). It's for Zainab & Hamza's Walima, Saturday 23 January 2027 at Snowpine Lodge, Paghman.

- **Envelope:** a full-screen, four-flap white envelope with embossed lace reliefs and a white-and-gold wax seal (Z&H). Tap the seal: the creases shimmer gold, the top flap folds up with the seal, the other flaps part, and warm golden light blooms into the invitation.
- **Hero:** a golden scalloped Moorish arch framing a snowy lodge glowing at a pink-and-lavender sunset, with white winter roses, frosted foliage and hanging lights. The scene has gentle parallax as you scroll.
- **Sections:**
  - "The Date", with day and month cards and a live countdown
  - the formal invitation in a double-lined scalloped arch, with Bismillah
  - the "Wedding Program" timeline, with gold line drawings that draw themselves as you scroll
  - the venue, with an Open in Maps button
  - an RSVP form (name, yes/no, number of guests), saved in the guest's browser
- **Extras:** falling snow and golden dust, and a soft music-box lullaby. The music starts quietly when the seal is tapped and has an on/off button.

All the artwork (scene, flowers, envelope relief, line drawings) is painted in code, so it stays sharp on every screen and needs no image files. Content is plain text in `walima/index.html`, easy to change. Add `#open` to the link to skip the envelope.

## What's inside

- **Wax-seal envelope opening** — a textured linen envelope with an embossed wax seal. Tap the seal or drag it to crack it open; the flap lifts with a warm golden glow. (Curtain and crest openings are still available.)
- **Language switcher** — EN / FR / AR / FA (and Urdu) buttons in the corner, plus a music on/off button
- **Photo hero** — an arched venue photo framed with greenery and flowers (or a chandelier), with the couple's names, date and venue
- **Scratch-to-reveal card** — scratch the gold foil with a finger or mouse (or tap "Reveal the date"), then confetti and a **Save to calendar (.ics)** button
- **Live countdown** — days, hours, minutes and seconds
- **Wedding-day schedule** — times, titles and short descriptions, grouped by day with ornamental dividers
- **Venue** — venue photo, address, map, **Get directions** (Apple Maps on iPhone, Google Maps elsewhere) and **Add to calendar**
- **Dress code** — overall style, separate notes for ladies and gentlemen, and round colour-palette swatches
- **RSVP** — name, attendance and number of guests with friendly error messages; replies are saved in the guest's browser and sent to you by WhatsApp, SMS or email in one tap; export replies as CSV
- **4 themes** — Botanical Sage & Gold, Warm Courtyard & Cream, Royal Ivory & Olive, Midnight Navy & Champagne
- **English, French, Arabic, Persian (Dari) and Urdu** with right-to-left layout — Persian uses the Nastaliq calligraphic font for names and headings, Vazirmatn for small text, Persian digits and the Afghan solar calendar (Hamal, Sawr …)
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
| `assets/story3d.js` | The 3D gift box, lacquer box, urn and cedar chest, their ingredients and the rising card (loaded only for those designs) |

## Artwork credits

The 3D boxes, urn and chest are modelled in code, and their linen, lacquer, wood, terracotta and velvet textures are painted in code too. The blossom and rosemary cut-outs and the stone, marble, slate and ink textures in `assets/story/`, and the Persian tiles, Isfahan garden and pomegranate in `assets/golestan/`, come from [Pixabay](https://pixabay.com) under the Pixabay Content License, colour-matched for VowCraft.

The 3D designs use [three.js](https://threejs.org) r160 (MIT License), saved in `assets/vendor/three/`.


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
