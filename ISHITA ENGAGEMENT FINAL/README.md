# Ishita & Rahul — Engagement Invitation

A scroll-driven story: **Vadodara station → Pizza by Engineer's → Garba → Engagement**, then the invitation, a countdown, and a tap-to-scatter memory finale.
Plain HTML + CSS + JS. GSAP, ScrollTrigger and Lenis load from a CDN (no install, no build step).

## 1. Folder layout (put it in VS Code exactly like this)

```
engagement-invite/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── main.js
└── assets/
    ├── scene1-station.webp      ← Vadodara station / Golden Temple train
    ├── scene2-cafe.webp         ← Pizza by Engineer's café
    ├── scene3-garba.webp        ← Garba
    └── scene4-engaged.webp      ← Engagement / ring exchange
```

The four `.webp` files here are your four reference images, already converted (1536×1024).
You can swap in your final generated images later — just keep the same file names.

## 2. Run it

1. Install the **Live Server** extension in VS Code.
2. Right-click `index.html` → **Open with Live Server**.
3. Test on your phone: connect it to the same Wi-Fi and open `http://<your-computer-ip>:5500`.

(Opening `index.html` by double-click also works, but Live Server reloads as you edit.)

## 3. Images — what to add and how many

**Required: 4 images** (the four above).

| Setting | Recommendation |
|---|---|
| Ratio | **3:2 landscape** (1536×1024 or 2400×1600) |
| Format | `.webp`, quality ~85, **under ~300 KB each** |
| Keep important things | inside the **middle 85% horizontally** — phones show a slightly cropped card |
| Avoid | text near the very edges (it can get cropped on narrow screens) |

If your new images are `.png` / `.jpg`, either convert them to `.webp` (squoosh.app) or change the extension in `index.html` (search for `scene1-station`, etc.).

**Optional: 4 portrait images (9:16, e.g. 1080×1920)** for a full-screen phone experience.
1. Name them `scene1-station-m.webp`, `scene2-cafe-m.webp`, `scene3-garba-m.webp`, `scene4-engaged-m.webp` and put them in `assets/`.
2. In `js/main.js` set `usePortraitImages: true`.

Without them, phones show each scene as a feathered 4:3 card over a blurred copy of itself — nothing important gets cropped, so this is a perfectly good default.

**Cut-out characters (later / "maybe")**: not needed now. When you have transparent PNGs of Ishita and Rahul, they can pop up from behind the scenery like in the reference reel. Tell me and I'll add a layer for them.

## 4. Things to edit (all in `js/main.js`, top of the file → `CONFIG`)

| Setting | What it does |
|---|---|
| `rsvpPhone` | **Add your WhatsApp number** (`'919876543210'` = country code + number, no `+`). Empty = the RSVP button stays hidden. |
| `rsvpMessage` | The pre-filled WhatsApp message. |
| `eventStart`, `durationHours` | Drives the countdown and the calendar file (default: 20 Dec 2026, 9:00 AM IST, 4 h). |
| `mapsQuery` | What Google Maps searches for. Paste the exact venue name/address for best results. |
| `scrollScreens` | How long the story scroll feels (default `6`). Lower = faster, higher = slower. |
| `petals` | `false` turns the falling leaves/petals off. |

Text (names, captions, dress code, footer) is plain HTML in `index.html`.
Colours are variables at the top of `css/style.css` (`--sage`, `--ivory`, `--gold`, `--blush`).

## 5. The transitions

| Moment | Effect | Where |
|---|---|---|
| Opening | Names rise letter-by-letter, gold shimmer sweeps across | `playIntro()` |
| Station → Café | Café **rises from below** with a glowing gold edge; the station pushes away at a different speed (parallax) | `Transition 1` in `initTimeline()` |
| Café → Garba | An **arch opens like a doorway** and widens to fill the screen | `applyArch()` |
| Garba → Engagement | A **circle blooms outward from the "Engaged" hoop** with a gold ring on its edge | `applyCircle()` |
| Story → Invitation | Everything softly dissolves into the ivory invitation | `veil` |
| Phone view | Soft "echo" crops of each picture above and below the card, drifting in opposite directions as you scroll | `echoes` in `initTimeline()`, `.echo` in `style.css` |
| Throughout | Falling sage leaves, blush petals and gold dust; petal bursts at the transitions | `initPetals()` |
| Finale | Tap the orb — four polaroids scatter out; tap again to gather them | `initMemory()` |

To retime anything, change the numbers in the `tl.fromTo(..., 2.4)` lines (the last number is the start time in a 12-unit timeline).

## 6. Works on every device — how

- **Mobile-first**: every size uses `clamp()` and `dvh`, so text and layouts scale from small phones to large desktops.
- **Any screen shape**: wide screens crop pictures edge-to-edge; tall (phone/tablet-portrait) screens show a feathered 4:3 card so nothing important is cut off.
- **Touch and mouse**: native touch scrolling on phones, smooth scrolling (Lenis) with a mouse/trackpad. Chapter dots on the right jump between scenes.
- **Light on phones**: fewer petals on small screens, device-pixel-ratio capped at 2, images lazy-load below the story.
- **Safe areas**: respects iPhone notch and home bar.
- **Fallback**: if someone has "Reduce motion" turned on, or the CDN can't load, they get a calm stacked page with the same content (no broken page).

Tested in Chromium at 1440×900, 768×1024, 390×844 and 844×390: no horizontal scrolling, no JavaScript errors.
**Please also check on your own phone** (Safari on iPhone and Chrome on Android) before sharing.

## 7. Before you share it

1. Add your WhatsApp number (`rsvpPhone`).
2. Replace the images with your final ones (same file names).
3. Deploy: drag the whole folder onto **netlify.com/drop** (free) — you get a link to send on WhatsApp.
4. After deploying, set `og:image` in `index.html` to the full `https://…/assets/scene4-engaged.webp` URL so WhatsApp shows a preview picture.
5. Add background music later: tell me and I'll add a small mute/unmute button (browsers only allow music after a tap).