return await P.evaluate(() => ({ setup: JSON.parse(localStorage.getItem('nexus.battle.setup.v1')), mech: JSON.parse(localStorage.getItem('nexus.manual-mechanics.v1')) }));
