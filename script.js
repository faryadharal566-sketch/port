(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);

  /* Animated network background */
  const cv = $('#bg'), cx = cv.getContext('2d');
  let W, H, dots = [], mouse = { x: -999, y: -999 }, dot = '62,230,208';
  const resize = () => {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    const n = Math.min(90, Math.floor(W * H / 16000));
    dots = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .45, vy: (Math.random() - .5) * .45, r: Math.random() * 1.8 + .6 }));
  };
  const draw = () => {
    cx.clearRect(0, 0, W, H);
    const g = cx.createRadialGradient(W * .8, H * .1, 0, W * .8, H * .1, W * .6);
    g.addColorStop(0, 'rgba(139,123,255,.16)'); g.addColorStop(1, 'transparent');
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    for (const d of dots) {
      d.x += d.vx; d.y += d.vy;
      if (d.x < 0 || d.x > W) d.vx *= -1;
      if (d.y < 0 || d.y > H) d.vy *= -1;
      const mx = d.x - mouse.x, my = d.y - mouse.y, md = Math.hypot(mx, my);
      if (md < 120) { d.x += mx / md * 1.2; d.y += my / md * 1.2; }
      cx.beginPath(); cx.arc(d.x, d.y, d.r, 0, 6.283); cx.fillStyle = `rgba(${dot},.8)`; cx.fill();
    }
    for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
      const dist = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
      if (dist < 130) { cx.strokeStyle = `rgba(${dot},${.2 * (1 - dist / 130)})`; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(dots[i].x, dots[i].y); cx.lineTo(dots[j].x, dots[j].y); cx.stroke(); }
    }
    if (!reduce) requestAnimationFrame(draw);
  };
  addEventListener('resize', resize);
  addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  resize(); draw();

  /* Typing roles */
  const roles = ['Full Stack Web Developer', 'Node.js & Express Developer', 'Django Developer', 'Frontend Designer'];
  const typed = $('#typed'); let ri = 0, ci = 0, del = false;
  const type = () => {
    const word = roles[ri];
    typed.textContent = word.slice(0, ci);
    if (!del && ci === word.length) { del = true; return setTimeout(type, 1500); }
    if (del && ci === 0) { del = false; ri = (ri + 1) % roles.length; }
    ci += del ? -1 : 1;
    setTimeout(type, del ? 35 : 75);
  };
  reduce ? (typed.textContent = roles[0]) : type();

  /* Nav, progress bar, mobile menu */
  const nav = $('#nav'), bar = $('#progress'), links = $('#links');
  addEventListener('scroll', () => {
    nav.classList.toggle('solid', scrollY > 40);
    bar.style.width = (scrollY / (document.body.scrollHeight - innerHeight) * 100) + '%';
  }, { passive: true });
  $('#burger').onclick = () => links.classList.toggle('open');
  links.addEventListener('click', () => links.classList.remove('open'));

  /* Reveal, counters, skill bars */
  const count = (el) => {
    const to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now();
    const step = (t) => { const p = Math.min((t - t0) / 1400, 1); el.textContent = Math.round(to * p) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(count);
    e.target.querySelectorAll('.bar').forEach((b) => { b.style.setProperty('--v', b.dataset.v); b.classList.add('go'); });
    io.unobserve(e.target);
  }), { threshold: .15 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  /* Photo tilt */
  const tilt = $('#tilt');
  if (!reduce && matchMedia('(hover:hover)').matches) {
    const box = tilt.parentElement;
    box.addEventListener('mousemove', (e) => {
      const r = box.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      tilt.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) scale(1.03)`;
    });
    box.addEventListener('mouseleave', () => (tilt.style.transform = ''));
  }

  /* Contact form: database mein save hota hai; server na ho to WhatsApp par jata hai */
  $('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#fname').value.trim(), msg = $('#fmsg').value.trim(), contact = $('#fcontact').value.trim();
    const out = $('#formMsg'), btn = $('#fbtn');
    const toWhatsApp = () => window.open('https://wa.me/923421007140?text=' + encodeURIComponent(`Hello Faryad, I'm ${name}.\n${msg}`), '_blank', 'noopener');
    btn.disabled = true; out.className = 'form-msg'; out.textContent = 'Sending...';
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, contact, message: msg, website: $('#fweb').value }) });
      if (res.status === 404 || res.status === 405) throw new Error('offline');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Message send nahi ho saka');
      out.classList.add('ok'); out.textContent = 'Thank you! Your message has been sent. I will reply soon.';
      $('#form').reset();
    } catch (err) {
      if (err.message === 'offline' || err instanceof TypeError) { out.textContent = 'Opening WhatsApp instead...'; toWhatsApp(); }
      else { out.classList.add('bad'); out.textContent = err.message; }
    } finally { btn.disabled = false; }
  });

  /* Theme toggle (dark / light), remembered */
  const root = document.documentElement, tbtn = $('#theme');
  const applyTheme = (t) => {
    if (t === 'light') root.dataset.theme = 'light'; else delete root.dataset.theme;
    dot = t === 'light' ? '10,156,138' : '62,230,208';
    tbtn.innerHTML = `<i class="fa-solid fa-${t === 'light' ? 'sun' : 'moon'}"></i>`;
    document.querySelector('meta[name=theme-color]').content = t === 'light' ? '#f3f6ff' : '#080d1c';
  };
  let saved = null; try { saved = localStorage.getItem('theme'); } catch {}
  applyTheme(saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  tbtn.onclick = () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next); try { localStorage.setItem('theme', next); } catch {}
  };

  /* Intro screen, cursor glow, card spotlight, active nav link */
  addEventListener('load', () => setTimeout(() => $('#pre').classList.add('done'), 900));
  const glow = $('#glow');
  addEventListener('mousemove', (e) => { glow.style.transform = `translate(${e.clientX - 210}px,${e.clientY - 210}px)`; });
  document.querySelectorAll('.card,.svc,.wa-card').forEach((el) => el.addEventListener('mousemove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));
  const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) document.querySelectorAll('#links a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));

  $('#year').textContent = new Date().getFullYear();
})();
