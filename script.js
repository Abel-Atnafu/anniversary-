// ================================================================
// ANNIVERSARY WEBSITE — SCRIPT
// ================================================================

// ----------------------------------------------------------------
// CONFIGURATION — edit these values to personalize the site
// ----------------------------------------------------------------
const CONFIG = {
  // CUSTOMIZE: Set to the actual wedding date (YYYY-MM-DD)
  weddingDate: new Date('2006-05-06'),

  // CUSTOMIZE: Replace with your parents' first names
  personOneName: 'Mom',
  personTwoName: 'Dad',

  // CUSTOMIZE: Replace with your name for the letter signature
  childName: '[Your Name]',
};
// ----------------------------------------------------------------


// ================================================================
// 1. FLOATING HEARTS — hero background particles
// ================================================================
function initHeartParticles() {
  const container = document.getElementById('hearts-container');
  if (!container) return;

  const symbols = ['❤', '♥', '💕', '💗', '💖', '💓'];
  const count = 20;

  for (let i = 0; i < count; i++) {
    const span = document.createElement('span');
    span.classList.add('floating-heart');
    span.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    span.setAttribute('aria-hidden', 'true');

    const left     = Math.random() * 100;          // % across the screen
    const size     = 0.7 + Math.random() * 1.5;    // 0.7–2.2em
    const duration = 9 + Math.random() * 14;        // 9–23 seconds per float
    // Negative delay = already mid-flight when page loads (no simultaneous burst)
    const delay    = -(Math.random() * 22);

    span.style.cssText = `
      left: ${left}%;
      font-size: ${size}em;
      animation-duration: ${duration}s;
      animation-delay: ${delay}s;
    `;

    container.appendChild(span);
  }
}


// ================================================================
// 2. LOVE STATS — animated counters calculated from wedding date
// ================================================================
function initCounters() {
  const today   = new Date();
  const wedding = CONFIG.weddingDate;

  const msPerDay    = 1000 * 60 * 60 * 24;
  const totalDays   = Math.max(0, Math.floor((today - wedding) / msPerDay));
  const totalMonths = Math.max(0,
    (today.getFullYear() - wedding.getFullYear()) * 12 +
    (today.getMonth() - wedding.getMonth())
  );
  const totalYears  = Math.max(0, today.getFullYear() - wedding.getFullYear());

  // Update the wedding-year span in the hero
  const weddingYearEl = document.getElementById('wedding-year');
  if (weddingYearEl) weddingYearEl.textContent = wedding.getFullYear();

  // Store computed targets for each stat element
  const targets = {
    'stat-years':  totalYears,
    'stat-months': totalMonths,
    'stat-days':   totalDays,
  };

  // Ease-out cubic counter animation using requestAnimationFrame
  function animateCounter(el, target, duration) {
    if (typeof target !== 'number' || isNaN(target)) return;

    const startTime = performance.now();

    function step(now) {
      const elapsed  = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic: decelerates toward end
      const eased    = 1 - Math.pow(1 - progress, 3);
      const current  = Math.round(eased * target);

      el.textContent = current.toLocaleString();

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target.toLocaleString();
        // Brief scale-up pulse when finished
        el.classList.add('pulse');
        el.addEventListener('animationend', () => el.classList.remove('pulse'), { once: true });
      }
    }

    requestAnimationFrame(step);
  }

  // Exposed so the Intersection Observer can trigger it once stats scroll into view
  window._startCounters = function () {
    Object.entries(targets).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) animateCounter(el, value, 2200);
    });
  };
}


// ================================================================
// 3. SCROLL ANIMATIONS — Intersection Observer for entrance effects
// ================================================================
function initScrollAnimations() {
  // Generic entrance observer for all [data-animate] elements
  const entranceObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        // Small stagger for siblings — read index from parent if available
        const siblings = entry.target.parentElement
          ? [...entry.target.parentElement.querySelectorAll('[data-animate]')]
          : [];
        const idx = siblings.indexOf(entry.target);
        const delay = idx >= 0 ? idx * 80 : 0; // 80ms stagger per sibling

        setTimeout(() => {
          entry.target.classList.add('is-visible');
        }, delay);

        entranceObserver.unobserve(entry.target); // fire once only
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('[data-animate]').forEach((el) => {
    entranceObserver.observe(el);
  });

  // Separate observer that fires counters when stats section enters view
  const statsSection = document.getElementById('stats');
  if (statsSection) {
    const statsObserver = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        window._startCounters?.();
        statsObserver.disconnect();
      }
    }, { threshold: 0.25 });

    statsObserver.observe(statsSection);
  }
}


// ================================================================
// 4. PHOTO GALLERY LIGHTBOX
// ================================================================
function initLightbox() {
  const items    = [...document.querySelectorAll('.gallery-item')];
  const lightbox = document.getElementById('lightbox');
  const overlay  = document.getElementById('lightbox-overlay');
  const imgEl    = document.getElementById('lightbox-img');
  const captEl   = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn  = document.getElementById('lightbox-prev');
  const nextBtn  = document.getElementById('lightbox-next');

  if (!lightbox || items.length === 0) return;

  let currentIndex = 0;

  function open(index) {
    currentIndex = (index + items.length) % items.length;
    const item      = items[currentIndex];
    const sourceImg = item.querySelector('img');

    if (!sourceImg) return;

    imgEl.src = sourceImg.src;
    imgEl.alt = sourceImg.alt;
    // Caption from data-caption attribute or the .gallery-caption text
    captEl.textContent = item.dataset.caption
      || item.querySelector('.gallery-caption')?.textContent
      || '';

    lightbox.classList.add('active');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function close() {
    lightbox.classList.remove('active');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  function navigate(direction) {
    open(currentIndex + direction);
  }

  // Open on click
  items.forEach((item, i) => {
    item.addEventListener('click', () => open(i));
  });

  // Controls
  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', close);
  prevBtn.addEventListener('click', () => navigate(-1));
  nextBtn.addEventListener('click', () => navigate(1));

  // Keyboard
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape')      close();
    if (e.key === 'ArrowLeft')   navigate(-1);
    if (e.key === 'ArrowRight')  navigate(1);
  });

  // Touch swipe
  let touchStartX = null;

  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  lightbox.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(delta) > 50) navigate(delta < 0 ? 1 : -1);
    touchStartX = null;
  }, { passive: true });
}


// ================================================================
// 5. NAVBAR — scroll state + mobile toggle
// ================================================================
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const toggle = document.querySelector('.nav-toggle');
  if (!navbar) return;

  // Frosted-glass effect after scrolling past hero
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  // Mobile hamburger
  toggle?.addEventListener('click', () => {
    navbar.classList.toggle('nav-open');
  });

  // Close mobile menu when any nav link is clicked
  navbar.querySelectorAll('.nav-links a').forEach((link) => {
    link.addEventListener('click', () => {
      navbar.classList.remove('nav-open');
    });
  });

  // Close mobile menu on outside click
  document.addEventListener('click', (e) => {
    if (navbar.classList.contains('nav-open') && !navbar.contains(e.target)) {
      navbar.classList.remove('nav-open');
    }
  });
}


// ================================================================
// 6. BILINGUAL LETTER TABS
// ================================================================
function initLetterTabs() {
  const tabs  = document.querySelectorAll('.letter-tab');
  const enEl  = document.getElementById('letter-en');
  const amEl  = document.getElementById('letter-am');

  if (!tabs.length || !enEl || !amEl) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const lang = tab.dataset.lang;

      // Update tab active state
      tabs.forEach((t) => {
        t.classList.toggle('active', t === tab);
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });

      // Swap visible letter with fade
      if (lang === 'en') {
        amEl.hidden = true;
        enEl.hidden = false;
        // Re-trigger animation
        enEl.style.animation = 'none';
        enEl.offsetHeight; // force reflow
        enEl.style.animation = '';
      } else {
        enEl.hidden = true;
        amEl.hidden = false;
        amEl.style.animation = 'none';
        amEl.offsetHeight;
        amEl.style.animation = '';
      }
    });
  });
}


// ================================================================
// 7. FOOTER YEAR
// ================================================================
function initFooterYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
}


// ================================================================
// ENTRY POINT
// ================================================================
document.addEventListener('DOMContentLoaded', () => {
  initHeartParticles();
  initCounters();
  initScrollAnimations();
  initLetterTabs();
  initLightbox();
  initNavbar();
  initFooterYear();
});
