const P = ctx.live.page;
return await P.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Add test content');
  const chain = []; let e = b; while (e && e !== document.body) { if (e.tagName === 'DETAILS') chain.push({ details: e.querySelector(':scope > summary')?.textContent.trim(), open: e.open }); if (e.tagName === 'SECTION' || e.tagName === 'ASIDE') chain.push({ tag: e.tagName, label: e.getAttribute('aria-label'), hidden: e.hidden }); e = e.parentElement; }
  return { found: !!b, chain, panel: document.querySelector('aside[id^="workspace-panel-"]')?.getAttribute('aria-label') };
});
