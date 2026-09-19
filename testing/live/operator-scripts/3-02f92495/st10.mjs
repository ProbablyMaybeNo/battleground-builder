return await P.evaluate(() => ({ board: JSON.parse(localStorage.getItem('nexus.board.draft.v1')), setup: JSON.parse(localStorage.getItem('nexus.battle.setup.v1')) }));
