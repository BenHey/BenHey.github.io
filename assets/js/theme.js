(() => {
  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  let saved;
  try { saved = localStorage.getItem('theme'); } catch (_) { /* Device preference still works. */ }
  if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : preference.matches;
    const updateLabel = () => {
      const label = `Switch to ${isDark() ? 'light' : 'dark'} theme`;
      button.setAttribute('aria-label', label);
      button.title = label;
    };
    button.hidden = false;
    updateLabel();
    preference.addEventListener('change', updateLabel);
    button.addEventListener('click', () => {
      const theme = isDark() ? 'light' : 'dark';
      root.dataset.theme = theme;
      try { localStorage.setItem('theme', theme); } catch (_) { /* Toggling works without storage. */ }
      updateLabel();
    });
  });
})();
