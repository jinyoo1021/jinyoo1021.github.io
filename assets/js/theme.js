(function () {
  const root = document.documentElement;
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let preference;

  try {
    preference = localStorage.getItem('theme');
  } catch {
    // Theme selection still works when browser storage is unavailable.
  }

  function applyTheme() {
    root.dataset.theme = preference ?? (systemTheme.matches ? 'dark' : 'light');
  }

  if (preference !== 'dark' && preference !== 'light') {
    preference = undefined;
  }

  applyTheme();

  document.addEventListener('DOMContentLoaded', function () {
    const toggle = document.getElementById('theme-toggle');

    function updateToggle() {
      toggle.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
    }

    toggle.addEventListener('click', function () {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      preference = next;
      applyTheme();
      updateToggle();

      try {
        localStorage.setItem('theme', next);
      } catch {
        // The current page still honors the selection.
      }
    });

    systemTheme.addEventListener('change', function () {
      applyTheme();
      updateToggle();
    });

    updateToggle();
    toggle.hidden = false;
  });
})();
