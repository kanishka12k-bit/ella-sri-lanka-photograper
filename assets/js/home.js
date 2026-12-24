/*---- hero wallpaper animation -----*/
document.addEventListener("DOMContentLoaded", function () {
  const slides = document.querySelectorAll('.hero-slideshow .slide');
  let currentSlide = 0;
  const slideInterval = 4500;

  /* Only the first picture loads at start. The others load one at a time,
     always one step ahead, so the first screen shows up fast. */
  function loadSlide(s) {
    if (s && s.dataset.src) {
      s.src = s.dataset.src;
      s.removeAttribute('data-src');
    }
  }

  function nextSlide() {
    const activeSlide = slides[currentSlide];
    slides.forEach(slide => slide.classList.remove('last-active'));
    activeSlide.classList.remove('active');
    activeSlide.classList.add('last-active');
    currentSlide = (currentSlide + 1) % slides.length;
    loadSlide(slides[currentSlide]);
    slides[currentSlide].classList.add('active');
    loadSlide(slides[(currentSlide + 1) % slides.length]);
  }

  if (slides.length > 0) {
    slides[0].classList.add('active');
    const startNext = () => loadSlide(slides[1]);
    if (slides[0].complete) startNext();
    else slides[0].addEventListener('load', startNext, { once: true });
  }

  setInterval(nextSlide, slideInterval);
});

/*---- reel card -----*/
const N = 7;   // number of reels
const ALL_STATES = [
  'state-center',
  'state-left1','state-left2',
  'state-right1','state-right2',
  'state-off-left','state-off-right'
];

const cards  = Array.from({length:N}, (_,i) => document.getElementById('card'+i));
const videos = Array.from({length:N}, (_,i) => document.getElementById('vid'+i));
const progs  = Array.from({length:N}, (_,i) => document.getElementById('prog'+i));
const dots   = Array.from({length:N}, (_,i) => document.getElementById('dot'+i));
const arrs   = Array.from({length:N}, (_,i) => document.getElementById('arr'+i));

let center = 0;
let intervals = new Array(N).fill(null);
let locked = false;

// generic stateOf(): works for any N (5, 7, 9...)
function stateOf(idx) {
  const diff = ((idx - center) % N + N) % N;
  let offset = diff;
  if (offset > N / 2) offset -= N;   // right side / left side signed distance

  if (offset === 0)  return 'state-center';
  if (offset === 1)  return 'state-right1';
  if (offset === 2)  return 'state-right2';
  if (offset === -1) return 'state-left1';
  if (offset === -2) return 'state-left2';
  return offset > 0 ? 'state-off-right' : 'state-off-left';
}

function applyStates() {
  cards.forEach((card, i) => {
    ALL_STATES.forEach(s => card.classList.remove(s));
    card.classList.add(stateOf(i));
  });
  arrs.forEach((el, i) => {
    const s = stateOf(i);
    if (s === 'state-left1'  || s === 'state-left2')  el.innerHTML = '&#8592;';
    if (s === 'state-right1' || s === 'state-right2') el.innerHTML = '&#8594;';
  });
  dots.forEach((d,i) => d.classList.toggle('active', i === center));
}

function startProgress(idx) {
  const vid = videos[idx], bar = progs[idx];
  bar.style.width = '0%';
  if (intervals[idx]) clearInterval(intervals[idx]);
  intervals[idx] = setInterval(() => {
    if (!vid.duration) return;
    bar.style.width = ((vid.currentTime / vid.duration) * 100) + '%';
  }, 120);
}

function stopProgress(idx) {
  if (intervals[idx]) { clearInterval(intervals[idx]); intervals[idx] = null; }
  progs[idx].style.width = '0%';
}

/* Videos are attached only when the reel section is near the screen */
let videosAttached = false;
function attachVideos() {
  if (videosAttached) return;
  videosAttached = true;
  videos.forEach((v, i) => {
    if (v && v.dataset.src) {
      v.preload = (i === center) ? 'auto' : 'metadata';
      v.src = v.dataset.src;
      v.removeAttribute('data-src');
    }
  });
}

function playCenter() {
  attachVideos();
  const vid = videos[center];
  const muteBtn = cards[center].querySelector('.mute-toggle');
  vid.currentTime = 0;
  vid.play().catch(()=>{});
  cards[center].classList.remove('paused');
  muteBtn.classList.add('show');
  startProgress(center);
}

function pauseCenter() {
  videos[center].pause();
  const muteBtn = cards[center].querySelector('.mute-toggle');
  cards[center].classList.add('paused');
  muteBtn.classList.remove('show')
  stopProgress(center);
}

function goNext() {
  if (locked) return;
  locked = true;
  pauseCenter();
  center = (center + 1) % N;
  applyStates();
  setTimeout(() => { playCenter(); locked = false; }, 100);
}

function goPrev() {
  if (locked) return;
  locked = true;
  pauseCenter();
  center = (center - 1 + N) % N;
  applyStates();
  setTimeout(() => { playCenter(); locked = false; }, 100);
}

videos.forEach((vid, i) => {
  vid.addEventListener('ended', () => { if (i === center) goNext(); });
});

cards.forEach((card, i) => {
  card.addEventListener('click', () => {
    const s = stateOf(i);
    if      (s === 'state-right1' || s === 'state-right2') goNext();
    else if (s === 'state-left1'  || s === 'state-left2')  goPrev();
    else if (s === 'state-center') {
      if (videos[i].paused) {
        videos[i].play();
        card.classList.remove('paused');
        startProgress(i);
      } else {
        videos[i].pause();
        card.classList.add('paused');
      }
    }
  });
});

dots.forEach((dot, i) => {
  dot.addEventListener('click', () => {
    if (i === center || locked) return;
    locked = true;
    pauseCenter();
    center = i;
    applyStates();
    setTimeout(() => { playCenter(); locked = false; }, 100);
  });
});

document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') goNext();
  if (e.key === 'ArrowLeft')  goPrev();
});

applyStates();
(function startReelWhenNear() {
  const stage = document.querySelector('.reel-stage');
  if (!('IntersectionObserver' in window) || !stage) { playCenter(); return; }
  const io = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); playCenter(); }
  }, { rootMargin: '300px 0px' });
  io.observe(stage);
})();

/*Variables required for swiping*/
let touchStartX = 0;
let touchEndX = 0;

const reelStage = document.querySelector('.reel-stage');

reelStage.addEventListener('touchstart', e => {
  touchStartX = e.changedTouches[0].screenX;
}, false);

reelStage.addEventListener('touchend', e => {
  touchEndX = e.changedTouches[0].screenX;
  handleSwipe();
}, false);

function handleSwipe() {
  const swipeThreshold = 50;
  const diff = touchStartX - touchEndX;
  if (Math.abs(diff) > swipeThreshold) {
    if (diff > 0) { goNext(); } else { goPrev(); }
  }
}

/*---- reel card volume -----*/
function toggleMute(event) {
  event.stopPropagation();
  const card = event.target.closest('.reel-card');
  const video = card.querySelector('video');
  const icon = card.querySelector('.mute-toggle i');

  if (video.muted) {
    video.muted = false;
    icon.className = 'bi bi-volume-up-fill';
  } else {
    video.muted = true;
    icon.className = 'bi bi-volume-mute-fill';
  }
}

/*---- privacy promise section: scroll reveal -----*/
document.addEventListener('DOMContentLoaded', function () {
  const section = document.getElementById('privacy-promise');
  if (!section) return;

  const revealEls = section.querySelectorAll('.fade-up');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });

  revealEls.forEach((el) => observer.observe(el));
});

/* ============================================================
             CLIENTS AROUND THE WORLD
============================================================ */
document.addEventListener('DOMContentLoaded', function () {
  const track = document.getElementById('flagsTickerTrack');
  if (!track) return;

  const COUNTRIES = [
    { code: 'gb', name: 'United Kingdom' },
    { code: 'fr', name: 'France' },
    { code: 'it', name: 'Italy' },
    { code: 'fi', name: 'Finland' },
    { code: 'dk', name: 'Denmark' },
    { code: 'nz', name: 'New Zealand' },
    { code: 'se', name: 'Sweden' },
    { code: 'ae', name: 'United Arab Emirates' },
    { code: 'jo', name: 'Jordan' },
    { code: 'ch', name: 'Switzerland' },
    { code: 'at', name: 'Austria' },
    { code: 'au', name: 'Australia' },
    { code: 'in', name: 'India' },
    { code: 'mv', name: 'Maldives' },
    { code: 'my', name: 'Malaysia' },
    { code: 'jp', name: 'Japan' },
    { code: 'cz', name: 'Czech Republic' },
    { code: 'be', name: 'Belgium' },
    { code: 'de', name: 'Germany' },
    { code: 'nl', name: 'Netherlands' },
    { code: 'us', name: 'United States' }
  ];

  function buildFlagItem(country) {
    const item = document.createElement('div');
    item.className = 'flag-item';

    const flagWrap = document.createElement('div');
    flagWrap.className = 'flag-item-flag';

    const img = document.createElement('img');
    img.src = `https://flagcdn.com/w80/${country.code}.png`;
    img.srcset = `https://flagcdn.com/w160/${country.code}.png 2x`;
    img.alt = country.name + ' flag';
    img.loading = 'lazy';
    img.width = 60;
    img.height = 60;

    const name = document.createElement('span');
    name.className = 'flag-item-name';
    name.textContent = country.name;

    flagWrap.appendChild(img);
    item.appendChild(flagWrap);
    item.appendChild(name);
    return item;
  }

  const fragment = document.createDocumentFragment();
  COUNTRIES.forEach(country => fragment.appendChild(buildFlagItem(country)));
  track.appendChild(fragment);

  const originalChildren = Array.from(track.children);
  originalChildren.forEach(child => {
    track.appendChild(child.cloneNode(true));
  });
});

/*---- Google reviews (Elfsight): load only when the section is near the screen -----*/
(function () {
  const box = document.getElementById('testimonials');
  if (!box) return;
  function load() {
    const s = document.createElement('script');
    s.src = 'https://elfsightcdn.com/platform.js';
    s.async = true;
    document.body.appendChild(s);
  }
  if (!('IntersectionObserver' in window)) { load(); return; }
  const io = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); load(); }
  }, { rootMargin: '600px 0px' });
  io.observe(box);
})();
