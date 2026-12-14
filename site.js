'use strict';

function setupNavigation() {
  const root = document.documentElement;
  const header = document.querySelector('.masthead');
  const nav = document.getElementById('navLinks');
  const toggle = document.getElementById('navToggle');
  const links = [...nav.querySelectorAll('a')];
  const page = document.querySelectorAll('.skip, main, footer');
  const desktop = window.matchMedia('(min-width: 68rem)');

  function updateHeader() {
    header.classList.toggle('scrolled', window.scrollY > 12);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  function setOpen(open) {
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    page.forEach(element => { element.inert = open; });
    if (open) {
      nav.scrollTop = 0;
      links[0].focus({ preventScroll: true });
    }
  }

  toggle.addEventListener('click', () => {
    const opening = !root.classList.contains('menu-open');
    setOpen(opening);
    if (!opening) toggle.focus({ preventScroll: true });
  });
  header.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !root.classList.contains('menu-open')) return;
    setOpen(false);
    document.querySelector(link.hash)?.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (!root.classList.contains('menu-open')) return;
    if (event.key === 'Escape') {
      setOpen(false);
      toggle.focus({ preventScroll: true });
    } else if (event.key === 'Tab') {
      const first = header.querySelector('a');
      const last = links[links.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  desktop.addEventListener('change', () => {
    setOpen(false);
    if (!desktop.matches && nav.contains(document.activeElement)) toggle.focus();
  });
  window.addEventListener('hashchange', () => setOpen(false));
  toggle.hidden = false;
  root.classList.add('enhanced');
}

function setupOpening() {
  const frames = [...document.querySelectorAll('.frame')];
  const controls = document.querySelector('.controls');
  let current = 0;
  function advance(step) {
    current = (current + step + frames.length) % frames.length;
    frames.forEach((frame, index) => {
      frame.classList.toggle('current', current === index);
      frame.setAttribute('aria-hidden', String(current !== index));
    });
    controls.querySelector('b').textContent = String(current + 1).padStart(2, '0');
    controls.style.setProperty('--progress', (current + 1) / frames.length * 100 + '%');
    controls.querySelector('.sr-only').textContent =
      `Photo ${current + 1} of ${frames.length}. ${frames[current].querySelector('img').alt}`;
  }
  const [back, next] = controls.querySelectorAll('button');
  back.addEventListener('click', () => advance(-1));
  next.addEventListener('click', () => advance(1));
  controls.hidden = false;
}

function setupVisit() {
  const loadMap = document.getElementById('loadMap');
  loadMap.hidden = false;
  loadMap.addEventListener('click', () => {
    const map = document.createElement('iframe');
    map.title = 'Snow Hill MBC location';
    map.allowFullscreen = true;
    map.src = 'https://maps.google.com/maps?q=531+Marion-Amos+Rd,+Roseboro,+NC+28382&output=embed';
    document.getElementById('map').append(map);
    loadMap.hidden = true;
    map.focus();
  }, { once: true });

  document.getElementById('visitor').addEventListener('click', () => {
    document.getElementById('cf-subject').value = 'New Visitor';
  });
}

function updateEvents() {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const today = new Date();
  const list = document.querySelector('.events-list');
  const items = [...list.querySelectorAll('[data-weekday]')];
  // As in the original schedule, show the following week for today's weekday.
  for (const item of items) {
    const days = (Number(item.dataset.weekday) - today.getDay() + 7) % 7 || 7;
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    const time = item.querySelector('time');
    time.dateTime = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(n => String(n).padStart(2, '0')).join('-');
    time.querySelector('.event-month').textContent = months[date.getMonth()];
    time.querySelector('.event-day-num').textContent = date.getDate();
    time.hidden = false;
  }
  items.sort((a, b) => a.querySelector('time').dateTime.localeCompare(b.querySelector('time').dateTime));
  list.append(...items);
}

function setupGallery() {
  const viewer = document.getElementById('viewer');
  if (!viewer.showModal) return;
  const photos = [...document.querySelectorAll('.photos a')];
  const counter = viewer.querySelector('output');
  let current = 0;
  let opener;

  function show(index) {
    current = (index + photos.length) % photos.length;
    const picture = photos[current].querySelector('picture').cloneNode(true);
    picture.querySelectorAll('[sizes]').forEach(el => el.sizes = '94vw');
    viewer.querySelector('figure').replaceChildren(picture);
    const description = document.createElement('span');
    description.className = 'sr-only';
    description.textContent = '. ' + picture.querySelector('img').alt;
    counter.replaceChildren(`${current + 1} / ${photos.length}`, description);
  }

  photos.forEach((photo, index) => {
    photo.setAttribute('aria-haspopup', 'dialog');
    photo.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = photo;
      show(index);
      viewer.showModal();
      document.documentElement.classList.add('viewer-open');
    });
  });
  const [back, next] = viewer.querySelectorAll('.viewer-controls button');
  back.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    document.documentElement.classList.remove('viewer-open');
    opener?.focus({ preventScroll: true });
  });
}

// Focus, scrolling, and submission share the same pending configuration request.
function setupContact() {
  const form = document.getElementById('contactForm');
  const submit = document.getElementById('cf-submit');
  const status = document.getElementById('cf-status');
  let verification;
  let widgetId = null;

  function report(kind, message) {
    status.className = 'form-status ' + kind;
    if (!message) {
      status.replaceChildren();
      return;
    }
    const label = document.createElement('strong');
    label.textContent = kind === 'success' ? 'Success' : 'Error';
    status.replaceChildren(label, message);
    status.focus();
  }

  async function renderVerification() {
    const response = await fetch('/api/contact-config', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('Failed to load verification');
    const { turnstileSiteKey } = await response.json();
    if (!turnstileSiteKey) return;

    if (!window.turnstile) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Failed to load verification'));
        document.head.append(script);
      });
    }
    document.getElementById('cf-turnstile-wrap').hidden = false;
    widgetId = window.turnstile.render(document.getElementById('cf-turnstile'), {
      sitekey: turnstileSiteKey,
      theme: 'light',
      size: window.innerWidth < 375 || form.clientWidth < 300 ? 'compact' : 'normal'
    });
  }

  function prepareVerification() {
    verification ??= renderVerification().catch(() => {
      // Allow a retry on the next focus. The server still enforces verification.
      verification = null;
    });
    return verification;
  }

  form.addEventListener('focusin', prepareVerification);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        prepareVerification();
      }
    });
    observer.observe(form);
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;

    const data = new FormData(form);
    const name = data.get('name').trim();
    const email = data.get('email').trim();
    const subject = data.get('subject') || '';
    const message = data.get('message').trim();
    const website = data.get('website') || '';
    if (!name || !email || !message) {
      report('error', 'Please fill in your name, email, and message.');
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Sending...';
    report('', '');
    let posted = false;
    try {
      await prepareVerification();
      const turnstileToken = (data.get('cf-turnstile-response') ||
        (widgetId !== null && window.turnstile.getResponse(widgetId)) || '').trim();
      if (widgetId !== null && !turnstileToken) {
        report('error', 'Please complete the verification above before sending.');
        return;
      }
      posted = true;
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, website, turnstileToken })
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Server error');
      }
      form.reset();
      report('success', "Thank you! Your message has been sent. We'll be in touch soon.");
    } catch (error) {
      report('error', error.message || 'Something went wrong. Please try emailing us directly.');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Send Message';
      if (posted && widgetId !== null) window.turnstile.reset(widgetId);
    }
  });

  const params = new URLSearchParams(location.search);
  const kind = params.get('contact');
  const message = params.get('message');
  if ((kind === 'success' || kind === 'error') && message) {
    const section = document.getElementById('contact');
    // Show the redirect message immediately beneath the heading, even on phones.
    section.querySelector('h2').after(status);
    form.addEventListener('submit', () => form.append(status), { once: true, capture: true });
    history.replaceState({}, document.title, location.pathname + '#contact');
    report(kind, message);
    section.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
}

setupNavigation();
setupOpening();
setupVisit();
updateEvents();
window.addEventListener('pageshow', event => {
  if (event.persisted) updateEvents();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateEvents();
});
setupGallery();
setupContact();
