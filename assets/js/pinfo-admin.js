/* Rasta panel: «نظرها» (#reviews). Reviews customers wrote under a product, after confirming their phone with a code.
   Nothing is shown in the store until the gallery publishes it here; the gallery can answer under a review, reject or delete it.
   «خریدار این قطعه» is set when the phone that wrote the review has an order with this piece. Data: «rasta2-reviews». */
(() => {
  'use strict';
  const R = window.RADMIN; if (!R) return;
  const { NAV, VIEWS, ACT, card, chip, empty, toast, ask, show, head, esc, fa, when, phoneFa, LST } = R;
  const sv = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { rv: sv('<path d="M4 5.5h16v11H9.5L5 20v-3.5H4z"/><path d="m12 8 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5L11 10z"/>') };
  const STAR = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 2.8l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 17l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z" fill="currentColor"/></svg>';
  const stars = (v) => `<span class="rv-st" role="img" aria-label="${fa(v)} از ۵ ستاره">${[1, 2, 3, 4, 5].map((i) => `<i class="${v >= i ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
  const all = () => { try { return JSON.parse(localStorage.getItem('rasta2-reviews') || '[]') || []; } catch (e) { return []; } };
  const put = (l) => { try { localStorage.setItem('rasta2-reviews', JSON.stringify(l)); return true; } catch (e) { return false; } };
  const waiting = () => all().filter((r) => r.st === 'wait').length;
  const prodOf = (id) => (R.db.products || []).find((p) => +p.id === +id);
  const ST = { wait: ['st-warn', 'منتظر بررسی'], ok: ['st-ok', 'منتشرشده'], rej: ['st-draft', 'ردشده'] };

  /* ---------- nav: «فروش» group, after customers ---------- */
  NAV.forEach((g) => { const i = g[1].findIndex((x) => x[0] === 'customers'); if (i >= 0 && !g[1].some((x) => x[0] === 'reviews')) g[1].splice(i + 1, 0, ['reviews', 'نظرها', IC.rv, waiting]); });

  VIEWS.reviews = () => {
    head('نظرها');
    const s = LST('rv', { f: 'wait' }), l = all(), n = { wait: 0, ok: 0, rej: 0 }; l.forEach((r) => { n[r.st] = (n[r.st] || 0) + 1; });
    const rows = l.filter((r) => s.f === 'all' || r.st === s.f).sort((a, b) => b.at - a.at);
    const seg = [['wait', 'منتظر بررسی'], ['ok', 'منتشرشده'], ['rej', 'ردشده'], ['all', 'همه']].map(([k, t]) => `<button type="button" class="btn ${s.f === k ? '' : 'o '}sm" data-act="rva-f" data-k="${k}" aria-pressed="${s.f === k}">${t}${k !== 'all' ? ` (${fa(n[k] || 0)})` : ''}</button>`).join('');
    show(`<div class="stack" style="gap:16px;max-width:900px">
<div class="row" style="gap:8px;flex-wrap:wrap">${seg}</div>
${card('', '', rows.length ? `<div>${rows.map((r) => { const p = prodOf(r.pid); return `<div class="rva-row">
  <a class="th" href="#p-${r.pid}">${p && p.imgs && p.imgs[0] ? `<img src="${esc(IMG(p.imgs[0].src))}" alt="">` : ''}</a>
  <div>
    <div class="rva-h">${stars(+r.rate)}<b>${esc(r.name || 'بی‌نام')}</b>${r.buyer ? chip('st-ok', 'خریدار این قطعه') : ''}${chip(ST[r.st][0], ST[r.st][1])}<small>${esc(phoneFa(r.phone))} · ${when(r.at)}</small></div>
    <small style="color:var(--mute)">درباره‌ی <a href="#p-${r.pid}" style="text-decoration:underline">${esc(p ? p.name : 'محصول حذف‌شده')}</a></small>
    <p>${esc(r.text)}</p>
    ${r.st !== 'rej' ? `<div class="rva-rep"><label class="f"><span class="fl">پاسخ رستا <span class="opt">(اختیاری؛ زیر همین نظر نشان داده می‌شود)</span></span><textarea data-rva-rep="${esc(r.id)}" rows="2">${esc((r.reply || {}).text || '')}</textarea></label></div>` : ''}
    <div class="rva-acts">${r.st !== 'ok' ? `<button class="btn sm" type="button" data-act="rva-ok" data-id="${esc(r.id)}">انتشار</button>` : ''}${r.st !== 'rej' ? `<button class="btn o sm" type="button" data-act="rva-save" data-id="${esc(r.id)}">ذخیره‌ی پاسخ</button><button class="btn o sm" type="button" data-act="rva-rej" data-id="${esc(r.id)}">رد</button>` : `<button class="btn o sm" type="button" data-act="rva-ok" data-id="${esc(r.id)}">انتشار</button>`}<button class="btn o sm" type="button" data-act="rva-del" data-id="${esc(r.id)}">حذف</button></div>
  </div>
</div>`; }).join('')}</div>` : empty(s.f === 'wait' ? 'نظری منتظر بررسی نیست.' : 'نظری در این فهرست نیست.', 'مشتری‌ها از بخش «نظرها» زیر هر محصول، با تأیید شماره‌ی موبایل، نظر می‌نویسند. هیچ نظری بدون تأیید شما در فروشگاه دیده نمی‌شود.'))}
<p class="small mute">نظر ردشده در فروشگاه نشان داده نمی‌شود و همان شماره دوباره می‌تواند برای آن قطعه نظر بنویسد. نظرهای منتشرشده با امتیازشان در نتایج گوگل هم دیده می‌شوند؛ هیچ نظری را خودتان ننویسید.</p>
</div>`);
  };
  const upd = (id, fn) => { const l = all(), r = l.find((x) => x.id === id); if (!r) return false; fn(r, l); return put(l); };
  const replyOf = (id) => { const t = document.querySelector(`[data-rva-rep="${CSS.escape(id)}"]`); return t ? t.value.trim() : null; };
  const keepReply = (r) => { const t = replyOf(r.id); if (t != null) r.reply = t ? { text: t, at: (r.reply && r.reply.text === t && r.reply.at) || Date.now() } : null; };
  ACT['rva-f'] = (b) => { LST('rv', { f: 'wait' }).f = b.dataset.k; VIEWS.reviews(); R.paintNav(); };
  ACT['rva-ok'] = (b) => { if (upd(b.dataset.id, (r) => { keepReply(r); r.st = 'ok'; r.okAt = Date.now(); })) toast('نظر منتشر شد.'); VIEWS.reviews(); R.paintNav(); };
  ACT['rva-rej'] = (b) => { if (upd(b.dataset.id, (r) => { r.st = 'rej'; })) toast('نظر رد شد و در فروشگاه نشان داده نمی‌شود.'); VIEWS.reviews(); R.paintNav(); };
  ACT['rva-save'] = (b) => { if (upd(b.dataset.id, (r) => keepReply(r))) toast('پاسخ ذخیره شد.'); VIEWS.reviews(); };
  ACT['rva-del'] = async (b) => { if (!(await ask('حذف نظر', 'این نظر برای همیشه حذف می‌شود.', 'حذف', 1))) return; put(all().filter((x) => x.id !== b.dataset.id)); toast('نظر حذف شد.'); VIEWS.reviews(); R.paintNav(); };

  window.PINA = { todo: () => [[waiting(), 'نظر مشتری منتظر بررسی', 'پیش از انتشار بخوانید و اگر خواستید پاسخ بدهید', '#reviews', 1]] };
})();
