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
  const siteEl = $('[data-site]');
  const pricesShown = () => !siteEl.classList.contains('no-pricing');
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
  const TITLES = window.__TITLES__ || {};
  const pathOf = name => (name === 'home' ? '/' : '/' + name);
  let current = null;
  function go(name, opts = {}) {
    if (name === 'pricing' && !pricesShown()) name = 'home';
    const target = pages.find(p => p.dataset.page === name) || pages.find(p => p.dataset.page === 'home');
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
      document.title = TITLES[name] || `${target.dataset.title} · Dr.Ink Tattoos`;
      $$('[data-nav]').forEach(a => {
        if (a.dataset.go === name) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      if (!first && !opts.fromHistory) { try { history.pushState(null, '', pathOf(name)); } catch (e) { /* sandboxed */ } }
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
  const nameFromPath = () => location.pathname.replace(/^\/|\/$/g, '') || 'home';
  window.addEventListener('popstate', () => {
    const name = nameFromPath();
    if (names.includes(name) && name !== current) go(name, { fromHistory: true });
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
    new MutationObserver(update).observe(track, { childList: true });
    update();
  });

  /* ---------------- work filter ---------------- */
  const filterChips = $$('[data-filter]');
  function setFilter(f) {
    selectCategory(f);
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
  const pieces = new Map(); // published photos and videos by id
  const lb = $('#lightbox');
  let lbList = WORK.map(w => w.id);
  let lbIdx = 0;
  const lbMedia = $('[data-lb-media]', lb);
  const setMeta = (key, value) => {
    const dd = $(`[data-lb-${key}]`, lb);
    dd.textContent = value || '';
    dd.parentElement.hidden = !value;
  };
  function fillPiece(p) {
    const names = catNames(p);
    const media = document.createElement(p.kind === 'video' ? 'video' : 'img');
    if (p.kind === 'video') {
      media.controls = true; media.playsInline = true; media.loop = true;
      if (p.thumbUrl) media.poster = p.thumbUrl;
      media.setAttribute('aria-label', altText(p));
    } else {
      media.alt = altText(p);
      if (p.thumbUrl) media.style.backgroundImage = `url("${p.thumbUrl}")`;
    }
    media.src = p.url;
    lbMedia.replaceChildren(media);
    $('[data-lb-title]', lb).textContent = p.title || names[0] || 'Tattoo';
    $('[data-lb-style]', lb).textContent = p.title ? names.join(' · ') : names.slice(1).join(' · ');
    setMeta('place', p.placement);
    setMeta('size', p.size);
    setMeta('time', p.sessionTime);
    setMeta('needle', '');
    if (p.kind === 'video' && !reduce) media.play().catch(() => { /* needs a tap */ });
  }
  function fillLB(id) {
    const piece = pieces.get(id);
    lbIdx = Math.max(0, lbList.indexOf(id));
    lb.dataset.current = id;
    lbMedia.hidden = !piece;
    $('[data-lb-art]', lb).toggleAttribute('hidden', !!piece);
    lb.classList.toggle('sheet--photo', !!piece);
    if (piece) { fillPiece(piece); return; }
    lbMedia.replaceChildren();
    const w = byId[id];
    const svg = $('[data-lb-art]', lb);
    svg.setAttribute('viewBox', DATA.vb[id]);
    $('use', svg).setAttribute('href', '#art-' + id);
    svg.setAttribute('aria-label', w.title + ' line drawing');
    $('[data-lb-title]', lb).textContent = w.title;
    $('[data-lb-style]', lb).textContent = DATA.labels[w.style];
    setMeta('place', w.place);
    setMeta('size', w.cm + ' cm');
    setMeta('time', w.time);
    setMeta('needle', w.needle);
  }
  function stepLB(d) {
    lbIdx = (lbIdx + d + lbList.length) % lbList.length;
    fillLB(lbList[lbIdx]);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    const scope = b.closest('.gallery, .carousel-track, .feed');
    lbList = scope
      ? $$('[data-open]', scope).filter(x => !x.closest('li[hidden]')).map(x => x.dataset.open)
      : pieces.has(b.dataset.open) ? work.items.map(p => p._id) : WORK.map(w => w.id);
    fillLB(b.dataset.open);
    if (!lb.open) lb.showModal();
  });
  $('[data-lb-prev]', lb).addEventListener('click', () => stepLB(-1));
  $('[data-lb-next]', lb).addEventListener('click', () => stepLB(1));
  $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => {
    if (e.target.tagName === 'VIDEO') return; // arrows seek
    if (e.key === 'ArrowRight') stepLB(1);
    if (e.key === 'ArrowLeft') stepLB(-1);
  });

  lb.addEventListener('close', () => lbMedia.replaceChildren()); // stops video

  /* ---------------- live gallery ----------------
     Photos and videos published from Theme in the booking system. The line
     drawings above stay as the fallback while nothing is published. */
  const live = $('[data-live]');
  const drawn = $('[data-drawn]');
  const feed = $('[data-feed]');
  const stories = $('[data-stories]');
  const tiles = new Map(); // id -> { li, key }; reused so re-sorting never reloads an image
  let work = { categories: [], items: [] };
  let category = 'all'; // slug
  let feedW = 0;

  // Hoisted: the lightbox and booking code above/below use these.
  function catNames(p) { return work.categories.filter(c => p.categoryIds.includes(c._id)).map(c => c.name); }
  function altText(p) {
    const what = p.title || catNames(p)[0] || 'Tattoo';
    return p.placement ? `${what}, ${p.placement}` : what;
  }
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function cover(p) {
    const img = node('img');
    img.src = p.thumbUrl || p.url;
    img.alt = '';
    img.decoding = 'async';
    return img;
  }

  function tile(p) {
    const key = JSON.stringify([p, catNames(p)]);
    const old = tiles.get(p._id);
    if (old && old.key === key) return old.li;
    const li = node('li');
    li.style.setProperty('--ratio', String(p.width / p.height));
    li.append(pin(p));
    tiles.set(p._id, { li, key });
    return li;
  }
  function pin(p) {
    const b = node('button', 'pin');
    b.type = 'button';
    b.dataset.open = p._id;
    b.setAttribute('aria-label', `${altText(p)}. ${p.kind === 'video' ? 'Play video' : 'View photo'}`);
    const img = cover(p);
    img.alt = `${altText(p)} by Dr.Ink Tattoos, Nairobi`; // for image search; the button's label is what's read out
    img.loading = 'lazy';
    b.append(img);
    if (p.kind === 'video') {
      const badge = node('span', 'pin-play');
      badge.setAttribute('aria-hidden', 'true');
      b.append(badge);
      // Preview on hover only, so phones on mobile data don't stream every clip.
      b.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' || reduce || $('video', b)) return;
        const v = node('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.src = p.url;
        v.addEventListener('playing', () => v.classList.add('is-on'), { once: true });
        img.after(v);
        v.play().catch(() => v.remove());
      });
      b.addEventListener('pointerleave', () => { const v = $('video', b); if (v) v.remove(); });
    }
    const meta = [p.placement, p.size].filter(Boolean).join(' · ');
    if (p.title || meta) {
      const cap = node('span', 'pin-cap');
      if (p.title) cap.append(node('span', 'pin-title', p.title));
      if (meta) cap.append(node('span', 'pin-meta', meta));
      b.append(cap);
    }
    return b;
  }

  /** Pinterest columns, placed by JS so the studio's order reads left to right (CSS columns read top to bottom). */
  function layoutFeed() {
    const lis = Array.from(feed.children);
    if (feed.dataset.layout !== 'masonry') {
      feed.style.height = '';
      lis.forEach(li => { li.style.width = li.style.height = li.style.transform = ''; });
      return;
    }
    feedW = feed.clientWidth;
    if (!feedW) return;
    const cols = feedW < 560 ? 2 : feedW < 900 ? 3 : 4;
    const gap = feedW < 560 ? 8 : 14;
    const colW = (feedW - gap * (cols - 1)) / cols;
    const heights = new Array(cols).fill(0);
    lis.forEach(li => {
      const c = heights.indexOf(Math.min(...heights));
      const h = colW / clamp(Number(li.style.getPropertyValue('--ratio')) || 0.8, 0.5, 1.8);
      li.style.width = colW + 'px';
      li.style.height = h + 'px';
      li.style.transform = `translate(${c * (colW + gap)}px, ${heights[c]}px)`;
      heights[c] += h + gap;
    });
    feed.style.height = Math.max(0, Math.max(...heights) - gap) + 'px';
  }

  function story(slug, name, covers) {
    const b = node('button', 'story');
    b.type = 'button';
    b.dataset.story = slug;
    b.setAttribute('aria-pressed', String(slug === category));
    const ring = node('span', 'story-ring');
    const pic = node('span', covers.length > 1 ? 'story-pic story-pic--mix' : 'story-pic');
    pic.append(...covers.map(cover));
    ring.append(pic);
    b.append(ring, node('span', 'story-name', name));
    b.addEventListener('click', () => { category = slug; renderFeed(); });
    return b;
  }

  function renderStories() {
    const focused = document.activeElement && document.activeElement.dataset.story;
    stories.hidden = work.categories.length === 0;
    stories.replaceChildren(
      story('all', 'All', work.items.length >= 4 ? work.items.slice(0, 4) : work.items.slice(0, 1)),
      ...work.categories.map(c => story(c.slug, c.name, work.items.filter(p => p.categoryIds.includes(c._id)).slice(0, 1)))
    );
    if (focused) { const b = $$('.story', stories).find(x => x.dataset.story === focused); if (b) b.focus({ preventScroll: true }); }
  }

  function renderFeed() {
    const cat = work.categories.find(c => c.slug === category);
    if (!cat) category = 'all';
    const list = cat ? work.items.filter(p => p.categoryIds.includes(cat._id)) : work.items;
    const layout = cat ? cat.layout : 'masonry';
    if (feed.dataset.layout !== layout) feed.classList.remove('is-ready');
    feed.dataset.layout = layout;
    $$('.story', stories).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.story === category)));
    feed.replaceChildren(...list.map(tile));
    feed.scrollLeft = 0;
    $('[data-feed-count]').textContent = `${list.length} ${list.length === 1 ? 'piece' : 'pieces'}`;
    layoutFeed();
    requestAnimationFrame(() => feed.classList.add('is-ready'));
  }

  /** Links elsewhere on the site filter by style ("fine"); match those to a category when there is one. */
  function selectCategory(f) {
    const c = f !== 'all' && work.categories.find(x => x.slug === f || x.slug.startsWith(f + '-'));
    category = c ? c.slug : 'all';
    if (work.items.length) renderFeed();
  }

  function setWork(next) {
    if (!next || !Array.isArray(next.items)) return;
    work = next;
    next.items.forEach(p => pieces.set(p._id, p)); // never removed: an open lightbox may still show one
    live.hidden = !next.items.length;
    drawn.hidden = !!next.items.length;
    if (!next.items.length) return;
    renderStories();
    renderFeed();
  }
  window.addEventListener('work:data', e => setWork(e.detail));
  new ResizeObserver(() => { if (feed.clientWidth && feed.clientWidth !== feedW) layoutFeed(); }).observe(feed);

  /* ---------------- recent work, on the home page ----------------
     null = never edited: keep the drawings it came with. Emptied = no section. */
  const recentEl = $('[data-recent]');
  const recentTrack = $('.carousel-track', recentEl);
  const recentHead = ['eyebrow', 'title'].map(k => [k, $(`[data-recent-${k}]`)]);
  const originalRecent = { head: recentHead.map(([, el]) => el.textContent), cards: Array.from(recentTrack.children) };
  const drawnCards = Object.fromEntries($$('.gallery > li').map(li => [$('[data-open]', li).dataset.open, li]));
  let recentKey = 'null';
  function setRecent(next) {
    const key = JSON.stringify(next || null);
    if (key === recentKey) return;
    recentKey = key;
    recentHead.forEach(([k, el], i) => {
      el.textContent = next ? next[k] : originalRecent.head[i];
      el.hidden = !el.textContent;
    });
    const cards = next ? next.items.map(({ art, piece }) => {
      if (piece) {
        pieces.set(piece._id, piece);
        const li = node('li');
        li.append(pin(piece));
        return li;
      }
      const card = drawnCards[art] && drawnCards[art].cloneNode(true);
      if (card) card.hidden = false;
      return card;
    }).filter(Boolean) : originalRecent.cards;
    recentEl.hidden = !cards.length;
    recentTrack.replaceChildren(...cards);
  }
  window.addEventListener('recent:data', e => setRecent(e.detail));

  /* ---------------- styles page ----------------
     Edited from Theme in the booking system. Until then (null) the page keeps
     the markup it shipped with, which is also what "Restore original" returns to. */
  const stylesList = $('[data-styles-list]');
  const stylesHead = ['eyebrow', 'title', 'lead'].map(k => [k, $(`[data-styles-${k}]`)]);
  const styleChips = $('[data-booking] [data-b="style"]');
  const unsureChip = $('[data-v="unsure"]', styleChips);
  const originalStyles = {
    head: stylesHead.map(([, el]) => el.textContent),
    rows: Array.from(stylesList.children),
    chips: Array.from(styleChips.children)
  };
  const styleLabels = { ...DATA.labels }; // key -> short name; keeps removed styles so a booking in progress still reads right
  let stylesKey = 'null';

  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.append(document.createElementNS(svg.namespaceURI, 'use'));
    setIcon(svg, name);
    return svg;
  }
  function drawing(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'art');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', DATA.vb[id] || '0 0 240 240');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#art-' + id);
    svg.append(use);
    return svg;
  }
  function pageLink(cls, dest, text) {
    const a = node('a', cls, text);
    a.href = pathOf(dest);
    a.dataset.go = dest;
    return a;
  }
  function styleRow(s) {
    const row = node('article', 'style-row');
    row.id = 'style-' + s.key;
    const pic = node('div', 'style-art');
    if (s.media) {
      const m = node(s.media.kind === 'video' ? 'video' : 'img');
      if (s.media.kind === 'video') {
        m.controls = true; m.muted = true; m.loop = true; m.playsInline = true; m.preload = 'none';
        if (s.media.thumbUrl) m.poster = s.media.thumbUrl;
        m.setAttribute('aria-label', s.name);
      } else {
        m.alt = s.name; m.loading = 'lazy'; m.decoding = 'async';
      }
      m.src = s.media.url;
      pic.append(m);
    } else {
      pic.append(drawing(s.art));
    }
    const copy = node('div', 'style-copy');
    copy.append(node('h2', 'h2', s.name));
    if (s.body) copy.append(node('p', '', s.body));
    if (s.facts.length) {
      const dl = node('dl', 'kv');
      dl.append(...s.facts.map(f => {
        const d = node('div');
        d.append(node('dt', '', f.label), node('dd', '', f.value));
        return d;
      }));
      copy.append(dl);
    }
    const cta = node('div', 'cta-row');
    const book = pageLink('btn btn-secondary', 'book', 'Book this style');
    book.dataset.style = s.key;
    const word = DATA.labels[s.key] === s.shortName ? s.key : s.shortName.toLowerCase();
    const see = pageLink('link-arrow', 'work', `See ${word} work `);
    see.dataset.filterGo = s.key;
    see.append(icon('chev-r'));
    cta.append(book, see);
    copy.append(cta);
    row.append(pic, copy);
    return row;
  }
  function styleChip(s) {
    const b = node('button', 'chip', s.shortName);
    b.type = 'button';
    b.dataset.v = s.key;
    return b;
  }
  function setStyles(page) {
    const key = JSON.stringify(page || null);
    if (key === stylesKey) return; // so a live re-send doesn't restart a playing video
    stylesKey = key;
    stylesHead.forEach(([k, el], i) => {
      el.textContent = page ? page[k] : originalStyles.head[i];
      el.hidden = !el.textContent;
    });
    stylesList.replaceChildren(...(page ? page.styles.map(styleRow) : originalStyles.rows));
    styleChips.replaceChildren(...(page ? [...page.styles.map(styleChip), unsureChip] : originalStyles.chips));
    Object.assign(styleLabels, DATA.labels);
    if (page) page.styles.forEach(s => { styleLabels[s.key] = s.shortName; });
    syncInputs();
    renderSummary();
  }
  window.addEventListener('styles:data', e => setStyles(e.detail));

  /* ---------------- pricing ----------------
     Edited from Theme too. The sizes also drive the estimator and the booking form, so those keep
     working when prices are taken off the site. */
  const tierGrids = $$('[data-tiers]');
  const sizeGrid = $('[data-booking] [data-b="size"]');
  const estSizes = $('[data-est="size"]');
  const pricingText = ['eyebrow', 'title', 'lead', 'note'].map(k => [k, $$(`[data-pricing-${k}]`)]);
  const originalPricing = {
    text: pricingText.map(([, els]) => els[0].textContent),
    grids: tierGrids.map(g => Array.from(g.children)),
    sizes: Array.from(sizeGrid.children),
    est: Array.from(estSizes.children)
  };
  let TIERS = DATA.tiers; // key -> { name, size, time, min, max, hint }; no min/max while prices are hidden
  let featuredSize = 'Realism';
  let pricingKey = 'null';
  const defaultSize = () => TIERS[featuredSize] ? featuredSize : Object.keys(TIERS)[0];

  function tierCard(t) {
    const card = node('article', t.featured ? 'tier tier--feature' : 'tier');
    const pic = node('div', 'tier-art');
    pic.append(drawing(t.art));
    const price = node('p', 'tier-price', priceText(TIERS[t.key]) + (t.priceNote ? ' ' : ''));
    if (t.priceNote) price.append(node('span', 'body-2', t.priceNote));
    const dl = node('dl');
    [['Size', t.size], ['Session', t.session], ['Deposit', kes(deposit(TIERS[t.key]))], ['Good for', t.goodFor]].forEach(([k, v]) => {
      if (!v) return;
      const d = node('div');
      d.append(node('dt', '', k), node('dd', '', v));
      dl.append(d);
    });
    const book = pageLink(`btn ${t.featured ? 'btn-primary' : 'btn-secondary'} btn-block`, 'book', `Book ${t.name}`);
    book.dataset.size = t.key;
    card.append(pic, node('p', 'tier-badge', t.badge), node('h3', 'tier-name', t.name), price, dl, book);
    return card;
  }
  function sizeOption(t) {
    const b = node('button', 'size-opt');
    b.type = 'button';
    b.dataset.v = t.key;
    const tick = node('span', 'tick');
    tick.append(icon('check'));
    b.append(tick, node('b', '', t.name), node('span', '', t.size));
    if (TIERS[t.key].min) { const p = node('span', '', priceText(TIERS[t.key])); p.dataset.pricing = ''; b.append(p); }
    return b;
  }
  function estOption(t) {
    const b = node('button', '', t.name);
    b.type = 'button';
    b.dataset.v = t.key;
    return b;
  }
  function setPricing(page) {
    const key = JSON.stringify(page || null);
    if (key === pricingKey) return;
    pricingKey = key;
    const visible = !page || page.visible;
    siteEl.classList.toggle('no-pricing', !visible);
    TIERS = page
      ? Object.fromEntries(page.tiers.map(t => [t.key, { name: t.name, size: t.size, time: t.session, min: t.minKes, max: t.maxKes || null, hint: t.hint }]))
      : DATA.tiers;
    const lead = page && page.tiers.find(t => t.featured);
    featuredSize = lead ? lead.key : 'Realism';
    if (!TIERS[B.size]) { B.size = defaultSize(); B.date = null; B.slot = null; }
    if (!TIERS[EST.size]) EST.size = defaultSize();
    if (visible) {
      pricingText.forEach(([k, els], i) => els.forEach(el => {
        el.textContent = page ? page[k] : originalPricing.text[i];
        el.hidden = !el.textContent;
      }));
      tierGrids.forEach((g, i) => {
        const cards = page ? page.tiers.map(tierCard) : originalPricing.grids[i];
        g.replaceChildren(...cards);
        g.style.setProperty('--cols', cards.length > 4 && cards.length < 7 ? 3 : Math.min(4, Math.max(2, cards.length)));
      });
      const top = TIERS[defaultSize()];
      const least = kes(Math.min(...Object.values(TIERS).map(t => t.min)));
      $$('[data-feature-name]').forEach(el => { el.textContent = top.name; });
      $$('[data-feature-price]').forEach(el => { el.textContent = priceText(top); });
      $$('[data-min-price]').forEach(el => { el.textContent = least; });
    } else if (current === 'pricing') {
      go('home');
    }
    sizeGrid.replaceChildren(...(page ? page.tiers.map(sizeOption) : originalPricing.sizes));
    estSizes.replaceChildren(...(page ? page.tiers.map(estOption) : originalPricing.est));
    if (visible) renderEst();
    syncInputs();
    renderSummary();
    if (B.step === 3) watchSlots();
    if (B.step === 5) renderReview();
  }
  window.addEventListener('pricing:data', e => setPricing(e.detail));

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
    const t = TIERS[EST.size];
    $$('[data-est="size"] button', estEl).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === EST.size)));
    $$('[data-est="loc"] button', estEl).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === EST.loc)));
    $('[data-est-hint]', estEl).textContent = t.hint;
    $('[data-est-price]', estEl).textContent = priceText(t) + (t.max ? '' : ' per session');
    $('[data-est-dep]', estEl).textContent = kes(deposit(t));
    $('[data-est-time]', estEl).textContent = t.time;
    $('[data-est-travel]', estEl).textContent = EST.loc === 'house' ? 'Quoted by area' : 'None';
    $('[data-est-note]', estEl).textContent = DATA.placeNotes[EST.place] || 'We confirm your final price with you before the session.';
  }
  if (estEl) {
    estSizes.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { EST.size = b.dataset.v; renderEst(); } });
    $$('[data-est="loc"] button', estEl).forEach(b => b.addEventListener('click', () => { EST.loc = b.dataset.v; renderEst(); }));
    $('#est-place').addEventListener('change', e => { EST.place = e.target.value; renderEst(); });
    renderEst();
  }

  /* ---------------- booking ---------------- */
  const LOC = {
    studio: { name: 'Nairobi', icon: 'pin', note: 'Sessions in Nairobi, Tuesday to Saturday. We send the exact location once your booking is confirmed.' },
    kericho: { name: 'Kericho tour week', icon: 'calendar', note: 'Tour weeks in Kericho. Open dates are marked below.' },
    watamu: { name: 'Watamu tour week', icon: 'calendar', note: 'Tour weeks in Watamu. Dates go up on Instagram and TikTok first.' },
    house: { name: 'House call, Nairobi', icon: 'house', note: 'We come to you with a full sterile setup. A travel fee based on your area is added to the price.' }
  };
  const blank = () => ({ step: 1, max: 1, piece: null, style: null, idea: '', refs: 0, place: null, size: defaultSize(), loc: 'studio', date: null, slot: null, name: '', phone: '', ig: '', notes: '', age: false, agree: false, done: false });
  let refPhotos = []; // { file, id } — id once uploaded
  let B = blank();
  const bookEl = $('[data-booking]');
  const panels = $$('[data-panel]', bookEl);
  const stepBtns = $$('[data-goto-step]', bookEl);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const horizon = new Date(today); horizon.setDate(horizon.getDate() + 76);
  let calView = new Date(today.getFullYear(), today.getMonth(), 1);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const shortDate = d => `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
  const normPhone = s => {
    const d = String(s || '').replace(/\D/g, '');
    if (/^254[17]\d{8}$/.test(d)) return '0' + d.slice(3);
    if (/^0[17]\d{8}$/.test(d)) return d;
    if (/^[17]\d{8}$/.test(d)) return '0' + d;
    return null;
  };
  const maskPhone = s => { const p = normPhone(s); return p ? `${p.slice(0, 4)} ••• ${p.slice(7)}` : s; };

  // The booking form also takes numbers from abroad, written with + or 00.
  const bookPhone = s => {
    const raw = String(s || '').trim();
    const d = raw.replace(/\D/g, '').replace(/^00/, '');
    if (/^(\+|00)/.test(raw) && !d.startsWith('254')) return /^[1-9]\d{6,14}$/.test(d) ? '+' + d : null;
    return normPhone(raw);
  };

  /* Open times come from the studio's real calendar: place -> { 'YYYY-MM-DD': ['10:00', ...] } */
  let SLOTS = null;
  let slotsFor = null; // the size they were worked out for
  let slotsFailed = false;
  let stopSlots = () => {};
  let sending = false; // our own request takes the slot too, so don't clear it mid-send
  function watchSlots() {
    if (slotsFor === B.size && !slotsFailed) return;
    stopSlots();
    slotsFor = B.size; SLOTS = null; slotsFailed = false;
    const failed = () => { slotsFailed = true; renderCal(); };
    if (!window.__BOOKING__) { failed(); return; }
    stopSlots = window.__BOOKING__.watchSlots(B.size, data => {
      SLOTS = data; slotsFailed = false;
      dropTakenSlot();
      if (B.step === 3) { renderCal(); renderSlots(); renderSummary(); }
    }, failed);
  }
  const timesOn = (key, loc) => (SLOTS && SLOTS[loc] && SLOTS[loc][key]) || [];
  function dropTakenSlot() {
    if (!SLOTS || !B.date || sending || B.done) return;
    const times = timesOn(B.date, B.loc);
    if (!times.length) B.date = null;
    if (!times.includes(B.slot)) B.slot = null;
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
      const key = ymd(date);
      const ok = timesOn(key, B.loc).length > 0;
      const sel = B.date === key;
      const lbl = `${DAYS[date.getDay()]} ${d} ${MONTHS[m]}${ok ? '' : ', unavailable'}`;
      html += `<button type="button" class="cal-day${ok ? ' avail' : ''}" data-date="${key}" aria-label="${lbl}" aria-pressed="${sel}"${ok ? '' : ' disabled'}>${d}</button>`;
    }
    grid.innerHTML = html;
    const status = $('[data-cal-status]', bookEl);
    const none = SLOTS && !Object.keys(SLOTS[B.loc] || {}).length;
    status.hidden = !(slotsFailed || !SLOTS || none);
    status.textContent = slotsFailed ? "We couldn't load the open dates. Check your connection and refresh, or message us on Instagram."
      : !SLOTS ? 'Loading open dates…'
      : `No open dates for ${LOC[B.loc].name} right now. Try another location, or watch our Instagram.`;
  }
  function renderSlots() {
    const box = $('[data-slots]', bookEl);
    if (!B.date) { box.innerHTML = '<p class="hint">Pick a date to see start times.</p>'; return; }
    const list = timesOn(B.date, B.loc);
    box.innerHTML = list.map(s => `<button type="button" class="chip" data-slot="${s}" aria-pressed="${B.slot === s}">${s} · ${Number(s.slice(0, 2)) < 12 ? 'morning' : 'afternoon'}</button>`).join('');
  }
  function renderLoc() {
    $$('[data-b="loc"] button', bookEl).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === B.loc)));
    const note = $('[data-loc-note]', bookEl);
    setIcon($('svg', note), LOC[B.loc].icon);
    $('span', note).textContent = LOC[B.loc].note;
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* The tattoo picked with "Book something like this". It stays on every step until removed. */
  function pieceInfo(id) {
    const p = pieces.get(id);
    if (p) return { title: p.title || catNames(p)[0] || 'Tattoo', meta: [p.placement, p.size, p.sessionTime], pic: cover(p) };
    const w = byId[id];
    return { title: w.title, meta: [w.place, w.cm + ' cm', w.time], pic: drawing(id) };
  }
  const pieceRef = $('[data-piece-ref]', bookEl);
  function renderPiece() {
    pieceRef.hidden = !B.piece || B.done;
    if (!B.piece) { pieceRef.replaceChildren(); return; }
    const p = B.piece;
    const pic = node('button', 'piece-ref-pic');
    pic.type = 'button';
    pic.dataset.open = p.id;
    pic.setAttribute('aria-label', `View ${p.title}`);
    pic.append(p.pic);
    const copy = node('div', 'piece-ref-copy');
    copy.append(node('p', 'eyebrow', 'Something like this'), node('p', 'h3', p.title));
    const meta = p.meta.filter(Boolean).join(' · ');
    if (meta) copy.append(node('p', 'body-2', meta));
    const x = node('button', 'icon-btn');
    x.type = 'button';
    x.setAttribute('aria-label', `Remove ${p.title} from this booking`);
    x.append(icon('x'));
    x.addEventListener('click', () => {
      B.piece = null;
      renderPiece(); renderSummary();
      if (B.step === 5) renderReview();
      if (!B.style) showStep(1); else $(`[data-panel="${B.step}"] .step-title`, bookEl).focus({ preventScroll: true });
    });
    pieceRef.replaceChildren(pic, copy, x);
  }

  function summaryData() {
    const t = TIERS[B.size];
    const styleName = B.style ? (B.style === 'unsure' ? 'Not sure yet' : esc(styleLabels[B.style] || B.style)) : B.piece ? 'Like the tattoo you picked' : null;
    const when = B.date ? `${shortDate(parseYmd(B.date))}${B.slot ? ', ' + B.slot : ''}` : null;
    return { t, styleName, when, price: pricesShown() && t.min ? priceText(t) : null };
  }
  function renderSummary() {
    const { t, styleName, when, price } = summaryData();
    const row = (k, v) => `<div><dt>${k}</dt><dd${v ? '' : ' class="empty"'}>${v || 'Not chosen'}</dd></div>`;
    const html = `<h2>Your session</h2><dl class="sum-rows">${B.piece ? row('Based on', esc(B.piece.title)) : ''}${row('Style', styleName)}${row('Placement', B.place)}${row('Size', `${esc(t.name)}, ${esc(t.size)}`)}${row('Where', LOC[B.loc].name)}${row('When', when)}</dl>
      ${price ? `<div class="sum-total"><div><span>Estimate</span><span class="big num">${price}</span></div></div>` : ''}
      <p class="sum-note">${B.loc === 'house' ? 'House calls add a travel fee for your area. ' : ''}Nothing to pay now. We ${price ? 'confirm the final' : 'agree the'} price with you.</p>`;
    $$('[data-summary]').forEach(el => { el.innerHTML = html; });
    const line = $('[data-sum-line]');
    if (line) line.textContent = [t.name, price || t.size].join(' · ');
  }
  function renderReview() {
    const { t, styleName, when } = summaryData();
    const row = (k, v, s) => `<div><dt>${k}</dt><dd>${v}</dd><button type="button" class="link-arrow edit" data-goto-step="${s}">Edit</button></div>`;
    $('[data-review]', bookEl).innerHTML =
      (B.piece ? row('Based on', esc(B.piece.title), 1) : '')
      + row('Style', styleName + (B.idea ? `<br><span class="body-2">${esc(B.idea.slice(0, 140))}${B.idea.length > 140 ? '…' : ''}</span>` : ''), 1)
      + row('Placement', `${esc(B.place)}, ${esc(t.name)} (${esc(t.size)})`, 2)
      + row('When', `${when}<br><span class="body-2">${LOC[B.loc].name}</span>`, 3)
      + row('Contact', `${esc(B.name)}<br><span class="body-2">${esc(B.phone)}</span>`, 4);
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
    if (n === 3) { watchSlots(); dropTakenSlot(); renderLoc(); renderCal(); renderSlots(); }
    if (n === 5) { renderReview(); sendError(''); }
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
    if (n === 1 && !B.style && !B.piece) bad.push('style');
    if (n === 2 && !B.place) bad.push('place');
    if (n === 3 && (!B.date || !B.slot)) bad.push('date');
    if (n === 4) {
      if (B.name.trim().length < 2) bad.push('name');
      if (!bookPhone(B.phone)) bad.push('phone');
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
  const sizeFromCm = cm => {
    const key = cm <= 5 ? 'mini' : cm <= 10 ? 'small' : cm <= 20 ? 'Realism' : 'statement';
    return TIERS[key] ? key : defaultSize();
  };
  function sizeFromText(text) {
    const cm = /cm/i.test(text || '') && text.match(/\d+(\.\d+)?/g);
    return cm ? sizeFromCm(Math.max(...cm.map(Number))) : null;
  }
  function prepareBooking(a) {
    if (B.done) { B = blank(); clearPhotos(); }
    let changed = false;
    if (a.dataset.size && TIERS[a.dataset.size]) { B.size = a.dataset.size; changed = true; }
    if (a.dataset.style) { B.style = a.dataset.style; B.piece = null; changed = true; }
    if (a.hasAttribute('data-from-estimate')) { B.size = EST.size; B.place = EST.place; B.loc = EST.loc; changed = true; }
    if (a.hasAttribute('data-lb-book') && lb.dataset.current) {
      const id = lb.dataset.current;
      const piece = pieces.get(id);
      const w = byId[id];
      let spot;
      if (piece) {
        const names = catNames(piece).join(' ').toLowerCase();
        const chips = $$('.chip', styleChips).map(c => c.dataset.v).filter(k => k !== 'unsure');
        B.style = chips.find(k => names.includes(styleLabels[k].toLowerCase())) || null;
        B.size = sizeFromText(piece.size) || Object.keys(TIERS).find(t => names.includes(TIERS[t].name.toLowerCase())) || blank().size;
        spot = (piece.placement || '').toLowerCase();
      } else {
        B.style = w.style; B.size = sizeFromCm(w.cm);
        spot = w.place.toLowerCase();
      }
      // "Left forearm" is still Forearm
      B.place = DATA.places.find(p => spot.includes(p.toLowerCase())) || null;
      B.piece = { id, ...pieceInfo(id) };
      B.max = 1; // walk through the steps again with the new tattoo
      lb.close();
      changed = true;
    }
    syncInputs();
    renderPiece();
    showStep(changed || B.done ? 1 : B.step, false);
  }

  styleChips.addEventListener('click', e => {
    const c = e.target.closest('.chip');
    if (!c) return;
    B.style = c.dataset.v;
    syncInputs(); showErr('style', false); renderSummary();
  });
  $$('[data-b="place"] .chip', bookEl).forEach(c => c.addEventListener('click', () => { B.place = c.dataset.v; syncInputs(); showErr('place', false); renderSummary(); }));
  sizeGrid.addEventListener('click', e => {
    const c = e.target.closest('.size-opt');
    if (c) { B.size = c.dataset.v; syncInputs(); renderSummary(); }
  });
  $$('[data-b="loc"] button', bookEl).forEach(b => b.addEventListener('click', () => {
    B.loc = b.dataset.v;
    dropTakenSlot();
    renderLoc(); renderCal(); renderSlots(); renderSummary();
  }));
  $('[data-cal-grid]', bookEl).addEventListener('click', e => {
    const d = e.target.closest('[data-date]');
    if (!d || d.disabled) return;
    B.date = d.dataset.date;
    dropTakenSlot();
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
  function clearPhotos() {
    $$('[data-thumbs] img', bookEl).forEach(img => URL.revokeObjectURL(img.src));
    $('[data-thumbs]', bookEl).innerHTML = '';
    $('#b-refs').value = '';
    refPhotos = [];
  }
  $('#b-refs').addEventListener('change', e => {
    const box = $('[data-thumbs]', bookEl);
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (!files.length) return;
    clearPhotos();
    refPhotos = files.map(file => ({ file, id: null }));
    files.forEach(f => {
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

  /** Smaller, and redrawn so the photo's location data stays on the visitor's phone. */
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return await new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error('encode')), 'image/jpeg', 0.82));
    } finally { URL.revokeObjectURL(url); }
  }
  function sendError(text) {
    const el = $('[data-send-error]', bookEl);
    el.hidden = !text;
    $('span', el).textContent = text;
  }
  const sendBtn = $('[data-send-btn]', bookEl);
  sendBtn.addEventListener('click', async () => {
    const api = window.__BOOKING__;
    const offline = "We couldn't send your request. Check your connection and try again.";
    if (!api) { sendError("Online booking isn't available right now. Message us on Instagram."); return; }
    const mine = B;
    const pickAgain = () => { B.slot = null; showStep(3); $('[data-err="date"]', bookEl).hidden = false; };
    if (!B.date || !B.slot) { pickAgain(); return; } // taken while they filled in their details
    sendError('');
    sending = true;
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending…';
    try {
      for (const p of refPhotos) {
        if (p.id) continue;
        let blob;
        try { blob = await shrink(p.file); } catch (e) { sendError(`We couldn't open ${p.file.name}. Remove it in step 1 and try again.`); return; }
        p.id = await api.upload(blob);
      }
      const text = v => (v && v.trim()) || undefined;
      await api.send({
        fullName: B.name.trim(), phone: bookPhone(B.phone), instagram: text(B.ig), idea: text(B.idea), notes: text(B.notes),
        style: B.style && B.style !== 'unsure' ? styleLabels[B.style] : undefined,
        placement: B.place, sizeKey: B.size, place: B.loc, date: B.date, time: B.slot,
        pieceId: B.piece && pieces.has(B.piece.id) ? B.piece.id : undefined,
        pieceTitle: B.piece ? B.piece.title : undefined,
        images: refPhotos.length ? refPhotos.map(p => p.id) : undefined,
        adult: B.age
      });
      if (mine === B) requestSent();
    } catch (e) {
      const known = e && e.data && e.data.message;
      if (!known) console.error(e);
      if (known && e.data.code === 'SLOT_OVERLAP') {
        sending = false;
        pickAgain();
      } else sendError(known || offline);
    } finally {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send booking request';
    }
  });
  function requestSent() {
    const { t, when } = summaryData();
    B.done = true;
    renderPiece();
    stopSlots(); slotsFor = null;
    panels.forEach(p => { p.hidden = true; });
    $('[data-stepper]', bookEl).hidden = true;
    const c = $('[data-confirm]', bookEl);
    c.hidden = false;
    const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    $('[data-ticket]', bookEl).innerHTML = `<dl class="sum-rows">${row('When', when)}${row('Where', LOC[B.loc].name)}`
      + `${B.piece ? row('Based on', esc(B.piece.title)) : ''}${row('Piece', `${esc(t.name)}, ${esc(B.place)}`)}${row('We contact you on', esc(B.phone))}</dl>`;
    const top = $('#book-top');
    if (top) top.scrollIntoView({ block: 'start' });
    const h = $('.step-title', c);
    if (h) h.focus({ preventScroll: true });
  }
  $('[data-book-again]', bookEl).addEventListener('click', () => {
    B = blank();
    clearPhotos();
    syncInputs();
    renderPiece();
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
  setWork(window.__WORK__);
  setRecent(window.__RECENT__);
  setStyles(window.__STYLES__);
  setPricing(window.__PRICING__);
  syncInputs();
  showStep(1, false);
  // Links shared before pages had their own URLs look like /#work.
  const oldLink = location.hash.slice(1);
  if (names.includes(oldLink)) {
    try { history.replaceState(history.state, '', pathOf(oldLink)); } catch (e) { /* sandboxed */ }
  }
  go(nameFromPath());
})();

