// ============ Helpers ============
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


const GITHUB_ICON = '<svg viewBox="0 0 24 24"><path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2 0-.4-.5-1.6.2-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17 6.7 18 7 18 7c.7 1.6.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3"/></svg>';
const ARROW_ICON = '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3z"/></svg>';

// ============ Projects (from /data/projects.json) ============
let PROJECTS = [];

function projectLinks(p, inModal) {
  const links = [];
  if (p.repo) links.push(`<a class="plink" href="${esc(p.repo)}" target="_blank" rel="noopener">${GITHUB_ICON} Code</a>`);
  if (p.demo) links.push(`<a class="plink" href="${esc(p.demo)}" target="_blank" rel="noopener">${ARROW_ICON} ${esc(p.demoLabel || 'Live demo')}</a>`);
  (p.extraLinks || []).forEach(l => links.push(`<a class="plink" href="${esc(l.href)}" target="_blank" rel="noopener">${ARROW_ICON} ${esc(l.label)}</a>`));
  // The case study is the deepest thing here, so it anchors the right edge of the row.
  if (!inModal && p.caseStudy) links.push(`<button class="plink plink-cta" data-case="${esc(p.id)}">Case study <span aria-hidden="true">→</span></button>`);
  return `<div class="p-links">${links.join('')}</div>`;
}

const metricsHtml = (p, limit) => (p.metrics || []).length
  ? `<div class="p-metrics">${(limit ? p.metrics.slice(0, limit) : p.metrics).map(m =>
      `<div><div class="metric-value" data-value="${esc(m.value)}">${esc(m.value)}</div><div class="metric-label">${esc(m.label)}</div></div>`).join('')}</div>`
  : '';

// ============ Screenshot gallery ============
// A shot whose file is missing removes itself, and an empty strip takes the hint with it,
// so the modal degrades to text rather than showing broken images.
function shotFailed(img) {
  const strip = img.closest('.shots');
  img.closest('.shot').remove();
  if (strip && !strip.querySelector('.shot')) {
    const hint = strip.nextElementSibling;
    if (hint && hint.classList.contains('shots-hint')) hint.remove();
    strip.remove();
  }
}

const shotsHtml = p => (p.screenshots || []).length
  ? `<div class="shots">${p.screenshots.map(s => `
      <button class="shot" type="button" data-shot="${esc(s.src)}" data-alt="${esc(s.alt || '')}">
        <img src="${esc(s.src)}" alt="${esc(s.alt || '')}" loading="lazy" decoding="async"
             ${s.w && s.h ? `width="${esc(s.w)}" height="${esc(s.h)}"` : ''}
             onerror="shotFailed(this)">
        ${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ''}
      </button>`).join('')}</div>
     <p class="shots-hint">Tap a screenshot to view it full size.</p>`
  : '';

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
let lastShot = null;
function openShot(src, alt, btn) {
  lightboxImg.src = src;
  lightboxImg.alt = alt || '';
  lastShot = btn || null;
  lightbox.classList.add('open');
  // The overlay transitions out of visibility:hidden, so focus only lands on the next frame.
  requestAnimationFrame(() => document.getElementById('lightbox-close').focus());
}
function closeShot() {
  lightbox.classList.remove('open');
  lightboxImg.src = '';
  if (lastShot) { lastShot.focus(); lastShot = null; }
}
lightbox.addEventListener('click', closeShot);

// ============ Case-study modal ============
const overlay = document.getElementById('modal-overlay');
const modalBox = overlay.querySelector('.modal');
let lastFocus = null;

// Hide the bottom fade once you've reached the end of the case study.
function modalEdge() {
  const atEnd = modalBox.scrollTop + modalBox.clientHeight >= modalBox.scrollHeight - 4;
  modalBox.classList.toggle('at-end', atEnd);
}
modalBox.addEventListener('scroll', modalEdge, { passive: true });

function openCase(id) {
  const p = PROJECTS.find(x => x.id === id);
  if (!p || !p.caseStudy) return;
  const cs = p.caseStudy;
  document.getElementById('modal-content').innerHTML = `
    <div class="p-num">${esc(p.period)}</div>
    <h2 id="modal-title">${esc(p.title)}</h2>
    ${metricsHtml(p)}
    <p class="modal-intro">${esc(cs.intro)}</p>
    ${shotsHtml(p)}
    ${(cs.sections || []).map(s => `
      <h3>${esc(s.heading)}</h3>
      ${(s.paragraphs || []).map(par => `<p>${esc(par)}</p>`).join('')}`).join('')}
    ${Object.hasOwn(demos,id)?'<a class="essay-link" href="'+offlineRoute('/blog/'+id+'/')+'">Read the engineering post →</a>':''}
    ${projectLinks(p, true)}`;
  document.querySelectorAll('#modal-content .metric-value').forEach(el=>el.textContent=el.dataset.value);
  document.querySelectorAll('#modal-content .shot').forEach(btn =>
    btn.addEventListener('click', () => openShot(btn.dataset.shot, btn.dataset.alt, btn)));
  modalBox.scrollTop = 0;
  modalEdge();
  lastFocus = document.activeElement;
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  document.getElementById('modal-close').focus({preventScroll:true});
}
function closeCase() {
  overlay.classList.remove('open');
  document.body.style.overflow = '';
  if (lastFocus) lastFocus.focus();
}
document.getElementById('modal-close').addEventListener('click', closeCase);
overlay.addEventListener('click', e => { if (e.target === overlay) closeCase(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (lightbox.classList.contains('open')) closeShot();
  else if (overlay.classList.contains('open')) closeCase();
});

// ============ Abacus (shared counter service) ============
// Free, no account, no plan tier. Backs the visitor count, the pong scoreboard, and
// the per-source counters below.
function counter(url) {
  if(['','localhost','127.0.0.1'].includes(location.hostname))return Promise.reject(new Error('Local preview'));
  return fetch(url);
}
const ABACUS = 'https://abacus.jasoncameron.dev';
const ABACUS_NS = 'adityamitra-vercel-app';

// ============ Traffic source ============
// Works out where this visit came from and counts it once per tab.
// Vercel records the raw referrer on its own, but a lot of traffic (resume PDF, email
// signature, job applications, DMs) arrives with no referrer at all and all of it
// shows up as "direct", so links I hand out carry a ?ref= tag and that tag wins.
// Vercel cannot see that tag on the free plan (query strings are stripped from the
// Pages panel, UTM reporting and custom events are paid), so the counting that
// actually matters runs through Abacus. See README > Traffic sources.
const TRACKED = [
  'linkedin', 'linkedin-post', 'github', 'resume', 'email', 'application', 'card',
  'article', 'google', 'x', 'reddit', 'hackernews', 'direct', 'other'
];

const traffic = (function () {
  const KNOWN = {
    'linkedin.com': 'linkedin', 'lnkd.in': 'linkedin',
    'github.com': 'github',
    'google.com': 'google', 'bing.com': 'bing', 'duckduckgo.com': 'duckduckgo',
    'x.com': 'x', 't.co': 'x', 'twitter.com': 'x',
    'news.ycombinator.com': 'hackernews',
    'reddit.com': 'reddit', 'out.reddit.com': 'reddit',
    'substack.com': 'substack', 'medium.com': 'medium',
    'mail.google.com': 'gmail', 'outlook.com': 'email', 'outlook.live.com': 'email'
  };

  function clean(v) {
    return String(v || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
  }

  function fromReferrer() {
    if (!document.referrer) return null;
    let host;
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); }
    catch (e) { return null; }
    if (host === location.hostname) return null;          // internal navigation
    for (const domain in KNOWN) {
      if (host === domain || host.endsWith('.' + domain)) return KNOWN[domain];
    }
    return host;
  }

  const params = new URLSearchParams(location.search);
  const tag = clean(params.get('ref') || params.get('utm_source'));
  const referred = fromReferrer();
  const source = tag || referred || 'direct';
  const medium = tag ? 'tagged' : (referred ? 'referral' : 'direct');

  // Everything outside this list lands in "other", so the counters stay a fixed,
  // readable set instead of growing a key per stray referrer.
  const bucket = TRACKED.indexOf(source) > -1 ? source : 'other';

  // First touch is the source that actually found me. Last touch is this visit.
  let first = source;
  try {
    first = localStorage.getItem('src-first') || source;
    if (!localStorage.getItem('src-first')) localStorage.setItem('src-first', source);
  } catch (e) {}

  // Count once per tab, so a reload or a hash jump isn't a fresh arrival.
  let sent = false;
  try { sent = sessionStorage.getItem('src-sent') === '1'; } catch (e) {}
  if (!sent) {
    try { sessionStorage.setItem('src-sent', '1'); } catch (e) {}

    // Layer 1: a Vercel custom event. Only recorded on Pro and above, so it is the
    // bonus, not the mechanism.
    if (window.va) {
      window.va('event', {
        name: 'visit-source',
        data: { source: source, medium: medium, first: first, landing: location.pathname }
      });
    }

    // Layer 2: one Abacus counter per source. Free, no account, no plan tier, and
    // it is the only layer that can see a ?ref= tag, because Vercel strips query
    // strings from the Pages panel and gates UTM reporting behind a paid plan.
    counter(ABACUS + '/hit/' + ABACUS_NS + '/src-' + bucket).catch(() => {});
  }

  // Strip the tag so a link copied out of the address bar doesn't carry it onward
  // and mislabel someone else's visit.
  if (tag && history.replaceState) {
    ['ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
      .forEach(k => params.delete(k));
    const q = params.toString();
    try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch { }
  }

  return { source, medium, first, bucket };
})();

// ============ Table tennis (pong) ============
const pongOverlay = document.getElementById('pong-overlay');
const pongCanvas = document.getElementById('pong-canvas');

const pong = (function () {
  const W = 720, H = 440, PX = 22, PW = 10, PH = 82, BR = 7;
  const ctx = pongCanvas.getContext('2d');
  let s = null, raf = null;
  const keys = {};

  function serve(dir) {
    s.bx = W / 2; s.by = H / 2;
    const ang = (Math.random() * 0.5 - 0.25) * Math.PI;
    s.vx = dir * 5.2 * Math.cos(ang); s.vy = 5.2 * Math.sin(ang);
  }
  function reset() {
    s = { py: H / 2 - PH / 2, ay: H / 2 - PH / 2, bx: W / 2, by: H / 2, vx: 0, vy: 0, ps: 0, as: 0, over: false, msg: '' };
    serve(Math.random() < 0.5 ? -1 : 1);
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function step() {
    if (keys.ArrowUp) s.py -= 7.5;
    if (keys.ArrowDown) s.py += 7.5;
    s.py = clamp(s.py, 0, H - PH);

    // The opponent: fast enough to feel trained, slow enough to lose
    const target = s.vx > 0 ? s.by - PH / 2 : H / 2 - PH / 2;
    s.ay = clamp(s.ay + clamp(target - s.ay, -4.1, 4.1), 0, H - PH);

    s.bx += s.vx; s.by += s.vy;
    if (s.by < BR) { s.by = BR; s.vy = Math.abs(s.vy); }
    if (s.by > H - BR) { s.by = H - BR; s.vy = -Math.abs(s.vy); }

    if (s.vx < 0 && s.bx - BR < PX + PW && s.bx > PX && s.by > s.py - BR && s.by < s.py + PH + BR) {
      s.vx = Math.min(-s.vx * 1.06, 11);
      s.vy += ((s.by - (s.py + PH / 2)) / (PH / 2)) * 2.6;
    }
    if (s.vx > 0 && s.bx + BR > W - PX - PW && s.bx < W - PX && s.by > s.ay - BR && s.by < s.ay + PH + BR) {
      s.vx = Math.max(-s.vx * 1.06, -11);
      s.vy += ((s.by - (s.ay + PH / 2)) / (PH / 2)) * 2.6;
    }
    if (s.bx < -30) { s.as++; s.as >= 5 ? end(false) : serve(1); }
    if (s.bx > W + 30) { s.ps++; s.ps >= 5 ? end(true) : serve(-1); }
  }

  function end(won) {
    s.over = true;
    s.msg = won ? '🏆 NCTTA-level confirmed. gg.' : 'the agent trained 5,000 episodes for this.';
    const mine = won ? 'pong-human' : 'pong-agent';
    const theirs = won ? 'pong-agent' : 'pong-human';
    const val = d => { const n = Number(d && d.value); return isFinite(n) ? n : 0; };
    Promise.all([
      counter(ABACUS + '/hit/' + ABACUS_NS + '/' + mine).then(r => r.json()).catch(() => null),
      counter(ABACUS + '/get/' + ABACUS_NS + '/' + theirs).then(r => r.json()).catch(() => null),
    ]).then(([a, b]) => {
      const human = val(won ? a : b);
      const agent = val(won ? b : a);
      if (s && s.over) s.board = 'all-time: humanity ' + human + ' · the agent ' + agent;
    }).catch(() => {});
  }

  function draw() {
    ctx.fillStyle = '#07070f'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(148,148,190,.22)'; ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '500 30px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(47,127,255,.55)'; ctx.fillText(s.ps, W / 2 - 60, 46);
    ctx.fillStyle = 'rgba(56,189,248,.55)'; ctx.fillText(s.as, W / 2 + 60, 46);
    ctx.fillStyle = '#2f7fff'; ctx.fillRect(PX, s.py, PW, PH);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(W - PX - PW, s.ay, PW, PH);
    ctx.fillStyle = '#f1f6fc';
    ctx.beginPath(); ctx.arc(s.bx, s.by, BR, 0, Math.PI * 2); ctx.fill();
    if (s.over) {
      ctx.fillStyle = 'rgba(9,20,34,.74)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f1f6fc'; ctx.font = '600 22px "Space Grotesk", sans-serif';
      ctx.fillText(s.msg, W / 2, H / 2 - 8);
      ctx.fillStyle = '#7d93ae'; ctx.font = '13px "JetBrains Mono", monospace';
      ctx.fillText('press R for a rematch · Esc to quit', W / 2, H / 2 + 24);
      if (s.board) {
        ctx.fillStyle = '#63a4ff'; ctx.font = '14px "JetBrains Mono", monospace';
        ctx.fillText(s.board, W / 2, H / 2 + 58);
      }
    }
  }

  function loop() { if (!s.over) step(); draw(); raf = requestAnimationFrame(loop); }

  function pointerMove(clientY) {
    const r = pongCanvas.getBoundingClientRect();
    s.py = clamp((clientY - r.top) * (H / r.height) - PH / 2, 0, H - PH);
  }
  pongCanvas.addEventListener('mousemove', e => { if (s) pointerMove(e.clientY); });
  pongCanvas.addEventListener('touchmove', e => { if (s) { e.preventDefault(); pointerMove(e.touches[0].clientY); } }, { passive: false });

  function onKey(e) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { keys[e.key] = e.type === 'keydown'; e.preventDefault(); }
    if (e.type === 'keydown' && (e.key === 'r' || e.key === 'R') && s && s.over) reset();
  }

  let lastFocus = null;
  return {
    open() {
      lastFocus = document.activeElement;
      pongOverlay.classList.add('open');
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKey);
      document.addEventListener('keyup', onKey);
      document.getElementById('pong-close').focus({ preventScroll: true });
      reset(); if (!raf) loop();
    },
    close() {
      pongOverlay.classList.remove('open');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keyup', onKey);
      cancelAnimationFrame(raf); raf = null; s = null;
      if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    },
    isOpen: () => pongOverlay.classList.contains('open'),
  };
})();

document.getElementById('pong-close').addEventListener('click', pong.close);

document.getElementById('rally').addEventListener('click', pong.open);

// ============ Matrix rain ============
function matrixRain() {
  const c = document.createElement('canvas');
  c.style.cssText = 'position:fixed;inset:0;z-index:400;background:#06060e;cursor:pointer';
  c.width = innerWidth; c.height = innerHeight;
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const fs = 16, cols = Math.ceil(c.width / fs);
  const drops = Array.from({ length: cols }, () => Math.random() * -40);
  const chars = 'アカサタナハマヤラワ0123456789ABCDEF<>{}[]$#*+=◆';
  let raf, done = false;
  (function loop() {
    ctx.fillStyle = 'rgba(9,20,34,.08)'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.font = fs + 'px monospace';
    for (let i = 0; i < cols; i++) {
      ctx.fillStyle = Math.random() < .08 ? '#38bdf8' : '#2f7fff';
      ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * fs, drops[i] * fs);
      drops[i] = drops[i] * fs > c.height && Math.random() > .975 ? 0 : drops[i] + 1;
    }
    raf = requestAnimationFrame(loop);
  })();
  function stop() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    c.remove();
    document.removeEventListener('keydown', stop);
  }
  setTimeout(() => {
    c.addEventListener('click', stop);
    document.addEventListener('keydown', stop);
  }, 400);
  setTimeout(stop, 14000);
}

// Konami code → pong
(function () {
  const SEQ = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let i = 0;
  document.addEventListener('keydown', e => {
    i = e.key === SEQ[i] ? i + 1 : (e.key === SEQ[0] ? 1 : 0);
    if (i === SEQ.length) { i = 0; if (!pong.isOpen()) pong.open(); }
  });
})();

// ============ Interactive terminal ============
const cliOverlay = document.getElementById('cli-overlay');
const cliBody = document.getElementById('cli-body');
const cliInput = document.getElementById('cli-input');
let cliBooted = false;
const cliHistory = []; let histIdx = -1;

function cliPrint(html, cls) {
  const div = document.createElement('div');
  if (cls) div.className = cls;
  div.innerHTML = html;
  cliBody.appendChild(div);
  cliBody.scrollTop = cliBody.scrollHeight;
}
function cliEcho(cmd) {
  const div = document.createElement('div');
  div.className = 'tl-cmd';
  div.textContent = cmd;
  cliBody.appendChild(div);
}
let cliLastFocus = null;
function cliOpen() {
  cliLastFocus = document.activeElement;
  cliOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (!cliBooted) {
    cliBooted = true;
    cliPrint('aditya.mitra terminal v2.0', 'tl-star');
    cliPrint("type <span class='tl-hint'>help</span> to get started.", 'tl-out');
  }
  setTimeout(() => { if (cliOverlay.classList.contains('open')) cliInput.focus(); }, 60);
}
function cliClose() {
  cliOverlay.classList.remove('open');
  document.body.style.overflow = '';
  if (cliLastFocus && cliLastFocus.isConnected) cliLastFocus.focus({ preventScroll: true });
}

const SECTIONS = ['about', 'education', 'experience', 'projects', 'skills', 'writing', 'references', 'contact'];

function cliRun(raw) {
  const input = raw.trim();
  if (!input) return;
  cliEcho(input);
  const [cmd, ...rest] = input.toLowerCase().split(/\s+/);
  const arg = rest.join(' ');

  switch (cmd) {
    case 'help':
      cliPrint(
        "<span class='tl-hint'>whoami</span>        who is this guy<br>" +
        "<span class='tl-hint'>projects</span>      list selected projects<br>" +
        "<span class='tl-hint'>open &lt;n&gt;</span>      open project n on github<br>" +
        "<span class='tl-hint'>skills</span>        tech stack<br>" +
        "<span class='tl-hint'>blog</span>          engineering articles<br>" +
        "<span class='tl-hint'>source</span>        how you got here<br>" +
        "<span class='tl-hint'>resume</span>        open the resume pdf<br>" +
        "<span class='tl-hint'>contact</span>       email me<br>" +
        "<span class='tl-hint'>cd &lt;section&gt;</span>  jump to a section<br>" +
        "<span class='tl-hint'>pong</span>          🏓 you'll see<br>" +
        "<span class='tl-hint'>fortune</span>       engineering wisdom<br>" +
        "<span class='tl-hint'>coffee</span>        essential infrastructure<br>" +
        "<span class='tl-hint'>matrix</span>        follow the white rabbit<br>" +
        "<span class='tl-hint'>clear</span> · <span class='tl-hint'>exit</span> · <span class='tl-hint'>history</span><br>" +
        "<span class='tl-out'>(try: sudo hire-me)</span>", 'tl-out');
      break;
    case 'whoami':
      cliPrint('aditya mitra: software engineer, boston MA.<br>3y @ TCS (core banking, promoted) · M.S. @ Northeastern.<br>builds full-stack apps and AI systems that hold up in production.', 'tl-out');
      break;
    case 'ls':
      cliPrint(SECTIONS.map(x => x + '/').join('&nbsp;&nbsp;') + '&nbsp;&nbsp;resume.pdf', 'tl-out');
      break;
    case 'projects':
      if (!PROJECTS.length) { cliPrint('still cloning… try again in a second.', 'tl-out'); break; }
      PROJECTS.forEach((p, i) => cliPrint(`${i + 1}. <span class='tl-star'>${esc(p.title)}</span> (${esc(p.period)})`, 'tl-out'));
      cliPrint("use <span class='tl-hint'>open &lt;n&gt;</span> to view one on github.", 'tl-out');
      break;
    case 'open': {
      const p = PROJECTS[parseInt(arg, 10) - 1];
      if (p && p.repo) { cliPrint('opening ' + esc(p.title) + '…', 'tl-ok'); window.open(p.repo, '_blank'); }
      else cliPrint("open which? run <span class='tl-hint'>projects</span> first.", 'tl-out');
      break;
    }
    case 'blog':
      cliClose();location.href=offlineRoute('/blog/');break;
    case 'skills':
      cliPrint('python · typescript · go · react · next.js · fastapi · flask<br>pytorch · rag · multi-agent systems · lora/peft · docker · aws · terraform', 'tl-out');
      break;
    case 'source':
    case 'referrer':
      cliPrint(
        'source:      <span class="tl-star">' + esc(traffic.source) + '</span><br>' +
        'counted as:  ' + esc(traffic.bucket) + '<br>' +
        'how:         ' + esc(traffic.medium) + '<br>' +
        'first visit: ' + esc(traffic.first) +
        (traffic.source === 'direct'
          ? '<br><span class="tl-out">(no referrer. bookmark, typed in, or a link that strips it.)</span>'
          : ''), 'tl-out');
      break;
    // Undocumented, on purpose. The running tally of where visits came from.
    case 'sources':
      cliPrint('reading counters…', 'tl-out');
      Promise.all(TRACKED.map(k =>
        counter(ABACUS + '/get/' + ABACUS_NS + '/src-' + k)
          .then(r => r.json())
          .then(d => ({ k: k, n: Number(d.value) || 0 }))
          .catch(() => ({ k: k, n: 0 }))
      )).then(rows => {
        const hits = rows.filter(r => r.n > 0).sort((a, b) => b.n - a.n);
        if (!hits.length) { cliPrint('no visits counted yet.', 'tl-out'); return; }
        const total = hits.reduce((sum, r) => sum + r.n, 0);
        const top = hits[0].n;
        hits.forEach(r => {
          const pct = Math.round((r.n / total) * 100);
          const bar = '█'.repeat(Math.max(1, Math.round((r.n / top) * 18)));
          cliPrint(
            esc(r.k).padEnd(14, '\u00a0').replace(/ /g, '&nbsp;') +
            "<span class='tl-star'>" + bar + '</span>&nbsp;' +
            r.n + '&nbsp;(' + pct + '%)', 'tl-out');
        });
        cliPrint(total + ' counted visits across ' + hits.length + ' sources.', 'tl-ok');
      });
      break;
    case 'resume':
    case 'cat':
      if (cmd === 'cat' && arg !== 'resume.pdf') { cliPrint("cat: " + esc(arg || '?') + ": permission denied (it's a portfolio, not a filesystem)", 'tl-out'); break; }
      cliPrint('opening resume…', 'tl-ok'); window.open('/Aditya_Mitra_Resume.pdf', '_blank');
      break;
    case 'contact':
    case 'email':

      cliPrint("<a href='mailto:mitraditya23@gmail.com'>mitraditya23@gmail.com</a>", 'tl-ok');
      break;
    case 'cd': {
      const target = arg.replace(/\/$/, '');
      if (SECTIONS.includes(target)) {
        cliPrint('cd ' + target + '/', 'tl-ok');
        cliClose();
        const targetEl=document.getElementById(target);if(targetEl.tagName==='DETAILS')targetEl.open=true;targetEl.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
      } else if (target === '' || target === '/' || target === '~') {
        cliClose(); window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
      } else cliPrint('cd: no such directory: ' + esc(target), 'tl-out');
      break;
    }
    case 'sudo':
      if (arg === 'hire-me' || arg === 'hire me') {
        cliPrint('[sudo] password for recruiter: ********', 'tl-out');
        setTimeout(() => cliPrint('access granted. opening inbox…', 'tl-ok'), 700);
        setTimeout(() => { window.location.href = 'mailto:mitraditya23@gmail.com?subject=Let%27s%20talk'; }, 1500);
      } else cliPrint('nice try. this incident will be reported (to my inbox).', 'tl-out');
      break;
    case 'pong':
    case 'pingpong':
    case 'table-tennis':
      cliPrint('spinning up the opponent… 🏓', 'tl-ok');
      setTimeout(() => { cliClose(); pong.open(); }, 500);
      break;
    case 'fortune': {
      const F = [
        'weeks of coding can save you hours of planning.',
        'there are two hard problems in CS: cache invalidation, naming things, and off-by-one errors.',
        '99 little bugs in the code. take one down, patch it around. 127 little bugs in the code.',
        'it works on my machine. (machine sold separately)',
        'a good error message is worth a thousand log lines.',
        'the best code is no code. the second best is deleted code.',
        "hofstadter's law: it always takes longer than you expect, even when you account for hofstadter's law.",
        'real engineers test in production. great ones have a rollback plan.',
      ];
      cliPrint(esc(F[Math.floor(Math.random() * F.length)]), 'tl-hint');
      break;
    }
    case 'coffee':
      cliPrint(
        '      ) )\n' +
        '     ( (\n' +
        '   ........\n' +
        '   |      |]\n' +
        '   \\      /\n' +
        "   `····´", 'cli-pre');
      cliPrint('brewing…', 'tl-out');
      setTimeout(() => cliPrint('☕ ready. back to work.', 'tl-ok'), 900);
      break;
    case 'matrix':
      if (REDUCED) { cliPrint('reduced motion is on. no rain today.', 'tl-out'); break; }
      cliPrint('wake up…', 'tl-ok');
      setTimeout(() => { cliClose(); matrixRain(); }, 600);
      break;
    case 'history':
      if (cliHistory.length <= 1) { cliPrint('no history yet. you just got here.', 'tl-out'); break; }
      cliHistory.slice(0, -1).forEach((h, i) => cliPrint((i + 1) + '  ' + esc(h), 'tl-out'));
      break;
    case 'whois':
      if (arg === 'recruiter') cliPrint('access level: VIP. proceed directly to <span class=\'tl-hint\'>contact</span>.', 'tl-ok');
      else cliPrint("whois: unknown entity. try <span class='tl-hint'>whois recruiter</span>", 'tl-out');
      break;
    case 'hello':
    case 'hi':
    case 'hey':
      cliPrint('hey 👋', 'tl-out');
      break;
    case 'clear':
      cliBody.innerHTML = '';
      break;
    case 'exit':
    case 'quit':
    case 'q':
      cliClose();
      break;
    default:
      cliPrint('command not found: ' + esc(cmd) + ". try <span class='tl-hint'>help</span>", 'tl-out');
  }
}

cliInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const v = cliInput.value;
    if (v.trim()) { cliHistory.push(v); histIdx = cliHistory.length; }
    cliInput.value = '';
    cliRun(v);
  } else if (e.key === 'ArrowUp') {
    if (histIdx > 0) { histIdx--; cliInput.value = cliHistory[histIdx]; e.preventDefault(); }
  } else if (e.key === 'ArrowDown') {
    if (histIdx < cliHistory.length - 1) { histIdx++; cliInput.value = cliHistory[histIdx]; }
    else { histIdx = cliHistory.length; cliInput.value = ''; }
  }
});
cliOverlay.addEventListener('click', e => { if (e.target === cliOverlay) cliClose(); });
document.getElementById('term-open').addEventListener('click', cliOpen);
document.getElementById('cli-close').addEventListener('click',cliClose);
document.getElementById('footer-term').addEventListener('click', cliOpen);

document.addEventListener('keydown', e => {
  if (e.key === '`' && !cliOverlay.classList.contains('open') && !pong.isOpen() && !overlay.classList.contains('open') && !document.querySelector('dialog[open]')
      && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) {
    e.preventDefault(); cliOpen();
  }
  if (e.key === 'Escape') {
    if (pong.isOpen()) pong.close();
    else if (cliOverlay.classList.contains('open')) cliClose();
  }
});

// ============ Focus trap for the overlays ============
// They all claim aria-modal, so Tab has to stay inside whichever one is open.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
function openDialog() {
  // The lightbox layers above the case study, so it wins the trap while it is open.
  if (lightbox.classList.contains('open')) return lightbox;
  if (overlay.classList.contains('open')) return overlay.querySelector('.modal');
  if (cliOverlay.classList.contains('open')) return cliOverlay.querySelector('.cli');
  if (pong.isOpen()) return pongOverlay.querySelector('.pong-box');
  return null;
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const box = openDialog();
  if (!box) return;
  const items = [...box.querySelectorAll(FOCUSABLE)];
  if (!items.length) { e.preventDefault(); return; }
  const first = items[0], last = items[items.length - 1];
  if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
