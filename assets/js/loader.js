/* ============================================================
   LOADER.JS - aperture loading screen

   Black screen with a champagne-gold camera aperture icon. The
   blades slowly rotate and open while the page loads, with
   "LOADING..." and a thin gold progress bar. When the page is
   ready the screen fades away. The page scrollbar is never touched.
   ============================================================ */
(function () {
  const preloader = document.getElementById('creative-preloader');
  if (!preloader) return;

  const space = preloader.querySelector('.lens-space');
  const bar = preloader.querySelector('.progress-bar');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let seen = false;
  try { seen = sessionStorage.getItem('ella-loader-seen') === '1'; } catch (e) {}
  const MIN_TIME = seen ? 250 : 700;    // shortest time the loader stays
  const MAX_TIME = 2500;                // never wait longer than this

  /* ---------- build the aperture icon (inline SVG) ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const N = 8;                          // number of blades
  const R = 44;                         // outer radius of the blade area
  const bladeEls = [];

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(k => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }

  const svg = el('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true' }, space);
  el('circle', { class: 'ap-ring', r: 48.5 }, svg);
  const spin = el('g', { class: 'ap-blades' }, svg);
  const clipId = 'apClip' + Math.floor(Math.random() * 1e6);
  const defs = el('defs', {}, svg);
  const clip = el('clipPath', { id: clipId }, defs);
  el('circle', { r: R }, clip);
  const group = el('g', { 'clip-path': 'url(#' + clipId + ')' }, spin);
  for (let i = 0; i < N; i++) bladeEls.push(el('path', {}, group));
  const hole = el('circle', { class: 'ap-hole', r: 5 }, spin);

  /* One blade: a long triangle-like shape; "open" (0..1) widens the centre hole */
  function setOpen(open) {
    const inner = 4 + open * 20;                      // radius of the hole
    for (let i = 0; i < N; i++) {
      const a = i * (Math.PI * 2 / N);
      const a2 = a + Math.PI * 2 / N * 1.15;          // each blade overlaps the next
      const p1 = [Math.cos(a) * inner, Math.sin(a) * inner];
      const tipA = a + 0.95;                          // blade tip swept around the hole
      const p2 = [Math.cos(tipA) * inner * 1.0, Math.sin(tipA) * inner * 1.0];
      const o1 = [Math.cos(a - 0.35) * (R + 12), Math.sin(a - 0.35) * (R + 12)];
      const o2 = [Math.cos(a2) * (R + 12), Math.sin(a2) * (R + 12)];
      bladeEls[i].setAttribute('d',
        'M' + p1[0].toFixed(2) + ',' + p1[1].toFixed(2) +
        'L' + o1[0].toFixed(2) + ',' + o1[1].toFixed(2) +
        'L' + o2[0].toFixed(2) + ',' + o2[1].toFixed(2) +
        'L' + p2[0].toFixed(2) + ',' + p2[1].toFixed(2) + 'Z');
    }
    hole.setAttribute('r', (inner * 0.92).toFixed(2));
  }
  setOpen(0.3);

  /* ---------- timing ---------- */
  const start = performance.now();
  let closing = false;

  function pageReady() {
    const first = document.querySelector('.hero-slideshow .slide');
    return document.readyState !== 'loading' && (!first || first.complete);
  }

  function close() {
    try { sessionStorage.setItem('ella-loader-seen', '1'); } catch (e) {}
    preloader.classList.add('preloader-fade-out');
    const wa = document.querySelector('.whatsapp-float');
    if (wa) wa.classList.remove('wa-hidden');
    setTimeout(() => { preloader.remove(); }, 800);
  }

  function frame(now) {
    if (!preloader.isConnected) return;
    const time = now - start;
    const ready = (time >= MIN_TIME && pageReady()) || time >= MAX_TIME;
    const progress = ready ? 1 : Math.min(0.96, time / MIN_TIME);

    // blades slowly open and breathe a little while loading
    if (!calm) {
      setOpen(0.3 + progress * 0.5 + Math.sin(time / 600) * 0.05);
      spin.setAttribute('transform', 'rotate(' + (time / 1000 * 40).toFixed(1) + ')');   // slow rotation
    }
    bar.style.transform = 'scaleX(' + progress + ')';

    if (ready && !closing) {
      closing = true;
      setTimeout(close, 250);     // let the bar visibly reach 100%
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
