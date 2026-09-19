const L = ctx.live, P = ctx.live.page;
const dom = await P.evaluate(() => {
  const aside = document.querySelector('aside[id^="workspace-panel-"]');
  return {
    badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null,
    hint: document.querySelector('.mode-hint')?.textContent?.trim() ?? null,
    toolbar: [...document.querySelectorAll('.tool-group button, header button[aria-pressed]')].map(b => (b.textContent || '').trim() + '=' + b.getAttribute('aria-pressed')),
    panel: aside ? aside.getAttribute('aria-label') : null,
    tabs: aside ? [...aside.querySelectorAll('button[aria-pressed]')].slice(0, 2).map(b => (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 22) + '=' + b.getAttribute('aria-pressed')) : [],
    typeButtonsVisible: aside ? [...aside.querySelectorAll('button[aria-pressed]')].filter(b => /Building|Roads|Barrier/.test(b.textContent || '')).length : 0,
  };
});
const m = L.active;
return {
  mission: m ? m.id : null,
  interactions: m ? m.interactions.length : null,
  errored: m ? m.interactions.filter(s => s.error).map(s => s.number) : null,
  dom,
};
