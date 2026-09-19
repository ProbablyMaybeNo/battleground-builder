const P = ctx.live.page;
return await P.evaluate(() => ({ all: [...document.querySelectorAll('aside summary')].map(x => x.textContent.trim()).slice(20, 45), sections: [...document.querySelectorAll('aside section[aria-label]')].map(s => s.getAttribute('aria-label')) }));
