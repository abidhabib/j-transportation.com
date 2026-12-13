/* J Transportation — Midwest coverage map
   Trucks drive every lane, hubs flash on arrival, a split-flap board cycles origin states. */
(() => {
  const sec = document.getElementById('coverage');
  if (!sec) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = sec.querySelector('.cmap');
  const tilt = sec.querySelector('.maptilt');
  const stage = sec.querySelector('.mapstage');
  const G = window.gsap && window.ScrollTrigger ? window.gsap : null;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* phones: zoom the map into the seven origin states */
  const fitView = () => svg.setAttribute('viewBox', innerWidth < 700 ? '490 74 300 300' : '430 64 470 392');
  fitView();
  matchMedia('(max-width: 699px)').addEventListener('change', fitView);

  /* ---------- trucks on lanes ---------- */
  const lanes = [...svg.querySelectorAll('.lane')];
  const trailsG = svg.querySelector('.cmap__trails');
  const trucksG = svg.querySelector('.cmap__trucks');
  const hubs = {};
  svg.querySelectorAll('.hub').forEach(h => { hubs[h.dataset.hub] = h; });

  const trucks = [];
  lanes.forEach((ln, i) => {
    const len = ln.getTotalLength();
    const out = ln.classList.contains('lane--out');
    const n = out ? 1 : (len > 70 ? 2 : 1);
    for (let k = 0; k < n; k++) {
      const tl = Math.min(out ? 46 : 34, len * 0.4);
      const trail = document.createElementNS(NS, 'path');
      trail.setAttribute('d', ln.getAttribute('d'));
      trail.setAttribute('class', 'trail ' + (out ? 'trail--out' : 'trail--local'));
      trail.style.strokeDasharray = `${tl} ${len + tl + 10}`;
      trailsG.appendChild(trail);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'mtruck');
      g.innerHTML = '<circle class="mt-glow" r="6.5"/><rect class="mt-body" x="-7.4" y="-2.4" width="10" height="4.8" rx=".7"/><rect class="mt-stripe" x="-7.4" y=".9" width="10" height=".7"/><rect class="mt-cab" x="3.1" y="-2.3" width="4.1" height="4.6" rx="1"/><rect class="mt-win" x="5.4" y="-1.7" width="1.3" height="3.4" rx=".3"/>';
      trucksG.appendChild(g);
      trucks.push({
        ln, len, tl, trail, g, out,
        pos: Math.random() * len,
        dir: out ? 1 : (k % 2 ? -1 : 1),
        speed: (out ? 20 : 16) + Math.random() * 16,
        wait: 0
      });
    }
  });

  const flashHub = name => {
    const h = hubs[name]; if (!h) return;
    h.classList.remove('is-flash'); void h.getBBox(); h.classList.add('is-flash');
    setTimeout(() => h.classList.remove('is-flash'), 700);
  };

  const place = t => {
    const p = t.ln.getPointAtLength(t.pos);
    const q = t.ln.getPointAtLength(Math.max(0, Math.min(t.len, t.pos + t.dir * 1.2)));
    const a = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
    t.g.setAttribute('transform', `translate(${p.x.toFixed(2)},${p.y.toFixed(2)}) rotate(${a.toFixed(1)})`);
    t.trail.style.strokeDashoffset = t.dir > 0 ? -(t.pos - t.tl) : -t.pos;
    let o = 1;
    if (t.out) o = Math.min(1, (t.len - t.pos) / 30, t.pos / 12 + 0.2);
    t.g.style.opacity = o; t.trail.style.opacity = o;
  };

  let running = false, visible = false, last = 0, started = false;
  const tick = now => {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    for (const t of trucks) {
      if (t.wait > 0) { t.wait -= dt; continue; }
      t.pos += t.dir * t.speed * dt;
      if (t.out) {
        if (t.pos >= t.len) { t.pos = 0; t.wait = 0.4 + Math.random() * 1.2; }
      } else if (t.pos >= t.len || t.pos <= 0) {
        t.pos = Math.max(0, Math.min(t.len, t.pos));
        flashHub(t.dir > 0 ? t.ln.dataset.to : t.ln.dataset.from);
        t.dir *= -1; t.wait = 0.5 + Math.random() * 0.8;
      }
      place(t);
    }
    requestAnimationFrame(tick);
  };
  const run = () => { if (running || !visible || !started) return; running = true; last = performance.now(); requestAnimationFrame(tick); };
  trucks.forEach(place);

  /* ---------- state highlight + split-flap board ---------- */
  const order = ['IL', 'IN', 'WI', 'MI', 'KY', 'MO', 'OH'];
  const info = {};
  sec.querySelectorAll('.board__data li').forEach(li => { info[li.dataset.st] = { name: li.dataset.name, hubs: li.dataset.hubs }; });
  const flaps = [...sec.querySelectorAll('.flap')];
  const nameEl = sec.querySelector('.board__name');
  const hubsEl = sec.querySelector('.board__hubs');
  const chips = [...sec.querySelectorAll('.chip')];
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let cur = null, scrambleT = null;

  const scramble = (el, text) => {
    clearInterval(el._t);
    let i = 0; const total = text.length;
    el._t = setInterval(() => {
      i += Math.max(1, Math.round(total / 10));
      el.textContent = text.split('').map((c, k) => k < i || c === ' ' || c === '·' ? c : GLYPHS[(Math.random() * 26) | 0]).join('');
      if (i >= total) { clearInterval(el._t); el.textContent = text; }
    }, 40);
  };

  const setHot = st => {
    if (st === cur) return;
    cur = st;
    svg.classList.toggle('has-hot', !!st);
    svg.querySelectorAll('.st, .stl').forEach(e => e.classList.toggle('is-hot', e.dataset.st === st));
    chips.forEach(c => { const on = c.dataset.st === st; c.classList.toggle('is-hot', on); c.setAttribute('aria-pressed', on); });
    if (!st) return;
    st.split('').forEach((ch, i) => {
      const f = flaps[i]; if (!f) return;
      f.classList.remove('is-flip'); void f.offsetWidth; f.classList.add('is-flip');
      setTimeout(() => { f.textContent = ch; }, 220 + i * 60);
      f.style.animationDelay = (i * 60) + 'ms';
    });
    scramble(nameEl, info[st].name);
    scramble(hubsEl, info[st].hubs);
    Object.values(hubs).forEach(h => { if (h.dataset.st === st) { flashHub(h.dataset.hub); } });
  };

  let auto = null, idx = 0, paused = false;
  const startAuto = () => {
    clearInterval(auto);
    auto = setInterval(() => { if (paused || !visible) return; idx = (idx + 1) % order.length; setHot(order[idx]); }, 3200);
  };
  const userPick = st => { paused = true; idx = order.indexOf(st); setHot(st); };
  chips.forEach(c => {
    c.addEventListener('mouseenter', () => userPick(c.dataset.st));
    c.addEventListener('focus', () => userPick(c.dataset.st));
    c.addEventListener('click', () => userPick(c.dataset.st));
  });
  svg.querySelectorAll('.st').forEach(p => {
    p.addEventListener('mouseenter', () => userPick(p.dataset.st));
    p.addEventListener('click', () => userPick(p.dataset.st));
  });
  sec.querySelector('.coverage__inner').addEventListener('mouseleave', () => { paused = false; });

  /* ---------- 3D tilt follows the cursor ---------- */
  if (fine) {
    const box = sec.querySelector('.coverage__map');
    box.addEventListener('mousemove', e => {
      const r = box.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
      tilt.style.setProperty('--rx', (24 - y * 10).toFixed(2) + 'deg');
    });
    box.addEventListener('mouseleave', () => { tilt.style.removeProperty('--ry'); tilt.style.removeProperty('--rx'); });
  }

  /* ---------- visibility ---------- */
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) run(); else running = false;
  }, { threshold: 0.05 }).observe(sec);

  const begin = () => {
    if (started) return;
    started = true;
    setHot(order[0]);
    startAuto();
    run();
  };

  /* ---------- entrance sequence ---------- */
  if (!G) { begin(); return; }
  const sts = svg.querySelectorAll('.st');
  const labels = svg.querySelectorAll('.stl');
  const hubEls = svg.querySelectorAll('.hub');
  G.set(stage, { opacity: 0, y: 60, scale: 0.88 });
  G.set(tilt, { '--rx': '64deg', '--rz': '-18deg' });
  G.set(sts, { opacity: 0 });
  G.set(labels, { opacity: 0, y: 8 });
  G.set(lanes, { opacity: 0 });
  G.set(hubEls, { opacity: 0 });
  G.set([trailsG, trucksG], { opacity: 0 });

  const tl = G.timeline({ paused: true, defaults: { ease: 'expo.out' } });
  tl.to(stage, { opacity: 1, y: 0, scale: 1, duration: 1.4 })
    .to(tilt, { '--rx': '24deg', '--rz': '-4deg', duration: 2.2 }, 0)
    .to(sts, { opacity: 1, duration: 0.8, stagger: 0.12, ease: 'power2.out' }, 0.35)
    .to(labels, { opacity: 1, y: 0, duration: 0.8, stagger: 0.12 }, 0.5)
    .to(hubEls, { opacity: 1, duration: 0.5, stagger: 0.03, ease: 'power2.out' }, 1.0)
    .to(lanes, { opacity: 1, duration: 0.6, stagger: 0.025, ease: 'power2.out' }, 1.2)
    .to([trailsG, trucksG], { opacity: 1, duration: 0.8, ease: 'power2.out' }, 1.8)
    .add(() => { tilt.style.removeProperty('--rx'); tilt.style.removeProperty('--rz'); begin(); }, 1.9);

  ScrollTrigger.create({ trigger: sec, start: 'top 70%', once: true, onEnter: () => tl.play() });
  // slow scroll-linked rotation for depth
  G.to(sec.querySelector('.coverage__map'), { yPercent: -6, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
})();
