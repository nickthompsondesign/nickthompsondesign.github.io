/* =============================================
   Nick Thompson Design — shared.js
   ============================================= */

const IS_INDEX = document.body.classList.contains('index-page');
const IS_SUB   = document.body.classList.contains('sub-page');

// ── Preloader ──
const minPreloaderTime = 1800;
const initTime = Date.now();

function dismissPreloader() {
  // PERF: count the minimum intro time from when the page started loading, not from when this script ran
  const remaining = Math.max(0, minPreloaderTime - performance.now());
  setTimeout(() => {
    const pre = document.getElementById('preloader');
    if(pre) pre.classList.add('fade-out');
    document.body.classList.add('loaded');
  }, remaining);
}

const navType = performance.getEntriesByType('navigation')[0]?.type 
  ?? performance.navigation?.type;

// PERF: show the full 1.8s intro once per browser session; later pages fade straight in
let seenIntro = false;
try { seenIntro = sessionStorage.getItem('ntdIntroSeen') === '1'; sessionStorage.setItem('ntdIntroSeen', '1'); } catch (e) {}

const skipPreloader = 
  new URLSearchParams(window.location.search).has('ref') ||
  navType === 'back_forward' ||
  navType === 2 ||
  seenIntro;


// ── Ref Link Transition ──
document.querySelectorAll('a[href*="?ref="]').forEach(link => {
  link.addEventListener('click', e => {
    const href = link.getAttribute('href');
    if (!href || link.target === '_blank') return;
    e.preventDefault();

    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:radial-gradient(circle at center,#01042d 0%,#000113 100%);opacity:0;z-index:99999;transition:opacity 0.2s ease;pointer-events:none;';
    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
      setTimeout(() => { window.location = href; }, 200);
    });
  });
});


if (skipPreloader) {
  const pre = document.getElementById('preloader');
  if (pre) pre.style.display = 'none';
  document.body.style.opacity = '0';
  document.body.style.transition = 'opacity 0.4s ease';
  document.body.classList.add('loaded');
  requestAnimationFrame(() => {
    setTimeout(() => { document.body.style.opacity = '1'; }, 50);
  });
} else {
  // PERF: dismiss once the page structure is ready, not after every image and video has downloaded.
  // Media below the fold carries on loading in the background after the intro fades.
  let preloaderDone = false;
  const dismissOnce = () => { if (!preloaderDone) { preloaderDone = true; dismissPreloader(); } };
  // PERF: on the homepage, also wait for the first hero image so the box never fades in empty.
  // Hard cap of 2.5s from page start, so a slow connection can't hold the intro up.
  let heroPromise;
  const heroReady = () => heroPromise || (heroPromise = loadHero().then(() => { if (box) box.classList.remove('hero-waiting'); }));
  const loadHero = () => {
    const first = IS_INDEX && document.querySelector('.slide-1');
    const url = first && (getComputedStyle(first).backgroundImage.match(/url\(["']?(.*?)["']?\)/) || [])[1];
    if (!url) return Promise.resolve();
    const img = new Image();
    img.src = url;
    return (img.decode ? img.decode() : new Promise(r => { img.onload = img.onerror = r; })).catch(() => {});
  };
  // If the cap is hit first, the hero box stays hidden until its image arrives, then fades in
  const box = IS_INDEX && document.querySelector('.square-box');
  if (box) box.classList.add('hero-waiting');
  const whenReady = () => Promise.race([
    heroReady(),
    new Promise(r => setTimeout(r, Math.max(0, 2500 - performance.now())))
  ]).then(dismissOnce);
  if (document.readyState !== 'loading') { whenReady(); }
  else { document.addEventListener('DOMContentLoaded', whenReady); setTimeout(dismissOnce, 2500); }
}

// ── Header & Layout Logic ──
const header = document.querySelector('header');

if (IS_INDEX) {
  const getHeroH = () => document.querySelector('.hero-wrapper')?.offsetHeight || 800;
  const updateHeader = () => {
    const y = window.scrollY;
    if (y < 20) {
      header.classList.remove('scrolled','scrolled-dark','scrolled-light');
    } else if (y < getHeroH() - 80) {
      header.classList.add('scrolled','scrolled-dark');
      header.classList.remove('scrolled-light');
    } else {
      header.classList.add('scrolled','scrolled-light');
      header.classList.remove('scrolled-dark');
    }
  };
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
}

if (IS_SUB) {
  const heroBg = document.querySelector('.hero-bg-wrapper');
  const projectHero = document.querySelector('.project-hero');
  const metaBox = document.querySelector('.project-meta-light');

function adjustSubPageLayout() {
    if (!projectHero || !metaBox) return;

    const isMobile = window.innerWidth < 1024;

    if (isMobile) {
      projectHero.style.paddingBottom = '';
      metaBox.style.marginTop = '-40px';
    } else {
      const halfMeta = metaBox.offsetHeight / 2;
      projectHero.style.paddingBottom = `${halfMeta}px`;
      metaBox.style.marginTop = `-${halfMeta}px`;
    }

    if (heroBg) {
      heroBg.style.height = `${projectHero.offsetHeight}px`;
    }
  }

  const updateHeaderSub = () => {
    const y = window.scrollY;
    const threshold = heroBg ? heroBg.offsetHeight - 80 : 300;
    if (y < 20) {
      header.classList.remove('scrolled-dark','scrolled-light');
    } else if (y < threshold) {
      header.classList.add('scrolled-dark');
      header.classList.remove('scrolled-light');
    } else {
      header.classList.add('scrolled-light');
      header.classList.remove('scrolled-dark');
    }
  };

  window.addEventListener('scroll', updateHeaderSub, { passive: true });
  window.addEventListener('resize', adjustSubPageLayout);
  window.addEventListener('load', () => {
    adjustSubPageLayout();
    updateHeaderSub();
  });
  
  adjustSubPageLayout();
  setTimeout(adjustSubPageLayout, 200);
}

// ── Hamburger ──
const hamburger = document.getElementById('hamburger');
const mobileNav = document.getElementById('mobile-nav');

if (hamburger && mobileNav) {
  hamburger.addEventListener('click', () => {
    const isOpen = hamburger.classList.toggle('open');
    mobileNav.classList.toggle('open', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      mobileNav.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
}

// ── Safari Detection ──
const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

// ── Interactive Bubble (Desktop Only) ──
// PERF: the loop now sleeps once the bubble has caught up with the mouse,
// and while the hero is off-screen, instead of running 60x a second forever.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let heroVisible = true;

if (window.innerWidth >= 1024 && !reduceMotion) {
  const interBubble = document.querySelector('.interactive');
  if (interBubble) {

    // Force toned-down styles on Safari via inline — overrides all CSS
    if (isSafari) {
      interBubble.style.mixBlendMode = 'screen';
      interBubble.style.opacity = '0.2';
    }

    let curX = 0, curY = 0, tgX = 0, tgY = 0;
    let bubbleRafId = null;

    const moveBubble = () => {
      curX += (tgX - curX) / 25;
      curY += (tgY - curY) / 25;
      interBubble.style.transform = `translate(${Math.round(curX)}px,${Math.round(curY)}px)`;
      if (Math.abs(tgX - curX) < 0.5 && Math.abs(tgY - curY) < 0.5) { bubbleRafId = null; return; }
      bubbleRafId = requestAnimationFrame(moveBubble);
    };

    window.startBubble = () => {
      if (bubbleRafId === null && heroVisible && !document.hidden) bubbleRafId = requestAnimationFrame(moveBubble);
    };

    window.addEventListener('mousemove', e => { tgX = e.clientX; tgY = e.clientY; window.startBubble(); }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && bubbleRafId !== null) { cancelAnimationFrame(bubbleRafId); bubbleRafId = null; }
      else window.startBubble();
    });
  }
}

// ── Pause hero gradients when scrolled out of view ──
const heroArea = document.querySelector('.hero-bg-wrapper, .hero-container');
if (heroArea && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    document.body.classList.toggle('hero-paused', !heroVisible);
    if (heroVisible && window.startBubble) window.startBubble();
  }).observe(heroArea);
}

// ── Scroll Reveal ──
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.08 });
document.querySelectorAll('.scroll-reveal').forEach(el => revealObserver.observe(el));



const gradient = document.querySelector('.gradient-bg');
const heroContainer = document.querySelector('.hero-container');

if (gradient && heroContainer) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      gradient.style.display = entry.isIntersecting ? 'block' : 'none';
    });
  }, { threshold: 0.1 });

  observer.observe(heroContainer);
}

// ── Square Box Tilt ──
if (window.innerWidth >= 1024 && !('ontouchstart' in window)) {
  const box = document.querySelector('.square-box');
  if (box) {
     
   window.addEventListener('load', () => {
     box.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
   });
        
    let rafId = null;

    box.addEventListener('mousemove', e => {
      return; // Nov 2026: tilt switched off (Taste Skill: no tilt). Delete this line to bring it back.
      const rect = box.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width  - 0.5;
      const y = (e.clientY - rect.top)  / rect.height - 0.5;

      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        box.style.transition = 'transform 0.1s ease-out';
        box.style.transform  = `perspective(1000px) rotateX(${y * -12}deg) rotateY(${x * 12}deg)`;
        rafId = null;
      });
    }, { passive: true });

    box.addEventListener('mouseleave', () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      box.style.transition = 'transform 0.6s var(--ease-smooth)';
      box.style.transform  = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
    });
  }
}

// Drag-to-scroll on all flow scroll wraps
document.querySelectorAll('.flow-scroll-wrap').forEach(el => {
  let isDown = false, startX, scrollLeft;

  el.addEventListener('mousedown', e => {
    e.preventDefault();
    isDown = true;
    startX = e.pageX - el.offsetLeft;
    scrollLeft = el.scrollLeft;
  });

  el.addEventListener('mouseleave', () => { isDown = false; });
  el.addEventListener('mouseup', () => { isDown = false; });

  el.addEventListener('mousemove', e => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    el.scrollLeft = scrollLeft - (x - startX) * 1.5;
  });
});


// Lightbox Grid
document.addEventListener('DOMContentLoaded', function() {
  var lightbox = document.getElementById('lightbox');
  // Only run if the lightbox exists on the current page
  if (!lightbox) return; 

  var video = document.getElementById('lightbox-video');
  var image = document.getElementById('lightbox-image');
  var caption = document.getElementById('lightbox-caption');
  var prevBtn = document.getElementById('lightbox-prev');
  var nextBtn = document.getElementById('lightbox-next');

  var currentTiles = [];
  var currentIndex = 0;
  // motion helpers
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var clearTimer = null;
  var slideToken = 0;   // ignores "ready" events from an item the visitor has already moved past

  // call done() once the first frame / image is ready to show (max 10s wait)
  function whenReady(el, type, done) {
    var called = false;
    function finish() { if (!called) { called = true; done(); } }
    setTimeout(finish, 10000);   // last resort on a very slow connection
    if (type === 'image') {
      if (el.complete && el.naturalWidth) return finish();
      if (el.decode) el.decode().then(finish, finish); else el.addEventListener('load', finish, { once: true });
    } else {
      if (el.readyState >= 2) return finish();
      el.addEventListener('loadeddata', finish, { once: true });
      el.addEventListener('error', finish, { once: true });
    }
  }

  // start loading a video when the pointer moves onto its tile, so it's ready sooner
  if (window.matchMedia('(hover: hover)').matches) {
    var warm = document.createElement('video');
    warm.preload = 'auto';
    warm.muted = true;
    document.querySelectorAll('.tile[data-type="video"][data-src]').forEach(function (t) {
      t.addEventListener('pointerenter', function () {
        var src = t.getAttribute('data-src');
        if (warm.getAttribute('src') !== src) { warm.src = src; warm.load(); }
      }, { passive: true });
    });
  }

  // short fade + 12px slide in the direction of travel (arrow clicks only)
  function slideIn(el, dir) {
    if (!el || !el.animate) return;
    var from = reduceMotion.matches ? 'none' : 'translateX(' + (dir * 12) + 'px)';
    el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }],
               { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }

  function showSlide(index, dir, opening) {
    if (!currentTiles.length) return;
    var token = ++slideToken;
    currentIndex = (index + currentTiles.length) % currentTiles.length;
    var tile = currentTiles[currentIndex];
    var type = tile.getAttribute('data-type');
    var src = tile.getAttribute('data-src');
    var label = tile.getAttribute('data-label') || '';

    // hold the reveal until the media can actually be shown
    var shown = type === 'image' ? image : video;
    if (opening) lightbox.classList.add('is-waiting');      // panel waits; backdrop fades in now
    else if (shown) shown.classList.add('is-loading');       // next/prev: hide until ready

    if (type === 'image') {
      if(video) { video.pause(); video.removeAttribute('src'); video.style.display = 'none'; }
      if(image) { image.src = src; image.alt = label; image.style.display = 'block'; }
    } else {
      if(image) { image.style.display = 'none'; }
      if(video) { video.style.display = 'block'; video.src = src; video.setAttribute('aria-label', label); var pp = video.play(); if (pp && pp.catch) pp.catch(function () {}); }
    }
    
    if(caption) caption.textContent = label;

    // reveal when ready. Arrow buttons (dir 1 / -1) fade + slide; keyboard is instant.
    if (shown) whenReady(shown, type, function () {
      if (token !== slideToken) return;
      lightbox.classList.remove('is-waiting');
      shown.classList.remove('is-loading');
      if (dir) slideIn(shown, dir);
    });

    // Show or hide arrows depending on if we have multiple items
    var multiple = currentTiles.length > 1;
    if(prevBtn) prevBtn.style.display = multiple ? 'flex' : 'none';
    if(nextBtn) nextBtn.style.display = multiple ? 'flex' : 'none';
  }

  function openLightbox(tiles, startIndex) {
    currentTiles = tiles;
    clearTimeout(clearTimer);              // reopened before the close finished
    lightbox.classList.remove('lb-instant');
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    showSlide(startIndex, 0, true);
  }

  // instant = true for Escape; otherwise the media stays until the 150ms fade-out ends
  function closeLightbox(instant) {
    if (instant === true) lightbox.classList.add('lb-instant');
    slideToken++;
    lightbox.classList.remove('is-open', 'is-waiting');
    if (image) image.classList.remove('is-loading');
    if (video) video.classList.remove('is-loading');
    lightbox.setAttribute('aria-hidden', 'true');
    if(video) { video.pause(); }
    clearTimeout(clearTimer);
    clearTimer = setTimeout(function () {
      if (lightbox.classList.contains('is-open')) return;
      lightbox.classList.remove('lb-instant');
      if(video) { video.removeAttribute('src'); video.load(); }
      if(image) { image.removeAttribute('src'); }
    }, instant === true ? 0 : 160);
  }

  // Find all tiles and bind the click event
  document.querySelectorAll('.tile[data-src]').forEach(function (tile) {
    tile.addEventListener('click', function () {
      // Check if tile is part of a grid. If yes, grab all tiles in that grid. If no, just use this one tile.
      var grid = tile.closest('.masonry-grid, .zone-grid, .project-compare-grid');
      var tiles = grid ? Array.prototype.slice.call(grid.querySelectorAll('.tile[data-src]')) : [tile];
      var startIndex = tiles.indexOf(tile) > -1 ? tiles.indexOf(tile) : 0;
      
      openLightbox(tiles, startIndex);
    });
  });

  // Bind Arrows
  if(prevBtn) prevBtn.addEventListener('click', function () { showSlide(currentIndex - 1, -1); });
  if(nextBtn) nextBtn.addEventListener('click', function () { showSlide(currentIndex + 1, 1); });

  // Bind Close Buttons
  lightbox.querySelectorAll('[data-close]').forEach(function (el) {
    el.addEventListener('click', function () { closeLightbox(); });
  });

  // Keyboard controls
  document.addEventListener('keydown', function (e) {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox(true);   // instant, keyboard action
    if (e.key === 'ArrowRight' && currentTiles.length > 1) showSlide(currentIndex + 1);
    if (e.key === 'ArrowLeft' && currentTiles.length > 1) showSlide(currentIndex - 1);
  });
});

// Old custom cursor elements are still in the HTML of each page — remove them
// so the normal system cursor is used everywhere.
document.addEventListener('DOMContentLoaded', () => {
  ['cursorDot', 'cursorOutline'].forEach(id => { const el = document.getElementById(id); if (el) el.remove(); });
});

/* =============================================
   Nick Thompson Design — DESIGN UPGRADE (Oct 2026, rev 2)
   Everything from here to the end of the file is the design upgrade.
   ============================================= */
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>';

  // 1. Portfolio cards: wrap the image layers in a notched mask, add the arrow + spotlight
  document.querySelectorAll('.portfolio-card').forEach(function (card) {
    if (card.querySelector('.card-mask')) return;
    var mask = document.createElement('span');
    mask.className = 'card-mask';
    Array.prototype.slice.call(card.children).forEach(function (child) { mask.appendChild(child); });
    var glow = document.createElement('span');
    glow.className = 'card-glow';
    mask.appendChild(glow);
    var frame = document.createElement('span');
    frame.className = 'card-frame';
    frame.appendChild(mask);
    card.appendChild(frame);

    var btn = document.createElement('span');
    btn.className = 'card-notch-btn';
    btn.setAttribute('aria-hidden', 'true');
    btn.innerHTML = ARROW;
    card.appendChild(btn);

    if (finePointer && !reduceMotion) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    }
  });

  // 2. Scroll progress bar (styled only where CSS scroll timelines are supported)
  if (!document.querySelector('.ntd-progress')) {
    var bar = document.createElement('div');
    bar.className = 'ntd-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
  }

})();

/* =============================================
   Homepage hero H1: chromatic edge intro
   Adds .run once the preloader has gone, which plays the CSS intro
   (styles in shared.css, "Homepage hero H1: chromatic edge").
   ============================================= */
(function () {
  var h1 = document.querySelector('.hero-text h1.crt2');
  if (!h1) return;
  var start = function () { h1.classList.add('run'); };
  if (document.body.classList.contains('loaded')) start();
  else new MutationObserver(function (m, o) {
    if (document.body.classList.contains('loaded')) { o.disconnect(); start(); }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();

/* Tiles: wrap the image layers in a notched frame (inside a wrapper that draws
   the border), leaving the round play/eye button outside so it isn't outlined. */
document.querySelectorAll('.tile').forEach(function (tile) {
  if (tile.querySelector('.tile-frame')) return;
  var wrap = document.createElement('span');
  wrap.className = 'tile-frame-wrap';
  var frame = document.createElement('span');
  frame.className = 'tile-frame';
  Array.prototype.slice.call(tile.children).forEach(function (child) {
    if (!child.classList.contains('tile-play-roundel')) frame.appendChild(child);
  });
  wrap.appendChild(frame);
  tile.insertBefore(wrap, tile.firstChild);
});

/* Mobile menu CV button: add the arrow circle (the HTML has no icon) */
(function () {
  var b = document.querySelector('.btn-cv-mobile');
  if (b && !b.querySelector('svg')) {
    b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>');
  }
})();

/* Hero CRT grain layer (styles in shared.css, "Hero CRT screen") */
document.querySelectorAll('.gradient-bg, .hero-bg-wrapper').forEach(function (bg) {
  if (bg.querySelector('.crt-grain-layer')) return;
  var g = document.createElement('div');
  g.className = 'crt-grain-layer';
  g.setAttribute('aria-hidden', 'true');
  bg.appendChild(g);
});


/* =============================================
   Hero showreel: video slides (Dance Music Therapy logo, Treasured Possession quote flow)
   Each clip restarts when its slide fades in and pauses while hidden.
   Clips only start downloading once the rest of the page has loaded.
   ============================================= */
(function () {
  document.querySelectorAll('.showreel-slide video').forEach(function (v) {
    var slide = v.parentElement, showing = false;
    window.addEventListener('load', function () { v.preload = 'auto'; v.load(); });
    setInterval(function () {
      var o = parseFloat(getComputedStyle(slide).opacity);
      if (o > 0.02 && !showing) { showing = true; try { v.currentTime = 0; } catch (e) {} v.play().catch(function () {}); }
      else if (o === 0 && showing) { showing = false; v.pause(); }
    }, 100);
  });
})();


// Chapter navigation (Nov 2026): on project pages with 3 or more chapters, builds a list of
// chapters (left edge on wide screens, chips under the header elsewhere; styles in shared.css 17).
// Each chapter is a .project-body with a .cs-eyebrow label. The label names the chapter, unless it
// is a tech list ("Music · WordPress"), in which case the chapter's heading is used.
document.addEventListener('DOMContentLoaded', function () {
  if (!document.body.classList.contains('cs')) return;
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.project-feature .project-body'))
    .filter(function (a) { return a.querySelector('.cs-eyebrow') && a.querySelector('h2'); });
  if (chapters.length < 3) return;

  var nav = document.createElement('nav');
  nav.className = 'cs-chapters';
  nav.setAttribute('aria-label', 'Page sections');
  var list = document.createElement('ol');
  var used = {};
  var links = chapters.map(function (sec, i) {
    var eyebrow = sec.querySelector('.cs-eyebrow');
    var text = eyebrow.querySelector('.sep') ? sec.querySelector('h2').textContent : eyebrow.textContent;
    text = text.replace(/\s+/g, ' ').trim();
    // sentence case, keeping acronyms such as UX or UI
    if (!eyebrow.querySelector('.sep')) text = text.split(' ').map(function (w, i) {
      return (i === 0 || /^[A-Z0-9&]{2,}$/.test(w)) ? w : w.toLowerCase();
    }).join(' ');
    if (!sec.id) {
      var id = 'ch-' + text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (used[id] || document.getElementById(id)) id += '-' + (i + 1);
      used[id] = true;
      sec.id = id;
    }
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = '#' + sec.id;
    a.textContent = text;
    li.appendChild(a);
    list.appendChild(li);
    return a;
  });
  nav.appendChild(list);
  document.body.appendChild(nav);

  var header = document.querySelector('header');
  var current = -1, ticking = false;
  function update() {
    ticking = false;
    nav.style.setProperty('--hdr', (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 'px');
    var vh = window.innerHeight;
    var first = chapters[0].getBoundingClientRect().top;
    var last = chapters[chapters.length - 1].getBoundingClientRect().bottom;
    nav.classList.toggle('is-visible', first < vh * 0.6 && last > vh * 0.3);
    var cur = 0;
    chapters.forEach(function (sec, i) { if (sec.getBoundingClientRect().top < vh * 0.35) cur = i; });
    if (cur !== current) {
      current = cur;
      links.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (list.scrollWidth > list.clientWidth) list.scrollLeft = links[cur].parentNode.offsetLeft - 20;   // instant, no animation
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
});


// Chapter menu over dark sections (Dec 2026): marks each chapter link that sits over a dark band,
// so the shared.css rules can switch it to light text. Add any new dark band's class to DARK.
document.addEventListener('DOMContentLoaded', function () {
  var DARK = '.cs-concepts, .cs-quote, .cs-dark';
  var nav = document.querySelector('.cs-chapters');
  var bands = Array.prototype.slice.call(document.querySelectorAll(DARK));
  if (!nav || !bands.length) return;
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  var ticking = false;
  function update() {
    ticking = false;
    var rects = bands.map(function (b) { return b.getBoundingClientRect(); });
    links.forEach(function (a) {
      var r = a.getBoundingClientRect(), y = r.top + r.height / 2, x = r.left + r.width / 2;
      var dark = rects.some(function (b) { return y >= b.top && y <= b.bottom && x >= b.left && x <= b.right; });
      a.classList.toggle('on-dark', dark);
    });
  }
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
});
