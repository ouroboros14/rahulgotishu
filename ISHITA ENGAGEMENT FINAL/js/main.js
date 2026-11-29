/* ==========================================================================
   Ishita & Rahul — Engagement Invitation
   Plain JavaScript + GSAP / ScrollTrigger / Lenis (loaded from CDN in index.html)

   FILE MAP
     1. CONFIG ........ the things you will most likely want to edit
     2. Helpers
     3. Boot + loader
     4. Journey ....... the 4-scene pinned scroll timeline + transitions
     5. Petal canvas .. falling leaves, petals, gold dust
     6. Invitation .... reveals, countdown, calendar, map, RSVP
     7. Memory ........ tap-to-scatter polaroids

   LANDSCAPE vs PORTRAIT
     Screens narrower than 17:20 (width/height < 0.85 — phones and tablets held upright) are "portrait".
     • index.html swaps scenes 2–4 to their *-m.webp pictures with <source media="(max-aspect-ratio: 17/20)">
     • scene 1 shows only two strips on portrait (scene1-strip1-m.webp and scene1-strip3-m.webp)
     • scene 3's couple cut-out also swaps to scene3-couple-m.webp (same <source media> trick)
     • this file picks the portrait scroll timing for scene 1, the portrait couple size/position
       (CUTOUT_PORTRAIT) and the portrait "Engaged" hoop position (HOOP_PORTRAIT)
     • if the screen flips between portrait and landscape (rotating a phone, resizing a window)
       the page reloads once so everything is measured fresh.
     All three places use the same ratio — keep them in sync (PORTRAIT_Q below).
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. CONFIG
     ------------------------------------------------------------------------ */
  const CONFIG = {
    // Event (India Standard Time, UTC+05:30)
    eventStart: '2026-12-20T09:00:00+05:30',
    durationHours: 4,                      // only used for the calendar file end-time
    eventTitle: 'Ishita & Rahul — Engagement',
    venueName: 'Saurashtra Patel Samaj',
    venueAddress: 'Saurashtra Patel Samaj, Dahisar East, Mumbai, Maharashtra, India',
    mapsQuery: 'Saurashtra Patel Samaj, Dahisar East, Mumbai',
    dressCode: 'Shades of White & Pastels',

    // RSVP button. Country code + number, digits only. Example: '919876543210'
    // Leave empty ('') and the RSVP button hides itself.
    rsvpPhone: '',
    rsvpMessage: "Hi! I'd love to join Ishita & Rahul's engagement on 20 December 2026.",

    // How long the story scroll feels.
    unitsPerScreen: 2,      // page time that passes per screen of scrolling (bigger = faster, shorter page)

    // Turn the falling petals off here if you want a calmer page
    petals: true
  };

  /* ------------------------------------------------------------------------
     2. Helpers
     ------------------------------------------------------------------------ */
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const lerp  = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand  = (a, b) => a + Math.random() * (b - a);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const root = document.documentElement;
  let fx = null;      // petal system (set up later)
  let lenis = null;   // smooth scroller (set up later)

  const TOUCH = window.matchMedia('(pointer: coarse)').matches;   // phones & tablets

  /* calls fn(true / false) when an element comes near the screen or leaves it */
  function watchVisible(el, fn, margin = '100px') {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting), { rootMargin: margin }).observe(el);
  }

  /* One definition of "portrait" for the whole page (must match index.html and style.css) */
  const PORTRAIT_Q = '(max-aspect-ratio: 17/20)';
  const portraitMQ = window.matchMedia(PORTRAIT_Q);
  const PORTRAIT = portraitMQ.matches;               // phones & tablets held upright

  /* ------------------------------------------------------------------------
     3. Boot + loader
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', boot);

  const failed0 = img => img.complete && img.naturalWidth === 0;

  function boot() {
    // Features that never need GSAP
    initInviteButtons();
    initCountdown();
    watchOrientation();

    // Tell the page owner (in the browser console, F12) if a picture could not be found
    $$('img').forEach(img => {
      const warn = () => console.error('[invite] Could not load "' + (img.currentSrc || img.getAttribute('src') || '') + '". Check the file name and that it is inside the assets folder.');
      if (failed0(img)) warn(); else img.addEventListener('error', warn);
    });

    const hasLibs = !!(window.gsap && window.ScrollTrigger);
    if (!hasLibs) root.classList.add('no-anim');

    const animated = hasLibs && !root.classList.contains('no-anim');

    if (animated) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
      initSmoothScroll();
      initTimeline();
      initInviteReveals();
      initMemory();
      if (CONFIG.petals) fx = initPetals();
    }

    const loader = $('#loader');
    waitForImages().then(() => {
      if (animated) ScrollTrigger.refresh();
      finishLoading(animated, loader);
    });
  }

  /* If the screen flips between portrait and landscape (phone rotated, window resized across the line),
     the timings, pictures and layout all change — so reload once and start fresh. */
  function watchOrientation() {
    let t = null;
    const onFlip = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (portraitMQ.matches !== PORTRAIT) {
          try { history.scrollRestoration = 'manual'; } catch (e) {}
          window.scrollTo(0, 0);
          location.reload();
        }
      }, 450);
    };
    if (portraitMQ.addEventListener) portraitMQ.addEventListener('change', onFlip);
    else if (portraitMQ.addListener) portraitMQ.addListener(onFlip);   // very old Safari
  }

  function waitForImages() {
    const imgs = $$('.scene__img, .strip__img, .pan__img, .cutout__img');
    // show how far along the pictures are, so a longer first load doesn't look stuck
    const sub = $('.loader__sub');
    let done = 0;
    const decodes = imgs.map(img => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => {
      done++;
      if (sub) sub.textContent = 'Preparing your invitation \u00b7 ' + Math.round(done / imgs.length * 100) + '%';
    }));
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    const minWait = new Promise(r => setTimeout(r, 1500));
    const maxWait = new Promise(r => setTimeout(r, 15000));   // only reached on very slow connections
    return Promise.race([Promise.all([...decodes, fonts, minWait]), maxWait]);
  }

  function finishLoading(animated, loader) {
    if (loader) loader.classList.add('is-done');
    root.classList.remove('is-loading');
    // once the opening animation is over, fetch the gallery photos quietly so they're ready before the first tap
    setTimeout(() => $$('#polaroids img').forEach(img => {
      img.loading = 'eager';
      if (img.decode) img.decode().catch(() => {});
    }), 3000);
    if (!animated) return;
    if (lenis) lenis.start();
    playIntro();
  }

  /* split the two names into letters (for the rise-up intro) */
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = '';
    return [...text].map(c => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      el.appendChild(s);
      return s;
    });
  }

  let introChars = [];
  function prepareIntro() {
    introChars = $$('[data-split]').flatMap(splitChars);
    gsap.set(introChars, { yPercent: 115, opacity: 0 });
    gsap.set(['.hero__eyebrow', '.hero__date', '.hero__names .amp'], { opacity: 0, y: 14 });
    gsap.set('#cue', { autoAlpha: 0 });
  }

  function playIntro() {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to(introChars, { yPercent: 0, opacity: 1, duration: 1.4, stagger: 0.07 }, 0.1)
      .to('.hero__eyebrow', { opacity: 1, y: 0, duration: 1.1 }, 0.3)
      .to('.hero__names .amp', { opacity: 1, y: 0, duration: 1.2 }, 0.8)
      .to('.hero__date', { opacity: 1, y: 0, duration: 1.1 }, 1.2)
      .to('#cue', { autoAlpha: 1, duration: 1 }, 1.8);
    // a soft gold sweep across the first scene
    const sh = $$('.shimmer')[0];
    if (sh) {
      tl.fromTo(sh, { xPercent: -120, autoAlpha: 0 }, { xPercent: 120, autoAlpha: 0.9, duration: 1.8, ease: 'power1.inOut', immediateRender: false }, 0.5)
        .to(sh, { autoAlpha: 0, duration: 0.5 }, 1.8);
    }
  }

  /* ------------------------------------------------------------------------
     Smooth scroll (Lenis) wired into ScrollTrigger
     ------------------------------------------------------------------------ */
  function initSmoothScroll() {
    if (!window.Lenis || TOUCH) return;             // phones keep their own (faster) native scrolling
    lenis = new Lenis({
      duration: 1.1,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });
    lenis.stop();                                   // locked until the loader finishes
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ------------------------------------------------------------------------
     4. JOURNEY — the pinned scroll timeline
        Timeline units are arbitrary; the whole story is TOTAL units long and
        gets stretched across TOTAL / unitsPerScreen screens of scrolling.

          0.0 ─ hero (names); the 3 strips glide left        (scene 1)
          1.2   caption I
          2.4 ▶ TRANSITION 1  station → café  (rise + gold sweep)
          4.4 ─ slow push-in on the couple (scene 2, a single picture); caption II arrives (4.6)
          5.2 + D ▶ TRANSITION 2  café → garba (arch opens); one background, the couple sway on top (scene 3)
          8.0 + D + D3 ▶ TRANSITION 3  garba → engaged (circle blooms from the "Engaged" hoop)
          then caption IV and the ivory veil → invitation.   D, D3 = extra scroll time for scenes 2 and 3 (see below)
     ------------------------------------------------------------------------ */
  /* How the page time is spent (each "unit" is about half a screen of scrolling). */
  const D1 = PORTRAIT ? 4.0 : 3.6;                 // extra scroll time for scene 1 (landscape: three strips; portrait: two strips)
  const D  = 1.4;                                  // extra scroll time for scene 2 (a rest on the couple)
  const D3 = 1.2;                                  // extra scroll time for scene 3 (a rest on the dancing couple)
  const DD = D1 + D;                      // pushes back everything after scene 2 starts
  const E  = D1 + D + D3;                          // pushes back everything after scene 3
  const TOTAL = 12.6 + E;                          // a little extra scroll at the end so the last (longer) caption can be read
  const CHAPTER_AT = [1.7, 4.8 + D1, 7.2 + DD, 10.1 + E];   // where each dot jumps to

  /* Where the "Engaged" hoop sits inside picture 4, as a fraction of the picture (0–1 across, 0–1 down).
     The circle of scene 4 blooms from this point. There is one value per picture:
       HOOP          → the landscape picture (scene4-engaged.webp)
       HOOP_PORTRAIT → the portrait picture  (scene4-engaged-m.webp)  ← tune this to your portrait image */
  const HOOP          = { x: 0.53, y: 0.16 };
  const HOOP_PORTRAIT = { x: 0.50, y: 0.20 };

  /* SCENE 3 — size and position of the dancing couple (the cut-out), as fractions of the screen.
       maxH    → tallest the couple may be (share of screen height)
       maxW    → widest the couple may be (share of screen width)
       bottom  → landscape: gap under the couple (share of screen height)
       centerY → portrait: where the couple's middle sits (0 = top of screen, 1 = bottom). Raise/lower to nudge. */
  const CUTOUT          = { maxH: 0.78, maxW: 0.94, bottom: 0.035 };
  const CUTOUT_PORTRAIT = { maxH: 0.58, maxW: 0.94, centerY: 0.62 };   // sits lower/smaller so the longer caption at the top has room

  // SCENE 1 — landscape: strip 1 holds, slides left to make way for strip 2, which slides left to make way for strip 3.
  //           portrait:  only two strips (1 and 3): strip 1 holds, slides left, strip 3 holds.
  // Each leg = [start, length] in time units: hold (a slow drift across the strip), slide, hold, (slide, hold).
  // Keep the last leg ending at about D1 + 4.2 so the final strip is still drifting while scene 2 rises over it.
  const STRIP_LEGS = PORTRAIT
    ? [[0, 3.4], [3.4, 1.1], [4.5, 3.7]]
    : [[0, 1.8], [1.8, 1.1], [2.9, 1.0], [3.9, 1.1], [5.0, 2.8]];
  const STRIP_BAND  = PORTRAIT ? 0.5 : 0.42;                         // how tall the strip is, as a share of the screen height (1 = fill the whole screen; bigger = softer picture)
  const STRIP_OVERLAP = 0.14;                       // neighbouring strips overlap and dissolve over this share of the screen width (bigger = softer blend)
  const STRIP_MIN_W = 1 + 2 * STRIP_OVERLAP + 0.08; // a strip is never narrower than this many screen-widths (room for the blend on both sides + a little drift)
  // Backup colours for the glow around the strip (top / middle / bottom of each strip) — used only if the page can't read the pictures' colours itself
  const STRIP_TONES = [
    { top: [82, 61, 43],   mid: [88, 57, 43],  bot: [140, 100, 46] },
    { top: [220, 206, 180], mid: [81, 49, 33], bot: [176, 121, 48] },
    { top: [155, 117, 76], mid: [117, 69, 43], bot: [116, 83, 49] }
  ];
  const STRIP_Y     = 0.52;                         // where the strip's middle sits (0 = top of screen, 1 = bottom)

  function initTimeline() {
    const stage  = $('#stage');
    const scenes = $$('.scene');
    // scene 1 is built from several pictures (its "image" is the whole group); scenes 2, 3 and 4 are a single picture each
    const imgs   = scenes.map((s, i) => i === 0 ? $('#strips', s) : $('.scene__img', s));
    // portrait screens show only strips 1 and 3 (the middle one is left out)
    const stripEls = $$('.strip__img', scenes[0]).filter(i => !(PORTRAIT && i.classList.contains('strip__img--mid')));
    const cutout = $('#cutout'), cutoutImg = $('.cutout__img', cutout);
    const caps   = scenes.map(s => $('.scene__cap', s));
    const shim   = $$('.shimmer');
    const wash   = $('#wash');
    const veil   = $('#veil');
    const ring   = $('#ring');
    const edge   = $('#edge');
    const dots   = $$('.dots button');

    prepareIntro();

    /* --- layout measurements (re-done on every resize/refresh) --- */
    const L = { W: 0, H: 0, hoopX: 0, hoopY: 0, strips: [], pts: [] };
    const failed = img => img.complete && img.naturalWidth === 0;
    const natural = img => ({ w: img.naturalWidth || +img.getAttribute('width'), h: img.naturalHeight || +img.getAttribute('height') });

    /* SCENE 1 — the strips sit end to end in one band. The band's height comes from STRIP_BAND, each strip's
       width from its own proportions (so any picture size works), and it never gets narrower than the screen. */
    const bandEl = $('.strips__band', scenes[0]), trackEl = $('.strips__track', scenes[0]);
    const bgCols = $$('.strips__bgcol', scenes[0]), stripsRoot = $('#strips');
    let tones = null;                                          // glow colours, read from the pictures themselves when the browser allows it
    function readTones() {
      if (tones || stripEls.some(failed) || stripEls.some(i => !i.naturalWidth)) return;
      try {
        const cv = document.createElement('canvas'); cv.width = 16; cv.height = 40;
        const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
        tones = stripEls.map(img => {
          g.clearRect(0, 0, 16, 40); g.drawImage(img, 0, 0, 16, 40);
          const d = g.getImageData(0, 0, 16, 40).data;
          const avg = (y0, y1) => { let r = 0, gr = 0, b = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < 16; x++) { const k = (y * 16 + x) * 4; r += d[k]; gr += d[k + 1]; b += d[k + 2]; n++; } return [r / n, gr / n, b / n]; };
          return { top: avg(0, 4), mid: avg(18, 22), bot: avg(36, 40) };
        });
      } catch (e) { tones = null; }                            // e.g. page opened straight from a folder: use the backup colours
    }
    function layoutStrips() {
      const asp = stripEls.map(i => { const n = natural(i); return n.w / n.h; });
      const ov = L.W * STRIP_OVERLAP, last = stripEls.length - 1;
      let hb = Math.max(L.H * STRIP_BAND, (L.W * STRIP_MIN_W) / Math.min(...asp));
      hb = Math.min(hb, L.H);
      const full = hb >= L.H * 0.98;
      stripsRoot.classList.toggle('is-full', full);
      const top = full ? 0 : Math.min(Math.max(L.H * STRIP_Y - hb / 2, 0), L.H - hb);
      const bandH = full ? L.H : hb;
      Object.assign(bandEl.style, { top: top.toFixed(1) + 'px', height: bandH.toFixed(1) + 'px' });
      // strips sit end to end, each overlapping the previous one by `ov`; the overlap is a soft fade-in on the newer strip's left edge
      let x = 0; L.pts = [];
      L.strips = stripEls.map((img, i) => {
        const w = bandH * asp[i];
        Object.assign(img.style, { left: x.toFixed(1) + 'px', width: w.toFixed(1) + 'px' });
        const mask = i ? `linear-gradient(to right, transparent 0, #000 ${ov.toFixed(1)}px)` : 'none';
        img.style.webkitMaskImage = mask; img.style.maskImage = mask;
        // where the view starts / ends while this strip "holds" — kept clear of the blending zones so a resting strip is always clean
        L.pts.push(x + (i ? ov : 0), x + w - L.W - (i < last ? ov : 0));
        x += w - ov;
        return { w };
      });
      trackEl.style.width = (x + ov).toFixed(1) + 'px';
      // colour glow behind the band
      readTones();
      const T = tones || (PORTRAIT ? [STRIP_TONES[0], STRIP_TONES[2]] : STRIP_TONES), rgb = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
      bgCols.forEach((el, i) => {
        el.style.display = i < stripEls.length ? '' : 'none';   // one glow layer per strip shown
        const t = T[i] || T[T.length - 1];
        el.style.background = `linear-gradient(to bottom, ${rgb(t.top, .45)} 0px, ${rgb(t.top)} ${top.toFixed(0)}px, ${rgb(t.mid)} ${(top + bandH / 2).toFixed(0)}px, ${rgb(t.bot)} ${(top + bandH).toFixed(0)}px, ${rgb(t.bot, .3)} ${L.H}px)`;
      });
    }
    const legs = STRIP_LEGS.map(() => ({ v: 0 }));            // progress (0→1) of each leg: hold, slide, hold, slide, hold
    function applyStrips() {
      const p = L.pts; if (!p || p.length < legs.length + 1) return;
      // p = [hold1 start, hold1 end, hold2 start, hold2 end, (hold3 start, hold3 end)]; each leg walks from one point to the next
      let x = p[0];
      for (let i = 0; i < legs.length; i++) x += legs[i].v * (p[i + 1] - p[i]);
      trackEl.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0)`;
      if (bgCols[1] && legs[1]) bgCols[1].style.opacity = legs[1].v.toFixed(3);   // glow colours blend as the strips change
      if (bgCols[2] && legs[3]) bgCols[2].style.opacity = legs[3].v.toFixed(3);
    }

    /* SCENE 3 — the couple cut-out, always centred across the screen.
       Landscape: as tall as fits, resting near the bottom.
       Portrait:  centred vertically too (around CUTOUT_PORTRAIT.centerY), clear of the caption at the top. */
    function layoutCutout() {
      const n = natural(cutoutImg), a = n.w / n.h;
      const c = PORTRAIT ? CUTOUT_PORTRAIT : CUTOUT;
      const h = Math.min(L.H * c.maxH, (L.W * c.maxW) / a), w = h * a;
      const bottom = PORTRAIT
        ? clamp(L.H * (1 - c.centerY) - h / 2, 0, L.H - h)
        : L.H * c.bottom;
      Object.assign(cutout.style, {
        width: w.toFixed(1) + 'px', height: h.toFixed(1) + 'px',
        left: ((L.W - w) / 2).toFixed(1) + 'px', bottom: bottom.toFixed(1) + 'px'
      });
    }
    const applyAll = () => { applyStrips(); };
    function objectPos(img) {
      const p = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      return [isNaN(p[0]) ? 0.5 : p[0], isNaN(p[1]) ? 0.5 : p[1]];
    }
    function measure() {
      L.W = stage.clientWidth;
      L.H = stage.clientHeight;
      layoutStrips();
      layoutCutout();
      // where does the hoop land on screen? (handles cover-crop on any screen shape, and uses the portrait or landscape picture)
      const img = imgs[3], frame = img.closest('.scene__frame');
      const fr = frame.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const nw = img.naturalWidth || (PORTRAIT ? 1024 : 1536), nh = img.naturalHeight || (PORTRAIT ? 1536 : 1024);
      const s = Math.max(fr.width / nw, fr.height / nh);
      const dw = nw * s, dh = nh * s;
      const [ox, oy] = objectPos(img);
      const hoop = PORTRAIT ? HOOP_PORTRAIT : HOOP;
      L.hoopX = (fr.left - sr.left) + (fr.width - dw) * ox + hoop.x * dw;
      L.hoopY = (fr.top  - sr.top)  + (fr.height - dh) * oy + hoop.y * dh;
    }

    /* --- the three reveals, each driven by a number p from 0 → 1 --- */
    const rise = { p: 0 };
    function applyRise() {
      const y = (1 - rise.p) * L.H;
      scenes[1].style.clipPath = `inset(${y.toFixed(1)}px 0px 0px 0px)`;
      // a thin gold glow rides the leading edge of the rising picture
      edge.style.transform = `translateY(${y.toFixed(1)}px)`;
      edge.style.opacity = (rise.p <= 0 || rise.p >= 1) ? 0 : (0.9 * Math.sin(Math.PI * rise.p)).toFixed(3);
    }

    const arch = { p: 0 };
    function applyArch() {
      const { W, H } = L, p = arch.p;
      const a = smooth(0, 0.4, p);               // doorway rises from the floor
      const b = smooth(0.3, 1, p);               // doorway widens to fill the screen
      const top  = lerp(lerp(H, 0.46 * H, a), 0, b);
      const side = lerp(0.36 * W, 0, b);
      const inner = W - side * 2;
      const r = Math.min(inner / 2, H - top) * (1 - smooth(0.82, 1, p));
      scenes[2].style.clipPath =
        `inset(${top.toFixed(1)}px ${side.toFixed(1)}px 0px ${side.toFixed(1)}px round ${r.toFixed(1)}px ${r.toFixed(1)}px 0px 0px)`;
    }

    const circ = { p: 0 };
    function applyCircle() {
      const { W, H, hoopX, hoopY } = L, p = circ.p;
      const rMax = Math.hypot(Math.max(hoopX, W - hoopX), Math.max(hoopY, H - hoopY)) * 1.04;
      const r = rMax * p;
      scenes[3].style.clipPath = `circle(${r.toFixed(1)}px at ${hoopX.toFixed(1)}px ${hoopY.toFixed(1)}px)`;
      // thin gold ring that rides the edge of the circle
      ring.style.width = ring.style.height = `${(r * 2).toFixed(1)}px`;
      ring.style.transform = `translate(${(hoopX - r).toFixed(1)}px, ${(hoopY - r).toFixed(1)}px)`;
      ring.style.opacity = (p <= 0 || p >= 1) ? 0 : (0.95 * (1 - smooth(0.7, 1, p))).toFixed(3);
    }

    /* --- timeline --- */
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '#journey',
        start: 'top top',
        end: () => '+=' + Math.round(window.innerHeight * TOTAL / CONFIG.unitsPerScreen),
        scrub: 0.6,
        pin: '#stage',
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: self => setChapter(self.progress * TOTAL)
      },
      onUpdate: () => cullScenes()               // follows the (smoothed) animation, not the raw scroll
    });

    /* Only draw the scenes that can actually be seen. Each pair is [from, to] in timeline units:
       from the moment a scene starts to appear until the next one has fully covered it. */
    const SHOWN = [
      [-1,       4.2 + D1],
      [2.4 + D1, 7.2 + DD],
      [5.2 + DD, 9.9 + E],
      [8.0 + E,  TOTAL + 1]
    ];
    const MARGIN = 0.15;
    const shown = [];
    let sway = null, journeyOnScreen = true;
    function cullScenes() {
      const t = tl.time();
      scenes.forEach((s, i) => {
        const on = t > SHOWN[i][0] - MARGIN && t < SHOWN[i][1] + MARGIN;
        if (shown[i] !== on) { shown[i] = on; s.style.visibility = on ? '' : 'hidden'; }
      });
      if (sway) sway.paused(!(shown[2] && journeyOnScreen));
    }

    /* helpers that avoid "same property, overlapping tweens" conflicts */
    const pulse = (el, at, peak, up, down) => {
      tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: peak, duration: up, ease: 'power1.out', immediateRender: false }, at);
      tl.fromTo(el, { autoAlpha: peak }, { autoAlpha: 0, duration: down, ease: 'power1.in', immediateRender: false }, at + up);
    };
    const sweep = (el, at, dur = 1.3) => {
      tl.fromTo(el, { xPercent: -120 }, { xPercent: 120, duration: dur, ease: 'power1.inOut', immediateRender: false }, at);
      pulse(el, at, 1, 0.3, dur - 0.3);
    };
    const caption = (i, inAt, outAt) => {
      tl.fromTo(caps[i], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out', immediateRender: false }, inAt);
      if (outAt != null) {
        tl.fromTo(caps[i], { opacity: 1, y: 0 }, { opacity: 0, y: -20, duration: 0.45, ease: 'power2.in', immediateRender: false }, outAt);
      }
    };

    // ── Scene 1: Vadodara — hero names; the strips take turns sliding left ──
    // the strip: holds (slow drift) → slides left → next strip holds → slides left → last strip holds
    STRIP_LEGS.forEach(([t, d], i) => {
      const slide = i % 2 === 1;
      tl.fromTo(legs[i], { v: 0 }, { v: 1, duration: d, ease: slide ? 'power2.inOut' : 'none', onUpdate: applyStrips, immediateRender: false }, t);
    });
    tl.fromTo('#cue', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.35, immediateRender: false }, 0.05);
    tl.fromTo('#hero', { yPercent: 0, opacity: 1 }, { yPercent: -16, opacity: 0, duration: 0.9, ease: 'power2.in', immediateRender: false }, 0.5);
    caption(0, 1.25, 2.1 + D1);                    // stays until just before the café rises over it

    // ── TRANSITION 1: station → café  (scene rises, pictures move at different speeds) ──
    tl.fromTo(imgs[0], { scale: 1, yPercent: 0 }, { scale: 1.2, yPercent: -8, duration: 1.8, ease: 'power1.in', immediateRender: false }, 2.4 + D1);
    tl.fromTo(rise, { p: 0 }, { p: 1, duration: 1.8, ease: 'power2.inOut', onUpdate: applyRise, immediateRender: false }, 2.4 + D1);
    tl.fromTo(imgs[1], { scale: 1.16, yPercent: 6 }, { scale: 1, yPercent: 0, duration: 1.8, ease: 'power2.out', immediateRender: false }, 2.4 + D1);
    sweep(shim[0], 2.7 + D1);
    pulse(wash, 2.6 + D1, 0.55, 0.6, 1.0);
    tl.fromTo(imgs[1], { scale: 1 }, { scale: 1.06, duration: 2.0, immediateRender: false }, 4.4 + D1);
    caption(1, 4.1 + D1, 6.4 + D1);

    // ── TRANSITION 2: café → garba  (an arch opens like a doorway) ──────
    tl.fromTo(arch, { p: 0 }, { p: 1, duration: 2.0, ease: 'power2.inOut', onUpdate: applyArch, immediateRender: false }, 5.2 + DD);
    tl.fromTo(imgs[2], { scale: 1.3 }, { scale: 1, duration: 2.0, ease: 'power2.out', immediateRender: false }, 5.2 + DD);
    tl.fromTo(cutout, { yPercent: 12, scale: 1.12, opacity: 0 }, { yPercent: 0, scale: 1, opacity: 1, duration: 2.0, ease: 'power2.out' }, 5.2 + DD);
    tl.fromTo(imgs[1], { scale: 1.06 }, { scale: 1.14, duration: 2.0, ease: 'power1.in', immediateRender: false }, 5.4 + DD);
    sweep(shim[1], 5.7 + DD);
    pulse(wash, 5.6 + DD, 0.5, 0.6, 1.0);
    tl.call(() => fx && fx.burst(0.5, 0.78, 22), null, 6.0 + DD);
    caption(2, 6.55 + DD, 7.85 + E);

    // ── Scene 3: one garba background (landscape or portrait); the couple sway on top ──
    tl.fromTo(imgs[2], { scale: 1 }, { scale: 1.06, duration: 1.0, immediateRender: false }, 7.2 + DD);
    if (cutoutImg) {                                // a little life: the couple sway gently, all the time
      sway = gsap.to(cutoutImg, { y: -9, rotation: 0.8, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
    }
    watchVisible($('#journey'), on => { journeyOnScreen = on; stage.classList.toggle('is-offscreen', !on); cullScenes(); });

    // ── TRANSITION 3: garba → engaged  (a circle blooms from the "Engaged" hoop) ──
    tl.fromTo(circ, { p: 0 }, { p: 1, duration: 1.9, ease: 'power2.inOut', onUpdate: applyCircle, immediateRender: false }, 8.0 + E);
    tl.fromTo(imgs[3], { scale: 1.35 }, { scale: 1, duration: 1.9, ease: 'power2.out', immediateRender: false }, 8.0 + E);
    tl.fromTo(imgs[2], { scale: 1.06 }, { scale: 1.16, duration: 1.9, ease: 'power1.in', immediateRender: false }, 8.2 + E);
    sweep(shim[2], 8.4 + E);
    pulse(wash, 8.3 + E, 0.6, 0.6, 1.1);
    tl.call(() => fx && fx.burst(0.52, 0.2, 34), null, 8.5 + E);
    tl.fromTo(imgs[3], { scale: 1 }, { scale: 1.05, duration: 1.2, immediateRender: false }, 9.9 + E);
    caption(3, 9.3 + E, 11.35 + E);

    // ── Out: ivory veil carries us into the invitation ───────────────────
    tl.fromTo(veil, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.1, ease: 'power1.inOut', immediateRender: false }, 11.5 + E);
    tl.set({}, {}, TOTAL);                         // pin the timeline to exactly TOTAL units

    /* --- chapter dots (also work as shortcuts) --- */
    var chapter;                               // var: setChapter may be called while the timeline is being created
    function setChapter(t) {
      const idx = t < 3.4 + D1 ? 0 : t < 6.2 + DD ? 1 : t < 9.0 + E ? 2 : 3;
      if (idx === chapter) return;
      chapter = idx;
      dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
    }
    dots.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        const st = tl.scrollTrigger;
        const y = st.start + (CHAPTER_AT[i] / TOTAL) * (st.end - st.start);
        if (lenis) lenis.scrollTo(y, { duration: 1.6 });
        else window.scrollTo({ top: y, behavior: 'smooth' });
      });
    });
    setChapter(0);

    /* --- keep shaped masks correct after any resize --- */
    ScrollTrigger.addEventListener('refreshInit', measure);
    ScrollTrigger.addEventListener('refresh', () => { applyAll(); applyRise(); applyArch(); applyCircle(); });
    measure(); applyAll(); applyRise(); applyArch(); applyCircle(); cullScenes();
    $$('.strip__img, .pan__img, .cutout__img, .scene__img').forEach(img => ['load', 'error'].forEach(ev => img.addEventListener(ev, () => { measure(); applyAll(); })));
    imgs[3].addEventListener('load', () => { measure(); applyCircle(); });
  }

  /* ------------------------------------------------------------------------
     5. PETAL CANVAS — leaves (sand), petals (beige), dust (camel)
     ------------------------------------------------------------------------ */
  function initPetals() {
    const canvas = $('#fx');
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const small = window.innerWidth < 700;
    const COUNT = TOUCH || small ? 10 : 26;
    const FRAME_MS = TOUCH ? 32 : 0;             // phones redraw the petals about 30 times a second
    let waited = 0;
    const items = [];
    const bursts = [];
    let boost = 1, lastY = window.scrollY;

    const COLORS = {
      leaf:  ['#D9C4A5', '#C9AE88', '#E2D0B2', '#B8946A'],
      petal: ['#EADCC8', '#E0C9A9', '#F3E8D8'],
      dust:  ['#DDC09A', '#D4B28A', '#EFDDBF']
    };

    function resize() {
      // phones resize constantly while the address bar slides; don't rebuild the canvas for that
      if (W === window.innerWidth && Math.abs(H - window.innerHeight) < 140) return;
      dpr = Math.min(window.devicePixelRatio || 1, TOUCH ? 1.25 : 1.5);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    function make(anywhere) {
      const r = Math.random();
      const type = r < 0.38 ? 'leaf' : r < 0.7 ? 'petal' : 'dust';
      const col = COLORS[type][Math.floor(Math.random() * COLORS[type].length)];
      return {
        type, col,
        x: rand(0, W), y: anywhere ? rand(-20, H) : rand(-60, -10),
        s: type === 'dust' ? rand(1.2, 2.8) : rand(6, 13) * (small ? 0.85 : 1),
        rot: rand(0, Math.PI * 2), vr: rand(-0.012, 0.012),
        vy: type === 'dust' ? rand(-0.12, 0.12) : rand(0.25, 0.7),
        vx: rand(-0.12, 0.12), ph: rand(0, 6.28), sway: rand(0.2, 0.7),
        a: type === 'dust' ? 0.9 : rand(0.45, 0.8)
      };
    }
    for (let i = 0; i < COUNT; i++) items.push(make(true));

    function drawShape(p, alpha) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.col;
      if (p.type === 'leaf') {
        ctx.beginPath();
        ctx.moveTo(0, -p.s);
        ctx.quadraticCurveTo(p.s * 0.75, 0, 0, p.s);
        ctx.quadraticCurveTo(-p.s * 0.75, 0, 0, -p.s);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(0, -p.s * 0.85); ctx.lineTo(0, p.s * 0.85); ctx.stroke();
      } else if (p.type === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.s * 0.55, p.s * 0.95, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const d = p.s + 8;
        ctx.drawImage(glow(p.col), -d, -d, d * 2, d * 2);
      }
      ctx.restore();
    }

    /* the soft gold dot is painted once per colour and then reused (live canvas blur is very slow) */
    const glows = {};
    function glow(col) {
      if (glows[col]) return glows[col];
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, col); gr.addColorStop(0.22, col);
      gr.addColorStop(0.45, col + '66'); gr.addColorStop(1, col + '00');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      return (glows[col] = c);
    }

    function tick(time, deltaTime) {
      waited += deltaTime;
      if (waited < FRAME_MS) return;
      deltaTime = waited; waited = 0;
      const dt = Math.min(deltaTime / 16.67, 3);
      const y = window.scrollY;
      boost = lerp(boost, 1 + Math.min(Math.abs(y - lastY) / 16, 3.5), 0.08);
      lastY = y;
      const t = time / 1000;

      ctx.clearRect(0, 0, W, H);

      for (const p of items) {
        p.y += p.vy * boost * dt * (p.type === 'dust' ? 1 : 1.4);
        p.x += (p.vx + Math.sin(t * 0.8 + p.ph) * p.sway * 0.5) * dt;
        p.rot += p.vr * boost * dt;
        const twinkle = p.type === 'dust' ? 0.45 + 0.55 * Math.abs(Math.sin(t * 1.6 + p.ph)) : 1;
        drawShape(p, p.a * twinkle);
        if (p.y > H + 24 || p.y < -80 || p.x < -40 || p.x > W + 40) Object.assign(p, make(false));
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life -= dt / 150;
        if (b.life <= 0) { bursts.splice(i, 1); continue; }
        b.vy += 0.018 * dt;                       // gentle gravity
        b.vx *= 0.992;
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
        drawShape(b, b.a * Math.min(1, b.life * 2));
      }
    }
    gsap.ticker.add(tick);

    return {
      /* a small shower of petals and gold from a point (x, y are 0–1 of the screen) */
      burst(fx0, fy0, n = 24) {
        for (let i = 0; i < n; i++) {
          const p = make(true);
          const ang = rand(-Math.PI, 0);          // upward fan
          const sp = rand(1.2, 4.2);
          Object.assign(p, {
            x: fx0 * W + rand(-20, 20), y: fy0 * H,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
            vr: rand(-0.08, 0.08), life: rand(0.8, 1.4)
          });
          bursts.push(p);
        }
        if (bursts.length > 140) bursts.splice(0, bursts.length - 140);
      },
      /* same thing, from a screen position in pixels */
      burstAtPx(px, py, n = 24) { this.burst(px / W, py / H, n); }
    };
  }

  /* ------------------------------------------------------------------------
     6. INVITATION — reveals, countdown, calendar, map, RSVP
     ------------------------------------------------------------------------ */
  function initInviteReveals() {
    // soft rise for each block
    $$('[data-reveal]').forEach((el, i) => {
      gsap.from(el, {
        y: 34, opacity: 0, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });
    // the arch grows into place
    gsap.from('[data-arch]', {
      y: 70, scale: 0.95, opacity: 0, duration: 1.4, ease: 'power3.out',
      scrollTrigger: { trigger: '[data-arch]', start: 'top 85%', once: true }
    });
    // botanicals gently sway forever
    const sways = $$('.sway').map(svg => gsap.fromTo(svg, { rotation: -3 }, {
      rotation: 3, duration: rand(3.2, 5.2), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: rand(0, 2), paused: true
    }));
    watchVisible($('#invite'), on => sways.forEach(t => t.paused(!on)));
  }

  function initCountdown() {
    const target = new Date(CONFIG.eventStart).getTime();
    const dEl = $('#cd-d'), hEl = $('#cd-h'), mEl = $('#cd-m'), sEl = $('#cd-s'), title = $('#cd-title');
    const pad = n => String(n).padStart(2, '0');
    function tick() {
      const diff = target - Date.now();
      if (diff <= 0) {
        title.textContent = Date.now() < target + CONFIG.durationHours * 3600e3 ? 'The celebration has begun' : 'With love & gratitude';
        dEl.textContent = hEl.textContent = mEl.textContent = sEl.textContent = '00';
        return;
      }
      const s = Math.floor(diff / 1000);
      dEl.textContent = pad(Math.floor(s / 86400));
      hEl.textContent = pad(Math.floor(s % 86400 / 3600));
      mEl.textContent = pad(Math.floor(s % 3600 / 60));
      sEl.textContent = pad(s % 60);
    }
    tick();
    setInterval(tick, 1000);
  }

  function initInviteButtons() {
    // Map
    const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(CONFIG.mapsQuery);
    // Map preview card: the card links to the venue; the little map is Google's keyless embed
    $('#map-card').href = mapUrl;
    // The embedded map is heavy, so it is only requested once the visitor is nearly there
    let mapLoaded = false;
    watchVisible($('#map-card'), on => {
      if (!on || mapLoaded) return;
      mapLoaded = true;
      $('#map-frame').src = 'https://www.google.com/maps?q=' + encodeURIComponent(CONFIG.mapsQuery) + '&output=embed';
    }, '300px');

    // RSVP
    const rsvp = $('#btn-rsvp');
    if (CONFIG.rsvpPhone) {
      rsvp.href = 'https://wa.me/' + CONFIG.rsvpPhone.replace(/\D/g, '') + '?text=' + encodeURIComponent(CONFIG.rsvpMessage);
    } else {
      rsvp.hidden = true;
      console.info('[invite] Add your WhatsApp number to CONFIG.rsvpPhone in js/main.js to show the RSVP button.');
    }

    // Calendar (.ics download — opens "Add to calendar" on iPhone, Android and desktop)
    $('#btn-cal').addEventListener('click', () => {
      const start = new Date(CONFIG.eventStart);
      const end = new Date(start.getTime() + CONFIG.durationHours * 3600e3);
      const f = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const esc = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
      const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ishita and Rahul//Engagement//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:engagement-20261220@ishita-rahul',
        'DTSTAMP:' + f(new Date()),
        'DTSTART:' + f(start),
        'DTEND:' + f(end),
        'SUMMARY:' + esc(CONFIG.eventTitle),
        'LOCATION:' + esc(CONFIG.venueAddress),
        'DESCRIPTION:' + esc('Dress code: ' + CONFIG.dressCode + '\nWe look forward to celebrating with you.'),
        'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Engagement tomorrow', 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR'
      ].join('\r\n');
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'Ishita-Rahul-Engagement.ics';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    });
  }

  /* ------------------------------------------------------------------------
     7. MEMORY — tap the orb, the polaroids scatter out
     ------------------------------------------------------------------------ */
  function initMemory() {
    const orb = $('#orb'), box = $('#polaroids'), label = $('#orb-label');
    const cards = $$('.polaroid', box);
    const bobs = $$('.polaroid__in', box);
    // Final resting spots are worked out from the real size of the cards, so the photos never overlap
    // whatever their shape or how many there are: a tidy grid (4 across on wide screens, 2 across on narrow ones)
    // with a clear gap between cards, and every other column sitting a little lower for a scattered look.
    const TILTS = [-7, 6, 5, -6, 4, -5, 7, -4];   // tilt of each card (degrees); repeats if there are more cards
    const GAP_Y = 36;                 // clear space between one row and the next (px)
    const GAP_X_MAX = 56;             // clear space between columns (px, shrinks on narrow screens)
    let open = false, busy = false;
    let onScreen = true;
    const bobTweens = [];
    watchVisible($('#memory'), on => {
      onScreen = on;
      $('#memory').classList.toggle('is-offscreen', !on);
      bobTweens.forEach(t => t.paused(!on));
    });

    gsap.set(cards, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.15, opacity: 0 });

    function layout() {
      const n = cards.length;
      const cw = Math.max(...cards.map(c => c.offsetWidth));
      const cols = Math.min(n, box.clientWidth >= 820 ? 4 : 2), rows = Math.ceil(n / cols);
      // each card's height = its photo (at its own proportions) + the white frame (7px each side);
      // photos that haven't loaded yet are assumed to be 2:3 portrait
      const hs = cards.map(c => {
        const im = $('img', c), r = im.naturalWidth ? im.naturalHeight / im.naturalWidth : 1.5;
        return (c.offsetWidth - 14) * r + 14;
      });
      const rowH = Array.from({ length: rows }, (_, r) => Math.max(...hs.slice(r * cols, r * cols + cols)));
      const gx = clamp((box.clientWidth - cols * cw) / cols * 0.6, 14, GAP_X_MAX);
      const S = Math.max(...hs) * 0.14;                         // odd columns sit this much lower
      const content = rowH.reduce((a, b) => a + b, 0) + GAP_Y * (rows - 1);
      box.style.height = Math.round(content + S + 80) + 'px';
      let top = -content / 2;
      const rowMid = rowH.map(h => { const m = top + h / 2; top += h + GAP_Y; return m; });
      return cards.map((_, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        return { x: (c - (cols - 1) / 2) * (cw + gx), y: rowMid[r] + (c % 2 ? S / 2 : -S / 2) };
      });
    }
    function refreshLayout() {
      const P = layout();
      if (open && !busy) cards.forEach((c, i) => gsap.set(c, { x: P[i].x, y: P[i].y }));
    }
    refreshLayout();
    window.addEventListener('resize', refreshLayout);
    $$('img', box).forEach(im => im.addEventListener('load', refreshLayout));

    function origin() {
      const o = orb.getBoundingClientRect(), b = box.getBoundingClientRect();
      return { x: (o.left + o.width / 2) - (b.left + b.width / 2), y: (o.top + o.height / 2) - (b.top + b.height / 2), px: o.left + o.width / 2, py: o.top + o.height / 2 };
    }

    function sparkle() {
      const colors = ['#DDC09A', '#C19A6B', '#EADCC8', '#ffffff', '#D9C4A5'];
      for (let i = 0; i < 20; i++) {
        const s = document.createElement('span');
        s.className = 'spark';
        s.style.background = colors[i % colors.length];
        orb.appendChild(s);
        const ang = (i / 20) * Math.PI * 2 + rand(-0.2, 0.2), d = rand(60, 120);
        gsap.fromTo(s, { x: 0, y: 0, scale: 0, opacity: 1 },
          { x: Math.cos(ang) * d, y: Math.sin(ang) * d, scale: rand(0.7, 1.6), opacity: 0, duration: rand(0.9, 1.4), ease: 'power2.out', onComplete: () => s.remove() });
      }
    }

    function scatter() {
      busy = true; open = true;
      const o = origin();
      const P = layout();
      sparkle();
      if (fx) fx.burstAtPx(o.px, o.py, 26);
      cards.forEach((c, i) => {
        gsap.fromTo(c,
          { x: o.x, y: o.y, scale: 0.15, rotation: rand(-50, 50), opacity: 0 },
          {
            x: P[i].x, y: P[i].y, scale: 1, rotation: TILTS[i % TILTS.length] + rand(-2, 2), opacity: 1,
            duration: 1.35, delay: i * 0.09, ease: 'back.out(1.25)',
            onComplete: () => {
              if (i === cards.length - 1) busy = false;
              bobTweens.push(gsap.to(bobs[i], { y: rand(-7, -3), duration: rand(2.2, 3.2), ease: 'sine.inOut', yoyo: true, repeat: -1, paused: !onScreen }));
            }
          });
      });
      label.textContent = 'Gather them';
      orb.setAttribute('aria-expanded', 'true');
    }

    function gather() {
      busy = true; open = false;
      const o = origin();
      gsap.killTweensOf(bobs);
      bobTweens.length = 0;
      gsap.set(bobs, { y: 0 });
      gsap.to(cards, {
        x: o.x, y: o.y, scale: 0.15, opacity: 0, rotation: () => rand(-40, 40),
        duration: 0.8, ease: 'power3.in', stagger: 0.06, onComplete: () => { busy = false; }
      });
      label.textContent = 'Tap for a memory';
      orb.setAttribute('aria-expanded', 'false');
    }

    orb.addEventListener('click', () => { if (busy) return; open ? gather() : scatter(); });
  }

})();
