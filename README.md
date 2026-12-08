# VowCraft 💌

Interactive digital wedding invitations that feel like a luxury mobile story — made with plain HTML, CSS and JavaScript. No server, no build step, no accounts.

## What's inside

- **Opening animation** — curtains part (or a crest seal opens) with a "Tap to open" button
- **Couple & blessing** — names in a script font, parents' lines, welcome note and an illustration that draws itself
- **Scratch-to-reveal card** — scratch the gold foil with a finger or mouse (or tap "Reveal the date"), then confetti and a **Save to calendar (.ics)** button
- **Live countdown** — days, hours, minutes and seconds
- **Program timeline** — pre-wedding events (Mehendi, Haldi…) and main events with dress-code badges
- **Venue map** — OpenStreetMap / Google Maps embed and an "Open in Maps" button
- **RSVP** — saved in the guest's browser and sent to you by WhatsApp, SMS or email in one tap; export replies as CSV
- **4 themes** — Botanical Sage & Gold, Warm Courtyard & Cream, Royal Ivory & Olive, Midnight Navy & Champagne
- **English, Arabic and Urdu** with right-to-left layout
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
