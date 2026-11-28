/* =========================================================
   Motor compartido de los portfolios (sin dependencias)
   ========================================================= */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const app = document.querySelector('.app');
  const W = 1440;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const key = body.dataset.key || 'pf';
  let s = 1;

  /* ---------- Escala del escenario ---------- */
  let onFit = null;
  const fit = () => {
    const ns = root.clientWidth / W;
    if (ns === s && onFit) return;
    s = ns;
    root.style.setProperty('--s', s.toFixed(5));
    if (onFit) onFit();
  };
  fit();
  addEventListener('resize', fit);
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(root);

  /* ---------- Utilidades de marcado ---------- */
  // Trazos que se dibujan
  document.querySelectorAll('.draw path').forEach(p => p.setAttribute('pathLength', '1'));

  // Separar letras
  document.querySelectorAll('[data-split-in],[data-split-hover]').forEach(el => {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    [...text].forEach((ch, i) => {
      const span = document.createElement('span');
      span.className = 'ch';
      span.style.setProperty('--i', i);
      span.setAttribute('aria-hidden', 'true');
      span.textContent = ch === ' ' ? ' ' : ch;
      el.append(span);
    });
  });

  // Cometas que recorren un trazo SVG
  const NS = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('svg[data-comet]').forEach((svg, i) => {
    const path = svg.querySelectorAll('path')[+(svg.dataset.cometPath || 0)];
    if (!path) return;
    if (!path.id) path.id = 'comet-path-' + i;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', svg.dataset.cometR || '5');
    c.setAttribute('fill', svg.dataset.comet);
    c.setAttribute('class', 'comet');
    const m = document.createElementNS(NS, 'animateMotion');
    m.setAttribute('dur', (svg.dataset.cometDur || 11) + 's');
    m.setAttribute('repeatCount', 'indefinite');
    if (svg.dataset.cometReverse) { m.setAttribute('keyPoints', '1;0'); m.setAttribute('keyTimes', '0;1'); m.setAttribute('calcMode', 'linear'); }
    const mp = document.createElementNS(NS, 'mpath');
    mp.setAttribute('href', '#' + path.id);
    m.append(mp); c.append(m); svg.append(c);
  });

  /* ---------- Tema claro / oscuro ---------- */
  const syncToggles = () => document.querySelectorAll('[data-theme-toggle]')
    .forEach(b => b.setAttribute('aria-pressed', String(root.classList.contains('dark'))));
  try { if (localStorage.getItem(key + ':theme') === 'dark') root.classList.add('dark'); } catch (e) {}
  syncToggles();
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-theme-toggle]')) return;
    root.classList.toggle('dark');
    try { localStorage.setItem(key + ':theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch (err) {}
    syncToggles();
  });

  /* ---------- Secciones en una sola página scrolleable ---------- */
  const screens = [...document.querySelectorAll('.screen')];
  const routes = new Map(screens.map(sc => [sc.dataset.route, sc]));
  const mode = body.dataset.transition || 'circle';
  let current = null, origin = null, lastPos = null, jumping = false;
  let mx = 0, my = 0;
  const H = () => 1024 * s;

  // marcadores de snap (uno por sección, en su posición sin "sticky")
  const snaps = screens.map(() => { const m = document.createElement('i'); m.className = 'snap'; m.setAttribute('aria-hidden', 'true'); app.append(m); return m; });
  const layout = () => {
    const h = H();
    root.style.setProperty('--appw', root.clientWidth + 'px');
    root.style.setProperty('--apph', h + 'px');
    root.style.setProperty('--stick', Math.min(0, innerHeight - h) + 'px');
    snaps.forEach((m, i) => { m.style.top = (i * h) + 'px'; m.style.height = h + 'px'; });
  };
  layout();
  onFit = () => { layout(); onScroll(); };
  addEventListener('resize', () => { layout(); onScroll(); });

  const typeIn = scr => scr.querySelectorAll('[data-type]').forEach(el => {
    if (el.dataset.full === undefined) el.dataset.full = el.textContent;
    const full = el.dataset.full;
    clearTimeout(el._t);
    el.textContent = '';
    el.classList.remove('typed');
    el.classList.add('typing');
    let i = 0;
    const step = () => {
      el.textContent = full.slice(0, ++i);
      if (i < full.length) el._t = setTimeout(step, 26 + Math.random() * 45);
      else { el.classList.remove('typing'); el.classList.add('typed'); }
    };
    el._t = setTimeout(step, reduce ? 0 : (+el.dataset.type || 0));
  });

  const activate = sc => {
    if (sc.classList.contains('active')) return;
    sc.querySelectorAll('[data-in]').forEach(el => el.classList.remove('done'));
    sc.classList.add('active');
    typeIn(sc);
    sc.dispatchEvent(new CustomEvent('screen:enter', { bubbles: true }));
  };
  const deactivate = sc => {
    if (!sc.classList.contains('active')) return;
    sc.classList.remove('active');
    sc.querySelectorAll('[data-type]').forEach(el => { clearTimeout(el._t); });
  };

  const setCurrent = sc => {
    if (sc === current) return;
    current = sc;
    if (sc.dataset.title) document.title = sc.dataset.title;
    if (!jumping) history.replaceState(null, '', '#' + sc.dataset.route);
  };

  // Estado de cada sección según cuánto se ve (la siguiente la va tapando)
  let ticking = false;
  function onScroll() {
    ticking = false;
    const vh = innerHeight;
    let best = null, bestVis = -1;
    screens.forEach((sc, i) => {
      const r = sc.getBoundingClientRect();
      const next = screens[i + 1];
      const nextTop = next ? next.getBoundingClientRect().top : Infinity;
      const top = Math.max(0, r.top), bottom = Math.min(vh, r.bottom, nextTop);
      const vis = Math.max(0, bottom - top);
      const ratio = vis / Math.min(vh, r.height);
      const cover = next ? Math.min(1, Math.max(0, (Math.min(vh, r.bottom) - nextTop) / Math.min(vh, r.height))) : 0;
      sc.style.setProperty('--cover', cover.toFixed(3));
      sc.classList.toggle('off', vis <= 0);
      if (ratio > .22) activate(sc);
      else if (vis <= 0) deactivate(sc);
      if (vis > bestVis) { bestVis = vis; best = sc; }
    });
    if (best) setCurrent(best);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  // Saltar a una sección: scroll suave si es la vecina, transición si es lejos
  const veil = Object.assign(document.createElement('div'), { className: mode === 'curtain' ? 'curtain' : 'veil' });
  body.append(veil);
  const topOf = sc => app.getBoundingClientRect().top + scrollY + screens.indexOf(sc) * H();
  const goTo = (sc, smoothOK = true) => {
    if (!sc) return;
    const from = current ? screens.indexOf(current) : 0;
    const dist = Math.abs(screens.indexOf(sc) - from);
    lastPos = scrollY;
    history.replaceState(null, '', '#' + sc.dataset.route);
    if (reduce || !smoothOK) { scrollTo({ top: topOf(sc), behavior: 'instant' }); onScroll(); return; }
    if (dist <= 1) { scrollTo({ top: topOf(sc), behavior: 'smooth' }); return; }
    jumping = true;
    const o = origin || { x: innerWidth / 2, y: innerHeight / 2 };
    const land = () => {
      sc.classList.remove('active');               // vuelve a disparar sus animaciones
      scrollTo({ top: topOf(sc), behavior: 'instant' });
      onScroll();
    };
    if (mode === 'curtain') {
      veil.classList.remove('run'); void veil.offsetWidth; veil.classList.add('run');
      setTimeout(land, 460);
      setTimeout(() => { jumping = false; }, 1000);
    } else {
      veil.style.setProperty('--cx', o.x + 'px'); veil.style.setProperty('--cy', o.y + 'px');
      veil.style.setProperty('--ux', (innerWidth - o.x) + 'px'); veil.style.setProperty('--uy', (innerHeight * .5) + 'px');
      veil.classList.remove('uncover'); veil.classList.add('cover');
      setTimeout(() => {
        land();
        veil.classList.remove('cover'); veil.classList.add('uncover');
        setTimeout(() => { veil.classList.remove('uncover'); jumping = false; }, 650);
      }, 560);
    }
  };

  document.addEventListener('pointerdown', e => { origin = { x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener('keydown', () => { origin = null; }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#/"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (a.hasAttribute('data-return') && lastPos !== null && current && current.dataset.route === '/menu') {
      scrollTo({ top: lastPos, behavior: reduce ? 'instant' : 'smooth' });
      lastPos = null;
      return;
    }
    goTo(routes.get(decodeURI(a.getAttribute('href').slice(1))) || screens[0]);
  });
  addEventListener('hashchange', () => goTo(routes.get(decodeURI(location.hash.slice(1))) || screens[0]));

  // Teclado: ← → entre proyectos, Esc para volver
  addEventListener('keydown', e => {
    if (lightbox.classList.contains('open')) { if (e.key === 'Escape') closeLb(); return; }
    if (!current || e.target.closest?.('input,textarea')) return;
    const r = k => routes.get(current.dataset[k]);
    if (e.key === 'ArrowRight' && current.dataset.next) goTo(r('next'));
    if (e.key === 'ArrowLeft' && current.dataset.prev) goTo(r('prev'));
    if (e.key === 'Escape' && current.dataset.back) goTo(r('back'));
  });

  // Marca las animaciones de entrada terminadas (libera transform para los hovers)
  document.addEventListener('animationend', e => {
    const el = e.target;
    if (el.hasAttribute && el.hasAttribute('data-in') && e.animationName.startsWith('in-')) el.classList.add('done');
  });

  /* ---------- Parallax con el mouse ---------- */
  let tx = 0, ty = 0, raf = 0;
  const tick = () => {
    mx += (tx - mx) * .07; my += (ty - my) * .07;
    app.style.setProperty('--mx', mx.toFixed(3)); app.style.setProperty('--my', my.toFixed(3));
    raf = Math.abs(tx - mx) + Math.abs(ty - my) > .002 ? requestAnimationFrame(tick) : 0;
  };
  if (!reduce && fine) addEventListener('pointermove', e => {
    tx = e.clientX / innerWidth * 2 - 1;
    ty = e.clientY / innerHeight * 2 - 1;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });

  /* ---------- Cursor ---------- */
  if (fine && !reduce) {
    const ring = Object.assign(document.createElement('div'), { className: 'cursor' });
    const dot = Object.assign(document.createElement('div'), { className: 'cursor-dot' });
    body.append(ring, dot);
    let x = -100, y = -100, rx = -100, ry = -100;
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate(${x}px,${y}px)`;
      ring.classList.add('on'); dot.classList.add('on');
      ring.classList.toggle('hover', !!e.target.closest?.('a,button,[data-hover],[data-zoom]'));
    }, { passive: true });
    addEventListener('pointerdown', () => ring.classList.add('down'));
    addEventListener('pointerup', () => ring.classList.remove('down'));
    document.addEventListener('mouseleave', () => { ring.classList.remove('on'); dot.classList.remove('on'); });
    const loop = () => {
      rx += (x - rx) * .2; ry += (y - ry) * .2;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- Magnético ---------- */
  if (fine && !reduce) document.querySelectorAll('[data-magnetic]').forEach(el => {
    const k = +el.dataset.magnetic || .35;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) / s;
      const dy = (e.clientY - r.top - r.height / 2) / s;
      el.style.translate = `${(dx * k).toFixed(1)}px ${(dy * k).toFixed(1)}px`;
    });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  });

  /* ---------- Tilt 3D ---------- */
  if (fine && !reduce) document.querySelectorAll('[data-tilt]').forEach(el => {
    const m = +el.dataset.tilt || 8;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--ry', (px * m).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-py * m).toFixed(2) + 'deg');
      el.style.setProperty('--gx', ((px + .5) * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', ((py + .5) * 100).toFixed(1) + '%');
      el.classList.add('tilting');
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
      el.classList.remove('tilting');
    });
  });

  /* ---------- Lightbox ---------- */
  const lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.innerHTML = '<img alt=""><button class="lb-close" aria-label="Cerrar imagen">×</button><p class="lb-cap"></p>';
  body.append(lightbox);
  const closeLb = () => lightbox.classList.remove('open');
  document.addEventListener('click', e => {
    const z = e.target.closest('[data-zoom]');
    if (z) {
      e.preventDefault();
      const img = lightbox.querySelector('img');
      img.style.width = '';
      img.onload = () => {
        const w = Math.min(innerWidth * .88, Math.max(img.naturalWidth, Math.min(640, img.naturalWidth * 2.2)));
        const h = w * img.naturalHeight / img.naturalWidth;
        const k = h > innerHeight * .84 ? innerHeight * .84 / h : 1;
        img.style.width = (w * k) + 'px';
      };
      img.src = z.dataset.zoom || z.querySelector('img')?.src || '';
      img.alt = z.getAttribute('aria-label') || '';
      lightbox.querySelector('.lb-cap').textContent = z.getAttribute('aria-label') || '';
      lightbox.classList.add('open');
      lightbox.querySelector('.lb-close').focus({ preventScroll: true });
      return;
    }
    if (e.target.closest('.lightbox')) closeLb();
  });

  /* ---------- Chispas al hacer click ---------- */
  const glyphs = body.dataset.sparkle ? [...body.dataset.sparkle] : null;
  if (glyphs && !reduce) document.addEventListener('pointerdown', e => {
    if (e.target.closest('.lightbox')) return;
    for (let i = 0; i < 7; i++) {
      const sp = document.createElement('span');
      sp.className = 'spark';
      sp.textContent = glyphs[Math.random() * glyphs.length | 0];
      const a = Math.random() * Math.PI * 2, d = 34 + Math.random() * 56;
      sp.style.left = e.clientX + 'px';
      sp.style.top = e.clientY + 'px';
      sp.style.fontSize = (12 + Math.random() * 12) + 'px';
      sp.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      sp.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
      sp.style.setProperty('--r', (Math.random() * 360 - 180).toFixed(0) + 'deg');
      body.append(sp);
      sp.addEventListener('animationend', () => sp.remove());
    }
  });

  /* ---------- Arranque ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const start = () => {
    layout();
    const first = routes.get(decodeURI(location.hash.slice(1)));
    if (first && first !== screens[0]) scrollTo({ top: topOf(first), behavior: 'instant' });
    body.classList.add('ready');
    onScroll();
  };
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 1800))]).then(start);

  window.Portfolio = { go: r => goTo(routes.get(r)), get current() { return current; } };
})();
