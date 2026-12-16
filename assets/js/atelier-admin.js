/* Rasta atelier — panel section «آتلیه». Loaded after admin.js, which shares its tools on window.RADMIN.
   Tabs: the pieces (a product's stone areas, pendant outline and options, marked on its own photo), the written
   pendant (fonts, shapes, price), stones and colours, chains (cut out of real chain photos). Saved in «rasta2-atl». */
(() => {
  'use strict';
  const R = window.RADMIN, A = window.ATL; if (!R || !A) return;
  const { NAV, VIEWS, ACT, SECTION, card, fIn, fSel, fSw, fSeg, noteBox, empty, thumb, toast, ask, show, head, editor, setDirty, paint, I, esc, fa, tmn, fw, oneImg, pickProducts, getPath, setPath, clone, prod, pimg, catName, metalN } = R;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const sv = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    atl: sv('<path d="M7 4.5h10l3.5 5L12 20 3.5 9.5z"/><path d="M3.5 9.5h17M9.5 4.5 8 9.5l4 10.5 4-10.5-1.5-5"/>'),
    poly: sv('<path d="M5 7l6-3 8 5-2 9-10 1z"/><circle cx="5" cy="7" r="1.4"/><circle cx="11" cy="4" r="1.4"/><circle cx="19" cy="9" r="1.4"/>'),
    pin: sv('<path d="M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>'),
    done: sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    eye: sv('<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
    redo: sv('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>'),
    spark: sv('<path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.9L12 18.5l-1.8-5.8L4.5 10.8 10.2 9z"/><path d="M18.5 3.5v3M17 5h3"/>'),
    gemO: sv('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.6"/><path d="M12 4.5v5M12 14.6v4.9M4.5 12h5M14.6 12h4.9"/>')
  };
  const C0 = () => A.load();
  const saveAll = (c) => { const ok = A.save(c); A.C = A.load(); return ok; };

  /* ---------- nav, banner list, request page ---------- */
  const shopG = NAV.find((g) => g[1].some((x) => x[0] === 'products'));
  if (shopG && !shopG[1].some((x) => x[0] === 'atelier')) { const at = shopG[1].findIndex((x) => x[0] === 'cols'); shopG[1].splice(at < 0 ? shopG[1].length : at + 1, 0, ['atelier', 'آتلیه (اسمبل)', IC.atl]); }
  SECTION.atl = 'atelier'; SECTION.atelier = 'atelier';

  const TABS = [['atelier', 'قطعه‌ها'], ['atelier-plate', 'طراحی پلاک'], ['atelier-build', 'سازنده'], ['atelier-stones', 'نگین‌ها'], ['atelier-chains', 'زنجیرها']];
  const tabs = (cur) => `<nav class="tabs atl-tabs" aria-label="بخش‌های آتلیه">${TABS.map(([h, n]) => `<a href="#${h}" class="${h === cur ? 'on' : ''}"${h === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
  const gem = (hex) => `<i class="agem" style="--g:${hex || '#E9ECF1'}"></i>`;
  const storeLink = (h, t) => `<a class="btn o sm" href="index.html#${h}" target="_blank" rel="noopener">${I.ext || ''}${t || 'دیدن در فروشگاه'}</a>`;

  /* ============ photo marker: areas and points drawn on a real photo ============ */
  /* layers: [{ k: path in the draft, type: 'polys' | 'poly' | 'point', n: label, c: colour }] */
  const MK = {};
  function marker(id, src, layers, hint) {
    const st = MK[id] || (MK[id] = { tool: layers[0].k, drawing: -1, show: false });
    if (!layers.some((l) => l.k === st.tool)) st.tool = layers[0].k;
    const btn = (k, ic, t, on) => `<button type="button" class="btn ${on ? '' : 'o '}sm" data-act="amk" data-mk="${id}" data-do="${k}">${ic}${t}</button>`;
    const L = layers.find((l) => l.k === st.tool);
    const tb = (layers.length > 1 ? layers.map((l) => btn('tool:' + l.k, l.type === 'point' ? IC.pin : l.type === 'slots' ? IC.gemO : IC.poly, l.n, l.k === st.tool)).join('') : '')
      + (L.type === 'slots' ? (st.sel != null && (getPath(R.ED ? R.ED.draft : {}, L.k) || [])[st.sel] ? btn('sdel', I.trash || '×', `حذف نگین ${fa(st.sel + 1)}`) + (MKL[id] && MKL[id].tools ? MKL[id].tools(st) : '') : '')
        : L.type !== 'point' ? (st.drawing >= 0 ? btn('finish', IC.done, 'پایان ناحیه', true) : btn('new', I.plus || '+', L.type === 'polys' ? 'ناحیه‌ی تازه' : 'از نو بکشید')) + (L.type === 'polys' ? btn('del', I.trash || '×', 'حذف آخرین ناحیه') : '') : '')
      + (layers.some((l) => l.show) ? `<label class="chk-s"><input type="checkbox" data-amk-show="${id}"${st.show ? ' checked' : ''}>${IC.eye}<span>نمایش نگین‌هایی که رنگ می‌گیرند</span></label>` : '');
    const z = st.zoom || 1, zb = `<span class="amk-z" role="group" aria-label="بزرگ‌نمایی">${[1, 2, 3].map((k) => `<button type="button" class="${k === z ? 'on' : ''}" data-act="amk" data-mk="${id}" data-do="zoom:${k}" aria-pressed="${k === z}">${fa(k)}×</button>`).join('')}</span>`;
    /* the photo's proportions are kept once known, so the zoomed box has its height before the photo is decoded again */
    return `<div class="amk" data-mk="${id}"><div class="row amk-tb">${tb}${zb}</div><div class="amk-sc" data-sc="${id}" data-scz="${z}"><div class="amk-im" data-mk="${id}" style="width:${z * 100}%${st.ar ? `;aspect-ratio:${st.ar}` : ''}"><img src="${src}" alt="" draggable="false"><canvas class="amk-hl" aria-hidden="true"></canvas><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" data-mk="${id}">${markerSvg(id, layers)}</svg></div></div><p class="fh">${hint}</p></div>`;
  }
  function markerSvg(id, layers) {
    const st = MK[id], d = R.ED ? R.ED.draft : {};
    return layers.map((l) => {
      const v = getPath(d, l.k);
      if (l.type === 'slots') {
        /* every stone as the store sees it: its own outline or the photo's cut, the bezel stone's bezel (dashed) and, on the
           chosen stone, its points to drag (pink: the stone's edge, blue: the bezel's) */
        const on = st.tool === l.k, G = getPath(d, 'gems') || {}, cs = d.cutOn ? +G.cutSlot || 0 : -1, bz = +G.bz || 1.17, Gv = Object.assign({}, G, { cuts: d.cutOn ? G.cuts : [] });
        const SS = A.slotsOf(Gv, 1000, 1000), pts = (a) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
        return (v || []).map((q, i) => { const S = SS[i], cx = q[0] * 1000, cy = q[1] * 1000, rx = q[2] * 1000, ry = (q[3] || q[2]) * 1000, sel = on && st.sel === i;
          const own = Array.isArray(q[4]) && q[4].length >= 3, bzp = i === cs ? A.bezelPoly(Gv, S, 1000, 1000, bz) : null, bown = i === cs && Array.isArray(G.bzo) && G.bzo.length >= 3;
          const top = Math.min(cy - ry, bzp ? Math.min(...bzp.map((p) => p[1])) : Infinity), H2 = (x, y, v2, c) => `<circle class="h${c ? ' ' + c : ''}" cx="${x}" cy="${y}" r="${c ? 6.5 : 9}" data-l="${l.k}" data-p="${i}" data-v="${v2}"/>`;
          return `<g class="amk-sl${sel ? ' sel' : ''}" style="--c:${l.c}">${S.poly ? `<polygon class="st" points="${pts(S.poly.map(([x, y]) => [S.cx + x, S.cy + y]))}"/>` : `<ellipse class="st" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`}${bzp ? `<polygon class="bz" points="${pts(bzp)}"/>` : ''}<text x="${cx}" y="${top - 10}" text-anchor="middle">${fa(i + 1)}</text>${sel ? H2(cx, cy, 'm').replace('r="9"', 'r="8"') + H2(cx + rx, cy, 'x') + H2(cx, cy + ry, 'y') + (own ? q[4].map(([u, w], k) => H2(u * 1000, w * 1000, 'p' + k, 'hp')).join('') : '') + (bown ? G.bzo.map(([u, w], k) => H2(u * 1000, w * 1000, 'b' + k, 'hb')).join('') : '') : ''}</g>`; }).join('');
      }
      if (l.type === 'point') return Array.isArray(v) ? `<g class="amk-pt" style="--c:${l.c}"><circle cx="${v[0] * 1000}" cy="${v[1] * 1000}" r="14"/><circle cx="${v[0] * 1000}" cy="${v[1] * 1000}" r="4" class="in"/><text x="${v[0] * 1000 + 20}" y="${v[1] * 1000 - 16}">${esc(l.n)}</text></g>` : '';
      const polys = l.type === 'polys' ? (v || []) : v && v.length ? [v] : [];
      return polys.map((pl, pi) => `<g class="amk-pl${st.tool === l.k && st.drawing === pi ? ' drawing' : ''}" style="--c:${l.c}"><polygon points="${pl.map(([x, y]) => `${x * 1000},${y * 1000}`).join(' ')}"/>${st.tool === l.k ? pl.map(([x, y], vi) => `<circle class="h" cx="${x * 1000}" cy="${y * 1000}" r="9" data-l="${l.k}" data-p="${pi}" data-v="${vi}"/>`).join('') : ''}</g>`).join('');
    }).join('');
  }
  const MKL = {}; /* id → layers, preview hook */
  document.addEventListener('load', (e) => { const im = e.target; if (!im || im.tagName !== 'IMG') return; const w = im.closest && im.closest('.amk-im'); if (w && MK[w.dataset.mk] && im.naturalWidth) MK[w.dataset.mk].ar = Math.round((im.naturalWidth / im.naturalHeight) * 10000) / 10000; }, true);
  function mkRedraw(id) { const svg = $(`svg[data-mk="${id}"]`); if (svg && MKL[id]) svg.innerHTML = markerSvg(id, MKL[id].layers); }
  function mkChanged(id) { setDirty(true); mkRedraw(id); if (MKL[id] && MKL[id].onChange) MKL[id].onChange(); if (MK[id] && MK[id].show) mkHighlight(id); }
  function mkPt(svg, e) { const r = svg.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))].map((x) => Math.round(x * 1000) / 1000); }
  let DRAG = null;
  document.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest && e.target.closest('svg[data-mk]'); if (!svg || !R.ED) return;
    const id = svg.dataset.mk, st = MK[id], L = MKL[id] && MKL[id].layers.find((l) => l.k === st.tool); if (!L) return;
    e.preventDefault();
    if (L.type === 'slots') {
      const d = R.ED.draft, pt = mkPt(svg, e); let all = getPath(d, L.k); if (!all) { all = []; setPath(d, L.k, all); }
      const hh = e.target.closest('circle.h');
      if (hh) { st.sel = +hh.dataset.p; DRAG = { id, l: L.k, p: st.sel, v: hh.dataset.v, svg, off: [pt[0] - all[st.sel][0], pt[1] - all[st.sel][1]], slots: 1 }; try { svg.setPointerCapture(e.pointerId); } catch (er) { /* synthetic */ } return; }
      const hit = all.findIndex((q) => { const dx = (pt[0] - q[0]) / q[2], dy = (pt[1] - q[1]) / (q[3] || q[2]); return dx * dx + dy * dy <= 1; });
      if (hit >= 0) { const was = st.sel; st.sel = hit; DRAG = { id, l: L.k, p: hit, v: 'm', svg, off: [pt[0] - all[hit][0], pt[1] - all[hit][1]], slots: 1 }; try { svg.setPointerCapture(e.pointerId); } catch (er) { /* synthetic */ } if (was !== hit) paint(true); else mkRedraw(id); return; }
      const ref = all[st.sel != null && all[st.sel] ? st.sel : all.length - 1], r0 = ref ? ref[2] : 0.03, r1 = ref ? ref[3] || ref[2] : 0.03;
      all.push([pt[0], pt[1], r0, r1]); st.sel = all.length - 1; if (MKL[id].onAdd) MKL[id].onAdd(st.sel);
      setDirty(true); paint(true); if (MKL[id].onChange) MKL[id].onChange(); return;
    }
    const h = e.target.closest('circle.h');
    if (h) { DRAG = { id, l: h.dataset.l, p: +h.dataset.p, v: +h.dataset.v, svg }; svg.setPointerCapture(e.pointerId); return; }
    const pt = mkPt(svg, e), d = R.ED.draft, near = (pl) => pl.length > 2 && Math.hypot(pl[0][0] - pt[0], pl[0][1] - pt[1]) < 0.018;
    if (L.type === 'point') { setPath(d, L.k, pt); mkChanged(id); return; }
    if (L.type === 'poly') {
      const pl = getPath(d, L.k) || [];
      if (st.drawing < 0) { if (pl.length > 2) { toast('برای کشیدن دوباره، «از نو بکشید» را بزنید. نقطه‌ها را می‌شود با کشیدن جابه‌جا کرد.'); return; } setPath(d, L.k, [pt]); st.drawing = 0; paint(true); mkChanged(id); return; }
      if (near(pl)) { st.drawing = -1; paint(true); return; }
      pl.push(pt); mkChanged(id); return;
    }
    let all = getPath(d, L.k); if (!all) { all = []; setPath(d, L.k, all); }
    if (st.drawing < 0 || !all[st.drawing]) { all.push([pt]); st.drawing = all.length - 1; paint(true); mkChanged(id); return; }
    const pl = all[st.drawing]; if (near(pl)) { st.drawing = -1; mkClean(d, L); paint(true); return; }
    pl.push(pt); mkChanged(id);
  });
  document.addEventListener('pointermove', (e) => {
    if (!DRAG || !R.ED) return; const d = R.ED.draft, L = MKL[DRAG.id].layers.find((l) => l.k === DRAG.l), pt = mkPt(DRAG.svg, e);
    if (DRAG.slots) { const q = getPath(d, L.k)[DRAG.p], r4 = (x) => Math.round(x * 10000) / 10000; if (!q) return;
      const G = d.gems || {}, bz = d.cutOn && +G.cutSlot === DRAG.p && Array.isArray(G.bzo) ? G.bzo : null, own = Array.isArray(q[4]) ? q[4] : null, v = String(DRAG.v);
      if (v === 'm') { const nx = r4(pt[0] - DRAG.off[0]), ny = r4(pt[1] - DRAG.off[1]), dx = nx - q[0], dy = ny - q[1]; q[0] = nx; q[1] = ny; [own, bz].forEach((a) => a && a.forEach((p) => { p[0] = r4(p[0] + dx); p[1] = r4(p[1] + dy); })); }
      else if (v === 'x' || v === 'y') { const c = v === 'x' ? 0 : 1, old = c ? q[3] || q[2] : q[2], nw = r4(Math.max(0.004, Math.abs(pt[c] - q[c]))), k = nw / old; if (c) q[3] = nw; else q[2] = nw; [own, bz].forEach((a) => a && a.forEach((p) => { p[c] = r4(q[c] + (p[c] - q[c]) * k); })); }
      else if (v[0] === 'p' && own) { own[+v.slice(1)] = [r4(pt[0]), r4(pt[1])]; const xs = own.map((p) => p[0]), ys = own.map((p) => p[1]); q[0] = r4((Math.min(...xs) + Math.max(...xs)) / 2); q[1] = r4((Math.min(...ys) + Math.max(...ys)) / 2); q[2] = r4((Math.max(...xs) - Math.min(...xs)) / 2); q[3] = r4((Math.max(...ys) - Math.min(...ys)) / 2); }
      else if (v[0] === 'b' && bz) bz[+v.slice(1)] = [r4(pt[0]), r4(pt[1])];
      DRAG.moved = 1; mkRedraw(DRAG.id); if (MKL[DRAG.id] && MKL[DRAG.id].onDrag) MKL[DRAG.id].onDrag(); return; }
    const pl = L.type === 'polys' ? getPath(d, L.k)[DRAG.p] : getPath(d, L.k); pl[DRAG.v] = pt; mkRedraw(DRAG.id);
  });
  document.addEventListener('pointerup', () => { if (!DRAG) return; const id = DRAG.id, quiet = DRAG.slots && !DRAG.moved; DRAG = null; if (!quiet) mkChanged(id); });
  /* areas with fewer than three points are dropped when drawing stops */
  function mkClean(d, L) { if (L.type === 'polys') { const all = getPath(d, L.k) || []; setPath(d, L.k, all.filter((pl) => pl.length > 2)); } }
  ACT.amk = (b) => {
    const id = b.dataset.mk, st = MK[id], d = R.ED && R.ED.draft, w = b.dataset.do; if (!d) return;
    const L0 = MKL[id].layers.find((l) => l.k === st.tool);
    if (w.startsWith('zoom:')) { st.zoom = +w.slice(5); paint(true); mkFocus(id); return; }
    if (w.startsWith('tool:')) { mkClean(d, L0); st.tool = w.slice(5); st.drawing = -1; }
    else if (w === 'finish') { st.drawing = -1; mkClean(d, L0); }
    else if (w === 'new') { if (L0.type === 'poly') { setPath(d, L0.k, []); st.drawing = 0; setDirty(true); } else { mkClean(d, L0); let all = getPath(d, L0.k); if (!all) { all = []; setPath(d, L0.k, all); } all.push([]); st.drawing = all.length - 1; } }
    else if (w === 'del') { const all = getPath(d, L0.k) || []; all.pop(); st.drawing = -1; setDirty(true); if (MKL[id].onChange) MKL[id].onChange(); }
    else if (w === 'sdel') { const all = getPath(d, L0.k) || [], k = st.sel; if (k == null || !all[k]) return; all.splice(k, 1); if (MKL[id].onDel) MKL[id].onDel(k); st.sel = all.length ? Math.min(k, all.length - 1) : null; setDirty(true); if (MKL[id].onChange) MKL[id].onChange(); }
    paint(true);
  };
  document.addEventListener('change', (e) => { const id = e.target.dataset && e.target.dataset.amkShow; if (!id) return; MK[id].show = e.target.checked; mkHighlight(id); });
  /* zoomed in: scroll to the middle of what is already marked */
  function mkFocus(id) {
    const sc = $(`.amk-sc[data-sc="${id}"]`), d = R.ED && R.ED.draft; if (!sc || !d) return;
    const pts = []; MKL[id].layers.forEach((l) => { const v = getPath(d, l.k); if (l.type === 'slots') { (v || []).forEach((q) => pts.push(q)); return; } if (l.type === 'point') { if (Array.isArray(v)) pts.push(v); } else (l.type === 'polys' ? v || [] : v ? [v] : []).forEach((pl) => pl.forEach((q) => pts.push(q))); });
    const cx = pts.length ? pts.reduce((a, q) => a + q[0], 0) / pts.length : 0.5, cy = pts.length ? pts.reduce((a, q) => a + q[1], 0) / pts.length : 0.5;
    const go = () => { const W = sc.scrollWidth, H = sc.scrollHeight; sc.scrollLeft = -(Math.max(0, W - sc.clientWidth) - Math.max(0, Math.min(W - sc.clientWidth, cx * W - sc.clientWidth / 2))); sc.scrollTop = Math.max(0, cy * H - sc.clientHeight / 2);
      if (getComputedStyle(sc).direction !== 'rtl') sc.scrollLeft = Math.max(0, cx * W - sc.clientWidth / 2); };
    go(); const im = sc.querySelector('img'); if (im && !im.complete) im.addEventListener('load', go, { once: true });
  }
  async function mkHighlight(id) {
    const wrap = $(`.amk-im[data-mk="${id}"]`); if (!wrap) return; const cv = wrap.querySelector('.amk-hl'), img = wrap.querySelector('img');
    if (!MK[id].show) { cv.width = cv.height = 0; return; }
    const L = MKL[id].layers.find((l) => l.show); if (!L) return;
    const im = await A.loadImg(img.src), W = 600, H = Math.round(600 * (im.naturalHeight / im.naturalWidth)), base = A.draw(im, W, H), d = base.getContext('2d').getImageData(0, 0, W, H);
    const wts = A.stoneWeights(d.data, W, H, getPath(R.ED.draft, L.k) || []); cv.width = W; cv.height = H; const x = cv.getContext('2d'), o = x.createImageData(W, H);
    for (let p = 0; p < W * H; p++) { const a = wts[p]; if (a > 0.05) { o.data[p * 4] = 236; o.data[p * 4 + 1] = 0; o.data[p * 4 + 2] = 140; o.data[p * 4 + 3] = Math.round(220 * Math.min(1, a * 1.4)); } }
    x.putImageData(o, 0, 0);
  }

  /* ============ tab 1: pieces ============ */
  VIEWS.atelier = () => {
    const c = C0(), ids = Object.keys(c.items || {}).map(Number).filter((id) => prod(id));
    head('آتلیه', null, `${storeLink('atelier', 'صفحه‌ی آتلیه')}`);
    editor({
      data: { on: c.on !== false, page: clone(c.page) },
      view: (d) => `${tabs('atelier')}
${noteBox('مشتری در صفحه‌ی این قطعه‌ها نگین، رنگ طلا یا زنجیر را خودش انتخاب می‌کند و هر تغییر را روی <b>عکس واقعی همان قطعه</b> می‌بیند. خود قطعه همان‌طور که در عکس است خریده می‌شود؛ هر انتخاب دیگری «سفارش ساخت» می‌شود و با عکس پیش‌نمایش، به سفارش‌های اختصاصی و اتوماسیون رستا می‌رود.')}
<div class="grid2 wide-side"><div class="col">
${card('قطعه‌های آتلیه', ids.length ? fa(ids.length) + ' قطعه' : '', ids.length ? `<div class="list">${ids.map((id) => { const p = prod(id), it = c.items[id], tags = [it.gems ? `${fa((it.gems.slots || []).length)} نگین جدا، ${fa(it.gems.groups.reduce((a, g) => a + g.opts.length, 0))} گزینه` : it.stone && `${fa(it.stone.opts.length)} نگین`, it.gems && it.gems.cuts && it.gems.cuts.length > 1 && `${fa(it.gems.cuts.length)} تراش`, it.chain && `${fa(it.chain.opts.length)} زنجیر`, it.metal && it.metal.recolor && 'رنگ طلا روی عکس'].filter(Boolean); return `<a class="li" href="#atl-${id}">${thumb(pimg(p))}<span class="tx"><b>${esc(p.name)}</b><small>${tags.join('، ') || 'هنوز گزینه‌ای ندارد'}</small></span><span class="end">${it.on ? '<span class="chip st-ok">روشن</span>' : '<span class="chip">خاموش</span>'}</span>${I.left || ''}</a>`; }).join('')}</div>` : empty('هنوز قطعه‌ای به آتلیه اضافه نشده.', 'یک انگشتر نگین‌دار یا یک پلاک زنجیردار را اضافه کنید.'), { act: `<button class="btn sm" type="button" data-act="atl-add">${I.plus || ''}افزودن قطعه</button>` })}
</div><div class="col">
${card('صفحه‌ی آتلیه', 'در فروشگاه: منوی بالا و صفحه‌ی «آتلیه»', `<div class="stack">${fSw('آتلیه در فروشگاه روشن است', 'on', d.on, 'خاموش باشد، صفحه‌ها و گزینه‌ها از فروشگاه برداشته می‌شوند.')}${fIn('عنوان صفحه', 'page.title', d.page.title, { max: 40 })}${fIn('برچسب بالای عنوان', 'page.kick', d.page.kick, { max: 40 })}<a class="btn o sm" href="#ban-atelier" style="align-self:flex-start">${I.banner || ''}عکس و متن بنر صفحه</a></div>`)}
</div></div>`,
      save: (d) => { const c2 = C0(); c2.on = !!d.on; c2.page = Object.assign(c2.page, d.page); saveAll(c2); return { msg: 'ذخیره شد و روی فروشگاه اعمال شد.' }; }
    });
  };
  ACT['atl-add'] = () => {
    const c = C0(), have = Object.keys(c.items || {}).map(Number);
    pickProducts(have, (ids) => {
      const c2 = C0(); c2.items = c2.items || {};
      const fresh = ids.filter((id) => !have.includes(id));
      fresh.forEach((id) => { const p = prod(id); c2.items[id] = { on: 0, metal: { recolor: p && (p.metals || []).length > 1 ? 1 : 0 } }; c2.gone = (c2.gone || []).filter((x) => x !== id); });
      saveAll(c2);
      if (fresh.length) location.hash = '#atl-' + fresh[0]; else VIEWS.atelier();
    }, 'قطعه‌هایی که در آتلیه ساخته می‌شوند');
  };

  /* ---------- one piece ---------- */
  /* ---------- visual guide: right and wrong marking, drawn on the store's own real photos (rings 36 and 37) ---------- */
  const GD = {
    r36: { src: 'pr/36', s: [0.495, 0.4994, 0.0367, 0.0367], bz: 1.167,
      area: [[0.2511, 0.5289], [0.2622, 0.5133], [0.2911, 0.4989], [0.3333, 0.4867], [0.3889, 0.4778], [0.4222, 0.4756], [0.4422, 0.4722], [0.4556, 0.4644], [0.4722, 0.4544], [0.4944, 0.4489], [0.5178, 0.4511], [0.5356, 0.4622], [0.5467, 0.4733], [0.5889, 0.48], [0.6444, 0.4889], [0.6889, 0.4978], [0.7222, 0.5089], [0.7422, 0.5222], [0.7444, 0.5378], [0.7333, 0.5467], [0.7111, 0.54], [0.6667, 0.5289], [0.6111, 0.5211], [0.5611, 0.5178], [0.5444, 0.5244], [0.5311, 0.5422], [0.5133, 0.5533], [0.4944, 0.5556], [0.4756, 0.5489], [0.4611, 0.5333], [0.45, 0.52], [0.4222, 0.52], [0.3667, 0.5222], [0.3222, 0.5289]] },
    r37: { src: 'pr/37', s: [[0.3094, 0.5028, 0.0233, 0.0344], [0.363, 0.5067, 0.0278, 0.0328], [0.4272, 0.5067, 0.0333, 0.0339], [0.5, 0.5072, 0.0317, 0.0344], [0.5717, 0.5089, 0.0339, 0.0339], [0.6344, 0.5067, 0.0272, 0.0328], [0.6894, 0.5067, 0.0233, 0.0339]] }
  };
  /* [key, ok?, caption, what to draw] */
  const GUIDE = [
    ['fit', 1, 'دایره درست روی لبه‌ی خود نگین نشسته است.'],
    ['big', 0, 'بزرگ‌تر از نگین: فلزِ دور نگین هم جزو نگین حساب می‌شود و رنگ می‌گیرد.'],
    ['small', 0, 'کوچک‌تر از نگین: لبه‌ی نگین قبلی دور نگین تازه می‌ماند.'],
    ['oval', 1, 'نگین کشیده: دسته‌ی پایین دایره را بکشید تا بیضی شود و بالا و پایین نگین را بگیرد.'],
    ['round', 0, 'نگین کشیده با دایره‌ی گرد: بالا و پایین نگین بیرون می‌ماند.'],
    ['groups', 1, 'گروه‌ها: نگین‌هایی که با هم عوض می‌شوند یک گروه‌اند (اینجا ۱: چهار نگین رنگی، ۲: سه نگین بی‌رنگ بین آن‌ها).'],
    ['bz', 1, 'قاب: خط‌چین آبی روی لبه‌ی بیرونی فلزِ دور نگین است.'],
    ['bzbad', 0, 'خط‌چین روی رکاب افتاده است: قاب تازه پهن و نادرست ساخته می‌شود.']
  ];
  const GUIDE_M = [['area', 1, 'دور خود فلز، نزدیک به لبه‌اش، بدون سایه‌ی زیر انگشتر.'], ['areabad', 0, 'سایه و زمینه‌ی سفید هم داخل ناحیه است: رنگ طلا روی سایه هم می‌نشیند.']];
  const gFig = ([k, ok, t]) => `<figure class="atl-gf"><canvas data-gd="${k}" width="360" height="270" aria-hidden="true"></canvas><figcaption><span class="${ok ? 'gok' : 'gno'}">${ok ? (I.check || '✓') + 'درست' : (I.x || '✕') + 'نادرست'}</span>${t}</figcaption></figure>`;
  let guideOpen = null; /* null: open while the piece has no stones yet */
  const guideBox = (hasStones) => `<details class="atl-guide" data-guide="gems"${(guideOpen == null ? !hasStones : guideOpen) ? ' open' : ''}><summary>${IC.eye}راهنمای تصویری: نگین‌ها را درست علامت بزنید</summary>
<ol class="atl-gsteps"><li><b>نگین‌ها را پیدا کنید:</b> «پیدا کردن خودکار نگین‌ها» را بزنید، یا روی وسط هر نگین روی عکس بزنید.</li>
<li><b>اندازه را دقیق کنید:</b> ×۲ یا ×۳ را بزنید؛ دایره‌ی هر نگین را بکشید تا جابه‌جا شود و دو دسته‌ی کنارش را بکشید تا لبه‌ی دایره درست روی لبه‌ی خود نگین بنشیند (شکل‌های زیر).</li>
<li><b>گروه‌بندی:</b> نگین‌هایی که با هم عوض می‌شوند در یک گروه؛ برای هر گروه بگویید نگینِ عکس «بی‌رنگ» است یا «رنگی».</li>
<li><b>نگین تکی در قاب:</b> «تراش نگین هم انتخابی باشد» را روشن کنید و تراشی را که نگینِ عکس دارد «همان عکس» بزنید (گرد، بیضی، قلب، …)؛ دور نگین خودش به همان شکل درمی‌آید.</li>
<li><b>شکل نگین:</b> اگر لبه‌ی نگین با خط صورتی جور نیست، روی عکس نگین را بزنید و «شکل آزاد نگین» را بزنید؛ بعد نقطه‌های صورتی را روی لبه‌ی خود نگین بکشید.</li>
<li><b>قاب:</b> اگر فلز دور نگین همه‌جا یک پهنا دارد، با اسلایدر «پهنای قاب» خط‌چین آبی را روی لبه‌ی بیرونی فلز بگذارید. اگر فلز فقط بالا و پایین نگین است و کنارها رکاب به نگین می‌رسد، روی نگین بزنید و «ضخامت قاب از روی عکس» را بزنید؛ یا «دور قاب آزاد» و نقطه‌های آبی را بکشید (جایی که قاب ندارد، روی لبه‌ی نگین).</li>
<li><b>امتحان کنید:</b> در «پیش‌نمایش» همه‌ی گزینه‌ها و تراش‌ها را ببینید؛ اگر جایی عجیب بود، دایره یا خط‌چین کمی جابه‌جاست.</li></ol>
<div class="atl-gfs">${GUIDE.map(gFig).join('')}</div></details>`;
  const guideBoxM = () => `<details class="atl-guide" data-guide="metal"><summary>${IC.eye}راهنمای تصویری: دور فلز</summary><div class="atl-gfs">${GUIDE_M.map(gFig).join('')}</div></details>`;
  document.addEventListener('toggle', (e) => { const g = e.target; if (!g.dataset || !g.dataset.guide) return; if (g.dataset.guide === 'gems') guideOpen = g.open; if (g.open) guideDraw(); }, true);
  async function guideDraw() {
    const cvs = $$('.atl-guide[open] canvas[data-gd]'); if (!cvs.length) return;
    const a36 = await A.loadImg(IMG(GD.r36.src)), a37 = await A.loadImg(IMG(GD.r37.src));
    cvs.forEach((cv) => {
      const k = cv.dataset.gd, x = cv.getContext('2d'), CW = cv.width, CH = cv.height;
      const scene = { fit: [a36, GD.r36.s, 0.085], big: [a36, GD.r36.s, 0.085], small: [a36, GD.r36.s, 0.085], bz: [a36, GD.r36.s, 0.1], bzbad: [a36, GD.r36.s, 0.1],
        oval: [a37, GD.r37.s[0], 0.06], round: [a37, GD.r37.s[0], 0.06], groups: [a37, [0.5, 0.505, 0.22], 0], area: [a36, [0.5, 0.505, 0.27], 0], areabad: [a36, [0.5, 0.52, 0.27], 0] }[k];
      if (!scene) return; const [im, q, hh] = scene, W = im.naturalWidth, H = im.naturalHeight, half = (hh || q[2]) * W, ux = q[0] * W, uy = q[1] * H, hw = half, hhh = half * (CH / CW);
      x.fillStyle = '#fff'; x.fillRect(0, 0, CW, CH); x.drawImage(im, ux - hw, uy - hhh, 2 * hw, 2 * hhh, 0, 0, CW, CH);
      const P = (u, v) => [((u * W - (ux - hw)) / (2 * hw)) * CW, ((v * H - (uy - hhh)) / (2 * hhh)) * CH], K = CW / (2 * hw);
      const ell = (sl, f, col, dash, fy) => { const [cx, cy] = P(sl[0], sl[1]), a = sl[2] * W * K * f, b = (fy != null ? fy : (sl[3] || sl[2]) * W * K * f); x.setLineDash(dash || []); x.lineWidth = 4.5; x.strokeStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2); x.stroke(); x.lineWidth = 2.4; x.strokeStyle = col; x.stroke(); x.setLineDash([]); };
      const num = (sl, n, col) => { const [cx, cy] = P(sl[0], sl[1]); const r = (sl[3] || sl[2]) * W * K; x.font = 'bold 20px Vazirmatn, sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#fff'; x.strokeText(fa(n), cx, cy - r - 8); x.fillStyle = col; x.fillText(fa(n), cx, cy - r - 8); };
      const poly = (pts, col) => { x.beginPath(); pts.forEach(([u, v], i) => { const [px, py] = P(u, v); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.closePath(); x.fillStyle = col + '33'; x.fill(); x.lineWidth = 2.4; x.strokeStyle = col; x.stroke(); };
      const s36 = GD.r36.s, tk = s36[2] * ((GD.r36.bz) - 1);
      if (k === 'fit') ell(s36, 1, '#E0007A');
      else if (k === 'big') ell(s36, 1.32, '#E0007A');
      else if (k === 'small') ell(s36, 0.66, '#E0007A');
      else if (k === 'oval') ell(q, 1, '#E0007A');
      else if (k === 'round') ell(q, 1, '#E0007A', null, q[2] * W * K);
      else if (k === 'groups') GD.r37.s.forEach((sl, i) => { const g = i % 2 ? 2 : 1, col = g === 1 ? '#E0007A' : '#1F6FEB'; ell(sl, 1, col); num(sl, g, col); });
      else if (k === 'bz' || k === 'bzbad') { ell(s36, 1, '#E0007A'); const t2 = k === 'bz' ? tk : s36[2] * 0.62; ell([s36[0], s36[1], s36[2] + t2, s36[2] + t2], 1, '#1F6FEB', [9, 6]); }
      else if (k === 'area') poly(GD.r36.area, '#B8860B');
      else if (k === 'areabad') poly([[0.23, 0.44], [0.5, 0.42], [0.77, 0.47], [0.78, 0.6], [0.5, 0.63], [0.22, 0.6]], '#B8860B');
    });
  }
  const isPendant = (p) => /^(pelak|gardanband)$/.test(p.cat);
  VIEWS['atl-'] = (id) => {
    const p = prod(id), c = C0(), it0 = (c.items || {})[id];
    if (!p || !it0) { head('آتلیه', ['atelier', 'آتلیه']); show(empty('این قطعه در آتلیه نیست.', '', '<a class="btn o" href="#atelier">قطعه‌های آتلیه</a>')); return; }
    const g0 = it0.gems ? clone(it0.gems) : null;
    const d0 = { on: !!it0.on, sOn: !!(it0.stone || it0.gems), cOn: !!it0.chain, cEnds: !!(it0.chain && Array.isArray(it0.chain.ends)), mOn: !!(it0.metal && it0.metal.recolor),
      mode: it0.gems ? 'gems' : it0.stone ? 'region' : 'gems',
      stone: clone(it0.stone || { region: [], opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }] }),
      gems: Object.assign({ slots: [], groups: [{ n: 'نگین', slots: [], src: 'clear', opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }] }], bz: 1.17, cutSlot: 0, cuts: [] }, g0 || {}),
      cutOn: !!(g0 && g0.cuts && g0.cuts.length),
      area: clone((it0.metal && it0.metal.area) || []),
      chain: clone(it0.chain || { cut: [], bail: null, scale: 1, opts: [{ k: 'orig', add: 0, dw: 0, def: 1 }] }),
      mimgs: clone((it0.metal && it0.metal.imgs) || {}) };
    /* photos of whole combinations: saved by stone, colour and kind; edited by place in each list */
    { const gl = it0.gems ? it0.gems.groups.map((g) => g.opts) : it0.stone ? [it0.stone.opts] : [], cl = (it0.gems && it0.gems.cuts) || [], hl = (it0.chain && it0.chain.opts) || [];
      const at = (l, f) => Math.max(0, l.findIndex(f));
      d0.photos = (it0.photos || []).map((f) => ({ g: gl.map((l, gi) => at(l, (o) => f.g && f.g[gi] && o.s === f.g[gi].s && o.c === f.g[gi].c)), cut: at(cl, (c) => c.k === f.cut), chain: at(hl, (o) => o.k === f.chain), metal: f.metal || p.metal, img: f.img })); }
    if (!d0.gems.cuts.length) d0.gems.cuts = [{ k: 'round', add: 0, def: 1 }, { k: 'oval', add: 0 }, { k: 'square', add: 0 }, { k: 'heart', add: 0 }];
    head(p.name, ['atelier', 'آتلیه'], `${storeLink('p-' + p.id)}<button class="btn bad sm" type="button" data-act="atl-rm" data-id="${p.id}">${I.trash || ''}برداشتن از آتلیه</button>`);
    const src = pimg(p), stones = c.stones, chains = c.chains, cutsC = c.cuts || A.CUTS_DEF, white = p.metal === 'sefid';
    const pv = { stone: 0, g: [], cut: Math.max(0, (d0.gems.cuts || []).findIndex((x) => x.def)), chain: 0, metal: p.metal }; /* the preview starts on the photo's own cut */
    let pvT = null, pvTok = 0;
    /* the cut that is «همان عکس» should be the cut in the photo: an oval stone with «گرد» as the photo's cut gets a warning and a fix */
    const photoCut = (G) => { const q = (G.slots || [])[+G.cutSlot || 0], c0 = (G.cuts || []).find((x) => x.def) || (G.cuts || [])[0]; if (!q || !c0 || Array.isArray(q[4])) return '';
      const ar = (q[3] || q[2]) / q[2]; if (c0.k !== 'round' || (ar < 1.12 && ar > 0.89)) return '';
      return `<div class="atl-warn">${noteBox(`نگینِ این عکس بیضی است (${fa(Math.round(ar * 100) / 100)} برابر ${ar > 1 ? 'بلندتر از پهنا' : 'پهن‌تر از بلندی'})، ولی «گرد» به‌عنوان «همان عکس» زده شده. تراشی که «همان عکس» است همان عکس را نشان می‌دهد و بقیه‌ی تراش‌ها از روی آن ساخته می‌شوند؛ پس باید تراش واقعی عکس باشد.`)}<button class="btn sm" type="button" data-act="atl-cu-photo" data-k="oval">«بیضی» را «همان عکس» کن</button></div>`; };
    /* close-up of the bezel stone beside the slider: the stone's edge (full line) and the bezel's outer edge (dashed) */
    async function bzDraw() {
      const cv = $('#atl-bzc'); if (!cv || !R.ED) return; const d = R.ED.draft, G = d.gems, q = (G.slots || [])[+G.cutSlot || 0], x = cv.getContext('2d');
      x.fillStyle = '#F4F5F7'; x.fillRect(0, 0, cv.width, cv.height); if (!q) return;
      const im = await A.loadImg(src), W = im.naturalWidth, H = im.naturalHeight, Gv = Object.assign({}, G, { cuts: d.cutOn ? G.cuts : [] }), S0 = A.slotsOf(Gv, W, H)[+G.cutSlot || 0], bp = A.bezelPoly(Gv, S0, W, H);
      const ol = A.outlineAt(S0, 120), all = ol.concat(bp), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const half = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.69, S = cv.width, k = S / (2 * half), P = (p) => [(p[0] - cx + half) * k, (p[1] - cy + half) * k];
      x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.drawImage(im, cx - half, cy - half, 2 * half, 2 * half, 0, 0, S, S);
      const line = (pts, col, w, dash) => { x.setLineDash(dash || []); x.beginPath(); pts.forEach((p, i) => { const [a, b] = P(p); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.closePath(); x.lineWidth = w + 1.8; x.strokeStyle = 'rgba(255,255,255,.92)'; x.stroke(); x.lineWidth = w; x.strokeStyle = col; x.stroke(); x.setLineDash([]); };
      line(ol, '#E0007A', 1.6); line(bp, '#1F6FEB', 2, [9, 6]);
    }
    /* «عکس واقعی ترکیب‌ها»: for the combinations customers ask for most, a real photo shown when the choice matches exactly */
    const photosCard = (d) => {
      const gl = d.sOn ? (d.mode === 'gems' ? d.gems.groups.map((g) => ({ n: g.n || 'نگین', opts: g.opts })) : [{ n: 'نگین', opts: d.stone.opts }]) : [];
      const cl = d.sOn && d.mode === 'gems' && d.cutOn ? d.gems.cuts || [] : [], hl = d.cOn ? d.chain.opts : [], ms = d.mOn ? p.metals || [p.metal] : [p.metal];
      if (!gl.length && !cl.length && hl.length < 2 && ms.length < 2) return '';
      const rows = (d.photos || []).map((f, i) => `<div class="atl-phr"><div class="atl-phs">${gl.map((g, gi) => fSel(gl.length > 1 ? g.n : 'نگین', `photos.${i}.g.${gi}`, f.g[gi] || 0, g.opts.map((o, k) => [k, optLabel(o)]), { t: 'n' })).join('')}
${cl.length ? fSel('تراش', `photos.${i}.cut`, f.cut || 0, cl.map((c, k) => [k, (cutsC.find((x) => x.k === c.k) || {}).n || c.k]), { t: 'n' }) : ''}${hl.length > 1 ? fSel('زنجیر', `photos.${i}.chain`, f.chain || 0, hl.map((o, k) => [k, o.k === 'orig' ? 'زنجیر خود قطعه' : (chains.find((x) => x.k === o.k) || {}).n || o.k]), { t: 'n' }) : ''}${ms.length > 1 ? fSel('رنگ طلا', `photos.${i}.metal`, f.metal || p.metal, ms.map((m) => [m, 'طلای ' + metalN(m)])) : ''}</div>
<div class="atl-phb">${oneImg('عکس همین ترکیب', `photos.${i}.img`, f.img, '')}${f.img ? '' : '<span class="chip st-warn">بدون عکس ذخیره نمی‌شود</span>'}<button class="ib" type="button" data-act="atl-ph-rm" data-i="${i}" aria-label="حذف">${I.trash || '×'}</button></div></div>`).join('');
      return card('عکس واقعی ترکیب‌ها', 'اختیاری؛ هر جا عکس واقعی داشته باشید همان نشان داده می‌شود', `<div class="stack">${noteBox('برای ترکیب‌هایی که مشتری زیاد می‌خواهد (مثلاً قلب + یاقوت سرخ + طلای رز) اگر از خود قطعه عکس دارید، اینجا بگذارید؛ وقتی مشتری دقیقاً همین ترکیب را انتخاب کند همین عکس نشان داده می‌شود. ترکیب‌های دیگر مثل حالا روی عکس اصلی ساخته می‌شوند. عکس تک‌گزینه‌ها (یک نگین، یک تراش، یک زنجیر، یک رنگ طلا) کنار همان گزینه است. بهترین عکس: همان زاویه و اندازه‌ی عکس اصلی، روی زمینه‌ی سفید.')}<div class="atl-ol">${rows}<button class="btn o sm" type="button" data-act="atl-ph-add" style="align-self:flex-start">${I.plus || ''}افزودن عکس ترکیب</button></div></div>`);
    };
    const optRow = (o, path, i, act, data, many) => { const S = stones.find((x) => x.k === o.s) || stones[0], col = (S.colors || []).find((x) => x.k === o.c) || S.colors[0];
      return `<div class="atl-or${o.def ? ' def' : ''}"><span class="sw-g">${gem(col && col.c)}</span>
${fSel('نگین', `${path}.${i}.s`, o.s, stones.map((x) => [x.k, x.n]))}${fSel('رنگ', `${path}.${i}.c`, o.c, (S.colors || []).map((x) => [x.k, x.n]))}
${fIn('اختلاف قیمت', `${path}.${i}.add`, o.add, { t: 'n', unit: 'تومان', im: 'numeric', hint: 'منفی یعنی ارزان‌تر' })}
<div class="atl-oe">${o.def ? '<span class="chip st-ok">همان عکس</span>' : `<button class="btn g sm" type="button" data-act="${act}-def" ${data} data-i="${i}">همان عکس است</button>`}<span class="mute small" data-atl-pr="${data.replace(/[^\d]/g, '') ? 'g' + data.replace(/[^\d]/g, '') : 'stone'}:${i}"></span>${!S.clear && !o.img ? '<span class="chip st-warn">عکس لازم دارد</span>' : ''}<button class="ib" type="button" data-act="${act}-rm" ${data} data-i="${i}" aria-label="حذف گزینه"${many ? '' : ' disabled'}>${I.trash || '×'}</button></div>
<details class="atl-own"${o.img ? ' open' : ''}><summary>عکس واقعی همین گزینه <span class="mute small">(اختیاری)</span></summary>${oneImg('', `${path}.${i}.img`, o.img, 'اگر از قطعه با این نگین عکس دارید بگذارید؛ همان نمایش داده می‌شود. وگرنه نگین روی عکس اصلی عوض می‌شود.')}</details></div>`; };
    editor({
      data: d0,
      re: /^(sOn|cOn|cEnds|mOn|mode|cutOn|stone\.opts\.\d+\.s|gems\.groups\.\d+\.(opts\.\d+\.s|src)|gems\.cuts\.\d+\.k|chain\.opts\.\d+\.k)$/,
      view: (d) => {
        const G = d.gems, nS = (G.slots || []).length;
        const sRows = d.stone.opts.map((o, i) => optRow(o, 'stone.opts', i, 'atl-o', 'data-g="stone"', d.stone.opts.length > 1)).join('');
        const gBlocks = G.groups.map((g, gi) => `<div class="atl-grp"><div class="atl-gh"><span class="atl-gn">${fa(gi + 1)}</span>${fIn('نام گروه برای مشتری', `gems.groups.${gi}.n`, g.n, { max: 32, hint: G.groups.length > 1 ? 'مثلاً «۴ نگین یکی در میان»' : 'معمولاً «نگین»' })}${fSel('نگین‌های این گروه در عکس', `gems.groups.${gi}.src`, g.src || 'clear', [['clear', 'بی‌رنگ (برلیان، نگین سفید)'], ['color', 'رنگی (یاقوت، زمرد، …)']])}${G.groups.length > 1 ? `<button class="ib" type="button" data-act="atl-grm" data-gi="${gi}" aria-label="حذف گروه">${I.trash || '×'}</button>` : ''}</div>
<div class="f"><span class="fl">نگین‌های این گروه روی عکس</span>${nS ? `<div class="atl-slc">${G.slots.map((q, si) => `<button type="button" class="atl-sch${(g.slots || []).includes(si) ? ' on' : ''}" data-act="atl-gslot" data-gi="${gi}" data-s="${si}" aria-pressed="${(g.slots || []).includes(si)}">${fa(si + 1)}</button>`).join('')}</div><small class="fh">نگینی که اینجا بزنید از گروه دیگر به این گروه می‌آید.</small>` : '<small class="fh">اول روی عکس، وسط نگین‌ها را بزنید.</small>'}</div>
<div class="atl-ol"><span class="fl">گزینه‌ها</span>${g.opts.map((o, i) => optRow(o, `gems.groups.${gi}.opts`, i, 'atl-go', `data-gi="${gi}"`, g.opts.length > 1)).join('')}<button class="btn o sm" type="button" data-act="atl-go-add" data-gi="${gi}" style="align-self:flex-start">${I.plus || ''}افزودن نگین</button></div></div>`).join('');
        const cutRows = (G.cuts || []).map((cu, i) => `<div class="atl-or atl-cr${cu.def ? ' def' : ''}"><span class="sw-g atl-cic">${A.cutSvg(cu.k, 30)}</span>${fSel('تراش', `gems.cuts.${i}.k`, cu.k, cutsC.map((x) => [x.k, x.n]))}${fIn('اختلاف قیمت', `gems.cuts.${i}.add`, cu.add, { t: 'n', unit: 'تومان', im: 'numeric', hint: 'نگین و قاب تازه' })}
<div class="atl-oe">${cu.def ? '<span class="chip st-ok">همان عکس</span>' : `<button class="btn g sm" type="button" data-act="atl-cu-def" data-i="${i}">همان عکس است</button>`}<span class="mute small" data-atl-pr="cut:${i}"></span><button class="ib" type="button" data-act="atl-cu-rm" data-i="${i}" aria-label="حذف تراش"${G.cuts.length > 1 ? '' : ' disabled'}>${I.trash || '×'}</button></div>
<details class="atl-own"${cu.img ? ' open' : ''}><summary>عکس واقعی همین تراش <span class="mute small">(اختیاری)</span></summary>${oneImg('', `gems.cuts.${i}.img`, cu.img, 'اگر از قطعه با این تراش عکس دارید بگذارید؛ همان نمایش داده می‌شود. وگرنه نگین و قاب روی عکس اصلی به این تراش درمی‌آیند.')}</details></div>`).join('');
        const cRows = d.chain.opts.map((o, i) => { const ch = chains.find((x) => x.k === o.k);
          return `<div class="atl-or${o.def ? ' def' : ''}"><span class="sw-g atl-cth">${o.k === 'orig' ? `<img src="${src}" alt="">` : ch ? `<img src="${IMG(ch.src)}" alt="">` : ''}</span>
${fSel('زنجیر', `chain.opts.${i}.k`, o.k, [['orig', 'زنجیر خود قطعه']].concat(chains.map((x) => [x.k, x.n])))}
${fIn('اختلاف وزن', `chain.opts.${i}.dw`, o.dw, { t: 'n', unit: 'گرم', im: 'decimal', hint: 'با نرخ روز حساب می‌شود' })}${fIn('مبلغ جدا', `chain.opts.${i}.add`, o.add, { t: 'n', unit: 'تومان', im: 'numeric', hint: 'مثلاً قیمت مروارید' })}
<div class="atl-oe">${o.def ? '<span class="chip st-ok">همان عکس</span>' : `<button class="btn g sm" type="button" data-act="atl-o-def" data-g="chain" data-i="${i}">همان عکس است</button>`}<span class="mute small" data-atl-pr="chain:${i}"></span><button class="ib" type="button" data-act="atl-o-rm" data-g="chain" data-i="${i}" aria-label="حذف گزینه"${d.chain.opts.length > 1 ? '' : ' disabled'}>${I.trash || '×'}</button></div>
<details class="atl-own"${o.img ? ' open' : ''}><summary>عکس واقعی همین گزینه <span class="mute small">(اختیاری)</span></summary>${oneImg('', `chain.opts.${i}.img`, o.img, 'اگر از قطعه با این زنجیر عکس دارید بگذارید؛ همان نمایش داده می‌شود.')}</details></div>`; }).join('');
        MKL['st-' + id] = { layers: [{ k: 'stone.region', type: 'polys', n: 'دور نگین‌ها', c: '#E0007A', show: 1 }], onChange: pvSchedule };
        MKL['gm-' + id] = { layers: [{ k: 'gems.slots', type: 'slots', n: 'نگین‌ها', c: '#E0007A' }], onChange: () => { pvSchedule(); bzDraw(); }, onDrag: () => bzDraw(),
          tools: (st) => { const G = R.ED.draft.gems, q = G.slots[st.sel], b = (k, t) => `<button type="button" class="btn o sm" data-act="atl-shape" data-do="${k}" data-mk="gm-${id}">${t}</button>`;
            return (Array.isArray(q[4]) ? b('sback', IC.redo + 'شکل از روی تراش') : b('sfree', IC.poly + 'شکل آزاد نگین'))
              + (R.ED.draft.cutOn && st.sel === (+G.cutSlot || 0) ? (Array.isArray(G.bzo) ? b('bzuni', IC.redo + 'قاب یکنواخت') : b('bzfree', IC.poly + 'دور قاب آزاد')) + b('bzphoto', IC.spark + 'ضخامت قاب از روی عکس') : ''); },
          onAdd: (k) => { const gs = R.ED.draft.gems.groups, gi = Math.min(gs.length - 1, Math.max(0, MK['gm-' + id].grp || 0)); gs[gi].slots = (gs[gi].slots || []).concat(k); },
          onDel: (k) => { const g = R.ED.draft.gems; g.groups.forEach((x) => { x.slots = (x.slots || []).filter((v) => v !== k).map((v) => (v > k ? v - 1 : v)); }); if (+g.cutSlot === k) { g.cutSlot = 0; delete g.bzo; } else if (+g.cutSlot > k) { g.cutSlot = +g.cutSlot - 1; g.bzs = g.cutSlot; } } };
        if (d.cOn && d.cEnds && !Array.isArray(d.chain.ends)) { const cu = d.chain.cut || [], xs = cu.map((v) => v[0]), ys = cu.map((v) => v[1]); d.chain.ends = cu.length > 2 ? [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.min(...ys)]] : [[0.4, 0.75], [0.6, 0.75]]; }
        if (!d.cEnds && d.chain.ends) delete d.chain.ends;
        MKL['ch-' + id] = { layers: [{ k: 'chain.cut', type: 'poly', n: 'دور آویز', c: '#E0007A' }].concat(d.cEnds ? [{ k: 'chain.ends.0', type: 'point', n: 'سر چپ زنجیر', c: '#1F6FEB' }, { k: 'chain.ends.1', type: 'point', n: 'سر راست زنجیر', c: '#0A9D58' }] : [{ k: 'chain.bail', type: 'point', n: 'جای زنجیر', c: '#1F6FEB' }]), onChange: pvSchedule };
        MKL['mt-' + id] = { layers: [{ k: 'area', type: 'polys', n: 'دور فلز', c: '#B8860B' }], onChange: pvSchedule };
        const gemsUI = `${guideBox(nS > 0)}<div class="atl-det"><button class="btn o sm" type="button" data-act="atl-detect" data-id="${p.id}">${IC.spark}پیدا کردن خودکار نگین‌ها</button><small class="fh">نگین‌های رنگی، نگین‌های بی‌رنگ بین آن‌ها در ردیف، و نگین گرد در قاب پیدا می‌شوند؛ بعد اندازه‌ها را با بزرگ‌نمایی بررسی کنید.</small></div>
${marker('gm-' + id, src, MKL['gm-' + id].layers, 'روی وسط هر نگین بزنید تا دایره‌اش گذاشته شود؛ دایره را بکشید تا جابه‌جا شود و دو دسته‌ی کنارش را بکشید تا اندازه‌اش با لبه‌ی نگین یکی شود (نگین‌های کج‌دیده بیضی‌اند). برای عوض کردن، نگین واقعی دیگری از همین عکس در جای نگین گذاشته می‌شود یا رنگ خود نگین عوض می‌شود.')}
<div class="atl-ol">${gBlocks}<button class="btn o sm" type="button" data-act="atl-gadd" style="align-self:flex-start">${I.plus || ''}افزودن گروه نگین</button></div>
<div class="atl-cutbox">${fSw('تراش نگین هم انتخابی باشد', 'cutOn', d.cutOn, 'برای نگین تکی که در قاب (دور تا دور فلز) نشسته؛ نگین و قاب با هم به شکل تراش تازه درمی‌آیند و رکاب همان‌جا به قاب می‌رسد.')}
${d.cutOn ? `${fSel('نگین قاب‌دار', 'gems.cutSlot', +G.cutSlot || 0, (G.slots || []).map((q, i) => [i, 'نگین ' + fa(i + 1)]), { t: 'n' })}
<div class="atl-bzw"><canvas id="atl-bzc" width="260" height="260" aria-label="نمای نزدیک نگین قاب‌دار و قاب آن"></canvas><div class="atl-bzs"><label class="f"><span class="fl">پهنای قاب دور نگین <span class="mute small" id="atl-bzv">${fa(Math.round(((+G.bz || 1.17) - 1) * 100))}٪</span></span><input type="range" min="1.03" max="1.6" step="0.005" value="${+G.bz || 1.17}" data-f="gems.bz" data-t="n"${Array.isArray(G.bzo) ? ' disabled' : ''}></label><small class="fh">${Array.isArray(G.bzo) ? 'دور قاب با نقطه‌های آبی روی عکس تنظیم شده و ضخامتش در هر جهت جداست؛ برای برگشت به این اسلایدر، روی عکس نگین را بزنید و «قاب یکنواخت» را بزنید.' : `در این نمای نزدیک، <b class="atl-k1">خط پر</b> باید روی لبه‌ی خود نگین و <b class="atl-k2">خط‌چین</b> روی لبه‌ی بیرونی فلزِ دور نگین بنشیند. اگر فلز فقط بالا و پایین نگین است (کنارها رکاب به نگین می‌رسد)، روی عکس نگین را بزنید و «ضخامت قاب از روی عکس» را بزنید؛ یا «دور قاب آزاد» و نقطه‌های آبی را بکشید.`}</small></div></div>
${photoCut(G)}
<div class="atl-ol"><span class="fl">تراش‌ها</span>${cutRows}<button class="btn o sm" type="button" data-act="atl-cu-add" style="align-self:flex-start">${I.plus || ''}افزودن تراش</button></div>` : ''}</div>`;
        return `<div class="grid2 wide-side atl-ed"><div class="col">
${card('این قطعه در آتلیه', '', `<div class="stack">${fSw('گزینه‌ها در صفحه‌ی قطعه دیده شوند', 'on', d.on, 'تا تنظیم‌ها کامل نشده، خاموش بماند.')}<div class="row atl-pinfo"><img class="atl-th" src="${src}" alt=""><span class="mute small">${esc(catName(p.cat))}، ${fw(p.w || 0)} گرم، طلای ${metalN(p.metal)}. قیمت هر گزینه با فرمول قیمت همین محصول و نرخ روز حساب می‌شود.</span></div></div>`)}
${card('نگین', 'مشتری نوع و رنگ نگین (و تراش آن) را انتخاب می‌کند', `<div class="stack">${fSw('انتخاب نگین', 'sOn', d.sOn, 'برای قطعه‌های نگین‌دار')}${d.sOn ? `${fSeg('روش', 'mode', d.mode, [['gems', 'هر نگین جدا'], ['region', 'ناحیه‌ی نگین‌های ریز']])}<small class="fh" style="margin-top:-6px">${d.mode === 'gems' ? 'برای نگین‌های درشت و شمردنی (تک‌نگین، ردیفی): هر نگین جدا علامت می‌خورد، نگین‌ها گروه‌بندی می‌شوند و تراش هم عوض می‌شود.' : 'برای ردیف یا خوشه‌ای از نگین‌های ریز بی‌رنگ: دور همه یک یا چند ناحیه کشیده می‌شود و رنگ همه با هم عوض می‌شود.'}</small>
${d.mode === 'gems' ? gemsUI : `${marker('st-' + id, src, MKL['st-' + id].layers, 'دور جایی که نگین‌ها هستند یک یا چند ناحیه بکشید (روی عکس بزنید؛ برای بستن روی نقطه‌ی اول بزنید). فقط نگین‌های بی‌رنگ داخل ناحیه رنگ می‌گیرند و طلا دست نمی‌خورد. «نمایش نگین‌ها» را بزنید تا ببینید کدام نقطه‌ها رنگ می‌گیرند.')}
<div class="atl-ol"><span class="fl">گزینه‌ها</span>${sRows}<button class="btn o sm" type="button" data-act="atl-o-add" data-g="stone" style="align-self:flex-start">${I.plus || ''}افزودن نگین</button></div>`}` : ''}</div>`)}
${card('زنجیر', 'مشتری زنجیر آویز را عوض می‌کند', `<div class="stack">${fSw('انتخاب زنجیر', 'cOn', d.cOn, isPendant(p) ? 'برای پلاک و گردنبند' : 'بیشتر برای پلاک و گردنبند')}${d.cOn ? `${fSw('زنجیر از دو سر قطعه وصل است', 'cEnds', d.cEnds, 'برای گردنبند میله‌ای، لبخند، گره یا دانه که زنجیر از دو طرف به آن می‌رسد')}${marker('ch-' + id, src, MKL['ch-' + id].layers, d.cEnds ? '«دور آویز»: دور خود قطعه (بدون زنجیر) خط بکشید. «سر چپ» و «سر راست»: دو جایی را بزنید که زنجیر به دو سر قطعه می‌رسد. زمینه‌ی سفید خودکار برداشته می‌شود.' : '«دور آویز»: دور خود پلاک (بدون زنجیر بالای آن) خط بکشید. «جای زنجیر»: جایی بزنید که زنجیر از آویز رد می‌شود. زمینه‌ی سفید خودکار برداشته می‌شود.')}
${fIn('وزن خود آویز، بدون زنجیر', 'chain.pw', d.chain.pw, { t: 'n', unit: 'گرم', im: 'decimal', hint: 'برای سازنده‌ی گردنبند و دستبند؛ وزن زنجیر از طول انتخابی حساب می‌شود' })}
<label class="f"><span class="fl">اندازه‌ی زنجیر نسبت به آویز <span class="mute small" id="atl-scv">${fa(Math.round((+d.chain.scale || 1) * 100))}٪</span></span><input type="range" min="0.6" max="1.6" step="0.02" value="${+d.chain.scale || 1}" data-f="chain.scale" data-t="n"></label>
<div class="atl-ol"><span class="fl">گزینه‌ها</span>${cRows}<button class="btn o sm" type="button" data-act="atl-o-add" data-g="chain" style="align-self:flex-start">${I.plus || ''}افزودن زنجیر</button></div>` : ''}</div>`)}
${card('رنگ طلا', '', `<div class="stack">${fSw('رنگ طلا روی عکس عوض شود', 'mOn', d.mOn, `رنگ‌های مجاز همین قطعه در «محصولات»: ${(p.metals || [p.metal]).map(metalN).join('، ')}`)}${d.mOn ? (white ? `${noteBox('عکس این قطعه طلای سفید است: طلای زرد و رز روی همان عکس ساخته می‌شود و رنگشان از عکس‌های طلای زرد و رز خود فروشگاه اندازه گرفته شده است. دور خود قطعه (بدون سایه و انعکاس زیر آن) ناحیه بکشید؛ فقط داخل آن رنگ می‌گیرد و نگین‌ها دست نمی‌خورند.')}${guideBoxM()}${marker('mt-' + id, src, MKL['mt-' + id].layers, 'دور فلز قطعه را با چند نقطه بکشید؛ برای بستن روی نقطه‌ی اول بزنید.')}` : noteBox('رنگ طلای عکس (زرد یا رز) روی همان عکس به رنگی که مشتری انتخاب می‌کند برده می‌شود؛ نگین و مروارید و زمینه دست نمی‌خورند.')) : ''}${d.mOn ? (p.metals || [p.metal]).filter((m) => m !== p.metal).map((m) => `<details class="atl-own"${d.mimgs[m] ? ' open' : ''}><summary>عکس واقعی همین قطعه در طلای ${metalN(m)} <span class="mute small">(اختیاری)</span></summary>${oneImg('', `mimgs.${m}`, d.mimgs[m], `اگر از همین قطعه در طلای ${metalN(m)} عکس دارید (همان زاویه، زمینه‌ی سفید) بگذارید؛ برای این رنگ همان نشان داده می‌شود.`)}</details>`).join('') : ''}<a class="btn o sm" href="#p-${p.id}" style="align-self:flex-start">رنگ‌های مجاز در صفحه‌ی محصول</a></div>`)}
${photosCard(d)}
</div><div class="col atl-side">
${card('پیش‌نمایش', 'همان چیزی که مشتری می‌بیند', `<div class="atl-pvim"><img src="${src}" alt=""><canvas id="atl-pv" aria-hidden="true"></canvas><span class="atl-spin" id="atl-spin"></span></div>
<div class="stack" style="margin-top:12px">${d.sOn && d.mode === 'region' ? `<label class="f"><span class="fl">نگین</span><select id="atl-pv-s">${d.stone.opts.map((o, i) => `<option value="${i}"${i === pv.stone ? ' selected' : ''}>${esc(optLabel(o))}</option>`).join('')}</select></label>` : ''}
${d.sOn && d.mode === 'gems' ? G.groups.map((g, gi) => `<label class="f"><span class="fl">${esc(g.n || 'نگین')}</span><select id="atl-pv-g${gi}" data-pvg="${gi}">${g.opts.map((o, i) => `<option value="${i}"${i === (pv.g[gi] != null ? pv.g[gi] : Math.max(0, g.opts.findIndex((x) => x.def))) ? ' selected' : ''}>${esc(optLabel(o))}</option>`).join('')}</select></label>`).join('') + (d.cutOn ? `<label class="f"><span class="fl">تراش</span><select id="atl-pv-cut">${(G.cuts || []).map((cu, i) => `<option value="${i}"${i === pv.cut ? ' selected' : ''}>${esc((cutsC.find((x) => x.k === cu.k) || {}).n || cu.k)}</option>`).join('')}</select></label>` : '') : ''}
${d.cOn ? `<label class="f"><span class="fl">زنجیر</span><select id="atl-pv-c">${d.chain.opts.map((o, i) => `<option value="${i}"${i === pv.chain ? ' selected' : ''}>${esc(o.k === 'orig' ? 'زنجیر خود قطعه' : (chains.find((x) => x.k === o.k) || {}).n || '')}</option>`).join('')}</select></label>` : ''}
${d.mOn ? `<label class="f"><span class="fl">رنگ طلا</span><select id="atl-pv-m">${(p.metals || [p.metal]).map((m) => `<option value="${m}"${m === pv.metal ? ' selected' : ''}>طلای ${metalN(m)}</option>`).join('')}</select></label>` : ''}
<p class="fh" id="atl-pv-pr"></p></div>`)}
</div></div>`;
      },
      live: () => { guideDraw(); if (R.ED && R.ED.draft.gems.bzo && +R.ED.draft.gems.bzs !== +R.ED.draft.gems.cutSlot) { delete R.ED.draft.gems.bzo; mkRedraw('gm-' + id); } const s2 = $('#atl-scv'); if (s2 && R.ED) s2.textContent = fa(Math.round((+R.ED.draft.chain.scale || 1) * 100)) + '٪'; const b2 = $('#atl-bzv'); if (b2 && R.ED) { b2.textContent = fa(Math.round(((+R.ED.draft.gems.bz || 1.17) - 1) * 100)) + '٪'; mkRedraw('gm-' + id); bzDraw(); } pvSchedule(); },
      save: (d) => {
        const fix = (o) => Object.assign(o, { add: +o.add || 0, dw: +o.dw || 0 });
        const c2 = C0(), it = { on: d.on ? 1 : 0, metal: { recolor: d.mOn ? 1 : 0 } };
        if (d.mOn && white && (d.area || []).some((pl) => pl.length > 2)) it.metal.area = d.area.filter((pl) => pl.length > 2);
        const mimgs = {}; (p.metals || []).forEach((m) => { if (m !== p.metal && d.mimgs && d.mimgs[m]) mimgs[m] = d.mimgs[m]; }); if (d.mOn && Object.keys(mimgs).length) it.metal.imgs = mimgs;
        if (d.mOn && white && !it.metal.area && (p.metals || []).some((m) => m !== p.metal && !mimgs[m])) return { err: 'برای رنگ طلا، دور فلز قطعه را روی عکس ناحیه بکشید (یا برای هر رنگ عکس واقعی بگذارید).' };
        if (d.sOn && d.mode === 'gems') {
          const G = d.gems, n = (G.slots || []).length;
          if (!n) return { err: 'روی عکس، وسط نگین‌ها را بزنید تا دایره‌شان گذاشته شود.' };
          const gs = G.groups.map((g) => Object.assign({}, g, { n: (g.n || '').trim() || 'نگین', slots: (g.slots || []).filter((k) => k < n), opts: g.opts.map(fix) }));
          const bad = gs.find((g) => !g.slots.length && g.opts.some((o) => !o.def && !o.img)); if (bad) return { err: `برای گروه «${bad.n}» نگینی روی عکس انتخاب نشده.` };
          gs.forEach((g) => { if (!g.opts.some((o) => o.def)) g.opts[0].def = 1; });
          it.gems = { slots: G.slots, groups: gs, bz: +G.bz || 1.17, cutSlot: Math.min(n - 1, +G.cutSlot || 0), cuts: d.cutOn ? G.cuts.map(fix) : [] };
          if (it.gems.cuts.length && !it.gems.cuts.some((x) => x.def)) it.gems.cuts[0].def = 1;
          if (G.refl) it.gems.refl = G.refl; if (G.zoom) it.gems.zoom = G.zoom;
          if (d.cutOn && Array.isArray(G.bzo) && G.bzo.length > 2 && +G.bzs === it.gems.cutSlot) { it.gems.bzo = G.bzo; it.gems.bzs = G.bzs; }
        } else if (d.sOn) {
          if (!(d.stone.region || []).some((pl) => pl.length > 2) && d.stone.opts.some((o) => !o.def && !o.img)) return { err: 'دور نگین‌ها روی عکس ناحیه بکشید؛ بدون آن رنگ نگین عوض نمی‌شود.' };
          it.stone = { region: d.stone.region || [], opts: d.stone.opts.map(fix) }; if (!it.stone.opts.some((o) => o.def)) it.stone.opts[0].def = 1;
        }
        const ends = d.cEnds && Array.isArray(d.chain.ends) && d.chain.ends.length === 2 && d.chain.ends.every(Array.isArray) ? d.chain.ends : null;
        if (ends) d.chain.bail = [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2];
        if (d.cOn && d.chain.opts.some((o) => o.k !== 'orig' && !o.img) && (!(d.chain.cut || []).length || !d.chain.bail)) return { err: 'دور آویز را بکشید و جای زنجیر را روی عکس بزنید.' };
        if (d.cOn) { it.chain = { cut: d.chain.cut || [], bail: d.chain.bail, scale: +d.chain.scale || 1, pw: +d.chain.pw || 0, opts: d.chain.opts.map(fix) }; if (ends) it.chain.ends = ends; if (!it.chain.opts.some((o) => o.def)) it.chain.opts[0].def = 1; }
        const ph = photosOut(d); if (ph.length) it.photos = ph;
        c2.items[id] = it; saveAll(c2);
        return { msg: d.on ? 'ذخیره شد؛ گزینه‌ها در صفحه‌ی قطعه دیده می‌شوند.' : 'ذخیره شد (هنوز در فروشگاه خاموش است).' };
      }
    });
    /* combination photos as saved: each group's stone and colour, the cut's and chain's kind, the gold colour */
    function photosOut(d) {
      const gl = d.sOn ? (d.mode === 'gems' ? d.gems.groups.map((g) => g.opts) : [d.stone.opts]) : [], cl = d.sOn && d.mode === 'gems' && d.cutOn ? d.gems.cuts || [] : [], hl = d.cOn ? d.chain.opts : [];
      return (d.photos || []).filter((f) => f && f.img).map((f) => ({ g: gl.map((l, gi) => { const o = l[+f.g[gi] || 0] || l[0]; return o ? { s: o.s, c: o.c } : null; }),
        cut: cl.length ? (cl[+f.cut || 0] || cl[0]).k : '', chain: hl.length ? (hl[+f.chain || 0] || hl[0]).k : '', metal: d.mOn ? f.metal || p.metal : p.metal, img: f.img }));
    }
    /* preview: the draft as the store will draw it */
    function draftItem(d) {
      const it = { on: 1, metal: { recolor: d.mOn ? 1 : 0, area: d.area, imgs: d.mimgs || {} }, photos: photosOut(d) };
      if (d.sOn && d.mode === 'gems') it.gems = Object.assign({}, d.gems, { cuts: d.cutOn ? d.gems.cuts : [] });
      else if (d.sOn) it.stone = { region: d.stone.region || [], opts: d.stone.opts };
      const de = d.cEnds && Array.isArray(d.chain.ends) && d.chain.ends.length === 2 && d.chain.ends.every(Array.isArray) ? d.chain.ends : null;
      if (d.cOn && (d.chain.cut || []).length > 2 && (d.chain.bail || de)) it.chain = Object.assign({ cut: d.chain.cut, bail: d.chain.bail || [(de[0][0] + de[1][0]) / 2, (de[0][1] + de[1][1]) / 2], scale: +d.chain.scale || 1, opts: d.chain.opts }, de ? { ends: de } : {});
      return it;
    }
    function pvSchedule() { clearTimeout(pvT); pvT = setTimeout(pvDraw, 120); const s2 = $('#atl-spin'); if (s2) s2.classList.add('on'); }
    async function pvDraw() {
      const cv = $('#atl-pv'); if (!cv || !R.ED) return; const d = R.ED.draft, tok = ++pvTok;
      ['s', 'c', 'm', 'cut'].forEach((k) => { const el = $('#atl-pv-' + k); if (el) pv[{ s: 'stone', c: 'chain', m: 'metal', cut: 'cut' }[k]] = k === 'm' ? el.value : +el.value; });
      $$('[data-pvg]').forEach((el) => { pv.g[+el.dataset.pvg] = +el.value; });
      const it = draftItem(d);
      const sel = { stone: it.stone ? Math.min(pv.stone, it.stone.opts.length - 1) : 0, g: pv.g.slice(), cut: pv.cut, chain: it.chain ? Math.min(pv.chain, it.chain.opts.length - 1) : 0, metal: pv.metal };
      try {
        const pp = Object.assign({}, p, { imgs: p.imgs && p.imgs.length ? p.imgs : [{ src: p.img }] });
        const out = await A.renderItem(pp, it, sel, 720); if (tok !== pvTok) return;
        cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0); cv.classList.add('on');
        const v = varsOf(p)[0], pr = A.itemPrice(p, it, sel, v), el = $('#atl-pv-pr'); if (el) el.innerHTML = `قیمت این انتخاب امروز: <b>${tmn(pr.total)} تومان</b>، حدود ${fw(Math.round(pr.w * 10) / 10)} گرم.`;
        $$('[data-atl-pr]').forEach((x) => { const [g, i] = x.dataset.atlPr.split(':'); let s2;
          if (g[0] === 'g' && g.length > 1) { const gi = +g.slice(1); s2 = Object.assign({}, sel, { g: sel.g.slice() }); s2.g[gi] = +i; } else if (g === 'cut') s2 = Object.assign({}, sel, { cut: +i }); else s2 = Object.assign({}, sel, { [g]: +i });
          x.textContent = tmn(A.itemPrice(p, it, s2, v).total) + ' تومان'; });
      } catch (e) { console.warn(e); }
      const s3 = $('#atl-spin'); if (s3 && tok === pvTok) s3.classList.remove('on');
    }
    R.ED.pvSchedule = pvSchedule;
    setTimeout(pvDraw, 30);
  };
  const optLabel = (o) => { const S = A.C.stones.find((x) => x.k === o.s) || {}, col = (S.colors || []).find((x) => x.k === o.c) || {}; return (S.n || '') + ((S.colors || []).length > 1 && col.n ? ' ' + col.n : ''); };
  document.addEventListener('change', (e) => { if (/^atl-pv-/.test(e.target.id) && R.ED && R.ED.pvSchedule) R.ED.pvSchedule(); });
  /* option rows: «همان عکس است», remove, add — for the area stones (data-g), a stone group (data-gi), cuts and chains */
  const optList = (b) => { const d = R.ED.draft; return b.dataset.gi != null ? d.gems.groups[+b.dataset.gi].opts : b.dataset.g === 'cuts' ? d.gems.cuts : d[b.dataset.g].opts; };
  const setDef = (list, i) => list.forEach((o, k) => { o.def = k === i ? 1 : 0; });
  const rmOpt = (list, i) => { const was = list[i].def; list.splice(i, 1); if (was && list[0]) list[0].def = 1; phShift(list, i); };
  /* an option taken out of a list: combination photos that pointed past it move up one; one that pointed at it goes to the first */
  const phShift = (list, i) => { const d = R.ED && R.ED.draft; if (!d || !d.photos) return;
    const mv = (v) => (+v === i ? 0 : +v > i ? +v - 1 : +v);
    d.photos.forEach((f) => { if (list === d.chain.opts) f.chain = mv(f.chain); else if (d.gems && list === d.gems.cuts) f.cut = mv(f.cut); else if (list === d.stone.opts && d.mode !== 'gems') f.g[0] = mv(f.g[0]); else (d.gems.groups || []).forEach((g, gi) => { if (g.opts === list) f.g[gi] = mv(f.g[gi]); }); }); };
  const nextStone = (list) => { const used = new Set(list.map((o) => o.s + ':' + o.c)); let nx = null; A.C.stones.some((st) => st.colors.some((col) => { if (col.on && !used.has(st.k + ':' + col.k)) { nx = { s: st.k, c: col.k }; return true; } return false; })); return Object.assign({ s: 'atomi', c: 'white', add: 0 }, nx || {}); };
  ACT['atl-o-def'] = ACT['atl-go-def'] = (b) => { setDef(optList(b), +b.dataset.i); setDirty(true); paint(true); };
  ACT['atl-o-rm'] = ACT['atl-go-rm'] = (b) => { rmOpt(optList(b), +b.dataset.i); setDirty(true); paint(true); };
  ACT['atl-go-add'] = (b) => { const l = optList(b); l.push(nextStone(l)); setDirty(true); paint(true); };
  ACT['atl-o-add'] = (b) => {
    const d = R.ED.draft, c = A.C;
    if (b.dataset.g === 'stone') d.stone.opts.push(nextStone(d.stone.opts));
    else { const used = new Set(d.chain.opts.map((o) => o.k)), nx = c.chains.find((x) => !used.has(x.k)); d.chain.opts.push({ k: nx ? nx.k : (c.chains[0] || {}).k || 'cable', add: 0, dw: 0 }); }
    setDirty(true); paint(true);
  };
  /* a stone's own outline, and the bezel's: points to drag, the bezel measured on the photo, or back to the even band */
  ACT['atl-shape'] = async (b) => {
    const d = R.ED && R.ED.draft; if (!d) return; const G = d.gems, mk = b.dataset.mk, st = MK[mk], i = st ? st.sel : null, q = G.slots[i]; if (q == null) return;
    const Gv = Object.assign({}, G, { cuts: d.cutOn ? G.cuts : [] }), S = A.slotsOf(Gv, 1000, 1000)[i], r4 = (v) => Math.round(v * 10000) / 10000, w = b.dataset.do;
    if (w === 'sfree') { q[4] = A.outlineAt(S, 16).map(([x, y]) => [r4(x / 1000), r4(y / 1000)]); toast('نقطه‌های صورتی را روی لبه‌ی خود نگین بکشید؛ هر شکلی می‌شود.'); }
    else if (w === 'sback') q.length = 4;
    else if (w === 'bzfree') { G.bzo = A.polyAt(A.bezelPoly(Gv, S, 1000, 1000), S.cx, S.cy, 24).map(([x, y]) => [r4(x / 1000), r4(y / 1000)]); G.bzs = +G.cutSlot || 0; toast('نقطه‌های آبی را روی لبه‌ی بیرونی فلزِ دور نگین بکشید؛ جایی که قاب ندارد، روی لبه‌ی نگین.'); }
    else if (w === 'bzuni') delete G.bzo;
    else if (w === 'bzphoto') {
      b.disabled = true;
      try { const p = prod(+String(mk).slice(3)), im = await A.loadImg(pimg(p)), cv = A.draw(im, 900, 900), z = A.bezelFromPhoto(cv, Gv); if (!z) return; G.bzo = z; G.bzs = +G.cutSlot || 0;
        toast('ضخامت قاب در هر جهت از عکس اندازه گرفته شد؛ جایی که رکاب به نگین می‌رسد قاب ندارد. اگر لازم بود، نقطه‌های آبی را جابه‌جا کنید.'); }
      finally { b.disabled = false; }
    }
    setDirty(true); paint(true); if (R.ED.pvSchedule) R.ED.pvSchedule();
  };
  ACT['atl-cu-photo'] = (b) => { const G = R.ED.draft.gems, k = b.dataset.k; if (!G.cuts.some((x) => x.k === k)) G.cuts.unshift({ k, add: 0 }); G.cuts.forEach((x) => { x.def = x.k === k ? 1 : 0; }); setDirty(true); paint(true); if (R.ED.pvSchedule) R.ED.pvSchedule(); };
  ACT['atl-cu-def'] = (b) => { setDef(R.ED.draft.gems.cuts, +b.dataset.i); setDirty(true); paint(true); };
  ACT['atl-ph-add'] = () => { const d = R.ED.draft, gl = d.sOn ? (d.mode === 'gems' ? d.gems.groups.map((g) => g.opts) : [d.stone.opts]) : [], df = (l) => Math.max(0, l.findIndex((o) => o.def));
    (d.photos = d.photos || []).push({ g: gl.map(df), cut: df((d.gems && d.gems.cuts) || []), chain: df(d.chain.opts || []), metal: '', img: '' }); setDirty(true); paint(true); };
  ACT['atl-ph-rm'] = (b) => { const d = R.ED.draft; (d.photos || []).splice(+b.dataset.i, 1); setDirty(true); paint(true); };
  ACT['atl-cu-rm'] = (b) => { rmOpt(R.ED.draft.gems.cuts, +b.dataset.i); setDirty(true); paint(true); };
  ACT['atl-cu-add'] = () => { const l = R.ED.draft.gems.cuts, used = new Set(l.map((x) => x.k)), nx = (A.C.cuts || A.CUTS_DEF).find((x) => !used.has(x.k)); l.push({ k: nx ? nx.k : 'oval', add: 0 }); setDirty(true); paint(true); };
  ACT['atl-gadd'] = () => { const g = R.ED.draft.gems; g.groups.push({ n: 'نگین‌های گروه ' + fa(g.groups.length + 1), slots: [], src: 'clear', opts: [{ s: 'brilliant', c: 'white', add: 0, def: 1 }] }); setDirty(true); paint(true); };
  ACT['atl-grm'] = async (b) => { const g = R.ED.draft.gems, gi = +b.dataset.gi; if (g.groups.length < 2) return; const moved = g.groups[gi].slots || []; g.groups.splice(gi, 1); g.groups[0].slots = (g.groups[0].slots || []).concat(moved); setDirty(true); paint(true); };
  /* a stone joins this group (and leaves the other); the next stone tapped on the photo joins it too */
  ACT['atl-gslot'] = (b) => { const g = R.ED.draft.gems, gi = +b.dataset.gi, k = +b.dataset.s, on = (g.groups[gi].slots || []).includes(k);
    if (on && g.groups.length > 1) return; g.groups.forEach((x, j) => { x.slots = (x.slots || []).filter((v) => v !== k); if (j === gi) x.slots.push(k); x.slots.sort((p1, p2) => p1 - p2); });
    Object.keys(MK).forEach((m) => { if (m.startsWith('gm-')) MK[m].grp = gi; }); setDirty(true); paint(true); if (R.ED.pvSchedule) R.ED.pvSchedule(); };
  /* find the stones on the product photo: they replace the marked ones, grouped as coloured and colourless */
  const HUE_STONE = (h, s) => (s < 0.45 && (h > 300 || h < 20) ? ['sapphire', 'pink'] : h >= 190 && h < 245 ? ['sapphire', 'blue'] : h >= 70 && h < 190 ? ['emerald', 'green'] : h >= 245 && h < 320 ? ['amethyst', 'violet'] : ['ruby', 'red']);
  ACT['atl-detect'] = async (b) => {
    const d = R.ED && R.ED.draft, p = prod(b.dataset.id); if (!d || !p) return;
    if ((d.gems.slots || []).length && !(await ask('پیدا کردن خودکار نگین‌ها', 'نگین‌هایی که روی عکس علامت زده‌اید جایشان را به نگین‌های پیدا شده می‌دهند. گزینه‌های هر گروه می‌مانند.', 'پیدا کن'))) return;
    b.disabled = true;
    try {
      const im = await A.loadImg(pimg(p)), cv = A.draw(im, 900, 900), r = A.detectGems(cv), x = cv.getContext('2d').getImageData(0, 0, 900, 900).data;
      if (!r.gems.length) { toast('نگینی پیدا نشد؛ وسط هر نگین را روی عکس بزنید.', true); return; }
      const G = d.gems; G.slots = r.gems.map((g) => g.s);
      const ci = r.gems.map((g, i) => (g.color ? i : -1)).filter((i) => i >= 0), wi = r.gems.map((g, i) => (g.color ? -1 : i)).filter((i) => i >= 0);
      const old = G.groups || [], keep = (src) => old.find((g) => (g.src || 'clear') === src);
      const groups = [];
      if (ci.length) {
        /* the colour of the photographed coloured stones, for the «same as the photo» option */
        const g0 = r.gems[ci[0]]; let h = g0.hue, sv = g0.sat;
        if (h == null) { const px = (Math.round(g0.s[1] * 900) * 900 + Math.round(g0.s[0] * 900)) * 4, rgb = [x[px], x[px + 1], x[px + 2]], mx = Math.max(...rgb), mn = Math.min(...rgb), dd = mx - mn || 1;
          h = mx === rgb[0] ? ((rgb[1] - rgb[2]) / dd) % 6 : mx === rgb[1] ? (rgb[2] - rgb[0]) / dd + 2 : (rgb[0] - rgb[1]) / dd + 4; h *= 60; if (h < 0) h += 360; sv = mx ? dd / mx : 0; }
        const [sk, ck] = HUE_STONE(h, sv), k0 = keep('color');
        groups.push({ n: k0 ? k0.n : wi.length ? 'نگین‌های رنگی' : 'نگین', slots: ci, src: 'color', opts: k0 ? k0.opts : [{ s: sk, c: ck, add: 0, def: 1 }, { s: 'ruby', c: 'red', add: 0 }, { s: 'emerald', c: 'green', add: 0 }, { s: 'brilliant', c: 'white', add: 0 }].filter((o, i, a) => a.findIndex((q) => q.s === o.s && q.c === o.c) === i) });
      }
      if (wi.length) { const k1 = keep('clear'); groups.push({ n: k1 ? k1.n : ci.length ? 'نگین‌های بی‌رنگ' : 'نگین', slots: wi, src: 'clear', opts: k1 ? k1.opts : [{ s: 'brilliant', c: 'white', add: 0, def: 1 }, { s: 'atomi', c: 'white', add: 0 }, { s: 'ruby', c: 'red', add: 0 }, { s: 'sapphire', c: 'blue', add: 0 }, { s: 'emerald', c: 'green', add: 0 }] }); }
      /* the bezel stone: the biggest one found; an oval one makes «بیضی» the photo's cut */
      const big = r.gems.reduce((bi, g, i) => (g.s[2] * (g.s[3] || g.s[2]) > r.gems[bi].s[2] * (r.gems[bi].s[3] || r.gems[bi].s[2]) ? i : bi), 0), q = r.gems[big].s, ar = (q[3] || q[2]) / q[2];
      G.groups = groups; G.cutSlot = big; delete G.bzo; if (r.bz) G.bz = Math.round(r.bz * 1000) / 1000;
      /* the photo's own cut: the shape the stone was traced as (heart, pear, …), else oval for an oval stone */
      const shp = r.gems[big].shape || ((ar >= 1.12 || ar <= 0.89) && (r.gems.length === 1 || r.bz) ? 'oval' : ''), ovalPhoto = !!shp;
      if (shp && G.cuts) { if (!G.cuts.some((c) => c.k === shp)) G.cuts.unshift({ k: shp, add: 0 }); G.cuts.forEach((c) => { c.def = c.k === shp ? 1 : 0; }); }
      Object.keys(MK).forEach((m) => { if (m.startsWith('gm-')) { MK[m].sel = null; MK[m].zoom = Math.max(MK[m].zoom || 1, 2); } });
      setDirty(true); paint(true); setTimeout(() => mkFocus('gm-' + p.id), 60); if (R.ED.pvSchedule) R.ED.pvSchedule();
      toast(`${fa(r.gems.length)} نگین پیدا شد${ci.length && wi.length ? ` (${fa(ci.length)} رنگی، ${fa(wi.length)} بی‌رنگ)` : ''}${r.bz ? '؛ قاب دور نگین هم اندازه گرفته شد' : ''}${ovalPhoto && G.cuts ? `؛ نگین ${A.cutName(shp) || 'بیضی'} است و «${A.cutName(shp) || 'بیضی'}» «همان عکس» شد` : ''}. اندازه‌ها را با بزرگ‌نمایی بررسی کنید${r.bz ? '؛ اگر فلز فقط بالا و پایین نگین است، روی نگین بزنید و «ضخامت قاب از روی عکس» را بزنید' : ''}.`);
    } catch (e) { console.warn(e); toast('پیدا کردن نگین‌ها ممکن نشد؛ وسط هر نگین را روی عکس بزنید.', true); }
    finally { b.disabled = false; }
  };
  ACT['atl-rm'] = async (b) => {
    if (!(await ask('برداشتن از آتلیه', 'گزینه‌های نگین و زنجیر این قطعه پاک می‌شوند؛ خود محصول در فروشگاه می‌ماند.', 'برداشتن', 1))) return;
    const c = C0(), id = +b.dataset.id; delete c.items[id]; c.gone = c.gone || []; if (A.DEF.items[id] && !c.gone.includes(id)) c.gone.push(id); saveAll(c); R.setDirty(false); location.hash = '#atelier';
  };

  /* ============ tab 2: the written pendant ============ */
  VIEWS['atelier-plate'] = () => {
    const c = C0();
    head('آتلیه', null, storeLink('plate', 'طراحی پلاک در فروشگاه'));
    const P = clone(c.plate);
    P._len = {}; P.chains.forEach((x) => { P._len[x.k] = (x.len || []).join('، '); });
    let pvText = '', plT = null, plTok = 0;
    editor({
      data: P,
      re: /^(styles\.|modes\.|oj\.t$)/,
      view: (d) => `${tabs('atelier-plate')}
<div class="grid2 wide-side"><div class="col">
${card('طراحی پلاک', 'مشتری نوشته، فونت، شکل، اندازه، رنگ طلا و زنجیر را انتخاب می‌کند', `<div class="stack">${fSw('طراحی پلاک در فروشگاه روشن است', 'on', d.on)}<div class="cols2">${fSw('فقط نوشته (برش‌خورده)', 'styles.cut', d.styles.cut)}${fSw('روی پلاک (دایره، قلب، …)', 'styles.plate', d.styles.plate)}${fSw('نوشته‌ی حکاکی روی پلاک', 'modes.engrave', d.modes.engrave)}${fSw('نوشته‌ی برجسته روی پلاک', 'modes.raised', d.modes.raised)}</div></div>`)}
${card('فونت‌ها', 'روشن‌ها به مشتری نشان داده می‌شوند؛ نامشان را هم می‌توانید عوض کنید', `<div class="atl-fl">${d.fonts.map((f, i) => { const F = A.fontOf(f.k); if (!F) return ''; return `<div class="atl-fr${f.on ? '' : ' off'}"><label class="sw"><input type="checkbox" data-f="fonts.${i}.on" data-t="b"${f.on ? ' checked' : ''}><i></i></label><span class="atl-fs" style="font-family:'atl-${F.k}';font-weight:${F.w || 400}">${esc(F.sample)}</span><input class="in" data-f="fonts.${i}.n" value="${esc(f.n)}" aria-label="نام فونت ${esc(F.fam)}"><span class="mute small ltr">${esc(F.fam)}</span><span class="chip plain">${F.fa ? 'فارسی' : 'English'}</span></div>`; }).join('')}</div><p class="fh">فونت‌ها آزاد (SIL Open Font License) هستند و از خود سایت بار می‌شوند. هر فونت برای ساخت کمی ضخیم‌تر می‌شود تا خط‌های نازک برش بخورند.</p>`)}
${card('شکل‌های پلاک', '', `<div class="atl-shl">${d.shapes.map((s, i) => { const S = A.shapeOf(s.k); return S ? `<div class="atl-shr${s.on ? '' : ' off'}"><label class="sw"><input type="checkbox" data-f="shapes.${i}.on" data-t="b"${s.on ? ' checked' : ''}><i></i></label><span class="atl-shi">${A.shapeSvg(S.k)}</span><input class="in" data-f="shapes.${i}.n" value="${esc(s.n)}" aria-label="نام شکل"><span class="mute small">${fa(S.w)} × ${fa(S.h)} میلی‌متر در اندازه‌ی متوسط</span></div>` : ''; }).join('')}</div>`)}
${card('قیمت، وزن و ساخت', 'وزن هر طرح از اندازه‌ی واقعی آن حساب می‌شود: مساحت × ضخامت × چگالی طلا', `<div class="cols3">${fSel('عیار', 'karat', d.karat, KARATS.map(([k, t]) => [k, t]))}${fIn('ضخامت ورق', 'thick', d.thick, { t: 'n', unit: 'میلی‌متر', im: 'decimal' })}${fIn('کمترین وزن پلاک', 'minW', d.minW, { t: 'n', unit: 'گرم', im: 'decimal' })}</div>
<div class="cols3" style="margin-top:12px">${fSeg('اجرت ساخت پلاک', 'oj.t', d.oj.t, [['pct', 'درصد'], ['amt', 'مبلغ هر گرم']])}${fIn(d.oj.t === 'amt' ? 'مبلغ اجرت هر گرم' : 'درصد اجرت', 'oj.v', d.oj.v, { t: 'n', unit: d.oj.t === 'amt' ? 'تومان' : '٪', im: 'decimal' })}${fIn('زمان ساخت', 'days', d.days, { t: 'n', unit: 'روز کاری', im: 'numeric' })}</div>
<p class="fh" style="margin-top:8px">اجرت به مشتری نشان داده نمی‌شود؛ فقط قیمت تقریبی و «نحوه محاسبه قیمت».</p>`)}
${card('زنجیر، رنگ و نوشته', '', `<div class="stack">${d.chains.map((x, i) => `<div class="row">${fSw({ cable: 'زنجیر کابلی ظریف', cableB: 'زنجیر کابلی درشت', none: 'بدون زنجیر (فقط پلاک)' }[x.k] || x.k, `chains.${i}.on`, x.on)}${x.k !== 'none' ? `<label class="f" style="flex:1;min-width:200px"><span class="fl">طول‌ها (سانتی‌متر، با ویرگول)</span><input class="in ltr" dir="ltr" data-f="_len.${x.k}" value="${esc(d._len[x.k] || '')}" inputmode="numeric" placeholder="40, 45, 50"></label>` : ''}</div>`).join('')}
<div class="f"><span class="fl">رنگ‌های طلا</span><div class="row">${['zard', 'sefid', 'roz'].map((m) => `<label class="chk"><input type="checkbox" data-atl-metal="${m}"${d.metals.includes(m) ? ' checked' : ''}><span>طلای ${metalN(m)}</span></label>`).join('')}</div></div>
<div class="cols2">${fIn('بیشترین حرف فارسی', 'maxFa', d.maxFa, { t: 'n', im: 'numeric' })}${fIn('بیشترین حرف انگلیسی', 'maxEn', d.maxEn, { t: 'n', im: 'numeric' })}</div></div>`)}
</div><div class="col atl-side">
${card('پیش‌نمایش', 'با تنظیم‌های همین صفحه', `<label class="f"><span class="fl">نوشته‌ی نمونه</span><input class="in" id="atl-ppt" value="${esc(pvText)}" placeholder="مثلاً نیلوفر یا Nilou" dir="auto"></label>
<div class="row" style="margin:10px 0"><select class="in" id="atl-ppf" style="flex:1">${d.fonts.filter((f) => f.on).map((f) => `<option value="${f.k}">${esc(f.n)}</option>`).join('')}</select><select class="in" id="atl-pps" style="flex:1"><option value="cut">فقط نوشته</option>${d.shapes.filter((s) => s.on).map((s) => `<option value="${s.k}">${esc(s.n)}</option>`).join('')}</select></div>
<div class="atl-pvim"><canvas id="atl-ppc" aria-hidden="true"></canvas><span class="atl-spin" id="atl-spin"></span></div><p class="fh" id="atl-ppr" style="margin-top:8px"></p>`)}
</div></div>`,
      live: () => plSchedule(),
      onChange: (f, d) => { const m = /^_len\.(.+)$/.exec(f); if (m) { const ch = d.chains.find((x) => x.k === m[1]); if (ch) ch.len = String(d._len[m[1]] || '').split(/[،,\s]+/).map((x) => +toEn(x)).filter((x) => x >= 30 && x <= 90); } },
      save: (d) => {
        if (!d.styles.cut && !d.styles.plate) return { err: 'دست‌کم یکی از «فقط نوشته» یا «روی پلاک» روشن باشد.' };
        if (!d.fonts.some((f) => f.on)) return { err: 'دست‌کم یک فونت روشن باشد.' };
        if (!d.metals.length) return { err: 'دست‌کم یک رنگ طلا را انتخاب کنید.' };
        const c2 = C0(), o = clone(d); delete o._len; c2.plate = o; saveAll(c2); return { msg: 'ذخیره شد؛ طراحی پلاک در فروشگاه به‌روز شد.' };
      }
    });
    d0fonts(P); setTimeout(plDraw, 40);
    function plSchedule() { clearTimeout(plT); plT = setTimeout(plDraw, 160); const s = $('#atl-spin'); if (s) s.classList.add('on'); }
    async function plDraw() {
      const cv = $('#atl-ppc'); if (!cv || !R.ED) return; const d = R.ED.draft, tok = ++plTok;
      const t = ($('#atl-ppt') || {}).value || '', fk = ($('#atl-ppf') || {}).value || 'nastaliq', sk = ($('#atl-pps') || {}).value || 'cut'; pvText = t;
      await A.loadFont(fk); if (tok !== plTok || !$('#atl-ppc')) return;
      const o = { text: t, font: fk, style: sk === 'cut' ? 'cut' : 'plate', shape: sk, mode: d.modes.engrave ? 'engrave' : 'raised', metal: d.metals[0] || 'zard', chain: (d.chains.find((x) => x.on && x.k !== 'none') || { k: 'none' }).k, len: 45, px: 640, thick: d.thick, sizeK: 'm' };
      const r = A.renderPlate(cv, o); cv.classList.add('on');
      const pr = A.platePrice(r, o, { plate: d }), el = $('#atl-ppr'); if (el) el.innerHTML = `${fa(Math.round(r.wMM))} × ${fa(Math.round(r.hMM))} میلی‌متر، حدود ${fw(Math.round(pr.w * 10) / 10)} گرم؛ قیمت امروز <b>${tmn(pr.total)} تومان</b>.${r.notes.length ? '<br>' + esc(r.notes.join(' ')) : ''}`;
      const s = $('#atl-spin'); if (s) s.classList.remove('on');
    }
    R.ED.plDraw = plSchedule;
  };
  function d0fonts(P) { P.fonts.forEach((f) => A.loadFont(f.k).then(() => { const el = $(`.atl-fs[style*="atl-${f.k}'"]`); if (el) el.classList.add('ok'); })); }
  document.addEventListener('input', (e) => { if (/^atl-pp[tfs]$/.test(e.target.id) && R.ED && R.ED.plDraw) R.ED.plDraw(); });
  document.addEventListener('change', (e) => {
    if (/^atl-pp[fs]$/.test(e.target.id) && R.ED && R.ED.plDraw) R.ED.plDraw();
    const m = e.target.dataset && e.target.dataset.atlMetal; if (m && R.ED) { const a = R.ED.draft.metals; const i = a.indexOf(m); if (e.target.checked && i < 0) a.push(m); if (!e.target.checked && i >= 0) a.splice(i, 1); setDirty(true); if (R.ED.plDraw) R.ED.plDraw(); }
  });

  /* ============ tab: the builder ============ */
  VIEWS['atelier-build'] = () => {
    const c = C0();
    head('آتلیه', null, `${storeLink('build', 'سازنده در فروشگاه')}`);
    const pes = A.pendants(c);
    editor({
      data: { build: clone(c.build) },
      re: /^build\.wrist\.bases\.\d+\.(pid|on)$/,
      view: (d) => {
        const B = d.build, bs = B.wrist.bases || [];
        bs.forEach((b, i) => { MKL['bh-' + i] = { layers: [{ k: `build.wrist.bases.${i}.hang`, type: 'point', n: 'جای آویز', c: '#1F6FEB' }], onChange: () => bhSchedule(i) }; });
        const pend = pes.length ? `<div class="list">${pes.map((pe) => `<a class="li" href="#atl-${pe.pid}">${thumb(pimg(pe.p))}<span class="tx"><b>${esc(pe.p.name)}</b><small>وزن خود آویز ${fw(A.pieceW(pe))} گرم</small></span>${I.left || ''}</a>`).join('')}</div>` : empty('هنوز آویزی آماده نیست.', 'در «قطعه‌ها» یک پلاک را اضافه کنید و دور آویز و جای زنجیر را روی عکسش علامت بزنید.');
        return `${tabs('atelier-build')}
${noteBox('مشتری در «سازنده» آویز، زنجیر، طول و رنگ طلا را خودش کنار هم می‌گذارد، یا آویز را روی دستبند می‌گذارد. همه از عکس‌های واقعی: آویز از عکس خودش جدا می‌شود و روی زنجیرهای «زنجیرها» یا دستبندهای همین صفحه می‌نشیند. قیمت: وزن زنجیر به طول انتخابی (وزن هر سانتی‌متر) + وزن خود آویز، با فرمول فروشگاه.')}
<div class="grid2 wide-side"><div class="col">
${card('سازنده', 'در فروشگاه: صفحه‌ی آتلیه و صفحه‌ی هر آویز', `<div class="stack">${fSw('سازنده در فروشگاه روشن است', 'build.on', B.on !== false)}<div class="cols3">${fIn('اجرت', 'build.oj.v', B.oj.v, { t: 'n', unit: B.oj.t === 'amt' ? 'تومان در گرم' : 'درصد', im: 'decimal' })}${fSel('نوع اجرت', 'build.oj.t', B.oj.t, [['pct', 'درصد نرخ طلا'], ['amt', 'مبلغ هر گرم']])}${fIn('عیار', 'build.karat', B.karat, { t: 'n', im: 'numeric' })}</div>${fIn('زمان ساخت', 'build.days', B.days, { t: 'n', unit: 'روز کاری', im: 'numeric' })}</div>`)}
${card('گردنبند', '', `<div class="stack">${fIn('طول‌ها', 'build.neck.lens', (B.neck.lens || []).map((x) => fa(x)).join('، '), { t: 'list', hint: 'سانتی‌متر، با ویرگول جدا کنید' })}${fIn('طول پیش‌فرض', 'build.neck.def', B.neck.def, { t: 'n', unit: 'سانتی‌متر', im: 'numeric' })}<span class="fl">آویزها</span>${pend}<p class="fh">هر پلاکی که در «قطعه‌ها» دور آویز و جای زنجیرش علامت خورده باشد، اینجا هست. زنجیرها از زبانه‌ی «زنجیرها» می‌آیند.</p></div>`)}
${card('دستبند', 'دستبندهایی که آویز کوچک می‌گیرند', `<div class="stack">${fIn('اندازه‌های مچ', 'build.wrist.sizes', (B.wrist.sizes || []).map((x) => fa(x)).join('، '), { t: 'list', hint: 'سانتی‌متر' })}${fIn('اندازه‌ی پیش‌فرض', 'build.wrist.def', B.wrist.def, { t: 'n', unit: 'سانتی‌متر', im: 'numeric' })}
${bs.map((b, i) => { const p = prod(b.pid); return `<details class="card atl-chc"${d._open === i ? ' open' : ''}><summary><span class="atl-cth">${p ? `<img src="${pimg(p)}" alt="">` : ''}</span><span class="tx"><b>${esc(p ? p.name : 'دستبند')}</b><small>${b.on !== false ? 'روشن' : 'خاموش'}${b.hang ? '' : '، جای آویز علامت نخورده'}</small></span></summary>
<div class="grid2 atl-chg"><div class="stack"><div class="cols2">${fSel('دستبند', `build.wrist.bases.${i}.pid`, b.pid, db_bracelets().map((x) => [x.id, x.name]), { t: 'n' })}${fSw('روشن', `build.wrist.bases.${i}.on`, b.on !== false)}</div>
${p ? marker('bh-' + i, pimg(p), MKL['bh-' + i].layers, '«جای آویز»: نقطه‌ای از دستبند که آویز کوچک به آن آویزان می‌شود (معمولاً پایین‌ترین حلقه).') : ''}
<label class="f"><span class="fl">اندازه‌ی آویز نسبت به عکس دستبند <span class="mute small">${fa(Math.round((+b.cs || 1) * 100))}٪</span></span><input type="range" min="0.5" max="1.5" step="0.02" value="${+b.cs || 1}" data-f="build.wrist.bases.${i}.cs" data-t="n"></label></div>
<div class="stack"><span class="fl">نتیجه</span><div class="atl-pvim chk"><canvas data-bhpv="${i}" aria-hidden="true"></canvas></div><button class="btn bad sm" type="button" data-act="atl-brm" data-i="${i}" style="align-self:flex-start">${I.trash || ''}برداشتن</button></div></div></details>`; }).join('')}
<button class="btn o sm" type="button" data-act="atl-badd" style="align-self:flex-start">${I.plus || ''}افزودن دستبند</button></div>`)}
</div><div class="col atl-side">${card('نمونه', '', `<div class="atl-pvim"><canvas id="atl-bpv" aria-hidden="true"></canvas><span class="atl-spin" id="atl-spin"></span></div><p class="fh" id="atl-bpvt"></p>`)}</div></div>`;
      },
      live: () => { (R.ED.draft.build.wrist.bases || []).forEach((b, i) => bhSchedule(i)); bpvSchedule(); },
      save: (d) => {
        const c2 = C0(), B = d.build, nums = (v) => (Array.isArray(v) ? v : String(v || '').split(/[،,]/)).map((x) => +String(x).trim().replace(/[۰-۹]/g, (m) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(m))).filter((x) => x > 0);
        B.neck.lens = nums(B.neck.lens); B.wrist.sizes = nums(B.wrist.sizes);
        if (!B.neck.lens.length) return { err: 'دست‌کم یک طول گردنبند بنویسید.', f: 'build.neck.lens' };
        if (!B.neck.lens.includes(+B.neck.def)) B.neck.def = B.neck.lens[Math.floor(B.neck.lens.length / 2)];
        if (B.wrist.sizes.length && !B.wrist.sizes.includes(+B.wrist.def)) B.wrist.def = B.wrist.sizes[Math.floor(B.wrist.sizes.length / 2)];
        B.on = B.on !== false ? 1 : 0; B.wrist.bases = (B.wrist.bases || []).map((b) => ({ pid: +b.pid, hang: b.hang, cs: +b.cs || 1, on: b.on !== false ? 1 : 0 }));
        c2.build = B; saveAll(c2); return { msg: 'ذخیره شد و روی فروشگاه اعمال شد.' };
      }
    });
    setTimeout(() => { (R.ED.draft.build.wrist.bases || []).forEach((b, i) => bhSchedule(i)); bpvSchedule(); }, 30);
  };
  const db_bracelets = () => (R.db ? R.db.products : []).filter((p) => /dastband/.test(p.cat));
  const bhT = {}; let bpvT = null;
  function bhSchedule(i) { clearTimeout(bhT[i]); bhT[i] = setTimeout(() => bhDraw(i), 160); }
  async function bhDraw(i) {
    const cv = $(`[data-bhpv="${i}"]`); if (!cv || !R.ED) return; const b = R.ED.draft.build.wrist.bases[i]; if (!b || !b.hang) return;
    const pe = A.pendants()[1] || A.pendants()[0]; const C1 = A.C, keep = C1.build; C1.build = R.ED.draft.build;
    try { const out = await A.renderBuild({ t: 'wrist', base: +b.pid, pend: pe ? pe.pid : 0, metal: 'zard', wrist: 17 }, 600); cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0); cv.classList.add('on'); } catch (e) { console.warn(e); }
    C1.build = keep;
  }
  function bpvSchedule() { clearTimeout(bpvT); bpvT = setTimeout(bpvDraw, 200); }
  async function bpvDraw() {
    const cv = $('#atl-bpv'); if (!cv || !R.ED) return; const pe = A.pendants()[0]; if (!pe) return;
    const C1 = A.C, keep = C1.build; C1.build = R.ED.draft.build; const b = { t: 'neck', pend: pe.pid, chain: 'cable', len: +R.ED.draft.build.neck.def || 45, metal: 'zard' };
    try { const out = await A.renderBuild(b, 600); cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0); cv.classList.add('on'); const pr = A.buildPrice(b), t = $('#atl-bpvt'); if (t) t.innerHTML = `${esc(pe.p.name)} با زنجیر کابلی ${fa(b.len)} سانتی‌متر: امروز <b>${tmn(pr.total)} تومان</b>، ${fw(pr.w)} گرم.`; } catch (e) { console.warn(e); }
    C1.build = keep; const s2 = $('#atl-spin'); if (s2) s2.classList.remove('on');
  }
  ACT['atl-badd'] = () => { const d = R.ED.draft, have = new Set((d.build.wrist.bases || []).map((b) => +b.pid)), nx = db_bracelets().find((p) => !have.has(p.id)); if (!nx) { toast('همه‌ی دستبندها اضافه شده‌اند.'); return; } d.build.wrist.bases.push({ pid: nx.id, hang: null, cs: 1, on: 1 }); d._open = d.build.wrist.bases.length - 1; setDirty(true); paint(true); };
  ACT['atl-brm'] = (b) => { R.ED.draft.build.wrist.bases.splice(+b.dataset.i, 1); setDirty(true); paint(true); };

  /* ============ tab 3: stones ============ */
  let RING = null; /* the demo ring photo, for colour samples */
  VIEWS['atelier-stones'] = () => {
    const c = C0();
    head('آتلیه', null, '');
    editor({
      data: { stones: clone(c.stones) },
      re: /^stones\.\d+\.clear$/,
      view: (d) => `${tabs('atelier-stones')}
${noteBox('نگین‌های «شفاف» (برلیان، اتمی، یاقوت، زمرد، …) روی عکس واقعی رنگ می‌گیرند: رنگ را انتخاب کنید و نمونه را روی انگشتر ببینید. برای هر رنگ می‌توانید «عکس نگین» هم بگذارید (اختیاری): عکس خود نگین تنها، از روبه‌رو، روی زمینه‌ی ساده‌ی سفید یا خاکستری. سایت نگین را در عکس پیدا می‌کند و در قطعه‌هایی که جای نگین‌هایشان مشخص شده (آتلیه ← قطعه‌ها ← جای نگین‌ها) همان نگین واقعی را جای نگین قبلی می‌گذارد. برای نگین‌های کدر مثل فیروزه همین عکس لازم است؛ بدون آن در هر قطعه عکس واقعی بگذارید.')}
<div class="stack" style="margin-top:16px">${d.stones.map((s, i) => card('', '', `<div class="atl-stc"><div class="cols3">${fIn('نام نگین', `stones.${i}.n`, s.n)}${fSw('شفاف (رنگ روی عکس)', `stones.${i}.clear`, !!s.clear)}<div class="row" style="justify-content:flex-end"><button class="btn g sm" type="button" data-act="atl-srm" data-i="${i}"${d.stones.length > 1 ? '' : ' disabled'}>${I.trash || ''}حذف نگین</button></div></div>
<div class="atl-cols">${s.colors.map((col, j) => `<div class="atl-col${col.on ? '' : ' off'}">${s.clear ? `<canvas class="atl-smp" data-smp="${i}:${j}" width="240" height="120" aria-hidden="true"></canvas>` : `<span class="atl-nos">${gem(col.c)}<small>${col.img ? 'نگین کدر؛ از عکس نگین' : 'نگین کدر؛ عکس نگین را بگذارید یا در هر قطعه عکس واقعی'}</small></span>`}<div class="row"><input type="color" value="${col.c || '#ffffff'}" data-f="stones.${i}.colors.${j}.c" aria-label="رنگ"${col.c ? '' : ' disabled title="بی‌رنگ: همان عکس"'}><input class="in" data-f="stones.${i}.colors.${j}.n" value="${esc(col.n)}" aria-label="نام رنگ"></div><div class="row"><label class="sw"><input type="checkbox" data-f="stones.${i}.colors.${j}.on" data-t="b"${col.on ? ' checked' : ''}><i></i><span><small>${col.on ? 'روشن' : 'خاموش'}</small></span></label><span class="grow"></span><button class="ib" type="button" data-act="atl-crm" data-i="${i}" data-j="${j}" aria-label="حذف رنگ"${s.colors.length > 1 ? '' : ' disabled'}>${I.trash || '×'}</button></div>
<div class="atl-gph">${col.img ? `<div class="atl-gtop"><canvas class="atl-gtx" data-gtx="${i}:${j}" width="96" height="96" role="img" aria-label="نگینی که از عکس پیدا شد"></canvas><small class="atl-gst" data-gst="${i}:${j}">در حال پیدا کردن نگین…</small></div><div class="atl-gbt"><label class="upl sm">${I.upload || ''}<span>عوض کردن</span><input type="file" accept="image/*" data-up="stones.${i}.colors.${j}.img" data-one="1"></label><button class="btn g sm" type="button" data-act="img-clear" data-path="stones.${i}.colors.${j}.img">حذف</button></div>` : `<label class="upl sm">${I.upload || ''}<span>عکس نگین (اختیاری)</span><input type="file" accept="image/*" data-up="stones.${i}.colors.${j}.img" data-one="1"></label>`}</div></div>`).join('')}<button class="atl-cadd" type="button" data-act="atl-cadd" data-i="${i}">${I.plus || '+'}<span>رنگ تازه</span></button></div></div>`, {})).join('')}
<button class="btn o sm" type="button" data-act="atl-sadd" style="align-self:flex-start">${I.plus || ''}نگین تازه</button></div>`,
      live: () => smpSchedule(),
      save: (d) => { const c2 = C0(); d.stones.forEach((s) => { if (!s.k) s.k = 'st' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4); s.colors.forEach((col) => { if (!col.k) col.k = 'c' + Math.random().toString(36).slice(2, 7); }); }); c2.stones = d.stones; saveAll(c2); return { msg: 'نگین‌ها ذخیره شدند.' }; }
    });
    smpSchedule();
  };
  let smpT = null;
  function smpSchedule() { clearTimeout(smpT); smpT = setTimeout(smpDraw, 150); }
  async function smpDraw() {
    if (!R.ED || !R.ED.draft.stones) return;
    if (!RING) { const it = (A.C.items || {})[3] || A.DEF.items[3]; const im = await A.loadImg(IMG('pr/3')); RING = { im, region: it.stone.region }; }
    $$('canvas[data-gtx]').forEach(async (cv) => {
      const [i, j] = cv.dataset.gtx.split(':').map(Number), col = ((R.ED.draft.stones[i] || {}).colors || [])[j], st = $(`[data-gst="${i}:${j}"]`); if (!col || !col.img) return;
      const tx = await A.gemTex(IMG(col.img)), x = cv.getContext('2d'); x.clearRect(0, 0, 96, 96);
      if (!tx) { if (st) st.textContent = 'نگینی در عکس پیدا نشد؛ عکس نگین تنها را روی زمینه‌ی ساده بگیرید.'; cv.classList.add('bad'); return; }
      const c = document.createElement('canvas'); c.width = tx.w; c.height = tx.h; const cx = c.getContext('2d'), im = cx.createImageData(tx.w, tx.h);
      for (let k = 0; k < tx.w * tx.h; k++) { im.data[k * 4] = tx.d[k * 4]; im.data[k * 4 + 1] = tx.d[k * 4 + 1]; im.data[k * 4 + 2] = tx.d[k * 4 + 2]; im.data[k * 4 + 3] = tx.m[k] ? 255 : 0; }
      cx.putImageData(im, 0, 0); const r = Math.max(tx.rx, tx.ry) * 1.08; x.drawImage(c, tx.cx - r, tx.cy - r, 2 * r, 2 * r, 4, 4, 88, 88);
      cv.classList.remove('bad'); if (st) st.textContent = tx.area > 0.9 ? 'زمینه پیدا نشد؛ اگر نگین درست بریده نشده، عکس را روی زمینه‌ی ساده بگیرید.' : 'نگین پیدا شد ✓';
    });
    $$('canvas[data-smp]').forEach((cv) => {
      const [i, j] = cv.dataset.smp.split(':').map(Number), col = ((R.ED.draft.stones[i] || {}).colors || [])[j]; if (!col) return;
      const W = 480, base = A.draw(RING.im, W, W); if (col.c) A.recolorStones(base, RING.region, col.c, col.depth);
      const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(base, 0.37 * W, 0.4 * W, 0.28 * W, 0.14 * W, 0, 0, cv.width, cv.height);
    });
  }
  ACT['atl-sadd'] = () => { R.ED.draft.stones.push({ k: '', n: 'نگین تازه', clear: 1, colors: [{ k: '', n: 'رنگ', c: '#C0284A', on: 1 }] }); setDirty(true); paint(true); };
  ACT['atl-srm'] = (b) => { R.ED.draft.stones.splice(+b.dataset.i, 1); setDirty(true); paint(true); };
  ACT['atl-cadd'] = (b) => { R.ED.draft.stones[+b.dataset.i].colors.push({ k: '', n: 'رنگ تازه', c: '#3B6FD8', on: 1 }); setDirty(true); paint(true); };
  ACT['atl-crm'] = (b) => { R.ED.draft.stones[+b.dataset.i].colors.splice(+b.dataset.j, 1); setDirty(true); paint(true); };

  /* ============ tab 4: chains ============ */
  VIEWS['atelier-chains'] = () => {
    const c = C0();
    head('آتلیه', null, '');
    editor({
      data: { chains: clone(c.chains), _open: 0 },
      re: /^chains\.\d+\.(kind|src)$/,
      view: (d) => `${tabs('atelier-chains')}
${noteBox('هر زنجیر از یک عکس واقعی برداشته می‌شود: عکسی از خود زنجیر (یا یک گردنبند) روی زمینه‌ی سفید بگذارید، دور زنجیر خط بکشید و جایی را که آویز آویزان می‌شود بزنید. مروارید از عکس یک دانه مروارید ساخته می‌شود و روی همان مسیر زنجیر می‌نشیند.')}
<div class="stack" style="margin-top:16px">${d.chains.map((ch, i) => {
        MKL['cl-' + i] = ch.kind === 'pearl' ? { layers: [{ k: `chains.${i}._pc`, type: 'point', n: 'مرکز مروارید', c: '#1F6FEB' }], onChange: () => { const dd = R.ED.draft.chains[i]; dd.pearl = [dd._pc[0], dd._pc[1], dd.pearl[2]]; chSchedule(i); } } : { layers: [{ k: `chains.${i}.poly`, type: 'poly', n: 'دور زنجیر', c: '#E0007A' }, { k: `chains.${i}.anchor`, type: 'point', n: 'جای آویز', c: '#1F6FEB' }], onChange: () => chSchedule(i) };
        if (ch.kind === 'pearl') ch._pc = [ch.pearl[0], ch.pearl[1]];
        return `<details class="card atl-chc"${d._open === i ? ' open' : ''}><summary><span class="atl-cth">${ch.src ? `<img src="${IMG(ch.src)}" alt="">` : ''}</span><span class="tx"><b>${esc(ch.n)}</b><small>${ch.kind === 'pearl' ? 'مروارید از عکس' : 'زنجیر از عکس'}${ch.gpc ? '، ' + fw(ch.gpc) + ' گرم در هر سانتی‌متر' : ''}</small></span>${ch.on ? '<span class="chip st-ok">روشن</span>' : '<span class="chip">خاموش</span>'}</summary>
<div class="grid2 atl-chg"><div class="stack">${fIn('نام', `chains.${i}.n`, ch.n)}<div class="cols2">${fSw('روشن', `chains.${i}.on`, !!ch.on)}${ch.kind === 'pearl' ? fIn('قطر مروارید', `chains.${i}.d`, ch.d, { t: 'n', unit: 'میلی‌متر', im: 'decimal' }) : fIn('وزن هر سانتی‌متر', `chains.${i}.gpc`, ch.gpc, { t: 'n', unit: 'گرم', im: 'decimal' })}</div>
${fIn(ch.kind === 'pearl' ? 'قیمت مروارید هر سانتی‌متر' : 'مبلغ جدا هر سانتی‌متر', `chains.${i}.ppc`, ch.ppc || 0, { t: 'n', unit: 'تومان', im: 'numeric', hint: 'در سازنده‌ی گردنبند با طول انتخابی حساب می‌شود' + (ch.kind === 'pearl' ? '؛ ' + 'گیره و نخ طلا با وزن هر سانتی‌متر' : '') })}${ch.kind === 'pearl' ? fIn('وزن طلای گیره و قفل، هر سانتی‌متر', `chains.${i}.gpc`, ch.gpc, { t: 'n', unit: 'گرم', im: 'decimal' }) : ''}
${oneImg('عکس', `chains.${i}.src`, ch.src, ch.kind === 'pearl' ? 'عکس نزدیک از یک مروارید روی زمینه‌ی سفید.' : 'عکس زنجیر یا گردنبند، از روبه‌رو، روی زمینه‌ی سفید.')}
${ch.src ? marker('cl-' + i, IMG(ch.src), MKL['cl-' + i].layers, ch.kind === 'pearl' ? 'وسط مروارید بزنید و اندازه‌ی دایره را با نوار زیر تنظیم کنید.' : '«دور زنجیر»: دور خود زنجیر خط بکشید (بدون آویز یا قفل). «جای آویز»: پایین‌ترین نقطه‌ی زنجیر، جایی که آویز آویزان می‌شود.') : ''}
${ch.kind === 'pearl' ? `<label class="f"><span class="fl">اندازه‌ی دایره‌ی مروارید</span><input type="range" min="0.008" max="0.1" step="0.0005" value="${ch.pearl[2]}" data-atl-pr="${i}"></label>` : `${fSel('رنگ طلای عکس', `chains.${i}.metal`, ch.metal || 'zard', [['zard', 'زرد'], ['roz', 'رز'], ['sefid', 'سفید']])}`}</div>
<div class="stack"><span class="fl">نتیجه</span><div class="atl-pvim chk"><canvas data-chpv="${i}" aria-hidden="true"></canvas></div><p class="fh">${ch.kind === 'pearl' ? 'مرواریدها روی مسیر «' + esc((d.chains.find((x) => x.k === ch.path) || {}).n || '') + '» چیده می‌شوند.' : 'زمینه‌ی سفید خودکار برداشته می‌شود.'}</p><button class="btn bad sm" type="button" data-act="atl-chrm" data-i="${i}" style="align-self:flex-start">${I.trash || ''}حذف زنجیر</button></div></div></details>`; }).join('')}
<div class="row"><button class="btn o sm" type="button" data-act="atl-chadd" data-k="photo">${I.plus || ''}زنجیر تازه از عکس</button><button class="btn o sm" type="button" data-act="atl-chadd" data-k="pearl">${I.plus || ''}مروارید تازه</button></div></div>`,
      save: (d) => { const c2 = C0(); c2.chains = d.chains.map((ch) => { const o = clone(ch); delete o._pc; if (!o.k) o.k = 'ch' + Date.now().toString(36); return o; }); saveAll(c2); return { msg: 'زنجیرها ذخیره شدند.' }; }
    });
    setTimeout(() => R.ED && R.ED.draft.chains.forEach((x, i) => chSchedule(i)), 40);
  };
  document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('atl-chc') && e.target.open && R.ED && R.ED.draft.chains) { const i = $$('.atl-chc').indexOf(e.target); R.ED.draft._open = i; chSchedule(i); } }, true);
  document.addEventListener('input', (e) => { const i = e.target.dataset && e.target.dataset.atlPr; if (i != null && R.ED && R.ED.draft.chains) { R.ED.draft.chains[+i].pearl[2] = +e.target.value; setDirty(true); chSchedule(+i); } });
  const chT = {};
  function chSchedule(i) { clearTimeout(chT[i]); chT[i] = setTimeout(() => chDraw(i), 140); }
  async function chDraw(i) {
    const cv = $(`canvas[data-chpv="${i}"]`); if (!cv || !R.ED) return; const ch = R.ED.draft.chains[i]; if (!ch || !ch.src) return;
    try {
      let out;
      if (ch.kind === 'pearl') { const saved = A.C; const tmp = clone(saved); tmp.chains = R.ED.draft.chains; A.C = tmp; try { out = (await A.pearlStrand(600, 600, ch, 1)).cv; } finally { A.C = saved; } }
      else { if (!(ch.poly || []).length) return; out = A.cutout(A.draw(await A.loadImg(IMG(ch.src)), 600, 600), ch.poly); const x = out.getContext('2d'); if (ch.anchor) { x.fillStyle = '#1F6FEB'; x.beginPath(); x.arc(ch.anchor[0] * 600, ch.anchor[1] * 600, 6, 0, 7); x.fill(); } }
      cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0); cv.classList.add('on');
    } catch (e) { console.warn(e); }
  }
  ACT['atl-chadd'] = (b) => { const d = R.ED.draft; d.chains.push(b.dataset.k === 'pearl' ? { k: '', n: 'رشته‌ی مروارید تازه', kind: 'pearl', src: '', on: 0, gpc: 0, metal: '', pearl: [0.5, 0.5, 0.03], path: 'cable', d: 5 } : { k: '', n: 'زنجیر تازه', kind: 'photo', src: '', on: 0, gpc: 0.05, metal: 'zard', poly: [], anchor: null }); d._open = d.chains.length - 1; setDirty(true); paint(true); };
  ACT['atl-chrm'] = async (b) => { if (!(await ask('حذف زنجیر', 'این زنجیر از گزینه‌های همه‌ی قطعه‌ها برداشته می‌شود.', 'حذف', 1))) return; R.ED.draft.chains.splice(+b.dataset.i, 1); setDirty(true); paint(true); };

  /* ============ the request page: the design the customer made ============ */
  const reqView = VIEWS['req-'];
  if (reqView) VIEWS['req-'] = (id) => {
    reqView(id);
    const r = (R.REC ? R.REC.reqs() : []).find((x) => x.id === id); if (!r || (r.kind !== 'atelier' && r.kind !== 'plate')) return;
    const a = r.atl || {}, pl = a.plate;
    const rows = r.kind === 'plate' && pl ? [['نوشته', `«${pl.text}»${pl.text2 && pl.style === 'plate' ? ' / «' + pl.text2 + '»' : ''}`], ['فونت', a.font || pl.font], ['شکل', pl.style === 'plate' ? `روی پلاک (${(A.shapeOf(pl.shape) || {}).n || pl.shape})، ${pl.mode === 'raised' ? 'برجسته' : 'حکاکی'}${pl.rim ? '، با حاشیه' : ''}` : 'فقط نوشته (برش‌خورده)'], ['اندازه', `${fa(Math.round(a.wMM * 2) / 2)} × ${fa(Math.round(a.hMM * 2) / 2)} میلی‌متر، ضخامت ${fa(a.thick || 0.8)}`], ['وزن تقریبی', `پلاک ${fw(a.piece)} گرم${a.chainW ? '، زنجیر ' + fw(a.chainW) + ' گرم' : ''}`], ['قیمت تقریبی هنگام سفارش', tmn(a.price || 0) + ' تومان']]
      : a.build ? (a.lines || []).map((l, i) => [i === 0 ? (a.build.t === 'wrist' ? 'دستبند' : 'آویز') : '‌', l]).concat([['قیمت تقریبی هنگام سفارش', tmn(a.price || 0) + ' تومان']])
      : (a.gems && a.gems.length ? a.gems.map((g) => [a.gems.length > 1 ? g.n : 'نگین', g.name]).concat(a.cut ? [['تراش نگین', a.cut.n]] : []) : [['نگین', r.stone || '—']]).concat([['زنجیر', r.chain || '—'], ['رنگ طلا', r.metal], ['قیمت تقریبی هنگام سفارش', tmn(a.price || 0) + ' تومان']]);
    const html = `<div id="atl-reqc" style="margin-bottom:16px">${card(r.kind === 'plate' ? 'پلاک طراحی‌شده در آتلیه' : a.build ? (a.build.t === 'wrist' ? 'دستبند ساخته‌شده در سازنده' : 'گردنبند ساخته‌شده در سازنده') : 'ساخته‌شده در آتلیه با انتخاب مشتری', 'پیش‌نمایشی که مشتری هنگام سفارش دید', `<div class="atl-rq">${(r.photos || [])[0] ? `<img src="${r.photos[0]}" alt="پیش‌نمایش طرح" data-act="zoom" data-src="${r.photos[0]}">` : ''}<dl class="specs">${rows.filter(([, v]) => v && v !== '—').map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>${r.kind === 'plate' ? noteBox('اندازه و وزن از خود طرح به میلی‌متر حساب شده‌اند. برای ساخت، همین نوشته و فونت را در نرم‌افزار طراحی پیاده کنید و طرح نهایی را برای تأیید مشتری بفرستید.') : ''}`)}</div>`;
    stick(() => { const pg = $('#page'); if (pg && !$('#atl-reqc')) pg.insertAdjacentHTML('afterbegin', html); });
  };
  /* the panel's editors redraw their page; keep an added block after every redraw */
  function stick(fn) { const ED = R.ED; if (ED) { const l0 = ED.live; ED.live = (d) => { if (l0) l0(d); fn(); }; } fn(); }

  /* ============ product editor: a way into the atelier ============ */
  const pView = VIEWS['p-'];
  if (pView) VIEWS['p-'] = (id) => {
    pView(id);
    const p = prod(id); if (!p) return; const it = (A.C.items || {})[p.id];
    const html = `<div id="atl-pc">${card('آتلیه', '', it ? `<p class="small mute" style="margin-bottom:10px">${it.on ? 'روشن' : 'خاموش'}؛ ${[(it.stone || it.gems) && 'انتخاب نگین', it.gems && it.gems.cuts && it.gems.cuts.length > 1 && 'تراش نگین', it.chain && 'انتخاب زنجیر', it.metal && it.metal.recolor && 'رنگ طلا روی عکس'].filter(Boolean).join('، ') || 'بدون گزینه'}.</p><a class="btn o sm" href="#atl-${p.id}">${IC.atl}تنظیم در آتلیه</a>` : `<p class="small mute" style="margin-bottom:10px">مشتری نگین، رنگ طلا یا زنجیر این قطعه را خودش انتخاب کند و روی عکس واقعی ببیند.</p><button class="btn o sm" type="button" data-act="atl-add1" data-id="${p.id}">${IC.atl}افزودن به آتلیه</button>`)}</div>`;
    stick(() => { if ($('#atl-pc')) return; const cols = $$('#page .grid2 > .col'), side = cols[1] || cols[0]; if (side) side.insertAdjacentHTML('beforeend', html); });
  };
  ACT['atl-add1'] = (b) => { const c = C0(), p = prod(b.dataset.id); c.items = c.items || {}; c.items[p.id] = { on: 0, metal: { recolor: (p.metals || []).length > 1 ? 1 : 0 } }; c.gone = (c.gone || []).filter((x) => x !== p.id); saveAll(c); R.setDirty(false); location.hash = '#atl-' + p.id; };

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
.atl-tabs a{height:40px;padding:0 12px;font-size:13.5px;color:var(--mute);border-bottom:2px solid transparent;margin-bottom:-1px;white-space:nowrap;display:flex;align-items:center}
.atl-tabs a.on{color:var(--ink);font-weight:600;border-bottom-color:var(--ink)}
.grid2.wide-side{grid-template-columns:minmax(0,1fr) 380px}
.atl-side{position:sticky;top:76px}
.agem{display:inline-block;width:22px;height:22px;border-radius:50%;flex:none;background:radial-gradient(circle at 34% 30%,#fff 0 14%,color-mix(in srgb,var(--g) 55%,#fff) 32%,var(--g) 58%,color-mix(in srgb,var(--g) 55%,#000) 100%);box-shadow:inset 0 0 0 .5px rgba(0,0,0,.2)}
.amk{display:flex;flex-direction:column;gap:10px}
.amk-tb{gap:6px}
.amk-tb .chk-s{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ink-2);margin-inline-start:auto;cursor:pointer}
.amk-tb .chk-s svg{width:16px;height:16px}
.amk-im{position:relative;aspect-ratio:1/1;max-width:560px;width:100%;border:1px solid var(--line);border-radius:var(--r-s);overflow:hidden;background:#fff;touch-action:none;user-select:none}
.amk-im img,.amk-im canvas,.amk-im svg{position:absolute;inset:0;width:100%;height:100%}
.amk-im img{object-fit:cover;pointer-events:none}
.amk-im canvas{pointer-events:none;mix-blend-mode:multiply}
.amk-im svg{cursor:crosshair}
.amk-pl polygon{fill:color-mix(in srgb,var(--c) 14%,transparent);stroke:var(--c);stroke-width:2.5;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.amk-pl.drawing polygon{stroke-dasharray:6 4;fill:color-mix(in srgb,var(--c) 8%,transparent)}
.amk-pl .h{fill:#fff;stroke:var(--c);stroke-width:2;vector-effect:non-scaling-stroke;cursor:grab}
.amk-pt circle{fill:color-mix(in srgb,var(--c) 22%,transparent);stroke:var(--c);stroke-width:2.5;vector-effect:non-scaling-stroke}
.amk-pt circle.in{fill:var(--c)}
.amk-pt text{font:600 26px var(--f);fill:var(--c);paint-order:stroke;stroke:#fff;stroke-width:5px}
.amk-sl .st{fill:color-mix(in srgb,var(--c) 10%,transparent);stroke:var(--c);stroke-width:2;vector-effect:non-scaling-stroke;cursor:move}
.amk-sl.sel .st{stroke-width:2.8;fill:color-mix(in srgb,var(--c) 16%,transparent)}
.amk-sl .bz{fill:none;stroke:#1F6FEB;stroke-dasharray:5 4;stroke-width:1.8;vector-effect:non-scaling-stroke;pointer-events:none}
.amk-sl .h.hp{stroke:var(--c)}.amk-sl .h.hb{stroke:#1F6FEB;fill:#EAF2FF}
.amk-sl text{font:700 24px var(--f);fill:var(--c);paint-order:stroke;stroke:#fff;stroke-width:5px;pointer-events:none}
.amk-sl .h{fill:#fff;stroke:var(--c);stroke-width:2;vector-effect:non-scaling-stroke;cursor:grab}
.atl-grp{display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid var(--line);border-radius:var(--r-s);background:color-mix(in srgb,var(--card) 60%,#f6f6f4)}
.atl-gh{display:grid;grid-template-columns:30px minmax(0,1fr) minmax(0,1fr) auto;gap:12px;align-items:start}
.atl-gn{display:grid;place-items:center;width:28px;height:28px;margin-top:26px;border-radius:50%;background:var(--ink);color:#fff;font-size:12.5px;font-weight:600}
.atl-gh .ib{margin-top:26px}
.atl-slc{display:flex;flex-wrap:wrap;gap:6px}
.atl-sch{min-width:34px;height:32px;padding:0 8px;border:1px solid var(--line);border-radius:999px;background:#fff;font:inherit;font-size:12.5px;color:var(--ink-2);cursor:pointer}
.atl-sch.on{background:#E0007A;border-color:#E0007A;color:#fff}
.atl-det{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.atl-det .btn svg{width:17px;height:17px}
.atl-det .fh{flex:1;min-width:220px;margin:0}
.atl-cutbox{display:flex;flex-direction:column;gap:12px;padding-top:6px;border-top:1px dashed var(--line)}
.atl-guide{border:1px solid var(--line);border-radius:12px;background:#FAFBFC;padding:0 14px}
.atl-guide>summary{cursor:pointer;display:flex;align-items:center;gap:8px;padding:12px 0;font-weight:600;list-style:none}
.atl-guide>summary::-webkit-details-marker{display:none}
.atl-guide>summary svg{width:18px;height:18px}
.atl-guide>summary::after{content:"";margin-inline-start:auto;width:8px;height:8px;border-inline-start:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(-45deg);transition:transform .2s}
.atl-guide[open]>summary::after{transform:rotate(135deg)}
.atl-gsteps{margin:0 0 14px;padding-inline-start:22px;list-style:persian;display:flex;flex-direction:column;gap:6px;font-size:13.5px;line-height:1.9}
.atl-gfs{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;padding-bottom:14px}
.atl-gf{margin:0;display:flex;flex-direction:column;gap:6px}
.atl-gf canvas{width:100%;height:auto;aspect-ratio:4/3;border-radius:10px;border:1px solid var(--line);background:#fff}
.atl-gf figcaption{font-size:12.5px;line-height:1.8;color:var(--mute)}
.atl-gf .gok,.atl-gf .gno{display:inline-flex;align-items:center;gap:3px;font-weight:700;margin-inline-end:6px}
.atl-gf .gok{color:#1E7A46}.atl-gf .gno{color:#B3261E}
.atl-gf .gok svg,.atl-gf .gno svg{width:14px;height:14px}
.atl-bzw{display:flex;gap:16px;align-items:center}
.atl-bzw canvas{width:150px;height:150px;flex:none;border-radius:12px;border:1px solid var(--line);background:#F4F5F7}
.atl-bzs{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.atl-k1{color:#E0007A;font-weight:600}.atl-k2{color:#1F6FEB;font-weight:600}
.atl-warn{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
@media (max-width:640px){.atl-bzw{flex-direction:column;align-items:stretch}.atl-bzw canvas{width:200px;height:200px;align-self:center}}
.atl-cic{color:var(--ink)}
.atl-cr{grid-template-columns:34px repeat(2,minmax(0,1fr))}
.atl-ol{display:flex;flex-direction:column;gap:10px}
.atl-or{display:grid;grid-template-columns:34px repeat(3,minmax(0,1fr));gap:10px 12px;align-items:start;padding:14px;border:1px solid var(--line);border-radius:var(--r-s);background:var(--card)}
.atl-or.def{border-color:var(--ink)}
.atl-or .sw-g{display:grid;place-items:center;height:42px;margin-top:26px}
.atl-or:has(.atl-cth) .sw-g{margin-top:22px}
.atl-or .atl-oe{grid-column:2/-1;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.atl-or .atl-oe .ib{margin-inline-start:auto}
.atl-or .atl-own{grid-column:2/-1}
.atl-own summary{cursor:pointer;font-size:12.5px;color:var(--ink-2);padding:2px 0}
.atl-own .f{margin-top:8px}
.atl-phr{display:flex;flex-direction:column;gap:10px;padding:14px;border:1px solid var(--line);border-radius:var(--r-s);background:var(--card)}
.atl-phs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px 12px}
.atl-phb{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap}
.atl-phb .f{flex:1 1 220px;margin:0}
.atl-phb .ib{margin-inline-start:auto}
.atl-cth{display:block;width:44px;height:44px;border-radius:8px;overflow:hidden;background:#fff;border:1px solid var(--line);flex:none}
.atl-cth img{width:100%;height:100%;object-fit:cover;transform:scale(1.8)}
.atl-pvim{position:relative;aspect-ratio:1/1;border:1px solid var(--line);border-radius:var(--r-s);overflow:hidden;background:#fff}
.atl-pvim.chk{background:repeating-conic-gradient(#F1F1F3 0 25%,#fff 0 50%) 0 0/20px 20px}
.atl-pvim img,.atl-pvim canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.atl-pvim canvas{opacity:0;transition:opacity .3s}
.atl-pvim canvas.on{opacity:1}
.atl-spin{position:absolute;top:10px;left:10px;width:18px;height:18px;border-radius:50%;border:1.5px solid rgba(0,0,0,.12);border-top-color:var(--ink);opacity:0}
.atl-spin.on{opacity:1;animation:atl-sp .8s linear infinite}
@keyframes atl-sp{to{transform:rotate(360deg)}}
.atl-fl,.atl-shl{display:flex;flex-direction:column}
.atl-fr,.atl-shr{display:grid;grid-template-columns:auto 140px minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}
.atl-shr{grid-template-columns:auto minmax(0,220px) minmax(0,1fr)}
.atl-fr:last-child,.atl-shr:last-child{border-bottom:0}
.atl-fr.off .atl-fs,.atl-shr.off input{opacity:.45}
.atl-fs{font-size:26px;line-height:1.6;text-align:center;white-space:nowrap;overflow:hidden}
.atl-fr .in{min-height:36px;padding:6px 10px}
.atl-cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-top:14px}
.atl-col{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--line);border-radius:var(--r-s)}
.atl-col.off{opacity:.55}
.atl-col canvas{width:100%;aspect-ratio:2/1;border-radius:6px;background:#fff}
.atl-col input[type=color]{width:42px;height:36px;padding:2px;border:1px solid var(--line);border-radius:8px;background:#fff;flex:none}
.atl-col .in{flex:1;min-width:0;min-height:36px;padding:6px 10px}
.atl-col .grow{flex:1}
.atl-cadd{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:150px;border:1.5px dashed var(--line);border-radius:var(--r-s);color:var(--mute);font-size:13px}
.atl-cadd:hover{border-color:var(--ink);color:var(--ink)}
.atl-cadd svg{width:20px;height:20px}
.atl-chc{padding:0}
.atl-chc>summary{display:flex;align-items:center;gap:12px;padding:14px 18px;cursor:pointer;list-style:none}
.atl-chc>summary::-webkit-details-marker{display:none}
.atl-chc>summary .tx{flex:1;display:flex;flex-direction:column}
.atl-chc>summary .tx small{color:var(--mute);font-size:12.5px}
.atl-chg{grid-template-columns:minmax(0,1fr) 320px;padding:0 18px 18px}
.atl-th{width:56px;height:56px;border-radius:8px;object-fit:cover;background:var(--soft);border:1px solid var(--line);flex:none}
.atl-pinfo{flex-wrap:nowrap;align-items:center}
.amk-sc{max-width:560px;width:100%;max-height:min(560px,70vh);overflow:auto;border:1px solid var(--line);border-radius:var(--r-s);overscroll-behavior:contain}
.amk-sc .amk-im{max-width:none;border:0;border-radius:0}
.amk-z{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden;margin-inline-start:auto}
.amk-z button{height:30px;min-width:34px;font-size:12.5px;color:var(--ink-2)}
.amk-z button.on{background:var(--ink);color:#fff}
.amk-tb .chk-s{margin-inline-start:0}
.atl-shi{display:grid;place-items:center;width:34px;height:34px;color:var(--ink-2)}
.atl-shr{grid-template-columns:auto 34px minmax(0,220px) minmax(0,1fr)!important}
.atl-nos{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;aspect-ratio:2/1;border-radius:6px;background:var(--soft);text-align:center;padding:8px}
.atl-nos small{font-size:11.5px;color:var(--mute);line-height:1.6}
.atl-gph{display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)}
.atl-gph .upl.sm{flex-direction:row;padding:6px 10px;min-height:0;aspect-ratio:auto;font-size:12.5px;gap:6px;width:auto}
.atl-gtop{display:flex;align-items:center;gap:10px;min-width:0}
.atl-gbt{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.atl-col .atl-gtx{width:48px!important;height:48px!important;aspect-ratio:1/1;flex:none;border-radius:50%;border:1px solid var(--line);background:repeating-conic-gradient(#f2f2f2 0 25%,#fff 0 50%) 0 0/10px 10px}
.atl-gtx.bad{border-color:var(--err,#B3261E)}
.atl-gst{flex:1;min-width:0;font-size:11.5px;color:var(--mute);line-height:1.6}
.atl-rq{display:grid;grid-template-columns:200px minmax(0,1fr);gap:16px;align-items:start}
.atl-rq img{width:100%;aspect-ratio:1/1;object-fit:cover;border:1px solid var(--line);border-radius:var(--r-s);background:#fff;cursor:zoom-in}
.atl-rq .specs{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:13px}
.atl-rq .specs dt{color:var(--mute)}
@media (max-width:899px){
  .grid2.wide-side,.atl-chg{grid-template-columns:1fr}
  .atl-side{position:static}
  .atl-or{grid-template-columns:28px minmax(0,1fr)}
  .atl-gh{grid-template-columns:28px minmax(0,1fr)}
  .atl-gh>.f,.atl-gh .ib{grid-column:2}
  .atl-or>.f{grid-column:2}
  .atl-or .sw-g{margin-top:24px}
  .atl-fr{grid-template-columns:auto 100px minmax(0,1fr)}
  .atl-fr .ltr,.atl-fr .chip{display:none}
  .atl-rq{grid-template-columns:1fr}
}`;
  document.head.appendChild(css);
})();
