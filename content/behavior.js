(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const DATA = JSON.parse($('#data').textContent);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (p, a, b) => clamp((p - a) / (b - a));
  const num = n => n.toLocaleString('en-US');
  const kes = n => 'KES ' + num(n);
  const deposit = t => Math.round(t.min * 0.2 / 100) * 100;
  const priceText = t => t.max ? `KES ${num(t.min)}–${num(t.max)}` : `From KES ${num(t.min)}`;
  const store = {
    get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  };
  const setIcon = (svg, name) => { const u = svg && svg.querySelector('use'); if (u) u.setAttribute('href', '#i-' + name); };

  /* ---------------- theme ---------------- */
  const root = document.documentElement;
  let theme = store.get('drink-theme') || root.getAttribute('data-theme') || 'auto';
  const themeBtn = $('[data-theme-cycle]');
  const THEME_ICON = { auto: 'contrast', light: 'sun', dark: 'moon' };
  const THEME_LABEL = { auto: 'Theme: follows your device', light: 'Theme: light', dark: 'Theme: dark' };
  function paintThemeUI() {
    $$('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeSet === theme)));
    setIcon($('svg', themeBtn), THEME_ICON[theme]);
    themeBtn.setAttribute('aria-label', THEME_LABEL[theme]);
  }
  function applyTheme(mode, save) {
    theme = mode;
    if (mode === 'light' || mode === 'dark') root.setAttribute('data-theme', mode);
    else root.removeAttribute('data-theme');
    if (save) store.set('drink-theme', mode);
    paintThemeUI();
  }
  if (store.get('drink-theme')) applyTheme(theme, false); else paintThemeUI();
  themeBtn.addEventListener('click', () => applyTheme({ auto: 'light', light: 'dark', dark: 'auto' }[theme], true));
  $$('[data-theme-set]').forEach(b => b.addEventListener('click', () => applyTheme(b.dataset.themeSet, true)));

  /* ---------------- mobile menu ---------------- */
  const menu = $('#menu');
  const menuBtn = $('[data-menu-btn]');
  function openMenu() {
    menu.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Close menu');
    setIcon($('svg', menuBtn), 'x');
    document.body.classList.add('menu-open');
  }
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Menu');
    setIcon($('svg', menuBtn), 'menu');
    document.body.classList.remove('menu-open');
  }
  menuBtn.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  window.matchMedia('(min-width: 980px)').addEventListener('change', e => { if (e.matches) closeMenu(); });

  /* ---------------- router ---------------- */
  const pages = $$('[data-page]');
  const names = pages.map(p => p.dataset.page);
  let current = null;
  function go(name, opts = {}) {
    const target = pages.find(p => p.dataset.page === name) || pages[0];
    name = target.dataset.page;
    closeMenu();
    const first = current === null;
    if (current !== name) {
      pages.forEach(p => { p.hidden = p !== target; });
      if (!first && !reduce) {
        target.classList.remove('is-entering');
        void target.offsetWidth;
        target.classList.add('is-entering');
      }
      current = name;
      document.title = name === 'home' ? 'Dr.Ink Tattoos' : `${target.dataset.title} · Dr.Ink Tattoos`;
      $$('[data-nav]').forEach(a => {
        if (a.dataset.go === name) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      if (!first) { try { history.replaceState(null, '', '#' + name); } catch (e) { /* sandboxed */ } }
      window.dispatchEvent(new CustomEvent('pagechange', { detail: name }));
    }
    if (opts.anchor) {
      const el = document.getElementById(opts.anchor);
      if (el) {
        window.scrollTo(0, 0);
        requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }));
        return;
      }
    }
    if (!first) {
      window.scrollTo(0, 0);
      const h = target.querySelector('h1');
      if (h) h.focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-go]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const dest = a.dataset.go;
    if (dest === 'book') prepareBooking(a);
    if (a.dataset.filterGo) setFilter(a.dataset.filterGo);
    go(dest, { anchor: a.dataset.anchor });
  });
  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (names.includes(h) && h !== current) go(h);
  });

  /* ---------------- carousel ---------------- */
  $$('[data-carousel]').forEach(c => {
    const track = $('.carousel-track', c);
    const prev = $('[data-prev]', c);
    const next = $('[data-next]', c);
    const stepW = () => { const li = track.querySelector('li'); return li ? li.getBoundingClientRect().width + 16 : 300; };
    const update = () => {
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -stepW(), behavior: reduce ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: stepW(), behavior: reduce ? 'auto' : 'smooth' }));
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('pagechange', update);
    update();
  });

  /* ---------------- work filter ---------------- */
  const filterChips = $$('[data-filter]');
  function setFilter(f) {
    let n = 0;
    filterChips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.filter === f)));
    $$('.gallery > li').forEach(li => {
      const show = f === 'all' || li.dataset.style === f;
      li.hidden = !show;
      if (show) n += 1;
    });
    const count = $('[data-count]');
    if (count) count.textContent = n;
  }
  filterChips.forEach(c => c.addEventListener('click', () => setFilter(c.dataset.filter)));

  /* ---------------- lightbox ---------------- */
  const WORK = DATA.work;
  const byId = Object.fromEntries(WORK.map(w => [w.id, w]));
  const lb = $('#lightbox');
  let lbList = WORK.map(w => w.id);
  let lbIdx = 0;
  function fillLB(id) {
    const w = byId[id];
    lbIdx = Math.max(0, lbList.indexOf(id));
    const svg = $('[data-lb-art]', lb);
    svg.setAttribute('viewBox', DATA.vb[id]);
    $('use', svg).setAttribute('href', '#art-' + id);
    svg.setAttribute('aria-label', w.title + ' line drawing');
    $('[data-lb-title]', lb).textContent = w.title;
    $('[data-lb-style]', lb).textContent = DATA.labels[w.style];
    $('[data-lb-place]', lb).textContent = w.place;
    $('[data-lb-size]', lb).textContent = w.cm + ' cm';
    $('[data-lb-time]', lb).textContent = w.time;
    $('[data-lb-needle]', lb).textContent = w.needle;
    lb.dataset.current = id;
  }
  function stepLB(d) {
    lbIdx = (lbIdx + d + lbList.length) % lbList.length;
    fillLB(lbList[lbIdx]);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    const scope = b.closest('.gallery, .carousel-track');
    lbList = scope
      ? $$('[data-open]', scope).filter(x => !x.closest('li[hidden]')).map(x => x.dataset.open)
      : WORK.map(w => w.id);
    fillLB(b.dataset.open);
    if (!lb.open) lb.showModal();
  });
  $('[data-lb-prev]', lb).addEventListener('click', () => stepLB(-1));
  $('[data-lb-next]', lb).addEventListener('click', () => stepLB(1));
  $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') stepLB(1);
    if (e.key === 'ArrowLeft') stepLB(-1);
  });

  /* ---------------- process scroll story ---------------- */
  const proc = $('[data-process]');
  if (proc) {
    const svg = $('.process-stage .art', proc);
    const ink = $$('.lay-ink path', proc);
    const lens = ink.map(p => p.getTotalLength());
    let total = 0;
    const starts = lens.map(l => { const s = total; total += l; return s; });
    ink.forEach((p, i) => { p.style.strokeDasharray = `${lens[i]} ${lens[i]}`; });
    const sketch = $('.lay-sketch', proc);
    const stencil = $('.lay-stencil', proc);
    const fin = $('.lay-final', proc);
    const needle = $('[data-needle]', proc);
    const label = $('[data-stage-label]', proc);
    const steps = $$('.step', proc);
    const artBox = $('.process-art', proc);
    let lastK = -1;

    const setStroke = () => {
      const h = svg.getBoundingClientRect().height;
      if (h > 0) svg.style.strokeWidth = (1.3 * 300 / h).toFixed(3);
    };
    const render = (p, k) => {
      const sk = p < 0.25 ? 1 : 1 - lerp(p, 0.25, 0.5) * 0.75 - lerp(p, 0.5, 0.75) * 0.25;
      const st = lerp(p, 0.2, 0.42) * (1 - lerp(p, 0.76, 0.88));
      const q = lerp(p, 0.5, 0.75);
      sketch.setAttribute('opacity', sk.toFixed(3));
      stencil.setAttribute('opacity', st.toFixed(3));
      const D = q * total;
      let tip = null;
      for (let i = 0; i < ink.length; i++) {
        const local = clamp((D - starts[i]) / lens[i]);
        ink[i].style.strokeDashoffset = (lens[i] * (1 - local)).toFixed(2);
        if (local > 0 && local < 1) tip = ink[i].getPointAtLength(local * lens[i]);
      }
      if (tip) {
        needle.setAttribute('cx', tip.x.toFixed(1));
        needle.setAttribute('cy', tip.y.toFixed(1));
        needle.setAttribute('opacity', '1');
      } else {
        needle.setAttribute('opacity', '0');
      }
      fin.setAttribute('opacity', lerp(p, 0.8, 0.95).toFixed(3));
      if (k !== lastK) {
        steps.forEach((s, i) => s.classList.toggle('is-active', i === k));
        label.textContent = steps[k].dataset.stage;
        lastK = k;
      }
    };
    const measure = () => {
      if (proc.offsetParent === null) return;
      const vh = window.innerHeight;
      const narrow = window.innerWidth < 900;
      const ab = artBox.getBoundingClientRect().bottom;
      const y0 = narrow ? Math.min(vh * 0.85, Math.max(vh * 0.55, ab + 40)) : vh * 0.55;
      let k = 0;
      let t = 0;
      for (let i = 0; i < steps.length; i++) {
        const r = steps[i].getBoundingClientRect();
        if (r.top <= y0) { k = i; t = clamp((y0 - r.top) / r.height); }
      }
      const p = reduce ? 1 : clamp((k + t) / steps.length);
      render(p, k);
    };
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { setStroke(); onScroll(); });
    window.addEventListener('pagechange', () => { setStroke(); onScroll(); });
    setStroke();
    measure();
  }

  /* ---------------- estimator ---------------- */
  const EST = { size: 'Realism', place: 'Forearm', loc: 'studio' };
  const estEl = $('[data-estimator]');
  function renderEst() {
    if (!estEl) return;
    const t = DATA.tiers[EST.size];
    $$('[data-est="size"] button', estEl).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === EST.size)));
    $$('[data-est="loc"] button', estEl).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === EST.loc)));
    $('[data-est-hint]', estEl).textContent = t.hint;
    $('[data-est-price]', estEl).textContent = priceText(t) + (t.max ? '' : ' per session');
    $('[data-est-dep]', estEl).textContent = kes(deposit(t));
    $('[data-est-time]', estEl).textContent = t.time;
    $('[data-est-travel]', estEl).textContent = EST.loc === 'house' ? 'Quoted by area' : 'None';
    $('[data-est-note]', estEl).textContent = DATA.placeNotes[EST.place] || 'Your final price is confirmed before you pay the deposit.';
  }
  if (estEl) {
    $$('[data-est="size"] button', estEl).forEach(b => b.addEventListener('click', () => { EST.size = b.dataset.v; renderEst(); }));
    $$('[data-est="loc"] button', estEl).forEach(b => b.addEventListener('click', () => { EST.loc = b.dataset.v; renderEst(); }));
    $('#est-place').addEventListener('change', e => { EST.place = e.target.value; renderEst(); });
    renderEst();
  }

  /* ---------------- booking ---------------- */
  const LOC = {
    studio: { name: 'Nairobi studio', icon: 'pin', note: 'Private studio in Nairobi, Tuesday to Saturday. The address is sent once your deposit clears.' },
    kericho: { name: 'Kericho tour week', icon: 'calendar', note: 'Tour week in Kericho, the 8th to the 13th of each month. Same prices as Nairobi.' },
    house: { name: 'House call, Nairobi', icon: 'house', note: 'We come to you with a full sterile setup. A travel fee based on your area is added to the balance.' }
  };
  const blank = () => ({ step: 1, max: 1, style: null, idea: '', refs: 0, place: null, size: 'Realism', loc: 'studio', date: null, slot: null, name: '', phone: '', ig: '', notes: '', age: false, agree: false, done: false });
  let B = blank();
  const bookEl = $('[data-booking]');
  const panels = $$('[data-panel]', bookEl);
  const stepBtns = $$('[data-goto-step]', bookEl);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const horizon = new Date(today); horizon.setDate(horizon.getDate() + 75);
  let calView = new Date(today.getFullYear(), today.getMonth(), 1);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return Math.abs(h); };
  const shortDate = d => `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
  const normPhone = s => {
    const d = String(s || '').replace(/\D/g, '');
    if (/^254[17]\d{8}$/.test(d)) return '0' + d.slice(3);
    if (/^0[17]\d{8}$/.test(d)) return d;
    if (/^[17]\d{8}$/.test(d)) return '0' + d;
    return null;
  };
  const maskPhone = s => { const p = normPhone(s); return p ? `${p.slice(0, 4)} ••• ${p.slice(7)}` : s; };

  function available(d, loc) {
    if (d <= today || d > horizon) return false;
    const dow = d.getDay();
    const h = hash(ymd(d) + loc);
    if (loc === 'studio') return dow >= 2 && dow <= 6 && h % 5 !== 0;
    if (loc === 'kericho') return d.getDate() >= 8 && d.getDate() <= 13 && dow !== 0;
    return dow >= 1 && dow <= 6 && h % 4 !== 0;
  }
  function slotsFor(d, loc, size) {
    const all = size === 'statement' ? ['10:00'] : ['10:00', '14:00'];
    const open = all.filter(s => hash(ymd(d) + s + loc) % 3 !== 0);
    return open.length ? open : [all[0]];
  }

  function renderCal() {
    const grid = $('[data-cal-grid]', bookEl);
    const y = calView.getFullYear();
    const m = calView.getMonth();
    $('[data-cal-title]', bookEl).textContent = `${MONTHS[m]} ${y}`;
    const minView = new Date(today.getFullYear(), today.getMonth(), 1);
    const maxView = new Date(horizon.getFullYear(), horizon.getMonth(), 1);
    $('[data-cal-prev]', bookEl).disabled = calView <= minView;
    $('[data-cal-next]', bookEl).disabled = calView >= maxView;
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    const days = new Date(y, m + 1, 0).getDate();
    let html = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span class="cal-dow" aria-hidden="true">${d.slice(0, 2)}</span>`).join('');
    for (let i = 0; i < offset; i++) html += '<span aria-hidden="true"></span>';
    for (let d = 1; d <= days; d++) {
      const date = new Date(y, m, d);
      const ok = available(date, B.loc);
      const key = ymd(date);
      const sel = B.date === key;
      const lbl = `${DAYS[date.getDay()]} ${d} ${MONTHS[m]}${ok ? '' : ', unavailable'}`;
      html += `<button type="button" class="cal-day${ok ? ' avail' : ''}" data-date="${key}" aria-label="${lbl}" aria-pressed="${sel}"${ok ? '' : ' disabled'}>${d}</button>`;
    }
    grid.innerHTML = html;
  }
  function renderSlots() {
    const box = $('[data-slots]', bookEl);
    if (!B.date) { box.innerHTML = '<p class="hint">Pick a date to see start times.</p>'; return; }
    const list = slotsFor(parseYmd(B.date), B.loc, B.size);
    if (B.slot && !list.includes(B.slot)) B.slot = null;
    box.innerHTML = list.map(s => `<button type="button" class="chip" data-slot="${s}" aria-pressed="${B.slot === s}">${s} · ${s === '10:00' ? 'morning' : 'afternoon'}</button>`).join('')
      + (B.size === 'statement' ? '<p class="hint">Statement pieces start in the morning so we have the full day.</p>' : '');
  }
  function renderLoc() {
    $$('[data-b="loc"] button', bookEl).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === B.loc)));
    const note = $('[data-loc-note]', bookEl);
    setIcon($('svg', note), LOC[B.loc].icon);
    $('span', note).textContent = LOC[B.loc].note;
  }

  function summaryData() {
    const t = DATA.tiers[B.size];
    const styleName = B.style ? (B.style === 'unsure' ? 'Not sure yet' : DATA.labels[B.style]) : null;
    const when = B.date ? `${shortDate(parseYmd(B.date))}${B.slot ? ', ' + B.slot : ''}` : null;
    const dep = deposit(t);
    const balance = t.max ? `KES ${num(t.min - dep)}–${num(t.max - dep)}` : `From KES ${num(t.min - dep)}`;
    return { t, styleName, when, dep, balance };
  }
  function renderSummary() {
    const { t, styleName, when, dep } = summaryData();
    const row = (k, v) => `<div><dt>${k}</dt><dd${v ? '' : ' class="empty"'}>${v || 'Not chosen'}</dd></div>`;
    const html = `<h2>Your session</h2><dl class="sum-rows">${row('Style', styleName)}${row('Placement', B.place)}${row('Size', `${t.name}, ${t.size}`)}${row('Where', LOC[B.loc].name)}${row('When', when)}</dl>
      <div class="sum-total"><div><span>Estimate</span><span class="big num">${priceText(t)}</span></div>
      <div><span>Deposit to book</span><span class="big dep num">${kes(dep)}</span></div></div>
      <p class="sum-note">${B.loc === 'house' ? 'Plus a travel fee for your area. ' : ''}The deposit is 20% of your starting estimate and comes off your total.</p>`;
    $$('[data-summary]').forEach(el => { el.innerHTML = html; });
    const line = $('[data-sum-line]');
    if (line) line.textContent = `${t.name} · deposit ${kes(dep)}`;
  }
  function renderReview() {
    const { t, styleName, when, dep, balance } = summaryData();
    const row = (k, v, s) => `<div><dt>${k}</dt><dd>${v}</dd><button type="button" class="link-arrow edit" data-goto-step="${s}">Edit</button></div>`;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    $('[data-review]', bookEl).innerHTML =
      row('Style', styleName + (B.idea ? `<br><span class="body-2">${esc(B.idea.slice(0, 140))}${B.idea.length > 140 ? '…' : ''}</span>` : ''), 1)
      + row('Placement', `${esc(B.place)}, ${t.name} (${t.size})`, 2)
      + row('When', `${when}<br><span class="body-2">${LOC[B.loc].name}</span>`, 3)
      + row('Contact', `${esc(B.name)}<br><span class="body-2">${esc(maskPhone(B.phone))}</span>`, 4);
    $('[data-dep-amt]', bookEl).textContent = kes(dep);
    $('[data-pay-label]', bookEl).textContent = `Pay ${kes(dep)} with M-Pesa`;
    $('[data-dep-balance]', bookEl).textContent = `Balance on the day: ${balance}${B.loc === 'house' ? ' plus travel' : ''}, paid when your session ends.`;
  }

  function showStep(n, focus = true) {
    B.step = n;
    B.max = Math.max(B.max, n);
    panels.forEach(p => { p.hidden = Number(p.dataset.panel) !== n; });
    $('[data-confirm]', bookEl).hidden = true;
    $('[data-stepper]', bookEl).hidden = false;
    stepBtns.forEach(b => {
      const s = Number(b.dataset.gotoStep);
      if (s === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('done', s < B.max && s !== n);
      b.disabled = s > B.max;
    });
    if (n === 3) { renderLoc(); renderCal(); renderSlots(); }
    if (n === 5) renderReview();
    renderSummary();
    if (focus) {
      const top = $('#book-top');
      if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' });
      const h = $(`[data-panel="${n}"] .step-title`, bookEl);
      if (h) h.focus({ preventScroll: true });
    }
  }
  function showErr(key, on) {
    const el = $(`[data-err="${key}"]`);
    if (el) el.hidden = !on;
  }
  function validate(n) {
    const bad = [];
    if (n === 1 && !B.style) bad.push('style');
    if (n === 2 && !B.place) bad.push('place');
    if (n === 3 && (!B.date || !B.slot)) bad.push('date');
    if (n === 4) {
      if (B.name.trim().length < 2) bad.push('name');
      if (!normPhone(B.phone)) bad.push('phone');
      if (!B.age) bad.push('age');
      if (!B.agree) bad.push('agree');
    }
    ['style', 'place', 'date', 'name', 'phone', 'age', 'agree'].forEach(k => showErr(k, bad.includes(k)));
    $('#b-name').setAttribute('aria-invalid', String(bad.includes('name')));
    $('#b-phone').setAttribute('aria-invalid', String(bad.includes('phone')));
    if (bad.length) {
      const first = $(`[data-err="${bad[0]}"]`);
      if (first) first.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }
    return bad.length === 0;
  }

  function syncInputs() {
    $$('[data-b="style"] .chip', bookEl).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.v === B.style)));
    $$('[data-b="place"] .chip', bookEl).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.v === B.place)));
    $$('[data-b="size"] .size-opt', bookEl).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.v === B.size)));
    $('#b-idea').value = B.idea;
    $('#b-name').value = B.name;
    $('#b-phone').value = B.phone;
    $('#b-ig').value = B.ig;
    $('#b-notes').value = B.notes;
    $('#b-age').checked = B.age;
    $('#b-agree').checked = B.agree;
  }

  // prefill from links (tier buttons, styles, lightbox, estimator)
  const sizeFromCm = cm => (cm <= 5 ? 'mini' : cm <= 10 ? 'small' : cm <= 20 ? 'Realism' : 'statement');
  function prepareBooking(a) {
    if (B.done) { B = blank(); $('[data-thumbs]', bookEl).innerHTML = ''; }
    let changed = false;
    if (a.dataset.size) { B.size = a.dataset.size; changed = true; }
    if (a.dataset.style) { B.style = a.dataset.style; changed = true; }
    if (a.hasAttribute('data-from-estimate')) { B.size = EST.size; B.place = EST.place; B.loc = EST.loc; changed = true; }
    if (a.hasAttribute('data-lb-book') && lb.dataset.current) {
      const w = byId[lb.dataset.current];
      B.style = w.style; B.size = sizeFromCm(w.cm);
      if (DATA.places.includes(w.place)) B.place = w.place;
      lb.close();
      changed = true;
    }
    if (B.date && !available(parseYmd(B.date), B.loc)) { B.date = null; B.slot = null; }
    syncInputs();
    showStep(changed || B.done ? 1 : B.step, false);
  }

  $$('[data-b="style"] .chip', bookEl).forEach(c => c.addEventListener('click', () => { B.style = c.dataset.v; syncInputs(); showErr('style', false); renderSummary(); }));
  $$('[data-b="place"] .chip', bookEl).forEach(c => c.addEventListener('click', () => { B.place = c.dataset.v; syncInputs(); showErr('place', false); renderSummary(); }));
  $$('[data-b="size"] .size-opt', bookEl).forEach(c => c.addEventListener('click', () => { B.size = c.dataset.v; syncInputs(); renderSummary(); }));
  $$('[data-b="loc"] button', bookEl).forEach(b => b.addEventListener('click', () => {
    B.loc = b.dataset.v;
    if (B.date && !available(parseYmd(B.date), B.loc)) { B.date = null; B.slot = null; }
    renderLoc(); renderCal(); renderSlots(); renderSummary();
  }));
  $('[data-cal-grid]', bookEl).addEventListener('click', e => {
    const d = e.target.closest('[data-date]');
    if (!d || d.disabled) return;
    B.date = d.dataset.date;
    renderCal(); renderSlots(); renderSummary();
    showErr('date', false);
  });
  $('[data-slots]', bookEl).addEventListener('click', e => {
    const s = e.target.closest('[data-slot]');
    if (!s) return;
    B.slot = s.dataset.slot;
    renderSlots(); renderSummary();
    if (B.date) showErr('date', false);
  });
  $('[data-cal-prev]', bookEl).addEventListener('click', () => { calView = new Date(calView.getFullYear(), calView.getMonth() - 1, 1); renderCal(); });
  $('[data-cal-next]', bookEl).addEventListener('click', () => { calView = new Date(calView.getFullYear(), calView.getMonth() + 1, 1); renderCal(); });
  $('#b-idea').addEventListener('input', e => { B.idea = e.target.value; });
  $('#b-name').addEventListener('input', e => { B.name = e.target.value; });
  $('#b-phone').addEventListener('input', e => { B.phone = e.target.value; });
  $('#b-ig').addEventListener('input', e => { B.ig = e.target.value; });
  $('#b-notes').addEventListener('input', e => { B.notes = e.target.value; });
  $('#b-age').addEventListener('change', e => { B.age = e.target.checked; if (B.age) showErr('age', false); });
  $('#b-agree').addEventListener('change', e => { B.agree = e.target.checked; if (B.agree) showErr('agree', false); });
  $('#b-refs').addEventListener('change', e => {
    const box = $('[data-thumbs]', bookEl);
    box.innerHTML = '';
    Array.from(e.target.files || []).slice(0, 4).forEach(f => {
      const img = document.createElement('img');
      img.className = 'thumb';
      img.alt = 'Reference photo ' + f.name;
      img.src = URL.createObjectURL(f);
      box.appendChild(img);
    });
    B.refs = box.children.length;
  });
  $$('[data-next-step]', bookEl).forEach(b => b.addEventListener('click', () => { if (validate(B.step)) showStep(B.step + 1); }));
  $$('[data-prev-step]', bookEl).forEach(b => b.addEventListener('click', () => showStep(B.step - 1)));
  bookEl.addEventListener('click', e => {
    const s = e.target.closest('[data-goto-step]');
    if (s && !s.disabled) showStep(Number(s.dataset.gotoStep));
  });

  /* ---------------- pay sheet ---------------- */
  const pay = $('#pay');
  let payTimer = 0;
  let payDone = null;
  function payPhase(phase, opts) {
    const icon = $('[data-pay-icon]', pay);
    const title = $('[data-pay-title]', pay);
    const text = $('[data-pay-text]', pay);
    const actions = $('[data-pay-actions]', pay);
    icon.classList.toggle('ok', phase === 'ok');
    if (phase === 'send') {
      icon.innerHTML = '<span class="spinner"></span>';
      title.textContent = 'Sending payment request';
      text.textContent = 'Connecting to M-Pesa.';
      actions.hidden = true;
    } else if (phase === 'approve') {
      icon.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-phone"/></svg>';
      title.textContent = 'Check your phone';
      text.innerHTML = `Enter your M-Pesa PIN on <span class="pay-amt">${maskPhone(opts.phone)}</span> to approve <span class="pay-amt">${kes(opts.amount)}</span> to Dr.Ink Tattoos.`;
      actions.hidden = false;
      $('[data-pay-approve]', pay).focus();
    } else {
      icon.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>';
      title.textContent = opts.kind === 'gift' ? 'Payment received' : 'Deposit received';
      text.textContent = opts.kind === 'gift' ? 'Your gift card is ready.' : 'Your date is now on the calendar.';
      actions.hidden = true;
    }
  }
  function openPay(opts) {
    payDone = opts;
    payPhase('send', opts);
    if (!pay.open) pay.showModal();
    clearTimeout(payTimer);
    payTimer = setTimeout(() => payPhase('approve', opts), reduce ? 300 : 1300);
  }
  $('[data-pay-approve]', pay).addEventListener('click', () => {
    const opts = payDone;
    payPhase('ok', opts);
    clearTimeout(payTimer);
    payTimer = setTimeout(() => { pay.close(); if (opts && opts.onDone) opts.onDone(); }, reduce ? 300 : 1100);
  });
  $('[data-pay-cancel]', pay).addEventListener('click', () => { clearTimeout(payTimer); pay.close(); });
  pay.addEventListener('cancel', () => clearTimeout(payTimer));

  function bookingDone() {
    const { t, when, dep, balance } = summaryData();
    B.done = true;
    const ref = 'DRK-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    panels.forEach(p => { p.hidden = true; });
    $('[data-stepper]', bookEl).hidden = true;
    const c = $('[data-confirm]', bookEl);
    c.hidden = false;
    $('[data-ticket]', bookEl).innerHTML = `<div class="ticket-ref"><span class="spec">Booking ref</span><span class="h3 num">${ref}</span></div>
      <dl class="sum-rows"><div><dt>When</dt><dd>${when}</dd></div><div><dt>Where</dt><dd>${LOC[B.loc].name}</dd></div>
      <div><dt>Piece</dt><dd>${t.name}, ${B.place}</dd></div><div><dt>Deposit paid</dt><dd>${kes(dep)}</dd></div>
      <div><dt>Balance on the day</dt><dd>${balance}</dd></div></dl>`;
    const top = $('#book-top');
    if (top) top.scrollIntoView({ block: 'start' });
    const h = $('.step-title', c);
    if (h) h.focus({ preventScroll: true });
  }
  $('[data-pay-btn]', bookEl).addEventListener('click', () => {
    openPay({ amount: deposit(DATA.tiers[B.size]), phone: B.phone, kind: 'booking', onDone: bookingDone });
  });
  $('[data-book-again]', bookEl).addEventListener('click', () => {
    B = blank();
    $('[data-thumbs]', bookEl).innerHTML = '';
    syncInputs();
    showStep(1);
  });

  /* ---------------- gift cards ---------------- */
  const giftForm = $('[data-gift]');
  const G = { amount: 5000 };
  function renderGift() {
    $$('[data-amt]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.amt) === G.amount)));
    $('[data-gc-amt]').textContent = kes(G.amount);
    $('[data-g-buy]').textContent = `Buy for ${kes(G.amount)}`;
    const to = $('#g-to').value.trim();
    $('[data-gc-to]').textContent = to || 'someone special';
  }
  $$('[data-amt]').forEach(b => b.addEventListener('click', () => { G.amount = Number(b.dataset.amt); renderGift(); }));
  $('#g-to').addEventListener('input', () => { renderGift(); showErr('g-to', false); });
  giftForm.addEventListener('submit', e => {
    e.preventDefault();
    const to = $('#g-to').value.trim();
    const bad = [];
    if (to.length < 2) bad.push('g-to');
    if (!normPhone($('#g-phone').value)) bad.push('g-phone');
    if (!normPhone($('#g-pay').value)) bad.push('g-pay');
    ['g-to', 'g-phone', 'g-pay'].forEach(k => {
      showErr(k, bad.includes(k));
      $('#' + k).setAttribute('aria-invalid', String(bad.includes(k)));
    });
    if (bad.length) { $('#' + bad[0]).focus(); return; }
    openPay({
      amount: G.amount, phone: $('#g-pay').value, kind: 'gift',
      onDone: () => {
        giftForm.hidden = true;
        const done = $('[data-gift-done]');
        done.hidden = false;
        $('[data-gift-done-text]').textContent = `${kes(G.amount)} for ${to}. On the live site, the card and its code arrive on their WhatsApp.`;
        const h = $('.step-title', done);
        if (h) h.focus();
      }
    });
  });
  $('[data-gift-again]').addEventListener('click', () => {
    giftForm.reset();
    G.amount = 5000;
    $('[data-gift-done]').hidden = true;
    giftForm.hidden = false;
    renderGift();
  });
  renderGift();

  /* ---------------- boot ---------------- */
  syncInputs();
  showStep(1, false);
  const start = location.hash.slice(1);
  go(names.includes(start) ? start : 'home');
})();

