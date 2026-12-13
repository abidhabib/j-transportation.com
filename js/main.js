/* J Transportation LLC — motion & interactions
   GSAP + ScrollTrigger + Lenis (all optional: the page works without them) */
(() => {
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap && window.ScrollTrigger ? window.gsap : null;
  if (!G) html.classList.add('no-gsap');

  /* ---------- year ---------- */
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- split words ---------- */
  $$('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w"><span class="wi">${w}</span></span>`).join(' ');
  });

  /* ---------- smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && G && !reduce) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    G.ticker.add(t => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }
  const scrollToEl = (target) => {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: -60, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------- nav ---------- */
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-solid', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const burger = $('.nav__burger'), menu = $('#menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', !open);
    document.body.classList.toggle('locked', open);
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    if (menu.classList.contains('is-open')) setMenu(false);
    scrollToEl(id === '#top' ? 0 : target);
  }));

  const links = $$('.nav__links a');
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(l => { const s = $(l.getAttribute('href')); if (s) spy.observe(s); });

  /* ---------- hero light streaks (canvas) ---------- */
  const fx = $('#fx');
  let speedBoost = 0;
  if (fx) {
    const ctx = fx.getContext('2d');
    let w, h, dpr, vx, vy, running = true;
    const N = reduce ? 55 : 90;
    const parts = [];
    const colors = ['255,255,255', '255,255,255', '255,181,71', '238,44,63'];
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = fx.clientWidth; h = fx.clientHeight;
      fx.width = w * dpr; fx.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      vx = w * (w < 760 ? 0.7 : 0.62); vy = h * 0.6;
    };
    const spawn = (p, fresh) => {
      p.a = Math.random() * Math.PI * 2;
      p.d = fresh ? Math.random() * Math.max(w, h) * 0.7 : 10 + Math.random() * 40;
      p.v = 0.6 + Math.random() * 1.6;
      p.c = colors[(Math.random() * colors.length) | 0];
      p.wd = Math.random() < 0.15 ? 2 : 1;
    };
    resize();
    for (let i = 0; i < N; i++) { const p = {}; spawn(p, true); parts.push(p); }
    addEventListener('resize', resize);
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) loop(); }).observe(fx);
    const maxD = () => Math.hypot(w, h) * 0.75;
    function loop() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const boost = 1 + speedBoost;
      const M = maxD();
      for (const p of parts) {
        p.d += p.v * (1 + p.d / 90) * boost;
        if (p.d > M) spawn(p, false);
        const len = Math.min(220, 6 + p.d * 0.16) * (0.6 + boost * 0.4);
        const cx = Math.cos(p.a), cy = Math.sin(p.a) * 0.62;
        const x1 = vx + cx * p.d, y1 = vy + cy * p.d;
        const x2 = vx + cx * (p.d + len), y2 = vy + cy * (p.d + len);
        const alpha = Math.min(0.5, (p.d / M) * 0.8);
        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, `rgba(${p.c},0)`);
        g.addColorStop(1, `rgba(${p.c},${alpha})`);
        ctx.strokeStyle = g; ctx.lineWidth = p.wd;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      speedBoost *= 0.94;
      requestAnimationFrame(loop);
    }
    loop();
    if (lenis) lenis.on('scroll', ({ velocity }) => { speedBoost = Math.min(6, speedBoost + Math.abs(velocity) * 0.08); });
    else addEventListener('scroll', () => { speedBoost = Math.min(6, speedBoost + 0.4); }, { passive: true });
  }

  /* ---------- odometer digits (built always; animated with GSAP) ---------- */
  const odos = $$('[data-odo]').map(el => {
    const val = el.dataset.odo, suf = el.dataset.suffix || '';
    el.innerHTML = '';
    el.setAttribute('aria-label', val + suf);
    const cols = [...val].map(ch => {
      const d = document.createElement('span'); d.className = 'odo__digit'; d.setAttribute('aria-hidden', 'true');
      const s = document.createElement('span');
      s.innerHTML = Array.from({ length: 20 }, (_, i) => `<i>${i % 10}</i>`).join('');
      d.appendChild(s); el.appendChild(d);
      return { s, n: +ch };
    });
    if (suf) { const sf = document.createElement('span'); sf.className = 'odo__suf'; sf.textContent = suf; sf.setAttribute('aria-hidden', 'true'); el.appendChild(sf); }
    return { el, cols };
  });
  const setOdo = (o, final) => o.cols.forEach(c => { c.s.style.transform = `translateY(${-(final ? c.n + 10 : 0) * 5}%)`; });
  if (!G) odos.forEach(o => setOdo(o, true));

  /* ---------- tabs ---------- */
  const tabs = $$('.tab'), ink = $('.tabs__ink');
  const moveInk = t => { if (!t || !ink) return; ink.style.width = t.offsetWidth + 'px'; ink.style.transform = `translateX(${t.offsetLeft}px)`; };
  const activate = (t, focus) => {
    tabs.forEach(x => {
      const on = x === t;
      x.classList.toggle('is-active', on); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      const p = document.getElementById(x.getAttribute('aria-controls'));
      p.hidden = !on; p.classList.toggle('is-entering', on);
    });
    moveInk(t); if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activate(t));
    t.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') activate(tabs[(i + 1) % tabs.length], true);
      if (e.key === 'ArrowLeft') activate(tabs[(i - 1 + tabs.length) % tabs.length], true);
    });
  });
  const inkInit = () => moveInk($('.tab.is-active'));
  addEventListener('resize', inkInit); addEventListener('load', inkInit);
  if (document.fonts) document.fonts.ready.then(inkInit);

  /* ---------- testimonials ---------- */
  const voices = $$('.voice'), bar = $('.voices__progress span'), count = $('.voices__count b');
  let vi = 0, vTween = null, vTimer = null;
  const showVoice = i => {
    vi = (i + voices.length) % voices.length;
    voices.forEach((v, j) => { v.classList.toggle('is-active', j === vi); v.setAttribute('aria-hidden', j !== vi); });
    count.textContent = String(vi + 1).padStart(2, '0');
    if (G) {
      if (vTween) vTween.kill();
      vTween = G.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 7, ease: 'none', onComplete: () => showVoice(vi + 1) });
    } else {
      clearTimeout(vTimer); vTimer = setTimeout(() => showVoice(vi + 1), 7000);
    }
  };
  $$('.vbtn').forEach(b => b.addEventListener('click', () => showVoice(vi + +b.dataset.dir)));
  const stage = $('.voices__stage');
  stage.addEventListener('mouseenter', () => vTween && vTween.pause());
  stage.addEventListener('mouseleave', () => vTween && vTween.resume());
  let tx = null;
  stage.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) showVoice(vi + (dx < 0 ? 1 : -1)); tx = null; });
  showVoice(0);

  /* ---------- quote form → email to John ---------- */
  const form = $('#quoteForm');
  if (form) {
    const status = $('.form__status', form);
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('[required]', form).forEach(inp => {
        const v = inp.value.trim() && (inp.type !== 'email' || /\S+@\S+\.\S+/.test(inp.value));
        inp.closest('.field').classList.toggle('is-invalid', !v); if (!v) ok = false;
      });
      if (!ok) { status.style.color = ''; status.textContent = 'Add your name, phone and a valid email to send.'; return; }
      const d = Object.fromEntries(new FormData(form));
      const body = [`Name: ${d.name}`, `Company: ${d.company || '-'}`, `Phone: ${d.phone}`, `Email: ${d.email}`, `About: ${d.type}`, `Pickup: ${d.origin || '-'}`, `Delivery: ${d.destination || '-'}`, '', d.message || ''].join('\n');
      location.href = `mailto:John@j-transportation.com?subject=${encodeURIComponent(`Website request — ${d.type} — ${d.name}`)}&body=${encodeURIComponent(body)}`;
      status.style.color = '#0f6b3a';
      status.textContent = 'Request ready — send it from your email app.';
    });
    $$('input', form).forEach(i => i.addEventListener('input', () => i.closest('.field').classList.remove('is-invalid')));
  }

  /* ==========================================================
     GSAP SCENES
     ========================================================== */
  if (!G) {
    $$('.rstep').forEach(s => s.classList.add('is-lit'));
    return;
  }
  G.registerPlugin(ScrollTrigger);

  /* magnetic buttons */
  if (fine) {
    $$('.magnetic').forEach(b => {
      const xTo = G.quickTo(b, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = G.quickTo(b, 'y', { duration: 0.6, ease: 'power3' });
      b.addEventListener('mousemove', e => {
        const r = b.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.25);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      b.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }

  /* initial states */
  const heroFades = $$('.hero [data-fade]');
  G.set('.hero__title .wi', { yPercent: 115 });
  G.set(heroFades, { y: 30, opacity: 0 });
  G.set('.nav', { y: -20, opacity: 0 });
  const restFades = $$('[data-fade]').filter(el => !el.closest('.hero'));
  G.set(restFades, { y: 44, opacity: 0 });

  /* intro → hero sequence */
  if (lenis) lenis.stop();
  const tl = G.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.intro__logo', { opacity: 1, duration: 0.6, ease: 'power2.out' })
    .to('.intro__road span', { scaleX: 1, duration: 0.9, ease: 'power3.inOut' }, '<0.1')
    .to('.intro', { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '+=0.1')
    .from('.hero__media img', { scale: 1.35, duration: 2.4 }, '-=0.75')
    .to('.hero__title .wi', { yPercent: 0, duration: 1.3, stagger: 0.07 }, '-=2.1')
    .to(heroFades, { y: 0, opacity: 1, duration: 1.1, stagger: 0.1 }, '-=1.0')
    .to('.nav', { y: 0, opacity: 1, duration: 1 }, '<')
    .add(() => { if (lenis) lenis.start(); $('.intro').style.display = 'none'; speedBoost = 5; }, '-=1.6');
  // safety net: never leave the intro covering the page (throttled tabs, slow devices)
  setTimeout(() => { if (tl.progress() < 1) tl.progress(1); }, 4000);
  addEventListener('scroll', () => { if (tl.progress() < 0.6) tl.progress(1); }, { once: true, passive: true });

  /* hero scroll: push in, lift copy */
  if (!reduce) G.to('.hero__media img', { scale: 1.18, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  G.to('.hero__inner', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });

  /* split headings */
  $$('[data-split]').forEach(el => {
    if (el.closest('.hero')) return;
    G.from($$('.wi', el), {
      yPercent: 115, duration: 1.2, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: el, start: 'top 86%' }
    });
  });

  /* fade-ups */
  ScrollTrigger.batch(restFades, {
    start: 'top 90%',
    onEnter: b => G.to(b, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true })
  });

  /* trailer roll-up doors */
  $$('.leader').forEach(card => {
    const frame = $('.leader__frame', card);
    const t = G.timeline({ scrollTrigger: { trigger: frame, start: 'top 78%', end: 'top 18%', scrub: 0.7 } });
    t.to($('.door', frame), { yPercent: -100, ease: 'power1.in' })
     .to($('img', frame), { scale: 1, ease: 'none' }, 0);
    G.from($$('.leader__name, .leader__info > *', card), {
      y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07,
      scrollTrigger: { trigger: frame, start: 'top 55%' }
    });
  });

  /* about photo parallax */
  G.to('.about__photo img', { yPercent: -14, ease: 'none', scrollTrigger: { trigger: '.about__photo', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* odometers */
  odos.forEach((o, k) => {
    ScrollTrigger.create({
      trigger: o.el, start: 'top 88%', once: true,
      onEnter: () => o.cols.forEach((c, i) => G.to(c.s, { yPercent: -(c.n + 10) * 5, duration: 2.2 + i * 0.25 + k * 0.1, ease: 'power4.out' }))
    });
  });

  /* services lane: pinned horizontal drive (desktop) */
  const mm = G.matchMedia();
  mm.add('(min-width: 900px)', () => {
    const track = $('.lane__track');
    const truck = $('.truck-wrap');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const lt = G.timeline({
      scrollTrigger: {
        trigger: '.lane', start: 'top top', end: () => '+=' + dist() * 1.1,
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1
      }
    });
    lt.to(track, { x: () => -dist(), ease: 'none' }, 0)
      .fromTo(truck, { x: 0 }, { x: () => innerWidth - truck.offsetWidth - 2 * parseFloat(getComputedStyle(truck).left), ease: 'none' }, 0);
    G.from($$('.stop', track), { y: 80, opacity: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.lane', start: 'top 60%' } });
  });
  mm.add('(max-width: 899px)', () => {
    G.from('.truck-wrap', { x: -320, duration: 2.2, ease: 'expo.out', scrollTrigger: { trigger: '.road', start: 'top 95%' } });
  });

  /* process route draw + lit pins */
  const steps = $$('.rstep');
  mm.add('(min-width: 960px)', () => {
    G.fromTo('.route__draw', { strokeDasharray: 1, strokeDashoffset: 1 }, {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: {
        trigger: '.route', start: 'top 75%', end: 'top 25%', scrub: 0.8,
        onUpdate: self => steps.forEach((s, i) => s.classList.toggle('is-lit', self.progress >= i * 0.25 + 0.02))
      }
    });
  });
  mm.add('(max-width: 959px)', () => {
    steps.forEach(s => ScrollTrigger.create({ trigger: s, start: 'top 75%', onEnter: () => s.classList.add('is-lit') }));
  });

  /* contact background drift */
  G.fromTo('.contact__bg', { scale: 1.2, yPercent: -6 }, { scale: 1.05, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* footer big type slides in */
  G.from('.footer__big span', { xPercent: (i) => (i ? 30 : -30), opacity: 0, ease: 'expo.out', duration: 1.6, stagger: 0.1, scrollTrigger: { trigger: '.footer', start: 'top 85%' } });

  /* drive banner image zoom */
  G.fromTo('.drive__bg', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.drive', start: 'top bottom', end: 'bottom top', scrub: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
