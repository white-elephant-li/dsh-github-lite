// Dev-only preview harness: captures __ModuleLoader__.load registrations so the built bundle can run
// against the DSH-bundled React without the real shell.
window.__GHL_REGS__ = {};
window.__ModuleLoader__ = {
  load(reg) {
    window.__GHL_REGS__[reg.id + '::' + (reg.chunk || '')] = reg;
  },
};
