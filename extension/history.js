/* Header names only; newest first. Shared by the worker and isolated preview. */
((root) => {
  const KEY = 'headerly.headerNames.v1';
  const valid = name => typeof name === 'string' && /^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(name.trim());
  function remember(previous, used) {
    let names = [];
    for (const name of Array.isArray(previous) ? previous : []) {
      if (valid(name) && !names.some(x => x.toLowerCase() === name.trim().toLowerCase())) names.push(name.trim());
    }
    for (const name of Array.isArray(used) ? used : []) {
      if (!valid(name)) continue;
      const clean = name.trim();
      names = [clean, ...names.filter(x => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    }
    return names.slice(0, 6);
  }
  root.HeaderlyHistory = {KEY, remember};
  if (typeof module !== 'undefined') module.exports = root.HeaderlyHistory;
})(globalThis);
