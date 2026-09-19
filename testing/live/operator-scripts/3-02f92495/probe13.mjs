return { typesTab: String(ctx.h.typesTab).slice(0, 400), ensurePanelClosed: typeof ctx.h.ensurePanelClosed, probe: typeof ctx.h.probe, keys: Object.keys(ctx.h), vars: Object.keys(ctx.vars) };
