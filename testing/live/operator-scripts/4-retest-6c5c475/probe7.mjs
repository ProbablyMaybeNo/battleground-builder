const P = ctx.live.page;
return await P.evaluate(() => {
  const c = document.querySelector('section[aria-label="Combat controls"]');
  const out = [];
  for (const b of c.querySelectorAll('button')) {
    if (b.closest('section[aria-label="Pending reaction"]')) continue;
    const det = []; let e = b.parentElement; while (e && e !== c) { if (e.tagName === 'DETAILS') det.unshift(e.querySelector(':scope > summary')?.textContent.trim()); if (e.tagName === 'SECTION' && e.getAttribute('aria-label')) det.unshift('[' + e.getAttribute('aria-label') + ']'); e = e.parentElement; }
    out.push((det.join(' > ') || '(top)') + ' :: ' + b.textContent.trim().replace(/\s+/g, ' ') + ' :: ' + (b.disabled ? 'DISABLED' : 'enabled'));
  }
  return out;
});
